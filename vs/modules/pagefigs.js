/* Vortex Study 41.38 — FIGURE DALLA PAGINA
   Perché: le immagini cercate in rete sono spesso poco pertinenti; la figura giusta è già sulla pagina del libro che hai fotografato.
   Come: quando crei una lezione le pagine fotografate vengono tenute (ridotte) sul telefono, in IndexedDB. Nella lezione, «✂️ Figure dalla pagina»
   apre le pagine: trascini un rettangolo, «Ritaglia» salva la figura, che resta nella lezione. Tutto resta sul dispositivo, niente va in rete. */
(function () {
  'use strict';
  var DB = 'vs_pagefigs_v1', MAXW = 1400, FIGW = 900;
  var cur = null;   // lezione aperta

  function db() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no-idb'));
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('pages'); r.result.createObjectStore('figs'); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function get(store, k) { return db().then(function (d) { return new Promise(function (res, rej) { var q = d.transaction(store).objectStore(store).get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); }; }); }).catch(function () { return undefined; }); }
  function put(store, k, v) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(store, 'readwrite'); t.objectStore(store).put(v, k); t.oncomplete = res; t.onerror = function () { rej(t.error); }; }); }).catch(function () { /* senza spazio: la funzione resta spenta */ }); }

  function load(url) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = url; }); }
  function shrink(img, rot, maxw, q) {
    var W0 = rot % 180 ? img.height : img.width, H0 = rot % 180 ? img.width : img.height, k = Math.min(1, maxw / W0);
    var c = document.createElement('canvas'); c.width = Math.round(W0 * k); c.height = Math.round(H0 * k);
    var x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180); x.scale(k, k); x.drawImage(img, -img.width / 2, -img.height / 2);
    return c.toDataURL('image/jpeg', q);
  }

  // 1) le pagine fotografate -> IndexedDB (evento mandato da scanner.makeLesson)
  window.addEventListener('am:pages', function (e) {
    var d = e.detail || {}; if (!d.lessonId || !d.images || !d.images.length) return;
    Promise.all(d.images.map(function (im) { return load(im.url).then(function (i) { return shrink(i, im.rot || 0, MAXW, .82); }).catch(function () { return null; }); }))
      .then(function (list) {
        list = list.filter(Boolean); if (!list.length) return;
        return get('pages', d.lessonId).then(function (old) { return put('pages', d.lessonId, (d.append && old ? old : []).concat(list)); });
      });
  });

  // 2) nella lezione: figure salvate + pulsante
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function render(L) {
    var pane = document.getElementById('pane-lesson'); if (!pane || !L) return;
    var old = document.getElementById('lesson-figs'); if (old) old.remove();
    Promise.all([get('pages', L.id), get('figs', L.id)]).then(function (r) {
      if (!cur || cur.id !== L.id) return;
      var pages = r[0] || [], figs = r[1] || [];
      if (!pages.length && !figs.length) return;
      var box = document.createElement('div'); box.id = 'lesson-figs'; box.className = 'lesson-section';
      var h = '<h3>✂️ Figure dalla tua pagina</h3>';
      if (figs.length) h += '<div class="pf-grid">' + figs.map(function (f, i) { return '<figure class="pf-fig"><img src="' + f + '" alt="Figura ' + (i + 1) + ' dalla pagina"><button type="button" class="pf-del" data-del="' + i + '" aria-label="Elimina la figura ' + (i + 1) + '">✕</button></figure>'; }).join('') + '</div>';
      else h += '<p class="hint-text">Ritaglia dalla pagina fotografata il disegno, la mappa o la tabella giusta: resta qui nella lezione.</p>';
      if (pages.length) h += '<button type="button" class="vs-btn vs-btn--soft pf-add" data-pf="open">✂️ ' + (figs.length ? 'Ritaglia un’altra figura' : 'Ritaglia una figura') + '</button>';
      box.innerHTML = h;
      var intro = pane.querySelector('.lesson-intro'); if (intro && intro.nextSibling) pane.insertBefore(box, intro.nextSibling); else pane.appendChild(box);
      box.addEventListener('click', function (ev) {
        var del = ev.target.closest('[data-del]'), op = ev.target.closest('[data-pf="open"]');
        if (del) { var i = +del.getAttribute('data-del'); get('figs', L.id).then(function (fs) { fs = fs || []; fs.splice(i, 1); return put('figs', L.id, fs); }).then(function () { render(L); }); }
        if (op) openCropper(L, pages);
      });
    });
  }
  window.addEventListener('am:lesson-open', function (e) { cur = e.detail; render(cur); });

  // 3) ritaglio
  function openCropper(L, pages) {
    var m = document.createElement('div'); m.id = 'pf-modal'; m.className = 'pf-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Ritaglia una figura');
    m.innerHTML = '<div class="pf-top"><b>Trascina un rettangolo sulla figura</b><button type="button" class="vs-btn" data-pf="close">Chiudi</button></div>' +
      '<div class="pf-stage" id="pf-stage"><img id="pf-img" alt="Pagina fotografata" draggable="false"><div class="pf-sel" id="pf-sel" hidden></div></div>' +
      '<div class="pf-bar"><button type="button" class="vs-btn" data-pf="prev">◀</button><span id="pf-n"></span><button type="button" class="vs-btn" data-pf="next">▶</button>' +
      '<button type="button" class="vs-btn vs-btn--primary" data-pf="cut" disabled>Ritaglia</button></div>';
    document.body.appendChild(m);
    var idx = 0, sel = null, img = m.querySelector('#pf-img'), st = m.querySelector('#pf-stage'), box = m.querySelector('#pf-sel'), cut = m.querySelector('[data-pf="cut"]');
    function show() { img.src = pages[idx]; m.querySelector('#pf-n').textContent = 'Pagina ' + (idx + 1) + '/' + pages.length; sel = null; box.hidden = true; cut.disabled = true; }
    show();
    var start = null;
    function pt(ev) { var r = img.getBoundingClientRect(); return { x: Math.max(0, Math.min(r.width, ev.clientX - r.left)), y: Math.max(0, Math.min(r.height, ev.clientY - r.top)), w: r.width, h: r.height }; }
    st.addEventListener('pointerdown', function (ev) { if (ev.target !== img && ev.target !== box) return; start = pt(ev); try { st.setPointerCapture(ev.pointerId); } catch (e) { } ev.preventDefault(); });
    st.addEventListener('pointermove', function (ev) {
      if (!start) return; var p = pt(ev), x = Math.min(start.x, p.x), y = Math.min(start.y, p.y), w = Math.abs(p.x - start.x), h = Math.abs(p.y - start.y);
      var r = img.getBoundingClientRect(), s = st.getBoundingClientRect();
      box.hidden = false; box.style.left = (r.left - s.left + st.scrollLeft + x) + 'px'; box.style.top = (r.top - s.top + st.scrollTop + y) + 'px'; box.style.width = w + 'px'; box.style.height = h + 'px';
      sel = { x: x / p.w, y: y / p.h, w: w / p.w, h: h / p.h }; cut.disabled = !(w > 24 && h > 24);
    });
    function up() { start = null; } st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    function close() { m.remove(); render(L); }
    m.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-pf]'); if (!b) return; var a = b.getAttribute('data-pf');
      if (a === 'close') close();
      if (a === 'prev' && idx > 0) { idx--; show(); }
      if (a === 'next' && idx < pages.length - 1) { idx++; show(); }
      if (a === 'cut' && sel) {
        var nw = img.naturalWidth, nh = img.naturalHeight, c = document.createElement('canvas'), k = Math.min(1, FIGW / (sel.w * nw));
        c.width = Math.max(1, Math.round(sel.w * nw * k)); c.height = Math.max(1, Math.round(sel.h * nh * k));
        c.getContext('2d').drawImage(img, sel.x * nw, sel.y * nh, sel.w * nw, sel.h * nh, 0, 0, c.width, c.height);
        var data = c.toDataURL('image/jpeg', .85);
        get('figs', L.id).then(function (fs) { fs = fs || []; fs.push(data); return put('figs', L.id, fs); }).then(function () { if (window.VSApp && VSApp.toast) VSApp.toast('Figura salvata nella lezione'); close(); });
      }
    });
    var dm = document.getElementById('pf-modal'); if (dm && dm !== m) dm.remove();
  }
  window.VSPageFigs = { _get: get, _put: put };
})();
