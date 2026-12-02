// v41.34 — immagini pertinenti: (1) l'AI sceglie i soggetti anche col Worker/AI libera, (2) ripiego su Wikimedia Commons quando la pagina di Wikipedia non ha immagine,
// (3) i file di Commons passano dal filtro di sicurezza e scartano loghi/icone. Wikipedia, Commons e AI SIMULATE. Uso: node tests/e2e-immagini-commons.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const U = n => 'https://upload.wikimedia.org/wikipedia/commons/thumb/x/' + n + '/640px-' + n;
  const FILES = [
    { index: 1, title: 'File:Cuore umano vista anteriore.jpg', categories: [], imageinfo: [{ thumburl: U('Cuore_umano.jpg'), width: 1200, height: 900, extmetadata: { ImageDescription: { value: 'Il muscolo cardiaco (cuore umano) visto davanti' } } }] },
    { index: 2, title: 'File:Cuore umano nudo.jpg', categories: [{ title: 'Category:Nudity' }], imageinfo: [{ thumburl: U('Nudo.jpg'), width: 1200, height: 900, extmetadata: { ImageDescription: { value: 'muscolo cardiaco' } } }] },
    { index: 3, title: 'File:Muscolo cardiaco logo.png', categories: [], imageinfo: [{ thumburl: U('Logo.png'), width: 900, height: 900, extmetadata: { ImageDescription: { value: 'muscolo cardiaco' } } }] },
    { index: 4, title: 'File:Sedia di legno.jpg', categories: [], imageinfo: [{ thumburl: U('Sedia.jpg'), width: 1200, height: 900, extmetadata: { ImageDescription: { value: 'una sedia' } } }] }
  ];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await c.route(/upload\.wikimedia\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await c.route(/commons\.wikimedia\.org/, r => { const u = new URL(r.request().url()); if (u.searchParams.get('generator') === 'search') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: FILES } }) });
    const t = (u.searchParams.get('titles') || '').split('|').filter(Boolean); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: t.map(x => ({ title: x, categories: [], imageinfo: [{ extmetadata: {} }] })) } }) }); });
  // Wikipedia: la pagina «Muscolo cardiaco» esiste ma NON ha immagine in testa; la ricerca non trova nulla con foto
  await c.route(/it\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()), t = u.searchParams.get('titles');
    const pages = t ? [t === 'Muscolo cardiaco' ? { title: t, description: 'tessuto muscolare del cuore', extract: 'Il muscolo cardiaco forma la parete del cuore e spinge il sangue.' } : { title: t, missing: true }] : [];
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) }); });
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Il cuore', subject: 'scienze', intro: 'Il sangue porta ossigeno al corpo.', keyTerms: [{ term: 'Cuore', definition: 'Organo muscolare che pompa il sangue.' }], quiz: [], sections: [{ title: 'Il cuore', content: 'Il cuore è una pompa che spinge il sangue nei vasi del corpo umano.' }, { title: 'Le vene', content: 'Le vene riportano il sangue al cuore dopo il giro nel corpo.' }] }])); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  // Motore: Worker personale (chiave «libera», provider proxy) — prima di 41.34 in questo caso l'AI NON sceglieva i soggetti
  await pg.evaluate(() => { window.__ai = 0; AlgorAI.effectiveKey = () => 'algormind-free-ai'; AlgorAI.provider = () => 'proxy';
    const nf = window.fetch.bind(window); window.fetch = (u, i) => { const s = String(u && u.url || u); if (s.includes('generativelanguage')) { window.__ai++; return Promise.resolve(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ intro: ['Muscolo cardiaco'], chapters: [['Muscolo cardiaco'], ['Vena']] }) }] } }] }), { status: 200 })); } return nf(u, i); }; });
  await pg.click('#vs-home [data-act="go"]'); await pg.waitForTimeout(3500);
  ok('Col Worker l\'AI sceglie i soggetti', await pg.evaluate(() => window.__ai) >= 1);
  const srcs = await pg.evaluate(() => [...document.querySelectorAll('#vs-tutor .am-fig:not(.am-sk) img')].map(i => i.src));
  ok('Compare l\'immagine da Commons (la pagina Wikipedia non ne aveva)', srcs.length === 1 && srcs[0].includes('Cuore_umano.jpg'), srcs.join(','));
  const titles = await pg.evaluate(async () => { const r = await AlgorImages.find(['Muscolo cardiaco'], 0, AlgorImages.looseCtx()); return r ? r.entry.list.map(x => x.title + '|' + x.src) : []; });
  ok('Scartati: file nudo, logo e foto fuori tema', titles.length >= 1 && titles.every(t => !/Nudo|Logo|Sedia/.test(t)), titles.join(' ; '));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
