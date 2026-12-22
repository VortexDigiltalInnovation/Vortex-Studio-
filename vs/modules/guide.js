/* Vortex Study — la guida che accompagna: accoglie all'apertura e torna dopo ogni tappa (modalità bambini). */
(function () {
  'use strict';
  var el = null, timer = 0, act = null, spoken = '';
  var STEP = {
    tutor: ['study', 'Studiamo la lezione', 'Io ti spiego un pezzo alla volta e tu mi rispondi.'],
    drill: ['drill', 'Facciamo gli esercizi', 'Ne bastano 4 giusti. Se sbagli ti aiuto.'],
    hand: ['fix', 'Scrivilo con le tue mani', 'Fai un riassunto o una mappa sul quaderno, poi fotografalo.'],
    quiz: ['check', 'Piccola verifica', 'Vediamo cosa ti ricordi.'],
    map: ['map', 'Guardiamo la mappa', 'Così vedi come si collegano le idee.'],
    cards: ['review', 'Ripassiamo con le carte', 'Pochi minuti per non dimenticare.'],
    mkcards: ['review', 'Prepariamo le carte', 'Ti serviranno per ripassare.']
  };
  function kid() {
    try { return document.body.classList.contains('kids-on') && JSON.parse(localStorage.getItem('algormind_kids_v1')).onboarded === true; } catch (e) { return false; }
  }
  function mode() { try { return JSON.parse(localStorage.getItem('algormind_kids_v1')).settings.guide || 'light'; } catch (e) { return 'light'; } }
  function today() { return new Date().toISOString().slice(0, 10); }
  function quiet() { try { return !!sessionStorage.getItem('vs_guide_quiet'); } catch (e) { return false; } }
  function name() { try { return JSON.parse(localStorage.getItem('algormind_kids_v1')).name || ''; } catch (e) { return ''; } }
  function lesson() { try { var C = window.VSCore; return C.current() || C.lessons()[0] || null; } catch (e) { return null; } }
  function esc(s) { return window.VSEsc(s); }

  function box() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'vs-guide'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'vg-title');
    document.body.appendChild(el);
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.go != null) { var f = act; close(); if (f) f(); }
      else if (b.dataset.stop != null) { close(); try { sessionStorage.setItem('vs_guide_quiet', '1'); } catch (e) { /* ok */ } }
      else if (b.dataset.say != null) say();
    });
    return el;
  }
  function close() { if (el) el.classList.remove('open'); try { window.speechSynthesis.cancel(); } catch (e) { /* ok */ } }
  function say() {
    try { var u = new SpeechSynthesisUtterance(spoken); u.lang = 'it-IT'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch (e) { /* voce non disponibile */ }
  }
  function screen(o) {
    act = o.run; spoken = o.title + '. ' + o.text;
    var av = document.querySelector('.kh-avatar img');
    box().innerHTML = '<div class="vg-in">' +
      (av ? '<img class="vg-av" src="' + esc(av.getAttribute('src')) + '" alt="">' : '<div class="vg-av" aria-hidden="true">🦊</div>') +
      '<div class="vg-bubble"><p class="vg-hi">' + esc(o.hi) + '</p><h2 id="vg-title">' + esc(o.title) + '</h2><p>' + esc(o.text) + '</p>' +
      '<button type="button" class="vg-say" data-say>🔊 Ascolta</button></div>' +
      (o.dots || '') +
      '<button type="button" class="vg-go" data-go>' + esc(o.go) + '</button>' +
      '<button type="button" class="vg-stop" data-stop>' + esc(o.stop) + '</button></div>';
    el.classList.add('open');
    el.querySelector('[data-go]').focus();
  }

  var dock = null, dockTimer = 0;
  function hideDock() { clearTimeout(dockTimer); if (dock) dock.classList.remove('open'); }
  function nudge(text, label, run) {
    if (!dock) {
      dock = document.createElement('div'); dock.id = 'vs-guide-dock'; dock.setAttribute('role', 'status');
      document.body.appendChild(dock);
      dock.addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        var f = dock._run; hideDock();
        if (b.dataset.quiet != null) { try { sessionStorage.setItem('vs_guide_quiet', '1'); } catch (e) { /* ok */ } }
        else if (f) f();
      });
    }
    dock._run = run;
    dock.innerHTML = '<span></span><button type="button" class="vg-d-go"></button><button type="button" class="vg-d-x" data-quiet aria-label="Non suggerirmi altro per ora">✕</button>';
    dock.firstChild.textContent = text; dock.querySelector('.vg-d-go').textContent = label;
    dock.classList.add('open');
    clearTimeout(dockTimer); dockTimer = setTimeout(hideDock, 15000);
  }

  // Cosa fare adesso per la lezione in corso
  function show(after, soft) {
    if (!kid()) return;
    hideDock();
    var hi = after ? 'Bravo, tappa finita!' : 'Ciao ' + name() + '!';
    var L = lesson();
    if (!L) return screen({ hi: hi, title: 'Fotografa la pagina', text: 'Inquadra la pagina che devi studiare. Al resto penso io.', go: '📸 Fotografa', stop: 'Più tardi', run: function () { var b = document.querySelector('[data-kpath="scan"]'); if (b) b.click(); } });
    var n = null, P = null; try { n = window.VSCore.next(L.id); P = window.VSCore.path(L.id); } catch (e) { return; }
    if (!n || !STEP[n.act]) return screen({ hi: hi, title: 'Hai finito per ora', text: '«' + L.topic + '» è a posto. Vuoi studiare una pagina nuova?', go: '📸 Nuova pagina', stop: 'Basta per oggi', run: function () { var b = document.querySelector('[data-act="scan"]'); if (b) b.click(); } });
    var s = STEP[n.act];
    if (soft) {
      var go = function () {
        document.querySelectorAll('.modal-backdrop.open').forEach(function (m) { m.classList.remove('open'); });
        if (n.act === 'drill') return window.VSExercises.open(L);
        if (n.act === 'mkcards') { try { window.AlgorHub.cardsFromLesson(L); } catch (e) { /* nessuna carta */ } }
        window.VSShell.runStep(L.id, s[0]);
      };
      return nudge(after ? 'Bravo! Adesso:' : 'Ti va di continuare?', s[1] + ' ▸', go);
    }
    var done = P.stages.filter(function (x) { return x.done; }).length;
    screen({
      hi: hi + (after ? ' Adesso:' : ' Oggi: ' + L.topic + '.'), title: s[1], text: s[2],
      dots: '<div class="vg-dots" role="img" aria-label="Tappe fatte: ' + done + ' di ' + P.stages.length + '">' + P.stages.map(function (x) { return '<i class="' + (x.done ? 'on' : '') + '"></i>'; }).join('') + '</div>',
      go: after ? 'Continua ▸' : 'Andiamo ▸', stop: after ? 'Per oggi basta' : 'Scelgo io',
      run: function () {
        document.querySelectorAll('.modal-backdrop.open').forEach(function (m) { m.classList.remove('open'); });
        if (n.act === 'drill') return window.VSExercises.open(L);
        if (n.act === 'mkcards') { try { window.AlgorHub.cardsFromLesson(L); } catch (e) { /* nessuna carta */ } }
        window.VSShell.runStep(L.id, s[0]);
      }
    });
  }
  // Dopo una tappa: striscia discreta; la festa a schermo intero solo quando non c'è più nulla da fare
  function later() {
    if (!kid() || mode() === 'off' || quiet()) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      var L = lesson(), n = null; try { n = L && window.VSCore.next(L.id); } catch (e) { /* ok */ }
      if (n && STEP[n.act]) show(true, true); else if (L) show(true);
    }, 1800);
  }
  window.addEventListener('vs:step-done', later);
  window.addEventListener('am:quiz', function (e) { if (e.detail && e.detail.done) later(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-guide]')) show(false); });

  // Una volta a ogni apertura dell'app
  var tries = 0;
  (function start() {
    var seen; try { seen = sessionStorage.getItem('vs_guide_seen'); } catch (e) { /* ok */ }
    if (seen) return;
    if (kid() && window.VSCore && window.VSShell && document.querySelector('.kh-head')) {
      try { sessionStorage.setItem('vs_guide_seen', '1'); } catch (e) { /* ok */ }
      var m = mode(), first = false;
      try { first = localStorage.getItem('vs_guide_day') !== today(); localStorage.setItem('vs_guide_day', today()); } catch (e) { /* ok */ }
      if (m === 'off') return;
      return show(false, m === 'light' && !first);
    }
    if (++tries < 40) setTimeout(start, 400);
  })();
  window.VSGuide = { show: show };
})();
