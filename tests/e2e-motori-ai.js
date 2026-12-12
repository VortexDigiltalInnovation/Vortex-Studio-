/* Test 1.0.1 — in Automatico un motore che fallisce viene saltato e la richiesta passa al successivo.
   Uso: node tests/e2e-motori-ai.js . /tmp */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (!c && x !== undefined ? '   → ' + x : '')); };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/';
  async function open(proxyStatus) {
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true }); const pg = await c.newPage();
    const hits = { proxy: 0, cloud: 0 };
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await pg.route('https://fake-proxy.test/**', r => { hits.proxy++; r.fulfill({ status: proxyStatus, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { message: 'errore di prova' } }) }); });
    await pg.route('https://text.pollinations.ai/**', r => { hits.cloud++; r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ choices: [{ message: { content: 'risposta dal motore libero' } }] }) }); });
    await pg.goto(url); await pg.waitForTimeout(2000);
    await pg.evaluate(() => { const c = AlgorAI.config; c.provider = 'auto'; c.proxyUrl = 'https://fake-proxy.test'; c.proxyToken = 't'; c.puterOn = false; c.ollamaOk = false; c.cloudOk = true; });
    return { c, pg, hits };
  }
  console.log('Token non valido (401) sul server personale');
  let t = await open(401);
  ok(await t.pg.evaluate(() => AlgorAI.provider()) === 'proxy', 'prima parte dal server personale');
  const r1 = await t.pg.evaluate(() => AlgorAI.generate({ prompt: 'ciao' }).then(x => ({ ok: x }), e => ({ err: e.message })));
  ok(r1.ok === 'risposta dal motore libero', 'la richiesta riesce passando al motore successivo', JSON.stringify(r1));
  ok(t.hits.proxy === 1 && t.hits.cloud === 1, 'un tentativo per motore, nessuna ripetizione', JSON.stringify(t.hits));
  ok(await t.pg.evaluate(() => AlgorAI.provider()) === 'cloud', 'da ora il server personale è saltato');
  ok((await t.pg.evaluate(() => AlgorAI.skipped())).join().includes('chiave o token non validi'), 'lo stato dice perché è in pausa');
  ok(await t.pg.evaluate(() => VSLog.list().some(x => x.tag === 'motore AI' && /proxy/.test(x.msg))), 'il guasto è nel Registro errori');
  await t.pg.evaluate(() => { AlgorAI.config.provider = 'proxy'; });
  const r2 = await t.pg.evaluate(() => AlgorAI.generate({ prompt: 'ciao' }).then(x => ({ ok: x }), e => ({ err: e.message })));
  ok(!!r2.err, 'con il motore scelto a mano NON si cambia di nascosto', JSON.stringify(r2)); await t.c.close();
  console.log('Errore generico (500): un solo guasto non mette in pausa');
  t = await open(500);
  const r3 = await t.pg.evaluate(() => AlgorAI.generate({ prompt: 'ciao' }).then(x => ({ ok: x }), e => ({ err: e.message })));
  ok(r3.ok === 'risposta dal motore libero', 'la richiesta riesce comunque', JSON.stringify(r3));
  ok(await t.pg.evaluate(() => AlgorAI.skipped().length) === 0, 'dopo 1 solo errore il server non è in pausa'); await t.c.close();
  console.log('Foto: niente passaggio a motori che non le leggono');
  t = await open(500);
  const r4 = await t.pg.evaluate(() => AlgorAI.generate({ prompt: 'leggi', images: [{ mime: 'image/jpeg', data: 'AAAA' }] }).then(x => ({ ok: x }), e => ({ err: e.message })));
  ok(!!r4.err && t.hits.cloud === 0, 'con una foto non si ripiega sul motore solo testo', JSON.stringify({ r4, h: t.hits })); await t.c.close();
  await b.close(); srv.close(); console.log(fails ? '\n' + fails + ' controlli falliti' : '\nTutto ok'); process.exit(fails ? 1 : 0);
});
