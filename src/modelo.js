/* BRUNI Pokémon · modelo de datos (sin interfaz, probado en Node).
   Relaciona especies, expansiones, cartas y la colección personal.
   Nada de este archivo inventa datos: solo ordena, cuenta y traduce etiquetas. */
(function (raiz) {
  'use strict';

  // Rarezas: la etiqueta oficial (en inglés) se conserva; se agrega nombre en español y qué clase de dato es.
  // Nombres en español según WikiDex «Rareza» (19/12/2026) y los comunicados es-MX citados en la tanda 03.
  // clase: rareza (oficial), mecanica (tipo de carta con reglas propias), acabado, promo
  const RAREZAS = {
    'Common': ['Común', 'rareza', 1], 'Uncommon': ['Infrecuente', 'rareza', 2], 'Rare': ['Rara', 'rareza', 3],
    'Rare Holo': ['Rara holográfica', 'rareza', 4], 'Double Rare': ['Rara Doble', 'rareza', 5],
    'Ultra Rare': ['Rara Ultra', 'rareza', 6], 'Rare Ultra': ['Rara Ultra', 'rareza', 6],
    'Illustration Rare': ['Rara Ilustración', 'rareza', 6], 'Special Illustration Rare': ['Rara Ilustración Especial', 'rareza', 7],
    'Hyper Rare': ['Rara Híper', 'rareza', 8], 'Rare Secret': ['Rara secreta', 'rareza', 8], 'Rare Rainbow': ['Rara arcoíris', 'rareza', 8],
    'Mega Hyper Rare': ['Rara Híper Mega', 'rareza', 8], 'Shiny Rare': ['Rara variocolor', 'rareza', 6], 'Shiny Ultra Rare': ['Ultra rara variocolor', 'rareza', 7],
    'Rare Shiny': ['Rara variocolor', 'rareza', 6], 'Rare Shiny GX': ['Rara variocolor GX', 'mecanica', 7], 'Rare Shining': ['Shining (brillante)', 'rareza', 6],
    'Rare Holo Star': ['Estrella dorada (Gold Star)', 'rareza', 7], 'Promo': ['Promocional', 'promo', 0],
    'Rare Holo EX': ['Pokémon-EX / ex', 'mecanica', 5], 'Rare Holo ex': ['Pokémon ex', 'mecanica', 5], 'Rare Holo GX': ['Pokémon-GX', 'mecanica', 5],
    'Rare Holo V': ['Pokémon V', 'mecanica', 5], 'Holo Rare V': ['Pokémon V', 'mecanica', 5], 'Rare Holo VMAX': ['Pokémon VMAX', 'mecanica', 6],
    'Holo Rare VMAX': ['Pokémon VMAX', 'mecanica', 6], 'Rare Holo VSTAR': ['Pokémon VSTAR', 'mecanica', 6], 'Holo Rare VSTAR': ['Pokémon VSTAR', 'mecanica', 6],
    'Rare Holo LV.X': ['Pokémon LV.X', 'mecanica', 6], 'Rare BREAK': ['Pokémon BREAK', 'mecanica', 6], 'Rare Prime': ['Pokémon Prime', 'mecanica', 5],
    'LEGEND': ['Pokémon LEYENDA', 'mecanica', 6], 'Rare Prism Star': ['Estrella prisma', 'mecanica', 6], 'Rare ACE': ['AS TÁCTICO', 'mecanica', 5],
    'ACE SPEC Rare': ['AS TÁCTICO', 'mecanica', 5], 'Radiant Rare': ['Radiante', 'mecanica', 6], 'Amazing Rare': ['Asombrosa', 'rareza', 6],
    'Trainer Gallery Rare Holo': ['Galería de Entrenadores', 'rareza', 5], 'Classic Collection': ['Colección clásica', 'rareza', 5],
    'Pikachu Rare': ['Rara Pikachu', 'rareza', 5], 'MEGA_ATTACK_RARE': ['Rara Ataque Mega', 'rareza', 6],
    'Black White Rare': ['Rara Negro Blanco', 'rareza', 7], 'Futuristic Rare': ['Rara Futurista', 'rareza', 6]
  };
  const CLASE_RAREZA = { rareza: 'Rareza oficial', mecanica: 'Tipo de carta con reglas propias', promo: 'Carta promocional' };

  // Tipos de energía del TCG (no son los 18 tipos de los videojuegos).
  const ENERGIAS = {
    Grass: 'Planta', Fire: 'Fuego', Water: 'Agua', Lightning: 'Rayo', Psychic: 'Psíquico', Fighting: 'Lucha',
    Darkness: 'Oscuridad', Metal: 'Metálico', Fairy: 'Hada', Dragon: 'Dragón', Colorless: 'Incoloro'
  };
  const SUPERTIPO = { P: 'Pokémon', E: 'Entrenador', N: 'Energía' };
  // Subtipos impresos en la carta, con el nombre que usan las cartas en español. Las mecánicas (ex, GX, V, VMAX, TAG TEAM…) quedan como están.
  const SUBTIPOS = { Basic: 'Básico', 'Stage 1': 'Fase 1', 'Stage 2': 'Fase 2', Supporter: 'Partidario', Item: 'Objeto', 'Pokémon Tool': 'Herramienta Pokémon',
    Stadium: 'Estadio', Special: 'Especial', 'Technical Machine': 'Máquina Técnica', 'Ultra Beast': 'Ultraente', Radiant: 'Radiante', Baby: 'Bebé' };

  function rareza(r) {
    if (!r) return { es: 'Sin rareza registrada', clase: 'rareza', claseTexto: 'Sin dato en la fuente', nivel: 0, oficial: '' };
    const x = RAREZAS[r];
    if (!x) return { es: r, clase: 'rareza', claseTexto: CLASE_RAREZA.rareza, nivel: 3, oficial: r };
    return { es: x[0], clase: x[1], claseTexto: CLASE_RAREZA[x[1]], nivel: x[2], oficial: r };
  }

  function numeroCarta(num) { const m = /^(\d+)/.exec(num); return m ? +m[1] : null; }

  // Debilidades y resistencias de las especies según los videojuegos (matriz 18×18 de PokéAPI, factor en %).
  function defensaJuego(tiposEspecie, matriz) {
    const out = [];
    for (let a = 1; a <= 18; a++) {
      let f = 1;
      for (const t of tiposEspecie) f *= matriz[a - 1][t - 1] / 100;
      if (f !== 1) out.push({ tipo: a, factor: f });
    }
    return {
      debil: out.filter(x => x.factor > 1).sort((a, b) => b.factor - a.factor),
      resiste: out.filter(x => x.factor > 0 && x.factor < 1).sort((a, b) => a.factor - b.factor),
      inmune: out.filter(x => x.factor === 0)
    };
  }
  function ataqueJuego(tipo, matriz) {
    const fila = matriz[tipo - 1];
    return {
      fuerte: fila.map((f, i) => ({ tipo: i + 1, f })).filter(x => x.f > 100).map(x => x.tipo),
      flojo: fila.map((f, i) => ({ tipo: i + 1, f })).filter(x => x.f > 0 && x.f < 100).map(x => x.tipo),
      nada: fila.map((f, i) => ({ tipo: i + 1, f })).filter(x => x.f === 0).map(x => x.tipo)
    };
  }

  // Cadena evolutiva completa como lista de etapas (cada etapa, lista de especies).
  function cadenaEvolutiva(especie, especies) {
    const miembros = especies.filter(e => e.cadena === especie.cadena);
    const etapas = [];
    let actual = miembros.filter(e => !e.de || !miembros.some(m => m.n === e.de));
    const vistos = new Set();
    while (actual.length) {
      etapas.push(actual);
      actual.forEach(e => vistos.add(e.n));
      actual = miembros.filter(e => !vistos.has(e.n) && actual.some(a => a.n === e.de));
    }
    return etapas;
  }

  // Cartas de una especie, en orden cronológico de la expansión y luego por número.
  function cartasDeEspecie(n, indice, expPorId) {
    const lista = (indice[String(n)] || []).map(([set, num, nombre, rar, id]) => ({ set, num, nombre, rar, id: id || set + '-' + num, exp: expPorId[set] }));
    return lista.filter(c => c.exp).sort((a, b) => a.exp.fecha.localeCompare(b.exp.fecha) || a.exp.id.localeCompare(b.exp.id) || (numeroCarta(a.num) || 0) - (numeroCarta(b.num) || 0));
  }

  // Agrupar expansiones por serie, series en orden cronológico de su primera expansión.
  function porSerie(expansiones) {
    const m = new Map();
    for (const e of [...expansiones].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
      if (!m.has(e.serie)) m.set(e.serie, { serie: e.serie, orden: e.ordenSerie, desde: e.fecha.slice(0, 4), hasta: e.fecha.slice(0, 4), lista: [] });
      const g = m.get(e.serie); g.lista.push(e); g.hasta = e.fecha.slice(0, 4);
    }
    return [...m.values()].sort((a, b) => (a.orden >= 50) - (b.orden >= 50) || a.orden - b.orden);
  }

  // ---------- Catálogo de colecciones ----------
  const ACABADOS = { n: 'Normal', r: 'Reverse holo', h: 'Holográfica', 1: '1.ª edición', w: 'Promoción «W»' };
  // Expansiones agrupadas por año y, dentro del año, por fecha de salida. Las subcolecciones van junto a su expansión.
  function porAnio(expansiones, descendente) {
    const m = new Map();
    for (const e of expansiones) { const a = e.fecha.slice(0, 4); if (!m.has(a)) m.set(a, []); m.get(a).push(e); }
    const g = [...m].map(([anio, lista]) => ({ anio, lista })).sort((a, b) => a.anio.localeCompare(b.anio));
    if (!descendente) return g;
    return g.reverse().map(x => {
      const fam = []; x.lista.forEach(e => { if (e.padre && fam.length && fam[fam.length - 1][0].id === e.padre) fam[fam.length - 1].push(e); else fam.push([e]); });
      return { anio: x.anio, lista: fam.reverse().flat() };
    });
  }
  function filtrarExpansiones(expansiones, { anio = '', serie = '', idioma = '', clase = '' } = {}) {
    return expansiones.filter(e => (!anio || e.fecha.startsWith(anio)) && (!serie || e.serie === serie) && (!clase || e.clase === clase) &&
      (!idioma || (idioma === 'es' ? !!e.latam : true)));
  }
  const NOMBRE_GRUPO = { '': 'Numeración base', sec: 'Cartas secretas', alt: 'Artes alternativos', ene: 'Energías sin numerar' };
  function grupoCarta(c) { return NOMBRE_GRUPO[c.g || ''] || c.g; }

  // Buscador: cada palabra tiene que coincidir con el nombre de la carta o del Pokémon, su número, o el nombre o el código de su colección.
  const sinCeros = s => s.replace(/^([a-z]*)0+(?=\d)/, '$1');
  const palabras = s => normalizar(s).replace(/[—–'’.:&()«»]/g, ' ').split(/[\s-]+/).filter(Boolean);
  function aplanarIndice(indice, nombres = {}) {
    const vistos = new Map();
    for (const [n, lista] of Object.entries(indice)) for (const [set, num, nombre, rar, id] of lista) {
      const x = vistos.get(id); const p = palabras(nombres[n] || '');
      if (x) x.pal.push(...p); else vistos.set(id, { set, num, nombre, rar, id, dex: +n, n: sinCeros(normalizar(num)), pal: palabras(nombre).concat(p) });
    }
    return [...vistos.values()];
  }
  function terminos(texto) {
    return normalizar(texto).replace(/n\.?\s*[º°]\s*/g, '').replace(/[—–'’.:&()«»#]/g, ' ').replace(/\s*\/\s*/g, '/').split(/[\s-]+/).filter(Boolean)
      .map(t => { const [a, b] = t.split('/'); return { t: a, n: sinCeros(a), de: b ? sinCeros(b) : '', esNum: /^[a-z]{0,4}\d+[a-z]?$/.test(a) }; });
  }
  const enSet = e => ({ cod: normalizar(e.codigo || ''), pal: palabras(e.nombre + ' ' + (e.latam ? e.latam.nombre : '')).concat(e.id.toLowerCase()) });
  function buscarExpansiones(expansiones, texto) {
    const ts = terminos(texto); if (!ts.length) return [];
    return expansiones.filter(e => { const s = enSet(e); return ts.every(x => !x.de && (s.cod === x.t || s.pal.some(p => p.startsWith(x.t)))); });
  }
  function buscarCartas(plano, expPorId, texto) {
    const ts = terminos(texto); if (!ts.length) return [];
    const sets = {}; const out = [];
    for (const c of plano) {
      const e = expPorId[c.set]; if (!e) continue;
      const s = sets[c.set] || (sets[c.set] = enSet(e)); let puntos = 0, ok = true;
      for (const x of ts) {
        if (x.de) { if (c.n === x.n && (String(e.base) === x.de || x.de === s.cod)) { puntos += 4; continue; } ok = false; break; }
        if (x.esNum && c.n === x.n) { puntos += 3; continue; }
        if (c.pal.includes(x.t)) { puntos += 3; continue; }
        if (x.t.length > 1 && c.pal.some(p => p.startsWith(x.t))) { puntos += 2; continue; }
        if (s.cod === x.t || (x.t.length > 1 && s.pal.some(p => p.startsWith(x.t)))) { puntos += 1; continue; }
        ok = false; break;
      }
      // Si todas las palabras son de la colección, ya aparece la colección: no se listan todas sus cartas.
      if (ok && puntos > ts.length) out.push([puntos, c, e]);
    }
    return out.sort((a, b) => b[0] - a[0] || a[2].fecha.localeCompare(b[2].fecha) || a[2].id.localeCompare(b[2].id) || (numeroCarta(a[1].num) || 0) - (numeroCarta(b[1].num) || 0)).map(x => x[1]);
  }


  /* Colección personal: { [idCarta]: { c: copias, f: favorita, p: pendiente de identificar, v: [variantes] } } */
  const MODALIDADES = {
    base: { nombre: 'Base', texto: 'Las cartas de la numeración impresa (sin secretas).' },
    numerada: { nombre: 'Numerada', texto: 'Todas las cartas numeradas, incluidas las secretas.' },
    todo: { nombre: 'Todo', texto: 'La numeración completa más las subcolecciones y los artes alternativos.' },
    personal: { nombre: 'Personal', texto: 'Solo las cartas que marcaste como favoritas.' }
  };
  function alcance(cartas, exp, modo, coleccion) {
    if (modo === 'base') return cartas.filter(c => !c.g);
    if (modo === 'numerada') return cartas.filter(c => !c.g || c.g === 'sec');
    if (modo === 'personal') return cartas.filter(c => (coleccion[c.id] || {}).f);
    return cartas;
  }
  function progreso(cartas, coleccion) {
    const total = cartas.length;
    const tengo = cartas.filter(c => (coleccion[c.id] || {}).c > 0).length;
    const pct = total ? Math.round(tengo / total * 10000) / 100 : 0;
    return { total, tengo, faltan: total - tengo, pct };
  }
  function estadoCarta(reg) {
    reg = reg || {};
    const e = [];
    if (reg.c > 0) e.push('obtenida'); else e.push('faltante');
    if (reg.c > 1) e.push('repetida');
    if (reg.f) e.push('favorita');
    if (reg.p) e.push('pendiente');
    if (reg.v && reg.v.length) e.push('variante');
    return e;
  }
  function porcentajeTexto(p) { return p.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' %'; }

  function buscarEspecies(especies, { texto = '', tipo = 0, gen = 0 } = {}, tiposNombre = []) {
    const q = normalizar(texto.trim()).replace(/^(#|n\.?\s*[º°o]\.?\s*|numero\s*)/, '').trim();
    const num = /^\d+$/.test(q) ? +q : null;
    return especies.filter(e =>
      (!tipo || e.tipos.includes(tipo)) && (!gen || e.gen === gen) &&
      (!q || num === e.n || normalizar(e.nombre).includes(q) || normalizar(e.en || '').includes(q) ||
        e.tipos.some(t => normalizar(tiposNombre[t - 1] || '') === q)));
  }
  // Para chicos que escriben «picachu» o «charisard»: los nombres más parecidos (distancia de edición chica).
  function distancia(a, b) {
    const f = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { let prev = f[0]; f[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = f[j]; f[j] = Math.min(f[j] + 1, f[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } }
    return f[b.length];
  }
  function sugerirEspecies(especies, texto, max = 3) {
    const sonido = x => normalizar(x).replace(/[^a-z0-9]/g, '').replace(/k/g, 'c').replace(/qu/g, 'c').replace(/[zs]/g, 's').replace(/y/g, 'i').replace(/v/g, 'b').replace(/h/g, '');
    const q = sonido(texto); if (q.length < 3) return [];
    const tope = Math.max(2, Math.floor(q.length / 3));
    return especies.map(e => { const nombres = [e.nombre, e.en || ''].map(sonido).filter(Boolean);
        const d = Math.min(...nombres.map(n => Math.min(distancia(q, n), n.length > q.length ? distancia(q, n.slice(0, q.length)) + 1 : 99)));
        return [d, e]; })
      .filter(([d]) => d <= tope).sort((x, y) => x[0] - y[0] || x[1].n - y[1].n).slice(0, max).map(x => x[1]);
  }
  function normalizar(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  const api = { RAREZAS, ENERGIAS, SUPERTIPO, SUBTIPOS, MODALIDADES, rareza, numeroCarta, defensaJuego, ataqueJuego, cadenaEvolutiva,
    cartasDeEspecie, porSerie, porAnio, filtrarExpansiones, grupoCarta, aplanarIndice, buscarCartas, buscarExpansiones, ACABADOS, alcance, progreso, estadoCarta, porcentajeTexto, buscarEspecies, sugerirEspecies, normalizar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Modelo = api;
})(this);
