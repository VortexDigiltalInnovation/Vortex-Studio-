// v41.10 — Home e barra inferiore: Home sulla stessa linea delle altre voci, numero carte sul tab Ripasso, niente doppioni in Home.
// Uso: node tests/e2e-home-barra.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  for (const [name, w, h] of [['telefono', 390, 844], ['stretto', 320, 640]]) {
    const pg = await (await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify(['Cuore', 'Storia', 'Grammatica', 'Poesia', 'Geometria'].map((t, i) => ({ id: 'L' + i, createdAt: i, updatedAt: 10 - i, topic: t, subject: 'scienze', sections: [{ title: 'a', content: 'testo di prova abbastanza lungo.' }], keyTerms: [], quiz: [] }))));
      const now = Date.now(); localStorage.setItem('algormind_cards_v1', JSON.stringify(Array.from({ length: 203 }, (_, i) => ({ id: 'c' + i, lessonId: 'L' + (i % 5), front: 'f', back: 'b', due: now - 1000 })))); });
    await pg.goto(base); await pg.waitForTimeout(1800);
    const tabs = await pg.evaluate(() => [...document.querySelectorAll('#vs-nav .vs-tab')].map(t => { const i = t.querySelector('.vs-ic').getBoundingClientRect(); return { d: t.dataset.dest, top: Math.round(i.top), h: Math.round(i.height) }; }));
    const tops = tabs.map(t => t.top);
    ok(`[${name}] Home sulla stessa linea delle altre voci`, Math.max(...tops) - Math.min(...tops) <= 1, tops.join(','));
    ok(`[${name}] tutte le icone hanno la stessa altezza`, new Set(tabs.map(t => t.h)).size === 1, tabs.map(t => t.h).join(','));
    ok(`[${name}] numero carte sul tab Ripasso`, await pg.evaluate(() => /99\+|\d+/.test((document.querySelector('#vs-nav [data-dest="study"] .vs-badge') || {}).textContent || '')));
    ok(`[${name}] niente scheda «carte da ripassare» in Home`, await pg.evaluate(() => !document.querySelector('#vs-home [data-act="due"]')));
    ok(`[${name}] niente «Vedi tutte», niente cestino né icona libro nelle righe`, await pg.evaluate(() => !document.querySelector('#vs-home [data-act="lib"], #vs-home .vs-del, #vs-home [data-lesson-row] .vs-ic')));
    ok(`[${name}] «Altre lezioni»: massimo 3, tutte apribili`, await pg.evaluate(() => { const r = document.querySelectorAll('#vs-home [data-lesson-row]'); return r.length >= 1 && r.length <= 3 && [...r].every(x => x.dataset.act === 'lesson' || x.querySelector('[data-act="lesson"]')); }));
    const bar = await pg.evaluate(() => { const g = s => document.querySelector(s).getBoundingClientRect(); const b = g('#vs-tutorbar'), n = g('#vs-nav'); return { gap: Math.round(n.top - b.bottom), ov: g('#vs-home .vs-wrap').width }; });
    ok(`[${name}] barra Tutor appoggiata alla navigazione`, Math.abs(bar.gap) <= 1, 'gap=' + bar.gap);
    ok(`[${name}] nessun errore JS`, errs.length === 0, errs.join('|'));
  }
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
