// v41.20 — Bambini: la lezione passo-passo legge ad alta voce (sintesi vocale SIMULATA) e c'è l'interruttore «Voce».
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
  await pg.addInitScript(() => { window.__said = [];
    const ss = { speaking: false, pending: false, cancel() { }, resume() { }, getVoices() { return []; }, addEventListener() { }, speak(u) { window.__said.push(u.text); } };
    Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    // utente esistente: autoRead salvato a false dalle versioni precedenti
    localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Gabriele', stars: 1, enabled: true, onboarded: true, settings: { autoRead: false } })); localStorage.setItem('vs_onboard_v1', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Il cuore', subject: 'scienze', intro: 'Il sangue porta ossigeno al corpo.',
      sections: [{ title: 'Il cuore', content: 'Il cuore è un organo muscolare che pompa il sangue in tutto il corpo.' }], keyTerms: [], quiz: [] }])); });
  await pg.goto(base); await pg.waitForTimeout(1800);
  await pg.evaluate(() => AlgorKids.study('L1')); await pg.waitForTimeout(900);
  ok('Utente esistente: la lezione legge da sola (una volta) e la Home non viene letta', (await pg.evaluate(() => window.__said.filter(t => /^Il cuore/.test(t)).length)) === 1, await pg.evaluate(() => JSON.stringify(window.__said)));
  ok('Pulsante «Voce: sì» presente', /Voce: sì/.test(await pg.locator('#kp-voice').innerText()));
  await pg.click('#kp-voice'); await pg.waitForTimeout(200);
  const n0 = await pg.evaluate(() => window.__said.length);
  await pg.click('#kp-next'); await pg.waitForTimeout(800);
  ok('Con «Voce: no» non legge più da sola', /Voce: no/.test(await pg.locator('#kp-voice').innerText()) && (await pg.evaluate(() => window.__said.length)) === n0);
  await pg.click('#kp-say'); await pg.waitForTimeout(400);
  ok('Il pulsante 🔊 legge comunque quando lo tocchi', (await pg.evaluate(() => window.__said.length)) > n0);
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  console.log('\n' + res.filter(Boolean).length + ' PASS, ' + res.filter(x => !x).length + ' FAIL');
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
