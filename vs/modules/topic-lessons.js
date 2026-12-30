/* Vortex Study — «Lezione da un argomento» (1.0.51).
   Poche parole + livello scolastico: l'app cerca su fonti LIBERE (Wikipedia, Wikibooks, Wikiversità, licenza CC BY-SA),
   propone le fonti, divide il materiale in più lezioni se l'argomento è vasto e passa ogni parte dal motore delle lezioni
   dello Scanner (AI se disponibile, altrimenti locale) con controllo qualità. Ogni lezione porta la fonte e il link.
   Non preleva contenuti da siti con diritti riservati (es. Skuola.net): per quelli c'è solo il collegamento di ricerca. */
(function () {
  'use strict';
  var esc = window.VSEsc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LS_LEVEL = 'vs_topic_level_v1', MAX_LESSONS = 8, LICENSE = 'CC BY-SA';

  var LEVELS = [
    { id: 'primaria', label: 'Scuola primaria', aud: 'un bambino della scuola primaria (6-10 anni): parole semplici, frasi brevissime, esempi concreti', hardMax: 34, parens: true, chunk: 1700 },
    { id: 'medie', label: 'Scuola secondaria di primo grado (medie)', aud: 'un ragazzo delle scuole medie (11-13 anni): linguaggio chiaro, termini nuovi spiegati subito', hardMax: 52, parens: true, chunk: 2600 },
    { id: 'superiori', label: 'Scuola secondaria di secondo grado (superiori)', aud: 'uno studente delle scuole superiori (14-19 anni): linguaggio preciso, termini tecnici spiegati', hardMax: 90, parens: false, chunk: 3600 },
    { id: 'universita', label: 'Università', aud: 'uno studente universitario: rigore, completezza e terminologia specialistica', hardMax: 200, parens: false, chunk: 5000 }
  ];
  var SOURCES = [
    { host: 'it.wikipedia.org', site: 'Wikipedia', max: 5, minWords: 250 },
    { host: 'it.wikibooks.org', site: 'Wikibooks', max: 3, minWords: 500 },
    { host: 'it.wikiversity.org', site: 'Wikiversità', max: 3, minWords: 500 }
  ];
  var SKIP = /^(note|bibliografia|voci correlate|altri progetti|collegamenti esterni|galleria( d.immagini)?|riferimenti|fonti|per approfondire|vedi anche|filmografia|discografia|onorificenze|note e riferimenti|letture consigliate|esercizi)$/i;

  var S = { lvl: LEVELS[1], q: '', found: [], picked: {}, plan: [], truncated: false, cancel: false, busy: false, made: [] };
  var noWorker = false;

  function $(id) { return document.getElementById(id); }
  function toast(m) { try { window.VSApp && VSApp.toast ? VSApp.toast(m) : null; } catch (e) { /* ok */ } }
  function levelById(id) { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i]; return LEVELS[1]; }

  /* ---------- rete: Worker per Wikipedia (se c'è), altrimenti diretto con origin=* ---------- */
  function workerBase() {
    try {
      var c = window.AlgorAI && window.AlgorAI.config;
      var u = String((c && c.proxyUrl) || (window.VS_SYNC_DEFAULT && window.VS_SYNC_DEFAULT.url) || '').trim().replace(/\/+$/, '');
      return /^https:\/\//.test(u) ? u : '';
    } catch (e) { return ''; }
  }
  function fetchT(url, ms) {
    var ac = new AbortController(), to = setTimeout(function () { ac.abort(); }, ms || 12000);
    return fetch(url, { signal: ac.signal }).finally(function () { clearTimeout(to); });
  }
  function wikiGet(host, params) {
    var qs = new URLSearchParams(Object.assign({ action: 'query', format: 'json', formatversion: '2' }, params)).toString();
    var direct = 'https://' + host + '/w/api.php?' + qs + '&origin=*';
    var w = workerBase();
    var viaWorker = w && !noWorker && host === 'it.wikipedia.org';
    var first = viaWorker ? fetchT(w + '/v1/wiki?host=' + host + '&kind=api&' + qs).then(function (r) { if (!r.ok) throw new Error('worker ' + r.status); return r.json(); }) : Promise.reject(0);
    return first.catch(function () { if (viaWorker) noWorker = true; return fetchT(direct).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); });
  }
  function strip(h) { return String(h || '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/\s+/g, ' ').trim(); }

  function searchAll(q) {
    return Promise.all(SOURCES.map(function (src) {
      return wikiGet(src.host, { list: 'search', srsearch: q, srlimit: '8', srprop: 'snippet|wordcount', srnamespace: '0' }).then(function (j) {
        var rows = (j && j.query && j.query.search) || [];
        return rows.filter(function (x) { return (x.wordcount || 0) >= src.minWords && !/\(disambigua\)/i.test(x.title) && !/pu[oò] riferirsi|disambigu/i.test(strip(x.snippet)); })
          .slice(0, src.max).map(function (x) { return { host: src.host, site: src.site, title: x.title, snippet: strip(x.snippet), words: x.wordcount || 0 }; });
      }).catch(function () { return []; });
    })).then(function (lists) { return [].concat.apply([], lists); });
  }
  function getText(src) {
    return wikiGet(src.host, { prop: 'extracts|info', inprop: 'url', explaintext: '1', exsectionformat: 'wiki', titles: src.title, redirects: '1' }).then(function (j) {
      var p = j && j.query && j.query.pages && j.query.pages[0];
      if (!p || p.missing || !p.extract) return null;
      return { text: p.extract, url: /^https:\/\//.test(p.fullurl || '') ? p.fullurl : 'https://' + src.host + '/wiki/' + encodeURIComponent(src.title.replace(/ /g, '_')) };
    });
  }

  /* ---------- testo → sezioni → parti ---------- */
  function clean(t) {
    return String(t || '').replace(/\[\s*\d+\s*\]/g, '').replace(/\[\s*modifica[^\]]*\]/gi, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function parseSections(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), out = [], cur = { title: 'Introduzione', body: [] };
    for (var i = 0; i < lines.length; i++) {
      var m = /^(={2,6})\s*(.+?)\s*\1\s*$/.exec(lines[i]);
      if (m) { if (m[1].length === 2) { out.push(cur); cur = { title: m[2], body: [] }; } else cur.body.push(m[2] + '.'); continue; }
      cur.body.push(lines[i]);
    }
    out.push(cur);
    return out.map(function (s) { return { title: s.title, body: clean(s.body.join('\n')) }; }).filter(function (s) { return s.body.length >= 60 && !SKIP.test(s.title); });
  }
  function words(s) { return (String(s).match(/\S+/g) || []).length; }
  function simplify(body, lvl) {
    var t = body;
    if (lvl.parens) t = t.replace(/\s*\([^()]{0,220}\)/g, '');
    var out = [], paras = t.split('\n');
    for (var p = 0; p < paras.length; p++) {
      var sents = paras[p].split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý«"'0-9])/), keep = [];
      for (var k = 0; k < sents.length; k++) if (words(sents[k]) <= lvl.hardMax) keep.push(sents[k]);
      if (keep.length) out.push(keep.join(' '));
    }
    var res = out.join('\n');
    return res.length >= body.length * 0.5 ? res : body;   // se si buttasse via troppo, meglio il testo intero
  }
  function baseTitle(t) { return String(t || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || String(t || ''); }
  function planFor(sources, lvl) {
    var plan = [], truncated = false;
    sources.forEach(function (src) {
      var secs = parseSections(src.text).map(function (s) { return { title: s.title, body: simplify(s.body, lvl) }; }).filter(function (s) { return s.body.length >= 60; });
      var units = [];
      secs.forEach(function (s) {
        if (s.body.length <= lvl.chunk * 1.5) { units.push(s); return; }
        var paras = s.body.split('\n').filter(Boolean), acc = '', k = 1;
        paras.forEach(function (p) {
          if (acc && acc.length + p.length > lvl.chunk) { units.push({ title: s.title + (k > 1 ? ' (' + k + ')' : ''), body: acc }); acc = ''; k++; }
          acc += (acc ? '\n' : '') + p;
        });
        if (acc) units.push({ title: s.title + (k > 1 ? ' (' + k + ')' : ''), body: acc });
      });
      var chunks = [], cur = null;
      units.forEach(function (u) {
        if (!cur) { cur = { titles: [u.title], body: u.body }; return; }
        if (cur.body.length + u.body.length <= lvl.chunk) { cur.titles.push(u.title); cur.body += '\n\n' + u.body; }
        else { chunks.push(cur); cur = { titles: [u.title], body: u.body }; }
      });
      if (cur) chunks.push(cur);
      if (chunks.length > 1) {
        var last = chunks[chunks.length - 1], prev = chunks[chunks.length - 2];
        if (last.body.length < lvl.chunk * 0.35 && prev.body.length + last.body.length <= lvl.chunk * 1.4) { prev.titles = prev.titles.concat(last.titles); prev.body += '\n\n' + last.body; chunks.pop(); }
      }
      chunks.forEach(function (c, i) { plan.push({ src: src, base: baseTitle(src.title), part: i + 1, of: chunks.length, sections: c.titles, text: c.body }); });
    });
    if (plan.length > MAX_LESSONS) { plan.length = MAX_LESSONS; truncated = true; }
    plan.forEach(function (p) {
      p.topic = (p.of > 1 ? p.base + ' (' + p.part + '/' + p.of + ') · ' + p.sections[0] : p.base).slice(0, 90);
    });
    return { plan: plan, truncated: truncated };
  }

  /* ---------- interfaccia ---------- */
  var CSS = '#modal-topic .tp-note{font-size:.82rem;color:var(--text-muted,#94a3b8);line-height:1.45;margin:4px 0}' +
    '#modal-topic .tp-row{display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid var(--border,#334155);border-radius:12px;margin:6px 0;cursor:pointer}' +
    '#modal-topic .tp-row input{margin-top:4px;flex:none}#modal-topic .tp-row b{display:block;font-size:.95rem}' +
    '#modal-topic .tp-row small{display:block;color:var(--text-muted,#94a3b8);font-size:.78rem;margin-top:2px}' +
    '#modal-topic .tp-site{font-size:.7rem;border:1px solid var(--border,#334155);border-radius:999px;padding:1px 8px;margin-left:6px;white-space:nowrap}' +
    '#modal-topic .tp-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#modal-topic .tp-actions .btn{flex:1;min-width:130px}' +
    '#modal-topic .tp-bar{height:8px;border-radius:99px;background:var(--border,#334155);overflow:hidden;margin:10px 0}#modal-topic .tp-bar i{display:block;height:100%;width:0;background:var(--primary,#6366f1);transition:width .3s}' +
    '#modal-topic .tp-plan li{margin:6px 0;line-height:1.35}#modal-topic .tp-plan small{color:var(--text-muted,#94a3b8)}' +
    '#modal-topic .tp-err{color:var(--danger,#ef4444);font-size:.9rem;margin:8px 0}#modal-topic a{color:inherit;text-decoration:underline}';

  function ensureModal() {
    var m = $('modal-topic'); if (m) return m;
    var st = document.createElement('style'); st.id = 'tp-style'; st.textContent = CSS; document.head.appendChild(st);
    m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'modal-topic';
    m.innerHTML = '<div class="modal-card scan-card" role="dialog" aria-modal="true" aria-labelledby="tp-title"><div class="modal-header"><h2 id="tp-title">Lezione da un argomento</h2>' +
      '<button type="button" class="btn btn-icon" data-tp="close" aria-label="Chiudi">✕</button></div><div class="modal-body" id="tp-body"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tp]'); if (!b) return; var a = b.getAttribute('data-tp');
      if (a === 'close') close(); else if (a === 'search') doSearch(); else if (a === 'filo') { var n = window.VSFilosofia ? window.VSFilosofia.load() : 0; toast(n ? n + ' lezioni aggiunte' : 'Lezioni già in Libreria'); close(); try { window.VSShell ? window.VSShell.openCapability('open-lib') : window.AlgorLib.open(); } catch (x) { /* ok */ } }
      else if (a === 'plan') doPlan(); else if (a === 'back') viewForm();
      else if (a === 'create') createAll(); else if (a === 'cancel') { S.cancel = true; b.disabled = true; b.textContent = 'Mi fermo alla fine di questa lezione…'; }
      else if (a === 'open') { var L = S.made[+b.getAttribute('data-i')]; if (L && window.AlgorScanner) { close(); window.AlgorScanner.openLesson(L); } }
      else if (a === 'library') { close(); try { window.AlgorLib && window.AlgorLib.open && window.AlgorLib.open(); } catch (x) { /* ok */ } }
    });
    m.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'tp-q') { e.preventDefault(); doSearch(); } });
    return m;
  }
  function body() { return $('tp-body'); }
  function open() { ensureModal().classList.add('open'); if (!S.busy) viewForm(); }
  function close() { var m = $('modal-topic'); if (m) m.classList.remove('open'); }

  function viewForm(err) {
    var saved = ''; try { saved = localStorage.getItem(LS_LEVEL) || ''; } catch (e) { /* ok */ }
    var cur = saved ? levelById(saved) : S.lvl;
    body().innerHTML =
      '<p class="tp-note">Scrivi poche parole e scegli il livello. Cerco io le fonti libere (Wikipedia, Wikibooks, Wikiversità) e, se l\'argomento è vasto, lo divido in più lezioni collegate.</p>' +
      '<label for="tp-q">Argomento</label><input type="text" id="tp-q" class="form-control" placeholder="Es. le guerre puniche" autocomplete="off" value="' + esc(S.q) + '">' +
      '<label for="tp-level" style="margin-top:10px;display:block">Livello scolastico</label><select id="tp-level" class="form-control">' +
      LEVELS.map(function (l) { return '<option value="' + l.id + '"' + (l.id === cur.id ? ' selected' : '') + '>' + esc(l.label) + '</option>'; }).join('') + '</select>' +
      (err ? '<p class="tp-err" role="alert">' + esc(err) + '</p>' : '') +
      '<div class="tp-actions"><button type="button" class="btn btn-primary" data-tp="search">Cerca le fonti</button><button type="button" class="btn" data-tp="filo">Filosofia: 20 lezioni pronte</button></div>' +
      '<p class="tp-note" style="margin-top:14px">Vuoi usare anche Skuola.net? I suoi documenti hanno diritti riservati, quindi non li prelevo io: <a id="tp-skuola" href="#" target="_blank" rel="noopener noreferrer">cerca l\'argomento su Skuola.net</a> (si apre in una scheda), poi incolla il testo nello Scanner e creo la lezione da lì.</p>';
    var q = $('tp-q'), a = $('tp-skuola');
    var upd = function () { a.href = 'https://www.google.com/search?q=' + encodeURIComponent('site:skuola.net ' + (q.value || '')); };
    q.addEventListener('input', upd); upd(); setTimeout(function () { try { q.focus(); } catch (e) { /* ok */ } }, 50);
  }

  function readForm() {
    var q = ($('tp-q').value || '').trim().replace(/\s+/g, ' '); S.q = q;
    S.lvl = levelById($('tp-level').value); try { localStorage.setItem(LS_LEVEL, S.lvl.id); } catch (e) { /* ok */ }
    return q;
  }
  function busyView(msg) { body().innerHTML = '<p style="display:flex;gap:8px;align-items:center"><span class="spinner" style="display:inline-block"></span><span>' + esc(msg) + '</span></p>'; }

  function doSearch() {
    var q = readForm();
    if (q.length < 3) { viewForm('Scrivi almeno 3 lettere.'); return; }
    S.busy = true; busyView('Cerco le fonti su «' + q + '»…');
    searchAll(q).then(function (found) {
      S.busy = false; S.found = found; S.picked = {};
      if (!found.length) { viewForm('Non ho trovato fonti libere abbastanza ricche. Prova con parole diverse o più generiche.'); return; }
      var w = found.filter(function (x) { return x.site === 'Wikipedia'; })[0]; if (w) S.picked[found.indexOf(w)] = 1;
      ['Wikibooks', 'Wikiversità'].forEach(function (site) { var x = found.filter(function (y) { return y.site === site; })[0]; if (x && Object.keys(S.picked).length < 3) S.picked[found.indexOf(x)] = 1; });
      if (!Object.keys(S.picked).length) S.picked[0] = 1;
      viewFound();
    }).catch(function () { S.busy = false; viewForm('Non riesco a collegarmi alle fonti. Controlla la connessione e riprova.'); });
  }
  function viewFound() {
    body().innerHTML = '<p class="tp-note">Ho trovato queste fonti per «' + esc(S.q) + '». Scegli quali usare (la prima è già selezionata).</p>' +
      S.found.map(function (x, i) {
        return '<label class="tp-row"><input type="checkbox" data-i="' + i + '"' + (S.picked[i] ? ' checked' : '') + '><span><b>' + esc(x.title) + '<span class="tp-site">' + esc(x.site) + '</span></b><small>' + esc(x.snippet.slice(0, 150)) + ' · ' + x.words + ' parole</small></span></label>';
      }).join('') +
      '<div class="tp-actions"><button type="button" class="btn" data-tp="back">Indietro</button><button type="button" class="btn btn-primary" data-tp="plan">Prepara il piano</button></div>';
    body().querySelectorAll('input[type=checkbox]').forEach(function (c) { c.addEventListener('change', function () { var i = +c.getAttribute('data-i'); if (c.checked) S.picked[i] = 1; else delete S.picked[i]; }); });
  }

  function doPlan() {
    var idx = Object.keys(S.picked).map(Number).sort(function (a, b) { return a - b; });
    if (!idx.length) { toast('Scegli almeno una fonte'); return; }
    S.busy = true; busyView('Leggo le fonti e preparo il piano delle lezioni…');
    var out = [];
    idx.reduce(function (pr, i) {
      return pr.then(function () {
        var src = S.found[i];
        return getText(src).then(function (r) { if (r) out.push({ host: src.host, site: src.site, title: src.title, text: r.text, url: r.url, license: LICENSE }); }).catch(function () { /* una fonte che non risponde non blocca le altre */ });
      });
    }, Promise.resolve()).then(function () {
      S.busy = false;
      if (!out.length) { viewForm('Non sono riuscito a leggere le fonti scelte. Riprova tra poco.'); return; }
      var r = planFor(out, S.lvl); S.plan = r.plan; S.truncated = r.truncated;
      if (!S.plan.length) { viewForm('Le fonti trovate hanno troppo poco testo utile. Prova con un argomento diverso.'); return; }
      viewPlan();
    });
  }
  function viewPlan() {
    body().innerHTML = '<p class="tp-note">Livello: <b>' + esc(S.lvl.label) + '</b>. Creerò <b>' + S.plan.length + (S.plan.length === 1 ? ' lezione' : ' lezioni collegate') + '</b>:</p>' +
      '<ol class="tp-plan">' + S.plan.map(function (p) { return '<li>' + esc(p.topic) + '<br><small>' + esc(p.src.site) + ' · ' + p.text.length + ' caratteri</small></li>'; }).join('') + '</ol>' +
      (S.truncated ? '<p class="tp-note">L\'argomento è molto vasto: ho incluso le prime ' + MAX_LESSONS + ' parti. Potrai chiedere il resto con una ricerca più specifica.</p>' : '') +
      '<p class="tp-note">Ogni lezione avrà quiz, termini e la fonte con il link. Con un\'AI attiva ci vuole circa un minuto a lezione.</p>' +
      '<div class="tp-actions"><button type="button" class="btn" data-tp="back">Indietro</button><button type="button" class="btn btn-primary" data-tp="create">Crea ' + (S.plan.length === 1 ? 'la lezione' : 'le ' + S.plan.length + ' lezioni') + '</button></div>';
  }

  function setProg(i, p, step) {
    var n = S.plan.length, el = $('tp-prog'), bar = $('tp-bar');
    if (el) el.innerHTML = '<b>Lezione ' + (i + 1) + ' di ' + n + '</b>: ' + esc(p.topic) + '<br><small>' + esc(step || '') + '</small>';
    if (bar) bar.style.width = Math.round((i / n) * 100 + 100 / n * 0.4) + '%';
  }
  function createAll() {
    var AS = window.AlgorScanner;
    if (!AS || !AS.buildLesson || !AS.saveLesson) { toast('Lo Scanner non è pronto, riprova tra un attimo'); return; }
    S.busy = true; S.cancel = false; S.made = [];
    body().innerHTML = '<p id="tp-prog"></p><div class="tp-bar"><i id="tp-bar"></i></div><div class="tp-actions"><button type="button" class="btn" data-tp="cancel">Annulla</button></div>';
    var lvl = S.lvl; window.VSLessonAudience = function () { return lvl.aud; };
    var errs = [];
    S.plan.reduce(function (pr, p, i) {
      return pr.then(function () {
        if (S.cancel) return;
        setProg(i, p, 'Preparo la lezione…');
        var subj = 'scienze'; try { subj = AS.detectSubject(p.text).key || 'scienze'; } catch (e) { /* ok */ }
        return Promise.resolve(AS.buildLesson(p.text, subj, p.topic, false, function (st) { setProg(i, p, st); })).then(function (L) {
          var now = Date.now() + i;
          L.topic = p.topic; L.sourceText = p.text; L.ocrEngine = p.src.site + ' (' + LICENSE + ')';
          L.createdAt = now; L.updatedAt = now; L.id = 'L' + now; L.unit = p.base; L.schoolLevel = lvl.id;
          L.sources = [{ title: p.src.title, url: p.src.url, site: p.src.site, license: LICENSE }];
          return Promise.resolve(AS.qualityGate(L, p.text, function (st) { setProg(i, p, st); })).then(function (L2) {
            L2 = L2 || L; L2.topic = p.topic;
            AS.saveLesson(L2, true);
            try { window.dispatchEvent(new CustomEvent('am:lesson', { detail: L2 })); } catch (e) { /* ok */ }
            S.made.push(L2);
          });
        }).catch(function (e) { errs.push(p.topic + ': ' + String((e && e.message) || e).slice(0, 80)); });
      });
    }, Promise.resolve()).then(function () {
      window.VSLessonAudience = null; S.busy = false; viewDone(errs);
    });
  }
  function viewDone(errs) {
    var n = S.made.length;
    body().innerHTML = (n ? '<p><b>' + (n === 1 ? 'Lezione creata.' : n + ' lezioni create.') + '</b> Le trovi nella Libreria, raggruppate sotto «' + esc(S.made[0].unit || S.q) + '».</p>' : '<p class="tp-err" role="alert">Non sono riuscito a creare le lezioni.</p>') +
      '<ol class="tp-plan">' + S.made.map(function (L, i) { return '<li>' + esc(L.topic) + ' <button type="button" class="btn" style="padding:2px 10px;margin-left:6px" data-tp="open" data-i="' + i + '">Apri</button></li>'; }).join('') + '</ol>' +
      (errs.length ? '<p class="tp-err">Non completate: ' + esc(errs.join(' · ')) + '</p>' : '') +
      (S.cancel && n < S.plan.length ? '<p class="tp-note">Mi sono fermato prima della fine, come richiesto.</p>' : '') +
      '<div class="tp-actions"><button type="button" class="btn" data-tp="library">Apri la Libreria</button><button type="button" class="btn btn-primary" data-tp="close">Fatto</button></div>';
    if (n) toast(n === 1 ? 'Lezione creata' : n + ' lezioni create');
  }

  /* ---------- aggancio: pulsante «topic» in Home (e ovunque ci sia data-act="topic") ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act="topic"]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); open();
  }, true);

  window.VSTopic = { open: open, close: close, LEVELS: LEVELS, _parse: parseSections, _plan: planFor, _simplify: simplify };
})();
