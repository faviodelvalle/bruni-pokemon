/* BRUNI Pokémon · interfaz (Fase 1 de BRUNI-INC-001)
   Pokédex, catálogo de expansiones, álbum y navegación transversal Pokémon ↔ cartas. */
{
'use strict';
const M = window.Modelo;
const VERSION = '0.2.0';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROMANO = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
// Colores pastel de los 18 tipos (ids de PokéAPI) y de las energías del TCG. El texto siempre es tinta oscura.
const COLOR_TIPO = { 1: '#D9D6C8', 2: '#F4B39A', 3: '#C9D8FF', 4: '#DDB8EE', 5: '#EED7A1', 6: '#D8CB9A', 7: '#CFE59A', 8: '#C3B6E6', 9: '#C9D6DF', 10: '#FFB98F', 11: '#A9D3FF', 12: '#A9E3A1', 13: '#FFE27A', 14: '#FFB3CB', 15: '#BDEDEE', 16: '#B9AEF5', 17: '#C2B4A6', 18: '#FFC6EC' };
const ICONO_TIPO = { 1: '○', 2: '✊', 3: '〜', 4: '☠', 5: '⛰', 6: '◆', 7: '✿', 8: '☾', 9: '⚙', 10: '♨', 11: '💧', 12: '❦', 13: 'ϟ', 14: '✺', 15: '❄', 16: '◈', 17: '●', 18: '✧' };
const COLOR_ENERGIA = { Grass: ['#7CC66B', '#E6F7DF'], Fire: ['#F08A5D', '#FFE5D9'], Water: ['#5AA9E6', '#DDF0FF'], Lightning: ['#F2C531', '#FFF6CF'], Psychic: ['#B27CD9', '#F2E6FB'], Fighting: ['#C9834B', '#F8E6D6'], Darkness: ['#5F6B7A', '#E3E7EC'], Metal: ['#9AA8B5', '#EEF2F5'], Fairy: ['#EE8FC0', '#FDE6F2'], Dragon: ['#B59A3E', '#F5EED6'], Colorless: ['#C9C3B5', '#F6F4EE'] };
const IMG_ESPECIE = n => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${n}.png`;
const ENLACES = { iq: 'iq/index.html' };

/* ---------- Almacén local (adaptador reemplazable por IndexedDB) ---------- */
const Almacen = {
  clave: 'bruni.v1',
  leer() { try { return JSON.parse(localStorage.getItem(this.clave)) || {}; } catch (e) { return {}; } },
  guardar(d) { try { localStorage.setItem(this.clave, JSON.stringify(d)); return true; } catch (e) { return false; } }
};
const estado = Object.assign({ col: {}, aj: { apodo: 'Bruno', modo: 'nino', tema: 'auto', texto: 'normal', voz: true }, camino: [] }, Almacen.leer());
estado.aj = Object.assign({ apodo: 'Bruno', modo: 'nino', tema: 'auto', texto: 'normal', voz: true }, estado.aj);
const guardar = () => Almacen.guardar({ col: estado.col, aj: estado.aj });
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
  const bytes = { a: 0, b: 0, c: 0 };
  const p = () => { const t = $('#progreso-carga'); if (t) t.textContent = Math.round((bytes.a + bytes.b + bytes.c) / 1024) + ' KB recibidos'; };
  [D.pokedex, D.col, D.indice] = await Promise.all([
    json('datos/pokedex.json', n => { bytes.a = n; p(); }), json('datos/colecciones.json', n => { bytes.b = n; p(); }), json('datos/indice-cartas.json', n => { bytes.c = n; p(); })]);
  D.col.expansiones.forEach(e => D.expPorId[e.id] = e);
  D.pokedex.especies.forEach(e => D.espPorN[e.n] = e);
  D.tiposNombre = D.pokedex.tipos.map(t => t.nombre);
}
async function cartasDe(set) {
  if (!D.cartas[set]) D.cartas[set] = (await json('datos/cartas/' + encodeURIComponent(set) + '.json')).cartas;
  return D.cartas[set];
}

/* ---------- Piezas visuales ---------- */
const icono = (id, extra = '') => `<svg aria-hidden="true" ${extra}><use href="#${id}"/></svg>`;
const tipoChip = t => `<span class="tipo" style="background:${COLOR_TIPO[t]}"><i aria-hidden="true">${ICONO_TIPO[t]}</i>${esc(D.tiposNombre[t - 1])}</span>`;
const n3 = n => String(n).padStart(3, '0');
function fotoEspecie(e, alt = true) {
  const fondo = `background:radial-gradient(circle at 50% 40%,#fff 0,${COLOR_TIPO[e.tipos[0]]} 75%)`;
  return `<span class="foto" style="${fondo}"><span class="ph" aria-hidden="true"><span class="ico">${ICONO_TIPO[e.tipos[0]]}</span>${n3(e.n)}</span><img src="${IMG_ESPECIE(e.n)}" alt="${alt ? esc(e.nombre) : ''}" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
}
function cartaImg(c, grande = false) {
  const en = (c.tipos && c.tipos[0]) || (c.sup === 'E' ? null : 'Colorless');
  const col = COLOR_ENERGIA[en] || (c.sup === 'E' ? ['#8FA3C7', '#EAF0FA'] : ['#E7C949', '#FFF7D6']);
  const src = grande ? (c.imgG || c.img) : c.img;
  return `<div class="carta-img"><div class="carta-ph" style="--marco:${col[0]};--fondo:${col[1]}" aria-hidden="true"><b>${esc(c.nombre)}</b><span class="gr"><i style="background:${col[0]}">${esc(c.sup === 'P' ? (M.ENERGIAS[en] || '?')[0] : c.sup === 'E' ? 'E' : '⚡')}</i>${esc(c.num)}</span><small>${esc(M.SUPERTIPO[c.sup] || '')}${c.ps ? ' · ' + esc(c.ps) + ' PS' : ''}</small></div>${src ? `<img src="${esc(src)}" alt="Carta ${esc(c.nombre)} ${esc(c.num)}" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</div>`;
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
  try { if (!estado.aj.voz || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-AR'; u.rate = .92; speechSynthesis.speak(u); } catch (e) {}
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
V.inicio = () => {
  const dia = Math.floor(Date.now() / 864e5);
  const e = D.pokedex.especies[(dia * 37) % D.pokedex.especies.length];
  const tengo = Object.values(estado.col).filter(r => r.c > 0).length;
  const empezadas = D.col.expansiones.filter(x => Object.keys(estado.col).some(id => id.startsWith(x.id + '-') && estado.col[id].c > 0)).length;
  const dest = D.col.expansiones.filter(x => x.prioritaria);
  return `<h1 class="oculto">Inicio</h1><div class="inicio pila"><div class="pila">
  <section class="hola">${icono('lupi', 'class="lupi"')}<div class="txt"><h2>¡Hola, ${esc(estado.aj.apodo || 'entrenador')}!</h2><p>Tu Pokédex, tu álbum de cartas y tu academia. ¿Qué querés hacer hoy?</p></div></section>
  <nav class="mosaico" aria-label="Qué querés hacer">
   <a class="loseta l1" href="#pokedex">${icono('i-dex')}<div><b>Explorar la Pokédex</b><span>${miles(D.pokedex.especies.length)} Pokémon de 9 generaciones</span></div></a>
   <a class="loseta l2" href="#colecciones">${icono('i-cols')}<div><b>Ver colecciones</b><span>${D.col.expansiones.length} expansiones desde 1999</span></div></a>
   <a class="loseta l4" href="#album">${icono('i-album')}<div><b>Mi álbum</b><span>${tengo ? `Tenés ${miles(tengo)} cartas` : 'Marcá las cartas que tenés'}</span></div></a>
   <a class="loseta l3" href="${ENLACES.iq}">${icono('i-copa')}<div><b>Jugar IQ Bruno</b><span>Preguntas y medallas</span></div></a>
   <a class="loseta l5" href="#escanear">${icono('i-cam')}<div><b>Escanear una carta</b><span>Sacale una foto y BRUNI la busca</span></div></a>
   <a class="loseta l7 prox" href="#pronto-academia">${icono('i-gorro')}<div><b>Academia y Partida guiada</b><span>Próximamente</span></div></a>
  </nav>
  <section class="panel pila" aria-labelledby="h-gens"><h2 id="h-gens">Las 9 generaciones</h2><p class="sub">Cada generación trajo Pokémon nuevos y una región para explorar.</p>
   <div class="gens">${D.pokedex.generaciones.map(g => { const x = D.espPorN[g.desde]; return `<a class="gen" href="#pokedex-g${g.gen}">${fotoEspecie(x, false)}<span><b>Generación ${ROMANO[g.gen]}</b><span class="peq">${esc(g.region)} · ${g.especies} Pokémon</span></span></a>`; }).join('')}</div></section></div>
  <aside class="pila" aria-label="Para descubrir">
   <section class="panel pila"><h2>Pokémon del día</h2><a class="esp" href="#pokemon-${e.n}">${fotoEspecie(e)}<div><span class="num">N.º ${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span><span class="fila">${e.tipos.map(tipoChip).join('')}</span></div></a></section>
   <section class="panel pila"><h2>Mi progreso</h2><div class="cifras"><div class="cifra"><b>${miles(tengo)}</b><span>cartas en mi álbum</span></div><div class="cifra"><b>${empezadas}</b><span>colecciones empezadas</span></div></div></section>
   <section class="panel pila"><h2>Colecciones destacadas</h2><div class="pila">${dest.slice(0, 4).map(tarjetaExp).join('')}</div><a class="boton" href="#colecciones">Ver las ${dest.length} destacadas</a></section>
  </aside></div>`;
};

let filtro = { texto: '', tipo: 0, gen: 0, mostrar: 60 };
V.pokedex = (arg) => {
  if (arg && /^g\d$/.test(arg)) filtro = { texto: '', tipo: 0, gen: +arg.slice(1), mostrar: 60 };
  if (arg && /^t\d+$/.test(arg)) filtro = { texto: '', tipo: +arg.slice(1), gen: 0, mostrar: 60 };
  return `<div class="pila"><h1>Pokédex</h1>
  <div class="buscador"><label class="oculto" for="buscar">Buscar por nombre o número</label>
   <div class="campo">${icono('i-lupa')}<input id="buscar" type="search" inputmode="search" autocomplete="off" placeholder="Buscá por nombre o número" value="${esc(filtro.texto)}"></div>
   <div><span class="peq sub" id="lbl-gen">Generación</span><div class="chips" role="group" aria-labelledby="lbl-gen">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => `<button type="button" class="chip" data-gen="${g}" aria-pressed="${filtro.gen === g}">${g ? `${ROMANO[g]} · ${esc(D.pokedex.generaciones[g - 1].region)}` : 'Todas'}</button>`).join('')}</div></div>
   <div><span class="peq sub" id="lbl-tipo">Tipo</span><div class="chips" role="group" aria-labelledby="lbl-tipo"><button type="button" class="chip" data-tipo="0" aria-pressed="${!filtro.tipo}">Todos</button>${D.pokedex.tipos.map(t => `<button type="button" class="chip" data-tipo="${t.id}" aria-pressed="${filtro.tipo === t.id}" style="background:${COLOR_TIPO[t.id]};color:#1E2A44">${esc(t.nombre)}</button>`).join('')}</div></div>
  </div>
  <p class="sub" id="cuenta" aria-live="polite"></p><div class="lista-esp" id="lista"></div>
  <button type="button" class="boton mas-btn" id="ver-mas" hidden>Ver más Pokémon</button></div>`;
};
function pintarPokedex() {
  const r = M.buscarEspecies(D.pokedex.especies, filtro, D.tiposNombre);
  $('#cuenta').textContent = r.length === 1 ? '1 Pokémon' : `${miles(r.length)} Pokémon`;
  $('#lista').innerHTML = r.length ? r.slice(0, filtro.mostrar).map(e => `<a class="esp" href="#pokemon-${e.n}">${fotoEspecie(e)}<div><span class="num">N.º ${n3(e.n)}</span><span class="nm">${esc(e.nombre)}</span><span class="fila">${e.tipos.map(tipoChip).join('')}</span></div></a>`).join('') : '<p class="vacio">No encontramos ningún Pokémon con esa búsqueda. Probá con otro nombre.</p>';
  $('#ver-mas').hidden = r.length <= filtro.mostrar;
}

V.pokemon = async (arg) => {
  const e = D.espPorN[+arg]; if (!e) return V.noEncontrado();
  anotar('pokemon-' + e.n, e.nombre);
  const g = D.pokedex.generaciones[e.gen - 1];
  const def = M.defensaJuego(e.tipos, D.pokedex.efectividad);
  const etapas = M.cadenaEvolutiva(e, D.pokedex.especies);
  const cartas = M.cartasDeEspecie(e.n, D.indice, D.expPorId);
  const porAnio = {}; cartas.forEach(c => (porAnio[c.exp.fecha.slice(0, 4)] = porAnio[c.exp.fecha.slice(0, 4)] || []).push(c));
  const fac = f => f === 4 ? '×4' : f === 2 ? '×2' : f === .5 ? '×½' : f === .25 ? '×¼' : '×' + f;
  const lista = (arr, vacio) => arr.length ? `<div class="fila">${arr.map(x => `<span>${tipoChip(x.tipo)} <b class="peq">${fac(x.factor)}</b></span>`).join('')}</div>` : `<p class="sub peq">${vacio}</p>`;
  const prev = D.espPorN[e.n - 1], sig = D.espPorN[e.n + 1];
  return `${migas()}<article class="ficha">
  <header class="ficha-cab" style="background:linear-gradient(150deg,${COLOR_TIPO[e.tipos[0]]},${COLOR_TIPO[e.tipos[1] || e.tipos[0]]})">${fotoEspecie(e)}
   <div class="nom"><span class="n">N.º ${n3(e.n)} de la Pokédex Nacional</span><h1>${esc(e.nombre)}</h1>${e.cat ? `<p><b>${esc(e.cat)}</b></p>` : ''}
    <div class="fila">${e.tipos.map(tipoChip).join('')}${e.leg ? '<span class="etq aviso">Legendario</span>' : ''}${e.sing ? '<span class="etq aviso">Singular</span>' : ''}${e.bebe ? '<span class="etq">Bebé</span>' : ''}</div>
    <dl class="datos-rap"><div><dt>Generación</dt><dd><a href="#pokedex-g${e.gen}">${ROMANO[e.gen]}</a></dd></div><div><dt>Región</dt><dd>${esc(g.region)}</dd></div><div><dt>Altura</dt><dd>${(e.alt / 10).toLocaleString('es-AR')} m</dd></div><div><dt>Peso</dt><dd>${(e.peso / 10).toLocaleString('es-AR')} kg</dd></div></dl>
    ${e.desc ? `<p>${esc(e.desc)}</p>` : ''}
    <div class="fila"><button type="button" class="boton pri" data-accion="hablar" data-texto="${esc(e.nombre + '. ' + (e.desc || ''))}">${icono('i-voz')}Escuchar</button><button type="button" class="boton" data-accion="ir-cartas">${icono('i-cols')}Ver sus ${cartas.length} cartas</button></div>
   </div></header>
  <div class="dos">
   <section class="panel pila" aria-labelledby="h-evo"><h2 id="h-evo">Evoluciones</h2>${etapas.length > 1 || etapas[0].length > 1 ? `<div class="evo">${etapas.map((et, i) => (i ? '<span class="flecha" aria-hidden="true">→</span>' : '') + et.map(x => `<a href="#pokemon-${x.n}" ${x.n === e.n ? 'aria-current="true"' : ''}>${fotoEspecie(x, false)}<b>${esc(x.nombre)}</b></a>`).join('')).join('')}</div>` : '<p class="sub">Este Pokémon no evoluciona.</p>'}
    ${e.formas.length ? `<h3>Otras formas</h3><ul>${e.formas.map(f => `<li>${esc(f.nombre)} ${f.tipos.map(tipoChip).join(' ')}</li>`).join('')}</ul>` : ''}</section>
   <section class="panel pila" aria-labelledby="h-fuerza"><h2 id="h-fuerza">Fortalezas y debilidades</h2><p class="nota">En los <b>videojuegos</b>. En el <b>juego de cartas</b> la debilidad está impresa en cada carta: mirala en la ficha de la carta.</p>
    <div class="efec"><h3 class="peq">Ataques que son más efectivos contra ${esc(e.nombre)}</h3>${lista(def.debil, 'Ninguno.')}<h3 class="peq">Ataques que le hacen menos daño</h3>${lista(def.resiste, 'Ninguno.')}<h3 class="peq">Ataques que no le afectan</h3>${lista(def.inmune, 'Ninguno.')}</div>
    <h3>Habilidades</h3><ul>${e.hab.map(([n, o]) => `<li>${esc(n)}${o ? ' <span class="etq">oculta</span>' : ''}</li>`).join('')}</ul></section>
  </div>
  <section class="panel pila" id="cartas" aria-labelledby="h-cartas"><h2 id="h-cartas">Las cartas de ${esc(e.nombre)}</h2><p class="sub">${cartas.length ? `${cartas.length} cartas en ${new Set(cartas.map(c => c.set)).size} expansiones en inglés, de la más antigua a la más nueva.` : 'Todavía no hay cartas registradas de este Pokémon en las expansiones cargadas.'}</p>
   ${Object.entries(porAnio).map(([a, cs]) => `<h3>${a}</h3><div class="grilla-cartas">${cs.map(c => huecoIndice(c)).join('')}</div>`).join('')}</section>
  <nav class="pasos" aria-label="Otros Pokémon">${prev ? `<a class="boton" href="#pokemon-${prev.n}">← N.º ${n3(prev.n)} ${esc(prev.nombre)}</a>` : '<span></span>'}${sig ? `<a class="boton" href="#pokemon-${sig.n}">N.º ${n3(sig.n)} ${esc(sig.nombre)} →</a>` : ''}</nav>
  </article>`;
};
function huecoIndice(c) {
  const reg = estado.col[c.id] || {}; const r = M.rareza(c.rar);
  const ficticia = { nombre: c.nombre, num: c.num, sup: 'P', tipos: [], img: '' };
  const cached = (D.cartas[c.set] || []).find(x => x.id === c.id);
  return `<div class="hueco ${reg.c > 0 ? '' : 'falta'}"><a href="#carta-${esc(encodeURIComponent(c.id))}" aria-label="${esc(c.nombre)}, ${esc(c.exp.nombre)} ${esc(c.num)}${reg.c > 0 ? ', la tengo' : ''}">${sellos(reg)}${cartaImg(cached || Object.assign(ficticia, { img: imgCarta(c.set, c.num) }))}</a>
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

function tarjetaExp(e) {
  const ids = Object.keys(estado.col).filter(id => id.startsWith(e.id + '-') && estado.col[id].c > 0).length;
  const pct = e.total ? Math.round(ids / e.total * 100) : 0;
  return `<a class="exp" href="#coleccion-${esc(e.id)}">${siglaExp(e)}<div><b>${esc(e.nombre)}</b><span class="peq sub">${e.fecha.slice(0, 4)} · ${miles(e.total)} cartas${e.prioritaria ? ' · <span class="estrella">★ destacada</span>' : ''}</span>${ids ? `<div class="barra-prog" role="img" aria-label="Tenés ${ids} de ${e.total}"><span style="width:${pct}%"></span></div>` : ''}</div></a>`;
}
let vistaCol = 'destacadas';
V.colecciones = () => {
  const grupos = M.porSerie(D.col.expansiones);
  const dest = D.col.expansiones.filter(x => x.prioritaria);
  return `<div class="pila"><h1>Colecciones de cartas</h1><p class="sub">Expansiones internacionales en inglés, ordenadas por fecha. Las japonesas llegan con la investigación BRUNI-INC-002.</p>
  <div class="chips" role="group" aria-label="Qué mostrar"><button type="button" class="chip" data-vcol="destacadas" aria-pressed="${vistaCol === 'destacadas'}">★ Destacadas</button><button type="button" class="chip" data-vcol="todas" aria-pressed="${vistaCol === 'todas'}">Todas por época</button></div>
  ${vistaCol === 'destacadas' ? `<section class="era"><h2>Destacadas <small>${dest.length} colecciones</small></h2><div class="lista-exp">${dest.map(tarjetaExp).join('')}</div></section>` :
    grupos.map(g => `<section class="era"><h2>${esc(g.serie)} <small>${g.desde === g.hasta ? g.desde : g.desde + '–' + g.hasta} · ${g.lista.length} ${g.lista.length === 1 ? 'expansión' : 'expansiones'}</small></h2><div class="lista-exp">${g.lista.map(tarjetaExp).join('')}</div></section>`).join('')}</div>`;
};

const filtroAlbum = { modo: 'numerada', ver: 'todas' };
V.coleccion = async (arg) => {
  const e = D.expPorId[arg]; if (!e) return V.noEncontrado();
  anotar('coleccion-' + e.id, e.nombre);
  const cartas = await cartasDe(e.id);
  const especies = [...new Set(cartas.flatMap(c => c.dex))].sort((a, b) => a - b);
  const verif = e.verificacion.length ? `<ul class="verif">${e.verificacion.map(v => `<li><span class="etq ${v.coincide ? 'ok' : 'no'}">${v.coincide ? '✓ coincide' : '✗ no coincide'}</span> ${esc(v.campo)}: ${esc(v.fuente)}${v.informe != null ? ` (informe: ${esc(v.informe)})` : ''}</li>`).join('')}</ul>` : '<p class="peq sub">Sin segunda fuente todavía: dato de una sola fuente, pendiente de verificación cruzada.</p>';
  return `${migas()}<div class="pila">
  <header class="album-cab"><div class="pila"><div class="fila">${siglaExp(e)}<div><h1>${esc(e.nombre)}</h1><p class="sub">${esc(e.serie)} · ${fecha(e.fecha)}${e.codigo ? ' · código ' + esc(e.codigo) : ''}</p></div></div>
   <div class="cifras c4"><div class="cifra"><b>${e.base}</b><span>cartas base</span></div><div class="cifra"><b>${e.secretas}</b><span>cartas secretas</span></div><div class="cifra"><b>${e.total}</b><span>numeradas en total</span></div><div class="cifra"><b>${e.especies}</b><span>especies distintas</span></div></div>
   <details class="panel" ${adulto() ? 'open' : ''}><summary><b>Más datos de la colección</b></summary><div class="cifras" style="margin-top:12px"><div class="cifra"><b>${e.pokemon}</b><span>cartas de Pokémon</span></div><div class="cifra"><b>${e.entrenador}</b><span>de Entrenador</span></div><div class="cifra"><b>${e.energia}</b><span>de Energía</span></div><div class="cifra"><b>${e.holo ?? '—'}</b><span>${e.holo ? 'holográficas' : 'holográficas: sin dato'}</span></div></div>
    <p class="peq" style="margin-top:10px">Idiomas cargados: ${esc(e.idiomas.join(', '))}. Variantes de impresión, productos, cartas por sobre y cartas más buscadas: pendientes de la investigación BRUNI-INC-002.</p>
    <h3 style="margin-top:12px">Verificación</h3>${verif}<p class="peq sub">Fuente: Pokémon TCG Data, ${esc(e.fuente.archivo)} (sha256 ${esc(e.fuente.sha256)}), consultado el 3/12/2026.</p></details></div>
   <section class="panel pila" aria-labelledby="h-prog"><h2 id="h-prog">Mi álbum de ${esc(e.nombre)}</h2>
    <div class="chips" role="group" aria-label="Qué querés completar">${Object.entries(M.MODALIDADES).map(([k, m]) => `<button type="button" class="chip" data-modo="${k}" aria-pressed="${filtroAlbum.modo === k}">${esc(m.nombre)}</button>`).join('')}</div>
    <p class="peq sub" id="modo-texto"></p><div class="barra-prog" id="barra"><span></span></div><p id="prog-texto" aria-live="polite"><b></b></p>
    <p class="peq sub">Master Set: su alcance (variantes de cada carta) se definirá por expansión con datos verificados.</p></section></header>
  <section class="pila" aria-labelledby="h-album"><h2 id="h-album">Álbum</h2>
   <div class="chips" role="group" aria-label="Filtrar cartas">${[['todas', 'Todas'], ['tengo', 'Las que tengo'], ['faltan', 'Me faltan'], ['repetidas', 'Repetidas'], ['favoritas', 'Favoritas'], ['pendientes', 'Por identificar']].map(([k, t]) => `<button type="button" class="chip" data-ver="${k}" aria-pressed="${filtroAlbum.ver === k}">${t}</button>`).join('')}</div>
   <div class="grilla-cartas" id="album" data-set="${esc(e.id)}"></div></section>
  <section class="panel pila" aria-labelledby="h-esp"><h2 id="h-esp">Pokémon de esta colección (${especies.length})</h2><div class="fila">${especies.map(n => D.espPorN[n] ? `<a class="chip" href="#pokemon-${n}">${esc(D.espPorN[n].nombre)}</a>` : '').join('')}</div></section></div>`;
};
async function pintarAlbum() {
  const caja = $('#album'); if (!caja) return;
  const e = D.expPorId[caja.dataset.set]; const cartas = await cartasDe(e.id);
  const enAlcance = M.alcance(cartas, e, filtroAlbum.modo, estado.col);
  const p = M.progreso(enAlcance, estado.col);
  $('#modo-texto').textContent = M.MODALIDADES[filtroAlbum.modo].texto;
  $('#barra span').style.width = p.pct + '%';
  $('#barra').setAttribute('role', 'img'); $('#barra').setAttribute('aria-label', `Progreso ${M.porcentajeTexto(p.pct)}`);
  $('#prog-texto b').textContent = p.total ? `Tengo ${p.tengo} de ${p.total} · me faltan ${p.faltan} · ${M.porcentajeTexto(p.pct)}` : 'Todavía no marcaste favoritas en esta colección.';
  const f = filtroAlbum.ver;
  const vis = enAlcance.filter(c => { const r = estado.col[c.id] || {}; return f === 'todas' || (f === 'tengo' && r.c > 0) || (f === 'faltan' && !(r.c > 0)) || (f === 'repetidas' && r.c > 1) || (f === 'favoritas' && r.f) || (f === 'pendientes' && r.p); });
  caja.innerHTML = vis.length ? vis.map(c => { const r = estado.col[c.id] || {}; const t = r.c > 0;
    return `<div class="hueco ${t ? '' : 'falta'}"><a href="#carta-${esc(encodeURIComponent(c.id))}" aria-label="${esc(c.nombre)} ${esc(c.num)}${t ? ', la tengo' : ', me falta'}">${sellos(r)}${cartaImg(c)}</a><span class="num"><span>${esc(c.num)}</span>${c.sec ? '<span title="Secreta">★</span>' : ''}</span><button type="button" class="marcar" data-marcar="${esc(c.id)}" aria-pressed="${t}" aria-label="${t ? 'La tengo' : 'Marcar que tengo'} ${esc(c.nombre)} ${esc(c.num)}">${t ? '✓ La tengo' : '+ La tengo'}</button></div>`; }).join('') : '<p class="vacio">No hay cartas con este filtro.</p>';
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
  return `${migas()}<article class="carta-ficha"><div class="carta-grande">${cartaImg(c, true)}<p class="peq sub" style="margin-top:6px">Imagen de referencia: Pokémon TCG Data (images.pokemontcg.io). © The Pokémon Company. Si no se ve, falta conexión o el navegador la bloquea.</p></div>
  <div class="pila"><header class="pila"><p class="sub"><b>${esc(M.SUPERTIPO[c.sup] || '')}</b>${c.sub.length ? ' · ' + esc(c.sub.join(', ')) : ''}</p><h1>${esc(c.nombre)}</h1>
   <div class="fila"><a class="chip" href="#coleccion-${esc(e.id)}">${esc(e.nombre)} · ${e.fecha.slice(0, 4)}</a><span class="etq">N.º ${esc(c.num)} de ${e.base}${c.sec ? ' (secreta)' : ''}</span></div></header>
   <section class="panel pila" aria-labelledby="h-mia"><h2 id="h-mia">En mi colección</h2>
    <div class="contador"><button type="button" class="boton" data-copias="-1" aria-label="Quitar una copia">−</button><output id="copias" aria-live="polite">${reg.c || 0}</output><button type="button" class="boton ok" data-copias="1" aria-label="Sumar una copia">+</button><span class="sub" id="copias-txt">${reg.c > 1 ? 'copias (repetida)' : reg.c === 1 ? 'copia' : 'me falta'}</span></div>
    <div class="fila"><button type="button" class="boton" data-flag="f" aria-pressed="${!!reg.f}">♥ Favorita</button><button type="button" class="boton" data-flag="p" aria-pressed="${!!reg.p}">? Por identificar</button></div>
    <fieldset style="border:0;padding:0;margin:0"><legend class="peq"><b>Variantes que tengo</b> (las marcás vos)</legend><div class="fila">${VAR.map(v => `<button type="button" class="chip" data-var="${esc(v)}" aria-pressed="${(reg.v || []).includes(v)}">${esc(v)}</button>`).join('')}</div></fieldset></section>
   <section class="panel pila" aria-labelledby="h-datos"><h2 id="h-datos">Cómo es esta carta</h2><dl class="dl">
    <dt>Rareza</dt><dd>${esc(r.es)}${r.oficial && adulto() ? ` <span class="sub">(${esc(r.oficial)})</span>` : ''}<br><span class="peq sub">${esc(r.claseTexto)}</span></dd>
    ${c.ps ? `<dt>Puntos de salud</dt><dd>${esc(c.ps)} PS</dd>` : ''}${c.tipos.length ? `<dt>Tipo de energía</dt><dd>${coste(c.tipos)} ${esc(c.tipos.map(t => M.ENERGIAS[t] || t).join(', '))}</dd>` : ''}
    ${c.sup === 'P' ? `<dt>Debilidad</dt><dd>${dr(c.deb)}</dd><dt>Resistencia</dt><dd>${dr(c.res)}</dd><dt>Retirada</dt><dd>${c.ret ?? 0} ${c.ret === 1 ? 'energía' : 'energías'}</dd>` : ''}
    ${c.evo ? `<dt>Evoluciona de</dt><dd>${esc(c.evo)}</dd>` : ''}${c.artista ? `<dt>Ilustración</dt><dd>${esc(c.artista)}</dd>` : ''}</dl>
    ${c.sup === 'P' ? '<p class="nota">Debilidad y resistencia salen de <b>esta carta</b>, no del tipo del Pokémon en los videojuegos.</p>' : ''}
    ${c.habs.map(h => `<div class="ataque"><b>${esc(h.n)}</b><span class="peq sub">${esc(h.tipo || 'Habilidad')}</span>${adulto() ? `<p class="peq">${esc(h.t)}</p>` : ''}</div>`).join('')}
    ${c.ataques.map(a => `<div class="ataque"><div class="fila">${coste(a.coste)}<b>${esc(a.n)}</b><b>${esc(a.d)}</b></div>${adulto() && a.t ? `<p class="peq">${esc(a.t)}</p>` : ''}</div>`).join('')}
    ${(c.ataques.length || c.habs.length) && adulto() ? '<p class="peq sub">Textos de la carta en inglés, como en la fuente.</p>' : ''}</section>
   ${c.dex.length ? `<section class="panel pila" aria-labelledby="h-poke"><h2 id="h-poke">El Pokémon de esta carta</h2><div class="pila">${c.dex.map(n => D.espPorN[n]).filter(Boolean).map(x => `<a class="esp" href="#pokemon-${x.n}">${fotoEspecie(x)}<div><span class="num">N.º ${n3(x.n)} · Generación ${ROMANO[x.gen]}</span><span class="nm">${esc(x.nombre)}</span><span class="peq sub">Ver su ficha y todas sus cartas</span></div></a>`).join('')}</div></section>` : ''}
   <section class="panel"><h2>¿Qué tan fácil es que salga?</h2><p class="sub" style="margin-top:6px">Las probabilidades llegan en la Fase 4, solo con datos verificados y separando datos oficiales de estimaciones.</p></section>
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
  return `<div class="pila"><h1>Mi álbum</h1>
  <div class="cifras c4"><div class="cifra"><b>${miles(tengo.length)}</b><span>cartas distintas</span></div><div class="cifra"><b>${miles(tengo.reduce((a, id) => a + estado.col[id].c, 0))}</b><span>copias en total</span></div><div class="cifra"><b>${rep}</b><span>repetidas</span></div><div class="cifra"><b>${fav}</b><span>favoritas</span></div></div>
  ${sets.length ? `<section class="era"><h2>Mis colecciones</h2><div class="lista-exp">${sets.map(tarjetaExp).join('')}</div></section>` :
    `<section class="panel pila" style="text-align:center;justify-items:center">${icono('lupi', 'style="width:96px;height:96px"')}<h2>Tu álbum está vacío</h2><p>Entrá a una colección y tocá <b>+ La tengo</b> en cada carta que tengas.</p><a class="boton pri" href="#colecciones">Elegir una colección</a></section>`}
  <p class="peq sub">Tu álbum se guarda solo en este dispositivo. Podés hacer una copia en Más → Copia de seguridad.</p></div>`;
};

V.mas = () => {
  const g = D.pokedex.generaciones;
  const informe = [151, 100, 135, 107, 156, 72, 88, 96, 120];
  const sw = puedeInstalar();
  return `<div class="pila"><h1>Más</h1><div class="dos">
  <section class="panel pila" aria-labelledby="h-aj"><h2 id="h-aj">Ajustes</h2><form class="form-aj" id="ajustes">
   <div><label for="aj-apodo">Apodo</label><br><input type="text" id="aj-apodo" maxlength="20" value="${esc(estado.aj.apodo)}" autocomplete="off"></div>
   <div><label for="aj-modo">Modo</label><br><select id="aj-modo"><option value="nino" ${estado.aj.modo === 'nino' ? 'selected' : ''}>Infantil (simple)</option><option value="adulto" ${adulto() ? 'selected' : ''}>Avanzado (para adultos)</option></select></div>
   <div><label for="aj-tema">Colores</label><br><select id="aj-tema"><option value="auto">Como el dispositivo</option><option value="light" ${estado.aj.tema === 'light' ? 'selected' : ''}>Claro</option><option value="dark" ${estado.aj.tema === 'dark' ? 'selected' : ''}>Oscuro</option></select></div>
   <div><label for="aj-texto">Tamaño de letra</label><br><select id="aj-texto"><option value="normal">Normal</option><option value="grande" ${estado.aj.texto === 'grande' ? 'selected' : ''}>Grande</option></select></div>
   <label class="cambio"><input type="checkbox" id="aj-voz" ${estado.aj.voz ? 'checked' : ''}> Leer en voz alta con el botón Escuchar</label></form></section>
  <section class="panel pila" aria-labelledby="h-off"><h2 id="h-off">Instalar y usar sin conexión</h2>
   ${sw ? `<p>Esta web se puede instalar como app. En iPhone: Compartir → <b>Agregar a inicio</b>. En Android, Windows y Mac: menú del navegador → <b>Instalar app</b>.</p><p class="sub peq">La Pokédex y las colecciones ya quedan guardadas. Las cartas de cada colección se guardan al abrirla.</p><button type="button" class="boton pri" data-accion="offline">Guardar todas las colecciones (14 MB)</button><p class="peq" id="off-txt" aria-live="polite"></p><button type="button" class="boton" data-accion="offline-img">Guardar imágenes de mis colecciones</button><p class="peq" id="off-img" aria-live="polite"></p>` :
    '<p>Esta vista previa funciona con conexión. La versión instalable (con todo guardado para usar sin internet) está lista y se activa cuando la web se publique en un sitio propio.</p>'}</section>
  <section class="panel pila" aria-labelledby="h-copia"><h2 id="h-copia">Copia de seguridad</h2><p class="peq">${sw ? 'Guardá tu álbum en un archivo para pasarlo a otro dispositivo.' : 'En la versión instalable podés descargar tu álbum en un archivo. Acá podés cargar una copia.'}</p>
   <div class="fila">${sw ? '<button type="button" class="boton" data-accion="exportar">Descargar copia</button>' : ''}<label class="boton" for="importar">Cargar copia</label><input type="file" id="importar" accept="application/json" class="oculto"></div><p class="peq" id="copia-txt" aria-live="polite"></p>
   <button type="button" class="boton" data-accion="borrar">Borrar mi álbum</button><div id="confirmar" hidden class="nota"><p>¿Seguro? Se borran todas las cartas marcadas.</p><div class="fila" style="margin-top:8px"><button type="button" class="boton" data-accion="borrar-si">Sí, borrar</button><button type="button" class="boton" data-accion="borrar-no">No</button></div></div></section>
  <section class="panel pila" aria-labelledby="h-ver"><h2 id="h-ver">Datos verificados del informe BRUNI-INC-001</h2><div class="tabla" tabindex="0" role="region" aria-label="Tabla de generaciones"><table><caption class="oculto">Generaciones: informe frente a PokéAPI</caption><thead><tr><th>Gen.</th><th>Región</th><th>Informe</th><th>PokéAPI</th><th></th></tr></thead><tbody>${g.map((x, i) => `<tr><td>${ROMANO[x.gen]}</td><td>${esc(x.region)}</td><td class="n">${informe[i]}</td><td class="n">${x.especies}</td><td>${informe[i] === x.especies ? '<span class="etq ok">✓</span>' : '<span class="etq no">✗</span>'}</td></tr>`).join('')}<tr><td colspan="2"><b>Total</b></td><td class="n"><b>1025</b></td><td class="n"><b>${g.reduce((a, x) => a + x.especies, 0)}</b></td><td></td></tr></tbody></table></div>
   <p class="peq sub">Las 12 colecciones del informe con cantidades coinciden con la fuente; las 9 destacadas también se cruzaron con TCGdex (cartas base y fecha). Detalle en cada colección.</p></section>
  <section class="panel pila" aria-labelledby="h-fu"><h2 id="h-fu">Fuentes y procedencia</h2><ul class="peq">
   <li><b>Pokédex:</b> ${esc(D.pokedex.fuente.nombre)}, commit ${esc(D.pokedex.fuente.commit.slice(0, 10))}, consultado el 3/12/2026.</li>
   ${D.col.fuentes.map(f => `<li><b>${esc(f.nombre)}:</b> ${esc(f.nota)}</li>`).join('')}
   <li><b>Imágenes de Pokémon:</b> ilustraciones oficiales servidas por el repositorio PokeAPI/sprites. <b>Imágenes de cartas y logos:</b> images.pokemontcg.io. Se muestran como referencia para uso personal y familiar; no se copian ni se redistribuyen. © Nintendo, Creatures, GAME FREAK y The Pokémon Company.</li></ul></section>
  <section class="panel pila"><h2>Acerca de</h2><p>BRUNI Pokémon v${VERSION} · Fase 1 de BRUNI-INC-001: Pokédex, colecciones, álbum y navegación entre Pokémon y cartas. Proyecto personal y familiar, sin publicidad ni compras.</p></section>
  </div></div>`;
};
const PRONTO = {
  escaner: { t: 'El escáner de cartas está en construcción', p: 'Muy pronto vas a poder sacarle una foto a tu carta y BRUNI te va a decir cuál es y la va a guardar en tu álbum.', a: '#colecciones', b: 'Mientras tanto, marcá tus cartas a mano' },
  academia: { t: 'La Academia y la Partida guiada están en construcción', p: 'Muy pronto vas a aprender a jugar con las cartas paso a paso, con ayuda de Lupi.', a: '#pokedex', b: 'Mientras tanto, explorá la Pokédex' }
};
/* ---------- Escáner: foto → lector de texto local → identificación en el catálogo ---------- */
V.escanear = () => `<div class="pila"><h1>Escanear una carta</h1>
  <section class="panel pila esc-guia"><div class="fila" style="flex-wrap:nowrap;align-items:flex-start">${icono('lupi', 'style="width:72px;height:72px;flex:none"')}<div class="pila" style="gap:6px"><p><b>Poné la carta sobre una mesa, con buena luz, y sacale una foto de frente.</b></p><p class="peq sub">Que se vean el nombre arriba y el número abajo (por ejemplo 58/102). Sin flash, para que no brille.</p></div></div>
   <div class="fila"><label class="boton pri" for="foto-camara">${icono('i-cam')}Sacar foto</label><input type="file" id="foto-camara" accept="image/*" capture="environment" class="oculto"><label class="boton" for="foto-galeria">Elegir de mis fotos</label><input type="file" id="foto-galeria" accept="image/*" class="oculto"></div></section>
  <section class="pila" id="esc-estado" aria-live="polite"></section>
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
async function escanearFoto(file) {
  const caja = $('#esc-estado'); if (!caja) return;
  const msg = (t, extra = '') => { caja.innerHTML = `<div class="panel pila"><p><b>${esc(t)}</b></p>${extra}</div>`; };
  let foto;
  try { const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); foto = lienzo(bmp, bmp.width, bmp.height, 1600); }
  catch (e) { msg('No pude abrir esa foto. Probá con otra.'); return; }
  try {
    if (!Escaner.listo) { msg('Preparando el lector de cartas…'); Escaner.listo = cargarScript('escaner/escaner.js'); }
    await Escaner.listo;
    const chica = lienzo(foto, foto.width, foto.height, 800); const d = chica.getContext('2d').getImageData(0, 0, chica.width, chica.height);
    const q = window.BruniEscaner.assessQuality({ data: d.data, width: d.width, height: d.height }, Math.max(foto.width, foto.height));
    const consejo = q.verdict === 'repetir' ? `<p class="nota">${esc((q.checks.find(c => c.level === 'bad') || {}).tip || 'La foto salió difícil de leer. Si no la encuentro, probá con más luz.')}</p>` : '';
    msg('Leyendo la carta…', `<div class="barra-prog"><span id="esc-barra" style="width:2%"></span></div>${consejo}`);
    const ocr = await window.BruniEscaner.readCard(foto, p => { const b = $('#esc-barra'); if (b) b.style.width = Math.max(2, Math.round(p * 100)) + '%'; });
    msg('Buscando la carta en las colecciones…', `<div class="barra-prog"><span id="esc-barra" style="width:2%"></span></div><p class="peq sub" id="esc-paso"></p>`);
    const cat = await catalogoCompleto((n, t) => { const b = $('#esc-barra'); if (b) b.style.width = Math.round(n / t * 100) + '%'; const x = $('#esc-paso'); if (x) x.textContent = `${n} de ${t} colecciones`; });
    const r = window.BruniEscaner.identificarLocal(ocr.text, cat, D.col.expansiones);
    mostrarCandidatas(r);
  } catch (e) { console.error(e); Escaner.listo = null; msg('No pude leer la carta. Revisá la conexión la primera vez y volvé a intentar.'); }
}
function mostrarCandidatas(r) {
  const caja = $('#esc-estado'); if (!caja) return;
  const titulo = { alta: '¡La encontré!', media: 'Creo que es una de estas', baja: 'No estoy muy seguro. ¿Es alguna de estas?', 'sin-resultado': 'No pude reconocer la carta' }[r.confianza];
  const cands = r.candidatas.slice(0, r.confianza === 'alta' ? 1 : 3);
  caja.innerHTML = `<h2 tabindex="-1" id="esc-titulo">${esc(titulo)}</h2>${cands.length ? `<div class="esc-cands">${cands.map(c => { const e = D.expPorId[c.carta.set]; const full = (D.cartas[c.carta.set] || []).find(x => x.id === c.carta.id) || c.carta;
    return `<article class="panel pila esc-cand">${cartaImg(Object.assign({ sup: 'P', tipos: [] }, full))}<div><b class="disp" style="font-size:20px">${esc(c.carta.nombre)}</b><p class="sub">${esc(e ? e.nombre : c.carta.set)} · N.º ${esc(c.carta.num)}</p></div><button type="button" class="boton ok" data-sumar="${esc(c.carta.id)}">¡Es esta! Sumar a mi álbum</button><a class="boton" href="#carta-${esc(encodeURIComponent(c.carta.id))}">Ver la carta</a></article>`; }).join('')}</div>` : '<p>Probá con más luz, sin reflejos y con la carta derecha. También podés buscarla a mano en Colecciones.</p>'}
   <div class="fila"><label class="boton" for="foto-camara">Probar con otra foto</label><a class="boton" href="#colecciones">Buscarla a mano</a></div>`;
  $('#esc-titulo').focus();
}
V.pronto = (arg) => { const x = PRONTO[arg]; if (!x) return V.noEncontrado();
  return `<div class="panel pila" style="text-align:center;justify-items:center">${icono('lupi', 'style="width:110px;height:110px"')}<h1>${esc(x.t)}</h1><p style="max-width:34em">${esc(x.p)}</p><div class="fila" style="justify-content:center"><a class="boton pri" href="${x.a}">${esc(x.b)}</a><a class="boton" href="#inicio">Volver al inicio</a></div></div>`; };
V.noEncontrado = () => `<div class="panel pila" style="text-align:center;justify-items:center">${icono('lupi', 'style="width:96px;height:96px"')}<h1>No encontramos esa página</h1><a class="boton pri" href="#inicio">Ir al inicio</a></div>`;

/* ---------- Enrutador ---------- */
const NAV = { escanear: 'inicio', pronto: 'inicio', inicio: 'inicio', pokedex: 'pokedex', pokemon: 'pokedex', colecciones: 'colecciones', coleccion: 'colecciones', carta: 'colecciones', album: 'album', mas: 'mas' };
const TITULO = { inicio: 'Inicio', pokedex: 'Pokédex', colecciones: 'Colecciones', album: 'Mi álbum', mas: 'Más' };
async function ruta() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio';
  const i = h.indexOf('-'); const vista = i < 0 ? h : h.slice(0, i); const arg = i < 0 ? '' : h.slice(i + 1);
  const f = V[vista] || V.noEncontrado;
  if (!['pokemon', 'coleccion', 'carta'].includes(vista)) estado.camino = [];
  document.querySelectorAll('.nav a').forEach(a => a.toggleAttribute('aria-current', false) || a.removeAttribute('aria-current'));
  const act = document.querySelector(`.nav a[href="#${NAV[vista] || 'inicio'}"]`); if (act) act.setAttribute('aria-current', 'page');
  const main = $('#main');
  try { main.innerHTML = await f(arg); } catch (err) { console.error(err); main.innerHTML = `<div class="panel pila"><h1>Algo no cargó</h1><p>Revisá la conexión y volvé a intentar.</p><button class="boton pri" type="button" data-accion="recargar">Reintentar</button></div>`; }
  const h1 = main.querySelector('h1');
  document.title = (h1 ? h1.textContent + ' · ' : '') + 'BRUNI Pokémon';
  if (vista === 'pokedex') pintarPokedex();
  if (vista === 'coleccion') await pintarAlbum();
  window.scrollTo(0, 0);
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
  if (d.gen) { filtro.gen = +d.gen; filtro.mostrar = 60; document.querySelectorAll('[data-gen]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarPokedex(); return; }
  if (d.tipo) { filtro.tipo = +d.tipo; filtro.mostrar = 60; document.querySelectorAll('[data-tipo]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarPokedex(); return; }
  if (b.id === 'ver-mas') { filtro.mostrar += 90; pintarPokedex(); return; }
  if (d.vcol) { vistaCol = d.vcol; ruta(); return; }
  if (d.modo) { filtroAlbum.modo = d.modo; document.querySelectorAll('[data-modo]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarAlbum(); return; }
  if (d.ver) { filtroAlbum.ver = d.ver; document.querySelectorAll('[data-ver]').forEach(x => x.setAttribute('aria-pressed', x === b)); pintarAlbum(); return; }
  if (d.sumar) { const r = registro(d.sumar); r.c = (r.c || 0) + 1; guardar(); aviso('¡Carta sumada a tu álbum!'); location.hash = 'carta-' + encodeURIComponent(d.sumar); return; }
  if (d.marcar) { const r = registro(d.marcar); r.c = r.c > 0 ? 0 : 1; limpiar(d.marcar); guardar(); aviso(r.c ? '¡Carta agregada a tu álbum!' : 'Carta quitada del álbum'); await pintarAlbum(); const nb = document.querySelector(`[data-marcar="${CSS.escape(d.marcar)}"]`); if (nb) nb.focus(); return; }
  const id = (location.hash.match(/^#carta-(.+)$/) || [])[1];
  if (d.copias && id) { const r = registro(decodeURIComponent(id)); r.c = Math.max(0, (r.c || 0) + +d.copias); $('#copias').textContent = r.c; $('#copias-txt').textContent = r.c > 1 ? 'copias (repetida)' : r.c === 1 ? 'copia' : 'me falta'; limpiar(decodeURIComponent(id)); guardar(); return; }
  if (d.flag && id) { const r = registro(decodeURIComponent(id)); r[d.flag] = !r[d.flag]; b.setAttribute('aria-pressed', r[d.flag]); limpiar(decodeURIComponent(id)); guardar(); return; }
  if (d.var && id) { const r = registro(decodeURIComponent(id)); r.v = r.v || []; r.v = r.v.includes(d.var) ? r.v.filter(x => x !== d.var) : r.v.concat(d.var); b.setAttribute('aria-pressed', r.v.includes(d.var)); limpiar(decodeURIComponent(id)); guardar(); return; }
  switch (d.accion) {
    case 'volver': history.back(); break;
    case 'hablar': hablar(d.texto); break;
    case 'ir-cartas': $('#cartas').scrollIntoView({ behavior: 'smooth' }); $('#h-cartas').setAttribute('tabindex', '-1'); $('#h-cartas').focus({ preventScroll: true }); break;
    case 'recargar': location.reload(); break;
    case 'exportar': {
      const blob = new Blob([JSON.stringify({ app: 'bruni-pokemon', version: VERSION, fecha: new Date().toISOString(), col: estado.col }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bruni-album.json'; document.body.append(a); a.click(); a.remove();
      $('#copia-txt').textContent = 'Copia preparada: bruni-album.json'; break; }
    case 'borrar': $('#confirmar').hidden = false; break;
    case 'borrar-no': $('#confirmar').hidden = true; break;
    case 'borrar-si': estado.col = {}; guardar(); $('#confirmar').hidden = true; aviso('Álbum borrado'); break;
    case 'offline': await guardarTodo(); break;
    case 'offline-img': await guardarImagenes(); break;
  }
});
document.querySelector('.saltar').addEventListener('click', ev => { ev.preventDefault(); $('#main').focus(); });
document.addEventListener('input', ev => {
  if (ev.target.id === 'buscar') { filtro.texto = ev.target.value; filtro.mostrar = 60; pintarPokedex(); }
});
document.addEventListener('change', async ev => {
  const t = ev.target;
  if ((t.id === 'foto-camara' || t.id === 'foto-galeria') && t.files[0]) { escanearFoto(t.files[0]); t.value = ''; return; }
  if (t.id === 'aj-apodo') estado.aj.apodo = t.value.replace(/[<>]/g, '').trim().slice(0, 20);
  if (t.id === 'aj-modo') estado.aj.modo = t.value;
  if (t.id === 'aj-tema') estado.aj.tema = t.value;
  if (t.id === 'aj-texto') estado.aj.texto = t.value;
  if (t.id === 'aj-voz') estado.aj.voz = t.checked;
  if (t.id && t.id.startsWith('aj-')) { guardar(); aplicarAjustes(); aviso('Ajuste guardado'); }
  if (t.id === 'importar' && t.files[0]) {
    try { const d = JSON.parse(await t.files[0].text()); if (d.app !== 'bruni-pokemon' || typeof d.col !== 'object') throw 0;
      const limpio = {}; for (const [k, v] of Object.entries(d.col)) if (/^[\w.-]+-[\w.-]+$/.test(k) && v && typeof v === 'object') limpio[k] = { c: Math.max(0, Math.min(999, +v.c || 0)), f: !!v.f, p: !!v.p, v: Array.isArray(v.v) ? v.v.filter(x => typeof x === 'string').slice(0, 6) : [] };
      estado.col = limpio; guardar(); $('#copia-txt').textContent = `Copia cargada: ${Object.keys(limpio).length} cartas.`;
    } catch (e) { $('#copia-txt').textContent = 'Ese archivo no es una copia de BRUNI.'; }
  }
});
document.addEventListener('submit', ev => ev.preventDefault());

async function guardarTodo() {
  const t = $('#off-txt'); const ids = D.col.expansiones.map(e => e.id); let n = 0;
  try { const cache = await caches.open('bruni-datos-v1');
    for (const id of ids) { const url = 'datos/cartas/' + encodeURIComponent(id) + '.json'; if (!(await cache.match(url))) await cache.add(url); n++; t.textContent = `Guardadas ${n} de ${ids.length} colecciones`; }
    t.textContent = `Listo: ${ids.length} colecciones guardadas para usar sin conexión.`;
  } catch (e) { t.textContent = `Se guardaron ${n} de ${ids.length}. Revisá la conexión y volvé a tocar el botón.`; }
}
async function guardarImagenes() {
  const t = $('#off-img'); const sets = [...new Set(Object.keys(estado.col).map(id => id.slice(0, id.lastIndexOf('-'))))].filter(s => D.expPorId[s]);
  if (!sets.length) { t.textContent = 'Primero marcá cartas en alguna colección.'; return; }
  let n = 0, total = 0;
  try { const cache = await caches.open('bruni-imagenes-v1');
    for (const s of sets) { const cs = await cartasDe(s); total += cs.length;
      for (const c of cs) { if (c.img && !(await cache.match(c.img))) { try { await cache.put(c.img, await fetch(c.img, { mode: 'no-cors' })); } catch (e) {} } n++; if (n % 10 === 0) t.textContent = `Imágenes: ${n} de ${total}`; } }
    t.textContent = `Listo: imágenes de ${sets.length} ${sets.length === 1 ? 'colección' : 'colecciones'} guardadas.`;
  } catch (e) { t.textContent = 'No se pudieron guardar las imágenes.'; }
}

// La versión instalable corre como página principal; la vista previa corre dentro de un marco y no admite service worker.
function puedeInstalar() { let arriba = false; try { arriba = window.top === window; } catch (e) {} return 'serviceWorker' in navigator && location.protocol.startsWith('http') && arriba; }
async function iniciar() {
  document.documentElement.lang = 'es';
  aplicarAjustes();
  try { await cargar(); } catch (e) { $('#main').innerHTML = `<div class="cargando"><h1>No se pudieron cargar los datos</h1><p>Revisá la conexión.</p><button class="boton pri" type="button" data-accion="recargar">Reintentar</button></div>`; return; }
  window.addEventListener('hashchange', ruta);
  await ruta();
  document.body.dataset.listo = '1';
  if (puedeInstalar()) navigator.serviceWorker.register('sw.js').catch(() => {});
}
iniciar();
}
