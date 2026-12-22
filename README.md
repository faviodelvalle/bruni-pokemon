# BRUNI Pokémon

Pokédex, historia, cartas, colección y academia para que los chicos aprendan Pokémon jugando. Funciona en celular, tablet y computadora, se puede instalar y se usa sin conexión.

**Abrir la app:** https://faviodelvalle.github.io/bruni-pokemon/

## Qué tiene
Seis áreas desde el inicio: **Pokédex, Historia Pokémon, Universo de cartas, Mi colección, Academia y Jugar TCG** (partida guiada con Bruni: Pikachu contra Psyduck; y partida libre contra la computadora con dos mazos de práctica de 20 cartas y 3 Premios, reglas oficiales, ataques con efectos (monedas, parálisis, protección) traducidos de cada carta y pistas de Bruni, con el motor en `src/motor.js` y sus pruebas en `pruebas/motor.test.cjs`; modo desafío con 5 situaciones para resolver y modo familiar para dos jugadores en el mismo dispositivo; inicio con «Seguí donde quedaste», resumen para chicos en cada ficha de la Pokédex y capítulos de Historia marcados como leídos). Cada área tiene una guía «¿Cómo funciona?».

«¿Qué trae cada producto?» (en Universo de cartas): sobre de Escarlata y Púrpura, Elite Trainer Box de Escarlata y Púrpura y Battle Academy 2024, cada uno con su fuente (`datos/historia.json`, sección `productos`).
- Historia: cómo nació Pokémon contado para chicos y para adultos, línea de tiempo (videojuegos, anime, cartas de Japón e internacionales, empresa) y las 9 generaciones. Cada dato muestra su fuente y su estado de verificación.
- Universo de cartas: catálogo internacional y catálogo japonés (en construcción, importado de TCGdex).
- Academia: «Aprender a jugar» (10 niveles del juego de cartas con explicaciones simples, ejercicios y progreso guardado), álbum Pokémon 151 (especies y cartas), academia de los 18 tipos de los videojuegos (y en qué se diferencian de los 11 tipos de energía del juego de cartas), «¿Probable o imposible?» (juego de 8 rondas con una bolsa de fichas para entender qué es imposible, poco probable, muy probable o seguro), «Rarezas de las cartas» (los 8 símbolos de rareza con su fuente y, para cada colección, cuántas cartas hay de cada rareza y cuáles son las más difíciles, contado de los datos) e IQ Bruno.
- Fuentes y verificación: qué afirmaciones del informe BRUNI-INC-002 coinciden con las fuentes, cuáles se corrigieron y cuáles siguen pendientes.
- Pokédex con los 1.025 Pokémon: ficha, tipos, evoluciones, fortalezas y debilidades, y todas sus cartas (de a 24, con orden «más nuevas» o «más antiguas» primero). La búsqueda acepta «#25» o «N.º 25» y, si un chico escribe mal el nombre («picachu», «charisard»), sugiere los Pokémon parecidos. «Pokémon sorpresa» abre uno al azar (respeta el tipo y la generación elegidos).
- Carga liviana: al abrir solo se bajan la Pokédex y las colecciones; el índice de cartas se pide cuando hace falta. «Ahorro de datos» (en Más) usa imágenes chicas en las listas y se activa solo si el celular pide ahorrar datos.
- 177 colecciones de cartas en inglés (1999–2026), con cantidades verificadas. Cada carta tiene «Bruni te cuenta» (colección, año, tipo en las cartas, tipo del Pokémon y rareza, con «Escuchar») y su subtipo en español (Básico, Fase 1, Partidario, Objeto…).
- Mi álbum: cartas que tengo, faltantes, repetidas, favoritas y progreso de cada colección.
- Escáner: sacale una foto a una carta y BRUNI la busca en el catálogo. Al encontrarla dice de qué colección y de qué año es, qué tipo de carta es, su tipo en las cartas y el tipo del Pokémon en los videojuegos (con «Escuchar»). La foto se lee en el propio dispositivo, sin enviarla a ningún lado.
- ¿Cuánto vale? (v0.18.0): en el escáner y en cada carta, el precio promedio de TCGplayer (EE. UU., dólares) y Cardmarket (Europa, euros, pasado a dólares), con el equivalente en pesos (dólar oficial), selector de variante (normal, holo, reverse) y enlaces a TCGplayer, Cardmarket y las ventas reales de eBay. Los precios llegan de TCGdex (`api.tcgdex.net`, gratis y sin clave); el euro, de Frankfurter (Banco Central Europeo) y el dólar, de DolarApi. Se guardan 24 h en el dispositivo y, sin conexión, se muestra el último guardado. La correspondencia de cada carta con TCGdex está en `datos/precios-ids.json` (20.685 de 20.776 cartas, comprobadas por número y nombre; las demás quedan sin precio en vez de mostrar el de otra carta).
- Lector que busca la carta (v0.19.0): si la carta quedó chica o lejos en la foto, BRUNI prueba con recortes centrados cada vez más chicos (con toda la resolución de la foto) y aclara las fotos oscuras antes de leerlas; se queda con el mejor resultado.
- Cámara con marco (v0.19.0): «Abrir la cámara» en el escáner muestra la cámara dentro de BRUNI con un marco del tamaño de la carta y avisos en vivo («Falta luz», «Poné la carta dentro del marco», «Quedate quieto», «Alejala un poquito»), botón de linterna si el celular lo permite y foto automática cuando la carta está bien (se puede apagar). Si el navegador no deja usar la cámara, queda la del sistema.
- ¿Es original? (#original, #original-<carta>): 10 pruebas para chicos con su fuente (Cardmarket, Wargamer): tilde de Pokémon, nombre, PS (el máximo del catálogo es 380), número de la colección, símbolos, letra, dorso, textura, borde y linterna. El escáner avisa señales en la foto (PS imposibles, «2nd edition», número o PS que no coinciden con la carta), aclarando que una foto no alcanza para asegurar que es original.
- ¿En qué estado está? (#estado-<carta>): 5 preguntas (centrado, esquinas, bordes, superficie, dobleces) con la escala de PSA; da un porcentaje de conservación y a qué nota de PSA se parece. Es una estimación orientativa, no una nota oficial; queda guardada en la ficha de la carta.
- Mi carrito (#carrito, ícono en la cabecera con el número de cartas): el chico agrega cada carta que escanea, suma o resta copias, la quita o vacía el carrito, y ve el total en dólares y pesos. No compra ni vende nada; se guarda en el dispositivo.
- IQ Bruno Pokémon: 792 preguntas verificadas con fuente (incluye Historia Pokémon y «¿Quién es ese Pokémon?» con siluetas), Camino de aprendizaje desde cero (8 etapas con fichas y preguntas), Ruleta de Bruni (girá y juntá las 6 estrellas de los temas), Duelo en familia (dos jugadores por turnos en un mismo dispositivo), rachas, días seguidos, ayuda de Bruni, medallas, test de conocimiento con gráfico de evolución, diploma imprimible y Repaso de Bruni (las preguntas falladas vuelven hoy y en 1, 3 y 7 días) y modo «Para los más chicos» (6 y 7 años: fáciles, letra grande y lectura en voz alta). Código fuente en `iq/` (`python3 iq/herramientas/construir.py` arma `src/iq/index.html`).
- Modo infantil y avanzado, tema claro y oscuro, letra grande y lectura en voz alta.

## Diseño «mundo de aventuras» (v0.14.0)
Inicio con paisaje de playa, Bruni saludando y tarjetas de colores de dos por fila (Pokédex, IQ Bruno, Cartas, Mi colección, Historia, Academia, Jugar TCG y Mapa de aventura); cada área abre con su paisaje y una expresión de Bruni. Ilustraciones en `src/ilus/` (fondos y 8 expresiones de Bruni, WebP sin metadatos) y `src/ilustraciones.svg` (íconos ilustrados propios). «Mapa de aventura» (#mapa): 7 estaciones de aprendizaje con su avance.

## Juegos para pensar y diplomas (v0.14.2–v0.14.9)
- Detective de evoluciones (#detective): ¿en qué evoluciona? / ¿de quién viene? (Kanto o todos) y «Ordenar familias» (familias de tres sin ramas). Respuestas tomadas del campo `de` de la Pokédex.
- Dos pistas, un Pokémon (#pistas): región y, si se pide, uno de sus tipos; solo una de las tres opciones cumple las dos pistas.
- Comparar Pokémon (#comparar-A-B): altura, peso, generación, etapa y ventajas de tipo de los videojuegos, sin declarar un «mejor».
- Mis descubrimientos (#descubrimientos): Pokémon cuyas fichas abrió el chico y un reto voluntario de 3 preguntas de tipos, sin rachas.
- Mis diplomas (#diplomas): 7 diplomitas por tema con progreso real e impresión; no miden la inteligencia ni piden compras.
- Tema oscuro revisado con axe en todas las pantallas.
- Ilustraciones propias de la tanda 02: 18 tipos (`src/ilus/tipos/`, Academia de tipos) y 10 medallas (`src/ilus/medallas/`, diplomas), WebP sin metadatos. Historia: 9 hitos nuevos (remakes y el JCC en español de Latinoamérica, 2025).
- Retos (#retos) en la barra inferior; Glosario de Bruni (#glosario, 60 palabras, `herramientas/importar_glosario.py`).

## Conteo de visitas
Anónimo y apagado por defecto: si `CONTEO` en `src/app.js` tiene el código de una cuenta gratuita de GoatCounter, se cuenta una visita por sección (solo el nombre de la sección, sin cookies ni datos del chico ni del dispositivo, y respetando «No rastrear»).

## Cómo instalarla
- iPhone o iPad (Safari): Compartir → Agregar a inicio.
- Android (Chrome): menú → Instalar app.
- Computadora (Chrome o Edge): ícono de instalar en la barra de direcciones.

## Estructura
- `docs/`: el sitio publicado (GitHub Pages, rama `main`, carpeta `/docs`).
- `src/`: código de la app (`app.js` interfaz, `modelo.js` lógica, `sw.js` funcionamiento sin conexión).
- `datos/`: Pokédex, colecciones y cartas; `historia.json` (fuentes, origen, hitos, generaciones, verificación) y `japon.json` (expansiones japonesas con procedencia).
- `herramientas/`: `generar_datos.py` (regenera los datos desde las fuentes), `importar_japon.py` (catálogo japonés desde TCGdex), `generar_historia.py` (historia y verificación), `corregir_fechas.py` (fechas exactas de la era EX), `nombrar_formas.py` (nombres legibles de formas alternativas), `nombres_latam.py` (nombres de las expansiones en español de Latinoamérica, solo los comprobados), `precios_ids.py` (arma `datos/precios-ids.json`: id de cada carta en TCGdex para pedir su precio) y `construir.py` (arma el sitio).
- `pruebas/`: pruebas del modelo y de la interfaz (Playwright + axe); `reales.playwright.cjs` corre el lector de verdad sobre fotos reales de cartas (MOTOR=webkit para el motor de Safari; esperados en `pruebas/fixtures/reales-esperados.json`, fotos en la carpeta del proyecto `pokemon-bruno/pruebas-reales/originales`); `camara-real.playwright.cjs` hace lo mismo pasando la foto por la cámara con marco; `original.playwright.cjs` prueba ¿Es original?, estado y la cámara (cámara falsa de Chromium con un video armado con ffmpeg); `precios.playwright.cjs` prueba precios y carrito en 11 tamaños de pantalla con respuestas fijas (agregar `real` al final para pedir también un precio de verdad).

## Fuentes
PokéAPI (dataset CSV), Pokémon TCG Data y TCGdex. Precios: TCGdex (promedios de TCGplayer y Cardmarket), Frankfurter y DolarApi. Lector de texto: Tesseract.js y sus datos de idioma (licencia Apache-2.0). Las imágenes de Pokémon y de cartas se muestran como referencia desde sus fuentes públicas; no se copian. Pokémon y sus nombres son marcas de Nintendo, Creatures, GAME FREAK y The Pokémon Company. Proyecto personal y familiar, sin publicidad ni compras.
