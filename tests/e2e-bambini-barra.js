// v41.15 — Bambini: la barra Tutor non si sovrappone alla pillola (telefono stretto), ordine Ripasso → Missioni → Home…, niente lucchetto in barra
// (l'«Area adulti» sta in Tutto e funziona ancora). Uso: node tests/e2e-bambini-barra.js <cartella-app>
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
  for (const w of [320, 360, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 808 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => {
      if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Leo', stars: 40, enabled: true, onboarded: true }));
      localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'kid' })); localStorage.setItem('vs_onboard_v1', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L1', topic: 'I Greci - Le guerre persiane', subject: 'storia', summary: 'x', sections: [{ title: 'a', text: 'b' }], keyTerms: [{ term: 'Maratona', def: 'Battaglia' }], quiz: [] }]));
      const now = Date.now(); localStorage.setItem('algormind_cards_v1', JSON.stringify(Array.from({ length: 214 }, (_, i) => ({ id: 'c' + i, lessonId: 'L1', front: 'f', back: 'b', due: now - 1000 }))));
    });
    await pg.goto(base); await pg.waitForTimeout(1800);
    await pg.evaluate(() => VSShell.go('home')); await pg.waitForTimeout(400);
    const m = await pg.evaluate(() => {
      const t = document.querySelector('.vs-tb-tx'), g = document.querySelector('.vs-tb-go'), n = document.querySelector('.vs-tb-tx b');
      const tr = t.getBoundingClientRect(), gr = g.getBoundingClientRect(), nr = n.getBoundingClientRect();
      return { kid: document.body.classList.contains('vs-kid'), title: n.textContent, go: g.textContent, goClipped: g.scrollWidth > g.clientWidth + 1, textRight: Math.round(Math.min(tr.right, nr.right)), goLeft: Math.round(gr.left), goRight: Math.round(gr.right), vw: innerWidth,
        tabs: [...document.querySelectorAll('#vs-nav .vs-tab')].map(x => x.dataset.dest), lock: !!document.querySelector('#vs-lock, .vs-lock') };
    });
    ok(w + 'px · modalità Bambini attiva', m.kid, JSON.stringify(m));
    ok(w + 'px · il titolo della barra non finisce sotto la pillola', m.textRight <= m.goLeft, m.textRight + ' <= ' + m.goLeft);
    ok(w + 'px · la pillola sta nello schermo e dice «Ripassa 214 carte»', m.goRight <= m.vw && m.go === 'Ripassa 214 carte' && !m.goClipped, m.go + ' right=' + m.goRight);
    ok(w + 'px · ordine: Ripasso, Missioni, Home, Negozio, Tutto', m.tabs.join() === 'kid-review,kid-missions,home,kid-shop,all', m.tabs.join());
    ok(w + 'px · nessun lucchetto nella barra', !m.lock);
    if (w === 360) {
      await pg.evaluate(() => VSShell.go('all')); await pg.waitForTimeout(400);
      const t = await pg.evaluate(() => { const e = document.querySelector('#vs-all [data-cap="vs-adult"]'); return e ? e.innerText.replace(/\n/g, ' / ') : null; });
      ok('Tutto (Bambini) contiene «Area adulti»', !!t, t);
      await pg.click('#vs-all [data-cap="vs-adult"]'); await pg.waitForTimeout(700);
      const lv = await pg.evaluate(() => ({ lvl: VSLevel.get(), kids: document.body.classList.contains('kids-on') }));
      ok('Toccandola si passa alla versione adulti (PIN adulto resta disattivato)', lv.lvl === 'adult' && !lv.kids, JSON.stringify(lv));
      await pg.evaluate(() => VSShell.go('all')); await pg.waitForTimeout(300);
      ok('Da adulti «Area adulti» non compare', await pg.evaluate(() => !document.querySelector('#vs-all [data-cap="vs-adult"]')));
    }
    ok(w + 'px · nessun errore JS', errs.length === 0, errs.join('|'));
    if (w === 360) { try { await pg.screenshot({ path: path.join(process.env.TMPDIR || '/tmp', 'kidbar-360.png') }); } catch (e) { } }
    await ctx.close();
  }
  await b.close(); srv.close();
  const f = res.filter(x => !x).length; console.log('\n' + res.filter(Boolean).length + ' PASS, ' + f + ' FAIL'); process.exit(f ? 1 : 0);
});
