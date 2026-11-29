// v41.0 — barra Tutor fissa: sempre visibile, propone il passo giusto, non copre nulla; navigazione a una riga; un solo primario nella lezione.
// Uso: node tests/e2e-tutorbar.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const seed = (withLessons, level) => () => {};
  async function mk(w, h, { lessons, level = 'adult', due = 3 } = {}) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(({ lessons, level, due }) => {
      localStorage.setItem('vs_level_v1', JSON.stringify({ level })); localStorage.setItem('vs_onboard_v1', '1');
      if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      if (lessons) {
        localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', topic: 'Gli antichi Egizi', subject: 'storia', summary: 'Civiltà del Nilo', sections: [{ title: 'Il Nilo', text: 'Il fiume' }], keyTerms: [{ term: 'Faraone', def: 'Capo' }, { term: 'Piramide', def: 'Tomba' }], quiz: [{ q: 'Chi guidava?', options: ['Faraone', 'Console'], answer: 0 }] }]));
        const now = Date.now(); localStorage.setItem('algormind_cards_v1', JSON.stringify(Array.from({ length: due }, (_, i) => ({ id: 'c' + i, lessonId: 'L1', front: 'f', back: 'b', due: now - 1000 }))));
      }
    }, { lessons, level, due });
    await pg.goto(base); await pg.waitForTimeout(1800); return { ctx, pg, errs };
  }
  const box = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height, vis: cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0 }; }, sel);

  // ---- telefono, con lezione e 3 carte da ripassare
  { const { ctx, pg, errs } = await mk(390, 844, { lessons: true });
    const bar = await box(pg, '#vs-tutorbar'), nav = await box(pg, '#vs-nav'), home = await box(pg, '#vs-home');
    ok('Barra Tutor visibile', !!bar && bar.vis);
    ok('La barra sta subito sopra la navigazione', !!bar && !!nav && Math.abs(bar.bottom - nav.top) <= 1, bar && nav ? bar.bottom + '/' + nav.top : '');
    ok('La Home si ferma sopra la barra (nulla coperto)', !!home && !!bar && home.bottom <= bar.top + 1, home && bar ? home.bottom + '/' + bar.top : '');
    ok('Il Gufo flottante non si vede più', !(await box(pg, '#vs-fab')).vis);
    const txt = await pg.evaluate(() => ({ g: document.querySelector('.vs-tb-go').textContent, n: document.querySelector('.vs-tb-tx b').textContent, tr: (() => { const g = document.querySelector('.vs-tb-go'); return g.scrollWidth > g.clientWidth + 1; })() }));
    ok('Pillola: «Ripassa 3 carte», non troncata', txt.g === 'Ripassa 3 carte' && !txt.tr, JSON.stringify(txt));
    ok('Titolo della barra «Chiedi al Tutor»', txt.n === 'Chiedi al Tutor');
    const tabs = await pg.evaluate(() => [...document.querySelectorAll('#vs-nav .vs-tab')].map(t => { const s = t.querySelector('span'), i = t.querySelector('.vs-ic'); return { d: t.dataset.dest, lines: Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight === 'normal' ? parseFloat(getComputedStyle(s).fontSize) * 1.2 : getComputedStyle(s).lineHeight)), it: Math.round(i.getBoundingClientRect().top), h: s.getBoundingClientRect().height, label: s.textContent }; }));
    ok('Etichette di navigazione su una riga', tabs.every(t => t.lines <= 1), tabs.map(t => t.label + ':' + t.lines).join(' '));
    const others = tabs.filter(t => t.d !== 'home').map(t => t.it);
    ok('Icone della navigazione allineate', Math.max(...others) - Math.min(...others) <= 1, others.join(','));
    ok('Nessun saluto Gufo duplicato in Home', await pg.evaluate(() => !document.querySelector('#vs-home .vs-char-hello')));
    ok('Carte da ripassare non ripetute (c\'è già «Prossimo passo»)', await pg.evaluate(() => !document.querySelector('#vs-home [data-act="due"]')));
    // pillola → ripasso
    await pg.click('.vs-tb-go'); await pg.waitForTimeout(800);
    ok('Toccare la pillola apre il ripasso', await pg.evaluate(() => { const m = document.getElementById('modal-hub'); return !!m && m.classList.contains('open'); }));
    const mb = await box(pg, '.modal-backdrop.open');
    ok('La finestra aperta si ferma sopra la barra', !!mb && !!bar && mb.bottom <= bar.top + 1, mb && bar ? mb.bottom + '/' + bar.top : '');
    await pg.evaluate(() => document.querySelector('#vs-nav [data-dest="home"]').click()); await pg.waitForTimeout(500);
    // scheda lezione
    await pg.evaluate(() => document.querySelector('#vs-home [data-act="continue"]').click()); await pg.waitForTimeout(500);
    const mains = await pg.evaluate(() => [...document.querySelectorAll('#vs-lesson .vs-node--main')].map(n => n.dataset.view));
    ok('Lezione: un solo pulsante evidenziato = passo consigliato (Studia col Tutor: il percorso parte dallo studio)', mains.length === 1 && mains[0] === 'tutor', mains.join(','));
    // apre il Tutor
    await pg.click('.vs-tb-main'); await pg.waitForTimeout(500);
    ok('Toccare la barra apre il Tutor e la barra si nasconde', await pg.evaluate(() => document.getElementById('vs-ai').classList.contains('open') && getComputedStyle(document.getElementById('vs-tutorbar')).display === 'none'));
    await pg.click('[data-ai-act="close"]'); await pg.waitForTimeout(300);
    ok('Chiuso il Tutor la barra torna', (await box(pg, '#vs-tutorbar')).vis);
    ok('Nessun errore JS', errs.length === 0, errs.join('|'));
    await ctx.close(); }

  // ---- telefono, senza lezioni: la barra guida verso la scansione
  { const { ctx, pg, errs } = await mk(390, 844, { lessons: false });
    const g = await pg.evaluate(() => document.querySelector('.vs-tb-go').textContent);
    ok('Senza lezioni la pillola dice «Scansiona»', g === 'Scansiona', g);
    await pg.click('.vs-tb-go'); await pg.waitForTimeout(800);
    ok('…e apre lo scanner', await pg.evaluate(() => { const m = document.getElementById('modal-scan'); return !!m && m.classList.contains('open'); }));
    const mb = await box(pg, '.modal-backdrop.open'), bar = await box(pg, '#vs-tutorbar');
    const tipTxt = await pg.evaluate(() => ({ h: document.querySelector('.vs-tb-tx small').textContent, g: document.querySelector('.vs-tb-go').textContent }));
    ok('Nello scanner la barra parla dello scanner (non «Ripassa»)', /foto|pagina/i.test(tipTxt.h) && tipTxt.g === 'Chiedi aiuto', JSON.stringify(tipTxt));
    ok('Lo scanner non finisce sotto la barra', !!mb && mb.bottom <= bar.top + 1, mb ? mb.bottom + '/' + bar.top : '');
    ok('Nessun errore JS', errs.length === 0, errs.join('|'));
    await ctx.close(); }

  // ---- computer
  { const { ctx, pg, errs } = await mk(1280, 800, { lessons: true });
    const bar = await box(pg, '#vs-tutorbar'), nav = await box(pg, '#vs-nav'), home = await box(pg, '#vs-home');
    ok('Computer: barra in basso accanto alla colonna di navigazione', !!bar && !!nav && bar.left >= nav.right - 1 && Math.abs(bar.bottom - 800) <= 1, JSON.stringify(bar));
    ok('Computer: contenuti sopra la barra', home.bottom <= bar.top + 1);
    ok('Nessun errore JS', errs.length === 0, errs.join('|'));
    await ctx.close(); }

  // ---- Bambini: la barra c'è e non copre l'area dei bambini
  { const { ctx, pg, errs } = await mk(390, 844, { lessons: true, level: 'kid' });
    const bar = await box(pg, '#vs-tutorbar'), kids = await box(pg, '#kids-app');
    ok('Bambini: barra Tutor visibile', !!bar && bar.vis);
    ok('Bambini: l\'area dei bambini si ferma sopra la barra', !!kids && kids.bottom <= bar.top + 1, kids && bar ? kids.bottom + '/' + bar.top : '');
    ok('Bambini: bersaglio comodo (almeno 52 px)', (await box(pg, '.vs-tb-go')).h >= 52);
    ok('Nessun errore JS', errs.length === 0, errs.join('|'));
    await ctx.close(); }

  await b.close(); srv.close();
  if (res.some(x => !x)) { console.log('FAIL e2e-tutorbar'); process.exitCode = 1; }
});
