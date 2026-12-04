// Pruebas unitarias del motor y del banco. Uso: node pruebas/motor.test.cjs
const assert = require('assert');
const path = require('path');
const M = require('../src/motor.js');
const datos = require('../datos/banco-preguntas.v2.json');
const B = datos.preguntas;
let ok = 0, fallas = 0;
const t = (nombre, fn) => { try { fn(); ok++; console.log('  ✓', nombre); } catch (e) { fallas++; console.log('  ✗', nombre, '\n    ', e.message); } };

console.log('Banco de preguntas');
t('valida sin errores', () => assert.deepStrictEqual(M.validarBanco(B), []));
t('tiene al menos 100 preguntas', () => assert.ok(B.length >= 100, B.length));
t('todas tienen fuente con URL y fecha de verificación', () => B.forEach(q => { assert.ok(/^https:\/\//.test(q.fuente.url)); assert.match(q.fechaVerificacion, /^\d{4}-\d{2}-\d{2}$/); }));
t('incluye preguntas de 4 opciones y de verdadero o falso', () => { assert.ok(B.some(q => q.tipo === 'multiple')); assert.ok(B.some(q => q.tipo === 'vf')); });
t('cubre las tres dificultades', () => ['facil', 'intermedio', 'avanzado'].forEach(d => assert.ok(B.some(q => q.dificultad === d), d)));
t('la respuesta correcta aparece en la explicación', () => B.filter(q => q.tipo === 'multiple').forEach(q => assert.ok(q.explicacion.includes(q.opciones[q.correcta]), q.id)));
t('el validador detecta errores', () => {
  const malo = JSON.parse(JSON.stringify(B.slice(0, 2))); malo[1].id = malo[0].id; malo[0].correcta = 9; malo[0].fuente.url = 'http://x';
  assert.ok(M.validarBanco(malo).length >= 3);
});

console.log('Niveles y XP');
t('niveles en los umbrales del plan', () => {
  assert.strictEqual(M.nivelDe(0).actual.nombre, 'Principiante');
  assert.strictEqual(M.nivelDe(499).actual.nombre, 'Principiante');
  assert.strictEqual(M.nivelDe(500).actual.nombre, 'Explorador');
  assert.strictEqual(M.nivelDe(1500).actual.nombre, 'Entrenador');
  assert.strictEqual(M.nivelDe(3000).actual.nombre, 'Experto Pokémon');
  assert.strictEqual(M.nivelDe(5000).actual.nombre, 'Maestro Pokémon');
  assert.strictEqual(M.nivelDe(9999).siguiente, null);
  assert.strictEqual(M.nivelDe(1000).progreso, 0.5);
});
t('XP por dificultad 10 / 15 / 20', () => {
  ['facil', 'intermedio', 'avanzado'].forEach((d, i) => {
    const e = M.estadoInicial(), q = B.find(x => x.dificultad === d);
    assert.strictEqual(M.responder(e, q, q.correcta).xp, [10, 15, 20][i]);
  });
});
t('repetir una pregunta ya aprendida no suma XP', () => {
  const e = M.estadoInicial(), q = B[0];
  M.responder(e, q, q.correcta); const xp = e.xp;
  for (let i = 0; i < 20; i++) M.responder(e, q, q.correcta);
  assert.strictEqual(e.xp, xp);
});
t('una respuesta incorrecta no suma ni resta XP y queda para repaso', () => {
  const e = M.estadoInicial(), q = B[0], mala = (q.correcta + 1) % q.opciones.length;
  const r = M.responder(e, q, mala);
  assert.strictEqual(r.correcta, false); assert.strictEqual(e.xp, 0); assert.strictEqual(e.preguntas[q.id].fallos, 1);
});

console.log('Selección de preguntas');
t('una partida no repite preguntas', () => {
  for (let s = 1; s < 30; s++) { const l = M.seleccionar(B, { modo: 'combinado', n: 15 }, M.estadoInicial(), M.rng(s)); assert.strictEqual(new Set(l.map(q => q.id)).size, l.length); assert.strictEqual(l.length, 15); }
});
t('filtra por modo, categoría y dificultad', () => {
  const l = M.seleccionar(B, { modo: 'vf', dificultad: 'facil', n: 50 }, M.estadoInicial(), M.rng(3));
  assert.ok(l.length > 0 && l.every(q => q.tipo === 'vf' && q.dificultad === 'facil'));
  const c = M.seleccionar(B, { categoria: 'Evoluciones', n: 50 }, M.estadoInicial(), M.rng(3));
  assert.ok(c.every(q => q.categoria === 'Evoluciones'));
  const k = M.seleccionar(B, { grupo: 'cartas', n: 50 }, M.estadoInicial(), M.rng(3));
  assert.ok(k.length && k.every(q => ['Colecciones de cartas', 'Años de lanzamiento', 'Expansiones'].includes(q.categoria)));
});
t('las preguntas falladas vuelven en la partida siguiente (como máximo 30 %)', () => {
  const e = M.estadoInicial();
  const falladas = B.slice(0, 6); falladas.forEach(q => M.responder(e, q, (q.correcta + 1) % q.opciones.length));
  const l = M.seleccionar(B, { n: 10 }, e, M.rng(9));
  const rep = l.filter(q => falladas.includes(q)).length;
  assert.ok(rep >= 1 && rep <= 3, rep);
});
t('prioriza preguntas nuevas sobre las ya aprendidas', () => {
  const e = M.estadoInicial(); B.slice(0, 100).forEach(q => M.responder(e, q, q.correcta));
  const l = M.seleccionar(B, { n: 10 }, e, M.rng(5));
  assert.ok(l.every(q => !e.preguntas[q.id]));
});

console.log('Medallas, estadísticas y estado');
t('primer desafío al terminar una partida', () => {
  const e = M.estadoInicial(); const n = M.terminarPartida(e, B, '2026-12-02T10:00:00Z');
  assert.ok(n.some(m => m.id === 'primer-desafio')); assert.strictEqual(M.terminarPartida(e, B).length, 0);
});
t('maestro de evoluciones con 10 evoluciones aprendidas', () => {
  const e = M.estadoInicial(); B.filter(q => q.categoria === 'Evoluciones').slice(0, 10).forEach(q => M.responder(e, q, q.correcta));
  assert.ok(M.revisarMedallas(e, B).some(m => m.id === 'maestro-evoluciones'));
});
t('aprendiendo todo el banco se ganan las medallas de conocimiento, incluida Maestro Pokémon (5.000 XP)', () => {
  const e = M.estadoInicial(); B.forEach(q => M.responder(e, q, q.correcta)); M.terminarPartida(e, B, null, false, '2026-12-04');
  const g = M.progresoMedallas(e, B).filter(m => m.ganada).map(m => m.id);
  assert.ok(e.xp >= 5000, e.xp);
  assert.deepStrictEqual(g.sort(), ['experto-cartas', 'experto-generaciones', 'explorador-kanto', 'historiador', 'historiador-pokemon', 'maestro-evoluciones', 'maestro-pokemon', 'maestro-tipos', 'ojo-entrenador', 'primer-desafio'].sort());
});

console.log('Ruleta, rachas y ayudas');
t('cada pregunta del banco cae en un casillero de la ruleta y los 6 tienen al menos 10 preguntas', () => {
  B.forEach(q => assert.ok(M.segmentoDe(q.categoria), q.id));
  M.RULETA.forEach(s => assert.ok(M.filtrar(B, { categorias: s.categorias }).length >= 10, s.id));
  assert.strictEqual(M.RULETA.length, 6);
});
t('seleccionar respeta el casillero elegido', () => {
  const s = M.RULETA.find(x => x.id === 'historia');
  M.seleccionar(B, { categorias: s.categorias, n: 3 }, M.estadoInicial(), M.rng(3)).forEach(q => assert.strictEqual(q.categoria, 'Historia Pokémon'));
});
t('racha: suma con aciertos, vuelve a 0 con un error y guarda la mejor', () => {
  const e = M.estadoInicial(); let r = 0;
  [true, true, true, false, true].forEach(ok => { r = M.sumarRacha(e, r, ok); });
  assert.strictEqual(r, 1); assert.strictEqual(e.mejorRacha, 3);
});
t('medalla Racha de 5 y Ruleta completa', () => {
  const e = M.estadoInicial(); let r = 0; for (let i = 0; i < 5; i++) r = M.sumarRacha(e, r, true); e.ruletas = 1;
  const g = M.revisarMedallas(e, B).map(m => m.id); assert.ok(g.includes('racha-5') && g.includes('ruleta-completa'));
});
t('días seguidos: ayer suma, mismo día no cambia, hueco reinicia', () => {
  const e = M.estadoInicial();
  assert.strictEqual(M.registrarDia(e, '2026-12-30'), 1); assert.strictEqual(M.registrarDia(e, '2026-12-31'), 2);
  assert.strictEqual(M.registrarDia(e, '2027-01-01'), 3); assert.strictEqual(M.registrarDia(e, '2027-01-01'), 3);
  assert.strictEqual(M.registrarDia(e, '2027-01-05'), 1);
  e.dias.seguidos = 3; assert.ok(M.revisarMedallas(e, B).some(m => m.id === 'constancia'));
});
t('ayuda de Bruni: descarta 2 incorrectas y nunca la correcta; no aplica a verdadero o falso', () => {
  B.filter(q => q.tipo === 'multiple').forEach((q, i) => { const d = M.descartarDos(q, M.rng(i)); assert.strictEqual(d.length, 2); assert.ok(!d.includes(q.correcta)); });
  assert.deepStrictEqual(M.descartarDos(B.find(q => q.tipo === 'vf')), []);
});
t('normalizar agrega los campos nuevos a un progreso guardado antes', () => {
  const viejo = { v: 1, alias: 'Rayo', xp: 120, partidas: 2, preguntas: {}, medallas: {}, ultimos: [], diaCompletado: null, favoritos: [], config: {} };
  const e = M.normalizar(viejo); assert.strictEqual(e.xp, 120); assert.strictEqual(e.mejorRacha, 0); assert.deepStrictEqual(e.dias, { ultimo: null, seguidos: 0 });
});
t('siluetas: al menos 60, con imagen https de PokeAPI/sprites y número de Pokédex que coincide con la explicación', () => {
  const s = M.filtrar(B, { modo: 'silueta' }); assert.ok(s.length >= 60, s.length);
  s.forEach(q => { assert.match(q.imagen.url, /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/.+\/(\d+)\.png$/); assert.ok(q.explicacion.includes('número ' + q.imagen.especie + ' '), q.id); assert.ok(q.explicacion.includes(q.opciones[q.correcta])); });
});
t('sin conexión se excluyen las preguntas con imagen', () => { assert.ok(M.filtrar(B, { sinImagenes: true }).every(q => !q.imagen)); assert.strictEqual(M.filtrar(B, { modo: 'silueta', sinImagenes: true }).length, 0); });
console.log('Duelo en familia');
t('duelo: 2 jugadores, preguntas sin repetir, turnos alternados y puntaje', () => {
  const d = M.nuevoDuelo(B, ['Rayo<b>', ''], { porJugador: 5, dificultad: 'mixta' }, M.rng(9));
  assert.strictEqual(d.preguntas.length, 10); assert.strictEqual(new Set(d.preguntas.map(q => q.id)).size, 10);
  assert.strictEqual(d.jugadores[0].nombre, 'Rayob'); assert.strictEqual(d.jugadores[1].nombre, 'Jugador 2');
  for (let i = 0; i < 10; i++) { assert.strictEqual(M.turnoDuelo(d), i % 2); const q = d.preguntas[i]; const r = M.responderDuelo(d, i < 4 ? q.correcta : (q.correcta + 1) % q.opciones.length); assert.strictEqual(r.terminado, i === 9); }
  assert.strictEqual(d.jugadores[0].puntos, 2); assert.strictEqual(d.jugadores[1].puntos, 2); assert.strictEqual(M.ganadorDuelo(d), -1);
});
t('duelo: no toca la XP del perfil y da la medalla Duelo en familia', () => {
  const e = M.estadoInicial(); const d = M.nuevoDuelo(B, ['A', 'B'], { porJugador: 3 }, M.rng(2));
  d.preguntas.forEach((q, i) => M.responderDuelo(d, q.correcta)); assert.strictEqual(e.xp, 0);
  assert.strictEqual(M.ganadorDuelo(d), -1); d.jugadores[1].puntos++; assert.strictEqual(M.ganadorDuelo(d), 1);
  e.duelos = 1; assert.ok(M.revisarMedallas(e, B).some(m => m.id === 'duelo-familia'));
});
t('banco ampliado: al menos 500 preguntas', () => assert.ok(B.length >= 500, B.length));
t('banco ampliado: más de 300 preguntas e incluye Historia Pokémon', () => { assert.ok(B.length > 300); assert.ok(B.filter(q => q.categoria === 'Historia Pokémon').length >= 20); });
t('estadísticas por categoría', () => {
  const e = M.estadoInicial(); const est = M.estadisticas(e, B);
  assert.strictEqual(est.reduce((s, c) => s + c.total, 0), B.length); assert.ok(est.every(c => c.estado === 'nueva'));
});
t('desafío del día: 5 preguntas, iguales en el mismo día y distintas otro día', () => {
  const a = M.desafioDelDia(B, '2026-12-02'), b = M.desafioDelDia(B, '2026-12-02'), c = M.desafioDelDia(B, '2026-12-03');
  assert.strictEqual(a.length, 5); assert.deepStrictEqual(a, b); assert.notDeepStrictEqual(a, c);
});
t('normalizar repara estados dañados y limpia el apodo', () => {
  assert.strictEqual(M.normalizar(null).xp, 0); assert.strictEqual(M.normalizar({ v: 99 }).xp, 0);
  const e = M.normalizar({ v: 1, xp: -5, alias: '<b>Rayo</b>   Veloz que corre mucho' });
  assert.strictEqual(e.xp, 0); assert.ok(!/[<>]/.test(e.alias)); assert.ok(e.alias.length <= 20); assert.ok(e.config && e.favoritos);
});
t('diploma: resume nivel, datos aprendidos y medallas sin datos personales', () => {
  const e = M.estadoInicial(); e.alias = 'Rayo<b>'; e.xp = 1600; e.partidas = 3; e.medallas['primer-desafio'] = '2026-12-04';
  B.slice(0, 7).forEach(q => { e.preguntas[q.id] = { ok: 1, fallos: 0, aprendida: true }; });
  const d = M.diploma(e, B, '2026-12-04');
  assert.strictEqual(d.nivel, 'Entrenador'); assert.strictEqual(d.siguiente, 'Experto Pokémon'); assert.strictEqual(d.aprendidas, 7);
  assert.deepStrictEqual(d.medallas, ['Primer desafío completado']); assert.strictEqual(d.totalMedallas, M.MEDALLAS.length);
  assert.ok(!/[<>]/.test(d.apodo)); assert.strictEqual(d.fecha, '2026-12-04');
  assert.deepStrictEqual(Object.keys(d).sort(), ['apodo', 'aprendidas', 'dominadas', 'fecha', 'indice', 'medallas', 'mejorRacha', 'nivel', 'partidas', 'siguiente', 'total', 'totalMedallas', 'xp']);
  const m = M.diploma(Object.assign(M.estadoInicial(), { xp: 6000 }), B, '2026-12-04'); assert.strictEqual(m.siguiente, null); assert.strictEqual(m.nivel, 'Maestro Pokémon');
});
t('repaso de Bruni: fallar, repasar en 1, 3 y 7 días y quedar repasada', () => {
  const e = M.estadoInicial(), q = B.find(x => x.tipo === 'multiple'), mal = (q.correcta + 1) % 4, dia = '2026-12-04';
  assert.strictEqual(M.responder(e, q, mal, dia + 'T10:00:00Z', dia).repaso, 'fallada');
  assert.deepStrictEqual(M.repasoPendiente(e, B, dia), [q.id]);
  assert.strictEqual(M.responder(e, q, q.correcta, dia + 'T10:05:00Z', dia).repaso, 'subio');
  assert.strictEqual(e.preguntas[q.id].repasar, '2026-12-05'); assert.deepStrictEqual(M.repasoPendiente(e, B, dia), []);
  assert.strictEqual(M.responder(e, q, q.correcta, null, dia).repaso, null, 'acertar antes de tiempo no adelanta la caja');
  const r = M.resumenRepaso(e, B, dia); assert.strictEqual(r.hoy, 0); assert.strictEqual(r.esperan, 1); assert.strictEqual(r.proxima, '2026-12-05');
  M.responder(e, q, q.correcta, null, '2026-12-05'); assert.strictEqual(e.preguntas[q.id].repasar, '2026-12-08');
  M.responder(e, q, q.correcta, null, '2026-12-09'); assert.strictEqual(e.preguntas[q.id].repasar, '2026-12-16', 'si se atrasa, cuenta desde el día que repasó');
  assert.strictEqual(M.responder(e, q, q.correcta, null, '2026-12-16').repaso, 'repasada');
  assert.strictEqual(e.preguntas[q.id].caja, undefined); assert.strictEqual(e.repasos, 1);
  M.responder(e, q, mal, null, '2026-12-20'); assert.strictEqual(e.preguntas[q.id].caja, 0, 'volver a fallar la trae de nuevo');
});
t('repaso: los estados viejos con falladas entran a la caja 0', () => {
  const q = B[0]; const e = M.normalizar({ v: 1, xp: 0, preguntas: { [q.id]: { ok: 0, fallos: 2, aprendida: false } }, config: {} });
  assert.deepStrictEqual(M.repasoPendiente(e, B, '2026-12-04'), [q.id]); assert.strictEqual(e.repasos, 0);
});
t('modo para los más chicos: solo fáciles, sin cartas, y alcanza para varias partidas', () => {
  const l = M.filtrar(B, { chicos: true });
  assert.ok(l.length >= 100, l.length); assert.ok(l.every(q => q.dificultad === 'facil'));
  assert.ok(!l.some(q => ['Colecciones de cartas', 'Años de lanzamiento', 'Expansiones'].includes(q.categoria)));
  assert.ok(l.some(q => q.tipo === 'vf') && l.some(q => q.tipo === 'multiple'));
  assert.strictEqual(M.seleccionar(B, { chicos: true, n: 5 }, M.estadoInicial(), M.rng(3)).length, 5);
});
t('colores de la Pokédex: 42 preguntas, fáciles para los más chicos incluidas', () => {
  const c = B.filter(q => q.subcategoria === 'Colores de la Pokédex');
  assert.strictEqual(c.length, 42); assert.ok(c.filter(q => q.dificultad === 'facil').length >= 18);
  assert.ok(c.every(q => /pokemon-species\/\d+\/$/.test(q.fuente.url) && q.explicacion.includes('«' + q.opciones[q.correcta] + '»')));
  assert.strictEqual(B.find(q => q.enunciado === 'Según la Pokédex, ¿de qué color es Pikachu?').opciones.find((o, i, a) => i === B.find(q => q.enunciado.endsWith('Pikachu?') && q.subcategoria === 'Colores de la Pokédex').correcta), 'Amarillo');
});
t('«¿Cuál de estos es…?»: 36 preguntas con 4 imágenes y la correcta en su lugar', () => {
  const e = B.filter(q => q.imagen && q.imagen.modo === 'elegir');
  assert.strictEqual(e.length, 36);
  e.forEach(q => { assert.strictEqual(q.imagen.opciones.length, 4); assert.strictEqual(q.imagen.opciones[q.correcta], q.imagen.url); assert.strictEqual(new Set(q.imagen.opciones).size, 4); assert.ok(q.enunciado.endsWith(q.opciones[q.correcta] + '?')); });
  assert.ok(!M.filtrar(B, { modo: 'silueta' }).some(q => q.imagen.modo !== 'silueta'), 'el modo silueta no las mezcla');
  assert.ok(!M.filtrar(B, { sinImagenes: true }).some(q => q.imagen), 'sin conexión se excluyen');
});
t('test de conocimiento: 12 preguntas, 2 por tema, sin imágenes y distintas en el segundo test', () => {
  const e = M.estadoInicial(), t1 = M.nuevoTest(B, e, M.rng(5));
  assert.strictEqual(t1.preguntas.length, 12); assert.ok(t1.preguntas.every(p => !p.q.imagen));
  M.RULETA.forEach(s => assert.strictEqual(t1.preguntas.filter(p => p.tema === s.id).length, 2, s.id));
  t1.elegidas = t1.preguntas.map((p, i) => i < 5 ? p.q.correcta : (p.q.correcta + 1) % p.q.opciones.length);
  const xp = e.xp, r1 = M.terminarTest(e, t1, '2026-12-04');
  assert.strictEqual(r1.aciertos, 5); assert.strictEqual(e.xp, xp, 'no suma XP'); assert.deepStrictEqual(e.preguntas, {}, 'no cambia el progreso');
  const t2 = M.nuevoTest(B, e, M.rng(6)); assert.ok(!t2.preguntas.some(p => r1.ids.includes(p.q.id)), 'no repite preguntas del primer test');
  t2.elegidas = t2.preguntas.map((p, i) => i < 9 ? p.q.correcta : -1); M.terminarTest(e, t2, '2026-12-11');
  const ev = M.evolucionTests(e); assert.strictEqual(ev.mejora, 4); assert.strictEqual(ev.cantidad, 2);
  assert.strictEqual(Object.values(ev.temas).reduce((s, x) => s + x.total, 0), 12);
  assert.ok(M.revisarMedallas(e, B).some(m => m.id === 'me-supere'));
});
t('camino de aprendizaje: 8 etapas de 5 preguntas sin imágenes, en orden y con desbloqueo', () => {
  assert.strictEqual(M.CAMINO.length, 8);
  const vistas = new Set();
  M.CAMINO.forEach(et => { const l = M.etapaPreguntas(B, et); assert.strictEqual(l.length, 5, et.id); assert.ok(l.every(q => !q.imagen && !vistas.has(q.id)), et.id); l.forEach(q => vistas.add(q.id));
    assert.ok(l.filter(q => q.dificultad === 'facil').length >= 3, et.id + ' casi todas fáciles'); });
  const e = M.estadoInicial();
  assert.deepStrictEqual(M.estadoCamino(e).map(x => x.estado), ['actual', 'bloqueada', 'bloqueada', 'bloqueada', 'bloqueada', 'bloqueada', 'bloqueada', 'bloqueada']);
  assert.strictEqual(M.registrarEtapa(e, 'origen', 3, '2026-12-04'), false); assert.strictEqual(M.estadoCamino(e)[1].estado, 'bloqueada');
  assert.strictEqual(M.registrarEtapa(e, 'origen', 4, '2026-12-04'), true);
  assert.deepStrictEqual(M.estadoCamino(e).slice(0, 3).map(x => x.estado), ['hecha', 'actual', 'bloqueada']);
  M.CAMINO.forEach(et => M.registrarEtapa(e, et.id, 5, '2026-12-05'));
  assert.ok(M.revisarMedallas(e, B).some(m => m.id === 'camino-completo'));
  assert.strictEqual(e.camino.origen.aprobada, '2026-12-04', 'conserva la primera fecha');
});
console.log(`\n${ok} pruebas aprobadas, ${fallas} fallidas`);
process.exit(fallas ? 1 : 0);
