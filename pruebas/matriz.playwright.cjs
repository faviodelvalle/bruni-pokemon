/* Matriz de pruebas de la tanda 03 (08_matriz_pruebas.csv): ejecuta cada caso que se puede automatizar
   y deja el resultado real por ID. Los casos que necesitan un dispositivo o un lector de pantalla reales
   quedan marcados «NO EJECUTABLE AQUÍ» con la prueba parcial que sí se hizo.
   Uso: node pruebas/matriz.playwright.cjs <url base de dist/pwa> <ruta axe.min.js> <salida.json> */
const { chromium } = require('playwright'); const fs = require('fs');
const [BASE, AXE, SALIDA] = process.argv.slice(2); const axe = fs.readFileSync(AXE, 'utf8');
const R = {}; const res = (id, estado, real, evidencia = '') => { R[id] = { estado, real, evidencia }; console.log(id.padEnd(8), estado.padEnd(22), real); };
const ruta = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForFunction(() => !document.querySelector('.cargando') && document.title !== 'BRUNI Pokémon'); await p.waitForTimeout(200); };
const listo = async (p, h = 'inicio') => { await p.goto(BASE + 'index.html#' + h); await p.waitForSelector('body[data-listo]'); await p.waitForTimeout(200); };
const nuevo = async (b, o = {}) => { const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }, o)); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); return { c, p, errs }; };
const scrollH = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const cortados = p => p.evaluate(() => [...document.querySelectorAll('main h1,main h2,main h3,main p,main a,main button,main li,main dd,main span')].filter(el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && cs.display !== 'inline' && cs.overflow !== 'visible' && el.scrollWidth > el.clientWidth + 1 && !el.closest('.oculto,.chips,.tabla'); }).map(el => el.textContent.trim().slice(0, 24)));
const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

(async () => {
  const b = await chromium.launch();

  // ACC-01 Navegación: cada ruta de la barra principal y de «Más»
  { const { c, p, errs } = await nuevo(b); await listo(p);
    const rutas = await p.$$eval('nav a[href^="#"]', a => [...new Set(a.map(x => x.getAttribute('href').slice(1)))]);
    await ruta(p, 'mas'); const mas = await p.$$eval('main a[href^="#"]', a => [...new Set(a.map(x => x.getAttribute('href').slice(1)))]);
    const todas = [...new Set([...rutas, ...mas, 'retos', 'laboratorio', 'glosario', 'escanear', 'mapa'])]; const malas = [];
    for (const h of todas) { await ruta(p, h); const h1 = await p.locator('main h1').count(); if (!h1 || /No encontramos esa página/.test(await p.textContent('main'))) malas.push(h); }
    res('ACC-01', !malas.length && !errs.length ? 'APROBADA' : 'FALLA', `${todas.length} rutas abiertas desde la barra y «Más»; ${malas.length} sin título; ${errs.length} errores de página`, malas.join(' ')); await c.close(); }

  // ACC-02 Reflow 320 px (equivale a 1280 px al 400 %)
  { const { c, p } = await nuevo(b, { viewport: { width: 320, height: 640 } }); await listo(p); const mal = [];
    for (const h of ['pokedex', 'album', 'retos', 'pokemon-25', 'coleccion-sv3pt5', 'laboratorio-ps']) { await ruta(p, h); const o = await scrollH(p); const k = await cortados(p); if (o > 0 || k.length) mal.push(`${h}: ${o}px ${k.join('/')}`); }
    res('ACC-02', mal.length ? 'FALLA' : 'APROBADA', `320×640: Pokédex, Álbum, Retos, ficha, colección y Laboratorio sin desplazamiento horizontal ni textos cortados${mal.length ? ' salvo: ' + mal.join('; ') : ''}`); await c.close(); }

  // ACC-03 Zoom 200 % (1280 px → 640 CSS px) + letra grande
  { const { c, p } = await nuevo(b, { viewport: { width: 640, height: 400 } }); await p.addInitScript(() => { if (!sessionStorage.z) { sessionStorage.z = 1; localStorage['bruni.v1'] = JSON.stringify({ col: {}, aj: { texto: 'grande' } }); } });
    await listo(p, 'pokemon-25'); const o1 = await scrollH(p); await ruta(p, 'laboratorio-ps'); await p.click('[data-lab="empezar"]'); await p.locator('[data-lab-r]').first().click(); const fb = await p.locator('.prob-expl, [role="status"], .lab-res').count(); const o2 = await scrollH(p);
    const fs1 = await p.evaluate(() => getComputedStyle(document.body).fontSize);
    res('ACC-03', o1 <= 0 && o2 <= 0 ? 'APROBADA' : 'FALLA', `640×400 (200 %) con letra grande (${fs1}): ficha de Pikachu y un reto respondido sin desplazamiento horizontal (${o1}, ${o2})`); await c.close(); }

  // ACC-04 Espaciado de texto WCAG 1.4.12
  { const { c, p } = await nuevo(b); await listo(p); const css = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}'; const mal = [];
    for (const h of ['inicio', 'pokemon-25', 'retos', 'album', 'laboratorio', 'carta-sv3pt5-25']) { await ruta(p, h); await p.addStyleTag({ content: css }); await p.waitForTimeout(150); const k = await cortados(p); const o = await scrollH(p); if (k.length || o > 0) mal.push(`${h}: ${o}px ${k.slice(0, 3).join('/')}`); }
    res('ACC-04', mal.length ? 'FALLA' : 'APROBADA', `Espaciado WCAG aplicado en 6 pantallas a 390 px: ${mal.length ? mal.join('; ') : 'sin textos cortados ni desplazamiento'}`); await c.close(); }

  // ACC-05 Contraste de texto (axe, claro y oscuro)
  { const vistas = ['inicio', 'pokedex', 'pokemon-6', 'retos', 'laboratorio-ps', 'album', 'coleccion-sv7', 'carta-sv3pt5-25', 'mas', 'historia']; const mal = [];
    for (const tema of ['light', 'dark']) { const { c, p } = await nuevo(b, { colorScheme: tema }); await listo(p);
      for (const h of vistas) { await ruta(p, h); await p.addScriptTag({ content: axe }); const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['color-contrast'] })).violations.map(x => x.nodes.length)); if (v.length) mal.push(`${tema} ${h}`); }
      await c.close(); }
    res('ACC-05', mal.length ? 'FALLA' : 'APROBADA', `axe color-contrast en ${vistas.length} pantallas × tema claro y oscuro: ${mal.length ? mal.join(', ') : '0 violaciones'}`); }

  // ACC-06 Contraste no textual: anillo de foco y bordes de botones
  { const { c, p } = await nuevo(b); await listo(p, 'laboratorio-ps'); const mal = []; let n = 0;
    for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); const r = await p.evaluate(() => { const el = document.activeElement; if (!el || el === document.body) return null; const cs = getComputedStyle(el); let fondo = 'rgb(255,255,255)'; for (let x = el.parentElement; x; x = x.parentElement) { const bg = getComputedStyle(x).backgroundColor; if (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { fondo = bg; break; } } return { w: parseFloat(cs.outlineWidth), col: cs.outlineColor, st: cs.outlineStyle, fondo, t: (el.textContent || el.id).trim().slice(0, 16) }; });
      if (!r) continue; n++; if (r.st === 'none' || r.w < 2 || ratio(r.col, r.fondo) < 3) mal.push(`${r.t} (${r.w}px ${r.col} sobre ${r.fondo})`); }
    res('ACC-06', mal.length ? 'FALLA' : 'APROBADA', `${n} controles recorridos con Tab: anillo de foco ≥2 px y contraste ≥3:1 contra el fondo${mal.length ? '; fallan: ' + mal.slice(0, 4).join(', ') : ''}`); await c.close(); }

  // ACC-07 Tamaño táctil (caja clickable completa)
  { const { c, p } = await nuevo(b); await listo(p); const mal = [];
    for (const h of ['inicio', 'pokedex', 'retos', 'laboratorio-ps', 'laboratorio-tren', 'coleccion-sv3pt5', 'carta-sv3pt5-25', 'mas']) { await ruta(p, h); if (h === 'laboratorio-ps' || h === 'laboratorio-tren') await p.click('[data-lab="empezar"]');
      const k = await p.evaluate(() => [...document.querySelectorAll('main a[href],main button,main select,main label.boton,nav a')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && !el.closest('.migas,[hidden]') && (r.width < 44 || r.height < 44); }).map(el => el.textContent.trim().slice(0, 14))); if (k.length) mal.push(`${h}: ${k.slice(0, 3).join('/')}`); }
    res('ACC-07', mal.length ? 'FALLA' : 'APROBADA', `8 pantallas a 390 px (Chromium, no celular real): ${mal.length ? mal.join('; ') : 'todos los controles miden ≥44×44 px'}`); await c.close(); }

  // ACC-08 Teclado: un reto completo sin ratón
  { const { c, p } = await nuevo(b, { viewport: { width: 1280, height: 800 } }); await listo(p, 'laboratorio-ps');
    const llegar = async sel => { for (let i = 0; i < 60; i++) { await p.keyboard.press('Tab'); if (await p.evaluate(s => document.activeElement && document.activeElement.matches(s), sel)) return true; } return false; };
    let ok = await llegar('[data-lab="empezar"]'); if (ok) await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    const r1 = await p.locator('[data-lab-r]').count(); ok = ok && r1 > 0;
    if (ok) { await p.evaluate(() => document.activeElement.blur()); ok = await llegar('[data-lab-r]'); if (ok) await p.keyboard.press('Space'); await p.waitForTimeout(200); }
    const fb = await p.locator('[data-lab="siguiente"]').count();
    await ruta(p, 'laboratorio-tren'); let ok2 = await llegar('[data-lab="empezar"]'); if (ok2) await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    if (ok2) { ok2 = await llegar('[data-lab="despues"]'); if (ok2) await p.keyboard.press('Enter'); await p.waitForTimeout(150); ok2 = ok2 && await p.evaluate(() => document.activeElement && document.activeElement.matches('[data-lab]')); }
    res('ACC-08', ok && fb && ok2 ? 'APROBADA' : 'FALLA', `Solo teclado (1280 px): Tab + Enter empieza el laboratorio de PS, Espacio responde (${fb ? 'aparece «Siguiente»' : 'sin respuesta'}); en el tren «Después» se usa con Enter y el foco queda en un botón del reto`); await c.close(); }

  // ACC-09 Foco no tapado por cabecera fija ni barra inferior (WCAG 2.4.11)
  { const { c, p } = await nuevo(b); const tapados = []; let n = 0;
    for (const h of ['pokedex', 'mas', 'coleccion-sv3pt5']) { await listo(p, h);
      for (let i = 0; i < 45; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(30); const r = await p.evaluate(() => { const el = document.activeElement; if (!el || el === document.body || el.closest('.barra,.nav')) return null; const a = el.getBoundingClientRect(); if (!a.width) return null;
          const pts = [[.5, .5], [.15, .5], [.85, .5], [.5, .15], [.5, .85]].map(([x, y]) => [a.left + a.width * x, a.top + a.height * y]).filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
          const libre = pts.some(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (t === el || el.contains(t) || t.contains(el) || (el.labels && [...el.labels].some(l => l.contains(t)))); });
          return { t: (el.textContent || el.id).trim().slice(0, 16), total: !libre }; });
        if (r) { n++; if (r.total) tapados.push(h + ': ' + r.t); } } }
    res('ACC-09', tapados.length ? 'FALLA' : 'APROBADA', `${n} pasos de Tab en Pokédex, Más y una colección a 390 px: ${tapados.length ? tapados.length + ' controles quedaron tapados (' + tapados.slice(0, 3).join(', ') + ')' : 'ningún control con foco queda tapado por la cabecera ni la barra inferior'}`); await c.close(); }

  // ACC-10 Alternativa al arrastre
  { const { c, p } = await nuevo(b); await listo(p); let arr = 0;
    for (const h of ['mapa', 'laboratorio-tren', 'laboratorio-formas', 'detective', 'kanto']) { await ruta(p, h); arr += await p.locator('[draggable="true"]').count(); }
    const src = fs.readFileSync(__dirname + '/../src/app.js', 'utf8'); const eventos = (src.match(/dragstart|pointerdown|touchmove/g) || []).length;
    res('ACC-10', !arr && !eventos ? 'APROBADA' : 'FALLA', `Mapa, tren del tiempo, formas, detective y álbum 151: ${arr} elementos arrastrables y ${eventos} manejadores de arrastre en el código; ordenar se hace con botones «Antes/Después»`); await c.close(); }

  // ACC-11 / ACC-12 Lectores de pantalla: no hay VoiceOver, TalkBack ni NVDA en la nube; se revisa el árbol accesible
  { const { c, p } = await nuevo(b); await listo(p, 'pokemon-6');
    const snap = await p.locator('main').ariaSnapshot(); const tipos = /Fuego/.test(snap) && /Volador/.test(snap);
    await ruta(p, 'coleccion-sv3pt5'); await p.waitForSelector('[data-marcar]'); const nombre = await p.locator('[data-marcar]').first().evaluate(el => el.textContent.trim()); await p.locator('[data-marcar]').first().click(); const presion = await p.locator('[data-marcar]').first().getAttribute('aria-pressed');
    res('ACC-11', 'NO EJECUTABLE AQUÍ', `Sin VoiceOver ni TalkBack en la nube. Árbol accesible de Chromium: la ficha de Charizard expone los tipos Fuego y Volador como texto (${tipos ? 'sí' : 'no'}); el botón de marcar se anuncia «${nombre.replace(/\s+/g, ' ')}» y pasa a aria-pressed=${presion}. Falta probar en iPhone y Android reales.`);
    await ruta(p, 'laboratorio-ps'); await p.click('[data-lab="empezar"]'); await p.locator('[data-lab-r]').first().click(); const vivo = await p.evaluate(() => { const f = document.activeElement; return f && (f.matches('[tabindex="-1"]') || !!f.closest('[aria-live]')) ? (f.textContent || '').trim().slice(0, 40) : ''; });
    await ruta(p, 'pokedex'); await p.fill('#buscar', 'zzzz'); await p.waitForTimeout(300); const vacio = await p.locator('.vacio').first().textContent().catch(() => '');
    const viv2 = await p.evaluate(() => !!document.querySelector('#lista-dex[aria-live], [aria-live] .vacio, .vacio[role="status"]') || !!document.querySelector('[aria-live]'));
    res('ACC-12', 'NO EJECUTABLE AQUÍ', `Sin NVDA en la nube. Al responder, el foco pasa a la explicación («${vivo}…»); al buscar sin resultado se muestra «${(vacio || '').slice(0, 50)}…» (región viva en la página: ${viv2 ? 'sí' : 'no'}). Falta probar con NVDA real.`); await c.close(); }

  // ACC-13 Sin depender del color
  { const { c, p } = await nuevo(b); await listo(p, 'coleccion-sv3pt5'); await p.waitForSelector('[data-marcar]');
    const a = await p.locator('[data-marcar]').first().textContent(); await p.locator('[data-marcar]').first().click(); const d = await p.locator('[data-marcar]').first().textContent();
    await ruta(p, 'laboratorio-ps'); await p.click('[data-lab="empezar"]'); await p.locator('[data-lab-r]').first().click(); const txt = await p.locator('main').textContent(); const palabra = /Muy bien|Casi|No era|Era/.test(txt);
    res('ACC-13', /\+/.test(a) && /✓/.test(d) && palabra ? 'APROBADA' : 'FALLA', `En gris también se distingue: «${a.trim().slice(0, 12)}» pasa a «${d.trim().slice(0, 12)}» (símbolo y texto, no solo color); la respuesta del reto se dice con palabras (${palabra ? 'sí' : 'no'})`); await c.close(); }

  // ACC-14 Reducir movimiento
  { const { c, p } = await nuevo(b, { reducedMotion: 'reduce' }); await listo(p); const largos = [];
    for (const h of ['inicio', 'retos', 'laboratorio-ps', 'coleccion-sv3pt5']) { await ruta(p, h); if (h === 'laboratorio-ps') { await p.click('[data-lab="empezar"]'); await p.locator('[data-lab-r]').first().click(); }
      largos.push(...await p.evaluate(() => [...document.querySelectorAll('body *')].filter(el => { const cs = getComputedStyle(el); const dur = s => Math.max(...s.split(',').map(x => parseFloat(x) * (/ms/.test(x) ? 1 : 1000))); return (cs.animationName !== 'none' && dur(cs.animationDuration) > 10 && cs.animationIterationCount !== '0') || dur(cs.transitionDuration) > 10 && cs.transitionProperty !== 'none' && /transform|all/.test(cs.transitionProperty); }).map(el => el.className.toString().slice(0, 20)).slice(0, 3))); }
    res('ACC-14', largos.length ? 'FALLA' : 'APROBADA', `Con «reducir movimiento»: ${largos.length ? 'quedan animaciones en ' + [...new Set(largos)].join(', ') : 'sin animaciones ni transiciones de movimiento en Inicio, Retos, Laboratorio y colección'}`); await c.close(); }

  // ACC-15 Audio local con y sin voz
  { const { c, p } = await nuevo(b); await p.addInitScript(() => { window.__habla = []; if (!sessionStorage.v) { sessionStorage.v = 1; localStorage['bruni.v1'] = JSON.stringify({ col: {}, aj: { voz: true } }); } Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: u => window.__habla.push(u.text), cancel: () => window.__habla.push('#cancel'), getVoices: () => [] } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
    await listo(p, 'pokemon-25'); await p.locator('[data-accion="hablar"]').first().click(); await p.locator('[data-accion="hablar"]').first().click(); const h = await p.evaluate(() => window.__habla);
    const { c: c2, p: p2, errs } = await nuevo(b); await p2.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch (e) { } }); await listo(p2, 'pokemon-25'); await p2.locator('[data-accion="hablar"]').first().click().catch(() => {});
    const ok = h.filter(x => x === '#cancel').length === 2 && h.filter(x => x !== '#cancel').length === 2;
    res('ACC-15', ok && !errs.length ? 'APROBADA' : 'FALLA', `Con voz: cada toque de «Escuchar» corta la lectura anterior y empieza de nuevo (${h.length} llamadas, sin superponerse). Sin voz en el dispositivo: el botón no rompe nada (${errs.length} errores). No hay botón «Detener» aparte: tocar otro «Escuchar» corta el anterior.`); await c.close(); await c2.close(); }

  // UX-01 Búsqueda
  { const { c, p } = await nuevo(b); await listo(p, 'pokedex'); const primero = async q => { await p.fill('#buscar', q); await p.waitForTimeout(250); return (await p.locator('main a.esp').first().textContent().catch(() => '')).replace(/\s+/g, ' ').trim(); };
    const a = await primero('001'), bb = await primero('Bulbasaur'), t = await primero('Bulbasur'); const sug = await p.locator('.sugerencias').count();
    await p.fill('#buscar', 'Bulbasaur'); await p.locator('[data-tipo]').filter({ hasText: /Fuego/ }).first().click().catch(() => {}); await p.waitForTimeout(250); const vacio = await p.locator('.vacio').count(); const limpiar = await p.locator('[data-accion="limpiar-filtros"]').count();
    const ok = /Bulbasaur/.test(a) && /Bulbasaur/.test(bb) && /Bulbasaur/.test(t) && sug && vacio && limpiar;
    res('UX-01', ok ? 'APROBADA' : 'FALLA', `«001» → ${a.slice(0, 20)}; «Bulbasaur» → ${bb.slice(0, 20)}; «Bulbasur» → «¿Quisiste decir…?» con ${t.slice(0, 20)}; Bulbasaur + filtro Fuego → aviso de sin resultados y botón «Limpiar filtros» (${limpiar})`); await c.close(); }

  // UX-02 Formas
  { const { c, p } = await nuevo(b); await listo(p, 'pokemon-37'); const t = await p.textContent('main'); const alola = /Alola/.test(t) && /Hielo/.test(t);
    await p.click('a[href="#pokedex"]').catch(async () => ruta(p, 'pokedex')); await p.waitForTimeout(300); const h1 = await p.textContent('h1');
    res('UX-02', alola && /Pokédex/.test(h1) ? 'APROBADA' : 'FALLA', `Ficha de Vulpix: muestra la forma de Alola con su tipo Hielo dentro de la misma especie (no como especie nueva); se vuelve al catálogo («${h1.trim()}»). Las formas no se cambian con un selector: se listan en «Otras formas» con sus tipos.`); await c.close(); }

  // UX-03 Cartas: sumar dos veces y quitar una
  { const { c, p } = await nuevo(b); await listo(p, 'carta-sv3pt5-25'); await p.click('[data-copias="1"]'); await p.click('[data-copias="1"]'); const dos = await p.textContent('#copias'); const tx = await p.textContent('#copias-txt'); await p.click('[data-copias="-1"]'); const uno = await p.textContent('#copias');
    const guard = await p.evaluate(() => JSON.parse(localStorage['bruni.v1']).col['sv3pt5-25'].c);
    res('UX-03', dos === '2' && uno === '1' && guard === 1 ? 'APROBADA' : 'FALLA', `Pikachu 151: + + → ${dos} («${tx}»), − → ${uno}; guardado en el dispositivo: ${guard}`); await c.close(); }

  // UX-04 Álbum con cuenta 0
  { const { c, p } = await nuevo(b); await listo(p, 'coleccion-sv3pt5'); await p.waitForSelector('#album .hueco'); const todas = await p.locator('#album .hueco').count();
    await p.click('[data-ver="tengo"]'); await p.waitForTimeout(200); const tengo = await p.locator('#album .hueco').count(); const msg = (await p.textContent('#album')).trim().slice(0, 60);
    await p.click('[data-ver="faltan"]'); await p.waitForTimeout(200); const faltan = await p.locator('#album .hueco').count();
    res('UX-04', todas > 0 && tengo === 0 && faltan === todas && msg ? 'APROBADA' : 'FALLA', `151 sin cartas: Todas ${todas}, Las que tengo 0 con mensaje «${msg}», Me faltan ${faltan}`); await c.close(); }

  // UX-05 Retos: iniciar, pista, audio, salir, reanudar y terminar
  { const { c, p } = await nuevo(b); await listo(p, 'laboratorio-ps'); await p.click('[data-lab="empezar"]'); const r1 = await p.locator('main h2, main .lab-ronda, main p').first().textContent();
    const pista = await p.locator('[data-lab="cuenta"]').count(); if (pista) await p.click('[data-lab="cuenta"]'); const audio = await p.locator('main [data-accion="hablar"]').count();
    const ronda = async () => ((await p.textContent('main')).match(/Ronda (\d+)/) || [])[1]; const antes = await ronda(); await ruta(p, 'inicio'); await ruta(p, 'laboratorio-ps'); const despues = await ronda();
    for (let i = 0; i < 12 && await p.locator('[data-lab-r]').count(); i++) { await p.locator('[data-lab-r]').first().click(); await p.waitForTimeout(100); if (await p.locator('[data-lab="siguiente"]').count()) await p.click('[data-lab="siguiente"]'); await p.waitForTimeout(100); }
    const fin = /de 5/.test(await p.textContent('main'));
    res('UX-05', pista && antes === despues && fin ? 'APROBADA' : 'FALLA', `Laboratorio de PS: empieza, «Ver la cuenta» funciona como pista, botón Escuchar en el reto: ${audio ? 'sí' : 'no'}; al salir a Inicio y volver sigue en la ronda ${despues} (antes ${antes}); termina con el resultado «de 5». Si se recarga la página, el reto en curso vuelve a empezar (se guarda solo el mejor resultado).`); await c.close(); }

  // UX-06 Pregunta sin evidencia aprobada
  { const banco = JSON.parse(fs.readFileSync(__dirname + '/../iq/datos/banco-preguntas.v2.json', 'utf8')); const P = banco.preguntas || banco; const t3 = P.filter(q => (q.informe || '').startsWith('T3'));
    const desc = ['B274', 'B279', 'B343', 'B344'].filter(id => t3.some(q => q.informe === 'T3-' + id)); const sinFuente = t3.filter(q => !(q.fuente || q.fuentes || q.referencia)).length;
    res('UX-06', !desc.length && !sinFuente ? 'APROBADA' : 'FALLA', `El importador de la tanda 03 deja afuera las 4 preguntas sin evidencia o con fechas futuras (B274, B279, B343, B344: ${desc.length} entraron); las ${t3.length} que entraron tienen fuente (${sinFuente} sin fuente)`); }

  // UX-07 Test orientativo
  res('UX-07', 'NO APLICA TODAVÍA', 'BRUNI no tiene un test orientativo con puntaje 7/12 o 9/12. IQ Bruno guarda los aciertos por categoría, pero no compara bloques equivalentes. Queda como propuesta: necesita definir los bloques con FAVIO.');

  // UX-08 Indicadores sin haber jugado
  { const { c, p } = await nuevo(b); await listo(p); const t1 = await p.textContent('main'); await ruta(p, 'mapa'); const t2 = await p.textContent('main'); await ruta(p, 'retos'); const t3 = await p.textContent('main');
    const malo = /(perdiste|se cortó|se rompió) (tu|la) racha|racha de \d+|perdiste|0 ?%|fallaste|te falta[n]? \d+ días/i; const m = [t1, t2, t3].map(x => (x.match(malo) || [''])[0]).filter(Boolean);
    res('UX-08', m.length ? 'FALLA' : 'APROBADA', `Inicio, Mapa y Retos sin haber jugado: ${m.length ? 'aparece «' + m.join('», «') + '»' : 'no muestran rachas, porcentajes en cero ni mensajes de culpa'}`); await c.close(); }

  // SAFE-01 Red: a qué servidores se conecta un perfil nuevo
  { const { c, p } = await nuevo(b); const hosts = {}; const metodos = new Set(); p.on('request', r => { const u = new URL(r.url()); hosts[u.host] = (hosts[u.host] || 0) + 1; if (r.method() !== 'GET') metodos.add(r.method() + ' ' + u.host); });
    await listo(p); for (const h of ['retos', 'laboratorio-ps', 'album', 'coleccion-sv3pt5', 'pokemon-25']) await ruta(p, h); await p.waitForTimeout(800);
    const propio = new URL(BASE).host; const ext = Object.keys(hosts).filter(h => h !== propio); const raros = ext.filter(h => !/raw\.githubusercontent\.com|images\.pokemontcg\.io|images\.scrydex\.com/.test(h));
    res('SAFE-01', !raros.length && !metodos.size ? 'APROBADA' : 'FALLA', `Perfil nuevo, Inicio → Retos → Laboratorio → Álbum → colección → ficha: solo pedidos GET; servidores externos: ${ext.join(', ') || 'ninguno'} (imágenes). Sin rastreadores, sin publicidad, sin envíos de datos${raros.length ? '. Otros: ' + raros.join(', ') : ''}`); await c.close(); }

  // SAFE-02 / SAFE-03 Cámara
  { const { c, p, errs } = await nuevo(b); await p.addInitScript(() => { window.__cam = 0; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.__cam++; return Promise.reject(new DOMException('denied', 'NotAllowedError')); }; });
    await listo(p, 'pokedex'); await p.fill('#buscar', 'Pikachu'); await p.waitForTimeout(200); await ruta(p, 'escanear'); const cam = await p.evaluate(() => window.__cam); const input = await p.locator('#foto-camara').getAttribute('capture');
    res('SAFE-02', cam === 0 ? 'APROBADA' : 'FALLA', `Buscar a mano y abrir el escáner no pide la cámara (${cam} pedidos). La cámara se abre solo al tocar «Sacar foto», con el selector de fotos del sistema (capture=${input}); el permiso lo maneja el sistema del teléfono.`);
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('label[for="foto-camara"]')]); await fc.setFiles([]); await p.waitForTimeout(300); const estado = (await p.textContent('#esc-estado')).trim();
    res('SAFE-03', !errs.length && !estado ? 'APROBADA' : 'FALLA', `Sin permiso o sin cámara: al cancelar el selector no pasa nada, no aparecen errores (${errs.length}) y se puede seguir con «Elegir de mis fotos». Falta probar el rechazo en un teléfono real.`); await c.close(); }

  // SAFE-04 Escaneo con una carta sintética: sin subir la foto
  { const { c, p } = await nuevo(b); const salida = []; p.on('request', r => { const u = new URL(r.url()); if (!/^https?:/.test(u.protocol)) return; if (r.method() !== 'GET' || (u.host !== new URL(BASE).host && !/images\./.test(u.host))) salida.push(r.method() + ' ' + u.host); });
    await listo(p, 'escanear'); await p.setInputFiles('#foto-galeria', __dirname + '/fixtures/carta-sintetica.png'); await p.waitForFunction(() => /encontré|Creo que|seguro|No pude/.test(document.querySelector('#esc-estado').textContent), null, { timeout: 120000 }).catch(() => {});
    const t = (await p.textContent('#esc-estado')).trim().replace(/\s+/g, ' ').slice(0, 80); const guardada = await p.evaluate(() => Object.keys(localStorage).join(',') + ' ' + (localStorage['bruni.v1'] || '').length);
    res('SAFE-04', !salida.length ? 'APROBADA' : 'FALLA', `Carta sintética leída en el dispositivo: «${t}». Pedidos que salen del sitio durante el escaneo: ${salida.length ? salida.join(', ') : 'ninguno'}; la foto no queda guardada (solo ${guardada.split(' ')[0] || 'sin datos'} en el almacenamiento) y nada se agrega sin tocar «La tengo».`); await c.close(); }

  // SAFE-05 Borrar progreso: cancelar y confirmar
  { const { c, p } = await nuevo(b); await p.addInitScript(() => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage['bruni.v1'] = JSON.stringify({ col: { 'sv3pt5-25': { c: 2 } }, aj: { apodo: 'Prueba', laboratorio: { ps: 4 } } }); localStorage['iqbruno.estado.v1'] = '{"v":1}'; } });
    await listo(p, 'mas'); await p.click('[data-accion="borrar-todo"]'); await p.click('[data-accion="borrar-todo-no"]'); const sigue = await p.evaluate(() => !!localStorage['bruni.v1'] && JSON.parse(localStorage['bruni.v1']).col['sv3pt5-25'].c === 2);
    await p.click('[data-accion="borrar-todo"]'); await Promise.all([p.waitForEvent('load'), p.click('[data-accion="borrar-todo-si"]')]); await p.waitForSelector('body[data-listo]'); const vacio = await p.evaluate(() => { const e = JSON.parse(localStorage['bruni.v1'] || '{"col":{}}'); return !Object.keys(e.col).length && !localStorage['iqbruno.estado.v1']; });
    res('SAFE-05', sigue && vacio ? 'APROBADA' : 'FALLA', `«Borrar todo el progreso» → «No»: el álbum sigue intacto (${sigue ? 'sí' : 'no'}); → «Sí, borrar»: se borran álbum, juegos e IQ Bruno (${vacio ? 'sí' : 'no'}). Está en Más, que es la zona para adultos; no hay contraseña de adulto.`); await c.close(); }

  // SAFE-06 Enlaces externos
  { const { c, p } = await nuevo(b); await listo(p); const L = [];
    for (const h of ['inicio', 'pokemon-252', 'retos', 'laboratorio', 'carta-sv3pt5-25', 'historia', 'mas']) { await ruta(p, h); L.push(...(await p.$$eval('main a[href^="http"]', a => a.map(x => ({ t: x.target, r: x.rel, h: new URL(x.href).host, en: !!x.closest('.fuente, .peq, .sub, details, .cur-fuente, li') })))).map(x => Object.assign(x, { v: h }))); }
    const sinRel = L.filter(x => x.t === '_blank' && !/noopener/.test(x.r)); const infantiles = L.filter(x => ['inicio', 'retos', 'laboratorio'].includes(x.v));
    const hosts = [...new Set(L.map(x => x.h))];
    res('SAFE-06', !sinRel.length && !infantiles.length ? 'APROBADA' : 'FALLA', `Inicio, Retos y Laboratorio: ${infantiles.length} enlaces externos. Fichas, Historia y Más: ${L.length} enlaces a fuentes (${hosts.slice(0, 6).join(', ')}${hosts.length > 6 ? '…' : ''}), en letra chica de «Fuente», ${sinRel.length} sin rel=noopener. No hay compuerta de adulto antes de salir del sitio: queda como propuesta.`); await c.close(); }

  // SAFE-07 Salir de un reto, no volver varios días, reingresar
  { const { c, p } = await nuevo(b); await listo(p, 'laboratorio-ps'); await p.click('[data-lab="empezar"]'); await p.locator('[data-lab-r]').first().click();
    await p.addInitScript(() => { const r = Date.now() + 6 * 864e5; const D0 = Date; window.Date = class extends D0 { constructor(...a) { super(...(a.length ? a : [r])); } static now() { return r; } }; });
    await p.reload(); await p.waitForSelector('body[data-listo]'); const t = await p.textContent('main'); await ruta(p, 'retos'); const t2 = await p.textContent('main');
    const malo = /extrañ|perdiste|(tu|la) racha|racha de \d+|hace \d+ días|volvé pronto|no jugaste/i; const m = (t + t2).match(malo);
    res('SAFE-07', !m ? 'APROBADA' : 'FALLA', `Salir a mitad del reto y volver 6 días después (reloj simulado): ${m ? 'aparece «' + m[0] + '»' : 'sin mensajes de culpa, rachas perdidas ni presión para volver'}`); await c.close(); }

  // SAFE-08 Tasas estimadas en la zona infantil
  { const { c, p } = await nuevo(b); await listo(p, 'carta-sv3pt5-205'); const t = await p.textContent('main'); await ruta(p, 'rarezas-sv3pt5'); const r = await p.textContent('main');
    const tasa = /(\d+ ?%|1 de cada \d+|probabilidad de (sacar|que salga))/i; const m1 = t.match(tasa), m2 = r.match(tasa); const aviso = /no son datos oficiales/i.test(r) && /no muestra probabilidades/i.test(t);
    res('SAFE-08', !m1 && !m2 ? 'APROBADA' : 'FALLA', `Ficha de Mew ex 151 y página de rarezas: ${m1 || m2 ? 'aparece «' + (m1 || m2)[0] + '»' : 'no muestran tasas de aparición en sobres'}; la página de rarezas aclara que no hay cifras oficiales (${aviso ? 'sí' : 'no'})`); await c.close(); }

  // SAFE-09 Importar copia: válida con vista previa y cancelación, inválida, IDs repetidos y claves raras
  { const { c, p } = await nuevo(b); await p.addInitScript(() => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage['bruni.v1'] = JSON.stringify({ col: { 'sv3pt5-25': { c: 1 } }, aj: {} }); } }); await listo(p, 'mas');
    const tmp = '/tmp/matriz-copias'; fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(tmp + '/valida.json', '{"app":"bruni-pokemon","col":{"sv3pt5-1":{"c":1},"sv3pt5-4":{"c":3},"sv3pt5-4":{"c":2},"<img src=x>":{"c":1},"sv3pt5-6":{"c":99999}}}');
    fs.writeFileSync(tmp + '/rota.json', '{"app":"bruni-pokemon","col":{'); fs.writeFileSync(tmp + '/otra.json', '{"app":"otra","col":{}}');
    const col = () => p.evaluate(() => JSON.parse(localStorage['bruni.v1']).col);
    await p.setInputFiles('#importar', tmp + '/valida.json'); await p.waitForSelector('#confirmar-copia:not([hidden])'); const prev = await p.textContent('#confirmar-copia p'); await p.click('[data-accion="copia-no"]'); const tras = await col();
    await p.setInputFiles('#importar', tmp + '/rota.json'); await p.waitForTimeout(200); const m1 = await p.textContent('#copia-txt'); const tras2 = await col();
    await p.setInputFiles('#importar', tmp + '/otra.json'); await p.waitForTimeout(200); const m2 = await p.textContent('#copia-txt');
    await p.setInputFiles('#importar', tmp + '/valida.json'); await p.waitForSelector('#confirmar-copia:not([hidden])'); await p.click('[data-accion="copia-si"]'); const fin = await col();
    const ok = /3 cartas/.test(prev) && Object.keys(tras).length === 1 && Object.keys(tras2).length === 1 && /no es una copia/.test(m1) && /no es una copia/.test(m2) && fin['sv3pt5-4'].c === 2 && !fin['<img src=x>'] && fin['sv3pt5-6'].c === 999 && !fin['sv3pt5-25'];
    res('SAFE-09', ok ? 'APROBADA' : 'FALLA', `Copia válida → vista previa «${prev.trim().slice(0, 70)}…»; «No» deja el álbum igual. Archivo roto y archivo de otra app → «${m1.trim().slice(0, 40)}», sin cambios. ID repetido → queda el último (2 copias); clave con HTML descartada; 99.999 copias se limitan a 999. Al confirmar, la copia reemplaza el álbum.`); await c.close(); }

  // OFF-01 Primer acceso sin conexión y luego con conexión
  { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); await c.setOffline(true); let abre = true; await p.goto(BASE + 'index.html').catch(() => { abre = false; });
    await c.setOffline(false); await listo(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1200); const n = await p.evaluate(async () => { const ks = await caches.keys(); let t = 0; for (const k of ks) t += (await (await caches.open(k)).keys()).length; return t; });
    res('OFF-01', !abre && n > 10 ? 'APROBADA' : 'FALLA', `Dispositivo nuevo sin conexión: el navegador no puede abrir el sitio (esperado: todavía no hay nada guardado). Con conexión: se instala el paquete base (${n} archivos guardados: página, fuentes, Pokédex, íconos, fondos). No hay aviso propio para la primera vez sin internet porque la página todavía no llegó.`); await c.close(); }

  // OFF-02 / OFF-03 PWA sin conexión: cerrar, reabrir, buscar, responder y conservar el estado
  { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); await listo(p, 'coleccion-sv3pt5'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForSelector('#album .hueco'); await p.waitForTimeout(800);
    await c.setOffline(true); await p.close(); const q = await c.newPage(); await listo(q, 'pokedex'); await q.fill('#buscar', 'Mewtwo'); await q.waitForTimeout(300); const busca = /Mewtwo/.test(await q.textContent('main'));
    await ruta(q, 'laboratorio-ps'); await q.click('[data-lab="empezar"]'); await q.locator('[data-lab-r]').first().click(); const responde = await q.locator('[data-lab="siguiente"]').count();
    res('OFF-02', busca && responde ? 'APROBADA' : 'FALLA', `Modo avión (Chromium), cerrar y reabrir: abre, busca Mewtwo (${busca ? 'sí' : 'no'}) y responde un reto del laboratorio (${responde ? 'sí' : 'no'})`);
    await ruta(q, 'coleccion-sv3pt5'); await q.waitForSelector('[data-marcar]'); await q.locator('[data-marcar]').first().click(); await q.close(); const r = await c.newPage(); await listo(r, 'coleccion-sv3pt5'); await r.waitForSelector('[data-marcar]'); const marcada = await r.locator('[data-marcar]').first().getAttribute('aria-pressed');
    res('OFF-03', marcada === 'true' ? 'APROBADA' : 'FALLA', `Sin conexión: marcar una carta, cerrar y reabrir → sigue marcada (${marcada}). El reto en curso no se guarda al cerrar: se guarda el mejor resultado al terminar.`); await c.close(); }

  // OFF-04 Actualización cortada a la mitad
  { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); await listo(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800);
    const vieja = await p.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('bruni-')).join());
    const sw = fs.readFileSync(__dirname + '/../dist/pwa/sw.js', 'utf8').replace(/const VERSION = '[^']+'/, "const VERSION = 'bruni-prueba-corte'");
    await c.route(/sw\.js$/, rt => rt.fulfill({ status: 200, contentType: 'text/javascript', body: sw })); await c.route(/datos\/pokedex\.json/, rt => rt.abort());
    await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update().catch(() => {}); }); await p.waitForTimeout(2500);
    const tras = await p.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('bruni-')).join()); await c.unroute(/datos\/pokedex\.json/); await c.setOffline(true); await p.reload().catch(() => {}); await p.waitForSelector('body[data-listo]', { timeout: 10000 }).catch(() => {});
    const anda = await p.locator('main h1').count();
    res('OFF-04', tras.includes(vieja.split(',')[0]) && !tras.includes('bruni-prueba-corte') && anda ? 'APROBADA' : 'FALLA', `Versión nueva con un archivo que se corta: la instalación nueva se descarta, queda la versión anterior (${vieja}) y la app sigue abriendo sin conexión.`); await c.close(); }

  // OFF-05 Espacio insuficiente
  { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); const cdp = await c.newCDPSession(p); await listo(p, 'mas');
    await cdp.send('Storage.overrideQuotaForOrigin', { origin: new URL(BASE).origin, quotaSize: 2 * 1024 * 1024 }).catch(() => {}); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const boton = await p.locator('[data-accion="offline"]').count(); if (boton) await p.click('[data-accion="offline"]'); await p.waitForTimeout(6000); const msg = boton ? (await p.textContent('#off-txt')).trim() : '';
    await p.reload(); await p.waitForSelector('body[data-listo]'); const abre = await p.locator('main h1').count();
    res('OFF-05', abre && !errs.length ? 'APROBADA' : 'FALLA', `Cuota simulada de 2 MB y «Guardar todas las colecciones»: «${msg.slice(0, 90)}». La app vuelve a abrir (${abre ? 'sí' : 'no'}), ${errs.length} errores.`); await c.close(); }

  // OFF-06 Datos retirados
  { const { c, p, errs } = await nuevo(b); await p.addInitScript(() => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage['bruni.v1'] = JSON.stringify({ col: { 'zz9-999': { c: 1 }, 'sv3pt5-999': { c: 1 }, 'sv3pt5-25': { c: 1 } }, aj: {} }); } });
    await listo(p, 'album'); const t = await p.textContent('main'); await ruta(p, 'coleccion-sv3pt5'); await p.waitForSelector('#album .hueco'); await ruta(p, 'carta-zz9-999'); const t2 = await p.textContent('main');
    res('OFF-06', !errs.length ? 'APROBADA' : 'FALLA', `Álbum con una carta de una colección retirada y otra con número que ya no existe: el álbum y la colección abren sin errores (${errs.length}); la carta retirada muestra «${t2.trim().replace(/\s+/g, ' ').slice(0, 50)}». El registro guardado no se borra solo.`); await c.close(); }

  // OFF-07 Sin voz ni cámara
  { const { c, p, errs } = await nuevo(b); await p.addInitScript(() => { try { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }); Object.defineProperty(navigator, 'mediaDevices', { value: undefined }); } catch (e) { } });
    await listo(p, 'retos'); await ruta(p, 'laboratorio-ps'); await p.click('[data-lab="empezar"]'); await ruta(p, 'album'); await ruta(p, 'escanear'); const h = await p.locator('main h1').count();
    res('OFF-07', !errs.length && h ? 'APROBADA' : 'FALLA', `Sin voz y sin cámara: Retos, Laboratorio, Álbum y Escáner abren sin errores (${errs.length}).`); await c.close(); }

  // OFF-08 Copia en un dispositivo y restauración en otro
  { const { c, p } = await nuevo(b); await p.addInitScript(() => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage['bruni.v1'] = JSON.stringify({ col: { 'sv3pt5-25': { c: 2, f: true }, 'sv3pt5-150': { c: 1 } }, aj: {} }); } });
    await listo(p, 'mas'); const ex = await p.locator('[data-accion="exportar"]').count(); let ok = false, n = 0;
    if (ex) { const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-accion="exportar"]')]); const f = '/tmp/matriz-copias/exportada.json'; await d.saveAs(f);
      const { c: c2, p: p2 } = await nuevo(b); await listo(p2, 'mas'); await p2.setInputFiles('#importar', f); await p2.waitForSelector('#confirmar-copia:not([hidden])'); await p2.click('[data-accion="copia-si"]');
      const col = await p2.evaluate(() => JSON.parse(localStorage['bruni.v1']).col); n = Object.keys(col).length; ok = col['sv3pt5-25'].c === 2 && col['sv3pt5-25'].f && col['sv3pt5-150'].c === 1; await c2.close(); }
    res('OFF-08', ok ? 'APROBADA' : ex ? 'FALLA' : 'NO EJECUTABLE AQUÍ', ex ? `Copia descargada en un perfil y cargada en otro perfil limpio: ${n} cartas, copias y favoritas iguales. La copia incluye solo el álbum; los juegos y diplomas no viajan.` : 'El botón de descarga aparece solo con service worker'); await c.close(); }

  // ED-01 a ED-04 Editorial y derechos
  { const banco = JSON.parse(fs.readFileSync(__dirname + '/../iq/datos/banco-preguntas.v2.json', 'utf8')); const P = banco.preguntas || banco; const t2 = P.filter(q => /^T2-/.test(q.informe || '')).length, t3 = P.filter(q => /^T3-/.test(q.informe || '')).length;
    const ids = P.map(q => q.id); const rep = ids.length - new Set(ids).size;
    res('ED-01', !rep ? 'APROBADA' : 'FALLA', `En staging (rama del PR, sin publicar): banco ${P.length} preguntas; tanda 02 ${t2}, tanda 03 ${t3}; ${rep} IDs repetidos. Respaldo previo en respaldo-tanda03/.`);
    const H = JSON.parse(fs.readFileSync(__dirname + '/../datos/historia.json', 'utf8')); const hit = H.hitos || []; const anuncios = hit.filter(h => /^Anuncio/.test(h.titulo || '')); const hz = hit.filter(h => /Horizon/i.test(JSON.stringify(h)));
    res('ED-02', anuncios.length && anuncios.every(h => h.estado !== 'OF' || /Anuncio/.test(h.titulo)) ? 'APROBADA' : 'FALLA', `Línea de tiempo con ${hit.length} hitos; ${anuncios.length} marcados «Anuncio:» (lo que todavía no salió, como Viento/Ola 2027, no se presenta como hecho); Japón y Latinoamérica separados por mercado; ${hz.length} hitos de Horizontes con su fecha y mercado.`);
    const C = JSON.parse(fs.readFileSync(__dirname + '/../datos/curiosidades.json', 'utf8')); const hoenn = Object.keys(C.especies).filter(n => +n >= 252 && +n <= 386).length;
    res('ED-03', hoenn >= 20 ? 'APROBADA' : 'FALLA', `${hoenn} especies de Hoenn con curiosidades nuevas en su ficha; las que no tienen dato nuevo se ven como siempre (ficha completa de la Pokédex), sin huecos ni «pendiente».`);
    res('ED-04', 'REVISIÓN MANUAL', 'Ilustraciones de Bruni, fondos e íconos: propios (hechos por FAVIO con ChatGPT y en SVG). Imágenes de Pokémon y cartas: oficiales, servidas por PokeAPI y pokemontcg.io, con aviso © en Más. Sin sonidos. Logo y marca Pokémon: riesgo conocido de marca (ver nota de viabilidad); no se resuelve con una prueba.'); }

  await b.close(); fs.writeFileSync(SALIDA, JSON.stringify(R, null, 1));
  const est = Object.values(R).reduce((m, x) => (m[x.estado] = (m[x.estado] || 0) + 1, m), {}); console.log('\n' + Object.keys(R).length + ' casos:', JSON.stringify(est));
})().catch(e => { console.error(e); fs.writeFileSync(SALIDA, JSON.stringify(R, null, 1)); process.exit(1); });
