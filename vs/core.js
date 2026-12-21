/* Vortex Study v14 — nucleo "lezione".
   Fa da facciata sui dati v13 (che restano la fonte di verità) e offre a tutti i moduli
   un unico modo di aprire una lezione e le sue parti. Per l'AI c'è un solo punto di chiamata: VSCore.ai(). */
(function () {
  'use strict';
  var LESSONS_KEY = 'algormind_lessons_v1';
  var CARDS_KEY = 'algormind_cards_v1';
  var CORE_KEY = 'vs_core_v1';
  var VIEWS = { read: 1, map: 1, cards: 1, math: 1, tutor: 1, quiz: 1 };
  var cur = null; // ultima lezione aperta in questa sessione

  function readJSON(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function writeCore(patch) {
    try { localStorage.setItem(CORE_KEY, JSON.stringify(Object.assign({}, readJSON(CORE_KEY, {}), patch))); } catch (e) { /* memoria piena: il dato è solo di comodo */ }
  }

  function lessons() {
    try {
      var l = window.AlgorScanner.getLessons();
      return Array.isArray(l) ? l.filter(function (x) { return x && typeof x === 'object' && typeof x.id === 'string'; }) : [];
    } catch (e) { return []; }
  }
  function lesson(id) {
    var l = lessons();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function current() { return cur ? lesson(cur.id) : null; }
  // Segna una lezione come "corrente" senza aprire nessuna finestra (la usano Home e scheda lezione).
  function select(id) {
    var L = lesson(id);
    if (!L) return false;
    cur = L;
    emit('lesson-changed', { id: id, reason: 'select' });
    return true;
  }

  function hwBest(id, kind) {
    var all = readJSON('algormind_handwork_v1', []); if (!Array.isArray(all)) return null;
    var v = all.filter(function (x) { return x && x.lessonId === id && x.kind === kind; }).map(function (x) { return Number(x.voto) || 0; });
    return v.length ? Math.max.apply(null, v) : null;
  }
  function parts(id) {
    var L = lesson(id);
    if (!L) return null;
    var now = Date.now();
    var cards = readJSON(CARDS_KEY, []);
    if (!Array.isArray(cards)) cards = [];
    var mine = cards.filter(function (c) { return c && c.lessonId === id; });
    var q = (readJSON(CORE_KEY, {}).quiz || {})[id];
    return {
      cardCount: mine.length,
      dueCount: mine.filter(function (c) { return c.due <= now; }).length,
      hasQuiz: Array.isArray(L.quiz) && L.quiz.length > 0,
      quizBest: q && typeof q.best === 'number' ? q.best : null,
      hasMath: L.subject === 'matematica' || L.subject === 'fisica',
      hwSummary: hwBest(id, 'summary'),
      hwMap: hwBest(id, 'map')
    };
  }

  function click(sel) { var el = document.querySelector(sel); if (el) el.click(); return !!el; }

  function open(id, view) {
    view = view || 'read';
    if (!VIEWS[view]) return false;
    var L = lesson(id);
    if (!L) return false;
    try {
      if (view === 'cards') {
        window.AlgorHub.openHub('srs');
        // v18.8: il ripasso si apre già sulla materia della lezione (il filtro del ripasso è per materia, non per singola lezione)
        try {
          var f = document.getElementById('srs-filter');
          if (f && L.subject && Array.prototype.some.call(f.options, function (o) { return o.value === L.subject; })) { f.value = L.subject; f.dispatchEvent(new Event('change')); }
        } catch (e2) { /* filtro non disponibile: resta il ripasso completo */ }
        return true;
      }
      window.__vsView = view;   // 42.9f: chi ascolta «lezione aperta» (Bambini) sa quale vista è stata chiesta
      try { window.AlgorScanner.openLesson(L); } finally { window.__vsView = null; }
      if (view === 'map') {
        try { markMapSeen(id); } catch (_e) {}
        window.__vsMapOnly = true; try { click('#lesson-to-map'); } finally { window.__vsMapOnly = false; }   // 41.5: solo la mappa, senza aprire il Prof. Leo
      }
      else if (view === 'tutor') click('#lesson-to-map'); // la conversione apre già il Tutor
      else if (view === 'quiz') click('.lesson-tab[data-pane="quiz"]');
      else if (view === 'math') { var tx = window.AlgorScanner.lessonAsText(L); if (window.AlgorMath) window.AlgorMath.open(tx); else if (window.VSLabLoader) window.VSLabLoader.openMath(tx); }
      return true;
    } catch (e) { return false; }
  }


  // v41.90: verifica dell'argomento = quiz + lavoro a mano (riassunto O mappa, senza distinzione: unifica le due sezioni).
  // Ogni prova vale 0-100 (il voto a mano /10 si moltiplica per 10). «Verificato» = tutte le prove disponibili fatte, media >= 70 e nessuna sotto 50.
  var HW_OK = 7;
  function verification(id) {
    var p = parts(id), L = lesson(id);
    if (!p || !L) return null;
    var hand = !!window.AlgorHand;
    var steps = [{ kind: 'quiz', label: 'Verifica', avail: p.hasQuiz, score: p.quizBest }];
    if (hand) {
      // Unifica riassunto e mappa in un'unica prova "Fissa": si prende il migliore dei due (o l'unico fatto)
      var hwScore = null;
      if (p.hwSummary !== null && p.hwMap !== null) hwScore = Math.max(p.hwSummary, p.hwMap);
      else if (p.hwSummary !== null) hwScore = p.hwSummary;
      else if (p.hwMap !== null) hwScore = p.hwMap;
      steps.push({ kind: 'hand', label: 'Fissa (riassunto o mappa)', avail: true, score: hwScore === null ? null : Math.round(hwScore * 10) });
    }
    var av = steps.filter(function (s) { return s.avail; });
    var done = av.filter(function (s) { return s.score !== null; });
    var avg = done.length ? Math.round(done.reduce(function (a, s) { return a + s.score; }, 0) / done.length) : null;
    var weakest = null; done.forEach(function (s) { if (!weakest || s.score < weakest.score) weakest = s; });
    var status = !done.length ? 'none' : done.length < av.length ? 'progress' : (avg >= 70 && weakest.score >= 50 ? 'verified' : 'reinforce');
    var fmt10 = function (n) { return String(Math.round(n) / 10).replace('.', ','); };
    var parts_ = done.map(function (s) { return (s.kind === 'quiz' ? 'quiz ' + s.score + '%' : 'fissa ' + fmt10(s.score) + '/10'); });
    return { steps: steps, total: av.length, done: done.length, avg: avg, status: status, weakest: status === 'reinforce' && weakest ? weakest.kind : null, summary: parts_.join(', ') };
  }

  // v18.8 / 1.0.13: passo successivo. act include anche 'map' (mappa nel flusso di studio).
  // act: 'mkcards' | 'cards' | 'quiz' | 'tutor' | 'map' | 'hand' | 'none'
  function mapSeen(id) { var m = readJSON(CORE_KEY, {}).mapSeen || {}; return !!m[id]; }
  function markMapSeen(id) {
    if (!id || mapSeen(id)) return;
    var m = Object.assign({}, readJSON(CORE_KEY, {}).mapSeen || {}); m[id] = Date.now(); writeCore({ mapSeen: m });
    emit('step-done', { id: id, kind: 'map' }); emit('lesson-changed', { id: id, reason: 'map' });
  }
  function next(id) {
    var p = parts(id), L = lesson(id);
    if (!p || !L) return null;
    var canCards = (Array.isArray(L.keyTerms) && L.keyTerms.length > 0) || p.hasQuiz;
    // 41.13 / 41.90: Fissa = riassunto O mappa a mano (unificati). La mappa digitale è uno step a parte nel percorso.
    var hasHand = p.hwSummary !== null || p.hwMap !== null;
    var bestHand = null;
    if (p.hwSummary !== null && p.hwMap !== null) bestHand = Math.max(p.hwSummary, p.hwMap);
    else if (p.hwSummary !== null) bestHand = p.hwSummary;
    else if (p.hwMap !== null) bestHand = p.hwMap;
    var hasMap = mapSeen(id);
    var X = window.VSExercises;
    if (X && X.kindOf(L) && studied(id) && !X.done(id)) return { act: 'drill', label: 'Fai gli esercizi', hint: 'Metti in pratica la lezione: ne bastano 4 giusti su 6.' };
    // 1) Capire  3) Ripasso scaduto  4) Verifica  5) Fissa  6) Flashcard
    if (!studied(id) && p.quizBest === null && !hasHand && !hasMap) {
      return { act: 'tutor', label: 'Studia col Tutor', hint: 'Prima capisci l\'argomento; poi fissi i concetti e verifichi.' };
    }
    if (p.dueCount) return { act: 'cards', label: 'Ripassa ' + p.dueCount + (p.dueCount === 1 ? ' carta' : ' carte'), hint: 'Sono scadute: ripassarle ora è il momento giusto.' };
    if (p.hasQuiz && p.quizBest === null) return { act: 'quiz', label: 'Fai la verifica', hint: 'Capisci cosa hai già chiaro.' };
    if (p.quizBest !== null && p.quizBest < 70) return { act: 'tutor', label: 'Rivedi col Tutor', hint: 'Verifica al ' + p.quizBest + '%: ripassa i punti deboli, poi riprova.' };
    if (!hasHand) return { act: 'hand', label: 'Fissa: riassunto o mappa a mano', hint: 'Scrivi un riassunto o disegna una mappa, poi scansionala: il Tutor AI la valuta. Basta una delle due.' };
    var fmt = function (n) { return String(n).replace('.', ','); };
    if (bestHand < HW_OK) return { act: 'hand', label: 'Rifai il lavoro a mano', hint: 'Voto ' + fmt(bestHand) + '/10: migliora riassunto o mappa e scansionalo di nuovo.' };
    if (!p.cardCount && canCards) return { act: 'mkcards', label: 'Crea le flashcard', hint: 'Così puoi ripassarla a intervalli.' };
    var vv = verification(id);
    return { act: 'none', label: vv && vv.status === 'verified' ? 'Argomento verificato' : 'Lezione ben studiata', hint: vv && vv.summary ? vv.summary + '.' : (p.quizBest !== null ? 'Verifica migliore: ' + p.quizBest + '%.' : '') };
  }


  // 1.0.13: Creata → Studia → Fissa → Verifica → Ripasso
  function studied(id) { var m = readJSON(CORE_KEY, {}).studied || {}; return !!m[id]; }
  function markStudied(id) {
    if (!id || studied(id)) return;
    var m = Object.assign({}, readJSON(CORE_KEY, {}).studied || {}); m[id] = Date.now(); writeCore({ studied: m });
    emit('step-done', { id: id, kind: 'study' }); emit('lesson-changed', { id: id, reason: 'studied' });
  }
  function path(id) {
    var p = parts(id), L = lesson(id); if (!p || !L) return null;
    var hasHand = p.hwSummary !== null || p.hwMap !== null;
    var engaged = p.quizBest !== null || hasHand || mapSeen(id);
    var st = [
      { k: 'create', label: 'Creata', done: true },
      { k: 'study', label: 'Studia', done: studied(id) || engaged, act: 'tutor' },
      { k: 'fix', label: 'Fissa', done: hasHand, act: 'hand' },
      { k: 'check', label: 'Verifica', done: p.quizBest !== null && p.quizBest >= 70, act: p.hasQuiz ? 'quiz' : 'tutor' },
      { k: 'review', label: 'Ripasso', done: p.cardCount > 0 && !p.dueCount, act: p.cardCount ? 'cards' : 'mkcards' }
    ];
    if (!p.hasQuiz && !(L.keyTerms || []).length) st = st.filter(function (x) { return x.k !== 'check'; });   // niente domande possibili: niente tappa
    var X = window.VSExercises;
    if (X && X.kindOf(L)) st.splice(2, 0, { k: 'drill', label: 'Esercizi', done: X.done(id), act: 'drill' });
    var cur = -1; st.forEach(function (x, i) { if (cur < 0 && !x.done) cur = i; });
    st.forEach(function (x, i) { x.state = x.done ? 'done' : (i === cur ? 'cur' : 'todo'); });
    return { stages: st, current: cur < 0 ? null : st[cur].k, complete: cur < 0 };
  }

  // Unico punto di chiamata AI per il codice nuovo (in v16 qui si cambiano provider e sicurezza).
  function ai(req, provider) { return window.AlgorAI.generate(req, provider); }

  function emit(name, detail) { window.dispatchEvent(new CustomEvent('vs:' + name, { detail: detail })); }
  function on(name, fn) {
    var h = function (e) { fn(e.detail); };
    window.addEventListener('vs:' + name, h);
    return function () { window.removeEventListener('vs:' + name, h); };
  }

  window.addEventListener('am:lesson-open', function (e) {
    cur = e.detail || null;
    emit('lesson-changed', { id: cur ? cur.id : null, reason: 'open' });
  });
  window.addEventListener('am:lessons-changed', function () {
    emit('lesson-changed', { id: cur ? cur.id : null, reason: 'store' });
  });
  window.addEventListener('am:quiz', function (e) {
    var d = e.detail || {};
    if (!d.done || !d.lessonId || !(d.total > 0)) return;
    var pct = Math.round(d.score / d.total * 100);
    var all = readJSON(CORE_KEY, {}).quiz || {};
    var prev = all[d.lessonId];
    all[d.lessonId] = { best: Math.max(pct, prev && prev.best || 0), last: pct, at: new Date().toISOString() };
    writeCore({ quiz: all });
    emit('lesson-changed', { id: d.lessonId, reason: 'quiz' });
    if (!d.tutor) emit('step-done', { id: d.lessonId, kind: 'check', pct: pct });
  });

  window.addEventListener('am:handwork', function (e) { var r = e.detail || {}; if (r.lessonId) emit('step-done', { id: r.lessonId, kind: 'fix' }); });
  // 41.13: le flashcard nascono insieme alla lezione (prima bisognava ricordarsi di crearle)
  window.addEventListener('am:lesson', function (e) {
    var L = e.detail; if (!L || !L.id) return;
    var a = Object.assign({}, readJSON(CORE_KEY, {}).autoCards || {}); if (a[L.id]) return;
    try { if (window.AlgorHub && window.AlgorHub.cardsFromLesson) { window.AlgorHub.cardsFromLesson(L); a[L.id] = 1; writeCore({ autoCards: a }); emit('lesson-changed', { id: L.id, reason: 'cards' }); } } catch (x) { /* nessuna carta creabile */ }
  });

  window.VSCore = { version: window.VS_VERSION || '?', lessons: lessons, lesson: lesson, current: current, select: select, parts: parts, next: next, path: path, studied: studied, markStudied: markStudied, mapSeen: mapSeen, markMapSeen: markMapSeen, verification: verification, open: open, ai: ai, on: on, emit: emit };
})();
