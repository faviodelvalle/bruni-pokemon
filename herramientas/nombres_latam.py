#!/usr/bin/env python3
"""Agrega a datos/colecciones.json el nombre de las expansiones en español latinoamericano (edición que existe desde marzo de 2025).
Solo se cargan los nombres comprobados en una fuente; los demás quedan sin nombre hasta verificarlos.
Correr después de generar_datos.py: python3 herramientas/nombres_latam.py"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(R, 'datos', 'colecciones.json')
NOMBRES = {  # id: (nombre en Latinoamérica, fuente, url)
    'sv9': ('Aventuras Compartidas', 'The Pokémon Company (prensa, es-MX)', 'https://press.pokemon.com/es-MX/Globally-Popular-Pokemon-Trading-Card-Game-Available-Soon-in-Latin-Ame'),
    'sv10': ('Rivales Predestinados', 'WikiDex', 'https://www.wikidex.net/wiki/Escarlata_y_P%C3%BArpura_(TCG):_Rivales_Predestinados'),
    'me2': ('Llamaradas Fantasmales', 'WikiDex y LevelUp (México)', 'https://www.wikidex.net/wiki/Megaevoluci%C3%B3n_(TCG):_Llamaradas_Fantasmales'),
    'me2pt5': ('Ascenso Heroico', 'WikiDex', 'https://www.wikidex.net/wiki/Ascenso_Heroico'),
    'me3': ('Equilibrio Perfecto', 'TechRadar (México)', 'https://global.techradar.com/es-mx/gaming/todo-sobre-la-nueva-expansion-megaevolucion-equilibrio-perfecto-de-jcc-pokemon'),
    'me4': ('Caos Creciente', 'WikiDex y LevelUp (México)', 'https://www.wikidex.net/wiki/Megaevoluci%C3%B3n_(TCG):_Caos_Creciente'),
    'me1': ('Megaevolución', 'WikiDex y Cultura Geek (Argentina, productos ES-LA)', 'https://www.wikidex.net/wiki/Megaevoluci%C3%B3n_(TCG):_Megaevoluci%C3%B3n'),
    'me55': ('Celebración 30.º Aniversario', 'WikiDex y Cultura Geek (Argentina, enlaza al sitio oficial es-MX)', 'https://www.wikidex.net/wiki/Celebraci%C3%B3n_30.%C2%BA_Aniversario_(TCG)'),
    'zsv10pt5': ('Fulgor Negro', 'The Pokémon Company (prensa, es-MX)', 'https://press.pokemon.com/es-MX/MEDIA-ALERT-Pokemon-Trading-Card-Game-Split-Expansion-Scarlet-VioletBl'),
    'rsv10pt5': ('Llama Blanca', 'The Pokémon Company (prensa, es-MX)', 'https://press.pokemon.com/es-MX/MEDIA-ALERT-Pokemon-Trading-Card-Game-Split-Expansion-Scarlet-VioletBl'),
    'me5': ('Tinieblas Umbrías', 'The Pokémon Company (prensa, es-MX)', 'https://press.pokemon.com/es-MX/MEDIA-ALERT-Mega-Darkrai-ex-and-Mega-Zeraora-ex-Debut-in-Pokemon-TCG-M'),
    'me6': ('Dominio Delta', 'WikiDex', 'https://www.wikidex.net/wiki/Megaevoluci%C3%B3n_(TCG):_Dominio_Delta'),
}
REVISION = {  # id: texto que se muestra en la colección
    'sv7': 'Número en revisión: algunas fichas oficiales muestran /175 y otras listas separan 142 + 33. Mostramos lo que dicen los datos de las cartas hasta cotejar la impresión.',
    'me5': 'Cartas base en revisión: las fuentes dicen 83 u 84. El total de 120 aparece en la lista oficial.',
    'sv3pt5': 'La edición japonesa (Pokémon Card 151) tiene otra numeración: llega a 210 con 165 cartas base. No es un error: cada idioma numera distinto.',
}
d = json.load(open(P, encoding='utf-8'))
n = 0
for e in d['expansiones']:
    if e['id'] in NOMBRES:
        nom, f, u = NOMBRES[e['id']]; e['latam'] = {'nombre': nom, 'fuente': f, 'url': u, 'consultado': '2026-12-19'}; n += 1
assert n == len(NOMBRES), n
for e in d['expansiones']:
    e.pop('revision', None)
    if e['id'] in REVISION: e['revision'] = {'texto': REVISION[e['id']], 'fuente': 'Tanda de investigación 03 (19/12/2026), bloques 01 y 05'}
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{n} nombres en español latinoamericano')
