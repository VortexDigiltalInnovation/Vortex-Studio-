// v41.47 — (1) Gemini: i modelli 2.5 rispondono 404 «no longer available to new users» → deve ripiegare su un modello nuovo, anche da AlgorAI.ask.
//          (2) Puter: «Model not found: undefined» se non si passa il modello → ora è esplicito, con ripiego. Rete SIMULATA. Uso: node tests/e2e-ai-modelli.js <cartella-app>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..'); const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(); const res = []; const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  const c = await b.newContext({ serviceWorkers: 'block' }); const asked = [];
  await c.route(/generativelanguage\.googleapis\.com/, r => { const m = r.request().url().match(/models\/([^:]+):/)[1]; asked.push(m);
    if (/^gemini-2\.5/.test(m)) return r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { message: 'This model models/' + m + ' is no longer available to new users.' } }) });
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'risposta da ' + m }] } }] }) }); });
  // Puter simulato: senza model → «Model not found: undefined»; gpt-5.4-nano inesistente → errore; gemini-3.5-flash-lite funziona
  await c.route(/js\.puter\.com/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.__pm=[];window.puter={auth:{isSignedIn:()=>true},ai:{chat:function(){var a=[].slice.call(arguments),o=a[a.length-1]||{};window.__pm.push(o.model);if(!o.model)return Promise.reject({success:false,error:{message:"Model not found: undefined"}});if(o.model==="gpt-5.4-nano")return Promise.reject({success:false,error:{message:"Model not found: "+o.model}});return Promise.resolve({message:{content:"puter ok "+o.model}})}}};' }));
  const pg = await c.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('vs_onboard_v1', '1'); localStorage.setItem('algormind_gemini_key', 'AIzaFAKEKEY1234567890'); localStorage.setItem('algormind_ai_engine_v1', JSON.stringify({ provider: 'auto', puterOn: true })); });
  await pg.goto('http://localhost:' + srv.address().port + '/index.html'); await pg.waitForTimeout(1500);
  const g1 = await pg.evaluate(async () => { try { return await AlgorAI.ask('ciao', { provider: 'gemini' }); } catch (e) { return 'ERR ' + e.message; } });
  ok('AlgorAI.ask (Gemini) ripiega su un modello nuovo', /^risposta da gemini-3/.test(g1), g1);
  ok('Il primo tentativo NON è più un 2.5', !/^gemini-2\.5/.test(asked[0] || ''), asked.join(','));
  const g2 = await pg.evaluate(async () => { const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AIzaFAKEKEY1234567890', { method: 'POST', body: JSON.stringify({ contents: [{ parts: [{ text: 'x' }] }] }) }); return r.ok ? 'ok' : 'KO ' + r.status; });
  ok('Una fetch diretta con URL 2.5 (scanner, mappe…) viene riscritta e funziona', g2 === 'ok', g2);
  const p1 = await pg.evaluate(async () => { try { return await AlgorAI.generate({ prompt: 'x', images: [] }, 'puter'); } catch (e) { return 'ERR ' + e.message; } });
  const pm = await pg.evaluate(() => window.__pm);
  ok('Puter: il modello è sempre esplicito (mai undefined)', pm.length > 0 && pm.every(Boolean), JSON.stringify(pm));
  ok('Puter: ripiega sul modello successivo e risponde', /^puter ok gemini-3\.5-flash-lite/.test(p1), p1);
  ok('Puter: ricorda il modello che funziona', await pg.evaluate(() => localStorage.getItem('am_puter_model')) === 'gemini-3.5-flash-lite');
  ok('Nessun errore JS', errs.length === 0, errs.join('|'));
  await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
