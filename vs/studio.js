/* v41.12 — Studio più chiaro:
   1) misura l'altezza REALE del pannello in basso (Tutor + barra) e la dà ai controlli della mappa, così non finiscono sotto;
   2) barra «Mappa | Elenco | Le mie mappe» con le parole scritte (prima: due icone senza nome e le mappe nascoste nel menu Esporta). */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var has = function (c) { return document.body.classList.contains(c); };

  // ---- 1) altezza del pannello in basso
  function measure() {
    try {
      var vh = window.innerHeight, top = vh;
      ['#vs-tutorbar', '#vs-nav', '#vs-navgrip'].forEach(function (s) {
        var e = $(s); if (!e) return; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
        var r = e.getBoundingClientRect(); if (r.height > 0 && r.top < top) top = r.top;
      });
      var h = Math.max(0, Math.round(vh - top));
      if (h !== measure.h) { measure.h = h; document.body.style.setProperty('--dock-h', h + 'px'); }
    } catch(e){window.VSLog&&VSLog.warn('studio',e)}
  }

  // ---- 2) barra Studio
  function mapCount() { try { var a = JSON.parse(localStorage.getItem('algormind_maps_v1') || '[]'); return Array.isArray(a) ? a.length : 0; } catch (e) { return 0; } }
  var bar;
  function build() {
    bar = document.createElement('div'); bar.id = 'vs-mapbar'; bar.hidden = true;
    bar.innerHTML =
      '<div class="mb-seg" role="tablist" aria-label="Come vedere la mappa">' +
      '<button type="button" data-mb="map" role="tab"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="2.6"/><circle cx="5.5" cy="18" r="2.6"/><circle cx="18.5" cy="18" r="2.6"/><path d="M12 8.1v4.1M12 12.2 6.7 15.6M12 12.2l5.3 3.4" fill="none"/></svg><span>Mappa</span></button>' +
      '<button type="button" data-mb="outline" role="tab"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="6.5" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="5" cy="17.5" r="1.4"/><path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h7" fill="none"/></svg><span>Elenco</span></button></div>' +
      '<button type="button" class="mb-lib" data-mb="lib" aria-label="Le mie mappe"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg><span>Mappe</span><b class="mb-n">0</b></button>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mb]'); if (!b) return; var k = b.getAttribute('data-mb');
      if (k === 'lib') { var m = $('#modal-maps'); if (m) m.classList.add('open'); return; }
      var t = $(k === 'map' ? '#tab-map' : '#tab-outline'); if (t) t.click(); sync();
    });
    var m = $('#modal-maps');
    if (m) {
      var nb = $('#mm-new'), sv = $('#mm-save');
      if (nb) nb.addEventListener('click', function () { var n = $('#btn-new-blank'); if (n) n.click(); m.classList.remove('open'); var t = $('#tab-map'); if (t) t.click(); sync(); });
      if (sv) sv.addEventListener('click', function () { var s = $('#btn-save-map'); if (s) s.click(); });
      m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('open'); });   // tocco fuori = chiude
    }
    document.addEventListener('vs-maps-changed', sync);
  }
  function onStudio() { try { if (window.VSShell && window.VSShell.isStudio) return !!window.VSShell.isStudio(); } catch(e){window.VSLog&&VSLog.warn('studio',e)} var t = $('#vs-nav [data-dest="studio"]'); return !!t && t.getAttribute('aria-current') === 'page'; }   // 41.97: Studio non è più una tab
  function sync() {
    if (!bar) return;
    var show = onStudio() && !['vs-home-on', 'vs-all-on', 'vs-lesson-on', 'vs-lesson-open', 'vs-modal-open', 'vs-tutor-on', 'kids-on', 'vs-kid'].some(has);
    bar.hidden = !show;
    var was = has('vs-mapbar-on'); document.body.classList.toggle('vs-mapbar-on', show);
    if (was !== show) { try { window.dispatchEvent(new Event('resize')); } catch(e){window.VSLog&&VSLog.warn('studio',e)} }   // la mappa si riadatta all'area libera
    var out = has('vs-outline-on');
    var a = bar.querySelector('[data-mb="map"]'), o = bar.querySelector('[data-mb="outline"]');
    a.classList.toggle('on', !out); o.classList.toggle('on', out); a.setAttribute('aria-selected', String(!out)); o.setAttribute('aria-selected', String(out));
    bar.querySelector('.mb-n').textContent = String(mapCount());
    measure();
  }
  function init() {
    build();
    new MutationObserver(function () { measure(); sync(); }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: false });
    var nav = $('#vs-nav'); if (nav) new MutationObserver(sync).observe(nav, { attributes: true, subtree: true, attributeFilter: ['aria-current', 'class', 'style'] });
    ['#vs-tutorbar', '#vs-nav'].forEach(function (s) { var e = $(s); if (e && window.ResizeObserver) new ResizeObserver(measure).observe(e); });
    window.addEventListener('resize', measure); window.addEventListener('orientationchange', function () { setTimeout(measure, 250); });
    sync(); setTimeout(sync, 600); setInterval(measure, 1500);
  }
  window.VSStudio = { measure: measure, sync: sync };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
