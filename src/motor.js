/* BRUNI Pokémon · motor de reglas de la partida libre (sin interfaz, probado en Node).
   Reglas del reglamento oficial del Pokémon TCG y de los textos de reglas impresos en las cartas actuales:
   mazo, robo de 7, mulligan, Puesto Activo, Banca de 5, Premios, robo al empezar el turno, 1 Energía por turno,
   evolución (no en el primer turno ni el mismo turno en que el Pokémon entró), retirada 1 vez por turno pagando
   Energías, el primer jugador no ataca en su primer turno, debilidad ×2 y resistencia −30 leídas de cada carta,
   fuera de combate → Premios, y las 3 condiciones de victoria.
   Variante de práctica (avisada en la interfaz): mazos de 20 cartas y 3 Premios, solo Pokémon y Energías básicas,
   y solo ataques sin efectos extra. */
(function (raiz) {
  'use strict';
  const BANCA_MAX = 5;

  function rngSemilla(s) { // mulberry32: partidas repetibles en las pruebas
    let a = s >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function mezclar(arr, rnd) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  let uid = 0;
  // receta: [[carta, copias], ...]; carta = { id, nombre, sup:'P'|'N', sub, ps, tipos, deb, res, ret, evo, ataques, energia }
  function armarMazo(receta) { const m = []; for (const [c, n] of receta) for (let i = 0; i < n; i++) m.push({ uid: ++uid, carta: c }); return m; }
  const esBasico = x => x.carta.sup === 'P' && (x.carta.sub || []).includes('Basic');
  const esEnergia = x => x.carta.sup === 'N';

  function nuevoJugador(nombre, receta, rnd) {
    return { nombre, mazo: mezclar(armarMazo(receta), rnd), mano: [], activo: null, banca: [], premios: [], descarte: [], mulligans: 0 };
  }
  function enJuego(carta, turno) { return { pila: [carta], energias: [], dano: 0, entro: turno, evoluciono: -1 }; }
  const tope = p => p.pila[p.pila.length - 1].carta;

  /* Preparación: moneda, mezclar, robar 7, mulligan, Premios. El Activo y la Banca los elige cada jugador después. */
  function crearPartida(recetaA, recetaB, { semilla = Date.now(), premios = 3, nombres = ['Vos', 'Rival'] } = {}) {
    const rnd = rngSemilla(semilla);
    const J = [nuevoJugador(nombres[0], recetaA, rnd), nuevoJugador(nombres[1], recetaB, rnd)];
    const log = [];
    const empieza = rnd() < 0.5 ? 0 : 1;
    log.push(`Se tiró una moneda: empieza ${empieza === 0 ? 'vos' : 'el rival'}.`);
    for (const j of J) {
      for (;;) {
        j.mano = j.mazo.splice(0, 7);
        if (j.mano.some(esBasico)) break;
        j.mulligans++; j.mazo.push(...j.mano); j.mano = []; mezclar(j.mazo, rnd);
      }
    }
    J.forEach((j, i) => { if (j.mulligans) log.push(`${i === 0 ? 'No tenías' : 'El rival no tenía'} Pokémon Básicos: mostró la mano y robó 7 de nuevo (${j.mulligans} ${j.mulligans === 1 ? 'vez' : 'veces'}).`); });
    J.forEach((j, i) => { const otro = J[1 - i]; if (otro.mulligans) { j.mano.push(...j.mazo.splice(0, otro.mulligans)); log.push(`${i === 0 ? 'Robaste' : 'El rival robó'} ${otro.mulligans} carta${otro.mulligans > 1 ? 's' : ''} extra por el mulligan.`); } });
    J.forEach(j => { j.premios = j.mazo.splice(0, premios); });
    return { J, rnd, log, fase: 'preparar', empieza, turnoDe: empieza, turnoN: 0, primerTurno: true, energiaUsada: false, retiro: false, ganador: null, motivo: '', premiosIniciales: premios, esperaPromocion: null, energiaUsada: false };
  }

  /* Preparación de cada jugador: elegir Activo y Banca entre los Básicos de la mano. */
  function prepararColocar(e, j, uidActivo, uidsBanca = []) {
    const P = e.J[j];
    const toma = u => { const i = P.mano.findIndex(x => x.uid === u && esBasico(x)); if (i < 0) throw new Error('No es un Pokémon Básico de la mano'); return P.mano.splice(i, 1)[0]; };
    P.activo = enJuego(toma(uidActivo), 0);
    for (const u of uidsBanca.slice(0, BANCA_MAX)) P.banca.push(enJuego(toma(u), 0));
  }
  function empezar(e) {
    if (!e.J[0].activo || !e.J[1].activo) throw new Error('Falta elegir el Pokémon Activo');
    e.fase = 'jugar'; e.turnoN = 1; e.turnoDe = e.empieza;
    e.log.push('¡Dan vuelta los Pokémon y empieza la partida!');
    inicioTurno(e);
  }

  function inicioTurno(e) {
    const P = e.J[e.turnoDe];
    e.energiaUsada = false; e.retiro = false;
    if (!P.mazo.length) { return fin(e, 1 - e.turnoDe, `${e.turnoDe === 0 ? 'No tenías' : 'El rival no tenía'} cartas para robar al empezar el turno.`); }
    const c = P.mazo.shift(); P.mano.push(c);
    e.log.push(e.turnoDe === 0 ? `Robaste ${c.carta.nombre}.` : 'El rival robó una carta.');
  }

  // Energías: ¿alcanzan las unidas para pagar un costo? Incoloro se paga con cualquiera.
  function alcanza(costo, energias) {
    const resto = energias.map(x => x.carta.energia);
    for (const t of costo.filter(t => t !== 'Colorless')) { const i = resto.indexOf(t); if (i < 0) return false; resto.splice(i, 1); }
    return resto.length >= costo.filter(t => t === 'Colorless').length;
  }
  function faltan(costo, energias) {
    const resto = energias.map(x => x.carta.energia); const f = [];
    for (const t of costo.filter(t => t !== 'Colorless')) { const i = resto.indexOf(t); if (i < 0) f.push(t); else resto.splice(i, 1); }
    const inc = costo.filter(t => t === 'Colorless').length - resto.length; for (let k = 0; k < inc; k++) f.push('Colorless');
    return f;
  }
  // Daño: ataque → debilidad (×2) → resistencia (−30), leídas de la carta del Pokémon que recibe.
  function calcularDano(atacante, defensor, ataque) {
    let d = parseInt(ataque.d, 10) || 0; const pasos = [`${ataque.n}: ${d}`];
    const tipo = atacante.tipos[0];
    const deb = (defensor.deb || []).find(x => x[0] === tipo);
    if (deb && d > 0) { d = deb[1].startsWith('×') ? d * +deb[1].slice(1) : d + (parseInt(deb[1], 10) || 0); pasos.push(`debilidad ${deb[1]} → ${d}`); }
    const res = (defensor.res || []).find(x => x[0] === tipo);
    if (res && d > 0) { d = Math.max(0, d + (parseInt(res[1], 10) || 0)); pasos.push(`resistencia ${res[1]} → ${d}`); }
    return { dano: d, pasos, debil: !!deb, resiste: !!res };
  }
  const psRestantes = p => +tope(p).ps - p.dano;

  /* Jugadas posibles del jugador de turno. Cada una trae un texto para chicos. Las no posibles traen el motivo. */
  function jugadas(e) {
    if (e.fase !== 'jugar' || e.ganador != null) return { si: [], no: [] };
    const j = e.turnoDe, P = e.J[j]; const si = [], no = [];
    if (e.esperaPromocion === j) { P.banca.forEach((b, i) => si.push({ tipo: 'promover', i, texto: `Pasar a ${tope(b).nombre} al Puesto Activo` })); return { si, no }; }
    const enMesa = [P.activo, ...P.banca].filter(Boolean);
    const nombreLugar = p => p === P.activo ? `${tope(p).nombre} (Activo)` : `${tope(p).nombre} (Banca)`;
    const vistas = new Set();
    for (const c of P.mano) {
      if (esEnergia(c) || esBasico(c)) { if (vistas.has(c.carta.id)) continue; vistas.add(c.carta.id); }
      if (esBasico(c)) { if (P.banca.length < BANCA_MAX) si.push({ tipo: 'banca', uid: c.uid, texto: `Poner a ${c.carta.nombre} en la Banca` }); else no.push({ texto: `No podés poner a ${c.carta.nombre}: la Banca ya tiene 5 Pokémon.` }); }
      else if (c.carta.sup === 'P' && c.carta.evo) {
        const obj = enMesa.filter(p => tope(p).nombre === c.carta.evo);
        if (!obj.length) no.push({ texto: `${c.carta.nombre} evoluciona de ${c.carta.evo}, y no tenés a ${c.carta.evo} en la mesa.` });
        for (const p of obj) {
          if (e.turnoN <= 2 && e.primerTurnoDe(j)) no.push({ texto: `No se puede evolucionar en tu primer turno.` });
          else if (p.entro === e.turnoN) no.push({ texto: `${tope(p).nombre} entró en este turno: tiene que esperar al próximo para evolucionar.` });
          else if (p.evoluciono === e.turnoN) no.push({ texto: `${tope(p).nombre} ya evolucionó en este turno.` });
          else si.push({ tipo: 'evolucionar', uid: c.uid, destino: enMesa.indexOf(p), texto: `Evolucionar a ${tope(p).nombre} en ${c.carta.nombre}` });
        }
      } else if (esEnergia(c)) {
        if (e.energiaUsada) no.push({ texto: 'Ya uniste una Energía en este turno: se puede una sola por turno.' });
        else enMesa.forEach((p, k) => si.push({ tipo: 'energia', uid: c.uid, destino: k, texto: `Unir ${c.carta.nombreEs || c.carta.nombre} a ${nombreLugar(p)}` }));
      }
    }
    if (P.activo) {
      const a = tope(P.activo); const costoR = a.ret || 0;
      if (!P.banca.length) no.push({ texto: 'Para retirarte necesitás un Pokémon en la Banca.' });
      else if (e.retiro) no.push({ texto: 'Ya te retiraste en este turno.' });
      else if (P.activo.energias.length < costoR) no.push({ texto: `Retirar a ${a.nombre} cuesta ${costoR} Energía${costoR > 1 ? 's' : ''} y tiene ${P.activo.energias.length}.` });
      else P.banca.forEach((b, i) => si.push({ tipo: 'retirar', i, texto: `Retirar a ${a.nombre} y poner a ${tope(b).nombre}${costoR ? ` (descartás ${costoR} Energía${costoR > 1 ? 's' : ''})` : ' (no cuesta Energías)'}` }));
      a.ataques.forEach((at, i) => {
        if (e.turnoN === 1) { no.push({ texto: `${at.n}: el que empieza no puede atacar en su primer turno.` }); return; }
        if (!alcanza(at.coste, P.activo.energias)) { const f = faltan(at.coste, P.activo.energias); no.push({ texto: `${at.n}: le falta${f.length > 1 ? 'n' : ''} ${f.length} Energía${f.length > 1 ? 's' : ''}.` }); return; }
        const R = e.J[1 - j].activo; const c = calcularDano(a, tope(R), at);
        si.push({ tipo: 'atacar', i, texto: `Atacar con ${at.n}: ${c.dano} de daño${c.debil ? ' (¡debilidad!)' : ''}${c.resiste ? ' (resiste)' : ''}`, dano: c.dano });
      });
    }
    si.push({ tipo: 'pasar', texto: 'Terminar el turno sin atacar' });
    return { si, no };
  }

  function aplicar(e, jug) {
    const j = e.turnoDe, P = e.J[j], R = e.J[1 - j]; const yo = j === 0;
    const enMesa = [P.activo, ...P.banca];
    const sacar = u => P.mano.splice(P.mano.findIndex(x => x.uid === u), 1)[0];
    switch (jug.tipo) {
      case 'banca': { const c = sacar(jug.uid); P.banca.push(enJuego(c, e.turnoN)); e.log.push(`${yo ? 'Pusiste' : 'El rival puso'} a ${c.carta.nombre} en la Banca.`); break; }
      case 'evolucionar': { const c = sacar(jug.uid); const p = enMesa[jug.destino]; const antes = tope(p).nombre; p.pila.push(c); p.evoluciono = e.turnoN; e.log.push(`¡${antes} evolucionó en ${c.carta.nombre}!`); break; }
      case 'energia': { const c = sacar(jug.uid); enMesa[jug.destino].energias.push(c); e.energiaUsada = true; e.log.push(`${yo ? 'Uniste' : 'El rival unió'} ${c.carta.nombreEs || c.carta.nombre} a ${tope(enMesa[jug.destino]).nombre}.`); break; }
      case 'retirar': {
        const costo = tope(P.activo).ret || 0; P.descarte.push(...P.activo.energias.splice(0, costo));
        const b = P.banca.splice(jug.i, 1)[0]; P.banca.push(P.activo); P.activo = b; e.retiro = true;
        e.log.push(`${yo ? 'Retiraste' : 'El rival retiró'} a su Pokémon: ahora el Activo es ${tope(P.activo).nombre}.`); break;
      }
      case 'promover': { P.activo = P.banca.splice(jug.i, 1)[0]; e.esperaPromocion = null; e.log.push(`${yo ? 'Pasaste' : 'El rival pasó'} a ${tope(P.activo).nombre} al Puesto Activo.`); if (e.trasPromocion) { const f = e.trasPromocion; e.trasPromocion = null; f(); } return e; }
      case 'atacar': {
        const a = tope(P.activo), at = a.ataques[jug.i], d = tope(R.activo);
        const c = calcularDano(a, d, at); R.activo.dano += c.dano;
        e.log.push(`${yo ? 'Tu' : 'El'} ${a.nombre} usó ${at.n}: ${c.pasos.join(', ')}. ${d.nombre} tiene ${Math.max(0, psRestantes(R.activo))} PS.`);
        if (psRestantes(R.activo) <= 0) { if (fueraDeCombate(e, 1 - j)) return e; }
        return terminarTurno(e);
      }
      case 'pasar': return terminarTurno(e);
    }
    return e;
  }
  function fueraDeCombate(e, k) {
    const D = e.J[k], A = e.J[1 - k];
    const nombre = tope(D.activo).nombre;
    D.descarte.push(...D.activo.pila, ...D.activo.energias); D.activo = null;
    const n = Math.min(1, A.premios.length); A.mano.push(...A.premios.splice(0, n));
    e.log.push(`${nombre} quedó fuera de combate. ${k === 1 ? 'Tomaste' : 'El rival tomó'} ${n} carta de Premio (le quedan ${A.premios.length}).`);
    if (!A.premios.length) { fin(e, 1 - k, k === 1 ? 'Tomaste todas tus cartas de Premio.' : 'El rival tomó todas sus cartas de Premio.'); return true; }
    if (!D.banca.length) { fin(e, 1 - k, k === 1 ? 'El rival se quedó sin Pokémon en juego.' : 'Te quedaste sin Pokémon en juego.'); return true; }
    return false;
  }
  function terminarTurno(e) {
    const R = e.turnoDe === 0 ? 1 : 0;
    const seguir = () => { e.turnoDe = R; e.turnoN++; inicioTurno(e); };
    if (!e.J[R].activo && e.ganador == null) { e.esperaPromocion = R; e.turnoDe = R; e.trasPromocion = seguir; return e; }
    seguir(); return e;
  }
  function fin(e, ganador, motivo) { e.ganador = ganador; e.motivo = motivo; e.fase = 'fin'; e.log.push(motivo); return e; }

  /* Rival de la computadora (y pista de Bruni): reglas simples y explicables. */
  function elegir(e) {
    const { si } = jugadas(e); const P = e.J[e.turnoDe];
    if (!si.length) return null;
    const de = t => si.filter(x => x.tipo === t);
    if (de('promover').length) { return de('promover').sort((a, b) => psRestantes(P.banca[b.i]) - psRestantes(P.banca[a.i]))[0]; }
    if (de('evolucionar').length) return de('evolucionar')[0];
    if (de('banca').length) return de('banca')[0];
    const en = de('energia');
    if (en.length) {
      // Primero al Activo si le acerca un ataque; si no, a un Pokémon de la Banca que todavía no tenga Energías.
      const act = en.find(x => x.destino === 0);
      const util = act && tope(P.activo).ataques.some(at => faltan(at.coste, P.activo.energias).length > 0);
      if (util) return act;
      const banca = en.find(x => x.destino > 0 && !P.banca[x.destino - 1].energias.length);
      return banca || act || en[0];
    }
    const at = de('atacar').sort((a, b) => b.dano - a.dano)[0];
    if (at) return at;
    return de('pasar')[0];
  }
  function explicarPista(e, j) {
    if (!j) return '';
    const t = { banca: 'Poné Pokémon Básicos en la Banca: si tu Activo queda fuera de combate, vas a necesitar otro.', evolucionar: 'Evolucioná: el Pokémon se hace más fuerte y conserva sus Energías.', energia: 'Uní una Energía: así tus Pokémon pueden pagar sus ataques.', atacar: 'Atacá con el ataque que más daño hace. Atacar termina tu turno.', pasar: 'Ya no queda nada útil para hacer: terminá el turno.', promover: 'Elegí qué Pokémon de la Banca pasa al Puesto Activo.', retirar: 'Retirate si tu Activo está muy lastimado.' }[j.tipo];
    return `${t} Bruni sugiere: «${j.texto}».`;
  }
  function turnoRival(e, max = 30) { // juega el turno completo del rival (jugador 1)
    let n = 0;
    while (e.fase === 'jugar' && e.turnoDe === 1 && n++ < max) { const j = elegir(e); if (!j) break; aplicar(e, j); }
    return e;
  }
  function prepararAuto(e, j) { // el rival elige: Activo = el Básico con más PS; el resto a la Banca
    const b = e.J[j].mano.filter(esBasico).sort((x, y) => +y.carta.ps - +x.carta.ps);
    prepararColocar(e, j, b[0].uid, b.slice(1).map(x => x.uid));
  }
  // primerTurnoDe: ¿es el primer turno de ese jugador? (turno 1 del que empieza o turno 2 del otro)
  function decorar(e) { e.primerTurnoDe = j => (j === e.empieza ? e.turnoN === 1 : e.turnoN === 2); return e; }

  /* Mazos de práctica: cartas reales de Scarlet & Violet—151 y Energías básicas de Escarlata y Púrpura. */
  const ENERGIA_BASICA = { 'sve-3': ['Water', 'Energía Agua'], 'sve-6': ['Fighting', 'Energía Lucha'] };
  const MAZOS = {
    agua: { nombre: 'Mazo Agua', texto: 'Squirtle, Wartortle, Seel y Horsea', receta: [['sv3pt5-86', 4], ['sv3pt5-116', 3], ['sv3pt5-7', 2], ['sv3pt5-8', 2], ['sve-3', 9]] },
    lucha: { nombre: 'Mazo Lucha', texto: 'Diglett, Dugtrio, Weedle y Oddish', receta: [['sv3pt5-50', 3], ['sv3pt5-51', 1], ['sv3pt5-13', 2], ['sv3pt5-43', 3], ['sve-6', 11]] }
  };
  function receta(clave, porId) {
    return MAZOS[clave].receta.map(([id, n]) => {
      const c = Object.assign({}, porId[id]); if (!porId[id]) throw new Error('Falta la carta ' + id);
      if (ENERGIA_BASICA[id]) { c.energia = ENERGIA_BASICA[id][0]; c.nombreEs = ENERGIA_BASICA[id][1]; }
      c.ataques = (c.ataques || []).filter(a => !a.t); // solo ataques sin efectos extra
      return [c, n];
    });
  }

  const api = { MAZOS, receta, crearPartida: (...a) => decorar(crearPartida(...a)), prepararColocar, prepararAuto, empezar, jugadas, aplicar, elegir, explicarPista, turnoRival,
    calcularDano, alcanza, faltan, tope, psRestantes, esBasico, BANCA_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Motor = api;
})(this);
