// v41.5 — mappa: si apre dalla lezione, resta dopo una modifica, si salva da sola in «Le mie mappe», si stampa, trascinamento fluido.
// Uso: node tests/e2e-mappa.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
    localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'La fotosintesi', subject: 'scienze', keyTerms: [{ term: 'clorofilla', def: 'x' }],
      sections: [{ title: 'Cos\'è', content: 'La fotosintesi trasforma la luce in energia chimica. Avviene nelle foglie delle piante.' }, { title: 'Ingredienti', content: 'Servono acqua e anidride carbonica. Serve anche la luce del sole.' }], quiz: [] }])); });
  await pg.goto(base); await pg.waitForTimeout(1600);
  // 1) lezione -> Mappa
  await pg.click('[data-act="continue"]'); await pg.waitForTimeout(500);
  await pg.click('#vs-lesson [data-view="map"]'); await pg.waitForTimeout(1000);
  const st = () => pg.evaluate(() => { const c = document.getElementById('canvas-container').getBoundingClientRect(); return { w: c.width, h: c.height, nodes: document.querySelectorAll('.mind-node').length, lesson: document.body.classList.contains('vs-lesson-open'), home: document.body.classList.contains('vs-home-on'), nav: [...document.querySelectorAll('#vs-nav [data-dest]')].filter(e=>e.classList.contains('on')||e.classList.contains('active')||e.getAttribute('aria-current')).map(e=>e.dataset.dest).join(',') }; });
  let s = await st(); ok('Lezione → Mappa: la mappa è visibile (non la home)', s.w > 100 && s.h > 100 && s.nodes >= 4 && !s.lesson && !s.home && s.nav === 'studio', JSON.stringify(s));
  // 2) modifica di una voce: si resta sulla mappa
  await pg.evaluate(() => { const n = document.querySelectorAll('.mind-node')[1]; n.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); }); await pg.waitForTimeout(400);
  const open = await pg.evaluate(() => document.getElementById('modal-edit').classList.contains('open'));
  ok('Doppio tocco apre la modifica', open);
  await pg.fill('#edit-modal-input', 'Che cos\'è davvero'); await pg.click('#btn-save-edit'); await pg.waitForTimeout(600);
  s = await st(); ok('Dopo la modifica si resta sulla mappa (Studio evidenziato)', s.w > 100 && s.nodes >= 4 && !s.home && s.nav === 'studio', JSON.stringify(s));
  ok('Il testo modificato è visibile', await pg.evaluate(() => /davvero/.test(document.getElementById('canvas-container').textContent)));
  // 3) salvataggio in libreria
  await pg.waitForTimeout(900);
  const lib = await pg.evaluate(() => JSON.parse(localStorage.getItem('algormind_maps_v1') || '[]'));
  ok('Mappa salvata in «Le mie mappe» con la modifica', lib.length === 1 && lib[0].lessonId === 'L1' && lib[0].nodes.some(n => /davvero/.test(n.text)), JSON.stringify(lib.map(m=>[m.id,m.lessonId,m.title,m.nodes.length])));
  // 4) riaprendo la lezione si ritrova la mappa corretta, non una nuova
  await pg.evaluate(() => VSCore.open('L1', 'map')); await pg.waitForTimeout(900);
  ok('Riaprendo dalla lezione si riprende la mappa corretta', await pg.evaluate(() => /davvero/.test(document.getElementById('canvas-container').textContent) && JSON.parse(localStorage.getItem('algormind_maps_v1')).length === 1));
  // 5) elenco nel modale
  await pg.evaluate(() => document.getElementById('modal-export').classList.add('open')); await pg.waitForTimeout(400);
  ok('Il modale mostra la mappa salvata con Apri/Stampa/Elimina', await pg.evaluate(() => document.querySelectorAll('#maps-library .map-lib-row').length === 1 && document.querySelectorAll('#maps-library [data-maplib]').length === 3));
  await pg.evaluate(() => document.getElementById('modal-export').classList.remove('open'));
  // 6) stampa
  await pg.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await pg.evaluate(() => document.getElementById('btn-print-map-quick').click()); await pg.waitForTimeout(500);
  const pr = await pg.evaluate(() => ({ n: window.__printed, img: !!document.querySelector('#print-area img[src^="data:image/png"]'), cls: document.body.classList.contains('printing') }));
  ok('Stampa: prepara l\'area di stampa e chiama window.print', pr.n === 1 && pr.img, JSON.stringify(pr));
  // 7) trascinamento: il riquadro segue subito il dito
  await pg.waitForTimeout(1700);
  const vis = await pg.evaluate(() => { const a = [...document.querySelectorAll('.mind-node')]; const i = a.findIndex(n => { const r = n.getBoundingClientRect(); return r.left > 20 && r.right < 370 && r.top > 120 && r.bottom < 700; }); a.forEach((n, k) => n.classList.toggle('t-drag', k === i)); return i; });
  ok('Un riquadro è nell\'area visibile', vis >= 0, 'idx=' + vis);
  const nd = pg.locator('.mind-node.t-drag');
  const box = await nd.boundingBox();
  await pg.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await pg.mouse.down();
  await pg.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40, { steps: 3 }); await pg.waitForTimeout(80);
  const mid = await nd.boundingBox();
  ok('Trascinamento: il riquadro si sposta durante il gesto', Math.abs(mid.x - box.x) > 40, 'dx=' + Math.round(mid.x - box.x));
  await pg.mouse.up(); await pg.waitForTimeout(300);
  const aft = await nd.boundingBox();
  ok('Rilascio: la posizione resta', Math.abs(aft.x - box.x) > 40);
  ok('Nessun errore JS', errs.length === 0, errs.join(' | '));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
