/* Pruebas de interfaz de BRUNI Pokémon (Playwright + axe-core).
   Uso: node pruebas/interfaz.playwright.cjs <url base de dist/pwa> <dir capturas> <ruta axe.min.js> */
const { chromium } = require('playwright'); const fs = require('fs');
const [BASE, CAPS, AXE] = process.argv.slice(2); const axe = fs.readFileSync(AXE, 'utf8');
fs.mkdirSync(CAPS, { recursive: true });
const ANCHOS = [[320, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390], [667, 375]];
const VISTAS = ['mapa', 'probable', 'detective', 'pistas', 'diplomas', 'diploma-historia', 'descubrimientos', 'retos', 'laboratorio', 'laboratorio-ps', 'glosario', 'comparar', 'comparar-25-95', 'rarezas-sv3pt5', 'rarezas-base1', 'aprender', 'aprender-3', 'aprender-6', 'aprender-9', 'jugar-guiada', 'jugar-libre', 'jugar-familiar', 'jugar-desafio-2', 'kanto', 'historia', 'historia-linea', 'historia-generaciones', 'region-1', 'region-9', 'historia-cartas', 'colecciones-japon', 'academia', 'tipos-10', 'jugar', 'fuentes', 'productos', 'escanear', 'pronto-academia', 'inicio', 'pokedex', 'pokemon-94', 'colecciones', 'coleccion-sv3pt5', 'carta-base3-5', 'album', 'mas'];
let ok = 0, mal = 0; const fallas = [];
const t = (n, c, d = '') => { if (c) ok++; else { mal++; fallas.push(n + (d ? ' → ' + d : '')); } };
const errorReal = m => !/Failed to load resource|ERR_|net::|images\.pokemontcg|images\.scrydex|raw\.githubusercontent/.test(m);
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
      if (x > 2 && y > 2 && getComputedStyle(a).position !== 'fixed' && getComputedStyle(b).position !== 'fixed' && !a.closest('.nav') && !b.closest('.nav') && !a.closest('.barra') && !b.closest('.barra')) sup.push(a.textContent.trim().slice(0, 12) + '|' + b.textContent.trim().slice(0, 12));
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
      if ([320, 390, 768, 1024, 1440, 1920, 2560].includes(w) && ['aprender', 'aprender-3', 'jugar-guiada', 'kanto', 'inicio', 'historia', 'historia-linea', 'tipos-10', 'academia', 'jugar', 'colecciones-japon', 'pokemon-94', 'coleccion-sv3pt5', 'carta-base3-5', 'pokedex'].includes(v)) await p.screenshot({ path: `${CAPS}/${w}x${h}-${v}.png`, fullPage: false });
    }
    // Partida libre en curso: misma revisión de diseño en cada ancho
    await p.evaluate(() => { location.hash = 'jugar-libre'; }); await p.waitForSelector('[data-mazo="agua"]'); await p.click('[data-mazo="agua"]');
    await p.locator('[data-prep]').first().click(); await p.click('[data-libre="empezar"]'); await p.waitForSelector('.mesa'); await p.click('[data-libre="pista"]'); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
    { const r = await revisar(p); const tag = `${w}x${h} partida libre en curso`;
      t(tag + ' sin scroll horizontal', r.over <= 0, r.over); t(tag + ' sin textos cortados', !r.cortados.length, r.cortados.join(' / ')); t(tag + ' táctil ≥44 px', !r.chicos.length, r.chicos.join(' / '));
      t(tag + ' letra ≥13 px', !r.letra.length, r.letra.join(' / ')); t(tag + ' sin superposiciones', !r.sup.length, r.sup.join(' / '));
      if ([320, 390, 768, 1440, 2560].includes(w)) { await p.addScriptTag({ content: axe }); const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(x => x.id + '(' + x.nodes.length + '):' + x.nodes[0].target)); t(tag + ' axe WCAG 2.2 AA', !ax.length, ax.join(' ')); }
      if ([320, 390, 768, 1024, 1440, 1920, 2560].includes(w)) await p.screenshot({ path: `${CAPS}/${w}x${h}-jugar-libre-partida.png`, fullPage: false }); }
    t(`${w}x${h} sin errores de consola`, !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // BRUNI-INC-002: seis áreas, historia, tipos, Japón, fuentes
  { const c3 = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const r = await c3.newPage();
    await r.goto(BASE + 'index.html#inicio'); await r.waitForSelector('body[data-listo]');
    const areas = await r.$$eval('.areas a.area b', x => x.map(y => y.textContent));
    t('inicio: áreas en orden (las seis de siempre + IQ Bruno y el mapa)', areas.join('|') === 'Pokédex|IQ Bruno|Universo de cartas|Mi colección|Historia Pokémon|Academia|Jugar TCG|Mapa de aventura', areas.join('|'));
    t('inicio: Bruni ilustrado y paisaje en el héroe', await r.locator('.heroe-aventura .bruni-img').count() === 1 && await r.locator('.heroe-aventura .escena-img').count() === 1);
    await r.goto(BASE + 'index.html#mapa'); await r.waitForSelector('.mapa-ruta'); t('mapa de aventura: 7 estaciones con enlace', await r.locator('.mapa-ruta a.estacion').count() === 7);
    await r.goto(BASE + 'index.html#pokedex'); await r.waitForSelector('.heroe-pagina h1'); t('Pokédex: héroe ilustrado con el título adentro', (await r.textContent('.heroe-pagina h1')) === 'Pokédex' && await r.locator('main h1').count() === 1);
    await r.goto(BASE + 'index.html#inicio'); await r.waitForSelector('.areas a.area');
    await r.click('a.area[href="#historia"]'); await r.waitForSelector('h1:text("Historia Pokémon")');
    t('historia: 10 capítulos con fuente', await r.locator('.capitulo').count() === 10 && await r.locator('.capitulo .fuente a').count() >= 10);
    t('historia: Rojo y Verde 27/2/1996', (await r.textContent('.cuento')).includes('27 de febrero de 1996'));
    await r.click('a.chip[href="#historia-linea"]'); await r.waitForSelector('.linea .hito');
    const nh = await r.locator('.hito').count(); await r.click('[data-hito="tcg-jp"]'); await r.waitForSelector('.linea');
    t('línea de tiempo: filtro Cartas Japón', await r.locator('.hito').count() < nh && (await r.textContent('.linea')).includes('20 de octubre de 1996'));
    await r.goto(BASE + 'index.html#historia-generaciones'); await r.waitForSelector('.gens .gen'); t('generaciones: 9 con año', (await r.$$eval('.gens .gen b', x => x.map(y => y.textContent))).filter(x => /\d{4}/.test(x)).length === 9);
    await r.click('.gens .gen >> nth=0'); await r.waitForSelector('#h-reg-ini');
    t('región: la tarjeta de Kanto abre la región', (await r.textContent('h1')).includes('Kanto'));
    { const ini = await r.$$eval('#h-reg-ini ~ .lista-esp .nm', x => x.map(y => y.textContent)); const leg = await r.locator('#h-reg-leg ~ .lista-esp .esp').count(); const sing = await r.$$eval('#h-reg-sing ~ .lista-esp .nm', x => x.map(y => y.textContent));
      t('región Kanto: iniciales, 4 legendarios y Mew', ini.join() === 'Bulbasaur,Charmander,Squirtle' && leg === 4 && sing.join() === 'Mew'); }
    await r.goto(BASE + 'index.html#region-9'); await r.waitForSelector('#h-reg-ini');
    t('región Paldea: iniciales, director Clavel y sin región siguiente', (await r.$$eval('#h-reg-ini ~ .lista-esp .nm', x => x.map(y => y.textContent))).join() === 'Sprigatito,Fuecoco,Quaxly' && (await r.textContent('.reg-resumen')).includes('director Clavel') && await r.locator('.reg-nav a').count() === 1);
    await r.goto(BASE + 'index.html#laboratorio'); await r.waitForSelector('main h1'); t('laboratorio: 3 retos', await r.locator('a[href^="#laboratorio-"]').count() === 3);
    await r.goto(BASE + 'index.html#laboratorio-ps'); await r.click('[data-lab="empezar"]'); await r.click('[data-lab="cuenta"]');
    { const cuenta = await r.textContent('.prob-expl'); const m = cuenta.match(/^(.+?) tiene (\d+) PS y (.+?) tiene (\d+) PS/); const ok = +m[2] > +m[4] ? m[1] : m[3];
      await r.click(`[data-lab-r="${ok}"]`); t('laboratorio de PS: la cuenta lleva a la respuesta correcta', (await r.textContent('.prob-expl')).startsWith('¡Muy bien!')); }
    for (let k = 0; k < 4; k++) { await r.click('[data-lab="siguiente"]'); await r.click('[data-lab-r] >> nth=0'); }
    await r.click('[data-lab="siguiente"]'); t('laboratorio de PS: resultado y mejor guardado', (await r.textContent('.prob-num')).includes('de 5') && (await r.evaluate(() => JSON.parse(localStorage['bruni.v1']).aj.laboratorio.ps)) >= 1);
    await r.goto(BASE + 'index.html#laboratorio-tren'); await r.click('[data-lab="empezar"]');
    { const fechas = async () => r.$$eval('.lab-tren li .sub', x => x.map(y => y.textContent)); t('tren del tiempo: 3 momentos con fecha', (await fechas()).length === 3);
      await r.click('[data-lab="despues"] >> nth=0'); t('tren del tiempo: «Después» cambia el orden y el foco queda en un botón', await r.evaluate(() => document.activeElement.matches('[data-lab]')));
      await r.click('[data-lab="listo"]'); t('tren del tiempo: revisa y muestra el orden correcto', /→/.test(await r.textContent('.prob-expl'))); }
    await r.goto(BASE + 'index.html#laboratorio-formas'); await r.click('[data-lab="empezar"]');
    { const fichas = await r.$$eval('.lab-forma', x => x.map(y => y.textContent)); const nums = fichas.map(f => f.match(/N\.º (\d+)/)[1]); const rep = nums.find((x, i) => nums.indexOf(x) !== i);
      t('mismo número, otra forma: dos fichas comparten número', !!rep);
      for (let k = 0; k < 3; k++) if (nums[k] === rep) await r.click(`.lab-forma >> nth=${k}`);
      await r.click('[data-lab="listo"]'); t('mismo número, otra forma: acierto explicado', (await r.textContent('.prob-expl')).startsWith('¡Muy bien!')); }
    await r.goto(BASE + 'index.html#region-2'); await r.waitForSelector('#h-reg-cur'); t('región Johto: curiosidades de Bruni', (await r.textContent('#h-reg-cur + ul')).includes('al oeste de Kanto'));
    await r.goto(BASE + 'index.html#region-4'); await r.waitForSelector('#h-reg-cur'); { const tx = await r.textContent('#h-reg-cur + ul'); t('región Sinnoh: curiosidades de Hisui con fuentes oficiales', tx.includes('Hisui') && tx.includes('Plaza Amistad') && await r.locator('#h-reg-cur ~ p a[href*="pokemon.com"]').count() === 3); }
    await r.goto(BASE + 'index.html#region-12'); t('región inexistente: no encontrada', !(await r.locator('#h-reg-ini').count()));
    await r.goto(BASE + 'index.html#coleccion-me1'); await r.waitForSelector('.album-cab h1'); t('nombre LATAM: Mega Evolution = Megaevolución', (await r.textContent('.album-cab')).includes('Megaevolución'));
    await r.goto(BASE + 'index.html#coleccion-me5'); await r.waitForSelector('.album-cab h1'); t('nombre LATAM oficial: Tinieblas Umbrías y dato en revisión', (await r.textContent('.album-cab')).includes('Tinieblas Umbrías') && await r.locator('.nota-rev').count() === 1);
    await r.goto(BASE + 'index.html#coleccion-sv7'); await r.waitForSelector('.album-cab h1'); t('Stellar Crown: número en revisión, sin elegir uno', (await r.textContent('.nota-rev')).includes('/175'));
    await r.goto(BASE + 'index.html#coleccion-me55'); await r.waitForSelector('.album-cab h1'); t('nombre LATAM: 30th Celebration = Celebración 30.º Aniversario', (await r.textContent('.album-cab')).includes('Celebración 30.º Aniversario'));
    await r.goto(BASE + 'index.html#colecciones-japon'); await r.waitForSelector('.exp.jp'); t('Japón: catálogo con la primera expansión de 1996', await r.locator('.exp.jp').count() > 100 && (await r.textContent('.exp.jp')).includes('1996'));
    await r.goto(BASE + 'index.html#tipos-10'); await r.waitForSelector('h2:text("Tipo Fuego")');
    t('tipos: Fuego es eficaz contra Planta', (await r.textContent('.efec')).includes('Planta'));
    t('tipos: aclara que el TCG usa otros tipos', (await r.textContent('#h-tcg')).includes('cartas'));
    await r.goto(BASE + 'index.html#jugar'); await r.waitForSelector('h1:text("Jugar TCG")'); t('Jugar TCG: todos los modos disponibles (sin «Próximamente»)', await r.locator('main .loseta.prox').count() === 0 && await r.locator('main a[href="#jugar-desafio"]').count() === 1 && await r.locator('main a[href="#jugar-familiar"]').count() === 1);
    await r.goto(BASE + 'index.html#jugar-guiada'); await r.waitForSelector('.mesa');
    await r.click('[data-jugada="atacar"]'); t('partida guiada: impide una jugada ilegal y explica por qué', (await r.textContent('.nota')).includes('primero se roba'));
    for (let i = 0; i < 14 && await r.locator('.brilla').count(); i++) { await r.locator('.brilla').first().click(); await r.waitForTimeout(120); }
    t('partida guiada: se puede ganar siguiendo a Bruni', (await r.evaluate(() => location.hash)) === '#jugar-ganada' && (await r.textContent('main')).includes('Ganaste'));
    await r.goto(BASE + 'index.html#aprender-5'); await r.waitForSelector('fieldset');
    await r.click('[data-resp="5-1-0"]'); t('lección: respuesta incorrecta explica', (await r.textContent('fieldset[data-ej="1"] .resp')).includes('Casi'));
    await r.click('[data-resp="5-0-1"]'); await r.click('[data-resp="5-1-1"]');
    await r.goto(BASE + 'index.html#aprender'); await r.waitForSelector('.niveles'); t('lección completada queda marcada', await r.locator('.nivel.hecho').count() === 2, await r.locator('.nivel.hecho').count());
    await r.goto(BASE + 'index.html#carta-sv3pt5-25'); await r.waitForSelector('#copias'); await r.click('[data-copias="1"]');
    await r.goto(BASE + 'index.html#academia'); await r.waitForSelector('a[href="#probable"]'); t('Academia: sin «Próximamente» y con rarezas', await r.locator('main .loseta.prox').count() === 0 && await r.locator('main a[href="#rarezas"]').count() === 1);
    await r.goto(BASE + 'index.html#probable'); await r.click('[data-prob="empezar"]');
    for (let k = 0; k < 8; k++) { await r.waitForSelector('[data-prob-r]'); await r.locator('[data-prob-r]').first().click(); t('probable: ronda ' + (k + 1) + ' muestra explicación', await r.locator('.prob-expl').count() === 1); await r.click('[data-prob="siguiente"]'); }
    await r.waitForSelector('.prob-fin'); t('probable: guarda el mejor resultado', await r.evaluate(() => { const e = JSON.parse(Object.values(localStorage).find(v => v.includes('probable')) || '{}'); return !!(e.aj && e.aj.probable && e.aj.probable.jugadas === 1); }));
    await r.goto(BASE + 'index.html#academia'); t('Academia: enlace al Detective de evoluciones', await r.locator('main a[href="#detective"]').count() === 1);
    await r.goto(BASE + 'index.html#detective'); await r.click('[data-det="kanto"]');
    const pdx = await (await r.request.get(BASE + 'datos/pokedex.json')).json(); const porN = {}; pdx.especies.forEach(e => porN[e.n] = e);
    for (let k = 0; k < 8; k++) {
      await r.waitForSelector('[data-det-r]'); const ops = await r.locator('[data-det-r]').evaluateAll(b => b.map(x => +x.dataset.detR));
      const preg = await r.locator('#det-preg').innerText(); const base = pdx.especies.find(e => preg.endsWith(' ' + e.nombre + '?'));
      t('detective: caso ' + (k + 1) + ' tiene 3 opciones de Kanto distintas', ops.length === 3 && new Set(ops).size === 3 && ops.every(n => porN[n] && porN[n].gen === 1));
      const validas = ops.filter(n => base && (preg.startsWith('¿En qué') ? porN[n].de === base.n : base.de === n));
      t('detective: caso ' + (k + 1) + ' tiene una sola respuesta correcta según la Pokédex', validas.length === 1);
      await r.locator('[data-det-r]').nth(k % 3).click(); await r.waitForSelector('.det-op.bien');
      t('detective: caso ' + (k + 1) + ' marca la correcta y explica la familia', +(await r.locator('.det-op.bien').getAttribute('data-det-r')) === validas[0] && (await r.locator('.prob-expl').innerText()).includes('Su familia completa'));
      await r.click('[data-det="siguiente"]');
    }
    await r.waitForSelector('.det-fin'); t('detective: guarda el mejor resultado', await r.evaluate(() => { const e = JSON.parse(Object.values(localStorage).find(v => v.includes('detective')) || '{}'); return !!(e.aj && e.aj.detective && e.aj.detective.jugadas === 1); }));
    await r.click('[data-det="menu"]'); await r.click('[data-det="orden"]');
    for (let k = 0; k < 8; k++) {
      await r.waitForSelector('[data-det-o]'); const ops = await r.locator('[data-det-o]').evaluateAll(b => b.map(x => +x.dataset.detO));
      const primero = ops.find(n => !ops.includes(pdx.especies.find(e => e.n === n).de)); const segundo = ops.find(n => pdx.especies.find(e => e.n === n).de === primero); const orden = [primero, segundo, ops.find(n => n !== primero && n !== segundo)];
      t('ordenar familias: caso ' + (k + 1) + ' es una familia de tres sin ramas', ops.length === 3 && pdx.especies.filter(e => ops.includes(e.de)).length === 2);
      const correcto = k % 2 === 0; const seq = correcto ? orden : [orden[1], orden[0], orden[2]];
      for (const n of seq) await r.click(`[data-det-o="${n}"]`);
      await r.waitForSelector('.prob-expl'); t('ordenar familias: caso ' + (k + 1) + (correcto ? ' acierta' : ' marca el error'), (await r.locator('.prob-expl').innerText()).startsWith(correcto ? '¡Muy bien!' : 'Casi.'));
      await r.click('[data-det="siguiente"]');
    }
    await r.waitForSelector('.det-fin'); t('ordenar familias: cuenta 4 de 8', (await r.locator('.prob-num').innerText()).startsWith('4'));
    await r.goto(BASE + 'index.html#pistas'); await r.click('[data-pis="empezar"]');
    for (let k = 0; k < 8; k++) {
      await r.waitForSelector('[data-pis-r]'); t('pistas: ronda ' + (k + 1) + ' empieza con una sola pista', await r.locator('.pis-pista').count() === 1);
      if (k % 2) { await r.click('[data-pis="pista"]'); t('pistas: la segunda pista aparece al pedirla', await r.locator('.pis-pista').count() === 2); }
      await r.locator('[data-pis-r]').nth(k % 3).click(); await r.waitForSelector('.det-op.bien');
      const reg = (await r.locator('.pis-pista').first().innerText()).match(/región de (.+) \(/)[1]; const tipoTx = (await r.locator('.pis-pista').nth(1).innerText()).replace(/.*tipo\s*/s, '').replace(/\.$/, '').trim();
      const ok = +(await r.locator('.det-op.bien').getAttribute('data-pis-r')); const ops = await r.locator('[data-pis-r]').evaluateAll(b => b.map(x => +x.dataset.pisR));
      const cumple = ops.filter(n => { const e = pdx.especies.find(x => x.n === n); return pdx.generaciones[e.gen - 1].region === reg && e.tipos.some(tt => tipoTx.endsWith(pdx.tipos.find(y => y.id === tt).nombre)); });
      t('pistas: ronda ' + (k + 1) + ' solo la correcta cumple las dos pistas', cumple.length === 1 && cumple[0] === ok);
      await r.click('[data-pis="siguiente"]');
    }
    await r.waitForSelector('.pis-fin'); t('pistas: guarda el mejor resultado', await r.evaluate(() => { const e = JSON.parse(Object.values(localStorage).find(v => v.includes('"pistas"')) || '{}'); return !!(e.aj && e.aj.pistas && e.aj.pistas.jugadas === 1); }));
    { const g = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await g.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage['bruni.v1'] = JSON.stringify({ col: {}, aj: { apodo: 'Bruno', detective: { mejor: 7, jugadas: 1 }, pistas: { mejor: 3, jugadas: 1 } } }); } });
      const gp = await g.newPage(); await gp.goto(BASE + 'index.html#diplomas'); await gp.waitForSelector('.dip-lista');
      t('diplomas: 7 temas y uno ganado', await gp.locator('.dip').count() === 7 && await gp.locator('.dip.ganado').count() === 1);
      t('diplomas: barra con progreso real (3 de 6)', await gp.locator('.dip [aria-valuenow="3"][aria-valuemax="6"]').count() === 1);
      await gp.click('a[href="#diploma-evoluciones"]'); await gp.waitForSelector('.diploma'); const tx = await gp.locator('.diploma').innerText();
      t('diploma: nombre, tema y fecha', tx.includes('Bruno') && tx.includes('Detective de evoluciones') && /\d{4}/.test(tx));
      await gp.goto(BASE + 'index.html#diploma-regiones'); await gp.waitForSelector('main h1'); t('diploma no ganado: invita a practicar', await gp.locator('.diploma').count() === 0 && await gp.locator('main a[href="#pistas"]').count() === 1);
      await g.close(); }
    { const g = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await g.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage['bruni.v1'] = JSON.stringify({ col: { 'sv3pt5-25': { c: 1 } }, aj: { apodo: 'Bruno' } }); localStorage['iqbruno.estado.v1'] = '{"v":1}'; } });
      const gp = await g.newPage(); await gp.goto(BASE + 'index.html#mas'); await gp.waitForSelector('#h-priv');
      t('privacidad: sección para familias sin rastreadores', (await gp.textContent('.priv-lista')).includes('No se cuentan visitas'));
      await gp.click('[data-accion="borrar-todo"]'); t('privacidad: pide confirmar antes de borrar', await gp.isVisible('#confirmar-todo'));
      await gp.click('[data-accion="borrar-todo-no"]'); t('privacidad: «No, volver» no borra', !(await gp.isVisible('#confirmar-todo')) && (await gp.evaluate(() => localStorage['iqbruno.estado.v1'])) === '{"v":1}');
      await gp.click('[data-accion="borrar-todo"]'); await Promise.all([gp.waitForEvent('load'), gp.click('[data-accion="borrar-todo-si"]')]); await gp.waitForSelector('body[data-listo]');
      t('privacidad: «Borrar todo» quita álbum e IQ', await gp.evaluate(() => !localStorage['iqbruno.estado.v1'] && !(JSON.parse(localStorage['bruni.v1'] || '{"col":{}}').col['sv3pt5-25'])));
      await g.close(); }
    { const g = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const gp = await g.newPage();
      await gp.goto(BASE + 'index.html#descubrimientos'); await gp.waitForSelector('main h1'); t('descubrimientos: vacío invita a la Pokédex', await gp.locator('main a[href="#pokedex"].boton').count() === 1 && await gp.locator('[data-reto]').count() === 0);
      for (const n of [1, 4, 7, 25]) { await gp.goto(BASE + 'index.html#pokemon-' + n); await gp.waitForSelector('.ficha h1'); }
      await gp.goto(BASE + 'index.html#descubrimientos'); await gp.waitForSelector('.lista-desc');
      t('descubrimientos: guarda los 4 Pokémon, el último primero', await gp.locator('.lista-desc li').count() === 4 && (await gp.locator('.lista-desc li').first().innerText()).includes('Pikachu'));
      await gp.click('[data-reto="empezar"]'); const pdx2 = await (await gp.request.get(BASE + 'datos/pokedex.json')).json();
      for (let k = 0; k < 3; k++) { await gp.waitForSelector('[data-reto-r]'); const nom = (await gp.locator('#reto-preg b').innerText()).trim(); const e = pdx2.especies.find(x => x.nombre === nom);
        const ops = await gp.locator('[data-reto-r]').evaluateAll(b => b.map(x => +x.dataset.retoR)); t('reto: pregunta ' + (k + 1) + ' tiene un solo tipo correcto', ops.length === 3 && ops.filter(t => e.tipos.includes(t)).length === 1);
        await gp.locator('[data-reto-r]').first().click(); await gp.waitForSelector('.prob-expl'); await gp.click('[data-reto="siguiente"]'); }
      t('reto: termina y ofrece otro', await gp.locator('[data-reto="empezar"]').count() === 1);
      await g.close(); }
    await r.goto(BASE + 'index.html#pokemon-1'); await r.waitForSelector('.evo-como');
    { const tx = await r.innerText('.evo-como'); t('cómo evoluciona: Bulbasaur nivel 16 e Ivysaur nivel 32', tx.includes('Bulbasaur → Ivysaur: Sube al nivel 16.') && tx.includes('Ivysaur → Venusaur: Sube al nivel 32.')); }
    await r.goto(BASE + 'index.html#pokemon-133'); await r.waitForSelector('.evo-como');
    { const tx = await r.innerText('.evo-como'); t('cómo evoluciona: Eevee con Piedra Agua y amistad de noche', tx.includes('Eevee → Vaporeon: Le das el objeto Piedra Agua.') && tx.includes('Eevee → Umbreon: Sube de nivel cuando es muy amigo de su Entrenador durante la noche.') && tx.includes('Eevee → Leafeon: tiene una forma especial')); }
    await r.goto(BASE + 'index.html#pokemon-151'); await r.waitForSelector('#h-evo'); t('cómo evoluciona: Mew no evoluciona y no muestra métodos', !(await r.locator('.evo-como').count()));
    await r.goto(BASE + 'index.html#pokemon-252'); await r.waitForSelector('#h-bruni'); t('curiosidad de la Pokédex en la ficha de Treecko, con fuente', (await r.textContent('.cur-lista')).includes('ganchitos') && await r.locator('#h-bruni ~ .fuente a').count() === 1);
    await r.goto(BASE + 'index.html#pokemon-863'); await r.waitForSelector('#h-bruni'); t('evolución desde forma regional: Perrserker viene de Meowth de Galar', (await r.locator('#h-bruni + p').innerText()).includes('Evoluciona de Meowth de Galar') && (await r.locator('#h-evo ~ p.peq.sub').innerText()).includes('forma de Galar'));
    await r.goto(BASE + 'index.html#glosario'); await r.waitForSelector('.glo-t'); t('glosario: 63 palabras en 4 grupos', await r.locator('.glo-t').count() === 63 && await r.locator('.glo-grupo').count() === 4);
    await r.fill('#glo-buscar', 'energia'); t('glosario: busca sin tildes', await r.locator('.glo-t:not([hidden])').count() >= 1 && (await r.locator('.glo-t:not([hidden]) dt').first().innerText()).length > 0 && await r.locator('.glo-t:not([hidden])').count() < 60);
    await r.fill('#glo-buscar', 'hisui'); t('glosario tanda 03: Hisui con fuente oficial', await r.locator('.glo-t:not([hidden])').count() === 1 && /Sinnoh/.test(await r.locator('.glo-t:not([hidden])').innerText()));
    await r.fill('#glo-buscar', 'as tactico'); t('glosario tanda 03: AS TÁCTICO', await r.locator('.glo-t:not([hidden])').count() >= 1);
    await r.fill('#glo-buscar', 'zzzz'); t('glosario: avisa si no encuentra', (await r.locator('#glo-cuenta').innerText()).includes('No encontramos'));
    await r.goto(BASE + 'index.html#comparar'); await r.fill('#cmp-a', 'pikachu'); await r.fill('#cmp-b', '95'); await r.click('[data-accion="comparar"]'); await r.waitForSelector('#cmp-res');
    t('comparar: busca por nombre y por número', await r.evaluate(() => location.hash) === '#comparar-25-95');
    { const tx = await r.locator('.cmp-dice').innerText(); t('comparar: alturas y pesos de la Pokédex', tx.includes('Onix es unas 22 veces más alto que Pikachu') && tx.includes('Onix es unas 35 veces más pesado que Pikachu'));
      t('comparar: ventajas de tipo correctas', tx.includes('Eléctrico no le hacen nada a Onix') && tx.includes('Tierra le hacen el doble de daño a Pikachu')); }
    t('comparar: tabla con tipos completos', (await r.locator('.cmp-tabla').innerText()).includes('Roca') && (await r.locator('.cmp-tabla').innerText()).includes('Tierra'));
    await r.fill('#cmp-b', 'zzzz'); await r.click('[data-accion="comparar"]'); t('comparar: avisa si no encuentra el nombre', (await r.locator('#cmp-aviso').innerText()).includes('No encontramos «zzzz»'));
    await r.goto(BASE + 'index.html#pokemon-1'); await r.waitForSelector('a[href="#comparar-1"]'); await r.click('a[href="#comparar-1"]'); await r.waitForSelector('#cmp-a'); t('comparar: desde la ficha llega con el Pokémon elegido', await r.inputValue('#cmp-a') === 'Bulbasaur');
    await r.goto(BASE + 'index.html#rarezas-sv3pt5'); await r.waitForSelector('.barras-rar'); t('rarezas: 151 suma 207 cartas en las barras', (await r.locator('.br-n').allTextContents()).reduce((a, x) => a + +x, 0) === 207);
    t('rarezas: 8 símbolos con fuente', await r.locator('.simbolos li').count() === 8 && await r.locator('a[href*="Rarity_(TCG)"]').count() === 1);
    await r.goto(BASE + 'index.html#coleccion-sv3pt5'); await r.waitForSelector('a[href="#rarezas-sv3pt5"]'); t('colección: enlaza sus rarezas', true);
    await r.goto(BASE + 'index.html#kanto'); await r.waitForSelector('.grilla-kanto'); t('álbum 151: 151 lugares y Pikachu obtenido', await r.locator('.hueco-esp').count() === 151 && await r.locator('.hueco-esp:not(.falta)').count() === 1 && (await r.textContent('main .panel p b')).includes('1 de 151'));
    await r.click('details.guia summary'); await r.waitForTimeout(400); await r.reload(); await r.waitForSelector('details.guia'); t('guía «¿Cómo funciona?» recuerda que se cerró', !(await r.getAttribute('details.guia', 'open') !== null));
    await r.goto(BASE + 'index.html#fuentes'); await r.waitForSelector('h1:text("Fuentes")'); t('fuentes: verificación del informe', await r.locator('.verif li').count() >= 15 && (await r.textContent('.verif')).includes('63,6'));
    // Partida libre contra la computadora: jugar hasta el final siguiendo las pistas de Bruni
    await r.goto(BASE + 'index.html#jugar'); await r.waitForSelector('a[href="#jugar-libre"]'); await r.click('a[href="#jugar-libre"]'); await r.waitForSelector('[data-mazo]');
    t('partida libre: dos mazos para elegir', await r.locator('[data-mazo]').count() === 2);
    await r.click('[data-mazo="lucha"]'); await r.waitForSelector('[data-prep]'); t('partida libre: no empieza sin Pokémon Activo', await r.locator('[data-libre="empezar"]').count() === 0);
    await r.locator('[data-prep]').first().click(); await r.click('[data-libre="empezar"]'); await r.waitForSelector('.mesa');
    t('partida libre: mesa con 3 Premios por lado', (await r.textContent('.mesa')).match(/Premios: 3/g).length === 2);
    let pasos = 0;
    while (pasos < 400 && await r.locator('[data-libre="pista"]').count()) { await r.click('[data-libre="pista"]'); const pb = r.locator('.jugadas .brilla'); if (!await pb.count()) break; await pb.first().click(); pasos++; }
    const fin = await r.textContent('#libre-panel');
    t('partida libre: termina con un ganador', /Ganaste|ganó la computadora/.test(fin), fin.slice(0, 80));
    t('partida libre: el registro cuenta lo que pasó', await r.locator('.registro li').count() > 0);
    t('partida libre: queda guardada en el historial', await r.evaluate(() => (JSON.parse(localStorage.getItem('bruni.v1')).aj.partidas || {}).jugadas === 1));
    await r.click('[data-libre="otra"]'); t('partida libre: «Jugar otra vez» vuelve a elegir mazo', await r.locator('[data-mazo]').count() === 2);
    await r.goto(BASE + 'index.html#colecciones'); await r.waitForSelector('a.chip[href="#productos"]'); await r.click('a.chip[href="#productos"]'); await r.waitForSelector('h1:text("¿Qué trae cada producto?")');
    t('productos: 3 productos, cada uno con fuente y estado', await r.locator('main > .pila > ul > li.panel').count() === 3 && await r.locator('main li.panel .fuente a').count() >= 3 && await r.locator('main li.panel .etq').count() >= 3);
    t('productos: la Elite Trainer Box trae 9 sobres (fuente oficial)', (await r.textContent('main')).includes('9 sobres de Escarlata y Púrpura'));
    await r.goto(BASE + 'index.html#pokemon-25'); await r.waitForSelector('h1:text("Pikachu")');
    t('formas con nombre legible (sin claves internas)', !/pikachu-[a-z]/.test(await r.textContent('main')) && (await r.textContent('main')).includes('Pikachu Gigamax'));
    { const n0 = await r.locator('#cartas .hueco').count(); const tot = +(await r.textContent('#h-cartas + p')).match(/\d+/)[0];
      t('Pikachu: cartas de a 24 (no las 200 juntas)', n0 === 24 && tot > 200, n0 + '/' + tot);
      await r.click('[data-accion="cartas-mas"]'); t('Pikachu: «Ver más» suma 24', await r.locator('#cartas .hueco').count() === 48);
      t('Pikachu: el foco queda en la primera carta nueva', await r.evaluate(() => document.activeElement === document.querySelectorAll('#cartas .hueco a')[24]));
      const anios = await r.locator('#cartas h3').allTextContents(); t('Pikachu: más nuevas primero', +anios[0] >= +anios[anios.length - 1]); }
    await r.goto(BASE + 'index.html#inicio'); await r.reload(); await r.waitForSelector('.hola'); await r.waitForTimeout(300);
    t('inicio: no baja el índice de cartas (carga liviana)', !(await r.evaluate(() => performance.getEntriesByType('resource').some(x => x.name.includes('indice-cartas.json')))));
    await r.goto(BASE + 'index.html#mas'); await r.selectOption('#aj-ahorro', 'si'); await r.goto(BASE + 'index.html#pokedex'); await r.waitForSelector('#lista .esp img');
    t('ahorro de datos: listas con imágenes chicas', (await r.getAttribute('#lista .esp img', 'src')).endsWith('/sprites/pokemon/1.png'));
    await r.goto(BASE + 'index.html#pokemon-1'); await r.waitForSelector('.ficha-cab img'); t('ahorro de datos: la ficha mantiene la ilustración grande', (await r.getAttribute('.ficha-cab img', 'src')).includes('official-artwork'));
    await r.goto(BASE + 'index.html#mas'); await r.selectOption('#aj-ahorro', 'auto');
    { const g = await b.newContext({ viewport: { width: 390, height: 844 } }); const gp = await g.newPage(); await gp.goto(BASE + 'index.html#historia'); await gp.waitForSelector('details.guia');
      t('guía: abierta la primera vez', (await gp.getAttribute('details.guia', 'open')) !== null);
      await gp.goto(BASE + 'index.html#inicio'); await gp.waitForSelector('.hola'); t('inicio: saludo corto «¿Qué exploramos hoy?»', (await gp.textContent('.hola h2')).includes('¿Qué exploramos hoy?'));
      await gp.goto(BASE + 'index.html#historia'); await gp.waitForSelector('details.guia'); t('guía: cerrada desde la segunda visita', (await gp.getAttribute('details.guia', 'open')) === null);
      await gp.click('details.guia summary'); await gp.goto(BASE + 'index.html#inicio'); await gp.goto(BASE + 'index.html#historia'); await gp.waitForSelector('details.guia');
      t('guía: si el chico la abre, queda abierta', (await gp.getAttribute('details.guia', 'open')) !== null);
      await gp.goto(BASE + 'index.html#inicio'); await gp.waitForSelector('.hola'); t('inicio: sin «★ destacada» repetido', await gp.locator('main .estrella').count() === 0);
      await gp.goto(BASE + 'index.html#album'); await gp.waitForSelector('#h-marcar'); t('Mi colección vacía: primero la explicación', await gp.evaluate(() => { const m = document.querySelector('#h-marcar'), c = document.querySelector('.cifras'); return !!(m.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); }));
      await gp.goto(BASE + 'index.html#carta-base1-58'); await gp.waitForSelector('[data-copias="1"]'); await gp.click('[data-copias="1"]');
      await gp.goto(BASE + 'index.html#album'); await gp.waitForSelector('#h-marcar'); t('Mi colección con cartas: primero el resumen', await gp.evaluate(() => { const m = document.querySelector('#h-marcar'), c = document.querySelector('.cifras'); return !!(c.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING); }));
      await g.close(); }
    await r.goto(BASE + 'index.html#pokedex'); await r.waitForSelector('#buscar'); await r.fill('#buscar', 'picachu'); await r.waitForSelector('.sugerencias');
    t('Pokédex: «picachu» sugiere Pikachu', await r.locator('.sugerencias a[href="#pokemon-25"]').count() === 1);
    await r.fill('#buscar', ''); await r.click('[data-gen="1"]'); await r.waitForFunction(() => /Kanto/.test(document.querySelector('#cuenta').textContent));
    t('Pokédex: la cuenta dice «151 Pokémon de Kanto»', (await r.textContent('#cuenta')) === '151 Pokémon de Kanto', await r.textContent('#cuenta'));
    await r.click('#limpiar-filtros'); t('Pokédex: «Limpiar filtros» vuelve a los 1.025', (await r.textContent('#cuenta')) === '1.025 Pokémon' && await r.locator('#limpiar-filtros').isHidden());
    await r.fill('#buscar', ''); await r.click('[data-accion="sorpresa"]'); await r.waitForSelector('.ficha-cab'); t('Pokédex: «Pokémon sorpresa» abre una ficha', /^#pokemon-\d+$/.test(await r.evaluate(() => location.hash)));
    await r.goto(BASE + 'index.html#jugar'); await r.waitForSelector('details.guia'); t('Jugar TCG explica qué quiere decir TCG', (await r.textContent('details.guia')).includes('juego de cartas coleccionables'));
    await r.goto(BASE + 'index.html#jugar-libre'); await r.waitForSelector('[data-mazo]'); await r.click('[data-mazo="agua"]'); await r.locator('[data-prep]').first().click(); await r.click('[data-libre="empezar"]'); await r.waitForSelector('.mesa');
    if (await r.locator('.ataques-info').count()) { await r.click('.ataques-info summary'); t('partida libre: explica qué hace cada ataque', (await r.textContent('.ataques-info')).includes('cuesta')); } else t('partida libre: explica qué hace cada ataque', false, 'sin panel de ataques');
    await r.click('[data-libre="otra"]');
    // Modo desafío: los 5 se resuelven con la jugada correcta; un error explica y deja reintentar
    const SOL = [['Unir Energía Lucha a Diglett', 'Mud-Slap'], ['Evolucionar', 'Mud Bomb'], ['Retirar', 'Headbutt Bounce'], ['Poner a Mankey', 'Terminar'], ['Unir Energía Agua', 'Wave Splash']];
    await r.goto(BASE + 'index.html#jugar-desafio-0'); await r.waitForSelector('#des-panel'); await r.locator('[data-des-j]', { hasText: 'Headbutt' }).click();
    t('desafío: un error explica qué hacer', (await r.textContent('#des-panel')).includes('Casi') && await r.locator('[data-des="otra"]').count() === 1);
    for (let n = 0; n < 5; n++) { await r.goto(BASE + 'index.html#jugar'); await r.goto(BASE + 'index.html#jugar-desafio-' + n); await r.waitForSelector('#des-panel'); for (const paso of SOL[n]) await r.locator('[data-des-j]', { hasText: paso }).first().click(); t(`desafío ${n + 1} se resuelve`, (await r.textContent('#des-panel')).includes('Lo resolviste')); }
    await r.goto(BASE + 'index.html#jugar'); await r.waitForSelector('a[href="#jugar-desafio"]'); t('desafío: el progreso queda guardado (5 de 5)', (await r.textContent('a[href="#jugar-desafio"]')).includes('5 de 5'));
    // Modo familiar: dos jugadores, pantalla para pasar el dispositivo, partida completa
    await r.goto(BASE + 'index.html#jugar-familiar'); await r.waitForSelector('[data-mazo]'); await r.click('[data-mazo="lucha"]'); await r.locator('[data-prep]').first().click(); await r.click('[data-libre="empezar"]');
    t('familiar: pide pasar el dispositivo al Jugador 2 sin mostrar su mano', (await r.textContent('#libre-panel')).includes('Jugador 2') && !(await r.textContent('main')).includes('Mano de'));
    await r.click('[data-libre="listo"]'); await r.locator('[data-prep]').first().click(); await r.click('[data-libre="empezar"]');
    let pf = 0, pases = 0; while (pf++ < 600) { if (await r.locator('[data-libre="listo"]').count()) { pases++; await r.click('[data-libre="listo"]'); continue; } if (!await r.locator('[data-libre="pista"]').count()) break; await r.click('[data-libre="pista"]'); const pb = r.locator('.jugadas .brilla'); if (!await pb.count()) break; await pb.first().click(); }
    t('familiar: la partida termina con un ganador', /¡Ganó Jugador [12]!/.test(await r.textContent('#libre-panel')), (await r.textContent('#libre-panel')).slice(0, 60));
    t('familiar: se pasan el dispositivo en cada turno', pases >= 3, pases);
    t('familiar: el registro nombra a cada jugador', (await r.textContent('.registro')).includes('Jugador'));
    // Tanda 6: seguir donde quedaste, resumen de la Pokédex, capítulos leídos
    await r.goto(BASE + 'index.html#pokemon-25'); await r.waitForSelector('#h-bruni');
    { const txt = await r.textContent('#h-bruni + p'); t('Pokédex: resumen para chicos con datos de la ficha', txt.includes('tipo Eléctrico') && txt.includes('Evoluciona de Pichu') && txt.includes('Raichu') && txt.includes('generación I'), txt); }
    await r.goto(BASE + 'index.html#pokemon-150'); await r.waitForSelector('#h-bruni'); t('Pokédex: Mewtwo legendario y sin evolución', /No evoluciona\. Es un Pokémon legendario/.test(await r.textContent('#h-bruni + p')));
    await r.goto(BASE + 'index.html#historia'); await r.waitForSelector('[data-leido]'); await r.locator('[data-leido]').first().click(); await r.waitForSelector('.capitulo.leido');
    t('Historia: marcar un capítulo como leído', (await r.textContent('.prog-leidos')).includes('Leíste 1 de 10') && (await r.getAttribute('[data-leido]', 'aria-pressed')) === 'true');
    await r.goto(BASE + 'index.html#inicio'); await r.waitForSelector('#h-seguir');
    { const sg = await r.textContent('.seguir'); t('Inicio: «Seguí donde quedaste» con el progreso real', sg.includes('Leíste 1 de 10') && /¡Resolviste los 5!/.test(sg), sg); }
    t('Inicio: enlaces al test y al camino de IQ Bruno', await r.locator('.seguir a[href="iq/index.html#test"]').count() === 1 && await r.locator('.seguir a[href="iq/index.html#camino"]').count() === 1);
    await r.evaluate(() => localStorage.setItem('iqbruno.estado.v1', JSON.stringify({ tests: [{ fecha: '2026-12-04', aciertos: 7, total: 10 }], camino: { 1: { mejor: 5, aprobada: true }, 2: { mejor: 4, aprobada: true } } }))); await r.reload(); await r.waitForSelector('#h-seguir');
    { const sg = await r.textContent('.seguir'); t('Inicio: muestra el avance de IQ Bruno', sg.includes('Último test: 7 de 10') && sg.includes('Etapa 3 de 8'), sg); }
    await r.goto(BASE + 'index.html#album'); await r.waitForSelector('#h-marcar');
    t('Mi colección: muestra cómo marcar cartas con accesos a las colecciones', await r.locator('.marcar-cartas a[href^="#coleccion-"]').count() >= 9);
    await r.click('.marcar-cartas a[href="#coleccion-base1"]'); await r.waitForSelector('#album [data-marcar]'); t('Mi colección → colección con «+ La tengo»', (await r.textContent('#h-album')).includes('Marcá tus cartas') && await r.locator('#album [data-marcar]').count() === 102);
    for (const v of ['aprender-4', 'jugar-guiada', 'jugar-libre', 'jugar-familiar', 'jugar-desafio-2', 'kanto', 'historia', 'historia-cartas', 'colecciones-japon', 'tipos-10', 'academia', 'jugar', 'fuentes']) { const q = await c3.newPage(); await q.goto(BASE + 'index.html#' + v); await q.waitForSelector('body[data-listo]'); t('carga directa #' + v, !/Algo no cargó/.test(await q.textContent('h1'))); await q.close(); }
    t('sin enlaces a claude.ai', !(await r.content()).includes('claude.ai'));
    await c3.close(); }
  // Flujos funcionales
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const p = await ctx.newPage();
  await p.goto(BASE + 'index.html#pokedex'); await p.waitForSelector('body[data-listo]');
  await p.fill('#buscar', 'gengar'); t('búsqueda por nombre', (await p.textContent('#cuenta')) === '1 Pokémon');
  await p.fill('#buscar', '094'); t('búsqueda por número', await p.locator('#lista .esp').count() === 1);
  await p.fill('#buscar', ''); await p.click('[data-gen="1"]'); await p.click('[data-tipo="8"]'); t('filtro gen I + Fantasma = 3', (await p.textContent('#cuenta')) === '3 Pokémon de tipo Fantasma de Kanto');
  await p.click('#lista a[href="#pokemon-94"]'); await p.waitForSelector('h1:text("Gengar")');
  t('ficha Gengar: cadena', (await p.locator('.evo a b').allTextContents()).join('>') === 'Gastly>Haunter>Gengar');
  t('ficha Gengar: cartas más nuevas primero', (await p.getAttribute('[data-cartas-orden="nuevas"]', 'aria-pressed')) === 'true');
  await p.click('[data-cartas-orden="antiguas"]'); await p.waitForSelector('[data-cartas-orden="antiguas"][aria-pressed="true"]');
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
  t('151 → Charmander → sus cartas', await p.locator('#cartas .hueco').count() === 24 && +(await p.textContent('#h-cartas + p')).match(/\d+/)[0] > 30);
  await p.reload(); await p.waitForSelector('body[data-listo]'); await p.goto(BASE + 'index.html#album'); await p.waitForSelector('h1:text("Mi colección")');
  t('álbum persiste tras recargar', (await p.textContent('.cifra b')).trim() === '76');
  await p.goto(BASE + 'index.html#mas'); await p.selectOption('#aj-tema', 'dark'); t('tema oscuro', (await p.getAttribute('html', 'data-theme')) === 'dark');
  await p.addScriptTag({ content: axe }); const axd = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2aa'] })).violations.map(x => x.id)); t('axe en tema oscuro', !axd.length, axd.join());
  await p.screenshot({ path: `${CAPS}/390x844-mas-oscuro.png` });
  { const oc = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', serviceWorkers: 'block' }); const op = await oc.newPage();
    for (const v of VISTAS) { await op.goto(BASE + 'index.html#' + v); await op.waitForSelector('body[data-listo]'); await op.waitForTimeout(150); await op.addScriptTag({ content: axe });
      const ax = await op.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(x => x.id + '(' + x.nodes.length + '):' + x.nodes[0].target)); t('tema oscuro del sistema #' + v + ' axe', !ax.length, ax.join()); }
    await oc.close(); }

  await p.selectOption('#aj-tema', 'auto');
  await p.goto(BASE + 'index.html#inicio'); await p.reload(); await p.waitForSelector('body[data-listo]'); await p.keyboard.press('Tab'); t('enlace saltar al contenido con teclado', (await p.evaluate(() => document.activeElement.className)) === 'saltar');
  await p.keyboard.press('Enter'); t('saltar lleva al contenido sin cambiar de página', (await p.evaluate(() => document.activeElement.id + location.hash)) === 'main#inicio');
  await p.goto(BASE + 'index.html#inicio'); await p.waitForSelector('body[data-listo]');
  await p.click('main a[href="#escanear"]'); await p.waitForSelector('h1:has-text("Escanear")');
  await p.setInputFiles('#foto-galeria', __dirname + '/fixtures/carta-sintetica.png');
  const encontrada = await p.waitForSelector('[data-sumar]', { timeout: 180000 }).then(() => true, () => false);
  t('escáner: encuentra candidatas para la foto de prueba', encontrada, await p.textContent('#esc-estado'));
  if (encontrada) { const ids = await p.$$eval('[data-sumar]', b => b.map(x => x.dataset.sumar)); t('escáner: Pikachu 58/102 de Base entre las candidatas', ids.includes('base1-58'), ids.join());
    await p.click('[data-sumar="base1-58"]').catch(() => {}); await p.waitForSelector('#copias', { timeout: 8000 }).catch(() => {}); t('escáner: suma la carta y abre su ficha', (await p.textContent('#copias').catch(() => '0')).trim() === '1'); }
  await p.goto(BASE + 'index.html#pronto-academia'); t('academia muestra próximamente', await p.waitForSelector('h1:has-text("Academia")', { timeout: 5000 }).then(() => true, () => false));
  await p.goto(BASE + 'index.html#inicio'); await p.click('main a.area[href="#academia"]'); await p.waitForSelector('h1:text("Academia")'); await p.click('main a[href="iq/index.html"]'); await p.waitForLoadState('load'); await p.waitForTimeout(800);
  t('IQ Bruno abre dentro del sitio', /IQ Bruno/.test(await p.title()) && await p.locator('.volver-bruni').count() === 1);
  await p.click('.volver-bruni'); await p.waitForSelector('body[data-listo]'); t('volver de IQ Bruno a BRUNI', (await p.textContent('h1')) === 'Inicio');
  await ctx.close();
  // Imágenes de cartas: si el servidor principal falla, se usa el servidor nuevo (Scrydex) y la carta se ve
  { const ci = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const pi = await ci.newPage();
    const png = fs.readFileSync(__dirname + '/fixtures/carta-sintetica.png'); const pedidos = [];
    await pi.route(/images\.pokemontcg\.io/, rt => { pedidos.push('ptcg'); rt.abort(); });
    await pi.route(/images\.scrydex\.com/, rt => { pedidos.push(rt.request().url()); rt.fulfill({ status: 200, contentType: 'image/png', body: png }); });
    await pi.goto(BASE + 'index.html#coleccion-sv3pt5'); await pi.waitForSelector('#album .hueco'); await pi.waitForTimeout(1500);
    const vistas = await pi.$$eval('#album .carta-img img', x => x.filter(i => i.complete && i.naturalWidth > 0).length);
    t('cartas: si falla el servidor principal se ven con el servidor de respaldo', vistas >= 6 && pedidos.some(u => /scrydex\.com\/pokemon\/sv3pt5-1\/small/.test(u)), vistas + ' visibles');
    await pi.goto(BASE + 'index.html#carta-sv3pt5-11'); await pi.waitForSelector('.carta-img'); await pi.waitForTimeout(1500);
    t('ficha de Metapod 151 11: imagen grande con respaldo', await pi.$$eval('.carta-img img', x => x.some(i => i.complete && i.naturalWidth > 0 && /sv3pt5-11\/large/.test(i.src))));
    await ci.close(); }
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
  { const pc = await b.newPage({ viewport: { width: 390, height: 844 } }); await pc.goto(BASE + 'index.html#carta-base1-58'); await pc.waitForSelector('#h-bruni');
    const tb = await pc.textContent('#h-bruni + p'); t('carta: Bruni cuenta colección, año, tipos y rareza', /colección Base, que salió en 1999.*tipo Rayo.*tipo Eléctrico.*Común/.test(tb), tb);
    t('carta: subtipo en español (Básico)', (await pc.textContent('header.pila')).includes('Básico')); await pc.close(); }
  // Escáner: con el lector reemplazado por uno fijo (Pikachu Base 58), el resultado dice colección, año y tipos.
  for (const [w, h] of [[320, 640], [390, 844], [1280, 800]]) {
    const pe = await b.newPage({ viewport: { width: w, height: h } });
    await pe.route('**/escaner/escaner.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.BruniEscaner={assessQuality:()=>({verdict:'ok',checks:[]}),readCard:async()=>({text:'Pikachu 58/102'}),identificarLocal:(t,cat)=>({confianza:'alta',candidatas:[{carta:cat.find(c=>c.id==='base1-58')}]})};" }));
    await pe.goto(BASE + 'index.html#escanear'); await pe.waitForSelector('#foto-galeria', { state: 'attached' });
    await pe.setInputFiles('#foto-galeria', require('path').join(__dirname, '..', 'src', 'iconos', 'icono-192.png'));
    await pe.waitForSelector('.esc-datos', { timeout: 60000 }); const tx = await pe.textContent('.esc-datos');
    t(w + ' escáner: dice colección y año', tx.includes('Base') && tx.includes('1999'), tx);
    t(w + ' escáner: dice tipo de la carta y del Pokémon', tx.includes('Rayo') && tx.includes('Eléctrico'), tx);
    t(w + ' escáner: «Escuchar» lo lee en voz alta', /colección Base, que salió en 1999.*tipo Rayo.*tipo Eléctrico/.test(await pe.getAttribute('.esc-cand [data-accion="hablar"]', 'data-texto')));
    const rv = await revisar(pe); t(w + ' escáner: sin desbordes ni textos cortados', !rv.over && !rv.cortados.length && !rv.sup.length, JSON.stringify(rv));
    await pe.close();
  }
  await c2.close(); await b.close();
  console.log(`${ok} de ${ok + mal} comprobaciones aprobadas`); fallas.slice(0, 60).forEach(f => console.log('FALLA', f));
  process.exit(mal ? 1 : 0);
})();
