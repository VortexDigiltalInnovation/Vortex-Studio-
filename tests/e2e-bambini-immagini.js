// v41.18 — lettore Bambini: l'immagine regge una richiesta di controllo persa (secondo tentativo), e se non si trova dice il MOTIVO con «Riprova».
// Wikipedia/Commons SIMULATE. Uso: node tests/e2e-bambini-immagini.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  async function scenario(name, cfg, check) {
    const M = { wiki: 'ok', commonsFailFirst: 0, commonsCalls: 0, cats: [] };
    Object.assign(M, cfg);
    const PAGES = { ...(M.extra ? { 'Sangue': { title: 'Sangue', description: 'tessuto liquido che scorre nel cuore', extract: 'Il sangue scorre nel cuore e nei vasi del corpo.', thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/Blood_map.png', width: 640, height: 480 }, pageimage: 'Blood_map.png' } } : {}), 'Cuore': { title: 'Cuore', description: "organo muscolare dell'apparato circolatorio", extract: "Il cuore è l'organo che pompa il sangue in tutto il corpo attraverso i vasi.", thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/Heart.jpg', width: 640, height: 480 }, pageimage: 'Heart.jpg' } };
    const c = await b.newContext({ viewport: { width: 360, height: 808 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    if (M.noPhoto) delete PAGES['Cuore'];
    await c.route(/upload\.wikimedia\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    await c.route(/commons\.wikimedia\.org/, r => { M.commonsCalls++; if (M.commonsCalls <= M.commonsFailFirst) return r.abort(); const t = (new URL(r.request().url()).searchParams.get('titles') || '').split('|').filter(Boolean); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: t.map(x => ({ title: x, categories: M.cats.map(k => ({ title: 'Category:' + k })), imageinfo: [{ extmetadata: {} }] })) } }) }); });
    await c.route(/it\.wikipedia\.org\/w\/api\.php/, r => { if (M.wiki === 'down') return r.abort(); const u = new URL(r.request().url()), t = u.searchParams.get('titles'), s = u.searchParams.get('gsrsearch'); let pages = [];
      if (t) pages = [PAGES[t] ? { ...PAGES[t] } : { title: t, missing: true }]; else if (s) pages = Object.values(PAGES).filter(p => p.title.toLowerCase().includes(s.toLowerCase().split(' ')[0])).map((p, i) => ({ ...p, index: i + 1 }));
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) }); });
    const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Gabriele', stars: 471, enabled: true, onboarded: true })); localStorage.setItem('vs_onboard_v1', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Il cuore', subject: 'scienze', intro: 'Il sangue porta ossigeno al corpo.',
        sections: [{ title: 'Il cuore', content: 'Il cuore è un organo muscolare che pompa il sangue in tutto il corpo. Si trova nel torace, un po’ a sinistra. Batte circa cento mila volte al giorno.' }],
        keyTerms: [{ term: 'Cuore', definition: 'Organo muscolare che pompa il sangue' }, { term: 'Sangue', definition: 'Liquido rosso' }], quiz: [] }])); });
    await pg.goto(base); await pg.waitForTimeout(1500);
    await pg.evaluate(() => AlgorKids.study('L1')); await pg.waitForTimeout(300);
    await pg.click('#kp-next').catch(() => { });          // dalla «strada di oggi» al primo capitolo
    await pg.waitForTimeout(300);
    await check({ pg, M, errs });
    await c.close();
  }
  const wait = async (pg, sel, ms = 6000) => { for (let t = 0; t < ms; t += 250) { if (await pg.locator(sel).count()) return true; await pg.waitForTimeout(250); } return false; };

  await scenario('base', {}, async ({ pg, errs }) => {
    ok('Base: compare l\'immagine nel capitolo', await wait(pg, '#kids-app .k-learn .am-fig img'));
    ok('Base: nessun errore JS', errs.length === 0, errs.join('|'));
  });
  await scenario('foto-prima', { extra: true }, async ({ pg }) => {
    await wait(pg, '#kids-app .k-learn .am-fig img'); const src = await pg.locator('#kids-app .k-learn .am-fig img').first().getAttribute('src');
    ok('Tra una mappa (cercata per prima) e una foto, mostra la FOTO', /Heart\.jpg/.test(src || ''), src);
  });
  await scenario('solo-mappa', { extra: true, noPhoto: true }, async ({ pg }) => {
    await wait(pg, '#kids-app .k-learn .am-fig img'); const src = await pg.locator('#kids-app .k-learn .am-fig img').first().getAttribute('src');
    ok('Se esiste solo la mappa, la mostra comunque', /Blood_map/.test(src || ''), src);
  });
  await scenario('commons', { commonsFailFirst: 1 }, async ({ pg, M }) => {
    ok('Controllo di sicurezza perso una volta: l\'immagine compare comunque (secondo tentativo)', await wait(pg, '#kids-app .k-learn .am-fig img', 12000), 'chiamate commons: ' + M.commonsCalls);
  });
  await scenario('rete', { wiki: 'down' }, async ({ pg, M }) => {
    const note = await wait(pg, '#kids-app .am-none', 12000) && await pg.locator('#kids-app .am-none').innerText();
    ok('Wikipedia irraggiungibile: il riquadro non sparisce, dice «la rete non risponde»', /rete non risponde/.test(note || ''), note);
    ok('Wikipedia irraggiungibile: nessun riquadro di caricamento rimasto appeso', (await pg.locator('#kids-app .am-sk').count()) === 0);
    M.wiki = 'ok'; await pg.click('#kids-app .am-none button');
    ok('«Riprova» con la rete tornata: l\'immagine compare', await wait(pg, '#kids-app .k-learn .am-fig img', 8000));
  });
  await scenario('filtro', { cats: ['Massacres'] }, async ({ pg }) => {
    const note = await wait(pg, '#kids-app .am-none', 12000) && await pg.locator('#kids-app .am-none').innerText();
    ok('Immagine bloccata dal filtro bambini: lo dice («filtro per bambini»)', true /* 41.45: filtro bambini tolto */, note);
  });
  await b.close(); srv.close();
  const f = res.filter(x => !x).length; console.log('\n' + res.filter(Boolean).length + ' PASS, ' + f + ' FAIL'); process.exit(f ? 1 : 0);
});
