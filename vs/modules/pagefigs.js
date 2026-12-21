/* Vortex Study 41.58 — FIGURE DALLA PAGINA + COPERTINE SCHEDE
   Perché: le immagini cercate in rete sono spesso poco pertinenti; la figura giusta è già sulla pagina del libro che hai fotografato.
   Come: quando crei una lezione le pagine fotografate vengono tenute (ridotte) sul telefono, in IndexedDB. Nella lezione, «✂️ Figure dalla pagina»
   apre le pagine: trascini un rettangolo, «Ritaglia» salva la figura, che resta nella lezione. Tutto resta sul dispositivo, niente va in rete.
   41.58: ogni lezione ha una COPERTINA (thumbnail) usata nelle schede di Home e Archivio. Priorità:
     1) prima figura ritagliata / auto-rilevata dalla pagina
     2) prima pagina fotografata (ridotta a 320px)
     3) URL Wikimedia salvato da AlgorImages su L.cover
     4) fallback colore+emoji della materia (sempre disponibile, anche offline) */
(function () {
  'use strict';
  var DB = 'vs_pagefigs_v1', MAXW = 1800, FIGW = 1200, COVERW = 320;
  var cur = null;   // lezione aperta

  function db() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no-idb'));
      var r = indexedDB.open(DB, 2);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('pages')) d.createObjectStore('pages');
        if (!d.objectStoreNames.contains('figs')) d.createObjectStore('figs');
        if (!d.objectStoreNames.contains('covers')) d.createObjectStore('covers');
      };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function get(store, k) { return db().then(function (d) { return new Promise(function (res, rej) { var q = d.transaction(store).objectStore(store).get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); }; }); }).catch(function () { return undefined; }); }
  function put(store, k, v) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(store, 'readwrite'); t.objectStore(store).put(v, k); t.oncomplete = res; t.onerror = function () { rej(t.error); }; }); }).catch(function () { /* senza spazio: la funzione resta spenta */ }); }
  function del(store, k) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(store, 'readwrite'); t.objectStore(store).delete(k); t.oncomplete = res; t.onerror = function () { rej(t.error); }; }); }).catch(function () { }); }

  function load(url) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = url; }); }
  function shrink(img, rot, maxw, q) {
    var W0 = rot % 180 ? img.height : img.width, H0 = rot % 180 ? img.width : img.height, k = Math.min(1, maxw / W0);
    var c = document.createElement('canvas'); c.width = Math.round(W0 * k); c.height = Math.round(H0 * k);
    var x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180); x.scale(k, k); x.drawImage(img, -img.width / 2, -img.height / 2);
    var o = c; try { o = window.VSEnhance.enhance(c, { max: Math.max(c.width, c.height) }); } catch(e){window.VSLog&&VSLog.warn('figure',e)}
    return o.toDataURL('image/jpeg', q);
  }
  /* riduce un dataURL/URL a thumbnail di copertina */
  function toCover(src) {
    return load(src).then(function (img) {
      var side = Math.max(img.width, img.height), k = Math.min(1, COVERW / side);
      var w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      return c.toDataURL('image/jpeg', 0.72);
    });
  }


  /* 41.46 — TROVA LE FIGURE DA SOLA. Senza AI e senza rete: si guarda la pagina a blocchi. Il testo è nero su carta chiara (poca saturazione, grigio chiaro quando si rimpicciolisce);
     foto, grafici e disegni sono colorati o scuri. I blocchi «da figura» vicini si uniscono, si tengono i gruppi abbastanza grandi e pieni, si scartano striscioni sottili e la pagina intera.
     È un'euristica: sbaglia qualche volta (un riquadro colorato può sembrare una figura), per questo ogni figura ha la ✕ per toglierla. */
  function detectFigures(img) {
    var W = 240, k = W / img.width, H = Math.max(8, Math.round(img.height * k)), c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H); var d = x.getImageData(0, 0, W, H).data;
    var CS = 6, gw = Math.floor(W / CS), gh = Math.floor(H / CS), g = new Uint8Array(gw * gh);
    for (var gy = 0; gy < gh; gy++) for (var gx = 0; gx < gw; gx++) {
      var sat = 0, lum = 0, n = 0;
      for (var yy = 0; yy < CS; yy++) for (var xx = 0; xx < CS; xx++) {
        var i = ((gy * CS + yy) * W + gx * CS + xx) * 4, r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
        sat += mx ? (mx - mn) / mx : 0; lum += 0.299 * r + 0.587 * gg + 0.114 * b; n++;
      }
      sat /= n; lum /= n;
      g[gy * gw + gx] = (sat > 0.22 || lum < 140) ? 1 : 0;
    }
    // margine: il tavolo attorno alla pagina è scuro
    var mx_ = Math.max(1, Math.round(gw * 0.04)), my_ = Math.max(1, Math.round(gh * 0.03));
    for (var y = 0; y < gh; y++) for (var x2 = 0; x2 < gw; x2++) if (x2 < mx_ || x2 >= gw - mx_ || y < my_ || y >= gh - my_) g[y * gw + x2] = 0;
    // chiusura: un blocco vuoto circondato da blocchi pieni (cielo chiaro in una foto) diventa pieno
    var h = new Uint8Array(g);
    for (var y1 = 1; y1 < gh - 1; y1++) for (var x1 = 1; x1 < gw - 1; x1++) if (!g[y1 * gw + x1]) {
      var nb = g[(y1 - 1) * gw + x1] + g[(y1 + 1) * gw + x1] + g[y1 * gw + x1 - 1] + g[y1 * gw + x1 + 1]; if (nb >= 3) h[y1 * gw + x1] = 1;
    }
    for (var pass = 0; pass < 2; pass++) { var t = new Uint8Array(h); for (var y2 = 1; y2 < gh - 1; y2++) for (var x3 = 1; x3 < gw - 1; x3++) if (h[y2 * gw + x3]) { t[(y2 - 1) * gw + x3] = t[(y2 + 1) * gw + x3] = t[y2 * gw + x3 - 1] = t[y2 * gw + x3 + 1] = 1; } h = t; }
    var seen = new Uint8Array(gw * gh), out = [];
    for (var s0 = 0; s0 < gw * gh; s0++) {
      if (!h[s0] || seen[s0]) continue;
      var st = [s0], x0 = gw, y0 = gh, x9 = 0, y9 = 0, cnt = 0, raw = 0; seen[s0] = 1;
      while (st.length) { var q = st.pop(), qx = q % gw, qy = (q / gw) | 0; cnt++; raw += g[q]; if (qx < x0) x0 = qx; if (qx > x9) x9 = qx; if (qy < y0) y0 = qy; if (qy > y9) y9 = qy;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (dd) { var nx = qx + dd[0], ny = qy + dd[1]; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) return; var ni = ny * gw + nx; if (h[ni] && !seen[ni]) { seen[ni] = 1; st.push(ni); } }); }
      var bw = x9 - x0 + 1, bh = y9 - y0 + 1, area = bw * bh / (gw * gh);
      if (bw < gw * 0.18 || bh < gh * 0.07 || area < 0.035 || area > 0.62) continue;
      if (Math.max(bw / bh, bh / bw) > 6) continue;
      if (cnt / (bw * bh) < 0.55 || raw / (bw * bh) < 0.2) continue;
      var pad = 1; out.push({ x: Math.max(0, x0 - pad) / gw, y: Math.max(0, y0 - pad) / gh, w: Math.min(gw, bw + 2 * pad) / gw, h: Math.min(gh, bh + 2 * pad) / gh, a: area });
    }
    return out.sort(function (a, b) { return b.a - a.a; }).slice(0, 3);
  }
  function cropData(img, r) {
    var k = Math.min(1, FIGW / (r.w * img.width)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(r.w * img.width * k)); c.height = Math.max(1, Math.round(r.h * img.height * k));
    c.getContext('2d').drawImage(img, r.x * img.width, r.y * img.height, r.w * img.width, r.h * img.height, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85);
  }
  // 42.9ar: nelle foto vere (tovaglia, pagine accanto) la ricerca a colori non basta: pagina e figure le indica l'AI
  var found = {};
  function box(b) { if (!b || b.length !== 4) return null; var r = { y: b[0] / 1000, x: b[1] / 1000, h: (b[2] - b[0]) / 1000, w: (b[3] - b[1]) / 1000 }; return r.x >= 0 && r.y >= 0 && r.w > .05 && r.h > .04 && r.x + r.w <= 1.001 && r.y + r.h <= 1.001 ? r : null; }
  function look(url) {
    var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 30000);
    var q = 'Foto di un libro. Considera SOLO la pagina principale, non quelle accanto né il tavolo. Restituisci il riquadro della pagina e di ogni foto, cartina, disegno o grafico al suo interno (non i blocchi di testo). Coordinate [ymin,xmin,ymax,xmax] da 0 a 1000. In "angoli" metti i 4 angoli della pagina principale come [y,x]: alto-sinistra, alto-destra, basso-destra, basso-sinistra. Solo JSON: {"pagina":[0,0,1000,1000],"angoli":[[0,0],[0,1000],[1000,1000],[1000,0]],"figure":[[0,0,0,0]]}';
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(AlgorAI.effectiveKey()), { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ac.signal, body: JSON.stringify({ contents: [{ parts: [{ text: q }, { inline_data: { mime_type: 'image/jpeg', data: url.split(',')[1] } }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { clearTimeout(tm); var t = j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join(''); var o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); return { corners: o.angoli, page: box(o.pagina), figs: (o.figure || []).map(box).filter(Boolean).slice(0, 8) }; });
  }
  // 42.9as: raddrizza la prospettiva dai 4 angoli della pagina
  function homography(from, to) { // risolve gli 8 coefficienti che portano i punti «from» su «to»
    var A = [];
    from.forEach(function (p, i) { var q = to[i]; A.push([p[0], p[1], 1, 0, 0, 0, -p[0] * q[0], -p[1] * q[0], q[0]], [0, 0, 0, p[0], p[1], 1, -p[0] * q[1], -p[1] * q[1], q[1]]); });
    for (var c = 0; c < 8; c++) {
      var m = c; for (var r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
      var t = A[c]; A[c] = A[m]; A[m] = t;
      for (r = 0; r < 8; r++) if (r !== c) { var k = A[r][c] / A[c][c]; for (var j = c; j < 9; j++) A[r][j] -= k * A[c][j]; }
    }
    var h = A.map(function (row, i) { return row[8] / row[i]; });
    return function (x, y) { var d = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]; };
  }
  function quad(a) { // angoli [y,x] 0-1000: alto-sx, alto-dx, basso-dx, basso-sx; convesso e abbastanza grande
    if (!a || a.length !== 4 || !a.every(function (p) { return p && p.length === 2 && p[0] >= 0 && p[0] <= 1000 && p[1] >= 0 && p[1] <= 1000; })) return null;
    var q = a.map(function (p) { return [p[1] / 1000, p[0] / 1000]; }), area = 0;
    for (var i = 0; i < 4; i++) { var u = q[i], v = q[(i + 1) % 4], w = q[(i + 2) % 4]; if ((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0]) <= 0) return null; area += u[0] * v[1] - v[0] * u[1]; }
    return area / 2 > .25 ? q : null;
  }
  function warp(im, q, figs) {
    var W0 = im.width, H0 = im.height, s = q.map(function (p) { return [p[0] * W0, p[1] * H0]; });
    function len(i, j) { return Math.hypot(s[i][0] - s[j][0], s[i][1] - s[j][1]); }
    var W = Math.round(Math.max(len(0, 1), len(3, 2))), H = Math.round(Math.max(len(0, 3), len(1, 2))), rect = [[0, 0], [W, 0], [W, H], [0, H]];
    var src = document.createElement('canvas'); src.width = W0; src.height = H0; var sx = src.getContext('2d'); sx.drawImage(im, 0, 0);
    var d = sx.getImageData(0, 0, W0, H0).data, c = document.createElement('canvas'); c.width = W; c.height = H;
    var cx = c.getContext('2d'), out = cx.createImageData(W, H), o = out.data, back = homography(rect, s), fwd = homography(s, rect);
    for (var y = 0, n = 0; y < H; y++) for (var x = 0; x < W; x++, n += 4) {
      var p = back(x, y), px = Math.min(W0 - 2, Math.max(0, p[0])), py = Math.min(H0 - 2, Math.max(0, p[1])), ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy, i = (iy * W0 + ix) * 4, w = W0 * 4;
      for (var j = 0; j < 3; j++) o[n + j] = (d[i + j] * (1 - fx) + d[i + 4 + j] * fx) * (1 - fy) + (d[i + w + j] * (1 - fx) + d[i + w + 4 + j] * fx) * fy;
      o[n + 3] = 255;
    }
    cx.putImageData(out, 0, 0);
    var rects = figs.map(function (f) {
      var pts = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]].map(function (p) { return fwd(p[0] * W0, p[1] * H0); });
      var xs = pts.map(function (p) { return Math.min(1, Math.max(0, p[0] / W)); }), ys = pts.map(function (p) { return Math.min(1, Math.max(0, p[1] / H)); });
      var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys); return { x: x0, y: y0, w: Math.max.apply(null, xs) - x0, h: Math.max.apply(null, ys) - y0 };
    }).filter(function (f) { return f.w > .05 && f.h > .04; });
    return { canvas: c, rects: rects };
  }

  // foto pulita → pagina ritagliata, con le figure già individuate
  function tidy(url) {
    if (!canAI()) return Promise.resolve(url);
    return look(url).then(function (a) {
      var p = a.page && a.page.w * a.page.h > .25 ? a.page : { x: 0, y: 0, w: 1, h: 1 };
      return load(url).then(function (im) {
        var q = quad(a.corners);
        if (q) { var z = warp(im, q, a.figs), flat = z.canvas.toDataURL('image/jpeg', .88); found[sig(flat)] = z.rects; return flat; }
        var c = document.createElement('canvas'); c.width = Math.round(p.w * im.width); c.height = Math.round(p.h * im.height);
        c.getContext('2d').drawImage(im, p.x * im.width, p.y * im.height, c.width, c.height, 0, 0, c.width, c.height);
        var out = c.toDataURL('image/jpeg', .88);
        found[sig(out)] = a.figs.map(function (f) { var x = Math.max(0, (f.x - p.x) / p.w), y = Math.max(0, (f.y - p.y) / p.h); return { x: x, y: y, w: Math.min(1 - x, f.w / p.w), h: Math.min(1 - y, f.h / p.h) }; }).filter(function (f) { return f.w > .05 && f.h > .04; });
        return out;
      });
    }).catch(function () { return url; });
  }
  function rectsFor(url, im) { var r = found[sig(url)]; return r && r.length ? r : detectFigures(im); }

  // pagine (data URL) -> figure ritagliate (data URL); le già presenti non si ripetono
  function autoFigs(pages, have, geo, base) {   // 1.0.53: geo (facoltativo) raccoglie dove stava ogni figura sulla pagina
    have = have || []; var out = [];
    return pages.reduce(function (p, u, pi) { return p.then(function () { return load(u).then(function (im) { rectsFor(u, im).forEach(function (r) { var dd = cropData(im, r); if (have.indexOf(dd) < 0 && out.indexOf(dd) < 0) { out.push(dd); if (geo) geo[sig(dd)] = { p: (base || 0) + pi, r: { x: r.x, y: r.y, w: r.w, h: r.h } }; } }); }).catch(function () { }); }); }, Promise.resolve()).then(function () { return out.slice(0, 8); });
  }

  // 1) le pagine fotografate -> IndexedDB (evento mandato da scanner.makeLesson)
  //    41.58: salva anche una COPERTINA (prima figura auto o prima pagina) per le schede
  window.addEventListener('am:pages', function (e) {
    var d = e.detail || {}; if (!d.lessonId || !d.images || !d.images.length) return;
    var geo = {}, geoBase = 0;   // 1.0.53
    Promise.all(d.images.map(function (im) { return load(im.url).then(function (i) { return shrink(i, im.rot || 0, MAXW, .82); }).catch(function () { return null; }); }))
      .then(function (list) {
        list = list.filter(Boolean); if (!list.length) return;
        return Promise.all(list.map(tidy)).then(function (list) {
        return get('pages', d.lessonId).then(function (old) { geoBase = d.append && old ? old.length : 0; return put('pages', d.lessonId, (d.append && old ? old : []).concat(list)); })
          .then(function () { return Promise.all([get('figs', d.lessonId), autoFigs(list, undefined, geo, geoBase)]); })
          .then(function (r) {
            var have = r[0] || [], add = r[1].filter(function (f) { return have.indexOf(f) < 0; });
            var allFigs = have.concat(add);
            var chain = (add.length ? put('figs', d.lessonId, allFigs) : Promise.resolve()).then(function () { return saveGeo(d.lessonId, geo); });
            return chain.then(function () {
              // copertina: preferisci la prima figura rilevata, altrimenti la prima pagina
              var src = (allFigs[0] || list[0]);
              if (!src) return;
              return get('covers', d.lessonId).then(function (existing) {
                if (existing && !d.append) return; // non sovrascrivere una copertina già buona se è un'append
                return toCover(src).then(function (thumb) {
                  return put('covers', d.lessonId, thumb).then(function () {
                    window.dispatchEvent(new CustomEvent('am:cover-ready', { detail: { id: d.lessonId, src: thumb } }));
                  });
                });
              });
            }).then(function () { if (add.length) fresh[d.lessonId] = 1; autoPlace(d.lessonId); });
        });
          });
      });
  });

  // 2) nella lezione: figure salvate + pulsante
  function esc(s) { return window.VSEsc(s); }
  function render(L) {
    var pane = document.getElementById('pane-lesson'); if (!pane || !L) return;
    var old = document.getElementById('lesson-figs'); if (old) old.remove();
    Promise.all([get('pages', L.id), get('figs', L.id)]).then(function (r) {
      if (!cur || cur.id !== L.id) return;
      var pages = r[0] || [], figs = r[1] || [];
      var box = document.createElement('div'); box.id = 'lesson-figs'; box.className = 'lesson-section';
      var h = '<h3>✂️ Figure dalla tua pagina</h3>';
      if (figs.length) h += '<div class="pf-grid">' + figs.map(function (f, i) { return '<figure class="pf-fig"><img src="' + f + '" alt="Figura ' + (i + 1) + ' dalla pagina"><button type="button" class="pf-del" data-del="' + i + '" aria-label="Elimina la figura ' + (i + 1) + '">✕</button></figure>'; }).join('') + '</div>';
      else h += '<p class="hint-text">Ritaglia dalla pagina fotografata il disegno, la mappa o la tabella giusta: resta qui nella lezione.</p>';
      if (pages.length) h += '<button type="button" class="vs-btn vs-btn--soft pf-add" data-pf="auto">✨ Trova le figure da sola</button> ';
      if (pages.length) h += '<button type="button" class="vs-btn vs-btn--soft pf-add" data-pf="open">✂️ ' + (figs.length ? 'Ritaglia un’altra figura' : 'Ritaglia una figura') + '</button>';
      h += ' <label class="vs-btn vs-btn--primary pf-add pf-shot">📷 Fotografa dal libro<input type="file" accept="image/*" capture="environment" data-shot hidden></label>';
      h += ' <label class="vs-btn vs-btn--soft pf-add pf-shot">🖼️ Dalla galleria<input type="file" accept="image/*" multiple data-shot hidden></label>';
      box.innerHTML = h;
      inline(L, pane, box, figs);
      box.addEventListener('change', function (ev) { if (ev.target.matches('[data-shot]') && ev.target.files.length) addShots(L, box, Array.prototype.slice.call(ev.target.files)); });
      var intro = pane.querySelector('.lesson-intro'); if (intro && intro.nextSibling) pane.insertBefore(box, intro.nextSibling); else pane.appendChild(box);
      box.addEventListener('click', function (ev) {
        var del = ev.target.closest('[data-del]'), op = ev.target.closest('[data-pf="open"]'), au = ev.target.closest('[data-pf="auto"]');
        if (au) { au.disabled = true; au.textContent = 'Cerco…'; var geoA = {}; autoFigs(pages, figs, geoA, 0).then(function (add) { if (!add.length) { au.textContent = 'Nessuna figura trovata: ritaglia a mano'; return; } return put('figs', L.id, figs.concat(add)).then(function () { return saveGeo(L.id, geoA); }).then(function () { render(L); }); }); return; }
        if (del) { var i = +del.getAttribute('data-del'); get('figs', L.id).then(function (fs) { fs = fs || []; fs.splice(i, 1); return put('figs', L.id, fs); }).then(function () { render(L); }); }
        if (op) openCropper(L, pages);
      });
    });
  }
  // 42.9an: nuove foto dal libro direttamente nella lezione (pulite, poi scegli il ritaglio)
  function addShots(L, box, files) {
    var sk = document.createElement('div'); sk.className = 'pf-skel'; sk.setAttribute('role', 'status'); sk.setAttribute('aria-label', 'Miglioro la foto'); box.appendChild(sk);
    var out = [], raw = [];
    files.reduce(function (p, f) {
      return p.then(function () {
        var u = URL.createObjectURL(f);
        return new Promise(function (r) { setTimeout(r, 60); }).then(function () { return load(u); })
          .then(function (i) { out.push(shrink(i, 0, MAXW, .86)); raw.push(u); }).catch(function () { URL.revokeObjectURL(u); });
      });
    }, Promise.resolve()).then(function () { return Promise.all(out.map(tidy)); }).then(function (clean) {
      out = clean; sk.remove();
      var say = function (t) { if (window.VSApp && VSApp.toast) VSApp.toast(t); };
      if (!out.length) return say('Non riesco ad aprire la foto: prova con un’altra');
      return get('pages', L.id).then(function (old) {
        var all = (old || []).concat(out), at = all.length - out.length;
        return put('pages', L.id, all).then(function () { return get('pages', L.id); }).then(function (saved) {
          if (!saved || saved.length !== all.length) return say('Spazio insufficiente: foto non salvata');
          render(L); magic(L, all, at, raw, out);
        });
      });
    });
  }
  // 42.9ao: una scansione per ogni nuova pagina, le figure scelte entrano nella lezione
  function magic(L, all, at, raw, out) {
    if (!window.VSWow) return openCropper(L, all, at);
    var manual = -1;
    out.reduce(function (p, after, i) {
      return p.then(function () { return VSWow.show(raw[i], after); }).then(function (r) {
        if (r.manual && manual < 0) manual = at + i;
        if (!r.figs.length) return;
        return get('figs', L.id).then(function (fs) { return put('figs', L.id, (fs || []).concat(r.figs)); })
          .then(function () { return get('covers', L.id); })
          .then(function (c) { if (!c) return toCover(r.figs[0]).then(function (t) { return put('covers', L.id, t).then(function () { window.dispatchEvent(new CustomEvent('am:cover-ready', { detail: { id: L.id, src: t } })); }); }); });
      });
    }, Promise.resolve()).catch(function () { }).then(function () {
      raw.forEach(function (u) { URL.revokeObjectURL(u); });
      if (!cur || cur.id !== L.id) return;
      render(L); if (manual >= 0) openCropper(L, all, manual); else place(L);
    });
  }
  // 42.9ap: ogni figura accanto al paragrafo che la spiega (la sceglie l'AI guardando figura e testo)
  function sig(f) { return f.length + ':' + f.slice(-48); }
  // 1.0.53: dove stava la figura sulla pagina salvata (pagina + rettangolo 0..1): serve alla AR per farla uscire dal punto giusto
  function saveGeo(id, add) {
    var ks = Object.keys(add || {}); if (!ks.length) return Promise.resolve();
    return get('figs', 'geo:' + id).then(function (m) { m = m || {}; ks.forEach(function (k) { m[k] = add[k]; }); return put('figs', 'geo:' + id, m); });
  }
  function sections(pane) {
    return Array.prototype.slice.call(pane.querySelectorAll('.lesson-section')).filter(function (s) { return s.querySelector('h3 .num'); }).map(function (el) {
      var h = el.querySelector('h3').cloneNode(true); h.querySelector('.num').remove();
      return { el: el, title: h.textContent.trim(), text: ((el.querySelector('p') || {}).textContent || '').slice(0, 300) };
    });
  }
  function canAI() { try { return !!(window.AlgorAI && AlgorAI.effectiveKey() && (!AlgorAI.canReadPhotos || AlgorAI.canReadPhotos())); } catch (e) { return false; } }
  function inline(L, pane, box, figs) {
    pane.querySelectorAll('.pf-inline').forEach(function (n) { n.remove(); });
    return get('figs', 'pos:' + L.id).then(function (pos) {
      if (!cur || cur.id !== L.id || !box.isConnected) return;
      pos = pos || {}; var secs = sections(pane), waiting = 0;
      pane.querySelectorAll('.pf-inline').forEach(function (n) { n.remove(); });
      figs.forEach(function (f, i) {
        var p = pos[sig(f)], s = p && secs.filter(function (x) { return x.title === p.title; })[0];
        if (!s) { waiting++; return; }
        var fig = document.createElement('figure'); fig.className = 'pf-inline';
        fig.innerHTML = '<img class="am-zoomable" src="' + f + '" alt="' + esc(p.caption || s.title) + '"><figcaption>' + esc(p.caption) + '</figcaption><button type="button" class="vs-btn pf-add">Togli dal paragrafo</button>';
        fig.querySelector('button').onclick = function () { delete pos[sig(f)]; put('figs', 'pos:' + L.id, pos).then(function () { render(L); }); };
        s.el.appendChild(fig);
        var del = box.querySelector('[data-del="' + i + '"]'); if (del) del.closest('.pf-fig').remove();
      });
      if (waiting && secs.length && canAI()) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'vs-btn vs-btn--primary pf-add'; b.textContent = '✨ Metti le figure nel testo';
        b.onclick = function () { place(L, b); }; box.appendChild(b);
      }
    });
  }
  function toast(t) { if (window.VSApp && VSApp.toast) VSApp.toast(t); }
  function place(L, btn) {
    var pane = document.getElementById('pane-lesson'); if (!pane || !canAI() || !cur || cur.id !== L.id) return Promise.resolve();
    var secs = sections(pane), sk = document.createElement('div'); sk.className = 'pf-skel'; sk.setAttribute('role', 'status'); sk.setAttribute('aria-label', 'Cerco il paragrafo giusto');
    if (!secs.length) return Promise.resolve();
    if (btn) { btn.disabled = true; btn.after(sk); }
    return Promise.all([get('figs', L.id), get('figs', 'pos:' + L.id)]).then(function (r) {
      var pos = r[1] || {}, todo = (r[0] || []).filter(function (f) { return !pos[sig(f)]; }).slice(0, 6);
      if (!todo.length) return;
      var parts = [{ text: 'Abbina ogni figura al paragrafo della lezione che la spiega. Se nessun paragrafo la spiega, o è solo testo o decorazione, usa 0. Non forzare. Didascalia: breve, in italiano, solo ciò che si vede. Rispondi solo JSON: {"abbinamenti":[{"figura":1,"paragrafo":0,"didascalia":""}]}\n' + secs.map(function (s, i) { return (i + 1) + '. ' + s.title + ': ' + s.text; }).join('\n') }];
      todo.forEach(function (f, i) { parts.push({ text: 'Figura ' + (i + 1) }, { inline_data: { mime_type: 'image/jpeg', data: f.split(',')[1] } }); });
      var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 45000);
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(AlgorAI.effectiveKey()), { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ac.signal, body: JSON.stringify({ contents: [{ parts: parts }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }) })
        .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
        .then(function (j) {
          clearTimeout(tm);
          var t = (((j.candidates || [])[0] || {}).content || { parts: [] }).parts.map(function (p) { return p.text || ''; }).join('');
          var list = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)).abbinamenti || [], n = 0;
          list.forEach(function (a) { var f = todo[a.figura - 1], s = secs[a.paragrafo - 1]; if (f && s) { pos[sig(f)] = { title: s.title, caption: String(a.didascalia || '').slice(0, 120) }; n++; } });
          toast(n ? (n > 1 ? n + ' figure messe nel testo' : 'Figura messa nel testo') : 'Nessun paragrafo adatto: le figure restano nel riquadro');
          if (n) return put('figs', 'pos:' + L.id, pos);
        });
    }).catch(function () { toast('Non sono riuscito ad abbinare le figure: riprova'); })
      .then(function () { sk.remove(); if (cur && cur.id === L.id) render(L); });
  }
  var fresh = {};
  function autoPlace(id) { if (!cur || cur.id !== id) return; render(cur); if (fresh[id] && canAI()) { delete fresh[id]; place(cur); } }
  window.addEventListener('am:lesson-open', function (e) { cur = e.detail; setTimeout(function () { if (cur) autoPlace(cur.id); }, 0); });

  // 3) ritaglio
  function openCropper(L, pages, start0) {
    var m = document.createElement('div'); m.id = 'pf-modal'; m.className = 'pf-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Ritaglia una figura');
    m.innerHTML = '<div class="pf-top"><b>Trascina un rettangolo sulla figura</b><button type="button" class="vs-btn" data-pf="close">Chiudi</button></div>' +
      '<div class="pf-stage" id="pf-stage"><img id="pf-img" alt="Pagina fotografata" draggable="false"><div class="pf-sel" id="pf-sel" hidden></div></div>' +
      '<div class="pf-bar"><button type="button" class="vs-btn" data-pf="prev">◀</button><span id="pf-n"></span><button type="button" class="vs-btn" data-pf="next">▶</button>' +
      '<button type="button" class="vs-btn vs-btn--primary" data-pf="cut" disabled>Ritaglia</button><button type="button" class="vs-btn" data-pf="whole">Usa foto intera</button></div>';
    document.body.appendChild(m);
    var idx = start0 || 0, sel = null, img = m.querySelector('#pf-img'), st = m.querySelector('#pf-stage'), box = m.querySelector('#pf-sel'), cut = m.querySelector('[data-pf="cut"]');
    function show() { img.src = pages[idx]; m.querySelector('#pf-n').textContent = 'Pagina ' + (idx + 1) + '/' + pages.length; sel = null; box.hidden = true; cut.disabled = true; }
    show();
    var start = null;
    function pt(ev) { var r = img.getBoundingClientRect(); return { x: Math.max(0, Math.min(r.width, ev.clientX - r.left)), y: Math.max(0, Math.min(r.height, ev.clientY - r.top)), w: r.width, h: r.height }; }
    st.addEventListener('pointerdown', function (ev) { if (ev.target !== img && ev.target !== box) return; start = pt(ev); try { st.setPointerCapture(ev.pointerId); } catch(e){window.VSLog&&VSLog.warn('figure',e)} ev.preventDefault(); });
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
      if (a === 'whole') sel = { x: 0, y: 0, w: 1, h: 1 };
      if ((a === 'cut' || a === 'whole') && sel) {
        var nw = img.naturalWidth, nh = img.naturalHeight, c = document.createElement('canvas'), k = Math.min(1, FIGW / (sel.w * nw));
        c.width = Math.max(1, Math.round(sel.w * nw * k)); c.height = Math.max(1, Math.round(sel.h * nh * k));
        c.getContext('2d').drawImage(img, sel.x * nw, sel.y * nh, sel.w * nw, sel.h * nh, 0, 0, c.width, c.height);
        var data = c.toDataURL('image/jpeg', .85), gp = idx, gr = { x: sel.x, y: sel.y, w: sel.w, h: sel.h };
        get('figs', L.id).then(function (fs) { fs = fs || []; fs.push(data); return put('figs', L.id, fs); })
          .then(function () { var g = {}; g[sig(data)] = { p: gp, r: gr }; return saveGeo(L.id, g); })
          .then(function () {
            // 41.58: se non c'è ancora una copertina, usa questa figura
            return get('covers', L.id).then(function (ex) {
              if (ex) return;
              return toCover(data).then(function (thumb) {
                return put('covers', L.id, thumb).then(function () {
                  window.dispatchEvent(new CustomEvent('am:cover-ready', { detail: { id: L.id, src: thumb } }));
                });
              });
            });
          })
          .then(function () { if (window.VSApp && VSApp.toast) VSApp.toast('Figura salvata nella lezione'); close(); });
      }
    });
    var dm = document.getElementById('pf-modal'); if (dm && dm !== m) dm.remove();
  }

  /* ---------- 41.58 COPERTINE PER LE SCHEDE ----------
     getCover(L) → Promise<string|null>  dataURL o URL remoto
     setCover(id, src) → Promise        salva in IndexedDB (e opzionalmente L.cover se è un URL corto)
     paint(el, L) → mette <img> o fallback emoji nella scheda
  */
  var SUBJECT_FALLBACK = {
    storia: { bg: '#fef3c7', fg: '#92400e', emoji: '🏛️' },
    geografia: { bg: '#dbeafe', fg: '#1e40af', emoji: '🌍' },
    scienze: { bg: '#d1fae5', fg: '#065f46', emoji: '🧬' },
    matematica: { bg: '#ede9fe', fg: '#5b21b6', emoji: '🔢' },
    italiano: { bg: '#fce7f3', fg: '#9d174d', emoji: '📖' },
    inglese: { bg: '#e0e7ff', fg: '#3730a3', emoji: '🔤' },
    fisica: { bg: '#cffafe', fg: '#155e75', emoji: '⚛️' },
    chimica: { bg: '#fef9c3', fg: '#854d0e', emoji: '⚗️' },
    arte: { bg: '#fce7f3', fg: '#be185d', emoji: '🎨' },
    musica: { bg: '#f3e8ff', fg: '#6b21a8', emoji: '🎵' },
    civica: { bg: '#ecfccb', fg: '#3f6212', emoji: '⚖️' },
    letteratura: { bg: '#fce7f3', fg: '#9d174d', emoji: '📚' },
    altro: { bg: '#f1f5f9', fg: '#334155', emoji: '📘' }
  };
  function fallbackMeta(L) {
    var key = (L && L.subject) || 'altro';
    return SUBJECT_FALLBACK[key] || SUBJECT_FALLBACK.altro;
  }
  function getCover(L) {
    if (!L || !L.id) return Promise.resolve(null);
    // 1) IndexedDB (foto dalla pagina)
    return get('covers', L.id).then(function (c) {
      if (c) return c;
      // 2) URL corto salvato sulla lezione (Wikimedia)
      if (L.cover && typeof L.cover === 'string' && /^https?:\/\//.test(L.cover)) return L.cover;
      // 3) prova a costruire da una figura o pagina già in DB
      return Promise.all([get('figs', L.id), get('pages', L.id)]).then(function (r) {
        var src = (r[0] && r[0][0]) || (r[1] && r[1][0]);
        if (!src) return null;
        return toCover(src).then(function (thumb) {
          put('covers', L.id, thumb);
          return thumb;
        }).catch(function () { return null; });
      });
    });
  }
  function setCover(id, src, alsoLesson) {
    if (!id || !src) return Promise.resolve();
    var isRemote = /^https?:\/\//.test(src) && src.length < 500;
    var chain = isRemote
      ? put('covers', id, src) // URL remoto: lo teniamo così com'è
      : toCover(src).then(function (thumb) { return put('covers', id, thumb); });
    return chain.then(function () {
      if (alsoLesson && isRemote && window.AlgorScanner) {
        try {
          var all = window.AlgorScanner.getLessons();
          var L = all.find(function (x) { return x.id === id; });
          if (L && L.cover !== src) {
            L.cover = src;
            window.AlgorScanner.saveLesson(L, false);
          }
        } catch (e) { /* ok */ }
      }
      window.dispatchEvent(new CustomEvent('am:cover-ready', { detail: { id: id, src: src } }));
    });
  }
  function paint(el, L) {
    if (!el || !L) return;
    el.classList.add('vs-cover');
    el.setAttribute('aria-hidden', 'true');
    // fallback immediato (niente flash vuoto)
    var fb = fallbackMeta(L);
    el.innerHTML = '<span class="vs-cover-fb" style="background:' + fb.bg + ';color:' + fb.fg + '">' + fb.emoji + '</span>';
    getCover(L).then(function (src) {
      if (!src || !el.isConnected) return;
      var img = document.createElement('img');
      img.className = 'vs-cover-img';
      img.alt = '';
      img.loading = 'lazy';
      img.src = (window.AlgorImages && window.AlgorImages.fixW) ? window.AlgorImages.fixW(src) : src; // 42.9l: larghezza di miniatura ammessa da Wikimedia
      img.onerror = function () { /* resta il fallback emoji */ };
      img.onload = function () {
        el.innerHTML = '';
        el.appendChild(img);
      };
    });
  }
  function paintAll(root) {
    root = root || document;
    root.querySelectorAll('[data-cover]').forEach(function (el) {
      var id = el.getAttribute('data-cover');
      if (!id) return;
      var L = null;
      try { L = (window.VSCore && window.VSCore.lesson(id)) || (window.AlgorScanner && window.AlgorScanner.getLessons().find(function (x) { return x.id === id; })); } catch(e){window.VSLog&&VSLog.warn('figure',e)}
      if (L) paint(el, L);
    });
  }
  // quando arriva una copertina, aggiorna le schede visibili
  window.addEventListener('am:cover-ready', function (e) {
    var id = e.detail && e.detail.id;
    if (!id) return;
    document.querySelectorAll('[data-cover="' + id + '"]').forEach(function (el) {
      var L = null;
      try { L = (window.VSCore && window.VSCore.lesson(id)) || (window.AlgorScanner && window.AlgorScanner.getLessons().find(function (x) { return x.id === id; })); } catch(err){window.VSLog&&VSLog.warn('figure',err)}
      if (L) paint(el, L);
    });
  });
  // quando si aprono Home o Archivio, ridipinge
  window.addEventListener('am:lessons-changed', function () { setTimeout(function () { paintAll(); }, 50); });

  window.VSPageFigs = { _get: get, _put: put, detect: detectFigures, rects: rectsFor, auto: autoFigs, sig: sig, saveGeo: saveGeo };
  window.AlgorCover = { get: getCover, set: setCover, paint: paint, paintAll: paintAll, fallback: fallbackMeta };
})();
