// v41.5 — riassunto/mappa a mano: dopo la correzione si può far rivalutare (storico dei voti). Uso: node tests/e2e-rivaluta.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'La fotosintesi', subject: 'scienze', keyTerms: [{ term: 'clorofilla', definition: 'pigmento verde' }],
      sections: [{ title: 'Luce e foglie', content: 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante grazie alla clorofilla.' }, { title: 'Ingredienti', content: 'Servono acqua, anidride carbonica e luce. Si produce glucosio e ossigeno.' }], quiz: [] }]));
    localStorage.setItem('algormind_handwork_v1', JSON.stringify([{ id: 'hw_1', lessonId: 'L1', topic: 'La fotosintesi', subject: 'scienze', kind: 'summary', at: 1000, text: 'Le piante sono verdi.', voto: 4, stelle: 1, res: { voto: 4, stelle: 1, commento: 'Troppo corto', criteri: [], presi: [], mancanti: ['clorofilla'], errori: [], approx: true, engine: 'locale' }, thumb: '' }])); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  await pg.evaluate(() => AlgorHand.view('hw_1')); await pg.waitForTimeout(500);
  ok('Il riquadro «Correggi e rivaluta» c\'è', await pg.locator('#hw-fix').count() === 1);
  await pg.evaluate(() => document.querySelector('#hw-fix').closest('details').open = true);
  await pg.click('[data-fixeval]'); await pg.waitForTimeout(300);
  ok('Senza modifiche non rivaluta', await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_handwork_v1'))[0].voto === 4));
  await pg.evaluate(() => document.querySelector('#hw-fix').closest('details').open = true);
  await pg.fill('#hw-fix', 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie grazie alla clorofilla. Servono acqua e anidride carbonica e si produce glucosio e ossigeno.');
  await pg.click('[data-fixeval]'); await pg.waitForTimeout(900);
  const r = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_handwork_v1'))[0]);
  ok('Dopo la correzione il voto sale e si salva', r.voto > 4, 'voto=' + r.voto);
  ok('Lo storico conserva il voto precedente', (r.storia || []).length === 1 && r.storia[0].voto === 4);
  ok('La schermata mostra «prima → ora»', await pg.evaluate(() => /Valutazioni precedenti: 4/.test(document.body.textContent)));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
