#!/usr/bin/env python3
"""Arma datos/precios-ids.json: para cada carta de BRUNI, su identificador en TCGdex, que es de donde la app
pide los precios promedio de TCGplayer (EE. UU., en dólares) y Cardmarket (Europa, en euros).

BRUNI usa los identificadores de Pokémon TCG Data (por ejemplo sv3pt5-6); TCGdex usa otros (sv03.5-006).
La correspondencia se comprueba carta por carta: mismo número y mismo nombre. Si no coinciden, la carta
queda sin precio en vez de mostrar el precio de otra.

Uso: python3 herramientas/precios_ids.py   (necesita internet: api.tcgdex.net)
Formato de salida: {"sets": {setBRUNI: [setTCGdex, relleno, {sufijo del id: localId distinto}]}, "sin": {setBRUNI: [sufijo...]}}
sufijo = lo que sigue a «set-» en el id de la carta; si no hay excepción, localId = número con el relleno.
relleno = cantidad de cifras con ceros a la izquierda que usa TCGdex (0 = el número tal cual)."""
import json, os, re, sys, time, unicodedata, urllib.request

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://api.tcgdex.net/v2/en'
SETS = {  # id en BRUNI → id en TCGdex, cuando no son iguales (comprobado por nombre y cantidad)
    'base6': 'lc', 'bp': 'bog', 'tk1a': 'tk-ex-latia', 'tk1b': 'tk-ex-latio', 'tk2a': 'tk-ex-p', 'tk2b': 'tk-ex-m',
    'hsp': 'hgssp', 'mcd11': '2011bw', 'mcd12': '2012bw', 'mcd14': '2014xy', 'mcd15': '2015xy', 'mcd16': '2016xy',
    'mcd17': '2017sm', 'mcd18': '2018sm', 'mcd19': '2019sm', 'mcd21': '2021swsh', 'mcd22': '2022swsh', 'fut20': 'fut2020',
    'sm35': 'sm3.5', 'sm75': 'sm7.5', 'swsh35': 'swsh3.5', 'swsh45': 'swsh4.5', 'swsh45sv': 'swsh4.5sv', 'cel25c': 'cel25cc',
    'pgo': 'swsh10.5', 'swsh12pt5': 'swsh12.5', 'swsh12pt5gg': 'swsh12.5gg',
    'sv1': 'sv01', 'sv2': 'sv02', 'sv3': 'sv03', 'sv3pt5': 'sv03.5', 'sv4': 'sv04', 'sv4pt5': 'sv04.5', 'sv5': 'sv05',
    'sv6': 'sv06', 'sv6pt5': 'sv06.5', 'sv7': 'sv07', 'sv8': 'sv08', 'sv8pt5': 'sv08.5', 'sv9': 'sv09',
    'rsv10pt5': 'sv10.5w', 'zsv10pt5': 'sv10.5b', 'me1': 'me01', 'me2': 'me02', 'me2pt5': 'me02.5', 'me3': 'me03',
    'me4': 'me04', 'me5': 'me05', 'me55': '30th', 'me55c': '30th-c', 'me6': 'me06',
    'tkdpm': 'tk-dp-m', 'tkdpl': 'tk-dp-l', 'tkhsr': 'tk-hs-r', 'tkhsg': 'tk-hs-g', 'tkbwe': 'tk-bw-e', 'tkbwz': 'tk-bw-z',
    'tkxysy': 'tk-xy-sy', 'tkxyn': 'tk-xy-n', 'tkxyw': 'tk-xy-w', 'tkxyb': 'tk-xy-b', 'tkxylatia': 'tk-xy-latia', 'tkxylatio': 'tk-xy-latio',
    'tkxyp': 'tk-xy-p', 'tkxysu': 'tk-xy-su', 'tksml': 'tk-sm-l', 'tksmr': 'tk-sm-r', 'ccp': 'ex5.5', 'mcd23': '2023sv', 'mcd24': '2024sv',
}


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'bruni-herramientas'}), timeout=60) as r:
                return json.load(r)
        except Exception as e:  # reintento con espera
            if i == 3: raise
            time.sleep(2 * (i + 1))


def norm(s):
    s = re.sub(r'^basic ', '', s or '', flags=re.I)
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '', s)


def clave_num(x):  # "006" → "6", "TG01" → "tg1", "SV001" → "sv1"
    m = re.match(r'^([a-zA-Z]*)0*(\d+)([a-zA-Z]*)$', x or '')
    return (m.group(1).lower() + m.group(2) + m.group(3).lower()) if m else (x or '').lower()


def main():
    col = json.load(open(os.path.join(R, 'datos', 'colecciones.json'), encoding='utf-8'))
    out, sin, total, ok = {}, {}, 0, 0
    for e in col['expansiones']:
        sid = SETS.get(e['id'], e['id'])
        cartas = json.load(open(os.path.join(R, 'datos', 'cartas', e['id'] + '.json'), encoding='utf-8'))['cartas']
        total += len(cartas)
        try:
            t = get(f'{API}/sets/{sid}')
        except Exception as err:
            print(f'  {e["id"]}: sin set en TCGdex ({sid}: {err})'); sin[e['id']] = ['*']; continue
        por_clave = {}
        for c in t.get('cards', []):
            por_clave.setdefault(clave_num(c['localId']), []).append(c)
        pads = [len(c['localId']) for c in t.get('cards', []) if c['localId'].isdigit() and c['localId'].startswith('0')]
        relleno = max(pads) if pads else 0
        def directo(num):
            return num.zfill(relleno) if (relleno and num.isdigit()) else num
        por_nombre = {}
        for c in t.get('cards', []):
            por_nombre.setdefault(norm(c['name']), []).append(c)
        nuestros = {}
        for c in cartas:
            nuestros[norm(c['nombre'])] = nuestros.get(norm(c['nombre']), 0) + 1
        exc, faltan = {}, []
        for c in cartas:
            cands = por_clave.get(clave_num(c['num']), [])
            mismo = [x for x in cands if norm(x['name']) == norm(c['nombre'])
                     or norm(x['name']).startswith(norm(c['nombre'])) or norm(c['nombre']).startswith(norm(x['name']))]
            if not mismo and nuestros[norm(c['nombre'])] == 1 and len(por_nombre.get(norm(c['nombre']), [])) == 1:
                mismo = por_nombre[norm(c['nombre'])]  # colecciones clásicas: conservan el número original de la carta
            if len(mismo) != 1:
                faltan.append(c['id'][len(e['id']) + 1:]); continue
            ok += 1
            suf = c['id'][len(e['id']) + 1:]  # parte del id después de «set-» (única aunque dos cartas compartan número)
            if suf != c['num'] or mismo[0]['localId'] != directo(c['num']):
                exc[suf] = mismo[0]['localId']
        out[e['id']] = [sid, relleno, exc] if exc else [sid, relleno]
        if faltan:
            sin[e['id']] = faltan
        print(f'  {e["id"]:>12} → {sid:<12} {len(cartas) - len(faltan)}/{len(cartas)}' + (f'  sin: {", ".join(faltan[:8])}{"…" if len(faltan) > 8 else ""}' if faltan else ''))
    dest = os.path.join(R, 'datos', 'precios-ids.json')
    json.dump({'fuente': 'TCGdex (api.tcgdex.net), comprobado por número y nombre', 'generado': time.strftime('%Y-%m-%d'),
               'sets': out, 'sin': sin}, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{ok} de {total} cartas con identificador de precios ({100 * ok / total:.1f} %) → {dest}')


if __name__ == '__main__':
    sys.exit(main())
