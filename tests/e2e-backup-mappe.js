/* Test 1.0.9 — Backup JSON delle mappe: esporta → importa su un altro dispositivo → resta dopo il riavvio; file non validi non rompono nulla.
   Uso: node tests/e2e-backup-mappe.js . /tmp */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (!c && x !== undefined ? '   → ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 300) : '')); };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/';
  async function device() {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true }); const pg = await c.newPage();
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await pg.addInitScript(() => { try { localStorage.setItem('vs_onboard_v1', '1'); } catch (e) { } });
    await pg.goto(url); await pg.waitForTimeout(2200); await watch(pg); return { c, pg };
  }
  /* i messaggi brevi spariscono dopo un paio di secondi: si raccolgono man mano che compaiono */
  const watch = pg => pg.evaluate(() => { window.__seen = []; new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.classList && n.classList.contains('toast')) window.__seen.push(n.textContent); }))).observe(document.getElementById('toast-container'), { childList: true }); });
  const exportJson = async pg => { const dl = pg.waitForEvent('download', { timeout: 5000 }); await pg.evaluate(() => document.getElementById('btn-export-json').click()); const d = await dl; const f = await d.path(); return { name: d.suggestedFilename(), json: JSON.parse(fs.readFileSync(f, 'utf8')) }; };
  const toast = pg => pg.evaluate(() => window.__seen.join(' | '));
  const clr = pg => pg.evaluate(() => { window.__seen = []; });
  const imp = async (pg, name, content) => { await pg.setInputFiles('#input-import-json', { name, mimeType: 'application/json', buffer: Buffer.from(content) }); await pg.waitForTimeout(700); };

  console.log('Esporta dal primo dispositivo');
  const A = await device();
  await A.pg.evaluate(() => { const t = document.getElementById('map-title'); t.value = 'Impero romano — città e strade'; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); });
  await A.pg.waitForTimeout(500);
  const e1 = await exportJson(A.pg);
  ok(e1.json.title === 'Impero romano — città e strade' && Array.isArray(e1.json.nodes) && e1.json.nodes.length > 0 && !!e1.json.layoutMode, 'il file ha titolo, tipo di disposizione e i nodi', { t: e1.json.title, n: (e1.json.nodes || []).length, l: e1.json.layoutMode });
  ok(/^impero_romano.*\.json$/.test(e1.name), 'il nome del file segue il titolo', e1.name);

  console.log('Importa su un altro dispositivo');
  const B = await device(); const eb0 = await exportJson(B.pg); ok(eb0.json.title !== e1.json.title, 'prima dell\'importazione il secondo dispositivo ha un\'altra mappa', eb0.json.title);
  await clr(B.pg); await imp(B.pg, e1.name, JSON.stringify(e1.json));
  ok(/importata con successo/i.test(await toast(B.pg)), 'compare «Mappa importata con successo»', await toast(B.pg));
  const e2 = await exportJson(B.pg);
  ok(e2.json.title === e1.json.title && e2.json.layoutMode === e1.json.layoutMode && JSON.stringify(e2.json.nodes) === JSON.stringify(e1.json.nodes), 'esportando di nuovo si ottiene esattamente la stessa mappa (andata e ritorno senza perdite)');
  await B.pg.reload(); await B.pg.waitForTimeout(2200); await watch(B.pg);
  const e3 = await exportJson(B.pg); ok(JSON.stringify(e3.json) === JSON.stringify(e2.json), 'dopo il riavvio la mappa importata è ancora lì (salvata)');

  console.log('File non validi');
  const before = JSON.stringify((await exportJson(B.pg)).json);
  await clr(B.pg); await imp(B.pg, 'x.json', '{"foo": 1}'); const t1 = await toast(B.pg); ok(/non valido/i.test(t1), 'un JSON senza nodi viene rifiutato con un messaggio', t1);
  await clr(B.pg); await imp(B.pg, 'y.json', 'questo non è JSON {{{'); ok(/non valido/i.test(await toast(B.pg)), 'un file di testo qualunque viene rifiutato');
  await clr(B.pg); await imp(B.pg, 'z.json', '{"title":"x","nodes":"no"}'); ok(/non valido/i.test(await toast(B.pg)), 'nodi nel formato sbagliato: rifiutato');
  ok(JSON.stringify((await exportJson(B.pg)).json) === before, 'dopo i file rifiutati la mappa di prima è intatta');
  await A.c.close(); await B.c.close(); await b.close(); srv.close(); console.log(fails ? '\n' + fails + ' controlli falliti' : '\nTutto ok'); process.exit(fails ? 1 : 0);
});
