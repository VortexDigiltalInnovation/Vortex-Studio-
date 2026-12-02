// v41.37 — intro «Chi studia oggi?»: prima installazione = scelta Bambino/adulto; con profilo Bambini = scelta con conto alla rovescia sull'ultima modalità; solo adulti = saluto breve.
// Si forza con ?intro=1 (nei test l'intro è altrimenti spenta). Uso: node tests/e2e-intro.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html'; const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const KID = () => { localStorage.setItem('algormind_kids_v1', JSON.stringify({ name: 'Gabriele', enabled: true, onboarded: true, buddy: 'robot', totalStars: 90 })); };
  const ADULT = () => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: 'adult' })); localStorage.setItem('vs_onboard_v1', '1'); };
  async function open(seed, url) { const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    if (seed) await pg.addInitScript(`(${seed.toString()})()`); await pg.goto(base + (url === undefined ? '?intro=1' : url)); await pg.waitForTimeout(900); return { c, pg, errs }; }
  const st = pg => pg.evaluate(() => ({ intro: !!document.getElementById('vs-intro'), tiles: document.querySelectorAll('.vsi-tile').length, kids: document.body.classList.contains('kids-on'), lvl: window.VSLevel && VSLevel.get() }));

  // 1) prima installazione: scelta, nessun conto alla rovescia; «adulto» → app adulti
  let t = await open(null); let s = await st(t.pg);
  ok('Prima installazione: compare la scelta con due tessere', s.intro && s.tiles === 2);
  ok('Prima installazione: nessun conto alla rovescia (si aspetta il tocco)', (await t.pg.locator('.vsi-last').count()) === 0);
  await t.pg.waitForTimeout(5500); ok('Prima installazione: senza tocco l\'intro resta', (await st(t.pg)).intro);
  await t.pg.click('.vsi-tile[data-lv="adult"]'); await t.pg.waitForTimeout(900); s = await st(t.pg);
  ok('«Sono un adulto» → modalità adulti e intro chiusa', !s.intro && !s.kids && s.lvl === 'adult', JSON.stringify(s));
  await t.pg.reload(); await t.pg.waitForTimeout(700); ok('Nella stessa sessione l\'intro non ricompare', !(await st(t.pg)).intro);
  ok('Nessun errore JS', t.errs.length === 0, t.errs.join('|')); await t.c.close();

  // 2) prima installazione → «bambino»
  t = await open(null); await t.pg.click('.vsi-tile[data-lv="kid"]'); await t.pg.waitForTimeout(900); s = await st(t.pg);
  ok('«Sono un bambino» → modalità Bambini', !s.intro && s.kids && s.lvl === 'kid', JSON.stringify(s)); await t.c.close();

  // 3) profilo Bambini: nome, selezione dell'ultima modalità e continuazione automatica
  t = await open(KID); s = await st(t.pg);
  ok('Profilo Bambini: due tessere, quella del bambino evidenziata con il nome', s.tiles === 2 && /Sono Gabriele/.test(await t.pg.locator('.vsi-last').innerText()));
  ok('Profilo Bambini: mostra il conto alla rovescia', /tra \d s/.test(await t.pg.locator('#vsi-hint').innerText()));
  await t.pg.waitForTimeout(5300); s = await st(t.pg);
  ok('Senza tocco si continua come l\'ultima volta (Bambini)', !s.intro && s.kids && s.lvl === 'kid', JSON.stringify(s)); await t.c.close();

  // 4) profilo Bambini, ma tocco «adulto» → cambia modalità subito
  t = await open(KID); await t.pg.click('.vsi-tile[data-lv="adult"]'); await t.pg.waitForTimeout(900); s = await st(t.pg);
  ok('Tocco su «adulto» con profilo Bambini → adulti subito', !s.intro && !s.kids && s.lvl === 'adult', JSON.stringify(s));
  await t.c.close();

  // 5) solo adulti: saluto breve, senza scelta
  t = await open(ADULT); s = await st(t.pg); ok('Solo adulti: saluto senza tessere', s.intro && s.tiles === 0);
  await t.pg.waitForTimeout(1800); s = await st(t.pg); ok('Solo adulti: il saluto sparisce da solo', !s.intro && s.lvl === 'adult'); await t.c.close();

  // 6) nei test automatici (senza ?intro=1) l'intro è spenta
  t = await open(KID, ''); ok('Senza ?intro=1 (test automatici) l\'intro non compare', !(await st(t.pg)).intro); await t.c.close();
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
