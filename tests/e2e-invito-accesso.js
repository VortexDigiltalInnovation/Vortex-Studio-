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
  // v41.30b: guida richiamabile + invito in alto
  let g = await page({ ...adult, algormind_lessons_v1: JSON.stringify([{ id: 'L1', createdAt: 1, updatedAt: 5, topic: 'Gli Egizi', subject: 'storia', sections: [], keyTerms: [], quiz: [] }]) });
  const nt = await g.locator('[data-sync-nudge]').boundingBox();
  ok('con lezioni, l’invito è in alto (visibile senza scorrere)', !!nt && nt.y < 260, 'y=' + (nt && nt.y));
  ok('pulsante «Guida» in Home (anche a onboarding finito)', await g.locator('[data-act="guide"]').count() === 1 && !(await g.evaluate(() => document.getElementById('vs-onboard').classList.contains('open'))));
  await g.click('[data-act="guide"]'); await g.waitForTimeout(300);
  ok('la guida si apre dal pulsante', await g.evaluate(() => document.getElementById('vs-onboard').classList.contains('open')));
  let guard = 0; while (!(await g.locator('.vs-ob-card h2').innerText()).includes('Ritrova') && guard++ < 8) { await g.click('[data-ob="next"]'); await g.waitForTimeout(150); }
  ok('c’è il passo «Ritrova le lezioni ovunque» con «Non sei collegato»', (await g.locator('.vs-ob-card').innerText()).includes('Non sei collegato'));
  await g.click('.vs-ob-card [data-ob="signin"]'); await g.waitForTimeout(800);
  ok('dal passo si apre l’accesso', await g.locator('#vsy-name').count() > 0);
  let g2 = await page({ ...adult, vs_sync_v1: JSON.stringify({ url: 'http://x', token: 't', code: 'abc', linked: true, profile: 'Famiglia' }) });
  await g2.click('[data-act="guide"]'); guard = 0; while (!(await g2.locator('.vs-ob-card h2').innerText()).includes('Ritrova') && guard++ < 8) { await g2.click('[data-ob="next"]'); await g2.waitForTimeout(150); }
  ok('collegato: la guida dice «Sei collegato come «Famiglia»»', (await g2.locator('.vs-ob-card').innerText()).includes('Sei collegato come «Famiglia»'));
  ok('nessun errore JS (guida)', g.errs.length === 0 && g2.errs.length === 0, g.errs.concat(g2.errs).join('|'));
  // 41.32: gesto «indietro» chiude la guida; il compagno Gatto ha la sua frase
  let h = await page({ ...adult }); await h.click('[data-act="guide"]'); await h.waitForTimeout(400);
  await h.evaluate(() => history.back()); await h.waitForTimeout(600);
  ok('gesto indietro: la guida si chiude (e l’app resta aperta)', await h.evaluate(() => !document.getElementById('vs-onboard').classList.contains('open')) && await h.locator('#vs-home').isVisible());
  await k.evaluate(() => AlgorKids.go('buddy')); await k.waitForTimeout(400);
  const bl = await k.locator('#k-buddy-line').innerText().catch(() => '');
  ok('compagno: frase visibile sotto la galleria', bl.length > 10, bl);
  await k.evaluate(() => { const g = document.querySelector('[data-b="gatto"]'); g && g.click(); }); await k.waitForTimeout(400);
  ok('scelto il Gatto: frase del gatto', /Miao/.test(await k.locator('#k-buddy-line').innerText().catch(() => '')));
  await b.close(); srv.close();
  const f = res.filter(x => !x).length; console.log(f ? 'FALLITI ' + f : 'TUTTI OK ' + res.length); process.exit(f ? 1 : 0);
});
