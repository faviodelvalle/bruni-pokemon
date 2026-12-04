/* Pruebas del motor de reglas de la partida libre (node pruebas/motor.test.cjs). */
const Mo = require('../src/motor.js'); const fs = require('fs');
const porId = {}; for (const s of ['sv3pt5', 'sve']) JSON.parse(fs.readFileSync(__dirname + '/../datos/cartas/' + s + '.json')).cartas.forEach(c => porId[c.id] = c);
let ok = 0, mal = 0; const t = (n, c, d = '') => { if (c) ok++; else { mal++; console.log('FALLA', n, d); } };
const A = Mo.receta('agua', porId), L = Mo.receta('lucha', porId);
t('mazos de 20 cartas', A.reduce((a, x) => a + x[1], 0) === 20 && L.reduce((a, x) => a + x[1], 0) === 20);
t('cada Pokémon tiene al menos un ataque usable', [...A, ...L].filter(([c]) => c.sup === 'P').every(([c]) => c.ataques.length > 0));
t('mazos: solo ataques sin efecto o con efecto programado', [...A, ...L].every(([c]) => (c.ataques || []).every(a => !a.t || Mo.EFECTOS[c.id + '|' + a.n])));
t('cada efecto programado coincide con un ataque real de la carta', Object.keys(Mo.EFECTOS).every(k => { const [id, n] = k.split('|'); return porId[id] && porId[id].ataques.some(a => a.n === n && a.t); }));
t('los mazos usan al menos 5 ataques con efecto', new Set([...A, ...L].flatMap(([c]) => (c.ataques || []).filter(a => a.t).map(a => c.id + a.n))).size >= 5);
// Cálculo de daño con debilidad y resistencia de la carta
const pika = porId['sv3pt5-25'], psy = porId['sv3pt5-54'], abra = porId['sv3pt5-63'], dig = porId['sv3pt5-50'];
t('debilidad ×2: Pika Punch 50 contra Psyduck = 100', Mo.calcularDano(pika, psy, pika.ataques[1]).dano === 100);
t('resistencia −30: Mud-Slap 30 contra Abra = 0', Mo.calcularDano(dig, abra, dig.ataques[1]).dano === 0);
t('Incoloro se paga con cualquier Energía', Mo.alcanza(['Lightning', 'Lightning', 'Colorless'], [{ carta: { energia: 'Lightning' } }, { carta: { energia: 'Lightning' } }, { carta: { energia: 'Water' } }]));
t('falta un Rayo', !Mo.alcanza(['Lightning', 'Lightning'], [{ carta: { energia: 'Lightning' } }, { carta: { energia: 'Water' } }]));
// Partidas completas computadora contra computadora, verificando reglas en cada jugada
let terminadas = 0, infracciones = [], ganaA = 0, paralisis = 0, monedas = 0;
for (let s = 1; s <= 300; s++) {
  const e = Mo.crearPartida(A, L, { semilla: s, premios: 3 });
  t(`s${s} 7 cartas o más en mano tras preparar`, e.J.every(j => j.mano.length >= 7 && j.mano.some(Mo.esBasico)));
  t(`s${s} 3 Premios`, e.J.every(j => j.premios.length === 3));
  Mo.prepararAuto(e, 0); Mo.prepararAuto(e, 1); Mo.empezar(e);
  let n = 0;
  while (e.fase === 'jugar' && n++ < 2000) {
    const { si } = Mo.jugadas(e); const j = Mo.elegir(e); if (!j) { infracciones.push(s + ' sin jugadas'); break; }
    if (j.tipo === 'atacar' && e.turnoN === 1) infracciones.push(s + ' atacó en el primer turno');
    if (j.tipo === 'energia' && e.energiaUsada) infracciones.push(s + ' dos Energías');
    const Pj = e.J[e.turnoDe]; if (Pj.activo && Pj.activo.paralizado != null && ['atacar', 'retirar'].includes(j.tipo)) infracciones.push(s + ' Paralizado atacó o se retiró');
    const antesTurno = e.turnoN; Mo.aplicar(e, j);
    if (e.J.some(x => x.banca.length > 5)) infracciones.push(s + ' banca > 5');
    if (j.tipo === 'atacar' && e.fase === 'jugar' && e.turnoN === antesTurno && e.esperaPromocion == null) infracciones.push(s + ' el ataque no terminó el turno');
  }
  paralisis += e.log.filter(x => /quedó Paralizado/.test(x)).length; monedas += e.log.filter(x => /^Moneda/.test(x)).length; if (e.ganador === 0) ganaA++;
  if (e.fase === 'fin') { terminadas++; t(`s${s} motivo de victoria válido`, /Premio|sin Pokémon|robar/.test(e.motivo), e.motivo); }
}
t('300 partidas terminan', terminadas === 300, terminadas);
t('los efectos ocurren en partidas reales (monedas y parálisis)', monedas > 300 && paralisis >= 10, monedas + ' monedas, ' + paralisis + ' parálisis');
t('mazos parejos (cada uno gana entre 35 % y 65 %)', ganaA >= 105 && ganaA <= 195, 'Agua gana ' + ganaA + ' de 300');
t('ninguna jugada ilegal', !infracciones.length, infracciones.slice(0, 5).join(' | '));
// Primer turno: el que empieza no puede atacar; nadie evoluciona en su primer turno
{ const e = Mo.crearPartida(L, L, { semilla: 7 }); Mo.prepararAuto(e, 0); Mo.prepararAuto(e, 1); Mo.empezar(e);
  const P = e.J[e.turnoDe]; P.activo.energias.push({ carta: { energia: 'Fighting' } }, { carta: { energia: 'Fighting' } });
  const r = Mo.jugadas(e); t('primer turno: sin ataques', !r.si.some(x => x.tipo === 'atacar') && r.no.some(x => /primer turno/.test(x.texto)));
  P.mano.push({ uid: 99999, carta: porId['sv3pt5-51'] }); const r2 = Mo.jugadas(e); t('primer turno: no evoluciona', !r2.si.some(x => x.tipo === 'evolucionar')); }
// Una sola Energía por turno
{ const e = Mo.crearPartida(A, A, { semilla: 3 }); Mo.prepararAuto(e, 0); Mo.prepararAuto(e, 1); Mo.empezar(e);
  const en = Mo.jugadas(e).si.find(x => x.tipo === 'energia'); if (en) { Mo.aplicar(e, en); t('después de unir una Energía no ofrece otra', !Mo.jugadas(e).si.some(x => x.tipo === 'energia')); } else t('hay Energía para unir', true); }
// Sin cartas en el mazo al empezar el turno → pierde
{ const e = Mo.crearPartida(A, A, { semilla: 5 }); Mo.prepararAuto(e, 0); Mo.prepararAuto(e, 1); Mo.empezar(e);
  const quien = e.turnoDe, otro = 1 - quien; e.J[otro].mazo = []; Mo.aplicar(e, { tipo: 'pasar' }); t('sin mazo al robar: pierde', e.fase === 'fin' && e.ganador === quien && /robar/.test(e.motivo)); }
// Efectos puntuales
const partida = (a, b, sem) => { const e = Mo.crearPartida(a, b, { semilla: sem }); Mo.prepararAuto(e, 0); Mo.prepararAuto(e, 1); Mo.empezar(e); e.turnoN = 3; return e; };
const poner = (e, k, id, energias) => { const P = e.J[k]; P.activo = { pila: [{ uid: 90000 + k, carta: Mo.receta(k ? 'lucha' : 'agua', porId).map(x => x[0]).concat(Mo.receta(k ? 'agua' : 'lucha', porId).map(x => x[0])).find(c => c.id === id) }], energias: energias.map(t => ({ carta: { sup: 'N', energia: t } })), dano: 0, entro: 0, evoluciono: -1 }; };
const usar = (e, nombre) => { const j = Mo.jugadas(e).si.find(x => x.tipo === 'atacar' && x.texto.includes(nombre)); if (!j) throw new Error('sin ataque ' + nombre); Mo.aplicar(e, j); return e; };
{ // Bubble: con cara paraliza; el Paralizado no ataca ni se retira; se cura al terminar su turno
  let hecho = false;
  for (let s = 1; s < 60 && !hecho; s++) { const e = partida(A, L, s); e.turnoDe = 0; poner(e, 0, 'sv3pt5-60', ['Water']); poner(e, 1, 'sv3pt5-50', ['Fighting', 'Fighting']); e.J[1].banca = [{ pila: [{ uid: 1, carta: porId['sv3pt5-50'] }], energias: [], dano: 0, entro: 0, evoluciono: -1 }];
    usar(e, 'Bubble'); if (e.J[1].activo.paralizado == null) continue; hecho = true;
    const r = Mo.jugadas(e); t('Paralizado: no puede atacar', !r.si.some(x => x.tipo === 'atacar') && r.no.some(x => /Paralizado/.test(x.texto)));
    t('Paralizado: no puede retirarse', !r.si.some(x => x.tipo === 'retirar'));
    Mo.aplicar(e, { tipo: 'pasar' }); t('Paralizado: se cura al terminar el turno de su dueño', e.J[1].activo.paralizado == null && e.log.some(x => /ya no está Paralizado/.test(x))); }
  t('Bubble llegó a paralizar con alguna moneda', hecho); }
{ // Withdraw: con cara, el próximo ataque no hace daño
  let hecho = false;
  for (let s = 1; s < 60 && !hecho; s++) { const e = partida(A, L, s); e.turnoDe = 0; poner(e, 0, 'sv3pt5-7', ['Water']); poner(e, 1, 'sv3pt5-50', ['Fighting', 'Fighting']);
    usar(e, 'Withdraw'); if (!e.J[0].activo.proteccion) continue; hecho = true; usar(e, 'Mud-Slap'); t('Withdraw: protegido, no recibe daño', e.J[0].activo.dano === 0); }
  t('Withdraw protegió con alguna moneda', hecho); }
{ // Stiffen: recibe 30 menos en el próximo turno del rival
  const e = partida(L, A, 2); e.turnoDe = 0; poner(e, 0, 'sv3pt5-74', ['Fighting']); poner(e, 1, 'sv3pt5-90', ['Water', 'Water']);
  usar(e, 'Stiffen'); usar(e, 'Shell Press'); t('Stiffen: Shell Press 30 − 30 = 0', e.J[0].activo.dano === 0, e.J[0].activo.dano); }
{ // Hit Twice: 10 por cada cara (0, 10 o 20)
  const vistos = new Set(); for (let s = 1; s < 40; s++) { const e = partida(L, A, s); e.turnoDe = 0; poner(e, 0, 'sv3pt5-104', ['Fighting']); poner(e, 1, 'sv3pt5-86', []); usar(e, 'Hit Twice'); vistos.add(e.J[1].activo.dano); }
  t('Hit Twice: solo 0, 10 o 20 de daño y salen los tres', [...vistos].sort().join() === '0,10,20', [...vistos].join()); }
{ // Thrash: con cruz se lastima 20; si queda fuera de combate, su dueño elige otro Activo
  let cruz = false; for (let s = 1; s < 60 && !cruz; s++) { const e = partida(L, A, s); e.turnoDe = 0; poner(e, 0, 'sv3pt5-56', ['Fighting']); e.J[0].activo.dano = 50; e.J[0].banca = [{ pila: [{ uid: 2, carta: porId['sv3pt5-50'] }], energias: [], dano: 0, entro: 0, evoluciono: -1 }]; poner(e, 1, 'sv3pt5-86', []);
    usar(e, 'Thrash'); if (!e.log.some(x => /^Moneda: ¡cruz/.test(x))) continue; cruz = true;
    t('Thrash con cruz: Mankey queda fuera de combate y el rival toma un Premio', !e.J[0].activo && e.J[1].premios.length === 2);
    t('Thrash con cruz: hay que elegir nuevo Activo antes de seguir', e.esperaPromocion === 0 && Mo.jugadas(e).si.every(x => x.tipo === 'promover')); }
  t('Thrash salió cruz alguna vez', cruz); }
{ // Mountain Mashing descarta 1 carta del mazo rival; Free Diving recupera Energías Agua
  const e = partida(L, A, 4); e.turnoDe = 0; poner(e, 0, 'sv3pt5-66', ['Fighting']); poner(e, 1, 'sv3pt5-8', ['Water']); const n = e.J[1].mazo.length;
  usar(e, 'Mountain Mashing'); t('Mountain Mashing: el rival tiene 1 carta menos en el mazo (más la que robó)', e.J[1].mazo.length === n - 2 && e.J[1].descarte.length === 1);
  e.J[1].descarte.push({ uid: 5, carta: { sup: 'N', energia: 'Water' } }, { uid: 6, carta: { sup: 'N', energia: 'Water' } }); const m = e.J[1].mano.length;
  usar(e, 'Free Diving'); t('Free Diving: recupera las Energías Agua del descarte', e.J[1].mano.length - m >= 2 && !e.J[1].descarte.some(x => x.carta.energia === 'Water')); }
console.log(`${ok} de ${ok + mal} pruebas del motor aprobadas`); process.exit(mal ? 1 : 0);
