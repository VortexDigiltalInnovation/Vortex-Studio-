// v41.40 — «le immagini le voglio tutte»: le foto non vengono più scartate per una pertinenza troppo severa (restavano solo le mappe);
// le ricerche partono tre alla volta; la lezione NON si arricchisce da sola (riaprirla a metà lettura la bloccava). Wikipedia, Commons e AI SIMULATE.
// Uso: node tests/e2e-immagini-tutte.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const U = n => 'https://upload.wikimedia.org/wikipedia/commons/thumb/x/' + n + '/640px-' + n;
  const PAGES = {
    'Fotosintesi': { title: 'Fotosintesi', description: 'processo biologico', extract: 'Processo con cui i vegetali producono zuccheri.', pageimage: 'Foglia_verde.jpg', thumbnail: { source: U('Foglia_verde.jpg'), width: 640 } },
    'Clorofilla': { title: 'Clorofilla', description: 'molecola delle piante', extract: 'Pigmento.', pageimage: 'Clorofilla.jpg', thumbnail: { source: U('Clorofilla.jpg'), width: 640 } },
    'Genova': { title: 'Genova', description: 'comune italiano, capoluogo della Liguria', extract: 'Genova è un comune italiano di 560 000 abitanti.', pageimage: 'Genova_porto.jpg', thumbnail: { source: U('Genova_porto.jpg'), width: 640 } },
    'Portofino': { title: 'Portofino', description: 'frazione di Santa Margherita', extract: 'Borgo marinaro.', pageimage: 'Portofino_baia.jpg', thumbnail: { source: U('Portofino_baia.jpg'), width: 640 } },
    'Stoma': { title: 'Stoma', description: 'apertura microscopica', extract: 'Piccolo foro delle foglie.', pageimage: 'Stoma.jpg', thumbnail: { source: U('Stoma.jpg'), width: 640 } }
  };
  const MAP = { index: 1, title: 'Mappa della fotosintesi', description: 'mappa', pageimage: 'Mappa_mondo.png', thumbnail: { source: U('Mappa_mondo.png'), width: 640 } };
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await c.route(/upload\.wikimedia\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await c.route(/commons\.wikimedia\.org/, r => { const u = new URL(r.request().url()); const t = (u.searchParams.get('titles') || '').split('|').filter(Boolean);
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: u.searchParams.get('generator') === 'search' ? [] : t.map(x => ({ title: x, categories: [], imageinfo: [{ extmetadata: {} }] })) } }) }); });
  await c.route(/it\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()), t = u.searchParams.get('titles');
    // le ricerche testuali rispondono SOLO con una mappa (com'era sul telefono); i titoli esatti con la foto
    const pages = t ? [PAGES[t] ? Object.assign({ index: 1 }, PAGES[t]) : { title: t, missing: true }] : [MAP];
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) }); });
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'La fotosintesi', subject: 'scienze', intro: 'Le piante verdi producono il loro cibo.', keyTerms: [{ term: 'Clorofilla', definition: 'pigmento' }], quiz: [],
      visuals: { intro: ['Fotosintesi'], chapters: [['Clorofilla', 'Stoma']] },
      sections: [{ title: 'Luce e foglie', content: 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante.' }] }])); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { window.__gem = 0; const nf = window.fetch.bind(window); window.fetch = (u, i) => { if (String(u && u.url || u).includes('generativelanguage')) window.__gem++; return nf(u, i); }; AlgorAI.effectiveKey = () => 'AIzaFAKEKEY'; });
  await pg.evaluate(() => AlgorScanner.openLesson(AlgorScanner.getLessons()[0])); await pg.waitForTimeout(3500);
  const figs = await pg.evaluate(() => [...document.querySelectorAll('#pane-lesson .am-fig:not(.am-sk) img')].map(i => i.src));
  ok('Nella lezione compaiono FOTO (non solo mappe): introduzione e capitolo', figs.length >= 2 && figs.every(s => !/Mappa/.test(s)), figs.map(s => s.split('/').pop()).join(', '));
  ok('Il capitolo ha la foto del primo soggetto scelto dall\'AI (Clorofilla)', figs.some(s => /Clorofilla/.test(s)));
  // lezione di GEOGRAFIA (come la Liguria): «comune italiano», «frazione»… non sono più «fuori tema»
  const geo = await pg.evaluate(async () => {
    const L2 = { id: 'L2', createdAt: 2, topic: 'La Liguria', subject: 'geografia', intro: 'Com\'è fatta la Liguria.', keyTerms: [], quiz: [], visuals: { intro: ['Genova'], chapters: [['Portofino']] }, sections: [{ title: 'Il territorio', content: 'La Liguria è una regione stretta tra mare e montagna con molte città sulla costa.' }] };
    AlgorScanner.saveLesson(L2); AlgorScanner.openLesson(L2); await new Promise(r => setTimeout(r, 3500));
    return [...document.querySelectorAll('#pane-lesson .am-fig:not(.am-sk) img')].map(i => i.src.split('/').pop());
  });
  ok('Geografia: compaiono Genova («comune italiano») e Portofino («frazione»), non solo la mappa', geo.some(x => /Genova/.test(x)) && geo.some(x => /Portofino/.test(x)) && !geo.some(x => /Mappa/.test(x)), geo.join());
  // ultimo tentativo: ricerca senza confronto con il testo quando quella severa non trova nulla
  const loose = await pg.evaluate(async () => { const ctx = AlgorImages.mkCtx(['Argomento lontanissimo senza parole comuni', 3], ['altro testo qualsiasi', 1]); const r = await AlgorImages.find(['Stoma'], 0, ctx); return r ? r.entry.list.map(x => x.file) : []; });
  ok('Se la ricerca severa non trova nulla, il tentativo largo trova comunque la foto (non la mappa)', loose.includes('Stoma.jpg'), loose.join());
  // senza soggetti dell'AI: una pagina con poche parole in comune con la lezione ora passa (prima serviva un punteggio di 1,5)
  const weak = await pg.evaluate(async () => { const ctx = AlgorImages.mkCtx(['La fotosintesi', 3], ['Le piante verdi producono il loro cibo.', 0.5]); const r = await AlgorImages.find(['Clorofilla'], 0, ctx); return r ? r.entry.list.map(x => x.file) : []; });
  ok('Senza soggetti dell\'AI: pagina con poche parole in comune passa comunque', weak.includes('Clorofilla.jpg'), weak.join());
  // niente arricchimento automatico (con chiave Gemini partiva dopo 4 s e riapriva la lezione)
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('am:lesson', { detail: AlgorScanner.getLessons()[0] }))); await pg.waitForTimeout(5500);
  ok('Nessun «arricchimento» automatico dopo la creazione (nessuna chiamata AI da solo)', await pg.evaluate(() => window.__gem) === 0, 'chiamate: ' + await pg.evaluate(() => window.__gem));
  ok('La lezione resta aperta e non viene ricaricata', await pg.evaluate(() => document.getElementById('modal-lesson').classList.contains('open')));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
