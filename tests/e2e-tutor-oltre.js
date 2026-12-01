// v41.22 — Il Tutor, se la lezione non ha la risposta, chiede all'AI (SIMULATA qui), lo dichiara e mostra anche un'immagine (Wikipedia SIMULATA).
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
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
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
  await pg.evaluate(() => { window.__prompts = []; AlgorAI.generate = async req => { window.__prompts.push(req.prompt); return /opliti/i.test(req.prompt.split('Domanda dello studente:')[1] || '') ? '```json\n{"inLesson":false,"answer":"Gli opliti spartani portavano un elmo di bronzo, uno scudo rotondo (hoplon), una lancia lunga e una spada corta.","image":"Oplita"}\n```' : '{"inLesson":true,"answer":"Sparta si trovava nel Peloponneso.","image":""}'; }; });
  await pg.evaluate(() => VSTutor.open('L1')); await pg.waitForTimeout(800);
  const r = await pg.evaluate(() => VSTutor.ask('Come erano equipaggiati gli opliti spartani?')); await pg.waitForTimeout(2500);
  ok('Domanda fuori lezione: risposta dell\'AI (non «non lo so»)', r.source === 'ai' && r.outside === true && /elmo di bronzo/.test(r.text), JSON.stringify(r));
  const lab = await pg.evaluate(() => [...document.querySelectorAll('.vs-tt-m--tutor small')].map(x => x.textContent).join('|'));
  ok('Dichiara che non è nella lezione', /Non è nella lezione/.test(lab), lab);
  let n = 0; for (let k = 0; k < 8 && !n; k++) { n = await pg.evaluate(() => document.querySelectorAll('.vs-tt-img .am-fig:not(.am-sk) img').length); if (!n) await pg.waitForTimeout(500); }
  ok('Sotto la risposta compare l\'immagine (Oplita)', n === 1, String(n));
  ok('Il prompt dice di rispondere anche fuori dalla lezione', await pg.evaluate(() => window.__prompts.some(p => /NON la contiene/.test(p) && /JSON/.test(p))));
  const r2 = await pg.evaluate(() => VSTutor.ask('Dove si trovava Sparta?')); await pg.waitForTimeout(800);
  ok('Domanda dentro la lezione: etichetta «tratta dalla lezione», nessuna immagine nuova', r2.source === 'ai' && !r2.outside && (await pg.evaluate(() => document.querySelectorAll('.vs-tt-img').length)) === 1, JSON.stringify(r2));
  await pg.evaluate(() => { AlgorAI.generate = async () => 'Sparta era in Grecia.'; });
  const r3 = await pg.evaluate(() => VSTutor.ask('E Atene?')); ok('Risposta AI in testo semplice: funziona ancora', r3.source === 'ai' && /Grecia/.test(r3.text), JSON.stringify(r3));
  await pg.evaluate(() => { AlgorAI.generate = async () => { throw new Error('x'); }; });
  const r4 = await pg.evaluate(() => VSTutor.ask('Chi vinse a Maratona?')); ok('AI che non risponde: ripiego sulla lezione, senza errori', r4.source === 'lesson' && /AI ora non risponde|Non trovo|Sparta/.test(r4.text), JSON.stringify(r4));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  console.log('\n' + res.filter(Boolean).length + ' PASS, ' + res.filter(x => !x).length + ' FAIL');
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
