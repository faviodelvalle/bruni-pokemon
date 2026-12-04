/* Pruebas del motor de reglas de la partida libre (node pruebas/motor.test.cjs). */
const Mo = require('../src/motor.js'); const fs = require('fs');
const porId = {}; for (const s of ['sv3pt5', 'sve']) JSON.parse(fs.readFileSync(__dirname + '/../datos/cartas/' + s + '.json')).cartas.forEach(c => porId[c.id] = c);
let ok = 0, mal = 0; const t = (n, c, d = '') => { if (c) ok++; else { mal++; console.log('FALLA', n, d); } };
const A = Mo.receta('agua', porId), L = Mo.receta('lucha', porId);
t('mazos de 20 cartas', A.reduce((a, x) => a + x[1], 0) === 20 && L.reduce((a, x) => a + x[1], 0) === 20);
t('cada Pokémon tiene al menos un ataque usable', [...A, ...L].filter(([c]) => c.sup === 'P').every(([c]) => c.ataques.length > 0));
t('mazos sin ataques con efectos', [...A, ...L].every(([c]) => (c.ataques || []).every(a => !a.t)));
// Cálculo de daño con debilidad y resistencia de la carta
const pika = porId['sv3pt5-25'], psy = porId['sv3pt5-54'], abra = porId['sv3pt5-63'], dig = porId['sv3pt5-50'];
t('debilidad ×2: Pika Punch 50 contra Psyduck = 100', Mo.calcularDano(pika, psy, pika.ataques[1]).dano === 100);
t('resistencia −30: Mud-Slap 30 contra Abra = 0', Mo.calcularDano(dig, abra, dig.ataques[1]).dano === 0);
t('Incoloro se paga con cualquier Energía', Mo.alcanza(['Lightning', 'Lightning', 'Colorless'], [{ carta: { energia: 'Lightning' } }, { carta: { energia: 'Lightning' } }, { carta: { energia: 'Water' } }]));
t('falta un Rayo', !Mo.alcanza(['Lightning', 'Lightning'], [{ carta: { energia: 'Lightning' } }, { carta: { energia: 'Water' } }]));
// Partidas completas computadora contra computadora, verificando reglas en cada jugada
let terminadas = 0, infracciones = [];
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
    const antesTurno = e.turnoN; Mo.aplicar(e, j);
    if (e.J.some(x => x.banca.length > 5)) infracciones.push(s + ' banca > 5');
    if (j.tipo === 'atacar' && e.fase === 'jugar' && e.turnoN === antesTurno && e.esperaPromocion == null) infracciones.push(s + ' el ataque no terminó el turno');
  }
  if (e.fase === 'fin') { terminadas++; t(`s${s} motivo de victoria válido`, /Premio|sin Pokémon|robar/.test(e.motivo), e.motivo); }
}
t('300 partidas terminan', terminadas === 300, terminadas);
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
console.log(`${ok} de ${ok + mal} pruebas del motor aprobadas`); process.exit(mal ? 1 : 0);
