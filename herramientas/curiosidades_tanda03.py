#!/usr/bin/env python3
"""Arma datos/curiosidades.json con los datos curiosos de la tanda 03 (paquete maestro del 19/12/2026):
bloque 02 (Kanto/Johto y formas), bloque 04 (Hoenn) y bloque 06 (Sinnoh e Hisui). Son textos de la Pokédex del mundo
Pokémon (ficción), redactados en voseo por la tanda, con su fuente. Se descartan los que no tienen fuente o cuyo número
no existe en la Pokédex de BRUNI. Uso: python3 herramientas/curiosidades_tanda03.py RUTA/02_TANDA_03_NUEVO"""
import csv, json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = sys.argv[1]
dex = json.load(open(os.path.join(R, 'datos', 'pokedex.json'), encoding='utf-8')); E = {e['n']: e for e in dex['especies']}
FORMA = {'normal': '', 'forma base': ''}
out, descartadas = {}, []
def sumar(n, forma, texto, url, nivel, ref):
    n = int(n)
    if n not in E or not url.strip(): descartadas.append(ref); return
    forma = FORMA.get(forma.strip().lower(), forma.strip())
    out.setdefault(str(n), []).append({'forma': forma, 'texto': texto.strip(), 'fuente': url.split('|')[0].strip(), 'nivel': nivel, 'ref': ref})
for r in csv.DictReader(open(os.path.join(B, '02_pokedex', '03_curiosidades_fichas.csv'), encoding='utf-8-sig')):
    sumar(r['numero'], r['forma'], r['dato_curioso'], r['fuente_url'], r['nivel_fuente'], 'T3-02-' + r['numero'] + (('-' + r['forma']) if r['forma'] != 'normal' else ''))
for r in csv.DictReader(open(os.path.join(B, '04_aprendizaje', '01_fichas_hoenn_curiosidades.csv'), encoding='utf-8-sig')):
    sumar(r['nacional'], r['contexto_forma'], r['curiosidad'], r['fuente_url'], r['nivel_fuente'], 'T3-' + r['id'])
for r in csv.DictReader(open(os.path.join(B, '06_sinnoh_hisui', '01_fichas_parciales.csv'), encoding='utf-8-sig')):
    sumar(r['nacional'], r['contexto_forma'], r['curiosidad'], r['fuente_url'], r['nivel_fuente'], 'T3-' + r['id'])
json.dump({'version': '2026-12-19', 'nota': 'Datos del mundo Pokémon según su Pokédex (ficción, no ciencia sobre animales reales). Tanda de investigación 03.',
           'especies': out}, open(os.path.join(R, 'datos', 'curiosidades.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(sum(len(v) for v in out.values()), 'curiosidades en', len(out), 'especies; descartadas:', descartadas)
