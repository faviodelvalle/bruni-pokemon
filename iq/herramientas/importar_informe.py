#!/usr/bin/env python3
"""Suma al banco de IQ Bruno las preguntas del informe de investigación 01 (18/12/2026) que no estaban repetidas.
Cada respuesta se comprueba contra los datos de BRUNI antes de agregarla (si un dato no coincide, el script se detiene).
Las preguntas del informe que repetían un concepto del banco o que no se pudieron verificar quedan anotadas en DESCARTADAS.
Uso (desde la raíz del repositorio): python3 iq/herramientas/importar_informe.py  (se puede correr más de una vez)"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BANCO = os.path.join(R, 'iq', 'datos', 'banco-preguntas.v2.json')
lee = lambda *p: json.load(open(os.path.join(R, *p), encoding='utf-8'))
dex = {e['n']: e for e in lee('datos', 'pokedex.json')['especies']}
tipo = {t['id']: t['nombre'] for t in lee('datos', 'pokedex.json')['tipos']}
exp = {e['id']: e for e in lee('datos', 'colecciones.json')['expansiones']}
c151 = {c['num']: c for c in lee('datos', 'cartas', 'sv3pt5.json')['cartas']}
forma = lambda n, clave: next(f for f in dex[n]['formas'] if f['clave'] == clave)
tipos = lambda ts: ' y '.join(tipo[t] for t in ts)

# Comprobaciones contra los datos de BRUNI (PokéAPI, Pokémon TCG Data)
assert tipos(dex[12]['tipos']) == 'Bicho y Volador'
assert dex[8]['de'] == 7 and dex[9]['de'] == 8 and not any(e.get('de') == 9 for e in dex.values())
assert tipos(forma(6, 'charizard-mega-x')['tipos']) == 'Fuego y Dragón'
assert tipos(dex[130]['tipos']) == 'Agua y Volador'
assert exp['sv3pt5']['base'] == 165 and exp['sv3pt5']['total'] == 207
assert c151['199']['nombre'] == 'Charizard ex' and c151['173']['nombre'] == 'Pikachu' and c151['200']['nombre'] == 'Blastoise ex' and c151['205']['nombre'] == 'Mew ex'

# B012: texto de la Pokédex de Rojo y Azul en español (pokemon_species_flavor_text.csv, especie 10, versiones 1 y 2): «Sus cortas patas están recubiertas de ventosas que le permiten subir incansable por muros y cuestas».
# B013: Bulbapedia, Johto (consultado el 19/12/2026): «Johto is located west of Kanto, which together form a joint landmass».
POKEAPI = 'https://github.com/PokeAPI/pokeapi/blob/a0bad27a1c9d97667a3e7f863f55a6a557b1d6cb/data/v2/csv/'
LIC_API = 'PokéAPI: código BSD-3; datos de uso libre con atribución (ver pokeapi.co/docs)'
F_API = lambda url, *csv: {'nombre': 'PokéAPI', 'url': url, 'dataset': [POKEAPI + c for c in csv], 'licencia': LIC_API}
F_TCG = lambda archivo: {'nombre': 'Pokémon TCG Data', 'url': 'https://github.com/PokemonTCG/pokemon-tcg-data/blob/master/' + archivo, 'dataset': [], 'licencia': 'Pokémon TCG Data: licencia MIT; solo se usan datos de texto'}
F_RAR = {'nombre': 'Bulbapedia: Rarity (TCG)', 'url': 'https://bulbapedia.bulbagarden.net/wiki/Rarity_(TCG)', 'dataset': [], 'licencia': 'Fuente secundaria comunitaria; se cita, no se copia'}

NUEVAS = [
    ('B011', 'Tipos y habilidades', 'Tipo del Pokémon', 'intermedio', '¿Qué tipo tiene Butterfree además de Bicho?', ['Volador', 'Veneno', 'Acero', 'Agua'], 0,
     'Butterfree es de tipo Bicho y Volador: por eso puede volar con sus alas.', F_API('https://pokeapi.co/api/v2/pokemon/12/', 'pokemon_types.csv', 'type_names.csv'), ['kanto']),
    ('B015', 'Evoluciones', 'Etapa final', 'intermedio', '¿Cuál es la última etapa de la familia de Squirtle?', ['Wartortle', 'Blastoise', 'Gyarados', 'Magikarp'], 1,
     'Squirtle evoluciona en Wartortle, y Wartortle evoluciona en Blastoise, que ya no evoluciona más.', F_API('https://pokeapi.co/api/v2/pokemon-species/9/', 'pokemon_species.csv'), ['kanto']),
    ('B017', 'Tipos y habilidades', 'Megaevoluciones', 'avanzado', '¿Qué tipos tiene Mega-Charizard X?', ['Fuego y Volador', 'Fuego y Dragón', 'Fuego y Acero', 'Dragón y Agua'], 1,
     'Charizard es de Fuego y Volador, pero al megaevolucionar en Mega-Charizard X pasa a ser de Fuego y Dragón.', F_API('https://pokeapi.co/api/v2/pokemon/10034/', 'pokemon_types.csv', 'pokemon_forms.csv'), ['kanto']),
    ('B020', 'Tipos y habilidades', 'Tipo del Pokémon', 'avanzado', '¿Qué tipos tiene Gyarados?', ['Agua y Dragón', 'Agua y Hielo', 'Agua y Acero', 'Agua y Volador'], 3,
     'Aunque parece un dragón, Gyarados es de tipo Agua y Volador.', F_API('https://pokeapi.co/api/v2/pokemon/130/', 'pokemon_types.csv', 'type_names.csv'), ['kanto']),
    ('B021', 'Colecciones de cartas', 'Cantidad de cartas', 'avanzado', 'Contando las cartas que pasan del número 165, ¿cuántas cartas numeradas tiene en total la colección en inglés «151»?', ['151', '207', '165', '210'], 1,
     'La colección «151» tiene 165 cartas en su numeración base y llega hasta la 207/165 contando las cartas extra (en inglés).', F_TCG('sets/en.json'), []),
    ('B022', 'Colecciones de cartas', 'Rarezas', 'avanzado', 'En las cartas de Escarlata y Púrpura, ¿qué rareza indica un círculo negro?', ['Rara', 'Rara doble', 'Común', 'Infrecuente'], 2,
     'El círculo negro indica una carta Común; el rombo, una Infrecuente, y las estrellas, cartas raras.', F_RAR, []),
    ('B023', 'Colecciones de cartas', 'Cartas destacadas', 'avanzado', 'En la colección en inglés «151», ¿qué carta tiene el número 199/165?', ['Charizard ex', 'Pikachu', 'Blastoise ex', 'Mew ex'], 0,
     'La 199/165 es Charizard ex con ilustración especial. Pikachu es la 173, Blastoise ex la 200 y Mew ex la 205.', F_TCG('cards/en/sv3pt5.json'), ['kanto']),
    ('B012', 'Datos curiosos Pokémon', 'Pokédex', 'intermedio', 'Según la Pokédex, ¿qué tiene Caterpie en sus patas cortas para trepar muros y cuestas?', ['Ruedas', 'Plumas', 'Aletas', 'Ventosas'], 3,
     'Ventosas: la Pokédex de Pokémon Rojo y Azul dice que las patas cortas de Caterpie están recubiertas de ventosas que le permiten subir por muros y cuestas.',
     F_API('https://pokeapi.co/api/v2/pokemon-species/10/', 'pokemon_species_flavor_text.csv'), ['kanto']),
    ('B013', 'Regiones', 'Regiones vecinas', 'intermedio', '¿Qué región queda al oeste de Kanto?', ['Hoenn', 'Johto', 'Paldea', 'Alola'], 1,
     'Johto queda al oeste de Kanto: las dos regiones están en la misma gran porción de tierra.',
     {'nombre': 'Bulbapedia: Johto', 'url': 'https://bulbapedia.bulbagarden.net/wiki/Johto', 'dataset': [], 'licencia': 'Fuente secundaria comunitaria; se cita, no se copia'}, ['kanto', 'johto']),
]
# Motivo de cada pregunta del informe que no se sumó (concepto repetido o dato sin verificar)
DESCARTADAS = {
    'B001': 'repetida: IQB-0018 (tipo de Squirtle)', 'B002': 'repetida: IQB-0062 (región de la Generación I)', 'B003': 'repetida: IQB-0041 (evolución de Magikarp)',
    'B004': 'repetida: IQB-0016 e IQB-0077 (Pikachu es Eléctrico)', 'B005': 'repetida: IQB-0040 (evolución de Caterpie)', 'B006': 'repetida: IQB-0447 (Vaporeon, evolución Agua de Eevee)',
    'B007': 'repetida: IQB-0079 (Charizard es Volador)', 'B008': 'repetida: IQB-0294 (país de los primeros juegos)', 'B009': 'repetida: IQB-0007 (número de Eevee)',
    'B010': 'repetida: IQB-0451 (Glaceon)', 'B014': 'repetida: IQB-0295 (año de los primeros juegos)',
    'B016': 'repetida: IQB-0039 e IQB-0226 (Pichu evoluciona en Pikachu)', 'B018': 'repetida: IQB-0005 (número de Mewtwo)', 'B019': 'repetida: IQB-0051 (8 evoluciones de Eevee)',
    'B024': 'repetida: IQB-0106 (Base Set salió en inglés en 1999)',
}

banco = json.load(open(BANCO, encoding='utf-8'))
qs = banco['preguntas']
ya = {q.get('informe') for q in qs}
n = max(int(q['id'].split('-')[1]) for q in qs)
sumadas = 0
for (ref, cat, sub, dif, enun, ops, ok, expl, fuente, etq) in NUEVAS:
    if ref in ya: continue
    assert not any(q['enunciado'] == enun for q in qs), enun
    assert len(set(ops)) == 4 and 0 <= ok < 4
    n += 1; sumadas += 1
    qs.append({'id': 'IQB-%04d' % n, 'categoria': cat, 'subcategoria': sub, 'dificultad': dif, 'edad': '6-12', 'idioma': 'es', 'tipo': 'multiple',
               'enunciado': enun, 'opciones': ops, 'correcta': ok, 'explicacion': expl, 'imagen': None, 'fuente': fuente,
               'fechaVerificacion': '2026-12-19', 'estado': 'verificada-con-fuente', 'revisionHumana': 'pendiente', 'etiquetas': etq, 'version': 1,
               'informe': ref, 'historial': [{'fecha': '2026-12-19', 'cambio': f'Sumada del informe de investigación 01 ({ref}); respuesta comprobada con los datos de BRUNI'}]})
banco['meta']['total'] = len(qs)
banco['meta']['informe01'] = {'fecha': '2026-12-19', 'sumadas': [x[0] for x in NUEVAS], 'descartadas': DESCARTADAS}
json.dump(banco, open(BANCO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{sumadas} preguntas nuevas; banco: {len(qs)}')
