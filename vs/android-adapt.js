/* Vortex Study — adattamento Android / telefono (tastiera, viewport, standalone).
   Complementa shell.applyDevice e gestures: non sostituisce la logica di navigazione. */
(function () {
  'use strict';
  var body = function () { return document.body; };
  var baseH = 0;

  function markKeyboard() {
    var b = body(); if (!b) return;
    var vv = window.visualViewport;
    var h = vv ? vv.height : window.innerHeight;
    if (!baseH) baseH = Math.max(window.innerHeight, h);
    // Su Android Chrome la tastiera riduce visualViewport; soglia ~25%
    var open = vv && baseH > 0 && (baseH - h) > Math.min(180, baseH * 0.18);
    b.classList.toggle('vs-keyboard', !!open);
    if (vv) {
      b.style.setProperty('--vv-height', h + 'px');
      b.style.setProperty('--vv-offset', (vv.offsetTop || 0) + 'px');
    }
  }

  function onOrient() {
    baseH = 0;
    setTimeout(function () {
      baseH = window.innerHeight;
      markKeyboard();
    }, 350);
  }

  function scrollFocusedIntoView() {
    var el = document.activeElement;
    if (!el || !/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return;
    setTimeout(function () {
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {
        try { el.scrollIntoView(true); } catch(x){window.VSLog&&VSLog.warn('android-adapt',x)}
      }
    }, 300);
  }

  function lockScroll() {
    var b = body(); if (!b) return;
    var lock = b.classList.contains('vs-modal-open') || b.classList.contains('vs-lesson-open');
    b.classList.toggle('vs-scroll-lock', !!lock && b.classList.contains('vs-android'));
  }

  function init() {
    markKeyboard();
    try {
      new MutationObserver(lockScroll).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    } catch(e){window.VSLog&&VSLog.warn('android-adapt',e)}
    lockScroll();
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', markKeyboard);
      visualViewport.addEventListener('scroll', markKeyboard);
    }
    window.addEventListener('resize', markKeyboard);
    window.addEventListener('orientationchange', onOrient);
    document.addEventListener('focusin', function (e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) scrollFocusedIntoView();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
