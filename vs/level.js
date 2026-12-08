/* Vortex Study v14 — livello Bambino/Adulto con PIN effettivo.
   Unica porta per passare da un livello all'altro: il PIN impostato in v13 (AlgorKids.state.pin) vale davvero. */
(function () {
  'use strict';
  var KEY = 'vs_level_v1';

  function kids() { return window.AlgorKids; }
  function get() { return document.body.classList.contains('kids-on') ? 'kid' : 'adult'; }
  function pinSet() { try { var p = kids().state.pin; return typeof p === 'string' ? p : ''; } catch (e) { return ''; } }
  // v18.5: il passaggio Bambino → Adulto NON chiede più il PIN. Per riattivarlo basta mettere true qui sotto
  // (il codice impostato resta salvato e continua a proteggere l'Area genitori).
  var REQUIRE_PIN_FOR_ADULT = false;
  function needsPin() { return REQUIRE_PIN_FOR_ADULT && pinSet() !== ''; }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ level: get(), at: new Date().toISOString() })); } catch (e) { /* solo comodo */ }
  }

  function set(level, pin) {
    if (level === 'kid') { if (get() !== 'kid') kids().open(); persist(); return { ok: true }; }
    if (level !== 'adult') return { ok: false, reason: 'pin-required' };
    if (get() === 'adult') return { ok: true };
    if (needsPin()) {
      if (pin === undefined || pin === null || pin === '') return { ok: false, reason: 'pin-required' };
      if (String(pin) !== pinSet()) return { ok: false, reason: 'pin-wrong' };
    }
    kids().close(); persist();
    return { ok: true };
  }

  // Ogni cambio di livello (anche da percorsi v13 come Esporta e impostazioni) viene ricordato.
  function watch() {
    var last = get();
    new MutationObserver(function () { var n = get(); if (n !== last) { last = n; persist(); } })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  // Finestra del codice: la stessa di v13 (#am-pin); se manca, passa direttamente solo se non serve il PIN.
  function ask() {
    if (!needsPin()) return set('adult');
    var box = document.getElementById('am-pin');
    if (box) { box.classList.add('open'); var i = box.querySelector('input'); if (i) { i.value = ''; try { i.focus(); } catch (e) { /* ok */ } } }
    return { ok: false, reason: 'pin-required' };
  }

  window.VSLevel = { get: get, needsPin: needsPin, set: set, ask: ask };

  function start() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { saved = null; }
    if (saved && saved.level === 'adult' && get() === 'kid') { try { kids().close(); } catch (e) { /* v13 decide */ } }
    persist(); watch();
  }
  if (kids()) start(); else window.addEventListener('load', start);
})();
