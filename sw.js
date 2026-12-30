/* Vortex Study — Service Worker
   Offline-first per la shell; rete per le chiamate AI/Wikipedia/proxy.
   Strategia:
   - navigate + file /vs/ (js/css): network-first → niente mix vecchio/nuovo
   - font, avatar, icone, CDN: cache-first + aggiornamento in background
   - tutto il resto (Gemini, Worker, ecc.): solo rete
   Laboratori math/grammar: caricati lazy (vs/lab-loader.js) ma presenti in precache, quindi funzionano offline subito.
   Network-first con timeout: con rete lenta si serve la copia in cache invece di restare bloccati.
*/
// Versione: UNICA fonte in vs/version.js (importata anche dall'app). Il browser confronta anche i file importati,
// quindi cambiare version.js basta per far installare un nuovo service worker.
importScripts('./vs/version.js');
const VERSION = 'vortex-study-v' + self.VS_VERSION;
// Rete lenta: se esiste già una copia in cache, dopo questo tempo si usa quella (la rete continua e aggiorna la cache per la volta dopo).
const NET_TIMEOUT_MS = 3000;

const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/logo-symbol.png',
  './vs/ui/logo.webp', './vs/ui/scan.webp', './vs/ui/tutor.webp', './vs/ui/math.webp', './vs/ui/maps.webp', './vs/ui/drago.webp', './vs/ui/m-scan.webp', './vs/ui/m-tutor.webp', './vs/ui/m-math.webp', './vs/ui/m-maps.webp', './vs/ui/m-drago.webp', './vs/ui/m-fur.webp', './vs/ui/p-scan.webp', './vs/ui/p-drago.webp', './vs/ui/p-math.webp', './vs/ui/p-heart.webp', './vs/ui/k-damask.webp', './vs/base.css',  './vs/theme.css', 
  './vs/reorg.js', './vs/icons.js', './vs/voice.js', './vs/lab-loader.js', './vs/profile.js', './vs/android-adapt.js',
  './vs/modules/map-core.js', './vs/modules/curriculum.js', './vs/modules/filosofia-lessons.js',
  './vs/modules/scanner-data.js', './vs/modules/scanner-logic.js', './vs/modules/scanner.js', './vs/modules/topic-lessons.js', './vs/modules/ai-map.js', './vs/modules/hub.js', './vs/modules/kids-data.js', './vs/modules/kids.js',
  './vs/modules/ai-engine.js', './vs/modules/lesson-library.js', './vs/modules/summary-lab.js',
  './vs/modules/images.js', './vs/modules/next-ai-voice.js',
  './vs/modules/legacy-shell.js',
  './vs/intro.js', './vs/modules/pagefigs.js', './vs/modules/enhance.js', './vs/modules/wow.js', './vs/modules/ar-pop.js', './vs/modules/ar-concepts.js', './vs/migrate.js',
  './vs/core.js', './vs/caps.js', './vs/level.js', './vs/tutor.js', './vs/shell.js',
  './vs/version.js', './vs/log.js', './vs/esc.js', './vs/sync-config.js', './vs/worker-config.js', './vs/gestures.js', './vs/studio.js', './vs/navhide.js',
  './vs/sync.js', './vs/syncui.js',
  './vs/stability.css', './vs/modules/lesson-exercises.js', './vs/modules/guide.js', './vs/modules/algor-math-engine.js', './vs/modules/math-lab.js', './vs/modules/grammar-lab.js', './vs/modules/kitchen-lab.js', './vs/modules/sport-lab.js',   // laboratori: ora disponibili offline anche al primo uso
  './vs/vendor/jsonrepair-3.15.0.min.js',
  './vs/fonts/unbounded-latin-500-normal.woff2',
  './vs/fonts/unbounded-latin-700-normal.woff2',
  './vs/fonts/unbounded-latin-800-normal.woff2',
  './vs/fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  './vs/fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  './vs/chars/prof-leo.webp', './vs/chars/luna.webp', './vs/chars/uovo.webp',
  './vs/chars/gufo.webp', './vs/chars/drago.webp', './vs/chars/volpe.webp',
  './vs/chars/panda.webp', './vs/chars/robot.webp', './vs/chars/unicorno.webp',
  './vs/chars/gatto.webp', './vs/chars/drago-adulto.webp', './vs/chars/unicorno-adulto.webp'
];

const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'esm.sh', 'esm.run', 'js.puter.com'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      // File per file: se uno manca (404) gli altri vengono comunque messi in cache, invece di perdere tutta la precache.
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))).then(r => { const bad = SHELL.filter((u, i) => r[i].status === 'rejected'); if (bad.length) console.warn('[sw] precache: file non scaricati', bad); }))
      .then(() => self.skipWaiting())
      .catch(err => console.warn('[sw] install cache failed', err))
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
      .catch(err => console.warn('[sw] activate cleanup failed', err))
  );
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

function netFirst(fetchReq, keys) {
  const net = fetch(fetchReq).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(keys[0], cp)); }
    return r;
  });
  net.catch(() => {});   // evita "unhandled rejection" se si risponde con la cache
  const lookup = keys.reduce((p, k) => p.then(hit => hit || caches.match(k)), Promise.resolve());
  return lookup.then(hit => {
    if (!hit) return net;                                   // niente cache: tocca aspettare la rete
    return Promise.race([
      net.then(r => (r && r.ok) ? r : hit, () => hit),      // rete ok → fresca; errore/offline → cache
      new Promise(res => setTimeout(() => res(hit), NET_TIMEOUT_MS))
    ]);
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const same = url.origin === location.origin;

  if (req.mode === 'navigate') {
    e.respondWith(netFirst(new Request(req, { cache: 'no-cache' }), ['./index.html', './']));
    return;
  }

  const isVS = same && url.pathname.indexOf('/vs/') !== -1 && !/\.woff2$/.test(url.pathname);
  if (isVS) {
    e.respondWith(netFirst(new Request(req, { cache: 'no-cache' }), [req]));
    return;
  }

  if (same || CDN.includes(url.hostname)) {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req)
          .then(r => {
            if (r && (r.ok || r.type === 'opaque')) {
              const cp = r.clone();
              caches.open(VERSION).then(c => c.put(req, cp));
            }
            return r;
          })
          .catch(() => hit);
        return hit || net;
      })
    );
  }
});
