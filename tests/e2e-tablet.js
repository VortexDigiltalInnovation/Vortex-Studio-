/* Test 1.0.6 — tablet (e confronto con telefono e desktop): barra in basso/a sinistra, niente schermo che esce di lato,
   tasti dell'intestazione senza etichette sovrapposte, icona «Cerca la mappa», cambio di orientamento.
   Uso: node tests/e2e-tablet.js . /tmp */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (!c && x !== undefined ? '   → ' + x : '')); };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
const UA = { ipad: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', android: 'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36', win: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36' };
const CASES = [
  { n: 'iPad verticale 768×1024', w: 768, h: 1024, touch: true, mobile: true, ua: UA.ipad, dev: 'tablet', nav: 'bottom' },
  { n: 'iPad orizzontale 1024×768', w: 1024, h: 768, touch: true, mobile: true, ua: UA.ipad, dev: 'tablet', nav: 'bottom' },
  { n: 'iPad Pro orizzontale 1366×1024', w: 1366, h: 1024, touch: true, mobile: true, ua: UA.ipad, dev: 'tablet', nav: 'bottom' },
  { n: 'Tablet Android orizzontale 1280×800', w: 1280, h: 800, touch: true, mobile: true, ua: UA.android, dev: 'tablet', nav: 'bottom' },
  { n: 'Telefono 390×844', w: 390, h: 844, touch: true, mobile: true, ua: UA.android, dev: 'phone', nav: 'bottom' },
  { n: 'Portatile Windows con touch 1920×1080', w: 1920, h: 1080, touch: true, mobile: false, ua: UA.win, fine: true, dev: 'desktop', nav: 'left' },
  { n: 'Desktop 1280×800', w: 1280, h: 800, touch: false, mobile: false, ua: UA.win, dev: 'desktop', nav: 'left' }
];
srv.listen(0, async () => {
  const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/';
  async function open(c0, kid) {
    const c = await b.newContext({ viewport: { width: c0.w, height: c0.h }, hasTouch: c0.touch, isMobile: c0.mobile, userAgent: c0.ua }); const pg = await c.newPage();
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    /* Playwright con hasTouch finge un puntatore «coarse»; su un portatile vero con touchscreen il puntatore principale (mouse/trackpad) è «fine» */
    if (c0.fine) await pg.addInitScript(() => { const om = window.matchMedia.bind(window); window.matchMedia = q => /pointer\s*:/.test(q) ? { matches: /fine/.test(q), media: q, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { } } : om(q); });
    await pg.addInitScript(k => { localStorage.setItem('vs_onboard_v1', '1'); localStorage.setItem('algormind_kids_v1', JSON.stringify({ enabled: k, onboarded: true, name: 'S', buddy: 'drago', color: '#6c5ce7', stars: 1, totalStars: 1, pin: '' })); }, !!kid);
    await pg.goto(url); await pg.waitForTimeout(2200); return { c, pg };
  }
  const geo = pg => pg.evaluate(() => { const R = s => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none') return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; };
    return { dev: document.body.getAttribute('data-device'), nav: R('#vs-nav'), kids: R('#kids-app'), home: R('#vs-home'), vw: innerWidth, vh: innerHeight, gl: [...document.querySelectorAll('#vs-home .vs-top .vs-gl')].some(e => getComputedStyle(e).display !== 'none') }; });
  for (const c0 of CASES) {
    console.log(c0.n);
    let t = await open(c0, false); const g = await geo(t.pg);
    ok(g.dev === c0.dev, 'riconosciuto come «' + c0.dev + '»', g.dev);
    /* Home ridisegnata: la barra non c'è in Home (ha i suoi menu); compare, come pillola in basso, nelle altre schermate: lo si verifica dopo aver aperto lo Scanner (vedi sotto) */
    ok(g.home && g.home.r <= g.vw && g.home.b <= g.vh, 'Home Adulti dentro lo schermo', JSON.stringify(g.home));
    ok(!g.gl, 'nessuna etichetta «Bambini/Guida» che esce dai tasti');
    await t.pg.evaluate(() => { const e = document.querySelector('#vs-home [data-act="scan"]'); if (e) e.click(); }); await t.pg.waitForTimeout(900); const n = await geo(t.pg);
    ok(n.nav && n.nav.l >= 0 && n.nav.r <= n.vw && n.nav.b <= n.vh && n.nav.b >= n.vh - 24, 'fuori dalla Home la barra (tasto Home) è visibile in basso, dentro lo schermo', JSON.stringify(n.nav)); await t.c.close();
    t = await open(c0, true); const k = await geo(t.pg);
    ok(k.kids && k.kids.r <= k.vw && k.kids.b <= k.vh, 'Home Bambini dentro lo schermo (nessun bordo fuori)', JSON.stringify(k.kids)); await t.c.close();
  }
  console.log('Cambio di orientamento (iPad)'); let t = await open(CASES[0], false);
  await t.pg.evaluate(() => { const e = document.querySelector('#vs-home [data-act="scan"]'); if (e) e.click(); }); await t.pg.waitForTimeout(900);
  await t.pg.setViewportSize({ width: 1024, height: 768 }); await t.pg.waitForTimeout(700);
  let g = await geo(t.pg); ok(g.dev === 'tablet' && g.nav && g.nav.b <= 768 && g.nav.b >= 744 && g.nav.r <= 1024, 'da verticale a orizzontale resta tablet con la barra in basso', JSON.stringify(g));
  await t.pg.setViewportSize({ width: 768, height: 1024 }); await t.pg.waitForTimeout(700); g = await geo(t.pg); ok(g.dev === 'tablet' && g.nav && g.nav.b <= 1024 && g.nav.b >= 1000, 'e torna in verticale senza rotture', JSON.stringify(g));
  console.log('Lezione su tablet: intestazione'); 
  const h = await t.pg.evaluate(async () => { const keys = Object.keys(AlgorScanner.SUBJECTS); AlgorScanner.openLesson({ id: 'tabL', subject: keys[0], topic: 'Gli antichi romani e il loro grande impero', intro: 'Intro.', keyTerms: [], engine: 'test', sections: [{ title: 'Uno', content: 'Testo ' .repeat(30) }], quiz: [], flashcards: [] }); await new Promise(r => setTimeout(r, 900));
    const R = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) }; };
    const m = document.getElementById('lesson-map-btn'); return { map: R('#lesson-map-btn'), img: R('#lesson-img-toggle'), close: R('#modal-lesson .lh-close'), hero: R('#modal-lesson .lesson-hero'), title: R('#lesson-title'), svg: !!(m && m.querySelector('svg')), emoji: !!(m && /🗺/.test(m.textContent)), vw: innerWidth }; });
  ok(h.map && h.img && h.close && h.map.r <= h.img.l && h.img.r <= h.close.l && h.close.r <= h.hero.r + 1, 'i tasti dell\'intestazione stanno in fila senza sovrapporsi', JSON.stringify(h));
  ok(h.svg && !h.emoji, 'il tasto «Cerca la mappa» ha un\'icona propria (non l\'emoji che diventa il grafo della mappa concettuale)');
  ok(h.title && h.title.w >= 200, 'resta spazio per il titolo della lezione', h.title && h.title.w); await t.c.close();

  console.log('Lezione aperta: i pulsanti fluttuanti non coprono i tasti in fondo');
  for (const c0 of [CASES[0], CASES[1], CASES[4], CASES[6]]) {
    const tt = await open(c0, false);
    const f = await tt.pg.evaluate(async () => { const keys = Object.keys(AlgorScanner.SUBJECTS); const R = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right) }; };
      const fab0 = R(document.getElementById('vs-fab')); const v = document.getElementById('vs-voice'); if (v) v.hidden = false; const bd = document.getElementById('vs-buddy'); if (bd) bd.classList.add('open');
      AlgorScanner.openLesson({ id: 'liftL', subject: keys[0], topic: 'Prova', intro: 'Intro.', keyTerms: [], engine: 'test', sections: [{ title: 'Uno', content: 'Testo '.repeat(120) }], quiz: [], flashcards: [] });
      await new Promise(r => setTimeout(r, 900)); VSApp.toast('Messaggio di prova'); await new Promise(r => setTimeout(r, 300)); const foot = R(document.querySelector('#modal-lesson .lesson-footer')), card = R(document.querySelector('#modal-lesson .modal-card'));
      const out = { foot, card, voice: v ? R(v) : null, buddy: bd ? R(bd) : null, fab: R(document.getElementById('vs-fab')), fab0, toast: (e => e ? R(e) : null)(document.querySelector('#toast-container .toast')) };
      document.getElementById('modal-lesson').classList.remove('open'); await new Promise(r => setTimeout(r, 400)); out.fabAfter = R(document.getElementById('vs-fab')); return out; });
    const above = e => !e || e.b <= f.foot.t + 1 || e.r < f.foot.l || e.l > f.foot.r;   /* sopra la fila, oppure comunque fuori dalla sua larghezza */
    ok(f.foot.b > f.foot.t && above(f.voice) && above(f.buddy) && above(f.fab) && above(f.toast), c0.n + ': pulsante Ascolta, bolla, pulsante del tutor e messaggi stanno sopra la fila di tasti', JSON.stringify(f));
    ok(f.fabAfter.b === f.fab0.b, c0.n + ': chiusa la lezione tornano al loro posto', JSON.stringify([f.fab0, f.fabAfter])); await tt.c.close();
  }
  await b.close(); srv.close(); console.log(fails ? '\n' + fails + ' controlli falliti' : '\nTutto ok'); process.exit(fails ? 1 : 0);
});
