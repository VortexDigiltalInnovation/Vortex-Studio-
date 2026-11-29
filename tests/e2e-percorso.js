// v41.13 — Percorso: Creata → Studia → Fissa → Verifica → Ripasso; flashcard automatiche; avviso «ora fai questo».
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const kt = [{ term: 'Atrio', definition: 'Cavità del cuore che riceve il sangue dalle vene.' }, { term: 'Ventricolo', definition: 'Cavità del cuore che spinge il sangue nelle arterie.' }];
  const mk = (id, topic, extra) => Object.assign({ id, createdAt: 1, topic, subject: 'scienze', keyTerms: kt, quiz: [], sections: [{ title: 'Cuore', content: 'Il cuore ha quattro cavità e pompa il sangue.' }, { title: 'Vasi', content: 'Arterie e vene.' }] }, extra || {});
  await pg.addInitScript((arg) => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([arg.a, arg.b])); localStorage.setItem('vs_core_v1', JSON.stringify({ quiz: { L2: { best: 90, last: 90, at: new Date().toISOString() } } })); }, { a: mk('L1', 'Il cuore'), b: mk('L2', 'I polmoni', { quiz: [{ question: 'q?', options: ['a', 'b', 'c'], answer: 0 }] }) });
  await pg.goto(base); await pg.waitForTimeout(1500);
  const P = id => pg.evaluate(i => VSCore.path(i).stages.map(s => s.k + ':' + s.state).join(','), id);
  ok('Lezione nuova: Creata fatta, si parte da «Studia»', /create:done,study:cur,fix:todo,check:todo,review:todo/.test(await P('L1')), await P('L1'));
  ok('Il prossimo passo è lo studio col Tutor', await pg.evaluate(() => VSCore.next('L1').act === 'tutor'));
  ok('Lezione già verificata: non viene rimandata allo studio', await pg.evaluate(() => VSCore.next('L2').act !== 'tutor'));
  ok('…e il suo percorso risulta «Studia» fatto', /study:done/.test(await P('L2')), await P('L2'));
  // Home mostra il percorso
  const hs = await pg.evaluate(() => document.querySelectorAll('#vs-home [data-path] li').length);
  ok('Home: percorso a 5 passi visibile', hs === 5, String(hs));
  // flashcard automatiche alla creazione
  const n0 = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_cards_v1') || '[]').filter(c => c.lessonId === 'L3').length);
  await pg.evaluate(l => { const a = JSON.parse(localStorage.getItem('algormind_lessons_v1')); a.push(l); localStorage.setItem('algormind_lessons_v1', JSON.stringify(a)); window.dispatchEvent(new CustomEvent('am:lesson', { detail: l })); }, mk('L3', 'Il sangue'));
  await pg.waitForTimeout(400);
  const n1 = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_cards_v1') || '[]').filter(c => c.lessonId === 'L3').length);
  ok('Nuova lezione: flashcard create da sole', n0 === 0 && n1 >= 2, n0 + '→' + n1);
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('am:lesson', { detail: JSON.parse(localStorage.getItem('algormind_lessons_v1')).find(x => x.id === 'L3') }))); await pg.waitForTimeout(300);
  ok('…senza duplicarle se l\'evento si ripete', await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_cards_v1')).filter(c => c.lessonId === 'L3').length) === n1);
  // fine studio → avviso e passo successivo
  await pg.evaluate(() => VSCore.markStudied('L1')); await pg.waitForTimeout(1500);
  ok('Dopo lo studio il percorso avanza a «Fissa»', /study:done,fix:cur/.test(await P('L1')), await P('L1'));
  const cy = await pg.evaluate(() => { const c = document.getElementById('vs-carry'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
  ok('Compare «Studio completato · Ora: …»', /Studio completato/.test(cy) && /Ora:/.test(cy), cy);
  await pg.click('#vs-carry [data-cy="go"]'); await pg.waitForTimeout(900);
  ok('«Vai» porta al passo successivo (lavoro a mano)', await pg.evaluate(() => !!document.querySelector('.modal-backdrop.open') || document.body.classList.contains('vs-lesson-on')));
  ok('L\'avviso sparisce dopo l\'uso', await pg.evaluate(() => !document.getElementById('vs-carry')));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
