#!/usr/bin/env python3
"""Importa el catálogo de expansiones japonesas desde TCGdex cards-database (MIT), carpeta data-asia.
Uso: python3 herramientas/importar_japon.py datos/japon.json
Solo usa raw.githubusercontent.com (sin scraping de sitios). El listado de archivos no se puede pedir a la API de GitHub
desde la nube, así que se sondean los identificadores conocidos de cada serie; lo que no aparece queda en el informe de cobertura."""
import urllib.request, concurrent.futures as cf, json, re, sys, hashlib, datetime
B = 'https://raw.githubusercontent.com/tcgdex/cards-database/master/data-asia/'
HOY = datetime.date.today().isoformat()
SERIES = {  # carpeta: (prefijo, números) · orden cronológico de las eras japonesas
    'PMCG': ('PMCG', range(1, 7)), 'neo': ('neo', range(1, 5)), 'VS': ('VS', range(1, 3)), 'web': ('web', range(1, 3)),
    'e': ('E', range(1, 6)), 'ADV': ('ADV', range(1, 6)), 'PCG': ('PCG', range(1, 11)), 'DP': ('DP', range(1, 7)),
    'DPt': ('DPt', range(1, 5)), 'L': ('L', range(1, 4)), 'BW': ('BW', range(1, 10)), 'XY': ('XY', range(1, 12)),
    'SM': ('SM', range(1, 13)), 'S': ('S', range(1, 13)), 'SV': ('SV', range(1, 12)), 'M': ('M', range(1, 7))}
ERA = {'PMCG': 'Pokémon Card Game (clásica)', 'neo': 'neo', 'VS': 'VS', 'web': 'web', 'e': 'e-Card', 'ADV': 'ADV', 'PCG': 'PCG',
       'DP': 'DP (Diamante y Perla)', 'DPt': 'DPt (Platino)', 'L': 'LEGEND (HeartGold y SoulSilver)', 'BW': 'BW (Negro y Blanco)', 'XY': 'XY',
       'SM': 'SM (Sol y Luna)', 'S': 'S (Espada y Escudo)', 'SV': 'SV (Escarlata y Púrpura)', 'M': 'MEGA'}
SUF = ['', 'a', 'b', 'c', 'A', 'B', '+', 'p', 'P', 'K', 'L', 'D', 'H', 'S', 'V', 'M', 'W', 'R', 'I', 'F', 's']

def get(p):
    try:
        with urllib.request.urlopen(B + p, timeout=25) as r: return p, r.read().decode('utf-8')
    except Exception: return p, None

def campo(r, t):
    m = re.search(r, t, re.S); return m[1] if m else None

def main(salida):
    cands = [f'{s}/{pre}{n}{x}.ts' for s, (pre, rg) in SERIES.items() for n in rg for x in SUF]
    with cf.ThreadPoolExecutor(32) as ex: encontrados = {p: t for p, t in ex.map(get, cands) if t}
    sets = []
    for p, t in encontrados.items():
        ja = campo(r"ja:\s*['\"]([^'\"]+)['\"]", t)
        if not ja: continue  # archivo de otro idioma asiático sin nombre japonés
        carpeta = p.split('/')[0]
        fecha = campo(r"releaseDate:\s*'([^']+)'", t) or campo(r"releaseDate:\s*\{[^}]*?ja:\s*'([^']+)'", t)
        of = campo(r"official:\s*(\d+)", t)
        sets.append({'id': campo(r"id:\s*['\"]([^'\"]+)['\"]", t) or p.split('/')[1][:-3], 'nombreJa': ja, 'era': ERA[carpeta], 'eraId': carpeta,
                     'fecha': fecha, 'mercado': 'Japón', 'idioma': 'Japonés', 'numeradas': int(of) if of else None,
                     'secretas': None, 'estado': 'Contrastado con fuentes secundarias' if fecha and of else 'Pendiente de verificación',
                     'fuente': {'id': 'tcgdex', 'archivo': 'data-asia/' + p, 'sha': hashlib.sha256(t.encode()).hexdigest()[:16], 'consultado': HOY}})
    orden = list(SERIES)
    sets.sort(key=lambda s: (s['fecha'] or '9999', orden.index(s['eraId']), s['id']))
    cobertura = {'encontradas': len(sets), 'sinFecha': [s['id'] for s in sets if not s['fecha']],
                 'nota': 'Por ahora no incluye todavía High Class Packs con nombres especiales, mazos, promos, CP (Concept Packs) de XY ni subconjuntos. '
                         'Las secretas no figuran en TCGdex (solo la numeración impresa): quedan pendientes.'}
    json.dump({'version': 1, 'generado': HOY, 'cobertura': cobertura, 'expansiones': sets}, open(salida, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(sets), 'expansiones japonesas ·', len(cobertura['sinFecha']), 'sin fecha')

if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else 'datos/japon.json')
