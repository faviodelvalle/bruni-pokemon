/* IQ Bruno Pokémon · Motor de preguntas, XP, niveles y medallas (sin interfaz).
   Funciones puras sobre un "estado" serializable en JSON. Se usa en el navegador (window.IQMotor)
   y en Node para las pruebas unitarias (module.exports). */
(function (root, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else root.IQMotor = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var VERSION_ESTADO = 1;
  var NIVELES = [
    { id: 'principiante', nombre: 'Principiante', xp: 0 },
    { id: 'explorador', nombre: 'Explorador', xp: 500 },
    { id: 'entrenador', nombre: 'Entrenador', xp: 1500 },
    { id: 'experto', nombre: 'Experto Pokémon', xp: 3000 },
    { id: 'maestro', nombre: 'Maestro Pokémon', xp: 5000 }
  ];
  var XP_DIF = { facil: 10, intermedio: 15, avanzado: 20 };
  var CARTAS = ['Colecciones de cartas', 'Años de lanzamiento', 'Expansiones'];
  /* Ruleta de Bruni: 6 casilleros que agrupan las categorías del banco. Se gana una estrella por casillero. */
  var RULETA = [
    { id: 'pokedex', nombre: 'Pokédex', categorias: ['Conocé los Pokémon', 'Datos curiosos Pokémon'] },
    { id: 'tipos', nombre: 'Tipos', categorias: ['Tipos y habilidades'] },
    { id: 'evoluciones', nombre: 'Evoluciones', categorias: ['Evoluciones'] },
    { id: 'mundo', nombre: 'Generaciones', categorias: ['Generaciones', 'Regiones'] },
    { id: 'cartas', nombre: 'Cartas', categorias: CARTAS },
    { id: 'historia', nombre: 'Historia', categorias: ['Historia Pokémon'] }
  ];
  function segmentoDe(categoria) {
    for (var i = 0; i < RULETA.length; i++) if (RULETA[i].categorias.indexOf(categoria) >= 0) return RULETA[i];
    return null;
  }

  function estadoInicial() {
    return {
      v: VERSION_ESTADO, alias: '', xp: 0, partidas: 0,
      preguntas: {},          // id -> {ok, fallos, aprendida, ultima}
      medallas: {},           // id -> fecha ISO
      ultimos: [],            // ids de las últimas preguntas aprendidas (más reciente primero)
      diaCompletado: null,    // fecha (AAAA-MM-DD) del último desafío del día terminado
      favoritos: [],          // números de Pokédex marcados en la enciclopedia
      mejorRacha: 0,          // mayor cantidad de respuestas correctas seguidas en una partida
      ruletas: 0,             // ruletas completas (6 estrellas)
      duelos: 0,              // duelos en familia terminados
      camino: {},             // camino de aprendizaje: etapa -> {mejor, aprobada (fecha)}
      tests: [],              // tests de conocimiento: {fecha, aciertos, total, temas:{id:[ok,total]}, ids}
      repasos: 0,             // preguntas falladas que el chico terminó de repasar (pasaron las 3 cajas)
      dias: { ultimo: null, seguidos: 0 },  // días seguidos jugando (racha diaria)
      config: { animaciones: true, sonidos: false, voz: true, texto: 'normal', tema: 'auto' }
    };
  }

  /* Migra o repara un estado leído del almacenamiento. Nunca lanza: si algo no cuadra, devuelve uno nuevo. */
  function normalizar(e) {
    var base = estadoInicial();
    if (!e || typeof e !== 'object' || e.v !== VERSION_ESTADO) return base;
    for (var k in base) if (!(k in e)) e[k] = base[k];
    for (var c in base.config) if (!(c in e.config)) e.config[c] = base.config[c];
    e.xp = Math.max(0, Number(e.xp) || 0);
    e.alias = limpiarAlias(e.alias);
    if (!e.dias || typeof e.dias !== 'object') e.dias = { ultimo: null, seguidos: 0 };
    e.mejorRacha = Math.max(0, Number(e.mejorRacha) || 0);
    e.ruletas = Math.max(0, Number(e.ruletas) || 0);
    e.repasos = Math.max(0, Number(e.repasos) || 0);
    if (!Array.isArray(e.tests)) e.tests = [];
    if (!e.camino || typeof e.camino !== 'object') e.camino = {};
    /* Estados anteriores al repaso: las falladas que todavía no salieron bien entran a la caja 0. */
    for (var id in e.preguntas) { var p = e.preguntas[id]; if (p && p.fallos > 0 && !p.aprendida && p.caja === undefined) { p.caja = 0; p.repasar = null; } }
    return e;
  }

  function limpiarAlias(a) {
    return String(a || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  }

  function nivelDe(xp) {
    var i = 0;
    for (var j = 0; j < NIVELES.length; j++) if (xp >= NIVELES[j].xp) i = j;
    var act = NIVELES[i], sig = NIVELES[i + 1] || null;
    var prog = sig ? (xp - act.xp) / (sig.xp - act.xp) : 1;
    return { indice: i, actual: act, siguiente: sig, progreso: Math.max(0, Math.min(1, prog)), faltan: sig ? sig.xp - xp : 0 };
  }

  /* Generador pseudoaleatorio con semilla (Park–Miller) para partidas reproducibles en pruebas. */
  function rng(semilla) {
    var s = (Math.abs(Math.floor(semilla)) % 2147483646) + 1;
    return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  }
  function mezclar(arr, r) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function filtrar(banco, o) {
    return banco.filter(function (q) {
      if (o.modo === 'multiple' && q.tipo !== 'multiple') return false;
      if (o.modo === 'silueta' && !(q.imagen && q.imagen.modo === 'silueta')) return false;
      if (o.sinImagenes && q.imagen) return false;
      if (o.modo === 'vf' && q.tipo !== 'vf') return false;
      if (o.categoria && q.categoria !== o.categoria) return false;
      if (o.categorias && o.categorias.indexOf(q.categoria) < 0) return false;
      if (o.excluir && o.excluir.indexOf(q.id) >= 0) return false;
      if (o.grupo === 'cartas' && CARTAS.indexOf(q.categoria) < 0) return false;
      /* Para los más chicos (6 y 7 años): solo fáciles y sin fechas ni colecciones de cartas. */
      if (o.chicos && (q.dificultad !== 'facil' || CARTAS.indexOf(q.categoria) >= 0)) return false;
      if (o.dificultad && o.dificultad !== 'mixta' && q.dificultad !== o.dificultad) return false;
      return true;
    });
  }

  /* Elige las preguntas de una partida, sin repetir ninguna dentro de ella.
     Prioridad: hasta un 30 % de preguntas falladas antes (repaso), luego nuevas y por último ya aprendidas. */
  function seleccionar(banco, opciones, estado, r) {
    r = r || Math.random;
    var o = opciones || {}, n = o.n || 10;
    if (o.ids) {
      var porId = {}; banco.forEach(function (q) { porId[q.id] = q; });
      return o.ids.map(function (id) { return porId[id]; }).filter(Boolean);
    }
    var lista = filtrar(banco, o);
    var info = (estado && estado.preguntas) || {};
    var repaso = [], nuevas = [], vistas = [];
    lista.forEach(function (q) {
      var p = info[q.id];
      if (!p) nuevas.push(q);
      else if (p.fallos > 0 && !p.aprendida) repaso.push(q);
      else vistas.push(q);
    });
    var cupoRepaso = Math.max(1, Math.floor(n * 0.3));
    var elegidas = mezclar(repaso, r).slice(0, cupoRepaso);
    var resto = mezclar(nuevas, r).concat(mezclar(repaso, r).slice(cupoRepaso), mezclar(vistas, r));
    for (var i = 0; i < resto.length && elegidas.length < n; i++) elegidas.push(resto[i]);
    return mezclar(elegidas, r);
  }

  /* Registra una respuesta. Solo da XP la primera vez que una pregunta se responde bien,
     así repetir la misma pregunta no acumula experiencia sin aprendizaje. */
  /* Repaso de Bruni (repetición espaciada simple, tipo cajas de Leitner):
     fallar una pregunta la pone en la caja 0 (para repasar hoy). Acertarla cuando le toca la pasa a la caja
     siguiente y la vuelve a traer en 1, 3 y 7 días. Al acertarla en la última caja, queda repasada. */
  var REPASO_DIAS = [1, 3, 7];
  function sumarDias(fecha, n) { return new Date(Date.parse(fecha + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function leTocaRepaso(p, fecha) { return p && p.caja !== undefined && (!p.repasar || p.repasar <= fecha); }
  function actualizarRepaso(estado, p, ok, fecha) {
    if (!ok) { p.caja = 0; p.repasar = fecha; return 'fallada'; }
    if (!leTocaRepaso(p, fecha)) return null;
    if (p.caja >= REPASO_DIAS.length) { delete p.caja; delete p.repasar; estado.repasos = (estado.repasos || 0) + 1; return 'repasada'; }
    p.caja++; p.repasar = sumarDias(fecha, REPASO_DIAS[p.caja - 1]);
    return 'subio';
  }
  /* Preguntas que tocan hoy, primero las de cajas más bajas (las más recientes de fallar). */
  function repasoPendiente(estado, banco, fecha, max) {
    return banco.filter(function (q) { return leTocaRepaso(estado.preguntas[q.id], fecha); })
      .sort(function (a, b) { return estado.preguntas[a.id].caja - estado.preguntas[b.id].caja; })
      .slice(0, max || 10).map(function (q) { return q.id; });
  }
  /* Resumen para la pantalla: cuántas tocan hoy, cuántas esperan y la próxima fecha. */
  function resumenRepaso(estado, banco, fecha) {
    var hoyN = 0, esperan = 0, proxima = null, cajas = [0, 0, 0, 0];
    banco.forEach(function (q) {
      var p = estado.preguntas[q.id]; if (!p || p.caja === undefined) return;
      cajas[Math.min(p.caja, 3)]++;
      if (leTocaRepaso(p, fecha)) hoyN++; else { esperan++; if (!proxima || p.repasar < proxima) proxima = p.repasar; }
    });
    return { hoy: hoyN, esperan: esperan, proxima: proxima, cajas: cajas, repasadas: estado.repasos || 0 };
  }

  function responder(estado, q, indice, ahora, fechaLocal) {
    var ok = indice === q.correcta;
    var p = estado.preguntas[q.id] || (estado.preguntas[q.id] = { ok: 0, fallos: 0, aprendida: false, ultima: null });
    p.ultima = ahora || new Date().toISOString();
    var repaso = actualizarRepaso(estado, p, ok, fechaLocal || p.ultima.slice(0, 10));
    var xp = 0, primera = false;
    if (ok) {
      p.ok++;
      if (!p.aprendida) {
        p.aprendida = true; primera = true; xp = XP_DIF[q.dificultad] || 10;
        estado.xp += xp;
        estado.ultimos = [q.id].concat(estado.ultimos.filter(function (x) { return x !== q.id; })).slice(0, 12);
      }
    } else p.fallos++;
    return { correcta: ok, xp: xp, primeraVez: primera, repaso: repaso };
  }

  function contarAprendidas(estado, banco, pred) {
    var n = 0;
    banco.forEach(function (q) { var p = estado.preguntas[q.id]; if (p && p.aprendida && pred(q)) n++; });
    return n;
  }

  var MEDALLAS = [
    { id: 'primer-desafio', nombre: 'Primer desafío completado', meta: 1, pista: 'Terminá tu primera partida.',
      cuenta: function (e) { return e.partidas; } },
    { id: 'explorador-kanto', nombre: 'Explorador de Kanto', meta: 15, pista: 'Aprendé 15 datos sobre Pokémon de Kanto.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return (q.etiquetas || []).indexOf('kanto') >= 0; }); } },
    { id: 'maestro-evoluciones', nombre: 'Maestro de evoluciones', meta: 10, pista: 'Aprendé 10 datos de Evoluciones.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return q.categoria === 'Evoluciones'; }); } },
    { id: 'experto-cartas', nombre: 'Experto en cartas', meta: 5, pista: 'Aprendé 5 datos de Colecciones de cartas.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return q.categoria === 'Colecciones de cartas'; }); } },
    { id: 'historiador', nombre: 'Historiador de colecciones', meta: 10, pista: 'Aprendé 10 datos de años de lanzamiento y expansiones.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return q.categoria === 'Años de lanzamiento' || q.categoria === 'Expansiones'; }); } },
    { id: 'maestro-tipos', nombre: 'Maestro de tipos', meta: 20, pista: 'Aprendé 20 datos de Tipos y habilidades.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return q.categoria === 'Tipos y habilidades'; }); } },
    { id: 'experto-generaciones', nombre: 'Experto en generaciones', meta: 10, pista: 'Aprendé 10 datos de Generaciones.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return q.categoria === 'Generaciones'; }); } },
    { id: 'historiador-pokemon', nombre: 'Historiador Pokémon', meta: 10, pista: 'Aprendé 10 datos de Historia Pokémon.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return q.categoria === 'Historia Pokémon'; }); } },
    { id: 'ruleta-completa', nombre: 'Ruleta completa', meta: 1, pista: 'Ganá las 6 estrellas de la Ruleta de Bruni.',
      cuenta: function (e) { return e.ruletas || 0; } },
    { id: 'racha-5', nombre: 'Racha de 5', meta: 5, pista: 'Respondé bien 5 preguntas seguidas en una partida.',
      cuenta: function (e) { return e.mejorRacha || 0; } },
    { id: 'constancia', nombre: 'Tres días seguidos', meta: 3, pista: 'Jugá al menos una partida 3 días seguidos.',
      cuenta: function (e) { return (e.dias && e.dias.seguidos) || 0; } },
    { id: 'ojo-entrenador', nombre: 'Ojo de entrenador', meta: 10, pista: 'Adiviná 10 Pokémon por su silueta.',
      cuenta: function (e, b) { return contarAprendidas(e, b, function (q) { return !!q.imagen && q.imagen.modo === 'silueta'; }); } },
    { id: 'duelo-familia', nombre: 'Duelo en familia', meta: 1, pista: 'Jugá un duelo completo con otra persona.',
      cuenta: function (e) { return e.duelos || 0; } },
    { id: 'camino-completo', nombre: 'Camino completo', meta: 8, pista: 'Superá las 8 etapas del camino de aprendizaje.',
      cuenta: function (e) { var c = e.camino || {}; return Object.keys(c).filter(function (k) { return c[k] && c[k].aprobada; }).length; } },
    { id: 'me-supere', nombre: 'Me superé', meta: 1, pista: 'Repetí el test de conocimiento y sacá más que la primera vez.',
      cuenta: function (e) { var t = e.tests || []; return t.length >= 2 && t[t.length - 1].aciertos > t[0].aciertos ? 1 : 0; } },
    { id: 'memoria-bruni', nombre: 'Memoria de Bruni', meta: 5, pista: 'Terminá de repasar 5 preguntas que habías fallado.',
      cuenta: function (e) { return e.repasos || 0; } },
    { id: 'maestro-pokemon', nombre: 'Maestro Pokémon', meta: 5000, pista: 'Llegá a 5.000 XP.',
      cuenta: function (e) { return e.xp; } }
  ];

  /* Revisa todas las medallas y devuelve las recién ganadas. */
  function revisarMedallas(estado, banco, ahora) {
    var nuevas = [];
    MEDALLAS.forEach(function (m) {
      if (!estado.medallas[m.id] && m.cuenta(estado, banco) >= m.meta) {
        estado.medallas[m.id] = ahora || new Date().toISOString(); nuevas.push(m);
      }
    });
    return nuevas;
  }
  function progresoMedallas(estado, banco) {
    return MEDALLAS.map(function (m) {
      var c = Math.min(m.cuenta(estado, banco), m.meta);
      return { id: m.id, nombre: m.nombre, pista: m.pista, meta: m.meta, cuenta: c, ganada: !!estado.medallas[m.id], fecha: estado.medallas[m.id] || null };
    });
  }

  /* Días seguidos: si jugó ayer suma uno; si hoy ya contó, no cambia; si pasó más de un día, vuelve a 1. */
  function registrarDia(estado, fecha) {
    var d = estado.dias || (estado.dias = { ultimo: null, seguidos: 0 });
    if (d.ultimo === fecha) return d.seguidos;
    var ayer = new Date(Date.parse(fecha + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
    d.seguidos = d.ultimo === ayer ? d.seguidos + 1 : 1;
    d.ultimo = fecha;
    return d.seguidos;
  }

  /* Racha dentro de la partida: devuelve la racha nueva y guarda la mejor. */
  function sumarRacha(estado, rachaActual, correcta) {
    var r = correcta ? rachaActual + 1 : 0;
    if (r > (estado.mejorRacha || 0)) estado.mejorRacha = r;
    return r;
  }

  /* Ayuda de Bruni: elige dos opciones incorrectas para descartar (solo en preguntas de 4 opciones). */
  function descartarDos(q, r) {
    if (q.tipo !== 'multiple') return [];
    var mal = [];
    for (var i = 0; i < q.opciones.length; i++) if (i !== q.correcta) mal.push(i);
    return mezclar(mal, r || Math.random).slice(0, 2).sort();
  }

  /* Duelo en familia: dos jugadores se turnan en el mismo dispositivo. No suma XP al perfil (cada respuesta es de un jugador distinto). */
  function nuevoDuelo(banco, nombres, opciones, r) {
    var o = opciones || {}, n = Math.max(1, o.porJugador || 5);
    var lista = mezclar(filtrar(banco, o), r || Math.random).slice(0, n * 2);
    return { jugadores: [0, 1].map(function (j) { return { nombre: limpiarAlias(nombres[j]) || ('Jugador ' + (j + 1)), puntos: 0, racha: 0 }; }),
             preguntas: lista, i: 0, respuestas: [], opciones: o };
  }
  function turnoDuelo(d) { return d.i % 2; }
  function responderDuelo(d, indice) {
    var q = d.preguntas[d.i], j = turnoDuelo(d), ok = indice === q.correcta, jug = d.jugadores[j];
    if (ok) { jug.puntos++; jug.racha++; } else jug.racha = 0;
    d.respuestas.push({ id: q.id, jugador: j, elegida: indice, correcta: ok });
    d.i++;
    return { correcta: ok, jugador: j, terminado: d.i >= d.preguntas.length };
  }
  function ganadorDuelo(d) {
    var a = d.jugadores[0].puntos, b = d.jugadores[1].puntos;
    return a === b ? -1 : (a > b ? 0 : 1);
  }

  /* Camino de aprendizaje desde cero: 8 etapas en orden. Cada etapa toma 5 preguntas fáciles ya verificadas del banco
     (repartidas entre sus subtemas); sus explicaciones son las fichas y las mismas preguntas forman el mini desafío.
     Con 4 de 5 se aprueba la etapa y se desbloquea la siguiente. */
  var CAMINO = [
    { id: 'origen', nombre: '¿Qué es Pokémon?', temas: [['Historia Pokémon', 'Cómo nació Pokémon'], ['Historia Pokémon', 'Primeros juegos']] },
    { id: 'pokedex', nombre: 'La Pokédex', temas: [['Conocé los Pokémon', 'Pokédex Nacional'], ['Conocé los Pokémon', 'Clasificación']] },
    { id: 'tipos', nombre: 'Los tipos', temas: [['Tipos y habilidades', 'Tipo del Pokémon'], ['Tipos y habilidades', 'Pokémon iniciales']] },
    { id: 'fuerzas', nombre: 'Fortalezas y debilidades', temas: [['Tipos y habilidades', 'Fortalezas y debilidades'], ['Tipos y habilidades', 'Inmunidades']] },
    { id: 'evoluciones', nombre: 'Evoluciones', temas: [['Evoluciones', '¿En qué evoluciona?'], ['Evoluciones', 'Pokémon bebé'], ['Evoluciones', 'Evoluciones de Eevee']] },
    { id: 'mundo', nombre: 'Generaciones y regiones', temas: [['Generaciones', 'Debut'], ['Generaciones', 'Números'], ['Regiones', 'Región principal']] },
    { id: 'curiosos', nombre: 'Dónde viven y datos curiosos', temas: [['Datos curiosos Pokémon', 'Hábitat'], ['Datos curiosos Pokémon', 'Comparaciones'], ['Datos curiosos Pokémon', 'Clasificaciones especiales']] },
    { id: 'historia', nombre: 'Videojuegos y cartas', temas: [['Historia Pokémon', 'Videojuegos'], ['Colecciones de cartas', 'Colecciones especiales'], ['Colecciones de cartas', 'Historia']] }
  ];
  var CAMINO_N = 5, CAMINO_APRUEBA = 4;
  function etapaPreguntas(banco, etapa) {
    var grupos = etapa.temas.map(function (t) {
      var pool = banco.filter(function (q) { return !q.imagen && q.categoria === t[0] && q.subcategoria === t[1]; });
      var orden = { facil: 0, intermedio: 1, avanzado: 2 };
      return pool.sort(function (a, b) { return (orden[a.dificultad] - orden[b.dificultad]) || (a.id < b.id ? -1 : 1); });
    });
    var res = [], vistos = {};
    for (var k = 0; res.length < CAMINO_N && k < 80; k++) grupos.forEach(function (g) {
      var q = g[k]; if (!q || res.length >= CAMINO_N) return;
      var clave = textoFicha(q).slice(0, 50);  // dos preguntas con el mismo dato darían dos fichas iguales
      if (vistos[clave]) return; vistos[clave] = 1; res.push(q);
    });
    return res;
  }
  /* Texto de la ficha: la explicación sin el «La respuesta es …» del principio (en la ficha no hay pregunta). */
  function textoFicha(q) { return String(q.explicacion).replace(/^La respuesta es «[^»]*»\. /, '').replace(/^(Sí|No)\. /, ''); }
  function estadoCamino(estado) {
    var c = estado.camino || {}, abierta = true;
    return CAMINO.map(function (et, i) {
      var r = c[et.id] || {}, st = r.aprobada ? 'hecha' : (abierta ? 'actual' : 'bloqueada');
      if (!r.aprobada) abierta = false;
      return { indice: i, id: et.id, nombre: et.nombre, estado: st, mejor: r.mejor || 0 };
    });
  }
  function registrarEtapa(estado, id, aciertos, fecha) {
    var c = estado.camino || (estado.camino = {}), r = c[id] || (c[id] = { mejor: 0, aprobada: null });
    r.mejor = Math.max(r.mejor, aciertos);
    var aprobo = aciertos >= CAMINO_APRUEBA;
    if (aprobo && !r.aprobada) r.aprobada = fecha;
    return aprobo;
  }

  /* Test de conocimiento: 12 preguntas, 2 por cada tema de la ruleta (una fácil y una intermedia),
     sin imágenes (funciona sin conexión). Cada test usa preguntas distintas de los anteriores mientras se pueda,
     así se mide lo que el chico sabe y no lo que memorizó del test. No suma XP ni cambia el repaso. */
  var TEST_DIFS = ['facil', 'intermedio'];
  function nuevoTest(banco, estado, r) {
    r = r || Math.random;
    var usadas = {};
    (estado.tests || []).forEach(function (t) { (t.ids || []).forEach(function (id) { usadas[id] = 1; }); });
    var preguntas = [];
    RULETA.forEach(function (seg) {
      TEST_DIFS.forEach(function (dif) {
        var pool = banco.filter(function (q) { return !q.imagen && q.dificultad === dif && seg.categorias.indexOf(q.categoria) >= 0 && preguntas.indexOf(q) < 0; });
        if (!pool.length) pool = banco.filter(function (q) { return !q.imagen && seg.categorias.indexOf(q.categoria) >= 0 && preguntas.indexOf(q) < 0; });
        var nuevas = pool.filter(function (q) { return !usadas[q.id]; });
        var q = mezclar(nuevas.length ? nuevas : pool, r)[0];
        if (q) preguntas.push({ q: q, tema: seg.id });
      });
    });
    return { preguntas: mezclar(preguntas, r), i: 0, elegidas: [] };
  }
  function terminarTest(estado, test, fecha) {
    var temas = {}, aciertos = 0;
    RULETA.forEach(function (seg) { temas[seg.id] = [0, 0]; });
    test.preguntas.forEach(function (p, i) {
      var ok = test.elegidas[i] === p.q.correcta;
      temas[p.tema][1]++; if (ok) { temas[p.tema][0]++; aciertos++; }
    });
    var res = { fecha: fecha, aciertos: aciertos, total: test.preguntas.length, temas: temas, ids: test.preguntas.map(function (p) { return p.q.id; }) };
    estado.tests = (estado.tests || []).concat([res]).slice(-30);
    return res;
  }
  /* Evolución: primer test, último y diferencia, total y por tema. */
  function evolucionTests(estado) {
    var t = estado.tests || [];
    if (!t.length) return null;
    var a = t[0], b = t[t.length - 1], temas = {};
    RULETA.forEach(function (seg) { temas[seg.id] = { primero: (a.temas[seg.id] || [0, 0])[0], ultimo: (b.temas[seg.id] || [0, 0])[0], total: (b.temas[seg.id] || [0, 2])[1] }; });
    return { cantidad: t.length, primero: a, ultimo: b, mejora: b.aciertos - a.aciertos, temas: temas };
  }

  function terminarPartida(estado, banco, ahora, esDelDia, fechaLocal) {
    estado.partidas++;
    registrarDia(estado, fechaLocal || (ahora || new Date().toISOString()).slice(0, 10));
    if (esDelDia) estado.diaCompletado = (ahora || new Date().toISOString()).slice(0, 10);
    return revisarMedallas(estado, banco, ahora);
  }

  /* Por categoría: cuántas preguntas hay, cuántas aprendió y si conviene practicar. */
  function estadisticas(estado, banco) {
    var cats = {};
    banco.forEach(function (q) {
      var c = cats[q.categoria] || (cats[q.categoria] = { categoria: q.categoria, total: 0, aprendidas: 0, fallos: 0, aciertos: 0, vistas: 0 });
      c.total++;
      var p = estado.preguntas[q.id];
      if (p) { c.vistas++; c.fallos += p.fallos; c.aciertos += p.ok; if (p.aprendida) c.aprendidas++; }
    });
    return Object.keys(cats).map(function (k) {
      var c = cats[k], intentos = c.aciertos + c.fallos;
      c.precision = intentos ? c.aciertos / intentos : null;
      c.estado = !c.vistas ? 'nueva' : (c.aprendidas / c.total >= 0.8 && c.precision >= 0.75 ? 'dominada' : (c.precision !== null && c.precision < 0.6 ? 'practicar' : 'en-curso'));
      return c;
    });
  }

  /* Desafío opcional del día: 5 preguntas fijas para cada fecha. */
  function desafioDelDia(banco, fecha) {
    var h = 0, s = String(fecha);
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647;
    return mezclar(banco, rng(h + 7)).slice(0, 5).map(function (q) { return q.id; });
  }

  /* Validación del banco: estructura, respuestas en rango, fuentes y duplicados. */
  function validarBanco(banco) {
    var errores = [], ids = {}, textos = {};
    banco.forEach(function (q) {
      var t = q.id || '(sin id)';
      if (!q.id || ids[q.id]) errores.push(t + ': id vacío o repetido'); ids[q.id] = 1;
      ['categoria', 'subcategoria', 'dificultad', 'edad', 'idioma', 'enunciado', 'explicacion', 'fechaVerificacion', 'estado'].forEach(function (k) {
        if (!q[k]) errores.push(t + ': falta ' + k);
      });
      if (!XP_DIF[q.dificultad]) errores.push(t + ': dificultad inválida');
      var nOp = q.tipo === 'vf' ? 2 : 4;
      if (!Array.isArray(q.opciones) || q.opciones.length !== nOp) errores.push(t + ': debe tener ' + nOp + ' opciones');
      else if (new Set(q.opciones).size !== q.opciones.length) errores.push(t + ': opciones repetidas');
      if (!(q.correcta >= 0 && q.correcta < (q.opciones || []).length)) errores.push(t + ': respuesta correcta fuera de rango');
      if (!q.fuente || !/^https:\/\//.test(q.fuente.url || '')) errores.push(t + ': fuente sin URL https');
      var clave = (q.enunciado + '|' + (q.opciones || []).slice().sort().join('|')).toLowerCase();
      if (textos[clave]) errores.push(t + ': duplicada de ' + textos[clave]); textos[clave] = t;
    });
    return errores;
  }

  /* Diploma: resumen imprimible de lo aprendido. Solo usa el apodo (nunca otros datos personales). */
  function diploma(estado, banco, fecha) {
    var nv = nivelDe(estado.xp);
    var aprendidas = banco.filter(function (q) { var p = estado.preguntas[q.id]; return p && p.aprendida; }).length;
    var medallas = progresoMedallas(estado, banco).filter(function (m) { return m.ganada; }).map(function (m) { return m.nombre; });
    var dominadas = estadisticas(estado, banco).filter(function (c) { return c.estado === 'dominada'; }).map(function (c) { return c.categoria; });
    return { apodo: limpiarAlias(estado.alias), nivel: nv.actual.nombre, indice: nv.indice, siguiente: nv.siguiente ? nv.siguiente.nombre : null,
      xp: estado.xp, aprendidas: aprendidas, total: banco.length, partidas: estado.partidas, mejorRacha: estado.mejorRacha || 0,
      medallas: medallas, totalMedallas: MEDALLAS.length, dominadas: dominadas, fecha: fecha };
  }

  return {
    NIVELES: NIVELES, XP_DIF: XP_DIF, MEDALLAS: MEDALLAS, RULETA: RULETA, segmentoDe: segmentoDe, registrarDia: registrarDia,
    sumarRacha: sumarRacha, descartarDos: descartarDos, nuevoDuelo: nuevoDuelo, turnoDuelo: turnoDuelo, responderDuelo: responderDuelo, ganadorDuelo: ganadorDuelo, estadoInicial: estadoInicial, normalizar: normalizar,
    limpiarAlias: limpiarAlias, nivelDe: nivelDe, rng: rng, mezclar: mezclar, filtrar: filtrar, seleccionar: seleccionar,
    responder: responder, revisarMedallas: revisarMedallas, progresoMedallas: progresoMedallas,
    terminarPartida: terminarPartida, estadisticas: estadisticas, diploma: diploma, nuevoTest: nuevoTest, CAMINO: CAMINO, CAMINO_APRUEBA: CAMINO_APRUEBA, etapaPreguntas: etapaPreguntas, textoFicha: textoFicha, estadoCamino: estadoCamino, registrarEtapa: registrarEtapa, terminarTest: terminarTest, evolucionTests: evolucionTests, REPASO_DIAS: REPASO_DIAS, repasoPendiente: repasoPendiente, resumenRepaso: resumenRepaso, desafioDelDia: desafioDelDia, validarBanco: validarBanco
  };
});
