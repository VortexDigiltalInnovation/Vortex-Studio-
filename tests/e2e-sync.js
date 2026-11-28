// Prova di sincronizzazione tra due "dispositivi" (due browser isolati) contro il vero worker.js e un DB SQLite.
// Uso: NODE_PATH=$(npm root -g) node tests/e2e-sync.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { makeD1 } = require('./lib/d1.js');
const root = process.argv[2] || path.join(__dirname, '..');
const res = []; const ok = (n, c, x) => res.push((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : ''));
(async () => {
  const wf = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-')), 'worker.mjs'); fs.copyFileSync(path.join(root, 'worker.js'), wf);
  const W = await import('file://' + wf); const env = { VORTEX_ACCESS_TOKEN: 'tok-prova', DB: makeD1() };
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
  const srv = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x');
    if (u.pathname.startsWith('/v1/')) {
      const chunks = []; for await (const c of q) chunks.push(c);
      const resp = await W.default.fetch(new Request('http://x' + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks) }), env);
      r.writeHead(resp.status, Object.fromEntries(resp.headers)); r.end(Buffer.from(await resp.arrayBuffer())); return;
    }
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
  }).listen(0);
  const base = 'http://localhost:' + srv.address().port;
  const b = await chromium.launch();
  const errs = [];
  async function device(name, lessons) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' }); const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(name + ': ' + e.message));
    await pg.addInitScript(l => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (l && !localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('algormind_lessons_v1', JSON.stringify(l)); } }, lessons);
    await pg.goto(base + '/index.html'); await pg.waitForTimeout(1200); return { ctx, pg, name };
  }
  const L = (id, t) => ({ id, topic: t, subject: 'scienze', summary: 's', sections: [], keyTerms: [], quiz: [] });
  const ids = d => d.pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_lessons_v1') || '[]').map(x => x.id).sort());
  const settle = async (d, ms = 1500) => { await d.pg.evaluate(() => VSSync.syncNow()); await d.pg.waitForTimeout(ms); };

  // --- Dispositivo A: attiva
  const A = await device('A', [L('L1', 'La fotosintesi segretissima'), L('L2', 'Le frazioni')]);
  await A.pg.click('#vs-nav [data-dest="all"]'); await A.pg.waitForTimeout(300);
  ok('Tutto mostra "Sincronizza dispositivi"', await A.pg.locator('#vs-all [data-cap="vs-sync"]').count() === 1);
  await A.pg.click('#vs-all [data-cap="vs-sync"]'); await A.pg.waitForTimeout(300);
  await A.pg.fill('#vsy-url', base); await A.pg.fill('#vsy-tok', 'tok-prova');
  await A.pg.screenshot({ path: process.argv[3] + '/s1-setup.png' });
  await A.pg.click('[data-a="create"]'); await A.pg.waitForTimeout(2500);
  const link = await A.pg.inputValue('#vsy-show').catch(() => '');
  ok('A: attivazione riuscita e codice mostrato', /^VS1\./.test(link), link.slice(0, 12));
  await A.pg.screenshot({ path: process.argv[3] + '/s2-active.png' });
  const row = env.DB._raw.prepare('SELECT COUNT(*) c FROM sync_doc').get().c;
  ok('Server ha 1 documento', row === 1);
  const blob = env.DB._raw.prepare('SELECT body FROM sync_chunk').get().body;
  ok('Sul server non c\'è testo in chiaro', !Buffer.from(blob, 'base64').toString('latin1').includes('fotosintesi') && !blob.includes('fotosintesi'));

  // --- Dispositivo B: collega e riceve
  const B = await device('B', null);
  ok('B parte senza lezioni', (await ids(B)).length === 0);
  await B.pg.evaluate(() => VSSyncUI.open()); await B.pg.waitForTimeout(200);
  await B.pg.fill('#vsy-link', link); await B.pg.click('[data-a="connect"]'); await B.pg.waitForTimeout(2500);
  const pend = await B.pg.evaluate(() => VSSync.hasPending());
  ok('B: dati in arrivo in attesa di essere applicati', pend === true);
  await B.pg.reload(); await B.pg.waitForTimeout(1500);
  ok('B: dopo l\'aggiornamento ha le lezioni di A', JSON.stringify(await ids(B)) === '["L1","L2"]', JSON.stringify(await ids(B)));

  // --- A aggiunge, B riceve
  await A.pg.evaluate(() => { const l = JSON.parse(localStorage.getItem('algormind_lessons_v1')); l.push({ id: 'L3', topic: 'Nuova da A', subject: 'storia', summary: 's', sections: [], keyTerms: [], quiz: [] }); localStorage.setItem('algormind_lessons_v1', JSON.stringify(l)); });
  await A.pg.waitForTimeout(6500);   // scatta da sola dopo 5 s
  await settle(B);
  ok('B: segnala dati nuovi con l\'avviso', await B.pg.locator('#vs-sync-banner').count() === 1);
  await B.pg.screenshot({ path: process.argv[3] + '/s3-banner.png' });
  await B.pg.reload(); await B.pg.waitForTimeout(1500);
  ok('B: riceve L3 aggiunta su A', JSON.stringify(await ids(B)) === '["L1","L2","L3"]', JSON.stringify(await ids(B)));

  // --- Modifiche contemporanee: A cancella L1, B aggiunge L4 (nessuno vede l'altro prima)
  await A.pg.evaluate(() => { const l = JSON.parse(localStorage.getItem('algormind_lessons_v1')).filter(x => x.id !== 'L1'); localStorage.setItem('algormind_lessons_v1', JSON.stringify(l)); });
  await B.pg.evaluate(() => { const l = JSON.parse(localStorage.getItem('algormind_lessons_v1')); l.push({ id: 'L4', topic: 'Nuova da B', subject: 'arte', summary: 's', sections: [], keyTerms: [], quiz: [] }); localStorage.setItem('algormind_lessons_v1', JSON.stringify(l)); });
  await Promise.all([settle(A, 2500), settle(B, 2500)]);
  await settle(A); await settle(B);
  await A.pg.reload(); await B.pg.reload(); await A.pg.waitForTimeout(1500); await B.pg.waitForTimeout(1500);
  await settle(A); await settle(B); await A.pg.reload(); await B.pg.reload(); await A.pg.waitForTimeout(1500);
  const ia = await ids(A), ib = await ids(B);
  ok('Modifiche contemporanee: i due dispositivi convergono', JSON.stringify(ia) === JSON.stringify(ib), JSON.stringify(ia) + ' / ' + JSON.stringify(ib));
  ok('…senza perdere L4 e senza far risorgere L1', JSON.stringify(ia) === '["L2","L3","L4"]', JSON.stringify(ia));

  // --- Preferenze Bambini
  await A.pg.evaluate(() => { localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Leo', stars: 12 })); });
  await A.pg.waitForTimeout(6500); await settle(B); await B.pg.reload(); await B.pg.waitForTimeout(1200);
  const kids = await B.pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_kids_v1') || 'null'));
  ok('Preferenze Bambini arrivano su B', kids && kids.name === 'Leo' && kids.stars === 12, JSON.stringify(kids));

  // --- Segreti non sincronizzati
  await A.pg.evaluate(() => { localStorage.setItem('algormind_gemini_key', 'CHIAVE-SEGRETA-123'); localStorage.setItem('algormind_ai_engine_v1', JSON.stringify({ proxyToken: 'TOKEN-SEGRETO' })); localStorage.setItem('algormind_lessons_v1', localStorage.getItem('algormind_lessons_v1')); });
  await settle(A, 2000);
  const all = env.DB._raw.prepare('SELECT body FROM sync_chunk').all().map(r => r.body).join('');
  const bGem = await B.pg.evaluate(() => localStorage.getItem('algormind_gemini_key'));
  ok('Chiave Gemini non arriva su B', bGem === null);

  // --- Codice sbagliato
  const C = await device('C', null);
  const bad = 'VS1.' + Buffer.from(JSON.stringify({ u: base, t: 'tok-prova', c: 'ZZZZZ-ZZZZZ-ZZZZZ-ZZZZZ' })).toString('base64url');
  await C.pg.evaluate(() => VSSyncUI.open()); await C.pg.fill('#vsy-link', bad); await C.pg.click('[data-a="connect"]'); await C.pg.waitForTimeout(2500);
  const t = await C.pg.innerText('#vs-sync-ui');
  ok('Un codice diverso trova un archivio vuoto e non vede i dati di A', (await ids(C)).length === 0);
  // --- Token sbagliato
  const D = await device('D', null);
  const badTok = 'VS1.' + Buffer.from(JSON.stringify({ u: base, t: 'sbagliato', c: link ? JSON.parse(Buffer.from(link.slice(4), 'base64url').toString()).c : '' })).toString('base64url');
  await D.pg.evaluate(() => VSSyncUI.open()); await D.pg.fill('#vsy-link', badTok); await D.pg.click('[data-a="connect"]'); await D.pg.waitForTimeout(2000);
  const tt = await D.pg.innerText('#vs-sync-ui');
  ok('Token sbagliato: errore chiaro e nessun collegamento', /non autorizzato/i.test(tt) && !(await D.pg.evaluate(() => VSSync.config())), tt.replace(/\s+/g, ' ').slice(0, 120));
  // --- Scollega
  await A.pg.evaluate(() => VSSyncUI.open()); await A.pg.waitForTimeout(200);
  A.pg.on('dialog', d => d.accept()); await A.pg.click('[data-a="off"]'); await A.pg.waitForTimeout(300);
  ok('Scollega: i dati restano su A', (await ids(A)).length === 3 && !(await A.pg.evaluate(() => VSSync.config())));
  ok('Nessun errore JS', errs.length === 0, errs.join(' | '));
  console.log(res.join('\n')); await b.close(); srv.close();
})().catch(e => { console.log(res.join('\n')); console.error('CRASH', e); process.exit(1); });
