#!/usr/bin/env python3
"""Suma al glosario los 6 términos de la tanda 03 (herramientas/tanda03_glosario.csv): amplía Banca, Pokémon activo y PS
y agrega Hisui, AS TÁCTICO y Poké Reloj. Textos propios en español de Latinoamérica, con la fuente oficial de cada uno.
Correr después de importar_glosario.py.  Uso: python3 herramientas/glosario_tanda03.py"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUTA = os.path.join(R, 'datos', 'glosario.json')
REG_PAL = ('Reglamento oficial del JCC Pokémon (en español)', 'https://assets.pokemon.com/assets/cms2-es-es/pdf/trading-card-game/rulebook/pal_rulebook_es.pdf#page=7')
REG_XY = ('Reglamento oficial del JCC Pokémon XY (en español)', 'https://assets.pokemon.com/assets/cms2-es-es/pdf/trading-card-game/rulebook/xy8-rulebook-es.pdf#page=30')
AMPLIAR = {  # término existente: (texto para grandes, fuente)
    'Banca': ('Zona para los Pokémon en juego que no son el Activo: normalmente hasta cinco, salvo que una carta diga otra cosa.', REG_PAL),
    'Pokémon activo': ('Cada jugador tiene un solo Pokémon Activo, en el Puesto Activo; es el que ataca y recibe los ataques.', REG_PAL),
    'PS': ('Puntos de salud. En una carta, los PS impresos dicen cuánto daño aguanta y los contadores de daño, cuánto ya recibió. No indican rareza ni precio.', REG_XY),
}
NUEVOS = [
    {'termino': 'Hisui', 'grupo': 'Pokémon y Pokédex', 'chicos': 'Es el nombre antiguo de la región de Sinnoh, en una aventura que pasa hace mucho tiempo.',
     'grandes': 'Región de Leyendas Pokémon: Arceus, ambientada en una época anterior al Sinnoh de Pokémon Diamante y Perla.',
     'fuentes': [{'nombre': 'Prensa oficial de Pokémon (Latinoamérica)', 'url': 'https://press.pokemon.com/es-MX/POKEMON-LEGENDS-ARCEUS-NOW-AVAILABLE'}]},
    {'termino': 'Poké Reloj', 'grupo': 'Batallas y videojuegos', 'chicos': 'Es un aparato del videojuego con aplicaciones, por ejemplo una para encontrar objetos escondidos.',
     'grandes': 'En Pokémon Diamante Brillante y Perla Reluciente trae aplicaciones como el reloj digital, el zahorí (busca objetos ocultos) y el indicador de amistad.',
     'fuentes': [{'nombre': 'Sitio oficial de Diamante Brillante y Perla Reluciente', 'url': 'https://diamondpearl.pokemon.com/es-mx/features/'}]},
    {'termino': 'AS TÁCTICO', 'grupo': 'Juego de cartas', 'chicos': 'Es un grupo de cartas muy especiales: en tu mazo podés llevar solo una de todas ellas.',
     'grandes': 'Categoría ACE SPEC en inglés: el mazo puede tener una sola carta AS TÁCTICO en total, no una de cada nombre.',
     'fuentes': [{'nombre': 'Noticias oficiales del JCC Pokémon (Latinoamérica)', 'url': 'https://www.pokemon.com/el/noticias/farigiraf-ex-cinturon-colosal-y-mucho-mas-de-escarlata-y-purpura-fuerzas-temporales-de-jcc-pokemon'}]},
]
g = json.load(open(RUTA, encoding='utf-8'))
T = g['terminos']; nombres = {t['termino'] for t in T}
for t in T:
    if t['termino'] in AMPLIAR:
        texto, (nom, url) = AMPLIAR[t['termino']]; t['grandes'] = texto
        if not any(f.get('url') == url for f in t['fuentes']): t['fuentes'].insert(0, {'nombre': nom, 'url': url})
n = max(t['n'] for t in T)
for x in NUEVOS:
    if x['termino'] in nombres: continue
    n += 1; T.append(dict(n=n, **x))
g['nota'] = g.get('nota', '') .rstrip() + ('' if 'tanda 03' in g.get('nota', '') else ' Tanda 03 (19/12/2026): Banca, Pokémon activo y PS ampliados; Hisui, Poké Reloj y AS TÁCTICO nuevos.')
json.dump(g, open(RUTA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(T), 'términos')
