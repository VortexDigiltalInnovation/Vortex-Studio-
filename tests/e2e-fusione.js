// v41.39 — La lezione nasce dalla fusione di DUE AI e si mostra solo dopo; aneddoti legati al testo; verifica di comprensione;
// soggetti immagini dentro la lezione; mappa valutata come mappa; «La mia mappa» si apre davanti al Tutor.
// Uso: node tests/e2e-fusione.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => {
    localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1');
    if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'La fotosintesi', subject: 'scienze', keyTerms: [{ term: 'Clorofilla', definition: 'pigmento verde' }, { term: 'Glucosio', definition: 'zucchero' }], intro: 'Come mangiano le piante.', quiz: [],
      sections: [{ title: 'Luce e foglie', content: 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante.' }, { title: 'Ingredienti', content: 'Servono acqua, anidride carbonica e luce per produrre glucosio e ossigeno.' }] }]));
  });
  await pg.goto(base); await pg.waitForTimeout(1500);

  const TEXT = 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante. La clorofilla è il pigmento verde che cattura la luce. Le radici assorbono l\'acqua dal terreno e la portano alle foglie. Dalle foglie entra anche l\'anidride carbonica attraverso piccoli fori chiamati stomi. Con luce, acqua e anidride carbonica la pianta produce glucosio, che è il suo nutrimento, e libera ossigeno nell\'aria. Una grande quercia può bere fino a cento litri d\'acqua al giorno.';
  const mk = (sections, extra) => Object.assign({ subject: 'scienze', topic: 'La fotosintesi', intro: 'La pagina spiega come le piante producono il loro cibo con la luce.', summary: 'Le piante usano luce, acqua e anidride carbonica.', keyTerms: [], remember: [], anecdotes: [], curiosities: [], homeworkTips: [],
    quiz: [1, 2, 3, 4].map(i => ({ question: 'Domanda ' + i + ' sulla fotosintesi delle foglie?', options: ['luce solare ' + i, 'sabbia ' + i, 'ghiaccio ' + i, 'metallo ' + i], answer: 0, explanation: 'x' })), sections }, extra || {});

  // 1) unità: la fusione
  const fused = await pg.evaluate(({ TEXT }) => {
    const S = window.AlgorScanner;
    const A = { engine: 'a', L: { subject: 'scienze', topic: 'La fotosintesi', intro: 'La pagina spiega come le piante producono il loro cibo con la luce.', summary: 'Sintesi A.', faithful: 95,
      sections: [{ title: 'Luce e foglie', content: 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante. La clorofilla è il pigmento verde che cattura la luce.' }],
      keyTerms: [{ term: 'Clorofilla', definition: 'pigmento verde' }], remember: ['La luce diventa energia chimica'],
      anecdotes: [{ title: 'Re Sole di Francia', text: 'Luigi quattordicesimo costruì la reggia di Versailles con giardini giganteschi.', fromText: false }], curiosities: [{ title: 'La quercia assetata', text: 'Una grande quercia può bere fino a cento litri d\'acqua al giorno.', fromText: true }],
      quiz: [{ question: 'La fotosintesi clorofilliana trasforma la luce del sole in che cosa nelle foglie?', options: ['energia chimica', 'sabbia', 'ghiaccio', 'metallo'], answer: 0, explanation: 'x' },
        { question: 'Perché la clorofilla è importante per la pianta?', options: ['cattura la luce', 'produce sabbia', 'scioglie il ghiaccio', 'fabbrica metallo'], answer: 0, explanation: 'x' },
        { question: 'Che cosa succede alle radici in questo processo?', options: ['assorbono l\'acqua', 'producono luce', 'cacciano insetti', 'cambiano colore'], answer: 0, explanation: 'x' }],
      _vis: { intro: ['Fotosintesi'], items: [{ text: 'Luce e foglie fotosintesi clorofilliana', subj: ['Fotosintesi', 'Clorofilla'] }] } } };
    const B = { engine: 'b', L: { subject: 'scienze', topic: 'La fotosintesi', intro: 'Come le piante fanno il cibo.', summary: 'Sintesi B.', faithful: 90,
      sections: [{ title: 'Acqua e aria', content: 'Le radici assorbono l\'acqua dal terreno e la portano alle foglie. Dalle foglie entra anche l\'anidride carbonica attraverso piccoli fori chiamati stomi. Con luce, acqua e anidride carbonica la pianta produce glucosio, che è il suo nutrimento, e libera ossigeno nell\'aria.' }],
      keyTerms: [{ term: 'Glucosio', definition: 'nutrimento' }, { term: 'Stomi', definition: 'piccoli fori' }], remember: ['La pianta libera ossigeno'],
      anecdotes: [{ title: 'Quanto beve una quercia', text: 'Una grande quercia può bere fino a cento litri d\'acqua al giorno.', fromText: true }], curiosities: [],
      quiz: [{ question: 'Quale gas libera la pianta nell\'aria?', options: ['ossigeno', 'fumo', 'vapore di sabbia', 'gas di metallo'], answer: 0, explanation: 'x' },
        { question: 'Che cosa succede se manca l\'acqua alle radici?', options: ['non arriva alle foglie', 'la luce aumenta', 'nascono stomi', 'cresce il ghiaccio'], answer: 0, explanation: 'x' },
        { question: 'A che cosa servono gli stomi?', options: ['fari entrare anidride carbonica', 'a vedere', 'a camminare', 'a dormire'], answer: 0, explanation: 'x' }],
      _vis: { intro: ['Fotosintesi'], items: [{ text: 'Acqua e aria radici stomi glucosio', subj: ['Stoma', 'Glucosio'] }] } } };
    const L = S.fuseLessons([A, B], TEXT);
    return { engines: L.fusion.engines, added: L.fusion.added, secs: L.sections.map(s => s.content), terms: L.keyTerms.map(t => t.term), quiz: L.quiz.map(q => q.question), an: L.anecdotes.map(a => a.title), cu: L.curiosities.map(a => a.title), vis: L.visuals, hasVis: '_vis' in L };
  }, { TEXT });
  const all = fused.secs.join(' ');
  ok('Fusione: la lezione contiene concetti di ENTRAMBE le AI (stomi/ossigeno dalla seconda)', /stomi/.test(all) && /ossigeno/.test(all) && /clorofilla/i.test(all), JSON.stringify(fused.added));
  ok('Fusione: termini uniti senza doppioni', ['Clorofilla', 'Glucosio', 'Stomi'].every(t => fused.terms.includes(t)) && new Set(fused.terms).size === fused.terms.length, fused.terms.join());
  ok('Verifica: la domanda che ricopia una frase della lezione passa dopo quelle di comprensione', fused.quiz.length >= 5 && fused.quiz.indexOf('La fotosintesi clorofilliana trasforma la luce del sole in che cosa nelle foglie?') > 0 || !fused.quiz.includes('La fotosintesi clorofilliana trasforma la luce del sole in che cosa nelle foglie?'), fused.quiz.slice(0, 3).join(' | '));
  ok('Aneddoti: il fatto estraneo al testo (Re Sole) è scartato', !fused.an.concat(fused.cu).some(t => /Re Sole/.test(t)), fused.an.concat(fused.cu).join());
  ok('Aneddoti: resta quello che è nel testo (quercia), una sola volta', fused.an.concat(fused.cu).filter(t => /quercia/i.test(t)).length === 1, 'an=' + fused.an.join() + ' cu=' + fused.cu.join());
  ok('Immagini: i soggetti delle due AI finiscono in L.visuals (comuni per primi), senza campo interno', !!fused.vis && fused.vis.intro[0] === 'Fotosintesi' && fused.vis.chapters.flat().length >= 2 && !fused.hasVis, JSON.stringify(fused.vis));

  // 2) la lezione si mostra SOLO dopo che entrambe le AI hanno risposto
  const timing = await pg.evaluate(async ({ TEXT }) => {
    const S = window.AlgorScanner, AI = window.AlgorAI, log = [];
    const origE = AI.engines, origA = AI.ask;
    AI.engines = () => ['cloud', 'gemini']; AI.nameOf = p => p;
    const mkRaw = (extra) => JSON.stringify({ subject: 'scienze', topic: 'La fotosintesi', intro: 'La pagina spiega come le piante producono il loro cibo con la luce.', sections: [{ title: 'Luce', content: 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante. ' + extra }], keyTerms: [], remember: [], anecdotes: [], curiosities: [],
      quiz: [1, 2, 3].map(i => ({ question: 'Perché la pianta usa la luce numero ' + i + '?', options: ['energia chimica', 'sabbia', 'ghiaccio', 'metallo'], answer: 0, explanation: 'x' })), summary: 's', visuals: { intro: ['Fotosintesi'], chapters: [['Clorofilla']] } });
    AI.ask = (prompt, o) => new Promise(r => { log.push('ask:' + o.provider); setTimeout(() => { log.push('reply:' + o.provider); r(mkRaw(o.provider === 'gemini' ? 'La clorofilla è il pigmento verde che cattura la luce.' : 'Le radici assorbono l\'acqua dal terreno e la portano alle foglie.')); }, o.provider === 'gemini' ? 600 : 100); });
    let done = false; const steps = [];
    const p = S.buildLesson(TEXT, 'scienze', 'La fotosintesi', false, s => steps.push(s)).then(L => { done = true; log.push('lesson'); return L; });
    await new Promise(r => setTimeout(r, 300));
    const earlyDone = done;   // la risposta veloce è arrivata, la lenta no
    const L = await p;
    AI.engines = origE; AI.ask = origA;
    return { log, earlyDone, engine: L.engine, steps, fus: !!L.fusion && L.fusion.engines.length === 2, txt: L.sections.map(s => s.content).join(' ') };
  }, { TEXT });
  ok('Le due AI vengono interrogate insieme (due richieste prima di qualsiasi risposta)', timing.log.slice(0, 2).join() === 'ask:cloud,ask:gemini', timing.log.join());
  ok('La lezione NON compare finché non ha risposto anche la seconda AI', timing.earlyDone === false && timing.log.indexOf('lesson') > timing.log.indexOf('reply:gemini'), timing.log.join());
  ok('Lezione finale = fusione (concetti dell\'una e dell\'altra) e motore dichiarato «(fuse)»', timing.fus && /radici/.test(timing.txt) && /clorofilla/i.test(timing.txt) && /fuse/.test(timing.engine), timing.engine);
  ok('Mostra i passi mentre aspetta (interrogo… fondo…)', timing.steps.length >= 2 && /Fondo/.test(timing.steps[timing.steps.length - 1]), timing.steps.join(' / '));

  // 3) una sola AI risponde: si usa quella, senza rompersi
  const one = await pg.evaluate(async ({ TEXT }) => {
    const S = window.AlgorScanner, AI = window.AlgorAI, origE = AI.engines, origA = AI.ask;
    AI.engines = () => ['cloud', 'gemini'];
    const good = JSON.stringify({ subject: 'scienze', topic: 'La fotosintesi', intro: 'La pagina spiega come le piante producono il loro cibo con la luce.', sections: [{ title: 'Luce', content: 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante.' }], keyTerms: [], remember: [], anecdotes: [], curiosities: [], quiz: [1, 2, 3].map(i => ({ question: 'Perché la pianta usa la luce numero ' + i + '?', options: ['energia chimica', 'sabbia', 'ghiaccio', 'metallo'], answer: 0, explanation: 'x' })), summary: 's' });
    AI.ask = (p, o) => o.provider === 'gemini' ? Promise.reject(new Error('giù')) : Promise.resolve(good);
    let r; try { const L = await S.buildLesson(TEXT, 'scienze', 'La fotosintesi', true); r = { ok: true, single: !!(L.fusion && L.fusion.single) }; } catch (e) { r = { ok: false, e: String(e) }; }
    AI.engines = origE; AI.ask = origA; return r;
  }, { TEXT });
  ok('Se una AI non risponde, la lezione nasce comunque dall\'altra', one.ok && one.single, JSON.stringify(one));

  // 4) mappa valutata come mappa
  const map = await pg.evaluate(() => {
    const H = window.AlgorHand, L = JSON.parse(localStorage.getItem('algormind_lessons_v1'))[0];
    const good = H.localEval(L, 'map', 'La fotosintesi\nLuce e foglie\nclorofilla\nIngredienti\nacqua\nglucosio\nossigeno', null);
    const sentences = H.localEval(L, 'map', 'La fotosintesi è il processo con cui le piante trasformano la luce del sole in energia chimica\nLe piante hanno bisogno di acqua e anidride carbonica per produrre glucosio e ossigeno nelle foglie', null);
    const structured = H.localEval(L, 'map', 'x', { centro: 'La fotosintesi', rami: [{ titolo: 'Luce e foglie', collegamento: 'serve', figli: ['clorofilla'] }, { titolo: 'Ingredienti', collegamento: 'servono', figli: ['acqua', 'glucosio'] }] });
    return { names: good.criteri.map(c => c.nome), gv: good.voto, sv: sentences.voto, sn: sentences.criteri.map(c => c.nota).join(' '), stv: structured.voto, mancanti: good.mancanti };
  });
  ok('Mappa: criteri da mappa (nessun «Parole tue», nessun «Ordine e forma»)', map.names.join() === 'Concetti chiave,Correttezza dei collegamenti,Gerarchia e struttura,Parole chiave brevi', map.names.join());
  ok('Mappa: se è scritta a frasi come un riassunto, lo dice e prende meno di una mappa a parole chiave', /riassunto/.test(map.sn) && map.sv < map.gv, 'frasi ' + map.sv + ' / parole chiave ' + map.gv);
  ok('Mappa con collegamenti letti: voto ≥ della stessa senza struttura', map.stv >= map.gv, map.stv + ' vs ' + map.gv);

  // 5) Tutor → Interrogami → «La mia mappa concettuale» si apre davanti
  await pg.evaluate(() => localStorage.setItem('algormind_handwork_v1', JSON.stringify([{ id: 'h1', lessonId: 'L1', topic: 'La fotosintesi', kind: 'map', voto: 6, stelle: 3, at: Date.now(), text: 'fotosintesi\nluce', res: { voto: 6, commento: 'ok', criteri: [], presi: [], mancanti: [], errori: [], dadubitare: [], consiglio: '', engine: 'x' } }])));
  await pg.evaluate(() => VSTutor.open('L1')); await pg.waitForTimeout(500);
  await pg.evaluate(() => VSTutor.startOral()); await pg.waitForTimeout(500);
  ok('Interrogazione: c\'è «La mia mappa concettuale»', await pg.locator('[data-act="open-map"]').count() > 0);
  await pg.click('[data-act="open-map"]'); await pg.waitForTimeout(700);
  const front = await pg.evaluate(() => { const m = document.getElementById('modal-hand'); const r = m.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { open: m.classList.contains('open'), inside: !!e && m.contains(e), z: +getComputedStyle(m).zIndex, tz: +getComputedStyle(document.getElementById('vs-tutor')).zIndex }; });
  ok('La mappa si apre DAVANTI al Tutor (cliccabile, z maggiore)', front.open && front.inside && front.z > front.tz, JSON.stringify(front));
  ok('Nessun errore JavaScript', errs.length === 0, errs.join(' | '));
  await b.close(); srv.close();
  const f = res.filter(x => !x).length; console.log(f ? f + ' FAIL' : 'tutti ok'); process.exit(f ? 1 : 0);
});
