// v41.26 — Filtro foto Bambini più largo: passano armi/armature/battaglie, restano fuori palese violenza, organi veri, nudo e simili.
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
    if (t) pages = [PAGES[t] ? { ...PAGES[t] } : { title: t, missing: true }]; else if (s) pages = Object.values(PAGES).map((p, i) => ({ ...p, index: i + 1 }));
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) }); });
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); localStorage.setItem('vs_onboard_v1', '1'); localStorage.setItem('algormind_kids_v1', JSON.stringify({ enabled: false, onboarded: true }));
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Sparta', subject: 'storia', intro: 'Sparta era una città della Grecia.',
      sections: [{ title: 'La città', content: 'Sparta si trovava nel Peloponneso. I giovani spartani venivano educati alla disciplina fin da bambini.' }],
      keyTerms: [{ term: 'Sparta', definition: 'Città della Grecia antica' }], quiz: [] }])); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  await pg.evaluate(() => document.body.classList.add('kids-on'));
  const chk = (title, cats, desc) => pg.evaluate(a => AlgorImages.safety.check({ title: a[0], desc: a[2] || '', cats: a[1] || [], src: 'x.jpg' }), [title, cats, desc]);
  ok('Livello Bambini = kid', await pg.evaluate(() => AlgorImages.safety.level()) === 'kid');
  for (const [t, c] of [['Armatura di un oplita', ['Hoplite armour', 'Weapons']], ['Battaglia di Maratona', ['Battles of the Greco-Persian Wars']], ['Guerra del Peloponneso', []], ['Pistola ad acqua', []], ['La morte di Socrate', ['Paintings']], ['Spada romana', ['Swords']], ['Peste di Atene', []]])
    ok('Passa: ' + t, (await chk(t, c)) === null, String(await chk(t, c)));
  for (const [t, c] of [['Strage di civili', []], ['Esecuzione pubblica', []], ['Autopsia', []], ['Cuore umano durante un intervento chirurgico', []], ['Preparato', ['Human organs (anatomy)']], ['Foto', ['Dissections']], ['Nudo di donna', []], ['Cadavere', []], ['Tortura', []], ['Foto', ['Massacres']]])
    ok('Bloccata: ' + t + (c[0] ? ' [' + c[0] + ']' : ''), (await chk(t, c)) !== null);
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  console.log('\n' + res.filter(Boolean).length + ' PASS, ' + res.filter(x => !x).length + ' FAIL');
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
