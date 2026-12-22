/* Cámara con marco + lector de verdad: la cámara falsa de Chromium pasa un video con una foto real de carta.
   Uso: node pruebas/camara-real.playwright.cjs <url base de dist/pwa> <video.y4m> <id esperado> [ancho alto]  */
const { chromium, devices } = require('playwright');
const [BASE, Y4M, ESP, W, H] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-video-capture=' + Y4M] });
  const opc = W ? { viewport: { width: +W, height: +H } } : Object.assign({}, devices['iPhone 13']);
  const ctx = await b.newContext(Object.assign(opc, { serviceWorkers: 'block', permissions: ['camera'] }));
  await ctx.route(/images\.pokemontcg\.io|images\.scrydex\.com|api\.tcgdex\.net|api\.frankfurter\.dev|dolarapi\.com/, r => r.fulfill({ status: 503, body: '' }));
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto(BASE + 'index.html#escanear'); await p.click('[data-accion="cam-abrir"]');
  await p.waitForSelector('#esc-titulo', { timeout: 300000 });
  const r = await p.evaluate(() => ({ titulo: document.querySelector('#esc-titulo').textContent, ids: [...document.querySelectorAll('[data-sumar]')].map(x => x.dataset.sumar) }));
  console.log(`${Y4M.split('/').pop()}: ${r.ids[0] === ESP ? 'OK' : r.ids.includes(ESP) ? 'entre las mostradas' : 'NO'} · ${r.titulo} · ${r.ids.join(', ')} · ${Math.round((Date.now() - t0) / 1000)} s`);
  await b.close(); process.exit(r.ids.includes(ESP) ? 0 : 1);
})();
