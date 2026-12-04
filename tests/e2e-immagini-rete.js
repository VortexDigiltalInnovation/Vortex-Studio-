// v41.48 — foto affidabili anche con rete lenta o «troppe richieste» (429): (1) al massimo 4 richieste alla volta, (2) un 429 viene ritentato,
// (3) un errore di rete sulla galleria NON resta memorizzato come «nessuna immagine» e «Riprova» lo ripete davvero, (4) la scheda «Lo sapevi?» cerca l'argomento del suo testo.
// Wikipedia/Commons SIMULATE. Uso: node tests/e2e-immagini-rete.js <cartella-app>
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
  const wait = async (pg, sel, ms = 8000) => { for (let t = 0; t < ms; t += 250) { if (await pg.locator(sel).count()) return true; await pg.waitForTimeout(250); } return false; };
  const dump = async (pg, tag) => console.log('   [' + tag + '] ' + (await pg.locator('#kids-app').innerText().catch(() => '?')).replace(/\n+/g, ' | ').slice(0, 260) + ' || skeleton:' + await pg.locator('#kids-app .am-sk').count() + ' fig:' + await pg.locator('#kids-app .am-fig').count());
  async function scenario(cfg, lesson, check) {
    const M = { itFail: 0, itCalls: 0, commonsDown: false, inflight: 0, maxInflight: 0, delay: 0, pages: {}, galleryPages: {}, ...cfg };
    const c = await b.newContext({ viewport: { width: 360, height: 808 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const track = async fn => { M.inflight++; M.maxInflight = Math.max(M.maxInflight, M.inflight); try { if (M.delay) await new Promise(r => setTimeout(r, M.delay)); await fn(); } finally { M.inflight--; } };
    await c.route(/upload\.wikimedia\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    await c.route(/commons\.wikimedia\.org/, r => track(async () => { if (M.commonsDown) return r.fulfill({ status: 503, body: 'down' });
      const u = new URL(r.request().url()), t = (u.searchParams.get('titles') || '').split('|').filter(Boolean);
      if (u.searchParams.get('generator')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: [] } }) });
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: t.map(x => ({ title: x, categories: [], imageinfo: [{ thumburl: U(x.replace(/^File:/, '').replace(/ /g, '_')), width: 1200, height: 900, extmetadata: { ImageDescription: { value: 'foto' } } }] })) } }) }); }));
    await c.route(/(it|en)\.wikipedia\.org\/w\/api\.php/, r => track(async () => { M.itCalls++; if (M.itCalls <= M.itFail) return r.fulfill({ status: 429, body: 'too many' });
      const u = new URL(r.request().url()), t = u.searchParams.get('titles'), s = u.searchParams.get('gsrsearch'), gal = /(^|\|)images(\||$)/.test(u.searchParams.get('prop') || ''); let pages = [];
      const P = gal ? M.galleryPages : M.pages;
      if (t) pages = [P[t] ? { ...P[t] } : { title: t, missing: true }]; else if (s) pages = Object.values(P).filter(p => p.title.toLowerCase().includes(s.toLowerCase().split(' ')[0])).map((p, i) => ({ ...p, index: i + 1 }));
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) }); }));
    const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(l => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Gabriele', stars: 352, enabled: true, onboarded: true })); localStorage.setItem('vs_onboard_v1', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify([l])); }, lesson);
    await pg.goto(base); await pg.waitForTimeout(1500);
    await pg.evaluate(() => AlgorKids.study('L1')); await pg.waitForTimeout(300);
    await check({ pg, M, errs });
    await c.close();
  }
  const L1 = { id: 'L1', createdAt: 1, topic: 'Il cuore', subject: 'scienze', intro: 'Il sangue porta ossigeno al corpo.',
    sections: [{ title: 'Il cuore', content: 'Il cuore è un organo muscolare che pompa il sangue in tutto il corpo. Si trova nel torace, un po’ a sinistra. Batte circa cento mila volte al giorno.' }],
    keyTerms: [{ term: 'Cuore', definition: 'Organo muscolare che pompa il sangue' }], quiz: [] };
  const HEART = { title: 'Cuore', description: "organo muscolare dell'apparato circolatorio", extract: "Il cuore è l'organo che pompa il sangue in tutto il corpo attraverso i vasi.", thumbnail: { source: U('Heart.jpg'), width: 640, height: 480 }, pageimage: 'Heart.jpg' };

  // 1) 429 («troppe richieste») sulle prime richieste + risposte lente: la foto compare lo stesso e le richieste contemporanee sono al massimo 4
  await scenario({ itFail: 2, delay: 150, pages: { Cuore: HEART } }, L1, async ({ pg, M, errs }) => {
    await pg.click('#kp-next').catch(() => { });
    ok('429 sulle prime richieste: la foto compare comunque (secondo tentativo)', await wait(pg, '#kids-app .k-learn .am-fig img', 15000), 'richieste Wikipedia: ' + M.itCalls);
    if (!(await pg.locator('#kids-app .k-learn .am-fig img').count())) await dump(pg, 'stato 429');
    ok('Richieste contemporanee a Wikimedia: al massimo 4', M.maxInflight <= 4, 'massimo contemporanee: ' + M.maxInflight);
    ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  });

  // 2) La pagina esiste ma NON ha foto in testa; le foto stanno nella galleria dell'articolo (Commons). Commons è giù (503): lo dice, non dice «nessuna immagine»; poi «Riprova» la trova
  const noThumb = { title: 'Cuore', description: "organo muscolare dell'apparato circolatorio", extract: "Il cuore è l'organo che pompa il sangue in tutto il corpo attraverso i vasi." };
  await scenario({ commonsDown: true, pages: { Cuore: noThumb }, galleryPages: { Cuore: { title: 'Cuore', description: 'organo', images: [{ title: 'File:Cuore umano vista anteriore.jpg' }], langlinks: [] } } }, L1, async ({ pg, M }) => {
    await pg.click('#kp-next').catch(() => { });
    const note = await wait(pg, '#kids-app .am-none', 40000) && await pg.locator('#kids-app .am-none').innerText();
    ok('Commons non risponde: il messaggio parla di rete, non di «nessuna immagine pertinente»', /rete|non ha risposto|non risponde/i.test(note || '') && !/pertinente/.test(note || ''), note);
    M.commonsDown = false; await pg.click('#kids-app .am-none button');
    ok('«Riprova» con Commons tornato: la foto compare (la galleria non era rimasta vuota in memoria)', await wait(pg, '#kids-app .k-learn .am-fig img', 20000));
  });

  // 3) Scheda «Lo sapevi?»: si cerca l'argomento del suo testo (Cinque Terre), non solo il titolo generico
  const L2 = { id: 'L1', createdAt: 1, topic: 'La Liguria', subject: 'geografia', intro: 'La Liguria è una regione.',
    sections: [{ title: 'Posizione', content: 'La Liguria è una striscia di terra tra le montagne e il mare. Le sue coste sono alte e rocciose in molti punti.' }],
    keyTerms: [], curiosities: [{ title: 'Patrimonio Mondiale', text: "Il Parco Nazionale delle Cinque Terre è un paesaggio unico al mondo, creato dall'uomo che ha modificato l'ambiente." }], quiz: [] };
  await scenario({ pages: { 'Cinque Terre': { title: 'Cinque Terre', description: 'territorio della Liguria', extract: 'Le Cinque Terre sono una costa rocciosa della Liguria con cinque villaggi.', thumbnail: { source: U('Cinque_Terre.jpg'), width: 640, height: 480 }, pageimage: 'Cinque_Terre.jpg' } } }, L2, async ({ pg }) => {
    let found = false;
    for (let i = 0; i < 10 && !found; i++) { await pg.click('#kp-next', { timeout: 1500 }).catch(() => { }); await pg.waitForTimeout(250); found = await pg.locator('#kids-app .k-learn.fun').count() > 0; }
    ok('Raggiunta la scheda «Lo sapevi?»', found);
    await dump(pg, 'stato lo-sapevi');
    ok('«Lo sapevi?»: compare la foto delle Cinque Terre (argomento preso dal testo della scheda)', await wait(pg, '#kids-app .k-learn.fun .am-fig img', 20000));
  });

  await b.close(); srv.close();
  const f = res.filter(x => !x).length; console.log('\n' + res.filter(Boolean).length + ' PASS, ' + f + ' FAIL'); process.exit(f ? 1 : 0);
});
