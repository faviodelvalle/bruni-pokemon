/* BRUNI Pokémon · motor de reglas de la partida libre (sin interfaz, probado en Node).
   Reglas del reglamento oficial del Pokémon TCG y de los textos de reglas impresos en las cartas actuales:
   mazo, robo de 7, mulligan, Puesto Activo, Banca de 5, Premios, robo al empezar el turno, 1 Energía por turno,
   evolución (no en el primer turno ni el mismo turno en que el Pokémon entró), retirada 1 vez por turno pagando
   Energías, el primer jugador no ataca en su primer turno, debilidad ×2 y resistencia −30 leídas de cada carta,
   fuera de combate → Premios, y las 3 condiciones de victoria.
   Variante de práctica (avisada en la interfaz): mazos de 20 cartas y 3 Premios, solo Pokémon y Energías básicas,
   y solo los ataques con efecto que están en EFECTOS (traducidos del texto impreso en cada carta). */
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
  // Textos del registro: en la partida contra la computadora se le habla al jugador 0 («vos»);
  // en el modo familiar (neutro) se nombra a cada jugador.
  const quien = (e, j, yoTxt, rivTxt) => e.neutro ? rivTxt.replace(/[Ee]l rival/, e.J[j].nombre) : (j === 0 ? yoTxt : rivTxt);

  /* Preparación: moneda, mezclar, robar 7, mulligan, Premios. El Activo y la Banca los elige cada jugador después. */
  function crearPartida(recetaA, recetaB, { semilla = Date.now(), premios = 3, nombres = ['Vos', 'Rival'], neutro = false } = {}) {
    const rnd = rngSemilla(semilla);
    const J = [nuevoJugador(nombres[0], recetaA, rnd), nuevoJugador(nombres[1], recetaB, rnd)];
    const log = []; const q = { neutro, J };
    const empieza = rnd() < 0.5 ? 0 : 1;
    log.push(`Se tiró una moneda: empieza ${neutro ? J[empieza].nombre : empieza === 0 ? 'vos' : 'el rival'}.`);
    for (const j of J) {
      for (;;) {
        j.mano = j.mazo.splice(0, 7);
        if (j.mano.some(esBasico)) break;
        j.mulligans++; j.mazo.push(...j.mano); j.mano = []; mezclar(j.mazo, rnd);
      }
    }
    J.forEach((j, i) => { if (j.mulligans) log.push(`${quien(q, i, 'No tenías', 'El rival no tenía')} Pokémon Básicos: mostró la mano y robó 7 de nuevo (${j.mulligans} ${j.mulligans === 1 ? 'vez' : 'veces'}).`); });
    J.forEach((j, i) => { const otro = J[1 - i]; if (otro.mulligans) { j.mano.push(...j.mazo.splice(0, otro.mulligans)); log.push(`${quien(q, i, 'Robaste', 'El rival robó')} ${otro.mulligans} carta${otro.mulligans > 1 ? 's' : ''} extra por el mulligan.`); } });
    J.forEach(j => { j.premios = j.mazo.splice(0, premios); });
    return { J, rnd, log, fase: 'preparar', empieza, turnoDe: empieza, turnoN: 0, primerTurno: true, energiaUsada: false, retiro: false, ganador: null, motivo: '', premiosIniciales: premios, neutro, esperaPromocion: null, energiaUsada: false };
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
    if (!P.mazo.length) { return fin(e, 1 - e.turnoDe, `${quien(e, e.turnoDe, 'No tenías', 'El rival no tenía')} cartas para robar al empezar el turno.`); }
    const c = P.mazo.shift(); P.mano.push(c);
    e.log.push(quien(e, e.turnoDe, `Robaste ${c.carta.nombreEs || c.carta.nombre}.`, 'El rival robó una carta.'));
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

  /* Ataques con efecto: cada uno sale del texto impreso en la carta (Scarlet & Violet—151), traducido para chicos.
     Solo se usan los que están acá; los demás ataques con efecto quedan fuera de los mazos de práctica. */
  const EFECTOS = {
    'sv3pt5-7|Withdraw': { es: 'Tirá una moneda. Si sale cara, durante el próximo turno del rival los ataques no le hacen daño a este Pokémon.', boton: 'moneda: si sale cara, queda protegido', estimado: 15,
      antes: c => { if (c.moneda()) { c.proteger = { todo: true }; c.nota.push(`${c.nombre} se escondió en su caparazón: el próximo ataque del rival no le hace daño.`); } else c.nota.push('No pasa nada.'); } },
    'sv3pt5-8|Free Diving': { es: 'Recuperá hasta 3 Energías Agua básicas de tu pila de descarte y ponelas en tu mano.', boton: 'recupera Energías Agua de tu descarte', estimado: 5,
      antes: c => { const v = c.P.descarte.filter(x => x.carta.sup === 'N' && x.carta.energia === 'Water').slice(0, 3); v.forEach(x => { c.P.descarte.splice(c.P.descarte.indexOf(x), 1); c.P.mano.push(x); }); c.nota.push(v.length ? `Recuperó ${v.length} Energía${v.length > 1 ? 's' : ''} Agua a la mano.` : 'No había Energías Agua en la pila de descarte.'); } },
    'sv3pt5-60|Bubble': { es: 'Tirá una moneda. Si sale cara, el Pokémon Activo del rival queda Paralizado: no puede atacar ni retirarse en su próximo turno.', boton: 'moneda: si sale cara, lo paraliza', estimado: 18,
      antes: c => { if (c.moneda()) { c.paralizar = true; } } },
    'sv3pt5-61|Frog Hop': { es: 'Tirá una moneda. Si sale cara, este ataque hace 60 de daño más.', boton: 'moneda: si sale cara, +60', estimado: 60,
      antes: c => { if (c.moneda()) { c.base += 60; c.nota.push('¡Cara! Hace 60 de daño más.'); } } },
    'sv3pt5-56|Thrash': { es: 'Tirá una moneda. Si sale cara, hace 20 de daño más. Si sale cruz, este Pokémon también se hace 20 de daño a sí mismo.', boton: 'moneda: cara +20, cruz se lastima 20', estimado: 25,
      antes: c => { if (c.moneda()) { c.base += 20; c.nota.push('¡Cara! Hace 20 de daño más.'); } else { c.propio = 20; } } },
    'sv3pt5-104|Hit Twice': { es: 'Tirá 2 monedas. Hace 10 de daño por cada cara.', boton: '2 monedas: 10 por cada cara', estimado: 10,
      antes: c => { const caras = [c.moneda(), c.moneda()].filter(Boolean).length; c.base = 10 * caras; c.nota.push(`Salieron ${caras} cara${caras === 1 ? '' : 's'}.`); } },
    'sv3pt5-74|Stiffen': { es: 'Durante el próximo turno del rival, este Pokémon recibe 30 de daño menos de los ataques.', boton: 'el próximo turno recibe 30 menos', estimado: 12,
      antes: c => { c.proteger = { menos: 30 }; c.nota.push(`${c.nombre} se endureció: el próximo ataque le hace 30 de daño menos.`); } },
    'sv3pt5-90|Shell Press': { es: 'Durante el próximo turno del rival, este Pokémon recibe 30 de daño menos de los ataques.', boton: 'y el próximo turno recibe 30 menos', estimado: 40,
      antes: c => { c.proteger = { menos: 30 }; } },
    'sv3pt5-66|Mountain Mashing': { es: 'Descartá la primera carta del mazo del rival.', boton: 'descarta 1 carta del mazo del rival', estimado: 5,
      antes: c => { c.descartarRival = 1; } }
  };
  const efectoDe = (carta, at) => EFECTOS[carta.id + '|' + at.n] || null;
  const moneda = e => e.rnd() < 0.5;

  function atacar(e, jug) {
    const j = e.turnoDe, P = e.J[j], R = e.J[1 - j]; const yo = j === 0;
    const a = tope(P.activo), at = a.ataques[jug.i], d = tope(R.activo), ef = efectoDe(a, at);
    const c = { e, P, R, nombre: a.nombre, base: parseInt(at.d, 10) || 0, propio: 0, paralizar: false, proteger: null, descartarRival: 0, nota: [],
      moneda: () => { const x = moneda(e); e.log.push(`Moneda: ¡${x ? 'cara' : 'cruz'}!`); return x; } };
    e.log.push(e.neutro ? `${a.nombre} de ${P.nombre} usó ${at.n}.` : `${yo ? 'Tu' : 'El'} ${a.nombre} usó ${at.n}.`);
    if (ef) ef.antes(c);
    let txt = '';
    if (c.base > 0) {
      const cal = calcularDano(a, d, { n: at.n, d: String(c.base) }); let dano = cal.dano; const pasos = cal.pasos.slice(1);
      const pr = R.activo.proteccion;
      if (pr && pr.turno === e.turnoN) {
        if (pr.todo) { dano = 0; pasos.push('estaba protegido → 0'); }
        else if (pr.menos) { dano = Math.max(0, dano - pr.menos); pasos.push(`estaba en guardia: recibe ${pr.menos} menos → ${dano}`); }
      }
      R.activo.dano += dano;
      txt = `Hizo ${dano} de daño${pasos.length ? ' (' + pasos.join(', ') + ')' : ''}. ${d.nombre} tiene ${Math.max(0, psRestantes(R.activo))} PS.`;
    }
    c.nota.forEach(n => e.log.push(n));
    if (txt) e.log.push(txt);
    if (c.paralizar && psRestantes(R.activo) > 0) { R.activo.paralizado = e.turnoN; e.log.push(`¡${d.nombre} quedó Paralizado! No puede atacar ni retirarse en su próximo turno.`); }
    if (c.proteger) P.activo.proteccion = Object.assign({ turno: e.turnoN + 1 }, c.proteger);
    if (c.descartarRival) { const q = R.mazo.splice(0, c.descartarRival); R.descarte.push(...q); e.log.push(q.length ? `${quien(e, 1 - j, 'Descartaste', 'El rival descartó')} ${q.map(x => x.carta.nombreEs || x.carta.nombre).join(', ')} de arriba del mazo.` : 'El mazo del rival ya estaba vacío.'); }
    if (c.propio) { P.activo.dano += c.propio; e.log.push(`¡Cruz! ${a.nombre} también se hizo ${c.propio} de daño. Le quedan ${Math.max(0, psRestantes(P.activo))} PS.`); }
    // Fuera de combate: primero el Pokémon del rival, después el propio (si se lastimó a sí mismo).
    if (psRestantes(R.activo) <= 0) { if (fueraDeCombate(e, 1 - j)) return e; }
    if (psRestantes(P.activo) <= 0) {
      if (fueraDeCombate(e, j)) return e;
      e.esperaPromocion = j; e.trasPromocion = () => terminarTurno(e); return e;
    }
    return terminarTurno(e);
  }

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
      if (P.activo.paralizado != null) no.push({ texto: `${a.nombre} está Paralizado: no puede retirarse en este turno.` });
      else if (!P.banca.length) no.push({ texto: 'Para retirarte necesitás un Pokémon en la Banca.' });
      else if (e.retiro) no.push({ texto: 'Ya te retiraste en este turno.' });
      else if (P.activo.energias.length < costoR) no.push({ texto: `Retirar a ${a.nombre} cuesta ${costoR} Energía${costoR > 1 ? 's' : ''} y tiene ${P.activo.energias.length}.` });
      else P.banca.forEach((b, i) => si.push({ tipo: 'retirar', i, texto: `Retirar a ${a.nombre} y poner a ${tope(b).nombre}${costoR ? ` (descartás ${costoR} Energía${costoR > 1 ? 's' : ''})` : ' (no cuesta Energías)'}` }));
      a.ataques.forEach((at, i) => {
        if (e.turnoN === 1) { no.push({ texto: `${at.n}: el que empieza no puede atacar en su primer turno.` }); return; }
        if (P.activo.paralizado != null) { no.push({ texto: `${at.n}: ${a.nombre} está Paralizado y no puede atacar en este turno.` }); return; }
        if (!alcanza(at.coste, P.activo.energias)) { const f = faltan(at.coste, P.activo.energias); no.push({ texto: `${at.n}: le falta${f.length > 1 ? 'n' : ''} ${f.length} Energía${f.length > 1 ? 's' : ''}.` }); return; }
        const R = e.J[1 - j].activo; const c = calcularDano(a, tope(R), at);
        const ef = efectoDe(a, at);
        if (ef) { const conD = parseInt(at.d, 10) > 0 && !/×/.test(at.d); si.push({ tipo: 'atacar', i, texto: `Atacar con ${at.n}: ${conD ? c.dano + ' de daño, ' : ''}${ef.boton}`, dano: conD ? c.dano : 0, estimado: (conD ? c.dano : 0) + ef.estimado, efecto: ef.es }); return; }
        si.push({ tipo: 'atacar', i, texto: `Atacar con ${at.n}: ${c.dano} de daño${c.debil ? ' (¡debilidad!)' : ''}${c.resiste ? ' (resiste)' : ''}`, dano: c.dano, estimado: c.dano });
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
      case 'banca': { const c = sacar(jug.uid); P.banca.push(enJuego(c, e.turnoN)); e.log.push(`${quien(e, j, 'Pusiste', 'El rival puso')} a ${c.carta.nombre} en la Banca.`); break; }
      case 'evolucionar': { const c = sacar(jug.uid); const p = enMesa[jug.destino]; const antes = tope(p).nombre; p.pila.push(c); p.evoluciono = e.turnoN; if (p.paralizado != null) e.log.push(`Al evolucionar, ${c.carta.nombre} ya no está Paralizado.`); p.paralizado = null; p.proteccion = null; e.log.push(`¡${antes} evolucionó en ${c.carta.nombre}!`); break; }
      case 'energia': { const c = sacar(jug.uid); enMesa[jug.destino].energias.push(c); e.energiaUsada = true; e.log.push(`${quien(e, j, 'Uniste', 'El rival unió')} ${c.carta.nombreEs || c.carta.nombre} a ${tope(enMesa[jug.destino]).nombre}.`); break; }
      case 'retirar': {
        const costo = tope(P.activo).ret || 0; P.descarte.push(...P.activo.energias.splice(0, costo));
        const b = P.banca.splice(jug.i, 1)[0]; P.activo.proteccion = null; P.banca.push(P.activo); P.activo = b; e.retiro = true;
        e.log.push(`${quien(e, j, 'Retiraste a tu Pokémon', 'El rival retiró a su Pokémon')}: ahora el Activo es ${tope(P.activo).nombre}.`); break;
      }
      case 'promover': { P.activo = P.banca.splice(jug.i, 1)[0]; e.esperaPromocion = null; e.log.push(`${quien(e, j, 'Pasaste', 'El rival pasó')} a ${tope(P.activo).nombre} al Puesto Activo.`); if (e.trasPromocion) { const f = e.trasPromocion; e.trasPromocion = null; f(); } return e; }
      case 'atacar': return atacar(e, jug);
      case 'pasar': return terminarTurno(e);
    }
    return e;
  }
  function fueraDeCombate(e, k) {
    const D = e.J[k], A = e.J[1 - k];
    const nombre = tope(D.activo).nombre;
    D.descarte.push(...D.activo.pila, ...D.activo.energias); D.activo = null;
    const n = Math.min(1, A.premios.length); A.mano.push(...A.premios.splice(0, n));
    e.log.push(`${nombre} quedó fuera de combate. ${quien(e, 1 - k, 'Tomaste', 'El rival tomó')} ${n} carta de Premio (le quedan ${A.premios.length}).`);
    if (!A.premios.length) { fin(e, 1 - k, quien(e, 1 - k, 'Tomaste todas tus cartas de Premio.', 'El rival tomó todas sus cartas de Premio.')); return true; }
    if (!D.banca.length) { fin(e, 1 - k, quien(e, k, 'Te quedaste sin Pokémon en juego.', 'El rival se quedó sin Pokémon en juego.')); return true; }
    return false;
  }
  function terminarTurno(e) {
    const R = e.turnoDe === 0 ? 1 : 0; const A = e.J[e.turnoDe].activo;
    if (A && A.paralizado != null && A.paralizado < e.turnoN) { A.paralizado = null; e.log.push(`${tope(A).nombre} ya no está Paralizado.`); }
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
    const at = de('atacar').sort((a, b) => b.estimado - a.estimado)[0];
    if (at) return at;
    return de('pasar')[0];
  }
  function explicarPista(e, j) {
    if (!j) return '';
    const t = { banca: 'Poné Pokémon Básicos en la Banca: si tu Activo queda fuera de combate, vas a necesitar otro.', evolucionar: 'Evolucioná: el Pokémon se hace más fuerte y conserva sus Energías.', energia: 'Uní una Energía: así tus Pokémon pueden pagar sus ataques.', atacar: j.efecto ? `Atacá. Este ataque tiene un efecto: ${j.efecto} Atacar termina tu turno.` : 'Atacá con el ataque que más daño hace. Atacar termina tu turno.', pasar: 'Ya no queda nada útil para hacer: terminá el turno.', promover: 'Elegí qué Pokémon de la Banca pasa al Puesto Activo.', retirar: 'Retirate si tu Activo está muy lastimado.' }[j.tipo];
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
    agua: { nombre: 'Mazo Agua', texto: 'Squirtle, Wartortle, Poliwag, Poliwhirl, Shellder y Seel', receta: [['sv3pt5-7', 2], ['sv3pt5-8', 1], ['sv3pt5-60', 3], ['sv3pt5-61', 2], ['sv3pt5-90', 2], ['sv3pt5-86', 1], ['sve-3', 9]] },
    lucha: { nombre: 'Mazo Lucha', texto: 'Diglett, Dugtrio, Mankey, Cubone, Geodude y Machop', receta: [['sv3pt5-50', 3], ['sv3pt5-51', 2], ['sv3pt5-56', 2], ['sv3pt5-104', 1], ['sv3pt5-74', 2], ['sv3pt5-66', 1], ['sve-6', 9]] }
  };
  function receta(clave, porId) {
    return MAZOS[clave].receta.map(([id, n]) => {
      const c = Object.assign({}, porId[id]); if (!porId[id]) throw new Error('Falta la carta ' + id);
      if (ENERGIA_BASICA[id]) { c.energia = ENERGIA_BASICA[id][0]; c.nombreEs = ENERGIA_BASICA[id][1]; }
      c.ataques = (c.ataques || []).filter(a => !a.t || EFECTOS[id + '|' + a.n]); // sin efecto, o con efecto programado
      return [c, n];
    });
  }

  const api = { MAZOS, receta, crearPartida: (...a) => decorar(crearPartida(...a)), prepararColocar, prepararAuto, empezar, jugadas, aplicar, elegir, explicarPista, turnoRival,
    calcularDano, alcanza, faltan, tope, psRestantes, esBasico, BANCA_MAX, EFECTOS, efectoDe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Motor = api;
})(this);
