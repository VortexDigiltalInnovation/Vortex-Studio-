// v41.43 — Puter «collegato» che non risponde: errori-oggetto tradotti, motore saltato, ripristino. Puter SIMULATO. Uso: node tests/e2e-puter-errori.js <cartella-app>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..'); const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(); const res = []; const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const c = await b.newContext({ serviceWorkers: 'block' });
  await c.route(/js\.puter\.com/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.__mode="usage";window.puter={auth:{isSignedIn:()=>true},ai:{chat:()=>window.__mode==="ok"?Promise.resolve({message:{content:"ok"}}):Promise.reject({success:false,error:{code:"insufficient_funds",message:"usage-limited"}})}};' }));
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_onboard_v1', '1'); localStorage.setItem('algormind_ai_engine_v1', JSON.stringify({ provider: 'auto', puterOn: true })); });
  await pg.goto('http://localhost:' + srv.address().port + '/index.html'); await pg.waitForTimeout(1500);
  const r1 = await pg.evaluate(async () => { try { await AlgorAI.generate({ prompt: 'x', images: [] }, 'puter'); return 'nessun errore'; } catch (e) { return e.message; } });
  ok('Errore-oggetto di Puter tradotto (non «undefined»)', /crediti/.test(r1) && !/undefined|object/.test(r1), r1);
  ok('Dopo il fallimento Puter è saltato nella scelta automatica', await pg.evaluate(() => !AlgorAI.engines().includes('puter')));
  await pg.evaluate(() => { window.__mode = 'ok'; });
  const r2 = await pg.evaluate(async () => { try { return await AlgorAI.generate({ prompt: 'x', images: [] }, 'puter'); } catch (e) { return 'ERR ' + e.message; } });
  ok('Se Puter torna a rispondere, funziona e viene riabilitato', r2 === 'ok' && await pg.evaluate(() => AlgorAI.engines().includes('puter')), r2);
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
