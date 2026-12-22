#!/usr/bin/env python3
"""Completa y ordena el catálogo de cartas (correr después de generar_datos.py, corregir_fechas.py y nombres_latam.py,
y antes de precios_ids.py). Se puede correr más de una vez: el resultado es el mismo.

Uso: python3 herramientas/completar_catalogo.py <carpeta para guardar lo descargado>   (necesita internet: api.tcgdex.net)

Qué hace, siempre con datos de una fuente (nada inventado):
 1. Marca cada colección como expansión principal, especial, subcolección, promoción o producto, y numera las expansiones por
    orden de salida. Referencia: referencia_expansiones.csv (Bulbapedia, List of TCG expansions: 110 principales y 21 especiales).
 2. Separa en cada carta la numeración base, las secretas, las subcolecciones y los artes alternativos (campo «g»).
 3. Suma de TCGdex los acabados que existen de cada carta (campo «var») y el ilustrador cuando faltaba.
 4. Agrega de TCGdex las promociones, kits y energías que no estaban.
 5. Escribe datos/digital.json (Pokémon TCG Pocket), que va en una categoría aparte.
 6. Suma al índice las cartas que no son de un Pokémon (clave «0») para que el buscador también las encuentre."""
import collections, concurrent.futures as cf, csv, hashlib, json, os, re, sys, time, urllib.request
from precios_ids import SETS as MAPA, clave_num, norm

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DAT = lambda *p: os.path.join(R, 'datos', *p)
CACHE = sys.argv[1]; os.makedirs(CACHE, exist_ok=True)
HOY = '2026-12-22'
API = 'https://api.tcgdex.net/v2/'
BULBA = 'https://bulbapedia.bulbagarden.net/wiki/List_of_TCG_expansions'


def pedir(url, cuerpo=None):
    f = os.path.join(CACHE, hashlib.sha1((url + (cuerpo or '')).encode()).hexdigest() + '.json')
    if os.path.exists(f): return json.load(open(f, encoding='utf-8'))
    req = urllib.request.Request(url, cuerpo.encode() if cuerpo else None, {'User-Agent': 'bruni-herramientas', 'Content-Type': 'application/json'})
    for i in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: d = json.load(r)
            break
        except Exception:
            if i == 3: raise
            time.sleep(2 * (i + 1))
    json.dump(d, open(f, 'w', encoding='utf-8'))
    return d


def en_paralelo(fn, xs):
    with cf.ThreadPoolExecutor(8) as ex: return list(ex.map(fn, xs))


def cartas_tcgdex(sid):
    """Cartas de un set con ilustrador y acabados (GraphQL, de a 100)."""
    out = {}
    for p in range(1, 9):
        q = '{cards(filters:{id:"%s-"},pagination:{page:%d,itemsPerPage:100}){id localId name illustrator set{id} variants{normal reverse holo firstEdition wPromo}}}' % (sid, p)
        cs = [c for c in ((pedir(API + 'graphql', json.dumps({'query': q})).get('data') or {}).get('cards') or []) if c]
        for c in cs:
            if c['set']['id'] == sid: out[c['localId']] = c
        if len(cs) < 100: break
    return out


leer = lambda p: json.load(open(p, encoding='utf-8'))
def escribir(p, d): json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

col = leer(DAT('colecciones.json'))
exps = {e['id']: e for e in col['expansiones']}
ref = {r['id']: r for r in csv.DictReader(open(os.path.join(R, 'herramientas', 'referencia_expansiones.csv'), encoding='utf-8'))}

# ---------- 1. Clases de colección ----------
PADRE = {'sma': 'sm115', 'swsh45sv': 'swsh45', 'cel25c': 'cel25', 'swsh9tg': 'swsh9', 'swsh10tg': 'swsh10', 'swsh11tg': 'swsh11',
         'swsh12tg': 'swsh12', 'swsh12pt5gg': 'swsh12pt5', 'me55c': 'me55'}
PROMO = re.compile(r'^(basep|np|dpp|hsp|bwp|xyp|smp|swshp|svp|mep|pop\d|mcd\d+|fut20|bp)$')
KITS, PROMOS, PROD = ('Kits para aprender', 53), ('Promociones', 51), ('Otros productos y promociones', 52)

# ---------- 4. Colecciones que faltaban (TCGdex) ----------
NUEVAS = {  # id en BRUNI: (id en TCGdex, nombre, serie, código)
    'tkdpm': ('tk-dp-m', 'DP Trainer Kit Manaphy', 'Diamond & Pearl'), 'tkdpl': ('tk-dp-l', 'DP Trainer Kit Lucario', 'Diamond & Pearl'),
    'tkhsr': ('tk-hs-r', 'HS Trainer Kit Raichu', 'HeartGold & SoulSilver'), 'tkhsg': ('tk-hs-g', 'HS Trainer Kit Gyarados', 'HeartGold & SoulSilver'),
    'tkbwe': ('tk-bw-e', 'BW Trainer Kit Excadrill', 'Black & White'), 'tkbwz': ('tk-bw-z', 'BW Trainer Kit Zoroark', 'Black & White'),
    'tkxysy': ('tk-xy-sy', 'XY Trainer Kit Sylveon', 'XY'), 'tkxyn': ('tk-xy-n', 'XY Trainer Kit Noivern', 'XY'),
    'tkxyw': ('tk-xy-w', 'XY Trainer Kit Wigglytuff', 'XY'), 'tkxyb': ('tk-xy-b', 'XY Trainer Kit Bisharp', 'XY'),
    'tkxylatia': ('tk-xy-latia', 'XY Trainer Kit Latias', 'XY'), 'tkxylatio': ('tk-xy-latio', 'XY Trainer Kit Latios', 'XY'),
    'tkxyp': ('tk-xy-p', 'XY Trainer Kit Pikachu Libre', 'XY'), 'tkxysu': ('tk-xy-su', 'XY Trainer Kit Suicune', 'XY'),
    'tksml': ('tk-sm-l', 'SM Trainer Kit Lycanroc', 'Sun & Moon'), 'tksmr': ('tk-sm-r', 'SM Trainer Kit Alolan Raichu', 'Sun & Moon'),
    'ccp': ('ex5.5', 'Poké Card Creator Pack', 'EX'), 'mfb': ('mfb', 'My First Battle', 'Scarlet & Violet'),
    'mcd23': ('2023sv', "McDonald's Collection 2023", 'Otros productos y promociones'), 'mcd24': ('2024sv', "McDonald's Collection 2024", 'Otros productos y promociones'),
    'mee': ('mee', 'Mega Evolution Energies', 'Mega Evolution'), 'mep': ('mep', 'Mega Evolution Black Star Promos', 'Mega Evolution'),
}
CODIGO = {'mep': 'PR-ME', 'mee': 'MEE'}
AMPLIAR = {'svp': 'svp', 'sve': 'sve', 'swshp': 'swshp'}  # colecciones que tenían menos cartas que TCGdex
# Imágenes: TCGdex si las tiene; si no, el servidor que ya usa BRUNI para las colecciones de esta época.
SCRYDEX = {'svp', 'sve', 'mep', 'mee'}
SERIE_ORD = {e['serie']: e['ordenSerie'] for e in exps.values()}


def carta_nueva(bid, c):
    num = re.sub(r'^0+(?=\d)', '', c['localId'])
    sup = {'Pokemon': 'P', 'Trainer': 'E', 'Energy': 'N'}[c['category']]
    sub = []
    if c.get('stage'): sub.append({'Stage1': 'Stage 1', 'Stage2': 'Stage 2'}.get(c['stage'], c['stage']))
    if c.get('trainerType'): sub.append({'Tool': 'Pokémon Tool'}.get(c['trainerType'], c['trainerType']))
    if sup == 'N': sub.append('Special' if c.get('energyType') == 'Special' else 'Basic')
    if c.get('suffix'): sub.append(c['suffix'])
    rar = c.get('rarity') or ''
    veces = lambda w: [w['type'], re.sub(r'^x', '×', str(w.get('value', '')))]
    img = c.get('image') or ''
    chica, grande = (img + '/low.webp', img + '/high.webp') if img else ('', '')
    if not img and bid in SCRYDEX: chica, grande = (f'https://images.scrydex.com/pokemon/{bid}-{num}/{t}' for t in ('small', 'large'))
    return {'id': f'{bid}-{num}', 'num': num, 'nombre': c['name'], 'sup': sup, 'sub': sub, 'rar': '' if rar == 'None' else rar,
            'dex': c.get('dexId') or [], 'tipos': c.get('types') or [], 'ps': str(c['hp']) if c.get('hp') else None,
            'deb': [veces(w) for w in c.get('weaknesses') or []], 'res': [veces(w) for w in c.get('resistances') or []],
            'ret': c.get('retreat'), 'evo': c.get('evolveFrom'),
            'ataques': [{'n': a.get('name') or '', 'coste': a.get('cost') or [], 'd': str(a.get('damage') or ''), 't': a.get('effect') or ''} for a in c.get('attacks') or []],
            'habs': [{'n': a.get('name') or '', 't': a.get('effect') or '', 'tipo': a.get('type') or ''} for a in c.get('abilities') or []],
            'reglas': [c['effect']] if sup != 'P' and c.get('effect') else [], 'artista': c.get('illustrator') or '', 'sec': False, 'img': chica, 'imgG': grande}


def orden_num(c):
    m = re.match(r'^([A-Za-z]*)(\d+)([a-z]*)', c['num'])
    return (m.group(1) != '', m.group(1), int(m.group(2)), m.group(3)) if m else (True, c['num'], 0, '')


for bid, (sid, nombre, serie) in NUEVAS.items():
    st = pedir(API + 'en/sets/' + sid)
    det = en_paralelo(lambda c: pedir(API + 'en/cards/' + c['id']), st['cards'])
    cartas = sorted((carta_nueva(bid, c) for c in det), key=orden_num)
    escribir(DAT('cartas', bid + '.json'), {'set': bid, 'cartas': cartas})
    exps[bid] = {'id': bid, 'nombre': nombre, 'serie': serie, 'serieEn': serie, 'ordenSerie': SERIE_ORD[serie], 'fecha': st['releaseDate'], 'codigo': CODIGO.get(bid, ''),
                 'prioritaria': False, 'idiomas': ['Inglés (internacional)'], 'logo': '', 'simbolo': '', 'holo': None, 'variantes': None, 'verificacion': [], 'tcgdex': None,
                 'esperadas': st['cardCount']['total'],
                 'fuente': {'archivo': f'TCGdex, set {sid}', 'url': API + 'en/sets/' + sid, 'consultado': HOY}}
    MAPA[bid] = sid
for bid, sid in AMPLIAR.items():
    d = leer(DAT('cartas', bid + '.json')); hay = {clave_num(c['num']) for c in d['cartas']}
    faltan = [c for c in pedir(API + 'en/sets/' + sid)['cards'] if clave_num(c['localId']) not in hay]
    d['cartas'] = sorted(d['cartas'] + [carta_nueva(bid, c) for c in en_paralelo(lambda c: pedir(API + 'en/cards/' + c['id']), faltan)], key=orden_num)
    if faltan: exps[bid]['ampliada'] = {'cartas': len(faltan), 'fuente': 'TCGdex', 'consultado': HOY}
    escribir(DAT('cartas', bid + '.json'), d); print(bid, '+', len(faltan))

# ---------- 2 y 3. Grupos, acabados e ilustradores ----------
SUBS = {('ecard2', 'H'): 'Holográficas H', ('ecard3', 'H'): 'Holográficas H', ('ex10', ''): 'Colección Unown', ('col1', 'SL'): 'Legendarios variocolor (SL)',
        ('bw11', 'RC'): 'Radiant Collection', ('g1', 'RC'): 'Radiant Collection', ('pl2', 'RT'): 'Rotom (RT)', ('pl4', 'AR'): 'Arceus (AR)', ('me55', ''): 'Cartas RGB'}
SUBS.update({(s, 'SH'): 'Pokémon variocolor (SH)' for s in ('dp7', 'pl1', 'pl3', 'pl4')})
SUBS.update({(s, p): 'Alph Lithograph' for s, p in (('hgss1', 'ONE'), ('hgss2', 'TWO'), ('hgss3', 'THREE'), ('hgss4', 'FOUR'))})
LETRA = (('normal', 'n'), ('reverse', 'r'), ('holo', 'h'), ('firstEdition', '1'), ('wPromo', 'w'))
cuenta = collections.Counter()


def pareja(por_num, por_nombre, propias, c):
    ok = lambda x: norm(x['name']) == norm(c['nombre']) or norm(x['name']).startswith(norm(c['nombre'])) or norm(c['nombre']).startswith(norm(x['name']))
    m = [x for x in por_num.get(clave_num(c['num']), []) if ok(x)]
    if not m and propias[norm(c['nombre'])] == 1 and len(por_nombre[norm(c['nombre'])]) == 1: m = por_nombre[norm(c['nombre'])]
    return m[0] if len(m) == 1 else None


def completar(e):
    d = leer(DAT('cartas', e['id'] + '.json')); cartas = d['cartas']
    for c in cartas:  # Black Bolt 80: la fuente repite el número 60 (el id y la imagen dicen 80; TCGdex y Bulbapedia, también)
        if c['id'] == 'zsv10pt5-80': c['num'] = '80'
    cartas.sort(key=orden_num)
    t = cartas_tcgdex(MAPA.get(e['id'], e['id']))
    por_num, por_nombre = collections.defaultdict(list), collections.defaultdict(list)
    for x in t.values(): por_num[clave_num(x['localId'])].append(x); por_nombre[norm(x['name'])].append(x)
    propias = collections.Counter(norm(c['nombre']) for c in cartas)
    r = ref.get(e['id']); base = int(r['base']) if r else None
    subs, alt, ene, sec = collections.Counter(), 0, 0, 0
    for c in cartas:
        c.pop('g', None); c.pop('var', None); c['sec'] = False
        if r:
            m = re.match(r'^(\d+)([a-z]?)$', c['num'])
            if not m:
                pre = re.match(r'^[A-Z]{2,}(?=\d|$)|^H(?=\d)', c['num'])
                n = SUBS[(e['id'], pre.group(0) if pre else '')]; c['g'] = n; subs[n] += 1
            elif m.group(2): c['g'] = 'alt'; alt += 1
            elif e['id'] == 'sm1' and int(m.group(1)) > 163: c['g'] = 'ene'; ene += 1  # energías básicas que la fuente numera después de las secretas
            elif int(m.group(1)) > base: c['g'] = 'sec'; c['sec'] = True; sec += 1
        x = pareja(por_num, por_nombre, propias, c)
        if x:
            v = ''.join(l for k, l in LETRA if x['variants'].get(k))
            if v: c['var'] = v
            if x.get('illustrator') and not c['artista']: c['artista'] = x['illustrator']; cuenta['ilustradores'] += 1
        cuenta['cartas'] += 1; cuenta['con acabados'] += 'var' in c; cuenta['con ilustrador'] += bool(c['artista']); cuenta['con rareza'] += bool(c['rar'])
    escribir(DAT('cartas', e['id'] + '.json'), d)
    n = len(cartas); sup = collections.Counter(c['sup'] for c in cartas)
    e.update(total=n, especies=len({x for c in cartas for x in c['dex']}), pokemon=sup['P'], entrenador=sup['E'], energia=sup['N'])
    e['base'] = base if r else n
    e['secretas'] = sec
    e['numeradas'] = e['base'] + sec if r else n
    for k in ('sub', 'alt', 'ene', 'orden', 'padre', 'subs'): e.pop(k, None)
    if subs: e['sub'] = [[k, v] for k, v in subs.items()]
    if alt: e['alt'] = alt
    if ene: e['ene'] = ene
    e['rev'] = hashlib.sha256(open(DAT('cartas', e['id'] + '.json'), 'rb').read()).hexdigest()[:8]
    if r:
        e['clase'] = r['tipo']
        if e['fecha'] != r['fecha']:  # las bases traen el día 1 cuando no conocen el día exacto
            e.setdefault('fechaBase', e['fecha']); e['fecha'] = r['fecha']; e['fechaFuente'] = {'nombre': 'Bulbapedia · List of TCG expansions', 'url': BULBA, 'consultado': HOY}
        e['verificacion'] = [v for v in e['verificacion'] if 'Bulbapedia' not in v['campo'] and 'TCGdex · total' not in v['campo']]
        numericas = sum(1 for c in cartas if c.get('g') in (None, 'sec'))
        e['verificacion'].append({'campo': 'numeración completa, de la 1 a la última (Bulbapedia)', 'informe': None, 'fuente': f'{base} + {sec}', 'coincide': numericas == base + sec and (sec == int(r['secretas']) or e['id'] in ('ecard2', 'ecard3'))})
        e['verificacion'].append({'campo': 'fecha (Bulbapedia)', 'informe': None, 'fuente': r['fecha'], 'coincide': e['fecha'] == r['fecha']})
    elif e['id'] in PADRE: e['clase'] = 'subcoleccion'; e['padre'] = PADRE[e['id']]
    elif PROMO.match(e['id']): e['clase'] = 'promo'
    else: e['clase'] = 'producto'
    return len(t)


en_paralelo(completar, list(exps.values()))
orden = sorted((e for e in exps.values() if e['clase'] in ('principal', 'especial')), key=lambda e: (e['fecha'], e['id'].startswith('zsv') and -1 or 0, e['id']))
for i, e in enumerate(orden, 1): e['orden'] = i
for h, p in PADRE.items(): exps[h]['fecha'] = exps[p]['fecha']; exps[p].setdefault('subs', []).append(h)
col['expansiones'] = sorted(exps.values(), key=lambda e: (e['fecha'], e.get('orden', exps[e['padre']]['orden'] + .5 if 'padre' in e else 999), e['id']))

# ---------- 6. Índice ----------
indice = collections.defaultdict(list)
for e in col['expansiones']:
    for c in leer(DAT('cartas', e['id'] + '.json'))['cartas']:
        for n in c['dex'] or [0]: indice[n].append([e['id'], c['num'], c['nombre'], c['rar'], c['id']])
escribir(DAT('indice-cartas.json'), {str(k): v for k, v in sorted(indice.items())})

# ---------- 5. Colecciones digitales ----------
DIG = os.path.join(R, 'herramientas', 'digital_pocket.csv')
escribir(DAT('digital.json'), {'version': 1, 'generado': HOY, 'juego': 'Pokémon TCG Pocket',
    'fuente': {'nombre': 'Bulbapedia · List of Pokémon TCG Pocket expansions', 'url': 'https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_Trading_Card_Game_Pocket_expansions', 'consultado': HOY},
    'expansiones': [{'id': r['id'], 'nombre': r['nombre'], 'fecha': r['fecha'], 'base': int(r['base']), 'secretas': int(r['secretas'])} for r in csv.DictReader(open(DIG, encoding='utf-8'))]})

clases = collections.Counter(e['clase'] for e in col['expansiones'])
col['generado'] = HOY
col['rarezas'] = dict(collections.Counter(c['rar'] for e in col['expansiones'] for c in leer(DAT('cartas', e['id'] + '.json'))['cartas']))
col['cobertura'] = {'fecha': HOY, 'expansiones': len(ref), 'principales': sum(r['tipo'] == 'principal' for r in ref.values()), 'especiales': sum(r['tipo'] == 'especial' for r in ref.values()),
    'numeradas': sum(e['base'] + e['secretas'] for e in orden), 'cartas': cuenta['cartas'], 'conRareza': cuenta['con rareza'], 'conIlustrador': cuenta['con ilustrador'], 'conAcabados': cuenta['con acabados'],
    'fuente': {'nombre': 'Bulbapedia · List of TCG expansions', 'url': BULBA, 'consultado': HOY},
    'noCargadas': ['W Promotional (7 cartas)', 'Sample (10 cartas)', 'cartas gigantes «Jumbo» (160)']}
col['fuentes'] = [f for f in col['fuentes'] if 'Bulbapedia' not in f['nombre']]
for f in col['fuentes']:
    if f['nombre'].startswith('TCGdex'): f.update(consultado=HOY, nota='Segunda fuente: acabados de cada carta, ilustradores que faltaban, y las promociones y kits que no estaban en la primera.')
col['fuentes'].append({'nombre': 'Bulbapedia · List of TCG expansions', 'url': BULBA, 'consultado': HOY, 'nota': 'Lista de las 131 expansiones en inglés, sus fechas y sus cantidades de cartas base y secretas.'})
escribir(DAT('colecciones.json'), col)
print(dict(clases), dict(cuenta))
print('no coinciden:', [(e['id'], v['campo'], v['fuente']) for e in col['expansiones'] for v in e['verificacion'] if not v['coincide']])
print('incompletas:', [(e['id'], e['total'], e['esperadas']) for e in col['expansiones'] if e.get('esperadas', e['total']) != e['total']])
