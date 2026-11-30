// v41.17 — Bambini: «Studia col Tutor» apre la lezione passo-passo dei Bambini (non quella degli adulti), con barra a puntini ORIZZONTALE, immagini (Wikipedia SIMULATA) e percorso che avanza.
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
  await c.route(/it\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()), t = u.searchParams.get('titles'), s = u.searchParams.get('gsrsearch'); let pages = [];
    if (t) pages = [PAGES[t] ? { ...PAGES[t] } : { title: t, missing: true }]; else if (s) pages = Object.values(PAGES).filter(p => p.title.toLowerCase().includes(s.toLowerCase().split(' ')[0])).map((p, i) => ({ ...p, index: i + 1 }));
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ query: { pages } }) }); });
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Gabriele', stars: 471, enabled: true, onboarded: true })); localStorage.setItem('vs_onboard_v1', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Il cuore', subject: 'scienze', intro: 'Il sangue porta ossigeno al corpo.',
      sections: [{ title: 'Il cuore', content: 'Il cuore è un organo muscolare che pompa il sangue in tutto il corpo. Si trova nel torace, un po’ a sinistra. Batte circa cento mila volte al giorno.' }, { title: 'I vasi', content: 'Le arterie portano il sangue dal cuore al corpo. Le vene lo riportano indietro. I capillari sono i vasi più piccoli.' }],
      keyTerms: [{ term: 'Cuore', definition: 'Organo muscolare che pompa il sangue' }], quiz: [{ question: 'Che cosa pompa il cuore?', options: ['Il sangue', 'L’aria'], answer: 0, type: 'scelta' }] }])); });
  await pg.goto(base); await pg.waitForTimeout(1800);
  const st = () => pg.evaluate(() => ({ screen: AlgorKids.screen, tutor: document.body.classList.contains('vs-tutor-on'), kid: document.body.classList.contains('kids-on') }));
  ok('Home Bambini: pulsante «Studia col Tutor»', /Studia col Tutor/.test(await pg.locator('#kids-app .k-route-go').innerText()));
  await pg.click('#kids-app .k-route-go'); await pg.waitForTimeout(2500);
  let s = await st();
  ok('Si apre la lezione passo-passo dei Bambini, NON il Tutor degli adulti', s.screen === 'player' && !s.tutor && s.kid, JSON.stringify(s));
  const dots = await pg.evaluate(() => { const d = [...document.querySelectorAll('#kids-app .k-path .k-dot')].map(x => x.getBoundingClientRect()); const ys = d.map(r => Math.round(r.top)), xs = d.map(r => Math.round(r.left)); return { n: d.length, ySpread: Math.max(...ys) - Math.min(...ys), xSpread: Math.max(...xs) - Math.min(...xs), dir: getComputedStyle(document.querySelector('#kids-app .k-path')).flexDirection }; });
  ok('La barra progresso è ORIZZONTALE (a puntini)', dots.n > 3 && dots.dir === 'row' && dots.xSpread > dots.ySpread, JSON.stringify(dots));
  let n = 0; for (let k = 0; k < 8 && !n; k++) { n = await pg.evaluate(() => document.querySelectorAll('#kids-app .am-fig:not(.am-sk) img').length); if (!n) await pg.waitForTimeout(500); }
  ok('Nel lettore Bambini compare l\'immagine dell\'argomento', n === 1, String(n));
  const bar = await pg.evaluate(() => { const r = document.getElementById('vs-tutorbar').getBoundingClientRect(), v = x => { const e = document.querySelector(x); return e ? getComputedStyle(e).display : 'none'; }; return { w: Math.round(r.width), h: Math.round(r.height), pill: v('.vs-tb-go'), text: v('.vs-tb-tx') }; });
  ok('Durante la lettura la barra Tutor si riduce al solo gufo (niente pillola «Ripassa», niente barra larga)', bar.pill === 'none' && bar.text === 'none' && bar.w < 80 && bar.h < 80, JSON.stringify(bar));
  ok('Il gufo resta toccabile (Tutor sempre a disposizione)', await pg.evaluate(() => { const r = document.querySelector('.vs-tb-av').getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && !!x.closest('#vs-tutorbar'); }));
  // avanti fino alla fine
  for (let k = 0; k < 30; k++) {
    if (await pg.evaluate(() => !!document.querySelector('#kids-app [data-go="home"]') && /completata/i.test(document.querySelector('#kids-app h2.k-title') ? document.querySelector('#kids-app h2.k-title').textContent : ''))) break;
    if (await pg.locator('#kp-next:visible').count()) { await pg.click('#kp-next'); }
    else if (await pg.locator('.k-opt:not([disabled])').count()) { const o = await pg.evaluate(() => { const L = AlgorScanner.getLessons()[0]; return L.quiz[0].answer; }); await pg.click('.k-opt[data-o="' + o + '"]'); await pg.waitForTimeout(150); if (await pg.locator('#kq-next:visible').count()) await pg.click('#kq-next'); }
    else if (await pg.locator('#kq-next:visible').count()) await pg.click('#kq-next');
    else if (await pg.locator('[data-skip], #km-done, .k-move-done').count()) await pg.click('[data-skip], #km-done, .k-move-done');
    await pg.waitForTimeout(120);
  }
  const fin = await pg.evaluate(() => ({ done: /completata/i.test((document.querySelector('#kids-app h2.k-title') || {}).textContent || ''), studied: VSCore.studied('L1') }));
  ok('Finita la lezione: il percorso segna «Studia» come fatto', fin.done && fin.studied, JSON.stringify(fin));
  await pg.click('#kids-app [data-go="home"]'); await pg.waitForTimeout(700);
  const steps = await pg.evaluate(() => [...document.querySelectorAll('#kids-app .k-route-steps li')].map(x => x.querySelector('span').textContent + ':' + x.className).join(' | '));
  ok('Home Bambini: Crea e Studia fatti, ora tocca a «Fissa»', /Crea:done \| Studia:done \| Fissa:cur/.test(steps), steps);
  await pg.evaluate(() => { AlgorKids.go('home'); }); await pg.waitForTimeout(300);
  const bar2 = await pg.evaluate(() => ({ w: Math.round(document.getElementById('vs-tutorbar').getBoundingClientRect().width), pill: getComputedStyle(document.querySelector('.vs-tb-go')).display }));
  ok('Fuori dalla lettura (Home) la barra Tutor completa torna', bar2.w > 300 && bar2.pill !== 'none', JSON.stringify(bar2));
  // la barra Tutor e le altre vie aprono lo stesso lettore
  await pg.evaluate(() => { AlgorKids.go('home'); }); await pg.waitForTimeout(300);
  await pg.evaluate(() => { VSTutor.open('L1'); }); await pg.waitForTimeout(600); s = await st();
  ok('Anche VSTutor.open (barra, assistente) ai Bambini apre il lettore dei Bambini', s.screen === 'player' && !s.tutor, JSON.stringify(s));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  console.log('\n' + res.filter(Boolean).length + ' PASS, ' + res.filter(x => !x).length + ' FAIL');
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
