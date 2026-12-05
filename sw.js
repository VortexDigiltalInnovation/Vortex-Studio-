/* Vortex Study — Service Worker (offline-first per la shell, rete per le AI) */
const VERSION = 'vortex-study-v41.86-fissa-unificata';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/logo.png', './icons/logo-symbol.png', './vs/design.css', './vs/reorg.css', './vs/reorg.js', './vs/icons.js', './vs/voice.js', './vs/modules/map-core.js', './vs/modules/curriculum.js', './vs/modules/scanner.js', './vs/modules/hub.js', './vs/modules/kids.js', './vs/modules/ai-engine.js', './vs/modules/lesson-library.js', './vs/modules/summary-lab.js', './vs/modules/images.js', './vs/modules/next-ai-voice.js', './vs/modules/math-lab.js', './vs/modules/grammar-lab.js', './vs/modules/legacy-shell.js', './vs/orbita-ext.css', './vs/tutorbar.css', './vs/polish.css', './vs/redesign.css', './vs/intro.js', './vs/modules/pagefigs.js', './vs/migrate.js', './vs/core.js', './vs/caps.js', './vs/level.js', './vs/tutor.js', './vs/shell.js', './vs/sync-config.js', './vs/gestures.js','./vs/studio.js', './vs/sync.js', './vs/syncui.js', './vs/vendor/jsonrepair-3.15.0.min.js',
  './vs/fonts/unbounded-latin-500-normal.woff2', './vs/fonts/unbounded-latin-700-normal.woff2', './vs/fonts/unbounded-latin-800-normal.woff2', './vs/fonts/atkinson-hyperlegible-latin-400-normal.woff2', './vs/fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  './vs/chars/prof-leo.jpg', './vs/chars/luna.jpg', './vs/chars/uovo.jpg', './vs/chars/gufo.jpg', './vs/chars/drago.jpg', './vs/chars/volpe.jpg', './vs/chars/panda.jpg', './vs/chars/robot.jpg', './vs/chars/unicorno.jpg', './vs/chars/gatto.jpg', './vs/chars/drago-adulto.jpg', './vs/chars/unicorno-adulto.jpg'];
const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'esm.sh', 'esm.run', 'js.puter.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  // pagina: prima la rete (così gli aggiornamenti arrivano), se offline la copia salvata
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  // script e stili di vs/: prima la rete (come la pagina), per non mescolare file nuovi e vecchi; offline la copia salvata
  const isVS = same && url.pathname.indexOf('/vs/') !== -1 && !/\.woff2$/.test(url.pathname);
  if (isVS) {
    e.respondWith(fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req)));
    return;
  }
  // file dell'app e librerie/font: dalla copia salvata, aggiornata in secondo piano
  if (same || CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
  // tutto il resto (Gemini, Wikipedia, provider AI…) passa direttamente dalla rete
});
