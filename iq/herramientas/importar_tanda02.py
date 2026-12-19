#!/usr/bin/env python3
"""Suma al banco de IQ Bruno las preguntas de la tanda de investigación 02 (18/12/2026) que pasan la validación.
- Tipos y números: se comprueban automáticamente contra datos/pokedex.json (PokéAPI). Se descartan si la respuesta no coincide,
  si hay más de una opción correcta o si el banco ya pregunta lo mismo de esa especie.
- Regiones: solo las comprobadas a mano (Bulbapedia, WikiDex para nombres en español), reescritas con nombres en español.
Uso: python3 iq/herramientas/importar_tanda02.py RUTA/03_preguntas.csv   (se puede correr más de una vez)"""
import csv, json, os, re, sys, unicodedata, collections
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BANCO = os.path.join(R, 'iq', 'datos', 'banco-preguntas.v2.json')
dex = json.load(open(os.path.join(R, 'datos', 'pokedex.json'), encoding='utf-8'))
esp = dex['especies']; tipo = {t['id']: t['nombre'] for t in dex['tipos']}; tid = {v: k for k, v in tipo.items()}
gens = {g['region']: g['gen'] for g in dex['generaciones']}
norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower().replace('’', "'")) if unicodedata.category(c) != 'Mn').strip()
pornom = {}
for e in esp: pornom[norm(e['en'])] = e; pornom[norm(e['nombre'])] = e
y = lambda a: a[0] if len(a) == 1 else ', '.join(a[:-1]) + ' y ' + a[-1]
tiposTxt = lambda e: y([tipo[t] for t in e['tipos']])
POKEAPI = 'https://github.com/PokeAPI/pokeapi/blob/a0bad27a1c9d97667a3e7f863f55a6a557b1d6cb/data/v2/csv/'
LIC_API = 'PokéAPI: código BSD-3; datos de uso libre con atribución (ver pokeapi.co/docs)'
F_API = lambda n, *c: {'nombre': 'PokéAPI', 'url': f'https://pokeapi.co/api/v2/pokemon/{n}/', 'dataset': [POKEAPI + x for x in c], 'licencia': LIC_API}
LIC_S = 'Fuente secundaria comunitaria; se cita, no se copia'
F_B = lambda pag, extra=None: {'nombre': 'Bulbapedia: ' + pag, 'url': 'https://bulbapedia.bulbagarden.net/wiki/' + pag, 'dataset': [extra] if extra else [], 'licencia': LIC_S}
WIKIDEX_PROF = 'https://www.wikidex.net/wiki/Profesor_Pok%C3%A9mon'
DIF = {'facil': 'facil', 'media': 'intermedio', 'medio': 'intermedio', 'dificil': 'avanzado', 'difícil': 'avanzado'}
LG = 'Let’s Go, Pikachu! y Let’s Go, Eevee!'
# Preguntas de regiones comprobadas a mano el 19/12/2026 (enunciado y opciones en español; la correcta va primera y se reordena abajo).
REGIONES = {
 'B025': ('Profesores', '¿Qué profesor tiene su laboratorio en Pueblo Paleta, en Kanto?', ['Oak', 'Abedul', 'Elm', 'Serbal'], 'El Profesor Oak tiene su laboratorio en Pueblo Paleta.', F_B('Kanto', WIKIDEX_PROF)),
 'B026': ('Juegos de cada región', '¿Qué dos juegos de 2018 permiten volver a Kanto?', [LG, 'Sol y Luna', 'Espada y Escudo', 'Escarlata y Púrpura'], f'{LG} salieron en 2018 para Nintendo Switch y transcurren en Kanto.', {'nombre': 'Nintendo (anuncio oficial) y Bulbapedia: Kanto', 'url': 'https://www.nintendo.co.uk/News/2018/May/Pokemon-games-unveiled-for-Nintendo-Switch-1384028.html', 'dataset': ['https://bulbapedia.bulbagarden.net/wiki/Kanto'], 'licencia': 'Fuente oficial citada; Bulbapedia como fuente secundaria'}),
 'B027': ('Lugares', 'En Rojo y Azul, ¿dónde está la Liga Pokémon de Kanto?', ['Meseta Añil', 'Ciudad Luminalia', 'Monte Corona', 'Ciudad Porcelana'], 'La Liga Pokémon de Kanto está en la Meseta Añil.', F_B('Kanto')),
 'B050': ('Profesores', 'En Oro y Plata, ¿qué profesor te ofrece el primer compañero en Johto?', ['Elm', 'Oak', 'Abedul', 'Serbal'], 'El Profesor Elm ofrece a Chikorita, Cyndaquil o Totodile en Pueblo Primavera.', F_B('Johto', WIKIDEX_PROF)),
 'B052': ('Juegos de cada región', '¿Qué juegos son los remakes que permiten volver a explorar Johto?', ['Oro HeartGold y Plata SoulSilver', 'Diamante Brillante y Perla Reluciente', LG, 'Rubí Omega y Zafiro Alfa'], 'Oro HeartGold y Plata SoulSilver son los remakes de Oro y Plata y transcurren en Johto.', F_B('Johto')),
 'B075': ('Profesores', '¿Qué profesor investiga en Hoenn, en Rubí y Zafiro?', ['Abedul', 'Encina', 'Serbal', 'Elm'], 'El Profesor Abedul es el profesor de Hoenn.', F_B('Hoenn', WIKIDEX_PROF)),
 'B100': ('Profesores', '¿Qué profesor tiene su laboratorio en Sinnoh?', ['Serbal', 'Oak', 'Abedul', 'Elm'], 'El Profesor Serbal tiene su laboratorio en Pueblo Arena, en Sinnoh.', F_B('Sinnoh', WIKIDEX_PROF)),
 'B102': ('Lugares', '¿En qué parte de Sinnoh hace tanto frío que nieva casi siempre?', ['En el norte', 'En el extremo sur', 'En todas las ciudades', 'Solo en el mar'], 'En el norte de Sinnoh hace tanto frío que nieva casi siempre, como en Ciudad Puntaneva.', F_B('Sinnoh')),
 'B125': ('Profesores', 'En Negro y Blanco, ¿qué profesora investiga en Teselia?', ['Encina', 'Elm', 'Kukui', 'Magnolia'], 'La Profesora Encina investiga en Teselia y te da tu primer compañero.', F_B('Unova', WIKIDEX_PROF)),
 'B127': ('Lugares', '¿Qué ciudad de Teselia tiene rascacielos que llegan a las nubes?', ['Ciudad Porcelana', 'Ciudad Puntaneva', 'Pueblo Paleta', 'Ciudad Algaria'], 'Ciudad Porcelana es una gran ciudad con rascacielos.', F_B('Unova')),
 'B150': ('Profesores', 'En X e Y, ¿qué profesor investiga en Kalos?', ['Ciprés', 'Serbal', 'Elm', 'Magnolia'], 'El Profesor Ciprés es el profesor de Kalos.', F_B('Kalos', WIKIDEX_PROF)),
 'B152': ('Lugares', 'En X e Y, ¿en cuántas zonas se divide la Pokédex de Kalos?', ['3', '2', '4', '5'], 'La Pokédex de Kalos se divide en 3 zonas: Centro, Costa y Montaña.', F_B('Kalos')),
 'B175': ('Profesores', '¿Quién es el profesor de la aventura en Sol y Luna?', ['Kukui', 'Elm', 'Magnolia', 'Abedul'], 'El Profesor Kukui acompaña la aventura en Alola.', F_B('Alola', WIKIDEX_PROF)),
 'B177': ('Lugares', 'En Sol y Luna, ¿en qué isla de Alola recibís tu primer compañero?', ['Melemele', 'Poni', 'Ula’ula', 'Akala'], 'El primer compañero se recibe en la isla Melemele.', F_B('Alola')),
 'B200': ('Profesores', 'En Espada y Escudo, ¿qué profesora estudia el Dinamax en Galar?', ['Magnolia', 'Encina', 'Abedul', 'Serbal'], 'La Profesora Magnolia estudia el Dinamax en Galar.', F_B('Galar', WIKIDEX_PROF)),
 'B202': ('Lugares', '¿Cómo se llama el fenómeno de Galar que hace crecer muchísimo a un Pokémon por un rato?', ['Dinamax', 'Teracristalización', 'Evolución por piedra', 'Amistad'], 'El Dinamax hace crecer muchísimo a un Pokémon por un rato.', F_B('Galar')),
 'B225': ('Profesores', 'En Escarlata y Púrpura, ¿quién te entrega el primer compañero?', ['El director Clavel', 'Oak', 'Abedul', 'Elm'], 'El director Clavel, de la academia, te deja elegir tu primer compañero.', F_B('Paldea')),
 'B227': ('Lugares', '¿Qué hay en el centro de Paldea?', ['Un gran cráter', 'Una cordillera de hielo', 'Una playa', 'Una isla flotante'], 'Un gran cráter: está justo en el centro de Paldea.', F_B('Paldea')),
}
REPETIDAS_JUEGOS = {'B051': 'IQB-0309', 'B076': 'IQB-0310', 'B101': 'IQB-0311', 'B126': 'IQB-0312', 'B151': 'IQB-0313', 'B176': 'IQB-0314', 'B201': 'IQB-0315', 'B226': 'IQB-0316'}
SIN_VERIFICAR = {'B077': 'sin verificar: la ruta donde se elige el compañero no figura en la fuente citada'}

banco = json.load(open(BANCO, encoding='utf-8')); qs = banco['preguntas']
ya = {q.get('informe') for q in qs}
existe = collections.defaultdict(set)  # (especie, clase) -> ids del banco
for q in qs:
    t = q['enunciado']; cl = 'num' if 'número' in t.lower() else 'tipo' if 'tipo' in t.lower() else None
    if not cl: continue
    for e in esp:
        if re.search(r'(?<![\w-])' + re.escape(e['nombre']) + r'(?![\w-])', t): existe[(e['n'], cl)].add(q['id'])
filas = list(csv.DictReader(open(sys.argv[1], encoding='utf-8-sig')))
nuevas, descartadas = [], {}
vistos_enun = {q['enunciado']: q['id'] for q in qs}
for f in filas:
    ref = f['id']; ops = [f[k] for k in 'ABCD']; ok = 'ABCD'.index(f['correcta']); p = f['pregunta']; dif = DIF[norm(f['nivel'])]; reg = f['region']
    if ref in REPETIDAS_JUEGOS: descartadas[ref] = f'repetida: {REPETIDAS_JUEGOS[ref]} (juegos con que empezó la generación)'; continue
    if ref in SIN_VERIFICAR: descartadas[ref] = SIN_VERIFICAR[ref]; continue
    if ref in REGIONES:
        sub, enun, o, expl, fuente = REGIONES[ref]
        nuevas.append((ref, 'Regiones', sub, dif, enun, o, 0, expl, fuente, [norm(reg)])); continue
    m1 = re.match(r'¿Cuál de estos tipos tiene (.+) en su forma normal\?', p)
    m2 = re.match(r'¿Cuál es la combinación completa de tipos de (.+) en su forma normal\?', p)
    m3 = re.match(r'¿Cuál de estos Pokémon de (\w+) tiene exactamente el tipo o combinación (.+) en su forma normal\?', p)
    m4 = re.match(r'¿Qué número tiene (.+) en la Pokédex Nacional\?', p); m5 = re.match(r'¿Qué Pokémon ocupa el número (\d+) de la Pokédex Nacional\?', p)
    try:
        if m1:
            e = pornom[norm(m1.group(1))]; T = set(e['tipos']); buenas = [i for i, v in enumerate(ops) if tid.get(v) in T]; cl = 'tipo'
            enun = f'¿Cuál de estos tipos tiene {e["nombre"]}?'; o = ops; expl = f'{e["nombre"]} es de tipo{"s" if len(T) > 1 else ""} {tiposTxt(e)}.'; sub = 'Tipo del Pokémon'
        elif m2:
            e = pornom[norm(m2.group(1))]; T = set(e['tipos']); cl = 'tipo'
            o = [' y '.join(x.strip() for x in v.split('/')) for v in ops]
            buenas = [i for i, v in enumerate(ops) if {tid.get(x.strip()) for x in v.split('/')} == T]
            enun = f'¿Cuál es la combinación completa de tipos de {e["nombre"]}?'; expl = f'{e["nombre"]} es de tipo{"s" if len(T) > 1 else ""} {o[ok]}.'; sub = 'Combinación de tipos'
        elif m3:
            T = {tid[x.strip()] for x in m3.group(2).split('/')}; es4 = [pornom[norm(v)] for v in ops]; e = es4[ok]; cl = 'tipo'
            buenas = [i for i, x in enumerate(es4) if set(x['tipos']) == T]
            if e['gen'] != gens[reg]: buenas = []
            o = [x['nombre'] for x in es4]; comb = y([tipo[t] for t in sorted(T, key=lambda t: e['tipos'].index(t))])
            enun = f'¿Cuál de estos Pokémon de {reg} es solo de tipo {comb}?' if len(T) == 1 else f'¿Cuál de estos Pokémon de {reg} es de tipos {comb}?'
            expl = f'{e["nombre"]} es de tipo{"s" if len(T) > 1 else ""} {comb}.'; sub = 'Pokémon por tipo'
        elif m4 or m5:
            cl = 'num'; sub = 'Pokédex Nacional'
            if m4:
                e = pornom[norm(m4.group(1))]; o = [str(int(v)) for v in ops]; buenas = [i for i, v in enumerate(o) if int(v) == e['n']]
                enun = f'¿Qué número tiene {e["nombre"]} en la Pokédex Nacional?'
            else:
                n = int(m5.group(1)); es4 = [pornom[norm(v)] for v in ops]; e = es4[ok]; o = [x['nombre'] for x in es4]; buenas = [i for i, x in enumerate(es4) if x['n'] == n]
                enun = f'¿Qué Pokémon tiene el número {n} en la Pokédex Nacional?'
            expl = f'{e["nombre"]} tiene el número {e["n"]} en la Pokédex Nacional.'
        else:
            descartadas[ref] = 'sin verificar: formato no reconocido'; continue
    except KeyError as k:
        descartadas[ref] = f'sin verificar: nombre no encontrado ({k})'; continue
    if buenas != [ok]: descartadas[ref] = f'no coincide con la Pokédex de BRUNI (correctas según datos: {buenas})'; continue
    if existe.get((e['n'], cl)): descartadas[ref] = 'repetida: ' + ', '.join(sorted(existe[(e['n'], cl)])); continue
    if enun in vistos_enun: descartadas[ref] = f'repetida dentro de la tanda: {vistos_enun[enun]}'; continue
    vistos_enun[enun] = ref; existe[(e['n'], cl)].add(ref)
    fuente = F_API(e['n'], 'pokemon_types.csv', 'type_names.csv') if cl == 'tipo' else F_API(e['n'], 'pokemon_species.csv')
    nuevas.append((ref, 'Tipos y habilidades' if cl == 'tipo' else 'Conocé los Pokémon', sub, dif, enun, o, ok, expl, fuente, [norm(reg)]))
n = max(int(q['id'].split('-')[1]) for q in qs); sumadas = 0
for (ref, cat, sub, dif, enun, ops, ok, expl, fuente, etq) in nuevas:
    if ref in ya: continue
    assert len(set(ops)) == 4 and ops[ok] in expl, ref
    assert not any(q['enunciado'] == enun for q in qs), enun
    n += 1; sumadas += 1
    qs.append({'id': 'IQB-%04d' % n, 'categoria': cat, 'subcategoria': sub, 'dificultad': dif, 'edad': '6-12', 'idioma': 'es', 'tipo': 'multiple',
               'enunciado': enun, 'opciones': ops, 'correcta': ok, 'explicacion': expl, 'imagen': None, 'fuente': fuente,
               'fechaVerificacion': '2026-12-19', 'estado': 'verificada-con-fuente', 'revisionHumana': 'pendiente', 'etiquetas': etq, 'version': 1,
               'informe': 'T2-' + ref, 'historial': [{'fecha': '2026-12-19', 'cambio': f'Sumada de la tanda de investigación 02 ({ref}); respuesta comprobada'}]})
banco['meta']['total'] = len(qs)
banco['meta']['tanda02'] = {'fecha': '2026-12-19', 'sumadas': [x[0] for x in nuevas], 'descartadas': descartadas}
json.dump(banco, open(BANCO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{sumadas} preguntas nuevas; descartadas {len(descartadas)}; banco: {len(qs)}')
for k, v in descartadas.items(): print(' ', k, v)
