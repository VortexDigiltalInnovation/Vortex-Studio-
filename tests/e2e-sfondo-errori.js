/* Test 42.9au — sfondi animati accesi di default + registro errori.
   Uso: node tests/e2e-sfondo-errori.js . /tmp */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (!c && x !== undefined ? '   → ' + x : '')); };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/';
  const anim = pg => pg.evaluate(() => { const e = document.querySelector('#kids-app') || document.querySelector('#vs-home'); return e ? getComputedStyle(e, '::before').animationName : null; });
  async function open(ctxOpts, pre) {
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, ...ctxOpts }); const pg = await c.newPage();
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    if (pre) await pg.addInitScript(pre);
    await pg.goto(url); await pg.waitForTimeout(2200); return { c, pg };
  }
  console.log('Sfondo di default'); let t = await open({}); ok((await anim(t.pg)) === 'vsBgDrift', 'animazione attiva senza nessuna scelta', await anim(t.pg)); await t.c.close();
  console.log('Risparmio dati / poca memoria (prima: spento)'); t = await open({}, () => { Object.defineProperty(navigator, 'deviceMemory', { get: () => 1 }); }); ok((await anim(t.pg)) === 'vsBgDrift', 'resta acceso con 1 GB di memoria', await anim(t.pg)); await t.c.close();
  console.log('Movimento ridotto'); t = await open({ reducedMotion: 'reduce' }); ok((await anim(t.pg)) === 'none', 'senza scelta: fermo (rispetta il telefono)', await anim(t.pg)); await t.c.close();
  t = await open({ reducedMotion: 'reduce' }, () => { localStorage.setItem('vs_bg_anim', 'on'); }); ok((await anim(t.pg)) === 'vsBgDrift', 'con «attivi» scelto a mano: si muove', await anim(t.pg)); await t.c.close();
  t = await open({}, () => { localStorage.setItem('vs_bg_anim', 'off'); }); ok((await anim(t.pg)) !== 'vsBgDrift', 'con «spenti»: nessuna animazione', await anim(t.pg)); await t.c.close();
  console.log('Registro errori'); t = await open({});
  const r = await t.pg.evaluate(() => { VSLog.clear(); VSLog.warn('prova', new Error('errore di prova')); VSLog.warn('prova', new Error('errore di prova')); VSLog.warn('prova', new DOMException('x', 'AbortError')); return { n: VSLog.list().length, c: VSLog.list()[0] && VSLog.list()[0].n, txt: VSLog.text() }; });
  ok(r.n === 1 && r.c === 2, 'voci uguali di fila si contano, gli annullamenti voluti non entrano', JSON.stringify(r));
  ok(/errore di prova/.test(r.txt) && /\[prova\]/.test(r.txt), 'il testo copiabile contiene tag e messaggio');
  await t.pg.reload(); await t.pg.waitForTimeout(1500);
  ok(await t.pg.evaluate(() => VSLog.list().length >= 1), 'il registro resta dopo il riavvio'); await t.c.close();
  console.log('Registro: doppioni sparsi e raffiche'); t = await open({});
  const d = await t.pg.evaluate(async () => { VSLog.clear(); VSLog.warn('x', 'A'); VSLog.warn('x', 'B'); VSLog.warn('x', 'A'); const l = VSLog.list();
    let writes = 0; const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'vs_errlog') writes++; return orig.apply(this, arguments); };
    for (let i = 0; i < 500; i++) VSLog.warn('raffica', 'errore numero ' + i); await new Promise(r => setTimeout(r, 1300)); Storage.prototype.setItem = orig;
    return { l: l.map(x => x.msg + '×' + x.n), size: VSLog.list().length, writes }; });
  ok(d.l.join() === 'B×1,A×2', 'lo stesso errore, anche non di fila, si conta una volta sola e sale in fondo', d.l.join());
  ok(d.size <= 40, 'il registro non supera 40 voci anche dopo 500 segnalazioni', d.size);
  ok(d.writes <= 3, 'e non riscrive la memoria a ogni errore (scritture: ' + d.writes + ')', d.writes);
  const q2 = await t.pg.evaluate(() => { VSLog.clear(); VSLog.warn('x', 'NotAllowedError: play() failed'); VSLog.warn('x', new DOMException('x', 'NotAllowedError')); return VSLog.list().length; });
  ok(q2 === 0, 'il rumore atteso (audio bloccato dal browser, annullamenti) non entra nel registro', q2); await t.c.close();
  console.log('Memoria piena'); t = await open({});
  const q = await t.pg.evaluate(() => { let thrown = false; try { for (let i = 0; i < 40; i++) localStorage.setItem('vs_prova_' + i, 'x'.repeat(1000000)); } catch (e) { thrown = true; }
    const l = VSLog.list().filter(x => x.tag === 'memoria piena'); const r = { thrown, logged: l.length, toast: !!document.getElementById('vs-quota-warn'), kb: VSLog.usageKB(), txt: /Memoria dati app/.test(VSLog.text()) };
    for (let i = 0; i < 40; i++) localStorage.removeItem('vs_prova_' + i); return r; });
  ok(q.thrown && q.logged >= 1, 'a memoria piena l\'errore resta (rilanciato) e finisce nel registro', JSON.stringify(q));
  ok(q.toast, 'compare l\'avviso a schermo'); ok(q.txt && q.kb > 1000, 'il registro riporta l\'uso della memoria', q.kb); await t.c.close();
  await b.close(); srv.close(); console.log(fails ? '\n' + fails + ' controlli falliti' : '\nTutto ok'); process.exit(fails ? 1 : 0);
});
