# BRUNI Pokémon

Pokédex, colecciones de cartas y álbum para que los chicos aprendan Pokémon jugando. Funciona en celular, tablet y computadora, se puede instalar y se usa sin conexión.

**Abrir la app:** https://faviodelvalle.github.io/bruni-pokemon/

## Qué tiene
- Pokédex con los 1.025 Pokémon: ficha, tipos, evoluciones, fortalezas y debilidades, y todas sus cartas.
- 177 colecciones de cartas en inglés (1999–2026), con cantidades verificadas.
- Mi álbum: cartas que tengo, faltantes, repetidas, favoritas y progreso de cada colección.
- Escáner: sacale una foto a una carta y BRUNI la busca en el catálogo. La foto se lee en el propio dispositivo, sin enviarla a ningún lado.
- IQ Bruno Pokémon: preguntas y medallas.
- Modo infantil y avanzado, tema claro y oscuro, letra grande y lectura en voz alta.

## Cómo instalarla
- iPhone o iPad (Safari): Compartir → Agregar a inicio.
- Android (Chrome): menú → Instalar app.
- Computadora (Chrome o Edge): ícono de instalar en la barra de direcciones.

## Estructura
- `docs/`: el sitio publicado (GitHub Pages, rama `main`, carpeta `/docs`).
- `src/`: código de la app (`app.js` interfaz, `modelo.js` lógica, `sw.js` funcionamiento sin conexión).
- `datos/`: Pokédex, colecciones y cartas.
- `herramientas/`: `generar_datos.py` (regenera los datos desde las fuentes) y `construir.py` (arma el sitio).
- `pruebas/`: pruebas del modelo y de la interfaz (Playwright + axe).

## Fuentes
PokéAPI (dataset CSV), Pokémon TCG Data y TCGdex. Lector de texto: Tesseract.js y sus datos de idioma (licencia Apache-2.0). Las imágenes de Pokémon y de cartas se muestran como referencia desde sus fuentes públicas; no se copian. Pokémon y sus nombres son marcas de Nintendo, Creatures, GAME FREAK y The Pokémon Company. Proyecto personal y familiar, sin publicidad ni compras.
