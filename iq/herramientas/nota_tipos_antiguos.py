"""Agrega a las preguntas de tipos una nota cuando el Pokémon tuvo otros tipos en juegos viejos.

Pedido de la tanda 02 de ChatGPT (05_errores_detectados: «Tipo Hada retroactivo»): Clefairy, Togepi y otros
no siempre tuvieron su tipo de hoy. La respuesta correcta sigue siendo la de los juegos actuales; la
explicación cuenta el cambio para que el dato no confunda a quien jugó los juegos viejos.

Fuente: PokéAPI data/v2/csv/pokemon_types_past.csv (copia en iq/datos/pokeapi-types-past.csv).
generation_id = última generación en la que el Pokémon tenía esos tipos.
Correr después de importar_tanda02.py. Es idempotente.
"""
import csv, json, os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BANCO = os.path.join(R, 'iq', 'datos', 'banco-preguntas.v2.json')
PDX = json.load(open(os.path.join(R, 'datos', 'pokedex.json'), encoding='utf-8'))
TIPOS = {t['id']: t['nombre'] for t in PDX['tipos']}
NOMBRE = {e['n']: e['nombre'] for e in PDX['especies']}
ROMANO = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']
JUEGOS_SIG = {1: 'Oro y Plata (1999)', 4: 'Negro y Blanco (2010)', 5: 'X e Y (2013)'}
FUENTE_URL = 'https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_types_past.csv'

pasado = {}
for f in csv.DictReader(open(os.path.join(R, 'iq', 'datos', 'pokeapi-types-past.csv'), encoding='utf-8')):
    n = int(f['pokemon_id'])
    if n in NOMBRE:
        pasado.setdefault(n, {'gen': int(f['generation_id']), 'tipos': []})['tipos'].append((int(f['slot']), TIPOS[int(f['type_id'])]))

def y(ts):
    ts = [t for _, t in sorted(ts)]
    return ts[0] if len(ts) == 1 else ' y '.join(ts)

def nota(n):
    p = pasado[n]; g = p['gen']
    return (f' Ojo: hasta la generación {ROMANO[g]} era de tipo {y(p["tipos"])}; '
            f'su tipo cambió con {JUEGOS_SIG.get(g, "la generación " + ROMANO[g + 1])}.')

b = json.load(open(BANCO, encoding='utf-8'))
cambios = 0
for q in b['preguntas']:
    texto = q['enunciado'] + ' ' + q['explicacion']
    if 'tipo' not in texto.lower() or 'Ojo: hasta la generación' in q['explicacion']:
        continue
    for n, nm in NOMBRE.items():
        if n in pasado and re.search(r'(?<![\w-])' + re.escape(nm) + r'(?![\w-])', q['enunciado']) and not q['enunciado'].startswith('¿Qué tipos tiene Mega'):
            q['explicacion'] = q['explicacion'].rstrip() + nota(n)
            q.setdefault('historial', []).append({'fecha': '2026-12-19', 'cambio': 'Nota de tipos antiguos (PokéAPI pokemon_types_past)', 'url': FUENTE_URL})
            cambios += 1
            break
b['meta']['tiposAntiguos'] = {'preguntas': sum('Ojo: hasta la generación' in q['explicacion'] for q in b['preguntas']), 'fuente': FUENTE_URL}
json.dump(b, open(BANCO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('notas agregadas:', cambios, '· total con nota:', b['meta']['tiposAntiguos']['preguntas'])
for q in b['preguntas']:
    if 'Ojo: hasta la generación' in q['explicacion'] and cambios:
        print(q['id'], q['enunciado'], '→', q['explicacion'][-120:])
