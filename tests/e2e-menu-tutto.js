// v41.8 — menu «Tutto»: raggruppato per scopo, senza doppioni con la barra in basso, ogni voce con descrizione. Uso: node tests/e2e-menu-tutto.js <cartella-app>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  for (const lvl of ['adult', 'kid']) {
    const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(l => { localStorage.setItem('vs_level_v1', JSON.stringify({ level: l })); localStorage.setItem('vs_onboard_v1', '1'); }, lvl);
    await pg.goto(base); await pg.waitForTimeout(1400);
    await pg.click('#vs-nav [data-dest="all"]'); await pg.waitForTimeout(400);
    const caps = await pg.evaluate(() => [...document.querySelectorAll('#vs-all .vs-cap')].map(e => e.dataset.cap));
    const dup = caps.filter((c, i) => caps.indexOf(c) === i && caps.lastIndexOf(c) !== i);
    ok(`[${lvl}] nessuna voce ripetuta`, dup.length === 0, caps.join(','));
    ok(`[${lvl}] niente «Home» né «Vista Elenco» (già altrove)`, !caps.includes('vs-home') && !caps.includes('view-outline'));
    if (lvl === 'adult') ok('[adult] nessuna voce già presente nella barra in basso (Scansiona/Lezioni/Ripasso)', !['open-scan', 'open-lib', 'open-hub'].some(c => caps.includes(c)));
    if (lvl === 'kid') ok('[kid] niente «Modalità Bambini» né «Mappa con l\'AI» (cose da adulti); resta l\'Aiuto', !caps.includes('kids') && !caps.includes('open-ai') && caps.includes('help'));
    // 41.36: niente doppioni — queste funzioni restano dove si usano davvero (Home/percorso «Fissa», Tutor nella barra, «Crea un'altra lezione»)
    if (lvl === 'kid') ok('[kid] niente Scansiona, Compito a mano, Narratore (già in Home e nella barra del Tutor)', !['open-scan', 'open-hand', 'toggle-tutor'].some(c => caps.includes(c)));
    if (lvl === 'adult') ok('[adult] Impostazioni: resta il Motore AI', caps.includes('aiengine'));
    if (lvl === 'adult') ok('[adult] niente doppioni: Compito a mano, Narratore, Aiuto, Modalità Bambini (stanno in Studio/percorso, Tutor, «? Guida», «Bambini» in Home)', !['open-hand', 'toggle-tutor', 'help', 'kids'].some(c => caps.includes(c)));
    ok(`[${lvl}] la voce della barra si chiama «Altro»`, (await pg.evaluate(() => document.querySelector('#vs-nav [data-dest="all"]').textContent)).trim() === 'Altro');
    ok(`[${lvl}] ogni voce ha una descrizione`, await pg.evaluate(() => [...document.querySelectorAll('#vs-all .vs-cap')].every(e => (e.querySelector('small') || {}).textContent)));
    ok(`[${lvl}] «Altro» non compare (tutte le voci sono classificate)`, await pg.evaluate(() => ![...document.querySelectorAll('#vs-all h3')].some(h => /^Altro$/.test(h.textContent))));
    // le voci funzionano: «Matematica e geometria» apre il laboratorio e chiude il menu
    await pg.click('#vs-all [data-cap="open-mathlab"]'); await pg.waitForTimeout(700);
    ok(`[${lvl}] «Matematica e geometria» si apre`, await pg.evaluate(() => !document.body.classList.contains('vs-all-on') && !!document.querySelector('.modal-backdrop.open')));
    ok(`[${lvl}] nessun errore JS`, errs.length === 0, errs.join('|'));
  }
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
