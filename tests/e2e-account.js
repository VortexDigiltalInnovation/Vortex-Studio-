// v41.29 — Gestione account: cambia nome/password, passa ad altro profilo, elimina dal server (server simulato). Uso: node tests/e2e-profilo.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const store = {};   // finto Worker: id → {rev,data}
const api = http.createServer((q, r) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,PUT,DELETE,OPTIONS' };
  if (q.method === 'OPTIONS') { r.writeHead(204, cors); r.end(); return; }
  if (q.headers.authorization !== 'Bearer TOK123') { r.writeHead(401, { ...cors, 'content-type': 'application/json' }); r.end('{"error":{"message":"token"}}'); return; }
  const id = q.url.split('/').pop(); let b = '';
  q.on('data', c => b += c); q.on('end', () => {
    r.setHeader('content-type', 'application/json'); Object.entries(cors).forEach(([k, v]) => r.setHeader(k, v));
    if (q.method === 'DELETE') { const had = !!store[id]; delete store[id]; r.end(JSON.stringify({ ok: true, deleted: had })); return; }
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
  const lessons = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_lessons_v1') || '[]').map(l => l.topic));
  const A = await device(true); A.on('dialog', d => d.accept());
  await openSync(A); await A.click('[data-a="tab-create"]'); await A.waitForTimeout(200);
  await A.evaluate(() => { const d = document.querySelector('#vs-sync-ui details'); if (d) d.open = true; });
  await fillAll(A, 'Famiglia Rossi', 'una frase lunga 2026', 'una frase lunga 2026'); await A.click('[data-a="create"]'); await A.waitForTimeout(1500);
  const id1 = Object.keys(store)[0];
  ok('Profilo creato: un blocco sul server', Object.keys(store).length === 1);
  ok('Connesso: compare «Gestisci il profilo»', await A.locator('#vs-sync-ui details summary', { hasText: 'Gestisci il profilo' }).count() === 1);
  await A.evaluate(() => { document.querySelector('#vs-sync-ui details').open = true; });
  // password attuale sbagliata
  await A.fill('#vsy-cur', 'password sbagliata!'); await A.fill('#vsy-nn', 'Famiglia Bianchi'); await A.click('[data-a="change"]'); await A.waitForTimeout(1200);
  ok('Password attuale sbagliata → rifiutato, nulla cambia', /non è giusta/.test(await A.locator('#vs-sync-ui [role=status]').textContent()) && Object.keys(store)[0] === id1);
  // nuove password diverse
  await A.evaluate(() => { document.querySelector('#vs-sync-ui details').open = true; });
  await A.fill('#vsy-cur', 'una frase lunga 2026'); await A.fill('#vsy-nn', 'Famiglia Bianchi'); await A.fill('#vsy-np', 'nuova frase 2026!'); await A.fill('#vsy-np2', 'altra frase 2026!'); await A.click('[data-a="change"]'); await A.waitForTimeout(1200);
  ok('Nuove password diverse → errore', /non coincidono/.test(await A.locator('#vs-sync-ui [role=status]').textContent()) && Object.keys(store)[0] === id1);
  // cambio nome + password
  await A.evaluate(() => { document.querySelector('#vs-sync-ui details').open = true; });
  await A.fill('#vsy-cur', 'una frase lunga 2026'); await A.fill('#vsy-nn', 'Famiglia Bianchi'); await A.fill('#vsy-np', 'nuova frase 2026!'); await A.fill('#vsy-np2', 'nuova frase 2026!'); await A.click('[data-a="change"]'); await A.waitForTimeout(3500);
  const ids2 = Object.keys(store);
  ok('Cambio nome+password: un solo blocco sul server, con id nuovo (il vecchio è stato eliminato)', ids2.length === 1 && ids2[0] !== id1, ids2.length + ' ' + (ids2[0] === id1));
  ok('Messaggio «Profilo aggiornato» e nome nuovo mostrato', /Profilo aggiornato/.test(await A.locator('#vs-sync-ui [role=status]').textContent()) && /Famiglia Bianchi/.test(await A.locator('#vs-sync-ui').innerText()));
  ok('Sul server ancora nessun testo in chiaro', !JSON.stringify(store).includes('Egizi'));
  // un altro dispositivo entra con le nuove credenziali e trova la lezione
  const B = await device(false); await openSync(B);
  await B.evaluate(() => { const d = document.querySelector('#vs-sync-ui details'); if (d) d.open = true; });
  await fillAll(B, 'famiglia bianchi', 'nuova frase 2026!'); await B.click('[data-a="login"]'); await B.waitForTimeout(3500);
  ok('Dispositivo B: con nome+password nuovi arriva la lezione', (await lessons(B)).includes('Gli Egizi'), JSON.stringify(await lessons(B)));
  // solo rinomina (nuova password vuota)
  await openSync(A); await A.evaluate(() => { document.querySelector('#vs-sync-ui details').open = true; });
  await A.fill('#vsy-cur', 'nuova frase 2026!'); await A.fill('#vsy-nn', 'Rossi Bianchi'); await A.click('[data-a="change"]'); await A.waitForTimeout(3500);
  ok('Solo rinomina: ancora un solo blocco e profilo «Rossi Bianchi»', Object.keys(store).length === 1 && /Rossi Bianchi/.test(await A.locator('#vs-sync-ui').innerText()));
  // elenco profili: nel dispositivo restano solo nomi (mai password) e il vecchio nome è dimenticato
  const known = await A.evaluate(() => localStorage.getItem('vs_sync_profiles_v1'));
  ok('Profili ricordati: solo nomi, niente password, il vecchio nome non c\'è più', /Rossi Bianchi/.test(known) && !/Famiglia Rossi/.test(known) && !/frase/.test(known), known);
  // scollega → l'elenco propone il profilo
  await A.click('[data-a="off"]'); await A.waitForTimeout(400);
  ok('Dopo «Scollega» compare l\'elenco dei profili usati qui', await A.locator('[data-a="pick"]').count() >= 1);
  await A.click('[data-a="pick"]'); await A.waitForTimeout(300);
  ok('Toccando un profilo si compila il nome', (await A.inputValue('#vsy-name')) === 'Rossi Bianchi');
  await A.evaluate(() => { const d = document.querySelector('#vs-sync-ui details'); if (d) d.open = true; });
  await fillAll(A, 'Rossi Bianchi', 'nuova frase 2026!'); await A.click('[data-a="login"]'); await A.waitForTimeout(3500);
  ok('Accesso di nuovo riuscito', /Profilo:/.test(await A.locator('#vs-sync-ui').innerText()));
  // elimina dal server
  await A.evaluate(() => { document.querySelector('#vs-sync-ui details').open = true; });
  await A.fill('#vsy-dpw', 'sbagliata sbagliata'); await A.click('[data-a="delete"]'); await A.waitForTimeout(1500);
  ok('Elimina con password sbagliata → rifiutato, i dati restano sul server', /non è giusta/.test(await A.locator('#vs-sync-ui [role=status]').textContent()) && Object.keys(store).length === 1);
  await A.evaluate(() => { document.querySelector('#vs-sync-ui details').open = true; });
  await A.fill('#vsy-dpw', 'nuova frase 2026!'); await A.click('[data-a="delete"]'); await A.waitForTimeout(2000);
  ok('Elimina con la password giusta: server vuoto e dispositivo scollegato', Object.keys(store).length === 0 && /eliminato dal server/.test(await A.locator('#vs-sync-ui [role=status]').textContent()) && (await A.evaluate(() => VSSync.config())) === null);
  ok('Le lezioni restano sul dispositivo', (await lessons(A)).includes('Gli Egizi'));
  ok('Nessun errore JS', A.errs.length === 0 && B.errs.length === 0, A.errs.concat(B.errs).join('|'));
  console.log('\n' + res.filter(Boolean).length + ' PASS, ' + res.filter(x => !x).length + ' FAIL');
  await b.close(); srv.close(); api.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
