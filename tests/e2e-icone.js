// v41.3 — icone a linea al posto delle emoji: sostituisce quelle dell'interfaccia, NON tocca i testi dell'utente né l'area Bambini;
// navigazione uniforme (nessun blocco «Home» fisso). Uso: node tests/e2e-icone.js <cartella-app> [cartella-screenshot]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2] || path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const base = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const res = [];
  const ok = (n, c, x) => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : '')); };
  async function mk(level) {
    const pg = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.addInitScript(level => { localStorage.setItem('vs_level_v1', JSON.stringify({ level })); localStorage.setItem('vs_onboard_v1', '1'); if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1');
      localStorage.setItem('algormind_lessons_v1', JSON.stringify([{ id: 'L2', topic: '⭐ Le frazioni 📚 ✏️', subject: 'matematica', sections: [], keyTerms: [], quiz: [] }])); }, level);
    await pg.goto(base); await pg.waitForTimeout(1600); return pg;
  }
  const pg = await mk('adult');
  // 1) i controlli dell'interfaccia
  await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'probe'; d.innerHTML = '<button id="p1">📸 Nuova lezione</button><button id="p2">✕</button><h2 id="p3">📚 Titolo</h2><button id="p4"><b>⭐ Titolo utente</b></button><p id="p5">Testo ✏️ libero</p><div id="p6" data-user><button>⭐ dato</button></div><button id="p7" data-keep-emoji>🔥 tieni</button><button id="p8">🦉 Gufo</button>'; document.body.appendChild(d); });
  await pg.waitForTimeout(300);
  const g = id => pg.evaluate(i => { const e = document.getElementById(i); return { svg: e.querySelectorAll('svg.vs-ic--i').length, txt: e.textContent.trim(), al: e.getAttribute('aria-label') }; }, id);
  let r = await g('p1'); ok('Pulsante: 📸 → icona + testo «Nuova lezione»', r.svg === 1 && r.txt === 'Nuova lezione', JSON.stringify(r));
  r = await g('p2'); ok('✕ da solo → icona e nome accessibile «Chiudi»', r.svg === 1 && r.txt === '' && r.al === 'Chiudi', JSON.stringify(r));
  r = await g('p3'); ok('Titolo: 📚 → icona', r.svg === 1 && r.txt === 'Titolo', JSON.stringify(r));
  r = await g('p4'); ok('Testo dell\'utente dentro <b> NON toccato', r.svg === 0 && r.txt === '⭐ Titolo utente', JSON.stringify(r));
  r = await g('p5'); ok('Frase libera NON toccata', r.svg === 0 && /✏️/.test(r.txt));
  r = await g('p6'); ok('Contenuto marcato data-user NON toccato', r.svg === 0 && /⭐/.test(r.txt));
  r = await g('p7'); ok('data-keep-emoji rispettato', r.svg === 0 && /🔥/.test(r.txt));
  r = await g('p8'); ok('Emoji non in elenco (🦉) restano', r.svg === 0 && /🦉/.test(r.txt));
  // 2) titolo di lezione vero scritto dall'utente
  await pg.evaluate(() => document.querySelector('#vs-nav [data-dest="lessons"]').click()); await pg.waitForTimeout(800);
  const t = await pg.evaluate(() => document.getElementById('lib-list').textContent);
  ok('Libreria: il titolo «⭐ Le frazioni 📚 ✏️» resta identico', /⭐ Le frazioni 📚 ✏️/.test(t), t.slice(0, 80));
  ok('Libreria: pulsanti modifica/sposta/elimina sono icone', await pg.evaluate(() => [...document.querySelectorAll('#lib-list .lib-ico-btn')].every(b => b.querySelector('svg') && !/[\u{1F300}-\u{1FAFF}✀-➿]/u.test(b.textContent))));
  ok('Libreria: ogni pulsante icona ha un nome accessibile', await pg.evaluate(() => [...document.querySelectorAll('#lib-list .lib-ico-btn')].every(b => (b.getAttribute('aria-label') || b.title || '').length > 0)));
  // 3) nessun doppio rimpiazzo / ciclo: ricarica il contenuto più volte
  await pg.evaluate(() => { for (let i = 0; i < 5; i++) document.getElementById('probe').innerHTML += '<button>📸 x</button>'; }); await pg.waitForTimeout(300);
  ok('Contenuto aggiunto dopo: convertito, senza blocchi', await pg.evaluate(() => document.querySelectorAll('#probe button svg.vs-ic--i').length >= 6));
  // 4) navigazione uniforme
  const nav = await pg.evaluate(() => [...document.querySelectorAll('#vs-nav .vs-tab')].map(t => ({ d: t.dataset.dest, cur: t.getAttribute('aria-current'), bg: getComputedStyle(t).backgroundColor })));
  const filled = nav.filter(n => n.bg !== 'rgba(0, 0, 0, 0)');
  ok('Navigazione: una sola scheda evidenziata (quella aperta)', filled.length === 1 && filled[0].cur === 'page', JSON.stringify(filled));
  ok('Nessun errore JS', pg.errs.length === 0, pg.errs.join('|'));
  // 5) Bambini: le loro emoji restano
  const k = await mk('kid');
  ok('Bambini: emoji dell\'area bambini intatte', await k.evaluate(() => /[\u{1F300}-\u{1FAFF}]/u.test(document.getElementById('kids-app').textContent)));
  ok('Bambini: nessun errore JS', k.errs.length === 0, k.errs.join('|'));
  await b.close(); srv.close(); if (res.some(x => !x)) { console.log('FAIL e2e-icone'); process.exitCode = 1; }
});
