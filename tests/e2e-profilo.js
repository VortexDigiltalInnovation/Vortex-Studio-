// v41.6 — profilo con nome + password su più dispositivi (server simulato). Uso: node tests/e2e-profilo.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const store = {};   // finto Worker: id → {rev,data}
const api = http.createServer((q, r) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,PUT,OPTIONS' };
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); r.end(); return; }
  if (q.headers.authorization !== 'Bearer TOK123') { r.writeHead(401, { ...cors, 'content-type': 'application/json' }); r.end('{"error":{"message":"token"}}'); return; }
  const id = q.url.split('/').pop(); let b = '';
  q.on('data', c => b += c); q.on('end', () => {
    r.setHeader('content-type', 'application/json'); Object.entries(cors).forEach(([k, v]) => r.setHeader(k, v));
    if (q.method === 'GET') { if (!store[id]) { r.statusCode = 404; r.end('{}'); } else r.end(JSON.stringify(store[id])); return; }
    const j = JSON.parse(b), cur = store[id] ? store[id].rev : 0;
    if (j.baseRev !== cur) { r.statusCode = 409; r.end('{"error":{"message":"conflitto"}}'); return; }
    store[id] = { rev: cur + 1, data: j.data, updatedAt: Date.now() }; r.end(JSON.stringify({ rev: cur + 1 }));
  });
}).listen(0);
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html', W = 'http://localhost:' + api.address().port;
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  async function device(seed) {
    const pg = await (await b.newContext({ viewport: { width: 820, height: 1180 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.addInitScript(seed => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1');
      if (seed && !localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, updatedAt: 5, topic: 'Gli Egizi', subject: 'storia', sections: [], keyTerms: [], quiz: [] }])); } }, seed);
    await pg.goto(base); await pg.waitForTimeout(1300); return pg;
  }
  const openSync = pg => pg.evaluate(() => VSSyncUI.open()).then(() => pg.waitForTimeout(300));
  const fillAll = async (pg, n, p, p2) => { await pg.fill('#vsy-name', n); await pg.fill('#vsy-pw', p); if (p2 !== undefined) await pg.fill('#vsy-pw2', p2);
    const u = pg.locator('#vs-sync-ui details').first().locator('#vsy-url'); if (await u.count() && await u.isVisible().catch(() => false)) { await u.fill(W); await pg.locator('#vs-sync-ui details').first().locator('#vsy-tok').fill('TOK123'); } };
  // Dispositivo A: crea il profilo
  const A = await device(true); await openSync(A);
  ok('Schermata con Accedi / Crea profilo', await A.locator('[data-a="tab-create"]').count() === 1);
  await A.click('[data-a="tab-create"]'); await A.waitForTimeout(200);
  await A.evaluate(() => { const d = document.querySelector('#vs-sync-ui details'); if (d) d.open = true; });
  await fillAll(A, 'Famiglia Rossi', 'una frase lunga 2026', 'una frase diversa'); await A.click('[data-a="create"]'); await A.waitForTimeout(800);
  ok('Password diverse → errore chiaro, nessun profilo', /non coincidono/.test(await A.locator('#vs-sync-ui [role=status]').textContent()) && Object.keys(store).length === 0);
  await fillAll(A, 'Famiglia Rossi', 'una frase lunga 2026', 'una frase lunga 2026'); await A.click('[data-a="create"]'); await A.waitForTimeout(3500);
  ok('Profilo creato: sul server c\'è un solo blocco cifrato', Object.keys(store).length === 1);
  const enc = JSON.stringify(store); ok('Sul server non c\'è testo in chiaro (nessun «Egizi»)', !/Egizi/.test(enc) && !/Rossi/.test(enc));
  ok('A mostra «Profilo: Famiglia Rossi» senza codice da copiare', /Famiglia Rossi/.test(await A.locator('#vs-sync-ui').textContent()) && await A.locator('#vsy-show').count() === 0);
  ok('La password non è salvata sul dispositivo', await A.evaluate(() => !JSON.stringify(Object.assign({}, localStorage)).includes('una frase lunga')));
  // Dispositivo B: password sbagliata, poi giusta
  const B = await device(false); await openSync(B);
  await B.evaluate(() => { const d = document.querySelector('#vs-sync-ui details'); if (d) d.open = true; });
  await fillAll(B, 'Famiglia Rossi', 'password sbagliata!'); await B.click('[data-a="login"]'); await B.waitForTimeout(2500);
  ok('Accesso con password sbagliata → rifiutato', /non trovato|sbagliat/.test(await B.locator('#vs-sync-ui [role=status]').textContent()), (await B.locator('#vs-sync-ui [role=status]').textContent()).slice(0, 80));
  ok('…e nessun nuovo profilo creato sul server', Object.keys(store).length === 1);
  await fillAll(B, 'famiglia rossi', 'una frase lunga 2026'); await B.click('[data-a="login"]'); await B.waitForTimeout(5000);
  const lessons = await B.evaluate(() => JSON.parse(localStorage.getItem('algormind_lessons_v1') || '[]').map(l => l.topic));
  ok('Accesso su B: la lezione di A arriva (nome non sensibile alle maiuscole)', lessons.includes('Gli Egizi'), JSON.stringify(lessons));
  // creare un profilo già esistente
  const C = await device(false); await openSync(C); await C.click('[data-a="tab-create"]');
  await C.evaluate(() => { const d = document.querySelector('#vs-sync-ui details'); if (d) d.open = true; });
  await fillAll(C, 'Famiglia Rossi', 'una frase lunga 2026', 'una frase lunga 2026'); await C.click('[data-a="create"]'); await C.waitForTimeout(2500);
  ok('«Crea» su un profilo esistente → avviso', /esiste già/.test(await C.locator('#vs-sync-ui [role=status]').textContent()));
  ok('Nessun errore JS', [A, B, C].every(p => p.errs.length === 0), [A, B, C].map(p => p.errs.join('|')).join(' // '));
  await b.close(); srv.close(); api.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
