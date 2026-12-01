// v41.30 — Invito (non blocco) ad accedere: Home adulti, chiudibile 7 giorni; mai nei Bambini; link nell'onboarding. Uso: node tests/e2e-invito-accesso.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  async function page(seed) {
    const pg = await (await b.newContext({ viewport: { width: 420, height: 860 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.addInitScript(seed => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); Object.keys(seed).forEach(k => localStorage.setItem(k, seed[k])); }, seed);
    await pg.goto(base); await pg.waitForTimeout(1400); return pg;
  }
  const adult = { vs_level_v1: JSON.stringify({ level: 'adult' }), vs_onboard_v1: '1', algormind_kids_v1: JSON.stringify({ enabled: false }) };
  let pg = await page(adult);
  ok('adulto non collegato: invito in Home', await pg.locator('[data-sync-nudge]').count() === 1);
  ok('non è un blocco: la barra resta cliccabile', await pg.locator('#vs-home').isVisible());
  await pg.click('[data-act="sync-open"]'); await pg.waitForTimeout(400);
  ok('«Accedi o crea» apre la scheda di sincronizzazione', await pg.locator('#vs-sync-ui').count() > 0 && await pg.locator('#vsy-name').count() > 0);
  await pg.evaluate(() => { const c = document.querySelector('#vs-sync-ui [data-a="close"]'); if (c) c.click(); }); await pg.waitForTimeout(200);
  await pg.evaluate(() => { document.querySelectorAll('#vs-sync-ui').forEach(e => e.remove()); });
  await pg.click('[data-act="sync-later"]'); await pg.waitForTimeout(300);
  ok('✕ nasconde l’invito', await pg.locator('[data-sync-nudge]').count() === 0);
  await pg.reload(); await pg.waitForTimeout(1200);
  ok('resta nascosto dopo il ricaricamento (7 giorni)', await pg.locator('[data-sync-nudge]').count() === 0);
  await pg.evaluate(() => localStorage.setItem('vs_sync_nudge_v1', String(Date.now() - 1000))); await pg.reload(); await pg.waitForTimeout(1200);
  ok('scaduti i 7 giorni, torna', await pg.locator('[data-sync-nudge]').count() === 1);
  ok('nessun errore JS', pg.errs.length === 0, pg.errs.join('|'));
  // bambini: mai
  let k = await page({ vs_onboard_v1: '1', algormind_kids_v1: JSON.stringify({ name: 'Gabriele', stars: 1, enabled: true, onboarded: true }) });
  const kOn = await k.evaluate(() => document.body.classList.contains('kids-on'));
  ok('modalità Bambini: nessun invito visibile', kOn && !(await k.locator('[data-sync-nudge]').isVisible().catch(() => false)), 'kids-on=' + kOn);
  // collegato: nessun invito
  let c = await page({ ...adult, vs_sync_v1: JSON.stringify({ url: 'http://x', token: 't', code: 'abc', linked: true }) });
  const conn = await c.evaluate(() => !!(window.VSSync && VSSync.config()));
  ok('già collegato: nessun invito', conn && await c.locator('[data-sync-nudge]').count() === 0, 'collegato=' + conn);
  // onboarding
  let o = await page({ vs_level_v1: JSON.stringify({ level: 'adult' }), algormind_kids_v1: JSON.stringify({ enabled: false }) });
  ok('onboarding: link «Ho già un profilo»', await o.locator('[data-ob="signin"]').count() === 1);
  await o.click('[data-ob="signin"]'); await o.waitForTimeout(800);
  ok('il link chiude l’onboarding e apre l’accesso', await o.locator('#vsy-name').count() > 0 && await o.evaluate(() => !document.getElementById('vs-onboard').classList.contains('open')));
  ok('nessun errore JS (onboarding)', o.errs.length === 0, o.errs.join('|'));
  await b.close(); srv.close();
  const f = res.filter(x => !x).length; console.log(f ? 'FALLITI ' + f : 'TUTTI OK ' + res.length); process.exit(f ? 1 : 0);
});
