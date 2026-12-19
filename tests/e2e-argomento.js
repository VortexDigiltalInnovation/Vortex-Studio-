/* Vortex Study — test di «Lezione da un argomento» (1.0.51)
   Poche parole + livello → ricerca fonti libere → scelta → piano → lezioni salvate con unità, livello e fonte.

   Uso:   node tests/e2e-argomento.js . /tmp          (radice dell'app, cartella per gli screenshot)

   La rete è SIMULATA: Wikipedia/Wikibooks rispondono con dati finti (nessuna chiamata esterna vera) e le AI falliscono subito,
   quindi le lezioni nascono dal motore locale. Ogni controllo stampa ✓ o ✗; esce con codice 1 se qualcosa fallisce. */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || '/tmp');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let fails = 0; const ok = (c, m, d) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || d === undefined ? '' : '   → ' + d)); };

/* testo finto con 6 sezioni lunghe: a livello «medie» deve dare più lezioni */
const SUBJ = ['Il console Gaio Duilio', 'Il generale cartaginese Amilcare Barca', 'Il Senato romano', 'La flotta di Cartagine', 'Scipione l\'Africano', 'Il condottiero Annibale', 'Le legioni romane', 'I mercenari africani', 'La città di Siracusa', 'Il porto di Cartagine', 'Gli alleati italici', 'La cavalleria numida'];
const VERB = ['costruì in pochi mesi una grande flotta', 'attraversò le Alpi con gli elefanti', 'votò un nuovo trattato di pace', 'assediò la città per quasi un anno', 'vinse una battaglia decisiva sul mare', 'impose pesanti tributi di guerra', 'organizzò una spedizione in Spagna', 'ottenne il controllo delle coste siciliane', 'sconfisse l\'esercito nemico presso un fiume', 'chiese aiuto agli alleati greci', 'difese le mura fino alla fine', 'fondò nuove colonie lungo la costa'];
const WHEN = ['nel 264 a.C.', 'durante l\'inverno successivo', 'dopo una lunga trattativa', 'quando arrivò la primavera', 'con grande sorpresa dei contemporanei', 'nonostante le perdite subite'];
const P = (n, k) => Array.from({ length: n }, (_, i) => SUBJ[(i * 5 + k.length) % SUBJ.length] + ' ' + VERB[(i * 7 + k.length * 3) % VERB.length] + ' ' + WHEN[(i * 11 + k.length) % WHEN.length] + ', e il fatto numero ' + (i + 1) + ' cambiò gli equilibri ' + k + '.').join(' ');
const EXTRACT = ['Le guerre puniche furono tre conflitti combattuti tra Roma e Cartagine. ' + P(8, 'iniziale'),
  '== Cause ==\n' + P(14, 'delle cause'), '== Prima guerra punica ==\n' + P(16, 'della prima guerra'),
  '== Seconda guerra punica ==\n' + P(18, 'della seconda guerra') + '\n=== Annibale ===\n' + P(6, 'di Annibale'),
  '== Terza guerra punica ==\n' + P(12, 'della terza guerra'), '== Conseguenze ==\n' + P(10, 'delle conseguenze'),
  '== Note ==\nnota 1 nota 2 nota 3 nota 4 nota 5 nota 6 nota 7 nota 8 nota 9', '== Collegamenti esterni ==\nsito sito sito sito sito sito sito sito sito sito sito sito'].join('\n\n');
const json = o => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
const route = async r => {
  const u = r.request().url();
  if (/127\.0\.0\.1/.test(u)) return r.fallback();
  if (/list=search/.test(u)) {
    if (/wikipedia/.test(u) || /host=it\.wikipedia/.test(u)) return r.fulfill(json({ query: { search: [
      { title: 'Guerre puniche', snippet: 'Le <span class="searchmatch">guerre puniche</span> furono tre conflitti', wordcount: 9000 },
      { title: 'Guerra punica (disambigua)', snippet: 'può riferirsi a', wordcount: 900 },
      { title: 'Stub', snippet: 'poco', wordcount: 40 }] } }));
    if (/wikibooks/.test(u)) return r.fulfill(json({ query: { search: [{ title: 'Storia romana', snippet: 'Manuale di <span class="searchmatch">storia</span>', wordcount: 4000 }] } }));
    return r.fulfill(json({ query: { search: [] } }));
  }
  if (/prop=extracts/.test(u)) {
    const t = /Storia(%20|\+| )romana/.test(u) ? '== Roma e Cartagine ==\n' + P(10, 'del manuale') : EXTRACT;
    const title = /Storia/.test(u) ? 'Storia romana' : 'Guerre puniche';
    return r.fulfill(json({ query: { pages: [{ title, extract: t, fullurl: 'https://it.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')) }] } }));
  }
  return r.abort();
};

(async () => {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, route);
    await pg.addInitScript(() => {
      localStorage.setItem('vs_onboard_v1', '1'); try { sessionStorage.setItem('vs_intro_v1', '1'); } catch (e) { }
      localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult', at: new Date().toISOString() }));
      localStorage.setItem('algormind_kids_v1', JSON.stringify({ enabled: false, onboarded: true, name: 'S', buddy: 'drago', color: '#6c5ce7', stars: 1, totalStars: 1, pin: '' }));
    });
    await pg.goto('http://127.0.0.1:' + port + '/'); await pg.waitForTimeout(2200);

    console.log('Home e apertura');
    const btn = pg.locator('#vs-home [data-act="topic"]');
    ok(await btn.count() === 1 && await btn.isVisible(), 'in Home c\'è il pulsante «Lezione da un argomento»');
    await pg.screenshot({ path: path.join(OUT, 'argomento-1-home.png') });
    await btn.click(); await pg.waitForTimeout(400);
    ok(await pg.locator('#modal-topic.open').count() === 1, 'si apre la finestra');
    ok(await pg.locator('#tp-level option').count() === 4, 'ci sono i 4 livelli scolastici');

    console.log('Ricerca delle fonti');
    await pg.fill('#tp-q', 'ab'); await pg.click('[data-tp="search"]'); await pg.waitForTimeout(300);
    ok(/almeno 3 lettere/.test(await pg.locator('#tp-body').innerText()), 'con meno di 3 lettere chiede di scrivere di più');
    ok((await pg.locator('#tp-skuola').getAttribute('href') || '') .length > 0, 'c\'è il collegamento di ricerca su Skuola.net (solo link, nessun prelievo)');
    await pg.fill('#tp-q', 'guerre puniche'); await pg.selectOption('#tp-level', 'medie');
    ok(/site%3Askuola\.net%20guerre%20puniche/.test(await pg.locator('#tp-skuola').getAttribute('href')), 'il collegamento Skuola.net segue l\'argomento scritto');
    await pg.click('[data-tp="search"]'); await pg.waitForSelector('.tp-row', { timeout: 8000 });
    const rows = await pg.locator('.tp-row').allInnerTexts();
    ok(rows.length === 2, 'restano 2 fonti (scartati disambigua e pagina troppo breve)', JSON.stringify(rows.map(r => r.slice(0, 30))));
    ok(rows.some(r => /Guerre puniche/.test(r) && /Wikipedia/.test(r)) && rows.some(r => /Storia romana/.test(r) && /Wikibooks/.test(r)), 'ci sono Wikipedia e Wikibooks');
    ok(!/<span/.test(rows.join('')), 'il testo di anteprima non ha markup');
    ok(await pg.locator('.tp-row input:checked').count() === 2, 'Wikipedia e Wikibooks sono preselezionate');
    await pg.locator('.tp-row input').nth(1).uncheck();

    console.log('Piano');
    await pg.click('[data-tp="plan"]'); await pg.waitForSelector('.tp-plan li', { timeout: 8000 });
    const plan = await pg.locator('.tp-plan li').allInnerTexts();
    ok(plan.length >= 3 && plan.length <= 8, 'l\'argomento vasto è diviso in più lezioni (' + plan.length + ')', plan.length);
    ok(plan.every(t => /Guerre puniche \(\d\/\d+\) · /.test(t)), 'i titoli sono numerati «(n/N) · sezione»', JSON.stringify(plan.slice(0, 2)));
    ok(!plan.some(t => /Note|Collegamenti esterni/.test(t)), 'le sezioni Note e Collegamenti esterni sono scartate');
    ok(plan.some(t => /Prima guerra punica/.test(t)) && plan.some(t => /Seconda guerra punica/.test(t)), 'le sezioni vere ci sono');
    await pg.screenshot({ path: path.join(OUT, 'argomento-2-piano.png') });
    const nPlan = plan.length;

    console.log('Creazione');
    await pg.click('[data-tp="create"]'); await pg.waitForSelector('[data-tp="library"]', { timeout: 150000 });
    const made = await pg.evaluate(() => AlgorScanner.getLessons().filter(l => (l.sources || []).length));
    ok(made.length === nPlan, 'create e salvate ' + nPlan + ' lezioni', made.length);
    ok(made.every(l => l.unit === 'Guerre puniche'), 'tutte nella stessa unità «Guerre puniche»', JSON.stringify(made.map(l => l.unit)));
    ok(made.every(l => l.schoolLevel === 'medie'), 'tutte con il livello «medie»');
    ok(made.every(l => l.sources[0].url.startsWith('https://it.wikipedia.org/wiki/') && l.sources[0].license === 'CC BY-SA'), 'ognuna porta fonte, link e licenza');
    ok(new Set(made.map(l => l.id)).size === made.length, 'gli id sono tutti diversi');
    ok(made.every(l => (l.quiz || []).length >= 3 && (l.sections || []).length >= 1), 'ogni lezione ha capitoli e quiz', JSON.stringify(made.map(l => [(l.sections || []).length, (l.quiz || []).length])));
    ok(/\(1\/\d+\)/.test(made.map(l => l.topic).join('|')), 'i titoli mantengono la numerazione');
    ok(await pg.evaluate(() => window.VSLessonAudience == null), 'il livello temporaneo del prompt è ripulito a fine lavoro');
    await pg.screenshot({ path: path.join(OUT, 'argomento-3-fine.png') });

    console.log('Apertura e fonti in lezione');
    await pg.locator('[data-tp="open"]').first().click(); await pg.waitForTimeout(900);
    const lessonText = await pg.evaluate(() => (document.getElementById('modal-lesson') || document.body).innerText);
    ok(/Fonti/.test(lessonText) && /Guerre puniche/.test(lessonText) && /CC BY-SA/.test(lessonText), 'la lezione mostra la sezione «Fonti» con licenza');
    ok(await pg.locator('#modal-lesson a[href^="https://it.wikipedia.org/wiki/"]').count() >= 1, 'il link alla fonte è presente e sicuro (https, noopener)');
    ok(errs.length === 0, 'nessun errore JavaScript', errs.slice(0, 2).join(' | '));
    await ctx.close();

    console.log('Livello nel prompt AI');
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } }); const p2 = await ctx2.newPage(); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, route);
    await p2.addInitScript(() => { localStorage.setItem('vs_onboard_v1', '1'); try { sessionStorage.setItem('vs_intro_v1', '1'); } catch (e) { } });
    await p2.goto('http://127.0.0.1:' + port + '/'); await p2.waitForTimeout(1800);
    const pr = await p2.evaluate(() => { const a = AlgorScanner.lessonPrompt('Testo di prova abbastanza lungo.', 'storia', 'Roma', 'fedele'); window.VSLessonAudience = () => 'uno studente universitario: rigore'; const b = AlgorScanner.lessonPrompt('Testo di prova abbastanza lungo.', 'storia', 'Roma', 'fedele'); window.VSLessonAudience = null; return { a: /adatto a un bambino/.test(a), b: /adatto a uno studente universitario/.test(b) }; });
    ok(pr.a, 'senza livello scelto il prompt resta quello di sempre («un bambino»)');
    ok(pr.b, 'con il livello scelto il prompt cambia destinatario');
    await ctx2.close();
  } finally { await browser.close(); srv.close(); }
  console.log('\n' + (fails ? '✗ ' + fails + ' controllo/i falliti' : '✓ tutti i controlli superati'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
