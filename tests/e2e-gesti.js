// v41.11 — gesto «indietro» (simulato con la cronologia del browser, che è ciò che usa Android): chiude un livello alla volta; dalla Home doppio gesto per uscire.
// Uso: node tests/e2e-gesti.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  async function app(seed) {
    const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'La fotosintesi', subject: 'scienze', keyTerms: [], quiz: [], sections: [{ title: 'Luce e foglie', content: 'La fotosintesi trasforma la luce in energia chimica nelle foglie.' }, { title: 'Ingredienti', content: 'Servono acqua, anidride carbonica e luce per produrre glucosio.' }] }])); });
    await pg.goto(base); await pg.waitForTimeout(1500); return pg;
  }
  const back = async pg => { await pg.goBack().catch(() => { }); await pg.waitForTimeout(450); };
  const st = pg => pg.evaluate(() => ({ home: document.body.classList.contains('vs-home-on'), modal: !!document.querySelector('.modal-backdrop.open'), lesson: document.body.classList.contains('vs-lesson-on'), tutor: document.body.classList.contains('vs-tutor-on'), all: document.body.classList.contains('vs-all-on'), pushed: VSGestures._pushed(), toast: (document.querySelector('.toast, #toast, .vs-toast') || {}).textContent || '' }));
  // 1) una finestra aperta: indietro la chiude, l'app resta
  let pg = await app(); await pg.evaluate(() => VSGestures.count());
  await pg.evaluate(() => document.getElementById('modal-export').classList.add('open')); await pg.waitForTimeout(400);
  ok('Finestra aperta → una voce di cronologia', (await st(pg)).pushed === 1);
  await back(pg); let s = await st(pg);
  ok('Indietro chiude la finestra e resta nell\'app', !s.modal && pg.url().startsWith('http://localhost') && s.pushed === 0);
  // 2) lezione → indietro → Home
  await pg.click('[data-act="continue"]'); await pg.waitForTimeout(700); s = await st(pg);
  ok('Lezione aperta', s.lesson || s.modal, JSON.stringify(s));
  await back(pg); s = await st(pg);
  ok('Indietro dalla lezione torna alla Home', s.home && !s.lesson && !s.modal, JSON.stringify(s));
  // 3) Tutto → indietro
  await pg.click('#vs-nav [data-dest="all"]'); await pg.waitForTimeout(400); await back(pg); s = await st(pg);
  ok('Indietro da «Tutto» torna alla Home', s.home && !s.all, JSON.stringify(s));
  // 4) Tutor guidato: indietro = passo precedente, poi esce
  await pg.evaluate(() => VSTutor.open('L1')); await pg.waitForTimeout(500);
  await pg.click('#vs-tutor [data-act="next"]'); await pg.waitForTimeout(300);
  ok('Tutor: secondo concetto', /Ingredienti/.test(await pg.locator('[data-concept-title]').textContent()));
  await back(pg); ok('Indietro nel Tutor → concetto precedente', /Luce e foglie/.test(await pg.locator('[data-concept-title]').textContent()) && (await st(pg)).tutor);
  await back(pg); s = await st(pg); ok('Ancora indietro → esce dal Tutor, torna alla Home', !s.tutor && s.home, JSON.stringify(s));
  // 5) finestra chiusa con la X: la cronologia resta coerente (nessuna uscita per sbaglio)
  await pg.evaluate(() => document.getElementById('modal-export').classList.add('open')); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.querySelector('#modal-export [data-close]').click()); await pg.waitForTimeout(500);
  s = await st(pg); ok('Chiusa con la X: cronologia riallineata', s.pushed === 0 && !s.modal);
  // 6) doppio gesto per uscire
  const r = await pg.goBack().catch(e => 'ERR ' + e.message); await pg.waitForTimeout(250);
  ok('Primo indietro dalla Home: resta nell\'app con «Scorri ancora per uscire»', pg.url().startsWith('http://localhost') && /Scorri ancora/.test(await pg.evaluate(() => document.documentElement.textContent)));
  const e1 = pg.errs.slice();
  await back(pg);
  ok('Secondo indietro (entro 2,5 s): esce dall\'app', !pg.url().startsWith('http://localhost'), pg.url());
  ok('Nessun errore JS (parte 1)', e1.length === 0, e1.join('|'));
  // 7) lontano nel tempo il doppio gesto non esce
  pg = await app(); await back(pg); await pg.waitForTimeout(2800); await back(pg);
  ok('Due indietro distanti nel tempo: non esce (richiede il doppio gesto)', pg.url().startsWith('http://localhost'));
  // 8) X nascoste / visibili
  await pg.evaluate(() => { localStorage.setItem('vs_x_close', 'hide'); }); await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => document.getElementById('modal-export').classList.add('open')); await pg.waitForTimeout(300);
  ok('X nascosta quando l\'impostazione è «nascondi»', await pg.evaluate(() => getComputedStyle(document.querySelector('#modal-export [data-close]')).display === 'none'));
  await pg.evaluate(() => VSGestures.toggleX()); await pg.waitForTimeout(200);
  ok('Il tasto in Tutto → Impostazioni rimette le X', await pg.evaluate(() => getComputedStyle(document.querySelector('#modal-export [data-close]')).display !== 'none'));
  ok('Nessun errore JS (parte 2)', pg.errs.length === 0, pg.errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
