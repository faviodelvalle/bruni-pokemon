/* BRUNI Pokémon · service worker: funciona sin conexión.
   Núcleo precargado; colecciones e imágenes se guardan al usarlas (o con "Guardar todo"). */
const VERSION = 'bruni-0.20.0';
const NUCLEO = ['./', 'index.html', 'manifest.webmanifest', 'fuentes/fredoka.woff2', 'fuentes/nunito.woff2', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'iq/index.html', 'datos/pokedex.json', 'datos/colecciones.json', 'datos/indice-cartas.json', 'datos/historia.json', 'datos/japon.json', 'datos/glosario.json', 'datos/curiosidades.json', 'datos/precios-ids.json', 'datos/digital.json',
  ...['playa-h', 'playa-v', 'fondos/inicio-h', 'fondos/inicio-v', 'fondos/pokedex-v', 'bruni-hola', 'bruni-piensa', 'bruni-sorpresa', 'bruni-festeja', 'bruni-guino', 'bruni-explora', 'bruni-lee', 'bruni-triste'].map(n => `ilus/${n}.webp`)];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(NUCLEO.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bruni-') && !k.startsWith('bruni-datos') && k !== 'bruni-imagenes-v2' && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Ilustraciones de la Pokédex (con CORS: se puede comprobar que llegaron bien) → primero la copia guardada.
  if (/raw\.githubusercontent\.com\/PokeAPI\/sprites/.test(url.href)) { e.respondWith(primeroCache(req, 'bruni-imagenes-v2')); return; }
  // Imágenes de cartas: respuesta opaca (no se puede saber si es un error). Primero la red, sin guardarla sola;
  // si no hay conexión, la copia que el usuario guardó con «Guardar imágenes».
  if (/images\.pokemontcg\.io|images\.scrydex\.com/.test(url.href)) { e.respondWith(fetch(req).catch(() => caches.open('bruni-imagenes-v2').then(c => c.match(req, { ignoreSearch: true })).then(r => r || new Response('', { status: 504 })))); return; }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/datos/cartas/')) { e.respondWith(cartasVersionadas(req)); return; }
  if (url.pathname.includes('/escaner/') || url.pathname.includes('/ocr/')) { e.respondWith(primeroCache(req, 'bruni-datos-v1')); return; }
  // Núcleo: primero la red (para recibir actualizaciones), si no hay conexión, la copia guardada.
  e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
async function primeroCache(req, nombre) {
  const c = await caches.open(nombre); const g = await c.match(req); if (g) return g;
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }
  catch (e) { return new Response('', { status: 504 }); }
}
// Cartas: cada archivo se pide con su versión (?v=…). La versión exacta sale de la copia guardada; si cambió, se baja la nueva
// y reemplaza a la anterior. Si no hay conexión, sirve la que haya, aunque sea anterior.
async function cartasVersionadas(req) {
  const c = await caches.open('bruni-datos-v1'); const g = await c.match(req); if (g) return g;
  try { const r = await fetch(req); if (r.ok) { const copia = r.clone(); await c.delete(req, { ignoreSearch: true }); await c.put(req, copia); return r; } } catch (e) { }
  return (await c.match(req, { ignoreSearch: true })) || new Response('', { status: 504 });
}
