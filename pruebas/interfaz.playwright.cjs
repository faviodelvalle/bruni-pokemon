/* Pruebas de interfaz de BRUNI Pokémon (Playwright + axe-core).
   Uso: node pruebas/interfaz.playwright.cjs <url base de dist/pwa> <dir capturas> <ruta axe.min.js> */
const { chromium } = require('playwright'); const fs = require('fs');
const [BASE, CAPS, AXE] = process.argv.slice(2); const axe = fs.readFileSync(AXE, 'utf8');
fs.mkdirSync(CAPS, { recursive: true });
const ANCHOS = [[320, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390], [667, 375]];
const VISTAS = ['escanear', 'pronto-academia', 'inicio', 'pokedex', 'pokemon-94', 'colecciones', 'coleccion-sv3pt5', 'carta-base3-5', 'album', 'mas'];
let ok = 0, mal = 0; const fallas = [];
const t = (n, c, d = '') => { if (c) ok++; else { mal++; fallas.push(n + (d ? ' → ' + d : '')); } };
const errorReal = m => !/Failed to load resource|ERR_|net::|images\.pokemontcg|raw\.githubusercontent/.test(m);
async function revisar(p) {
  return p.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[hidden],details:not([open]) > :not(summary)'); };
    const over = document.documentElement.scrollWidth - innerWidth;
    const cortados = [], chicos = [], letra = [], sup = [];
    document.querySelectorAll('h1,h2,h3,p,b,span,a,button,label,dt,dd,li,summary,small,td,th').forEach(el => {
      if (!vis(el) || el.closest('.chips,.carta-ph,.oculto,.tabla,.foto .ph')) return;
      const cs = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.display !== 'inline') cortados.push(el.className + ':' + el.textContent.trim().slice(0, 24));
      if (el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(cs.fontSize) < 12.5) letra.push(el.tagName + ' ' + cs.fontSize + ' ' + el.textContent.trim().slice(0, 16));
    });
    const tact = [...document.querySelectorAll('main a[href], main button, main select, main input:not(.oculto), nav a, header a')].filter(el => vis(el) && !el.closest('.migas'));
    tact.forEach(el => { const r = (el.closest('label.cambio') || el).getBoundingClientRect(); if (r.height < 44 || r.width < 44) chicos.push((el.textContent || el.getAttribute('aria-label') || el.id).trim().slice(0, 18) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
    const rs = tact.map(el => [el, el.getBoundingClientRect()]);
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const [a, ra] = rs[i], [b, rb] = rs[j]; if (a.contains(b) || b.contains(a)) continue;
      const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (x > 2 && y > 2 && getComputedStyle(a).position !== 'fixed' && getComputedStyle(b).position !== 'fixed' && !a.closest('.nav') && !b.closest('.nav')) sup.push(a.textContent.trim().slice(0, 12) + '|' + b.textContent.trim().slice(0, 12));
    }
    return { over, cortados: cortados.slice(0, 4), chicos: chicos.slice(0, 4), letra: letra.slice(0, 4), sup: sup.slice(0, 4) };
  });
}
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of ANCHOS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && errorReal(m.text())) errs.push(m.text()); });
    await p.goto(BASE + 'index.html#inicio'); await p.waitForSelector('body[data-listo]');
    for (const v of VISTAS) {
      await p.evaluate(v => { location.hash = v; }, v); await p.waitForFunction(v => !document.querySelector('.cargando') && document.title !== 'BRUNI Pokémon', v); await p.waitForTimeout(250);
      const r = await revisar(p); const tag = `${w}x${h} ${v}`;
      t(tag + ' sin scroll horizontal', r.over <= 0, r.over);
      t(tag + ' sin textos cortados', !r.cortados.length, r.cortados.join(' / '));
      t(tag + ' táctil ≥44 px', !r.chicos.length, r.chicos.join(' / '));
      t(tag + ' letra ≥13 px', !r.letra.length, r.letra.join(' / '));
      t(tag + ' sin superposiciones', !r.sup.length, r.sup.join(' / '));
      if ([320, 390, 768, 1440, 2560].includes(w) || (w === 844 && v === 'inicio')) {
        await p.addScriptTag({ content: axe });
        const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(x => x.id + '(' + x.nodes.length + '):' + x.nodes[0].target));
        t(tag + ' axe WCAG 2.2 AA', !ax.length, ax.join(' '));
      }
      if ([320, 390, 768, 1024, 1440, 1920, 2560].includes(w) && ['inicio', 'pokemon-94', 'coleccion-sv3pt5', 'carta-base3-5', 'pokedex'].includes(v)) await p.screenshot({ path: `${CAPS}/${w}x${h}-${v}.png`, fullPage: false });
    }
    t(`${w}x${h} sin errores de consola`, !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // Flujos funcionales
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const p = await ctx.newPage();
  await p.goto(BASE + 'index.html#pokedex'); await p.waitForSelector('body[data-listo]');
  await p.fill('#buscar', 'gengar'); t('búsqueda por nombre', (await p.textContent('#cuenta')) === '1 Pokémon');
  await p.fill('#buscar', '094'); t('búsqueda por número', await p.locator('#lista .esp').count() === 1);
  await p.fill('#buscar', ''); await p.click('[data-gen="1"]'); await p.click('[data-tipo="8"]'); t('filtro gen I + Fantasma = 3', (await p.textContent('#cuenta')) === '3 Pokémon');
  await p.click('#lista a[href="#pokemon-94"]'); await p.waitForSelector('h1:text("Gengar")');
  t('ficha Gengar: cadena', (await p.locator('.evo a b').allTextContents()).join('>') === 'Gastly>Haunter>Gengar');
  await p.click('a[href="#carta-base3-5"]'); await p.waitForSelector('h1:text("Gengar")'); t('Gengar → Fossil 5/62', (await p.textContent('.etq')).includes('5 de 62'));
  t('migas muestran Gengar', (await p.textContent('.migas')).includes('Gengar'));
  await p.click('[data-copias="1"]'); await p.click('[data-copias="1"]'); t('2 copias = repetida', (await p.textContent('#copias-txt')).includes('repetida'));
  await p.click('[data-flag="f"]'); t('favorita marcada', (await p.getAttribute('[data-flag="f"]', 'aria-pressed')) === 'true');
  await p.click('a.chip[href="#coleccion-base3"]'); await p.waitForSelector('#album .hueco');
  t('álbum Fossil 62 cartas', await p.locator('#album .hueco').count() === 62);
  t('progreso Fossil 1/62', (await p.textContent('#prog-texto')).includes('Tengo 1 de 62'));
  await p.goto(BASE + 'index.html#coleccion-sv3pt5'); await p.waitForSelector('#album .hueco');
  for (let i = 0; i < 75; i++) await p.locator('#album [data-marcar]').nth(i).click();
  t('ejemplo del informe: 75 de 207 · 36,23 %', (await p.textContent('#prog-texto')).includes('Tengo 75 de 207 · me faltan 132 · 36,23 %'), await p.textContent('#prog-texto'));
  await p.click('[data-modo="base"]'); t('modalidad base 165', (await p.textContent('#prog-texto')).includes('de 165'));
  await p.click('[data-ver="faltan"]'); t('filtro me faltan', await p.locator('#album .hueco').count() === 90);
  await p.click('.lista-esp, a.chip[href="#pokemon-4"]').catch(() => {}); await p.goto(BASE + 'index.html#coleccion-sv3pt5'); await p.click('a.chip[href="#pokemon-4"]'); await p.waitForSelector('h1:text("Charmander")');
  t('151 → Charmander → sus cartas', await p.locator('#cartas .hueco').count() > 30);
  await p.reload(); await p.waitForSelector('body[data-listo]'); await p.goto(BASE + 'index.html#album'); await p.waitForSelector('h1:text("Mi álbum")');
  t('álbum persiste tras recargar', (await p.textContent('.cifra b')).trim() === '76');
  await p.goto(BASE + 'index.html#mas'); await p.selectOption('#aj-tema', 'dark'); t('tema oscuro', (await p.getAttribute('html', 'data-theme')) === 'dark');
  await p.addScriptTag({ content: axe }); const axd = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2aa'] })).violations.map(x => x.id)); t('axe en tema oscuro', !axd.length, axd.join());
  await p.screenshot({ path: `${CAPS}/390x844-mas-oscuro.png` });
  await p.selectOption('#aj-tema', 'auto');
  await p.goto(BASE + 'index.html#inicio'); await p.reload(); await p.waitForSelector('body[data-listo]'); await p.keyboard.press('Tab'); t('enlace saltar al contenido con teclado', (await p.evaluate(() => document.activeElement.className)) === 'saltar');
  await p.keyboard.press('Enter'); t('saltar lleva al contenido sin cambiar de página', (await p.evaluate(() => document.activeElement.id + location.hash)) === 'main#inicio');
  await p.goto(BASE + 'index.html#inicio'); await p.waitForSelector('body[data-listo]');
  await p.click('a.loseta[href="#escanear"]'); await p.waitForSelector('h1:has-text("Escanear")');
  await p.setInputFiles('#foto-galeria', __dirname + '/fixtures/carta-sintetica.png');
  const encontrada = await p.waitForSelector('[data-sumar]', { timeout: 180000 }).then(() => true, () => false);
  t('escáner: encuentra candidatas para la foto de prueba', encontrada, await p.textContent('#esc-estado'));
  if (encontrada) { const ids = await p.$$eval('[data-sumar]', b => b.map(x => x.dataset.sumar)); t('escáner: Pikachu 58/102 de Base entre las candidatas', ids.includes('base1-58'), ids.join());
    await p.click('[data-sumar="base1-58"]').catch(() => {}); await p.waitForSelector('#copias', { timeout: 8000 }).catch(() => {}); t('escáner: suma la carta y abre su ficha', (await p.textContent('#copias').catch(() => '0')).trim() === '1'); }
  await p.goto(BASE + 'index.html#inicio'); await p.click('a.loseta[href="#pronto-academia"]'); t('academia muestra próximamente', await p.waitForSelector('h1:has-text("Academia")', { timeout: 5000 }).then(() => true, () => false));
  await p.goto(BASE + 'index.html#inicio'); await p.click('a.loseta[href="iq/index.html"]'); await p.waitForLoadState('load'); await p.waitForTimeout(800);
  t('IQ Bruno abre dentro del sitio', /IQ Bruno/.test(await p.title()) && await p.locator('.volver-bruni').count() === 1);
  await p.click('.volver-bruni'); await p.waitForSelector('body[data-listo]'); t('volver de IQ Bruno a BRUNI', (await p.textContent('h1')) === 'Inicio');
  await ctx.close();
  // Sin conexión (service worker)
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await c2.newPage();
  await q.goto(BASE + 'index.html#coleccion-base3'); await q.waitForSelector('#album .hueco');
  await q.evaluate(() => navigator.serviceWorker.ready); await q.reload(); await q.waitForSelector('#album .hueco'); await q.waitForTimeout(800);
  await c2.setOffline(true);
  await q.reload(); await q.waitForSelector('body[data-listo]', { timeout: 15000 }).catch(() => {});
  t('sin conexión: abre la colección visitada', await q.locator('#album .hueco').count() === 62);
  await q.evaluate(() => { location.hash = 'pokemon-150'; }); await q.waitForSelector('h1:text("Mewtwo")', { timeout: 5000 }).catch(() => {});
  t('sin conexión: Pokédex completa', (await q.textContent('h1')) === 'Mewtwo');
  const man = await q.evaluate(async () => (await (await fetch('manifest.webmanifest')).json()).display);
  t('manifest instalable (standalone)', man === 'standalone');
  await q.goto(BASE + 'iq/index.html').catch(() => {}); await q.waitForTimeout(1500); t('sin conexión: IQ Bruno', await q.locator('.volver-bruni').count() === 1);
  await c2.close(); await b.close();
  console.log(`${ok} de ${ok + mal} comprobaciones aprobadas`); fallas.slice(0, 60).forEach(f => console.log('FALLA', f));
  process.exit(mal ? 1 : 0);
})();
