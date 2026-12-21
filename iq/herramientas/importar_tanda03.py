#!/usr/bin/env python3
"""Suma al banco de IQ Bruno las preguntas nuevas de la tanda 03 (paquete maestro del 19/12/2026, B250–B425).
Una sola vía de importación: 03_CONSOLIDADO/PREGUNTAS_NUEVAS_B250_B425.csv (nunca los seis CSV de los bloques).
Criterio (igual que las tandas anteriores): se conserva el ID de origen (campo informe 'T3-Bxxx'), la fuente y su nivel;
se descartan las que repiten un concepto del banco, las que dependen de fechas futuras que pueden cambiar y las que no
enseñan algo útil a un chico. Las preguntas de cartas con número y PS se cotejaron con datos/cartas de BRUNI (ver COTEJO).
Uso: python3 iq/herramientas/importar_tanda03.py RUTA/PREGUNTAS_NUEVAS_B250_B425.csv   (se puede correr más de una vez)"""
import csv, json, os, re, sys
from urllib.parse import urlparse
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BANCO = os.path.join(R, 'iq', 'datos', 'banco-preguntas.v2.json')
DIF = {'facil': 'facil', 'media': 'intermedio', 'medio': 'intermedio', 'dificil': 'avanzado', 'difícil': 'avanzado'}
DESCARTAR = {
    'B274': 'no enseña un dato útil para chicos (cuenta resultados de un buscador)',
    'B279': 'depende de un calendario futuro (2027) que puede cambiar',
    'B343': 'repite el concepto de IQB-0307 (Pokémon GO salió en 2016)',
    'B344': 'depende de una fecha de estreno futura que puede cambiar',
}
# Cotejadas con datos/cartas de BRUNI (número, PS, rareza y «evoluciona de») el 19/12/2026: todas coinciden.
COTEJO = {'B261': 'zsv10pt5-67', 'B270': 'me2pt5-269', 'B271': 'me6-141', 'B272': 'me55-152', 'B380': 'sv6pt5-99', 'B381': 'me2-53',
          'B382': 'sv8-252', 'B392': 'sv4pt5-245 y sv9-1', 'B393': 'me1-188', 'B400': 'sv4pt5-245', 'B401': 'rsv10pt5-173', 'B402': 'me3-121', 'B403': 'me1-188'}
REGLAS = re.compile(r'baraja|Banca|turno|Premio|Energías de tu mano|Debilidad|activos|PS|Partidario|Estadio con otro|ataque normal|AS TÁCTICO|grandes grupos|Teracristal', re.I)
NOMBRE = {'pokemon.com': 'Pokémon (sitio oficial)', 'press.pokemon.com': 'Pokémon (sala de prensa)', 'parents.pokemon.com': 'Pokémon para familias (oficial)',
          'tcg.pokemon.com': 'JCC Pokémon (oficial)', 'pokemon.co.jp': 'The Pokémon Company (Japón)', 'bulbapedia.bulbagarden.net': 'Bulbapedia',
          'serebii.net': 'Serebii', 'pokemondb.net': 'Pokémon Database', 'wikidex.net': 'WikiDex'}

def categoria(f):
    t, p = f['tema'], f['pregunta']
    if t == 'cartas': return 'Colecciones de cartas', 'Reglas del juego' if REGLAS.search(p) else 'Expansiones y cartas'
    if t == 'anime': return 'Historia Pokémon', 'Anime y series'
    if t == 'historia': return 'Historia Pokémon', 'Videojuegos y medios'
    if t == 'curiosidad': return 'Datos curiosos Pokémon', 'Pokédex de ' + f['region']
    if t == 'tipos': return 'Tipos y habilidades', 'Formas regionales y Mega'
    if t == 'evolución': return 'Evoluciones', 'Evolución según el juego'
    if t == 'región': return 'Regiones', 'Sinnoh e Hisui'
    raise ValueError(t)

def fuente(f):
    urls = [u.strip() for u in f['fuente_url'].split('|') if u.strip()]
    dom = urlparse(urls[0]).netloc.replace('www.', '')
    nom = NOMBRE.get(dom) or next((v for k, v in NOMBRE.items() if dom.endswith(k)), dom)
    return {'nombre': nom, 'url': urls[0], 'dataset': urls[1:], 'nivel': f['nivel_fuente'],
            'licencia': 'Fuente oficial; se cita, no se copia' if f['nivel_fuente'] == 'oficial' else 'Fuente secundaria comunitaria; se cita, no se copia'}

banco = json.load(open(BANCO, encoding='utf-8')); qs = banco['preguntas']
ya = {q.get('informe') for q in qs}; enunciados = {q['enunciado'] for q in qs}
n = max(int(q['id'].split('-')[1]) for q in qs); sumadas, descartadas = [], {}
for f in csv.DictReader(open(sys.argv[1], encoding='utf-8-sig')):
    ref = f['id']
    if ref in DESCARTAR: descartadas[ref] = DESCARTAR[ref]; continue
    if 'T3-' + ref in ya: continue
    cat, sub = categoria(f)
    ops = [f[k].strip() for k in 'ABCD']; ok = 'ABCD'.index(f['correcta'])
    if f['tema'] == 'tipos': ops = [' y '.join(x.strip() for x in o.split('/')) for o in ops]
    assert len(set(ops)) == 4, ref
    if f['pregunta'] in enunciados: descartadas[ref] = 'enunciado repetido'; continue
    expl = f['explicacion_para_chicos'].strip()
    if ops[ok] not in expl: expl = f'La respuesta es «{ops[ok]}». {expl}'
    n += 1; sumadas.append(ref); enunciados.add(f['pregunta'])
    hist = [{'fecha': '2026-12-19', 'cambio': f'Sumada de la tanda de investigación 03 ({ref})' + (f'; cotejada con la carta {COTEJO[ref]} de BRUNI' if ref in COTEJO else '')}]
    qs.append({'id': 'IQB-%04d' % n, 'categoria': cat, 'subcategoria': sub, 'dificultad': DIF[f['nivel']], 'edad': '6-12', 'idioma': 'es', 'tipo': 'multiple',
               'enunciado': f['pregunta'].strip(), 'opciones': ops, 'correcta': ok, 'explicacion': expl, 'imagen': None, 'fuente': fuente(f),
               'fechaVerificacion': f['fecha_consulta'], 'estado': 'verificada-con-fuente', 'revisionHumana': 'pendiente',
               'etiquetas': [f['tema'], f['region'].lower()], 'version': 1, 'informe': 'T3-' + ref, 'historial': hist})
banco['meta']['total'] = len(qs)
banco['meta']['tanda03'] = {'fecha': '2026-12-19', 'via': '03_CONSOLIDADO/PREGUNTAS_NUEVAS_B250_B425.csv', 'sumadas': sumadas or banco['meta'].get('tanda03', {}).get('sumadas', []),
                            'descartadas': descartadas, 'cotejadasConCartas': sorted(COTEJO), 'nota': 'B135/B139 de la tanda 02: en el banco solo está B135 (IQB-0688); B139 no se importó, no hay repetición.'}
json.dump(banco, open(BANCO, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{len(sumadas)} preguntas nuevas; descartadas {len(descartadas)}; banco: {len(qs)}')
for k, v in descartadas.items(): print(' ', k, v)
