#!/usr/bin/env python3
"""Arma IQ Bruno Pokémon en un solo HTML dentro de BRUNI: src/iq/index.html (después herramientas/construir.py lo copia a docs/iq/).
Uso (desde la raíz del repositorio): python3 iq/herramientas/construir.py"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lee = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
datos = json.load(open(os.path.join(R, 'datos/banco-preguntas.v2.json'), encoding='utf-8'))
for q in datos['preguntas']:
    for k in ('historial', 'edad', 'idioma', 'estado', 'revisionHumana', 'version'):
        q.pop(k, None)  # quedan en el JSON fuente; la interfaz no los usa
    q['fuente'] = {k: v for k, v in q['fuente'].items() if k in ('nombre', 'url')}
js_datos = 'window.IQ_DATOS=' + json.dumps(datos, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';'
cuerpo = (lee('src/plantilla.html').replace('/*CSS*/', lee('src/estilos.css')).replace('/*DATOS*/', js_datos)
          .replace('/*TEXTOS*/', lee('src/i18n/es.js')).replace('/*MOTOR*/', lee('src/motor.js')).replace('/*APP*/', lee('src/app.js')))
completo = ('<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            '<style>body{margin:0}[hidden]{display:none!important}img{max-width:100%}</style>\n</head>\n<body>\n' + cuerpo + '\n</body>\n</html>\n')
assert 'window.claude' not in completo, 'la web pública no debe depender de herramientas de vista previa'
salida = os.path.join(os.path.dirname(R), 'src', 'iq', 'index.html')
open(salida, 'w', encoding='utf-8').write(completo)
print('OK', os.path.relpath(salida, os.path.dirname(R)), len(completo.encode()) // 1024, 'KB')
