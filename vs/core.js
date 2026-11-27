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
      window.AlgorScanner.openLesson(L);
      if (view === 'map' || view === 'tutor') click('#lesson-to-map'); // la conversione apre già il Tutor
      else if (view === 'quiz') click('.lesson-tab[data-pane="quiz"]');
      else if (view === 'math') window.AlgorMath.open(window.AlgorScanner.lessonAsText(L));
      return true;
    } catch (e) { return false; }
  }

  // v18.8: il passo successivo consigliato per una lezione, calcolato dai dati reali (carte, scadenze, verifica).
  // act: 'mkcards' | 'cards' | 'quiz' | 'tutor' | 'none'
  function next(id) {
    var p = parts(id), L = lesson(id);
    if (!p || !L) return null;
    var canCards = (Array.isArray(L.keyTerms) && L.keyTerms.length > 0) || p.hasQuiz;
    if (!p.cardCount && canCards) return { act: 'mkcards', label: 'Crea le flashcard', hint: 'Così puoi ripassarla a intervalli.' };
    if (p.dueCount) return { act: 'cards', label: 'Ripassa ' + p.dueCount + (p.dueCount === 1 ? ' carta' : ' carte'), hint: 'Sono scadute: ripassarle ora è il momento giusto.' };
    if (p.hasQuiz && p.quizBest === null) return { act: 'quiz', label: 'Fai la verifica', hint: 'Capisci cosa hai già chiaro.' };
    if (p.quizBest !== null && p.quizBest < 70) return { act: 'tutor', label: 'Rivedi col Tutor', hint: 'Verifica al ' + p.quizBest + '%: ripassa i punti deboli, poi riprova.' };
    if (p.hwSummary === null) return { act: 'hand-summary', label: 'Scrivi il riassunto a mano', hint: 'Poi scansionalo: il Tutor AI lo legge e lo valuta.' };
    if (p.hwMap === null) return { act: 'hand-map', label: 'Disegna la mappa a mano', hint: 'Poi scansionala: il Tutor AI controlla idee e collegamenti.' };
    return { act: 'none', label: 'Lezione ben studiata', hint: p.quizBest !== null ? 'Verifica migliore: ' + p.quizBest + '%.' : '' };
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
  });

  window.VSCore = { version: '18.8', lessons: lessons, lesson: lesson, current: current, select: select, parts: parts, next: next, open: open, ai: ai, on: on, emit: emit };
})();
