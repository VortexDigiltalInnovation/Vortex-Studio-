/* 42.9u — Barra inferiore a scomparsa: si nasconde scorrendo in giù (o spostando la mappa),
   torna scorrendo in su, toccando la linguetta o cambiando schermata. Solo con la barra in basso. */
(function () {
  'use strict';
  var root = document.documentElement, HIDE = 'vs-nav-hidden';
  var nav, grip, lock = 0, touched = 0, last = new WeakMap(), sum = 0, drag = null, sig = '';
  var narrow = window.matchMedia('(max-width:1199px)');

  function usable() { return nav && narrow.matches && getComputedStyle(nav).display !== 'none'; }
  function set(hide) {
    if (hide && !usable()) return;
    sum = 0;
    if (root.classList.contains(HIDE) === hide) return;
    root.classList.toggle(HIDE, hide); lock = Date.now() + 400;
    setTimeout(function () { try { window.VSStudio && window.VSStudio.measure(); } catch (e) { } }, 280);
  }
  function onScroll(e) {
    var el = e.target === document ? document.scrollingElement : e.target;
    if (!el || el.nodeType !== 1 || (nav && nav.contains(el))) return;
    var y = el.scrollTop, prev = last.get(el); last.set(el, y);
    var d = y - (prev === undefined ? 0 : prev), now = Date.now();
    if (!d || now < lock || now - touched > 2500) return;   // ignora gli scorrimenti fatti dal codice
    if (y <= 8) return set(false);
    sum = (sum > 0) === (d > 0) ? sum + d : d;
    // pagine troppo corte: nascondere la barra le farebbe «saltare»
    if (sum > 24 && y > 40 && el.scrollHeight - el.clientHeight > 140) set(true);
    else if (sum < -24 && el.scrollHeight - el.clientHeight - y > 4) set(false);
  }
  function touch() { touched = Date.now(); }
  function signature() {
    var c = document.body.classList, cur = nav.querySelector('[aria-current="page"]');
    return (cur ? cur.getAttribute('data-dest') : '') + ['vs-home-on', 'vs-all-on', 'vs-lesson-on', 'vs-tutor-on', 'vs-modal-open', 'kids-on'].map(function (k) { return c.contains(k) ? 1 : 0; }).join('');
  }
  function changed() { var s = signature(); if (s !== sig) { sig = s; set(false); } }

  function init() {
    nav = document.getElementById('vs-nav');
    if (!nav) return setTimeout(init, 200);
    grip = document.createElement('button');
    grip.id = 'vs-navgrip'; grip.type = 'button'; grip.setAttribute('data-vs-protect', '');
    grip.setAttribute('aria-label', 'Mostra la barra di navigazione');
    grip.addEventListener('click', function () { set(false); });
    document.body.appendChild(grip);

    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    ['touchstart', 'touchmove', 'touchend', 'wheel'].forEach(function (t) { document.addEventListener(t, touch, { capture: true, passive: true }); });
    // mappa (non scorre, si trascina)
    document.addEventListener('pointerdown', function (e) { drag = e.target.closest && e.target.closest('#canvas-container') ? { x: e.clientX, y: e.clientY } : null; }, true);
    document.addEventListener('pointermove', function (e) { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 24) { drag = null; set(true); } }, true);
    document.addEventListener('pointerup', function () { drag = null; }, true);
    nav.addEventListener('focusin', function () { set(false); });

    sig = signature();
    new MutationObserver(changed).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(changed).observe(nav, { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
    var reset = function () { if (!narrow.matches) set(false); };
    if (narrow.addEventListener) narrow.addEventListener('change', reset);
  }
  window.VSNavHide = { show: function () { set(false); }, hide: function () { set(true); } };
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();
