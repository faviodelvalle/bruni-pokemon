/* Pruebas del precio promedio y del carrito (v0.18.0), con Playwright + axe-core.
   Uso: node pruebas/precios.playwright.cjs <url base de dist/pwa> <dir capturas> <ruta axe.min.js> [real]
   Por defecto TCGdex, Frankfurter y DolarApi se reemplazan por respuestas fijas (resultado repetible).
   Con «real» al final, además se pide un precio de verdad a TCGdex. */
const chromium = require('playwright')[process.env.MOTOR || 'chromium']; const fs = require('fs'); const path = require('path'); // MOTOR=webkit: motor de Safari
const [BASE, CAPS, AXE, REAL] = process.argv.slice(2); const axe = fs.readFileSync(AXE, 'utf8');
fs.mkdirSync(CAPS, { recursive: true });
let ok = 0, mal = 0; const fallas = [];
const t = (n, c, d = '') => { if (c) ok++; else { mal++; fallas.push(n + (d ? ' → ' + d : '')); } };
const ANCHOS = [[320, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390]];
// Bulbasaur 151 (sv3pt5-1 → sv03.5-001): normal y reverse holo, como responde TCGdex.
const PRECIO = { id: 'sv03.5-001', pricing: { cardmarket: { updated: '2026-12-21T14:33:54.235Z', unit: 'EUR', idProduct: 733595, avg: 0.3, trend: 0.32, avg30: 0.3, 'avg30-holo': 1.2, 'trend-holo': 1.1 },
  tcgplayer: { unit: 'USD', updated: '2026-12-21T14:34:05.910Z', normal: { productId: 502549, marketPrice: 0.4, midPrice: 0.5 }, 'reverse-holofoil': { productId: 502549, marketPrice: 1.5, midPrice: 1.6 } } } };
const CHARIZARD = { id: 'base1-4', pricing: { cardmarket: { updated: '2026-12-21T15:15:50.663Z', unit: 'EUR', idProduct: 273699, avg: 375.08, trend: 353.04, avg30: 333.7 }, tcgplayer: { unit: 'USD', updated: '2026-12-21T15:15:51.060Z', holofoil: { productId: 42382, marketPrice: 1000.69 } } } };
async function simular(ctx, pedidos = []) {
  await ctx.route(/api\.tcgdex\.net\/v2\/en\/cards\//, r => { const u = r.request().url(); pedidos.push(u);
    if (/sv03\.5-001$/.test(u)) return r.fulfill({ json: PRECIO, headers: { 'access-control-allow-origin': '*' } });
    if (/base1-4$/.test(u)) return r.fulfill({ json: CHARIZARD, headers: { 'access-control-allow-origin': '*' } });
    return r.fulfill({ json: { id: 'x', pricing: { cardmarket: null, tcgplayer: null } }, headers: { 'access-control-allow-origin': '*' } }); });
  await ctx.route(/api\.frankfurter\.dev/, r => r.fulfill({ json: { base: 'EUR', date: '2026-12-21', rates: { USD: 1.1 } }, headers: { 'access-control-allow-origin': '*' } }));
  await ctx.route(/dolarapi\.com/, r => r.fulfill({ json: { casa: 'oficial', compra: 1600, venta: 1000, fechaActualizacion: '2026-12-21T13:05:00.000Z' }, headers: { 'access-control-allow-origin': '*' } }));
  await ctx.route(/images\.pokemontcg\.io|images\.scrydex\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(__dirname, 'fixtures', 'carta-sintetica.png')) }));
}
async function revisar(p) {
  return p.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[hidden]'); };
    const over = document.documentElement.scrollWidth - innerWidth; const cortados = [], chicos = [], sup = [];
    document.querySelectorAll('main h1,main h2,main h3,main p,main b,main span,main a,main button,main li').forEach(el => {
      if (!vis(el) || el.closest('.carta-ph,.oculto')) return; const cs = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.display !== 'inline') cortados.push(el.className + ':' + el.textContent.trim().slice(0, 24)); });
    const tact = [...document.querySelectorAll('main a[href], main button, header a')].filter(vis);
    const enCabecera = el => !!el.closest('header.barra');
    tact.forEach(el => { const r = el.getBoundingClientRect(); if (r.height < 44 || r.width < 44) chicos.push((el.textContent.trim() || el.getAttribute('aria-label')).slice(0, 20) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
    const rs = tact.map(el => [el, el.getBoundingClientRect()]);
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const [a, ra] = rs[i], [b, rb] = rs[j]; if (a.contains(b) || b.contains(a) || enCabecera(a) !== enCabecera(b)) continue;
      const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top); if (x > 2 && y > 2) sup.push(a.textContent.trim().slice(0, 12) + '/' + b.textContent.trim().slice(0, 12)); }
    return { over, cortados: cortados.slice(0, 4), chicos: chicos.slice(0, 4), sup: sup.slice(0, 4) };
  });
}
const axeRun = async p => { await p.evaluate(() => scrollTo(0, 0)); await p.addScriptTag({ content: axe }); return p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(x => x.id + '(' + x.nodes.length + '):' + x.nodes[0].target)); };
(async () => {
  const b = await chromium.launch();
  // 1. Ficha de la carta: precio promedio, variantes, pesos, enlaces y carrito
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const pedidos = []; await simular(ctx, pedidos); const p = await ctx.newPage();
    await p.goto(BASE + 'index.html#carta-sv3pt5-1'); await p.waitForSelector('.precio-grande b', { timeout: 15000 });
    t('carta: pide el precio a TCGdex con el id convertido (sv03.5-001)', pedidos.some(u => /\/cards\/sv03\.5-001$/.test(u)), pedidos.join());
    // normal: TCGplayer 0,40 y Cardmarket 0,30 € × 1,1 = 0,33 → promedio 0,365
    let tx = await p.textContent('.precio-caja'); t('carta: promedio de TCGplayer y Cardmarket en dólares', tx.includes('US$ 0,37') || tx.includes('US$ 0,36'), tx);
    t('carta: muestra las dos páginas', tx.includes('TCGplayer') && tx.includes('Cardmarket') && tx.includes('0,30 €'), tx);
    t('carta: equivalente en pesos con dólar oficial', /≈ \$ 36[45]/.test(tx) && tx.includes('dólar oficial'), tx);
    t('carta: enlaces a TCGplayer, Cardmarket y ventas de eBay', await p.$$eval('.precio-enlaces a', a => a.map(x => x.href).join(' ')).then(h => /tcgplayer\.com\/product\/502549/.test(h) && /cardmarket\.com/.test(h) && /ebay\.com.*LH_Sold=1/.test(h)));
    t('carta: los enlaces se abren aparte y sin datos de quien llega', await p.$$eval('.precio-enlaces a', a => a.every(x => x.target === '_blank' && /noopener/.test(x.rel) && /noreferrer/.test(x.rel))));
    await p.click('[data-pvar="reverse-holofoil"]'); await p.waitForTimeout(200); tx = await p.textContent('.precio-caja');
    // reverse: 1,50 y 1,20 € × 1,1 = 1,32 → 1,41
    t('carta: al elegir Reverse holo cambia el precio (Cardmarket holo)', tx.includes('US$ 1,41'), tx);
    t('carta: variante elegida marcada', (await p.getAttribute('[data-pvar="reverse-holofoil"]', 'aria-pressed')) === 'true');
    t('carta: «Escuchar» dice el precio', /vale más o menos/.test(await p.getAttribute('.precio-caja [data-accion="hablar"]', 'data-texto')));
    t('cabecera: carrito vacío sin número', await p.isHidden('#carrito-n'));
    await p.click('.precio-caja [data-carrito]'); await p.waitForTimeout(150);
    t('carrito: el número de la cabecera sube a 1', (await p.textContent('#carrito-n')) === '1' && await p.isVisible('#carrito-n'));
    t('carrito: el botón avisa que ya está', (await p.textContent('.precio-caja [data-carrito]')).includes('tenés 1'));
    await p.click('.precio-caja [data-carrito]'); t('carrito: agregar otra suma 2', (await p.textContent('#carrito-n')) === '2');
    // Charizard (holo, sin variante normal): usa el precio común de Cardmarket, no el «-holo»
    await p.goto(BASE + 'index.html#carta-base1-4'); await p.waitForSelector('h1:text("Charizard")'); await p.waitForSelector('.precio-grande b');
    tx = await p.textContent('.precio-caja'); t('Charizard Base: (1000,69 + 333,70 € × 1,1) / 2 = US$ 683,88', tx.includes('US$ 683,88'), tx);
    t('Charizard: sin selector de variante si hay una sola', await p.locator('[data-pvar]').count() === 0);
    await p.click('.precio-caja [data-carrito]');
    // 2. Carrito: lista, total, más/menos, quitar, vaciar
    await p.click('#carrito-chip'); await p.waitForSelector('h1:text("Mi carrito")'); await p.waitForSelector('.carrito-total .precio-grande b');
    t('carrito: dos renglones (Bulbasaur reverse ×2 y Charizard)', await p.locator('.carrito-item').count() === 2);
    tx = await p.textContent('#carrito-total'); t('carrito: total 2 × 1,41 + 683,88 = US$ 686,70', tx.includes('US$ 686,70') && tx.includes('3 cartas'), tx);
    t('carrito: total en pesos', tx.includes('$ 686.700'), tx);
    t('carrito: aclara que no compra ni vende', (await p.textContent('main')).includes('no compra ni vende nada'));
    const ax = await axeRun(p); t('carrito: axe WCAG 2.2 AA', !ax.length, ax.join());
    await p.click('[data-car-menos="0"]'); await p.waitForSelector('.carrito-total .precio-grande b');
    t('carrito: «−» deja 1 Bulbasaur', (await p.textContent('#carrito-n')) === '2' && (await p.textContent('#carrito-total')).includes('US$ 685,29'), await p.textContent('#carrito-total'));
    await p.click('[data-car-quitar="1"]'); await p.waitForSelector('.carrito-total .precio-grande b');
    t('carrito: «Quitar» saca a Charizard', await p.locator('.carrito-item').count() === 1 && (await p.textContent('#carrito-n')) === '1');
    await p.reload(); await p.waitForSelector('body[data-listo]'); t('carrito: queda guardado al recargar', await p.locator('.carrito-item').count() === 1);
    await p.click('[data-accion="carrito-vaciar"]'); t('carrito: pide confirmación antes de vaciar', await p.isVisible('#confirmar-carrito'));
    await p.click('[data-accion="carrito-vaciar-si"]'); await p.waitForSelector('h2:text("Tu carrito está vacío")'); t('carrito: vaciado', await p.isHidden('#carrito-n'));
    // Sin conexión: muestra el último precio guardado
    await p.goto(BASE + 'index.html#carta-sv3pt5-1'); await p.waitForSelector('.precio-grande b');
    await p.evaluate(() => { const k = 'bruni.precios.v1'; const m = JSON.parse(localStorage.getItem(k)); Object.values(m).forEach(x => x.t = 0); localStorage.setItem(k, JSON.stringify(m)); });
    await ctx.unroute(/api\.tcgdex\.net\/v2\/en\/cards\//); await ctx.route(/api\.tcgdex\.net/, r => r.abort());
    await p.reload(); await p.waitForSelector('.precio-grande b', { timeout: 20000 }).catch(() => {});
    t('sin conexión: usa el último precio guardado y lo avisa', (await p.textContent('.precio-caja')).includes('sin conexión'), await p.textContent('.precio-caja'));
    await ctx.close(); }
  // 3. Escáner: encuentra la carta, muestra el precio y la agrega al carrito (lector reemplazado por uno fijo)
  for (const [w, h] of ANCHOS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await simular(ctx); const p = await ctx.newPage();
    await p.route('**/escaner/escaner.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.BruniEscaner={assessQuality:()=>({verdict:'ok',checks:[]}),readCard:async()=>({text:'Bulbasaur 001/165'}),identificarLocal:(t,cat)=>({confianza:'alta',candidatas:[{carta:cat.find(c=>c.id==='sv3pt5-1')}]})};" }));
    await p.goto(BASE + 'index.html#escanear'); await p.waitForSelector('#foto-galeria', { state: 'attached' });
    await p.setInputFiles('#foto-galeria', path.join(__dirname, '..', 'src', 'iconos', 'icono-192.png'));
    await p.waitForSelector('.esc-cand .precio-grande b', { timeout: 90000 });
    t(`${w}x${h} escáner: muestra el precio promedio`, (await p.textContent('.esc-cand .precio-caja')).includes('US$ 0,3'));
    await p.click('.esc-cand [data-carrito]'); t(`${w}x${h} escáner: agrega al carrito`, (await p.textContent('#carrito-n')) === '1');
    const rv = await revisar(p); t(`${w}x${h} escáner: sin desbordes, textos cortados ni superpuestos`, !rv.over && !rv.cortados.length && !rv.sup.length, JSON.stringify(rv));
    t(`${w}x${h} escáner: botones táctiles de 44 px o más`, !rv.chicos.length, rv.chicos.join());
    if ([320, 390, 768, 1440].includes(w)) await p.screenshot({ path: `${CAPS}/${w}x${h}-escaner-precio.png`, fullPage: true });
    if (w === 390) { const ax = await axeRun(p); t('escáner con precio: axe WCAG 2.2 AA', !ax.length, ax.join()); }
    await p.goto(BASE + 'index.html#carrito'); await p.waitForSelector('.carrito-total .precio-grande b');
    const rc = await revisar(p); t(`${w}x${h} carrito: sin desbordes, textos cortados ni superpuestos`, !rc.over && !rc.cortados.length && !rc.sup.length, JSON.stringify(rc));
    t(`${w}x${h} carrito: botones táctiles de 44 px o más`, !rc.chicos.length, rc.chicos.join());
    if ([390, 768, 1440].includes(w)) await p.screenshot({ path: `${CAPS}/${w}x${h}-carrito.png`, fullPage: true });
    await ctx.close();
  }
  // 4. Tema oscuro: contraste del precio y del carrito
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', serviceWorkers: 'block' }); await simular(ctx); const p = await ctx.newPage();
    await p.goto(BASE + 'index.html#carta-sv3pt5-1'); await p.waitForSelector('.precio-grande b'); await p.click('.precio-caja [data-carrito]');
    let ax = await axeRun(p); t('tema oscuro: ficha con precio, axe', !ax.length, ax.join());
    await p.goto(BASE + 'index.html#carrito'); await p.waitForSelector('.carrito-total .precio-grande b'); ax = await axeRun(p); t('tema oscuro: carrito, axe', !ax.length, ax.join());
    await p.screenshot({ path: `${CAPS}/390x844-carrito-oscuro.png`, fullPage: true }); await ctx.close(); }
  // 5. Precio real de TCGdex (opcional)
  if (REAL === 'real') { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }); const p = await ctx.newPage();
    await p.goto(BASE + 'index.html#carta-sv3pt5-6'); const llego = await p.waitForSelector('.precio-grande b', { timeout: 30000 }).then(() => true, () => false);
    t('real: Charizard ex 151 n.º 6 trae precio de TCGdex', llego, await p.textContent('.precio-caja').catch(() => ''));
    if (llego) console.log('Precio real sv3pt5-6:', (await p.textContent('.precio-caja')).replace(/\s+/g, ' ').slice(0, 300));
    await p.screenshot({ path: `${CAPS}/1280x800-carta-precio-real.png`, fullPage: false }); await ctx.close(); }
  await b.close();
  console.log(`${ok} de ${ok + mal} comprobaciones aprobadas`); fallas.slice(0, 60).forEach(f => console.log('FALLA', f));
  process.exit(mal ? 1 : 0);
})();
