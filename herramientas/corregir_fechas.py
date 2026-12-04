#!/usr/bin/env python3
"""Corrige en datos/colecciones.json las fechas de la era EX que las bases estructuradas (Pokémon TCG Data y TCGdex)
registran con día aproximado (día 1). Fuente de la fecha exacta: Bulbapedia, List of Pokémon Trading Card Game expansions
(consultada el 4/12/2026), que coincide con el informe BRUNI-INC-002. Se conserva la fecha original en 'fechaBase'.
Uso: python3 herramientas/corregir_fechas.py   (correr después de generar_datos.py)"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(R, 'datos', 'colecciones.json')
EXACTAS = {'Ruby & Sapphire': '2003-07-18', 'Team Magma vs Team Aqua': '2004-03-15', 'Hidden Legends': '2004-06-14', 'FireRed & LeafGreen': '2004-08-30',
           'Team Rocket Returns': '2004-11-08', 'Deoxys': '2005-02-14', 'Emerald': '2005-05-09', 'Unseen Forces': '2005-08-22', 'Delta Species': '2005-10-31',
           'Legend Maker': '2006-02-13', 'Holon Phantoms': '2006-05-03', 'Crystal Guardians': '2006-08-30', 'Dragon Frontiers': '2006-11-08', 'Power Keepers': '2007-02-14'}
FUENTE = {'nombre': 'Bulbapedia · List of Pokémon Trading Card Game expansions', 'url': 'https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_Trading_Card_Game_expansions', 'consultado': '2026-12-04'}
d = json.load(open(P, encoding='utf-8')); n = 0
for e in d['expansiones']:
    f = EXACTAS.get(e['nombre'])
    if f and e['fecha'] != f:
        e.setdefault('fechaBase', e['fecha']); e['fecha'] = f; e['fechaFuente'] = FUENTE; n += 1
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(n, 'fechas corregidas')
