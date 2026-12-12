/* Test 1.0.2 — una mappa per lezione, solo se pertinente, nel capitolo che parla di luoghi/confini.
   Uso: node tests/e2e-mappe-lezione.js . /tmp */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (!c && x !== undefined ? '   → ' + x : '')); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
const mapFile = { title: 'File:Roman_Empire_map_1.png', index: 1, imageinfo: [{ thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Roman_Empire_map_1.png/960px-Roman_Empire_map_1.png', width: 1200, height: 900, extmetadata: { ImageDescription: { value: 'Mappa dell\'Impero romano alla massima espansione' } } }] };
const otherMap = { title: 'File:Italia_regioni_map.png', index: 2, imageinfo: [{ thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Italia_regioni_map.png/960px-Italia_regioni_map.png', width: 1200, height: 900, extmetadata: { ImageDescription: { value: 'Mappa delle regioni italiane' } } }] };
srv.listen(0, async () => {
  const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/';
  async function open(commonsPages) {
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true }); const pg = await c.newPage();
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    const wk = r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ query: { pages: [] } }) });
    await pg.route('https://it.wikipedia.org/**', r => r.request().url().includes('rest_v1') ? r.fulfill({ status: 404, body: '{}' }) : wk(r));
    await pg.route('https://en.wikipedia.org/**', r => r.request().url().includes('rest_v1') ? r.fulfill({ status: 404, body: '{}' }) : wk(r));
    await pg.route('https://commons.wikimedia.org/**', r => { const u = r.request().url(); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ query: { pages: /generator=search/.test(u) ? commonsPages : [] } }) }); });
    await pg.route('https://upload.wikimedia.org/**', r => r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG }));
    await pg.goto(url); await pg.waitForTimeout(2000);
    await pg.evaluate(() => { AlgorAI.config.provider = 'local'; });
    return { c, pg };
  }
  const subjects = async pg => pg.evaluate(() => Object.keys(AlgorScanner.SUBJECTS));
  const lesson = (id, subject, secs, intro) => ({ id, subject, topic: 'Impero romano', intro, sections: secs, keyTerms: [] });
  const stor = ' Roma conquistò molti territori attorno al Mediterraneo. I confini arrivavano al Reno, al Danubio e all\'Eufrate sotto Traiano, e le regioni della Britannia furono conquistate.';
  const quot = ' I romani mangiavano pane, olive e formaggio ogni giorno. Le famiglie vivevano in case semplici, andavano alle terme, lavoravano nei campi e mandavano i bambini a scuola dal maestro. La sera cenavano insieme e raccontavano storie ai più piccoli, con lanterne e candele accese in casa.';

  console.log('Scelta del posto della mappa'); let t = await open([mapFile]);
  const keys = await subjects(t.pg); const geoKey = keys.find(k => /storia|geograf/i.test(k)) || keys[0]; const matKey = keys.find(k => /mat/i.test(k)) || keys[1];
  const r = await t.pg.evaluate(([g, m, stor, quot]) => {
    const L1 = { id: 'tm1', subject: g, topic: 'Impero romano', intro: 'L\'Impero romano fu un grande stato.', keyTerms: [], sections: [{ title: 'La vita di ogni giorno', content: quot.repeat(3) }, { title: 'Le conquiste e i confini', content: stor }] };
    const L2 = { id: 'tm2', subject: m, topic: 'Le frazioni', intro: 'Le frazioni dividono un intero in parti uguali.', keyTerms: [], sections: [{ title: 'Numeratore', content: 'Il numeratore indica quante parti si prendono. Per esempio tre quarti.' }] };
    return { s1: AlgorImages.mapSlotOf(L1), want1: [...(AlgorImages.mapSlotOf(L1) ? [1] : [])].length, s2: AlgorImages.mapSlotOf(L2), pertOk: AlgorImages.mapPert({ title: 'Roman Empire map', file: 'x.png' }, 'Impero romano'), pertNo: AlgorImages.mapPert({ title: 'Italia regioni map', file: 'y.png' }, 'Impero romano') };
  }, [geoKey, matKey, stor, quot]);
  ok(/^s1_/.test(r.s1), 'la mappa va al capitolo che parla di confini, anche se è il più corto', r.s1);
  ok(r.s2 === '', 'una lezione di matematica non ha mappa', r.s2);
  ok(r.pertOk && !r.pertNo, 'una mappa è pertinente solo se parla del soggetto', JSON.stringify(r)); await t.c.close();

  console.log('Ricerca vera (Wikimedia simulata)'); t = await open([mapFile, otherMap]);
  const res = await t.pg.evaluate(async ([g, stor, quot]) => {
    const L = { id: 'tm3', subject: g, topic: 'Impero romano', intro: 'L\'Impero romano fu un grande stato.', keyTerms: [], sections: [{ title: 'Le conquiste e i confini', content: stor }, { title: 'La vita di ogni giorno', content: quot }] };
    window.AlgorScanner.getLessons = () => [L]; await AlgorImages.prepare(L);
    return { ph: JSON.parse(localStorage.getItem('am_ph_v1_tm3') || '{}'), ms: AlgorImages.mapSlotOf(L) };
  }, [geoKey, stor, quot]);
  const pick = k => { const e = res.ph[k]; return e && e.list && e.list[Math.min(e.i || 0, e.list.length - 1)]; };
  const m = pick(res.ms);
  ok(!!m && /Roman_Empire_map_1/.test(m.src), 'il posto della mappa riceve la mappa pertinente', JSON.stringify(res));
  ok(Object.keys(res.ph).filter(k => k !== res.ms).every(k => !/_map/i.test((pick(k) || {}).src || '')), 'gli altri posti non ripetono la mappa né ne prendono altre');
  await t.c.close();
  console.log('Solo una mappa NON pertinente'); t = await open([otherMap]);
  const res2 = await t.pg.evaluate(async ([g, stor]) => {
    const L = { id: 'tm4', subject: g, topic: 'Impero romano', intro: 'L\'Impero romano fu un grande stato.', keyTerms: [], sections: [{ title: 'Le conquiste e i confini', content: stor }] };
    window.AlgorScanner.getLessons = () => [L]; await AlgorImages.prepare(L); return JSON.parse(localStorage.getItem('am_ph_v1_tm4') || '{}');
  }, [geoKey, stor]);
  ok(Object.values(res2).every(e => !(e.list || []).some(x => /Italia_regioni_map/.test(x.src))), 'una mappa d\'Italia non entra in una lezione sull\'Impero romano', JSON.stringify(res2).slice(0, 200)); await t.c.close();

  console.log('Tasto «Cerca la mappa» su una lezione già salvata (solo foto)');
  const seed = async (pg, id, g) => pg.evaluate(async ([id, g, stor, quot]) => {
    const L = { id, subject: g, topic: 'Impero romano', intro: 'L\'Impero romano fu un grande stato.', keyTerms: [], sections: [{ title: 'Le conquiste e i confini', content: stor }, { title: 'La vita di ogni giorno', content: quot }] };
    window.AlgorScanner.getLessons = () => [L];
    const ms = AlgorImages.mapSlotOf({ ...L, id: 'probe_' + id }); const photo = n => ({ i: 0, list: [{ src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/' + n + '.jpg/640px-' + n + '.jpg', title: n, file: n + '.jpg', desc: 'foto', label: 'Wikipedia' }] });
    localStorage.setItem('am_ph_v1_' + id, JSON.stringify({ intro: photo('Foro_romano'), [ms]: photo('Colosseo') })); window.__L = L; return ms;
  }, [id, g, stor, quot]);
  t = await open([mapFile]); const ms5 = await seed(t.pg, 'tm5', geoKey);
  const f1 = await t.pg.evaluate(() => AlgorImages.findMap(window.__L));
  const ph5 = await t.pg.evaluate(() => JSON.parse(localStorage.getItem('am_ph_v1_tm5')));
  const cur5 = k => { const e = ph5[k]; return e && e.list[Math.min(e.i || 0, e.list.length - 1)]; };
  ok(f1.ok && !f1.already, 'trova la mappa e la mette nel capitolo giusto', JSON.stringify(f1));
  ok(/Roman_Empire_map_1/.test((cur5(ms5) || {}).src || ''), 'il capitolo ha la mappa al posto della foto', (cur5(ms5) || {}).src);
  ok(/Foro_romano/.test((cur5('intro') || {}).src || ''), 'le altre foto restano com\'erano');
  const f2 = await t.pg.evaluate(() => AlgorImages.findMap(window.__L)); ok(f2.ok && f2.already, 'se la mappa c\'è già lo dice senza cercare ancora', JSON.stringify(f2));
  ok(await t.pg.evaluate(() => !!document.getElementById('lesson-map-btn')), 'il tasto 🗺️ è nell\'intestazione della lezione'); await t.c.close();
  t = await open([otherMap]); const ms6 = await seed(t.pg, 'tm6', geoKey);
  const f3 = await t.pg.evaluate(() => AlgorImages.findMap(window.__L));
  const ph6 = await t.pg.evaluate(() => ({ ph: JSON.parse(localStorage.getItem('am_ph_v1_tm6')), force: localStorage.getItem('am_mapforce_tm6') }));
  ok(!f3.ok, 'senza una mappa pertinente dice che non c\'è', JSON.stringify(f3));
  ok(/Colosseo/.test(JSON.stringify(ph6.ph[ms6])) && /Foro_romano/.test(JSON.stringify(ph6.ph.intro)), 'nessuna foto viene persa', JSON.stringify(ph6.ph).slice(0, 160));
  ok(ph6.force === null, 'la scelta forzata viene tolta'); await t.c.close();
  await b.close(); srv.close(); console.log(fails ? '\n' + fails + ' controlli falliti' : '\nTutto ok'); process.exit(fails ? 1 : 0);
});
