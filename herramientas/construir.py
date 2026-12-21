#!/usr/bin/env python3
"""Arma las dos salidas de BRUNI Pokémon:
  dist/pwa/      web instalable (index.html + manifest + service worker + datos + fuentes + íconos)
  dist/artifact/ página de vista previa embebida (mismos datos al lado, sin service worker)"""
import os, shutil
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = lambda *p: os.path.join(R, 'src', *p)
css = open(S('estilos.css'), encoding='utf-8').read()
js = open(S('modelo.js'), encoding='utf-8').read() + '\n' + open(S('motor.js'), encoding='utf-8').read() + '\n' + open(S('app.js'), encoding='utf-8').read()
ilus = open(S('ilustraciones.svg'), encoding='utf-8').read().split('-->', 1)[1].strip()  # ilustraciones propias (símbolos SVG)
base = open(S('plantilla.html'), encoding='utf-8').read().replace('/*CSS*/', css).replace('/*JS*/', js).replace('<!--ILUSTRACIONES-->', ilus)
pwa_head = ('<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="iconos/icono-192.png">\n'
            '<link rel="apple-touch-icon" href="iconos/icono-180.png">\n'
            '<link rel="preload" href="fuentes/nunito.woff2" as="font" type="font/woff2" crossorigin>\n'
            '<link rel="preload" href="fuentes/fredoka.woff2" as="font" type="font/woff2" crossorigin>\n<meta name="apple-mobile-web-app-capable" content="yes">\n'
            '<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="BRUNI">')
for destino, cabeza in (('pwa', pwa_head), ('artifact', '')):
    d = os.path.join(R, 'dist', destino)
    shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(os.path.join(R, 'datos'), os.path.join(d, 'datos'))
    shutil.copytree(S('fuentes'), os.path.join(d, 'fuentes'))
    shutil.copytree(S('iq'), os.path.join(d, 'iq'))
    shutil.copytree(S('ilus'), os.path.join(d, 'ilus'))  # ilustraciones de BRUNI (fondos y expresiones de Bruni, WebP sin metadatos)
    if destino == 'pwa':  # escáner: lector de texto local (Tesseract.js, Apache-2.0) + identificador, construidos desde pokemon-bruno/codigo
        os.makedirs(os.path.join(d, 'escaner'))
        shutil.copy(S('escaner', 'escaner.js'), os.path.join(d, 'escaner'))
        shutil.copytree(S('escaner', 'ocr'), os.path.join(d, 'ocr'))  # el lector busca ocr/ junto a index.html  # IQ Bruno Pokémon (copia construida desde iq-bruno-pokemon/dist)
    html = base.replace('<!--PWA-->', cabeza)
    if destino == 'artifact':  # el visor de artifacts agrega su propio esqueleto
        html = html.split('<head>', 1)[1].replace('</head>', '').replace('<body>', '').replace('</body>', '').replace('</html>', '')
        html = html.replace('<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n', '')
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html)
    if destino == 'pwa':
        shutil.copy(S('sw.js'), d); shutil.copy(S('manifest.webmanifest'), d)
        shutil.copytree(S('iconos'), os.path.join(d, 'iconos'))
print('ok')
