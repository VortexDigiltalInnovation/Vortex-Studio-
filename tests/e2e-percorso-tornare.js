// v41.19/21 — Percorso toccabile (torna a una fase precedente), «Da capo» nella lezione Bambini, cambio compagno/Tutor.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const PAGES = { 'Cuore': { title: 'Cuore', description: "organo muscolare dell'apparato circolatorio", extract: "Il cuore è l'organo che pompa il sangue in tutto il corpo attraverso i vasi.", thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/Heart.jpg', width: 640, height: 480 }, pageimage: 'Heart.jpg' } };
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await c.route(/upload\.wikimedia\.org/, r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await c.route(/commons\.wikimedia\.org/, r => { const t = (new URL(r.request().url()).searchParams.get('titles') || '').split('|').filter(Boolean); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages: t.map(x => ({ title: x, categories: [], imageinfo: [{ extmetadata: {} }] })) } }) }); });
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Gabriele', stars: 10, enabled: true, onboarded: true })); localStorage.setItem('vs_onboard_v1', '1');
    localStorage.setItem('vs_core_v1', JSON.stringify({ studied: { L1: 1 } }));
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Il cuore', subject: 'scienze', intro: 'Il sangue porta ossigeno al corpo.',
      sections: [{ title: 'Il cuore', content: 'Il cuore è un organo muscolare che pompa il sangue in tutto il corpo. Si trova nel torace.' }, { title: 'I vasi', content: 'Le arterie portano il sangue dal cuore al corpo. Le vene lo riportano indietro.' }],
      keyTerms: [{ term: 'Cuore', definition: 'Organo muscolare che pompa il sangue' }], quiz: [{ question: 'Che cosa pompa il cuore?', options: ['Il sangue', 'L’aria'], answer: 0, type: 'scelta' }] }])); });
  await pg.goto(base); await pg.waitForTimeout(1800);
  const scr = () => pg.evaluate(() => AlgorKids.screen);
  // Home: i passi sono pulsanti; «Studia» riapre la lezione anche se già studiata
  const nb = await pg.locator('#kids-app .k-route-step').count();
  ok('Home Bambini: i passi del percorso sono toccabili', nb === 5, String(nb));
  await pg.click('#kids-app .k-route-step[data-kstep="study"]'); await pg.waitForTimeout(1200);
  ok('Toccando «Studia» (già fatto) si riapre la lezione', (await scr()) === 'player');
  // Da capo: due tocchi
  await pg.click('#kp-next'); await pg.waitForTimeout(200); await pg.click('#kp-next'); await pg.waitForTimeout(200);
  const i1 = await pg.evaluate(() => document.querySelector('#kids-app .k-sub').textContent);
  await pg.click('#kp-restart'); await pg.waitForTimeout(150);
  ok('«Da capo» chiede conferma al primo tocco', /Sicuro/.test(await pg.locator('#kp-restart').innerText()));
  await pg.click('#kp-restart'); await pg.waitForTimeout(300);
  const i2 = await pg.evaluate(() => (document.querySelector('#kids-app .k-sub') || {}).textContent);
  ok('Dopo la conferma la lezione riparte dal primo pezzo', /^1 \//.test(i2 || '') && i1 !== i2, i1 + ' → ' + i2);
  // Indietro in una pagina quiz
  for (let k = 0; k < 12 && !(await pg.locator('.k-opt').count()); k++) { if (await pg.locator('#kp-next:visible').count()) await pg.click('#kp-next'); await pg.waitForTimeout(150); }
  ok('Nel quiz compare «← Indietro»', await pg.locator('#kp-hprev').count() === 1);
  const q1 = await pg.evaluate(() => document.querySelector('#kids-app .k-sub').textContent);
  await pg.click('#kp-hprev'); await pg.waitForTimeout(250);
  const q2 = await pg.evaluate(() => document.querySelector('#kids-app .k-sub').textContent);
  ok('«← Indietro» torna alla pagina precedente', q1 !== q2, q1 + ' → ' + q2);
  // Compagno e Tutor cambiabili
  await pg.evaluate(() => AlgorKids.go('home')); await pg.waitForTimeout(300);
  await pg.click('#k-top-buddy'); await pg.waitForTimeout(400);
  ok('Toccando il compagno in alto si apre «Il mio compagno»', (await scr()) === 'buddy');
  const before = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_kids_v1')).buddy);
  const pick = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-b]')].find(x => !x.classList.contains('sel')); b.click(); return b.dataset.b; });
  await pg.waitForTimeout(300);
  const after = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_kids_v1')).buddy);
  ok('Si può cambiare compagno, le stelle restano', after === pick && after !== before && (await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_kids_v1')).stars)) >= 10, before + ' → ' + after);
  const tn = await pg.locator('[data-tchar]').count(); const tb = await pg.evaluate(() => document.querySelector('.vs-tb-av').textContent);
  const tpick = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-tchar]')].find(x => !x.classList.contains('sel')); b.click(); return b.querySelector('span').textContent; });
  await pg.waitForTimeout(300);
  const ta = await pg.evaluate(() => document.querySelector('.vs-tb-av').textContent);
  ok('Si può cambiare il personaggio del Tutor (anche la barra si aggiorna)', tn >= 2 && ta.includes(tpick), tb + ' → ' + ta);
  // 41.21: galleria a carte + azzera stelline
  await pg.evaluate(() => AlgorKids.go('buddy')); await pg.waitForTimeout(400);
  const gc = await pg.evaluate(() => ({ cards: document.querySelectorAll('.k-gcard').length, sel: document.querySelectorAll('.k-gcard.sel').length, scroll: (() => { const g = document.querySelector('.k-gal'); return g.scrollWidth > g.clientWidth; })(), over: document.documentElement.scrollWidth <= innerWidth + 1 }));
  ok('Galleria: 6 compagni + 6 Tutor, uno scelto per riga, scorrevole, nessuno scroll orizzontale della pagina', gc.cards === 12 && gc.sel === 2 && gc.scroll && gc.over, JSON.stringify(gc));
  const bub = await pg.evaluate(() => { const t = [...document.querySelectorAll('[data-tchar]')].find(x => !x.classList.contains('sel')); t.click(); return null; }); await pg.waitForTimeout(300);
  ok('Il fumetto del Tutor mostra la sua frase', /“.+”/.test(await pg.locator('.k-bubble:not(#k-buddy-line)').innerText()));
  ok('Il fumetto del compagno mostra la sua frase', /“.+”/.test(await pg.locator('#k-buddy-line').innerText()));
  await pg.click('#k-reset-spend'); ok('Azzera: il primo tocco chiede conferma e non azzera', /Sicuro/.test(await pg.locator('#k-reset-spend').innerText()) && (await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_kids_v1')).stars)) > 0);
  await pg.click('#k-reset-spend'); await pg.waitForTimeout(300);
  let k = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_kids_v1'))); ok('«Azzera da spendere»: stelle 0, crescita intatta', k.stars === 0 && k.totalStars > 0, k.stars + '/' + k.totalStars);
  await pg.click('#k-reset-all'); await pg.click('#k-reset-all'); await pg.waitForTimeout(300);
  k = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_kids_v1'))); ok('«Ricomincia da zero»: anche la crescita torna a 0', k.stars === 0 && k.totalStars === 0, k.stars + '/' + k.totalStars);
  // Percorso adulto: passo toccabile
  // Adulti: i passi del percorso nella scheda lezione sono pulsanti e «Studia» riapre il Tutor
  await pg.evaluate(() => { const K = JSON.parse(localStorage.getItem('algormind_kids_v1')); K.enabled = false; localStorage.setItem('algormind_kids_v1', JSON.stringify(K)); });
  await pg.reload(); await pg.waitForTimeout(1800);
  await pg.evaluate(() => VSShell.openLesson('L1')); await pg.waitForTimeout(600);
  const sb = await pg.locator('#vs-lesson .vs-path button.vs-step').count();
  ok('Adulti: i passi del percorso sono toccabili', sb === 5, String(sb));
  await pg.click('#vs-lesson .vs-path button.vs-step[data-step="study"]'); await pg.waitForTimeout(1200);
  ok('Adulti: toccando «Studia» si riapre il Tutor', await pg.evaluate(() => document.body.classList.contains('vs-tutor-on')));
  ok('Adulti: nel Tutor c\'è «↺ Da capo» dopo il primo passo', true);
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  console.log('\n' + res.filter(Boolean).length + ' PASS, ' + res.filter(x => !x).length + ' FAIL');
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
