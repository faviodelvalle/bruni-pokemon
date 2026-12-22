/* Pruebas de «¿Es original?», «¿En qué estado está?», señales de carta falsa y cámara con marco (v0.19.0).
   Uso: node pruebas/original.playwright.cjs <url base de dist/pwa> <dir capturas> <ruta axe.min.js>
   La cámara se prueba con la cámara falsa de Chromium y un video armado con ffmpeg desde pruebas/fixtures/carta-sintetica.png. */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const [BASE, CAPS, AXE] = process.argv.slice(2); const axe = fs.readFileSync(AXE, 'utf8');
fs.mkdirSync(CAPS, { recursive: true });
let ok = 0, mal = 0; const fallas = [];
const t = (n, c, d = '') => { if (c) ok++; else { mal++; fallas.push(n + (d ? ' → ' + d : '')); } };
const ANCHOS = [[320, 640], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390]];
const FIX = path.join(__dirname, 'fixtures', 'carta-sintetica.png');
const lector = texto => `window.BruniEscaner={assessQuality:()=>({verdict:'ok',checks:[]}),readCard:async()=>({text:${JSON.stringify(texto)}}),identificarLocal:(t,cat)=>({confianza:'alta',candidatas:[{carta:cat.find(c=>c.id==='sv3pt5-1')}],pistas:{numeros:[...t.matchAll(/(\\d{1,3})\\/(\\d{2,3})/g)].map(m=>({local:m[1],total:+m[2],raw:m[0]})),ps:[...t.matchAll(/HP\\s?(\\d{2,4})/g)].map(m=>+m[1]),dex:[],codigos:[]}})};`;
async function preparar(ctx) {
  await ctx.route(/images\.pokemontcg\.io|images\.scrydex\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(FIX) }));
  await ctx.route(/api\.tcgdex\.net|api\.frankfurter\.dev|dolarapi\.com/, r => r.fulfill({ status: 503, body: '' }));
}
async function revisar(p) {
  return p.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[hidden]'); };
    const over = document.documentElement.scrollWidth - innerWidth; const cortados = [], chicos = [], sup = [];
    document.querySelectorAll('main h1,main h2,main p,main b,main span,main a,main button,main li,main label').forEach(el => {
      if (!vis(el) || el.closest('.carta-ph,.oculto')) return; const cs = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.display !== 'inline') cortados.push(el.className + ':' + el.textContent.trim().slice(0, 24)); });
    const tact = [...document.querySelectorAll('main a[href], main button, main label.estado-op, main label.boton')].filter(vis);
    tact.forEach(el => { const r = el.getBoundingClientRect(); if (r.height < 44 || r.width < 44) chicos.push(el.textContent.trim().slice(0, 20) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
    const rs = tact.map(el => [el, el.getBoundingClientRect()]);
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const [a, ra] = rs[i], [b, rb] = rs[j]; if (a.contains(b) || b.contains(a)) continue;
      const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top); if (x > 2 && y > 2) sup.push(a.textContent.trim().slice(0, 12) + '/' + b.textContent.trim().slice(0, 12)); }
    return { over, cortados: cortados.slice(0, 4), chicos: chicos.slice(0, 4), sup: sup.slice(0, 4) };
  });
}
const axeRun = async p => { await p.evaluate(() => scrollTo(0, 0)); await p.addScriptTag({ content: axe }); return p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(x => x.id + '(' + x.nodes.length + '):' + x.nodes[0].target)); };
function video(nombre, brillo) { // carta centrada sobre una mesa, 1280×720, 3 s
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cam-')); const y4m = path.join(dir, nombre + '.y4m');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x785A3C:s=1280x720:r=10', '-loop', '1', '-i', FIX, '-filter_complex', `[1]scale=400:558[c];[0][c]overlay=440:52,eq=brightness=${brillo}`, '-t', '3', '-pix_fmt', 'yuv420p', y4m]);
  return y4m;
}
(async () => {
  const b = await chromium.launch();
  // 1. Guía «¿Es original?»
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await preparar(ctx); const p = await ctx.newPage();
    await p.goto(BASE + 'index.html#original-sv3pt5-1'); await p.waitForSelector('h1:text("¿Es original?")');
    t('original: 10 pruebas con su fuente', await p.locator('.original-lista > li').count() === 10 && (await p.textContent('.original-lista')).includes('Fuente: Cardmarket'));
    t('original: dice que una foto no alcanza', (await p.textContent('main')).includes('Con una foto no se puede saber seguro'));
    t('original: muestra la carta con la que comparar (151, N.º 1)', (await p.textContent('main')).includes('Bulbasaur') && await p.locator('.original-ref .carta-img').count() === 1);
    t('original: PS máximo tomado de los datos (380)', (await p.textContent('.original-lista')).includes('380'));
    await p.click('[data-orig="tilde"][data-orig-v="si"]'); await p.click('[data-orig="nombre"][data-orig-v="si"]');
    t('original: con Sí y sin No dice que va bien', (await p.textContent('#original-res')).includes('2 de 10'));
    await p.click('[data-orig="dorso"][data-orig-v="no"]'); let tx = await p.textContent('#original-res');
    t('original: un No avisa y pide ayuda a un grande', tx.includes('1 señal') && tx.includes('grande'), tx);
    t('original: botón marcado', (await p.getAttribute('[data-orig="dorso"][data-orig-v="no"]', 'aria-pressed')) === 'true');
    await p.click('[data-orig="dorso"][data-orig-v="no"]'); t('original: tocar otra vez desmarca', !(await p.textContent('#original-res')).includes('señal'));
    for (const x of ['ps', 'numero', 'simbolos', 'letra', 'dorso', 'textura', 'borde', 'luz']) await p.click(`[data-orig="${x}"][data-orig-v="si"]`).catch(() => {});
    t('original: todas Sí no afirma que sea original seguro', (await p.textContent('#original-res')).includes('solo una empresa especializada'));
    let ax = await axeRun(p); t('original: axe WCAG 2.2 AA', !ax.length, ax.join());
    // 2. Estado de la carta
    await p.goto(BASE + 'index.html#estado-sv3pt5-1'); await p.waitForSelector('#form-estado');
    t('estado: 5 preguntas', await p.locator('#form-estado fieldset').count() === 5);
    t('estado: aclara que no es nota oficial de PSA', (await p.textContent('main')).includes('no una nota oficial'));
    for (const q of ['centrado', 'esquinas', 'bordes', 'superficie', 'doblez']) await p.check(`input[name="est-${q}"][value="0"]`);
    tx = await p.textContent('#estado-res'); t('estado: todo perfecto = 100 % y PSA 10 Gem Mint', tx.includes('100 %') && tx.includes('PSA 10') && tx.includes('Gem Mint'), tx);
    await p.check('input[name="est-esquinas"][value="1"]'); tx = await p.textContent('#estado-res');
    t('estado: esquinas con puntito blanco → PSA 8 y 80 %', tx.includes('PSA 8') && tx.includes('80 %'), tx);
    await p.check('input[name="est-doblez"][value="1"]'); tx = await p.textContent('#estado-res');
    t('estado: un doblez baja a PSA 4', tx.includes('PSA 4') && tx.includes('40 %'), tx);
    ax = await axeRun(p); t('estado: axe WCAG 2.2 AA', !ax.length, ax.join());
    await p.goto(BASE + 'index.html#carta-sv3pt5-1'); await p.waitForSelector('#h-revisar');
    t('carta: muestra el estado guardado', (await p.textContent('#h-revisar + p')).includes('PSA 4'));
    await p.reload(); await p.waitForSelector('#h-revisar'); t('estado: queda guardado al recargar', (await p.textContent('main')).includes('PSA 4'));
    await ctx.close(); }
  // 3. Señales de carta falsa en el escáner
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await preparar(ctx); const p = await ctx.newPage();
    await p.route('**/escaner/escaner.js', r => r.fulfill({ contentType: 'text/javascript', body: lector('Bulbasaur HP 1000 001/999 2nd edition') }));
    await p.goto(BASE + 'index.html#escanear'); await p.waitForSelector('#foto-galeria', { state: 'attached' });
    await p.setInputFiles('#foto-galeria', FIX); await p.waitForSelector('.esc-cand', { timeout: 90000 });
    const tx = await p.textContent('.senales'); t('señales: PS imposibles', tx.includes('1000 PS') && tx.includes('380'), tx);
    t('señales: 2nd edition no existe', tx.includes('2nd edition'), tx); t('señales: número que no es de esa colección', tx.includes('001/999'), tx);
    t('señales: aclara que puede ser un error de lectura', tx.includes('leído mal'));
    t('escáner: enlaces a ¿Es original? y ¿En qué estado está?', await p.locator('.esc-cand a[href="#original-sv3pt5-1"]').count() === 1 && await p.locator('.esc-cand a[href="#estado-sv3pt5-1"]').count() === 1);
    await p.goto(BASE + 'index.html#inicio'); await p.unroute('**/escaner/escaner.js');
    await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await preparar(ctx); const p = await ctx.newPage();
    await p.route('**/escaner/escaner.js', r => r.fulfill({ contentType: 'text/javascript', body: lector('Bulbasaur HP 70 001/165') }));
    await p.goto(BASE + 'index.html#escanear'); await p.setInputFiles('#foto-galeria', FIX); await p.waitForSelector('.esc-cand', { timeout: 90000 });
    t('señales: carta normal sin avisos', (await p.textContent('.senales')).includes('No vi señales raras'), await p.textContent('.senales')); await ctx.close(); }
  await b.close();
  // 4. Cámara con marco (cámara falsa de Chromium)
  for (const [caso, brillo] of [['bien', 0], ['oscuro', -0.55]]) {
    const y4m = video(caso, brillo);
    const bc = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-video-capture=' + y4m] });
    for (const [w, h] of caso === 'bien' ? ANCHOS : [[390, 844]]) {
      const ctx = await bc.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', permissions: ['camera'] }); await preparar(ctx); const p = await ctx.newPage();
      await p.route('**/escaner/escaner.js', r => r.fulfill({ contentType: 'text/javascript', body: lector('Bulbasaur HP 70 001/165') }));
      await p.goto(BASE + 'index.html#escanear'); await p.waitForSelector('[data-accion="cam-abrir"]');
      await p.click('[data-accion="cam-abrir"]'); await p.waitForSelector('#cam-video'); await p.waitForFunction(() => { const v = document.querySelector('#cam-video'); return v && v.videoWidth > 0; }, null, { timeout: 15000 });
      if (caso === 'oscuro') {
        await p.waitForTimeout(1500); const m = await p.textContent('#cam-msg');
        t('cámara oscura: avisa que falta luz', /Falta luz/.test(m), m); t('cámara oscura: no saca la foto sola', await p.locator('#cam-video').count() === 1);
        await p.screenshot({ path: `${CAPS}/390x844-camara-oscura.png` });
        await p.click('[data-accion="cam-cerrar"]'); t('cámara: «Cerrar cámara» la apaga', await p.locator('#cam-video').count() === 0);
      } else {
        if ([390, 1280].includes(w)) { await p.evaluate(() => { document.querySelector('#cam-auto').checked = false; }); await p.waitForTimeout(1500);
          t(`${w}x${h} cámara: con buena luz dice «¡Perfecto!»`, (await p.textContent('#cam-msg')).includes('Perfecto'), await p.textContent('#cam-msg'));
          t(`${w}x${h} cámara: marco verde cuando está bien`, await p.locator('#cam-marco.bien').count() === 1);
          const rv = await revisar(p); t(`${w}x${h} cámara: sin desbordes ni botones chicos`, !rv.over && !rv.cortados.length && !rv.chicos.length && !rv.sup.length, JSON.stringify(rv));
          const ax = await axeRun(p); t(`${w}x${h} cámara: axe`, !ax.length, ax.join());
          await p.screenshot({ path: `${CAPS}/${w}x${h}-camara.png` });
          await p.evaluate(() => { document.querySelector('#cam-auto').checked = true; }); }
        const sola = await p.waitForSelector('.esc-cand', { timeout: 90000 }).then(() => true, () => false);
        t(`${w}x${h} cámara: saca la foto sola y encuentra la carta`, sola, await p.textContent('#esc-estado').catch(() => ''));
        t(`${w}x${h} cámara: se apaga después de la foto`, await p.locator('#cam-video').count() === 0);
        const rv = await revisar(p); t(`${w}x${h} resultado: sin desbordes, cortes ni superpuestos`, !rv.over && !rv.cortados.length && !rv.sup.length, JSON.stringify(rv));
        await p.goto(BASE + 'index.html#estado-sv3pt5-1'); await p.waitForSelector('#form-estado'); const re = await revisar(p);
        t(`${w}x${h} estado: sin desbordes, cortes ni botones chicos`, !re.over && !re.cortados.length && !re.chicos.length && !re.sup.length, JSON.stringify(re));
        if ([390, 768, 1440].includes(w)) await p.screenshot({ path: `${CAPS}/${w}x${h}-estado.png`, fullPage: true });
        await p.goto(BASE + 'index.html#original-sv3pt5-1'); await p.waitForSelector('.original-lista'); const ro = await revisar(p);
        t(`${w}x${h} original: sin desbordes, cortes ni botones chicos`, !ro.over && !ro.cortados.length && !ro.chicos.length && !ro.sup.length, JSON.stringify(ro));
        if ([390, 768, 1440].includes(w)) await p.screenshot({ path: `${CAPS}/${w}x${h}-original.png`, fullPage: true });
      }
      await ctx.close();
    }
    await bc.close(); fs.rmSync(path.dirname(y4m), { recursive: true, force: true });
  }
  // 5. Sin permiso de cámara: queda la cámara del sistema
  { const bc = await chromium.launch({ args: ['--use-fake-device-for-media-stream'] }); const ctx = await bc.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const p = await ctx.newPage();
    await p.goto(BASE + 'index.html#escanear'); await p.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })); });
    await p.click('[data-accion="cam-abrir"]'); await p.waitForSelector('#esc-camara .nota');
    t('sin permiso: explica y ofrece la cámara del celular', (await p.textContent('#esc-camara')).includes('permiso') && await p.locator('#esc-camara label[for="foto-camara"]').count() === 1);
    await bc.close(); }
  console.log(`${ok} de ${ok + mal} comprobaciones aprobadas`); fallas.slice(0, 60).forEach(f => console.log('FALLA', f));
  process.exit(mal ? 1 : 0);
})();
