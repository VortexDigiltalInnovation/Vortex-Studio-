// v41.16 — Home Bambini = percorso Crea → Studia → Fissa → Verifica → Ripasso (creazione per prima, icone dei bambini);
// la barra in basso dei Bambini non porta più alla Home adulti e il pulsante «Bambini» funziona sempre.
// Uso: node tests/e2e-bambini-home.js <cartella-app>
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
  async function mk(lessons) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 808 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(lessons => {
      if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Leo', stars: 40, enabled: true, onboarded: true })); localStorage.setItem('vs_onboard_v1', '1');
      if (lessons) localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', topic: 'I Greci - Le guerre persiane', subject: 'storia', summary: 'x', sections: [{ title: 'Le guerre', text: 'Maratona' }], keyTerms: [{ term: 'Maratona', def: 'Battaglia' }], quiz: [{ q: 'Dove?', options: ['Maratona', 'Roma'], answer: 0 }] }]));
    }, lessons);
    await pg.goto(base); await pg.waitForTimeout(1800); return { ctx, pg, errs };
  }
  const state = pg => pg.evaluate(() => ({ kid: document.body.classList.contains('kids-on'), adultHome: getComputedStyle(document.getElementById('vs-home')).display !== 'none', screen: AlgorKids.screen, all: document.body.classList.contains('vs-all-on'), tutor: document.body.classList.contains('vs-tutor-on') }));

  // ---- senza lezioni: si parte dalla creazione
  { const { ctx, pg, errs } = await mk(false);
    const t = await pg.evaluate(() => { const c = document.querySelector('#kids-app .k-route'); const first = document.querySelector('#kids-app .k-wrap > *'); return c ? { first: first === c, title: c.querySelector('h3').textContent, steps: [...c.querySelectorAll('.k-route-steps li')].map(x => x.textContent.trim() + ':' + x.className).join(' | '), btn: c.querySelector('.k-route-go').textContent.trim() } : null; });
    ok('Senza lezioni: il percorso è la PRIMA scheda della Home Bambini', !!t && t.first, JSON.stringify(t));
    ok('Senza lezioni: «Prima crea la lezione» con il passo Crea attivo', !!t && /Prima crea la lezione/.test(t.title) && /Crea:cur/.test(t.steps) && /Ripasso:todo/.test(t.steps));
    ok('Senza lezioni: pulsante «Crea la tua prima lezione»', !!t && /Crea la tua prima lezione/.test(t.btn));
    await pg.click('#kids-app .k-route-go'); await pg.waitForTimeout(900);
    ok('Il pulsante apre la scansione', await pg.evaluate(() => !!document.querySelector('#modal-scan.open, #modal-scan.show, #modal-scan[style*="flex"], .k-scan, #kids-app [data-scan]') || [...document.querySelectorAll('[id^="modal-"]')].some(m => m.classList.contains('open'))));
    ok('Nessun errore JS', errs.length === 0, errs.join('|')); await ctx.close(); }

  // ---- con una lezione: Crea ✓, Studia attivo, il pulsante parte col Tutor
  { const { ctx, pg, errs } = await mk(true);
    const t = await pg.evaluate(() => { const c = document.querySelector('#kids-app .k-route'); return c ? { steps: [...c.querySelectorAll('.k-route-steps li')].map(x => x.querySelector('span').textContent + ':' + x.className).join(' | '), icons: [...c.querySelectorAll('.k-route-steps li i')].map(x => x.textContent).join(''), btn: c.querySelector('.k-route-go').textContent.trim(), more: !!c.querySelector('.k-route-new') } : null; });
    ok('Con lezione: Crea fatto, Studia in corso', !!t && /Crea:done \| Studia:cur \| Fissa:todo \| Verifica:todo \| Ripasso:todo/.test(t.steps), t && t.steps);
    ok('Con lezione: icone dei bambini (✅ 🦉 ✍️ 🎯 🃏)', !!t && t.icons === '✅🦉✍️🎯🃏', t && t.icons);
    ok('Con lezione: pulsante «Studia col Tutor» + «Crea un\'altra lezione»', !!t && /Studia col Tutor/.test(t.btn) && t.more);
    await pg.click('#kids-app .k-route-go'); await pg.waitForTimeout(1200);
    let s = await state(pg);
    ok('Studia col Tutor: si apre la lezione passo-passo dei Bambini (non il Tutor adulti)', s.screen === 'player' && !s.tutor && s.kid, JSON.stringify(s));
    ok('Il lettore dei Bambini è visibile', await pg.evaluate(() => { const e = document.querySelector('#kids-app .k-learn'); const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + 20); return !!x && !!x.closest('#kids-app'); }));
    await pg.evaluate(() => VSShell.go('home')); await pg.waitForTimeout(500); s = await state(pg);
    ok('Home dalla barra: torna alla Home Bambini (mai la Home adulti)', s.kid && !s.adultHome && s.screen === 'home' && !s.tutor, JSON.stringify(s));
    // barra: ogni voce mostra la schermata Bambini e nessuna Home adulti
    let bad = [];
    for (const d of ['kid-missions', 'kid-review', 'kid-shop', 'home', 'kid-missions']) { await pg.click('#vs-nav [data-dest="' + d + '"]'); await pg.waitForTimeout(350); const x = await state(pg); const want = d === 'home' ? 'home' : d.slice(4); if (x.adultHome || x.screen !== want || !x.kid) bad.push(d + ':' + JSON.stringify(x)); }
    ok('Barra Bambini: Missioni, Ripasso, Negozio, Home mostrano sempre la schermata dei Bambini', bad.length === 0, bad.join(' ; '));
    // Tutto → Area adulti → adulti → Bambini → di nuovo Bambini, ripetuto
    let cyc = [];
    for (let i = 0; i < 2; i++) {
      await pg.click('#vs-nav [data-dest="all"]'); await pg.waitForTimeout(350);
      await pg.click('#vs-all [data-cap="vs-adult"]'); await pg.waitForTimeout(700);
      const a = await pg.evaluate(() => ({ lvl: VSLevel.get(), home: getComputedStyle(document.getElementById('vs-home')).display !== 'none', btn: !!document.querySelector('#vs-home [data-act="kids"]') }));
      if (!(a.lvl === 'adult' && a.home && a.btn)) cyc.push('adulti' + i + JSON.stringify(a));
      await pg.click('#vs-home [data-act="kids"]'); await pg.waitForTimeout(800);
      const k = await state(pg); if (!(k.kid && !k.adultHome && k.screen === 'home')) cyc.push('bambini' + i + JSON.stringify(k));
    }
    ok('Area adulti ⇄ Bambini funziona più volte di fila', cyc.length === 0, cyc.join(' ; '));
    // chiusa una finestra dai Bambini non compare la Home adulti
    await pg.click('#vs-nav [data-dest="kid-missions"]'); await pg.waitForTimeout(300);
    await pg.evaluate(() => { const m = document.getElementById('modal-lib'); m && m.classList.add('open'); }); await pg.waitForTimeout(250);
    await pg.evaluate(() => { const m = document.getElementById('modal-lib'); m && m.classList.remove('open'); }); await pg.waitForTimeout(500);
    s = await state(pg);
    ok('Chiusa una finestra dai Bambini: resta nella schermata dei Bambini', s.kid && !s.adultHome && s.screen === 'missions', JSON.stringify(s));
    ok('Nessun errore JS', errs.length === 0, errs.join('|')); await ctx.close(); }

  await b.close(); srv.close();
  const f = res.filter(x => !x).length; console.log('\n' + res.filter(Boolean).length + ' PASS, ' + f + ' FAIL'); process.exit(f ? 1 : 0);
});
