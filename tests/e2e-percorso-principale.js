/* Vortex Study — test di regressione del PERCORSO PRINCIPALE
   Incolla testo → Lezione → Foto → Verifica (quiz) → Flashcard, in modalità Adulti e Bambini.

   Uso:   node tests/e2e-percorso-principale.js . /tmp          (radice dell'app, cartella per gli screenshot)
          node tests/e2e-percorso-principale.js . /tmp adult     (solo una modalità: adult | kid)

   La rete è SIMULATA (nessuna chiamata esterna vera): le AI online falliscono subito, quindi la lezione nasce dal motore
   locale; Wikipedia risponde con una foto finta. Così il test è veloce e uguale a ogni esecuzione.
   Ogni controllo stampa ✓ o ✗; il processo esce con codice 1 se almeno un controllo fallisce. */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }

const ROOT = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || '/tmp'), ONLY = process.argv[4];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const TEXT = "Gli antichi Egizi vivevano lungo il fiume Nilo, in Africa nord-orientale. Le piene annuali del Nilo depositavano un limo fertile che rendeva possibile l'agricoltura. Il faraone è il capo supremo dell'Egitto e governa con l'aiuto di scribi e sacerdoti. Lo scriba è un funzionario che sapeva scrivere e contare. I geroglifici sono la scrittura degli antichi Egizi, fatta di disegni. Gli Egizi costruirono le piramidi come tombe per i faraoni, tra cui la grande piramide di Cheope a Giza. Credevano nella vita dopo la morte e mummificavano i corpi. La mummificazione è la tecnica con cui si conservavano i corpi dopo la morte. La società era divisa in classi: faraone, sacerdoti, scribi, soldati, artigiani, contadini e schiavi. I contadini lavoravano i campi e pagavano le tasse con il raccolto. Il papiro è una pianta del Nilo usata per ricavare i fogli su cui scrivere. Le divinità principali erano Ra, Osiride, Iside e Anubi.";

let fails = 0;
const ok = (c, msg, extra) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + msg + (!c && extra !== undefined ? '   → ' + extra : '')); return !!c; };

function serve() {
  return new Promise(res => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, () => res(s)); });
}

async function run(browser, port, mode) {
  console.log('\n══ Modalità ' + (mode === 'kid' ? 'BAMBINI' : 'ADULTI') + ' ══');
  const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, serviceWorkers: 'block' });
  await ctx.addInitScript(m => { try { localStorage.setItem('vs_onboard_v1', '1'); sessionStorage.setItem('vs_guide_seen', '1'); if (m === 'adult') localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult', at: new Date().toISOString() })); } catch (e) { } }, mode);
  const wikiTitles = [], wikiUrls = [], external = [];
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href), r => {
    const u = r.request().url(); external.push(u);
    const m = /rest_v1\/page\/summary\/([^?]+)/.exec(u);
    if (m) { const t = decodeURIComponent(m[1]).replace(/_/g, ' '); wikiTitles.push(t); wikiUrls.push(u); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: t, description: 'civiltà antica', extract: 'Voce di prova.', thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Test.jpg/960px-Test.jpg', width: 960, height: 640 }, originalimage: { source: 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Test.jpg', width: 3000, height: 2000 } }) }); }
    if (/upload\.wikimedia\.org/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    return r.abort('failed');   // AI online, Worker, Commons, Openverse, font: giù → l'app deve cavarsela da sola
  });
  const pg = await ctx.newPage(); const pageErrs = [];
  pg.on('pageerror', e => pageErrs.push(e.message));
  await pg.goto('http://localhost:' + port + '/index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1500);

  // 1) avvio
  ok(await pg.evaluate(() => document.body.classList.contains('kids-on')) === (mode === 'kid'), 'si avvia in modalità ' + mode);
  ok(pageErrs.length === 0, 'nessun errore JavaScript all\'avvio', pageErrs.join(' | '));

  // 2) scanner → incolla testo → lezione
  // percorso reale dell'utente: Adulti = pulsante «Nuova lezione» in Home → «Da una foto del libro»; Bambini = apertura diretta (il pulsante dei Bambini cambia spesso)
  if (mode === 'adult') {
    const cta = pg.locator('.va-card[data-act="scan"], .vs-scan-cta[data-act="newlesson"]');  /* Home ridisegnata: «Scansiona ora» (vecchio pulsante «Crea una nuova lezione» ancora accettato) */
    ok(await cta.count() > 0 && await cta.first().isVisible(), 'in Home c\'è il pulsante per scansionare / creare una lezione');
    await cta.first().click({ timeout: 5000 }).catch(() => { }); await pg.waitForTimeout(400);
    await pg.locator('#vs-update-panel [data-ch="0"]').click({ timeout: 5000 }).catch(() => { }); await pg.waitForTimeout(400);
  } else { await pg.evaluate(() => document.getElementById('btn-open-scan').click()); await pg.waitForTimeout(300); }
  ok(await pg.evaluate(() => document.getElementById('modal-scan').classList.contains('open')), 'lo Scanner si apre');
  await pg.click('#scan-skip-ocr', { timeout: 8000 }); await pg.fill('#scan-ocr-text', TEXT); await pg.waitForTimeout(1000);
  ok(/egiz|nilo|scrib/i.test(await pg.inputValue('#scan-topic')), 'argomento proposto pertinente', await pg.inputValue('#scan-topic'));
  ok((await pg.textContent('#subject-name')).trim() === 'Storia', 'materia riconosciuta: Storia', await pg.textContent('#subject-name'));
  const t0 = Date.now();
  await pg.click('#scan-make-lesson');
  let made = false;
  for (let i = 0; i < 90 && !made; i++) { await pg.waitForTimeout(1000); made = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('algormind_lessons_v1') || '[]').length > 0; } catch (e) { return false; } }); }
  const secs = (Date.now() - t0) / 1000;
  ok(made, 'la lezione viene creata e salvata (rete AI assente)', 'nessuna lezione dopo 90 s');
  ok(secs < 20, 'con le AI giù la lezione arriva in meno di 20 s', secs.toFixed(1) + ' s');
  if (!made) { await pg.screenshot({ path: path.join(OUT, 'percorso-' + mode + '-fallita.png') }); await ctx.close(); return; }
  await pg.waitForTimeout(4000);   // le foto arrivano dopo

  const L = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_lessons_v1'))[0]);
  ok(L.topic && L.intro && L.intro.length > 40, 'la lezione ha titolo e introduzione', L.topic);
  ok((L.sections || []).length >= 2, 'la lezione ha almeno 2 capitoli', (L.sections || []).length);
  ok((L.sections || []).every(s => s.content && s.content.length > 30 && !/\.\s*\./.test(s.content)), 'capitoli con testo e senza doppio punto «. .»');
  ok((L.quiz || []).length >= 4, 'la lezione ha almeno 4 domande di quiz', (L.quiz || []).length);
  ok((L.keyTerms || []).length >= 2, 'ci sono parole chiave', (L.keyTerms || []).length);

  // 3) foto
  const imgs = await pg.evaluate(() => [...document.querySelectorAll('#pane-lesson img')].map(i => ({ w: i.naturalWidth, vis: !!(i.offsetParent) })));
  ok(imgs.length >= 1, 'la lezione contiene almeno una foto', imgs.length);
  ok(imgs.some(i => i.w > 0), 'almeno una foto è davvero caricata (non rotta)', JSON.stringify(imgs));
  ok(imgs.length >= Math.min(2, (L.sections || []).length), 'foto anche per i capitoli, non solo per l\'introduzione', imgs.length + ' foto, ' + (L.sections || []).length + ' capitoli');
  const BAD = /(avano|evano|ivano|assero|arono|erono)$/i;   // verbi coniugati usati come nome di pagina (es. «Credevano»)
  const badQ = wikiTitles.filter(t => t.split(/[\s,·]+/).some(w => BAD.test(w)));
  ok(badQ.length === 0, 'le ricerche foto non usano verbi o parole vuote come argomento', [...new Set(badQ)].join('; '));
  const dup = wikiUrls.length - new Set(wikiUrls).size;   // solo informativo: la cache ripete la stessa pagina quando cambia il contesto della ricerca (scelta voluta)
  console.log('  · informazione: ' + dup + ' richieste Wikipedia ripetute su ' + wikiUrls.length);

  // 4) apertura della lezione e quiz (solo Adulti: ai Bambini la lezione si apre da Home)
  if (mode === 'adult') {
    ok(await pg.evaluate(() => document.getElementById('modal-lesson').classList.contains('open')), 'la finestra Lezione si apre da sola alla fine');
    await pg.screenshot({ path: path.join(OUT, 'percorso-adult-lezione.png') });
    await pg.click('.lesson-tab[data-pane="verify"]'); await pg.waitForTimeout(400);
    const nq = await pg.locator('#pane-quiz .quiz-q').count();
    ok(nq === L.quiz.length, 'tutte le domande del quiz sono mostrate', nq + ' / ' + L.quiz.length);
    const first = pg.locator('#pane-quiz .quiz-q').first().locator('.quiz-opt');
    ok(await first.count() >= 2, 'ogni domanda ha almeno 2 risposte');
    await first.nth(0).click(); await pg.waitForTimeout(200);
    ok(await pg.locator('#pane-quiz .quiz-q').first().locator('.quiz-opt.correct').count() === 1, 'dopo la risposta si vede la risposta giusta');
    ok(await pg.locator('#pane-quiz .quiz-q').first().locator('.quiz-opt:not(.correct)').first().evaluate(e => e.disabled), 'le altre risposte si bloccano');
    ok(/^[01] \/ \d+$/.test((await pg.textContent('#quiz-score-val')).trim()), 'il punteggio si aggiorna', await pg.textContent('#quiz-score-val'));
    const pos = await pg.evaluate(() => [...document.querySelectorAll('#pane-quiz .quiz-q')].map(q => [...q.querySelectorAll('.quiz-opt')].findIndex(o => o.classList.contains('correct'))));
    const keyAll = L.quiz.map(q => q.answer);
    ok(new Set(keyAll).size > 1, 'la risposta giusta non è sempre nella stessa posizione', keyAll.join(','));
  }

  // 5) flashcard create dalla lezione
  const nCards = await pg.evaluate(() => { let n = 0; for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage.getItem(k)); const a = Array.isArray(v) ? v : (v && Array.isArray(v.cards) ? v.cards : null); if (a && a.length && a[0] && 'front' in a[0] && 'back' in a[0]) n += a.length; } catch (e) { } } return n; });
  ok(nCards >= 3, 'dalla lezione nascono almeno 3 flashcard per il ripasso', nCards);

  // 6) persistenza: dopo il ricarico la lezione c'è ancora
  await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_lessons_v1') || '[]').length) === 1, 'dopo il ricarico la lezione è ancora salvata');
  ok(pageErrs.length === 0, 'nessun errore JavaScript in tutto il percorso', pageErrs.join(' | '));
  await pg.screenshot({ path: path.join(OUT, 'percorso-' + mode + '-fine.png') });
  await ctx.close();
}

(async () => {
  const srv = await serve(); const port = srv.address().port;
  const browser = await chromium.launch();
  try { for (const m of ['adult', 'kid'].filter(x => !ONLY || x === ONLY)) await run(browser, port, m); }
  finally { await browser.close(); srv.close(); }
  console.log('\n' + (fails ? '✗ ' + fails + ' controllo/i falliti' : '✓ tutti i controlli superati'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
