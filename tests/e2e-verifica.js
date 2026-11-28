// v41.1 — «Verifica l'argomento» nella scheda lezione: quiz + riassunto a mano + mappa a mano, con stato, voti, consiglio e aggiornamento in tempo reale.
// Uso: node tests/e2e-verifica.js <cartella-app> [cartella-screenshot]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..'), shots = process.argv[3];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const LESSON = { id: 'L1', topic: 'Gli antichi Egizi', subject: 'storia', summary: 'Civiltà del Nilo', sections: [{ title: 'Il Nilo', text: 'Il fiume' }], keyTerms: [{ term: 'Faraone', def: 'Capo' }], quiz: [{ q: 'Chi guidava?', options: ['Faraone', 'Console'], answer: 0 }] };
  async function open(state, w = 390, h = 844) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(({ LESSON, state }) => {
      localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1');
      if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify([LESSON]));
      localStorage.setItem('algormind_cards_v1', JSON.stringify([{ id: 'c1', lessonId: 'L1', front: 'f', back: 'b', due: Date.now() + 1e10 }]));
      if (state.quiz != null) localStorage.setItem('vs_core_v1', JSON.stringify({ quiz: { L1: { best: state.quiz } } }));
      localStorage.setItem('algormind_handwork_v1', JSON.stringify((state.hand || []).map((h, i) => ({ id: 'h' + i, lessonId: 'L1', topic: 'Gli antichi Egizi', kind: h[0], voto: h[1], stelle: 3, at: Date.now() }))));
    }, { LESSON, state });
    await pg.goto(base); await pg.waitForTimeout(1800);
    await pg.evaluate(() => document.querySelector('#vs-home [data-act="continue"]').click()); await pg.waitForTimeout(600);
    return { ctx, pg, errs };
  }
  const info = pg => pg.evaluate(() => {
    const v = document.querySelector('#vs-lesson .vs-verify'); if (!v) return null;
    const rows = [...v.querySelectorAll('.vs-node')].map(n => ({ view: n.dataset.view, done: n.classList.contains('vs-node--done'), weak: n.classList.contains('vs-node--weak'), main: n.classList.contains('vs-node--main'), sub: n.querySelector('small').textContent }));
    return { verdict: v.dataset.verdict, chip: v.querySelector('.vs-vchip').textContent, sum: v.querySelector('.vs-vsum').textContent, segs: [...v.querySelectorAll('.vs-vbar span')].map(s => s.className || 'vuoto'), rows, mains: document.querySelectorAll('#vs-lesson .vs-node--main').length, panel: (document.querySelector('#vs-lesson .vs-panel') || {}).textContent || '' };
  });
  const snap = async (pg, n) => { if (shots) { await pg.evaluate(() => { const l = document.getElementById('vs-lesson'); l.scrollTop = 99999; }); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(shots, n + '.png') }); } };

  // 1) nessuna prova
  { const { ctx, pg, errs } = await open({}); const i = await info(pg);
    ok('Blocco «Verifica l\'argomento» presente, 3 prove', !!i && i.rows.length === 3 && i.rows.map(r => r.view).join() === 'quiz,hand-summary,hand-map', i && i.rows.map(r => r.view).join());
    ok('Nessuna prova: «Da verificare», barra vuota', i.verdict === 'none' && i.chip === 'Da verificare' && i.segs.every(s => s === 'vuoto'), i.chip);
    ok('Un solo pulsante evidenziato', i.mains === 1);
    await snap(pg, 'v1-nessuna'); ok('Nessun errore JS', errs.length === 0, errs.join('|')); await ctx.close(); }

  // 2) quiz 90 + riassunto 8 → in corso, consiglia la mappa
  { const { ctx, pg, errs } = await open({ quiz: 90, hand: [['summary', 8]] }); const i = await info(pg);
    ok('Due prove su tre: «In corso», 2 di 3, media 85%', i.verdict === 'progress' && i.chip === 'In corso' && /2 di 3 fatte · media 85%/.test(i.sum), i.sum);
    ok('Le prove fatte sono segnate (spunta), la mappa no', i.rows[0].done && i.rows[1].done && !i.rows[2].done && i.segs.join() === 'ok,ok,vuoto');
    ok('Il passo consigliato (evidenziato) è la mappa a mano', i.rows[2].main && i.mains === 1);
    ok('Voto mostrato sul riassunto', /Voto 8\/10/.test(i.rows[1].sub), i.rows[1].sub);
    await snap(pg, 'v2-in-corso');
    // aggiornamento in tempo reale: il Tutor valuta la mappa → verificato, senza ricaricare
    await pg.evaluate(() => { const a = JSON.parse(localStorage.getItem('algormind_handwork_v1')); a.unshift({ id: 'h9', lessonId: 'L1', topic: 'Gli antichi Egizi', kind: 'map', voto: 8.5, stelle: 4, at: Date.now() }); localStorage.setItem('algormind_handwork_v1', JSON.stringify(a)); window.dispatchEvent(new CustomEvent('am:handwork', { detail: a[0] })); });
    await pg.waitForTimeout(500);
    const j = await info(pg);
    ok('Valutata la mappa: la scheda si aggiorna da sola a «Verificato ✓»', j.verdict === 'verified' && /Verificato/.test(j.chip) && j.segs.join() === 'ok,ok,ok', j.chip);
    ok('Il consiglio dice «Argomento verificato»', /Argomento verificato/.test(j.panel), j.panel.slice(0, 80));
    const bubble = await pg.evaluate(() => (document.getElementById('vs-buddy') || {}).textContent || '');
    ok('Il Tutor commenta l\'esito della verifica', /verificato/i.test(bubble), bubble.slice(0, 90));
    await snap(pg, 'v3-verificato');
    await pg.click('#vs-nav [data-dest="home"]'); await pg.waitForTimeout(500);
    ok('Home: «Argomento verificato ✓» nella riga della lezione', await pg.evaluate(() => /Argomento verificato ✓/.test(document.getElementById('vs-home').textContent)));
    ok('Nessun errore JS', errs.length === 0, errs.join('|')); await ctx.close(); }

  // 3) riassunto con voto basso → da rinforzare, consiglia di rifarlo
  { const { ctx, pg, errs } = await open({ quiz: 95, hand: [['summary', 4], ['map', 9]] }); const i = await info(pg);
    ok('Riassunto debole: «Da rinforzare»', i.verdict === 'reinforce' && i.chip === 'Da rinforzare', i.chip);
    ok('La riga debole è segnalata e il passo consigliato è rifarla', i.rows[1].weak && i.rows[1].main && /Voto 4\/10/.test(i.rows[1].sub));
    ok('Il pannello dice «Rifai il riassunto a mano»', /Rifai il riassunto a mano/.test(i.panel), i.panel.slice(0, 90));
    const bar = await pg.evaluate(() => document.querySelector('.vs-tb-go').textContent);
    ok('La barra Tutor propone lo stesso passo', /Rifai il riassunto/.test(bar), bar);
    await snap(pg, 'v4-da-rinforzare'); ok('Nessun errore JS', errs.length === 0, errs.join('|')); await ctx.close(); }

  // 4) computer
  { const { ctx, pg, errs } = await open({ quiz: 70, hand: [['summary', 7]] }, 1280, 800); const i = await info(pg);
    ok('Computer: blocco presente e un solo evidenziato', !!i && i.mains === 1);
    await snap(pg, 'v5-computer'); ok('Nessun errore JS', errs.length === 0, errs.join('|')); await ctx.close(); }

  await b.close(); srv.close();
  if (res.some(x => !x)) { console.log('FAIL e2e-verifica'); process.exitCode = 1; }
});
