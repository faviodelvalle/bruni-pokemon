# BRUNI Pokémon · v0.2.0 (Fase 1 de BRUNI-INC-001)

Pokédex, catálogo de colecciones TCG, álbum personal y navegación transversal Pokémon ↔ cartas.
No reemplaza nada anterior: `pokemon-bruno/` (escáner y prototipo) e `iq-bruno-pokemon/` siguen intactos y se enlazan desde el Inicio.

- Vista previa (artifact privado): https://claude.ai/artifact/AQYjnNsPBcbQDdjMyQ36pH
- Versión instalable sin conexión (PWA): `bruni-pwa-v0.3.0.zip` → subir la carpeta `pwa/` a cualquier hosting HTTPS (por ejemplo GitHub Pages, gratis).
- Informe incorporado al Plan Maestro: `/mnt/project-files/pokemon-bruno/plan-maestro/BRUNI-INC-001.md`

## Auditoría de lo existente (sección 1)
| Pieza | Estado | Decisión |
|---|---|---|
| Escáner v0.1 (Vite + TS, TCGdex) | Funciona con datos simulados; plan de 9 errores esperando aprobación en otro hilo | No se toca. Enlazado desde el Inicio. |
| Prototipo web (criaturas originales, Lupi) | Demostración visual | Se reutilizan la mascota Lupi, la paleta, Fredoka + Nunito y los íconos. |
| IQ Bruno Pokémon v0.1 | MVP probado (126 preguntas) | Se enlaza desde el Inicio; su arquitectura (motor sin interfaz + construir.py + Playwright/axe) es la base de esta app. |
| Pokédex / colecciones / álbum / navegación transversal | No existían (IQ Bruno tenía una vista previa de 163 Pokémon y 24 colecciones) | Desarrollado en esta entrega. |

## Qué hay (funciona y está probado)
- **Pokédex:** 1.025 especies. Búsqueda por nombre (con o sin tildes) o número, filtros por generación/región y por tipo. Ficha: imagen oficial, N.º Nacional, categoría, tipos, generación, región, altura, peso, descripción en español, botón Escuchar (voz), evoluciones navegables (incluye ramas como Eevee), otras formas, habilidades, fortalezas y debilidades **de los videojuegos** (×4, ×2, ×½, ×¼, inmunidades) y todas sus cartas en orden cronológico.
- **Colecciones:** 177 expansiones en inglés (1999–2026), agrupadas por era, con las 9 prioritarias destacadas. Ficha: fecha, serie, código, cartas base, secretas, total numeradas, especies distintas, cartas de Pokémon/Entrenador/Energía, holográficas (eras clásicas), verificación y fuente.
- **Álbum:** todas las cartas en orden de numeración; estados obtenida, faltante, repetida (copias), favorita, por identificar y variantes obtenidas (las marca el usuario); barra de progreso; modalidades Base, Numerada y Personal; filtros.
- **Ficha de carta:** rareza en español con su clase (rareza oficial / tipo de carta con reglas propias / promo), PS, tipo de energía, ataques con coste, debilidad/resistencia/retirada **de esa carta**, ilustrador, enlace al Pokémon y a la colección, cartas anterior/siguiente.
- **Navegación transversal:** Gengar → Fossil 5/62 → Mi colección; 151 → Álbum → Charmander → Pokédex → evoluciones → todas sus cartas. Un "Viniste de" muestra el camino.
- **Modo infantil / avanzado**, tema claro/oscuro, letra grande, voz, copia de seguridad (cargar en la vista previa; descargar en la versión instalable).
- **Instalable y sin conexión (PWA):** manifest, íconos, service worker. La Pokédex y el catálogo quedan guardados al abrir la app; cada colección se guarda al abrirla, o todas juntas (14 MB) con un botón; las imágenes de las colecciones del álbum también.

## Datos verificados del informe
- Generaciones I–IX (151, 100, 135, 107, 156, 72, 88, 96, 120 = 1.025): **coinciden** con PokéAPI.
- Las 11 colecciones de la sección 8: **coinciden** (Team Rocket 83 = 82 + 1 secreta; Neo Revelation 66 = 64 + 2; Neo Destiny 113 = 105 + 8).
- Pokémon 151: 165 base y 207 total, **coinciden**. Ejemplo 75/207 = 36,23 %: reproducido en las pruebas.
- Fossil: 15 holográficas, **coincide**.
- Las 9 prioritarias se cruzaron con TCGdex (cartas base y fecha): **coinciden**. Prismatic Evolutions 131/180, Mega Evolution 132/188, Phantasmal Flames 94/130, Ascended Heroes 217/295 (175 especies, 243 Pokémon, 50 Entrenador, 2 Energía): una fuente para el total con secretas, pendiente de INC-002.
- **No disponible todavía:** variantes de impresión, productos, cartas por sobre, cartas más buscadas, probabilidades, expansiones japonesas.

## Fuentes
- PokéAPI, dataset CSV, commit `a0bad27a1c9d97667a3e7f863f55a6a557b1d6cb` (descripciones y nombres en español).
- Pokémon TCG Data (PokemonTCG/pokemon-tcg-data, master, 3/12/2026). Es legado: su API se apaga el 1/3/2027 y hay que migrar a otra fuente (TCGdex es la candidata). Textos de cartas en inglés.
- TCGdex cards-database (MIT) como segunda fuente de las 9 prioritarias.
- Imágenes: ilustraciones oficiales vía PokeAPI/sprites y cartas vía images.pokemontcg.io. Se enlazan, no se copian ni redistribuyen. © Nintendo, Creatures, GAME FREAK, The Pokémon Company. La arquitectura permite cambiarlas (constantes `IMG_ESPECIE` e `imgCarta`).

## Pruebas
- `node pruebas/modelo.test.cjs`: 24 de 24.
- `node pruebas/interfaz.playwright.cjs <url> <capturas> <axe.min.js>`: 555 de 555 en Chromium. 8 vistas en 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 y 2560 px más 844×390 y 667×375 horizontales: sin scroll horizontal, sin textos cortados, sin superposiciones, objetivos táctiles ≥ 44 px, letra ≥ 13 px, sin errores de consola, axe-core WCAG 2.2 AA sin violaciones (también en tema oscuro), flujos de búsqueda, filtros, ficha, álbum, persistencia, teclado y **modo sin conexión** (colección visitada y Pokédex completa sin red).
- **No ejecutadas:** Safari/WebKit y Firefox (no están en la nube), dispositivos reales iOS/Android.

## Limitaciones
- En la vista previa de claude.ai las imágenes remotas están bloqueadas: se ven fichas dibujadas con número y tipo. Con la versión instalable se ven las imágenes oficiales.
- El álbum vive en un solo navegador (localStorage detrás del adaptador `Almacen`, listo para IndexedDB).
- Nombres de habilidades en español; textos de ataques en inglés (fuente).

## Comandos
```
python3 herramientas/generar_datos.py <descargas> datos   # regenera datos (ver encabezado del script)
python3 herramientas/construir.py                        # arma dist/pwa y dist/artifact
```

## Próximo (propuesto)
Fase 2 del informe: historia interactiva, academia de tipos (matriz 18×18 ya cargada), enciclopedia de rarezas, catálogo de productos e IQ Bruno integrado, con los datos de BRUNI-INC-002.
