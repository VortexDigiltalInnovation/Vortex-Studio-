/* Vortex Study — lazy-load laboratori (math, grammar, hand).
   Carica gli script solo al primo ingresso, così l’avvio non scarica ~300 KB inutili.
   Dipendenze:
     math / hand → algor-math-engine.js + math-lab.js  (espone AlgorMath, AlgorHand)
     grammar     → grammar-lab.js
*/
(function (root) {
  'use strict';
  var loaded = { math: false, grammar: false, kitchen: false, sport: false };
  var pending = { math: null, grammar: null, kitchen: null, sport: null };

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false; // ordine garantito
      s.onload = function () { resolve(src); };
      s.onerror = function () { reject(new Error('Impossibile caricare ' + src)); };
      document.head.appendChild(s);
    });
  }

  function ensureMath() {
    if (loaded.math && root.AlgorMath && root.AlgorHand) return Promise.resolve();
    if (pending.math) return pending.math;
    pending.math = Promise.resolve()
      .then(function () {
        if (root.AMEngine) return;
        return loadScript('vs/modules/algor-math-engine.js');
      })
      .then(function () {
        if (root.AlgorMath && root.AlgorHand) return;
        return loadScript('vs/modules/math-lab.js');
      })
      .then(function () {
        loaded.math = true;
        pending.math = null;
        if (!root.AlgorMath) throw new Error('AlgorMath non disponibile dopo il caricamento');
      })
      .catch(function (e) {
        pending.math = null;
        throw e;
      });
    return pending.math;
  }

  function ensureGrammar() {
    if (loaded.grammar) return Promise.resolve();
    if (pending.grammar) return pending.grammar;
    pending.grammar = loadScript('vs/modules/grammar-lab.js')
      .then(function () {
        loaded.grammar = true;
        pending.grammar = null;
      })
      .catch(function (e) {
        pending.grammar = null;
        throw e;
      });
    return pending.grammar;
  }

  function toast(msg) {
    try {
      if (root.VSApp && typeof root.VSApp.toast === 'function') return root.VSApp.toast(msg);
    } catch(e){window.VSLog&&VSLog.warn('lab-loader',e)}
    try { console.warn(msg); } catch(e){window.VSLog&&VSLog.warn('lab-loader',e)}
  }

  function busy(on, label) {
    var id = 'vs-lab-busy';
    var el = document.getElementById(id);
    if (!on) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;inset:auto 12px 16px 12px;z-index:10000;padding:10px 14px;border-radius:12px;background:#1e293b;color:#fff;font:14px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);text-align:center';
      document.body.appendChild(el);
    }
    el.textContent = label || 'Carico il laboratorio…';
  }

  function openMath(text) {
    busy(true, 'Carico Matematica e Geometria…');
    return ensureMath().then(function () {
      busy(false);
      root.AlgorMath.open(text);
    }).catch(function (e) {
      busy(false);
      toast('Laboratorio matematica non disponibile: ' + (e && e.message || e));
    });
  }

  function openHand(opts) {
    busy(true, 'Carico Compito a mano…');
    return ensureMath().then(function () {
      busy(false);
      root.AlgorHand.open(opts || {});
    }).catch(function (e) {
      busy(false);
      toast('Compito a mano non disponibile: ' + (e && e.message || e));
    });
  }

  function ensureKitchen() {
    if (loaded.kitchen && root.VSKitchenLab) return Promise.resolve();
    if (pending.kitchen) return pending.kitchen;
    pending.kitchen = loadScript('vs/modules/kitchen-lab.js')
      .then(function () {
        loaded.kitchen = true;
        pending.kitchen = null;
        if (!root.VSKitchenLab) throw new Error('VSKitchenLab non disponibile');
      })
      .catch(function (e) {
        pending.kitchen = null;
        throw e;
      });
    return pending.kitchen;
  }

  function openKitchen() {
    busy(true, 'Carico Laboratorio Cucina…');
    return ensureKitchen().then(function () {
      busy(false);
      if (root.VSKitchenLab && typeof root.VSKitchenLab.open === 'function') {
        root.VSKitchenLab.open();
        return;
      }
      toast('Laboratorio cucina caricato: apri di nuovo il menu Studio.');
    }).catch(function (e) {
      busy(false);
      toast('Laboratorio cucina non disponibile: ' + (e && e.message || e));
    });
  }

  
  function ensureSport() {
    if (loaded.sport && root.VSSportLab) return Promise.resolve();
    if (pending.sport) return pending.sport;
    pending.sport = loadScript('vs/modules/sport-lab.js')
      .then(function () {
        loaded.sport = true;
        pending.sport = null;
        if (!root.VSSportLab) throw new Error('VSSportLab non disponibile');
      })
      .catch(function (e) {
        pending.sport = null;
        throw e;
      });
    return pending.sport;
  }

  function openSport() {
    busy(true, 'Carico Laboratorio Scienze Motorie…');
    return ensureSport().then(function () {
      busy(false);
      if (root.VSSportLab && typeof root.VSSportLab.open === 'function') {
        root.VSSportLab.open();
        return;
      }
      toast('Laboratorio Scienze Motorie caricato: apri di nuovo il menu Studio.');
    }).catch(function (e) {
      busy(false);
      toast('Laboratorio Scienze Motorie non disponibile: ' + (e && e.message || e));
    });
  }

  function openGrammar(seed, opts) {
    busy(true, 'Carico Analisi grammaticale…');
    return ensureGrammar().then(function () {
      busy(false);
      if (root.VSGrammarLab && typeof root.VSGrammarLab.open === 'function') {
        root.VSGrammarLab.open(seed || '', opts || {});
        return;
      }
      var btn = document.getElementById('btn-open-grammarlab');
      if (btn) btn.click();
      else toast('Laboratorio grammatica caricato: apri di nuovo il menu Studio.');
    }).catch(function (e) {
      busy(false);
      toast('Laboratorio grammatica non disponibile: ' + (e && e.message || e));
    });
  }

  /* Intercetta i pulsanti HTML prima che i moduli (non ancora caricati) li cablino. */
  function wireButtons() {
    function bind(id, handler) {
      var el = document.getElementById(id);
      if (!el || el.__vsLabBound) return;
      el.__vsLabBound = true;
      el.addEventListener('click', function (e) {
        // se il modulo è già caricato e ha cablato il suo handler, non interferire
        if (id === 'btn-open-mathlab' && root.AlgorMath) return;
        if (id === 'btn-open-hand' && root.AlgorHand) return;
        if (id === 'btn-open-grammarlab' && loaded.grammar) return;
        if (id === 'btn-open-kitchenlab' && loaded.kitchen) return;
        if (id === 'btn-open-sportlab' && loaded.sport) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        handler();
      }, true); // capture: prima degli handler dei moduli
    }
    bind('btn-open-mathlab', function () { openMath(); });
    bind('btn-open-hand', function () { openHand({}); });
    bind('btn-open-grammarlab', function () { openGrammar(); });
    bind('btn-open-kitchenlab', function () { openKitchen(); });
    bind('btn-open-sportlab', function () { openSport(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireButtons);
  } else {
    wireButtons();
  }

  root.VSLabLoader = {
    ensureMath: ensureMath,
    ensureGrammar: ensureGrammar,
    openMath: openMath,
    openHand: openHand,
    openGrammar: openGrammar,
    openKitchen: openKitchen,
    ensureKitchen: ensureKitchen,
    openSport: openSport,
    ensureSport: ensureSport,
    isMathReady: function () { return !!(loaded.math && root.AlgorMath); },
    isGrammarReady: function () { return !!loaded.grammar; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
