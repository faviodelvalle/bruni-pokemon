/* Escáner con fotos reales: corre el lector de verdad (Tesseract en el navegador) sobre fotos de cartas sacadas con celular.
   Uso: node pruebas/reales.playwright.cjs <url base de dist/pwa> <carpeta de fotos> <esperados.json> [salida.json]
   esperados.json: { "IMG_3216.jpeg": "sv10-130", ... } (null = dorso o carta que no está en el catálogo). */
const pw = require('playwright'); const { devices } = pw; const chromium = pw[process.env.MOTOR || 'chromium']; const fs = require('fs'); const path = require('path'); // MOTOR=webkit: motor de Safari
const [BASE, DIR, ESP, SAL] = process.argv.slice(2); const esperados = JSON.parse(fs.readFileSync(ESP, 'utf8'));
(async () => {
  const b = await chromium.launch(); const filas = []; let primera = 0, entre3 = 0, total = 0, falsas = 0;
  const ctx = await b.newContext(Object.assign({}, devices['iPhone 13'], { serviceWorkers: 'block' }));
  await ctx.route(/images\.pokemontcg\.io|images\.scrydex\.com|api\.tcgdex\.net|api\.frankfurter\.dev|dolarapi\.com/, r => r.fulfill({ status: 503, body: '' }));
  const p = await ctx.newPage(); await p.goto(BASE + 'index.html#escanear'); await p.waitForSelector('#foto-galeria', { state: 'attached' });
  for (const [foto, esp] of Object.entries(esperados)) {
    const t0 = Date.now(); await p.evaluate(() => { const e = document.querySelector('#esc-estado'); if (e) e.innerHTML = ''; });
    await p.setInputFiles('#foto-galeria', path.join(DIR, foto));
    await p.waitForSelector('#esc-titulo', { timeout: 240000 });
    const r = await p.evaluate(() => ({ titulo: document.querySelector('#esc-titulo').textContent, ids: [...document.querySelectorAll('[data-sumar]')].map(x => x.dataset.sumar), dbg: window.__escDbg || null }));
    const ok1 = esp ? r.ids[0] === esp : !r.ids.length || /No estoy|No pude/.test(r.titulo); const ok3 = esp ? r.ids.includes(esp) : ok1;
    if (esp) { total++; if (ok1) primera++; if (ok3) entre3++; }
    if (r.ids.length && /encontré/.test(r.titulo) && r.ids[0] !== esp) falsas++;
    filas.push({ foto, esperado: esp, titulo: r.titulo, candidatas: r.ids, seg: Math.round((Date.now() - t0) / 1000), dbg: r.dbg });
    console.log(`${foto}: ${ok1 ? 'OK' : ok3 ? 'entre 3' : 'NO'} · ${r.titulo} · ${r.ids.join(', ')} · ${Math.round((Date.now() - t0) / 1000)} s`);
    await p.goto(BASE + 'index.html#escanear'); await p.waitForSelector('#foto-galeria', { state: 'attached' });
  }
  console.log(`Primera opción correcta: ${primera} de ${total} · entre las mostradas: ${entre3} de ${total} · «¡La encontré!» equivocadas: ${falsas}`);
  if (SAL) fs.writeFileSync(SAL, JSON.stringify(filas, null, 1));
  await b.close();
})();
