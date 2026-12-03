// v41.38 — «Figure dalla pagina»: le pagine fotografate restano sul dispositivo, si ritaglia una figura e resta nella lezione.
// Pagina SIMULATA con un canvas (nessuna fotocamera). Uso: node tests/e2e-figure-pagina.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 420, height: 860 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); } catch (e) { } });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(base); await pg.waitForTimeout(1500);
  const url = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 1000; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 1000); x.fillStyle = '#d33'; x.fillRect(200, 300, 300, 300); return c.toDataURL('image/png'); });
  await pg.evaluate(u => window.dispatchEvent(new CustomEvent('am:pages', { detail: { lessonId: 'LTEST', images: [{ url: u, rot: 0 }] } })), url);
  await pg.waitForTimeout(800);
  await pg.evaluate(() => { document.getElementById('pane-lesson').innerHTML = '<div class="lesson-intro">Intro</div>'; window.dispatchEvent(new CustomEvent('am:lesson-open', { detail: { id: 'LTEST', topic: 'T' } })); });
  await pg.waitForSelector('#lesson-figs [data-pf="open"]', { timeout: 5000 }).catch(() => { });
  ok('dopo la lezione compare «Ritaglia una figura»', await pg.$('#lesson-figs [data-pf="open"]') !== null);
  await pg.evaluate(() => document.querySelector('#lesson-figs [data-pf="open"]').click());
  await pg.waitForSelector('#pf-img', { timeout: 3000 }); await pg.waitForFunction(() => document.getElementById('pf-img').naturalWidth > 0);
  const r = await pg.evaluate(() => { const r = document.getElementById('pf-img').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  await pg.mouse.move(r.x + r.w * .2, r.y + r.h * .28); await pg.mouse.down(); await pg.mouse.move(r.x + r.w * .7, r.y + r.h * .65, { steps: 5 }); await pg.mouse.up();
  ok('il pulsante Ritaglia si attiva dopo il trascinamento', await pg.evaluate(() => !document.querySelector('[data-pf="cut"]').disabled));
  await pg.evaluate(() => document.querySelector('[data-pf="cut"]').click());
  await pg.waitForSelector('#lesson-figs .pf-fig img', { timeout: 4000 }).catch(() => { });
  const dim = await pg.evaluate(() => { const i = document.querySelector('#lesson-figs .pf-fig img'); return i ? [i.naturalWidth, i.naturalHeight] : null; });
  ok('la figura ritagliata compare nella lezione', !!dim && dim[0] > 100, JSON.stringify(dim));
  ok('il ritaglio ha le proporzioni scelte (non tutta la pagina)', !!dim && dim[0] / dim[1] > .9 && dim[0] / dim[1] < 1.6, JSON.stringify(dim));
  ok('il modulo di ritaglio si è chiuso', await pg.$('#pf-modal') === null);
  await pg.reload(); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { document.getElementById('pane-lesson').innerHTML = '<div class="lesson-intro">Intro</div>'; window.dispatchEvent(new CustomEvent('am:lesson-open', { detail: { id: 'LTEST', topic: 'T' } })); });
  await pg.waitForSelector('#lesson-figs .pf-fig', { timeout: 4000 }).catch(() => { });
  ok('la figura resta dopo il riavvio dell\'app', await pg.$('#lesson-figs .pf-fig') !== null);
  for (let i = 0; i < 6 && await pg.$('.pf-del'); i++) { await pg.evaluate(() => document.querySelector('.pf-del').click()); await pg.waitForTimeout(500); }   // 41.46: le figure trovate da sole si aggiungono a quella ritagliata
  ok('si può eliminare la figura', await pg.$('#lesson-figs .pf-fig') === null);
  ok('nessun errore di pagina', errs.length === 0, errs.join(' | '));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
