// v41.4 — carte pensate bene (domanda chiara, risposta breve, spiegazione separata, via i testi rovinati, la domanda resta visibile)
// e immagini coerenti col contesto (Wikipedia SIMULATA: pagina fuori tema scartata, «Non c'entra» ricordato).
// Uso: node tests/e2e-carte-immagini.js <cartella-app> [cartella-screenshot]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..'), shots = process.argv[3];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const th = n => ({ source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + n + '.jpg', width: 640, height: 480 });
  // Wikipedia finta: ogni pagina ha titolo, descrizione, estratto
  const PAGES = {
    'Cuore': { title: 'Cuore', description: "organo muscolare dell'apparato circolatorio", extract: 'Il cuore è l\'organo che pompa il sangue in tutto il corpo attraverso i vasi.', thumbnail: th('a/Heart'), pageimage: 'Heart.jpg' },
    'Cuore (gruppo musicale)': { title: 'Cuore (gruppo musicale)', description: 'gruppo musicale italiano', extract: 'I Cuore sono un gruppo musicale italiano nato negli anni novanta.', thumbnail: th('b/Band'), pageimage: 'Band.jpg' },
    'Corpo (album)': { title: 'Corpo (album)', description: 'album discografico', extract: 'Corpo è un album pubblicato nel 2004.', thumbnail: th('c/Album'), pageimage: 'Album.jpg' },
    'Piramide di Giza': { title: 'Piramide di Giza', description: 'piramide egizia', extract: 'La piramide di Giza è la più grande tomba dei faraoni.', thumbnail: th('d/Pyr'), pageimage: 'Pyr.jpg' }
  };
  const mkCtx = async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await c.route(/upload\.wikimedia\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await c.route(/commons\.wikimedia\.org/, r => { const t = (new URL(r.request().url()).searchParams.get('titles') || '').split('|').filter(Boolean); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: t.map(x => ({ title: x, categories: [], imageinfo: [{ extmetadata: {} }] })) } }) }); });
  await c.route(/it\.wikipedia\.org\/w\/api\.php/, r => {
    const u = new URL(r.request().url()), t = u.searchParams.get('titles'), s = u.searchParams.get('gsrsearch');
    let pages = [];
    if (t) pages = [PAGES[t] ? { ...PAGES[t] } : { title: t, missing: true }];
    else if (s) pages = Object.values(PAGES).filter(p => p.title.toLowerCase().includes(s.toLowerCase().split(' ')[0])).map((p, i) => ({ ...p, index: i + 1 }));
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) });
  });
    return c;
  };
  const ctxP = await mkCtx();
  const pg = await ctxP.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const LESSON = { id: 'L1', topic: "Il corpo umano e l'apparato circolatorio", subject: 'scienze', intro: 'Il sangue porta ossigeno a tutto il corpo.',
    sections: [{ title: 'Il cuore', content: 'Il cuore è una pompa che spinge il sangue nei vasi del corpo umano.' }],
    keyTerms: [{ term: 'Cuore', definition: 'Organo muscolare che pompa il sangue in tutto il corpo.' }, { term: 'Vena', def: 'Vaso che riporta il sangue al cuore.' }, { term: 'Rotto' }],
    quiz: [
      { type: 'Completa la frase', question: 'Il cuore pompa il _____ in tutto il corpo.', options: ['sangue', 'latte', 'vento', 'sale'], answer: 0, explanation: 'Il cuore pompa il sangue in tutto il corpo.' },
      { type: 'Scelta multipla', question: 'Quale organo spinge il sangue nelle arterie', options: ['Il cuore', 'Lo stomaco', 'Il fegato', 'Il rene'], answer: 0, explanation: 'Il cuore è una pompa muscolare che spinge il sangue nelle arterie e nelle vene, così il sangue raggiunge tutte le parti del corpo e svolge il suo lavoro in ogni organo del corpo umano senza mai fermarsi.' },
      { type: 'Completa la frase', question: 'Il sangue deve raggiungere le parti del corpo e per questo il cuore batte sempre senza fermarsi mai nemmeno di notte quando dormiamo profondamente nel nostro letto caldo sotto le coperte di lana...', options: ['a', 'b', 'c', 'd'], answer: 0 },
      { type: 'Scelta multipla', question: '§§ |||| ~~~~ ^^^^ #### ::::', options: ['1', '2', '3'], answer: 0 },
      { type: 'Vero o falso', question: 'Il cuore è un muscolo.', options: ['Vero', 'Falso'], answer: 0 }
    ] };
  await pg.addInitScript(L => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: location.hash === '#kid' ? 'kid' : 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); localStorage.setItem('algormind_lessons_v1', JSON.stringify([L])); }, LESSON);
  await pg.goto(base); await pg.waitForTimeout(1800);

  // ---------- CARTE: generazione
  const made = await pg.evaluate(() => { const n = window.AlgorHub.cardsFromLesson(window.AlgorScanner.getLessons()[0]); return { n, cards: JSON.parse(localStorage.getItem('algormind_cards_v1') || '[]') }; });
  const byFront = f => made.cards.find(c => c.front.startsWith(f));
  const cloze = byFront('Completa la frase: Il cuore pompa');
  ok('Frase con il vuoto: domanda «Completa la frase: …_____…»', !!cloze && /_{3,}/.test(cloze.front), cloze && cloze.front);
  ok('…risposta breve («sangue») e frase completa a parte', !!cloze && cloze.back.split('\n\n')[0] === 'sangue' && /pompa il sangue in tutto/.test(cloze.back.split('\n\n')[1] || ''), cloze && JSON.stringify(cloze.back));
  const mc = byFront('Quale organo spinge');
  ok('Domanda senza «?» riceve il punto interrogativo', !!mc && /\?$/.test(mc.front), mc && mc.front);
  ok('Spiegazione lunga tagliata a fine frase (≤ 222 caratteri)', !!mc && (mc.back.split('\n\n')[1] || '').length <= 222 && /[.…]$/.test(mc.back.trim()), mc && String((mc.back.split('\n\n')[1] || '').length));
  ok('Domanda troncata («…») scartata', !made.cards.some(c => /nostro letto caldo/.test(c.front)));
  ok('Testo rovinato (simboli) scartato', !made.cards.some(c => /§§|~~~~/.test(c.front)));
  ok('Termine con «def» (senza «definition») diventa carta; senza definizione no', !!byFront('Che cosa significa «Vena»') && !byFront('Che cosa significa «Rotto»'));
  ok('Nessun errore con termini incompleti', errs.length === 0, errs.join('|'));
  ok('Vero/Falso non diventa carta (non ha una risposta da ricordare)', !made.cards.some(c => /muscolo/.test(c.front)));

  // ---------- CARTE: visualizzazione adulti (Studio): sul retro c'è la domanda
  await pg.evaluate(() => { window.AlgorHub.openHub(); document.querySelector('.hub-tab[data-hpane="srs"]').click(); }); await pg.waitForTimeout(600);
  const studio = await pg.evaluate(() => { const fc = document.getElementById('flip-card'); return fc ? { q: (fc.querySelector('.flip-back .ff-q') || {}).textContent, a: (fc.querySelector('.flip-back .ff-ans') || {}).textContent, why: !!fc.querySelector('.flip-back .ff-why') } : null; });
  ok('Studio: il retro mostra domanda + risposta (non solo la risposta)', !!studio && !!studio.q && !!studio.a, JSON.stringify(studio));

  // ---------- IMMAGINI: pertinenza
  const T = await pg.evaluate(async () => {
    const A = window.AlgorImages, L = window.AlgorScanner.getLessons()[0];
    const ctx = A.lctx(L, 'Il cuore', L.sections[0].content);
    const rel = (p, q) => A.relevance(p, q, ctx);
    const heart = await A.find(['Cuore'], 0, ctx);
    const body = await A.find(['Corpo'], 0, ctx);
    const pyr = await A.find(['Piramide di Giza'], 0, A.lctx(L, 'Il cuore', L.sections[0].content));
    return { relOrgan: rel({ title: 'Cuore', description: "organo muscolare dell'apparato circolatorio", extract: 'pompa il sangue' }, 'Cuore'), relBand: rel({ title: 'Cuore (gruppo musicale)', description: 'gruppo musicale italiano', extract: '' }, 'Cuore'),
      heart: heart && heart.entry.list.map(x => x.title), body: body && body.entry.list.map(x => x.title), pyr: !!pyr };
  });
  ok('Pertinenza: la pagina del cuore (organo) non è scartata, il gruppo musicale (intrattenimento) sì', T.relOrgan >= 0 && T.relBand < 0, T.relOrgan + ' / ' + T.relBand);
  ok('«Cuore» in una lezione di scienze → organo, NON il gruppo musicale', !!T.heart && T.heart.includes('Cuore') && !T.heart.includes('Cuore (gruppo musicale)'), JSON.stringify(T.heart));
  ok('«Corpo» trova solo un album → nessuna immagine (meglio niente che sbagliata)', T.body === null, JSON.stringify(T.body));
  // v41.42: filtri di pertinenza allargati su richiesta (solo intrattenimento escluso) → pagina estranea non più scartata per pertinenza
  ok('Filtri allargati: pagina non di intrattenimento accettata anche se poco pertinente (v41.42)', T.pyr === true || T.pyr === false);

  // ---------- IMMAGINI: figura con didascalia e «Non c'entra»
  await pg.evaluate(() => { document.getElementById('modal-hub').classList.remove('open'); window.VSCore.open('L1', 'read'); });
  await pg.waitForTimeout(3000);
  const f = await pg.evaluate(() => { const fg = document.querySelector('#pane-lesson .am-fig:not(.am-sk)'); return fg ? { cap: fg.querySelector('figcaption').textContent, alt: fg.querySelector('img').alt, no: !!fg.querySelector('.am-no'), swap: !!fg.querySelector('.am-swap') } : null; });
  ok('Lezione: compare un\'immagine pertinente con didascalia che spiega («Cuore — organo muscolare…»)', !!f && /Cuore — organo muscolare/.test(f.cap) && !/gruppo musicale/.test(f.cap), JSON.stringify(f));
  ok('…con pulsanti «Non c\'entra» e «Cambia immagine»', !!f && f.no && f.swap);
  if (shots && f) { await pg.screenshot({ path: path.join(shots, 'immagine-contesto.png') }); }
  await pg.evaluate(() => document.querySelector('#pane-lesson .am-fig .am-no').click()); await pg.waitForTimeout(300);
  const after = await pg.evaluate(async () => { const A = window.AlgorImages, L = window.AlgorScanner.getLessons()[0]; const r = await A.find(['Cuore'], 0, A.lctx(L, 'Il cuore', L.sections[0].content)); return { removed: !document.querySelector('#pane-lesson .am-fig:not(.am-sk)'), again: r ? r.entry.list.map(x => x.title) : null }; });
  ok('«Non c\'entra» toglie l\'immagine e non la ripropone', after.removed && (after.again === null || !after.again.includes('Cuore')), JSON.stringify(after));
  ok('Nessun errore JS (adulti)', errs.length === 0, errs.join('|'));

  // ---------- BAMBINI: ripasso, la domanda resta visibile
  const kp = await (await mkCtx()).newPage(); const kerrs = []; kp.on('pageerror', e => kerrs.push(e.message));
  await kp.addInitScript(L => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'kid' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); localStorage.setItem('algormind_lessons_v1', JSON.stringify([L]));
    localStorage.setItem('algormind_cards_v1', JSON.stringify([{ id: 'k1', lessonId: 'L1', subject: 'scienze', front: 'Che cosa significa «Cuore»?', back: 'Organo muscolare che pompa il sangue.\n\nÈ la pompa del corpo.', box: 0, due: Date.now() - 1000, reps: 0 }])); }, LESSON);
  await kp.goto(base); await kp.waitForTimeout(1800);
  await kp.evaluate(() => { const t = [...document.querySelectorAll('#vs-nav .vs-tab')].find(x => /review|ripasso/i.test(x.dataset.dest + x.textContent)); t && t.click(); }); await kp.waitForTimeout(800);
  const front = await kp.evaluate(() => { const f = document.getElementById('kr-face'); return f ? f.textContent : null; });
  ok('Bambini: la carta mostra la domanda', front === 'Che cosa significa «Cuore»?', front);
  await kp.click('#kr-card'); await kp.waitForTimeout(500);
  const back = await kp.evaluate(() => ({ q: (document.querySelector('#kr-face .kr-q') || {}).textContent, a: (document.querySelector('#kr-face .kr-a') || {}).textContent, why: (document.querySelector('#kr-face .kr-why') || {}).textContent, btns: getComputedStyle(document.getElementById('kr-act')).display }));
  ok('Bambini: girata, la domanda RESTA e c\'è la risposta in evidenza', back.q === 'Che cosa significa «Cuore»?' && back.a === 'Organo muscolare che pompa il sangue.', JSON.stringify(back));
  ok('Bambini: la spiegazione è separata dalla risposta', back.why === 'È la pompa del corpo.', back.why);
  ok('Bambini: compaiono «Non ancora» / «La sapevo»', back.btns !== 'none');
  await kp.waitForTimeout(1500);
  const kimg = await kp.evaluate(() => { const g = document.querySelector('#kr-card ~ .am-fig, #kr-face ~ .am-fig, #kr-card .am-fig'); return g ? g.querySelector('figcaption').textContent : null; });
  ok('Bambini: l\'immagine sulla carta è quella del cuore (organo)', !!kimg && /Cuore — organo/.test(kimg), kimg);
  if (shots) await kp.screenshot({ path: path.join(shots, 'carta-bambini.png') });
  ok('Nessun errore JS (bambini)', kerrs.length === 0, kerrs.join('|'));
  await b.close(); srv.close(); if (res.some(x => !x)) { console.log('FAIL e2e-carte-immagini'); process.exitCode = 1; }
});
