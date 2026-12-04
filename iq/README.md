# IQ Bruno Pokémon (dentro de BRUNI)

Desde el 4/12/2026 el código fuente de la trivia vive en esta carpeta del repositorio de BRUNI.

- `src/`: motor (`motor.js`), interfaz (`app.js`), estilos, textos (`i18n/es.js`) y plantilla.
- `datos/banco-preguntas.v1.json`: las 126 preguntas originales. `datos/banco-preguntas.v2.json`: banco en uso (578 preguntas).
- `herramientas/ampliar_banco.py <carpeta CSV de PokéAPI>`: genera el v2 desde el v1 + PokéAPI (commit fijo) + `datos/historia.json` + `datos/colecciones.json`. Cada respuesta sale del dato y los distractores se comprueban contra la misma fuente.
- `herramientas/construir.py`: arma `src/iq/index.html` (después se copia a `docs/iq/`).
- `pruebas/motor.test.cjs` (34 pruebas) y `pruebas/interfaz.playwright.cjs <html> <capturas> <axe.min.js>` (1.681 comprobaciones en 12 tamaños, teclado, tema oscuro, axe WCAG 2.2 AA, ruleta completa, ayuda, siluetas y duelo).

Tanda 1 de mejora continua (4/12/2026): Ruleta de Bruni (6 temas, una estrella por tema), rachas de respuestas, días seguidos, ayuda de Bruni (quita dos respuestas incorrectas), 4 medallas nuevas, categoría Historia Pokémon, el modo «Preguntados Pokémon» pasa a llamarse «Cuatro opciones» (sin marcas de terceros) y la mascota es Bruni, como en toda la app.

Tanda 2 (4/12/2026): «¿Quién es ese Pokémon?» (69 siluetas con la ilustración oficial de PokeAPI/sprites, la misma que muestra la Pokédex de BRUNI; sin conexión se omiten), tipos de Pokémon famosos de las generaciones II a IX, evoluciones de Eevee, etapas finales de los iniciales, legendarios verdadero o falso y la medalla Ojo de entrenador. Banco: 500 preguntas.

Tanda 3 (4/12/2026): Duelo en familia en lugar de «Jugar con amigos» (Próximamente): dos apodos, 3, 5 o 10 preguntas por jugador, turnos alternados en el mismo dispositivo, sin reloj ni internet, no suma XP al perfil, revancha y medalla Duelo en familia.
Tanda 4 (4/12/2026): diploma imprimible (#diploma, desde Medallas y Progreso): nivel, datos aprendidos, medallas ganadas, temas dominados, fecha y firma de Bruni; solo lleva el apodo; entra en una hoja A4 o carta, también en tema oscuro y con texto grande.
Tanda 5 (4/12/2026): Repaso de Bruni (repetición espaciada por cajas): la pregunta fallada vuelve hoy y, al acertarla, en 1, 3 y 7 días; tarjeta con contador en Inicio y Jugar, aviso después de responder y medalla Memoria de Bruni (5 repasadas). Los progresos guardados antes también entran al repaso.
Tanda 6 (4/12/2026): modo «Para los más chicos» (Inicio y Jugar): 5 preguntas fáciles sin fechas ni colecciones de cartas (filtro chicos en el motor), letra y botones más grandes, 2 ayudas, Bruni lee sola cada pregunta y la explicación (si la lectura en voz alta está activada).
Tanda 7 (4/12/2026): 42 preguntas nuevas «Según la Pokédex, ¿de qué color es…?» (dato color_id de PokéAPI; solo Pokémon cuyo color coincide claramente con su dibujo y distractores que no se parecen). 18 son fáciles y entran en el modo para los más chicos. Banco: 542 preguntas; los IDs anteriores no cambiaron.
Tanda 8 (4/12/2026): 36 preguntas «¿Cuál de estos es…?» con 4 imágenes como respuestas (ilustración oficial de PokeAPI/sprites; distractores de otra familia y otro color). El nombre aparece al responder, la voz lee solo la pregunta y sin conexión se excluyen; si una imagen no carga se muestra el nombre. Revisión humana de FAVIO de 33 preguntas (campo revisionHumana) y corrección de un distractor de IQB-0302. Banco: 578.
Tanda 9 (4/12/2026): test de conocimiento (#test): el día 1 se ofrece en Inicio; 12 preguntas, 2 por tema de la ruleta (fácil e intermedia), sin imágenes, distintas en cada repetición mientras haya; no suma XP ni toca el repaso. Resultado por tema y, en Progreso, gráfico de evolución y tabla primer test contra último. Medalla Me superé.
Tanda 10 (4/12/2026): Camino de aprendizaje desde cero (#camino, en Inicio y Aprender): 8 etapas en orden (origen, Pokédex, tipos, fuerzas, evoluciones, mundo, curiosidades e historia); cada una enseña 5 fichas con datos verificados del banco y luego 5 preguntas; con 4 de 5 se abre la siguiente. Medalla Camino completo.
Tanda 11 (4/12/2026): pantalla de juego compacta (pedido de FAVIO): en celular y tablet se ocultan las pestañas mientras se juega, el encabezado y los botones se achican, «Siguiente» queda fijo abajo y la explicación se acerca sola; en escritorio y celular horizontal, pregunta a la izquierda y respuestas a la derecha. Bruni animado en la tarjeta de la pregunta (salta al acertar, piensa al errar; sin movimiento si se pide reducirlo). Medido en 9 tamaños: en 390×664 la pregunta y las 4 opciones entran sin deslizar.

---

Historial del MVP (v0.1.0, 2/12/2026):

# IQ Bruno Pokémon · v0.1.0 (Fase 1, MVP)

Subproyecto independiente de Pokémon Bruno. No toca ni depende de BRUNI Colección (`/mnt/project-files/pokemon-bruno/` sigue intacto).


## Estructura

| Carpeta | Contenido |
|---|---|
| `src/motor.js` | Motor de preguntas, XP, niveles, medallas, repaso y validación del banco (sin interfaz, probado en Node). |
| `src/app.js` | Interfaz: vistas, navegación por hash, accesibilidad, voz, almacenamiento local (adaptador reemplazable por IndexedDB). |
| `src/estilos.css` | Sistema visual (tokens de color claro/oscuro, Mobile First: 1 columna celular, 2 tablet, panel lateral escritorio). |
| `src/i18n/es.js` | Textos en español; agregar `en.js` / `pt.js` con las mismas claves. |
| `src/plantilla.html` | Esqueleto que se completa al construir. |
| `datos/banco-preguntas.v1.json` | Banco de 126 preguntas + enciclopedia (163 Pokémon) + 24 colecciones de cartas. Esquema por pregunta: id, categoría, subcategoría, dificultad, edad, idioma, tipo, enunciado, opciones, correcta, explicación, imagen, fuente (nombre, url, dataset, licencia), fechaVerificacion, estado, revisionHumana, etiquetas, version, historial. |
| `herramientas/generar_banco.py` | Regenera el banco desde los datos de origen (reproducible, semilla fija). |
| `herramientas/construir.py` | Arma `dist/` en un único HTML. |
| `pruebas/` | `motor.test.cjs` (21 pruebas unitarias) e `interfaz.playwright.cjs` (Playwright + axe-core). |
| `capturas/` | Capturas de referencia para regresión visual. |

## Comandos

```
python3 herramientas/construir.py
node pruebas/motor.test.cjs
node pruebas/interfaz.playwright.cjs dist/iq-bruno-pokemon.html capturas/ <ruta a axe.min.js>
python3 herramientas/generar_banco.py <csv de PokeAPI> <ts de TCGdex> datos/banco-preguntas.v1.json
```

## Informe de avance (sección 29)

**Versión:** 0.1.0 · 2 de diciembre de 2026.

**Desarrollado (funciona y está probado):**
- Pantalla principal con alias, nivel, XP, continuar aprendiendo, desafío opcional del día, 9 áreas, categorías y últimos conocimientos.
- Motor de preguntas: 4 opciones y verdadero/falso, una por pantalla, categoría, número, barra de progreso, escuchar pregunta y explicación (voz del navegador), devolución con icono + texto (no solo color), explicación y fuente en cada respuesta, sin mensajes humillantes.
- Modos: Desafío combinado, Preguntados, Verdadero o falso, Experto en cartas, desafío del día, mini desafíos por categoría y por Pokémon, repaso de falladas.
- Dificultad manual (fácil, intermedio, avanzado, mezclada). Repaso: hasta 30 % de cada partida son preguntas falladas antes; nunca se repite una pregunta en la misma partida.
- XP 10/15/20 solo la primera vez que se acierta una pregunta (no se puede "farmear"). Niveles 0/500/1.500/3.000/5.000.
- 8 medallas del plan con progreso visible.
- Progreso por categoría (sin empezar, en curso, para practicar, dominada).
- Enciclopedia (vista previa, adelanto de Fase 2): búsqueda, filtro por tipo y generación, favoritos, desafío desde la ficha.
- Colecciones: línea de tiempo de 24 colecciones en inglés con fecha y cantidad de cartas.
- Configuración familiar: apodo (saneado, 20 caracteres), voz, animaciones, sonidos (apagados por defecto), tamaño de texto, tema claro/oscuro, borrar todo con confirmación.
- Guardado local en el navegador. No se envía nada a internet.

**Propuesto, no desarrollado:** jugar con amigos (pantalla informativa), diplomas descargables, panel de administración, IndexedDB/PWA sin conexión, inglés y portugués, memoria visual, orden cronológico interactivo, "¿Quién es ese Pokémon?" con imágenes autorizadas.

**Preguntas verificadas:** 126 (95 de cuatro opciones, 31 de verdadero/falso; 38 fáciles, 58 intermedias, 30 avanzadas) en 9 categorías. Cada respuesta correcta sale del dato de la fuente y los distractores se comprueban contra el mismo dataset. Revisé manualmente las 126. Estado `verificada-con-fuente`, `revisionHumana: pendiente` (falta la revisión de FAVIO).

**Fuentes:**
- PokéAPI, dataset CSV oficial del repositorio PokeAPI/pokeapi, commit `a0bad27a1c9d97667a3e7f863f55a6a557b1d6cb`. La API `pokeapi.co` está bloqueada en la red de la nube, pero el dataset es el mismo del que se alimenta la API.
- TCGdex cards-database (licencia MIT), commit `f4c5c759a18d154fba6de71d96c49a56eac73602`. Solo datos de texto (fechas en inglés, cantidad de cartas). Sin imágenes.
- Bulbapedia también está bloqueada desde la nube y no se usó.

**Pruebas ejecutadas:**
- Unitarias del motor y del banco: 21 de 21 aprobadas.
- Playwright en Chromium: 1.075 de 1.075 comprobaciones aprobadas. 14 vistas en 320, 375, 390, 430, 768, 1024, 1280, 1440 y 1920 px, más 667×375, 844×390 y 1024×768 en horizontal. Comprueba: sin scroll horizontal, sin textos cortados, sin elementos superpuestos, objetivos táctiles de 48 px o más, letra de 14 px o más, sin errores de consola y axe-core WCAG 2.0/2.1/2.2 AA sin violaciones. También el flujo completo con teclado, el guardado tras recargar, los ajustes, el tema oscuro, el texto grande, la enciclopedia, el diálogo de salida y el borrado.
- **No ejecutadas:** WebKit (Safari) y Firefox no están instalados en el entorno, ni hay dispositivos iOS/Android reales. Falta una prueba manual en el iPhone/Android de la familia.

**Errores pendientes:** ninguno conocido en Chromium.

**Limitaciones:**
- El progreso vive en un solo navegador. Si se borran los datos del sitio, se pierde.
- Con 126 preguntas se llega a unos 1.900 XP (nivel Entrenador). Experto y Maestro Pokémon necesitan más preguntas.
- Las regiones aparecen con su nombre en inglés (PokéAPI no tiene el nombre en español; por ejemplo, Unova = Teselia).
- Las fechas de cartas son de lanzamiento en inglés; los lanzamientos japoneses aún no están cargados.
- Las tipografías Fredoka/Nunito vienen de Google Fonts; sin conexión se usa la fuente del sistema.
- No hay imágenes de Pokémon (por derechos). Se usan iconos propios y una mascota original, Bru el búho.

**Decisiones técnicas:**
- HTML, CSS y JavaScript sin framework, en un solo archivo: costo cero, funciona sin servidor. El motor está separado de la interfaz, así que migrar a Vite + TypeScript (o Svelte, como recomendó la auditoría) no requiere reescribir la lógica.
- Banco en JSON versionado y generado por script reproducible, con procedencia (commit) en cada pregunta.
- localStorage detrás de un adaptador (`Almacen`) para cambiar después a IndexedDB.

**Próximas acciones:** revisión humana de las 126 preguntas por FAVIO; prueba en dispositivos reales; Fase 2 (500 preguntas, panel administrativo, PWA sin conexión, memoria visual, diplomas, fechas japonesas de colecciones).
