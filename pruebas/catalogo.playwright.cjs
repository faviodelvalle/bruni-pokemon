/* Catálogo completo, buscador, álbum por números, sin conexión y actualización desde la versión anterior.
   Uso: node pruebas/catalogo.playwright.cjs <dir dist/pwa> <dir de la versión anterior> <dir capturas> <ruta axe.min.js> [parte]
   parte: anchos | flujos | actualizar (sin parte: todas). Navegador: MOTOR=webkit para Safari. */
const pw = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
const [NUEVA, VIEJA, CAPS, AXE, PARTE] = process.argv.slice(2); const axe = fs.readFileSync(AXE, 'utf8'); fs.mkdirSync(CAPS, { recursive: true });
let raiz = NUEVA; const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
let ok = 0, mal = 0; const t = (n, c, d = '') => { if (c) ok++; else { mal++; console.log('FALLA:', n, d); } };
const EXPS = JSON.parse(fs.readFileSync(path.join(NUEVA, 'datos/colecciones.json'))).expansiones;
(async () => {
  await new Promise(r => srv.listen(0, r)); const BASE = `http://localhost:${srv.address().port}/`;
  const b = await pw[process.env.MOTOR || 'chromium'].launch();
  const sinRed = c => c.route(u => !u.href.startsWith(BASE), r => r.abort());
  const abrir = async (p, h) => { await p.goto(BASE + 'index.html#' + h); await p.waitForSelector('body[data-listo]'); };
  const revisar = async (p, n) => {
    const m = await p.evaluate(() => { const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('details:not([open]) > :not(summary)'); };
      return { over: document.documentElement.scrollWidth - innerWidth, chicos: [...document.querySelectorAll('main a[href]:not(.enlace-t), main button, main select, main input:not(.oculto)')].filter(e => vis(e) && !e.closest('.migas')).filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(e => e.textContent.trim().slice(0, 20)).slice(0, 4),
        cortados: [...document.querySelectorAll('main b, main span, main h2, main p, main button')].filter(vis).filter(e => !e.closest('.chips,.carta-ph,.oculto,.tabla') && getComputedStyle(e).display !== 'inline' && getComputedStyle(e).overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1).map(e => e.className + e.textContent.slice(0, 20)).slice(0, 4) }; });
    t(n + ' sin desborde ni cortes, táctil 44', m.over <= 0 && !m.chicos.length && !m.cortados.length, JSON.stringify(m)); };
  const conAxe = async (p, n) => { await p.addScriptTag({ content: axe }); const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(x => x.id + ':' + x.nodes[0].target)); t(n + ' axe', !v.length, v.join()); };
  const ALBUM = { 'me6-1': { c: 1 }, 'me6-2': { c: 3 }, 'g1-1': { c: 2 }, 'g1-RC5': { c: 1 } };

  if (!PARTE || PARTE === 'anchos') await Promise.all([[[320, 640], [375, 667], [390, 844], [480, 960]], [[768, 1024], [1024, 768], [844, 390]], [[1280, 800], [1440, 900], [1920, 1080], [2560, 1440]]].map(async grupo => {
    for (const [w, h] of grupo) { const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await sinRed(c); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(a => { if (!localStorage.getItem('bruni.v1')) localStorage.setItem('bruni.v1', JSON.stringify({ col: a })); }, ALBUM);
      for (const v of ['colecciones', 'colecciones-digitales', 'coleccion-me6', 'coleccion-g1', 'carta-me6-138']) { await abrir(p, v); await p.waitForTimeout(150); await revisar(p, `${w} #${v}`); if ([390, 768, 1440].includes(w)) await conAxe(p, `${w} #${v}`); }
      await abrir(p, 'colecciones'); await p.waitForSelector('#cat-lista .exp'); await p.fill('#cat-q', 'pikachu'); await p.waitForSelector('.res-carta'); await revisar(p, w + ' búsqueda'); if ([390, 768, 1440].includes(w)) { await conAxe(p, w + ' búsqueda'); await p.screenshot({ path: `${CAPS}/${w}x${h}-busqueda.png` }); }
      await abrir(p, 'coleccion-g1'); await p.waitForSelector('#album .hueco'); await p.waitForTimeout(150); await p.click('[data-valbum="numeros"]'); await p.waitForSelector('.celda-num'); await revisar(p, w + ' números'); if ([390, 768, 1440].includes(w)) { await conAxe(p, w + ' números'); await p.locator('.vista-album').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${CAPS}/${w}x${h}-numeros.png` }); }
      t(w + ' sin errores', !errs.length, errs.join()); await c.close(); } }));

  if (!PARTE || PARTE === 'flujos') { const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await sinRed(c); const p = await c.newPage();
    await abrir(p, 'colecciones'); await p.waitForSelector('#cat-lista .exp');
    const ids = await p.$$eval('#cat-lista .exp', x => x.map(a => a.getAttribute('href').slice(11)));
    t('al entrar se ven todas las colecciones', ids.length === EXPS.length && EXPS.every(e => ids.includes(e.id)), ids.length);
    const anios = await p.$$eval('#cat-lista .era h2', x => x.map(h => +h.textContent.slice(0, 4))); t('años en orden desde 1999', anios[0] === 1999 && anios.every((a, i) => !i || a > anios[i - 1]), anios.join());
    t('cobertura 131 de 131', /131 de 131 expansiones/.test(await p.textContent('#h-cob')));
    await p.click('.filtros-det summary'); await p.selectOption('#cat-orden', 'desc'); t('más nuevas primero: Delta Reign', (await p.getAttribute('#cat-lista .exp', 'href')) === '#coleccion-me6');
    await p.selectOption('#cat-anio', '2026'); await p.click('[data-cclase="especial"]'); t('2026 especiales: 2', await p.locator('#cat-lista .exp').count() === 2);
    await p.click('#cat-limpiar'); await p.waitForSelector('#cat-lista .exp'); t('quitar filtros vuelve a todas', await p.locator('#cat-lista .exp').count() === EXPS.length);
    if (!await p.isVisible('#cat-idioma')) await p.click('.filtros-det summary'); await p.selectOption('#cat-idioma', 'es'); t('también en español: 12', await p.locator('#cat-lista .exp').count() === EXPS.filter(e => e.latam).length); await p.selectOption('#cat-idioma', '');
    await p.fill('#cat-q', 'DLR 138'); await p.waitForSelector('.res-carta'); await p.click('.res-carta'); await p.waitForSelector('h1:text("Mega Rayquaza ex")'); t('buscar DLR 138 abre la ficha', true);
    t('ficha: acabados e ilustrador', /Acabados\s*(Normal|Holo)/.test(await p.textContent('.dl')) && !/Ilustración\s*Sin dato/.test(await p.textContent('.dl')));
    await abrir(p, 'colecciones'); await p.fill('#cat-q', 'picachu'); await p.waitForSelector('#cat-lista .vacio'); t('sugiere Pikachu', (await p.textContent('.vacio')).includes('Pikachu')); await p.fill('#cat-q', ''); await p.waitForSelector('#cat-lista .era');
    await p.waitForTimeout(300); await p.evaluate(() => scrollTo(0, 5000)); await p.waitForTimeout(200); await p.locator('#cat-lista .exp').nth(40).click(); await p.waitForSelector('#album'); await p.goBack(); await p.waitForSelector('#cat-lista .exp'); await p.waitForTimeout(300); t('al volver, la lista queda donde estaba', await p.evaluate(() => scrollY) > 2000);
    // Álbum: sumar, repetir y sacar de a una
    await abrir(p, 'coleccion-me6'); await p.waitForSelector('#album .hueco'); const m = '[data-marcar="me6-5"]';
    await p.click(m); await p.click(m); await p.click(m); const reg = () => p.evaluate(() => (JSON.parse(localStorage.getItem('bruni.v1')).col['me6-5'] || {}).c || 0); t('tres toques = 3 copias (antes se borraba)', await reg() === 3);
    await p.click('[data-quitar="me6-5"]'); t('«−» saca una sola', await reg() === 2); t('contadores de filtros', /Repetidas \(1\)/.test(await p.textContent('[data-ver="repetidas"]')) && /Me faltan \(140\)/.test(await p.textContent('[data-ver="faltan"]')));
    t('grupos: base y secretas', (await p.$$eval('.grupo-cartas', x => x.map(h => h.textContent))).join('|') === 'Numeración base 103|Cartas secretas 38');
    await p.click('[data-valbum="numeros"]'); t('números: 141 en orden', (await p.$$eval('.celda-num b', x => x.map(e => +e.textContent))).every((n, i) => n === i + 1) && await p.locator('.celda-num').count() === 141);
    await p.click('[data-ver="faltan"]'); t('faltantes por número', await p.locator('.celda-num').count() === 140);
    await abrir(p, 'colecciones-digitales'); await p.waitForSelector('.exp.jp'); t('digitales aparte', await p.locator('.exp.jp').count() === 28);
    // Todas las colecciones abren con todas sus cartas
    await p.evaluate(() => { filtroAlbum.ver = 'todas'; }).catch(() => {}); await p.reload(); await p.waitForSelector('body[data-listo]'); let malas = [];
    for (const e of EXPS) { await p.evaluate(id => { location.hash = 'coleccion-' + id; }, e.id); const bien = await p.waitForFunction(([id, n]) => { const a = document.querySelector('#album'); return a && a.dataset.set === id && a.querySelectorAll('.hueco').length === n; }, [e.id, e.total], { timeout: 5000 }).then(() => true, () => false); if (!bien) malas.push(e.id); }
    t(`las ${EXPS.length} colecciones abren con todas sus cartas`, !malas.length, malas.join()); await c.close(); }

  if (!PARTE || PARTE === 'actualizar') { raiz = VIEJA; const versionSw = d => fs.readFileSync(d + '/sw.js', 'utf8').match(/VERSION = '([^']+)'/)[1]; const vieja = versionSw(VIEJA), nueva = versionSw(NUEVA); const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage();
    await abrir(p, 'coleccion-zsv10pt5'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForSelector('#album .hueco'); await p.waitForTimeout(800);
    const antes = { col: { 'base1-4': { c: 2, f: true, v: ['Holográfica'] }, 'zsv10pt5-80': { c: 1 }, 'svp-5': { c: 1 }, 'me55-B': { c: 1 }, 'sm1-101a': { c: 1 }, 'si1-3': { c: 0, p: true } }, aj: { apodo: 'Bruno', modo: 'nino', tema: 'auto', texto: 'normal', voz: true, ahorro: 'auto', leidos: ['x'] }, carrito: [{ id: 'base1-4', v: 'holo', n: 1 }] };
    await p.evaluate(a => localStorage.setItem('bruni.v1', JSON.stringify(a)), antes);
    raiz = NUEVA; await p.reload(); await p.waitForSelector('body[data-listo]'); for (let i = 0; i < 40 && await p.evaluate(async v => (await caches.keys()).includes(v), vieja); i++) await p.waitForTimeout(500);
    const cs = await p.evaluate(() => caches.keys()); t('la caché vieja se reemplaza por la nueva', cs.includes(nueva) && !cs.includes(vieja), cs.join());
    const des = await p.evaluate(() => JSON.parse(localStorage.getItem('bruni.v1'))); t('el álbum, los favoritos y el carrito quedan igual', JSON.stringify(des.col) === JSON.stringify(antes.col) && JSON.stringify(des.carrito) === JSON.stringify(antes.carrito), JSON.stringify(des.col));
    await p.evaluate(() => { location.hash = 'inicio'; }); await p.evaluate(() => { location.hash = 'coleccion-zsv10pt5'; }); await p.waitForSelector('#album .hueco'); t('una colección corregida se actualiza (Black Bolt 80)', await p.locator('#album .num span:text-is("80")').count() === 1);
    await p.waitForTimeout(500); await abrir(p, 'colecciones'); await p.waitForSelector('#cat-lista .exp'); t('la app actualizada muestra todas', await p.locator('#cat-lista .exp').count() === EXPS.length);
    await p.click('.cobertura summary'); await p.click('.cobertura [data-accion="offline"]'); await p.waitForFunction(() => /^Listo/.test(document.querySelector('#off-txt').textContent), null, { timeout: 60000 });
    const n = await p.evaluate(async () => new Set((await (await caches.open('bruni-datos-v1')).keys()).map(r => new URL(r.url)).filter(u => u.pathname.includes('/datos/cartas/') && u.search).map(u => u.pathname)).size); t('guardar todo: una copia por colección', n === EXPS.length, n);
    srv.closeAllConnections(); await new Promise(r => srv.close(r)); await c.setOffline(true); await p.reload(); await p.waitForSelector('#cat-lista .exp'); t('sin internet: catálogo completo', await p.locator('#cat-lista .exp').count() === EXPS.length);
    let malas = []; for (const id of ['base1', 'me3', 'me4', 'me5', 'me55', 'me6', 'mep', 'tkxyn']) { await p.evaluate(id => { location.hash = 'coleccion-' + id; }, id); const e = EXPS.find(x => x.id === id); if (!await p.waitForFunction(([id, n]) => { const a = document.querySelector('#album'); return a && a.dataset.set === id && a.querySelectorAll('.hueco').length === n; }, [id, e.total], { timeout: 6000 }).then(() => true, () => false)) malas.push(id); }
    t('sin internet: abren las colecciones', !malas.length, malas.join()); await p.evaluate(() => { location.hash = 'colecciones'; }); await p.waitForSelector('#cat-q'); await p.fill('#cat-q', 'gengar'); t('sin internet: busca cartas', await p.waitForSelector('.res-carta', { timeout: 6000 }).then(() => true, () => false)); }
  await b.close(); srv.close(); console.log(`${PARTE || 'todo'}: ${ok} de ${ok + mal} aprobadas`); process.exit(mal ? 1 : 0);
})();
