// v41.12 — Studio: controlli sopra il pannello in basso, Elenco visibile davvero, barra Mappa|Elenco|Mappe, scelta mappe.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  for (const vp of [{ width: 360, height: 780 }, { width: 412, height: 915 }]) {
    const tag = '[' + vp.width + '] ';
    const pg = await (await b.newContext({ viewport: vp, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1');
      if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', createdAt: 1, topic: 'Il cuore', subject: 'scienze', keyTerms: ['cuore'], quiz: [], sections: [{ title: 'Cavità', content: 'Il cuore ha quattro cavità.' }, { title: 'Vasi', content: 'Arterie e vene.' }] }]));
      const now = Date.now(); localStorage.setItem('algormind_cards_v1', JSON.stringify(Array.from({ length: 120 }, (_, i) => ({ id: 'c' + i, lessonId: 'L1', front: 'f', back: 'b', due: now - 1000 })))); });
    await pg.goto(base); await pg.waitForTimeout(1500);
    ok(tag + 'Home: la barra Mappa/Elenco non c\'è', await pg.evaluate(() => document.getElementById('vs-mapbar').hidden));
    await pg.click('[data-act="continue"]'); await pg.waitForTimeout(700); await pg.click('#vs-lesson [data-view="map"]'); await pg.waitForTimeout(1500);
    ok(tag + 'Studio: barra Mappa | Elenco | Mappe visibile', await pg.evaluate(() => !document.getElementById('vs-mapbar').hidden));
    const g = await pg.evaluate(() => { const c = document.getElementById('canvas-controls').getBoundingClientRect(), t = document.getElementById('vs-tutorbar').getBoundingClientRect(); return { cb: c.bottom, tt: t.top }; });
    ok(tag + 'Controlli mappa interamente sopra il pannello del Tutor', g.cb <= g.tt + 0.5, JSON.stringify(g));
    await pg.click('[data-mb="outline"]'); await pg.waitForTimeout(500);
    const top = await pg.evaluate(() => { const o = document.getElementById('outline-view'); const r = o.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * .6); return { inside: !!e && o.contains(e), txt: o.innerText.slice(0, 60) }; });
    ok(tag + 'Elenco: si vede davvero (non coperto dalla mappa)', top.inside && /Cuore|cuore|Cavità/.test(top.txt), JSON.stringify(top));
    await pg.click('[data-mb="map"]'); await pg.waitForTimeout(500);
    ok(tag + 'Torna alla mappa', await pg.evaluate(() => !document.getElementById('outline-view').classList.contains('active') && getComputedStyle(document.getElementById('canvas-container')).display !== 'none'));
    await pg.click('[data-mb="lib"]'); await pg.waitForTimeout(400);
    ok(tag + 'Le mie mappe: finestra con almeno una mappa', await pg.evaluate(() => document.getElementById('modal-maps').classList.contains('open') && document.querySelectorAll('#maps-library-2 .map-lib-row').length >= 1));
    await pg.goBack().catch(() => { }); await pg.waitForTimeout(500);
    ok(tag + 'Gesto indietro chiude la finestra mappe', await pg.evaluate(() => !document.getElementById('modal-maps').classList.contains('open')));
    await pg.click('[data-mb="lib"]'); await pg.waitForTimeout(300); await pg.click('#mm-new'); await pg.waitForTimeout(600);
    ok(tag + 'Nuova mappa dalla finestra: titolo «Nuovo Argomento»', await pg.evaluate(() => document.getElementById('map-title').value === 'Nuovo Argomento'));
    await pg.fill('#map-title', 'Seconda mappa'); await pg.waitForTimeout(900);
    await pg.click('[data-mb="lib"]'); await pg.waitForTimeout(400);
    ok(tag + 'Due mappe in elenco', await pg.evaluate(() => document.querySelectorAll('#maps-library-2 .map-lib-row').length >= 2), String(await pg.evaluate(() => document.querySelectorAll('#maps-library-2 .map-lib-row').length)));
    await pg.evaluate(() => { const r = [...document.querySelectorAll('#maps-library-2 .map-lib-row')].find(x => !x.classList.contains('current')); r.querySelector('[data-maplib="open"]').click(); }); await pg.waitForTimeout(600);
    ok(tag + 'Apri un\'altra mappa: finestra chiusa e mappa cambiata', await pg.evaluate(() => !document.getElementById('modal-maps').classList.contains('open') && document.getElementById('map-title').value !== 'Seconda mappa'), await pg.evaluate(() => document.getElementById('map-title').value));
    await pg.click('#vs-nav [data-dest="home"]'); await pg.waitForTimeout(500);
    ok(tag + 'Tornando in Home la barra sparisce', await pg.evaluate(() => document.getElementById('vs-mapbar').hidden));
    ok(tag + 'Nessun errore JS', errs.length === 0, errs.join('|'));
  }
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
