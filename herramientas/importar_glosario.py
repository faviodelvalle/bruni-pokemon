#!/usr/bin/env python3
"""Arma datos/glosario.json (60 términos con texto para chicos y para grandes) desde la tabla del glosario de la tanda de investigación 02.
Los textos son definiciones propias; cada término conserva su fuente de referencia. Revisión editorial del 19/12/2026 en CAMBIOS.
Uso: python3 herramientas/importar_glosario.py RUTA/09_glosario.md"""
import json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTES = {
    'P': ('Pokédex oficial', 'https://www.pokemon.com/el/pokedex'),
    'J': ('Reglas oficiales del JCC Pokémon', 'https://www.pokemon.com/us/pokemon-tcg/rules'),
    'R': ('Pokémon: estética y rareza de las cartas Escarlata y Púrpura', 'https://www.pokemon.com/el/noticias/escarlata-y-purpura-de-jcc-pokemon-renueva-la-estetica-de-las-cartas-de-jcc-pokemon'),
    'V': ('PokémonDB: tipos', 'https://pokemondb.net/type'),
    'E': ('PokémonDB: evoluciones', 'https://pokemondb.net/evolution/all'),
    'B': ('Bulbapedia: mecánicas de juego', 'https://bulbapedia.bulbagarden.net/wiki/Category:Game_mechanics'),
    'C': ('Catálogo oficial de cartas', 'https://www.pokemon.com/us/pokemon-tcg/pokemon-cards/'),
    'editorial': ('Definición de BRUNI (no es una regla oficial)', None),
}
CAMBIOS = {  # número: (término, para chicos, para grandes) — None deja el texto original
    26: ('Megaevolución', None, None),
    36: ('JCC (TCG)', 'Es el juego de cartas coleccionables Pokémon.', 'Juego de Cartas Coleccionables; en inglés, Trading Card Game.'),
    54: ('Holo inverso (reverse holo)', None, None),
    27: (None, None, 'Mecánica temporal de Espada y Escudo, con condiciones.'),
    29: (None, None, 'Mecánica de Escarlata y Púrpura vinculada al teratipo.'),
}
GRUPOS = [(1, 21, 'Pokémon y Pokédex'), (22, 35, 'Batallas y videojuegos'), (36, 58, 'Juego de cartas'), (59, 60, 'En BRUNI')]
filas = [l for l in open(sys.argv[1], encoding='utf-8') if re.match(r'\|\s*\d+\s*\|', l)]
out = []
for l in filas:
    c = [x.strip() for x in l.strip().strip('|').split('|')]
    n, termino, chicos, grandes, fuente = int(c[0]), c[1], c[2], c[3], c[4]
    t2, ch2, g2 = CAMBIOS.get(n, (None, None, None))
    grupo = next(g for a, b, g in GRUPOS if a <= n <= b)
    fs = [x.strip() for x in fuente.split('/')]
    out.append({'n': n, 'termino': t2 or termino, 'chicos': ch2 or chicos, 'grandes': g2 or grandes, 'grupo': grupo,
                'fuentes': [{'nombre': FUENTES[f][0], 'url': FUENTES[f][1]} for f in fs]})
assert len(out) == 60 and [x['n'] for x in out] == list(range(1, 61))
json.dump({'version': '1.0.0', 'generado': '2026-12-19', 'nota': 'Definiciones propias revisadas; las fuentes son de referencia.', 'grupos': [g for _, _, g in GRUPOS], 'terminos': out},
          open(os.path.join(R, 'datos', 'glosario.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'términos')
