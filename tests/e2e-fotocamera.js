// v41.5 — fotocamera dentro l'app: «Scatta foto» mostra l'anteprima, ogni scatto aggiunge una pagina, senza passare dalla galleria.
// Uso: node tests/e2e-fotocamera.js <cartella-app>   (usa una fotocamera finta di Chromium)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, serviceWorkers: 'block', reducedMotion: 'reduce', permissions: ['camera'] });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  await pg.click('#vs-nav [data-dest="scan"]'); await pg.waitForTimeout(700);
  await pg.evaluate(() => { window.__fileClicks = 0; document.getElementById('scan-input-camera').addEventListener('click', () => window.__fileClicks++); });
  await pg.click('#scan-cam-btn'); await pg.waitForTimeout(1200);
  ok('Si apre la fotocamera nell\'app (anteprima video)', await pg.locator('#scan-cam video').count() === 1);
  ok('Non si passa dal selettore file', await pg.evaluate(() => window.__fileClicks === 0));
  await pg.click('#scan-cam [data-c="shot"]'); await pg.waitForTimeout(700);
  await pg.click('#scan-cam [data-c="shot"]'); await pg.waitForTimeout(700);
  ok('Due scatti → due pagine aggiunte', await pg.locator('#scan-thumbs .scan-thumb').count() === 2, await pg.locator('#scan-cam .sc-n').textContent());
  await pg.click('#scan-cam [data-c="done"]'); await pg.waitForTimeout(300);
  ok('«Fine» chiude la fotocamera e ferma il flusso', await pg.locator('#scan-cam').count() === 0);
  ok('Il pulsante «Riconosci testo» è attivo', await pg.evaluate(() => !document.getElementById('scan-run-ocr').disabled));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
