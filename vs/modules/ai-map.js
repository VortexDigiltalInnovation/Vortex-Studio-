/* Vortex Study — «Mappa dell'app» (1.0.52).
   Per ogni lezione l'app costruisce e SALVA la propria mappa concettuale. La mappa vive dentro la lezione
   (campo `aiMap`), quindi si sincronizza, si salva e si cancella insieme a lei. Poi si può confrontare con la
   mappa vostra: quella digitale fatta nello Studio oppure quella disegnata a mano.
   Il confronto guarda le parole dei riquadri (non i collegamenti) e funziona anche senza AI. */
(function () {
  'use strict';
  var LKEY = 'algormind_lessons_v1', HWKEY = 'algormind_handwork_v1', VER = 1;
  var esc = window.VSEsc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function warn(e) { try { window.VSLog && window.VSLog.warn('ai-map', e); } catch (x) { /* ok */ } }
  function toast(m) { try { window.VSApp && window.VSApp.toast(m); } catch (e) { warn(e); } }

  /* ===================== lezioni: lettura e salvataggio ===================== */
  function readLessons() { try { var a = JSON.parse(localStorage.getItem(LKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function lessonById(id) { return readLessons().filter(function (L) { return L && L.id === id; })[0] || null; }
  // Impronta del contenuto: se la lezione cambia, la mappa salvata risulta «vecchia» e si può aggiornare.
  function hashLesson(L) {
    var s = JSON.stringify([L.topic || '', L.intro || '', (L.sections || []).map(function (x) { return [x.title || '', x.content || '']; }), (L.keyTerms || []).map(function (k) { return k.term || ''; })]);
    var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  // Scrittura diretta nell'archivio: non passa da saveLesson (che rimescolerebbe il quiz) e non cambia l'ordine delle lezioni.
  function storeMap(id, rec) {
    try {
      var a = readLessons(), i = -1; a.forEach(function (L, k) { if (L && L.id === id) i = k; });
      if (i < 0) return false;
      a[i].aiMap = rec;
      localStorage.setItem(LKEY, JSON.stringify(a));
      try { window.dispatchEvent(new CustomEvent('am:aimap-saved', { detail: { lessonId: id } })); } catch (e) { warn(e); }
      return true;
    } catch (e) { warn(e); toast('Memoria piena: non riesco a salvare la mappa dell\u2019app. Elimina qualche lezione vecchia.'); return false; }
  }

  /* ===================== testo: pulizia e confronto ===================== */
  function words(s) { return String(s || '').split(/\s+/).filter(Boolean); }
  function shortLabel(s, max) {
    s = String(s || '').replace(/\s+/g, ' ').replace(/^[\d.\-)\s\u2022\u00b7]+/, '').replace(/[.:;,]+$/, '').trim();
    var w = words(s); if (w.length <= max) return s;
    return w.slice(0, max).join(' ').replace(/[,;:\s]+$/, '');
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  var STOP = {}; ('il lo la i gli le un uno una di a da in con su per tra fra e ed o ma che chi cui non era come del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle si se ha hanno anche piu molto suo sua suoi sue loro questo questa questi queste quello quella sono fu furono fra').split(' ').forEach(function (w) { STOP[w] = 1; });
  function stem(w) { if (/^\d+$/.test(w)) return w; return w.replace(/(mente|zione|zioni|ismo|isti|ista|ali|ale|are|ere|ire|[aeiou]+)$/, '').slice(0, 7) || w; }
  function stems(s) { var out = {}, n = 0; norm(s).split(' ').forEach(function (w) { if (w.length > 2 && !STOP[w]) { out[stem(w)] = 1; n++; } }); return n ? Object.keys(out) : []; }
  function sameText(a, b) { return norm(a) === norm(b); }

  /* ===================== mappa locale (senza AI) ===================== */
  function relationFor(title, i) {
    var t = norm(title);
    if (/defin|cos e|che cos|significa/.test(t)) return '\u00e8';
    if (/caus|perche|motiv/.test(t)) return 'ha come cause';
    if (/conseguenz|effett|risultat|impatt/.test(t)) return 'porta a';
    if (/esempi|esempio|casi/.test(t)) return 'ad esempio';
    if (/caratteristic|propriet|element|component|parti|struttur/.test(t)) return '\u00e8 fatto di';
    if (/storia|origin|nasc|fondaz/.test(t)) return 'ha origine';
    if (/territor|region|confin|geograf|clima|ambient|dove/.test(t)) return 'si colloca in';
    return i === 0 ? 'riguarda' : 'comprende';
  }
  function firstConcept(content, title) {
    var ss = String(content || '').split(/(?<=[.!?])\s+/);
    for (var i = 0; i < ss.length; i++) {
      var s = ss[i].trim(); if (s.length < 25) continue;
      var clause = s.split(/[,:;]| che | perch[eé] | quando /)[0];
      var lab = shortLabel(clause.length >= 18 ? clause : s, 7);
      if (lab && !sameText(lab, title)) return lab;
    }
    return '';
  }
  function buildLocal(L) {
    var nodes = [], root = 'r', used = {};
    nodes.push({ id: root, parentId: null, text: L.topic || 'Lezione', relation: '', colorIdx: 0 });
    used[norm(L.topic)] = 1;
    var terms = (L.keyTerms || []).map(function (k) { return String(k.term || '').trim(); }).filter(Boolean);
    var placed = {};
    (L.sections || []).slice(0, 7).forEach(function (s, i) {
      var title = shortLabel(s.title || ('Parte ' + (i + 1)), 7); if (!title || used[norm(title)]) return; used[norm(title)] = 1;
      var bid = 'b' + i, ci = (i % 6) + 1, text = norm((s.title || '') + ' ' + (s.content || ''));
      nodes.push({ id: bid, parentId: root, text: title, relation: relationFor(s.title, i), colorIdx: ci });
      var kids = [];
      terms.forEach(function (t) { var n = norm(t); if (n && !placed[n] && !used[n] && kids.length < 3 && text.indexOf(n) >= 0) { kids.push(shortLabel(t, 4)); placed[n] = 1; } });
      if (kids.length < 2) { var c = firstConcept(s.content, s.title); if (c && !used[norm(c)]) kids.push(c); }
      kids.forEach(function (k, j) { if (used[norm(k)]) return; used[norm(k)] = 1; nodes.push({ id: bid + '_' + j, parentId: bid, text: k, relation: j === 0 && placed[norm(k)] ? 'tra cui' : 'in particolare', colorIdx: ci }); });
    });
    var rest = terms.filter(function (t) { return !placed[norm(t)] && !used[norm(t)]; }).slice(0, 4);
    if (rest.length && nodes.length < 40) {
      nodes.push({ id: 'k', parentId: root, text: 'Parole chiave', relation: 'lessico', colorIdx: 6 });
      rest.forEach(function (t, j) { nodes.push({ id: 'k_' + j, parentId: 'k', text: shortLabel(t, 4), relation: 'termine', colorIdx: 6 }); });
    }
    return { title: L.topic || 'Mappa', nodes: nodes };
  }

  /* ===================== mappa con AI ===================== */
  function aiReady() { try { var A = window.AlgorAI; return !!(A && A.engines && A.engines().length); } catch (e) { return false; } }
  function aiName() { try { var A = window.AlgorAI, e = A.engines()[0]; return (A.nameOf && A.nameOf(e)) || 'AI'; } catch (x) { return 'AI'; } }
  function aiPrompt(L) {
    var secs = (L.sections || []).map(function (s, i) { return (i + 1) + '. ' + s.title + ': ' + s.content; }).join('\n').slice(0, 14000);
    var terms = (L.keyTerms || []).map(function (k) { return k.term + (k.definition ? ': ' + k.definition : ''); }).join('\n').slice(0, 3000);
    return 'Sei un esperto di didattica e di mappe concettuali (criteri di Novak). Costruisci la mappa concettuale della lezione qui sotto, in italiano, CHIARA, GERARCHICA e fedele al testo.\n' +
      'REGOLE:\n1. Un solo nodo radice (parentId null) con l\u2019argomento della lezione.\n2. Da 4 a 7 rami principali: le idee generali, nell\u2019ordine logico della lezione.\n3. Sotto ogni ramo da 1 a 4 sotto-nodi con concetti specifici; massimo 3 livelli.\n4. Ogni nodo: da 1 a 6 parole, concetto nominale (niente frasi intere).\n5. \"relation\": parola di legame di 1-3 parole sul collegamento verso il padre (per esempio \"\u00e8 un tipo di\", \"causa\", \"include\", \"porta a\", \"esempio di\"); mai vuoto tranne sulla radice.\n6. Usa SOLO fatti, nomi e date presenti nella lezione: non inventare nulla. Nessun concetto ripetuto.\n7. In tutto al massimo 30 nodi.\n' +
      'Rispondi SOLO con JSON: {"title":"...","nodes":[{"id":"n1","parentId":null,"text":"...","relation":""},{"id":"n2","parentId":"n1","text":"...","relation":"..."}]}\n\n' +
      'LEZIONE\nArgomento: ' + L.topic + '\n' + (L.intro || '') + '\n' + secs + '\nParole chiave:\n' + terms;
  }
  function normalizeAi(j, L) {
    if (!j || !Array.isArray(j.nodes) || j.nodes.length < 4) throw new Error('mappa AI non valida');
    var seen = {}, list = [];
    j.nodes.slice(0, 60).forEach(function (n, i) {
      if (!n || !String(n.text || '').trim()) return;
      var id = String(n.id == null ? 'x' + i : n.id); if (seen[id]) id = id + '_' + i; seen[id] = 1;
      list.push({ id: id, parentId: n.parentId == null || n.parentId === '' ? null : String(n.parentId), text: shortLabel(n.text, 9), relation: shortLabel(n.relation || '', 4) });
    });
    var byId = {}; list.forEach(function (n) { byId[n.id] = n; });
    var root = list.filter(function (n) { return !n.parentId || !byId[n.parentId]; })[0] || list[0];
    if (!root) throw new Error('mappa AI vuota');
    root.parentId = null; root.relation = ''; root.text = L.topic || root.text;
    list.forEach(function (n) { if (n !== root && (!n.parentId || !byId[n.parentId] || n.parentId === n.id)) n.parentId = root.id; });
    // niente cicli e al massimo tre livelli: chi sta troppo in fondo si riporta al nonno
    function depth(n) { var d = 0, c = n, g = 0; while (c.parentId && g++ < 30) { c = byId[c.parentId]; if (!c) return 99; d++; } return g >= 30 ? 99 : d; }
    list.forEach(function (n) { if (n === root) return; var d = depth(n); if (d >= 99) n.parentId = root.id; });
    list.forEach(function (n) { if (n === root) return; var g = 0; while (depth(n) > 3 && g++ < 5) n.parentId = byId[n.parentId].parentId || root.id; });
    var kids = list.filter(function (n) { return n.parentId === root.id; });
    if (kids.length < 2) throw new Error('mappa AI senza rami');
    var pal = 6; try { pal = Math.max(1, window.VSApp.palette.length - 1); } catch (e) { warn(e); }
    var ci = {}; kids.forEach(function (k, i) { ci[k.id] = (i % pal) + 1; });
    function branch(n) { var c = n, g = 0; while (c.parentId && c.parentId !== root.id && g++ < 10) c = byId[c.parentId]; return c; }
    list.forEach(function (n) { n.colorIdx = n === root ? 0 : (ci[branch(n).id] || 1); });
    return { title: String(j.title || L.topic || 'Mappa').slice(0, 90), nodes: list };
  }
  async function buildAI(L) {
    if (!aiReady()) throw new Error('NO_AI');
    var raw = await window.AlgorAI.ask(aiPrompt(L), { json: true, temperature: 0.3 });
    return normalizeAi(typeof raw === 'string' ? JSON.parse(raw) : raw, L);
  }

  /* ===================== crea e salva (una volta per lezione, in coda) ===================== */
  var pending = {};
  function isStale(L) { return !!(L && L.aiMap && L.aiMap.h !== hashLesson(L)); }
  // opts: force = rifà anche se c'è; localOnly = non usa l'AI
  function ensure(id, opts) {
    opts = opts || {};
    var L = lessonById(id); if (!L) return Promise.resolve(null);
    if (L.aiMap && L.aiMap.v === VER && !opts.force) return Promise.resolve(L.aiMap);
    if (pending[id]) return pending[id];
    pending[id] = (async function () {
      var m = null, engine = 'locale', note = '';
      if (!opts.localOnly && aiReady()) {
        try { m = await buildAI(L); engine = aiName(); }
        catch (e) { m = null; note = 'L\u2019AI non ha risposto: mappa costruita sul dispositivo.'; warn(e); }
      }
      if (!m) m = buildLocal(L);
      var rec = { v: VER, title: m.title, nodes: m.nodes, engine: engine, at: Date.now(), h: hashLesson(L), note: note };
      storeMap(id, rec);
      return rec;
    })().then(function (r) { delete pending[id]; return r; }, function (e) { delete pending[id]; throw e; });
    return pending[id];
  }

  /* ===================== lezioni nuove: la mappa nasce da sola ===================== */
  var known = {}; readLessons().forEach(function (L) { if (L && L.id) known[L.id] = 1; });
  var queue = [], draining = false, scanTimer = 0, RECENT_MS = 30 * 60 * 1000;
  function stamp(L) { var x = L.createdAt || L.updatedAt || L.at, t = typeof x === 'number' ? x : Date.parse(x); return isNaN(t) ? Date.now() : t; }
  function scanNew() {
    readLessons().forEach(function (L) {
      if (!L || !L.id || known[L.id]) return;
      known[L.id] = 1;
      if (L.aiMap || Date.now() - stamp(L) > RECENT_MS) return;   // arrivata da un altro dispositivo o vecchia: si fa a richiesta
      queue.push(L.id);
    });
    drain();
  }
  async function drain() {
    if (draining) return; draining = true;
    try { while (queue.length) { var id = queue.shift(); try { await ensure(id); } catch (e) { warn(e); } await new Promise(function (r) { setTimeout(r, 600); }); } }
    finally { draining = false; }
  }
  window.addEventListener('am:lessons-changed', function () { clearTimeout(scanTimer); scanTimer = setTimeout(scanNew, 2500); });

  /* ===================== la «nostra» mappa ===================== */
  function handNodes(rec) {
    var nodes = [], root = 'h', st = rec.structure;
    if (window.VSHandTree) {
      var k = 0;
      (function walk(n, pid) { var id = pid ? 'h' + (k++) : root; nodes.push({ id: id, parentId: pid, text: n.t, relation: n.rel }); n.kids.forEach(function (c) { walk(c, id); }); })(window.VSHandTree(st, rec.text, rec.topic), null);
      return nodes;
    }
    if (st && (st.rami || []).length) {
      nodes.push({ id: root, parentId: null, text: String(st.centro || rec.topic || 'Mappa'), relation: '' });
      st.rami.slice(0, 10).forEach(function (r, i) {
        var bid = 'hb' + i; nodes.push({ id: bid, parentId: root, text: String(r.titolo || '').slice(0, 90) || 'Idea', relation: String(r.collegamento || '') });
        (r.figli || []).slice(0, 8).forEach(function (f, j) { nodes.push({ id: bid + '_' + j, parentId: bid, text: String(f).slice(0, 90), relation: '' }); });
      });
      (st.altri || []).slice(0, 8).forEach(function (f, j) { nodes.push({ id: 'ha' + j, parentId: root, text: String(f).slice(0, 90), relation: '' }); });
      return nodes;
    }
    var lines = String(rec.text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l.length > 1; }).slice(0, 60);
    if (!lines.length) return [];
    nodes.push({ id: root, parentId: null, text: String(rec.topic || 'Mappa'), relation: '' });
    lines.forEach(function (l, i) { nodes.push({ id: 'hl' + i, parentId: root, text: l.slice(0, 90), relation: '' }); });
    return nodes;
  }
  function dateIt(t) { var d = new Date(t || 0); return isNaN(d) ? '' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }); }
  function ourMaps(L) {
    var out = [];
    try { (window.VSApp && window.VSApp.library ? window.VSApp.library() : []).forEach(function (m) { if (m && m.lessonId === L.id && m.nodes && m.nodes.length > 1) out.push({ key: 'map:' + m.id, kind: 'digitale', label: 'Mappa digitale \u00b7 ' + dateIt(m.at), at: m.at || 0, nodes: m.nodes }); }); } catch (e) { warn(e); }
    try { var s = window.VSApp && window.VSApp.state; if (s && s.lessonId === L.id && !s.mapId && s.nodes && s.nodes.length > 1) out.push({ key: 'map:current', kind: 'digitale', label: 'Mappa aperta ora', at: Date.now(), nodes: s.nodes }); } catch (e) { warn(e); }
    try {
      var hw = JSON.parse(localStorage.getItem(HWKEY) || '[]'); if (!Array.isArray(hw)) hw = [];
      hw.forEach(function (r) { if (r && r.kind === 'map' && r.lessonId === L.id) { var n = handNodes(r); if (n.length > 1) out.push({ key: 'hw:' + r.id, kind: 'a mano', label: 'Mappa a mano \u00b7 ' + dateIt(r.at), at: r.at || 0, nodes: n }); } });
    } catch (e) { warn(e); }
    return out.sort(function (a, b) { return (b.kind === 'a mano') - (a.kind === 'a mano') || b.at - a.at; });
  }

  /* ===================== confronto ===================== */
  function flatten(nodes) {
    var byId = {}, items = [];
    (nodes || []).forEach(function (n) { if (n && n.id != null) byId[n.id] = { id: n.id, parentId: n.parentId == null ? null : n.parentId, text: String(n.text || ''), relation: String(n.relation || ''), kids: [], toks: null }; });
    var root = null;
    Object.keys(byId).forEach(function (k) { var n = byId[k]; if (n.parentId != null && byId[n.parentId]) byId[n.parentId].kids.push(n); else if (!root) root = n; else { n.parentId = null; } });
    if (!root) return { root: null, items: [] };
    (function walk(n, d, parent) { n.depth = d; n.parent = parent; n.toks = stems(n.text); if (d > 0) items.push(n); n.kids.forEach(function (k) { walk(k, d + 1, n); }); })(root, 0, null);
    return { root: root, items: items };
  }
  function simScore(A, B) {
    if (!A.length || !B.length) return 0;
    var set = {}; B.forEach(function (x) { set[x] = 1; });
    var inter = 0; A.forEach(function (x) { if (set[x]) inter++; });
    if (!inter) return 0;
    var cov = inter / Math.min(A.length, B.length), jac = inter / (A.length + B.length - inter);
    return 0.6 * cov + 0.4 * jac;
  }
  // 1.0.75: un concetto c'è se le sue parole compaiono OVUNQUE nella nostra mappa, oppure se l'AI lo riconosce
  function compare(appNodes, ourNodes, ai) {
    var A = flatten(appNodes), O = flatten(ourNodes), cand = [];
    A.items.forEach(function (a) { O.items.forEach(function (o) { var s = simScore(a.toks, o.toks); if (s >= 0.55) cand.push({ a: a, o: o, s: s }); }); });
    cand.sort(function (x, y) { return y.s - x.s; });
    var usedA = {}, usedO = {}, pairs = [];
    cand.forEach(function (c) { if (usedA[c.a.id] || usedO[c.o.id]) return; usedA[c.a.id] = c.o; usedO[c.o.id] = c.a; pairs.push(c); });
    var bag = {}, byO = {};
    O.items.forEach(function (o) { byO[o.id] = o; o.toks.forEach(function (t) { bag[t] = o; }); });
    A.items.forEach(function (a) {
      if (usedA[a.id]) return;
      var hit = a.toks.filter(function (t) { return bag[t]; });
      var o = ai && byO[ai[a.id]] ? byO[ai[a.id]] : (hit.length && hit.length >= Math.ceil(a.toks.length / 2) ? bag[hit[0]] : null);
      if (o) { usedA[a.id] = o; usedO[o.id] = a; pairs.push({ a: a, o: o }); }
    });
    var onlyApp = A.items.filter(function (a) { return !usedA[a.id]; }), onlyOurs = O.items.filter(function (o) { return !usedO[o.id]; });
    var branches = A.items.filter(function (a) { return a.depth === 1; }).map(function (b) {
      var kids = b.kids, hit = kids.filter(function (k) { return usedA[k.id]; }).length, self = !!usedA[b.id];
      var status = (self && !kids.length) || (kids.length && hit >= Math.ceil(kids.length / 2)) ? 'ok' : (self || hit) ? 'part' : 'miss';
      return { node: b, status: status, hit: hit, total: kids.length };
    });
    return { pairs: pairs, onlyApp: onlyApp, onlyOurs: onlyOurs, usedA: usedA, usedO: usedO, aTotal: A.items.length, oTotal: O.items.length, cov: A.items.length ? Math.round(100 * pairs.length / A.items.length) : 0, branches: branches, A: A, O: O };
  }

  var aiCache = {}, aiWait = {};
  function aiMatch(key, appNodes, ourNodes) {
    if (aiCache[key] || aiWait[key] || !aiReady()) return;
    aiWait[key] = 1;
    var list = function (n) { return JSON.stringify(n.map(function (x) { return [x.id, x.text]; })); };
    var p = 'Confronta due mappe concettuali di un bambino. Per ogni concetto di A indica il riquadro di B che dice la stessa cosa (sinonimi, parole singole, errori di ortografia o di lettura valgono). Un titolo di ramo è presente se B ne contiene gli esempi. Non inventare corrispondenze.\nA=' + list(appNodes) + '\nB=' + list(ourNodes) + '\nRispondi SOLO con JSON: {"match":[["idA","idB"]]}';
    Promise.resolve(window.AlgorAI.ask(p, { json: true, temperature: 0 })).then(function (raw) {
      var j = typeof raw === 'string' ? JSON.parse(raw) : raw, m = {};
      (j.match || []).forEach(function (x) { m[x[0]] = x[1]; });
      aiCache[key] = m; view();
    }).catch(warn);
  }

  /* ===================== finestra di confronto ===================== */
  var CSS = '#vs-aimap .amc-sel{width:100%;margin:0 0 10px}#vs-aimap .amc-tabs{display:flex;gap:6px;margin:10px 0}#vs-aimap .amc-tabs button{flex:1;min-height:44px;border-radius:12px;border:1px solid rgba(127,127,127,.4);background:rgba(127,127,127,.1);color:inherit;font-weight:700;font-size:14px;cursor:pointer}#vs-aimap .amc-tabs button[aria-selected=true]{background:#2563eb;color:#fff;border-color:#2563eb}' +
    '#vs-aimap .amc-score{display:flex;align-items:center;gap:12px;margin:6px 0}#vs-aimap .amc-score b{font-weight:800;font-size:34px;line-height:1;}#vs-aimap .amc-bar{height:10px;border-radius:6px;background:rgba(127,127,127,.25);overflow:hidden;margin:4px 0 10px}#vs-aimap .amc-bar i{display:block;height:100%;background:#16a34a}' +
    '#vs-aimap .amc-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}#vs-aimap .amc-chip{padding:5px 10px;border-radius:999px;font-weight:700;font-size:13px;background:rgba(127,127,127,.15)}#vs-aimap .amc-h{margin:14px 0 6px;font-weight:800;font-size:15px;}' +
    '#vs-aimap .amc-list,#vs-aimap .amc-tree{list-style:none;margin:0;padding:0}#vs-aimap .amc-tree ul{list-style:none;margin:2px 0 2px 16px;padding:0 0 0 10px;border-left:2px solid rgba(127,127,127,.3)}' +
    '#vs-aimap .amc-row{display:flex;gap:8px;align-items:flex-start;padding:5px 0;line-height:1.35}#vs-aimap .amc-mark{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:12px;line-height:1;color:#fff}' +
    '#vs-aimap .amc-mark.ok{background:#16a34a}#vs-aimap .amc-mark.miss{background:#d97706}#vs-aimap .amc-mark.extra{background:#2563eb}#vs-aimap .amc-mark.part{background:#ca8a04}' +
    '#vs-aimap .amc-rel{opacity:.7;font-style:italic;font-size:12.5px}#vs-aimap .amc-ctx{opacity:.7;font-size:12.5px}#vs-aimap .amc-note{opacity:.8;font-size:13px;margin:8px 0}#vs-aimap .amc-warn{border:1px solid #d97706;border-radius:12px;padding:8px 10px;margin:8px 0;font-size:14px}' +
    '#vs-aimap .amc-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#vs-aimap .amc-actions .btn{flex:1 1 150px;min-height:44px}#vs-aimap details{margin:8px 0}#vs-aimap summary{cursor:pointer;font-weight:800;min-height:32px}';
  var S = { lessonId: null, ourKey: null, tab: 'cmp', busy: false, el: null };

  function ensureModal() {
    if (S.el) return S.el;
    var st = document.createElement('style'); st.id = 'vs-aimap-css'; st.textContent = CSS; document.head.appendChild(st);
    var el = document.createElement('div'); el.className = 'modal-backdrop'; el.id = 'vs-aimap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Confronto tra la mappa dell\u2019app e la nostra');
    el.innerHTML = '<div class="modal-card"><div class="modal-header"><h2>Mappa dell\u2019app e la nostra</h2><button type="button" class="btn btn-icon" data-amc="close" aria-label="Chiudi">\u2715</button></div><div class="modal-body" id="amc-body"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', onClick); el.addEventListener('change', onChange);
    el.addEventListener('mousedown', function (e) { if (e.target === el) close(); });
    S.el = el; return el;
  }
  function close() { if (S.el) S.el.classList.remove('open'); }
  function tree(f, usedMap, kind) {
    function li(n) {
      var hit = usedMap[n.id], cls = hit ? 'ok' : (kind === 'app' ? 'miss' : 'extra'), sym = hit ? '\u2713' : (kind === 'app' ? '\u25cb' : '+');
      return '<li><div class="amc-row"><span class="amc-mark ' + cls + '" aria-hidden="true">' + sym + '</span><span><span>' + esc(n.text) + '</span>' + (n.relation && kind === 'app' ? ' <span class="amc-rel">(' + esc(n.relation) + ')</span>' : '') + '<span class="sr-only" style="position:absolute;left:-9999px"> ' + (hit ? 'presente anche nell\u2019altra mappa' : (kind === 'app' ? 'manca nella nostra' : 'solo nella nostra')) + '</span></span></div>' + (n.kids.length ? '<ul>' + n.kids.map(li).join('') + '</ul>' : '') + '</li>';
    }
    return f.root ? '<ul class="amc-tree">' + f.root.kids.map(li).join('') + '</ul>' : '<p class="amc-note">Mappa vuota.</p>';
  }
  function view() {
    var body = document.getElementById('amc-body'); if (!body) return;
    var lessons = readLessons().filter(function (L) { return L && L.id; });
    if (!lessons.length) { body.innerHTML = '<p>Prima serve una lezione: creala dallo Scanner o da un argomento, poi torna qui.</p>'; return; }
    var L = lessons.filter(function (x) { return x.id === S.lessonId; })[0] || lessons[0]; S.lessonId = L.id;
    var h = '<select id="amc-lesson" class="form-control amc-sel" aria-label="Lezione">' + lessons.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === L.id ? ' selected' : '') + '>' + esc(x.topic || 'Lezione') + '</option>'; }).join('') + '</select>';
    var M = L.aiMap;
    if (S.busy) { body.innerHTML = h + '<p role="status"><b>Sto costruendo la mappa dell\u2019app\u2026</b><br><span class="amc-note">' + (aiReady() ? 'Uso il motore AI: pu\u00f2 volerci qualche secondo.' : 'La costruisco sul dispositivo.') + '</span></p>'; return; }
    if (!M) { body.innerHTML = h + '<p>Questa lezione non ha ancora la mappa dell\u2019app.</p><div class="amc-actions"><button type="button" class="btn btn-primary" data-amc="make">Crea la mappa dell\u2019app</button></div>'; return; }
    var ours = ourMaps(L); if (!ours.some(function (o) { return o.key === S.ourKey; })) S.ourKey = ours[0] ? ours[0].key : null;
    var cur = ours.filter(function (o) { return o.key === S.ourKey; })[0] || null;
    var info = '<p class="amc-note">Mappa dell\u2019app: ' + (M.engine === 'locale' ? 'costruita sul dispositivo, senza AI' : 'creata con ' + esc(M.engine)) + ' \u00b7 ' + dateIt(M.at) + '.' + (M.note ? ' ' + esc(M.note) : '') + '</p>';
    var stale = isStale(L) ? '<div class="amc-warn">La lezione \u00e8 stata modificata dopo la creazione di questa mappa. <button type="button" class="btn" data-amc="regen">Aggiorna la mappa</button></div>' : '';
    var tabs = '<div class="amc-tabs" role="tablist"><button type="button" role="tab" data-amc="tab:cmp" aria-selected="' + (S.tab === 'cmp') + '">Confronto</button><button type="button" role="tab" data-amc="tab:app" aria-selected="' + (S.tab === 'app') + '">Dell\u2019app</button><button type="button" role="tab" data-amc="tab:our" aria-selected="' + (S.tab === 'our') + '">La nostra</button></div>';
    var sel = ours.length > 1 ? '<label class="amc-note" for="amc-our">La nostra mappa:</label><select id="amc-our" class="form-control amc-sel">' + ours.map(function (o) { return '<option value="' + esc(o.key) + '"' + (o.key === S.ourKey ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') + '</select>' : (cur ? '<p class="amc-note">La nostra mappa: ' + esc(cur.label) + '.</p>' : '');
    var ck = cur ? L.id + '|' + M.at + '|' + cur.key + '|' + cur.nodes.map(function (n) { return n.text; }).join('|') : '';
    if (cur) aiMatch(ck, M.nodes, cur.nodes);
    var C = cur ? compare(M.nodes, cur.nodes, aiCache[ck]) : null, A = C ? C.A : flatten(M.nodes), main = '';
    if (S.tab === 'app') main = '<p class="amc-note">' + (C ? 'Il segno \u2713 indica i concetti che avete anche voi, \u25cb quelli che nella vostra mappa non ci sono.' : 'Ecco la mappa che l\u2019app ha costruito dalla lezione.') + '</p>' + tree(A, C ? C.usedA : {}, 'app');
    else if (S.tab === 'our') main = C ? '<p class="amc-note">Il segno \u2713 indica i concetti presenti anche nella mappa dell\u2019app, + quelli che l\u2019app non ha.</p>' + tree(C.O, C.usedO, 'our') : '<p>Non c\u2019\u00e8 ancora una mappa vostra per questa lezione.</p>';
    else if (!C) main = '<p><b>Non c\u2019\u00e8 ancora una mappa vostra per questa lezione.</b><br>Fate la mappa nello Studio (pulsante \u00abMappa\u00bb della lezione) oppure disegnatela a mano e fotografatela; poi tornate qui per il confronto.</p>';
    else {
      var ctx = function (n) { return n.parent && n.parent.depth > 0 ? '<span class="amc-ctx"> \u00b7 in \u00ab' + esc(n.parent.text) + '\u00bb</span>' : ''; };
      main = '<div class="amc-score"><b>' + C.cov + '%</b><span>dei concetti della mappa dell\u2019app sono anche nella nostra</span></div><div class="amc-bar"><i style="width:' + C.cov + '%"></i></div>' +
        '<div class="amc-chips"><span class="amc-chip">In comune: ' + C.pairs.length + '</span><span class="amc-chip">Mancano nella nostra: ' + C.onlyApp.length + '</span><span class="amc-chip">Solo nella nostra: ' + C.onlyOurs.length + '</span></div>' +
        '<h3 class="amc-h">Rami principali</h3><ul class="amc-list">' + C.branches.map(function (b) { return '<li class="amc-row"><span class="amc-mark ' + b.status + '" aria-hidden="true">' + (b.status === 'ok' ? '\u2713' : b.status === 'part' ? '~' : '\u25cb') + '</span><span>' + esc(b.node.text) + ' <span class="amc-ctx">' + (b.status === 'ok' ? 'presente' : b.status === 'part' ? 'in parte' : 'manca') + (b.total ? ' \u00b7 ' + b.hit + ' di ' + b.total + ' dettagli' : '') + '</span></span></li>'; }).join('') + '</ul>' +
        '<h3 class="amc-h">Mancano nella nostra (' + C.onlyApp.length + ')</h3>' + (C.onlyApp.length ? '<ul class="amc-list">' + C.onlyApp.map(function (n) { return '<li class="amc-row"><span class="amc-mark miss" aria-hidden="true">\u25cb</span><span>' + esc(n.text) + ctx(n) + '</span></li>'; }).join('') + '</ul>' : '<p class="amc-note">Niente: la nostra mappa ha tutti i concetti dell\u2019app.</p>') +
        '<h3 class="amc-h">Solo nella nostra (' + C.onlyOurs.length + ')</h3>' + (C.onlyOurs.length ? '<ul class="amc-list">' + C.onlyOurs.map(function (n) { return '<li class="amc-row"><span class="amc-mark extra" aria-hidden="true">+</span><span>' + esc(n.text) + ctx(n) + '</span></li>'; }).join('') + '</ul><p class="amc-note">Non \u00e8 per forza un errore: pu\u00f2 essere un dettaglio in pi\u00f9 oppure qualcosa da ricontrollare sulla lezione.</p>' : '<p class="amc-note">Niente di aggiuntivo.</p>') +
        '<details><summary>In comune (' + C.pairs.length + ')</summary><ul class="amc-list">' + C.pairs.map(function (p) { return '<li class="amc-row"><span class="amc-mark ok" aria-hidden="true">\u2713</span><span>' + esc(p.a.text) + (sameText(p.a.text, p.o.text) ? '' : ' <span class="amc-ctx">\u2194 ' + esc(p.o.text) + '</span>') + '</span></li>'; }).join('') + '</ul></details>' +
        '<p class="amc-note">Il confronto legge le parole dei riquadri, non i collegamenti: un concetto scritto in modo molto diverso pu\u00f2 risultare \u00abmancante\u00bb anche se c\u2019\u00e8.</p>';
    }
    body.innerHTML = h + info + stale + sel + tabs + main + '<div class="amc-actions"><button type="button" class="btn" data-amc="regen">' + (aiReady() ? 'Rigenera con AI' : 'Rigenera la mappa') + '</button><button type="button" class="btn" data-amc="studio">Aprila nello Studio</button><button type="button" class="btn btn-primary" data-amc="close">Chiudi</button></div>';
  }
  async function run(force) {
    S.busy = true; view();
    try { await ensure(S.lessonId, { force: !!force }); } catch (e) { warn(e); toast('Non sono riuscito a costruire la mappa'); }
    S.busy = false; view();
  }
  function openStudio() {
    var L = lessonById(S.lessonId); if (!L || !L.aiMap || !window.VSApp) return;
    var title = (L.topic || L.aiMap.title) + ' (mappa dell\u2019app)', ex = null;
    try { ex = window.VSApp.library().filter(function (m) { return m.title === title && !m.lessonId; })[0]; } catch (e) { warn(e); }
    if (!(ex && window.VSApp.openSavedMap(ex.id))) {
      var p = 'ap' + Date.now().toString(36) + '_';
      window.VSApp.loadMap(title, L.aiMap.nodes.map(function (n) { return { id: p + n.id, parentId: n.parentId == null ? null : p + n.parentId, text: n.text, relation: n.relation || '', colorIdx: n.colorIdx || 0, x: 0, y: 0 }; }), null);
    }
    close(); try { if (window.VSShell && !document.body.classList.contains('kids-on')) window.VSShell.go('studio'); } catch (e) { warn(e); }
    toast('Mappa dell\u2019app aperta: la tua copia si salva a parte');
  }
  function onClick(e) {
    var b = e.target.closest('[data-amc]'); if (!b) return; var k = b.getAttribute('data-amc');
    if (k === 'close') close();
    else if (k === 'make') run(false);
    else if (k === 'regen') run(true);
    else if (k === 'studio') openStudio();
    else if (k.indexOf('tab:') === 0) { S.tab = k.slice(4); view(); }
  }
  function onChange(e) {
    if (e.target.id === 'amc-lesson') { S.lessonId = e.target.value; S.ourKey = null; var L = lessonById(S.lessonId); if (L && !L.aiMap) run(false); else view(); }
    else if (e.target.id === 'amc-our') { S.ourKey = e.target.value; view(); }
  }
  // opts: { lessonId, ourKey }
  function openCompare(opts) {
    opts = opts || {}; var el = ensureModal();
    var cur = null; try { cur = (window.VSCore && window.VSCore.current && window.VSCore.current()) || null; } catch (e) { warn(e); }
    var sid = null; try { sid = window.VSApp && window.VSApp.state && window.VSApp.state.lessonId; } catch (e) { warn(e); }
    S.lessonId = opts.lessonId || sid || (cur && cur.id) || (readLessons()[0] || {}).id || null;
    S.ourKey = opts.ourKey || null; S.tab = 'cmp'; S.busy = false;
    el.classList.add('open'); view();
    var L = lessonById(S.lessonId); if (L && !L.aiMap) run(false);
  }

  /* ===================== pulsante nello Studio ===================== */
  function addButton() {
    if (document.getElementById('btn-map-compare')) return;
    var anchor = document.getElementById('btn-map-hand') || document.getElementById('btn-print-map-quick'); if (!anchor || !anchor.parentNode) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tool-btn'; b.id = 'btn-map-compare';
    b.title = 'Confronta la nostra mappa con quella dell\u2019app'; b.setAttribute('aria-label', 'Confronta la nostra mappa con quella dell\u2019app');
    b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="11" height="11" rx="2"/><rect x="10" y="9" width="11" height="11" rx="2"/></svg><span class="hide-mobile">Confronta</span>';
    b.addEventListener('click', function () { openCompare({}); });
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();

  window.VSAIMap = { openCompare: openCompare, ensure: ensure, get: function (id) { var L = lessonById(id); return L && L.aiMap || null; }, isStale: function (id) { return isStale(lessonById(id)); },
    _: { buildLocal: buildLocal, normalizeAi: normalizeAi, compare: compare, flatten: flatten, stems: stems, handNodes: handNodes, hashLesson: hashLesson, ourMaps: ourMaps, simScore: simScore } };
})();
