// v41.35 — la schermata nera della fotocamera («N pagine scattate») non resta sopra la lezione appena creata, né ai Bambini né da adulti
// (prima si usciva solo col gesto indietro). Fotocamera SIMULATA da Chromium (--use-fake-device-for-media-stream). Uso: node tests/e2e-lezione-fotocamera.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  for (const kids of [false, true]) {
    const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', permissions: ['camera'] }); const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(k => { localStorage.setItem('vs_onboard_v1', '1'); if (k) localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'G', enabled: true, onboarded: true, stars: 0, settings: {} }));
      else { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'G', enabled: false, onboarded: true })); } }, kids);
    await pg.goto(base); await pg.waitForTimeout(1500); const L = kids ? '[kids] ' : '[adult] ';
    await pg.evaluate(() => document.getElementById('btn-open-scan').click()); await pg.waitForTimeout(400);
    await pg.evaluate(() => document.getElementById('scan-cam-btn').click()); await pg.waitForTimeout(1200);
    ok(L + 'la fotocamera si apre', await pg.evaluate(() => !!document.getElementById('scan-cam')));
    await pg.evaluate(() => document.querySelector('#scan-cam [data-c=shot]').click()); await pg.waitForTimeout(500);
    // NON premo «Fine»: il testo viene inserito a mano e la lezione creata con la fotocamera ancora aperta
    await pg.evaluate(() => { document.getElementById('scan-skip-ocr').click(); });
    await pg.fill('#scan-ocr-text', 'Gli antichi Greci vivevano in città stato chiamate polis. Atene e Sparta erano le più famose. Gli opliti erano soldati con scudo e lancia.').catch(() => { });
    await pg.evaluate(() => document.getElementById('scan-make-lesson').click()); await pg.waitForTimeout(3500);
    ok(L + 'la schermata della fotocamera è chiusa quando parte la lezione', await pg.evaluate(() => !document.getElementById('scan-cam')));
    ok(L + 'al centro dello schermo c\'è la lezione, non un velo nero', await pg.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && !e.closest('#scan-cam') && e.tagName !== 'VIDEO'; }));
    ok(L + 'nessun errore JS', errs.length === 0, errs.join('|'));
    await b.close();
  }
  srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
