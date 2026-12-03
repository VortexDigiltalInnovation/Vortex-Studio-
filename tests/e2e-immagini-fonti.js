// v41.43 — più fonti per le immagini: galleria dell'articolo (it + en via collegamento lingue), Commons, Openverse (spento in Modalità Bambini). Rete SIMULATA. Uso: node tests/e2e-immagini-fonti.js <cartella-app>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..'); const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const U = n => 'https://upload.wikimedia.org/wikipedia/commons/thumb/x/' + n + '/640px-' + n;
  const J = o => ({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  const calls = { ov: 0, en: 0 };
  const info = { 'Porto di Genova gru.jpg': 'Le gru del porto di Genova', 'Porto di Genova nudo.jpg': 'Porto di Genova', 'Porto antico Genova.jpg': 'Il porto di Genova dall\'alto', 'Genoa harbour container.jpg': 'Container nel porto di Genova (Genoa)', 'Porto di Genova mappa.jpg': 'mappa' };
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await c.route(/upload\.wikimedia\.org|api\.openverse\.org\/v1\/images\/.+\/thumb/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await c.route(/it\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()), t = u.searchParams.get('titles');
    if (t === 'Porto di Genova') return r.fulfill(J({ query: { pages: [{ title: t, description: 'porto marittimo', images: [{ title: 'File:Porto di Genova gru.jpg' }, { title: 'File:Porto di Genova nudo.jpg' }, { title: 'File:Commons-logo.svg' }, { title: 'File:Porto antico Genova.jpg' }, { title: 'File:Flag of Italy.svg' }], langlinks: [{ lang: 'en', title: 'Port of Genoa' }] }] } }));
    r.fulfill(J({ query: { pages: t ? [{ title: t, missing: true }] : [] } })); });
  await c.route(/en\.wikipedia\.org\/w\/api\.php/, r => { calls.en++; r.fulfill(J({ query: { pages: [{ title: 'Port of Genoa', images: [{ title: 'File:Genoa harbour container.jpg' }, { title: 'File:Porto di Genova mappa.jpg' }] }] } })); });
  await c.route(/commons\.wikimedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()); if (u.searchParams.get('generator') === 'categorymembers') { calls.cat = (calls.cat || 0) + 1; return r.fulfill(J({ query: { pages: u.searchParams.get('gcmtitle') === 'Category:Port of Genoa' ? [{ title: 'File:Porto di Genova veduta dalla Lanterna.jpg', categories: [], imageinfo: [{ thumburl: U('Veduta_Lanterna.jpg'), width: 1600, height: 900, extmetadata: { ImageDescription: { value: 'Veduta del porto di Genova' } } }] }] : [] } })); }
    if (u.searchParams.get('generator') === 'search') return r.fulfill(J({ query: { pages: [] } }));
    const t = (u.searchParams.get('titles') || '').split('|').filter(Boolean).map(x => x.replace(/^File:/, ''));
    r.fulfill(J({ query: { pages: t.filter(x => info[x]).map(x => ({ title: 'File:' + x, categories: x.includes('nudo') ? [{ title: 'Category:Nudity' }] : [], imageinfo: [{ thumburl: U(x.replace(/ /g, '_')), width: 1200, height: 800, extmetadata: { ImageDescription: { value: info[x] } } }] })) } })); });
  await c.route(/api\.openverse\.org\/v1\/images\/\?/, r => { calls.ov++; r.fulfill(J({ results: [{ id: 'abc123', title: 'Porto di Genova al tramonto', tags: [{ name: 'genova' }, { name: 'porto' }], thumbnail: 'https://api.openverse.org/v1/images/abc123/thumb/', width: 1600, height: 1000, source: 'flickr', license: 'by', mature: false, url: 'https://live.staticflickr.com/x.jpg' }, { id: 'def', title: 'Porto di Genova', tags: [], thumbnail: 'https://api.openverse.org/v1/images/def/thumb/', mature: true, url: 'x.jpg' }] })); });
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  const run = () => pg.evaluate(async () => { const r = await AlgorImages.find(['Porto di Genova'], 0, AlgorImages.looseCtx()); return r ? r.entry.list.map(x => x.title + '|' + (x.label || '')) : []; });
  let l = await run();
  ok('Foto dall\'articolo italiano', l.some(x => /gru/.test(x)) && l.some(x => /Porto antico/.test(x)), l.join(' ; '));
  ok('Foto dall\'articolo inglese (via collegamento lingue)', l.some(x => /Genoa harbour/.test(x)) && calls.en >= 1);
  ok('Scartati: nudo, logo, bandiera', l.every(x => !/nudo|logo|Flag/i.test(x)));
  ok('La mappa arriva dopo le foto', !/mappa/.test(l[0]));
  ok('Foto dalla categoria di Commons (Category:Port of Genoa)', l.some(x => /Lanterna/.test(x)) && calls.cat >= 1, l.join(' ; '));
  ok('Openverse non serve se Wikipedia basta', calls.ov === 0, 'chiamate ' + calls.ov);
  // Openverse: la ricerca «Genova al tramonto» non ha pagina su Wikipedia -> ripiego
  await pg.evaluate(() => localStorage.clear()); 
  const l2 = await pg.evaluate(async () => { const r = await AlgorImages.find(['Porto di Genova al tramonto'], 0, AlgorImages.looseCtx()); return r ? r.entry.list.map(x => x.title + '|' + (x.label || '')) : []; });
  ok('Ripiego su Openverse, con fonte e licenza in didascalia, scartando i «mature»', l2.length === 1 && /Openverse · flickr · CC BY/.test(l2[0]), l2.join(' ; ') + ' chiamate ' + calls.ov);
  await c.route(/pixabay\.com\/api\//, r => r.fulfill(J({ hits: [{ id: 77, tags: 'terrazzamenti, vigneti, collina', webformatURL: 'https://pixabay.com/get/terrazzi.jpg', webformatWidth: 640, user: 'mario', pageURL: 'https://pixabay.com/p/77' }, { id: 78, tags: 'cane', webformatURL: 'https://pixabay.com/get/cane.jpg', webformatWidth: 640, pageURL: 'x' }] })));
  await c.route(/pixabay\.com\/get\//, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await pg.evaluate(() => localStorage.setItem('am_pixabay_key', 'KEY'));
  const l4 = await pg.evaluate(async () => { const r = await AlgorImages.find(['Terrazzamenti'], 0, AlgorImages.looseCtx()); return r ? r.entry.list.map(x => x.title + '|' + (x.label || '')) : []; });
  ok('Pixabay con chiave: trova per parola chiave, scarta le foto fuori tema', l4.length >= 1 && /Pixabay · mario/.test(l4[0]) && l4.every(x => !/cane/.test(x)), l4.join(' ; '));
  // Modalità Bambini: Openverse spento di default
  calls.ov = 0;
  await pg.evaluate(() => { document.body.classList.add('kids-on'); });
  const l3 = await pg.evaluate(async () => { const r = await AlgorImages.find(['Porto di Genova al tramonto notte'], 0, AlgorImages.looseCtx()); return r ? r.entry.list.length : 0; });
  ok('Modalità Bambini: Openverse NON interrogato', calls.ov === 0 && l3 === 0, 'chiamate ' + calls.ov);
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
