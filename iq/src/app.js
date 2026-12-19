/* IQ Bruno Pokémon · Interfaz (vistas, navegación, accesibilidad). Depende de IQMotor, IQ_DATOS e IQ_TEXTOS. */
{
document.documentElement.lang = 'es';
const M = window.IQMotor, D = window.IQ_DATOS, T = window.IQ_TEXTOS.es;
const BANCO = D.preguntas;
const $ = (s, r) => (r || document).querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('es-AR');
const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

/* ---------- iconos propios (trazos simples, sin arte de terceros) ---------- */
const P = {
  inicio: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  jugar: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
  aprender: '<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5C4.7 19 4 18.3 4 17.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5-.7 1.5-1.5z"/>',
  enciclopedia: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  colecciones: '<rect x="3" y="6" width="11" height="15" rx="2"/><path d="M8 3h9a2 2 0 0 1 2 2v12"/>',
  desafios: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  medallas: '<path d="M8 3l4 6 4-6"/><circle cx="12" cy="15" r="6"/><path d="M12 12.5v5"/>',
  progreso: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V8M17 16V5"/>',
  amigos: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M15.5 14.2c3 .1 5.5 2.4 5.5 5.8"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  rayo: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  evol: '<circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="12" r="4"/><path d="M9.5 12h3"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mapa: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  capas: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  bombilla: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  ficha: '<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="3.5"/><path d="M8 17h8"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  mal: '<path d="M6 6l12 12M18 6L6 18"/>',
  voz: '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  estrella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>',
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  vf: '<path d="M4 12.5l3 3 5-6"/><path d="M14 9l6 6M20 9l-6 6"/>',
  libro: '<path d="M6 3h11a2 2 0 0 1 2 2v14H7.5A2.5 2.5 0 0 0 5 21.5V4a1 1 0 0 1 1-1z"/><path d="M5 19.5A2.5 2.5 0 0 1 7.5 17H19"/><path d="M9 7h6M9 10.5h4"/>',
  ruleta: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><circle cx="12" cy="12" r="2.2"/>',
  racha: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.6 2.3 3C11 9 11.2 5.8 12 3z"/>',
  ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/>',
  ayuda: '<path d="M9.2 9a3 3 0 1 1 4.3 2.7c-.9.4-1.5 1.2-1.5 2.2v.6"/><circle cx="12" cy="18" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9.5"/>'
};
const ico = (n, extra) => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"' + (extra || '') + '>' + (P[n] || P.estrella) + '</svg>';
const CAT = {
  'Conocé los Pokémon': ['ficha', 'amarillo'], 'Tipos y habilidades': ['rayo', 'celeste'], 'Evoluciones': ['evol', 'verde'],
  'Generaciones': ['reloj', 'rojo'], 'Regiones': ['mapa', 'verde'], 'Datos curiosos Pokémon': ['bombilla', 'amarillo'], 'Historia Pokémon': ['libro', 'celeste'],
  'Años de lanzamiento': ['calendario', 'celeste'], 'Colecciones de cartas': ['colecciones', 'rojo'], 'Expansiones': ['capas', 'verde']
};
const catIco = c => (CAT[c] || ['estrella'])[0];
/* Bruni (la lupa mascota) con el icono del tema en una insignia; se mueve solo con las animaciones activadas. */
const bruni = icono => '<div class="ilus bruni" data-humor="espera"><span class="bruni-fotos" aria-hidden="true">' + ['piensa', 'festeja', 'guino'].map((x, i) => '<img class="bruni-foto f' + i + '" src="../ilus/bruni-' + x + '.webp" alt="" width="160" height="160" decoding="async" onerror="this.closest(\'.bruni\').classList.add(\'sin-foto\')">').join('') + '</span>' +
  '<svg class="bruni-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
  '<defs><radialGradient id="bl" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#E9F8FF"/><stop offset="1" stop-color="#9FD8F5"/></radialGradient>' +
  '<linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA36E"/><stop offset="1" stop-color="#E8602A"/></linearGradient></defs>' +
  '<ellipse class="bruni-sombra" cx="56" cy="112" rx="30" ry="5" fill="#1E2A44" opacity=".15"/>' +
  '<g class="bruni-cuerpo"><rect x="74" y="74" width="16" height="38" rx="8" transform="rotate(-40 82 93)" fill="url(#bm)" stroke="#1E2A44" stroke-width="4"/>' +
  '<circle cx="52" cy="50" r="40" fill="#BDEBFF" stroke="#1E2A44" stroke-width="5"/><circle cx="52" cy="50" r="31" fill="url(#bl)"/>' +
  '<path class="bruni-brillo" d="M30 34 a26 26 0 0 1 18 -12" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<g class="bruni-ojos"><circle cx="41" cy="50" r="6" fill="#1E2A44"/><circle cx="63" cy="50" r="6" fill="#1E2A44"/><circle cx="43" cy="48" r="2" fill="#fff"/><circle cx="65" cy="48" r="2" fill="#fff"/></g>' +
  '<path class="bruni-feliz" d="M35 51 q6 -7 12 0 M57 51 q6 -7 12 0" stroke="#1E2A44" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<circle cx="33" cy="60" r="5" fill="#FF9DB0"/><circle cx="71" cy="60" r="5" fill="#FF9DB0"/><path d="M44 62 q8 8 16 0" stroke="#1E2A44" stroke-width="4" fill="none" stroke-linecap="round"/></g></svg>' +
  '<span class="bruni-tema">' + ico(icono) + '</span></div>';
/* Texto largo en pantallas anchas y corto en celulares chicos (se lee el visible). */
const dosTextos = (largo, corto) => '<span class="t-largo">' + esc(largo) + '</span><span class="t-corto">' + esc(corto) + '</span>';
const humorBruni = ok => { const b = document.querySelector('.ilus.bruni'); if (b) b.dataset.humor = ok ? 'feliz' : 'piensa'; };
const catTinta = c => 'tinta-' + (CAT[c] || [0, 'amarillo'])[1];
const CATEGORIAS = Object.keys(CAT).filter(c => BANCO.some(q => q.categoria === c));
const DIF = { facil: 'Fácil', intermedio: 'Intermedio', avanzado: 'Avanzado' };

/* Mascota: Bruni, el asistente de toda la app BRUNI (dibujo propio, sin arte de terceros). */
const BRU = '<svg class="bru" viewBox="0 0 120 120" role="img" aria-label="' + esc(T.bru) + '"><rect x="74" y="78" width="16" height="40" rx="8" transform="rotate(-40 82 98)" fill="#FF7A3D" stroke="#1E2A44" stroke-width="4"/>' +
  '<circle cx="52" cy="52" r="40" fill="#BDEBFF" stroke="#1E2A44" stroke-width="5"/><circle cx="52" cy="52" r="31" fill="#E9F8FF"/><path d="M30 36 a26 26 0 0 1 18 -12" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>' +
  '<circle cx="41" cy="52" r="6" fill="#1E2A44"/><circle cx="63" cy="52" r="6" fill="#1E2A44"/><circle cx="43" cy="50" r="2" fill="#fff"/><circle cx="65" cy="50" r="2" fill="#fff"/>' +
  '<circle cx="33" cy="62" r="5" fill="#FF9DB0"/><circle cx="71" cy="62" r="5" fill="#FF9DB0"/><path d="M44 64 q8 8 16 0" stroke="#1E2A44" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';

const medallaSVG = (i, ganada) => {
  const cols = ['#FFE28A', '#B8DDF5', '#C8E8BC', '#F6B4B4'];
  const c = ganada ? cols[i % 4] : '#D9D3C7';
  return '<svg viewBox="0 0 72 72" aria-hidden="true"><path d="M24 4h10l6 22H30zM48 4H38l-6 22h10z" fill="' + (ganada ? '#F6B4B4' : '#C9C2B4') + '" stroke="#344054" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="36" cy="44" r="22" fill="' + c + '" stroke="#344054" stroke-width="3"/><circle cx="36" cy="44" r="14" fill="none" stroke="#344054" stroke-width="2" stroke-dasharray="3 4"/>' +
    (ganada ? '<path d="M36 34l3.3 6.7 7.4 1.1-5.4 5.2 1.3 7.3L36 50.8l-6.6 3.5 1.3-7.3-5.4-5.2 7.4-1.1z" fill="#fff" stroke="#344054" stroke-width="2.5" stroke-linejoin="round"/>'
      : '<rect x="29" y="42" width="14" height="11" rx="2" fill="none" stroke="#344054" stroke-width="2.5"/><path d="M31.5 42v-3a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="#344054" stroke-width="2.5"/>') + '</svg>';
};

/* ---------- almacenamiento local (adaptador; reemplazable por IndexedDB) ---------- */
const CLAVE = 'iqbruno.estado.v1';
const Almacen = {
  ok: true,
  leer() { try { const t = localStorage.getItem(CLAVE); return t ? JSON.parse(t) : null; } catch (e) { this.ok = false; return null; } },
  guardar(e) { try { localStorage.setItem(CLAVE, JSON.stringify(e)); this.ok = true; } catch (err) { this.ok = false; } },
  borrar() { try { localStorage.removeItem(CLAVE); } catch (e) { } }
};
let E = M.normalizar(Almacen.leer());
const guardar = () => Almacen.guardar(E);
let partida = null;      // {preguntas, i, respuestas:[{id, elegida, correcta, xp}], xp, origen, delDia, racha, ayudas, ruleta}
let filtroEnc = { q: '', tipo: '', gen: '', fav: false };

/* ---------- preferencias visuales ---------- */
function aplicarConfig() {
  const r = document.documentElement, c = E.config;
  if (c.tema === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', c.tema);
  r.setAttribute('data-texto', c.texto);
  r.setAttribute('data-anim', c.animaciones ? 'si' : 'no');
  document.body.classList.toggle('anim', !!c.animaciones);
}
const vozDisponible = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
function hablar(texto) {
  if (!vozDisponible()) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-ES'; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) { }
}
let audio = null;
function sonar(ok) {
  if (!E.config.sonidos) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'sine'; o.frequency.value = ok ? 660 : 330;
    g.gain.setValueAtTime(0.0001, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.12, audio.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.25);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.26);
  } catch (e) { }
}
function avisar(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
}
function confirmar(titulo, texto, si, accion) {
  const v = document.createElement('div'); v.className = 'velo';
  v.innerHTML = '<div class="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-d"><h2 id="dlg-t">' + esc(titulo) + '</h2><p id="dlg-d">' + esc(texto) +
    '</p><div class="fila"><button class="btn sec" data-r="no">' + esc(T.cancelar) + '</button><button class="btn" data-r="si">' + esc(si) + '</button></div></div>';
  const previo = document.activeElement;
  const cerrar = () => { v.remove(); document.removeEventListener('keydown', tecla); previo && previo.focus && previo.focus(); };
  const tecla = ev => {
    if (ev.key === 'Escape') cerrar();
    if (ev.key === 'Tab') { const b = v.querySelectorAll('button'); if (ev.shiftKey && document.activeElement === b[0]) { ev.preventDefault(); b[1].focus(); } else if (!ev.shiftKey && document.activeElement === b[1]) { ev.preventDefault(); b[0].focus(); } }
  };
  v.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { cerrar(); if (b.dataset.r === 'si') accion(); } else if (ev.target === v) cerrar(); });
  document.addEventListener('keydown', tecla);
  document.body.appendChild(v); v.querySelector('[data-r=no]').focus();
}

/* ---------- cabecera y navegación ---------- */
const TABS = [['inicio', 'inicio', T.nav.inicio], ['jugar', 'jugar', T.nav.jugar], ['aprender', 'aprender', T.nav.aprender], ['medallas', 'medallas', T.nav.medallas], ['progreso', 'progreso', T.nav.progreso]];
function pintarMarco(vista) {
  const nv = M.nivelDe(E.xp);
  $('#chip').innerHTML = ico('estrella') + '<span><span class="ancho">' + esc(nv.actual.nombre) + ' · </span>' + num(E.xp) + ' XP</span>';
  $('#chip').setAttribute('aria-label', T.verProgreso + ': ' + nv.actual.nombre + ', ' + E.xp + ' XP');
  const base = { partida: 'jugar', resultado: 'jugar', ruleta: 'jugar', enciclopedia: 'aprender', colecciones: 'aprender', ajustes: '', diploma: 'medallas', test: 'progreso', camino: 'aprender', etapa: 'aprender', desafios: 'jugar', amigos: 'jugar', duelo: 'jugar' }[vista];
  const act = base === undefined ? vista : base;
  $('#tabs').innerHTML = TABS.map(t => '<a href="#' + t[0] + '"' + (t[0] === act ? ' aria-current="page"' : '') + '>' + ico(t[1]) + '<span>' + esc(t[2]) + '</span></a>').join('');
}

/* ---------- vistas ---------- */
const V = {};
const vista = (id, html, titulo) => { document.title = (titulo ? titulo + ' · ' : '') + 'IQ Bruno Pokémon'; $('#main').innerHTML = html + pie(); const antes = document.body.classList.contains('jugando'), ahora = !!document.querySelector('#main .juego'); document.body.classList.toggle('jugando', ahora); if (antes && !ahora) window.scrollTo({ top: 0, behavior: 'instant' }); };
const pie = () => '<footer class="pie"><p>' + esc(T.pie1) + '</p><p>' + esc(T.pie2) + ' <a href="https://pokeapi.co/">PokéAPI</a> · <a href="https://github.com/tcgdex/cards-database">TCGdex</a>. ' + esc(T.pie3) + '</p></footer>';
const nivelHTML = () => {
  const nv = M.nivelDe(E.xp), pct = Math.round(nv.progreso * 100);
  return '<div class="nivel"><div class="nums"><span>' + esc(T.nivel) + ': ' + esc(nv.actual.nombre) + '</span><span>' + num(E.xp) + ' XP</span></div>' +
    '<div class="barra" role="progressbar" aria-label="' + esc(T.progresoNivel) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
    '<p class="muted">' + (nv.siguiente ? esc(T.faltan.replace('{n}', num(nv.faltan)).replace('{nivel}', nv.siguiente.nombre)) : esc(T.nivelMax)) + '</p></div>';
};
const aprendidas = () => BANCO.filter(q => E.preguntas[q.id] && E.preguntas[q.id].aprendida).length;
/* Días seguidos (se cuentan si jugó hoy o ayer) y mejor racha de respuestas. */
const diasSeguidos = () => { const d = E.dias || {}; if (!d.ultimo) return 0; const ayer = new Date(Date.now() - 864e5); const a = ayer.getFullYear() + '-' + String(ayer.getMonth() + 1).padStart(2, '0') + '-' + String(ayer.getDate()).padStart(2, '0'); return d.ultimo === hoy() || d.ultimo === a ? d.seguidos : 0; };
const logrosHTML = () => '<ul class="logros"><li>' + ico('racha') + '<span><b>' + num(diasSeguidos()) + '</b> ' + esc(diasSeguidos() === 1 ? T.diaSeguido : T.diasSeguidos) + '</span></li><li>' + ico('rayo') + '<span>' + esc(T.mejorRacha) + ': <b>' + num(E.mejorRacha || 0) + '</b></span></li></ul>';

/* Repaso de Bruni: texto corto después de responder y tarjeta para el inicio y Jugar. */
const repasoTxt = (r, q) => {
  if (r.repaso === 'fallada') return T.repasoVuelve;
  if (r.repaso === 'repasada') return T.repasoListo;
  if (r.repaso === 'subio') { const p = E.preguntas[q.id], n = M.REPASO_DIAS[p.caja - 1]; return T.repasoSube.replace('{n}', n === 1 ? T.dias1 : T.diasN.replace('{n}', n)); }
  return '';
};
const fechaCorta = f => { try { return new Date(f + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return f; } };
const repasoArea = () => {
  const r = M.resumenRepaso(E, BANCO, hoy());
  const sub = r.hoy ? (r.hoy === 1 ? T.repasoHoy1 : T.repasoHoy.replace('{n}', num(Math.min(r.hoy, 10)))) : (r.proxima ? T.repasoNada.replace('{f}', fechaCorta(r.proxima)) : T.repasoVacio);
  return '<button class="area tinta-verde' + (r.hoy ? ' repaso-hoy' : '') + '" data-jugar="repaso">' + ico('bombilla') + '<span><b>' + esc(T.repasoT) + (r.hoy ? ' <span class="cuenta-repaso" aria-hidden="true">' + num(Math.min(r.hoy, 10)) + '</span>' : '') + '</b><small>' + esc(sub) + '</small></span></button>';
};
function empezarRepaso() {
  const ids = M.repasoPendiente(E, BANCO, hoy(), 10);
  if (!ids.length) { const r = M.resumenRepaso(E, BANCO, hoy()); avisar(r.proxima ? T.repasoNada.replace('{f}', fechaCorta(r.proxima)) : T.repasoVacioAviso); return; }
  empezar({ ids: ids }, 'repaso');
}

V.inicio = () => {
  const nombre = E.alias || T.explorador;
  const dia = M.desafioDelDia(BANCO, hoy()), diaHecho = E.diaCompletado === hoy();
  const ult = E.ultimos.map(id => BANCO.find(q => q.id === id)).filter(Boolean).slice(0, 3);
  const AREAS = [
    ['jugar', 'jugar', 'amarillo', T.areas.jugar], ['aprender', 'aprender', 'celeste', T.areas.aprender],
    ['enciclopedia', 'enciclopedia', 'verde', T.areas.enciclopedia], ['colecciones', 'colecciones', 'rojo', T.areas.colecciones],
    ['desafios', 'desafios', 'amarillo', T.areas.desafios], ['medallas', 'medallas', 'celeste', T.areas.medallas],
    ['progreso', 'progreso', 'verde', T.areas.progreso], ['amigos', 'amigos', 'rojo', T.areas.amigos], ['ajustes', 'ajustes', 'amarillo', T.areas.familia]
  ];
  vista('inicio',
    '<section class="hola" aria-labelledby="t-hola">' +
    '<div class="heroe">' + BRU + '<div style="display:grid;gap:14px"><h1 id="t-hola">' + esc(T.hola.replace('{n}', nombre)) + '</h1><p>' + esc(T.holaSub) + '</p>' +
    '<div class="fila"><a class="btn" href="#ruleta">' + ico('ruleta') + esc(T.ruletaIr) + '</a><button class="btn sec" data-jugar="continuar">' + ico('jugar') + esc(T.continuar) + '</button>' +
    '<button class="btn sec" data-jugar="dia">' + ico('desafios') + esc(diaHecho ? T.diaHecho : T.dia) + '</button></div>' +
    '<p class="muted" style="color:var(--ink)">' + esc(T.diaOpcional) + '</p></div></div>' +
    '<div class="tarjeta" style="display:grid;gap:16px;align-content:start"><h2>' + esc(T.tuNivel) + '</h2>' + nivelHTML() +
    '<p><b>' + num(aprendidas()) + '</b> ' + esc(T.de) + ' ' + num(BANCO.length) + ' ' + esc(T.datosAprendidos) + '</p>' + logrosHTML() +
    '<a class="btn sec" href="#progreso">' + ico('progreso') + esc(T.verProgreso) + '</a></div></section>' +
    (Almacen.ok ? '' : '<p class="aviso" role="status">' + esc(T.sinGuardado) + '</p>') +
    '<section aria-labelledby="t-areas" style="display:grid;gap:14px"><h2 id="t-areas">' + esc(T.queHacemos) + '</h2><div class="areas">' + caminoArea() + testArea() + repasoArea() +
    '<button class="area tinta-celeste" data-jugar="chicos">' + ico('estrella') + '<span><b>' + esc(T.modos.chicos[0]) + '</b><small>' + esc(T.modos.chicos[1]) + '</small></span></button>' +
    '<button class="area tinta-rojo" data-jugar="silueta">' + ico('ojo') + '<span><b>' + esc(T.modos.silueta[0]) + '</b><small>' + esc(T.modos.silueta[1]) + '</small></span></button>' +
    AREAS.map(a => '<a class="area tinta-' + a[2] + '" href="#' + a[0] + '">' + ico(a[1]) + '<span><b>' + esc(a[3][0]) + '</b><small>' + esc(a[3][1]) + '</small></span>' +
      '</a>').join('') + '</div></section>' +
    '<section aria-labelledby="t-cats" style="display:grid;gap:14px"><h2 id="t-cats">' + esc(T.categorias) + '</h2><div class="cats">' +
    CATEGORIAS.map(c => '<button class="cat" data-cat="' + esc(c) + '">' + ico(catIco(c)) + esc(c) + '</button>').join('') + '</div></section>' +
    '<section aria-labelledby="t-ult" style="display:grid;gap:14px"><h2 id="t-ult">' + esc(T.ultimos) + '</h2>' +
    (ult.length ? '<ul class="saber">' + ult.map(q => '<li>' + ico('ok') + '<span>' + esc(q.explicacion) + '</span></li>').join('') + '</ul>' : '<p class="muted">' + esc(T.ultimosVacio) + '</p>') + '</section>',
    T.nav.inicio);
  $('#main').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.jugar === 'repaso') empezarRepaso();
    if (b.dataset.jugar === 'chicos') empezar({ modo: 'combinado', chicos: true, n: 5 }, 'inicio');
    if (b.dataset.jugar === 'silueta') empezar({ modo: 'silueta', dificultad: 'mixta', n: 10 }, 'inicio');
    if (b.dataset.jugar === 'continuar') empezar({ modo: 'combinado', dificultad: 'mixta', n: 10 }, 'inicio');
    if (b.dataset.jugar === 'dia') empezar({ ids: dia }, 'dia', true);
    if (b.dataset.cat) empezar({ modo: 'combinado', categoria: b.dataset.cat, dificultad: 'mixta', n: 10 }, 'inicio');
  };
};

V.jugar = () => {
  const modos = [['combinado', 'capas', T.modos.combinado], ['chicos', 'estrella', T.modos.chicos], ['silueta', 'ojo', T.modos.silueta], ['multiple', 'jugar', T.modos.multiple], ['vf', 'vf', T.modos.vf], ['cartas', 'colecciones', T.modos.cartas]];
  const radio = (name, val, txt, sub, chk) => '<label class="radio"><input type="radio" name="' + name + '" value="' + esc(val) + '"' + (chk ? ' checked' : '') + '><span class="marca-r"></span><span><b>' + esc(txt) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></label>';
  vista('jugar',
    '<div class="cab"><div><h1>' + esc(T.jugarT) + '</h1><p class="muted">' + esc(T.jugarSub) + '</p></div></div>' +
    '<a class="area tinta-amarillo ruleta-promo" href="#ruleta">' + ico('ruleta') + '<span><b>' + esc(T.ruletaT) + '</b><small>' + esc(T.ruletaCorto) + '</small></span></a>' +
    '<div class="areas repaso-jugar">' + repasoArea() + '</div><p class="muted">' + esc(T.repasoRegla) + '</p>' +
    '<form id="f-jugar" class="grid" style="gap:28px" novalidate>' +
    '<fieldset><legend>' + esc(T.elegiModo) + '</legend><div class="opciones-modo">' + modos.map((m, i) => radio('modo', m[0], m[2][0], m[2][1], i === 0)).join('') + '</div></fieldset>' +
    '<fieldset id="fs-dif"><legend>' + esc(T.dificultad) + '</legend><div class="segm">' + radio('dif', 'mixta', T.mixta, '', true) + Object.keys(DIF).map(k => radio('dif', k, DIF[k], '', false)).join('') + '</div></fieldset>' +
    '<fieldset id="fs-cat"><legend>' + esc(T.categoria) + '</legend><div class="segm">' + radio('cat', '', T.todas, '', true) + CATEGORIAS.map(c => radio('cat', c, c, '', false)).join('') + '</div></fieldset>' +
    '<fieldset><legend>' + esc(T.cuantas) + '</legend><div class="segm">' + [5, 10, 15].map(n => radio('n', n, n + ' ' + T.preguntas, '', n === 10)).join('') + '</div></fieldset>' +
    '<div class="fila"><button class="btn" type="submit" id="b-empezar">' + ico('jugar') + esc(T.empezar) + '</button><p id="disp" class="muted" role="status"></p></div></form>',
    T.nav.jugar);
  const f = $('#f-jugar');
  const leer = () => {
    const fd = new FormData(f), modo = fd.get('modo');
    const sinCat = modo === 'cartas' || modo === 'silueta' || modo === 'chicos';
    if (modo === 'chicos') return { modo: 'combinado', chicos: true, n: +fd.get('n'), sinCat: true, sinDif: true };
    return { modo: modo === 'cartas' ? 'combinado' : modo, grupo: modo === 'cartas' ? 'cartas' : null, dificultad: fd.get('dif'), categoria: sinCat ? null : (fd.get('cat') || null), n: +fd.get('n'), sinCat: sinCat };
  };
  const actualizar = () => {
    const o = leer(); if (!navigator.onLine) o.sinImagenes = true;
    const n = M.filtrar(BANCO, o).length;
    $('#fs-cat').disabled = o.sinCat; $('#fs-cat').style.opacity = o.sinCat ? .5 : 1;
    $('#fs-dif').disabled = !!o.sinDif; $('#fs-dif').style.opacity = o.sinDif ? .5 : 1;
    $('#disp').textContent = n ? T.disponibles.replace('{n}', n) : T.sinPreguntas;
    $('#b-empezar').disabled = !n;
  };
  f.onchange = actualizar; actualizar();
  f.onsubmit = ev => { ev.preventDefault(); empezar(leer(), 'jugar'); };
  $('.repaso-jugar button').onclick = empezarRepaso;
};

function empezar(opciones, origen, delDia) {
  if (!navigator.onLine && !opciones.ids) opciones = Object.assign({}, opciones, { sinImagenes: true });  // sin conexión no hay siluetas
  const lista = M.seleccionar(BANCO, opciones, E);
  if (!lista.length) { avisar(T.sinPreguntas); return; }
  partida = { preguntas: lista, i: 0, respuestas: [], xp: 0, origen: origen, delDia: !!delDia, opciones: opciones, racha: 0, mejor: 0, ayudas: lista.length >= 10 || opciones.chicos ? 2 : 1 };
  if (opciones.ruleta) { const r = E.ruletaActual; partida.ruleta = opciones.ruleta; partida.racha = r.racha; partida.ayudas = r.ayudas; }
  if (location.hash === '#partida') render(); else location.hash = 'partida';
}

/* Botones de respuesta: texto, o imagen cuando la pregunta es «¿Cuál de estos es…?» (el nombre se muestra al responder). */
const esElegir = q => !!(q.imagen && q.imagen.modo === 'elegir');
const respuestasHTML = (q, letras) => '<ul class="respuestas' + (esElegir(q) ? ' con-imagenes' : '') + '" aria-label="' + esc(T.respuestas) + '">' + q.opciones.map((o, k) =>
  '<li><button class="resp' + (esElegir(q) ? ' resp-img' : '') + '" data-k="' + k + '"><span class="letra" aria-hidden="true">' + letras[k] + '</span>' +
  (esElegir(q) ? '<img src="' + esc(q.imagen.opciones[k]) + '" alt="" width="160" height="160" decoding="async"><span class="txt sr nombre-oculto">' + esc(o) + '</span>' : '<span class="txt">' + esc(o) + '</span>') +
  '<span class="estado"></span></button></li>').join('') + '</ul>';
const silueta = q => q.imagen && q.imagen.modo === 'silueta';
/* En «¿Cuál de estos es…?» Bruni lee solo la pregunta: leer los nombres de las opciones daría la respuesta. */
const leerPregunta = (q, letras) => esElegir(q) ? q.enunciado : q.enunciado + '. ' + q.opciones.map((o, k) => letras[k] + ': ' + o).join('. ');
/* Sin conexión o si una imagen no carga, se muestra el nombre en su lugar. */
const activarImagenes = () => document.querySelectorAll('.resp-img img').forEach(i => { i.onerror = () => { i.hidden = true; i.nextElementSibling.classList.remove('sr', 'nombre-oculto'); }; });
const mostrarNombres = () => document.querySelectorAll('.nombre-oculto').forEach(e => e.classList.remove('sr', 'nombre-oculto'));

V.partida = () => {
  if (!partida) { location.replace('#jugar'); return; }
  const q = partida.preguntas[partida.i], total = partida.preguntas.length, nro = partida.i + 1;
  const pct = Math.round((partida.i) / total * 100);
  const letras = q.tipo === 'vf' ? ['V', 'F'] : ['A', 'B', 'C', 'D'];
  vista('partida',
    '<div class="juego' + (partida.opciones.chicos ? ' modo-chicos' : '') + '"><div class="juego-top"><button class="btn-ico" id="b-salir" aria-label="' + esc(T.salir) + '">' + ico('atras') + '</button>' +
    '<div class="info"><span>' + esc(partida.ruleta ? T.ruletaT + ' · ' + seg(partida.ruleta).nombre : T.preguntaN.replace('{i}', nro).replace('{n}', total) + ' · ' + q.categoria) + '</span>' +
    '<div class="barra" role="progressbar" aria-label="' + esc(T.avance) + '" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + partida.i + '"><i style="width:' + pct + '%"></i></div></div>' +
    '<span class="pill" id="p-xp">' + ico('estrella') + '+' + num(partida.ruleta ? E.ruletaActual.xp + partida.xp : partida.xp) + ' XP</span>' + rachaHTML() + '</div>' +
    '<section class="pregunta ' + catTinta(q.categoria) + ' aparece" aria-labelledby="enun"><div class="fila" style="justify-content:space-between;align-items:flex-start">' +
    (silueta(q) ? '<span></span>' : '' + bruni(catIco(q.categoria)) + '') + '<div class="meta"><span class="pill">' + esc(q.subcategoria) + '</span><span class="pill">' + esc(DIF[q.dificultad]) + '</span>' +
    (q.tipo === 'vf' ? '<span class="pill">' + esc(T.vfCorto) + '</span>' : '') + '</div></div>' +
    (silueta(q) ? '<figure class="silueta"><img id="q-img" class="es-silueta" src="' + esc(q.imagen.url) + '" alt="' + esc(T.siluetaAlt) + '" width="200" height="200" decoding="async"><figcaption id="q-img-err" hidden>' + esc(T.siluetaError.replace('{n}', q.imagen.especie)) + '</figcaption></figure>' : '') +
    '<h1 id="enun" tabindex="-1">' + esc(q.enunciado) + '</h1>' + (partida.opciones.chicos && nro === 1 && E.config.voz && vozDisponible() ? '<p class="chicos-nota">' + esc(T.chicosVoz) + '</p>' : '') +
    '<div class="fila">' + (E.config.voz && vozDisponible() ? '<button class="btn sec" id="b-voz">' + ico('voz') + dosTextos(T.escuchar, T.escucharCorto) + '</button>' : '') +
    (q.tipo === 'multiple' ? '<button class="btn suave" id="b-ayuda"' + (partida.ayudas > 0 ? '' : ' disabled') + '>' + ico('ayuda') + dosTextos(T.ayuda.replace('{n}', partida.ayudas), T.ayudaCorta.replace('{n}', partida.ayudas)) + '</button>' : '') + '</div></section>' +
    '<div class="juego-lado">' + respuestasHTML(q, letras) +
    '<div id="devol" aria-live="polite"></div></div></div>', T.preguntaN.replace('{i}', nro).replace('{n}', total));
  $('#main').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'b-salir') return confirmar(T.salirT, T.salirD, T.salirSi, () => { const ru = partida.ruleta; partida = null; location.hash = ru ? 'ruleta' : 'inicio'; });
    if (b.id === 'b-voz') return hablar(leerPregunta(q, letras));
    if (b.id === 'b-voz2') return hablar($('#devol h2').textContent + '. ' + q.explicacion);
    if (b.id === 'b-ayuda') return usarAyuda(q, b);
    if (b.id === 'b-seguir') { if (partida.ruleta) return volverRuleta(); partida.i++; if (partida.i >= total) { terminar(); } else render(); return; }
    if (b.classList.contains('resp') && !b.disabled) elegir(q, +b.dataset.k);
  };
  activarImagenes(); const im = $('#q-img'); if (im) im.onerror = () => { im.hidden = true; $('#q-img-err').hidden = false; };
  window.scrollTo(0, 0); $('#enun').focus({ preventScroll: true });
  if (partida.opciones.chicos && E.config.voz) hablar(leerPregunta(q, letras));  // lectura automática para los que recién aprenden a leer
};

/* Tras responder: el botón queda fijo abajo en celular y tablet, y se acerca la explicación si quedó fuera de la vista. */
function verDevolucion() {
  const b = $('#b-seguir'); if (!b) return; b.focus({ preventScroll: true });
  const d = $('#devol .devolucion'); if (!d) return;
  const barra = $('.acciones-juego'), fija = barra && getComputedStyle(barra).position === 'fixed';
  const alto = window.innerHeight - (fija ? barra.offsetHeight : 0) - 12, r = d.getBoundingClientRect();
  const suave = document.body.classList.contains('anim') && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'smooth' : 'auto';
  if (fija) {
    if (r.top <= alto - 96) return;
    let dy = r.top - Math.max(80, alto - r.height);
    // que el encabezado del juego no quede a medias debajo de la barra superior (botones tapados a medias)
    const cab = ($('.top') || {}).offsetHeight || 0, tope = r.top - cab - 8;
    for (const el of document.querySelectorAll('#main .juego-top, #main .pregunta button')) {
      const t = el.getBoundingClientRect(); if (t.top - dy < cab && t.bottom - dy > cab) dy = Math.min(Math.max(dy, t.bottom - cab + 2), tope);
    }
    window.scrollBy({ top: dy, behavior: suave }); return;
  }
  const s = b.getBoundingClientRect();  // en escritorio: que se vean el botón y, en lo posible, el comienzo de la explicación
  if (s.bottom > window.innerHeight - 12) window.scrollBy({ top: Math.min(s.bottom - window.innerHeight + 24, r.top - 84), behavior: suave });
}
const rachaHTML = () => '<span class="pill racha" id="p-racha"' + (partida.racha >= 2 ? '' : ' hidden') + '>' + ico('racha') + esc(T.racha) + ' ' + num(partida.racha) + '</span>';
function usarAyuda(q, boton) {
  if (partida.ayudas <= 0 || boton.disabled) return;
  partida.ayudas--;
  if (partida.ruleta) E.ruletaActual.ayudas = partida.ayudas, guardar();
  M.descartarDos(q).forEach(k => {
    const b = document.querySelector('.resp[data-k="' + k + '"]');
    b.disabled = true; b.classList.add('descartada'); b.querySelector('.estado').textContent = T.descartada;
  });
  boton.disabled = true; boton.innerHTML = ico('ayuda') + esc(T.ayudaUsada);
  $('#devol').innerHTML = '<p class="sr">' + esc(T.ayudaAviso) + '</p>';  // aviso para lectores de pantalla, sin tapar las respuestas
  const libre = document.querySelector('.resp:not([disabled])'); if (libre) libre.focus();
}
function elegir(q, k) {
  const r = M.responder(E, q, k, undefined, hoy());
  partida.respuestas.push({ id: q.id, elegida: k, correcta: r.correcta, xp: r.xp });
  partida.xp += r.xp;
  partida.racha = M.sumarRacha(E, partida.racha, r.correcta);
  partida.mejor = Math.max(partida.mejor, partida.racha);
  guardar();
  pintarMarco('partida');
  const pxp = $('#p-xp'); if (pxp) pxp.innerHTML = ico('estrella') + '+' + num(partida.ruleta ? E.ruletaActual.xp + partida.xp : partida.xp) + ' XP';
  const pr = $('#p-racha'); if (pr) { pr.outerHTML = rachaHTML(); }
  const ay = $('#b-ayuda'); if (ay) ay.disabled = true;
  mostrarNombres(); const im = $('#q-img'); if (im) { im.classList.remove('es-silueta'); im.alt = q.opciones[q.correcta]; }
  document.querySelectorAll('.resp').forEach(b => {
    const j = +b.dataset.k; b.disabled = true; b.setAttribute('aria-disabled', 'true');
    b.classList.remove('descartada');
    if (j === q.correcta) { b.classList.add('es-ok'); b.querySelector('.estado').innerHTML = ico('ok') + esc(T.correcta); }
    else if (j === k) { b.classList.add('es-mal'); b.querySelector('.estado').innerHTML = ico('mal') + esc(T.tuRespuesta); }
    else b.classList.add('apagada');
  });
  sonar(r.correcta);
  const ultima = partida.i + 1 >= partida.preguntas.length;
  const titulo = r.correcta ? (T.rachas[partida.racha] || T.bien[Math.floor(Math.random() * T.bien.length)]) : T.casi;
  const sigTxt = partida.ruleta ? (r.correcta && E.ruletaActual.estrellas.length + 1 >= M.RULETA.length && E.ruletaActual.estrellas.indexOf(partida.ruleta) < 0 ? T.verResultado : T.volverRuleta) : (ultima ? T.verResultado : T.siguiente);
  const xpTxt = r.correcta ? (r.xp ? ' +' + r.xp + ' XP' : ' ' + T.yaSabias) : '';
  $('#devol').innerHTML = '<div class="devolucion aparece"><h2>' + ico(r.correcta ? 'ok' : 'bombilla') + esc(titulo) + '<span class="sr">.</span></h2>' +
    (r.correcta ? '' : '<p><b>' + esc(T.laCorrecta) + ':</b> ' + esc(q.opciones[q.correcta]) + '</p>') +
    (repasoTxt(r, q) ? '<p class="repaso-nota">' + ico('bombilla') + '<span>' + esc(repasoTxt(r, q)) + '</span></p>' : '') +
    '<p>' + esc(q.explicacion) + (xpTxt ? ' <b>' + esc(xpTxt) + '</b>' : '') + '</p>' +
    '<p class="fuente">' + esc(T.fuente) + ': <a href="' + esc(q.fuente.url) + '" rel="noopener">' + esc(q.fuente.nombre) + '</a> · ' + esc(T.verificada) + ' ' + esc(q.fechaVerificacion) + '</p>' +
    (partida.ruleta && r.correcta ? '<p class="gana-estrella">' + ico('estrella') + esc(T.ganasteEstrella.replace('{c}', seg(partida.ruleta).nombre)) + '</p>' : '') +
    '<div class="fila acciones-juego"><button class="btn" id="b-seguir">' + esc(sigTxt) + '</button>' +
    (E.config.voz && vozDisponible() ? '<button class="btn suave" id="b-voz2">' + ico('voz') + dosTextos(T.escucharExp, T.escucharExpCorto) + '</button>' : '') + '</div></div>';
  humorBruni(r.correcta); verDevolucion();
  if (partida.opciones.chicos && E.config.voz) hablar(titulo + '. ' + (r.correcta ? '' : T.laCorrecta + ': ' + q.opciones[q.correcta] + '. ') + q.explicacion);
}

let ultimoResultado = null;
function terminar() {
  let etapa = null;
  if (partida.opciones.etapa !== undefined) {
    const n = partida.opciones.etapa, ok = partida.respuestas.filter(r => r.correcta).length;
    etapa = { n: n, aprobo: M.registrarEtapa(E, M.CAMINO[n].id, ok, hoy()) };
  }
  const nuevas = M.terminarPartida(E, BANCO, null, partida.delDia, hoy());
  guardar();
  ultimoResultado = { partida: partida, nuevas: nuevas, ruleta: false, etapa: etapa };
  partida = null;
  location.hash = 'resultado';
}

/* ---------- Ruleta de Bruni: girá, respondé y juntá las 6 estrellas ---------- */
const seg = id => M.RULETA.find(x => x.id === id);
const COL_RULETA = { pokedex: '#FFE28A', tipos: '#B8DDF5', evoluciones: '#C8E8BC', mundo: '#F6B4B4', cartas: '#DCCFFF', historia: '#FFD0B0' };
const ICO_RULETA = { pokedex: 'ficha', tipos: 'rayo', evoluciones: 'evol', mundo: 'mapa', cartas: 'colecciones', historia: 'libro' };
let anguloRuleta = 0;
const nuevaRuleta = () => ({ estrellas: [], respuestas: [], xp: 0, racha: 0, mejor: 0, ayudas: 3, giros: 0 });
function ruedaSVG() {
  const n = M.RULETA.length, R0 = 140, c = 150;
  const pt = (ang, r) => { const a = (ang - 90) * Math.PI / 180; return (c + r * Math.cos(a)).toFixed(1) + ' ' + (c + r * Math.sin(a)).toFixed(1); };
  return '<svg class="rueda-svg" viewBox="0 0 300 300" aria-hidden="true" focusable="false"><g id="rueda-g" style="transform:rotate(' + anguloRuleta + 'deg)">' +
    M.RULETA.map((sg, i) => {
      const a0 = i * 360 / n, a1 = (i + 1) * 360 / n, am = a0 + 180 / n, ganada = E.ruletaActual.estrellas.includes(sg.id);
      const [ix, iy] = pt(am, 88).split(' ').map(Number);
      return '<path d="M150 150 L' + pt(a0, R0) + ' A' + R0 + ' ' + R0 + ' 0 0 1 ' + pt(a1, R0) + ' Z" fill="' + COL_RULETA[sg.id] + '" stroke="#1E2A44" stroke-width="3"/>' +
        '<g transform="translate(' + (ix - 22) + ' ' + (iy - 22) + ') rotate(' + am + ' 22 22)"><svg width="44" height="44" viewBox="0 0 24 24" class="ico-r' + (ganada ? ' ico-ganada' : '') + '">' + (ganada ? P.estrella : P[ICO_RULETA[sg.id]]) + '</svg></g>';
    }).join('') + '<circle cx="150" cy="150" r="22" fill="#1E2A44"/><circle cx="150" cy="150" r="10" fill="#FFD23F"/></g>' +
    '<path d="M150 34 L136 4 H164 Z" fill="#FF5A5F" stroke="#1E2A44" stroke-width="3" stroke-linejoin="round"/></svg>';
}
V.ruleta = () => {
  if (!E.ruletaActual) { E.ruletaActual = nuevaRuleta(); guardar(); }
  const r = E.ruletaActual, faltan = M.RULETA.filter(sg => !r.estrellas.includes(sg.id));
  vista('ruleta', '<div class="cab"><div><h1>' + esc(T.ruletaT) + '</h1><p class="muted">' + esc(T.ruletaSub) + '</p></div></div>' +
    '<div class="ruleta-zona"><div class="rueda">' + BRU.replace('class="bru"', 'class="bru bru-chico"') + ruedaSVG() + '</div>' +
    '<div class="ruleta-panel"><p id="r-estado" class="r-estado" role="status" aria-live="polite">' + esc(r.giros ? T.ruletaSigue : T.ruletaEmpieza) + '</p>' +
    '<div class="fila" id="r-acciones"><button class="btn grande" id="b-girar">' + ico('ruleta') + esc(T.girar) + '</button></div><h2 id="t-est">' + esc(T.tusEstrellas.replace('{g}', r.estrellas.length).replace('{n}', M.RULETA.length)) + '</h2>' +
    '<ul class="estrellas" aria-labelledby="t-est">' + M.RULETA.map(sg => {
      const g = r.estrellas.includes(sg.id);
      return '<li class="' + (g ? 'ganada' : '') + '" style="--c:' + COL_RULETA[sg.id] + '"><span class="punto" aria-hidden="true"></span>' + ico(g ? 'estrella' : ICO_RULETA[sg.id]) + '<span><b>' + esc(sg.nombre) + '</b><small>' + esc(g ? T.ganada : T.falta) + '</small></span></li>';
    }).join('') + '</ul>' +
    '<p class="muted">' + esc(T.ruletaReglas) + '</p>' +
    (r.giros ? '<button class="btn suave" id="b-reiniciar">' + esc(T.ruletaReiniciar) + '</button>' : '') + '</div></div>', T.ruletaT);
  $('#main').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'b-reiniciar') return confirmar(T.ruletaReiniciarT, T.ruletaReiniciarD, T.ruletaReiniciarSi, () => { E.ruletaActual = nuevaRuleta(); guardar(); render(); });
    if (b.id === 'b-responder') return empezar({ categorias: seg(b.dataset.seg).categorias, n: 1, ruleta: b.dataset.seg, excluir: r.respuestas.map(x => x.id) }, 'ruleta');
    if (b.id !== 'b-girar' || b.disabled) return;
    b.disabled = true;
    const elegido = faltan[Math.floor(Math.random() * faltan.length)], i = M.RULETA.indexOf(elegido), paso = 360 / M.RULETA.length;
    const destino = -(i * paso + paso / 2), base = anguloRuleta - (((anguloRuleta - destino) % 360) + 360) % 360;
    anguloRuleta = base + 360 * 4;
    const anima = E.config.animaciones && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const g = $('#rueda-g'); g.style.transition = anima ? 'transform 1.8s cubic-bezier(.17,.67,.2,1)' : 'none'; g.style.transform = 'rotate(' + anguloRuleta + 'deg)';
    $('#r-estado').textContent = T.girando;
    setTimeout(() => {
      if (!$('#r-acciones')) return;
      $('#r-estado').textContent = T.salio.replace('{c}', elegido.nombre);
      $('#r-acciones').innerHTML = '<button class="btn grande" id="b-responder" data-seg="' + elegido.id + '">' + ico(ICO_RULETA[elegido.id]) + esc(T.responderDe.replace('{c}', elegido.nombre)) + '</button>';
      $('#b-responder').focus();
      if (E.config.voz && vozDisponible()) { /* solo leemos si la persona lo pide con el botón de voz */ }
    }, anima ? 1900 : 50);
  };
};
function volverRuleta() {
  const r = E.ruletaActual, ult = partida.respuestas[partida.respuestas.length - 1];
  r.respuestas = r.respuestas.concat(partida.respuestas); r.xp += partida.xp; r.racha = partida.racha; r.mejor = Math.max(r.mejor, partida.mejor);
  r.ayudas = partida.ayudas; r.giros++;
  if (ult && ult.correcta && !r.estrellas.includes(partida.ruleta)) r.estrellas.push(partida.ruleta);
  partida = null;
  if (r.estrellas.length >= M.RULETA.length) {
    E.ruletas = (E.ruletas || 0) + 1; E.ruletaActual = null;
    const nuevas = M.terminarPartida(E, BANCO, null, false, hoy());
    guardar();
    ultimoResultado = { partida: { respuestas: r.respuestas, xp: r.xp, mejor: r.mejor, origen: 'ruleta', opciones: { ruletaNueva: true } }, nuevas: nuevas, ruleta: true };
    location.hash = 'resultado';
  } else { guardar(); location.hash = 'ruleta'; }
}

const etapaResHTML = et => {
  if (!et) return '';
  const sig = M.CAMINO[et.n + 1];
  const txt = !et.aprobo ? T.etFalta : sig ? T.etAprobo.replace('{i}', et.n + 1).replace('{e}', sig.nombre) : T.etAproboFin;
  return '<div class="tarjeta etapa-res ' + (et.aprobo ? 'aprobo' : 'falta') + '">' + ico(et.aprobo ? 'ok' : 'bombilla') + '<p><b>' + esc(txt) + '</b></p><div class="fila">' +
    (et.aprobo && sig ? '<a class="btn" href="#etapa-' + (et.n + 1) + '">' + esc(T.etSigue.replace('{i}', et.n + 2)) + '</a>' : '') +
    (!et.aprobo ? '<a class="btn" href="#etapa-' + et.n + '">' + esc(T.etRepetir) + '</a>' : '') + '<a class="btn sec" href="#camino">' + ico('mapa') + esc(T.etVolverCamino) + '</a></div></div>';
};
V.resultado = () => {
  if (!ultimoResultado) { location.replace('#inicio'); return; }
  const p = ultimoResultado.partida, ok = p.respuestas.filter(r => r.correcta).length, total = p.respuestas.length;
  const falladas = p.respuestas.filter(r => !r.correcta).map(r => r.id);
  const porId = id => BANCO.find(q => q.id === id);
  vista('resultado',
    '<div class="cab"><div><h1 id="t-res" tabindex="-1">' + esc(ultimoResultado.ruleta ? T.ruletaCompleta : ok === total ? T.resPerfecto : ok >= total / 2 ? T.resBien : T.resSigue) + '</h1><p class="muted">' + esc(T.resSub) + '</p></div></div>' +
    etapaResHTML(ultimoResultado.etapa) +
    '<div class="marcador"><div class="dato tinta-verde"><b>' + ok + ' / ' + total + '</b><span>' + esc(T.aciertos) + '</span></div>' +
    '<div class="dato tinta-amarillo"><b>+' + num(p.xp) + '</b><span>' + esc(T.xpGanada) + '</span></div>' +
    '<div class="dato tinta-celeste"><b>' + num(aprendidas()) + '</b><span>' + esc(T.datosAprendidos) + '</span></div>' +
    '<div class="dato tinta-rojo"><b>' + num(p.mejor || 0) + '</b><span>' + esc(T.mejorRachaPartida) + '</span></div></div>' +
    '<div class="tarjeta">' + nivelHTML() + '</div>' +
    (ultimoResultado.nuevas.length ? '<section class="grid" aria-labelledby="t-nm"><h2 id="t-nm">' + esc(T.nuevaMedalla) + '</h2><div class="medallas">' +
      ultimoResultado.nuevas.map(m => '<div class="medalla ganada aparece">' + medallaSVG(M.MEDALLAS.indexOf(m), true) + '<div><b>' + esc(m.nombre) + '</b><p class="estado-m">' + esc(m.pista) + '</p></div></div>').join('') + '</div></section>' : '') +
    '<div class="fila"><button class="btn" id="b-otra">' + ico('jugar') + esc(T.otraVez) + '</button>' +
    (falladas.length ? '<button class="btn sec" id="b-repasar">' + ico('bombilla') + esc(T.repasar.replace('{n}', falladas.length)) + '</button>' : '') +
    '<a class="btn suave" href="#inicio">' + ico('inicio') + esc(T.volverInicio) + '</a></div>' +
    '<section class="grid" aria-labelledby="t-rep"><h2 id="t-rep">' + esc(T.loQueVimos) + '</h2><ol class="repaso">' + p.respuestas.map(r => {
      const q = porId(r.id);
      return '<li><b>' + esc(q.enunciado) + '</b><span class="' + (r.correcta ? 'ok' : 'mal') + '">' + (r.correcta ? ico('ok') + ' ' + esc(T.respondisteBien) : ico('mal') + ' ' + esc(T.laCorrecta) + ': ' + esc(q.opciones[q.correcta])) + '</span><span>' + esc(q.explicacion) + '</span></li>';
    }).join('') + '</ol></section>', T.resultado);
  $('#main').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'b-otra' && p.opciones.ruletaNueva) { location.hash = 'ruleta'; return; }
    if (b.id === 'b-otra') empezar(p.opciones.ids ? { modo: 'combinado', dificultad: 'mixta', n: 10 } : p.opciones, p.origen);
    if (b.id === 'b-repasar') empezar({ ids: falladas }, 'repaso');
  };
  $('#t-res').focus();
};

V.aprender = (param) => {
  const cat = CATEGORIAS.find(c => c === decodeURIComponent(param || '')) || null;
  if (!cat) {
    vista('aprender', '<div class="cab"><div><h1>' + esc(T.aprenderT) + '</h1><p class="muted">' + esc(T.aprenderSub) + '</p></div>' +
      '<div class="fila"><a class="btn sec" href="#enciclopedia">' + ico('enciclopedia') + esc(T.areas.enciclopedia[0]) + '</a><a class="btn sec" href="#colecciones">' + ico('colecciones') + esc(T.areas.colecciones[0]) + '</a></div></div>' +
      '<div class="areas repaso-jugar">' + caminoArea() + '</div>' +
      '<div class="areas">' + CATEGORIAS.map(c => {
        const tot = BANCO.filter(q => q.categoria === c).length, ap = BANCO.filter(q => q.categoria === c && E.preguntas[q.id] && E.preguntas[q.id].aprendida).length;
        return '<a class="area ' + catTinta(c) + '" href="#aprender-' + CATEGORIAS.indexOf(c) + '">' + ico(catIco(c)) + '<span><b>' + esc(c) + '</b><small>' + esc(T.fichasN.replace('{n}', tot).replace('{a}', ap)) + '</small></span></a>';
      }).join('') + '</div>', T.nav.aprender);
    return;
  }
  const qs = BANCO.filter(q => q.categoria === cat);
  vista('aprender', '<div class="cab"><div><a class="btn suave" href="#aprender">' + ico('atras') + esc(T.volver) + '</a></div></div>' +
    '<div class="cab"><div><h1>' + esc(cat) + '</h1><p class="muted">' + esc(T.fichasSub) + '</p></div><button class="btn" id="b-mini">' + ico('jugar') + esc(T.miniDesafio) + '</button></div>' +
    '<ul class="fichas">' + qs.map(q => '<li class="ficha"><span class="num">' + esc(q.subcategoria) + ' · ' + esc(DIF[q.dificultad]) + '</span>' + (q.imagen ? '<img class="ficha-img" src="' + esc(q.imagen.url) + '" alt="' + esc(q.opciones[q.correcta]) + '" width="96" height="96" loading="lazy" decoding="async">' : '') + '<p>' + esc(q.explicacion) + '</p>' +
      '<p class="fuente">' + esc(T.fuente) + ': <a href="' + esc(q.fuente.url) + '" rel="noopener">' + esc(q.fuente.nombre) + '</a></p></li>').join('') + '</ul>', cat);
  $('#b-mini').onclick = () => empezar({ modo: 'combinado', categoria: cat, dificultad: 'mixta', n: 5 }, 'aprender');
};

V.enciclopedia = () => {
  const tipos = [...new Set(D.enciclopedia.flatMap(p => p.tipos))].sort((a, b) => a.localeCompare(b, 'es'));
  const gens = [...new Set(D.enciclopedia.map(p => p.gen))].sort((a, b) => a - b);
  vista('enciclopedia', '<div class="cab"><div><h1>' + esc(T.areas.enciclopedia[0]) + '</h1><p class="muted">' + esc(T.encSub.replace('{n}', D.enciclopedia.length)) + '</p></div></div>' +
    '<form class="filtros" id="f-enc" role="search" novalidate><label class="campo" for="e-q">' + esc(T.buscar) + '<input id="e-q" type="search" autocomplete="off" placeholder="' + esc(T.buscarPh) + '" value="' + esc(filtroEnc.q) + '"></label>' +
    '<label class="campo" for="e-t">' + esc(T.tipo) + '<select id="e-t"><option value="">' + esc(T.todos) + '</option>' + tipos.map(t => '<option' + (t === filtroEnc.tipo ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>' +
    '<label class="campo" for="e-g">' + esc(T.generacion) + '<select id="e-g"><option value="">' + esc(T.todas) + '</option>' + gens.map(g => '<option value="' + g + '"' + (String(g) === filtroEnc.gen ? ' selected' : '') + '>' + esc(D.enciclopedia.find(p => p.gen === g).genNombre) + ' · ' + esc(D.enciclopedia.find(p => p.gen === g).region) + '</option>').join('') + '</select></label></form>' +
    '<label class="interruptor" style="max-width:420px"><span><b>' + esc(T.soloFav) + '</b></span><input type="checkbox" id="e-fav"' + (filtroEnc.fav ? ' checked' : '') + '></label>' +
    '<p id="e-cuenta" class="muted" role="status"></p><ul class="fichas" id="e-lista"></ul>', T.areas.enciclopedia[0]);
  const lista = $('#e-lista');
  const pintar = () => {
    const q = filtroEnc.q.trim().toLowerCase();
    const r = D.enciclopedia.filter(p => (!q || p.nombre.toLowerCase().includes(q) || String(p.n) === q) && (!filtroEnc.tipo || p.tipos.includes(filtroEnc.tipo)) && (!filtroEnc.gen || String(p.gen) === filtroEnc.gen) && (!filtroEnc.fav || E.favoritos.includes(p.n)));
    $('#e-cuenta').textContent = T.resultados.replace('{n}', r.length);
    lista.innerHTML = r.length ? r.map(p => {
      const nq = BANCO.filter(x => x.enunciado.includes(p.nombre)).length, fav = E.favoritos.includes(p.n);
      return '<li class="ficha"><div class="fila" style="justify-content:space-between;flex-wrap:nowrap"><div><span class="num">N.º ' + p.n + '</span><h3>' + esc(p.nombre) + '</h3></div>' +
        '<button class="fav" data-fav="' + p.n + '" aria-pressed="' + fav + '" aria-label="' + esc(T.favorito + ': ' + p.nombre) + '">' + ico('estrella') + '</button></div>' +
        '<p class="muted">' + esc(p.clase) + '</p><div class="tipos">' + p.tipos.map(t => '<span class="pill">' + esc(t) + '</span>').join('') +
        (p.legendario ? '<span class="pill">' + esc(T.legendario) + '</span>' : '') + (p.singular ? '<span class="pill">' + esc(T.singular) + '</span>' : '') + '</div>' +
        '<dl><dt>' + esc(T.generacion) + '</dt><dd>' + esc(p.genNombre) + ' (' + esc(p.region) + ')</dd><dt>' + esc(T.altura) + '</dt><dd>' + esc(String(p.altura).replace('.', ',')) + ' m</dd><dt>' + esc(T.peso) + '</dt><dd>' + esc(String(p.peso).replace('.', ',')) + ' kg</dd>' +
        (p.de ? '<dt>' + esc(T.evolDe) + '</dt><dd>' + esc(p.de) + '</dd>' : '') + (p.a.length ? '<dt>' + esc(T.evolA) + '</dt><dd>' + esc(p.a.join(', ')) + '</dd>' : '') + '</dl>' +
        (nq ? '<button class="btn sec" data-desafio="' + esc(p.nombre) + '">' + ico('jugar') + esc(T.desafioSobre.replace('{n}', nq)) + '</button>' : '') +
        '<p class="fuente">' + esc(T.fuente) + ': <a href="' + esc(p.url) + '" rel="noopener">PokéAPI</a></p></li>';
    }).join('') : '<li class="aviso">' + esc(T.sinResultados) + '</li>';
  };
  const leer = () => { const n = { q: $('#e-q').value, tipo: $('#e-t').value, gen: $('#e-g').value, fav: $('#e-fav').checked }; if (JSON.stringify(n) === JSON.stringify(filtroEnc) && lista.childElementCount) return; filtroEnc = n; pintar(); };
  $('#f-enc').oninput = leer; $('#f-enc').onchange = leer; $('#f-enc').onsubmit = e => e.preventDefault(); $('#e-fav').onchange = leer;
  lista.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.fav) {
      const n = +b.dataset.fav, i = E.favoritos.indexOf(n);
      if (i >= 0) E.favoritos.splice(i, 1); else E.favoritos.push(n);
      guardar(); b.setAttribute('aria-pressed', String(i < 0)); if (filtroEnc.fav) pintar();
    }
    if (b.dataset.desafio) { const ids = BANCO.filter(x => x.enunciado.includes(b.dataset.desafio)).map(x => x.id); empezar({ ids: M.mezclar(ids, Math.random).slice(0, 5) }, 'enciclopedia'); }
  };
  pintar();
};

V.colecciones = () => {
  vista('colecciones', '<div class="cab"><div><h1>' + esc(T.areas.colecciones[0]) + '</h1><p class="muted">' + esc(T.colSub) + '</p></div><button class="btn" id="b-cartas">' + ico('jugar') + esc(T.modos.cartas[0]) + '</button></div>' +
    '<p class="aviso">' + esc(T.colAviso) + '</p>' +
    '<ol class="linea">' + D.colecciones.map(c => '<li><time datetime="' + esc(c.fecha) + '">' + esc(new Date(c.fecha + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })) + '</time><b>' + esc(c.nombre) + '</b> · ' + esc(T.cartasN.replace('{n}', c.cartas)) + ' · <a href="' + esc(c.url) + '" rel="noopener">' + esc(T.fuente) + '</a></li>').join('') + '</ol>', T.areas.colecciones[0]);
  $('#b-cartas').onclick = () => empezar({ modo: 'combinado', grupo: 'cartas', dificultad: 'mixta', n: 10 }, 'colecciones');
};

V.desafios = () => {
  const dia = M.desafioDelDia(BANCO, hoy()), hecho = E.diaCompletado === hoy();
  vista('desafios', '<div class="cab"><div><h1>' + esc(T.areas.desafios[0]) + '</h1><p class="muted">' + esc(T.desSub) + '</p></div></div><div class="grid dos">' +
    '<div class="tarjeta tinta-amarillo" style="display:grid;gap:12px"><h2>' + esc(T.dia) + '</h2><p>' + esc(T.diaTxt) + '</p><p><b>' + esc(hecho ? T.diaHecho : T.diaPend) + '</b></p><button class="btn" data-d="dia">' + ico('jugar') + esc(hecho ? T.repetir : T.empezar) + '</button></div>' +
    '<div class="tarjeta tinta-verde" style="display:grid;gap:12px"><h2>' + esc(T.ruletaT) + '</h2><p>' + esc(T.ruletaCorto) + '</p><a class="btn" href="#ruleta">' + ico('ruleta') + esc(T.ruletaIr) + '</a></div>' +
    '<div class="tarjeta tinta-celeste" style="display:grid;gap:12px"><h2>' + esc(T.modos.combinado[0]) + '</h2><p>' + esc(T.modos.combinado[1]) + '</p><button class="btn" data-d="comb">' + ico('jugar') + esc(T.empezar) + '</button></div>' +
    '<div class="tarjeta tinta-rojo" style="display:grid;gap:12px"><h2>' + esc(T.modos.cartas[0]) + '</h2><p>' + esc(T.modos.cartas[1]) + '</p><button class="btn" data-d="cartas">' + ico('jugar') + esc(T.empezar) + '</button></div>' +
    '<div class="tarjeta" style="display:grid;gap:12px"><h2>' + esc(T.areas.amigos[0]) + '</h2><p>' + esc(T.amigosCorto) + '</p><a class="btn" href="#amigos">' + ico('amigos') + esc(T.empezar) + '</a></div></div>', T.areas.desafios[0]);
  $('#main').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.d === 'dia') empezar({ ids: dia }, 'dia', true);
    if (b.dataset.d === 'comb') empezar({ modo: 'combinado', dificultad: 'mixta', n: 15 }, 'desafios');
    if (b.dataset.d === 'cartas') empezar({ modo: 'combinado', grupo: 'cartas', dificultad: 'mixta', n: 10 }, 'desafios');
  };
};

/* ---------- Duelo en familia: dos jugadores, un dispositivo, por turnos ---------- */
let duelo = null, nombresDuelo = ['', ''];
V.amigos = () => {
  const radio = (name, val, txt, chk) => '<label class="radio"><input type="radio" name="' + name + '" value="' + esc(val) + '"' + (chk ? ' checked' : '') + '><span class="marca-r"></span><span><b>' + esc(txt) + '</b></span></label>';
  vista('amigos', '<div class="cab"><div><h1>' + esc(T.areas.amigos[0]) + '</h1><p class="muted">' + esc(T.dueloSub) + '</p></div></div>' +
    '<form id="f-duelo" class="grid" style="gap:24px" novalidate><div class="grid dos duelo-jug">' +
    [0, 1].map(k => '<label class="campo jug-' + k + '" for="d-n' + k + '">' + esc(T.apodoDe.replace('{n}', k ? T.jugador2 : T.jugador1)) +
      '<input id="d-n' + k + '" maxlength="20" autocomplete="off" value="' + esc(nombresDuelo[k]) + '" placeholder="' + esc(k ? T.jugador2 : T.jugador1) + '"></label>').join('') + '</div>' +
    '<fieldset><legend>' + esc(T.porJugador) + '</legend><div class="segm">' + [3, 5, 10].map(n => radio('n', n, String(n), n === 5)).join('') + '</div></fieldset>' +
    '<fieldset id="fs-dif"><legend>' + esc(T.dificultad) + '</legend><div class="segm">' + radio('dif', 'mixta', T.mixta, true) + Object.keys(DIF).map(k => radio('dif', k, DIF[k], false)).join('') + '</div></fieldset>' +
    '<p class="muted">' + esc(T.dueloNoXP) + '</p>' +
    '<div class="fila"><button class="btn grande" type="submit" id="b-duelo">' + ico('amigos') + esc(T.empezarDuelo) + '</button></div></form>' +
    '<div class="tarjeta tinta-verde" style="display:grid;gap:12px"><h2>' + ico('candado') + ' ' + esc(T.amigosSeguro) + '</h2><ul class="saber">' + T.amigosReglas.map(r => '<li>' + ico('ok') + '<span>' + esc(r) + '</span></li>').join('') + '</ul></div>', T.areas.amigos[0]);
  $('#f-duelo').onsubmit = ev => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    nombresDuelo = [M.limpiarAlias($('#d-n0').value), M.limpiarAlias($('#d-n1').value)];
    const o = { porJugador: +fd.get('n'), dificultad: fd.get('dif'), modo: 'combinado' };
    if (!navigator.onLine) o.sinImagenes = true;
    duelo = M.nuevoDuelo(BANCO, [nombresDuelo[0] || T.jugador1, nombresDuelo[1] || T.jugador2], o);
    duelo.respondida = false;
    location.hash = 'duelo';
  };
};
const marcadorDuelo = () => '<div class="duelo-marcador">' + duelo.jugadores.map((j, k) => '<div class="dj jug-' + k + (k === M.turnoDuelo(duelo) && !duelo.respondida && duelo.i < duelo.preguntas.length ? ' activo' : '') + '"><b>' + esc(j.nombre) + '</b><span>' + num(j.puntos) + ' ' + esc(j.puntos === 1 ? T.punto : T.puntos) + '</span></div>').join('') + '</div>';
V.duelo = () => {
  if (!duelo) { location.replace('#amigos'); return; }
  if (duelo.i >= duelo.preguntas.length && !duelo.respondida) return resultadoDuelo();
  const idx = duelo.respondida ? duelo.i - 1 : duelo.i, q = duelo.preguntas[idx], k = idx % 2, jug = duelo.jugadores[k];
  const letras = q.tipo === 'vf' ? ['V', 'F'] : ['A', 'B', 'C', 'D'];
  vista('duelo', '<div class="juego"><div class="juego-top"><button class="btn-ico" id="b-salir" aria-label="' + esc(T.salir) + '">' + ico('atras') + '</button>' +
    '<div class="info"><span>' + esc(T.preguntaN.replace('{i}', idx + 1).replace('{n}', duelo.preguntas.length)) + '</span>' +
    '<div class="barra" role="progressbar" aria-label="' + esc(T.avance) + '" aria-valuemin="0" aria-valuemax="' + duelo.preguntas.length + '" aria-valuenow="' + idx + '"><i style="width:' + Math.round(idx / duelo.preguntas.length * 100) + '%"></i></div></div></div>' +
    marcadorDuelo() +
    '<p class="turno jug-' + k + '">' + ico('amigos') + esc(T.turnoDe.replace('{n}', jug.nombre)) + '</p>' +
    '<section class="pregunta ' + catTinta(q.categoria) + '" aria-labelledby="enun"><div class="meta"><span class="pill">' + esc(q.categoria) + '</span><span class="pill">' + esc(DIF[q.dificultad]) + '</span></div>' +
    (silueta(q) ? '<figure class="silueta"><img id="q-img" class="es-silueta" src="' + esc(q.imagen.url) + '" alt="' + esc(T.siluetaAlt) + '" width="200" height="200" decoding="async"><figcaption id="q-img-err" hidden>' + esc(T.siluetaError.replace('{n}', q.imagen.especie)) + '</figcaption></figure>' : '') +
    '<h1 id="enun" tabindex="-1">' + esc(q.enunciado) + '</h1>' +
    (E.config.voz && vozDisponible() ? '<div><button class="btn sec" id="b-voz">' + ico('voz') + esc(T.escuchar) + '</button></div>' : '') + '</section>' +
    '<div class="juego-lado">' + respuestasHTML(q, letras) +
    '<div id="devol" aria-live="polite"></div></div></div>', T.areas.amigos[0]);
  activarImagenes(); const im = $('#q-img'); if (im) im.onerror = () => { im.hidden = true; $('#q-img-err').hidden = false; };
  $('#main').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'b-salir') return confirmar(T.salirT, T.salirDueloD, T.salirSi, () => { duelo = null; location.hash = 'amigos'; });
    if (b.id === 'b-voz') return hablar(leerPregunta(q, letras));
    if (b.id === 'b-seguir') { duelo.respondida = false; render(); return; }
    if (b.classList.contains('resp') && !b.disabled && !duelo.respondida) elegirDuelo(q, +b.dataset.k);
  };
  window.scrollTo(0, 0); $('#enun').focus({ preventScroll: true });
};
function elegirDuelo(q, k) {
  const r = M.responderDuelo(duelo, k);
  duelo.respondida = true;
  sonar(r.correcta);
  document.querySelectorAll('.resp').forEach(b => {
    const j = +b.dataset.k; b.disabled = true; b.setAttribute('aria-disabled', 'true');
    if (j === q.correcta) { b.classList.add('es-ok'); b.querySelector('.estado').innerHTML = ico('ok') + esc(T.correcta); }
    else if (j === k) { b.classList.add('es-mal'); b.querySelector('.estado').innerHTML = ico('mal') + esc(T.tuRespuesta); }
    else b.classList.add('apagada');
  });
  mostrarNombres(); const im = $('#q-img'); if (im) { im.classList.remove('es-silueta'); im.alt = q.opciones[q.correcta]; }
  const m = document.querySelector('.duelo-marcador'); if (m) m.outerHTML = marcadorDuelo();
  const sig = duelo.jugadores[M.turnoDuelo(duelo)].nombre;
  $('#devol').innerHTML = '<div class="devolucion aparece"><h2>' + ico(r.correcta ? 'ok' : 'bombilla') + esc(r.correcta ? T.bien[Math.floor(Math.random() * T.bien.length)] : T.casi) + '<span class="sr">.</span></h2>' +
    (r.correcta ? '' : '<p><b>' + esc(T.laCorrecta) + ':</b> ' + esc(q.opciones[q.correcta]) + '</p>') + '<p>' + esc(q.explicacion) + '</p>' +
    '<p class="fuente">' + esc(T.fuente) + ': <a href="' + esc(q.fuente.url) + '" rel="noopener">' + esc(q.fuente.nombre) + '</a></p>' +
    '<div class="fila acciones-juego"><button class="btn" id="b-seguir">' + esc(r.terminado ? T.verGanador : T.siguienteTurno.replace('{n}', sig)) + '</button></div></div>';
  verDevolucion();
}
function resultadoDuelo() {
  const g = M.ganadorDuelo(duelo), porId = id => BANCO.find(x => x.id === id);
  if (!duelo.contado) { duelo.contado = true; E.duelos = (E.duelos || 0) + 1; const nuevas = M.revisarMedallas(E, BANCO); guardar(); if (nuevas.length) avisar(T.nuevaMedalla + ' ' + nuevas.map(m => m.nombre).join(', ')); }
  vista('duelo', '<div class="cab"><div><h1 id="t-res" tabindex="-1">' + esc(g < 0 ? T.empateDuelo : T.ganaDuelo.replace('{n}', duelo.jugadores[g].nombre)) + '</h1><p class="muted">' + esc(T.dueloResSub) + '</p></div></div>' +
    '<div class="marcador">' + duelo.jugadores.map((j, k) => '<div class="dato jug-' + k + (g === k ? ' gano' : '') + '"><b>' + num(j.puntos) + '</b><span>' + esc(j.nombre) + '</span></div>').join('') + '</div>' +
    '<div class="fila"><button class="btn" id="b-revancha">' + ico('jugar') + esc(T.revancha) + '</button><a class="btn sec" href="#amigos">' + ico('amigos') + esc(T.cambiarJugadores) + '</a><a class="btn suave" href="#inicio">' + ico('inicio') + esc(T.volverInicio) + '</a></div>' +
    '<section class="grid" aria-labelledby="t-rep"><h2 id="t-rep">' + esc(T.loQueVimos) + '</h2><ol class="repaso">' + duelo.respuestas.map(r => {
      const q = porId(r.id);
      return '<li><b>' + esc(duelo.jugadores[r.jugador].nombre) + ': ' + esc(q.enunciado) + '</b><span class="' + (r.correcta ? 'ok' : 'mal') + '">' + (r.correcta ? ico('ok') + ' ' + esc(T.respondisteBien) : ico('mal') + ' ' + esc(T.laCorrecta) + ': ' + esc(q.opciones[q.correcta])) + '</span><span>' + esc(q.explicacion) + '</span></li>';
    }).join('') + '</ol></section>', T.areas.amigos[0]);
  $('#b-revancha').onclick = () => { duelo = M.nuevoDuelo(BANCO, duelo.jugadores.map(j => j.nombre), duelo.opciones); duelo.respondida = false; render(); };
  $('#t-res').focus();
}

V.medallas = () => {
  const lista = M.progresoMedallas(E, BANCO), g = lista.filter(m => m.ganada).length;
  vista('medallas', '<div class="cab"><div><h1>' + esc(T.nav.medallas) + '</h1><p class="muted">' + esc(T.medSub.replace('{g}', g).replace('{n}', lista.length)) + '</p></div></div>' +
    '<ul class="medallas" style="list-style:none;margin:0;padding:0">' + lista.map((m, i) => {
      const pct = Math.round(m.cuenta / m.meta * 100);
      return '<li class="medalla' + (m.ganada ? ' ganada' : '') + '">' + medallaSVG(i, m.ganada) + '<div><h2 style="font-size:1.1rem">' + esc(m.nombre) + '</h2><p class="estado-m">' +
        esc(m.ganada ? T.ganada : T.pendiente) + '</p><p style="font-size:.9375rem">' + esc(m.pista) + '</p>' +
        (m.ganada ? '' : '<div class="barra" role="progressbar" aria-label="' + esc(m.nombre) + '" aria-valuemin="0" aria-valuemax="' + m.meta + '" aria-valuenow="' + m.cuenta + '"><i style="width:' + pct + '%"></i></div><p style="font-size:.875rem">' + num(m.cuenta) + ' / ' + num(m.meta) + '</p>') + '</div></li>';
    }).join('') + '</ul><div class="tarjeta dip-aviso"><p>' + esc(T.diplomas) + '</p><a class="btn" href="#diploma">' + ico('ficha') + esc(T.verDiploma) + '</a></div>', T.nav.medallas);
};

/* Diploma imprimible: nivel, datos aprendidos, medallas y temas dominados. Solo el apodo, nada más. */
const fechaLarga = f => { try { return new Date(f + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return f; } };
V.diploma = () => {
  const d = M.diploma(E, BANCO, hoy());
  const lista = (arr, vacio) => arr.length ? '<ul class="dip-lista">' + arr.map(x => '<li>' + ico('estrella') + '<span>' + esc(x) + '</span></li>').join('') + '</ul>' : '<p class="muted">' + esc(vacio) + '</p>';
  vista('diploma', '<div class="cab no-imp"><div><h1>' + esc(T.diplomaT) + '</h1><p class="muted">' + esc(T.diplomaSub) + '</p></div></div>' +
    '<article class="diploma nv-' + d.indice + '" aria-labelledby="dip-t"><div class="dip-marco">' +
    '<div class="dip-cab">' + BRU + '<div><p class="dip-lema">' + esc(T.dipLema) + '</p><h2 id="dip-t" class="dip-titulo">' + esc(T.dipTitulo.replace('{nivel}', d.nivel)) + '</h2></div></div>' +
    '<p class="dip-para">' + esc(T.dipPara) + '</p><p class="dip-nombre">' + esc(d.apodo || T.dipSinApodo) + '</p>' +
    '<p class="dip-por">' + esc((d.aprendidas === 1 ? T.dipPor1 : T.dipPor).replace('{n}', num(d.aprendidas)).replace('{nivel}', d.nivel).replace('{xp}', num(d.xp))) + '</p>' +
    '<div class="dip-datos"><div><b>' + num(d.aprendidas) + '</b><span>' + esc(d.aprendidas === 1 ? T.datoAprendido : T.datosAprendidos) + '</span></div><div><b>' + num(d.medallas.length) + '</b><span>' + esc(d.medallas.length === 1 ? T.medalla1 : T.nav.medallas.toLowerCase()) + '</span></div><div><b>' + num(d.mejorRacha) + '</b><span>' + esc(T.mejorRachaPartida) + '</span></div></div>' +
    '<div class="dip-cols"><section aria-labelledby="dip-m"><h3 id="dip-m">' + esc(T.dipMedallas.replace('{g}', d.medallas.length).replace('{n}', d.totalMedallas)) + '</h3>' + lista(d.medallas, T.dipSinMedallas) + '</section>' +
    (d.dominadas.length ? '<section aria-labelledby="dip-d"><h3 id="dip-d">' + esc(T.dipDominadas) + '</h3>' + lista(d.dominadas, '') + '</section>' : '') + '</div>' +
    '<p class="dip-meta">' + esc(d.siguiente ? T.dipSiguiente.replace('{nivel}', d.siguiente) : T.dipMaximo) + '</p>' +
    '<div class="dip-pie"><div><span class="dip-linea">' + esc(fechaLarga(d.fecha)) + '</span><small>' + esc(T.dipFecha) + '</small></div><div><span class="dip-linea dip-firma">Bruni</span><small>' + esc(T.dipFirma) + '</small></div></div>' +
    '<p class="dip-nota">' + esc(T.dipNoIQ) + '</p></div></article>' +
    '<div class="fila no-imp"><button type="button" class="btn" id="b-imprimir">' + esc(T.dipImprimir) + '</button>' + (d.apodo ? '' : '<a class="btn sec" href="#ajustes">' + esc(T.dipApodo) + '</a>') + '<a class="btn sec" href="#medallas">' + esc(T.volver) + '</a></div>' +
    '<p class="muted no-imp">' + esc(T.dipComoPDF) + '</p>', T.diplomaT);
  $('#b-imprimir').onclick = () => { try { window.print(); } catch (e) { } };
};

/* ---------- Camino de aprendizaje desde cero ---------- */
const caminoArea = () => {
  const c = M.estadoCamino(E), act = c.find(x => x.estado === 'actual');
  return '<a class="area tinta-verde" href="#camino">' + ico('mapa') + '<span><b>' + esc(T.caminoT) + '</b><small>' +
    esc(act ? T.caminoVas.replace('{i}', act.indice + 1).replace('{n}', c.length).replace('{e}', act.nombre) : T.caminoListo) + '</small></span></a>';
};
V.camino = () => {
  const c = M.estadoCamino(E), hechas = c.filter(x => x.estado === 'hecha').length;
  const est = { hecha: T.etHecha, actual: T.etActual, bloqueada: T.etBloq };
  vista('camino', '<div class="cab"><div><h1>' + esc(T.caminoT) + '</h1><p class="muted">' + esc(T.caminoSub) + '</p></div></div>' +
    '<div class="barra" role="progressbar" aria-label="' + esc(T.caminoT) + '" aria-valuemin="0" aria-valuemax="' + c.length + '" aria-valuenow="' + hechas + '"><i style="width:' + Math.round(hechas / c.length * 100) + '%"></i></div>' +
    '<ol class="camino">' + c.map(x => {
      const cuerpo = '<span class="paso-num" aria-hidden="true">' + (x.estado === 'hecha' ? ico('ok') : x.estado === 'bloqueada' ? ico('candado') : x.indice + 1) + '</span><span><small>' + esc(T.etapaN.replace('{i}', x.indice + 1)) + ' · ' + esc(est[x.estado]) + '</small><b>' + esc(x.nombre) + '</b>' +
        (x.mejor ? '<small>' + esc(T.etMejor.replace('{m}', x.mejor)) + '</small>' : '') + '</span>';
      return '<li class="paso ' + x.estado + '"' + (x.estado === 'actual' ? ' aria-current="step"' : '') + '>' + (x.estado === 'bloqueada' ? '<div class="paso-in">' + cuerpo + '</div>' : '<a class="paso-in" href="#etapa-' + x.indice + '">' + cuerpo + '</a>') + '</li>';
    }).join('') + '</ol>', T.caminoT);
};
V.etapa = (_, n) => {
  const c = M.estadoCamino(E), x = c[n];
  if (!x) { location.replace('#camino'); return; }
  if (x.estado === 'bloqueada') {
    vista('etapa', '<div class="cab"><div><h1>' + esc(T.etapaN.replace('{i}', n + 1) + ': ' + x.nombre) + '</h1><p>' + esc(T.etBloqTxt) + '</p></div></div><a class="btn" href="#camino">' + ico('mapa') + esc(T.etVolverCamino) + '</a>', x.nombre);
    return;
  }
  const et = M.CAMINO[n], qs = M.etapaPreguntas(BANCO, et);
  vista('etapa', '<div class="cab"><div><a class="btn suave" href="#camino">' + ico('atras') + esc(T.etVolverCamino) + '</a></div></div>' +
    '<div class="cab"><div><p class="muted">' + esc(T.etapaN.replace('{i}', n + 1)) + ' · ' + esc(x.estado === 'hecha' ? T.etHecha : T.etActual) + '</p><h1>' + esc(x.nombre) + '</h1><p>' + esc(T.caminoIntros[et.id]) + '</p></div></div>' +
    '<section aria-labelledby="t-fichas" style="display:grid;gap:14px"><h2 id="t-fichas">' + esc(T.etFichas) + '</h2><ol class="fichas fichas-camino">' + qs.map(q =>
      '<li class="ficha"><span class="num">' + esc(q.subcategoria) + '</span><p>' + esc(M.textoFicha(q)) + '</p><p class="fuente">' + esc(T.fuente) + ': <a href="' + esc(q.fuente.url) + '" rel="noopener">' + esc(q.fuente.nombre) + '</a></p></li>').join('') + '</ol></section>' +
    '<div class="fila"><button class="btn" id="b-etapa">' + ico('jugar') + esc(T.etDesafio) + '</button>' + (E.config.voz && vozDisponible() ? '<button class="btn sec" id="b-voz-f">' + ico('voz') + esc(T.escuchar) + '</button>' : '') + '</div>', x.nombre);
  $('#b-etapa').onclick = () => empezar({ ids: M.mezclar(qs.map(q => q.id), Math.random), etapa: n }, 'camino');
  const v = $('#b-voz-f'); if (v) v.onclick = () => hablar(T.caminoIntros[et.id] + ' ' + qs.map(q => M.textoFicha(q)).join(' '));
};

/* ---------- Test de conocimiento (día 1 y repeticiones para medir el avance) ---------- */
let test = null;
const testArea = () => {
  const t = E.tests || [], u = t[t.length - 1];
  return '<a class="area tinta-amarillo' + (t.length ? '' : ' repaso-hoy') + '" href="#test">' + ico('progreso') + '<span><b>' + esc(t.length ? T.testT : T.testDia1) + '</b><small>' +
    esc(t.length ? T.testUltimo.replace('{a}', u.aciertos).replace('{n}', u.total) + ' ' + T.testOtra : T.testDia1Sub) + '</small></span></a>';
};
const nombreTema = id => seg(id).nombre;
V.test = () => {
  if (test && test.resultado) return testResultado();
  if (!test) {
    const t = E.tests || [];
    vista('test', '<div class="cab"><div><h1>' + esc(t.length ? T.testT : T.testDia1) + '</h1><p class="muted">' + esc(T.testSub) + '</p></div></div>' +
      '<div class="tarjeta" style="display:grid;gap:14px"><ul class="estrellas">' + M.RULETA.map(r => '<li style="--c:var(--celeste)">' + ico('estrella') + '<span>' + esc(r.nombre) + '<small>2 ' + esc(T.preguntas) + '</small></span></li>').join('') + '</ul>' +
      '<p>' + esc(T.testRepetir) + '</p>' + (t.length ? '<p><b>' + esc(T.testUltimo.replace('{a}', t[t.length - 1].aciertos).replace('{n}', t[t.length - 1].total)) + '</b></p>' : '') +
      '<div class="fila"><button class="btn" id="b-test">' + ico('jugar') + esc(T.testEmpezar) + '</button>' + (t.length ? '<a class="btn sec" href="#progreso">' + esc(T.testVerEvol) + '</a>' : '') + '</div></div>', T.testT);
    $('#b-test').onclick = () => { test = M.nuevoTest(BANCO, E); render(); };
    return;
  }
  const p = test.preguntas[test.i], q = p.q, n = test.preguntas.length, letras = q.tipo === 'vf' ? ['V', 'F'] : ['A', 'B', 'C', 'D'];
  const elegida = test.elegidas[test.i];
  vista('test', '<div class="juego"><div class="juego-top"><button class="btn-ico" id="b-salir" aria-label="' + esc(T.salir) + '">' + ico('atras') + '</button>' +
    '<div class="info"><span>' + esc(T.testT + ' · ' + T.preguntaN.replace('{i}', test.i + 1).replace('{n}', n)) + '</span>' +
    '<div class="barra" role="progressbar" aria-label="' + esc(T.avance) + '" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + test.i + '"><i style="width:' + Math.round(test.i / n * 100) + '%"></i></div></div></div>' +
    '<section class="pregunta ' + catTinta(q.categoria) + ' aparece" aria-labelledby="enun"><div class="fila" style="justify-content:space-between;align-items:flex-start">' + bruni(catIco(q.categoria)) + '' +
    '<div class="meta"><span class="pill">' + esc(nombreTema(p.tema)) + '</span></div></div>' +
    '<h1 id="enun" tabindex="-1">' + esc(q.enunciado) + '</h1>' +
    (E.config.voz && vozDisponible() ? '<div class="fila"><button class="btn sec" id="b-voz">' + ico('voz') + esc(T.escuchar) + '</button></div>' : '') + '</section>' +
    '<div class="juego-lado">' + respuestasHTML(q, letras) +
    '<div class="fila acciones-juego"><button class="btn" id="b-tsig"' + (elegida === undefined ? ' disabled' : '') + '>' + esc(test.i + 1 >= n ? T.testVerRes : T.testSiguiente) + '</button></div></div></div>', T.testT);
  const marcar = k => document.querySelectorAll('.resp').forEach(b => { const si = +b.dataset.k === k; b.classList.toggle('elegida', si); b.setAttribute('aria-pressed', si ? 'true' : 'false'); b.querySelector('.estado').textContent = si ? T.testElegida : ''; });
  document.querySelectorAll('.resp').forEach(b => b.setAttribute('aria-pressed', 'false'));
  if (elegida !== undefined) marcar(elegida);
  $('#main').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'b-salir') return confirmar(T.salirT, T.testSalirD, T.salirSi, () => { test = null; location.hash = 'inicio'; });
    if (b.id === 'b-voz') return hablar(leerPregunta(q, letras));
    if (b.classList.contains('resp')) { test.elegidas[test.i] = +b.dataset.k; marcar(+b.dataset.k); const s = $('#b-tsig'); s.disabled = false; return; }
    if (b.id === 'b-tsig') {
      if (test.elegidas[test.i] === undefined) return;
      if (test.i + 1 >= n) { test.resultado = M.terminarTest(E, test, hoy()); test.nuevas = M.revisarMedallas(E, BANCO); guardar(); pintarMarco('test'); }
      else test.i++;
      render();
    }
  };
  window.scrollTo(0, 0); $('#enun').focus({ preventScroll: true });
};
function testResultado() {
  const r = test.resultado, ev = M.evolucionTests(E);
  const msg = ev.cantidad === 1 ? T.testResPrimero : ev.mejora > 0 ? T.testResMejor.replace('{d}', ev.mejora) : ev.mejora === 0 ? T.testResIgual : T.testResMenos;
  vista('test', '<section class="tarjeta test-res" aria-labelledby="t-res">' + BRU + '<h1 id="t-res" tabindex="-1">' + esc(T.testRes.replace('{a}', r.aciertos).replace('{n}', r.total)) + '</h1><p>' + esc(msg) + '</p>' +
    (test.nuevas && test.nuevas.length ? '<p class="gana-estrella">' + ico('medallas') + esc(T.nuevaMedalla) + ' ' + test.nuevas.map(m => esc(m.nombre)).join(', ') + '</p>' : '') + '</section>' +
    '<section class="tarjeta" style="display:grid;gap:12px" aria-labelledby="t-tema"><h2 id="t-tema">' + esc(T.testPorTema) + '</h2><ul class="cat-prog">' + M.RULETA.map(sg => {
      const v = r.temas[sg.id];
      return '<li><div class="l"><span>' + esc(sg.nombre) + '</span><span>' + v[0] + ' / ' + v[1] + '</span></div><div class="barra" role="progressbar" aria-label="' + esc(sg.nombre) + '" aria-valuemin="0" aria-valuemax="' + v[1] + '" aria-valuenow="' + v[0] + '"><i style="width:' + Math.round(v[0] / (v[1] || 1) * 100) + '%"></i></div></li>';
    }).join('') + '</ul></section>' +
    '<div class="fila"><a class="btn" href="#progreso">' + ico('progreso') + esc(T.testVerEvol) + '</a><a class="btn sec" href="#inicio">' + esc(T.volverInicio) + '</a></div>' +
    '<section aria-labelledby="t-tresp" style="display:grid;gap:12px"><h2 id="t-tresp">' + esc(T.testRespuestas) + '</h2><ol class="repaso">' + test.preguntas.map((p, i) => {
      const q = p.q, ok = test.elegidas[i] === q.correcta;
      return '<li><b>' + esc(q.enunciado) + '</b><span class="' + (ok ? 'ok' : 'mal') + '">' + (ok ? ico('ok') + ' ' + esc(T.respondisteBien) : ico('mal') + ' ' + esc(T.testTuRespuesta) + ': ' + esc(q.opciones[test.elegidas[i]]) + '. ' + esc(T.laCorrecta) + ': ' + esc(q.opciones[q.correcta])) + '</span><span>' + esc(q.explicacion) + '</span></li>';
    }).join('') + '</ol></section>', T.testT);
  $('#main').onclick = ev => { if (ev.target.closest('a')) test = null; };
  $('#t-res').focus();
}
/* Progreso: gráfico de barras de cada test (correctas de 12) y comparación por tema entre el primero y el último. */
const evolucionHTML = () => {
  const ev = M.evolucionTests(E);
  if (!ev) return '<section class="tarjeta" style="display:grid;gap:12px" aria-labelledby="t-evol"><h2 id="t-evol">' + esc(T.evolT) + '</h2><p>' + esc(T.evolVacio) + '</p><a class="btn" href="#test">' + ico('jugar') + esc(T.evolHacer) + '</a></section>';
  const t = (E.tests || []).slice(-8), W = 288, H = 160, bw = Math.min(30, (W - 40) / t.length - 8);
  const barras = t.map((x, i) => { const h = Math.round(x.aciertos / x.total * (H - 40)), cx = 30 + (i + .5) * ((W - 40) / t.length);
    return '<rect x="' + (cx - bw / 2) + '" y="' + (H - 22 - h) + '" width="' + bw + '" height="' + h + '" rx="4" fill="#7B5CFF"/><text x="' + cx + '" y="' + (H - 26 - h) + '" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">' + x.aciertos + '</text>' +
      '<text x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle" font-size="14" fill="currentColor">' + esc(x.fecha.slice(8, 10) + '/' + x.fecha.slice(5, 7)) + '</text>'; }).join('');
  return '<section class="tarjeta" style="display:grid;gap:14px" aria-labelledby="t-evol"><h2 id="t-evol">' + esc(T.evolT) + '</h2>' +
    '<p><b>' + esc(T.evolResumen.replace('{p}', ev.primero.aciertos).replace('{u}', ev.ultimo.aciertos).replace(/\{n\}/g, ev.ultimo.total)) + '</b></p>' +
    '<svg class="evol-graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(T.evolGrafico + ': ' + t.map(x => x.fecha + ' ' + x.aciertos + '/' + x.total).join(', ')) + '"><line x1="24" y1="' + (H - 22) + '" x2="' + (W - 6) + '" y2="' + (H - 22) + '" stroke="currentColor" stroke-width="2"/>' + barras + '</svg>' +
    '<table class="evol-tabla"><caption class="sr">' + esc(T.testPorTema) + '</caption><thead><tr><th scope="col">' + esc(T.evolTema) + '</th><th scope="col">' + esc(T.evolPrimero) + '</th><th scope="col">' + esc(T.evolUltimo) + '</th></tr></thead><tbody>' +
    M.RULETA.map(sg => { const v = ev.temas[sg.id]; return '<tr><th scope="row">' + esc(sg.nombre) + '</th><td>' + v.primero + ' / ' + v.total + '</td><td>' + v.ultimo + ' / ' + v.total + (v.ultimo > v.primero ? ' ' + ico('ok') : '') + '</td></tr>'; }).join('') +
    '</tbody></table><a class="btn sec" href="#test">' + ico('jugar') + esc(T.testOtra) + '</a></section>';
};

V.progreso = () => {
  const nv = M.nivelDe(E.xp), est = M.estadisticas(E, BANCO);
  const etiqueta = { nueva: T.estNueva, dominada: T.estDominada, practicar: T.estPracticar, 'en-curso': T.estCurso };
  vista('progreso', '<div class="cab"><div><h1>' + esc(T.nav.progreso) + '</h1><p class="muted">' + esc(T.progSub) + '</p></div></div>' +
    '<div class="marcador"><div class="dato tinta-amarillo"><b>' + num(E.xp) + '</b><span>XP</span></div><div class="dato tinta-celeste"><b>' + num(aprendidas()) + ' / ' + num(BANCO.length) + '</b><span>' + esc(T.datosAprendidos) + '</span></div><div class="dato tinta-verde"><b>' + num(E.partidas) + '</b><span>' + esc(T.partidas) + '</span></div></div>' +
    evolucionHTML() +
    '<div class="grid dos"><section class="tarjeta" style="display:grid;gap:14px" aria-labelledby="t-niv"><h2 id="t-niv">' + esc(T.niveles) + '</h2>' + nivelHTML() + '<ol class="escalera">' +
    M.NIVELES.map((n, i) => '<li class="' + (i === nv.indice ? 'actual' : i < nv.indice ? 'hecho' : '') + '"' + (i === nv.indice ? ' aria-current="step"' : '') + '><span>' + (i < nv.indice ? ico('ok') : '') + ' ' + esc(n.nombre) + '</span><span>' + num(n.xp) + ' XP</span></li>').join('') + '</ol>' +
    '<p class="muted">' + esc(T.xpRegla) + '</p></section>' +
    '<section class="tarjeta" style="display:grid;gap:14px" aria-labelledby="t-cat"><h2 id="t-cat">' + esc(T.porCategoria) + '</h2><ul class="cat-prog">' + est.map(c => {
      const pct = Math.round(c.aprendidas / c.total * 100);
      return '<li><div class="l"><span>' + esc(c.categoria) + '</span><span>' + esc(etiqueta[c.estado]) + ' · ' + c.aprendidas + ' / ' + c.total + '</span></div><div class="barra" role="progressbar" aria-label="' + esc(c.categoria) + '" aria-valuemin="0" aria-valuemax="' + c.total + '" aria-valuenow="' + c.aprendidas + '"><i style="width:' + pct + '%"></i></div></li>';
    }).join('') + '</ul><p class="muted">' + esc(T.noIQ) + '</p></section></div><div class="tarjeta dip-aviso"><p>' + esc(T.diplomas) + '</p><a class="btn" href="#diploma">' + ico('ficha') + esc(T.verDiploma) + '</a></div>', T.nav.progreso);
};

V.ajustes = () => {
  const c = E.config;
  const sw = (id, t, s, on) => '<label class="interruptor" for="' + id + '"><span><b>' + esc(t) + '</b><small>' + esc(s) + '</small></span><input type="checkbox" role="switch" id="' + id + '"' + (on ? ' checked' : '') + '></label>';
  const seg = (name, val, txt, chk) => '<label class="radio"><input type="radio" name="' + name + '" value="' + val + '"' + (chk ? ' checked' : '') + '><span class="marca-r"></span><span><b>' + esc(txt) + '</b></span></label>';
  vista('ajustes', '<div class="cab"><div><h1>' + esc(T.areas.familia[0]) + '</h1><p class="muted">' + esc(T.ajSub) + '</p></div></div>' +
    '<form class="ajustes" id="f-aj" novalidate><label class="campo" for="a-alias">' + esc(T.alias) + '<input id="a-alias" maxlength="20" autocomplete="off" value="' + esc(E.alias) + '" placeholder="' + esc(T.aliasPh) + '"></label><p class="muted" style="margin-top:-8px">' + esc(T.aliasNota) + '</p>' +
    sw('a-voz', T.voz, vozDisponible() ? T.vozSub : T.vozNo, c.voz) + sw('a-anim', T.animaciones, T.animSub, c.animaciones) + sw('a-son', T.sonidos, T.sonSub, c.sonidos) +
    '<fieldset><legend>' + esc(T.tamano) + '</legend><div class="segm">' + seg('texto', 'normal', T.tNormal, c.texto === 'normal') + seg('texto', 'grande', T.tGrande, c.texto === 'grande') + seg('texto', 'enorme', T.tEnorme, c.texto === 'enorme') + '</div></fieldset>' +
    '<fieldset><legend>' + esc(T.tema) + '</legend><div class="segm">' + seg('tema', 'auto', T.temaAuto, c.tema === 'auto') + seg('tema', 'light', T.temaClaro, c.tema === 'light') + seg('tema', 'dark', T.temaOscuro, c.tema === 'dark') + '</div></fieldset>' +
    '<div class="tarjeta" style="display:grid;gap:12px"><h2>' + esc(T.privacidad) + '</h2><p>' + esc(T.privTxt) + '</p><button type="button" class="btn sec" id="a-borrar">' + esc(T.borrar) + '</button></div></form>', T.areas.familia[0]);
  const f = $('#f-aj');
  f.onsubmit = e => e.preventDefault();
  f.onchange = () => {
    const fd = new FormData(f);
    E.alias = M.limpiarAlias($('#a-alias').value);
    Object.assign(E.config, { voz: $('#a-voz').checked, animaciones: $('#a-anim').checked, sonidos: $('#a-son').checked, texto: fd.get('texto'), tema: fd.get('tema') });
    guardar(); aplicarConfig(); pintarMarco('ajustes'); avisar(T.guardado);
  };
  $('#a-borrar').onclick = () => confirmar(T.borrarT, T.borrarD, T.borrarSi, () => { Almacen.borrar(); E = M.estadoInicial(); guardar(); aplicarConfig(); avisar(T.borrado); location.hash = 'inicio'; render(); });
};

/* ---------- enrutador ---------- */
function render() {
  const h = (location.hash || '#inicio').slice(1);
  const m = h.match(/^([a-z]+)(?:-(\d+))?$/);
  let nombre = m && V[m[1]] ? m[1] : 'inicio';
  const param = m && m[2] !== undefined ? CATEGORIAS[+m[2]] : null;
  if (nombre !== 'partida' && vozDisponible()) try { speechSynthesis.cancel(); } catch (e) { }
  $('#main').onclick = null;
  pintarMarco(nombre);
  V[nombre](param, m && m[2] !== undefined ? +m[2] : null);
  if (nombre !== 'partida' && nombre !== 'resultado' && nombre !== 'duelo' && !(nombre === 'test' && test)) { const t = $('#main h1'); if (t && render.previo !== undefined) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } window.scrollTo(0, 0); }
  render.previo = nombre;
}
window.addEventListener('hashchange', render);
aplicarConfig();
render();
}
