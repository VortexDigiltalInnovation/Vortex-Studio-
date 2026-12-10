/* Vortex Study — Service Worker
   Offline-first per la shell; rete per le chiamate AI/Wikipedia/proxy.
   Strategia:
   - navigate + file /vs/ (js/css): network-first → niente mix vecchio/nuovo
   - font, avatar, icone, CDN: cache-first + aggiornamento in background
   - tutto il resto (Gemini, Worker, ecc.): solo rete
   Laboratori math/grammar: NON in precache (lazy via vs/lab-loader.js).
   Restano in cache runtime al primo uso grazie al network-first su /vs/.
*/
const VERSION = 'vortex-study-v42.9ae-android-flow';

const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/logo-symbol.png',
  './vs/vortex-base.css', './vs/vortex.css',
  './vs/reorg.js', './vs/icons.js', './vs/voice.js', './vs/lab-loader.js', './vs/android-adapt.js',
  './vs/modules/map-core.js', './vs/modules/curriculum.js',
  './vs/modules/scanner.js', './vs/modules/hub.js', './vs/modules/kids.js',
  './vs/modules/ai-engine.js', './vs/modules/lesson-library.js', './vs/modules/summary-lab.js',
  './vs/modules/images.js', './vs/modules/next-ai-voice.js',
  './vs/modules/legacy-shell.js',
  './vs/intro.js', './vs/modules/pagefigs.js', './vs/migrate.js',
  './vs/core.js', './vs/caps.js', './vs/level.js', './vs/tutor.js', './vs/shell.js',
  './vs/sync-config.js', './vs/gestures.js', './vs/studio.js', './vs/navhide.js',
  './vs/sync.js', './vs/syncui.js',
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
      .then(c => c.addAll(SHELL))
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

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const same = url.origin === location.origin;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(new Request(req, { cache: 'no-cache' }))
        .then(r => {
          const cp = r.clone();
          caches.open(VERSION).then(c => c.put('./index.html', cp));
          return r;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  const isVS = same && url.pathname.indexOf('/vs/') !== -1 && !/\.woff2$/.test(url.pathname);
  if (isVS) {
    e.respondWith(
      fetch(new Request(req, { cache: 'no-cache' }))
        .then(r => {
          if (r && r.ok) {
            const cp = r.clone();
            caches.open(VERSION).then(c => c.put(req, cp));
          }
          return r;
        })
        .catch(() => caches.match(req))
    );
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
