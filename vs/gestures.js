/* Vortex Study 41.11 — gesto «indietro» di Android (e tasto indietro del browser) dentro l'app.
   Come funziona: ogni «livello» aperto (finestra, scheda lezione, Tutto, Studio, Tutor guidato, schermata Bambini…) aggiunge una voce alla cronologia del browser.
   Il gesto indietro di Android (swipe dal bordo sinistro o destro, o tasto indietro) toglie quella voce e l'app chiude SOLO il livello in cima.
   Dalla Home: il primo gesto mostra «Scorri ancora per uscire», il secondo (entro 2,5 s) esce dall'app.
   Su iPhone/iPad installati non esiste un gesto di sistema: c'è uno swipe dal bordo che fa la stessa cosa. */
(function () {
  'use strict';
  if (window.VSGestures) return;
  var pushed = 0, ign = [], lastExit = 0, opened = [];   // opened: finestre in ordine di apertura
  var ua = navigator.userAgent || '';
  var isAndroid = /Android/i.test(ua), isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var standalone = false; try { standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch(e){window.VSLog&&VSLog.warn('gestures',e)}
  function $(s, r) { return (r || document).querySelector(s); }
  function body() { return document.body; }
  function has(c) { return body().classList.contains(c); }
  function toast(m) {   // diretto, senza la coda degli avvisi: deve comparire subito
    try {
      var box = document.getElementById('toast-container'); if (!box) return;
      var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('data-vs-toast', ''); t.setAttribute('role', 'status'); t.textContent = m;
      var dk = parseInt(document.body.style.getPropertyValue('--dock-h'), 10) || 0; box.style.setProperty('bottom', Math.max(12, dk + 10) + 'px', 'important');
      box.appendChild(t); setTimeout(function () { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 260); }, 2200);
    } catch(e){window.VSLog&&VSLog.warn('gestures',e)}
  }
  function visible(el) { return !!el && !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }

  // ---- finestre aperte, nell'ordine in cui sono state aperte
  var SEL = '.modal-backdrop.open, #tutor-widget.open, .sh-ov.open, #vs-ai.open, #vs-onboard.open, #scan-cam, #am-lightbox, #pf-modal, .vs-ar, .vw';
  function trackOpened() {
    var now = Array.prototype.slice.call(document.querySelectorAll(SEL)).filter(function (e) { return e.id === 'am-lightbox' ? visible(e) : true; });
    opened = opened.filter(function (e) { return now.indexOf(e) >= 0; });
    now.forEach(function (e) { if (opened.indexOf(e) < 0) opened.push(e); });
  }
  function kids() { try { return has('kids-on') && window.AlgorKids && AlgorKids.screen && AlgorKids.screen !== 'home'; } catch (e) { return false; } }
  function onStudio() { try { if (window.VSShell && window.VSShell.isStudio) return !!window.VSShell.isStudio(); } catch(e){window.VSLog&&VSLog.warn('gestures',e)} var t = $('#vs-nav [data-dest="studio"]'); return !!t && t.getAttribute('aria-current') === 'page'; }   // 41.97: Studio non è più una tab
  function screenLayers() { return [kids(), has('vs-tutor-on'), has('vs-lesson-on'), has('vs-all-on'), onStudio() && !has('vs-all-on') && !has('vs-lesson-on')].filter(Boolean).length; }
  function count() { trackOpened(); return opened.length + (kids() ? 1 : (has('vs-tutor-on') ? 1 : (has('vs-lesson-on') || has('vs-all-on') || onStudio() ? 1 : 0))); }

  function click(el) { try { el.click(); return true; } catch (e) { return false; } }
  function closeWindow(el) {
    var x;
    if (el.classList.contains('vs-ar')) return click($('[data-ar="close"]', el));
    if (el.classList.contains('vw')) { if (el._vsBack) el._vsBack(); return true; }
    if (el.id === 'scan-cam') return click($('[data-c="cancel"]', el));
    if (el.id === 'am-lightbox') return click(el);
    if (el.id === 'pf-modal') return click($('[data-pf="close"]', el));
    if (el.id === 'vs-ai') return click($('.vs-ai-close', el));
    if (el.id === 'vs-onboard') { try { window.VSShell.closeGuide(); return true; } catch (e) { el.classList.remove('open'); return true; } }
    if (el.id === 'tutor-widget') return click($('#btn-close-tutor', el)) || (el.classList.remove('open'), true);
    if (el.classList.contains('sh-ov')) { x = $('[data-a="close"]', el) || $('[data-close]', el); if (x) return click(x); el.classList.remove('open'); return true; }
    x = $('[data-close="' + el.id + '"]', el) || $('[data-close]', el);
    if (x) return click(x);
    el.classList.remove('open'); return true;
  }
  // chiude il livello in cima; restituisce true se ha fatto qualcosa
  function closeTop() {
    // Android: primo "Indietro" chiude la tastiera, non la schermata (evita di perdere il testo OCR)
    try {
      if (isAndroid && body().classList.contains('vs-keyboard')) {
        var ae = document.activeElement;
        if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) {
          ae.blur();
          body().classList.remove('vs-keyboard');
          return true;
        }
      }
    } catch(e){window.VSLog&&VSLog.warn('gestures',e)}
    trackOpened();
    if (opened.length) return closeWindow(opened[opened.length - 1]);
    if (kids()) { try { AlgorKids.go('home'); return true; } catch(e){window.VSLog&&VSLog.warn('gestures',e)} }
    if (has('vs-tutor-on') && window.VSTutor && VSTutor.back) { try { VSTutor.back(); return true; } catch(e){window.VSLog&&VSLog.warn('gestures',e)} }
    var home = $('#vs-nav [data-dest="home"]');
    if (home && (has('vs-lesson-on') || has('vs-all-on') || onStudio() || has('vs-tutor-on'))) return click(home);
    return false;
  }

  // ---- cronologia
  function sync() {
    var n = count();
    if (n > pushed) { for (var i = pushed; i < n; i++) { try { history.pushState({ vs: i + 1 }, ''); } catch(e){window.VSLog&&VSLog.warn('gestures',e)} } pushed = n; }
    else if (n < pushed) { var d = pushed - n; pushed = n; ign.push(Date.now()); try { history.go(-d); } catch (e) { ign.pop(); } }
  }
  var raf = 0; function schedule() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; sync(); }); }
  window.addEventListener('popstate', function () {
    var nw = Date.now(); ign = ign.filter(function (t0) { return nw - t0 < 700; });   // un go() senza popstate non deve inghiottire un gesto vero
    if (ign.length) { ign.shift(); return; }
    if (pushed > 0) {
      pushed--;
      var did = closeTop();
      setTimeout(sync, 80);            // se non è cambiato nulla (es. un passo indietro nel Tutor) rimette la voce di cronologia
      if (!did) schedule();
      return;
    }
    // siamo in Home e l'utente ha fatto «indietro»: doppio gesto per uscire
    var t = Date.now();
    if (t - lastExit < 2500) { lastExit = 0; try { history.back(); } catch(e){window.VSLog&&VSLog.warn('gestures',e)} return; }
    lastExit = t; toast('Scorri ancora per uscire');
    try { history.pushState({ vsHome: 1 }, ''); } catch(e){window.VSLog&&VSLog.warn('gestures',e)}
  });
  function init() {
    try {
      var st = history.state;
      if (!(st && (st.vsHome || st.vs))) { history.replaceState({ vsRoot: 1 }, ''); history.pushState({ vsHome: 1 }, ''); }
      else if (st.vs) history.replaceState({ vsHome: 1 }, '');
    } catch(e){window.VSLog&&VSLog.warn('gestures',e)}
    new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'], subtree: true, childList: true });
    schedule();
    // X di chiusura: nascoste nell'app installata su Android (si chiude col gesto). Si possono rimettere da Altro > Impostazioni.
    applyX();
    // iPhone/iPad installati: niente gesto di sistema → swipe dal bordo
    if (isIOS && standalone) {
      var sx = 0, sy = 0, edge = false;
      document.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; edge = sx < 22 || sx > window.innerWidth - 22; }, { passive: true });
      document.addEventListener('touchend', function (e) { if (!edge) return; var t = e.changedTouches[0]; if (Math.abs(t.clientX - sx) > 80 && Math.abs(t.clientY - sy) < 60) { try { history.back(); } catch(x){window.VSLog&&VSLog.warn('gestures',x)} } edge = false; }, { passive: true });
    }
  }
  function xHidden() { try { var v = localStorage.getItem('vs_x_close'); if (v === 'show') return false; if (v === 'hide') return true; } catch(e){window.VSLog&&VSLog.warn('gestures',e)} return isAndroid && standalone; }
  function applyX() { body().classList.toggle('vs-nox', xHidden()); }
  function toggleX() { var hide = !body().classList.contains('vs-nox'); try { localStorage.setItem('vs_x_close', hide ? 'hide' : 'show'); } catch(e){window.VSLog&&VSLog.warn('gestures',e)} applyX(); toast(hide ? 'Pulsanti X nascosti: chiudi con il gesto indietro' : 'Pulsanti X visibili'); return hide; }
  window.VSGestures = { init: init, closeTop: closeTop, count: count, toggleX: toggleX, xHidden: function () { return body().classList.contains('vs-nox'); }, _pushed: function () { return pushed; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
