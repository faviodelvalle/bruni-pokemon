/* BRUNI Pokémon · interfaz (Fase 1 de BRUNI-INC-001)
   Pokédex, catálogo de expansiones, álbum y navegación transversal Pokémon ↔ cartas. */
{
'use strict';
const M = window.Modelo; const Motor = window.Motor;
const VERSION = '0.20.0';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROMANO = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
// Colores pastel de los 18 tipos (ids de PokéAPI) y de las energías del TCG. El texto siempre es tinta oscura.
const COLOR_TIPO = { 1: '#D9D6C8', 2: '#F4B39A', 3: '#C9D8FF', 4: '#DDB8EE', 5: '#EED7A1', 6: '#D8CB9A', 7: '#CFE59A', 8: '#C3B6E6', 9: '#C9D6DF', 10: '#FFB98F', 11: '#A9D3FF', 12: '#A9E3A1', 13: '#FFE27A', 14: '#FFB3CB', 15: '#BDEDEE', 16: '#B9AEF5', 17: '#C2B4A6', 18: '#FFC6EC' };
const ARCHIVO_TIPO = [, 'normal', 'lucha', 'volador', 'veneno', 'tierra', 'roca', 'bicho', 'fantasma', 'acero', 'fuego', 'agua', 'planta', 'electrico', 'psiquico', 'hielo', 'dragon', 'siniestro', 'hada'];
const iluTipo = (id, px) => `<img class="ilu-tipo" src="ilus/tipos/${ARCHIVO_TIPO[id]}.webp" alt="" width="${px}" height="${px}" loading="lazy" decoding="async">`;
const ICONO_TIPO = { 1: '○', 2: '✊', 3: '〜', 4: '☠', 5: '⛰', 6: '◆', 7: '✿', 8: '☾', 9: '⚙', 10: '♨', 11: '💧', 12: '❦', 13: 'ϟ', 14: '✺', 15: '❄', 16: '◈', 17: '●', 18: '✧' };
const COLOR_ENERGIA = { Grass: ['#7CC66B', '#E6F7DF'], Fire: ['#F08A5D', '#FFE5D9'], Water: ['#5AA9E6', '#DDF0FF'], Lightning: ['#F2C531', '#FFF6CF'], Psychic: ['#B27CD9', '#F2E6FB'], Fighting: ['#C9834B', '#F8E6D6'], Darkness: ['#5F6B7A', '#E3E7EC'], Metal: ['#9AA8B5', '#EEF2F5'], Fairy: ['#EE8FC0', '#FDE6F2'], Dragon: ['#B59A3E', '#F5EED6'], Colorless: ['#C9C3B5', '#F6F4EE'] };
const IMG_ESPECIE = n => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${n}.png`;
// Imagen chica (≈2 KB en lugar de ≈130 KB) para listas cuando está activo el ahorro de datos.
const IMG_ESPECIE_CHICA = n => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${n}.png`;
function ahorroDatos() {
  const a = estado.aj.ahorro; if (a === 'si') return true; if (a === 'no') return false;
  const c = navigator.connection; return !!(c && (c.saveData || /2g/.test(c.effectiveType || '')));
}
const ENLACES = { iq: 'iq/index.html' };
// Conteo anónimo de visitas (GoatCounter, gratis y sin cookies). Vacío = apagado. Solo se envía el nombre de la sección
// (por ejemplo «pokedex»), nunca el apodo, el álbum ni datos del dispositivo; respeta «No rastrear».
const CONTEO = '';
const contadas = new Set();
function contarVisita(vista) {
  if (!CONTEO || contadas.has(vista) || navigator.doNotTrack === '1' || !/^https:/.test(location.protocol) || !/^[a-z]+$/.test(vista)) return;
  contadas.add(vista); const i = new Image(); i.referrerPolicy = 'no-referrer';
  i.src = `https://${CONTEO}.goatcounter.com/count?p=${encodeURIComponent('/' + vista)}&rnd=${Math.random().toString(36).slice(2)}`;
}

/* ---------- Almacén local (adaptador reemplazable por IndexedDB) ---------- */
const Almacen = {
  clave: 'bruni.v1',
  leer() { try { return JSON.parse(localStorage.getItem(this.clave)) || {}; } catch (e) { return {}; } },
  guardar(d) { try { localStorage.setItem(this.clave, JSON.stringify(d)); return true; } catch (e) { return false; } }
};
const estado = Object.assign({ col: {}, aj: { apodo: 'Bruno', modo: 'nino', tema: 'auto', texto: 'normal', voz: true, ahorro: 'auto' }, camino: [] }, Almacen.leer());
estado.aj = Object.assign({ apodo: 'Bruno', modo: 'nino', tema: 'auto', texto: 'normal', voz: true, ahorro: 'auto' }, estado.aj);
const guardar = () => Almacen.guardar({ col: estado.col, aj: estado.aj, carrito: estado.carrito, cons: estado.cons });
const adulto = () => estado.aj.modo === 'adulto';

/* ---------- Datos ---------- */
const D = { pokedex: null, col: null, indice: null, expPorId: {}, espPorN: {}, cartas: {} };
async function json(url, pasos) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!pasos || !r.body) return r.json();
  const lector = r.body.getReader(); const trozos = []; let n = 0;
  for (;;) { const { done, value } = await lector.read(); if (done) break; trozos.push(value); n += value.length; pasos(n); }
  return JSON.parse(new TextDecoder().decode(await new Blob(trozos).arrayBuffer()));
}
async function cargar() {
  const bytes = { a: 0, b: 0 };
  const p = () => { const t = $('#progreso-carga'); if (t) t.textContent = Math.round((bytes.a + bytes.b) / 1024) + ' KB recibidos'; };
  [D.pokedex, D.col] = await Promise.all([
    json('datos/pokedex.json', n => { bytes.a = n; p(); }), json('datos/colecciones.json', n => { bytes.b = n; p(); })]);
  D.col.expansiones.forEach(e => D.expPorId[e.id] = e);
  D.pokedex.especies.forEach(e => D.espPorN[e.n] = e);
  D.tiposNombre = D.pokedex.tipos.map(t => t.nombre);
}
// Índice Pokémon → cartas (el archivo más pesado): se baja solo cuando una pantalla lo necesita.
function indiceCartas() { return D.indiceP || (D.indiceP = json('datos/indice-cartas.json').then(x => (D.indice = x)).catch(e => { D.indiceP = null; throw e; })); }
async function cartasDe(set) {
  if (!D.cartas[set]) D.cartas[set] = (await json(urlCartas(set))).cartas;
  return D.cartas[set];
}
// Cada archivo de cartas lleva su versión: si una colección se corrige, el dispositivo baja la nueva; sin internet sirve la guardada.
const urlCartas = set => `datos/cartas/${encodeURIComponent(set)}.json?v=${(D.expPorId[set] || {}).rev || 0}`;

/* ---------- Piezas visuales ---------- */
const icono = (id, extra = '') => `<svg aria-hidden="true" ${extra}><use href="#${id}"/></svg>`;
const tipoChip = t => `<span class="tipo" style="background:${COLOR_TIPO[t]}"><i aria-hidden="true">${ICONO_TIPO[t]}</i>${esc(D.tiposNombre[t - 1])}</span>`;
const n3 = n => String(n).padStart(3, '0');
function fotoEspecie(e, alt = true, grande = false) {
  const chica = !grande && ahorroDatos();
  const fondo = `background:radial-gradient(circle at 50% 40%,#fff 0,${COLOR_TIPO[e.tipos[0]]} 75%)`;
  return `<span class="foto" style="${fondo}"><span class="ph" aria-hidden="true"><span class="ico">${ICONO_TIPO[e.tipos[0]]}</span>${n3(e.n)}</span><img ${chica ? 'class="pix" ' : ''}src="${chica ? IMG_ESPECIE_CHICA(e.n) : IMG_ESPECIE(e.n)}" alt="${alt ? esc(e.nombre) : ''}" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
}
// Si la imagen no llega: 1) reintento, 2) el mismo archivo en el servidor nuevo del proyecto (Scrydex), 3) queda el marcador.
window.cartaSinImagen = img => {
  const n = +(img.dataset.n || 0); img.dataset.n = n + 1;
  if (n === 0) img.src = img.src.split('?')[0] + '?r=1';
  else if (n === 1 && img.dataset.alt && img.src.indexOf(img.dataset.alt) < 0) img.src = img.dataset.alt;
  else img.remove();
};
function cartaImg(c, grande = false, sinAlt = false) {
  const en = (c.tipos && c.tipos[0]) || (c.sup === 'E' ? null : 'Colorless');
  const col = COLOR_ENERGIA[en] || (c.sup === 'E' ? ['#8FA3C7', '#EAF0FA'] : ['#E7C949', '#FFF7D6']);
  const src = grande ? (c.imgG || c.img) : c.img;
  return `<div class="carta-img"><div class="carta-ph" style="--marco:${col[0]};--fondo:${col[1]}" aria-hidden="true"><b>${esc(c.nombreEs || c.nombre)}</b><span class="gr"><i style="background:${col[0]}">${esc(c.sup === 'P' ? (M.ENERGIAS[en] || '?')[0] : c.sup === 'E' ? 'E' : '⚡')}</i>${esc(c.num)}</span><small>${esc(M.SUPERTIPO[c.sup] || '')}${c.ps ? ' · ' + esc(c.ps) + ' PS' : ''}</small></div>${src ? `<img src="${esc(src)}" alt="${sinAlt ? '' : `Carta ${esc(c.nombre)} ${esc(c.num)}`}" loading="lazy" decoding="async" ${c.id ? `data-alt="https://images.scrydex.com/pokemon/${esc(encodeURIComponent(c.id))}/${grande ? 'large' : 'small'}"` : ''} onerror="cartaSinImagen(this)">` : ''}</div>`;
}
const fecha = f => { const [a, m, d] = f.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const miles = n => Number(n).toLocaleString('es-AR');
function siglaExp(e) {
  const h = [...e.serie].reduce((a, c) => a + c.charCodeAt(0), 0);
  const fondos = ['#CFE9FF', '#E4DBFF', '#FFF0B3', '#CDF2DD', '#FFD9D4', '#FFE4C4'];
  return `<span class="sigla" style="background:${fondos[h % fondos.length]}" aria-hidden="true">${esc(e.codigo || e.fecha.slice(0, 4))}${e.logo ? `<img src="${esc(e.logo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
}
function aviso(t) {
  const a = $('#aviso'); a.textContent = t; a.hidden = false;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => { a.hidden = true; }, 2600);
}
function hablar(t) {
  try { if (!estado.aj.voz || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-AR'; u.rate = .92; speechSynthesis.speak(u); } catch (e) {}
}

/* Camino (navegación transversal visible): últimos lugares visitados */
function anotar(ruta, etiqueta) {
  const c = estado.camino.filter(x => x.r !== ruta); c.push({ r: ruta, e: etiqueta }); estado.camino = c.slice(-5);
}
function migas() {
  const c = estado.camino.slice(0, -1);
  if (!c.length) return '';
  return `<nav class="migas" aria-label="Camino recorrido">Viniste de: ${c.map(x => `<a href="#${esc(x.r)}">${esc(x.e)}</a>`).join('<span aria-hidden="true">›</span>')}</nav>`;
}
const volver = () => `<button class="volver" type="button" data-accion="volver">${icono('i-back')}Volver</button>`;

/* ---------- Vistas ---------- */
const V = {};
// «Seguí donde quedaste»: el próximo paso de cada camino, según lo guardado en este dispositivo.
// «Seguí explorando»: lo primero que falta del camino (Historia, Aprender a jugar, desafíos); si está todo, el mapa.
function seguirExplorando() {
  if (leidos().length < 10) return '#historia';
  const prog = progresoAcademia(); const nivel = LECCIONES.findIndex((l, i) => !prog[i + 1]); if (nivel >= 0) return `#aprender-${nivel + 1}`;
  return '#mapa';
}
function seguir() {
  const prog = progresoAcademia(); const nivel = LECCIONES.findIndex((l, i) => !prog[i + 1]);
  const des = estado.aj.desafios || []; const proxDes = DESAFIOS.findIndex((d, i) => !des.includes(i));
  const nCap = 10, leiste = leidos().length;
  const pasos = [
    { href: '#historia', ico: 'i-reloj', t: 'Historia Pokémon', s: leiste >= nCap ? '¡Leíste los 10 capítulos!' : `Leíste ${leiste} de ${nCap} capítulos`, hecho: leiste >= nCap },
    { href: nivel < 0 ? '#aprender' : `#aprender-${nivel + 1}`, ico: 'i-gorro', t: 'Aprender a jugar', s: nivel < 0 ? '¡Completaste los 10 niveles!' : `Seguí con el nivel ${nivel + 1}`, hecho: nivel < 0 },
    { href: proxDes < 0 ? '#jugar-desafio' : `#jugar-desafio-${proxDes}`, ico: 'i-dado', t: 'Modo desafío', s: proxDes < 0 ? `¡Resolviste los ${DESAFIOS.length}!` : `Desafío ${proxDes + 1} de ${DESAFIOS.length}`, hecho: proxDes < 0 }
  ];
  // IQ Bruno guarda su avance en su propia clave (la escribe la trivia; acá solo se lee)
  let iq = {}; try { iq = JSON.parse(localStorage.getItem('iqbruno.estado.v1')) || {}; } catch (err) { iq = {}; }
  const tests = Array.isArray(iq.tests) ? iq.tests : []; const ult = tests[tests.length - 1];
  const etapas = iq.camino && typeof iq.camino === 'object' ? Object.values(iq.camino).filter(x => x && x.aprobada).length : 0;
  pasos.push(
    { href: 'iq/index.html#test', ico: 'i-copa', t: 'Test del día 1: ¿cuánto sabés de Pokémon?', s: ult && ult.total ? `Último test: ${ult.aciertos} de ${ult.total}` : 'Descubrí cuánto sabés', hecho: !!ult },
    { href: 'iq/index.html#camino', ico: 'i-gorro', t: 'Camino de aprendizaje: Pokémon desde cero', s: etapas >= 8 ? '¡Completaste las 8 etapas!' : `Etapa ${etapas + 1} de 8`, hecho: etapas >= 8 });
  return `<section class="panel pila" aria-labelledby="h-seguir"><h2 id="h-seguir">Seguí donde quedaste</h2><div class="seguir">${pasos.map(p => `<a class="paso-seguir ${p.hecho ? 'hecho' : ''}" href="${p.href}">${icono(p.ico)}<span><b>${p.t}</b><span class="peq">${p.s}</span></span></a>`).join('')}</div></section>`;
}
V.inicio = () => {
  const dia = Math.floor(Date.now() / 864e5);
  const e = D.pokedex.especies[(dia * 37) % D.pokedex.especies.length];
  const tengo = Object.values(estado.col).filter(r => r.c > 0).length;
  const empezadas = D.col.expansiones.filter(x => Object.keys(estado.col).some(id => id.startsWith(x.id + '-') && estado.col[id].c > 0)).length;
  return `<h1 class="oculto">Inicio</h1><div class="inicio pila"><div class="pila">
  <section class="hola heroe-aventura"><svg class="escena" aria-hidden="true"><use href="#esc-isla"/></svg>${fondoHeroe('inicio')}<span class="bruni-heroe">${bruniImg('hola', 'fetchpriority="high"')}</span><div class="txt nube"><h2>¡Hola, ${esc(estado.aj.apodo || 'entrenador')}! <span>¿Qué exploramos hoy?</span></h2><p>Soy Bruni, tu guía. Elegí por dónde empezar.</p><a class="boton pri grande" href="${seguirExplorando()}">Seguí explorando <span aria-hidden="true">→</span></a></div></section>
  <nav class="areas mundo" aria-label="Áreas de BRUNI">${AREAS.map(tileArea).join('')}</nav>
  ${seguir()}
  <section class="panel pila" aria-labelledby="h-rap"><h2 id="h-rap">Atajos</h2><div class="fila"><a class="boton" href="#escanear">${icono('i-cam')}Escanear una carta</a><a class="boton" href="${ENLACES.iq}">${icono('i-copa')}Jugar IQ Bruno</a><a class="boton" href="#tipos">Academia de tipos</a></div></section></div>
  <aside class="pila" aria-label="Para descubrir">
   <section class="panel pila"><h2>Pokémon del día</h2><a class="esp" href="#pokemon-${e.n}">${fotoEspecie(e)}<div><span class="num">N.º ${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span><span class="fila">${e.tipos.map(tipoChip).join('')}</span></div></a></section>
   <section class="panel pila"><h2>Mi progreso</h2><div class="cifras"><div class="cifra"><b>${miles(tengo)}</b><span>cartas en mi álbum</span></div><div class="cifra"><b>${empezadas}</b><span>colecciones empezadas</span></div></div></section>
   <section class="panel pila"><h2>Colecciones de cartas</h2><div class="pila">${ultimasExp(3).map(e => tarjetaExp(e)).join('')}</div><a class="boton" href="#colecciones">Ver las ${D.col.expansiones.length} colecciones</a></section>
  </aside></div>`;
};

let filtro = { texto: '', tipo: 0, gen: 0, mostrar: 60 };
V.pokedex = (arg) => {
  if (arg && /^g\d$/.test(arg)) filtro = { texto: '', tipo: 0, gen: +arg.slice(1), mostrar: 60 };
  if (arg && /^t\d+$/.test(arg)) filtro = { texto: '', tipo: +arg.slice(1), gen: 0, mostrar: 60 };
  return `<div class="pila"><h1>Pokédex</h1>${guia('pokedex')}
  <div class="buscador"><label class="oculto" for="buscar">Buscar por nombre o número</label>
   <div class="campo">${icono('i-lupa')}<input id="buscar" type="search" inputmode="search" autocomplete="off" placeholder="Buscá por nombre o número" value="${esc(filtro.texto)}"></div>
   <div><span class="peq sub" id="lbl-gen">Generación</span><div class="chips" role="group" aria-labelledby="lbl-gen">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => `<button type="button" class="chip" data-gen="${g}" aria-pressed="${filtro.gen === g}">${g ? `${ROMANO[g]} · ${esc(D.pokedex.generaciones[g - 1].region)}` : 'Todas'}</button>`).join('')}</div></div>
   <div><span class="peq sub" id="lbl-tipo">Tipo</span><div class="chips" role="group" aria-labelledby="lbl-tipo"><button type="button" class="chip" data-tipo="0" aria-pressed="${!filtro.tipo}">Todos</button>${D.pokedex.tipos.map(t => `<button type="button" class="chip" data-tipo="${t.id}" aria-pressed="${filtro.tipo === t.id}" style="background:${COLOR_TIPO[t.id]};color:#1E2A44">${esc(t.nombre)}</button>`).join('')}</div></div>
  </div>
  <div class="fila"><button type="button" class="boton" data-accion="sorpresa">${icono('i-dado')}Pokémon sorpresa</button><a class="boton" href="#comparar">${icono('i-tipos')}Comparar dos Pokémon</a><a class="boton" href="#descubrimientos">${icono('i-album')}Mis descubrimientos${(estado.aj.vistos || []).length ? ` (${estado.aj.vistos.length})` : ''}</a><button type="button" class="boton" id="limpiar-filtros" data-accion="limpiar-filtros" hidden>Limpiar filtros</button></div>
  <p class="sub" id="cuenta" aria-live="polite"></p><div class="lista-esp" id="lista"></div>
  <button type="button" class="boton mas-btn" id="ver-mas" hidden>Ver más Pokémon</button></div>`;
};
function pintarPokedex() {
  const r = M.buscarEspecies(D.pokedex.especies, filtro, D.tiposNombre);
  const tarjeta = e => `<a class="esp" style="--tipo:${COLOR_TIPO[e.tipos[0]]}" href="#pokemon-${e.n}">${fotoEspecie(e)}<div><span class="num">N.º ${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span><span class="fila">${e.tipos.map(tipoChip).join('')}</span></div></a>`;
  const sug = !r.length && filtro.texto ? M.sugerirEspecies(D.pokedex.especies, filtro.texto) : [];
  const ctx = [filtro.tipo ? `de tipo ${D.tiposNombre[filtro.tipo - 1]}` : '', filtro.gen ? `de ${D.pokedex.generaciones[filtro.gen - 1].region}` : ''].filter(Boolean).join(' ');
  $('#cuenta').textContent = (r.length === 1 ? '1 Pokémon' : r.length ? `${miles(r.length)} Pokémon` : sug.length ? 'Ningún Pokémon con ese nombre exacto' : '0 Pokémon') + (r.length && ctx ? ' ' + ctx : '');
  const limpiar = $('#limpiar-filtros'); if (limpiar) limpiar.hidden = !(filtro.texto || filtro.tipo || filtro.gen);
  $('#lista').innerHTML = r.length ? r.slice(0, filtro.mostrar).map(tarjeta).join('')
    : sug.length ? `<div class="pila sugerencias"><p class="vacio"><b>¿Quisiste decir…?</b> No encontramos «${esc(filtro.texto)}», pero estos se parecen:</p>${sug.map(tarjeta).join('')}</div>`
    : '<p class="vacio">No encontramos ningún Pokémon con esa búsqueda. Probá con otro nombre o con su número.</p>';
  $('#ver-mas').hidden = r.length <= filtro.mostrar;
}

// Resumen corto para chicos, armado solo con datos de la Pokédex (PokéAPI) y del índice de cartas.
// Especies que solo evolucionan desde una forma regional (Bulbapedia, «Regional form», consultado el 19/12/2026).
const EVO_DESDE_FORMA = { 862: 'Galar', 863: 'Galar', 864: 'Galar', 865: 'Galar', 866: 'Galar', 867: 'Galar', 903: 'Hisui', 904: 'Hisui', 980: 'Paldea' };
// Cómo se llega a cada evolución (datos/pokedex.json, campo evo: herramientas/metodos_evolucion.py con PokéAPI).
function comoEvoluciona(etapas) {
  const xs = etapas.flat().filter(x => x.de && D.espPorN[x.de] && x.evo !== undefined); if (!xs.length) return '';
  return `<div class="evo-como pila"><h3>¿Cómo evoluciona?</h3><ul>${xs.map(x => `<li><b>${esc(D.espPorN[x.de].nombre)} → ${esc(x.nombre)}:</b> ${x.evo ? esc(x.evo) : 'tiene una forma especial de evolucionar, que cambia según el juego.'}${EVO_DESDE_FORMA[x.n] ? ` Solo desde su forma de ${esc(EVO_DESDE_FORMA[x.n])}.` : ''}</li>`).join('')}</ul>
   <p class="peq sub">En los juegos principales, según PokéAPI. En algunos juegos el método puede ser distinto.</p></div>`;
}
const desdeForma = x => EVO_DESDE_FORMA[x.n] ? `${x.nombre} (solo desde su forma de ${EVO_DESDE_FORMA[x.n]})` : x.nombre;
function resumenNino(e, nCartas) {
  const tn = id => (D.pokedex.tipos.find(t => t.id === id) || {}).nombre || '';
  const y = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0];
  const o = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' o ' + a[a.length - 1] : a[0];
  const t = [`${e.nombre} es un Pokémon de tipo${e.tipos.length > 1 ? 's' : ''} ${y(e.tipos.map(tn))}.`];
  const antes = e.de && D.espPorN[e.de]; const despues = D.pokedex.especies.filter(x => x.de === e.n).map(desdeForma);
  const deQuien = antes ? (EVO_DESDE_FORMA[e.n] ? `${antes.nombre} de ${EVO_DESDE_FORMA[e.n]}` : antes.nombre) : '';
  if (antes && despues.length) t.push(`Evoluciona de ${deQuien} y puede evolucionar en ${o(despues)}.`);
  else if (antes) t.push(`Evoluciona de ${deQuien}.`);
  else if (despues.length) t.push(`Puede evolucionar en ${o(despues)}.`);
  else t.push('No evoluciona.');
  if (e.leg) t.push('Es un Pokémon legendario.'); else if (e.sing) t.push('Es un Pokémon singular.'); else if (e.bebe) t.push('Es un Pokémon bebé.');
  t.push(`Es de la generación ${ROMANO[e.gen]}.`);
  t.push(nCartas ? `Tiene ${miles(nCartas)} carta${nCartas === 1 ? '' : 's'} en las expansiones en inglés.` : 'Todavía no tiene cartas en las expansiones en inglés que cargamos.');
  return t.join(' ');
}
V.pokemon = async (arg) => {
  const cur = await extra('curiosidades').then(x => x.especies[+arg] || [], () => []);
  const e = D.espPorN[+arg]; if (!e) return V.noEncontrado();
  anotar('pokemon-' + e.n, e.nombre); anotarVisto(e.n);
  const g = D.pokedex.generaciones[e.gen - 1];
  const def = M.defensaJuego(e.tipos, D.pokedex.efectividad);
  const etapas = M.cadenaEvolutiva(e, D.pokedex.especies);
  const cartas = M.cartasDeEspecie(e.n, await indiceCartas(), D.expPorId);
  if (cartasVista.n !== e.n) Object.assign(cartasVista, { n: e.n, mostrar: CARTAS_TANDA }); cartasVista.cartas = cartas; cartasVista.nombre = e.nombre;
  const fac = f => f === 4 ? '×4' : f === 2 ? '×2' : f === .5 ? '×½' : f === .25 ? '×¼' : '×' + f;
  const lista = (arr, vacio) => arr.length ? `<div class="fila">${arr.map(x => `<span>${tipoChip(x.tipo)} <b class="peq">${fac(x.factor)}</b></span>`).join('')}</div>` : `<p class="sub peq">${vacio}</p>`;
  const prev = D.espPorN[e.n - 1], sig = D.espPorN[e.n + 1];
  return `${migas()}<article class="ficha">
  <header class="ficha-cab" style="background:linear-gradient(150deg,${COLOR_TIPO[e.tipos[0]]},${COLOR_TIPO[e.tipos[1] || e.tipos[0]]})">${fotoEspecie(e, true, true)}
   <div class="nom"><span class="n">N.º ${n3(e.n)} de la Pokédex Nacional</span><h1>${esc(e.nombre)}</h1>${e.cat ? `<p><b>${esc(e.cat)}</b></p>` : ''}
    <div class="fila">${e.tipos.map(tipoChip).join('')}${e.leg ? '<span class="etq aviso">Legendario</span>' : ''}${e.sing ? '<span class="etq aviso">Singular</span>' : ''}${e.bebe ? '<span class="etq">Bebé</span>' : ''}</div>
    <dl class="datos-rap"><div><dt>Generación</dt><dd><a href="#pokedex-g${e.gen}">${ROMANO[e.gen]}</a></dd></div><div><dt>Región</dt><dd>${esc(g.region)}</dd></div><div><dt>Altura</dt><dd>${(e.alt / 10).toLocaleString('es-AR')} m</dd></div><div><dt>Peso</dt><dd>${(e.peso / 10).toLocaleString('es-AR')} kg</dd></div></dl>
    ${e.desc ? `<p>${esc(e.desc)}</p>` : ''}
    <div class="fila"><button type="button" class="boton pri" data-accion="hablar" data-texto="${esc(e.nombre + '. ' + (e.desc || ''))}">${icono('i-voz')}Escuchar</button><button type="button" class="boton" data-accion="ir-cartas">${icono('i-cols')}Ver sus ${cartas.length} cartas</button><a class="boton" href="#comparar-${e.n}">${icono('i-tipos')}Comparar</a></div>
   </div></header>
  ${(() => { const r = resumenNino(e, cartas.length); return `<section class="panel pila lupi-dice" aria-labelledby="h-bruni">${icono('lupi', 'class="lupi-chico"')}<div class="pila"><h2 id="h-bruni">Bruni te cuenta</h2><p>${esc(r)}</p>${cur.length ? `<ul class="cur-lista">${cur.map(x => `<li>${esc(x.texto)}</li>`).join('')}</ul><p class="peq sub fuente">Dato${cur.length > 1 ? 's' : ''} de la Pokédex del mundo Pokémon: ${cur.map(x => `<a class="enlace-t" href="${esc(x.fuente)}" rel="noopener" target="_blank">${x.nivel === 'oficial' ? 'fuente oficial' : 'fuente comunitaria'}</a>`).join(' · ')}</p>` : ''}<div class="fila"><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc([r, ...cur.map(x => x.texto)].join(' '))}">${icono('i-voz')}Escuchar</button></div></div></section>`; })()}
  <div class="dos">
   <section class="panel pila" aria-labelledby="h-evo"><h2 id="h-evo">Evoluciones</h2>${etapas.length > 1 || etapas[0].length > 1 ? `<div class="evo">${etapas.map((et, i) => (i ? '<span class="flecha" aria-hidden="true">→</span>' : '') + et.map(x => `<a href="#pokemon-${x.n}" ${x.n === e.n ? 'aria-current="true"' : ''}>${fotoEspecie(x, false)}<b>${esc(x.nombre)}</b></a>`).join('')).join('')}</div>${comoEvoluciona(etapas)}` : '<p class="sub">Este Pokémon no evoluciona.</p>'}
    ${(() => { const r = etapas.flat().filter(x => EVO_DESDE_FORMA[x.n] && D.espPorN[x.de]); return r.length ? `<p class="peq sub">${r.map(x => `${esc(x.nombre)} solo evoluciona desde la forma de ${EVO_DESDE_FORMA[x.n]} de ${esc(D.espPorN[x.de].nombre)}.`).join(' ')}</p>` : ''; })()}
    ${e.formas.length ? `<h3>Otras formas</h3><ul>${e.formas.map(f => `<li>${esc(f.nombre)} ${f.idioma === 'en' ? ' <span class="peq sub">(nombre en inglés)</span>' : ''} ${f.tipos.map(tipoChip).join(' ')}</li>`).join('')}</ul>` : ''}</section>
   <section class="panel pila" aria-labelledby="h-fuerza"><h2 id="h-fuerza">Fortalezas y debilidades</h2><p class="nota">En los <b>videojuegos</b>. En el <b>juego de cartas</b> la debilidad está impresa en cada carta: mirala en la ficha de la carta.</p>
    <div class="efec"><h3 class="peq">Ataques que son más efectivos contra ${esc(e.nombre)}</h3>${lista(def.debil, 'Ninguno.')}<h3 class="peq">Ataques que le hacen menos daño</h3>${lista(def.resiste, 'Ninguno.')}<h3 class="peq">Ataques que no le afectan</h3>${lista(def.inmune, 'Ninguno.')}</div>
    <h3>Habilidades</h3><ul>${e.hab.map(([n, o]) => `<li>${esc(n)}${o ? ' <span class="etq">oculta</span>' : ''}</li>`).join('')}</ul></section>
  </div>
  <section class="panel pila" id="cartas" aria-labelledby="h-cartas"><h2 id="h-cartas">Las cartas de ${esc(e.nombre)}</h2><p class="sub">${cartas.length ? `${cartas.length} cartas en ${new Set(cartas.map(c => c.set)).size} expansiones en inglés.` : 'Todavía no hay cartas registradas de este Pokémon en las expansiones cargadas.'}</p>
   <div id="cartas-esp">${listaCartasEsp()}</div></section>
  <nav class="pasos" aria-label="Otros Pokémon">${prev ? `<a class="boton" href="#pokemon-${prev.n}">← N.º ${n3(prev.n)} ${esc(prev.nombre)}</a>` : '<span></span>'}${sig ? `<a class="boton" href="#pokemon-${sig.n}">N.º ${n3(sig.n)} ${esc(sig.nombre)} →</a>` : ''}</nav>
  </article>`;
};
// Cartas de un Pokémon: de a tandas (Pikachu tiene más de 200) y en el orden que elija el chico.
const CARTAS_TANDA = 24;
const cartasVista = { n: 0, orden: 'nuevas', mostrar: CARTAS_TANDA, cartas: [], nombre: '' };
function listaCartasEsp() {
  const { cartas, orden, mostrar } = cartasVista; if (!cartas.length) return '';
  let arr = cartas;
  if (orden === 'nuevas') { const porSet = []; cartas.forEach(c => { const g = porSet[porSet.length - 1]; if (g && g[0].set === c.set) g.push(c); else porSet.push([c]); }); arr = porSet.reverse().flat(); } const vis = arr.slice(0, mostrar);
  const grupos = []; vis.forEach(c => { const a = c.exp.fecha.slice(0, 4); const g = grupos[grupos.length - 1]; if (g && g[0] === a) g[1].push(c); else grupos.push([a, [c]]); });
  const resto = arr.length - vis.length;
  return `${cartas.length > 1 ? `<div class="fila" role="group" aria-label="Orden de las cartas"><button type="button" class="boton chico" data-cartas-orden="nuevas" aria-pressed="${orden === 'nuevas'}">Más nuevas primero</button><button type="button" class="boton chico" data-cartas-orden="antiguas" aria-pressed="${orden === 'antiguas'}">Más antiguas primero</button></div>` : ''}
   ${grupos.map(([a, cs]) => `<h3>${a}</h3><div class="grilla-cartas">${cs.map(c => huecoIndice(c)).join('')}</div>`).join('')}
   <p class="sub peq" aria-live="polite">Estás viendo ${vis.length} de ${arr.length} cartas.</p>${resto ? `<button type="button" class="boton pri" data-accion="cartas-mas">Ver ${Math.min(CARTAS_TANDA, resto)} cartas más</button>` : ''}`;
}
function pintarCartasEsp(foco) { const c = $('#cartas-esp'); if (!c) return; c.innerHTML = listaCartasEsp(); if (foco) { const x = c.querySelectorAll('.hueco a')[foco]; if (x) x.focus(); } }
function huecoIndice(c) {
  const reg = estado.col[c.id] || {}; const r = M.rareza(c.rar);
  const ficticia = { nombre: c.nombre, num: c.num, sup: 'P', tipos: [], img: '' };
  const cached = (D.cartas[c.set] || []).find(x => x.id === c.id);
  return `<div class="hueco ${reg.c > 0 ? '' : 'falta'}"><a href="#carta-${esc(encodeURIComponent(c.id))}" ><span class="oculto">${esc(c.nombre)}, ${esc(c.exp.nombre)} ${esc(c.num)}${reg.c > 0 ? ', la tengo' : ''}</span>${sellos(reg)}${cartaImg(cached || Object.assign(ficticia, { img: imgCarta(c.set, c.num) }), false, true)}</a>
   <span class="num"><span>${esc(c.exp.nombre)}</span><span>${esc(c.num)}</span></span><span class="peq sub">${esc(r.es)}</span></div>`;
}
// Ruta de imagen de pokemon-tcg-data: images.pokemontcg.io/<set>/<número>.png
const imgCarta = (set, num) => `https://images.pokemontcg.io/${encodeURIComponent(set)}/${encodeURIComponent(num)}.png`;
function sellos(reg) {
  const s = [];
  if (reg.c > 1) s.push(`<i title="Repetida">×${reg.c}</i>`);
  if (reg.f) s.push('<i class="f" title="Favorita">♥</i>');
  if (reg.p) s.push('<i class="p" title="Pendiente de identificar">?</i>');
  return s.length ? `<span class="sello">${s.join('')}</span>` : '';
}

const CLASE_EXP = { principal: 'Expansión principal', especial: 'Expansión especial', subcoleccion: 'Subcolección', promo: 'Promociones', producto: 'Kits y otros productos' };
const tieneExtras = e => !!(e.sub || e.alt || e.ene);
const ultimasExp = n => D.col.expansiones.filter(e => e.orden).slice(-n).reverse();
const tengoDe = e => Object.keys(estado.col).filter(id => id.startsWith(e.id + '-') && estado.col[id].c > 0).length;
const fechaCorta = f => { const [a, m, d] = f.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
// conAnio: fuera del catálogo por años hace falta decir el año.
function tarjetaExp(e, conAnio = true) {
  const n = tengoDe(e); const pct = e.total ? Math.round(n / e.total * 100) : 0;
  const cant = e.secretas ? `${miles(e.numeradas)} cartas (${e.base} + ${e.secretas} ${e.secretas === 1 ? 'secreta' : 'secretas'})` : `${miles(e.numeradas)} cartas`;
  const mas = (e.sub || []).map(([k, x]) => `+ ${x} de ${esc(k)}`).join(' ');
  return `<a class="exp${e.padre ? ' hija' : ''}" href="#coleccion-${esc(e.id)}">${siglaExp(e)}<div><b>${esc(e.nombre)}</b><span class="peq sub">${conAnio ? e.fecha.slice(0, 4) : esc(fechaCorta(e.fecha))} · ${cant}</span>${mas ? `<span class="peq sub">${mas}</span>` : ''}${e.padre ? `<span class="peq sub">Subcolección de ${esc(D.expPorId[e.padre].nombre)}</span>` : e.orden && !conAnio ? `<span class="peq etq ${e.clase === 'especial' ? 'esp-e' : ''}">N.º ${e.orden}${e.clase === 'especial' ? ' · especial' : ''}</span>` : ''}${n ? `<div class="barra-prog" role="img" aria-label="Tenés ${n} de ${e.total}"><span style="width:${pct}%"></span></div>` : ''}</div></a>`;
}
function desgloseExp(e) {
  const x = [[e.base, 'de numeración base']];
  if (e.secretas) x.push([e.secretas, e.secretas === 1 ? 'secreta (su número pasa el total impreso)' : 'secretas (su número pasa el total impreso)']);
  (e.sub || []).forEach(([k, n]) => x.push([n, `de la subcolección ${k}`]));
  if (e.alt) x.push([e.alt, e.alt === 1 ? 'arte alternativo de promoción' : 'artes alternativos de promoción']);
  if (e.ene) x.push([e.ene, 'energías básicas sin numerar']);
  const hijas = (e.subs || []).map(id => D.expPorId[id]);
  if (x.length === 1 && !hijas.length) return '';
  return `<section class="panel pila" aria-labelledby="h-desg"><h2 id="h-desg">¿Cómo está armada?</h2><ul class="sin-vineta desglose">${x.map(([n, t]) => `<li><b>${miles(n)}</b> ${esc(t)}</li>`).join('')}</ul>${hijas.length ? `<div class="lista-exp una">${hijas.map(h => tarjetaExp(h)).join('')}</div>` : ''}</section>`;
}

/* ---------- Universo de cartas: catálogo por año, con filtros y buscador ---------- */
let vistaCol = 'todas';
const Cat = { q: '', anio: '', serie: '', idioma: '', clase: '', orden: 'asc', mostrar: 60, y: 0, yVivo: 0, plano: null };
addEventListener('scroll', () => { if (/^#colecciones$/.test(location.hash)) Cat.yVivo = scrollY; }, { passive: true });
const PESTANAS_COL = v => `<div class="chips" role="group" aria-label="Qué catálogo ver"><button type="button" class="chip" data-vcol="todas" aria-pressed="${v === 'todas'}">Todas en inglés</button><a class="chip" href="#colecciones-japon" ${v === 'japon' ? 'aria-current="true"' : ''}>Japón</a><a class="chip" href="#colecciones-digitales" ${v === 'digitales' ? 'aria-current="true"' : ''}>Digitales</a><button type="button" class="chip" data-vcol="destacadas" aria-pressed="${v === 'destacadas'}">★ Destacadas</button><a class="chip" href="#productos">¿Qué trae cada producto?</a></div>`;
function cobertura() {
  const exps = D.col.expansiones, C = D.col.cobertura; const cargadas = exps.filter(e => e.orden); const pct = Math.round(cargadas.length / C.expansiones * 1000) / 10;
  const num = cargadas.reduce((a, e) => a + e.numeradas, 0); const n = k => exps.filter(e => e.clase === k).length;
  const inc = exps.filter(e => e.esperadas > e.total);
  return `<section class="panel pila cobertura" aria-labelledby="h-cob"><h2 id="h-cob">${cargadas.length} de ${C.expansiones} expansiones <span class="etq ok">${M.porcentajeTexto(pct)}</span></h2>
   <div class="barra-prog" role="img" aria-label="Cobertura del catálogo: ${M.porcentajeTexto(pct)}"><span style="width:${pct}%"></span></div>
   <details><summary><b>¿Qué incluye y cómo contamos?</b></summary><div class="pila" style="margin-top:10px"><p class="peq">Son todas las que salieron en inglés desde 1999 hasta hoy. Con las promociones, los kits y las subcolecciones hay <b>${exps.length} colecciones</b> y <b>${miles(C.cartas)} cartas</b>.</p>
   <div class="tabla" tabindex="0" role="region" aria-label="Colecciones disponibles y cargadas"><table><thead><tr><th>Grupo</th><th>Existen</th><th>Cargadas</th></tr></thead><tbody>
    <tr><td>Expansiones principales</td><td class="n">${C.principales}</td><td class="n">${n('principal')}</td></tr><tr><td>Expansiones especiales</td><td class="n">${C.especiales}</td><td class="n">${n('especial')}</td></tr>
    <tr><td>Cartas numeradas de esas expansiones</td><td class="n">${miles(C.numeradas)}</td><td class="n">${miles(num)}</td></tr>
    <tr><td>Subcolecciones (con su expansión)</td><td class="n">—</td><td class="n">${n('subcoleccion')}</td></tr><tr><td>Promociones</td><td class="n">—</td><td class="n">${n('promo')}</td></tr><tr><td>Kits y otros productos</td><td class="n">—</td><td class="n">${n('producto')}</td></tr></tbody></table></div>
    <p class="peq">Las promociones, las subcolecciones y los acabados (holográfica, reverse) no se suman a las ${C.expansiones} ni a sus cartas numeradas. Para promociones y kits no hay una lista oficial única, por eso no mostramos un total.</p>
    <p class="peq">De las ${miles(C.cartas)} cartas, ${miles(C.conRareza)} tienen rareza, ${miles(C.conIlustrador)} ilustrador y ${miles(C.conAcabados)} sus acabados. El resto no figura en las fuentes: son sobre todo energías y cartas de kits.</p>
    <p class="peq">Incompletas: ${inc.map(e => `<a class="enlace-t" href="#coleccion-${esc(e.id)}">${esc(e.nombre)}</a> (${e.total} de ${e.esperadas})`).join(' y ')}. No cargadas: ${esc(C.noCargadas.join(', '))}.</p>
    <p class="peq sub">Lista de expansiones: <a class="enlace-t" href="${esc(C.fuente.url)}" rel="noopener" target="_blank">${esc(C.fuente.nombre)}</a>, consultada el ${esc(fecha(C.fuente.consultado))}. Cartas: Pokémon TCG Data y TCGdex.</p>
   ${puedeInstalar() ? '<div class="fila"><button type="button" class="boton chico" data-accion="offline">Guardar todo para usar sin internet (15 MB)</button><p class="peq" id="off-txt" aria-live="polite"></p></div>' : ''}</div></details></section>`;
}
const opciones = (xs, sel) => xs.map(([v, t]) => `<option value="${esc(v)}" ${String(sel) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('');
V.colecciones = async (arg) => {
  if (arg === 'japon') { vistaCol = 'japon'; await extra('japon'); await extra('historia'); }
  else if (arg === 'digitales') { vistaCol = 'digitales'; await extra('digital'); }
  else if (vistaCol === 'japon' || vistaCol === 'digitales') vistaCol = 'todas';
  const exps = D.col.expansiones; const cab = t => `<div class="pila"><h1>Universo de cartas</h1>${vistaCol === 'todas' ? '' : guia('colecciones')}<p class="sub">${t}</p>${PESTANAS_COL(vistaCol)}`;
  if (vistaCol === 'japon') return `${cab('Expansiones japonesas, con su nombre original y su fecha en Japón. Japón y el resto del mundo tienen catálogos distintos.')}${vistaJapon()}</div>`;
  if (vistaCol === 'digitales') return `${cab('Colecciones del juego para celular Pokémon TCG Pocket. Sus cartas son digitales: no existen en papel y no van en tu álbum.')}${vistaDigital()}</div>`;
  if (vistaCol === 'destacadas') { const dest = exps.filter(x => x.prioritaria); return `${cab('Una selección para empezar.')}<section class="era"><h2>Destacadas <small>${dest.length} de ${exps.length} colecciones</small></h2><div class="lista-exp">${dest.map(e => tarjetaExp(e)).join('')}</div><button type="button" class="boton pri" data-vcol="todas">Ver las ${exps.length} colecciones</button></section></div>`; }
  const anios = [...new Set(exps.map(e => e.fecha.slice(0, 4)))]; const series = M.porSerie(exps).map(g => g.serie);
  return `${cab(`${exps.length} colecciones, ordenadas por año y por fecha de salida.`)}
  <div class="buscador"><label class="oculto" for="cat-q">Buscar un Pokémon, una colección, un código o un número</label><div class="campo">${icono('i-lupa')}<input id="cat-q" type="search" inputmode="search" autocomplete="off" placeholder="Pokémon, colección o número" value="${esc(Cat.q)}" aria-describedby="cat-ayuda"></div>
   <p class="peq sub" id="cat-ayuda">Por ejemplo: «Pikachu», «Delta Reign», «DLR 138» o «4/102».</p></div>
  <details class="panel filtros-det" ${innerWidth >= 768 || Cat.anio || Cat.serie || Cat.idioma || Cat.clase || Cat.orden === 'desc' ? 'open' : ''}><summary><b>Filtrar por año, serie, idioma o tipo</b></summary><div class="pila">
  <div class="chips" role="group" aria-label="Tipo de colección">${[['', 'Todas'], ['principal', 'Principales'], ['especial', 'Especiales'], ['promo', 'Promociones'], ['producto', 'Kits y otros'], ['subcoleccion', 'Subcolecciones']].map(([k, t]) => `<button type="button" class="chip" data-cclase="${k}" aria-pressed="${Cat.clase === k}">${t}</button>`).join('')}</div>
  <div class="filtros-cat"><label class="campo-sel"><span>Año</span><select id="cat-anio">${opciones([['', 'Todos'], ...anios.map(a => [a, a])], Cat.anio)}</select></label>
   <label class="campo-sel"><span>Serie</span><select id="cat-serie">${opciones([['', 'Todas'], ...series.map(x => [x, x])], Cat.serie)}</select></label>
   <label class="campo-sel"><span>Idioma</span><select id="cat-idioma">${opciones([['', 'Inglés'], ['es', 'También en español (Latinoamérica)'], ['ja', 'Japonés']], Cat.idioma)}</select></label>
   <label class="campo-sel"><span>Orden</span><select id="cat-orden">${opciones([['asc', 'Desde 1999'], ['desc', 'Más nuevas primero']], Cat.orden)}</select></label></div></div></details>
  ${cobertura()}
  <div class="fila cat-cuenta"><p id="cat-cuenta" aria-live="polite"></p><button type="button" class="boton chico" id="cat-limpiar" data-accion="cat-limpiar" hidden>Quitar filtros</button></div>
  <div class="pila" id="cat-lista"></div>${guia('colecciones')}</div>`;
};
async function pintarCatalogo() {
  const caja = $('#cat-lista'); if (!caja) return;
  document.querySelectorAll('[data-cclase]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cclase === Cat.clase));
  const base = M.filtrarExpansiones(D.col.expansiones, Cat); const q = Cat.q.trim();
  const cob = $('.cobertura'); if (cob) cob.hidden = !!q; // al buscar, los resultados quedan a la vista
  $('#cat-limpiar').hidden = !(q || Cat.anio || Cat.serie || Cat.idioma || Cat.clase);
  const col = n => `${miles(n)} ${n === 1 ? 'colección' : 'colecciones'}`;
  if (!q) {
    $('#cat-cuenta').textContent = col(base.length);
    caja.innerHTML = base.length ? M.porAnio(base, Cat.orden === 'desc').map(g => `<section class="era" id="anio-${g.anio}"><h2>${g.anio} <small>${col(g.lista.length)}</small></h2><div class="lista-exp">${g.lista.map(e => tarjetaExp(e, false)).join('')}</div></section>`).join('') : '<p class="vacio">No hay colecciones con esos filtros. Probá con otro año o tocá «Quitar filtros».</p>';
    return;
  }
  if (!Cat.plano) { $('#cat-cuenta').textContent = 'Buscando…'; try { const nombres = {}; D.pokedex.especies.forEach(e => nombres[e.n] = e.nombre); Cat.plano = M.aplanarIndice(await indiceCartas(), nombres); } catch (e) { $('#cat-cuenta').textContent = 'No se pudo cargar el buscador. Revisá la conexión.'; return; } if (Cat.q.trim() !== q || !$('#cat-lista')) return; }
  const dentro = {}; base.forEach(e => dentro[e.id] = e);
  const sets = M.buscarExpansiones(base, q), cartas = M.buscarCartas(Cat.plano, dentro, q);
  $('#cat-cuenta').textContent = `${col(sets.length)} y ${miles(cartas.length)} ${cartas.length === 1 ? 'carta' : 'cartas'}`;
  const sug = !sets.length && !cartas.length ? M.sugerirEspecies(D.pokedex.especies, q) : [];
  caja.innerHTML = `${sets.length ? `<section class="era"><h2>Colecciones</h2><div class="lista-exp">${sets.map(e => tarjetaExp(e)).join('')}</div></section>` : ''}
   ${cartas.length ? `<section class="era"><h2>Cartas <small>${cartas.length > Cat.mostrar ? `las primeras ${Cat.mostrar} de ${miles(cartas.length)}` : ''}</small></h2><div class="lista-res">${cartas.slice(0, Cat.mostrar).map(c => { const e = D.expPorId[c.set], t = (estado.col[c.id] || {}).c; return `<a class="res-carta" href="#carta-${esc(encodeURIComponent(c.id))}"><span class="res-num">${esc(c.num)}</span><span><b>${esc(c.nombre)}</b><span class="peq sub">${esc(e.nombre)} · ${e.fecha.slice(0, 4)} · ${esc(M.rareza(c.rar).es)}</span></span>${t ? `<span class="etq ok">✓ ${t > 1 ? '×' + t : 'La tengo'}</span>` : ''}</a>`; }).join('')}</div>${cartas.length > Cat.mostrar ? '<button type="button" class="boton" data-accion="cat-mas">Ver más cartas</button>' : ''}</section>` : ''}
   ${!sets.length && !cartas.length ? `<p class="vacio">No encontramos nada con «${esc(q)}».${sug.length ? ` ¿Quisiste decir ${sug.map(x => `<a class="enlace-t" href="#pokemon-${x.n}">${esc(x.nombre)}</a>`).join(', ')}?` : ' Probá con menos palabras.'}</p>` : ''}`;
}
function vistaDigital() {
  const d = D.digital;
  return `<section class="panel pila nota-jp"><p><b>${d.expansiones.length} colecciones digitales.</b> Van aparte porque no son cartas de papel.</p><p class="peq sub fuente">Fuente: <a class="enlace-t" href="${esc(d.fuente.url)}" rel="noopener" target="_blank">${esc(d.fuente.nombre)}</a>, consultada el ${esc(fecha(d.fuente.consultado))}.</p></section>
  ${M.porAnio(d.expansiones).map(g => `<section class="era"><h2>${g.anio} <small>${g.lista.length} ${g.lista.length === 1 ? 'colección' : 'colecciones'}</small></h2><div class="lista-exp">${g.lista.map(e => `<div class="exp jp"><span class="sigla" style="background:#E4DBFF" aria-hidden="true">${esc(e.id)}</span><div><b>${esc(e.nombre)}</b><span class="peq sub">${esc(fecha(e.fecha))} · ${miles(e.base + e.secretas)} cartas${e.secretas ? ` (${e.base} + ${e.secretas})` : ''}</span></div></div>`).join('')}</div></section>`).join('')}`;
}


const filtroAlbum = { modo: 'todo', ver: 'todas', vista: 'cartas' };
// «Todo» solo hace falta si la colección tiene algo más que su numeración (subcolecciones o artes alternativos).
const modoAlbum = e => filtroAlbum.modo === 'todo' && !tieneExtras(e) ? 'numerada' : filtroAlbum.modo;
V.coleccion = async (arg) => {
  const e = D.expPorId[arg]; if (!e) return V.noEncontrado();
  anotar('coleccion-' + e.id, e.nombre);
  const cartas = await cartasDe(e.id);
  const especies = [...new Set(cartas.flatMap(c => c.dex))].sort((a, b) => a - b);
  const verif = e.verificacion.length ? `<ul class="verif">${e.verificacion.map(v => `<li><span class="etq ${v.coincide ? 'ok' : 'no'}">${v.coincide ? '✓ coincide' : '✗ no coincide'}</span> ${esc(v.campo)}: ${esc(v.fuente)}${v.informe != null ? ` (informe: ${esc(v.informe)})` : ''}</li>`).join('')}</ul>` : '<p class="peq sub">Sin segunda fuente todavía: dato de una sola fuente, pendiente de verificación cruzada.</p>';
  return `${migas()}<div class="pila">
  <header class="album-cab"><div class="pila"><div class="fila">${siglaExp(e)}<div><h1>${esc(e.nombre)}</h1><p class="sub">${esc(e.serie)} · ${fecha(e.fecha)}${e.codigo ? ' · código ' + esc(e.codigo) : ''}</p>${e.latam ? `<p class="peq">En español de Latinoamérica: <b>${esc(e.latam.nombre)}</b> <span class="sub">(fuente: <a class="enlace-t" href="${esc(e.latam.url)}" rel="noopener" target="_blank">${esc(e.latam.fuente)}</a>)</span></p>` : ''}${e.orden ? `<p class="peq">Expansión N.º ${e.orden} de ${D.col.cobertura.expansiones}, por orden de salida · ${CLASE_EXP[e.clase]}</p>` : `<p class="peq">${CLASE_EXP[e.clase]}${e.padre ? ` de <a class="enlace-t" href="#coleccion-${esc(e.padre)}">${esc(D.expPorId[e.padre].nombre)}</a>` : ''}</p>`}${e.esperadas > e.total ? `<p class="peq nota-rev"><b>Colección incompleta.</b> Cargamos ${e.total} de ${e.esperadas} cartas: las demás no están en la fuente todavía.</p>` : ''}${e.revision ? `<p class="peq nota-rev"><b>Dato en revisión.</b> ${esc(e.revision.texto)}</p>` : ''}</div></div>
   <button type="button" class="boton pri ir-cartas" data-accion="ir-album">${icono('i-cols')}Ver las cartas</button>
   <div class="cifras c4"><div class="cifra"><b>${e.base}</b><span>cartas base</span></div><div class="cifra"><b>${e.secretas}</b><span>cartas secretas</span></div><div class="cifra"><b>${e.numeradas}</b><span>numeradas en total</span></div><div class="cifra"><b>${e.especies}</b><span>especies distintas</span></div></div>
   ${desgloseExp(e)}
   <details class="panel" ${adulto() ? 'open' : ''}><summary><b>Más datos de la colección</b></summary><div class="cifras" style="margin-top:12px"><div class="cifra"><b>${e.pokemon}</b><span>cartas de Pokémon</span></div><div class="cifra"><b>${e.entrenador}</b><span>de Entrenador</span></div><div class="cifra"><b>${e.energia}</b><span>de Energía</span></div><div class="cifra"><b>${e.holo ?? '—'}</b><span>${e.holo ? 'holográficas' : 'holográficas: sin dato'}</span></div></div>
    <p class="peq" style="margin-top:10px">Idiomas cargados: ${esc(e.idiomas.join(', '))}. Los acabados de cada carta (normal, holográfica, reverse) están en su ficha y no se suman al total.</p>
    <h3 style="margin-top:12px">Verificación</h3>${verif}<p class="peq sub">Fuente: ${e.fuente.sha256 ? `Pokémon TCG Data, ${esc(e.fuente.archivo)} (sha256 ${esc(e.fuente.sha256)}), consultado el 3/12/2026` : `${esc(e.fuente.archivo)}, consultado el ${esc(fecha(e.fuente.consultado))}`}${e.ampliada ? `. ${e.ampliada.cartas} cartas más, de TCGdex (${esc(fecha(e.ampliada.consultado))})` : ''}.</p></details></div>
   <section class="panel pila" aria-labelledby="h-prog"><h2 id="h-prog">Mi álbum de ${esc(e.nombre)}</h2>
    <div class="chips" role="group" aria-label="Qué querés completar">${Object.entries(M.MODALIDADES).filter(([k]) => k !== 'todo' || tieneExtras(e)).map(([k, m]) => `<button type="button" class="chip" data-modo="${k}" aria-pressed="${modoAlbum(e) === k}">${esc(m.nombre)}</button>`).join('')}</div>
    <p class="peq sub" id="modo-texto"></p><div class="barra-prog" id="barra"><span></span></div><p id="prog-texto" aria-live="polite"><b></b></p>
    </section></header>
  <section class="pila" aria-labelledby="h-album"><div class="fila" style="justify-content:space-between"><h2 id="h-album">Marcá tus cartas</h2><a class="chip" href="#rarezas-${esc(e.id)}">★ Rarezas de esta colección</a></div><p class="nota">Tocá <b>«+ La tengo»</b> debajo de cada carta que tengas. Si tenés repetidas, tocalo otra vez; con <b>«−»</b> sacás una. Se guarda solo y lo ves en «Mi colección».</p>
   <div class="chips" role="group" aria-label="Filtrar cartas">${[['todas', 'Todas'], ['tengo', 'Las que tengo'], ['faltan', 'Me faltan'], ['repetidas', 'Repetidas'], ['favoritas', 'Favoritas'], ['pendientes', 'Por identificar']].map(([k, t]) => `<button type="button" class="chip" data-ver="${k}" aria-pressed="${filtroAlbum.ver === k}">${t}<span class="n-filtro" data-n="${k}"></span></button>`).join('')}</div>
   <div class="fila vista-album" role="group" aria-label="Cómo ver el álbum"><button type="button" class="chip" data-valbum="cartas" aria-pressed="${filtroAlbum.vista === 'cartas'}">Ver las cartas</button><button type="button" class="chip" data-valbum="numeros" aria-pressed="${filtroAlbum.vista === 'numeros'}">Ver solo los números</button></div>
   <div class="grilla-cartas" id="album" data-set="${esc(e.id)}"></div></section>
  <section class="panel pila" aria-labelledby="h-esp"><h2 id="h-esp">Pokémon de esta colección (${especies.length})</h2><div class="fila">${especies.map(n => D.espPorN[n] ? `<a class="chip" href="#pokemon-${n}">${esc(D.espPorN[n].nombre)}</a>` : '').join('')}</div></section></div>`;
};
async function pintarAlbum() {
  const caja = $('#album'); if (!caja) return;
  const e = D.expPorId[caja.dataset.set]; const cartas = await cartasDe(e.id); const modo = modoAlbum(e);
  const enAlcance = M.alcance(cartas, e, modo, estado.col);
  const p = M.progreso(enAlcance, estado.col);
  $('#modo-texto').textContent = M.MODALIDADES[modo].texto;
  $('#barra span').style.width = p.pct + '%';
  $('#barra').setAttribute('role', 'img'); $('#barra').setAttribute('aria-label', `Progreso ${M.porcentajeTexto(p.pct)}`);
  $('#prog-texto b').textContent = p.total ? `Tengo ${p.tengo} de ${p.total} · me faltan ${p.faltan} · ${M.porcentajeTexto(p.pct)}` : 'Todavía no marcaste favoritas en esta colección.';
  const f = filtroAlbum.ver;
  const pasa = { todas: () => true, tengo: r => r.c > 0, faltan: r => !(r.c > 0), repetidas: r => r.c > 1, favoritas: r => r.f, pendientes: r => r.p };
  const con = k => enAlcance.filter(c => pasa[k](estado.col[c.id] || {}));
  document.querySelectorAll('.n-filtro').forEach(x => { x.textContent = ` (${con(x.dataset.n).length})`; });
  const vis = con(f); const numeros = filtroAlbum.vista === 'numeros';
  caja.classList.toggle('solo-numeros', numeros);
  // Por número oficial: primero la numeración base, después las secretas y al final las subcolecciones.
  const grupos = new Map(); ['', 'sec'].forEach(k => grupos.set(k, []));
  vis.forEach(c => { const k = c.g || ''; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); });
  const llenos = [...grupos].filter(([, l]) => l.length);
  const hueco = c => { const r = estado.col[c.id] || {}; const t = r.c > 0; const nombre = `${esc(c.nombre)} ${esc(c.num)}`;
    if (numeros) return `<a class="hueco celda-num ${t ? (r.c > 1 ? 'rep' : 'si') : 'no'}" href="#carta-${esc(encodeURIComponent(c.id))}" title="${nombre}"><b>${esc(c.num)}</b><span class="peq" aria-hidden="true">${t ? (r.c > 1 ? '×' + r.c : '✓') : '·'}</span><span class="oculto"> ${esc(c.nombre)}${t ? (r.c > 1 ? `, tengo ${r.c}` : ', la tengo') : ', me falta'}</span></a>`;
    return `<div class="hueco ${t ? '' : 'falta'}"><a href="#carta-${esc(encodeURIComponent(c.id))}" ><span class="oculto">${nombre}${t ? ', la tengo' : ', me falta'}</span>${sellos(r)}${cartaImg(c, false, true)}</a><span class="num"><span>${esc(c.num)}</span>${c.sec ? '<span title="Secreta">★</span>' : ''}</span><span class="marcas"><button type="button" class="marcar" data-marcar="${esc(c.id)}" aria-pressed="${t}">${t ? `✓ ${r.c}` : '+ La tengo'}<span class="oculto">${t ? ` ${r.c === 1 ? 'copia' : 'copias'}` : ''}: ${nombre}${t ? ' (sumar otra)' : ''}</span></button>${t ? `<button type="button" class="marcar menos" data-quitar="${esc(c.id)}">−<span class="oculto"> Sacar una: ${nombre}</span></button>` : ''}</span></div>`; };
  caja.innerHTML = vis.length ? llenos.map(([k, l]) => `${llenos.length > 1 || k ? `<h3 class="grupo-cartas">${esc(M.grupoCarta({ g: k }))} <small>${l.length}</small></h3>` : ''}${l.map(hueco).join('')}`).join('') : '<p class="vacio">No hay cartas con este filtro.</p>';
}


V.carta = async (arg) => {
  const m = /^(.+?)-([^-]+)$/.exec(arg); if (!m) return V.noEncontrado();
  const set = m[1]; const e = D.expPorId[set]; if (!e) return V.noEncontrado();
  const cartas = await cartasDe(set); const i = cartas.findIndex(c => c.id === arg); if (i < 0) return V.noEncontrado();
  const c = cartas[i]; const r = M.rareza(c.rar); const reg = estado.col[c.id] || {};
  anotar('carta-' + c.id, `${c.nombre} ${c.num}`);
  const coste = arr => `<span class="coste" aria-label="Energías: ${esc(arr.map(x => M.ENERGIAS[x] || x).join(', ') || 'ninguna')}">${arr.map(x => `<i style="background:${(COLOR_ENERGIA[x] || ['#ddd'])[0]}" title="${esc(M.ENERGIAS[x] || x)}">${esc((M.ENERGIAS[x] || x)[0])}</i>`).join('')}</span>`;
  const dr = arr => arr.length ? arr.map(([t, v]) => `${esc(M.ENERGIAS[t] || t)} ${esc(v)}`).join(', ') : 'No tiene';
  const VAR = ['Normal', 'Holográfica', 'Reverse holo', '1.ª edición', 'Otra variante'];
  const ant = cartas[i - 1], sig = cartas[i + 1];
  return `${migas()}<article class="carta-ficha"><div class="carta-grande">${cartaImg(c, true)}<p class="peq sub" style="margin-top:6px">${c.img ? 'Imagen de referencia de un servidor público de cartas. © The Pokémon Company. Si no se ve, falta conexión o el navegador la bloquea.' : 'Todavía no hay una imagen de esta carta en las fuentes que usamos. Los datos sí están comprobados.'}</p></div>
  <div class="pila"><header class="pila"><p class="sub"><b>${esc(M.SUPERTIPO[c.sup] || '')}</b>${c.sub.length ? ' · ' + esc(c.sub.map(x => M.SUBTIPOS[x] || x).join(', ')) : ''}</p><h1>${esc(c.nombre)}</h1>
   <div class="fila"><a class="chip" href="#coleccion-${esc(e.id)}">${esc(e.nombre)} · ${e.fecha.slice(0, 4)}</a><span class="etq">N.º ${esc(c.num)} de ${e.base}${c.g ? ` (${esc(({ sec: 'secreta', alt: 'arte alternativo', ene: 'energía sin numerar' })[c.g] || c.g)})` : ''}</span></div></header>
   ${(() => { const x = datosEscaneo(c, e); const t = `${x.texto} Su rareza es: ${r.es}.`; return `<section class="panel pila lupi-dice" aria-labelledby="h-bruni">${icono('lupi', 'class="lupi-chico"')}<div class="pila"><h2 id="h-bruni">Bruni te cuenta</h2><p>${esc(t)}</p><div class="fila"><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(t)}">${icono('i-voz')}Escuchar</button></div></div></section>`; })()}
   <section class="panel pila" aria-labelledby="h-mia"><h2 id="h-mia">En mi colección</h2>
    <div class="contador"><button type="button" class="boton" data-copias="-1" aria-label="Quitar una copia">−</button><output id="copias" aria-live="polite">${reg.c || 0}</output><button type="button" class="boton ok" data-copias="1" aria-label="Sumar una copia">+</button><span class="sub" id="copias-txt">${reg.c > 1 ? 'copias (repetida)' : reg.c === 1 ? 'copia' : 'me falta'}</span></div>
    <div class="fila"><button type="button" class="boton" data-flag="f" aria-pressed="${!!reg.f}">♥ Favorita</button><button type="button" class="boton" data-flag="p" aria-pressed="${!!reg.p}">? Por identificar</button></div>
    <fieldset style="border:0;padding:0;margin:0"><legend class="peq"><b>Variantes que tengo</b> (las marcás vos)</legend><div class="fila">${VAR.map(v => `<button type="button" class="chip" data-var="${esc(v)}" aria-pressed="${(reg.v || []).includes(v)}">${esc(v)}</button>`).join('')}</div></fieldset></section>
   ${cajaPrecio(c.id, true)}
   <section class="panel pila" aria-labelledby="h-revisar"><h2 id="h-revisar">Revisar mi carta</h2>${estado.cons[c.id] && estado.cons[c.id].n ? `<p>Estado que marcaste: <b>${estado.cons[c.id].pct} %</b>, se parece a un <b>PSA ${estado.cons[c.id].n}</b> <span class="sub peq">(estimación, no es una nota oficial)</span></p>` : ''}<div class="fila"><a class="boton" href="#estado-${esc(encodeURIComponent(c.id))}">¿En qué estado está?</a><a class="boton" href="#original-${esc(encodeURIComponent(c.id))}">¿Es original?</a></div></section>
   <section class="panel pila" aria-labelledby="h-datos"><h2 id="h-datos">Cómo es esta carta</h2><dl class="dl">
    <dt>Rareza</dt><dd>${esc(r.es)}${r.oficial && adulto() ? ` <span class="sub">(${esc(r.oficial)})</span>` : ''}<br><span class="peq sub">${esc(r.claseTexto)}</span></dd>
    ${c.ps ? `<dt>Puntos de salud</dt><dd>${esc(c.ps)} PS</dd>` : ''}${c.tipos.length ? `<dt>Tipo de energía</dt><dd>${coste(c.tipos)} ${esc(c.tipos.map(t => M.ENERGIAS[t] || t).join(', '))}</dd>` : ''}
    ${c.sup === 'P' ? `<dt>Debilidad</dt><dd>${dr(c.deb)}</dd><dt>Resistencia</dt><dd>${dr(c.res)}</dd><dt>Retirada</dt><dd>${c.ret ?? 0} ${c.ret === 1 ? 'energía' : 'energías'}</dd>` : ''}
    <dt>Acabados</dt><dd>${c.var ? esc([...c.var].map(x => M.ACABADOS[x]).join(', ')) + '<br><span class="peq sub">Según TCGdex. Es la misma carta impresa de otra forma: no suma en el total.</span>' : 'Sin dato en las fuentes'}</dd>
    ${c.evo ? `<dt>Evoluciona de</dt><dd>${esc(c.evo)}</dd>` : ''}<dt>Ilustración</dt><dd>${c.artista ? esc(c.artista) : 'Sin dato en las fuentes'}</dd></dl>
    ${c.sup === 'P' ? '<p class="nota">Debilidad y resistencia salen de <b>esta carta</b>, no del tipo del Pokémon en los videojuegos.</p>' : ''}
    ${c.habs.map(h => `<div class="ataque"><b>${esc(h.n)}</b><span class="peq sub">${esc(h.tipo || 'Habilidad')}</span>${adulto() ? `<p class="peq">${esc(h.t)}</p>` : ''}</div>`).join('')}
    ${c.ataques.map(a => `<div class="ataque"><div class="fila">${coste(a.coste)}<b>${esc(a.n)}</b><b>${esc(a.d)}</b></div>${adulto() && a.t ? `<p class="peq">${esc(a.t)}</p>` : ''}</div>`).join('')}
    ${(c.ataques.length || c.habs.length) && adulto() ? '<p class="peq sub">Textos de la carta en inglés, como en la fuente.</p>' : ''}</section>
   ${c.dex.length ? `<section class="panel pila" aria-labelledby="h-poke"><h2 id="h-poke">El Pokémon de esta carta</h2><div class="pila">${c.dex.map(n => D.espPorN[n]).filter(Boolean).map(x => `<a class="esp" href="#pokemon-${x.n}">${fotoEspecie(x)}<div><span class="num">N.º ${n3(x.n)} · Generación ${ROMANO[x.gen]}</span><span class="nm">${esc(x.nombre)}</span><span class="peq sub">Ver su ficha y todas sus cartas</span></div></a>`).join('')}</div></section>` : ''}
   <section class="panel"><h2>¿Qué tan fácil es que salga?</h2><p class="sub" style="margin-top:6px">The Pokémon Company no publica cuántas veces sale cada carta en los sobres, así que BRUNI no muestra probabilidades. Lo que sí sabemos es su rareza, que está impresa en la carta.</p></section>
   <nav class="pasos" aria-label="Otras cartas de la colección">${ant ? `<a class="boton" href="#carta-${esc(encodeURIComponent(ant.id))}">← ${esc(ant.num)} ${esc(ant.nombre)}</a>` : '<span></span>'}${sig ? `<a class="boton" href="#carta-${esc(encodeURIComponent(sig.id))}">${esc(sig.num)} ${esc(sig.nombre)} →</a>` : ''}</nav>
  </div></article>`;
};

V.album = () => {
  const ids = Object.keys(estado.col).filter(id => estado.col[id].c > 0 || estado.col[id].f || estado.col[id].p);
  const porSet = {};
  ids.forEach(id => { const s = id.slice(0, id.lastIndexOf('-')); (porSet[s] = porSet[s] || []).push(id); });
  const tengo = ids.filter(id => estado.col[id].c > 0);
  const rep = ids.filter(id => estado.col[id].c > 1).length, fav = ids.filter(id => estado.col[id].f).length;
  const sets = Object.keys(porSet).map(s => D.expPorId[s]).filter(Boolean).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return `<div class="pila"><h1>Mi colección</h1>${guia('album')}
${tengo.length ? `  <div class="fila"><a class="boton pri" href="#escanear">${icono('i-cam')}Escanear una carta</a><a class="boton" href="#carrito">${icono('i-carrito')}Mi carrito</a><a class="boton" href="#kanto">Álbum Pokémon 151</a></div>
  <div class="cifras c4"><div class="cifra"><b>${miles(tengo.length)}</b><span>cartas distintas</span></div><div class="cifra"><b>${miles(tengo.reduce((a, id) => a + estado.col[id].c, 0))}</b><span>copias en total</span></div><div class="cifra"><b>${rep}</b><span>repetidas</span></div><div class="cifra"><b>${fav}</b><span>favoritas</span></div></div>
` : ''}  <section class="panel pila marcar-cartas" aria-labelledby="h-marcar"><h2 id="h-marcar">Marcar las cartas que tengo</h2>
   <p>Elegí una colección, buscá tu carta y tocá <b>«+ La tengo»</b>. Si tenés más de una, tocalo otra vez.</p>
   <div class="fila">${D.col.expansiones.filter(x => x.prioritaria).map(x => { const n = Object.keys(estado.col).filter(id => id.startsWith(x.id + '-') && estado.col[id].c > 0).length; return `<a class="boton" href="#coleccion-${esc(x.id)}">${esc(x.nombre)}${n ? ` · tengo ${n}` : ''}</a>`; }).join('')}<a class="boton pri" href="#colecciones">Ver las ${D.col.expansiones.length} colecciones</a></div></section>
${tengo.length ? '' : `  <div class="fila"><a class="boton pri" href="#escanear">${icono('i-cam')}Escanear una carta</a><a class="boton" href="#carrito">${icono('i-carrito')}Mi carrito</a><a class="boton" href="#kanto">Álbum Pokémon 151</a></div>
  <div class="cifras c4"><div class="cifra"><b>${miles(tengo.length)}</b><span>cartas distintas</span></div><div class="cifra"><b>${miles(tengo.reduce((a, id) => a + estado.col[id].c, 0))}</b><span>copias en total</span></div><div class="cifra"><b>${rep}</b><span>repetidas</span></div><div class="cifra"><b>${fav}</b><span>favoritas</span></div></div>
`}
  ${sets.length ? `<section class="era"><h2>Mis colecciones</h2><div class="lista-exp">${sets.map(tarjetaExp).join('')}</div></section>` :
    `<section class="panel pila" style="text-align:center;justify-items:center">${icono('lupi', 'style="width:96px;height:96px"')}<h2>Tu álbum está vacío</h2><p>Entrá a una colección y tocá <b>+ La tengo</b> en cada carta que tengas.</p><a class="boton pri" href="#colecciones">Elegir una colección</a></section>`}
  <p class="peq sub">Tu álbum se guarda solo en este dispositivo. Podés hacer una copia en Más → Copia de seguridad.</p></div>`;
};

V.mas = () => {
  const g = D.pokedex.generaciones;
  const informe = [151, 100, 135, 107, 156, 72, 88, 96, 120];
  const sw = puedeInstalar();
  return `<div class="pila"><h1>Más</h1>
  <nav class="fila mas-areas" aria-label="Otras áreas"><a class="boton" href="#historia">${icono('i-reloj')}Historia</a><a class="boton" href="#academia">${icono('i-gorro')}Academia</a><a class="boton" href="#jugar">${icono('i-jugar')}Jugar TCG</a></nav><div class="dos">
  <section class="panel pila" aria-labelledby="h-aj"><h2 id="h-aj">Ajustes</h2><form class="form-aj" id="ajustes">
   <div><label for="aj-apodo">Apodo</label><br><input type="text" id="aj-apodo" maxlength="20" value="${esc(estado.aj.apodo)}" autocomplete="off"></div>
   <div><label for="aj-modo">Modo</label><br><select id="aj-modo"><option value="nino" ${estado.aj.modo === 'nino' ? 'selected' : ''}>Infantil (simple)</option><option value="adulto" ${adulto() ? 'selected' : ''}>Avanzado (para adultos)</option></select></div>
   <div><label for="aj-tema">Colores</label><br><select id="aj-tema"><option value="auto">Como el dispositivo</option><option value="light" ${estado.aj.tema === 'light' ? 'selected' : ''}>Claro</option><option value="dark" ${estado.aj.tema === 'dark' ? 'selected' : ''}>Oscuro</option></select></div>
   <div><label for="aj-texto">Tamaño de letra</label><br><select id="aj-texto"><option value="normal">Normal</option><option value="grande" ${estado.aj.texto === 'grande' ? 'selected' : ''}>Grande</option></select></div>
   <div><label for="aj-ahorro">Ahorro de datos</label><br><select id="aj-ahorro" aria-describedby="aj-ahorro-ayuda"><option value="auto">Automático</option><option value="si" ${estado.aj.ahorro === 'si' ? 'selected' : ''}>Activado</option><option value="no" ${estado.aj.ahorro === 'no' ? 'selected' : ''}>Desactivado</option></select><br><span class="peq sub" id="aj-ahorro-ayuda">Activado: las listas usan imágenes chicas y gastan mucho menos internet. Automático: se activa solo si el celular pide ahorrar datos.</span></div>
   <label class="cambio"><input type="checkbox" id="aj-voz" ${estado.aj.voz ? 'checked' : ''}> Leer en voz alta con el botón Escuchar</label></form></section>
  <section class="panel pila" aria-labelledby="h-off"><h2 id="h-off">Instalar y usar sin conexión</h2>
   ${sw ? `<p>Esta web se puede instalar como app. En iPhone: Compartir → <b>Agregar a inicio</b>. En Android, Windows y Mac: menú del navegador → <b>Instalar app</b>.</p><p class="sub peq">La Pokédex y las colecciones ya quedan guardadas. Las cartas de cada colección se guardan al abrirla.</p><button type="button" class="boton pri" data-accion="offline">Guardar todas las colecciones (15 MB)</button><p class="peq" id="off-txt" aria-live="polite"></p><button type="button" class="boton" data-accion="offline-img">Guardar imágenes de mis colecciones</button><p class="peq" id="off-img" aria-live="polite"></p>` :
    '<p>Esta vista previa funciona con conexión. La versión instalable (con todo guardado para usar sin internet) está lista y se activa cuando la web se publique en un sitio propio.</p>'}</section>
  <section class="panel pila" aria-labelledby="h-copia"><h2 id="h-copia">Copia de seguridad</h2><p class="peq">${sw ? 'Guardá tu álbum en un archivo para pasarlo a otro dispositivo.' : 'En la versión instalable podés descargar tu álbum en un archivo. Acá podés cargar una copia.'}</p>
   <div class="fila">${sw ? '<button type="button" class="boton" data-accion="exportar">Descargar copia</button>' : ''}<label class="boton" for="importar">Cargar copia</label><input type="file" id="importar" accept="application/json" class="oculto"></div><div id="confirmar-copia" hidden class="nota"><p></p><div class="fila" style="margin-top:8px"><button type="button" class="boton" data-accion="copia-si">Sí, cargar la copia</button><button type="button" class="boton" data-accion="copia-no">No, dejar mi álbum</button></div></div><p class="peq" id="copia-txt" aria-live="polite"></p>
   <button type="button" class="boton" data-accion="borrar">Borrar mi álbum</button><div id="confirmar" hidden class="nota"><p>¿Seguro? Se borran todas las cartas marcadas.</p><div class="fila" style="margin-top:8px"><button type="button" class="boton" data-accion="borrar-si">Sí, borrar</button><button type="button" class="boton" data-accion="borrar-no">No</button></div></div></section>
  <section class="panel pila" aria-labelledby="h-priv"><h2 id="h-priv">Privacidad para familias</h2>
   <ul class="priv-lista"><li>No hace falta crear una cuenta, y BRUNI no pide nombre real, correo ni edad.</li><li>No hay publicidad, chat ni compras.</li>
   <li>El álbum, los juegos, los diplomas y el nombre del jugador quedan guardados solo en este dispositivo.</li>
   <li>El escáner pide la cámara solo cuando lo abrís, y lee la carta en el mismo dispositivo: la foto no se sube ni se guarda.</li>
   <li>Las imágenes de las cartas y de los Pokémon se cargan desde servidores de imágenes públicos, como cualquier página web.</li>
   <li>Para mostrar cuánto vale una carta, BRUNI le pide a TCGdex el precio de esa carta (solo cuál es, nunca la foto ni datos del chico). El carrito no compra ni vende nada y queda en este dispositivo.</li>
   <li>${CONTEO ? 'Se cuentan las visitas a cada sección de forma anónima (sin datos personales). Si el navegador tiene activado «No rastrear», no se cuentan.' : 'No se cuentan visitas ni se usa ningún rastreador.'}</li></ul>
   <button type="button" class="boton" data-accion="borrar-todo">Borrar todo el progreso</button><div id="confirmar-todo" hidden class="nota"><p>¿Seguro? Se borran el álbum, los juegos, los diplomas, las preguntas de IQ Bruno y los ajustes de este dispositivo. No se puede deshacer.</p><div class="fila" style="margin-top:8px"><button type="button" class="boton" data-accion="borrar-todo-si">Sí, borrar todo</button><button type="button" class="boton pri" data-accion="borrar-todo-no">No, volver</button></div></div></section>
  <section class="panel pila" aria-labelledby="h-ver"><h2 id="h-ver">Para los grandes: datos comprobados</h2><div class="tabla" tabindex="0" role="region" aria-label="Tabla de generaciones"><table><caption class="oculto">Generaciones: informe frente a PokéAPI</caption><thead><tr><th>Gen.</th><th>Región</th><th>Informe</th><th>PokéAPI</th><th></th></tr></thead><tbody>${g.map((x, i) => `<tr><td>${ROMANO[x.gen]}</td><td>${esc(x.region)}</td><td class="n">${informe[i]}</td><td class="n">${x.especies}</td><td>${informe[i] === x.especies ? '<span class="etq ok">✓</span>' : '<span class="etq no">✗</span>'}</td></tr>`).join('')}<tr><td colspan="2"><b>Total</b></td><td class="n"><b>1025</b></td><td class="n"><b>${g.reduce((a, x) => a + x.especies, 0)}</b></td><td></td></tr></tbody></table></div>
   <p class="peq sub">Las ${D.col.cobertura.expansiones} expansiones en inglés se cruzaron una por una con la lista de Bulbapedia (cartas base, secretas y fecha) y carta por carta con TCGdex (número y nombre). Detalle en cada colección.</p></section>
  <section class="panel pila" aria-labelledby="h-fu"><h2 id="h-fu">Para los grandes: de dónde salen los datos</h2><ul class="peq">
   <li><b>Pokédex:</b> ${esc(D.pokedex.fuente.nombre)}, commit ${esc(D.pokedex.fuente.commit.slice(0, 10))}, consultado el 3/12/2026.</li>
   ${D.col.fuentes.map(f => `<li><b>${esc(f.nombre)}:</b> ${esc(f.nota)}</li>`).join('')}
   <li><b>Imágenes de Pokémon:</b> ilustraciones oficiales servidas por el repositorio PokeAPI/sprites. <b>Imágenes de cartas y logos:</b> images.pokemontcg.io. Se muestran como referencia para uso personal y familiar; no se copian ni se redistribuyen. © Nintendo, Creatures, GAME FREAK y The Pokémon Company.</li></ul></section>
  <section class="panel pila"><h2>Fuentes y verificación de datos</h2><p>Qué comprobamos y de dónde sale cada dato, con su fuente.</p><a class="boton" href="#fuentes">Ver fuentes y verificación</a></section>
  <section class="panel pila"><h2>Acerca de</h2><p>BRUNI Pokémon v${VERSION} · Seis áreas: Pokédex, Historia, Universo de cartas, Mi colección, Academia y Jugar TCG. Proyecto personal y familiar, sin publicidad ni compras.</p></section>
  </div></div>`;
};
const PRONTO = {
  escaner: { t: 'Escanear una carta', p: 'El escáner ya funciona: sacale una foto a tu carta y Bruni te muestra cuál puede ser para guardarla en tu álbum.', a: '#escanear', b: 'Abrir el escáner' },
  academia: { t: 'La Academia ya está abierta', p: 'Aprendé los tipos, las reglas de las cartas paso a paso y jugá tu primera partida con ayuda de Bruni.', a: '#academia', b: 'Ir a la Academia' }
};
/* ---------- Escáner: foto → lector de texto local → identificación en el catálogo ---------- */
V.escanear = () => `<div class="pila"><h1>Escanear una carta</h1>
  <section class="panel pila esc-guia"><div class="fila" style="flex-wrap:nowrap;align-items:flex-start">${icono('lupi', 'style="width:72px;height:72px;flex:none"')}<div class="pila" style="gap:6px"><p><b>Poné la carta sobre una mesa, con buena luz, y sacale una foto de frente.</b></p><p class="peq sub">Que se vean el nombre arriba y el número abajo (por ejemplo 58/102). Sin flash, para que no brille.</p></div></div>
   <div class="fila">${camaraPosible() ? `<button type="button" class="boton pri" data-accion="cam-abrir">${icono('i-cam')}Abrir la cámara</button><label class="boton" for="foto-camara">Cámara del celular</label>` : `<label class="boton pri" for="foto-camara">${icono('i-cam')}Sacar foto</label>`}<input type="file" id="foto-camara" accept="image/*" capture="environment" class="oculto"><label class="boton" for="foto-galeria">Elegir de mis fotos</label><input type="file" id="foto-galeria" accept="image/*" class="oculto"><a class="boton" href="#carrito">${icono('i-carrito')}Mi carrito</a></div><p class="peq sub">Cuando Bruni encuentra la carta te dice cuánto vale (promedio de TCGplayer y Cardmarket) y podés agregarla a tu carrito.</p></section>
  <section class="pila esc-camara" id="esc-camara" hidden aria-label="Cámara"></section>
  <section class="pila" id="esc-estado" aria-live="polite"></section>
  <div class="fila"><a class="boton" href="#original">¿Es original? Pruebas para revisar una carta</a></div>
  <p class="peq sub">La foto no sale de este dispositivo: BRUNI la lee acá mismo. La primera vez descarga el lector de texto (unos 23 MB) y después funciona sin internet.</p></div>`;
const Escaner = { listo: null, catalogo: null };
function cargarScript(src) { return new Promise((ok, mal) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => mal(new Error(src)); document.head.append(sc); }); }
async function catalogoCompleto(paso) {
  if (Escaner.catalogo) return Escaner.catalogo;
  const lista = []; let n = 0;
  for (const e of D.col.expansiones) { const cs = await cartasDe(e.id); cs.forEach(c => lista.push({ id: c.id, set: e.id, num: c.num, nombre: c.nombre, dex: c.dex, ps: c.ps, ataques: c.ataques, habs: c.habs })); paso(++n, D.col.expansiones.length); }
  return (Escaner.catalogo = lista);
}
function lienzo(fuente, w, h, lado) { const k = Math.min(1, lado / Math.max(w, h)); const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(fuente, 0, 0, c.width, c.height); return c; }
// Estira la luz de la foto (fotos oscuras o lavadas): del 2 % más oscuro al 2 % más claro pasa a ocupar toda la escala.
function nivelar(c) {
  const g = c.getContext('2d', { willReadFrequently: true }); const im = g.getImageData(0, 0, c.width, c.height); const d = im.data;
  const h = new Uint32Array(256); for (let i = 0; i < d.length; i += 16) h[(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) | 0]++;
  let n = 0; for (const x of h) n += x; let lo = 0, hi = 255, acc = 0;
  for (let k = 0; k < 256; k++) { acc += h[k]; if (acc > n * .02) { lo = k; break; } }
  acc = 0; for (let k = 255; k >= 0; k--) { acc += h[k]; if (acc > n * .02) { hi = k; break; } }
  if (hi - lo > 200 || hi <= lo) return c;
  const f = 255 / (hi - lo); for (let i = 0; i < d.length; i += 4) { d[i] = (d[i] - lo) * f; d[i + 1] = (d[i + 1] - lo) * f; d[i + 2] = (d[i + 2] - lo) * f; }
  g.putImageData(im, 0, 0); return c;
}
// Partes de la foto donde puede estar la carta: la foto entera y recortes centrados cada vez más chicos (por si la carta
// quedó lejos). Cada recorte sale de la foto original, con toda su resolución.
function recortesFoto(bmp) {
  const W = bmp.width, H = bmp.height; const L = [{ x: 0, y: 0, w: W, h: H }];
  for (const f of [.72, .52, .38, .28]) { const h = Math.min(H, Math.max(W, H) * f), w = Math.min(W, h * .716 * 1.3); L.push({ x: (W - w) / 2, y: (H - h) / 2, w, h }); }
  return L;
}
function recortar(bmp, z, lado) { const k = Math.min(2, lado / Math.max(z.w, z.h)); const c = document.createElement('canvas'); c.width = Math.round(z.w * k); c.height = Math.round(z.h * k); c.getContext('2d').drawImage(bmp, z.x, z.y, z.w, z.h, 0, 0, c.width, c.height); return c; }
const RANGO_CONF = { alta: 3, media: 2, baja: 1, 'sin-resultado': 0 };
const mejorResultado = (a, b) => !a ? b : (RANGO_CONF[b.r.confianza] - RANGO_CONF[a.r.confianza] || ((b.r.candidatas[0] || {}).puntaje || 0) - ((a.r.candidatas[0] || {}).puntaje || 0)) > 0 ? b : a;
async function escanearFoto(file) {
  const caja = $('#esc-estado'); if (!caja) return;
  const msg = (t, extra = '') => { caja.innerHTML = `<div class="panel pila"><p><b>${esc(t)}</b></p>${extra}</div>`; };
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { msg('No pude abrir esa foto. Probá con otra.'); return; }
  try {
    if (!Escaner.listo) { msg('Preparando el lector de cartas…'); Escaner.listo = cargarScript('escaner/escaner.js'); }
    await Escaner.listo;
    const foto = lienzo(bmp, bmp.width, bmp.height, 1600);
    const chica = lienzo(foto, foto.width, foto.height, 800); const d = chica.getContext('2d').getImageData(0, 0, chica.width, chica.height);
    const q = window.BruniEscaner.assessQuality({ data: d.data, width: d.width, height: d.height }, Math.max(foto.width, foto.height));
    const consejo = q.verdict === 'repetir' ? `<p class="nota">${esc((q.checks.find(c => c.level === 'bad') || {}).tip || 'La foto salió difícil de leer. Si no la encuentro, probá con más luz.')}</p>` : '';
    msg('Preparando las colecciones…', `<div class="barra-prog"><span id="esc-barra" style="width:2%"></span></div><p class="peq sub" id="esc-paso"></p>`);
    const cat = await catalogoCompleto((n, t) => { const b = $('#esc-barra'); if (b) b.style.width = Math.round(n / t * 100) + '%'; const x = $('#esc-paso'); if (x) x.textContent = `${n} de ${t} colecciones`; });
    const zonas = recortesFoto(bmp); let mejor = null;
    for (let k = 0; k < zonas.length; k++) {
      msg(k ? 'Buscando la carta en otra parte de la foto…' : 'Leyendo la carta…', `<div class="barra-prog"><span id="esc-barra" style="width:2%"></span></div><p class="peq sub">Intento ${k + 1} de ${zonas.length}</p>${consejo}`);
      const lienzoK = nivelar(recortar(bmp, zonas[k], 1600));
      const ocr = await window.BruniEscaner.readCard(lienzoK, p => { const b = $('#esc-barra'); if (b) b.style.width = Math.max(2, Math.round(p * 100)) + '%'; });
      const r = window.BruniEscaner.identificarLocal(ocr.text, cat, D.col.expansiones);
      mejor = mejorResultado(mejor, { r, texto: ocr.text, k });
      if (mejor.r.confianza === 'alta' || (mejor.r.confianza === 'media' && k >= 1)) break;
    }
    window.__escDbg = { intento: mejor.k, confianza: mejor.r.confianza };
    mostrarCandidatas(mejor.r, mejor.texto);
  } catch (e) { console.error(e); Escaner.listo = null; msg('No pude leer la carta. Revisá la conexión la primera vez y volvé a intentar.'); }
}
// Lo que el chico quiere saber de la carta escaneada: colección, año y tipo (de la carta y del Pokémon).
function datosEscaneo(c, e) {
  const sup = M.SUPERTIPO[c.sup] || 'Carta';
  const energia = (c.tipos || []).map(t => M.ENERGIAS[t] || t);
  const esp = (c.dex || []).map(n => D.espPorN[n]).filter(Boolean)[0];
  const filas = [];
  if (e) { filas.push(['Colección', `${esc(e.nombre)} <span class="sub peq">(serie ${esc(e.serie)})</span>`]); filas.push(['Año', `<b>${e.fecha.slice(0, 4)}</b> <span class="sub peq">${esc(fecha(e.fecha))}, en inglés</span>`]); }
  filas.push(['Tipo de carta', esc(sup)]);
  if (energia.length) filas.push(['Tipo en las cartas', `${c.tipos.map(t => `<i class="punto-energia" style="background:${(COLOR_ENERGIA[t] || ['#ddd'])[0]}" aria-hidden="true"></i>`).join('')}${esc(energia.join(' y '))}`]);
  if (esp) filas.push(['Tipo del Pokémon', `<span class="fila">${esp.tipos.map(tipoChip).join('')}</span><span class="sub peq">en los videojuegos</span>`]);
  const texto = [`Es ${c.nombre}${e ? `, de la colección ${e.nombre}, que salió en ${e.fecha.slice(0, 4)}` : ''}.`,
    c.sup === 'P' ? `Es una carta de Pokémon${energia.length ? ` de tipo ${energia.join(' y ')}` : ''}.` : `Es una carta de ${sup}.`,
    esp ? `En los videojuegos, ${esp.nombre} es de tipo ${esp.tipos.map(t => D.tiposNombre[t - 1]).join(' y ')}.` : ''].join(' ').trim();
  return { html: `<dl class="esc-datos">${filas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`, texto };
}
let desdeCamara = false;
function mostrarCandidatas(r, texto = '') {
  const caja = $('#esc-estado'); if (!caja) return;
  const titulo = { alta: '¡La encontré!', media: 'Creo que es una de estas', baja: 'No estoy muy seguro. ¿Es alguna de estas?', 'sin-resultado': 'No pude reconocer la carta' }[r.confianza];
  const cands = r.candidatas.slice(0, r.confianza === 'alta' ? 1 : 3);
  caja.innerHTML = `<h2 tabindex="-1" id="esc-titulo">${esc(titulo)}</h2>${cands.length ? `<div class="esc-cands">${cands.map(c => { const e = D.expPorId[c.carta.set]; const full = (D.cartas[c.carta.set] || []).find(x => x.id === c.carta.id) || c.carta;
    return `<article class="panel pila esc-cand">${cartaImg(Object.assign({ sup: 'P', tipos: [] }, full))}<div class="pila" style="gap:8px"><b class="disp" style="font-size:20px">${esc(c.carta.nombre)}</b><p class="sub">${esc(e ? e.nombre : c.carta.set)} · N.º ${esc(c.carta.num)}</p>${(() => { const x = datosEscaneo(full, e); return `${x.html}<button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(x.texto)}">${icono('i-voz')}Escuchar</button>`; })()}${cajaPrecio(c.carta.id)}${cajaSenales(texto, r, full, e)}<a class="boton chico" href="#estado-${esc(encodeURIComponent(c.carta.id))}">¿En qué estado está?</a></div><button type="button" class="boton ok" data-sumar="${esc(c.carta.id)}">¡Es esta! Sumar a mi álbum</button><a class="boton" href="#carta-${esc(encodeURIComponent(c.carta.id))}">Ver la carta</a></article>`; }).join('')}</div>` : '<p>Probá con más luz, sin reflejos y con la carta derecha. También podés buscarla a mano en Colecciones.</p>'}
   ${desdeCamara && r.confianza !== 'alta' ? '<p class="nota">Si no es ninguna, probá con <b>«Cámara del celular»</b>: saca fotos con más detalle y Bruni la lee mejor.</p>' : ''}
   <div class="fila"><label class="boton" for="foto-camara">${cands.length ? 'Escanear otra carta' : 'Probar con otra foto'}</label><a class="boton" href="#carrito">${icono('i-carrito')}Ver mi carrito</a><a class="boton" href="#colecciones">Buscarla a mano</a></div>`;
  $('#esc-titulo').focus(); desdeCamara = false;
  pintarPrecios();
}
/* ---------- Precios de referencia (TCGplayer + Cardmarket vía TCGdex) y carrito ---------- */
// La app pide el precio de cada carta a TCGdex (api.tcgdex.net, gratis y sin clave), que publica los promedios de
// TCGplayer (EE. UU., dólares) y Cardmarket (Europa, euros). El euro se pasa a dólares con Frankfurter (Banco Central
// Europeo) y el dólar a pesos con DolarApi (dólar oficial). Lo pedido se guarda en el dispositivo para verlo sin conexión.
const Precios = { ids: null, cot: null, cotP: null, elegida: {} };
const CLAVE_PRECIOS = 'bruni.precios.v1', CLAVE_COT = 'bruni.cotiz.v1';
const HORAS = h => h * 3600e3;
const VARIANTE_TCG = { normal: 'Normal', holofoil: 'Holográfica', 'reverse-holofoil': 'Reverse holo', '1stEditionHolofoil': '1.ª edición holo', '1stEditionNormal': '1.ª edición', '1st-edition-holofoil': '1.ª edición holo', '1st-edition-normal': '1.ª edición', '1st-edition': '1.ª edición', unlimitedHolofoil: 'Holo ilimitada', unlimited: 'Ilimitada' };
const nombreVariante = k => VARIANTE_TCG[k] || k.replace(/-/g, ' ');
const usd = n => 'US$ ' + Number(n).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eur = n => Number(n).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const pesos = n => '$ ' + Math.round(n).toLocaleString('es-AR');
const leerLS = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
const escribirLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
async function pedir(url, ms = 12000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal, referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(url + ' ' + r.status); return await r.json(); } finally { clearTimeout(t); }
}
function idsPrecios() { return Precios.ids || (Precios.ids = json('datos/precios-ids.json').catch(e => { Precios.ids = null; throw e; })); }
// id de BRUNI (Pokémon TCG Data, p. ej. sv3pt5-6) → id de TCGdex (sv03.5-006); null si no se pudo comprobar.
async function idTcgdex(cid) {
  const i = cid.indexOf('-'); if (i < 1) return null;
  const set = cid.slice(0, i), suf = cid.slice(i + 1); const d = await idsPrecios(); const x = d.sets[set];
  if (!x || (d.sin[set] || []).includes(suf)) return null;
  const [ts, relleno, exc] = x; const loc = (exc && exc[suf]) || (relleno && /^\d+$/.test(suf) ? suf.padStart(relleno, '0') : suf);
  return `${ts}-${loc}`;
}
async function cotizaciones() {
  if (Precios.cot) return Precios.cot;
  const g = leerLS(CLAVE_COT);
  if (g && Date.now() - g.t < HORAS(12)) return (Precios.cot = g);
  if (!Precios.cotP) Precios.cotP = (async () => {
    const [a, b] = await Promise.allSettled([pedir('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD'), pedir('https://dolarapi.com/v1/dolares/oficial')]);
    const c = { t: Date.now(), eurUsd: a.status === 'fulfilled' ? +a.value.rates.USD || null : (g && g.eurUsd) || null,
      eurFecha: a.status === 'fulfilled' ? a.value.date : g && g.eurFecha, usdArs: b.status === 'fulfilled' ? +b.value.venta || null : (g && g.usdArs) || null,
      arsFecha: b.status === 'fulfilled' ? String(b.value.fechaActualizacion || '').slice(0, 10) : g && g.arsFecha };
    if (a.status === 'fulfilled' && b.status === 'fulfilled') escribirLS(CLAVE_COT, c); else if (!g) escribirLS(CLAVE_COT, Object.assign({}, c, { t: 0 }));
    Precios.cotP = null; return (Precios.cot = c);
  })();
  return Precios.cotP;
}
// Precio guardado (menos de 24 h) o pedido a TCGdex. Si no hay conexión, devuelve el último guardado y lo marca como viejo.
async function traerPrecio(cid, forzar = false) {
  const memo = leerLS(CLAVE_PRECIOS) || {}; const g = memo[cid];
  if (g && !forzar && Date.now() - g.t < HORAS(24)) return { p: g.p, t: g.t };
  const tid = await idTcgdex(cid); if (!tid) return { sinId: true };
  try {
    const d = await pedir(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(tid)}`);
    const p = d.pricing || null; const nuevo = leerLS(CLAVE_PRECIOS) || {}; nuevo[cid] = { t: Date.now(), p };
    const claves = Object.keys(nuevo); if (claves.length > 500) claves.sort((a, b) => nuevo[a].t - nuevo[b].t).slice(0, claves.length - 500).forEach(k => delete nuevo[k]);
    escribirLS(CLAVE_PRECIOS, nuevo); return { p, t: Date.now() };
  } catch (e) { return g ? { p: g.p, t: g.t, viejo: true } : { error: true }; }
}
const positivo = v => (typeof v === 'number' && v > 0 ? v : null);
// Un solo precio para el chico: el promedio de las dos páginas, en dólares.
function resumenPrecio(p, vk, cot) {
  const tp = (p && p.tcgplayer) || null, cm = (p && p.cardmarket) || null;
  const vars = tp ? Object.keys(tp).filter(k => tp[k] && typeof tp[k] === 'object') : [];
  const v = vars.includes(vk) ? vk : (['normal', 'holofoil', 'reverse-holofoil'].find(k => vars.includes(k)) || vars[0] || '');
  const tv = v ? tp[v] : null; const tcg = tv ? positivo(tv.marketPrice) || positivo(tv.midPrice) : null;
  // Cardmarket da un precio para la carta común y otro («-holo») para su versión brillante (reverse o holo).
  const foil = /reverse/.test(v) || (/holo/i.test(v) && vars.includes('normal')); const s = foil ? '-holo' : '';
  const cmEur = cm ? positivo(cm['avg30' + s]) || positivo(cm['trend' + s]) || positivo(cm['avg' + s]) : null;
  const cmUsd = cmEur && cot && cot.eurUsd ? cmEur * cot.eurUsd : null;
  const valores = [tcg, cmUsd].filter(x => x); const prom = valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
  return { v, vars, tcg, tcgId: tv && tv.productId, cmEur, cmId: cm && cm.idProduct, cmUsd, usd: prom, ars: prom && cot && cot.usdArs ? prom * cot.usdArs : null,
    fecha: [(tp && tp.updated), (cm && cm.updated)].filter(Boolean).sort().pop() };
}
function enlacesPrecio(c, e, r) {
  const q = encodeURIComponent(`pokemon ${c.nombre} ${c.num}${e && e.base ? '/' + e.base : ''} ${e ? e.nombre : ''}`.trim());
  const a = (href, t) => `<a class="boton chico" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(t)}<span class="oculto"> (se abre en otra pestaña)</span></a>`;
  return [r && r.tcgId ? a(`https://www.tcgplayer.com/product/${r.tcgId}`, 'TCGplayer') : a(`https://www.tcgplayer.com/search/pokemon/product?q=${q}`, 'TCGplayer'),
    a(`https://www.cardmarket.com/en/Pokemon/Products/Search?searchString=${encodeURIComponent(c.nombre)}`, 'Cardmarket'),
    a(`https://www.ebay.com/sch/i.html?_nkw=${q}&LH_Sold=1&LH_Complete=1`, 'eBay: ventas reales')].join('');
}
const cartaPorId = id => { const i = id.indexOf('-'); return (D.cartas[id.slice(0, i)] || []).find(x => x.id === id); };
// Caja «¿Cuánto vale?»: se dibuja vacía y se completa cuando llegan los precios.
const cajaPrecio = (id, panel = false) => `<section class="precio-caja pila${panel ? ' panel' : ''}" data-precio="${esc(id)}" aria-live="polite"><h3 class="precio-tit">¿Cuánto vale?</h3><p class="sub peq">Buscando el precio…</p></section>`;
async function pintarPrecios(forzar = false) {
  const cajas = [...document.querySelectorAll('[data-precio]')]; if (!cajas.length) return;
  let cot = null; try { cot = await cotizaciones(); } catch (e) { cot = null; }
  await Promise.all(cajas.map(async caja => {
    const id = caja.dataset.precio; const c = cartaPorId(id); const e = D.expPorId[id.slice(0, id.indexOf('-'))];
    let x; try { x = await traerPrecio(id, forzar); } catch (err) { x = { error: true }; }
    if (!caja.isConnected || !c) return;
    const enl = `<div class="fila precio-enlaces"><span class="peq sub">Ver en las páginas:</span>${enlacesPrecio(c, e, null)}</div>`;
    if (x.sinId || (!x.error && !x.p)) { caja.innerHTML = `<h3 class="precio-tit">¿Cuánto vale?</h3><p>Todavía no tengo el precio promedio de esta carta.</p>${enl}`; return; }
    if (x.error) { caja.innerHTML = `<h3 class="precio-tit">¿Cuánto vale?</h3><p>Para ver el precio hace falta internet. Probá de nuevo cuando tengas conexión.</p><button type="button" class="boton chico" data-accion="precios-reintentar">Reintentar</button>`; return; }
    const r = resumenPrecio(x.p, Precios.elegida[id], cot); Precios.elegida[id] = r.v;
    if (!r.usd && !r.cmEur) { caja.innerHTML = `<h3 class="precio-tit">¿Cuánto vale?</h3><p>Las páginas de precios todavía no tienen ventas de esta carta.</p>${enl}`; return; }
    const habla = r.usd ? `Esta carta vale más o menos ${r.usd < 1 ? 'menos de un dólar' : Math.round(r.usd) + (Math.round(r.usd) === 1 ? ' dólar' : ' dólares')}${r.ars ? `, que son unos ${Math.round(r.ars).toLocaleString('es-AR')} pesos` : ''}.` : '';
    caja.innerHTML = `<h3 class="precio-tit">¿Cuánto vale?</h3>
      ${r.vars.length > 1 ? `<fieldset class="precio-var"><legend class="peq"><b>¿Cuál es la tuya?</b></legend><div class="fila">${r.vars.map(k => `<button type="button" class="chip" data-pvar="${esc(k)}" data-pid="${esc(id)}" aria-pressed="${k === r.v}">${esc(nombreVariante(k))}</button>`).join('')}</div></fieldset>` : ''}
      ${r.usd ? `<p class="precio-grande"><span class="peq">Precio promedio</span><b>${usd(r.usd)}</b>${r.ars ? `<span>≈ ${pesos(r.ars)} pesos <span class="sub peq">(dólar oficial)</span></span>` : ''}</p>` : ''}
      <ul class="precio-fuentes peq">${r.tcg ? `<li><b>TCGplayer</b> (Estados Unidos): ${usd(r.tcg)}</li>` : '<li><b>TCGplayer</b>: sin ventas registradas</li>'}
       ${r.cmEur ? `<li><b>Cardmarket</b> (Europa): ${eur(r.cmEur)}${r.cmUsd ? ` ≈ ${usd(r.cmUsd)}` : ''}</li>` : '<li><b>Cardmarket</b>: sin ventas registradas</li>'}</ul>
      <p class="peq sub">${r.tcg && r.cmUsd ? 'Es el promedio de las dos páginas. ' : ''}Precio de referencia de una carta sin calificar y en buen estado: el precio real cambia según cómo esté la carta.${r.fecha ? ` Actualizado el ${fecha(r.fecha.slice(0, 10))}${x.viejo ? ' (sin conexión: es el último que guardé)' : ''}.` : ''}</p>
      <div class="fila">${habla ? `<button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(habla)}">${icono('i-voz')}Escuchar</button>` : ''}${botonCarrito(id)}</div>
      <div class="fila precio-enlaces"><span class="peq sub">Ver en las páginas:</span>${enlacesPrecio(c, e, r)}</div>`;
  }));
}

/* Carrito: la lista de cartas que el chico va juntando mientras escanea, con el total. No compra ni vende nada. */
estado.carrito = Array.isArray(estado.carrito) ? estado.carrito.filter(x => x && typeof x.id === 'string').map(x => ({ id: x.id, v: typeof x.v === 'string' ? x.v : '', n: Math.max(1, Math.min(99, +x.n || 1)) })) : [];
const enCarrito = id => estado.carrito.filter(x => x.id === id).reduce((a, x) => a + x.n, 0);
const botonCarrito = id => { const n = enCarrito(id); return `<button type="button" class="boton ${n ? '' : 'pri'} chico-carrito" data-carrito="${esc(id)}">${icono('i-carrito')}${n ? `Agregar otra (tenés ${n} en el carrito)` : 'Agregar al carrito'}</button>`; };
function chipCarrito() {
  const n = estado.carrito.reduce((a, x) => a + x.n, 0); const b = $('#carrito-n'); if (!b) return;
  b.textContent = n; b.hidden = !n; const l = $('#carrito-chip'); if (l) l.setAttribute('aria-label', n ? `Mi carrito: ${n} ${n === 1 ? 'carta' : 'cartas'}` : 'Mi carrito: vacío');
}
function agregarCarrito(id) {
  const v = Precios.elegida[id] || ''; const x = estado.carrito.find(y => y.id === id && y.v === v);
  if (x) x.n = Math.min(99, x.n + 1); else estado.carrito.push({ id, v, n: 1 });
  guardar(); chipCarrito(); aviso('¡Carta agregada al carrito!');
  document.querySelectorAll(`[data-carrito="${CSS.escape(id)}"]`).forEach(b => { b.outerHTML = botonCarrito(id); });
}
V.carrito = async () => {
  const L = estado.carrito; await Promise.all([...new Set(L.map(x => x.id.slice(0, x.id.indexOf('-'))))].filter(s => D.expPorId[s]).map(s => cartasDe(s).catch(() => null)));
  if (!L.length) return `<div class="pila"><h1>Mi carrito</h1><section class="panel pila" style="text-align:center;justify-items:center">${icono('lupi', 'style="width:96px;height:96px"')}<h2>Tu carrito está vacío</h2><p>Escaneá una carta y tocá <b>«Agregar al carrito»</b>. Así vas juntando las que te sirven y ves cuánto valen todas juntas.</p><a class="boton pri" href="#escanear">${icono('i-cam')}Escanear una carta</a></section></div>`;
  return `<div class="pila"><h1>Mi carrito</h1>
  <section class="panel pila carrito-total" aria-live="polite" id="carrito-total"><p><b>${L.reduce((a, x) => a + x.n, 0)} cartas</b> en tu carrito.</p><p class="sub peq">Calculando cuánto valen…</p></section>
  <div class="fila"><a class="boton pri" href="#escanear">${icono('i-cam')}Escanear otra carta</a><button type="button" class="boton" data-accion="precios-reintentar">Actualizar precios</button></div>
  <ul class="carrito-lista">${L.map((x, i) => { const c = cartaPorId(x.id); const e = D.expPorId[x.id.slice(0, x.id.indexOf('-'))];
    return `<li class="panel carrito-item" data-item="${i}">${c ? `<a href="#carta-${esc(encodeURIComponent(x.id))}" class="carrito-img">${cartaImg(c)}<span class="oculto">Ver ${esc(c.nombre)}</span></a>` : ''}
     <div class="pila" style="gap:6px"><b class="disp">${esc(c ? c.nombre : x.id)}</b><span class="sub peq">${esc(e ? e.nombre : '')}${c ? ` · N.º ${esc(c.num)}` : ''}${x.v ? ` · ${esc(nombreVariante(x.v))}` : ''}</span>
      <span class="carrito-precio" data-item-precio="${i}">…</span>
      <div class="fila"><div class="contador"><button type="button" class="boton" data-car-menos="${i}" aria-label="Una menos de ${esc(c ? c.nombre : '')}">−</button><output aria-live="polite">${x.n}</output><button type="button" class="boton ok" data-car-mas="${i}" aria-label="Una más de ${esc(c ? c.nombre : '')}">+</button></div>
      <button type="button" class="boton" data-car-quitar="${i}">Quitar</button></div></div></li>`; }).join('')}</ul>
  <button type="button" class="boton" data-accion="carrito-vaciar">Vaciar el carrito</button><div id="confirmar-carrito" hidden class="nota"><p>¿Seguro? Se sacan todas las cartas del carrito (tu álbum no cambia).</p><div class="fila" style="margin-top:8px"><button type="button" class="boton" data-accion="carrito-vaciar-si">Sí, vaciar</button><button type="button" class="boton pri" data-accion="carrito-vaciar-no">No</button></div></div>
  <p class="peq sub">El carrito es tu lista para decidir qué cartas te sirven: no compra ni vende nada y se guarda solo en este dispositivo. Los precios son promedios de TCGplayer (Estados Unidos) y Cardmarket (Europa), que BRUNI recibe a través de TCGdex; el peso se calcula con el dólar oficial.</p></div>`;
};
async function pintarCarrito(forzar = false) {
  const tot = $('#carrito-total'); if (!tot) return;
  let cot = null; try { cot = await cotizaciones(); } catch (e) { cot = null; }
  let suma = 0, conPrecio = 0, sinPrecio = 0, viejo = false;
  const L = estado.carrito.slice(); let k = 0;
  const trabajo = async () => { while (k < L.length) { const i = k++; const x = L[i]; const span = document.querySelector(`[data-item-precio="${i}"]`);
    let p; try { p = await traerPrecio(x.id, forzar); } catch (e) { p = { error: true }; }
    const r = p.p ? resumenPrecio(p.p, x.v, cot) : null; if (p.viejo) viejo = true;
    if (r && r.usd) { suma += r.usd * x.n; conPrecio += x.n; if (span) span.innerHTML = `<b>${usd(r.usd)}</b>${x.n > 1 ? ` <span class="sub peq">cada una · ${usd(r.usd * x.n)} las ${x.n}</span>` : ''}${r.ars ? `<span class="sub peq"> ≈ ${pesos(r.ars * x.n)}</span>` : ''}`; }
    else { sinPrecio += x.n; if (span) span.innerHTML = `<span class="sub peq">${p.error ? 'Sin conexión: no pude traer el precio' : 'Sin precio promedio todavía'}</span>`; } } };
  await Promise.all([trabajo(), trabajo(), trabajo(), trabajo()]);
  if (!tot.isConnected) return;
  const n = L.reduce((a, x) => a + x.n, 0);
  const habla = conPrecio ? `Todas las cartas de tu carrito valen más o menos ${Math.round(suma)} dólares${cot && cot.usdArs ? `, unos ${Math.round(suma * cot.usdArs).toLocaleString('es-AR')} pesos` : ''}.` : '';
  tot.innerHTML = `<p><b>${n} ${n === 1 ? 'carta' : 'cartas'}</b> en tu carrito.</p>${conPrecio ? `<p class="precio-grande"><span class="peq">Valen en total, más o menos</span><b>${usd(suma)}</b>${cot && cot.usdArs ? `<span>≈ ${pesos(suma * cot.usdArs)} pesos <span class="sub peq">(dólar oficial)</span></span>` : ''}</p>` : ''}
   ${sinPrecio ? `<p class="peq sub">${sinPrecio} ${sinPrecio === 1 ? 'carta no tiene' : 'cartas no tienen'} precio y no ${sinPrecio === 1 ? 'entra' : 'entran'} en el total.</p>` : ''}${viejo ? '<p class="peq sub">Sin conexión: algunos precios son los últimos que guardé.</p>' : ''}
   ${habla ? `<button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(habla)}">${icono('i-voz')}Escuchar</button>` : ''}`;
}
/* ---------- ¿Es original? (guía para chicos) y ¿En qué estado está? (estimación orientativa estilo PSA) ---------- */
// Fuentes: Cardmarket «Spotting a Counterfeit» (help.cardmarket.com/Counterfeits), Wargamer «How to spot fake Pokémon cards»
// y la escala oficial de PSA (psacard.com/resources/gradingstandards). Una foto no alcanza para asegurar que una carta es original.
const PS_MAXIMO = 380; // la carta con más PS de las 20.776 del catálogo (Mega Venusaur ex, Mega Emboar ex y Wailord ex, 2025–2026)
const PRUEBAS_ORIGINAL = [
  { id: 'tilde', t: '«Pokémon» lleva tilde', p: 'En las cartas originales la palabra Pokémon siempre tiene la tilde en la é. Si dice «Pokemon», es una mala señal.', f: 'Cardmarket' },
  { id: 'nombre', t: 'El nombre está bien escrito', p: 'Comparalo con la carta oficial de BRUNI. Una letra cambiada o un nombre de otro Pokémon es una señal muy fuerte de carta falsa.', f: 'Cardmarket y Wargamer' },
  { id: 'ps', t: 'Los PS son normales', p: `Ninguna carta original tiene PS gigantes: la que más tiene en todo el catálogo de BRUNI llega a ${PS_MAXIMO}. Las falsas a veces dicen 1000 o más.`, f: 'Wargamer y datos de BRUNI' },
  { id: 'numero', t: 'El número existe en esa colección', p: 'Abajo dice algo como 58/102. Buscalo en BRUNI: si esa colección no tiene esa carta con ese número, desconfiá.', f: 'Wargamer y datos de BRUNI' },
  { id: 'simbolos', t: 'Los símbolos de energía están bien', p: 'Los circulitos de energía están centrados, del mismo tamaño y con colores vivos, como en otras cartas originales.', f: 'Cardmarket' },
  { id: 'letra', t: 'La letra es igual a la de otras cartas', p: 'Mirá la letra del nombre, de los ataques y la chiquita de abajo, donde está el año y el ©. En las falsas suele ser distinta o faltar.', f: 'Cardmarket y Wargamer' },
  { id: 'dorso', t: 'El dorso tiene el azul correcto', p: 'Dale vuelta: el azul de atrás es oscuro y con manchitas, sobre todo arriba a la derecha de la Poké Ball. Un celeste lavado o parejo es mala señal.', f: 'Wargamer' },
  { id: 'textura', t: 'Se siente como una carta original', p: 'Las originales son lisas y no brillan como plástico (salvo la parte holográfica). Las falsas suelen ser muy brillosas o finitas.', f: 'Cardmarket y Wargamer' },
  { id: 'borde', t: 'El borde es finito y parejo', p: 'Una carta original puede estar un poco corrida, pero nunca tiene un borde muy grueso. Y no existe la «2nd edition» (segunda edición).', f: 'Cardmarket' },
  { id: 'luz', t: 'Prueba de la linterna (con un grande)', p: 'Con la linterna del celular atrás de la carta, las originales dejan pasar poca luz porque tienen una capa oscura en el medio. No es una prueba segura: hay falsas gruesas. Nunca dobles ni rompas una carta para probarla.', f: 'Wargamer' }
];
const Original = { resp: {} };
V.original = async (arg) => {
  let c = null, e = null;
  if (arg) { const i = arg.indexOf('-'); const set = arg.slice(0, i); e = D.expPorId[set]; if (e) { const cs = await cartasDe(set).catch(() => []); c = cs.find(x => x.id === arg) || null; } }
  const r = Original.resp;
  return `<div class="pila"><h1>¿Es original?</h1>
  <section class="panel pila lupi-dice">${icono('lupi', 'class="lupi-chico"')}<div class="pila"><p><b>Con una foto no se puede saber seguro si una carta es original.</b> Pero hay pruebas que podés hacer vos, con la carta en la mano. Tocá <b>Sí</b>, <b>No</b> o <b>No sé</b> en cada una.</p>
   ${c ? `<p class="peq sub">Estás revisando <b>${esc(c.nombre)}</b> de ${esc(e.nombre)}, N.º ${esc(c.num)} de ${e.base}${c.ps ? `, ${esc(c.ps)} PS` : ''}. Compará tu carta con esta.</p>` : ''}</div></section>
  ${c ? `<div class="original-ref">${cartaImg(c, true)}</div>` : ''}
  <ol class="original-lista">${PRUEBAS_ORIGINAL.map((x, i) => `<li class="panel pila"><h2 class="original-tit"><span class="est-num" aria-hidden="true">${i + 1}</span>${esc(x.t)}</h2><p>${esc(x.p)}</p>
   <div class="fila" role="group" aria-label="${esc(x.t)}">${[['si', 'Sí'], ['no', 'No'], ['nose', 'No sé']].map(([v, tx]) => `<button type="button" class="boton chico ${v === 'si' ? 'ok-suave' : v === 'no' ? 'no-suave' : ''}" data-orig="${x.id}" data-orig-v="${v}" aria-pressed="${r[x.id] === v}">${tx}</button>`).join('')}</div>
   <p class="peq sub">Fuente: ${esc(x.f)}</p></li>`).join('')}</ol>
  <section class="panel pila" id="original-res" aria-live="polite">${resumenOriginal()}</section>
  <div class="fila">${c ? `<a class="boton" href="#carta-${esc(encodeURIComponent(c.id))}">Volver a la carta</a><a class="boton" href="#estado-${esc(encodeURIComponent(c.id))}">¿En qué estado está?</a>` : ''}<a class="boton" href="#escanear">${icono('i-cam')}Escanear una carta</a></div></div>`;
};
function resumenOriginal() {
  const r = Original.resp; const v = Object.values(r); const no = v.filter(x => x === 'no').length, si = v.filter(x => x === 'si').length, total = PRUEBAS_ORIGINAL.length;
  if (!v.length) return '<h2>Tu resultado</h2><p>Todavía no respondiste ninguna prueba.</p>';
  const t = no ? `Encontraste ${no} ${no === 1 ? 'señal' : 'señales'} de carta falsa. Pedile a un grande que la mire con vos y, antes de cambiarla o comprarla, consultá en una tienda de cartas.`
    : si === total ? 'Pasó todas las pruebas. ¡Buena señal! Igual, solo una empresa especializada puede asegurar que es original.'
    : `Va bien: ${si} de ${total} pruebas dieron Sí y ninguna dio No. Seguí con las que faltan.`;
  return `<h2>Tu resultado</h2><p class="${no ? 'nota' : ''}">${esc(t)}</p><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(t)}">${icono('i-voz')}Escuchar</button>`;
}
// Señales que se ven en la foto (texto leído por el escáner). Son avisos para revisar, no una prueba: el lector a veces lee mal.
function senalesFalsa(texto, r, c, e) {
  const s = []; const p = (r && r.pistas) || {};
  const ps = (p.ps || []).filter(n => n > PS_MAXIMO); if (ps.length) s.push(`Leí ${ps[0]} PS, y ninguna carta original tiene más de ${PS_MAXIMO}.`);
  if (/\b2nd\s+edition\b/i.test(texto || '')) s.push('Dice «2nd edition», y esa edición no existe en las cartas Pokémon.');
  if (c && c.ps && (p.ps || []).length && !(p.ps || []).includes(+c.ps) && !ps.length) s.push(`Leí ${p.ps[0]} PS, pero la carta original tiene ${c.ps}.`);
  if (c && e && e.base) { const tot = (p.numeros || []).filter(n => n.total); if (tot.length && !tot.some(n => n.total === e.base || n.total === e.total)) s.push(`Leí el número ${tot[0].raw}, pero esta colección numera hasta ${e.base}.`); }
  return s;
}
function cajaSenales(texto, r, c, e) {
  const s = senalesFalsa(texto, r, c, e); const enl = `<a class="boton chico" href="#original-${esc(encodeURIComponent(c.id))}">¿Es original? Revisala paso a paso</a>`;
  return s.length ? `<div class="nota pila senales" role="note"><p><b>Revisá esta carta con cuidado:</b></p><ul>${s.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="peq">Puede ser que yo haya leído mal la foto. Si se repite con otra foto, puede ser una carta falsa.</p>${enl}</div>`
    : `<p class="peq sub senales">No vi señales raras en la foto, pero una foto no alcanza para saber si es original. ${enl}</p>`;
}

// Estado de la carta: 5 preguntas con la escala de PSA. La nota es la más baja que permite cada respuesta (como hace PSA).
const ESTADO_PREG = [
  { id: 'centrado', t: 'Centrado: mirá el borde de la carta', p: 'Compará el borde de la izquierda con el de la derecha, y el de arriba con el de abajo.', o: [['Se ven iguales', 10, 100], ['Uno es un poquito más ancho', 9, 90], ['Uno se nota más ancho', 7, 75], ['Uno es mucho más ancho', 5, 50]] },
  { id: 'esquinas', t: 'Esquinas', p: 'Mirá las cuatro puntas de cerca.', o: [['Las 4 perfectas y en punta', 10, 100], ['Una o dos con un puntito blanco', 8, 85], ['Varias gastadas', 6, 65], ['Redondeadas o dobladas', 4, 40]] },
  { id: 'bordes', t: 'Bordes', p: 'Pasá la vista por los cuatro lados de la carta, adelante y atrás.', o: [['Perfectos', 10, 100], ['Algún puntito blanco', 8, 85], ['Varias marcas blancas', 6, 65], ['Muy gastados o mordidos', 3, 35]] },
  { id: 'superficie', t: 'Superficie', p: 'Inclinala con luz para ver si tiene rayitas o manchas.', o: [['Brillante, sin nada', 10, 100], ['Una marquita casi invisible', 9, 90], ['Rayitas que se ven de cerca', 6, 65], ['Rayas o manchas que se ven enseguida', 4, 40]] },
  { id: 'doblez', t: 'Dobleces', p: '¿Tiene alguna marca de haber sido doblada?', o: [['Ninguno', 10, 100], ['Uno chiquito y suave', 4, 45], ['Varios, o está rota', 2, 15]] }
];
const NOTA_PSA = { 10: 'Gem Mint', 9: 'Mint', 8: 'NM-MT (casi nueva)', 7: 'NM (casi nueva)', 6: 'EX-MT (excelente)', 5: 'EX (excelente)', 4: 'VG-EX (muy buena)', 3: 'VG (muy buena)', 2: 'Good (buena)', 1: 'Poor (gastada)' };
function calcularEstado(resp) {
  const r = ESTADO_PREG.map(q => q.o[resp[q.id]]).filter(Boolean); if (r.length < ESTADO_PREG.length) return null;
  const nota = Math.min(...r.map(x => x[1])); const prom = r.reduce((a, x) => a + x[2], 0) / r.length;
  return { nota, pct: Math.round(Math.min(prom, nota * 10)) };
}
estado.cons = estado.cons && typeof estado.cons === 'object' ? estado.cons : {};
V.estado = async (arg) => {
  const i = arg.indexOf('-'); const set = arg.slice(0, i); const e = D.expPorId[set]; if (!e) return V.noEncontrado();
  const c = (await cartasDe(set)).find(x => x.id === arg); if (!c) return V.noEncontrado();
  const g = estado.cons[c.id] || {}; const resp = g.r || {};
  return `<div class="pila"><h1>¿En qué estado está?</h1>
  <section class="panel pila lupi-dice">${icono('lupi', 'class="lupi-chico"')}<div class="pila"><p>Mirá tu <b>${esc(c.nombre)}</b> con buena luz y respondé 5 preguntas. Bruni calcula un porcentaje de conservación y a qué nota de PSA se parece.</p>
   <p class="peq sub">PSA es una empresa que califica cartas del 1 al 10. Esto es solo una estimación con tus respuestas, no una nota oficial.</p></div></section>
  <div class="estado-grid"><div class="original-ref">${cartaImg(c, true)}</div><form class="pila estado-preg" id="form-estado" data-carta="${esc(c.id)}">${ESTADO_PREG.map(q => `<fieldset class="panel pila"><legend><b>${esc(q.t)}</b></legend><p class="peq sub">${esc(q.p)}</p>
   <div class="estado-ops">${q.o.map((o, k) => `<label class="estado-op"><input type="radio" name="est-${q.id}" value="${k}" ${resp[q.id] === k ? 'checked' : ''}><span>${esc(o[0])}</span></label>`).join('')}</div></fieldset>`).join('')}</form></div>
  <section class="panel pila" id="estado-res" aria-live="polite">${resultadoEstado(c, resp)}</section>
  <div class="fila"><a class="boton" href="#carta-${esc(encodeURIComponent(c.id))}">Volver a la carta</a><a class="boton" href="#original-${esc(encodeURIComponent(c.id))}">¿Es original?</a></div>
  <p class="peq sub">Escala de PSA (psacard.com): 10 Gem Mint pide centrado de 55/45 adelante, cuatro esquinas perfectas y todo el brillo; 9 Mint, 60/40 y un solo detalle chiquito; 8, 65/35; 7, 70/30; 6, 80/20; 5, 85/15. Un doblez baja la nota a 4 o menos. Las notas oficiales las pone PSA mirando la carta, y cobra por hacerlo.</p></div>`;
};
function resultadoEstado(c, resp) {
  const x = calcularEstado(resp); const faltan = ESTADO_PREG.filter(q => resp[q.id] === undefined).length;
  if (!x) return `<h2>Tu resultado</h2><p>${faltan === ESTADO_PREG.length ? 'Respondé las 5 preguntas para ver el resultado.' : `Faltan ${faltan} ${faltan === 1 ? 'pregunta' : 'preguntas'}.`}</p>`;
  const t = `Tu carta está conservada en un ${x.pct} por ciento. Se parece a un PSA ${x.nota}, ${NOTA_PSA[x.nota]}. Es una estimación, no una nota oficial.`;
  return `<h2>Tu resultado</h2><p class="precio-grande"><span class="peq">Conservación estimada</span><b>${x.pct} %</b><span>Se parece a un <b class="nota-psa">PSA ${x.nota}</b> · ${esc(NOTA_PSA[x.nota])}</span></p>
   <div class="barra-prog" role="img" aria-label="${x.pct} por ciento"><span style="width:${x.pct}%"></span></div>
   <p class="peq sub">Estimación orientativa con tus respuestas: no es una nota oficial de PSA.${x.nota >= 9 ? ' Si de verdad está así, guardala en un folio y una funda rígida para que no se raye.' : ''}</p>
   <button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(t)}">${icono('i-voz')}Escuchar</button>`;
}
/* Cámara dentro de BRUNI: marco del tamaño de la carta (63 × 88 mm), avisos de luz, quietud y foco, linterna si el
   celular la permite y foto automática cuando la carta está bien. Si el navegador no deja usar la cámara, queda la del sistema. */
const Cam = { stream: null, timer: 0, buenas: 0, prev: null, linterna: false, sacando: false };
const camaraPosible = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext;
function camaraParar() {
  clearInterval(Cam.timer); Cam.timer = 0; Cam.buenas = 0; Cam.prev = null; Cam.linterna = false; Cam.sacando = false;
  if (Cam.stream) { Cam.stream.getTracks().forEach(t => t.stop()); Cam.stream = null; }
  const c = $('#esc-camara'); if (c) { c.hidden = true; c.innerHTML = ''; }
}
async function camaraAbrir() {
  const caja = $('#esc-camara'); if (!caja) return;
  caja.hidden = false;
  caja.innerHTML = `<div class="cam" id="cam"><video id="cam-video" playsinline muted autoplay></video><div class="cam-marco" id="cam-marco" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="cam-msg" id="cam-msg" role="status" aria-live="polite">Abriendo la cámara…</p></div>
   <div class="fila cam-botones"><button type="button" class="boton pri" data-accion="cam-foto">${icono('i-cam')}Sacar foto</button><button type="button" class="boton" data-accion="cam-linterna" id="cam-linterna" hidden aria-pressed="false">Linterna</button><button type="button" class="boton" data-accion="cam-cerrar">Cerrar cámara</button></div>
   <label class="cambio"><input type="checkbox" id="cam-auto" checked> Sacar la foto sola cuando la carta esté bien</label>`;
  caja.scrollIntoView({ block: 'start' });
  try {
    Cam.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
  } catch (e) {
    caja.innerHTML = `<div class="nota pila"><p><b>No pude abrir la cámara acá.</b> ${e && e.name === 'NotAllowedError' ? 'Hace falta darle permiso a la cámara en el navegador.' : 'Este navegador no la deja usar dentro de la página.'} Podés usar la cámara del celular:</p><label class="boton pri" for="foto-camara">${icono('i-cam')}Usar la cámara del celular</label></div>`;
    Cam.stream = null; return;
  }
  const v = $('#cam-video'); if (!v) { camaraParar(); return; }
  v.srcObject = Cam.stream; try { await v.play(); } catch (e) { }
  const track = Cam.stream.getVideoTracks()[0]; const cap = track && track.getCapabilities ? track.getCapabilities() : {};
  if (cap && cap.torch) $('#cam-linterna').hidden = false;
  Cam.timer = setInterval(camaraMirar, 300);
}
// Parte del video que queda dentro del marco (el video se muestra recortado, como object-fit: cover).
function zonaMarco(v) {
  const m = $('#cam-marco'); if (!m || !v.videoWidth) return null;
  const rv = v.getBoundingClientRect(), rm = m.getBoundingClientRect();
  const k = Math.max(rv.width / v.videoWidth, rv.height / v.videoHeight); const ox = (rv.width - v.videoWidth * k) / 2, oy = (rv.height - v.videoHeight * k) / 2;
  const x = (rm.left - rv.left - ox) / k, y = (rm.top - rv.top - oy) / k, w = rm.width / k, h = rm.height / k;
  return { x: Math.max(0, x), y: Math.max(0, y), w: Math.min(w, v.videoWidth - Math.max(0, x)), h: Math.min(h, v.videoHeight - Math.max(0, y)) };
}
// Luz, contraste, foco (varianza del laplaciano) y movimiento, medidos en una copia chica de lo que hay en el marco.
function medirZona(v, z) {
  const W = 72, H = 100; const c = medirZona.c || (medirZona.c = Object.assign(document.createElement('canvas'), { width: W, height: H }));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, z.x, z.y, z.w, z.h, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data; const L = new Float32Array(W * H); let s = 0, s2 = 0;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) { const y = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; L[j] = y; s += y; s2 += y * y; }
  const n = W * H, luz = s / n, contraste = Math.sqrt(Math.max(0, s2 / n - luz * luz));
  let ls = 0, ls2 = 0, m = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; const l = L[i - 1] + L[i + 1] + L[i - W] + L[i + W] - 4 * L[i]; ls += l; ls2 += l * l; m++; }
  const foco = ls2 / m - (ls / m) ** 2;
  let mov = 0; if (Cam.prev) { for (let i = 0; i < n; i++) mov += Math.abs(L[i] - Cam.prev[i]); mov /= n; } Cam.prev = L;
  return { luz, contraste, foco, mov };
}
const CAM_UMBRAL = { luz: 55, contraste: 18, mov: 7, foco: 40 };
function camaraMirar() {
  const v = $('#cam-video'), msg = $('#cam-msg'), marco = $('#cam-marco'); if (!v || !msg) { camaraParar(); return; }
  if (Cam.sacando || v.readyState < 2) return;
  const z = zonaMarco(v); if (!z) return; const q = medirZona(v, z);
  let t, ok = false;
  if (q.luz < CAM_UMBRAL.luz) t = Cam.linterna ? 'Todavía falta luz: acercate a una lámpara' : ($('#cam-linterna') && !$('#cam-linterna').hidden ? 'Falta luz: prendé la linterna o una lámpara' : 'Falta luz: prendé una lámpara o acercate a la ventana');
  else if (q.contraste < CAM_UMBRAL.contraste) t = 'Poné la carta dentro del marco';
  else if (q.mov > CAM_UMBRAL.mov) t = 'Quedate quieto…';
  else if (q.foco < CAM_UMBRAL.foco) t = 'Alejala un poquito para que enfoque';
  else { ok = true; t = '¡Perfecto! No te muevas'; }
  Cam.buenas = ok ? Cam.buenas + 1 : 0;
  if (msg.textContent !== t) msg.textContent = t; marco.classList.toggle('bien', ok);
  if (ok && Cam.buenas >= 3 && $('#cam-auto') && $('#cam-auto').checked) camaraFoto();
}
async function camaraFoto() {
  const v = $('#cam-video'); if (!v || !v.videoWidth || Cam.sacando) return; Cam.sacando = true;
  const z = zonaMarco(v) || { x: 0, y: 0, w: v.videoWidth, h: v.videoHeight };
  const mx = z.w * .06, my = z.h * .06; const x = Math.max(0, z.x - mx), y = Math.max(0, z.y - my), w = Math.min(v.videoWidth - x, z.w + 2 * mx), h = Math.min(v.videoHeight - y, z.h + 2 * my);
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); c.getContext('2d').drawImage(v, x, y, w, h, 0, 0, c.width, c.height);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92));
  try { navigator.vibrate && navigator.vibrate(60); } catch (e) { }
  camaraParar(); if (blob) { desdeCamara = true; escanearFoto(blob); }
}
async function camaraLinterna(b) {
  const track = Cam.stream && Cam.stream.getVideoTracks()[0]; if (!track) return;
  try { await track.applyConstraints({ advanced: [{ torch: !Cam.linterna }] }); Cam.linterna = !Cam.linterna; b.setAttribute('aria-pressed', Cam.linterna); } catch (e) { b.hidden = true; aviso('Este celular no deja prender la linterna desde la página'); }
}
/* ---------- Mapa de aventura: estaciones de aprendizaje con el avance de cada una ---------- */
V.mapa = () => {
  const prog = progresoAcademia(); const niveles = LECCIONES.filter((l, i) => prog[i + 1]).length;
  let iq = {}; try { iq = JSON.parse(localStorage.getItem('iqbruno.estado.v1')) || {}; } catch (err) { iq = {}; }
  const etapas = iq.camino && typeof iq.camino === 'object' ? Object.values(iq.camino).filter(x => x && x.aprobada).length : 0;
  const kanto = new Set(Object.keys(estado.col).filter(id => estado.col[id].c > 0).map(id => id.split('-')[0] === 'sv3pt5' ? id : null).filter(Boolean)).size;
  const est = [
    { href: '#historia', ilu: 'ilu-mapa', c: 'cielo', t: 'Historia', s: `Leíste ${leidos().length} de 10 capítulos`, ok: leidos().length >= 10 },
    { href: '#tipos', ilu: 'ilu-idea', c: 'sol', t: 'Tipos', s: 'Los 18 tipos y sus fuerzas' },
    { href: ENLACES.iq + '#camino', ilu: 'ilu-libro', c: 'rojo', t: 'Pokémon desde cero', s: `Etapa ${Math.min(etapas + 1, 8)} de 8 en IQ Bruno`, ok: etapas >= 8 },
    { href: '#historia-generaciones', ilu: 'ilu-brujula', c: 'menta', t: 'Regiones', s: 'Las 9 generaciones y sus regiones' },
    { href: '#aprender', ilu: 'ilu-cartas', c: 'verde', t: 'Aprender a jugar', s: `Nivel ${Math.min(niveles + 1, 10)} de 10`, ok: niveles >= 10 },
    { href: '#kanto', ilu: 'ilu-album', c: 'lila', t: 'Álbum 151', s: kanto ? `Tenés ${kanto} cartas de la colección 151` : 'Los 151 de Kanto y sus cartas' },
    { href: '#jugar-guiada', ilu: 'ilu-vs', c: 'naranja', t: 'Primera partida', s: 'Jugá con la ayuda de Bruni', ok: !!prog[10] }
  ];
  return `<div class="pila"><h1>Mapa de aventura</h1>
  <ol class="mapa-ruta" aria-label="Estaciones del mapa">${est.map((x, i) => `<li><a class="estacion mundo-${x.c} ${x.ok ? 'hecha' : ''}" href="${x.href}"><span class="est-num" aria-hidden="true">${i + 1}</span><svg class="ilu" aria-hidden="true"><use href="#${x.ilu}"/></svg><span class="est-txt"><b>${esc(x.t)}</b><span>${esc(x.s)}</span>${x.ok ? '<span class="etq ok">✓ Completada</span>' : ''}</span></a></li>`).join('')}</ol>
  <p class="peq sub">Podés ir a cualquier estación cuando quieras: no hace falta seguir el orden.</p>
  <section class="pila" aria-labelledby="h-juegos-mapa"><h2 id="h-juegos-mapa">Juegos para pensar en el camino</h2><div class="mosaico">
   <a class="loseta l2" href="#detective">${icono('i-album')}<div><b>Detective de evoluciones</b><span>¿En qué evoluciona cada Pokémon?</span></div></a>
   <a class="loseta l4" href="#pistas">${icono('i-dado')}<div><b>Dos pistas, un Pokémon</b><span>Región y tipo para descubrirlo</span></div></a>
   <a class="loseta l6" href="#comparar">${icono('i-tipos')}<div><b>Comparar Pokémon</b><span>¿Quién es más alto? ¿Quién pesa más?</span></div></a>
   <a class="loseta l3" href="#diplomas">${icono('i-copa')}<div><b>Mis diplomas</b><span>${Object.keys(estado.aj.diplomas || {}).length} de ${DIPLOMAS.length} ganados</span></div></a>
  </div></section></div>`;
};
V.pronto = (arg) => { const x = PRONTO[arg]; if (!x) return V.noEncontrado();
  return `<div class="panel pila" style="text-align:center;justify-items:center">${icono('lupi', 'style="width:110px;height:110px"')}<h1>${esc(x.t)}</h1><p style="max-width:34em">${esc(x.p)}</p><div class="fila" style="justify-content:center"><a class="boton pri" href="${x.a}">${esc(x.b)}</a><a class="boton" href="#inicio">Volver al inicio</a></div></div>`; };
V.noEncontrado = () => `<div class="panel pila" style="text-align:center;justify-items:center">${icono('lupi', 'style="width:96px;height:96px"')}<h1>No encontramos esa página</h1><a class="boton pri" href="#inicio">Ir al inicio</a></div>`;

/* ---------- BRUNI-INC-002: seis áreas (Historia, Academia, Jugar TCG) y procedencia de los datos ---------- */
async function extra(nombre) {
  if (!D[nombre]) D[nombre] = await json('datos/' + nombre + '.json');
  return D[nombre];
}
const ESTADO_CLASE = { 'Verificado oficialmente': 'ok', 'Contrastado con fuentes secundarias': 'ok', 'Estimación': 'aviso', 'Pendiente de verificación': 'aviso', 'Información contradictoria': 'no', 'No disponible': 'no' };
const ESTADO_CORTO = { 'Verificado oficialmente': 'Fuente oficial', 'Contrastado con fuentes secundarias': 'Contrastado', 'Estimación': 'Estimación', 'Pendiente de verificación': 'Pendiente de verificación', 'Información contradictoria': 'Fuentes no coinciden', 'No disponible': 'No disponible' };
const etqEstado = e => `<span class="etq ${ESTADO_CLASE[e] || 'aviso'}">${esc(ESTADO_CORTO[e] || e)}</span>`;
function citar(ids) {
  const F = D.historia.fuentes;
  return ids.map(id => F.find(f => f.id === id)).filter(Boolean).map(f => f.url ? `<a class="enlace-t" href="${esc(f.url)}" rel="noopener" target="_blank">${esc(f.nombre)}</a>` : esc(f.nombre)).join('');
}
const fechaHito = f => f.length === 10 ? fecha(f) : f.length === 7 ? new Date(Date.UTC(+f.slice(0, 4), +f.slice(5) - 1, 1)).toLocaleDateString('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : f;
const AREAS = [
  { id: 'pokedex', cls: 'l1', ico: 'i-dex', ilu: 'ilu-libro', c: 'rojo', t: 'Pokédex', s: () => `Conocé los ${miles(D.pokedex.especies.length)} Pokémon` },
  { href: ENLACES.iq, cls: 'l6', ico: 'i-copa', ilu: 'ilu-idea', c: 'sol', t: 'IQ Bruno', s: () => 'Trivia, retos y repaso' },
  { id: 'colecciones', cls: 'l2', ico: 'i-cols', ilu: 'ilu-cartas', c: 'verde', t: 'Universo de cartas', s: () => `${D.col.expansiones.length} colecciones, de 1999 a ${D.col.expansiones[D.col.expansiones.length - 1].fecha.slice(0, 4)}` },
  { id: 'album', cls: 'l4', ico: 'i-album', ilu: 'ilu-album', c: 'lila', t: 'Mi colección', s: () => { const n = Object.values(estado.col).filter(r => r.c > 0).length; return n ? `Tenés ${miles(n)} cartas · marcá más` : 'Marcá las cartas que tenés'; } },
  { id: 'historia', cls: 'l3 ancha', ico: 'i-reloj', ilu: 'ilu-mapa', c: 'cielo', t: 'Historia Pokémon', s: () => 'Cómo nació todo, desde 1996' },
  { id: 'academia', cls: 'l6', ico: 'i-gorro', ilu: 'ilu-gorro', c: 'azul', t: 'Academia', s: () => 'Tipos, juegos y preguntas' },
  { id: 'jugar', cls: 'l5', ico: 'i-jugar', ilu: 'ilu-vs', c: 'naranja', t: 'Jugar TCG', s: () => 'Partidas, desafíos y modo familiar' },
  { id: 'mapa', cls: 'l1 ancha', ico: 'i-dex', ilu: 'ilu-brujula', c: 'menta', t: 'Mapa de aventura', s: () => 'Elegí una estación y seguí aprendiendo' }
];
const tileArea = a => `<a class="area mundo-${a.c} ${a.cls}" href="${a.href || '#' + a.id}"><svg class="ilu" aria-hidden="true"><use href="#${a.ilu}"/></svg><span class="area-txt"><b>${esc(a.t)}</b><span>${esc(a.s())}</span></span>${a.cls.includes('ancha') ? '<span class="flecha-ir" aria-hidden="true">→</span>' : ''}</a>`;
const pestanas = (base, lista, actual) => `<nav class="chips pestanas" aria-label="Secciones">${lista.map(([id, t]) => `<a class="chip" href="#${base}${id ? '-' + id : ''}" ${actual === id ? 'aria-current="true"' : ''}>${esc(t)}</a>`).join('')}</nav>`;

/* Historia */
const H_TABS = [['', 'Cómo nació'], ['linea', 'Línea de tiempo'], ['generaciones', 'Generaciones'], ['cartas', 'Las cartas: Japón y el mundo']];
const CAT_HITO = { videojuego: ['Videojuegos', 'i-jugar'], anime: ['Anime y películas', 'i-tele'], 'tcg-jp': ['Cartas · Japón', 'i-cols'], 'tcg-int': ['Cartas · internacional', 'i-cols'], empresa: ['Empresa', 'i-home'] };
let filtroHito = '';
V.historia = async (arg = '') => {
  await extra('historia');
  const tab = H_TABS.some(t => t[0] === arg) ? arg : '';
  let cuerpo = '';
  if (tab === '') {
    cuerpo = `<p class="sub">${adulto() ? 'Versión para familias: con más detalles y fuentes.' : 'Tocá «Escuchar» para que Bruni te lo lea.'}</p>
    <p class="prog-leidos"><b>Leíste ${leidos().length} de ${D.historia.origen.length} capítulos.</b>${leidos().length === D.historia.origen.length ? ' ¡Ya conocés toda la historia de cómo nació Pokémon!' : ''}</p>
    <ol class="cuento">${D.historia.origen.map((c, i) => `<li class="panel pila capitulo ${leidos().includes(c.id) ? 'leido' : ''}" id="cap-${esc(c.id)}"><div class="fila cap-cab"><span class="cap-n" aria-hidden="true">${leidos().includes(c.id) ? '✓' : i + 1}</span><h2>${esc(c.titulo)}</h2></div>
     <p>${esc(adulto() ? c.adulto : c.nino)}</p>
     ${adulto() ? '' : `<details><summary>Para los grandes</summary><p class="peq">${esc(c.adulto)}</p></details>`}
     <div class="fila"><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(c.titulo + '. ' + (adulto() ? c.adulto : c.nino))}">${icono('i-voz')}Escuchar</button><button type="button" class="boton chico" data-leido="${esc(c.id)}" aria-pressed="${leidos().includes(c.id)}">${leidos().includes(c.id) ? '✓ Ya lo leí' : 'Marcar como leído'}</button>${etqEstado(c.estado)}</div>
     <p class="peq sub fuente">Fuente: ${citar(c.fuentes)}</p></li>`).join('')}</ol>`;
  } else if (tab === 'linea') {
    const hs = D.historia.hitos.filter(h => !filtroHito || h.cat === filtroHito);
    cuerpo = `<p class="sub">Las fechas de Japón y las del resto del mundo son distintas: cada hito dice su mercado.</p>
    <div class="chips" role="group" aria-label="Filtrar hitos"><button type="button" class="chip" data-hito="" aria-pressed="${!filtroHito}">Todo</button>${Object.entries(CAT_HITO).map(([k, [t]]) => `<button type="button" class="chip" data-hito="${k}" aria-pressed="${filtroHito === k}">${esc(t)}</button>`).join('')}</div>
    <ol class="linea">${hs.map(h => `<li class="hito h-${h.cat}"><span class="punto" aria-hidden="true">${icono(CAT_HITO[h.cat][1])}</span><div class="panel pila"><p class="cuando"><b>${esc(fechaHito(h.fecha))}</b> · ${esc(h.mercado)}</p><h2>${esc(h.titulo)}</h2><p>${esc(h.texto)}</p><div class="fila">${etqEstado(h.estado)}<span class="etq">${esc(CAT_HITO[h.cat][0])}</span></div><p class="peq sub fuente">Fuente: ${citar(h.fuentes)}</p></div></li>`).join('')}</ol>`;
  } else if (tab === 'generaciones') {
    cuerpo = `<p class="sub">Una generación es un grupo de juegos que trae Pokémon nuevos y una región nueva. Las formas regionales (como Vulpix de Alola) no cuentan como especies nuevas.</p>
    <div class="gens grande">${D.pokedex.generaciones.map(g => { const x = D.espPorN[g.desde]; const h = D.historia.generaciones.find(y => y.gen === g.gen) || {}; return `<a class="gen" href="#region-${g.gen}">${fotoEspecie(x, false)}<span><b>Generación ${ROMANO[g.gen]} · ${h.anio || 'Pendiente de verificación'}</b><span class="peq">${esc(h.regionExtra || g.region)} · ${g.especies} Pokémon nuevos</span><span class="peq">${esc(h.juegos || '')}${h.fecha ? ' · ' + esc(fecha(h.fecha)) : ''}</span></span></a>`; }).join('')}</div>
    <p class="peq sub">Cantidad de especies: PokéAPI (1.025 en total, hasta Pecharunt). Las generaciones nuevas se agregan solo con confirmación oficial.</p><p class="peq sub fuente">Fechas del primer juego: ${citar(['tpc', 'wiki-juegos'])}</p>`;
  } else {
    const jp = await extra('japon');
    cuerpo = `<section class="panel pila"><h2>Japón e internacional no son iguales</h2><p>Las cartas Pokémon nacieron en Japón en 1996. Cuando llegan a otros países, a veces una expansión internacional junta cartas de varias japonesas, y las fechas y cantidades cambian.</p>
     <div class="compara"><div class="cifra"><b>${miles(jp.expansiones.length)}</b><span>expansiones japonesas en BRUNI (catálogo parcial)</span></div><div class="cifra"><b>${miles(D.col.expansiones.length)}</b><span>expansiones internacionales en inglés</span></div></div>
     <div class="fila"><a class="boton pri" href="#colecciones-japon">Ver las de Japón</a><a class="boton" href="#colecciones">Ver las internacionales</a></div></section>
     <section class="panel pila"><h2>Un ejemplo: los fósiles</h2><div class="compara"><div class="cifra"><b>48 cartas</b><span>Japón · 21 de junio de 1997</span></div><div class="cifra"><b>62 cartas</b><span>Fossil en inglés · 10 de octubre de 1999</span></div></div><p class="peq sub fuente">Fuente: ${citar(['tcgdex', 'ptcgdata'])}</p></section>
     <section class="panel pila"><h2>Expansiones que se combinan</h2><ul class="pila sin-vineta">${D.historia.relaciones.map(r => `<li><p>${esc(r.texto)}</p>${etqEstado(r.estado)}</li>`).join('')}</ul></section>`;
  }
  return `<div class="pila"><h1>Historia Pokémon</h1>${guia('historia')}${pestanas('historia', H_TABS, tab)}${cuerpo}<p class="peq"><a class="enlace-t" href="#fuentes">Ver todas las fuentes y la verificación de datos</a></p></div>`;
};

/* Universo de cartas · catálogo japonés */
function vistaJapon() {
  const jp = D.japon; const eras = [];
  jp.expansiones.forEach(e => { let g = eras.find(x => x.era === e.era); if (!g) eras.push(g = { era: e.era, lista: [] }); g.lista.push(e); });
  return `<section class="panel pila nota-jp"><p><b>Catálogo japonés en construcción.</b> ${esc(jp.cobertura.nota)}</p><p class="peq sub fuente">Importado el ${esc(fecha(jp.generado))} de: ${citar(['tcgdex'])}</p></section>
  ${eras.map(g => `<section class="era"><h2>${esc(g.era)} <small>${g.lista[0].fecha ? g.lista[0].fecha.slice(0, 4) : ''} · ${g.lista.length} ${g.lista.length === 1 ? 'expansión' : 'expansiones'}</small></h2><div class="lista-exp">${g.lista.map(e => `<div class="exp jp"><span class="sigla" style="background:#FFE1E2" aria-hidden="true">${esc(e.id)}</span><div><b lang="ja">${esc(e.nombreJa)}</b><span class="peq sub">${e.fecha ? esc(fecha(e.fecha)) : 'Fecha: pendiente de verificación'} · ${e.numeradas ? miles(e.numeradas) + ' numeradas' : 'cantidad pendiente'}</span></div></div>`).join('')}</div></section>`).join('')}`;
}

/* Academia */
V.academia = async () => {
  return `<div class="pila"><h1>Academia</h1><p class="sub">Aprendé jugando, a tu ritmo. Sin apuros y sin compras.</p>${guia('academia')}
  <div class="mosaico">
   <a class="loseta l6" href="#tipos">${icono('i-tipos')}<div><b>Academia de tipos</b><span>Los 18 tipos de los videojuegos y los del juego de cartas</span></div></a>
   <a class="loseta l3" href="${ENLACES.iq}">${icono('i-copa')}<div><b>Jugar IQ Bruno</b><span>Preguntas y medallas sobre Pokémon</span></div></a>
   <a class="loseta l2" href="#aprender">${icono('i-cols')}<div><b>Aprender a jugar a las cartas</b><span>10 niveles, de conocer las cartas a tu primera partida</span></div></a>
   <a class="loseta l4" href="#kanto">${icono('i-album')}<div><b>Álbum Pokémon 151</b><span>Completá los 151 Pokémon de Kanto</span></div></a>
   <a class="loseta l6" href="#laboratorio">${icono('i-tipos')}<div><b>Laboratorio de Bruni</b><span>PS, el tren del tiempo y las formas</span></div></a>
   <a class="loseta l5" href="#probable">${icono('i-dado')}<div><b>¿Probable o imposible?</b><span>Adiviná qué ficha de color puede salir${(estado.aj.probable || {}).mejor ? ` · tu mejor: ${estado.aj.probable.mejor} de ${RONDAS_PROB}` : ''}</span></div></a>
   <a class="loseta l2" href="#detective">${icono('i-album')}<div><b>Detective de evoluciones</b><span>Descubrí en qué evoluciona cada Pokémon${(estado.aj.detective || {}).mejor ? ` · tu mejor: ${estado.aj.detective.mejor} de ${RONDAS_DET}` : ''}</span></div></a>
   <a class="loseta l4" href="#pistas">${icono('i-dado')}<div><b>Dos pistas, un Pokémon</b><span>Con la región y el tipo, descubrí qué Pokémon esconde Bruni${(estado.aj.pistas || {}).mejor ? ` · tu mejor: ${estado.aj.pistas.mejor} de ${RONDAS_PIS}` : ''}</span></div></a>
   <a class="loseta l3" href="#diplomas">${icono('i-copa')}<div><b>Mis diplomas</b><span>Diplomas de explorador por cada tema que aprendés</span></div></a>
   <a class="loseta l6" href="#glosario">${icono('i-lupa')}<div><b>Glosario de Bruni</b><span>60 palabras de Pokémon explicadas fácil</span></div></a>
   <a class="loseta l1" href="#rarezas">${icono('i-cols')}<div><b>Rarezas de las cartas</b><span>Qué quiere decir cada símbolo y cuáles son las más difíciles</span></div></a>
  </div>
  <p class="peq sub">BRUNI es solo del mundo Pokémon. Las trivias de fútbol, ciencia y cultura general son de BRUNO WORLD, otro proyecto.</p></div>`;
};

/* ---------- ¿Probable o imposible? (bolsa de fichas: imposible, poco probable, muy probable, seguro) ---------- */
const FICHAS = [
  { id: 'roja', nom: 'roja', pl: 'rojas', col: '#FFB3B5', sim: '♥' }, { id: 'azul', nom: 'azul', pl: 'azules', col: '#B5DCFF', sim: '◆' },
  { id: 'verde', nom: 'verde', pl: 'verdes', col: '#BDEFD3', sim: '♣' }, { id: 'amarilla', nom: 'amarilla', pl: 'amarillas', col: '#FFE88A', sim: '★' },
  { id: 'violeta', nom: 'violeta', pl: 'violetas', col: '#D9CCFF', sim: '●' }];
const RESP_PROB = [['imposible', 'Imposible'], ['poco', 'Poco probable'], ['muy', 'Muy probable'], ['seguro', 'Seguro']];
const RONDAS_PROB = 8;
const Prob = { ronda: 0, aciertos: 0, bolsa: [], buscada: null, ok: '', resp: '', sacada: null, orden: [] };
const azar = n => Math.floor(Math.random() * n);
function mezclar(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = azar(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Arma una bolsa cuya respuesta correcta es «cat»; nunca deja la mitad exacta para que no haya dudas.
function armarRonda(cat) {
  const cols = mezclar(FICHAS); const total = 4 + azar(4); let bolsa = [], buscada;
  if (cat === 'seguro') { buscada = cols[0]; bolsa = Array(total).fill(buscada); }
  else if (cat === 'imposible') { buscada = cols[0]; const otras = cols.slice(1, 2 + azar(2)); for (let i = 0; i < total; i++) bolsa.push(otras[i % otras.length]); }
  else { buscada = cols[0]; const menos = Math.floor((total - 1) / 2); const k = cat === 'poco' ? 1 + azar(Math.max(1, menos)) : total - 1 - azar(Math.max(1, menos));
    const otras = cols.slice(1, 1 + 1 + azar(2)); for (let i = 0; i < k; i++) bolsa.push(buscada); for (let i = k; i < total; i++) bolsa.push(otras[i % otras.length]); }
  Object.assign(Prob, { bolsa: mezclar(bolsa), buscada, ok: cat, resp: '', sacada: null });
}
function nuevoJuegoProb() { Prob.ronda = 1; Prob.aciertos = 0; Prob.orden = mezclar(['imposible', 'imposible', 'poco', 'poco', 'muy', 'muy', 'seguro', 'seguro']); armarRonda(Prob.orden[0]); }
const fichaHTML = (f, extra = '') => `<span class="ficha-c" style="background:${f.col}" ${extra}><span aria-hidden="true">${f.sim}</span></span>`;
function contarBolsa(b) { const m = new Map(); b.forEach(f => m.set(f, (m.get(f) || 0) + 1)); return [...m].map(([f, n]) => `${n} ${n === 1 ? f.nom : f.pl}`).join(', '); }
function explicarProb() {
  const k = Prob.bolsa.filter(f => f === Prob.buscada).length, n = Prob.bolsa.length, f = Prob.buscada;
  if (Prob.ok === 'imposible') return `En la bolsa no hay ninguna ficha ${f.nom}. Si no está, no puede salir: es <b>imposible</b>.`;
  if (Prob.ok === 'seguro') return `Las ${n} fichas son ${f.pl}. Saques la que saques, va a ser ${f.nom}: es <b>seguro</b>.`;
  if (Prob.ok === 'poco') return `Hay ${k} ${k === 1 ? 'ficha ' + f.nom : 'fichas ' + f.pl} entre ${n}. Puede salir, pero hay más de otros colores: es <b>poco probable</b>.`;
  return `Hay ${k} fichas ${f.pl} entre ${n}: son la mayoría. Lo más fácil es que salga ${f.nom}: es <b>muy probable</b>.`;
}
V.probable = async () => {
  const mejor = (estado.aj.probable || {}).mejor || 0;
  if (!Prob.ronda) return `<div class="pila"><nav class="fila"><a class="volver" href="#retos">${icono('i-back')}Retos</a></nav><h1>¿Probable o imposible?</h1>${guia('probable')}
   <section class="panel pila prob-intro"><div class="fila cap-cab">${icono('lupi', 'class="lupi-chico"')}<h2>Bruni tiene una bolsa de fichas</h2></div>
    <p>Bruni mete la mano en la bolsa <b>sin mirar</b> y saca una ficha. Vos tenés que adivinar si el color que te dice puede salir.</p>
    <div class="prob-escala">${RESP_PROB.map(([k, t], i) => `<div class="prob-paso p${i}"><b>${t}</b><span>${['No puede salir nunca', 'Puede salir, pero cuesta', 'Sale casi siempre', 'Sale siempre'][i]}</span></div>`).join('')}</div>
    <p class="peq sub">En el juego de cartas pasa lo mismo cuando un ataque dice «lanzá una moneda»: aprender qué es probable te ayuda a decidir mejor.</p>
    <button type="button" class="boton pri" data-prob="empezar">${icono('i-dado')}Empezar (${RONDAS_PROB} rondas)</button>${mejor ? `<p class="peq"><b>Tu mejor resultado:</b> ${mejor} de ${RONDAS_PROB}</p>` : ''}</section></div>`;
  if (Prob.ronda > RONDAS_PROB) {
    const a = Prob.aciertos; return `<div class="pila"><h1>¡Terminaste!</h1><section class="panel pila prob-fin" id="prob-panel" tabindex="-1">${icono('lupi', 'class="lupi-chico"')}
     <p class="prob-num"><b>${a}</b> de ${RONDAS_PROB}</p><p>${a === RONDAS_PROB ? '¡Perfecto! Sos un experto en probabilidades.' : a >= 6 ? '¡Muy bien! Ya sabés distinguir lo probable de lo imposible.' : 'Bien hecho. Jugá otra vez y vas a ver que cada vez te sale mejor.'}</p>
     <div class="fila"><button type="button" class="boton pri" data-prob="empezar">Jugar otra vez</button><a class="boton" href="#retos">Volver a Retos</a></div></section></div>`;
  }
  const f = Prob.buscada; const r = Prob.resp;
  return `<div class="pila"><nav class="fila"><a class="volver" href="#retos">${icono('i-back')}Retos</a></nav><h1>¿Probable o imposible?</h1>
  <section class="panel pila" id="prob-panel" tabindex="-1" aria-labelledby="prob-preg">
   <div class="fila prob-cab"><span class="etq">Ronda ${Prob.ronda} de ${RONDAS_PROB}</span><span class="etq ok">Aciertos: ${Prob.aciertos}</span></div>
   <div class="bolsa" role="img" aria-label="La bolsa tiene ${Prob.bolsa.length} fichas: ${contarBolsa(Prob.bolsa)}">${Prob.bolsa.map(x => fichaHTML(x, Prob.sacada === x ? '' : '')).join('')}</div>
   <h2 id="prob-preg" class="prob-preg">Bruni saca una ficha sin mirar. ¿Puede salir una ficha ${fichaHTML(f, 'role="img" aria-label=""')} <b>${f.nom}</b>?</h2>
   <div class="prob-ops" role="group" aria-label="Elegí tu respuesta">${RESP_PROB.map(([k, t]) => `<button type="button" class="boton prob-op ${r ? (k === Prob.ok ? 'bien' : k === r ? 'mal' : '') : ''}" data-prob-r="${k}" ${r ? 'disabled' : ''} aria-pressed="${k === r}">${t}</button>`).join('')}</div>
   <div aria-live="polite" class="pila">${r ? `<p class="prob-expl"><b>${r === Prob.ok ? '¡Muy bien!' : 'Casi.'}</b> ${explicarProb()}</p>
    ${Prob.sacada ? `<p class="prob-sacada">Bruni sacó: ${fichaHTML(Prob.sacada)} <b>${Prob.sacada.nom}</b>.</p>` : ''}
    <div class="fila">${Prob.sacada ? '' : `<button type="button" class="boton" data-prob="sacar">${icono('i-dado')}Que Bruni saque una ficha</button>`}<button type="button" class="boton pri" data-prob="siguiente">${Prob.ronda === RONDAS_PROB ? 'Ver resultado' : 'Siguiente ronda'}</button></div>` : ''}</div>
  </section></div>`;
};
async function accionProb(b) {
  const d = b.dataset;
  if (d.prob === 'empezar') nuevoJuegoProb();
  else if (d.probR && !Prob.resp) { Prob.resp = d.probR; if (d.probR === Prob.ok) Prob.aciertos++; }
  else if (d.prob === 'sacar') Prob.sacada = Prob.bolsa[azar(Prob.bolsa.length)];
  else if (d.prob === 'siguiente') {
    Prob.ronda++;
    if (Prob.ronda <= RONDAS_PROB) armarRonda(Prob.orden[Prob.ronda - 1]);
    else { const p = estado.aj.probable = estado.aj.probable || { mejor: 0, jugadas: 0 }; p.jugadas++; p.mejor = Math.max(p.mejor, Prob.aciertos); guardar(); }
  }
  $('#main').innerHTML = await V.probable();
  const foco = d.probR ? document.querySelector('.prob-expl') : $('#prob-panel'); if (foco) { foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: !d.probR }); }
}

/* ---------- Detective de evoluciones (datos de la Pokédex: campo «de» y cadena) ---------- */
const RONDAS_DET = 8;
const Det = { ronda: 0, aciertos: 0, zona: 'kanto', preg: null, resp: 0 };
function poolDet(zona) { return D.pokedex.especies.filter(e => (zona === 'todos' || e.gen === 1) && !EVO_DESDE_FORMA[e.n]); }
function familiasLineales() {
  const L = D.pokedex.especies; const vistas = new Set(); const out = [];
  L.forEach(e => { if (vistas.has(e.cadena)) return; vistas.add(e.cadena); const et = M.cadenaEvolutiva(e, L); if (et.length === 3 && et.every(x => x.length === 1) && !et.some(x => EVO_DESDE_FORMA[x[0].n])) out.push(et.map(x => x[0])); });
  return out;
}
function armarDet() {
  if (Det.zona === 'orden') { const F = familiasLineales(); const fam = F[azar(F.length)]; let ops = mezclar(fam); while (ops.every((x, i) => x === fam[i])) ops = mezclar(fam); Det.preg = { tipo: 'orden', fam, ops, elegidos: [] }; Det.resp = 0; return; }
  const pool = poolDet(Det.zona); const enPool = new Set(pool.map(e => e.n)); const conHijos = pool.filter(e => pool.some(x => x.de === e.n)); const conPadre = pool.filter(e => e.de && enPool.has(e.de));
  const tipo = azar(2) ? 'hijo' : 'padre';
  let base, ok;
  if (tipo === 'hijo') { base = conHijos[azar(conHijos.length)]; const hijos = pool.filter(x => x.de === base.n); ok = hijos[azar(hijos.length)]; }
  else { base = conPadre[azar(conPadre.length)]; ok = D.espPorN[base.de]; }
  // Distractores: de otras cadenas, preferentemente con un tipo en común con la respuesta correcta.
  const otras = pool.filter(x => x.cadena !== base.cadena);
  const parecidas = mezclar(otras.filter(x => x.tipos.some(t => ok.tipos.includes(t))));
  const dis = [...parecidas, ...mezclar(otras)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 2);
  Det.preg = { tipo, base, ok, ops: mezclar([ok, ...dis]) }; Det.resp = 0;
}
function cadenaTexto(e) { return M.cadenaEvolutiva(e, D.pokedex.especies).map(et => et.map(x => x.nombre).join(' o ')).join(' → '); }
V.detective = async () => {
  const mejor = (estado.aj.detective || {}).mejor || 0;
  const volver = `<nav class="fila"><a class="volver" href="#retos">${icono('i-back')}Retos</a></nav>`;
  if (!Det.ronda) return `<div class="pila">${volver}<h1>Detective de evoluciones</h1>${guia('detective')}
   <section class="panel pila det-intro"><div class="fila cap-cab"><span class="det-bruni">${bruniImg('piensa')}</span><h2>Bruni encontró pistas</h2></div>
    <p>Muchos Pokémon cambian de forma cuando crecen: eso se llama <b>evolucionar</b>. Mirá el Pokémon y descubrí en qué se convierte o de quién viene.</p>
    <div class="fila"><button type="button" class="boton pri" data-det="kanto">${icono('i-album')}Kanto (151 Pokémon)</button><button type="button" class="boton" data-det="todos">${icono('i-tipos')}Todos los Pokémon</button><button type="button" class="boton" data-det="orden">${icono('i-cols')}Ordenar familias</button></div>
    <p class="peq sub">En «Ordenar familias» tocás los tres Pokémon en el orden en que evolucionan: primero el más chico.</p>
    ${mejor ? `<p class="peq"><b>Tu mejor resultado:</b> ${mejor} de ${RONDAS_DET}</p>` : ''}</section></div>`;
  if (Det.ronda > RONDAS_DET) {
    const a = Det.aciertos; return `<div class="pila"><h1>¡Caso resuelto!</h1><section class="panel pila det-fin" id="det-panel" tabindex="-1"><span class="det-bruni">${bruniImg(a >= 6 ? 'festeja' : 'guino')}</span>
     <p class="prob-num"><b>${a}</b> de ${RONDAS_DET}</p><p>${a === RONDAS_DET ? '¡Perfecto! Sos un gran detective de evoluciones.' : a >= 6 ? '¡Muy bien! Conocés muchas evoluciones.' : 'Bien hecho. Cada vez que juegues vas a descubrir evoluciones nuevas.'}</p>
     <div class="fila"><button type="button" class="boton pri" data-det="${Det.zona}">Jugar otra vez</button><button type="button" class="boton" data-det="menu">Elegir otro modo</button><a class="boton" href="#retos">Volver a Retos</a></div></section></div>`;
  }
  if (Det.preg.tipo === 'orden') {
    const { fam, ops, elegidos } = Det.preg; const r = Det.resp; const bien = r === 1;
    return `<div class="pila">${volver}<h1>Detective de evoluciones</h1>
  <section class="panel pila" id="det-panel" tabindex="-1" aria-labelledby="det-preg">
   <div class="fila prob-cab"><span class="etq">Caso ${Det.ronda} de ${RONDAS_DET}</span><span class="etq ok">Aciertos: ${Det.aciertos}</span></div>
   <h2 id="det-preg" class="prob-preg">Ordená la familia: tocá primero al Pokémon más chico y después a sus evoluciones.</h2>
   <ol class="det-orden" aria-label="Tu orden">${[0, 1, 2].map(i => { const x = elegidos[i] && D.espPorN[elegidos[i]]; return `<li class="${x ? 'lleno' : ''}">${x ? `${fotoEspecie(x, false)}<b>${esc(x.nombre)}</b>` : `<span class="peq">${['Primero', 'Después', 'Al final'][i]}</span>`}</li>`; }).join('<li class="flecha" aria-hidden="true">→</li>')}</ol>
   <div class="det-ops" role="group" aria-label="Pokémon para ordenar">${ops.map(x => { const usado = elegidos.includes(x.n); const pos = fam.indexOf(x);
     return `<button type="button" class="boton det-op ${r ? (elegidos.indexOf(x.n) === pos ? 'bien' : 'mal') : ''}" data-det-o="${x.n}" ${usado || r ? 'disabled' : ''} aria-pressed="${usado}">${fotoEspecie(x, false)}<b>${esc(x.nombre)}</b></button>`; }).join('')}</div>
   ${elegidos.length && !r ? `<div class="fila"><button type="button" class="boton" data-det="borrar">Empezar el orden de nuevo</button></div>` : ''}
   <div aria-live="polite" class="pila">${r ? `<p class="prob-expl"><b>${bien ? '¡Muy bien!' : 'Casi.'}</b> El orden es: ${fam.map(x => `<b>${esc(x.nombre)}</b>`).join(' → ')}. ${esc(fam[0].nombre)} evoluciona en ${esc(fam[1].nombre)}, y ${esc(fam[1].nombre)} evoluciona en ${esc(fam[2].nombre)}.</p>
    <div class="fila"><a class="boton" href="#pokemon-${fam[0].n}">Ver la ficha de ${esc(fam[0].nombre)}</a><button type="button" class="boton pri" data-det="siguiente">${Det.ronda === RONDAS_DET ? 'Ver resultado' : 'Siguiente caso'}</button></div>` : ''}</div>
  </section></div>`;
  }
  const { tipo, base, ok, ops } = Det.preg; const r = Det.resp;
  const pregunta = tipo === 'hijo' ? `¿En qué evoluciona <b>${esc(base.nombre)}</b>?` : `¿De qué Pokémon evoluciona <b>${esc(base.nombre)}</b>?`;
  return `<div class="pila">${volver}<h1>Detective de evoluciones</h1>
  <section class="panel pila" id="det-panel" tabindex="-1" aria-labelledby="det-preg">
   <div class="fila prob-cab"><span class="etq">Caso ${Det.ronda} de ${RONDAS_DET}</span><span class="etq ok">Aciertos: ${Det.aciertos}</span></div>
   <div class="det-base">${fotoEspecie(base, false, true)}</div>
   <h2 id="det-preg" class="prob-preg">${pregunta}</h2>
   <div class="det-ops" role="group" aria-label="Elegí tu respuesta">${ops.map(x => `<button type="button" class="boton det-op ${r ? (x.n === ok.n ? 'bien' : x.n === r ? 'mal' : '') : ''}" data-det-r="${x.n}" ${r ? 'disabled' : ''} aria-pressed="${x.n === r}">${fotoEspecie(x, false)}<b>${esc(x.nombre)}</b></button>`).join('')}</div>
   <div aria-live="polite" class="pila">${r ? `<p class="prob-expl"><b>${r === ok.n ? '¡Muy bien!' : 'Casi.'}</b> ${tipo === 'hijo' ? `${esc(base.nombre)} evoluciona en <b>${esc(ok.nombre)}</b>` : `${esc(base.nombre)} evoluciona de <b>${esc(ok.nombre)}</b>`}. Su familia completa: ${esc(cadenaTexto(base))}.</p>
    <div class="fila"><a class="boton" href="#pokemon-${ok.n}">Ver la ficha de ${esc(ok.nombre)}</a><button type="button" class="boton pri" data-det="siguiente">${Det.ronda === RONDAS_DET ? 'Ver resultado' : 'Siguiente caso'}</button></div>` : ''}</div>
  </section></div>`;
};
async function accionDet(b) {
  const d = b.dataset;
  if (d.detO && Det.preg.tipo === 'orden' && !Det.resp) { const P = Det.preg; if (!P.elegidos.includes(+d.detO)) P.elegidos.push(+d.detO);
    if (P.elegidos.length === 3) { Det.resp = P.elegidos.every((n, i) => n === P.fam[i].n) ? 1 : 2; if (Det.resp === 1) Det.aciertos++; } }
  else if (d.det === 'borrar') Det.preg.elegidos = [];
  else if (d.det === 'menu') Det.ronda = 0;
  else if (d.det === 'kanto' || d.det === 'todos' || d.det === 'orden') { Det.zona = d.det; Det.ronda = 1; Det.aciertos = 0; armarDet(); }
  else if (d.detR && !Det.resp) { Det.resp = +d.detR; if (Det.resp === Det.preg.ok.n) Det.aciertos++; }
  else if (d.det === 'siguiente') {
    Det.ronda++;
    if (Det.ronda <= RONDAS_DET) armarDet();
    else { const p = estado.aj.detective = estado.aj.detective || { mejor: 0, jugadas: 0 }; p.jugadas++; p.mejor = Math.max(p.mejor, Det.aciertos); guardar(); }
  }
  $('#main').innerHTML = await V.detective();
  const foco = (d.detR || (d.detO && Det.resp)) ? document.querySelector('.prob-expl') : d.detO ? document.querySelector('[data-det-o]:not([disabled])') || $('#det-panel') : $('#det-panel'); if (foco) { foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: !d.detR && !d.detO }); }
}

/* ---------- Comparar dos Pokémon (datos de la Pokédex: tipos, altura, peso, generación y efectividad) ---------- */
function vecesTexto(a, b, mas, unidad) {
  if (!a || !b) return '';
  const r = a.v / b.v; const g = r >= 1 ? r : 1 / r; const may = r >= 1 ? a : b, men = r >= 1 ? b : a;
  if (g < 1.15) return `${a.e.nombre} y ${b.e.nombre} ${unidad === 'alto' ? 'miden casi lo mismo' : 'pesan casi lo mismo'}.`;
  const veces = g >= 10 ? Math.round(g) : Math.round(g * 10) / 10;
  return g < 1.95 ? `${may.e.nombre} es un poco más ${mas} que ${men.e.nombre}.` : `${may.e.nombre} es unas ${veces.toLocaleString('es-AR')} veces más ${mas} que ${men.e.nombre}.`;
}
function ventajaTipos(at, df) {
  const def = M.defensaJuego(df.tipos, D.pokedex.efectividad);
  const fuertes = def.debil.filter(x => at.tipos.includes(x.tipo)); const nada = def.inmune.filter(x => at.tipos.includes(x.tipo));
  const tn = t => D.tiposNombre[t - 1];
  const out = fuertes.map(x => `Los ataques de tipo <b>${esc(tn(x.tipo))}</b> le hacen ${x.factor === 4 ? '<b>cuatro veces</b>' : 'el <b>doble</b>'} de daño a ${esc(df.nombre)}.`);
  nada.forEach(x => out.push(`Los ataques de tipo <b>${esc(tn(x.tipo))}</b> no le hacen nada a ${esc(df.nombre)}.`));
  return out;
}
function buscarUno(txt) {
  const q = (txt || '').trim(); if (!q) return null;
  const nq = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const exacto = D.pokedex.especies.find(e => [e.nombre, e.en].some(x => (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === nq));
  return exacto || M.buscarEspecies(D.pokedex.especies, { texto: q }, D.tiposNombre)[0] || null;
}
V.comparar = async (arg) => {
  const [a, b] = (arg || '').split('-').map(n => D.espPorN[+n]);
  const opciones = `<datalist id="cmp-lista">${D.pokedex.especies.map(e => `<option value="${esc(e.nombre)}"></option>`).join('')}</datalist>`;
  const campo = (id, e, txt) => `<label class="pila cmp-campo"><span><b>${txt}</b></span><input id="${id}" type="search" list="cmp-lista" autocomplete="off" value="${e ? esc(e.nombre) : ''}" placeholder="Nombre o número"></label>`;
  const form = `<form class="panel pila cmp-form" role="search" aria-label="Elegir dos Pokémon"><div class="cmp-campos">${campo('cmp-a', a, 'Primer Pokémon')}${campo('cmp-b', b, 'Segundo Pokémon')}</div>${opciones}
   <div class="fila"><button type="button" class="boton pri" data-accion="comparar">${icono('i-tipos')}Comparar</button><button type="button" class="boton" data-accion="comparar-azar">Dos Pokémon sorpresa</button></div><p id="cmp-aviso" class="peq" aria-live="polite"></p></form>`;
  const cab = `<div class="pila"><nav class="fila"><a class="volver" href="#pokedex">${icono('i-back')}Pokédex</a></nav><h1>Comparar Pokémon</h1>${guia('comparar')}${form}`;
  if (!a || !b) return cab + '</div>';
  const fila = (t, fa, fb) => `<tr><th scope="row">${t}</th><td>${fa}</td><td>${fb}</td></tr>`;
  const m = x => (x / 10).toLocaleString('es-AR');
  const etapa = e => { const et = M.cadenaEvolutiva(e, D.pokedex.especies); const i = et.findIndex(s => s.some(x => x.n === e.n)); return et.length === 1 && et[0].length === 1 ? 'No evoluciona' : ['Básico', 'Primera evolución', 'Segunda evolución'][i] || 'Evolución'; };
  const especial = e => e.leg ? 'Legendario' : e.sing ? 'Singular' : e.bebe ? 'Bebé' : 'No';
  const alt = vecesTexto({ e: a, v: a.alt }, { e: b, v: b.alt }, 'alto', 'alto'), pes = vecesTexto({ e: a, v: a.peso }, { e: b, v: b.peso }, 'pesado', 'pesado');
  const va = ventajaTipos(a, b), vb = ventajaTipos(b, a);
  const dice = a.n === b.n ? `Elegiste dos veces a ${a.nombre}. Probá con otro Pokémon.` : [alt, pes].join(' ');
  return cab + `<section class="panel pila cmp-res" id="cmp-res" tabindex="-1" aria-labelledby="h-cmp"><h2 id="h-cmp">${esc(a.nombre)} y ${esc(b.nombre)}</h2>
   <div class="cmp-fotos">${[a, b].map(e => `<a href="#pokemon-${e.n}" class="cmp-foto">${fotoEspecie(e, false, true)}<b>${esc(e.nombre)}</b><span class="peq">N.º ${n3(e.n)}</span></a>`).join('<span class="cmp-vs" aria-hidden="true">y</span>')}</div>
   <div class="tabla-mov"><table class="cmp-tabla"><caption class="oculto">Datos de ${esc(a.nombre)} y ${esc(b.nombre)}</caption><thead><tr><th scope="col">Dato</th><th scope="col">${esc(a.nombre)}</th><th scope="col">${esc(b.nombre)}</th></tr></thead><tbody>
    ${fila('Tipos', a.tipos.map(tipoChip).join(' '), b.tipos.map(tipoChip).join(' '))}
    ${fila('Altura', m(a.alt) + ' m', m(b.alt) + ' m')}${fila('Peso', m(a.peso) + ' kg', m(b.peso) + ' kg')}
    ${fila('Generación', ROMANO[a.gen] + ' · ' + esc(D.pokedex.generaciones[a.gen - 1].region), ROMANO[b.gen] + ' · ' + esc(D.pokedex.generaciones[b.gen - 1].region))}
    ${fila('Etapa', etapa(a), etapa(b))}${fila('Especial', especial(a), especial(b))}</tbody></table></div>
   <div class="cmp-dice pila"><div class="fila cap-cab"><span class="det-bruni">${bruniImg('guino')}</span><h3>Bruni compara</h3></div><p>${esc(dice)}</p>
    <h3>En los videojuegos, por sus tipos</h3>${va.length || vb.length ? `<ul>${va.map(x => `<li>${x}</li>`).join('')}${vb.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>Ninguno de los dos tiene ventaja de tipo sobre el otro.</p>`}
    <p class="peq sub">Esto vale para los ataques del mismo tipo que cada Pokémon. En el juego de cartas, la debilidad está impresa en cada carta.</p>
    <div class="fila"><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(dice)}">${icono('i-voz')}Escuchar</button></div></div>
  </section></div>`;
};

/* ---------- Dos pistas, un Pokémon (pista de región y pista de tipo, de la Pokédex) ---------- */
const RONDAS_PIS = 8;
const Pis = { ronda: 0, aciertos: 0, conUna: 0, preg: null, resp: 0, pistas: 1 };
function armarPis() {
  const L = D.pokedex.especies;
  for (let intento = 0; intento < 50; intento++) {
    const ok = L[azar(L.length)]; const tipo = ok.tipos[azar(ok.tipos.length)];
    const mismaRegion = L.filter(x => x.gen === ok.gen && !x.tipos.includes(tipo));
    const mismoTipo = L.filter(x => x.gen !== ok.gen && x.tipos.includes(tipo));
    if (!mismaRegion.length || !mismoTipo.length) continue;
    Pis.preg = { ok, tipo, ops: mezclar([ok, mismaRegion[azar(mismaRegion.length)], mismoTipo[azar(mismoTipo.length)]]) }; Pis.resp = 0; Pis.pistas = 1; return;
  }
}
V.pistas = async () => {
  const mejor = (estado.aj.pistas || {}).mejor || 0;
  const volver = `<nav class="fila"><a class="volver" href="#retos">${icono('i-back')}Retos</a></nav>`;
  if (!Pis.ronda) return `<div class="pila">${volver}<h1>Dos pistas, un Pokémon</h1>${guia('pistas')}
   <section class="panel pila"><div class="fila cap-cab"><span class="det-bruni">${bruniImg('explora')}</span><h2>Bruni esconde un Pokémon</h2></div>
    <p>Bruni te da una pista: <b>de qué región es</b>. Si necesitás ayuda, pedile la segunda pista: <b>de qué tipo es</b>. Con las dos pistas, solo uno de los tres Pokémon cumple todo.</p>
    <button type="button" class="boton pri" data-pis="empezar">${icono('i-dado')}Empezar (${RONDAS_PIS} rondas)</button>${mejor ? `<p class="peq"><b>Tu mejor resultado:</b> ${mejor} de ${RONDAS_PIS}</p>` : ''}</section></div>`;
  if (Pis.ronda > RONDAS_PIS) {
    const a = Pis.aciertos; return `<div class="pila"><h1>¡Lo encontraste!</h1><section class="panel pila pis-fin" id="pis-panel" tabindex="-1"><span class="det-bruni">${bruniImg(a >= 6 ? 'festeja' : 'guino')}</span>
     <p class="prob-num"><b>${a}</b> de ${RONDAS_PIS}</p><p>${Pis.conUna ? `Adivinaste ${Pis.conUna} con una sola pista. ` : ''}${a === RONDAS_PIS ? '¡Perfecto! Sos un gran explorador de regiones y tipos.' : a >= 6 ? '¡Muy bien! Ya conocés muchas regiones y tipos.' : 'Bien hecho. Cada vez que juegues vas a conocer más Pokémon.'}</p>
     <div class="fila"><button type="button" class="boton pri" data-pis="empezar">Jugar otra vez</button><a class="boton" href="#retos">Volver a Retos</a></div></section></div>`;
  }
  const { ok, tipo, ops } = Pis.preg; const r = Pis.resp; const g = D.pokedex.generaciones[ok.gen - 1];
  const tn = D.tiposNombre[tipo - 1];
  return `<div class="pila">${volver}<h1>Dos pistas, un Pokémon</h1>
  <section class="panel pila" id="pis-panel" tabindex="-1" aria-labelledby="pis-preg">
   <div class="fila prob-cab"><span class="etq">Ronda ${Pis.ronda} de ${RONDAS_PIS}</span><span class="etq ok">Aciertos: ${Pis.aciertos}</span></div>
   <h2 id="pis-preg" class="prob-preg">¿Qué Pokémon esconde Bruni?</h2>
   <ol class="pis-lista"><li class="pis-pista"><b>Pista 1:</b> es de la región de <b>${esc(g.region)}</b> (generación ${ROMANO[ok.gen]}).</li>
    ${Pis.pistas > 1 || r ? `<li class="pis-pista"><b>Pista 2:</b> tiene el tipo ${tipoChip(tipo)}.</li>` : ''}</ol>
   ${Pis.pistas < 2 && !r ? `<div class="fila"><button type="button" class="boton" data-pis="pista">${icono('i-voz')}Pedir la segunda pista</button></div>` : ''}
   <div class="det-ops" role="group" aria-label="Elegí tu respuesta">${ops.map(x => `<button type="button" class="boton det-op ${r ? (x.n === ok.n ? 'bien' : x.n === r ? 'mal' : '') : ''}" data-pis-r="${x.n}" ${r ? 'disabled' : ''} aria-pressed="${x.n === r}">${fotoEspecie(x, false)}<b>${esc(x.nombre)}</b></button>`).join('')}</div>
   <div aria-live="polite" class="pila">${r ? `<p class="prob-expl"><b>${r === ok.n ? '¡Muy bien!' : 'Casi.'}</b> Era <b>${esc(ok.nombre)}</b>: es de ${esc(g.region)} y tiene el tipo ${esc(tn)}. ${ops.filter(x => x.n !== ok.n).map(x => x.gen === ok.gen ? `${esc(x.nombre)} también es de ${esc(g.region)}, pero no tiene el tipo ${esc(tn)}.` : `${esc(x.nombre)} tiene el tipo ${esc(tn)}, pero es de ${esc(D.pokedex.generaciones[x.gen - 1].region)}.`).join(' ')}</p>
    <div class="fila"><a class="boton" href="#pokemon-${ok.n}">Ver la ficha de ${esc(ok.nombre)}</a><button type="button" class="boton pri" data-pis="siguiente">${Pis.ronda === RONDAS_PIS ? 'Ver resultado' : 'Siguiente ronda'}</button></div>` : ''}</div>
  </section></div>`;
};
async function accionPis(b) {
  const d = b.dataset;
  if (d.pis === 'empezar') { Object.assign(Pis, { ronda: 1, aciertos: 0, conUna: 0 }); armarPis(); }
  else if (d.pis === 'pista') Pis.pistas = 2;
  else if (d.pisR && !Pis.resp) { Pis.resp = +d.pisR; if (Pis.resp === Pis.preg.ok.n) { Pis.aciertos++; if (Pis.pistas === 1) Pis.conUna++; } }
  else if (d.pis === 'siguiente') {
    Pis.ronda++;
    if (Pis.ronda <= RONDAS_PIS) armarPis();
    else { const p = estado.aj.pistas = estado.aj.pistas || { mejor: 0, jugadas: 0 }; p.jugadas++; p.mejor = Math.max(p.mejor, Pis.aciertos); guardar(); }
  }
  $('#main').innerHTML = await V.pistas();
  const foco = d.pisR ? document.querySelector('.prob-expl') : d.pis === 'pista' ? document.querySelectorAll('.pis-pista')[1] : $('#pis-panel'); if (foco) { foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: !d.pisR }); }
}

/* ---------- Laboratorio de Bruni (tanda 03): retos R03-14, R03-07/R03-03 y R03-04, sin reloj, sin penalización y con salida libre ---------- */
// R03-14 · El laboratorio de PS: cuentas con los PS impresos en fichas oficiales (cotejados con datos/cartas de BRUNI).
const FICHAS_PS = [{ n: 'Koraidon ex', id: 'sv4pt5-245', ps: 230 }, { n: 'Caterpie', id: 'sv9-1', ps: 50 }, { n: 'Meowth ex', id: 'me3-121', ps: 170 },
  { n: 'Mega Lucario ex', id: 'me1-188', ps: 340 }, { n: 'Flygon', id: 'me2-53', ps: 150 }, { n: 'Genesect ex', id: 'zsv10pt5-67', ps: 220 }];
const RONDAS_LAB = 5;
const Lab = { modo: '', ronda: 0, aciertos: 0, preg: null, resp: null, cuenta: false, orden: [], listo: false };
const unoDe = a => a[azar(a.length)];
function armarPs() {
  const nivel = Lab.ronda <= 2 ? 1 : Lab.ronda <= 4 ? 2 : 3; let p;
  if (nivel === 1) { const [a, b] = mezclar(FICHAS_PS.filter((x, i, A) => A.findIndex(y => y.ps === x.ps) === i)).slice(0, 2); p = { nivel, a, b, enun: `¿Cuál tiene más PS: ${a.n} o ${b.n}?`, ops: [a.n, b.n], ok: a.ps > b.ps ? a.n : b.n, cuenta: `${a.n} tiene ${a.ps} PS y ${b.n} tiene ${b.ps} PS. ${Math.max(a.ps, b.ps)} es más que ${Math.min(a.ps, b.ps)}.` }; }
  else if (nivel === 2) { const a = unoDe(FICHAS_PS.filter(x => x.ps < 300)); const meta = Math.ceil((a.ps + 10) / 100) * 100; const ok = meta - a.ps; p = { nivel, a, enun: `${a.n} tiene ${a.ps} PS. ¿Cuántos le faltan para llegar a ${meta}?`, ops: mezclar([ok, ok + 10, Math.max(10, ok - 10) === ok ? ok + 20 : Math.max(10, ok - 10)]).map(String), ok: String(ok), cuenta: `${meta} − ${a.ps} = ${ok}.` }; }
  else { const a = unoDe(FICHAS_PS.filter(x => x.ps >= 100)); const d = 10 * (2 + Math.floor(Math.random() * Math.min(10, a.ps / 10 - 3))); const ok = a.ps - d; p = { nivel, a, enun: `${a.n} tiene ${a.ps} PS y recibe ${d} puntos de daño, sin otros efectos. ¿Cuántos PS le quedan?`, ops: mezclar([ok, ok + 10, ok - 10]).map(String), ok: String(ok), cuenta: `${a.ps} − ${d} = ${ok}. Restamos de a 10: son ${d / 10} fichas de diez.` }; }
  Lab.preg = p; Lab.resp = null; Lab.cuenta = false;
}
// R03-07 y R03-03 · El tren del tiempo: ordenar hitos de la Historia (datos/historia.json, solo verificados, años distintos).
function armarTren() {
  const H = D.historia.hitos.filter(h => h.estado === 'Verificado oficialmente' && /^\d{4}-\d{2}-\d{2}$/.test(h.fecha) && !h.titulo.startsWith('Anuncio'));
  let sel = []; for (let k = 0; k < 50 && sel.length < 3; k++) { const h = unoDe(H); if (!sel.some(x => x.fecha.slice(0, 4) === h.fecha.slice(0, 4))) sel.push(h); }
  Lab.preg = { hitos: sel }; Lab.orden = mezclar(sel.map((_, i) => i)); if (Lab.orden.every((x, i) => sel[x].fecha <= (sel[Lab.orden[i + 1]] || { fecha: '9999' }).fecha)) Lab.orden.reverse();
  Lab.resp = null; Lab.cuenta = false;
}
// R03-04 · El mismo número, otra forma: dos fichas comparten número nacional; la tercera es otra especie.
const CASOS_FORMA = [[37, 'vulpix-alola', 38, 'ninetales-alola'], [26, 'raichu-alola', 25, null], [58, 'growlithe-hisui', 59, null], [52, 'meowth-galar', 863, null], [194, 'wooper-paldea', 195, null], [100, 'voltorb-hisui', 101, 'electrode-hisui']];
function fichaForma(n, clave) {
  const e = D.espPorN[n]; const f = clave && e.formas.find(x => x.clave === clave);
  return { n, nombre: f ? `${e.nombre} ${f.nombre.replace(/^Forma de /, 'de ')}` : e.nombre, tipos: f ? f.tipos : e.tipos, clave: clave || String(n) };
}
function armarFormas() {
  const [n, clave, otro, claveOtro] = CASOS_FORMA[(Lab.ronda - 1) % CASOS_FORMA.length];
  Lab.preg = { fichas: mezclar([fichaForma(n, null), fichaForma(n, clave), fichaForma(otro, claveOtro)]), n }; Lab.orden = []; Lab.resp = null; Lab.cuenta = false;
}
const LAB_INFO = {
  ps: ['El laboratorio de PS', 'Compará, sumá y restá con los PS de fichas reales del juego de cartas.', 'i-tipos'],
  tren: ['El tren del tiempo', 'Ordená tres momentos de la historia de Pokémon, del más viejo al más nuevo.', 'i-reloj'],
  formas: ['El mismo número, otra forma', 'Encontrá las dos fichas que comparten número en la Pokédex.', 'i-dex'] };
V.laboratorio = async (arg) => {
  await extra('historia');
  if (LAB_INFO[arg] && Lab.modo !== arg) Object.assign(Lab, { modo: arg, ronda: 0, aciertos: 0, preg: null });
  if (!LAB_INFO[arg]) Lab.modo = '';
  const cab = `<nav class="fila"><a class="volver" href="#retos">${icono('i-back')}Retos</a></nav>`;
  if (!Lab.modo) return `<div class="pila">${cab}<h1>Laboratorio de Bruni</h1>${guia('laboratorio')}
   <div class="mosaico">${Object.entries(LAB_INFO).map(([k, [t, s, ic]], i) => `<a class="loseta l${i + 2}" href="#laboratorio-${k}">${icono(ic)}<div><b>${t}</b><span>${s}${(estado.aj.laboratorio || {})[k] ? ` · tu mejor: ${estado.aj.laboratorio[k]} de ${RONDAS_LAB}` : ''}</span></div></a>`).join('')}</div>
   <p class="peq sub">Sin reloj y sin perder nada: podés salir cuando quieras y volver a jugar.</p></div>`;
  const [titulo, sub] = LAB_INFO[Lab.modo]; const mejor = (estado.aj.laboratorio || {})[Lab.modo];
  const head = `<div class="pila">${cab}<h1>${titulo}</h1><p class="sub">${sub}</p>`;
  if (!Lab.ronda) return `${head}<section class="panel pila lab-inicio" id="lab-panel"><span class="det-bruni">${bruniImg('piensa')}</span><p>Son ${RONDAS_LAB} rondas. Si te equivocás, Bruni te muestra la cuenta o la pista.</p>
    <button type="button" class="boton pri" data-lab="empezar">Empezar</button>${mejor ? `<p class="peq"><b>Tu mejor resultado:</b> ${mejor} de ${RONDAS_LAB}</p>` : ''}<a class="boton" href="#laboratorio">Elegir otro reto</a></section></div>`;
  if (Lab.ronda > RONDAS_LAB) return `${head}<section class="panel pila" id="lab-panel"><span class="det-bruni">${bruniImg('festeja')}</span><p class="prob-num"><b>${Lab.aciertos}</b> de ${RONDAS_LAB}</p>
    <p>${Lab.aciertos === RONDAS_LAB ? '¡Perfecto! Lo resolviste todo.' : Lab.aciertos >= 3 ? '¡Muy bien! Ya casi lo dominás.' : 'Bien hecho. Cada vez que practiques te va a salir mejor.'}</p>
    <div class="fila"><button type="button" class="boton pri" data-lab="empezar">Jugar otra vez</button><a class="boton" href="#laboratorio">Elegir otro reto</a><a class="boton" href="#retos">Volver a Retos</a></div></section></div>`;
  const p = Lab.preg; const r = Lab.resp; let cuerpo = '';
  if (Lab.modo === 'ps') {
    cuerpo = `<p class="lab-enun"><b>${esc(p.enun)}</b></p>${p.a ? `<div class="lab-ficha" aria-label="Ficha de ejemplo"><b>${esc(p.a.n)}</b><span class="lab-ps">${p.a.ps} PS</span>${p.b ? `<b>${esc(p.b.n)}</b><span class="lab-ps">${p.b.ps} PS</span>` : ''}</div>` : ''}
     <div class="det-ops" role="group" aria-label="Elegí tu respuesta">${p.ops.map(o => `<button type="button" class="boton det-op ${r ? (o === p.ok ? 'bien' : o === r ? 'mal' : '') : ''}" data-lab-r="${esc(o)}" ${r ? 'disabled' : ''} aria-pressed="${o === r}"><b>${esc(o)}</b></button>`).join('')}</div>
     ${!r ? `<div class="fila"><button type="button" class="boton" data-lab="cuenta">Ver la cuenta</button></div>` : ''}${Lab.cuenta && !r ? `<p class="prob-expl">${esc(p.cuenta)}</p>` : ''}
     ${r ? `<p class="prob-expl" aria-live="polite"><b>${r === p.ok ? '¡Muy bien!' : 'Casi.'}</b> ${esc(p.cuenta)}</p>` : ''}
     <p class="peq sub fuente">PS impresos en las fichas oficiales (${esc((p.a ? [p.a, p.b] : []).filter(Boolean).map(x => x.id).join(', '))}). El daño es imaginario, para practicar la cuenta.</p>`;
  } else if (Lab.modo === 'tren') {
    const H = p.hitos; const conAnio = estado.aj.modo === 'avanzado' ? Lab.cuenta : true;
    const correcto = r !== null && Lab.orden.every((x, i) => i === 0 || H[Lab.orden[i - 1]].fecha <= H[x].fecha);
    cuerpo = `<p class="lab-enun"><b>Ordená del más viejo (arriba) al más nuevo (abajo).</b></p><ol class="lab-tren">${Lab.orden.map((x, i) => `<li class="panel-int"><div><b>${esc(H[x].titulo)}</b>${conAnio || r !== null ? `<span class="peq sub"> · ${esc(fechaHito(H[x].fecha))}</span>` : ''}</div>
      ${r === null ? `<div class="fila"><button type="button" class="boton chico" data-lab="antes" data-lab-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Mover antes: ${esc(H[x].titulo)}">↑ Antes</button><button type="button" class="boton chico" data-lab="despues" data-lab-i="${i}" ${i === Lab.orden.length - 1 ? 'disabled' : ''} aria-label="Mover después: ${esc(H[x].titulo)}">↓ Después</button></div>` : ''}</li>`).join('')}</ol>
      ${r === null ? `<div class="fila">${!conAnio ? `<button type="button" class="boton" data-lab="cuenta">Ver los años (pista)</button>` : ''}<button type="button" class="boton pri" data-lab="listo">Listo, revisar</button></div>`
      : `<p class="prob-expl" aria-live="polite"><b>${correcto ? '¡Bien! Comparaste los años.' : 'Casi. Mirá el año de cada uno: así queda bien ordenado.'}</b> ${[...H].sort((a, b) => a.fecha < b.fecha ? -1 : 1).map(h => `${esc(h.titulo)} (${h.fecha.slice(0, 4)})`).join(' → ')}.</p>`}`;
  } else {
    const F = p.fichas; const sel = Lab.orden;
    const correcto = r !== null && sel.length === 2 && sel.every(k => F[k].n === p.n);
    cuerpo = `<p class="lab-enun"><b>Tocá las dos fichas que tienen el mismo número en la Pokédex.</b></p><div class="det-ops" role="group" aria-label="Fichas">${F.map((f, k) => `<button type="button" class="boton det-op lab-forma ${r !== null ? (f.n === p.n ? 'bien' : sel.includes(k) ? 'mal' : '') : ''}" data-lab="elegir" data-lab-i="${k}" aria-pressed="${sel.includes(k)}" ${r !== null ? 'disabled' : ''}><b>${esc(f.nombre)}</b><span class="peq">N.º ${n3(f.n)} · ${f.tipos.map(t => esc(D.tiposNombre[t - 1])).join(' y ')}</span></button>`).join('')}</div>
     ${r === null ? `<div class="fila"><button type="button" class="boton pri" data-lab="listo" ${sel.length === 2 ? '' : 'disabled'}>Listo, revisar</button></div>`
     : `<p class="prob-expl" aria-live="polite"><b>${correcto ? '¡Muy bien!' : 'Casi.'}</b> ${esc(F.filter(f => f.n === p.n).map(f => f.nombre).join(' y '))} comparten el N.º ${n3(p.n)}: son la misma especie en otra forma. ${esc(F.find(f => f.n !== p.n).nombre)} es otra especie, con su propio número.</p>`}`;
  }
  const leer = Lab.modo === 'ps' ? p.enun : Lab.modo === 'tren' ? `Ordená del más viejo al más nuevo: ${Lab.orden.map(x => p.hitos[x].titulo).join('; ')}.` : `Tocá las dos fichas que tienen el mismo número en la Pokédex: ${p.fichas.map(f => f.nombre).join('; ')}.`;
  return `${head}<section class="panel pila" id="lab-panel"><div class="fila" style="justify-content:space-between"><p class="peq"><b>Ronda ${Lab.ronda} de ${RONDAS_LAB}</b></p><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(leer)}">${icono('i-voz')}Escuchar</button></div>${cuerpo}
   ${r !== null && r !== undefined ? `<div class="fila"><button type="button" class="boton pri" data-lab="siguiente">${Lab.ronda === RONDAS_LAB ? 'Ver resultado' : 'Siguiente ronda'}</button></div>` : ''}</section></div>`;
};
async function accionLab(b) {
  const d = b.dataset; const armar = { ps: armarPs, tren: armarTren, formas: armarFormas }[Lab.modo];
  if (d.lab === 'empezar') { Object.assign(Lab, { ronda: 1, aciertos: 0 }); armar(); }
  else if (d.lab === 'cuenta') Lab.cuenta = true;
  else if (d.labR !== undefined && Lab.resp === null) { Lab.resp = d.labR; if (d.labR === Lab.preg.ok) Lab.aciertos++; }
  else if ((d.lab === 'antes' || d.lab === 'despues') && Lab.resp === null) { const i = +d.labI, j = d.lab === 'antes' ? i - 1 : i + 1; [Lab.orden[i], Lab.orden[j]] = [Lab.orden[j], Lab.orden[i]]; Lab.foco = j; }
  else if (d.lab === 'elegir' && Lab.resp === null) { const k = +d.labI; const s = Lab.orden; const at = s.indexOf(k); if (at >= 0) s.splice(at, 1); else { s.push(k); if (s.length > 2) s.shift(); } }
  else if (d.lab === 'listo' && Lab.resp === null) {
    let ok;
    if (Lab.modo === 'tren') { const H = Lab.preg.hitos; ok = Lab.orden.every((x, i) => i === 0 || H[Lab.orden[i - 1]].fecha <= H[x].fecha); }
    else ok = Lab.orden.length === 2 && Lab.orden.every(k => Lab.preg.fichas[k].n === Lab.preg.n);
    Lab.resp = ok ? 'ok' : 'no'; if (ok) Lab.aciertos++;
  }
  else if (d.lab === 'siguiente') {
    Lab.ronda++;
    if (Lab.ronda <= RONDAS_LAB) armar();
    else { const L = estado.aj.laboratorio = estado.aj.laboratorio || {}; L[Lab.modo] = Math.max(L[Lab.modo] || 0, Lab.aciertos); guardar(); }
  }
  $('#main').innerHTML = await V.laboratorio(Lab.modo);
  const foco = (d.lab === 'antes' || d.lab === 'despues') ? document.querySelectorAll('.lab-tren li')[Lab.foco]?.querySelector('button:not([disabled])') : d.lab === 'elegir' ? document.querySelector(`[data-lab-i="${d.labI}"]`) : (d.labR !== undefined || d.lab === 'listo') ? document.querySelector('.prob-expl') : $('#lab-panel');
  if (foco) { if (!foco.matches('button')) foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: true }); }
}

/* ---------- Diplomitas de explorador: se ganan por dominar un tema (no miden inteligencia ni piden compras) ---------- */
function etapasIQ() { try { const iq = JSON.parse(localStorage.getItem('iqbruno.estado.v1')) || {}; return iq.camino && typeof iq.camino === 'object' ? Object.values(iq.camino).filter(x => x && x.aprobada).length : 0; } catch (err) { return 0; } }
const DIPLOMAS = [
  { id: 'historia', t: 'Explorador de la historia', s: 'Leíste los capítulos de cómo nació Pokémon.', href: '#historia', ilu: 'ilu-mapa', med: 'lector', c: 'cielo', v: () => leidos().length, de: () => D.historia.origen.length, u: 'capítulos leídos' },
  { id: 'desde-cero', t: 'Pokémon desde cero', s: 'Completaste las etapas del camino de IQ Bruno.', href: ENLACES.iq + '#camino', ilu: 'ilu-libro', med: 'explorador', c: 'rojo', v: etapasIQ, de: () => 8, u: 'etapas aprobadas' },
  { id: 'cartas', t: 'Aprendiz del juego de cartas', s: 'Terminaste los 10 niveles para aprender a jugar.', href: '#aprender', ilu: 'ilu-cartas', med: 'coleccion', c: 'verde', v: () => LECCIONES.filter((l, i) => progresoAcademia()[i + 1]).length, de: () => LECCIONES.length, u: 'niveles' },
  { id: 'evoluciones', t: 'Detective de evoluciones', s: 'Resolviste al menos 6 de 8 casos de evoluciones.', href: '#detective', ilu: 'ilu-idea', med: 'memoria', c: 'sol', v: () => (estado.aj.detective || {}).mejor || 0, de: () => 6, u: 'casos en tu mejor partida' },
  { id: 'regiones', t: 'Explorador de regiones y tipos', s: 'Encontraste al menos 6 de 8 Pokémon con dos pistas.', href: '#pistas', ilu: 'ilu-brujula', med: 'orientacion', c: 'menta', v: () => (estado.aj.pistas || {}).mejor || 0, de: () => 6, u: 'aciertos en tu mejor partida' },
  { id: 'probabilidad', t: 'Experto en probabilidades', s: 'Acertaste al menos 6 de 8 rondas de fichas.', href: '#probable', ilu: 'ilu-gorro', med: 'estrella', c: 'lila', v: () => (estado.aj.probable || {}).mejor || 0, de: () => 6, u: 'aciertos en tu mejor partida' },
  { id: 'estratega', t: 'Estratega', s: 'Resolviste todos los desafíos del juego de cartas.', href: '#jugar-desafio', ilu: 'ilu-vs', med: 'logro', c: 'naranja', v: () => (estado.aj.desafios || []).length, de: () => DESAFIOS.length, u: 'desafíos' }
];
function diplomasGanados() {
  const g = estado.aj.diplomas = estado.aj.diplomas || {}; let nuevo = false;
  DIPLOMAS.forEach(d => { if (!g[d.id] && d.v() >= d.de()) { g[d.id] = new Date().toISOString().slice(0, 10); nuevo = true; } });
  if (nuevo) guardar(); return g;
}
V.diplomas = async () => {
  await extra('historia'); const g = diplomasGanados(); const n = DIPLOMAS.filter(d => g[d.id]).length;
  return `<div class="pila"><nav class="fila"><a class="volver" href="#retos">${icono('i-back')}Retos</a></nav><h1>Mis diplomas</h1>${guia('diplomas')}
  <p class="sub"><b>${n} de ${DIPLOMAS.length}</b> diplomas ganados. Cada diploma se gana aprendiendo un tema, a tu ritmo y sin compras.</p>
  <ul class="dip-lista sin-vineta">${DIPLOMAS.map(d => { const v = Math.min(d.v(), d.de()), de = d.de(), ok = !!g[d.id];
    return `<li class="dip mundo-${d.c} ${ok ? 'ganado' : ''}"><img class="ilu" src="ilus/medallas/${d.med}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><div class="pila"><h2>${esc(d.t)}${ok ? ' <span class="etq ok">¡Ganado!</span>' : ''}</h2><p class="peq">${esc(d.s)}</p>
     <div class="barra-prog" role="progressbar" aria-label="${esc(d.t)}" aria-valuemin="0" aria-valuemax="${de}" aria-valuenow="${v}"><span style="width:${Math.round(v / de * 100)}%"></span></div><p class="peq">${v} de ${de} ${esc(d.u)}</p>
     <div class="fila">${ok ? `<a class="boton pri" href="#diploma-${d.id}">Ver mi diploma</a>` : `<a class="boton" href="${d.href}">Practicar</a>`}</div></div></li>`; }).join('')}</ul>
  <p class="peq sub">Los diplomas muestran lo que aprendiste. No miden la inteligencia.</p></div>`;
};
V.diploma = async (arg) => {
  await extra('historia'); const g = diplomasGanados(); const d = DIPLOMAS.find(x => x.id === arg);
  if (!d) return V.noEncontrado();
  if (!g[d.id]) return `<div class="pila"><nav class="fila"><a class="volver" href="#diplomas">${icono('i-back')}Mis diplomas</a></nav><h1>${esc(d.t)}</h1><section class="panel pila"><p>Todavía no ganaste este diploma. ¡Te falta poco! ${esc(d.s)}</p><div class="fila"><a class="boton pri" href="${d.href}">Practicar</a></div></section></div>`;
  return `<div class="pila"><nav class="fila no-imprimir"><a class="volver" href="#diplomas">${icono('i-back')}Mis diplomas</a></nav><h1 class="oculto">Diploma: ${esc(d.t)}</h1>
  <section class="diploma mundo-${d.c}" aria-label="Diploma"><span class="dip-arriba"><img class="dip-medalla" src="ilus/medallas/${d.med}.webp" alt="" width="110" height="110" decoding="async"><span class="det-bruni dip-bruni">${bruniImg('festeja')}</span></span>
   <p class="dip-pre">Diploma de explorador</p><p class="dip-nombre">${esc(estado.aj.apodo || 'Entrenador')}</p><p>ganó el diploma</p><p class="dip-titulo">${esc(d.t)}</p><p>${esc(d.s)}</p>
   <p class="peq">${esc(fecha(g[d.id]))} · Firmado: Bruni, tu guía</p></section>
  <div class="fila no-imprimir"><button type="button" class="boton pri" data-accion="imprimir">Imprimir o guardar en PDF</button><a class="boton" href="#diplomas">Ver todos mis diplomas</a></div></div>`;
};

/* ---------- Mis descubrimientos: Pokémon que el chico abrió y un reto corto voluntario (sin rachas ni puntos que se pierdan) ---------- */
const vistos = () => (estado.aj.vistos = estado.aj.vistos || []);
function anotarVisto(n) { const v = vistos().filter(x => x !== n); v.unshift(n); estado.aj.vistos = v.slice(0, 300); guardar(); }
const Reto = { preg: [], i: 0, aciertos: 0, resp: 0 };
function armarReto() {
  const L = mezclar(vistos()).slice(0, 3).map(n => D.espPorN[n]).filter(Boolean);
  Reto.preg = L.map(e => { const ok = e.tipos[azar(e.tipos.length)]; const otros = mezclar(D.pokedex.tipos.map(t => t.id).filter(t => !e.tipos.includes(t))).slice(0, 2); return { e, ok, ops: mezclar([ok, ...otros]) }; });
  Object.assign(Reto, { i: 0, aciertos: 0, resp: 0 });
}
/* ---------- Viaje por las regiones: una página por región, armada con los datos de la Pokédex ---------- */
// Profesores de cada región (nombres en español verificados en WikiDex «Profesor Pokémon»). En Paldea, el director Clavel deja elegir el primer compañero.
const PROF_REGION = ['', 'El profesor de la región es el Profesor Oak.', 'El profesor de la región es el Profesor Elm.', 'El profesor de la región es el Profesor Abedul.', 'El profesor de la región es el Profesor Serbal.', 'La profesora de la región es la Profesora Encina.', 'El profesor de la región es el Profesor Ciprés.', 'El profesor de la región es el Profesor Kukui.', 'La profesora de la región es la Profesora Magnolia, que estudia el Dinamax.', 'En la academia de Paldea, el director Clavel te deja elegir tu primer compañero.'];
// Curiosidades verificadas de la tanda 02 (Bulbapedia, páginas de cada región, y WikiDex para los nombres en español; consulta 19/12/2026).
const CURIOSIDADES_REGION = [null,
  ['El laboratorio del Profesor Oak está en Pueblo Paleta.', 'La Liga Pokémon de Kanto está en la Meseta Añil.'],
  ['Johto está justo al oeste de Kanto: en Oro y Plata se puede viajar a las dos regiones.', 'El Profesor Elm te da tu primer compañero en Pueblo Primavera.', 'Oro HeartGold y Plata SoulSilver son los remakes de Oro y Plata.'],
  ['Elegís a tu primer compañero en la Ruta 101, cuando ayudás al Profesor Abedul.'],
  ['El laboratorio del Profesor Serbal está en Pueblo Arena.', 'En el norte de Sinnoh nieva casi siempre, como en Ciudad Puntaneva.',
    'En Diamante Brillante y Perla Reluciente, las Grutas del Subsuelo pasan por debajo de la región. Con el Kit de Explorador se buscan fósiles y tesoros.',
    'En las Galas Superconcurso se luce el estilo, el baile y los movimientos de tu Pokémon.', 'En la Plaza Amistad de Ciudad Corazón podés pasear con hasta seis Pokémon a la vez.',
    'Hace mucho tiempo, Sinnoh se llamaba Hisui: así se ve en Leyendas Pokémon: Arceus.', 'En Hisui, Basculegion te lleva por el agua, Braviary de Hisui vuela por el cielo y Wyrdeer corre muy rápido.',
    'En Villa Jubileo y en los campamentos hay mesas de trabajo para fabricar objetos.'],
  ['Ciudad Porcelana es una gran ciudad llena de rascacielos.'],
  ['La Pokédex de Kalos se divide en tres zonas: Centro, Costa y Montaña.'],
  ['Alola está formada por islas, y la aventura empieza en la isla Melemele.'],
  ['En Galar existe el Dinamax, que hace crecer muchísimo a un Pokémon por un rato.'],
  ['En el centro de Paldea hay un cráter gigante.', 'La aventura empieza en una academia, donde estudiás junto a otros Entrenadores.']];
const FUENTES_REGION = { 4: [['Diamante Brillante y Perla Reluciente', 'https://diamondpearl.pokemon.com/es-mx/features/'], ['Leyendas Pokémon: Arceus', 'https://legends.arceus.pokemon.com/es-mx/gameplay/'], ['Prensa Pokémon', 'https://press.pokemon.com/es-MX/POKEMON-LEGENDS-ARCEUS-NOW-AVAILABLE']] };
V.region = async (arg) => {
  const n = +arg; const g = D.pokedex.generaciones[n - 1]; if (!g) return V.noEncontrado();
  await extra('historia'); const h = D.historia.generaciones.find(y => y.gen === n) || {};
  const esp = D.pokedex.especies.filter(e => e.gen === n);
  const ini = [0, 3, 6].map(k => D.espPorN[g.desde + k]).filter(Boolean);
  const leg = esp.filter(e => e.leg), sing = esp.filter(e => e.sing);
  const tarjeta = e => `<a class="esp" style="--tipo:${COLOR_TIPO[e.tipos[0]]}" href="#pokemon-${e.n}">${fotoEspecie(e)}<div><span class="num">N.º ${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span><span class="fila">${e.tipos.map(tipoChip).join('')}</span></div></a>`;
  const cuenta = {}; esp.forEach(e => e.tipos.forEach(t => { cuenta[t] = (cuenta[t] || 0) + 1; }));
  const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0];
  const ant = D.pokedex.generaciones[n - 2], sig = D.pokedex.generaciones[n];
  return `<div class="pila"><nav class="fila"><a class="volver" href="#historia-generaciones">${icono('i-back')}Todas las regiones</a></nav><h1>Región de ${esc(g.region)}</h1>
  <section class="panel pila reg-resumen"><span class="det-bruni">${bruniImg('explora')}</span><div class="pila"><p><b>Generación ${ROMANO[n]}${h.anio ? ` · ${h.anio}` : ''}.</b> ${h.juegos ? `Llegó con ${esc(h.juegos)}.` : ''}</p>
   <p>En ${esc(g.region)} aparecieron <b>${g.especies}</b> Pokémon nuevos: del N.º ${n3(g.desde)} al N.º ${n3(g.desde + g.especies - 1)}.${top ? ` El tipo que más se repite entre ellos es ${esc(D.tiposNombre[top[0] - 1])} (${top[1]}).` : ''}</p>
   <p>${PROF_REGION[n]}</p></div></section>
  ${CURIOSIDADES_REGION[n] ? `<section class="panel pila" aria-labelledby="h-reg-cur"><h2 id="h-reg-cur">Bruni te cuenta</h2><ul class="priv-lista">${CURIOSIDADES_REGION[n].map(x => `<li>${esc(x)}</li>`).join('')}</ul>${FUENTES_REGION[n] ? `<p class="peq sub">Fuentes oficiales: ${FUENTES_REGION[n].map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(' · ')}.</p>` : ''}</section>` : ''}
  <section class="panel pila" aria-labelledby="h-reg-ini"><h2 id="h-reg-ini">Los tres compañeros iniciales</h2><div class="lista-esp">${ini.map(tarjeta).join('')}</div></section>
  ${leg.length ? `<section class="panel pila" aria-labelledby="h-reg-leg"><h2 id="h-reg-leg">Pokémon legendarios (${leg.length})</h2><p class="peq sub">Son muy poco comunes y suelen tener un papel importante en la historia del juego.</p><div class="lista-esp">${leg.map(tarjeta).join('')}</div></section>` : ''}
  ${sing.length ? `<section class="panel pila" aria-labelledby="h-reg-sing"><h2 id="h-reg-sing">Pokémon singulares (${sing.length})</h2><p class="peq sub">Casi nunca aparecen en el juego normal: muchas veces se consiguen en eventos especiales.</p><div class="lista-esp">${sing.map(tarjeta).join('')}</div></section>` : ''}
  <div class="fila reg-acciones"><a class="boton pri" href="#pokedex-g${n}">Ver los ${g.especies} Pokémon de ${esc(g.region)}</a><a class="boton" href="#pistas">Jugar a «Dos pistas»</a></div>
  <nav class="fila reg-nav" aria-label="Otras regiones">${ant ? `<a class="boton" href="#region-${n - 1}">${icono('i-back')}${esc(ant.region)}</a>` : ''}${sig ? `<a class="boton" href="#region-${n + 1}">${esc(sig.region)} →</a>` : ''}</nav>
  <p class="peq sub fuente">Especies, tipos y categorías: PokéAPI. Profesores y nombres de lugares: WikiDex. Curiosidades: Bulbapedia. Fechas: ${citar(['tpc', 'wiki-juegos'])}</p></div>`;
};

V.descubrimientos = async () => {
  const v = vistos().map(n => D.espPorN[n]).filter(Boolean);
  const volver = `<nav class="fila"><a class="volver" href="#pokedex">${icono('i-back')}Pokédex</a></nav>`;
  let reto = '';
  if (Reto.preg.length && Reto.i < Reto.preg.length) {
    const q = Reto.preg[Reto.i], r = Reto.resp;
    reto = `<section class="panel pila" id="reto-panel" tabindex="-1" aria-labelledby="reto-preg"><div class="fila prob-cab"><span class="etq">Pregunta ${Reto.i + 1} de ${Reto.preg.length}</span><span class="etq ok">Aciertos: ${Reto.aciertos}</span></div>
     <div class="det-base">${fotoEspecie(q.e, false, true)}</div><h2 id="reto-preg" class="prob-preg">¿Cuál de estos tipos tiene <b>${esc(q.e.nombre)}</b>?</h2>
     <div class="prob-ops reto-ops" role="group" aria-label="Elegí un tipo">${q.ops.map(t => `<button type="button" class="boton prob-op ${r ? (t === q.ok ? 'bien' : t === r ? 'mal' : '') : ''}" data-reto-r="${t}" ${r ? 'disabled' : ''} aria-pressed="${t === r}">${tipoChip(t)}</button>`).join('')}</div>
     <div aria-live="polite" class="pila">${r ? `<p class="prob-expl"><b>${r === q.ok ? '¡Muy bien!' : 'Casi.'}</b> ${esc(q.e.nombre)} es de tipo${q.e.tipos.length > 1 ? 's' : ''} ${q.e.tipos.map(t => esc(D.tiposNombre[t - 1])).join(' y ')}.</p>
      <div class="fila"><button type="button" class="boton pri" data-reto="siguiente">${Reto.i + 1 === Reto.preg.length ? 'Terminar' : 'Siguiente'}</button></div>` : ''}</div></section>`;
  } else if (Reto.preg.length) {
    reto = `<section class="panel pila" id="reto-panel" tabindex="-1"><h2>¡Reto terminado!</h2><p class="prob-num"><b>${Reto.aciertos}</b> de ${Reto.preg.length}</p><p>Recordar lo que viste ayuda a aprenderlo para siempre.</p><div class="fila"><button type="button" class="boton pri" data-reto="empezar">Otro reto</button></div></section>`;
  }
  return `<div class="pila">${volver}<h1>Mis descubrimientos</h1>${guia('descubrimientos')}
  ${v.length ? `<p class="sub">Descubriste <b>${v.length}</b> Pokémon. Los últimos que abriste aparecen primero.</p>` : `<section class="panel pila"><p>Todavía no abriste ninguna ficha. Entrá a la Pokédex, tocá un Pokémon y va a aparecer acá.</p><div class="fila"><a class="boton pri" href="#pokedex">Ir a la Pokédex</a></div></section>`}
  ${v.length >= 3 && !Reto.preg.length ? `<section class="panel pila"><div class="fila cap-cab"><span class="det-bruni">${bruniImg('piensa')}</span><h2>¿Te acordás?</h2></div><p>Un reto corto de 3 preguntas sobre los Pokémon que descubriste. Es voluntario: si hoy no jugás, no perdés nada.</p><div class="fila"><button type="button" class="boton pri" data-reto="empezar">${icono('i-dado')}Hacer el reto</button></div></section>` : reto}
  ${v.length ? `<ul class="lista-desc sin-vineta">${v.slice(0, 60).map(e => `<li><a class="esp" href="#pokemon-${e.n}">${fotoEspecie(e, false)}<div><span class="num">N.º ${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span></div></a></li>`).join('')}</ul>${v.length > 60 ? `<p class="peq sub">Se muestran los últimos 60.</p>` : ''}` : ''}</div>`;
};
async function accionReto(b) {
  const d = b.dataset;
  if (d.reto === 'empezar') armarReto();
  else if (d.retoR && !Reto.resp) { Reto.resp = +d.retoR; if (Reto.resp === Reto.preg[Reto.i].ok) Reto.aciertos++; }
  else if (d.reto === 'siguiente') { Reto.i++; Reto.resp = 0; }
  $('#main').innerHTML = await V.descubrimientos();
  const foco = d.retoR ? document.querySelector('.prob-expl') : $('#reto-panel'); if (foco) { foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: !d.retoR }); }
}

/* ---------- Retos: todos los juegos para pensar en un solo lugar (barra inferior) ---------- */
V.retos = async () => {
  const dip = Object.keys(estado.aj.diplomas || {}).length; const mejor = k => (estado.aj[k] || {}).mejor;
  const des = (estado.aj.desafios || []).length;
  return `<div class="pila"><h1>Retos</h1>${guia('retos')}
  <div class="mosaico">
   <a class="loseta l3" href="${ENLACES.iq}">${icono('i-copa')}<div><b>IQ Bruno</b><span>Preguntas sobre Pokémon, con medallas y repaso</span></div></a>
   <a class="loseta l2" href="#detective">${icono('i-album')}<div><b>Detective de evoluciones</b><span>¿En qué evoluciona? y ordenar familias${mejor('detective') ? ` · tu mejor: ${mejor('detective')} de ${RONDAS_DET}` : ''}</span></div></a>
   <a class="loseta l4" href="#pistas">${icono('i-dado')}<div><b>Dos pistas, un Pokémon</b><span>Con la región y el tipo${mejor('pistas') ? ` · tu mejor: ${mejor('pistas')} de ${RONDAS_PIS}` : ''}</span></div></a>
   <a class="loseta l5" href="#probable">${icono('i-dado')}<div><b>¿Probable o imposible?</b><span>Fichas de colores${mejor('probable') ? ` · tu mejor: ${mejor('probable')} de ${RONDAS_PROB}` : ''}</span></div></a>
   <a class="loseta l6" href="#comparar">${icono('i-tipos')}<div><b>Comparar Pokémon</b><span>¿Quién es más alto? ¿Quién pesa más?</span></div></a>
   <a class="loseta l1" href="#descubrimientos">${icono('i-dex')}<div><b>Mis descubrimientos</b><span>Reto corto con los Pokémon que viste</span></div></a>
   <a class="loseta l2" href="#jugar-desafio">${icono('i-jugar')}<div><b>Desafíos del juego de cartas</b><span>${des} de ${DESAFIOS.length} resueltos</span></div></a>
   <a class="loseta l3" href="#diplomas">${icono('i-copa')}<div><b>Mis diplomas</b><span>${dip} de ${DIPLOMAS.length} ganados</span></div></a>
   <a class="loseta l4" href="#mapa">${icono('i-reloj')}<div><b>Mapa de aventura</b><span>Las estaciones para aprender paso a paso</span></div></a>
  </div>
  <p class="peq sub">Sin apuros, sin rachas y sin compras: jugá cuando quieras.</p></div>`;
};

/* ---------- Glosario: 60 palabras de Pokémon, con texto para chicos y para grandes ---------- */
const normTxt = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
V.glosario = async () => {
  const G = await extra('glosario'); const grande = estado.aj.modo === 'avanzado';
  const fuente = f => f.url ? `<a class="enlace-t" href="${esc(f.url)}" rel="noopener" target="_blank">${esc(f.nombre)}</a>` : esc(f.nombre);
  return `<div class="pila"><nav class="fila"><a class="volver" href="#academia">${icono('i-back')}Academia</a></nav><h1>Glosario de Bruni</h1>${guia('glosario')}
  <label class="pila cmp-campo"><span><b>Buscá una palabra</b></span><input id="glo-buscar" type="search" autocomplete="off" placeholder="Por ejemplo: evolución, energía, Premio"></label>
  <p id="glo-cuenta" class="peq sub" aria-live="polite">${G.terminos.length} palabras</p>
  ${G.grupos.map(g => `<section class="panel pila glo-grupo" aria-labelledby="glo-${normTxt(g).replace(/\W+/g, '-')}"><h2 id="glo-${normTxt(g).replace(/\W+/g, '-')}">${esc(g)}</h2><dl class="glo-lista">
   ${G.terminos.filter(t => t.grupo === g).map(t => `<div class="glo-t" data-buscar="${esc(normTxt(t.termino + ' ' + t.chicos + ' ' + t.grandes))}"><dt>${esc(t.termino)}</dt><dd><p>${esc(t.chicos)}</p>
    <details ${grande ? 'open' : ''}><summary>Para los grandes</summary><p>${esc(t.grandes)}</p><p class="peq sub">Referencia: ${t.fuentes.map(fuente).join(' · ')}</p></details></dd></div>`).join('')}</dl></section>`).join('')}
  <p class="peq sub">${esc(G.nota)}</p></div>`;
};
function filtrarGlosario(q) {
  const n = normTxt(q.trim()); let k = 0;
  document.querySelectorAll('.glo-t').forEach(el => { const ok = !n || el.dataset.buscar.includes(n); el.hidden = !ok; if (ok) k++; });
  document.querySelectorAll('.glo-grupo').forEach(s => { s.hidden = !s.querySelector('.glo-t:not([hidden])'); });
  $('#glo-cuenta').textContent = k ? `${k} palabra${k === 1 ? '' : 's'}` : 'No encontramos esa palabra. Probá con otra.';
}

/* ---------- Rarezas: símbolos y cartas difíciles de cada colección (contadas de los datos reales) ---------- */
const FUENTE_RAREZA_OF = { nombre: 'WikiDex · Rareza', url: 'https://www.wikidex.net/wiki/Rareza', consultado: '2026-12-19' };
const FUENTE_RAREZA = { nombre: 'Bulbapedia · Rarity (TCG)', url: 'https://bulbapedia.bulbagarden.net/wiki/Rarity_(TCG)', consultado: '2026-12-12' };
const SIMBOLOS_RAREZA = [
  ['●', 'negro', 'Común', 'La más fácil de conseguir. En cada sobre vienen varias.'],
  ['◆', 'negro', 'Infrecuente', 'También se le dice «poco común». Un poco más difícil que la común.'],
  ['★', 'negro', 'Rara', 'Cuesta más encontrarla.'],
  ['★★', 'negro', 'Rara Doble', 'Desde Escarlata y Púrpura: suelen ser las cartas «ex».'],
  ['★★', 'plata', 'Rara Ultra', 'Cartas de arte completo, con el Pokémon ocupando toda la carta.'],
  ['★', 'oro', 'Rara Ilustración', 'Una ilustración especial que cubre toda la carta.'],
  ['★★', 'oro', 'Rara Ilustración Especial', 'De las más buscadas: ilustraciones que cuentan una escena.'],
  ['★★★', 'oro', 'Rara Híper', 'Cartas doradas: las más difíciles de la colección.']];
let rarezaSet = 'sv3pt5';
V.rarezas = async (arg) => {
  if (arg && D.expPorId[arg]) rarezaSet = arg;
  const e = D.expPorId[rarezaSet] || D.expPorId.sv3pt5; const cartas = await cartasDe(e.id);
  const grupos = new Map(); cartas.forEach(c => { const r = M.rareza(c.rar); const k = r.es; if (!grupos.has(k)) grupos.set(k, { r, cartas: [] }); grupos.get(k).cartas.push(c); });
  const lista = [...grupos.values()].sort((a, b) => a.r.nivel - b.r.nivel || b.cartas.length - a.cartas.length);
  const max = Math.max(...lista.map(g => g.cartas.length));
  const top = lista.filter(g => g.r.nivel > 0); const nivelTop = top.length ? Math.max(...top.map(g => g.r.nivel)) : 0;
  const dificiles = top.filter(g => g.r.nivel === nivelTop).flatMap(g => g.cartas);
  const tengo = c => (estado.col[c.id] || {}).c > 0;
  const series = [...new Set(D.col.expansiones.map(x => x.serie))];
  return `<div class="pila"><nav class="fila"><a class="volver" href="#academia">${icono('i-back')}Academia</a></nav><h1>Rarezas de las cartas</h1>${guia('rarezas')}
  <section class="panel pila" aria-labelledby="h-simb"><h2 id="h-simb">Los símbolos de rareza</h2>
   <p>Cada carta tiene un símbolo chiquito <b>abajo, cerca de su número</b>. Ese símbolo dice qué tan difícil es conseguirla.</p>
   <ul class="simbolos sin-vineta">${SIMBOLOS_RAREZA.map(([s, c, n, x]) => `<li><span class="simb ${c}" aria-hidden="true">${s}</span><span><b>${n}</b>${c !== 'negro' ? ` <span class="peq sub">(${c === 'oro' ? 'dorada' : 'plateada'})</span>` : ''}<span class="peq">${x}</span></span></li>`).join('')}</ul>
   <p class="peq sub">Círculo, rombo y estrella se usan desde las primeras colecciones. Las estrellas dobles, plateadas y doradas son de Escarlata y Púrpura en adelante.</p>
   <p class="peq sub fuente">Fuentes: <a class="enlace-t" href="${FUENTE_RAREZA_OF.url}" rel="noopener" target="_blank">${FUENTE_RAREZA_OF.nombre}</a> (nombres en español, consultado el ${fecha(FUENTE_RAREZA_OF.consultado)}) y <a class="enlace-t" href="${FUENTE_RAREZA.url}" rel="noopener" target="_blank">${FUENTE_RAREZA.nombre}</a> (consultado el ${fecha(FUENTE_RAREZA.consultado)}).</p></section>
  <section class="panel pila" aria-labelledby="h-rcol"><h2 id="h-rcol">¿Cuántas hay de cada rareza?</h2>
   <label class="campo-sel"><span>Elegí una colección</span><select id="rar-set">${series.map(s => `<optgroup label="${esc(s)}">${D.col.expansiones.filter(x => x.serie === s).map(x => `<option value="${esc(x.id)}" ${x.id === e.id ? 'selected' : ''}>${esc(x.nombre)} (${x.fecha.slice(0, 4)})</option>`).join('')}</optgroup>`).join('')}</select></label>
   <p><b>${esc(e.nombre)}</b> tiene ${miles(cartas.length)} cartas. Cuanto más larga la barra, más cartas de esa rareza hay.</p>
   <ul class="barras-rar sin-vineta">${lista.map(g => { const t = g.cartas.filter(tengo).length; return `<li><span class="br-nom"><b>${esc(g.r.es)}</b><span class="peq sub">Tenés ${t} de ${g.cartas.length}</span></span><span class="br-barra" role="img" aria-label="${g.cartas.length} cartas"><span style="width:${Math.max(4, g.cartas.length / max * 100)}%"></span></span><b class="br-n">${g.cartas.length}</b></li>`; }).join('')}</ul>
   <p class="peq sub">Contado carta por carta de Pokémon TCG Data. «Promocional» no es una rareza: son cartas que se consiguen en eventos o productos especiales.</p></section>
  ${dificiles.length ? `<section class="pila" aria-labelledby="h-dif"><h2 id="h-dif">Las más difíciles de ${esc(e.nombre)}</h2><p class="sub">Son las de rareza «${esc(top.find(g => g.r.nivel === nivelTop).r.es)}». Tocá una para verla grande.</p>
   <div class="grilla-cartas">${dificiles.slice(0, 12).map(c => `<div class="hueco ${tengo(c) ? '' : 'falta'}"><a href="#carta-${encodeURIComponent(c.id)}">${cartaImg(c, false, true)}<span class="oculto">${esc(c.nombre)}, N.º ${esc(c.num)}</span></a><span class="num">N.º ${esc(c.num)} · ${esc(c.nombre)}${tengo(c) ? ' · ✓ la tengo' : ''}</span></div>`).join('')}</div>
   ${dificiles.length > 12 ? `<a class="boton" href="#coleccion-${esc(e.id)}">Ver las ${dificiles.length} en la colección</a>` : ''}</section>` : ''}
  <section class="panel pila"><h2>¿Cuántas salen en cada sobre?</h2><p>Las cartas más raras aparecen en pocos sobres, pero nadie sabe de antemano cuáles. Las cifras de «cuántas salen» que circulan en internet las calculan coleccionistas abriendo muchos sobres: no son datos oficiales, así que BRUNI no las muestra.</p>
   <a class="boton" href="#productos">Ver qué trae cada producto</a></section></div>`;
};

/* Academia de tipos (videojuegos ≠ juego de cartas) */
V.tipos = async (arg) => {
  await extra('historia');
  const T = D.pokedex.tipos; const t = +arg || 0; const nombre = id => D.tiposNombre[id - 1];
  const grilla = `<div class="tipos-grilla">${T.map(x => `<a class="tipo-bot" href="#tipos-${x.id}" style="background:${COLOR_TIPO[x.id]}" ${t === x.id ? 'aria-current="true"' : ''}>${iluTipo(x.id, 40)}${esc(x.nombre)}</a>`).join('')}</div>`;
  let ficha = '';
  if (t >= 1 && t <= 18) {
    const at = M.ataqueJuego(t, D.pokedex.efectividad); const df = M.defensaJuego([t], D.pokedex.efectividad);
    const lista = (ids, vacio) => ids.length ? `<span class="fila">${ids.map(tipoChip).join('')}</span>` : `<span class="sub">${vacio}</span>`;
    const ej = D.pokedex.especies.filter(e => e.tipos[0] === t && !e.leg && !e.sing).slice(0, 6);
    ficha = `<section class="panel pila" aria-labelledby="h-tipo"><div class="fila"><span class="tipo grande tipo-ilu" style="background:${COLOR_TIPO[t]}">${iluTipo(t, 72)}</span><h2 id="h-tipo">Tipo ${esc(nombre(t))}</h2><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(`El tipo ${nombre(t)} es fuerte contra ${at.fuerte.map(nombre).join(', ') || 'ningún tipo'}. Es débil contra ${df.debil.map(x => nombre(x.tipo)).join(', ') || 'ningún tipo'}.`)}">${icono('i-voz')}Escuchar</button></div>
     <div class="efec dos"><div><h3>Sus ataques son muy eficaces contra</h3>${lista(at.fuerte, 'Ningún tipo')}</div><div><h3>Sus ataques no afectan a</h3>${lista(at.nada, 'Ninguno: afecta a todos')}</div>
     <div><h3>Le hacen mucho daño los ataques de tipo</h3>${lista(df.debil.map(x => x.tipo), 'Ninguno')}</div><div><h3>Resiste ataques de tipo</h3>${lista(df.resiste.map(x => x.tipo), 'Ninguno')}</div>
     ${df.inmune.length ? `<div><h3>No le afectan los ataques de tipo</h3>${lista(df.inmune.map(x => x.tipo), '')}</div>` : ''}</div>
     <h3>Algunos Pokémon de tipo ${esc(nombre(t))}</h3><div class="lista-esp">${ej.map(e => `<a class="esp" href="#pokemon-${e.n}">${fotoEspecie(e)}<div><span class="num">N.º ${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span><span class="fila">${e.tipos.map(tipoChip).join('')}</span></div></a>`).join('')}</div>
     <a class="boton" href="#pokedex-t${t}">Ver todos los de tipo ${esc(nombre(t))}</a>
     <p class="peq sub">Tabla de eficacia de los videojuegos: PokéAPI. Vale para un Pokémon de un solo tipo; con dos tipos, mirá su ficha.</p></section>`;
  }
  return `<div class="pila"><h1>Academia de tipos</h1>
  ${ficha}
  <section class="panel pila"><h2>${ficha ? 'Elegí otro tipo' : 'Los 18 tipos de los videojuegos'}</h2><p>Cada Pokémon tiene uno o dos tipos. Tocá un tipo para ver contra quién es fuerte y contra quién es débil.</p>${grilla}</section>
  <section class="panel pila" aria-labelledby="h-tcg"><h2 id="h-tcg">Ojo: el juego de cartas usa otros tipos</h2>
   <p>En las cartas hay 11 tipos de energía, no 18. Y la debilidad y la resistencia <b>se leen en cada carta</b>: no salen de esta tabla.</p>
   <div class="fila">${Object.entries(M.ENERGIAS).map(([en, es]) => `<span class="tipo" style="background:${COLOR_ENERGIA[en][1]};border:2px solid ${COLOR_ENERGIA[en][0]}">${esc(es)}</span>`).join('')}</div>
   <p class="peq sub">El tipo Hada se usó en las cartas desde XY hasta Sol y Luna y no se agregó en cartas nuevas desde Espada y Escudo. No hay Energía básica Dragón ni Incolora: los Pokémon Dragón usan energías de otros tipos.</p><p class="peq sub fuente">Fuente: ${citar(['ptcgdata'])}</p></section>
  <p class="sub">Los teratipos (como el teratipo Astral) son una mecánica especial de Escarlata y Púrpura, no un tipo número 19.</p></div>`;
};

/* Jugar TCG */
const vistaJugar = () => `<div class="pila"><h1>Jugar TCG</h1>
  ${guia('jugar')}${location.hash === '#jugar-ganada' ? `<section class="hola">${icono('lupi', 'class="lupi"')}<div class="txt"><h2>¡Ganaste tu primera partida!</h2><p>Aprendiste a robar, unir Energías, atacar y usar la debilidad. ¡Muy bien!</p></div></section>` : `<section class="hola">${icono('lupi', 'class="lupi"')}<div class="txt"><h2>¡Jugá con Bruni!</h2><p>Empezá por la partida guiada: Bruni te explica cada paso. Gratis y sin compras.</p></div></section>`}
  <div class="mosaico"><a class="loseta l5" href="#jugar-guiada">${icono('i-jugar')}<div><b>Partida guiada</b><span>Pikachu contra Psyduck, paso a paso</span></div></a><a class="loseta l1" href="#jugar-libre">${icono('i-copa')}<div><b>Partida contra la computadora</b><span>Elegí tu mazo y jugá con pistas de Bruni</span></div></a><a class="loseta l6" href="#aprender">${icono('i-gorro')}<div><b>Aprender a jugar</b><span>10 niveles con ejercicios</span></div></a></div>
  <h2>Más modos</h2>
  <div class="mosaico"><a class="loseta l3" href="#jugar-desafio">${icono('i-dado')}<div><b>Modo desafío</b><span>${(estado.aj.desafios || []).length} de ${DESAFIOS.length} resueltos · Situaciones para pensar</span></div></a><a class="loseta l2" href="#jugar-familiar">${icono('i-jugar')}<div><b>Modo familiar</b><span>Dos jugadores en el mismo dispositivo</span></div></a></div>
  <section class="panel pila"><h2>También podés</h2><div class="fila"><a class="boton pri" href="#tipos">Aprender los tipos</a><a class="boton" href="#pokedex">Explorar la Pokédex</a></div></section>
  <p class="peq sub">El simulador no tiene sobres virtuales, dinero de juego, apuestas ni chat con desconocidos. Las monedas que se tiran en algunos ataques son solo «cara o cruz», como en el juego de cartas. Las partidas usan las reglas del reglamento oficial y de los textos impresos en las cartas actuales.</p></div>`;

/* Fuentes y verificación de BRUNI-INC-002 */
const RES = { coincide: ['ok', 'Coincide'], corrige: ['no', 'Corregido'], contradictorio: ['no', 'Fuentes no coinciden'], pendiente: ['aviso', 'Pendiente de verificación'], revisar: ['no', 'Revisar'] };
V.productos = async () => {
  await extra('historia');
  const P = D.historia.productos || [];
  return `<div class="pila"><nav class="fila"><a class="volver" href="#colecciones">${icono('i-back')}Universo de cartas</a></nav><h1>¿Qué trae cada producto?</h1>${guia('productos')}
  <p class="sub">Las cartas Pokémon se venden en sobres y en cajas. Acá ves qué trae cada una, leído en una fuente. BRUNI no vende nada.</p>
  <ul class="pila sin-vineta">${P.map(p => `<li class="panel pila"><h2>${esc(p.nombre)}</h2><p>${esc(p.nino)}</p><h3>Qué trae</h3><ul>${p.contenido.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${p.nota ? `<p class="peq sub">${esc(p.nota)}</p>` : ''}<div class="fila">${etqEstado(p.estado)}</div><p class="peq sub fuente">Fuente: ${citar(p.fuentes)}</p></li>`).join('')}</ul>
  <section class="panel pila"><h2>Lo que todavía no sabemos</h2><p>Otras cajas y ediciones traen cosas distintas. Las vamos a sumar solo cuando podamos leerlas en una fuente. Tampoco sabemos si los sobres de las cajas grandes tienen más chances de traer cartas raras: queda <b>pendiente de verificación</b>.</p></section></div>`;
};
V.fuentes = async () => {
  await extra('historia');
  const H = D.historia;
  return `<div class="pila"><h1>Fuentes y verificación</h1><p class="sub">Cada dato de BRUNI dice de dónde sale. Lo que no se pudo comprobar aparece como «Pendiente de verificación».</p>
  <section class="panel pila"><h2>Estados de un dato</h2><div class="fila">${H.estados.map(etqEstado).join('')}</div></section>
  <section class="panel pila"><h2>Qué comprobamos y qué falta confirmar</h2><ul class="verif pila sin-vineta">${H.verificacion.map(x => `<li class="panel-int"><p><span class="etq ${RES[x.resultado][0]}">${RES[x.resultado][1]}</span> <b>${esc(x.apartado)} · ${esc(x.afirmacion)}</b></p><p class="peq">${esc(x.detalle)}</p><p class="peq sub fuente">Fuente: ${citar(x.fuentes)}</p></li>`).join('')}</ul></section>
  <section class="panel pila"><h2>Fuentes consultadas</h2><ul class="pila sin-vineta">${H.fuentes.map(f => `<li><b>${f.url ? `<a href="${esc(f.url)}" rel="noopener" target="_blank">${esc(f.nombre)}</a>` : esc(f.nombre)}</b><br><span class="peq sub">Nivel ${f.nivel} · ${esc(f.tipo)}${f.licencia ? ' · ' + esc(f.licencia) : ''} · consultada el ${esc(fecha(f.consultado))}${f.nota ? ' · ' + esc(f.nota) : ''}</span></li>`).join('')}</ul></section></div>`;
};

/* ---------- Guías «¿Cómo funciona?» con Bruni ---------- */
const GUIAS = {
  pokedex: ['Buscá un Pokémon por su nombre o su número.', 'Tocá los botones de tipo o de generación para filtrar.', 'Tocá un Pokémon para ver su ficha, sus evoluciones y sus cartas.'],
  historia: ['Empezá por «Cómo nació»: son 10 capítulos cortos.', 'Tocá «Escuchar» y Bruni te lo lee en voz alta.', 'En «Línea de tiempo» ves qué pasó cada año.'],
  colecciones: ['Una colección (o expansión) es un grupo de cartas que salió a la venta junto.', 'Están ordenadas por año, desde 1999, y podés buscar una carta por su nombre o su número.', 'Tocá una colección para ver todas sus cartas. Marcá con «+ La tengo» las cartas que tenés.'],
  album: ['Acá se juntan todas las cartas que marcaste.', 'Sumá cartas sacándoles una foto con «Escanear» o buscándolas en las colecciones.', 'Probá el álbum de los 151 Pokémon de Kanto.'],
  academia: ['Elegí qué querés aprender.', 'Las lecciones de cartas van de a una: completá un nivel para pasar al siguiente.', 'Si te equivocás, no pasa nada: Bruni te explica y probás otra vez.'],
  jugar: ['TCG quiere decir «juego de cartas coleccionables». Acá aprendés a jugarlo.', 'Empezá por la partida guiada: Bruni te dice qué hacer en cada paso y el botón que tenés que tocar brilla.', 'Después jugá contra la computadora: si no sabés qué hacer, tocá «Pista de Bruni».'],
  aprender: ['Los niveles van en orden: empezá por el 1.', 'Cada nivel tiene una explicación corta y dos o tres preguntas.', 'Si te equivocás, no pasa nada: Bruni te explica y probás otra vez.'],
  productos: ['Un sobre trae pocas cartas al azar.', 'Las cajas grandes traen varios sobres y cosas para jugar, como dados y fundas.', 'Cada producto dice de dónde sacamos la información.'],
  comparar: ['Escribí el nombre o el número de dos Pokémon.', 'Tocá «Comparar» y Bruni te muestra cuál es más alto, cuál pesa más y qué tipos tienen ventaja.', 'También podés pedirle dos Pokémon sorpresa.'],
  glosario: ['Acá están las palabras que más se usan en Pokémon, explicadas fácil.', 'Escribí una palabra para encontrarla rápido.', 'Tocá «Para los grandes» si querés la explicación más completa.'],
  retos: ['Elegí un juego: todos enseñan algo de Pokémon.', 'Podés jugar las veces que quieras y no perdés nada si fallás.', 'Cuando aprendés un tema completo, ganás un diploma.'],
  descubrimientos: ['Cada Pokémon cuya ficha abrís queda guardado acá.', 'Cuando tengas 3 o más, podés hacer un reto corto para ver si te acordás de sus tipos.', 'El reto es voluntario: no hay rachas ni se pierden puntos.'],
  diplomas: ['Cada diploma es de un tema: la historia, las evoluciones, las regiones, el juego de cartas y más.', 'La barra muestra cuánto te falta. Tocá «Practicar» para ir al juego del tema.', 'Cuando ganás uno, podés verlo e imprimirlo.'],
  laboratorio: ['Elegí un reto: cuentas con PS, el tren del tiempo o las formas de un mismo Pokémon.', 'No hay reloj: pensá tranquilo y, si querés, pedí la cuenta o la pista.', 'Podés salir cuando quieras y volver a jugar sin perder nada.'],
  pistas: ['Bruni esconde un Pokémon y te dice de qué región es.', 'Si querés, pedile la segunda pista: uno de sus tipos.', 'Elegí entre tres Pokémon: con las dos pistas, solo uno cumple todo.'],
  detective: ['Bruni te muestra un Pokémon.', 'Elegí en qué evoluciona o de quién viene, entre tres opciones.', 'Después de cada caso podés ver la familia completa y abrir su ficha.'],
  probable: ['Bruni saca una ficha de la bolsa sin mirar.', 'Mirá cuántas fichas hay de cada color y elegí: imposible, poco probable, muy probable o seguro.', 'Después podés pedirle a Bruni que saque una ficha de verdad.'],
  rarezas: ['Buscá el símbolo chiquito abajo de cada carta.', 'Elegí una colección para ver cuántas cartas hay de cada rareza.', 'Las barras cortas son las cartas más difíciles de conseguir.'],
  kanto: ['Un álbum de especies tiene 151 lugares, uno por cada Pokémon de Kanto.', 'Se llena solo cuando marcás cartas de esos Pokémon en cualquier colección.', 'Completar los 151 Pokémon no es lo mismo que completar todas las cartas de una colección.']
};
function guia(id) {
  const pasos = GUIAS[id]; if (!pasos) return '';
  // Abierta la primera vez; desde la segunda visita queda cerrada (salvo que el chico la haya dejado abierta a propósito).
  const g = estado.aj.guias || {}; const vistas = estado.aj.guiasVistas || {};
  const abierta = id in g ? !g[id] : !vistas[id];
  if (!vistas[id]) { estado.aj.guiasVistas = Object.assign({}, vistas, { [id]: true }); guardar(); }
  return `<details class="guia" data-guia="${id}" ${abierta ? 'open' : ''}><summary>${icono('lupi')}<b>Bruni te explica: ¿cómo funciona?</b></summary><ol>${pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(pasos.join(' '))}">${icono('i-voz')}Escuchar</button></details>`;
}
// Solo cuenta lo que hace el chico (tocar el título); el «toggle» que el navegador dispara al pintar una guía abierta no se guarda.
document.addEventListener('click', ev => { const sm = ev.target.closest('details.guia > summary'); if (!sm) return; const d = sm.parentElement; estado.aj.guias = Object.assign({}, estado.aj.guias, { [d.dataset.guia]: d.open }); guardar(); }, true);

/* ---------- Álbum Pokémon 151 (especies) frente al álbum TCG ---------- */
async function especiesObtenidas() {
  const sets = [...new Set(Object.keys(estado.col).filter(id => estado.col[id].c > 0).map(id => id.slice(0, id.lastIndexOf('-'))))].filter(s => D.expPorId[s]);
  const tengo = new Map();
  for (const s of sets) for (const c of await cartasDe(s)) if ((estado.col[c.id] || {}).c > 0) (c.dex || []).forEach(n => { if (!tengo.has(n)) tengo.set(n, c); });
  return tengo;
}
V.kanto = async () => {
  const tengo = await especiesObtenidas();
  const kanto = D.pokedex.especies.filter(e => e.gen === 1);
  const n = kanto.filter(e => tengo.has(e.n)).length; const pct = Math.round(n / 151 * 10000) / 100;
  const e151 = D.expPorId.sv3pt5;
  return `<div class="pila"><h1>Álbum Pokémon 151</h1>${guia('kanto')}
  <div class="dos"><section class="panel pila"><h2>Álbum de especies</h2><p>151 lugares: uno por cada Pokémon de Kanto, de Bulbasaur a Mew. Se llena con cartas de cualquier colección.</p>
   <div class="barra-prog" role="img" aria-label="Progreso ${M.porcentajeTexto(pct)}"><span style="width:${pct}%"></span></div><p><b>Tengo ${n} de 151 Pokémon · ${M.porcentajeTexto(pct)}</b></p></section>
   <section class="panel pila"><h2>Álbum de cartas «151»</h2><p>Es otra cosa: la colección de cartas Scarlet &amp; Violet—151 tiene ${e151.base} cartas principales y ${e151.secretas} secretas, ${e151.total} en total. La edición japonesa (Pokémon Card 151) tiene 165 + 45 = 210.</p>
   <div class="fila"><a class="boton pri" href="#coleccion-sv3pt5">Abrir el álbum de cartas 151</a></div><p class="peq sub">Promos, reverse holo y variantes japonesas: pendientes de verificación.</p></section></div>
  <section class="pila" aria-labelledby="h-kanto"><h2 id="h-kanto">Los 151 de Kanto</h2><div class="grilla-kanto">${kanto.map(e => { const c = tengo.get(e.n); return `<a class="hueco-esp ${c ? '' : 'falta'}" href="#pokemon-${e.n}">${fotoEspecie(e, false)}<span class="num">${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span>${c ? '<span class="etq ok">✓ Lo tengo</span>' : '<span class="oculto">, me falta</span>'}</a>`; }).join('')}</div></section></div>`;
};

/* ---------- Academia del juego de cartas: 10 niveles ---------- */
const FUENTE_REGLAS = ['reglamento', 'ptcgdata'];
const TABLERO = () => `<div class="tablero-mini" role="img" aria-label="Tablero: arriba el lado del rival y abajo tu lado. Cada lado tiene Puesto Activo, Banca de hasta 5 Pokémon, mazo, pila de descartes y 6 cartas de Premio.">
  <div class="lado rival"><span class="z premios">6 Premios</span><span class="z mazo">Mazo</span><span class="z descarte">Descartes</span><span class="z banca">Banca (hasta 5)</span><span class="z activo">Puesto Activo</span></div>
  <div class="z estadio">Estadio</div>
  <div class="lado yo"><span class="z activo">Puesto Activo</span><span class="z banca">Banca (hasta 5)</span><span class="z premios">6 Premios</span><span class="z mazo">Mazo</span><span class="z descarte">Descartes</span></div></div>`;
const LECCIONES = [
 { t: 'Conocer las cartas', ico: 'i-cols',
   nino: ['En el juego hay tres clases de cartas: <b>Pokémon</b>, <b>Energía</b> y <b>Entrenador</b>.', 'Los <b>Pokémon</b> juegan y atacan. Las <b>Energías</b> les dan fuerza para atacar. Los <b>Entrenadores</b> te ayudan con efectos especiales.'],
   grandes: 'Cada mazo tiene exactamente 60 cartas. No se pueden poner más de 4 cartas con el mismo nombre, salvo las Energías básicas.',
   ver: 'cartas',
   ej: [{ q: '¿Qué carta usás para darle fuerza a tu Pokémon para atacar?', ops: ['Una carta de Energía', 'Una carta de Entrenador', 'Otra carta de Pokémon'], ok: 0, por: 'Las Energías se unen a los Pokémon y pagan el costo de sus ataques.' },
        { q: '¿Cuántas cartas tiene un mazo?', ops: ['40', '60', '100'], ok: 1, por: 'Un mazo tiene exactamente 60 cartas.' }] },
 { t: 'Pokémon, Energías y Entrenadores', ico: 'i-dex',
   nino: ['Los Pokémon pueden ser <b>Básicos</b>, de <b>Fase 1</b> o de <b>Fase 2</b>. Solo los Básicos se ponen directo en la mesa.', 'Los <b>PS</b> (puntos de salud) dicen cuánto aguanta un Pokémon.', 'Hay Entrenadores de tipo <b>Objeto</b> (podés usar muchos), <b>Partidario</b> (solo 1 por turno), <b>Estadio</b> (1 por turno) y <b>Herramienta</b> (se le pone a un Pokémon).'],
   grandes: 'Los textos de reglas impresos en las cartas actuales lo confirman: «You may play only 1 Supporter card during your turn» y «You may play any number of Item cards during your turn».',
   ej: [{ q: '¿Cuántas cartas de Partidario podés jugar en tu turno?', ops: ['Todas las que quiera', 'Solo 1', 'Ninguna'], ok: 1, por: 'Solo un Partidario por turno. Los Objetos sí, todos los que quieras.' },
        { q: '¿Qué Pokémon podés poner directo en la mesa?', ops: ['Un Pokémon Básico', 'Un Pokémon de Fase 2'], ok: 0, por: 'Solo los Básicos. Los de Fase 1 y Fase 2 llegan evolucionando.' }] },
 { t: 'Conocer el tablero', ico: 'i-home',
   nino: ['Cada jugador tiene un <b>Puesto Activo</b>: ahí está el Pokémon que ataca.', 'Atrás está la <b>Banca</b>, con hasta 5 Pokémon esperando.', 'También están el <b>mazo</b>, la pila de <b>descartes</b> y 6 <b>cartas de Premio</b> boca abajo.'],
   grandes: 'Un Estadio queda en juego en el medio y afecta a los dos jugadores hasta que otro Estadio lo reemplaza.',
   ver: 'tablero',
   ej: [{ q: '¿Cuántos Pokémon podés tener en la Banca?', ops: ['3', '5', '10'], ok: 1, por: 'Hasta 5 Pokémon en la Banca, salvo que una carta diga otra cosa.' },
        { q: '¿Dónde está el Pokémon que ataca?', ops: ['En la Banca', 'En el Puesto Activo', 'En el mazo'], ok: 1, por: 'Solo el Pokémon Activo puede atacar.' }] },
 { t: 'Preparar la partida', ico: 'i-gorro',
   nino: ['1. Se saludan y tiran una moneda: el que gana elige quién empieza.', '2. Cada uno mezcla su mazo y roba 7 cartas.', '3. Ponés un Pokémon Básico boca abajo en el Puesto Activo y, si querés, hasta 5 en la Banca.', '4. Ponés 6 cartas de Premio boca abajo.', '5. ¡Dan vuelta los Pokémon y empieza el juego!'],
   grandes: 'Si no tenés ningún Pokémon Básico en la mano, mostrás la mano, la mezclás en el mazo y robás 7 otra vez (mulligan). Por cada mulligan, el rival puede robar 1 carta extra.',
   ej: [{ q: '¿Cuántas cartas robás al empezar?', ops: ['5', '7', '10'], ok: 1, por: 'Se roban 7 cartas.' },
        { q: 'Si en tu mano no hay ningún Pokémon Básico, ¿qué hacés?', ops: ['Juego igual sin Pokémon', 'Muestro la mano, la mezclo y robo 7 otra vez', 'Pierdo la partida'], ok: 1, por: 'Eso se llama mulligan. El rival puede robar 1 carta extra.' }] },
 { t: 'Los turnos', ico: 'i-reloj',
   nino: ['Cada turno empieza <b>robando 1 carta</b>.', 'Después podés, en cualquier orden: poner Pokémon Básicos en la Banca, evolucionar, unir 1 Energía, jugar Entrenadores, retirar a tu Pokémon Activo una vez y usar Habilidades.', 'Al final, <b>atacás</b>. Cuando atacás, tu turno termina.'],
   grandes: 'El jugador que empieza no puede atacar en su primer turno ni jugar un Partidario en ese turno. Si al empezar tu turno no podés robar porque tu mazo está vacío, perdés.',
   ej: [{ q: '¿Qué es lo primero que hacés en tu turno?', ops: ['Atacar', 'Robar 1 carta', 'Unir 3 Energías'], ok: 1, por: 'Siempre se empieza robando 1 carta.' },
        { q: 'Empezaste vos. ¿Podés atacar en tu primer turno?', ops: ['Sí', 'No'], ok: 1, por: 'El que empieza no ataca en su primer turno. Así es más parejo.' }] },
 { t: 'Unir Energías', ico: 'i-tipos',
   nino: ['En cada turno podés unir <b>1 sola Energía</b> de tu mano a uno de tus Pokémon, en el Activo o en la Banca.', 'Cada ataque tiene un costo: los círculos de colores que están al lado del nombre del ataque.', 'El círculo blanco con estrella es <b>Incoloro</b>: se paga con cualquier Energía.'],
   grandes: 'Las Energías quedan unidas al Pokémon. Algunas cartas permiten unir más de una por turno, pero la regla general es una por turno.',
   ver: 'coste',
   ej: [{ q: '¿Cuántas Energías podés unir desde tu mano en un turno?', ops: ['1', '2', 'Todas'], ok: 0, por: 'Una por turno, salvo que una carta diga otra cosa.' },
        { q: 'Pika Punch cuesta Rayo, Rayo e Incoloro. ¿Alcanza con 2 Energías Rayo y 1 Energía Agua?', ops: ['Sí', 'No'], ok: 0, por: 'Sí: el Incoloro se paga con cualquier Energía, también con Agua.' }] },
 { t: 'Evolucionar', ico: 'i-dex',
   nino: ['Un Pokémon Básico puede <b>evolucionar</b>: ponés encima la carta de Fase 1 que dice «Evoluciona de» ese Pokémon. Después, la de Fase 2.', 'Por ejemplo: Charmander → Charmeleon → Charizard.', 'Cuando evoluciona, se queda con sus Energías y su daño, y se cura de los estados especiales.'],
   grandes: 'Nadie puede evolucionar en su primer turno, ni evolucionar un Pokémon que acaba de entrar en juego ese mismo turno. Un Pokémon que evolucionó no puede volver a evolucionar en el mismo turno.',
   ver: 'evo',
   ej: [{ q: '¿Podés evolucionar un Pokémon que pusiste en la Banca en este mismo turno?', ops: ['Sí', 'No, tengo que esperar al próximo turno'], ok: 1, por: 'Tiene que esperar un turno en juego antes de evolucionar.' },
        { q: '¿Cuál va primero?', ops: ['Charizard', 'Charmeleon', 'Charmander'], ok: 2, por: 'Charmander es el Básico; después Charmeleon (Fase 1) y Charizard (Fase 2).' }] },
 { t: 'Ataques y habilidades', ico: 'i-copa',
   nino: ['Cuando atacás, el número del ataque es el <b>daño</b>. Cada 10 de daño ponés 1 <b>contador de daño</b>.', 'Si el daño llega a los PS del Pokémon, ese Pokémon queda <b>fuera de combate</b> y su dueño lo pasa a la pila de descartes.', 'Entonces vos tomás <b>1 carta de Premio</b>. Si era un Pokémon ex, tomás 2, y si era un Pokémon Megaevolución ex, 3.', 'Las <b>Habilidades</b> no son ataques: se pueden usar sin terminar el turno.'],
   grandes: 'Textos de reglas impresos: «When your Pokémon ex is Knocked Out, your opponent takes 2 Prize cards» y «When your Mega Evolution Pokémon ex is Knocked Out, your opponent takes 3 Prize cards».',
   ej: [{ q: 'Un Pokémon tiene 60 PS y ya tiene 30 de daño. Le hacés 30 más. ¿Qué pasa?', ops: ['Sigue jugando', 'Queda fuera de combate'], ok: 1, por: '30 + 30 = 60, igual a sus PS: queda fuera de combate.' },
        { q: 'Dejaste fuera de combate a un Pokémon ex. ¿Cuántas cartas de Premio tomás?', ops: ['1', '2', '3'], ok: 1, por: 'Los Pokémon ex dan 2 cartas de Premio.' }] },
 { t: 'Debilidad y resistencia', ico: 'i-tipos',
   nino: ['Abajo de cada carta dice su <b>debilidad</b>: si lo ataca un Pokémon de ese tipo, el daño se <b>duplica</b> (×2).', 'También puede tener <b>resistencia</b>: el daño de ese tipo baja (en las cartas actuales, −30).', '¡Ojo! Se lee <b>en cada carta</b>. Dos cartas del mismo Pokémon pueden tener debilidades distintas.'],
   grandes: 'Orden del cálculo: daño del ataque → efectos sobre tu Pokémon → debilidad → resistencia → efectos sobre el Pokémon que recibe. A los Pokémon en Banca no se les aplica debilidad ni resistencia.',
   ver: 'debil',
   ej: [{ q: 'Pikachu hace 50 de daño a Psyduck, que tiene debilidad Rayo ×2. ¿Cuánto daño recibe?', ops: ['50', '80', '100'], ok: 2, por: '50 × 2 = 100.' },
        { q: '¿Dónde te fijás la debilidad de un Pokémon en el juego de cartas?', ops: ['En la tabla de tipos de los videojuegos', 'En la misma carta'], ok: 1, por: 'En el juego de cartas la debilidad está impresa en cada carta.' }] },
 { t: 'Tu primera partida guiada', ico: 'i-jugar',
   nino: ['¡Ya sabés lo necesario! Ahora jugá una partida corta con Bruni, con cartas de verdad de la colección 151.', 'Vas a tener a Pikachu. El rival tiene a Psyduck.', 'Bruni te va a decir qué hacer en cada paso, y los botones que podés usar brillan.'],
   grandes: 'Para que sea corta, la partida guiada empieza ya preparada y el rival tiene un solo Pokémon. Las reglas que se usan son las del juego real.',
   ej: [] }
];
const ESTADOS_ESP = [['Dormido', 'No puede atacar ni retirarse. Entre turnos se tira una moneda: si sale cara, se despierta.'], ['Quemado', 'Entre turnos recibe 2 contadores de daño y se tira una moneda: si sale cara, se cura.'], ['Confundido', 'Antes de atacar tira una moneda: si sale cruz, el ataque no funciona y se pone 3 contadores de daño a sí mismo.'], ['Paralizado', 'No puede atacar ni retirarse. Se cura al terminar el siguiente turno de su dueño.'], ['Envenenado', 'Entre turnos recibe 1 contador de daño.']];
const leidos = () => (estado.aj.leidos = estado.aj.leidos || []);
function progresoAcademia() { return (estado.aj.academiaTcg = estado.aj.academiaTcg || {}); }
async function visualLeccion(ver) {
  if (ver === 'tablero') return TABLERO();
  if (ver === 'cartas' || ver === 'coste' || ver === 'debil' || ver === 'evo') {
    const cs = await cartasDe('sv3pt5'); const por = id => cs.find(c => c.id === id);
    if (ver === 'cartas') return `<div class="ejemplos-cartas">${[['sv3pt5-25', 'Pokémon'], ['sv3pt5-206', 'Entrenador (Objeto)'], ['sv3pt5-207', 'Energía']].map(([id, t]) => `<figure>${cartaImg(por(id))}<figcaption>${t}</figcaption></figure>`).join('')}</div>`;
    if (ver === 'coste') { const c = por('sv3pt5-25'); const a = c.ataques[1]; return `<div class="panel-int"><p><b>${esc(c.nombre)}</b> · ataque <b>${esc(a.n)}</b>: ${esc(a.d)} de daño</p><p>Costo: <span class="coste">${a.coste.map(x => `<i style="background:${COLOR_ENERGIA[x][0]}" title="${esc(M.ENERGIAS[x])}">${esc(M.ENERGIAS[x][0])}</i>`).join('')}</span> = ${a.coste.map(x => esc(M.ENERGIAS[x])).join(' + ')}</p></div>`; }
    if (ver === 'evo') return `<div class="evo">${[4, 5, 6].map((n, i) => `${i ? '<span class="flecha" aria-hidden="true">→</span>' : ''}<a href="#pokemon-${n}">${fotoEspecie(D.espPorN[n], false)}<b>${esc(D.espPorN[n].nombre)}</b><span class="peq">${['Básico', 'Fase 1', 'Fase 2'][i]}</span></a>`).join('')}</div>`;
    if (ver === 'debil') { const p = por('sv3pt5-54'); return `<div class="ejemplos-cartas"><figure>${cartaImg(p)}<figcaption>${esc(p.nombre)}: debilidad ${p.deb.map(d => esc(M.ENERGIAS[d[0]] + ' ' + d[1])).join(', ')}</figcaption></figure></div>`; }
  }
  return '';
}
V.aprender = async (arg) => {
  await extra('historia');
  const prog = progresoAcademia();
  const n = +arg;
  if (!n) {
    const hechos = LECCIONES.filter((_, i) => prog[i + 1]).length;
    return `<div class="pila"><h1>Aprender a jugar</h1>${guia('aprender')}
    <div class="barra-prog" role="img" aria-label="Completaste ${hechos} de ${LECCIONES.length} niveles"><span style="width:${hechos / LECCIONES.length * 100}%"></span></div><p><b>Completaste ${hechos} de ${LECCIONES.length} niveles</b></p>
    <ol class="niveles">${LECCIONES.map((l, i) => `<li><a class="nivel ${prog[i + 1] ? 'hecho' : ''}" href="#aprender-${i + 1}"><span class="cap-n" aria-hidden="true">${prog[i + 1] ? '✓' : i + 1}</span><span><b>Nivel ${i + 1}: ${esc(l.t)}</b><span class="peq">${prog[i + 1] ? 'Completado' : 'Sin completar'}</span></span></a></li>`).join('')}</ol>
    <section class="panel pila"><h2>Extra: los estados especiales</h2><p>Algunos ataques dejan al Pokémon rival en un estado especial. Se nota porque la carta se gira o se le pone un marcador.</p><ul class="pila sin-vineta">${ESTADOS_ESP.map(([e, x]) => `<li><b>${e}:</b> ${esc(x)}</li>`).join('')}</ul><p class="peq sub">Entre turnos se revisan en este orden: Envenenado, Quemado, Dormido, Paralizado. Cuando un Pokémon evoluciona o va a la Banca, se cura.</p></section>
    <p class="peq sub fuente">Fuente: ${citar(FUENTE_REGLAS)}</p></div>`;
  }
  const l = LECCIONES[n - 1]; if (!l) return V.noEncontrado();
  const vis = l.ver ? await visualLeccion(l.ver) : '';
  return `<div class="pila"><nav class="fila"><a class="volver" href="#aprender">${icono('i-back')}Todos los niveles</a></nav>
  <h1>Nivel ${n}: ${esc(l.t)}</h1>
  <section class="panel pila leccion"><div class="fila cap-cab">${icono('lupi', 'class="lupi-chico"')}<h2>Bruni te cuenta</h2></div>${l.nino.map(p => `<p>${p}</p>`).join('')}${vis}
   <div class="fila"><button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(l.nino.join(' ').replace(/<[^>]+>/g, ''))}">${icono('i-voz')}Escuchar</button></div>
   <details><summary>Para los grandes</summary><p class="peq">${esc(l.grandes)}</p></details></section>
  ${l.ej.length ? `<section class="panel pila" aria-labelledby="h-ej"><h2 id="h-ej">¡A practicar!</h2>${l.ej.map((e, k) => `<fieldset class="ejercicio" data-ej="${k}"><legend>${esc(e.q)}</legend><div class="fila">${e.ops.map((o, j) => `<button type="button" class="boton chico" data-resp="${n}-${k}-${j}">${esc(o)}</button>`).join('')}</div><p class="resp" aria-live="polite"></p></fieldset>`).join('')}</section>` :
    `<section class="panel pila"><a class="boton pri" href="#jugar-guiada">${icono('i-jugar')}Empezar la partida guiada</a></section>`}
  <div class="pasos">${n > 1 ? `<a class="boton" href="#aprender-${n - 1}">← Nivel ${n - 1}</a>` : '<span></span>'}${n < LECCIONES.length ? `<a class="boton pri" href="#aprender-${n + 1}">Nivel ${n + 1} →</a>` : ''}</div>
  <p class="peq sub fuente">Fuente: ${citar(FUENTE_REGLAS)}</p></div>`;
};
function responder(b) {
  const [n, k, j] = b.dataset.resp.split('-').map(Number); const e = LECCIONES[n - 1].ej[k]; const fs = b.closest('fieldset');
  const bien = j === e.ok;
  fs.querySelector('.resp').innerHTML = `<b>${bien ? '¡Muy bien!' : 'Casi.'}</b> ${esc(e.por)}`;
  fs.querySelectorAll('[data-resp]').forEach(x => x.setAttribute('aria-pressed', x === b));
  b.classList.toggle('mal', !bien); b.classList.toggle('bien', bien);
  if (bien) fs.dataset.bien = '1';
  const todos = [...document.querySelectorAll('fieldset.ejercicio')];
  if (todos.every(f => f.dataset.bien)) { progresoAcademia()[n] = true; guardar(); aviso(`¡Completaste el nivel ${n}!`); }
}

/* ---------- Partida guiada (Pikachu contra Psyduck, cartas de la colección 151) ---------- */
// Cada paso: qué explica Bruni, qué botones aparecen (solo uno es correcto) y qué cambia en la mesa.
const GUIADA = [
 { lupi: 'Tiraron una moneda y empezás vos. Primero, robá una carta: siempre se empieza así.', ok: 'robar', ops: [['robar', 'Robar 1 carta'], ['atacar', 'Atacar'], ['energia', 'Unir Energía a Pikachu']], no: { atacar: 'Todavía no: primero se roba una carta.', energia: 'Primero se roba una carta. Después podés unir la Energía.' }, hace: s => { s.mano.push('Energía Rayo'); } },
 { lupi: '¡Robaste una Energía Rayo! Unila a Pikachu. Podés unir una sola Energía por turno.', ok: 'energia', ops: [['energia', 'Unir Energía Rayo a Pikachu'], ['atacar', 'Atacar con Pika Punch'], ['fin', 'Terminar el turno']], no: { atacar: 'Pika Punch necesita 3 Energías y Pikachu no tiene ninguna. Además, el que empieza no ataca en su primer turno.', fin: 'Podés, pero conviene unir la Energía primero: así Pikachu se prepara.' }, hace: s => { s.mano.splice(s.mano.indexOf('Energía Rayo'), 1); s.yo.en.push('Lightning'); } },
 { lupi: 'Como empezaste vos, en este primer turno no podés atacar. Terminá el turno.', ok: 'fin', ops: [['atacar', 'Atacar'], ['fin', 'Terminar el turno']], no: { atacar: 'El jugador que empieza no puede atacar en su primer turno.' }, hace: s => { s.turno = 'rival'; } },
 { lupi: 'Turno del rival: robó una carta, le unió una Energía Agua a Psyduck y lo atacó a Pikachu con Water Gun: 10 de daño. Pikachu tiene 60 PS, así que le quedan 50.', ok: 'seguir', ops: [['seguir', 'Seguir']], hace: s => { s.rival.en.push('Water'); s.yo.dano += 10; s.turno = 'yo'; } },
 { lupi: '¡Tu turno! Robá una carta.', ok: 'robar', ops: [['robar', 'Robar 1 carta'], ['atacar', 'Atacar con Pika Punch']], no: { atacar: 'Primero se roba. Y Pika Punch necesita 3 Energías: Pikachu tiene 1.' }, hace: s => { s.mano.push('Energía Rayo'); } },
 { lupi: 'Uní la Energía Rayo a Pikachu. Ya va a tener 2.', ok: 'energia', ops: [['energia', 'Unir Energía Rayo a Pikachu'], ['energia2', 'Unir 2 Energías']], no: { energia2: 'Solo se puede unir 1 Energía de la mano por turno.' }, hace: s => { s.mano.splice(s.mano.indexOf('Energía Rayo'), 1); s.yo.en.push('Lightning'); } },
 { lupi: 'Pika Punch cuesta 3 Energías y Pikachu tiene 2. Pero Pikachu tiene otro ataque: Charge. Busca una Energía Rayo en tu mazo y se la une. ¡Usalo!', ok: 'charge', ops: [['punch', 'Pika Punch (cuesta 3)'], ['charge', 'Charge (cuesta 1)']], no: { punch: 'Le falta una Energía: Pika Punch cuesta Rayo, Rayo e Incoloro.' }, hace: s => { s.yo.en.push('Lightning'); s.turno = 'rival'; } },
 { lupi: 'Atacar termina tu turno. El rival unió otra Energía Agua a Psyduck y volvió a usar Water Gun: 10 de daño más. Pikachu tiene 20 de daño y le quedan 40 PS.', ok: 'seguir', ops: [['seguir', 'Seguir']], hace: s => { s.rival.en.push('Water'); s.yo.dano += 10; s.turno = 'yo'; } },
 { lupi: 'Tu turno: robá una carta.', ok: 'robar', ops: [['robar', 'Robar 1 carta']], hace: s => { s.mano.push('Switch'); } },
 { lupi: '¡Pikachu ya tiene 3 Energías! Mirá la carta de Psyduck: su debilidad es Rayo ×2. ¡Atacá con Pika Punch!', ok: 'punch', ops: [['charge', 'Charge'], ['punch', 'Pika Punch']], no: { charge: 'Podés, pero Pika Punch hace mucho más daño y ya tenés las 3 Energías.' }, hace: s => { s.rival.dano = 100; } },
 { lupi: 'Pika Punch hace 50. Como Psyduck es débil a Rayo, el daño se duplica: 50 × 2 = 100. Psyduck tiene 70 PS, así que queda fuera de combate. ¡Tomá una carta de Premio!', ok: 'premio', ops: [['premio', 'Tomar 1 carta de Premio']], hace: s => { s.yo.premios -= 1; s.rival.fuera = true; } },
 { lupi: 'El rival no tiene más Pokémon en juego. ¡Ganaste la partida! Una partida también se gana tomando todas tus cartas de Premio, o si el rival no puede robar al empezar su turno.', ok: 'fin-partida', ops: [['fin-partida', '¡Ganamos!']], hace: s => { s.ganada = true; } }
];
let partida = null;
function nuevaPartida() { partida = { paso: 0, turno: 'yo', mano: ['Switch'], yo: { en: [], dano: 0, premios: 6 }, rival: { en: [], dano: 0, premios: 6, fuera: false }, msg: '' }; }
function ladoHTML(c, s, quien) {
  const ps = +c.ps; const resto = Math.max(0, ps - s.dano);
  return `<div class="lado-juego ${quien}${s.fuera ? ' fuera' : ''}"><p class="quien">${quien === 'yo' ? 'Tu Pokémon Activo' : 'Pokémon Activo del rival'} · Premios: ${s.premios}</p>
   <div class="activo-carta">${cartaImg(c)}</div>
   <p><b>${esc(c.nombre)}</b> · ${resto} de ${ps} PS${s.fuera ? ' · fuera de combate' : ''}</p><div class="barra-ps" role="img" aria-label="${resto} de ${ps} PS"><span style="width:${resto / ps * 100}%"></span></div>
   <p class="peq">Energías: ${s.en.length ? `<span class="coste">${s.en.map(x => `<i style="background:${COLOR_ENERGIA[x][0]}">${esc(M.ENERGIAS[x][0])}</i>`).join('')}</span>` : 'ninguna'} · Debilidad: ${c.deb.map(d => esc(M.ENERGIAS[d[0]] + ' ' + d[1])).join(', ')}</p></div>`;
}
V.jugar = async (arg) => {
  if (arg === 'libre') return V.libre('cpu');
  if (arg === 'familiar') return V.libre('familiar');
  if (arg === 'desafio' || /^desafio-\d+$/.test(arg)) { Desafio.e = null; return V.desafio(arg === 'desafio' ? 0 : +arg.split('-')[1]); }
  if (arg !== 'guiada') return vistaJugar();
  if (!partida) nuevaPartida();
  const cs = await cartasDe('sv3pt5'); const pika = cs.find(c => c.id === 'sv3pt5-25'), psy = cs.find(c => c.id === 'sv3pt5-54');
  const p = GUIADA[partida.paso];
  return `<div class="pila"><nav class="fila"><a class="volver" href="#jugar">${icono('i-back')}Jugar TCG</a></nav><h1>Partida guiada</h1>
  <section class="panel pila lupi-dice" aria-live="polite">${icono('lupi', 'class="lupi-chico"')}<div class="pila"><p id="lupi-texto"><b>${esc(p.lupi)}</b></p>${partida.msg ? `<p class="nota">${esc(partida.msg)}</p>` : ''}
   <div class="fila">${p.ops.map(([id, t]) => `<button type="button" class="boton ${id === p.ok ? 'pri brilla' : ''}" data-jugada="${id}">${esc(t)}</button>`).join('')}<button type="button" class="boton chico" data-accion="hablar" data-texto="${esc(p.lupi)}">${icono('i-voz')}Escuchar</button></div></div></section>
  <div class="mesa">${ladoHTML(psy, partida.rival, 'rival')}${ladoHTML(pika, partida.yo, 'yo')}</div>
  <p class="peq">Tu mano: ${partida.mano.map(esc).join(', ') || 'vacía'} · Paso ${partida.paso + 1} de ${GUIADA.length}</p>
  <div class="fila"><button type="button" class="boton" data-jugada="reiniciar">Empezar de nuevo</button><a class="boton" href="#aprender">Repasar las lecciones</a></div>
  <p class="peq sub">Cartas reales de Scarlet &amp; Violet—151: Pikachu 25/165 y Psyduck 54/165. Partida simplificada: empieza preparada y el rival tiene un solo Pokémon.</p></div>`;
};
function jugar(id) {
  if (id === 'reiniciar') { nuevaPartida(); repintarJugar(); return; }
  const p = GUIADA[partida.paso];
  if (id !== p.ok) { partida.msg = (p.no && p.no[id]) || 'Esa jugada ahora no se puede hacer.'; repintarJugar(); return; }
  p.hace(partida); partida.msg = '';
  if (partida.ganada) { progresoAcademia()[10] = true; guardar(); aviso('¡Ganaste tu primera partida!'); nuevaPartida(); location.hash = 'jugar-ganada'; return; }
  partida.paso++; repintarJugar();
}
async function repintarJugar() { $('#main').innerHTML = await V.jugar('guiada'); const t = $('#lupi-texto'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }

/* ---------- Partida libre contra la computadora (motor de reglas en motor.js) ---------- */
const Libre = { e: null, modo: 'cpu', mazo: null, sel: null, banca: [], pista: '', pistaJ: -1, prep: 0, tiene: 0 };
async function cartasPorId() { const m = {}; for (const s of ['sv3pt5', 'sve']) (await cartasDe(s)).forEach(c => m[c.id] = c); return m; }
const energiasHTML = p => p.energias.length ? `<span class="coste">${p.energias.map(x => `<i style="background:${COLOR_ENERGIA[x.carta.energia][0]}" title="${esc(x.carta.nombreEs)}">${esc(M.ENERGIAS[x.carta.energia][0])}</i>`).join('')}</span>` : 'sin Energías';
function pokeMesa(p, grande) {
  const c = Motor.tope(p); const ps = +c.ps, resto = Math.max(0, ps - p.dano);
  const marcas = (p.paralizado != null ? '<span class="estado-poke par">Paralizado</span>' : '') + (p.proteccion ? `<span class="estado-poke pro">${p.proteccion.todo ? 'Protegido' : 'Recibe ' + p.proteccion.menos + ' menos'}</span>` : '');
  return grande ? `<div class="activo-carta">${cartaImg(c)}</div><p><b>${esc(c.nombre)}</b> · ${resto} de ${ps} PS ${marcas}</p><div class="barra-ps" role="img" aria-label="${resto} de ${ps} PS"><span style="width:${resto / ps * 100}%"></span></div><p class="peq">${energiasHTML(p)} · Debilidad: ${(c.deb || []).map(d => esc(M.ENERGIAS[d[0]] + ' ' + d[1])).join(', ') || 'ninguna'}${(c.res || []).length ? ' · Resistencia: ' + c.res.map(d => esc(M.ENERGIAS[d[0]] + ' ' + d[1])).join(', ') : ''}</p>`
    : `<li><b>${esc(c.nombre)}</b> <span class="peq">${resto}/${ps} PS · ${p.energias.length} Energ.</span></li>`;
}
function ladoLibre(P, quien, etiqueta) {
  return `<div class="lado-juego ${quien === 'yo' ? 'yo' : 'rival'}"><p class="quien">${etiqueta} · Premios: ${P.premios.length} · Mazo: ${P.mazo.length}</p>
   ${P.activo ? pokeMesa(P.activo, true) : '<p>Sin Pokémon Activo</p>'}
   <p class="peq"><b>Banca (${P.banca.length} de 5):</b></p>${P.banca.length ? `<ul class="banca-lista">${P.banca.map(b => pokeMesa(b)).join('')}</ul>` : '<p class="peq">vacía</p>'}</div>`;
}
V.libre = async (modo = 'cpu') => {
  if (Libre.modo !== modo) { Libre.modo = modo; Libre.e = null; }
  const fam = modo === 'familiar';
  const titulo = fam ? 'Modo familiar' : 'Partida contra la computadora';
  const cab = `<nav class="fila"><a class="volver" href="#jugar">${icono('i-back')}Jugar TCG</a></nav><h1>${titulo}</h1>`;
  const e = Libre.e;
  if (!e) return `<div class="pila">${cab}
   <section class="panel pila lupi-dice">${icono('lupi', 'class="lupi-chico"')}<div class="pila"><p>${fam ? '<b>Dos jugadores, un solo dispositivo.</b> El Jugador 1 elige su mazo y el Jugador 2 juega con el otro. Cuando termina un turno, se pasan el celular o la tablet. Yo les muestro qué pueden hacer y, si quieren, les doy una pista.' : '<b>Elegí tu mazo.</b> La computadora juega con el otro. Yo te voy a mostrar qué podés hacer en cada momento y, si querés, te doy una pista.'}</p></div></section>
   ${fam ? '<h2>Jugador 1: elegí tu mazo</h2>' : ''}
   <div class="mosaico">${Object.entries(Motor.MAZOS).map(([k, m]) => `<button type="button" class="loseta ${k === 'agua' ? 'l1' : 'l6'}" data-mazo="${k}">${icono(k === 'agua' ? 'i-tipos' : 'i-copa')}<div><b>${esc(m.nombre)}</b><span>${esc(m.texto)}</span></div></button>`).join('')}</div>
   <p class="peq sub">Partida de práctica: cada mazo tiene 20 cartas y se juega con 3 cartas de Premio (una partida oficial usa 60 cartas y 6 Premios). Las demás reglas son las oficiales. Algunos ataques tiran una moneda o tienen un efecto: Bruni explica qué hace cada uno.</p></div>`;
  // Jugador que está usando el dispositivo ahora
  const cur = e.fase === 'preparar' ? Libre.prep : e.fase === 'fin' ? 0 : (e.esperaPromocion != null ? e.esperaPromocion : e.turnoDe);
  const yo = e.J[cur], rv = e.J[1 - cur];
  const nom = j => esc(e.J[j].nombre);
  // Pantalla para pasar el dispositivo: así nadie ve la mano del otro
  if (fam && e.fase !== 'fin' && Libre.tiene !== cur) {
    return `<div class="pila">${cab}<section class="panel pila lupi-dice" aria-live="polite">${icono('lupi', 'class="lupi-chico"')}<div class="pila" id="libre-panel" tabindex="-1">
     <p><b>Turno de ${nom(cur)}.</b></p><p>${e.fase === 'preparar' ? `${nom(cur)}: ahora elegís tus Pokémon sin que te vea el otro jugador.` : 'Pasale el dispositivo y tocá el botón cuando lo tengas. Así nadie ve la mano del otro.'}</p>
     <div class="fila"><button type="button" class="boton pri brilla" data-libre="listo">Soy ${nom(cur)}: ¡estoy listo!</button></div></div></section>
     ${e.fase !== 'preparar' ? `<section class="panel pila"><h2>Qué pasó</h2><ol class="registro">${e.log.slice(-8).map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>` : ''}</div>`;
  }
  const tu = fam ? `${nom(cur)}: ` : '';
  let panel = '';
  if (e.fase === 'preparar') {
    const basicos = yo.mano.filter(Motor.esBasico);
    panel = `<p><b>${fam ? nom(cur) + ', preparate.' : esc(e.log[0])}</b></p><p>${Libre.sel ? 'Ahora elegí qué Pokémon Básicos querés poner en la Banca (podés no poner ninguno) y tocá «¡Listo!».' : 'Elegí tu <b>Pokémon Activo</b>: el que va a pelear primero.'}</p>
     <div class="fila">${basicos.map(c => `<button type="button" class="boton ${c.uid === Libre.sel ? 'pri' : ''}" data-prep="${c.uid}" aria-pressed="${c.uid === Libre.sel || Libre.banca.includes(c.uid)}">${esc(c.carta.nombre)} · ${esc(c.carta.ps)} PS${c.uid === Libre.sel ? ' (Activo)' : Libre.banca.includes(c.uid) ? ' (Banca)' : ''}</button>`).join('')}</div>
     ${Libre.sel ? '<div class="fila"><button type="button" class="boton pri brilla" data-libre="empezar">¡Listo!</button></div>' : ''}`;
  } else if (e.fase === 'fin') {
    panel = fam ? `<p><b>¡Ganó ${nom(e.ganador)}!</b> ${esc(e.motivo)}</p><p>¡Muy bien jugado los dos! ¿Revancha?</p>
     <div class="fila"><button type="button" class="boton pri" data-libre="otra">Jugar otra vez</button><a class="boton" href="#aprender">Repasar las lecciones</a></div>`
      : `<p><b>${e.ganador === 0 ? '¡Ganaste la partida!' : 'Esta vez ganó la computadora.'}</b> ${esc(e.motivo)}</p><p>${e.ganador === 0 ? '¡Muy bien jugado!' : 'No pasa nada: cada partida enseña algo. ¿Probamos otra vez?'}</p>
     <div class="fila"><button type="button" class="boton pri" data-libre="otra">Jugar otra vez</button><a class="boton" href="#aprender">Repasar las lecciones</a></div>`;
  } else {
    const { si, no } = Motor.jugadas(e);
    panel = `<p><b>${e.esperaPromocion === cur ? `${tu}tu Pokémon quedó fuera de combate. Elegí cuál pasa al Puesto Activo.` : `${fam ? 'Turno de ' + nom(cur) : 'Tu turno'} (turno ${e.turnoN}).`}</b> ${e.esperaPromocion === cur ? '' : e.energiaUsada ? 'Ya uniste tu Energía de este turno.' : 'Todavía podés unir 1 Energía.'}</p>
     ${Libre.pista ? `<p class="nota">${esc(Libre.pista)}</p>` : ''}
     <div class="jugadas">${si.map((j, k) => `<button type="button" class="boton ${j.tipo === 'atacar' ? 'pri' : ''}${Libre.pistaJ === k ? ' brilla' : ''}" data-libre-j="${k}">${esc(j.texto)}</button>`).join('')}</div>
     ${yo.activo && e.esperaPromocion !== cur ? `<details class="ataques-info"><summary>¿Qué hace cada ataque de ${esc(Motor.tope(yo.activo).nombre)}?</summary><ul class="pila sin-vineta">${Motor.tope(yo.activo).ataques.map(at => { const ef = Motor.efectoDe(Motor.tope(yo.activo), at); return `<li><b>${esc(at.n)}</b> · cuesta ${at.coste.map(x => esc(M.ENERGIAS[x] || x)).join(' + ')}${at.d ? ' · ' + esc(at.d) + ' de daño' : ''}${ef ? `<br>${esc(ef.es)}` : ''}</li>`; }).join('')}</ul></details>` : ''}
     <div class="fila"><button type="button" class="boton chico" data-libre="pista">${icono('lupi')}Pista de Bruni</button></div>
     ${no.length ? `<details><summary>Lo que ahora no se puede (y por qué)</summary><ul>${[...new Set(no.map(x => x.texto))].map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`;
  }
  const ladoNom = j => fam ? `Lado de ${nom(j)}` : (j === 0 ? 'Tu lado' : 'Lado del rival');
  return `<div class="pila">${cab}
  ${e.fase !== 'preparar' ? `<div class="mesa">${ladoLibre(rv, 'rival', ladoNom(1 - cur))}${ladoLibre(yo, 'yo', ladoNom(cur))}</div>` : ''}
  ${e.fase !== 'fin' ? `<p class="peq"><b>${fam ? 'Mano de ' + nom(cur) : 'Tu mano'} (${yo.mano.length}):</b> ${yo.mano.map(c => esc(c.carta.nombreEs || c.carta.nombre)).join(', ') || 'vacía'}</p>` : ''}
  <section class="panel pila lupi-dice" aria-live="polite">${icono('lupi', 'class="lupi-chico"')}<div class="pila" id="libre-panel" tabindex="-1">${panel}</div></section>
  <section class="panel pila"><h2>Qué pasó</h2><ol class="registro">${e.log.slice(-8).map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>
  <div class="fila"><button type="button" class="boton" data-libre="otra">Empezar otra partida</button></div></div>`;
};
async function nuevaLibre(clave) {
  const porId = await cartasPorId(); const fam = Libre.modo === 'familiar';
  Libre.mazo = clave; Libre.sel = null; Libre.banca = []; Libre.pista = ''; Libre.pistaJ = -1; Libre.prep = 0; Libre.tiene = 0;
  Libre.e = Motor.crearPartida(Motor.receta(clave, porId), Motor.receta(clave === 'agua' ? 'lucha' : 'agua', porId), { semilla: Date.now() % 1e9, premios: 3, neutro: fam, nombres: fam ? ['Jugador 1', 'Jugador 2'] : ['Vos', 'Rival'] });
}
async function repintarLibre() { $('#main').innerHTML = await V.libre(Libre.modo); const p = $('#libre-panel'); if (p) p.focus({ preventScroll: true }); }
async function accionLibre(b) {
  const e = Libre.e; const d = b.dataset; const fam = Libre.modo === 'familiar';
  if (d.mazo) { await nuevaLibre(d.mazo); return repintarLibre(); }
  if (d.libre === 'listo') { Libre.tiene = e.fase === 'preparar' ? Libre.prep : (e.esperaPromocion != null ? e.esperaPromocion : e.turnoDe); Libre.pista = ''; Libre.pistaJ = -1; window.scrollTo(0, 0); return repintarLibre(); }
  if (d.prep) { const u = +d.prep; if (!Libre.sel) Libre.sel = u; else if (u === Libre.sel) { Libre.sel = null; Libre.banca = []; } else Libre.banca = Libre.banca.includes(u) ? Libre.banca.filter(x => x !== u) : Libre.banca.concat(u).slice(0, 5); return repintarLibre(); }
  if (d.libre === 'empezar') {
    Motor.prepararColocar(e, Libre.prep, Libre.sel, Libre.banca); Libre.sel = null; Libre.banca = [];
    if (fam && Libre.prep === 0) { Libre.prep = 1; return repintarLibre(); }
    if (!fam) Motor.prepararAuto(e, 1);
    Motor.empezar(e); if (!fam && e.turnoDe === 1) Motor.turnoRival(e); return repintarLibre();
  }
  if (d.libre === 'otra') { Libre.e = null; return repintarLibre(); }
  if (d.libre === 'pista') { const j = Motor.elegir(e); Libre.pista = Motor.explicarPista(e, j); const si = Motor.jugadas(e).si; Libre.pistaJ = si.findIndex(x => x.texto === (j && j.texto)); return repintarLibre(); }
  if (d.libreJ !== undefined) {
    const j = Motor.jugadas(e).si[+d.libreJ]; if (!j) return;
    Libre.pista = ''; Libre.pistaJ = -1; Motor.aplicar(e, j);
    if (!fam && e.fase === 'jugar' && e.turnoDe === 1) Motor.turnoRival(e);
    if (e.fase === 'fin' && !fam) { const r = estado.aj.partidas = Object.assign({ jugadas: 0, ganadas: 0 }, estado.aj.partidas); r.jugadas++; if (e.ganador === 0) r.ganadas++; guardar(); }
    return repintarLibre();
  }
}

/* ---------- Modo desafío: situaciones armadas con cartas reales, se juegan con el motor ---------- */
const DESAFIOS = [
  { t: 'Primero la Energía', meta: 'Dejá fuera de combate a Seel en este turno.', yo: { act: ['sv3pt5-50', ['F'], 0], mano: ['F'] }, rv: { act: ['sv3pt5-86', [], 50] }, gana: 'ko',
    pista: 'Mud-Slap necesita 2 Energías Lucha y Diglett tiene 1. Primero uní la Energía de tu mano y después atacá.', bien: 'Antes de atacar podés unir 1 Energía: así juntaste las 2 que pide Mud-Slap.' },
  { t: 'Evolucioná y atacá', meta: 'Poliwhirl tiene 80 PS. Dejalo fuera de combate en este turno.', yo: { act: ['sv3pt5-50', ['F', 'F'], 0], mano: ['sv3pt5-51'] }, rv: { act: ['sv3pt5-61', [], 10] }, gana: 'ko',
    pista: 'Mud-Slap hace 30 y no alcanza. Si Diglett evoluciona en Dugtrio, conserva sus Energías y Mud Bomb hace 80.', bien: 'Al evolucionar, el Pokémon conserva sus Energías y el daño. ¡Dugtrio pegó mucho más fuerte!' },
  { t: 'La debilidad ayuda', meta: 'Pikachu tiene 60 PS. Dejalo fuera de combate en este turno.', yo: { act: ['sv3pt5-7', ['W', 'W'], 0], banca: [['sv3pt5-51', ['F'], 0, 'sv3pt5-50']] }, rv: { act: ['sv3pt5-25', [], 0] }, gana: 'ko',
    pista: 'Pikachu es débil a Lucha (×2). Retirá a Squirtle (cuesta 1 Energía) para que pase Dugtrio y atacá con Headbutt Bounce: 40 × 2 = 80.', bien: 'La debilidad duplica el daño. Retirarse cuesta Energías, pero a veces vale la pena.' },
  { t: 'No te quedes sin Pokémon', meta: 'Machop está muy lastimado y no tenés Banca. Terminá el turno sin arriesgarte a perder.', yo: { act: ['sv3pt5-66', ['F'], 60], mano: ['sv3pt5-56', 'F'] }, rv: { act: ['sv3pt5-51', ['F', 'F'], 0] }, gana: 'banca',
    pista: 'Si tu único Pokémon queda fuera de combate, perdés la partida. Poné a Mankey en la Banca antes de terminar el turno.', bien: 'Siempre tené al menos un Pokémon en la Banca: si tu Activo cae, otro sale a pelear.' },
  { t: 'Cuidá tus Energías', meta: 'Seel tiene 20 PS. Dejalo fuera de combate sin gastar Energías de más.', yo: { act: ['sv3pt5-61', [], 0], mano: ['W', 'W'] }, rv: { act: ['sv3pt5-86', [], 60] }, gana: 'ko',
    pista: 'Solo podés unir 1 Energía por turno. Con 1 Energía Agua, Poliwhirl ya puede usar Wave Splash, que hace 20.', bien: 'Solo se puede unir 1 Energía por turno, así que hay que elegir el ataque que se puede pagar.' }
];
const Desafio = { n: 0, e: null, res: '', pista: false };
async function armarDesafio(n) {
  const porId = await cartasPorId(); const D0 = DESAFIOS[n];
  const rec = [...Motor.receta('agua', porId), ...Motor.receta('lucha', porId)].map(x => x[0]);
  const carta = id => { const c = rec.find(x => x.id === id); if (c) return c; const o = Object.assign({}, porId[id]); o.ataques = (o.ataques || []).filter(a => !a.t || Motor.efectoDe(o, a)); return o; };
  const ener = { F: rec.find(x => x.id === 'sve-6'), W: rec.find(x => x.id === 'sve-3') };
  let u = 50000; const tarjeta = c => ({ uid: ++u, carta: c });
  const poke = ([id, en, dano, base]) => ({ pila: (base ? [tarjeta(carta(base))] : []).concat(tarjeta(carta(id))), energias: en.map(x => tarjeta(ener[x])), dano, entro: 0, evoluciono: -1 });
  const e = Motor.crearPartida(Motor.receta('agua', porId), Motor.receta('lucha', porId), { semilla: 7 + n, premios: 3 });
  const lado = (P, def) => { P.activo = poke(def.act); P.banca = (def.banca || []).map(poke); P.mano = (def.mano || []).map(x => tarjeta(ener[x] || carta(x))); };
  lado(e.J[0], D0.yo); lado(e.J[1], D0.rv);
  e.fase = 'jugar'; e.turnoN = 3; e.turnoDe = 0; e.empieza = 1; e.log = [`Desafío ${n + 1}: ${D0.meta}`];
  Object.assign(Desafio, { n, e, res: '', pista: false });
}
V.desafio = async (n) => {
  if (n < 0 || n >= DESAFIOS.length) return V.noEncontrado();
  if (!Desafio.e || Desafio.n !== n) await armarDesafio(n);
  const e = Desafio.e, D0 = DESAFIOS[n], hechos = estado.aj.desafios || [];
  const lista = `<ol class="niveles">${DESAFIOS.map((d, k) => `<li><a class="nivel ${hechos.includes(k) ? 'hecho' : ''}" href="#jugar-desafio-${k}" ${k === n ? 'aria-current="page"' : ''}><span class="cap-n" aria-hidden="true">${hechos.includes(k) ? '✓' : k + 1}</span><span><b>Desafío ${k + 1}: ${esc(d.t)}</b><span class="peq">${hechos.includes(k) ? 'Resuelto' : 'Sin resolver'}</span></span></a></li>`).join('')}</ol>`;
  let panel;
  if (Desafio.res === 'bien') panel = `<p><b>¡Lo resolviste!</b> ${esc(D0.bien)}</p><div class="fila">${n + 1 < DESAFIOS.length ? `<a class="boton pri brilla" href="#jugar-desafio-${n + 1}">Siguiente desafío</a>` : '<a class="boton pri" href="#jugar">Volver a Jugar TCG</a>'}<button type="button" class="boton" data-des="otra">Hacerlo otra vez</button></div>`;
  else if (Desafio.res === 'mal') panel = `<p><b>Casi.</b> ${esc(D0.pista)}</p><div class="fila"><button type="button" class="boton pri brilla" data-des="otra">Probar otra vez</button></div>`;
  else { const { si } = Motor.jugadas(e);
    panel = `<p><b>${esc(D0.meta)}</b></p>${Desafio.pista ? `<p class="nota">${esc(D0.pista)}</p>` : ''}
     <div class="jugadas">${si.map((j, k) => `<button type="button" class="boton ${j.tipo === 'atacar' ? 'pri' : ''}" data-des-j="${k}">${esc(j.texto)}</button>`).join('')}</div>
     <div class="fila"><button type="button" class="boton chico" data-des="pista">${icono('lupi')}Pista de Bruni</button></div>`; }
  return `<div class="pila"><nav class="fila"><a class="volver" href="#jugar">${icono('i-back')}Jugar TCG</a></nav><h1>Desafío ${n + 1}: ${esc(D0.t)}</h1>
   <div class="mesa">${ladoLibre(e.J[1], 'rival', 'Lado del rival')}${ladoLibre(e.J[0], 'yo', 'Tu lado')}</div>
   <p class="peq"><b>Tu mano (${e.J[0].mano.length}):</b> ${e.J[0].mano.map(c => esc(c.carta.nombreEs || c.carta.nombre)).join(', ') || 'vacía'}</p>
   <section class="panel pila lupi-dice" aria-live="polite">${icono('lupi', 'class="lupi-chico"')}<div class="pila" id="des-panel" tabindex="-1">${panel}</div></section>
   <section class="panel pila"><h2>Qué pasó</h2><ol class="registro">${e.log.slice(-6).map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>
   <section class="panel pila"><h2>Todos los desafíos</h2>${lista}</section></div>`;
};
async function repintarDesafio() { $('#main').innerHTML = await V.desafio(Desafio.n); const p = $('#des-panel'); if (p) p.focus({ preventScroll: true }); }
async function accionDesafio(b) {
  const d = b.dataset, e = Desafio.e, D0 = DESAFIOS[Desafio.n];
  if (d.des === 'otra') { await armarDesafio(Desafio.n); return repintarDesafio(); }
  if (d.des === 'pista') { Desafio.pista = true; return repintarDesafio(); }
  if (d.desJ !== undefined) {
    const j = Motor.jugadas(e).si[+d.desJ]; if (!j) return;
    const premios = e.J[0].premios.length; Motor.aplicar(e, j);
    const ko = e.J[0].premios.length < premios || e.ganador === 0;
    const termino = e.turnoDe !== 0 || e.fase === 'fin' || e.esperaPromocion === 1;
    if (D0.gana === 'ko' && ko) Desafio.res = 'bien';
    else if (D0.gana === 'banca' && termino && e.J[0].banca.length) Desafio.res = 'bien';
    else if (termino) Desafio.res = 'mal';
    if (Desafio.res === 'bien') { estado.aj.desafios = [...new Set([...(estado.aj.desafios || []), Desafio.n])]; guardar(); }
    return repintarDesafio();
  }
}

/* ---------- Enrutador ---------- */
const NAV = { mapa: 'inicio', productos: 'colecciones', aprender: 'academia', kanto: 'album', escanear: 'album', carrito: 'album', original: 'album', estado: 'album', pronto: 'academia', probable: 'retos', detective: 'retos', pistas: 'retos', laboratorio: 'retos', diplomas: 'retos', diploma: 'retos', retos: 'retos', glosario: 'academia', comparar: 'pokedex', descubrimientos: 'pokedex', region: 'historia', rarezas: 'academia', historia: 'historia', academia: 'academia', tipos: 'academia', jugar: 'jugar', fuentes: 'mas', inicio: 'inicio', pokedex: 'pokedex', pokemon: 'pokedex', colecciones: 'colecciones', coleccion: 'colecciones', carta: 'colecciones', album: 'album', mas: 'mas' };
const TITULO = { inicio: 'Inicio', pokedex: 'Pokédex', colecciones: 'Universo de cartas', album: 'Mi colección', mas: 'Más' };
// Ilustraciones de FAVIO para BRUNI (ilus/): fondos y 8 expresiones de Bruni. El paisaje SVG queda debajo por si la imagen no carga.
// Fondos por área de la tanda 02 (elegidos por FAVIO el 19/12: solo fondos, Bruni actual). Sin fondo propio: la playa.
const FONDOS = ['inicio', 'pokedex', 'cartas', 'album', 'historia', 'mapa', 'retos'];
const fondoHeroe = f => FONDOS.includes(f)
  ? `<picture><source media="(min-width:768px)" srcset="ilus/fondos/${f}-h.webp"><img class="escena-img" src="ilus/fondos/${f}-v.webp" alt="" decoding="async"></picture>`
  : '<picture><source media="(min-width:768px)" srcset="ilus/playa-h.webp"><img class="escena-img" src="ilus/playa-v.webp" alt="" decoding="async"></picture>';
const bruniImg = (expr, extra = '') => `<img class="bruni-img" src="ilus/bruni-${expr}.webp" alt="" width="320" height="320" decoding="async" ${extra}>`;
// Cada área principal abre con su paisaje ilustrado, Bruni y el título (el h1 se mueve adentro, no se duplica).
const HEROES = {
  pokedex: { esc: 'esc-bosque', f: 'pokedex', c: 'rojo', b: 'explora', sub: 'Conocé, buscá y explorá los Pokémon.' },
  colecciones: { esc: 'esc-isla', f: 'cartas', c: 'verde', b: 'sorpresa', sub: 'Todas las expansiones del juego de cartas.', soloSinArg: true },
  album: { esc: 'esc-bosque', f: 'album', c: 'lila', b: 'lee', sub: 'Tus cartas, tu álbum y lo que te falta.' },
  historia: { esc: 'esc-isla', f: 'historia', c: 'cielo', b: 'lee', sub: 'Cómo nació Pokémon, contado paso a paso.', soloSinArg: true },
  academia: { esc: 'esc-bosque', c: 'azul', b: 'piensa', sub: 'Aprendé los tipos, las reglas y jugá con ayuda.' },
  jugar: { esc: 'esc-isla', f: 'cartas', c: 'naranja', b: 'festeja', sub: 'Partidas con Bruni, desafíos y modo familiar.', soloSinArg: true },
  retos: { esc: 'esc-bosque', f: 'retos', c: 'naranja', b: 'festeja', sub: 'Juegos para pensar, aprender y ganar diplomas.' },
  mapa: { esc: 'esc-isla', f: 'mapa', c: 'menta', b: 'explora', sub: 'Elegí una estación: cada una enseña algo nuevo.' },
  kanto: { esc: 'esc-bosque', f: 'album', c: 'lila', b: 'guino', sub: 'Los 151 Pokémon de Kanto y sus cartas.' },
  escanear: { esc: 'esc-isla', f: 'cartas', c: 'rojo', b: 'sorpresa', sub: 'Sacale una foto a tu carta y Bruni la busca.' }
};
function heroePagina(vista, arg, h1) {
  const H = HEROES[vista]; if (!H || (H.soloSinArg && arg) || h1.classList.contains('oculto')) return;
  const sec = document.createElement('section'); sec.className = `heroe-pagina mundo-${H.c}`;
  sec.innerHTML = `<svg class="escena" aria-hidden="true"><use href="#${H.esc}"/></svg>${fondoHeroe(H.f)}<span class="bruni-heroe">${bruniImg(H.b)}</span><div class="heroe-txt"><p class="heroe-sub">${esc(H.sub)}</p></div>`;
  h1.replaceWith(sec); sec.querySelector('.heroe-txt').prepend(h1);
}
async function ruta() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio';
  const i = h.indexOf('-'); const vista = i < 0 ? h : h.slice(0, i); const arg = i < 0 ? '' : h.slice(i + 1);
  const f = V[vista] || V.noEncontrado;
  if (V[vista]) contarVisita(vista);
  if (!['pokemon', 'coleccion', 'carta'].includes(vista)) estado.camino = [];
  document.querySelectorAll('.nav a').forEach(a => a.toggleAttribute('aria-current', false) || a.removeAttribute('aria-current'));
  const act = document.querySelector(`.nav a[href="#${NAV[vista] || 'inicio'}"]`); if (act) act.setAttribute('aria-current', 'page');
  const main = $('#main'); camaraParar();
  if (vista !== 'original') Original.resp = {};
  try { main.innerHTML = await f(arg); } catch (err) { console.error(err); main.innerHTML = `<div class="panel pila"><h1>Algo no cargó</h1><p>Revisá la conexión y volvé a intentar.</p><button class="boton pri" type="button" data-accion="recargar">Reintentar</button></div>`; }
  const h1 = main.querySelector('h1');
  if (h1) heroePagina(vista, arg, h1);
  document.title = (h1 ? h1.textContent + ' · ' : '') + 'BRUNI Pokémon';
  if (vista === 'pokedex') pintarPokedex();
  if (vista === 'coleccion') await pintarAlbum();
  if (vista === 'colecciones' && $('#cat-lista')) await pintarCatalogo();
  pintarPrecios(); if (vista === 'carrito') pintarCarrito();
  // Al volver de una colección, la lista queda donde estaba (son casi 200 y sería cansador empezar de nuevo).
  if (ruta.antes === 'colecciones' && vista !== 'colecciones') Cat.y = Cat.yVivo;
  window.scrollTo(0, vista === 'colecciones' && ruta.antes === 'coleccion' && $('#cat-lista') ? Cat.y : 0);
  ruta.antes = vista;
  if (ruta.primera) main.focus({ preventScroll: true });
  ruta.primera = true;
}

function registro(id) { return estado.col[id] || (estado.col[id] = { c: 0 }); }
function limpiar(id) { const r = estado.col[id]; if (r && !r.c && !r.f && !r.p && !(r.v && r.v.length)) delete estado.col[id]; }
function aplicarAjustes() {
  const raiz = document.documentElement;
  if (estado.aj.tema === 'auto') raiz.removeAttribute('data-theme'); else raiz.setAttribute('data-theme', estado.aj.tema);
  raiz.setAttribute('data-texto', estado.aj.texto);
  $('#apodo').textContent = estado.aj.apodo || 'Entrenador';
  $('#inicial').textContent = (estado.aj.apodo || 'E').trim().charAt(0).toUpperCase();
}

document.addEventListener('click', async ev => {
  const b = ev.target.closest('button, [data-accion]'); if (!b) return;
  const d = b.dataset;
  if (d.cartasOrden) { cartasVista.orden = d.cartasOrden; cartasVista.mostrar = CARTAS_TANDA; pintarCartasEsp(); return; }
  if (d.gen) { filtro.gen = +d.gen; filtro.mostrar = 60; document.querySelectorAll('[data-gen]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarPokedex(); return; }
  if (d.tipo) { filtro.tipo = +d.tipo; filtro.mostrar = 60; document.querySelectorAll('[data-tipo]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarPokedex(); return; }
  if (b.id === 'ver-mas') { filtro.mostrar += 90; pintarPokedex(); return; }
  if (d.vcol) { vistaCol = d.vcol; if (location.hash !== '#colecciones') location.hash = 'colecciones'; else ruta(); return; }
  if (d.cclase !== undefined) { Cat.clase = d.cclase; await pintarCatalogo(); return; }
  if (d.valbum) { filtroAlbum.vista = d.valbum; document.querySelectorAll('[data-valbum]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarAlbum(); return; }
  if (d.quitar) { const r = registro(d.quitar); r.c = Math.max(0, (r.c || 0) - 1); const n = r.c; limpiar(d.quitar); guardar(); aviso(n ? `Te ${n === 1 ? 'queda' : 'quedan'} ${n}` : 'Carta quitada del álbum'); await pintarAlbum(); const nb = document.querySelector(`[data-${n ? 'quitar' : 'marcar'}="${CSS.escape(d.quitar)}"]`); if (nb) nb.focus({ preventScroll: true }); return; }
  if (d.mazo || d.prep || d.libre || d.libreJ !== undefined) { await accionLibre(b); return; }
  if (d.des || d.desJ !== undefined) { await accionDesafio(b); return; }
  if (d.prob || d.probR) { await accionProb(b); return; }
  if (d.det || d.detR || d.detO) { await accionDet(b); return; }
  if (d.pis || d.pisR) { await accionPis(b); return; }
  if (d.lab || d.labR !== undefined) { await accionLab(b); return; }
  if (d.reto || d.retoR) { await accionReto(b); return; }
  if (d.leido) { const L = leidos(); const i = L.indexOf(d.leido); if (i < 0) L.push(d.leido); else L.splice(i, 1); guardar(); const y = scrollY; $('#main').innerHTML = await V.historia(''); scrollTo(0, y); const nb = document.querySelector(`[data-leido="${CSS.escape(d.leido)}"]`); if (nb) nb.focus({ preventScroll: true }); return; }
  if (d.resp) { responder(b); return; }
  if (d.jugada) { jugar(d.jugada); return; }
  if (d.hito !== undefined) { filtroHito = d.hito; ruta(); return; }
  if (d.modo) { filtroAlbum.modo = d.modo; document.querySelectorAll('[data-modo]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarAlbum(); return; }
  if (d.ver) { filtroAlbum.ver = d.ver; document.querySelectorAll('[data-ver]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarAlbum(); return; }
  if (d.sumar) { const r = registro(d.sumar); r.c = (r.c || 0) + 1; guardar(); aviso('¡Carta sumada a tu álbum!'); location.hash = 'carta-' + encodeURIComponent(d.sumar); return; }
  if (d.marcar) { const r = registro(d.marcar); r.c = Math.min(999, (r.c || 0) + 1); guardar(); aviso(r.c === 1 ? '¡Carta agregada a tu álbum!' : `Repetida: ya tenés ${r.c}`); await pintarAlbum(); const nb = document.querySelector(`[data-marcar="${CSS.escape(d.marcar)}"]`); if (nb) nb.focus({ preventScroll: true }); return; }
  if (d.carrito) { agregarCarrito(d.carrito); return; }
  if (d.orig) { Original.resp[d.orig] = Original.resp[d.orig] === d.origV ? undefined : d.origV; if (Original.resp[d.orig] === undefined) delete Original.resp[d.orig];
    document.querySelectorAll(`[data-orig="${d.orig}"]`).forEach(x => x.setAttribute('aria-pressed', Original.resp[d.orig] === x.dataset.origV)); $('#original-res').innerHTML = resumenOriginal(); return; }
  if (d.pvar && d.pid) { Precios.elegida[d.pid] = d.pvar; await pintarPrecios(); const nb = document.querySelector(`[data-pid="${CSS.escape(d.pid)}"][data-pvar="${CSS.escape(d.pvar)}"]`); if (nb) nb.focus(); return; }
  if (d.carMas || d.carMenos || d.carQuitar) { const i = +(d.carMas || d.carMenos || d.carQuitar); const x = estado.carrito[i]; if (!x) return;
    if (d.carQuitar) { estado.carrito.splice(i, 1); aviso('Carta sacada del carrito'); } else if (d.carMas) x.n = Math.min(99, x.n + 1); else if (x.n > 1) x.n--; else { estado.carrito.splice(i, 1); aviso('Carta sacada del carrito'); }
    guardar(); chipCarrito(); const y = scrollY; $('#main').innerHTML = await V.carrito(); scrollTo(0, y); pintarCarrito();
    const nb = document.querySelector(`[data-${d.carMas ? 'car-mas' : 'car-menos'}="${i}"]`) || $('#main h1'); if (nb && !d.carQuitar) nb.focus({ preventScroll: true }); else { const h = $('#main h1'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } return; }
  const id = (location.hash.match(/^#carta-(.+)$/) || [])[1];
  if (d.copias && id) { const r = registro(decodeURIComponent(id)); r.c = Math.max(0, (r.c || 0) + +d.copias); $('#copias').textContent = r.c; $('#copias-txt').textContent = r.c > 1 ? 'copias (repetida)' : r.c === 1 ? 'copia' : 'me falta'; limpiar(decodeURIComponent(id)); guardar(); return; }
  if (d.flag && id) { const r = registro(decodeURIComponent(id)); r[d.flag] = !r[d.flag]; b.setAttribute('aria-pressed', r[d.flag]); limpiar(decodeURIComponent(id)); guardar(); return; }
  if (d.var && id) { const r = registro(decodeURIComponent(id)); r.v = r.v || []; r.v = r.v.includes(d.var) ? r.v.filter(x => x !== d.var) : r.v.concat(d.var); b.setAttribute('aria-pressed', r.v.includes(d.var)); limpiar(decodeURIComponent(id)); guardar(); return; }
  switch (d.accion) {
    case 'volver': history.back(); break;
    case 'hablar': hablar(d.texto); break;
    case 'imprimir': window.print(); break;
    case 'ir-cartas': $('#cartas').scrollIntoView({ behavior: 'smooth' }); $('#h-cartas').setAttribute('tabindex', '-1'); $('#h-cartas').focus({ preventScroll: true }); break;
    case 'ir-album': { const h = $('#h-album'); h.scrollIntoView({ behavior: 'smooth' }); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); break; }
    case 'recargar': location.reload(); break;
    case 'limpiar-filtros': { filtro = { texto: '', tipo: 0, gen: 0, mostrar: 60 }; const q = $('#buscar'); if (q) q.value = ''; document.querySelectorAll('[data-gen]').forEach(x => x.setAttribute('aria-pressed', x.dataset.gen === '0')); document.querySelectorAll('[data-tipo]').forEach(x => x.setAttribute('aria-pressed', x.dataset.tipo === '0')); pintarPokedex(); if (q) q.focus(); break; }
    case 'sorpresa': { const r = M.buscarEspecies(D.pokedex.especies, Object.assign({}, filtro, { texto: '' }), D.tiposNombre); const lista = r.length ? r : D.pokedex.especies; location.hash = 'pokemon-' + lista[Math.floor(Math.random() * lista.length)].n; break; }
    case 'comparar': { const a = buscarUno($('#cmp-a').value), b = buscarUno($('#cmp-b').value);
      if (!a || !b) { $('#cmp-aviso').textContent = !a && !b ? 'No encontramos ninguno de los dos. Probá con otro nombre o con el número.' : `No encontramos «${(!a ? $('#cmp-a') : $('#cmp-b')).value}». Probá con otro nombre o con el número.`; break; }
      location.hash = `comparar-${a.n}-${b.n}`; break; }
    case 'comparar-azar': { const L = D.pokedex.especies; const a = L[azar(L.length)]; let b = a; while (b === a) b = L[azar(L.length)]; location.hash = `comparar-${a.n}-${b.n}`; break; }
    case 'cat-limpiar': Object.assign(Cat, { q: '', anio: '', serie: '', idioma: '', clase: '', mostrar: 60 }); await ruta(); break;
    case 'cat-mas': { const antes = Cat.mostrar; Cat.mostrar += 60; await pintarCatalogo(); const x = document.querySelectorAll('#cat-lista .res-carta')[antes]; if (x) x.focus({ preventScroll: true }); break; }
    case 'cartas-mas': { const antes = cartasVista.mostrar; cartasVista.mostrar += CARTAS_TANDA; pintarCartasEsp(antes); break; }
    case 'exportar': {
      const blob = new Blob([JSON.stringify({ app: 'bruni-pokemon', version: VERSION, fecha: new Date().toISOString(), col: estado.col }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bruni-album.json'; document.body.append(a); a.click(); a.remove();
      $('#copia-txt').textContent = 'Copia preparada: bruni-album.json'; break; }
    case 'copia-si': if (copiaPendiente) { estado.col = copiaPendiente; guardar(); $('#copia-txt').textContent = `Copia cargada: ${Object.keys(copiaPendiente).length} cartas.`; } copiaPendiente = null; $('#confirmar-copia').hidden = true; break;
    case 'copia-no': copiaPendiente = null; $('#confirmar-copia').hidden = true; $('#copia-txt').textContent = 'No se cargó la copia. Tu álbum quedó igual.'; break;
    case 'borrar': $('#confirmar').hidden = false; break;
    case 'borrar-no': $('#confirmar').hidden = true; break;
    case 'borrar-si': estado.col = {}; guardar(); $('#confirmar').hidden = true; aviso('Álbum borrado'); break;
    case 'borrar-todo': $('#confirmar-todo').hidden = false; break;
    case 'borrar-todo-no': $('#confirmar-todo').hidden = true; break;
    case 'borrar-todo-si': try { ['bruni.v1', 'iqbruno.estado.v1', 'bruni.precios.v1', 'bruni.cotiz.v1'].forEach(k => localStorage.removeItem(k)); } catch (e) { } location.hash = '#inicio'; location.reload(); break;
    case 'cam-abrir': await camaraAbrir(); break;
    case 'cam-foto': await camaraFoto(); break;
    case 'cam-cerrar': camaraParar(); break;
    case 'cam-linterna': await camaraLinterna(b); break;
    case 'precios-reintentar': await pintarPrecios(true); await pintarCarrito(true); break;
    case 'carrito-vaciar': $('#confirmar-carrito').hidden = false; $('#confirmar-carrito button').focus(); break;
    case 'carrito-vaciar-no': $('#confirmar-carrito').hidden = true; break;
    case 'carrito-vaciar-si': estado.carrito = []; guardar(); chipCarrito(); aviso('Carrito vacío'); ruta(); break;
    case 'offline': await guardarTodo(); break;
    case 'offline-img': await guardarImagenes(); break;
  }
});
document.querySelector('.saltar').addEventListener('click', ev => { ev.preventDefault(); $('#main').focus(); });
document.addEventListener('input', ev => {
  if (ev.target.id === 'buscar') { filtro.texto = ev.target.value; filtro.mostrar = 60; pintarPokedex(); }
  if (ev.target.id === 'cat-q') { Cat.q = ev.target.value; Cat.mostrar = 60; clearTimeout(Cat.espera); Cat.espera = setTimeout(pintarCatalogo, 180); }
  if (ev.target.id === 'glo-buscar') filtrarGlosario(ev.target.value);
});
document.addEventListener('change', async ev => {
  const t = ev.target;
  if ((t.id === 'foto-camara' || t.id === 'foto-galeria') && t.files[0]) { escanearFoto(t.files[0]); t.value = ''; return; }
  if (t.id === 'cat-idioma' && t.value === 'ja') { location.hash = 'colecciones-japon'; return; }
  if (['cat-anio', 'cat-serie', 'cat-idioma', 'cat-orden'].includes(t.id)) { Cat[t.id.slice(4)] = t.value; await pintarCatalogo(); return; }
  if (t.id === 'rar-set') { location.hash = 'rarezas-' + t.value; return; }
  if (t.name && t.name.startsWith('est-') && t.form && t.form.id === 'form-estado') { const id = t.form.dataset.carta; const g = estado.cons[id] || (estado.cons[id] = { r: {} });
    g.r[t.name.slice(4)] = +t.value; const x = calcularEstado(g.r); if (x) { g.n = x.nota; g.pct = x.pct; } const c = cartaPorId(id); $('#estado-res').innerHTML = resultadoEstado(c, g.r); guardar(); return; }
  if (t.id === 'aj-apodo') estado.aj.apodo = t.value.replace(/[<>]/g, '').trim().slice(0, 20);
  if (t.id === 'aj-modo') estado.aj.modo = t.value;
  if (t.id === 'aj-tema') estado.aj.tema = t.value;
  if (t.id === 'aj-texto') estado.aj.texto = t.value;
  if (t.id === 'aj-voz') estado.aj.voz = t.checked;
  if (t.id === 'aj-ahorro') estado.aj.ahorro = t.value;
  if (t.id && t.id.startsWith('aj-')) { guardar(); aplicarAjustes(); aviso('Ajuste guardado'); }
  if (t.id === 'importar' && t.files[0]) {
    try { const d = JSON.parse(await t.files[0].text()); if (d.app !== 'bruni-pokemon' || typeof d.col !== 'object') throw 0;
      const limpio = {}; for (const [k, v] of Object.entries(d.col)) if (/^[\w.-]+-[\w.-]+$/.test(k) && v && typeof v === 'object') limpio[k] = { c: Math.max(0, Math.min(999, +v.c || 0)), f: !!v.f, p: !!v.p, v: Array.isArray(v.v) ? v.v.filter(x => typeof x === 'string').slice(0, 6) : [] };
      copiaPendiente = limpio; const n = Object.values(limpio).filter(v => v.c > 0).length, ahora = Object.values(estado.col).filter(v => v.c > 0).length;
      const c = $('#confirmar-copia'); c.querySelector('p').textContent = `La copia tiene ${n} ${n === 1 ? 'carta' : 'cartas'} marcadas. Tu álbum de ahora tiene ${ahora}. Si la cargás, reemplaza tu álbum de este dispositivo.`;
      c.hidden = false; $('#copia-txt').textContent = ''; c.querySelector('button').focus();
    } catch (e) { copiaPendiente = null; $('#confirmar-copia').hidden = true; $('#copia-txt').textContent = 'Ese archivo no es una copia de BRUNI. No se cambió nada.'; }
    t.value = '';
  }
});
let copiaPendiente = null;
document.addEventListener('submit', ev => ev.preventDefault());

async function guardarTodo() {
  const t = $('#off-txt'); const ids = D.col.expansiones.map(e => e.id); let n = 0;
  try { const cache = await caches.open('bruni-datos-v1');
    const uno = async id => { const url = urlCartas(id);
      if (!(await cache.match(url))) { const r = await fetch(url); if (!r.ok) throw 0; await cache.delete(url, { ignoreSearch: true }); await cache.put(url, r); }
      n++; t.textContent = `Guardadas ${n} de ${ids.length} colecciones`; };
    for (let i = 0; i < ids.length; i += 6) await Promise.all(ids.slice(i, i + 6).map(uno));
    t.textContent = `Listo: ${ids.length} colecciones guardadas para usar sin conexión.`;
  } catch (e) { t.textContent = `Se guardaron ${n} de ${ids.length}. Revisá la conexión y volvé a tocar el botón.`; }
}
async function guardarImagenes() {
  const t = $('#off-img'); const sets = [...new Set(Object.keys(estado.col).map(id => id.slice(0, id.lastIndexOf('-'))))].filter(s => D.expPorId[s]);
  if (!sets.length) { t.textContent = 'Primero marcá cartas en alguna colección.'; return; }
  let n = 0, total = 0;
  try { const cache = await caches.open('bruni-imagenes-v2');
    for (const s of sets) { const cs = await cartasDe(s); total += cs.length;
      for (const c of cs) { if (c.img && !(await cache.match(c.img))) { try { await cache.put(c.img, await fetch(c.img, { mode: 'no-cors' })); } catch (e) {} } n++; if (n % 10 === 0) t.textContent = `Imágenes: ${n} de ${total}`; } }
    t.textContent = `Listo: imágenes de ${sets.length} ${sets.length === 1 ? 'colección' : 'colecciones'} guardadas.`;
  } catch (e) { t.textContent = 'No se pudieron guardar las imágenes.'; }
}

// La versión instalable corre como página principal; la vista previa corre dentro de un marco y no admite service worker.
function puedeInstalar() { let arriba = false; try { arriba = window.top === window; } catch (e) {} return 'serviceWorker' in navigator && location.protocol.startsWith('http') && arriba; }
async function iniciar() {
  document.documentElement.lang = 'es';
  aplicarAjustes(); chipCarrito();
  try { await cargar(); } catch (e) { $('#main').innerHTML = `<div class="cargando"><h1>No se pudieron cargar los datos</h1><p>Revisá la conexión.</p><button class="boton pri" type="button" data-accion="recargar">Reintentar</button></div>`; return; }
  window.addEventListener('hashchange', ruta);
  await ruta();
  document.body.dataset.listo = '1';
  if (puedeInstalar()) navigator.serviceWorker.register('sw.js').catch(() => {});
}
iniciar();
}
