// v41.24 — Pannello del prof (Gufo): sta dentro lo schermo, il campo di scrittura è raggiungibile, la risposta con immagine compare nel pannello.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const PAGES = { 'Oplita': { title: 'Oplita', description: 'fante pesante della Grecia antica', extract: 'Gli opliti combattevano con lancia, scudo e elmo.', thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/Hoplite.jpg', width: 640, height: 480 }, pageimage: 'Hoplite.jpg' } };
  const c = await b.newContext({ viewport: { width: 390, height: 700 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await c.route(/upload\.wikimedia\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await c.route(/commons\.wikimedia\.org/, r => { const t = (new URL(r.request().url()).searchParams.get('titles') || '').split('|').filter(Boolean); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: t.map(x => ({ title: x, categories: [], imageinfo: [{ extmetadata: {} }] })) } }) }); });
  await c.route(/it\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()), t = u.searchParams.get('titles'), s = u.searchParams.get('gsrsearch'); let pages = [];
    if (t) pages = [PAGES[t] ? { ...PAGES[t] } : { title: t, missing: true }]; else if (s) pages = Object.values(PAGES).filter(p => p.title.toLowerCase().includes(s.toLowerCase().split(' ')[0])).map((p, i) => ({ ...p, index: i + 1 }));
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) }); });
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); localStorage.setItem('vs_onboard_v1', '1'); localStorage.setItem('algormind_kids_v1', JSON.stringify({ enabled: false, onboarded: true }));
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Sparta', subject: 'storia', intro: 'Sparta era una città della Grecia.',
      sections: [{ title: 'La città', content: 'Sparta si trovava nel Peloponneso. I giovani spartani venivano educati alla disciplina fin da bambini.' }],
      keyTerms: [{ term: 'Sparta', definition: 'Città della Grecia antica' }], quiz: [] }])); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { AlgorAI.generate = async req => /armature|opliti/i.test(req.prompt.split('Domanda dello studente:')[1] || '') ? '{"inLesson":false,"answer":"Gli opliti portavano elmo di bronzo, corazza, schinieri e scudo rotondo.","image":"Oplita"}' : '{"inLesson":true,"answer":"Sparta era nel Peloponneso.","image":""}'; });
  await pg.click('#vs-tutorbar [data-act], #vs-tutorbar button >> nth=0').catch(() => { });
  await pg.evaluate(() => { const fab = document.querySelector('#vs-ai-fab, .vs-ai-fab'); if (fab) fab.click(); else { const b = [...document.querySelectorAll('#vs-tutorbar button')].find(x => /Chiedi|Tutor|Cosa studio|aiuto/i.test(x.textContent)); b && b.click(); } });
  await pg.waitForTimeout(500);
  const open = await pg.evaluate(() => document.getElementById('vs-ai').classList.contains('open')); ok('Il pannello del prof si apre', open);
  for (let k = 0; k < 6; k++) { await pg.fill('#vs-ai-input', k < 5 ? 'Dove si trovava Sparta ' + k + '?' : 'Vorrei vedere le armature degli opliti spartani'); await pg.press('#vs-ai-input', 'Enter'); await pg.waitForTimeout(500); }
  await pg.waitForTimeout(2500);
  const g = await pg.evaluate(() => { const c = document.querySelector('.vs-ai-card').getBoundingClientRect(), f = document.querySelector('.vs-ai-form').getBoundingClientRect(), bd = document.querySelector('.vs-ai-body'); return { cardBottom: Math.round(c.bottom), formBottom: Math.round(f.bottom), inner: innerHeight, bodyScroll: bd.scrollHeight > bd.clientHeight, atEnd: Math.abs(bd.scrollTop + bd.clientHeight - bd.scrollHeight) < 3 }; });
  ok('La scheda sta dentro lo schermo e il campo di scrittura è visibile', g.formBottom <= g.inner && g.cardBottom <= g.inner, JSON.stringify(g));
  ok('Con molti messaggi il corpo scorre ed è portato in fondo', g.bodyScroll && g.atEnd, JSON.stringify(g));
  const txt = await pg.evaluate(() => document.querySelector('.vs-ai-body').innerText);
  ok('La risposta sull\'armatura compare nel pannello, dichiarata come AI', /elmo di bronzo/.test(txt) && /Non è nella lezione/.test(txt), txt.slice(-160));
  let n = 0; for (let k = 0; k < 8 && !n; k++) { n = await pg.evaluate(() => document.querySelectorAll('.vs-ai-img .am-fig:not(.am-sk) img').length); if (!n) await pg.waitForTimeout(500); }
  ok('…con l\'immagine', n === 1, String(n));
  ok('Il pannello resta aperto (non si chiude per rispondere)', await pg.evaluate(() => document.getElementById('vs-ai').classList.contains('open')));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  console.log('\n' + res.filter(Boolean).length + ' PASS, ' + res.filter(x => !x).length + ' FAIL');
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
