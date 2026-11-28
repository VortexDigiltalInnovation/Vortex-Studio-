// v41.2 — pannello del Tutor: niente consigli accumulati/duplicati, bolle compatte, intestazione su una riga.
// Uso: node tests/e2e-tutor-pannello.js <cartella-app> [cartella-screenshot]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..'), shots = process.argv[3];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => {
    localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1');
    if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', topic: 'Il corpo umano e l\'apparato circolatorio', subject: 'scienze', summary: 's', sections: [{ title: 'a', text: 'b' }], keyTerms: [], quiz: [{ q: 'x', options: ['a', 'b'], answer: 0 }] }]));
    localStorage.setItem('algormind_cards_v1', JSON.stringify(Array.from({ length: 191 }, (_, i) => ({ id: 'c' + i, lessonId: 'L1', front: 'f', back: 'b', due: Date.now() - 1000 }))));
  });
  await pg.goto(base); await pg.waitForTimeout(1800);
  const msgs = () => pg.evaluate(() => [...document.querySelectorAll('#vs-ai .vs-ai-msg')].map(m => m.textContent.trim()));
  const openP = async () => { await pg.click('.vs-tb-main'); await pg.waitForTimeout(300); };
  const closeP = async () => { await pg.click('[data-ai-act="close"]'); await pg.waitForTimeout(200); };
  await openP();
  // «Cosa studio oggi?» più volte: un solo consiglio
  for (let i = 0; i < 3; i++) { await pg.click('.vs-ai-chips [data-ai-act="today"]'); await pg.waitForTimeout(150); }
  let m = await msgs();
  ok('Più «Cosa studio oggi?» → un solo consiglio, non tre', m.filter(x => /ripassare 191/.test(x)).length === 1, JSON.stringify(m));
  // cambia il numero di carte, riapre: nessun consiglio vecchio
  await closeP();
  await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('algormind_cards_v1')); c.push({ id: 'cx', lessonId: 'L1', front: 'f', back: 'b', due: Date.now() - 1 }); localStorage.setItem('algormind_cards_v1', JSON.stringify(c)); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await openP(); m = await msgs();
  ok('Riaperto: niente consigli vecchi («191 carte» sparito)', !m.some(x => /ripassare \d+ carte/.test(x)), JSON.stringify(m));
  ok('Riaperto: un solo saluto', m.length === 1, String(m.length));
  await closeP(); await openP(); await closeP(); await openP(); m = await msgs();
  ok('Aperto e chiuso 3 volte: sempre un solo saluto', m.length === 1, String(m.length));
  // layout
  const g = await pg.evaluate(() => { const msg = document.querySelector('#vs-ai .vs-ai-msg'), p = msg.querySelector('p'), sm = document.querySelector('.vs-ai-head small'), b = document.querySelector('#vs-ai .vs-ai-body');
    return { pad: msg.getBoundingClientRect().height - p.getBoundingClientRect().height, wrap: sm.scrollWidth > sm.clientWidth + 1 ? 'ellipsis' : 'ok', headH: document.querySelector('.vs-ai-head').getBoundingClientRect().height, emoji: /[✕\u{1F3A4}]/u.test(document.getElementById('vs-ai').textContent) }; });
  ok('Bolla compatta (spazio vuoto sopra+sotto ≤ 30 px)', g.pad <= 30, g.pad + ' px');
  ok('Intestazione su una riga (≤ 76 px)', g.headH <= 76, g.headH + ' px');
  ok('Chiudi e microfono senza emoji', !g.emoji);
  if (shots) await pg.screenshot({ path: path.join(shots, 'ai-pannello.png') });
  // spiega: nessun messaggio extra, il pannello si chiude
  await pg.click('.vs-ai-chips [data-ai-act="explain"]'); await pg.waitForTimeout(500);
  ok('«Spiegami» chiude il pannello senza lasciare «Apro la lezione…»', await pg.evaluate(() => { const raw = Object.keys(localStorage).map(k => localStorage.getItem(k)).join(''); return !document.getElementById('vs-ai').classList.contains('open') && !/Apro la lezione/.test(raw); }));
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); if (res.some(x => !x)) { console.log('FAIL e2e-tutor-pannello'); process.exitCode = 1; }
});
