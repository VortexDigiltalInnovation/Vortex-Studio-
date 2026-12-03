// v41.46 — ritaglio AUTOMATICO delle figure dalla pagina fotografata (euristica a blocchi). Pagina SIMULATA: testo + foto colorata + grafico + tavolo scuro attorno. Uso: node tests/e2e-figure-auto.js <cartella-app>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..'); const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(); const res = []; const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const pg = await (await b.newContext({ viewport: { width: 420, height: 860 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_onboard_v1', '1'); }); await pg.goto('http://localhost:' + srv.address().port + '/index.html'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    const W = 900, H = 1200, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#3a2f28'; x.fillRect(0, 0, W, H);                 // tavolo scuro
    x.fillStyle = '#fbf8ef'; x.fillRect(40, 30, W - 80, H - 60);     // pagina
    x.fillStyle = '#222'; for (let y = 70; y < 1150; y += 22) { if (y > 330 && y < 700) continue; for (let xx = 80; xx < 820; xx += 14) if (Math.random() > .18) x.fillRect(xx, y, 9 + (Math.random() * 3 | 0), 5); }   // testo
    const g = x.createLinearGradient(0, 340, 0, 690); g.addColorStop(0, '#5aa8e8'); g.addColorStop(.55, '#e8f3fb'); g.addColorStop(1, '#2f7ab0'); x.fillStyle = g; x.fillRect(120, 340, 400, 340);   // foto (cielo chiaro in mezzo)
    x.fillStyle = '#c86b2a'; x.fillRect(180, 560, 120, 120);
    x.fillStyle = '#d33'; x.fillRect(600, 820, 40, 140); x.fillStyle = '#3a3'; x.fillRect(660, 780, 40, 180); x.fillStyle = '#33d'; x.fillRect(720, 880, 40, 80);  // istogramma
    const im = new Image(); im.src = c.toDataURL('image/png'); await im.decode();
    return { rects: VSPageFigs.detect(im), W, H };
  });
  const hit = (r, x0, y0, x1, y1) => r.rects.some(f => { const fx0 = f.x * r.W, fy0 = f.y * r.H, fx1 = (f.x + f.w) * r.W, fy1 = (f.y + f.h) * r.H; const ix = Math.max(0, Math.min(fx1, x1) - Math.max(fx0, x0)), iy = Math.max(0, Math.min(fy1, y1) - Math.max(fy0, y0)); return ix * iy > 0.6 * (x1 - x0) * (y1 - y0); });
  ok('Trova la foto colorata (anche col cielo chiaro)', hit(r, 120, 340, 520, 680), JSON.stringify(r.rects.map(f => f.x.toFixed(2) + ',' + f.y.toFixed(2) + ' ' + f.w.toFixed(2) + 'x' + f.h.toFixed(2))));
  ok('Trova il grafico a colonne', hit(r, 600, 780, 760, 960));
  ok('Non prende il testo (nessun rettangolo sopra il testo in alto)', r.rects.every(f => f.y > 0.2));
  ok('Non prende tutta la pagina né il tavolo', r.rects.every(f => f.w * f.h < 0.5));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
