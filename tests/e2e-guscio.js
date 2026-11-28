// Fissa il comportamento VIVO del vecchio guscio (vs/modules/legacy-shell.js): service worker, installazione, aiuto, scorciatoie ?a=, icone, chiave AI.
// Uso: node tests/e2e-guscio.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const mk = async (url, sw) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: sw ? 'allow' : 'block' });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); });
    await pg.goto(url); await pg.waitForTimeout(1800); return { ctx, pg, errs };
  };

  // 1) service worker registrato + VSInstall presente
  { const { ctx, pg, errs } = await mk(base, true);
    await pg.waitForTimeout(1500);
    const r = await pg.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); return { sw: !!reg, inst: typeof (window.VSInstall || {}).prompt, show: typeof (window.VSInstall || {}).show, ver: (window.AlgorShell || {}).version, core: (window.VSCore || {}).version }; });
    ok('Service worker registrato', r.sw);
    ok('VSInstall.prompt e .show esistono', r.inst === 'function' && r.show === 'function');
    ok('Versione unica (AlgorShell = VSCore)', !!r.ver && r.ver === r.core, r.ver + '/' + r.core);
    // 2) installazione senza prompt del browser: apre l'aiuto con «Come installarla»
    await pg.evaluate(() => { window.__bip = null; window.VSInstall.prompt(); }); await pg.waitForTimeout(400);
    const h = await pg.evaluate(() => { const hp = document.getElementById('sh-help'), t = document.getElementById('sh-inst-how'); const r = t && t.getBoundingClientRect(); return { open: !!hp && hp.classList.contains('open'), how: !!t, vis: !!r && r.width > 0 && r.height > 0 }; });
    ok('Installa senza prompt: si apre l\'aiuto con «Come installarla» visibile', h.open && h.how && h.vis, JSON.stringify(h));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(250);
    ok('Esc chiude l\'aiuto', await pg.evaluate(() => !document.getElementById('sh-help').classList.contains('open')));
    // 3) con il prompt del browser: chiama prompt() e non apre l'aiuto
    const called = await pg.evaluate(async () => { let n = 0; window.__bip = { prompt() { n++; }, userChoice: Promise.resolve({ outcome: 'dismissed' }) }; await window.VSInstall.prompt(); return { n, help: document.getElementById('sh-help').classList.contains('open') }; });
    ok('Con beforeinstallprompt: parte il prompt del browser, nessun aiuto', called.n === 1 && !called.help, JSON.stringify(called));
    // 4) icone e chiave AI
    const d = await pg.evaluate(() => ({ tabIcons: document.querySelectorAll('.lesson-tab > .sh-ic').length, chip: !!document.getElementById('sh-engchip'), keyHidden: (() => { const i = document.getElementById('gemini-api-key'); const g = i && i.closest('.form-group'); return !!g && g.classList.contains('sh-hidden'); })() }));
    ok('Icone sulle schede lezione', d.tabIcons > 0, String(d.tabIcons));
    ok('Chiave Gemini: campo nascosto e riquadro «Motore in uso»', d.chip && d.keyHidden, JSON.stringify(d));
    ok('Nessun errore JS (guscio)', errs.length === 0, errs.join('|'));
    await ctx.close(); }

  // 5) scorciatoie dell'icona ?a=scan e ?a=math
  for (const [a, modal] of [['scan', 'modal-scan'], ['math', 'modal-mathlab']]) {
    const { ctx, pg, errs } = await mk(base + '?a=' + a, false);
    await pg.waitForTimeout(800);
    const o = await pg.evaluate(m => { const e = document.getElementById(m); return e ? e.classList.contains('open') : 'missing'; }, modal);
    ok('Scorciatoia ?a=' + a + ' apre la finestra', o === true, String(o));
    ok('…senza errori JS', errs.length === 0, errs.join('|'));
    await ctx.close(); }

  await b.close(); srv.close();
  if (res.some(x => !x)) { console.log('FAIL e2e-guscio'); process.exitCode = 1; }
});
