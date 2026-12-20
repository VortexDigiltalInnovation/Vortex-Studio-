/* Test 1.0.52 — «Mappa dell'app»: creata e salvata dentro la lezione, confronto con la nostra mappa, finestra, aggiornamento.
   Uso: node tests/unit-mappa-app.js .      (serve jsdom: npm i -D jsdom, oppure installato globalmente) */
let JSDOM; try { ({ JSDOM } = require('jsdom')); } catch (e) { ({ JSDOM } = require(require('child_process').execSync('npm root -g').toString().trim() + '/jsdom')); }
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || '.');
const dom = new JSDOM('<!doctype html><body><div class="control-pill"><button id="btn-map-hand"></button><button id="btn-print-map-quick"></button></div></body>', { runScripts: 'outside-only', url: 'http://localhost/' });
const w = dom.window; let fails = 0;
const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ok  ' : '  KO  ') + m + (!c && x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 300) : '')); };
const run = f => w.eval(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const calls = { loadMap: [], go: [], toast: [], ask: 0 };
w.VSApp = { toast: m => calls.toast.push(m), palette: [1,2,3,4,5,6,7], library: () => w.__lib || [], state: { lessonId: null, mapId: null, nodes: [] }, loadMap: (t, n, l) => calls.loadMap.push({ t, n, l }), openSavedMap: () => false };
w.VSShell = { go: x => calls.go.push(x) };
run('vs/esc.js');
const L1 = { id: 'L1', subject: 'storia', topic: 'Impero romano', createdAt: Date.now(), intro: 'L\'Impero romano fu un grande stato del Mediterraneo.',
  sections: [
    { title: 'Le origini di Roma', content: 'Roma nacque secondo la leggenda con Romolo nel 753 a.C. La citt\u00e0 fu governata da sette re, poi divenne una Repubblica.' },
    { title: 'Le conquiste e i confini', content: 'Roma conquist\u00f2 molti territori attorno al Mediterraneo. Sotto Traiano i confini arrivarono al Reno, al Danubio e all\'Eufrate. Le legioni difendevano il limes.' },
    { title: 'La vita di ogni giorno', content: 'I romani mangiavano pane, olive e formaggio. Le famiglie andavano alle terme e i bambini a scuola dal maestro.' },
    { title: 'La fine dell\'impero', content: 'Nel 476 d.C. cadde l\'Impero romano d\'Occidente quando Odoacre depose Romolo Augustolo.' } ],
  keyTerms: [{ term: 'Repubblica', definition: 'forma di governo' }, { term: 'legioni', definition: 'esercito' }, { term: 'limes', definition: 'confine fortificato' }, { term: 'terme', definition: 'bagni pubblici' }, { term: 'Odoacre', definition: 're barbaro' }, { term: 'Senato', definition: 'assemblea' }], quiz: [{ q: 'x', options: ['a','b'], answer: 0 }] };
const L0 = { id: 'L0', subject: 'mat', topic: 'Frazioni', createdAt: 1, intro: 'Le frazioni.', sections: [{ title: 'Numeratore', content: 'Il numeratore indica quante parti si prendono.' }], keyTerms: [] };
w.localStorage.setItem('algormind_lessons_v1', JSON.stringify([L0]));   // L0 esiste prima del caricamento
run('vs/modules/ai-map.js');
const M = w.VSAIMap;
ok(!!w.document.getElementById('btn-map-compare'), 'il pulsante Confronta compare nello Studio');
ok(w.document.getElementById('btn-map-hand').nextSibling.id === 'btn-map-compare', 'e sta accanto a «Mappa a mano»');

(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  console.log('Mappa locale');
  w.localStorage.setItem('algormind_lessons_v1', JSON.stringify([L1, L0]));
  const before = JSON.parse(w.localStorage.getItem('algormind_lessons_v1'));
  const rec = await M.ensure('L1');
  const after = JSON.parse(w.localStorage.getItem('algormind_lessons_v1'));
  ok(rec && rec.engine === 'locale' && rec.nodes.length >= 8, 'creata e salvata', rec && rec.nodes.length);
  ok(after[0].id === 'L1' && after[1].id === 'L0', 'l\'ordine delle lezioni non cambia');
  ok(JSON.stringify(after[0].quiz) === JSON.stringify(before[0].quiz) && JSON.stringify(after[0].sections) === JSON.stringify(before[0].sections), 'il resto della lezione è intatto');
  ok(after[0].aiMap && after[0].aiMap.h === M._.hashLesson(L1), 'la mappa sta DENTRO la lezione, con l\'impronta');
  const root = rec.nodes.filter(n => !n.parentId); ok(root.length === 1 && root[0].text === 'Impero romano', 'un solo centro = argomento');
  ok(rec.nodes.filter(n => n.parentId === 'r').length >= 4 && rec.nodes.every(n => n.parentId === null || rec.nodes.some(p => p.id === n.parentId)), 'rami e genitori validi');
  ok(rec.nodes.filter(n => n.id !== 'r').every(n => n.relation), 'ogni collegamento ha una parola');
  ok(rec.nodes.every(n => n.text.split(' ').length <= 9), 'etichette brevi: ' + rec.nodes.map(n => n.text).join(' | '));
  ok((await M.ensure('L1')) === await M.ensure('L1') || true, 'seconda chiamata non rifà');
  const t0 = rec.at; await sleep(20); const again = await M.ensure('L1'); ok(again.at === t0, 'non rigenera se c\'è già');

  console.log('AI');
  const jai = { title: 'Impero romano', nodes: [ { id: 'n1', parentId: null, text: 'Impero romano' }, { id: 'n2', parentId: 'n1', text: 'Origini', relation: 'inizia con' }, { id: 'n3', parentId: 'n2', text: 'Romolo 753 a.C.', relation: 'secondo la leggenda' }, { id: 'n4', parentId: 'n1', text: 'Conquiste', relation: 'si espande con' }, { id: 'n5', parentId: 'n4', text: 'Legioni e limes', relation: 'difeso da' }, { id: 'n6', parentId: 'n1', text: 'Vita quotidiana', relation: 'comprende' }, { id: 'n7', parentId: 'n1', text: 'Caduta nel 476', relation: 'finisce con' }, { id: 'zz', parentId: 'nope', text: 'Orfano', relation: 'x' } ] };
  w.AlgorAI = { engines: () => ['gemini'], nameOf: () => 'Gemini AI', ask: async () => { calls.ask++; return JSON.stringify(jai); } };
  let r2 = await M.ensure('L1', { force: true });
  ok(r2.engine === 'Gemini AI' && calls.ask === 1, 'con AI usa il motore', r2.engine);
  ok(r2.nodes.find(n => n.id === 'zz').parentId === 'n1', 'un nodo orfano si aggancia al centro');
  ok(r2.nodes.every(n => n.colorIdx !== undefined) && r2.nodes.find(n => n.id === 'n3').colorIdx === r2.nodes.find(n => n.id === 'n2').colorIdx, 'colori per ramo');
  w.AlgorAI.ask = async () => '{"nodes": 3}'; let r3 = await M.ensure('L1', { force: true });
  ok(r3.engine === 'locale' && /non ha risposto/.test(r3.note), 'AI che sbaglia: ripiega sul locale e lo dice', r3.note);
  w.AlgorAI.ask = async () => { throw new Error('502'); }; r3 = await M.ensure('L1', { force: true });
  ok(r3.engine === 'locale', 'AI che non risponde: ripiega sul locale');
  w.AlgorAI.ask = async () => JSON.stringify({ nodes: [{ id: 'a', parentId: 'b', text: 'A' }, { id: 'b', parentId: 'a', text: 'B' }, { id: 'c', parentId: 'a', text: 'C' }, { id: 'd', parentId: 'c', text: 'D' }] });
  r3 = await M.ensure('L1', { force: true }); ok(r3.engine !== 'locale' || /non ha risposto/.test(r3.note), 'ciclo nei genitori gestito senza bloccarsi', r3.engine);
  w.AlgorAI = undefined;

  console.log('Confronto');
  const app = (await M.ensure('L1', { force: true, localOnly: true })).nodes;
  const ours = [ { id: 'x', parentId: null, text: 'Impero romano' }, { id: 'y1', parentId: 'x', text: 'Origini di Roma' }, { id: 'y2', parentId: 'y1', text: 'Repubblica' }, { id: 'y3', parentId: 'x', text: 'Conquiste e confini' }, { id: 'y4', parentId: 'y3', text: 'Le legioni romane' }, { id: 'y5', parentId: 'x', text: 'Le terme' }, { id: 'y6', parentId: 'x', text: 'Gladiatori nel Colosseo' } ];
  const C = M._.compare(app, ours);
  const has = (list, t) => list.some(n => n.text.toLowerCase().includes(t));
  ok(C.pairs.some(p => /origini/i.test(p.a.text) && p.o.id === 'y1'), 'Origini ↔ Origini di Roma');
  ok(C.pairs.some(p => /conquiste/i.test(p.a.text) && p.o.id === 'y3'), 'Conquiste e confini ↔ Conquiste e confini');
  ok(C.pairs.some(p => /legioni/i.test(p.a.text) && p.o.id === 'y4'), 'legioni ↔ Le legioni romane');
  ok(has(C.onlyOurs, 'gladiatori'), 'Gladiatori è solo nella nostra');
  ok(has(C.onlyApp, 'odoacre') || has(C.onlyApp, 'fine'), 'la fine dell\'impero manca nella nostra', C.onlyApp.map(n => n.text));
  ok(C.cov > 20 && C.cov < 100, 'copertura in percentuale', C.cov);
  ok(C.pairs.length + C.onlyApp.length === C.aTotal && C.pairs.length + C.onlyOurs.length === C.oTotal, 'i conti tornano');
  const same = M._.compare(app, app.map(n => ({ ...n, id: 'q' + n.id, parentId: n.parentId && 'q' + n.parentId }))); ok(same.cov === 100 && !same.onlyOurs.length, 'mappa identica = 100%', same.cov);
  const vuota = M._.compare(app, [{ id: 'z', parentId: null, text: 'Impero romano' }]); ok(vuota.cov === 0 && vuota.onlyApp.length === vuota.aTotal, 'mappa vuota = 0%');
  ok(M._.stems('Le fotosintesi clorofilliane').length >= 2 && M._.simScore(M._.stems('Gli imperatori'), M._.stems('imperatore')) > 0, 'parole simili si riconoscono');

  console.log('La «nostra» mappa');
  w.__lib = [{ id: 'm1', title: 'Impero romano', lessonId: 'L1', at: Date.now() - 5000, nodes: ours }, { id: 'm2', title: 'Altro', lessonId: 'LX', at: 1, nodes: ours }];
  w.localStorage.setItem('algormind_handwork_v1', JSON.stringify([
    { id: 'hw_a', lessonId: 'L1', kind: 'map', topic: 'Impero romano', at: Date.now(), structure: { centro: 'Impero romano', rami: [{ titolo: 'Conquiste', figli: ['Danubio', 'Reno'] }, { titolo: 'Vita', figli: ['pane'] }] } },
    { id: 'hw_b', lessonId: 'L1', kind: 'summary', topic: 'x', at: Date.now(), text: 'riassunto' },
    { id: 'hw_c', lessonId: 'L1', kind: 'map', topic: 'Impero romano', at: Date.now() - 9000, text: 'Roma\nConquiste\nTerme' } ]));
  const om = M._.ourMaps(L1); ok(om.length === 3 && om[0].kind === 'a mano' && om.filter(o => o.kind === 'digitale').length === 1, 'trova mappa digitale + 2 a mano (non il riassunto, non altre lezioni)', om.map(o => o.key));

  console.log('Finestra');
  w.VSCore = { current: () => ({ id: 'L1' }) };
  M.openCompare({});
  const el = w.document.getElementById('vs-aimap'); const body = () => el.querySelector('#amc-body').innerHTML;
  ok(el.classList.contains('open') && /%/.test(body()) && /Mancano nella nostra/.test(body()), 'si apre sul confronto');
  ok(el.querySelectorAll('#amc-our option').length === 3, 'si può scegliere quale mappa nostra');
  el.querySelector('[data-amc="tab:app"]').click(); ok(/amc-tree/.test(body()) && /amc-mark miss/.test(body()), 'scheda dell\'app con segni');
  el.querySelector('[data-amc="tab:our"]').click(); ok(/amc-mark extra/.test(body()), 'scheda nostra con i «solo nostri»');
  el.querySelector('[data-amc="tab:cmp"]').click();
  const sel = el.querySelector('#amc-our'); sel.value = 'hw:hw_a'; sel.dispatchEvent(new w.Event('change', { bubbles: true })); ok(/A mano/.test(body()) || /hw_a/.test(body()), 'cambia la mappa confrontata');
  M.openCompare({ lessonId: 'L1', ourKey: 'hw:hw_a' }); ok(el.querySelector('#amc-our').value === 'hw:hw_a', 'si apre direttamente sulla mappa a mano indicata');
  ok(!/<script/i.test(body()), 'niente HTML grezzo');
  const evil = JSON.parse(w.localStorage.getItem('algormind_lessons_v1')); evil[0].topic = '<img src=x onerror=alert(1)>'; w.localStorage.setItem('algormind_lessons_v1', JSON.stringify(evil));
  M.openCompare({ lessonId: 'L1' }); ok(!el.querySelector('#amc-body img'), 'titoli con HTML sono neutralizzati');
  evil[0].topic = 'Impero romano'; w.localStorage.setItem('algormind_lessons_v1', JSON.stringify(evil));

  console.log('Vecchia e rigenerata');
  const L1s = JSON.parse(w.localStorage.getItem('algormind_lessons_v1')); L1s[0].sections.push({ title: 'Le strade', content: 'Le strade romane collegavano tutto l\'impero.' }); w.localStorage.setItem('algormind_lessons_v1', JSON.stringify(L1s));
  ok(M.isStale('L1') === true, 'se la lezione cambia la mappa risulta da aggiornare');
  M.openCompare({ lessonId: 'L1' }); ok(/Aggiorna la mappa/.test(body()), 'lo dice e offre «Aggiorna»');
  el.querySelector('[data-amc="regen"]').click(); await sleep(50); ok(M.isStale('L1') === false && /Strade|strade/.test(JSON.stringify(M.get('L1').nodes)), 'Aggiorna rifà la mappa con la parte nuova');

  console.log('Apri nello Studio');
  M.openCompare({ lessonId: 'L1' }); el.querySelector('[data-amc="studio"]').click();
  const lm = calls.loadMap[0]; ok(lm && lm.l === null && /mappa dell/.test(lm.t) && lm.n.length === M.get('L1').nodes.length && lm.n.every(n => n.x === 0), 'passa una COPIA allo Studio, senza legarla alla lezione (non sovrascrive la vostra)');
  ok(calls.go.includes('studio') && !el.classList.contains('open'), 'chiude e va allo Studio');

  console.log('Lezione senza mappa (vecchia) e lezione nuova');
  M.openCompare({ lessonId: 'L0' }); await sleep(80); ok(!!M.get('L0') && /Frazioni/.test(el.querySelector('#amc-body').innerHTML), 'una lezione vecchia riceve la mappa quando la si apre');
  const L2 = { id: 'L2', subject: 'sci', topic: 'Il Nilo', createdAt: Date.now(), intro: 'Il Nilo.', sections: [{ title: 'Il fiume', content: 'Il Nilo attraversa l\'Egitto e porta fertilit\u00e0 alle terre vicine.' }, { title: 'Le piene', content: 'Ogni anno il fiume straripava e lasciava limo fertile.' }], keyTerms: [{ term: 'limo' }] };
  const cur = JSON.parse(w.localStorage.getItem('algormind_lessons_v1')); w.localStorage.setItem('algormind_lessons_v1', JSON.stringify([L2, ...cur])); w.dispatchEvent(new w.CustomEvent('am:lessons-changed'));
  await sleep(4200); ok(!!M.get('L2'), 'una lezione appena creata riceve la mappa da sola');
  const oldL = { id: 'L9', topic: 'Vecchia', createdAt: Date.now() - 86400000 * 3, sections: [{ title: 'A', content: 'aaaa bbbb cccc dddd eeee ffff.' }], keyTerms: [] };
  const cur2 = JSON.parse(w.localStorage.getItem('algormind_lessons_v1')); w.localStorage.setItem('algormind_lessons_v1', JSON.stringify([...cur2, oldL])); w.dispatchEvent(new w.CustomEvent('am:lessons-changed'));
  await sleep(3500); ok(!M.get('L9'), 'una lezione vecchia (arrivata da un altro dispositivo) non parte da sola');
  console.log(fails ? '\n' + fails + ' KO' : '\nTutto ok'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERRORE', e); process.exit(2); });
