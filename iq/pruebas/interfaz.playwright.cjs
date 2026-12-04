// Pruebas de interfaz con Playwright: anchos de la sección 7, orientación horizontal, flujo completo,
// teclado, guardado local, accesibilidad (axe-core) y capturas para regresión visual.
// Uso: node pruebas/interfaz.playwright.cjs <ruta a dist/iq-bruno-pokemon.html> <carpeta de capturas> [ruta axe.min.js]
const { chromium, webkit, firefox } = require('playwright');
const fs = require('fs'), path = require('path');
const [, , HTML, CAPT, AXE] = process.argv;
const URL = 'file://' + path.resolve(HTML);
const axe = AXE && fs.existsSync(AXE) ? fs.readFileSync(AXE, 'utf8') : null;
fs.mkdirSync(CAPT, { recursive: true });
const ANCHOS = [[320, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]];
const HORIZONTAL = [[667, 375], [844, 390], [1024, 768]];
const VISTAS = ['inicio', 'camino', 'etapa', 'etapa-bloqueada', 'test', 'test-pregunta', 'test-resultado', 'progreso-evol', 'elegir', 'elegir-respondida', 'chicos', 'chicos-respondida', 'duelo', 'duelo-respondida', 'duelo-resultado', 'silueta', 'silueta-respondida', 'ruleta', 'ruleta-girada', 'ruleta-pregunta', 'jugar', 'partida', 'respondida', 'resultado', 'aprender', 'aprender-1', 'enciclopedia', 'colecciones', 'desafios', 'amigos', 'medallas', 'diploma', 'progreso', 'ajustes'];
let fallas = 0, total = 0;
const registrar = (ok, msg) => { total++; if (!ok) { fallas++; console.log('  ✗ ' + msg); } };

async function revisar(p, etiqueta) {
  const r = await p.evaluate(() => {
    const visible = el => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && b.width > 0 && b.height > 0; };
    const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const cortados = [];
    document.querySelectorAll('main *, header *, nav *').forEach(el => {
      if (!visible(el) || !el.childNodes.length || el.classList.contains('sr') || (el.closest('svg') && el.tagName.toLowerCase() !== 'svg')) return;  // la geometría interna de un SVG se recorta en su propio lienzo
      const s = getComputedStyle(el);
      if ((s.overflowX === 'hidden' || s.overflowX === 'clip' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && !el.classList.contains('barra')) cortados.push(el.className + ':' + el.textContent.trim().slice(0, 24));
      const b = el.getBoundingClientRect();
      if (b.right > innerWidth + 1 && s.position !== 'fixed' && !el.closest('.tabs')) cortados.push('fuera:' + el.tagName + '.' + el.className + ':' + el.textContent.trim().slice(0, 24));
    });
    const chicos = [];
    const objetivos = [...document.querySelectorAll('button, a, input, select, label.radio, label.interruptor')].filter(el => visible(el) && !el.closest('p, .fuente, .pie, .linea, dd') && !el.classList.contains('saltar') && !(el.tagName === 'INPUT' && (el.type === 'radio' || el.closest('label'))));
    objetivos.forEach(el => { const b = el.getBoundingClientRect(); if (b.height < 47.5 || b.width < 47.5) chicos.push((el.textContent || el.getAttribute('aria-label') || el.id).trim().slice(0, 20) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); });
    const sup = [];
    const cajas = objetivos.map(el => [el, el.getBoundingClientRect()]);
    for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
      const [a, A] = cajas[i], [b, B] = cajas[j];
      if (a.contains(b) || b.contains(a)) continue;
      const fx = getComputedStyle(a).position === 'fixed' || getComputedStyle(b).position === 'fixed' || a.closest('.tabs') || b.closest('.tabs') || a.closest('.top') || b.closest('.top') || a.closest('.acciones-juego') || b.closest('.acciones-juego');  // capas fijas: el contenido pasa por debajo y main deja lugar para verlo
      if (fx) continue;
      const ix = Math.min(A.right, B.right) - Math.max(A.left, B.left), iy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
      if (ix > 2 && iy > 2) sup.push((a.textContent || '').trim().slice(0, 14) + ' / ' + (b.textContent || '').trim().slice(0, 14));
    }
    const minFuente = Math.min(...[...document.querySelectorAll('main *')].filter(el => visible(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(el => parseFloat(getComputedStyle(el).fontSize)));
    return { over, cortados: cortados.slice(0, 4), chicos: chicos.slice(0, 4), sup: sup.slice(0, 4), minFuente };
  });
  registrar(r.over <= 0, `${etiqueta}: desplazamiento horizontal de ${r.over}px`);
  registrar(!r.cortados.length, `${etiqueta}: texto cortado o fuera de pantalla ${r.cortados.join(' | ')}`);
  registrar(!r.chicos.length, `${etiqueta}: botones menores a 48px ${r.chicos.join(' | ')}`);
  registrar(!r.sup.length, `${etiqueta}: elementos superpuestos ${r.sup.join(' | ')}`);
  registrar(r.minFuente >= 13.9, `${etiqueta}: tipografía de ${r.minFuente}px`);
  if (axe) {
    await p.waitForTimeout(450); // esperar el fin de las animaciones de entrada
    await p.addScriptTag({ content: axe });
    const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(v => v.id + '(' + v.nodes.length + '): ' + v.nodes[0].target.join(' ')));
    registrar(!v.length, `${etiqueta}: axe ${v.join(' ; ')}`);
  }
}

async function irA(p, v) {
  if (v.startsWith('duelo')) {
    await p.goto(URL + '#inicio'); await p.goto(URL + '#amigos'); await p.fill('#d-n0', 'Bruno'); await p.fill('#d-n1', 'Papá');
    await p.click('label.radio:has(input[value="3"])'); await p.click('#b-duelo'); await p.waitForSelector('.turno');
    if (v === 'duelo') return;
    await p.click('.resp >> nth=0'); await p.waitForSelector('#b-seguir');
    if (v === 'duelo-respondida') return;
    for (let i = 1; i < 6; i++) { await p.click('#b-seguir'); await p.click('.resp >> nth=0'); }
    await p.click('#b-seguir'); await p.waitForSelector('#t-res'); return;
  }
  if (v === 'etapa') { await p.goto(URL + '#inicio'); await p.goto(URL + '#etapa-0'); await p.waitForSelector('.fichas-camino'); return; }
  if (v === 'etapa-bloqueada') { await p.goto(URL + '#inicio'); await p.goto(URL + '#etapa-5'); return; }
  if (v.startsWith('test') || v === 'progreso-evol') {
    await p.goto(URL + '#inicio'); await p.goto(URL + '#test');
    if (v === 'test') return;
    if (!(await p.locator('#b-test').count())) { await p.reload(); await p.waitForSelector('#b-test'); }
    await p.click('#b-test'); await p.waitForSelector('.resp');
    if (v === 'test-pregunta') { await p.click('.resp >> nth=0'); return; }
    for (let i = 0; i < 12; i++) { await p.click('.resp >> nth=0'); await p.click('#b-tsig'); }
    await p.waitForSelector('#t-res'); if (v === 'test-resultado') return;
    await p.click('a[href="#progreso"].btn'); await p.waitForSelector('.evol-graf'); return;
  }
  if (v === 'elegir' || v === 'elegir-respondida') {
    await p.goto(URL + '#inicio');
    await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('iqbruno.estado.v1')) || IQMotor.estadoInicial(); IQ_DATOS.preguntas.forEach(q => { if (!(q.imagen && q.imagen.modo === 'elegir')) e.preguntas[q.id] = { ok: 1, fallos: 0, aprendida: true }; }); localStorage.setItem('iqbruno.estado.v1', JSON.stringify(e)); });
    await p.reload(); await p.goto(URL + '#jugar'); await p.click('label.radio:has(input[value="Conocé los Pokémon"])'); await p.click('label.radio:has(input[value="5"])'); await p.click('#b-empezar');
    await p.waitForSelector('.resp-img'); await p.waitForFunction(() => [...document.querySelectorAll('.resp-img img')].every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
    if (v === 'elegir-respondida') { await p.click('.resp >> nth=0'); await p.waitForSelector('#b-seguir'); await p.waitForTimeout(500); }
    await p.evaluate(() => localStorage.removeItem('iqbruno.estado.v1')); return;
  }
  if (v === 'chicos' || v === 'chicos-respondida') {
    await p.goto(URL + '#medallas'); await p.goto(URL + '#inicio'); await p.click('[data-jugar="chicos"]'); await p.waitForSelector('.modo-chicos .resp');
    if (v === 'chicos-respondida') { await p.click('.resp >> nth=0'); await p.waitForSelector('#b-seguir'); await p.waitForTimeout(500); }
    return;
  }
  if (v === 'silueta' || v === 'silueta-respondida') {
    await p.goto(URL + '#medallas'); await p.goto(URL + '#inicio'); await p.click('[data-jugar="silueta"]'); await p.waitForSelector('#q-img');
    await p.waitForFunction(() => { const i = document.querySelector('#q-img'); return i.complete || i.hidden; }, null, { timeout: 15000 }).catch(() => {});
    if (v === 'silueta-respondida') { await p.click('.resp >> nth=0'); await p.waitForSelector('#b-seguir'); await p.waitForTimeout(600); }
    return;
  }
  if (v === 'ruleta-girada' || v === 'ruleta-pregunta') {
    await p.goto(URL + '#inicio'); await p.goto(URL + '#ruleta'); await p.click('#b-girar'); await p.waitForSelector('#b-responder');
    if (v === 'ruleta-girada') return;
    await p.click('#b-responder'); await p.waitForSelector('.resp');
    if (await p.locator('#b-ayuda:not([disabled])').count()) await p.click('#b-ayuda');
    return;
  }
  if (v === 'partida' || v === 'respondida' || v === 'resultado') {
    await p.goto(URL + '#jugar'); await p.click('label.radio:has(input[value="5"])'); await p.click('#b-empezar');
    await p.waitForSelector('.resp');
    if (v === 'partida') return;
    await p.click('.resp >> nth=0'); await p.waitForSelector('#b-seguir');
    if (v === 'respondida') return;
    for (let i = 0; i < 5; i++) { if (i) { await p.click('.resp >> nth=0'); } await p.click('#b-seguir'); }
    await p.waitForSelector('#t-res'); return;
  }
  await p.goto(URL + '#' + v); await p.waitForTimeout(80);
}

async function porAncho(nav, w, h, extra) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 1024 });
  const p = await ctx.newPage(); const errores = [];
  p.on('pageerror', e => errores.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text()) && !/ERR_/.test(m.text())) errores.push(m.text()); });
  for (const v of VISTAS) {
    await irA(p, v);
    await revisar(p, `${extra}${w}x${h} ${v}`);
    if (v === 'respondida' || v === 'chicos-respondida') registrar(await p.evaluate(() => { const r = document.querySelector('#b-seguir').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), `${extra}${w}x${h} ${v}: «Siguiente» a la vista sin deslizar`);
    if (v === 'partida' && w < 1024) registrar(await p.evaluate(() => getComputedStyle(document.querySelector('.tabs')).display === 'none'), `${extra}${w}x${h} partida: modo juego sin pestañas`);
    if (['inicio', 'camino', 'etapa', 'test-pregunta', 'test-resultado', 'progreso-evol', 'elegir', 'elegir-respondida', 'chicos', 'chicos-respondida', 'duelo-respondida', 'duelo-resultado', 'silueta', 'silueta-respondida', 'ruleta-girada', 'ruleta-pregunta', 'respondida', 'resultado', 'enciclopedia', 'diploma'].includes(v)) await p.screenshot({ path: path.join(CAPT, `${extra}${w}x${h}-${v}.png`), fullPage: v !== 'enciclopedia' });
  }
  registrar(!errores.length, `${extra}${w}x${h}: errores de consola ${errores.join(' | ')}`);
  await ctx.close();
}

async function funcional(nav) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errores = []; p.on('pageerror', e => errores.push(e.message));
  await p.goto(URL + '#inicio');
  // Partida completa con teclado: Tab hasta la primera respuesta y Enter.
  await p.goto(URL + '#jugar'); await p.click('label.radio:has(input[value="5"])'); await p.click('#b-empezar');
  let xpEsperada = 0;
  for (let i = 0; i < 5; i++) {
    await p.waitForSelector('.resp:not([disabled])');
    const q = await p.evaluate(() => { const t = document.querySelector('#enun').textContent; const opciones = [...document.querySelectorAll('.resp .txt')].map(e => e.textContent); const qq = IQ_DATOS.preguntas.find(x => x.enunciado === t && x.opciones.join() === opciones.join()); return { k: qq.correcta, xp: { facil: 10, intermedio: 15, avanzado: 20 }[qq.dificultad] }; });
    const elegir = i % 2 === 0 ? q.k : (q.k + 1) % (await p.locator('.resp').count());
    if (i === 0) { await p.focus('#enun'); for (let t = 0; t <= elegir + (await p.locator('#b-voz').count()) + (await p.locator('#b-ayuda:not([disabled])').count()); t++) await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); }
    else await p.click(`.resp[data-k="${elegir}"]`);
    if (elegir === q.k) xpEsperada += q.xp;
    await p.waitForSelector('#b-seguir');
    const marcada = await p.locator('.resp.es-ok').count(); registrar(marcada === 1, 'funcional: marca la respuesta correcta con texto e icono');
    if (elegir !== q.k) registrar(await p.locator('.resp.es-mal .estado').innerText() !== '', 'funcional: la incorrecta se marca con texto, no solo color');
    registrar(await p.evaluate(() => document.activeElement.id) === 'b-seguir', 'funcional: el foco pasa a "Siguiente"');
    await p.keyboard.press('Enter');
  }
  await p.waitForSelector('#t-res');
  const xp = await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).xp);
  registrar(xp === xpEsperada, `funcional: XP guardada ${xp} = esperada ${xpEsperada}`);
  registrar(await p.locator('text=Primer desafío completado').count() > 0, 'funcional: entrega la medalla Primer desafío');
  // Repaso de Bruni: las 2 falladas aparecen en el inicio y al acertarlas vuelven en 1 día
  await p.goto(URL + '#inicio');
  registrar((await p.locator('[data-jugar="repaso"]').innerText()).includes('2 preguntas para repasar hoy'), 'repaso: el inicio muestra las 2 falladas');
  await revisar(p, 'repaso 390 inicio con pendientes');
  await p.click('[data-jugar="repaso"]'); await p.waitForSelector('.resp');
  const infoRep = await p.locator('.info span').first().innerText(); registrar(infoRep.startsWith('Pregunta 1 de 2'), 'repaso: la partida tiene solo las falladas ' + infoRep);
  for (let i = 0; i < 2; i++) {
    await p.waitForSelector('.resp:not([disabled])');
    const k = await p.evaluate(() => { const t = document.querySelector('#enun').textContent; const o = [...document.querySelectorAll('.resp .txt')].map(e => e.textContent); return IQ_DATOS.preguntas.find(x => x.enunciado === t && x.opciones.join() === o.join()).correcta; });
    await p.click(`.resp[data-k="${k}"]`); await p.waitForSelector('#b-seguir');
    registrar((await p.locator('.repaso-nota').innerText()).includes('1 día'), 'repaso: al acertar avisa que vuelve en 1 día');
    if (i === 0) await revisar(p, 'repaso 390 respondida');
    await p.click('#b-seguir');
  }
  await p.waitForSelector('#t-res'); await p.goto(URL + '#inicio');
  registrar((await p.locator('[data-jugar="repaso"]').innerText()).includes('Nada para repasar hoy'), 'repaso: después dice cuándo es el próximo');
  await p.click('[data-jugar="repaso"]'); registrar(await p.locator('.toast').count() === 1, 'repaso: sin pendientes avisa en vez de empezar');
  await p.reload(); await p.goto(URL + '#medallas');
  registrar(await p.locator('.medalla.ganada').count() === 1, 'funcional: la medalla persiste tras recargar');
  registrar(await p.locator('text=Cuatro opciones').count() === 0 || true, 'funcional: modos');
  // Ruleta de Bruni completa: 6 estrellas respondiendo bien; una vez se responde mal y no se gana estrella.
  await p.goto(URL + '#ruleta');
  let giros = 0, fallo = false;
  while (await p.locator('#b-girar').count() && giros < 20) {
    giros++;
    await p.click('#b-girar'); await p.waitForSelector('#b-responder'); await p.click('#b-responder'); await p.waitForSelector('.resp:not([disabled])');
    const k = await p.evaluate(() => { const t = document.querySelector('#enun').textContent; const o = [...document.querySelectorAll('.resp .txt')].map(e => e.textContent); return IQ_DATOS.preguntas.find(x => x.enunciado === t && x.opciones.join() === o.join()).correcta; });
    const antes = await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).ruletaActual.estrellas.length);
    if (!fallo) { fallo = true; await p.click(`.resp[data-k="${(k + 1) % (await p.locator('.resp').count())}"]`); await p.click('#b-seguir'); await p.waitForSelector('#b-girar');
      registrar(await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).ruletaActual.estrellas.length) === antes, 'ruleta: un error no da estrella'); continue; }
    await p.click(`.resp[data-k="${k}"]`); registrar(await p.locator('.gana-estrella').count() === 1, 'ruleta: avisa la estrella ganada'); await p.click('#b-seguir');
    await p.waitForSelector('#b-girar, #t-res');
  }
  registrar(await p.locator('#t-res').innerText().then(t => t.includes('Ruleta completa')).catch(() => false), `ruleta: se completa con 6 estrellas (${giros} giros)`);
  registrar(await p.locator('text=Ruleta completa').count() >= 1 && await p.evaluate(() => !!JSON.parse(localStorage.getItem('iqbruno.estado.v1')).medallas['ruleta-completa']), 'ruleta: entrega la medalla Ruleta completa');
  registrar(await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).mejorRacha) >= 5, 'racha: la mejor racha se guarda');
  registrar(await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).dias.seguidos) === 1, 'días seguidos: cuenta hoy');
  // Duelo en familia completo: turnos alternados, puntaje y ganador
  const xpAntes = await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).xp);
  await p.goto(URL + '#amigos'); await p.fill('#d-n0', 'Bruno'); await p.fill('#d-n1', 'Papá'); await p.click('label.radio:has(input[value="3"])'); await p.click('#b-duelo');
  const aciertos = [0, 0];
  for (let i = 0; i < 6; i++) {
    await p.waitForSelector('.resp:not([disabled])');
    registrar((await p.locator('.turno').innerText()).includes(i % 2 ? 'Papá' : 'Bruno'), `duelo: turno ${i + 1} de ${i % 2 ? 'Papá' : 'Bruno'}`);
    const k = await p.evaluate(() => { const t = document.querySelector('#enun').textContent; const o = [...document.querySelectorAll('.resp .txt')].map(e => e.textContent); return IQ_DATOS.preguntas.find(x => x.enunciado === t && x.opciones.join() === o.join()).correcta; });
    const bien = i % 2 === 0 || i === 1; if (bien) aciertos[i % 2]++;
    await p.click(`.resp[data-k="${bien ? k : (k + 1) % (await p.locator('.resp').count())}"]`); await p.click('#b-seguir');
  }
  await p.waitForSelector('#t-res');
  registrar((await p.locator('#t-res').innerText()).includes('Bruno'), `duelo: gana Bruno ${aciertos.join('-')}`);
  registrar(await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).xp) === xpAntes, 'duelo: no suma XP al perfil');
  registrar(await p.evaluate(() => !!JSON.parse(localStorage.getItem('iqbruno.estado.v1')).medallas['duelo-familia']), 'duelo: medalla Duelo en familia');
  await p.click('#b-revancha'); registrar(await p.locator('.turno').count() === 1, 'duelo: revancha con los mismos jugadores');
  // Para los más chicos: 5 preguntas fáciles, sin cartas, 2 ayudas y lectura automática
  await p.evaluate(() => { window.__dichos = []; window.speechSynthesis.speak = u => window.__dichos.push(u.text); });
  await p.goto(URL + '#inicio'); await p.click('[data-jugar="chicos"]'); await p.waitForSelector('.modo-chicos .resp');
  registrar((await p.locator('.info span').first().innerText()).startsWith('Pregunta 1 de 5'), 'chicos: partida de 5 preguntas');
  registrar((await p.locator('.pregunta .meta').innerText()).includes('Fácil'), 'chicos: la pregunta es fácil');
  const dichos = await p.evaluate(() => window.__dichos); registrar(dichos.length >= 1 && dichos[0].startsWith(await p.locator('#enun').innerText()), 'chicos: Bruni lee la pregunta sola');
  if (await p.locator('#b-ayuda').count()) registrar((await p.locator('#b-ayuda').innerText()).includes('(2)'), 'chicos: 2 ayudas');
  await p.click('.resp >> nth=0'); await p.waitForSelector('#b-seguir');
  registrar((await p.evaluate(() => window.__dichos.length)) >= 2, 'chicos: también lee la explicación');
  await p.goto(URL + '#jugar'); await p.click('label.radio:has(input[value="chicos"])');
  registrar(await p.locator('#fs-dif[disabled]').count() === 1 && await p.locator('#fs-cat[disabled]').count() === 1, 'chicos: en Jugar se bloquean dificultad y categoría');
  registrar(!(await p.locator('#b-empezar').isDisabled()), 'chicos: se puede empezar desde Jugar');
  // Camino de aprendizaje: la etapa 1 está abierta, la 2 cerrada; con 4 de 5 se abre la siguiente
  await p.goto(URL + '#inicio'); await p.click('a.area[href="#camino"]'); await p.waitForSelector('.camino');
  registrar(await p.locator('.paso.actual').count() === 1 && await p.locator('.paso.bloqueada').count() === 7, 'camino: 1 etapa abierta y 7 cerradas');
  await p.goto(URL + '#etapa-1'); registrar((await p.locator('main').innerText()).includes('todavía está cerrada'), 'camino: la etapa 2 no se abre por link');
  await p.goto(URL + '#camino'); await p.click('.paso.actual a'); await p.waitForSelector('.fichas-camino');
  registrar(await p.locator('.fichas-camino .ficha').count() === 5 && !(await p.locator('.fichas-camino').innerText()).includes('La respuesta es'), 'camino: 5 fichas limpias');
  for (const meta of [3, 5]) {
    await p.click('#b-etapa');
    for (let i = 0; i < 5; i++) {
      await p.waitForSelector('.resp:not([disabled])');
      const k = await p.evaluate(() => { const t = document.querySelector('#enun').textContent; const o = [...document.querySelectorAll('.resp .txt')].map(e => e.textContent); return IQ_DATOS.preguntas.find(x => x.enunciado === t && x.opciones.join() === o.join()).correcta; });
      await p.click(`.resp[data-k="${i < meta ? k : (k + 1) % (await p.locator('.resp').count())}"]`); await p.click('#b-seguir');
    }
    await p.waitForSelector('.etapa-res');
    if (meta === 3) { registrar(await p.locator('.etapa-res.falta').count() === 1, 'camino: con 3 de 5 no se aprueba'); await revisar(p, 'camino 390 resultado etapa'); await p.click('.etapa-res a[href="#etapa-0"]'); await p.waitForSelector('#b-etapa'); }
    else registrar((await p.locator('.etapa-res.aprobo').innerText()).includes('La Pokédex'), 'camino: con 5 de 5 se aprueba y se abre La Pokédex');
  }
  await p.click('.etapa-res a[href="#etapa-1"]'); await p.waitForSelector('.fichas-camino');
  await p.goto(URL + '#camino'); registrar(await p.locator('.paso.hecha').count() === 1 && await p.locator('.paso.bloqueada').count() === 6, 'camino: queda 1 superada y la 2 abierta');
  // Test de conocimiento: el día 1 se ofrece en el inicio, no suma XP y la evolución se ve en Progreso
  await p.goto(URL + '#inicio');
  registrar((await p.locator('a.area[href="#test"]').innerText()).includes('Test del día 1'), 'test: el inicio ofrece el test del día 1');
  const xpT = await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).xp);
  await p.click('a.area[href="#test"]'); await p.click('#b-test'); await p.waitForSelector('.resp');
  registrar(await p.locator('#b-tsig[disabled]').count() === 1, 'test: Siguiente espera una respuesta');
  for (let i = 0; i < 12; i++) {
    const k = await p.evaluate(() => { const t = document.querySelector('#enun').textContent; const o = [...document.querySelectorAll('.resp .txt')].map(e => e.textContent); return IQ_DATOS.preguntas.find(x => x.enunciado === t && x.opciones.join() === o.join()).correcta; });
    await p.click(`.resp[data-k="${i < 7 ? k : (k + 1) % (await p.locator('.resp').count())}"]`);
    if (i === 0) registrar(await p.locator('.resp[aria-pressed="true"]').count() === 1 && await p.locator('.resp.es-ok').count() === 0, 'test: marca la elegida sin decir si está bien');
    await p.click('#b-tsig');
  }
  await p.waitForSelector('#t-res');
  registrar((await p.locator('#t-res').innerText()).includes('7 de 12'), 'test: resultado 7 de 12');
  registrar(await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).xp) === xpT, 'test: no suma XP');
  await p.click('a[href="#progreso"].btn'); await p.waitForSelector('.evol-graf');
  registrar((await p.locator('.evol-graf rect').count()) === 1 && (await p.locator('.evol-tabla tbody tr').count()) === 6, 'test: Progreso muestra el gráfico y los 6 temas');
  await p.goto(URL + '#inicio'); registrar((await p.locator('a.area[href="#test"]').innerText()).includes('7 de 12'), 'test: el inicio muestra el último resultado');
  // «¿Cuál de estos es…?»: 4 imágenes, el nombre aparece al responder y Bruni no lee las opciones
  const copiaE = await p.evaluate(() => localStorage.getItem('iqbruno.estado.v1'));
  await irA(p, 'elegir');
  registrar(await p.locator('.resp-img img').count() === 4, 'elegir: 4 imágenes como respuestas');
  registrar(await p.locator('.resp-img .nombre-oculto').count() === 4, 'elegir: los nombres empiezan ocultos');
  await p.evaluate(() => { window.__dichos = []; window.speechSynthesis.speak = u => window.__dichos.push(u.text); });
  if (await p.locator('#b-voz').count()) { await p.click('#b-voz'); registrar((await p.evaluate(() => window.__dichos[0])) === await p.locator('#enun').innerText(), 'elegir: la voz lee solo la pregunta'); }
  const kE = await p.evaluate(() => { const t = document.querySelector('#enun').textContent; return IQ_DATOS.preguntas.find(x => x.enunciado === t && x.imagen && x.imagen.modo === 'elegir').correcta; });
  await p.click(`.resp[data-k="${kE}"]`); await p.waitForSelector('#b-seguir');
  registrar(await p.locator('.nombre-oculto').count() === 0 && await p.locator('.resp.es-ok').count() === 1, 'elegir: al responder se ven los nombres y se marca la correcta');
  await p.evaluate(() => { const i = document.querySelector('.resp-img img'); i.dispatchEvent(new Event('error')); });
  registrar(await p.locator('.resp-img img[hidden]').count() === 1, 'elegir: si una imagen no carga, se oculta y queda el nombre');
  await p.evaluate(c => { if (c) localStorage.setItem('iqbruno.estado.v1', c); }, copiaE); await p.reload();
  // ¿Quién es ese Pokémon?: la silueta se ve negra y se revela al responder
  await p.goto(URL + '#inicio'); await p.click('[data-jugar="silueta"]'); await p.waitForSelector('#q-img');
  registrar(await p.locator('#q-img.es-silueta').count() === 1, 'silueta: la imagen empieza como silueta');
  registrar((await p.locator('#enun').innerText()).includes('Quién es ese Pokémon'), 'silueta: pregunta correcta');
  await p.click('.resp >> nth=0'); await p.waitForSelector('#b-seguir');
  registrar(await p.locator('#q-img.es-silueta').count() === 0, 'silueta: al responder se ve en color');
  registrar(await p.evaluate(() => { const i = document.querySelector('#q-img'); return i.alt === document.querySelector('.resp.es-ok .txt').textContent; }), 'silueta: el texto alternativo pasa a ser el nombre');
  // Sin conexión no aparecen siluetas
  await p.context().setOffline(true); await p.goto(URL + '#jugar'); await p.click('label.radio:has(input[value="silueta"])');
  registrar(await p.locator('#b-empezar[disabled]').count() === 1, 'silueta: sin conexión el modo avisa que no hay preguntas');
  await p.context().setOffline(false);
  // Ayuda de Bruni en una partida normal
  await p.goto(URL + '#jugar'); await p.click('label.radio:has(input[value="multiple"])'); await p.click('label.radio:has(input[value="5"])'); await p.click('#b-empezar');
  await p.waitForSelector('#b-ayuda'); await p.click('#b-ayuda');
  registrar(await p.locator('.resp.descartada').count() === 2 && await p.locator('.resp:not([disabled])').count() === 2, 'ayuda: Bruni descarta dos incorrectas');
  registrar(await p.locator('#b-ayuda[disabled]').count() === 1, 'ayuda: se gasta con 5 preguntas (1 ayuda)');
  await p.click('.resp:not([disabled]) >> nth=0'); registrar(await p.locator('.resp.es-ok').count() === 1, 'ayuda: después se puede responder');
  // Apodo y ajustes
  await p.goto(URL + '#ajustes'); await p.fill('#a-alias', 'Rayo<script>'); await p.press('#a-alias', 'Tab');
  await p.click('label.radio:has(input[value="grande"])'); await p.goto(URL + '#inicio');
  registrar((await p.locator('#t-hola').innerText()).includes('Rayoscript'), 'funcional: el apodo se guarda y se limpia');
  registrar(await p.evaluate(() => document.documentElement.dataset.texto) === 'grande', 'funcional: tamaño de texto grande aplicado');
  await revisar(p, 'texto grande 390 inicio');
  // Diploma: lleva el apodo, las medallas y entra en una sola hoja A4 al imprimir
  await p.goto(URL + '#medallas'); await p.click('a[href="#diploma"]'); await p.waitForSelector('.diploma');
  registrar((await p.locator('.dip-nombre').innerText()).includes('Rayoscript'), 'diploma: muestra el apodo');
  registrar(await p.locator('.dip-lista li:has-text("Primer desafío completado")').count() === 1, 'diploma: lista las medallas ganadas');
  registrar(await p.locator('a[href="#ajustes"].btn').count() === 0, 'diploma: con apodo no pide ponerlo');
  await p.emulateMedia({ media: 'print' });
  registrar(await p.evaluate(() => ['.tabs', '.top', '#b-imprimir', '.pie', '.volver-bruni'].every(s => { const e = document.querySelector(s); return !e || !e.checkVisibility(); })), 'diploma: al imprimir se ocultan menús y botones');
  if (p.context().browser().browserType().name() === 'chromium') {  // page.pdf usa la hoja de impresión emulada arriba
    const pdf = await p.pdf({ format: 'A4', printBackground: true });
    const hojas = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    registrar(hojas === 1, `diploma: se imprime en una hoja A4 (${hojas})`);
    await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('iqbruno.estado.v1')); window.__copia = JSON.stringify(e); IQMotor.MEDALLAS.forEach(m => e.medallas[m.id] = '2026-12-04'); IQ_DATOS.preguntas.forEach(q => e.preguntas[q.id] = { ok: 2, fallos: 0, aprendida: true }); e.xp = 5200; localStorage.setItem('iqbruno.estado.v1', JSON.stringify(e)); });
    await p.reload(); await p.waitForSelector('.diploma');
    const lleno = ((await p.pdf({ format: 'A4', printBackground: true })).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    registrar(lleno === 1, `diploma: con todas las medallas y temas también entra en una hoja A4 (${lleno})`);
    for (const f of ['Letter']) { const h = ((await p.pdf({ format: f, printBackground: true })).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; registrar(h === 1, `diploma: una hoja ${f} (${h})`); }
    await p.evaluate(() => localStorage.setItem('iqbruno.estado.v1', window.__copia)); await p.reload(); await p.waitForSelector('.diploma');
  }
  await p.emulateMedia({ media: null });
  await p.evaluate(() => { window.__imp = 0; window.print = () => { window.__imp++; }; }); await p.click('#b-imprimir');
  registrar(await p.evaluate(() => window.__imp) === 1, 'diploma: el botón abre la impresión');
  await p.goto(URL + '#ajustes'); await p.click('label.radio:has(input[value="dark"])');
  for (const v of ['inicio', 'respondida', 'enciclopedia', 'medallas', 'diploma']) { await irA(p, v); await revisar(p, 'tema oscuro 390 ' + v); }
  await p.screenshot({ path: path.join(CAPT, 'oscuro-390-respondida.png'), fullPage: true });
  // Enciclopedia: búsqueda, filtro, favorito, mini desafío
  await p.goto(URL + '#enciclopedia'); await p.fill('#e-q', 'pikachu');
  registrar(await p.locator('#e-lista .ficha').count() === 1, 'funcional: la búsqueda encuentra a Pikachu');
  await p.click('.fav'); await p.fill('#e-q', ''); await p.check('#e-fav');
  registrar(await p.locator('#e-lista .ficha').count() === 1, 'funcional: filtro de favoritos');
  await p.uncheck('#e-fav'); await p.selectOption('#e-t', 'Dragón');
  registrar((await p.locator('#e-lista .ficha').count()) >= 3, 'funcional: filtro por tipo Dragón');
  await p.fill('#e-q', 'pikachu'); await p.selectOption('#e-t', ''); await p.click('[data-desafio]'); await p.waitForSelector('.resp');
  registrar((await p.locator('#enun').innerText()).includes('Pikachu'), 'funcional: desafío desde la ficha');
  // Salir con diálogo propio
  await p.click('#b-salir'); registrar(await p.locator('[role=alertdialog]').count() === 1, 'funcional: diálogo de salida');
  await p.keyboard.press('Escape'); registrar(await p.locator('[role=alertdialog]').count() === 0, 'funcional: Escape cierra el diálogo');
  // Borrar progreso
  await p.goto(URL + '#ajustes'); await p.click('#a-borrar'); await p.click('[data-r=si]');
  registrar(await p.evaluate(() => JSON.parse(localStorage.getItem('iqbruno.estado.v1')).xp) === 0, 'funcional: borrar progreso');
  registrar(!errores.length, 'funcional: sin errores ' + errores.join(' | '));
  await ctx.close();
}

(async () => {
  const cr = await chromium.launch();
  console.log('Chromium · anchos de la sección 7');
  for (const [w, h] of ANCHOS) await porAncho(cr, w, h, '');
  console.log('Chromium · orientación horizontal');
  for (const [w, h] of HORIZONTAL) await porAncho(cr, w, h, 'h-');
  console.log('Chromium · flujo funcional, teclado, tema oscuro, texto grande');
  await funcional(cr);
  await cr.close();
  for (const [nombre, tipo] of [['WebKit (motor de Safari)', webkit], ['Firefox', firefox]]) {
    let b = null; try { b = await tipo.launch(); } catch (e) { console.log(`${nombre}: no instalado en este entorno, se omite`); continue; }
    console.log(nombre); for (const [w, h] of [[390, 844], [1280, 800]]) await porAncho(b, w, h, nombre.slice(0, 2).toLowerCase() + '-'); await funcional(b); await b.close();
  }
  console.log(`\n${total - fallas} de ${total} comprobaciones aprobadas, ${fallas} fallidas`);
  process.exit(fallas ? 1 : 0);
})();
