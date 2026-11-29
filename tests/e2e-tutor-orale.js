// v41.5 — Tutor: tasto Indietro durante la lezione guidata; interrogazione con risposta a voce/scritta, voto /10, nessun aiuto sovrapposto.
// Uso: node tests/e2e-tutor-orale.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => {
    localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1');
    // dettatura simulata: appena parte, «sente» una frase
    window.SpeechRecognition = window.webkitSpeechRecognition = function () { this.start = () => setTimeout(() => this.onresult && this.onresult({ results: [[{ transcript: 'la fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie' }]] }), 80); this.stop = () => { this.onend && this.onend(); }; };
    if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'La fotosintesi', subject: 'scienze', keyTerms: [], quiz: [],
      sections: [{ title: 'Luce e foglie', content: 'La fotosintesi clorofilliana trasforma la luce del sole in energia chimica nelle foglie delle piante.' }, { title: 'Ingredienti', content: 'Servono acqua, anidride carbonica e luce per produrre glucosio e ossigeno.' }] }])); });
  await pg.goto(base); await pg.waitForTimeout(1500);
  await pg.evaluate(() => VSTutor.open('L1')); await pg.waitForTimeout(500);
  const has = s => pg.locator(s).count().then(n => n > 0);
  ok('Al primo concetto non c\'è «Indietro»', !(await has('#vs-tutor [data-act="prev"]')));
  await pg.click('#vs-tutor [data-act="next"]'); await pg.waitForTimeout(300);
  const t2 = await pg.locator('[data-concept-title]').textContent().catch(() => '');
  ok('Avanti porta al secondo concetto', /Ingredienti/.test(t2) || (await has('#vs-tutor [data-act="prev"]')), t2);
  if (await has('#vs-tutor [data-act="prev"]')) { await pg.click('#vs-tutor [data-act="prev"]'); await pg.waitForTimeout(300); }
  const t1 = await pg.locator('[data-concept-title]').textContent().catch(() => '');
  ok('«Indietro» riporta al concetto precedente', /Luce e foglie/.test(t1), t1);
  // interrogazione
  await pg.evaluate(() => VSTutor.startOral()); await pg.waitForTimeout(400);
  ok('Interrogazione: c\'è il campo risposta e il microfono', await has('#vs-oral-ans') && await has('[data-act="oral-mic"]'));
  ok('Interrogazione: nessuna casella di aiuto sovrapposta', !(await has('#vs-tutor .vs-tt-help')) && !(await has('#vs-tutor [data-msg]')));
  ok('C\'è «Indietro» anche nell\'interrogazione', await has('#vs-tutor [data-act="prev"]'));
  await pg.click('[data-act="oral-mic"]'); await pg.waitForTimeout(400);
  let v = await pg.inputValue('#vs-oral-ans'); 
  ok('Risposta a voce: il testo dettato compare nel campo', /fotosintesi/.test(v), v.slice(0, 40));
  await pg.click('[data-act="oral-mic"]'); await pg.waitForTimeout(200);
  ok('La bozza resta dopo aver fermato il microfono', /fotosintesi/.test(await pg.inputValue('#vs-oral-ans')));
  await pg.click('[data-act="oral-send"]'); await pg.waitForTimeout(1800);
  const fb = await pg.locator('[data-feedback]').textContent().catch(() => '');
  const m = fb.match(/(\d+(?:,\d)?) \/ 10/);
  ok('Il Tutor valuta con un voto /10', !!m && parseFloat(m[1].replace(',', '.')) >= 3, fb.slice(0, 80));
  ok('Una sola valutazione visibile (nessuna ripetizione)', await pg.locator('[data-feedback]').count() === 1 && await pg.locator('#vs-tutor [data-oral-q]').count() === 1);
  await pg.click('[data-act="oral-next"]'); await pg.waitForTimeout(300);
  ok('Domanda successiva con campo vuoto', (await pg.inputValue('#vs-oral-ans')) === '');
  await pg.fill('#vs-oral-ans', 'non so'); await pg.click('[data-act="oral-send"]'); await pg.waitForTimeout(1500);
  const fb2 = await pg.locator('[data-feedback]').textContent().catch(() => '');
  const m2 = fb2.match(/(\d+(?:,\d)?) \/ 10/);
  ok('Risposta scarsa → voto basso', !!m2 && parseFloat(m2[1].replace(',', '.')) <= 4, fb2.slice(0, 60));
  await pg.click('[data-act="oral-next"]'); await pg.waitForTimeout(400);
  const fin = await pg.locator('[data-oral-final]').textContent().catch(() => '');
  ok('Voto finale mostrato e salvato', /\/ 10/.test(fin) && await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('vs_tutor_v1') || localStorage.getItem('vs_tutor') || '{}'); return JSON.stringify(s).includes('"voto"'); }), fin.slice(0, 40));
  await pg.click('#vs-tutor [data-act="prev"]'); await pg.waitForTimeout(300);
  ok('Dopo l\'interrogazione «Indietro» torna ai concetti', await has('[data-concept-title]'));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
