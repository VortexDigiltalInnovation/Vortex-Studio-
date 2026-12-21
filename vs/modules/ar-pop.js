/* Vortex Study — AR «le figure escono dalla pagina» (1.0.53).
   Le foto e i disegni ritagliati dalla pagina si staccano dalla carta nel punto esatto in cui stavano, si alzano
   con prospettiva e altezza vere (usano la posa 3D che MindAR calcola per la pagina), proiettano l'ombra sulla
   carta, lasciano un vuoto dove erano e si inclinano con il telefono. Un tocco le porta in grande, un altro le rimette.
   Parti: 1) geometria pura (testata senza browser)  2) dove stava ogni figura sulla pagina (si ricava dal ritaglio)
          3) lo strato grafico (createLayer). Tutto resta sul dispositivo. */
(function () {
  'use strict';
  var P = {};
  var H_UP = 0.24;                      // altezza a figura alzata, in larghezze di pagina
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sig(f) { return f.length + ':' + f.slice(-48); }   // uguale a quella di pagefigs.js
  P.sig = sig; P.H_UP = H_UP; P.clamp = clamp;

  /* ============ 1) geometria ============ */
  // Da rettangolo w×h ai 4 angoli q (alto-sx, alto-dx, basso-dx, basso-sx, in px) → matrix3d CSS (con prospettiva).
  P.rectToMatrix3d = function (w, h, q) {
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
    var area = Math.abs((x0 * y1 - x1 * y0) + (x1 * y2 - x2 * y1) + (x2 * y3 - x3 * y2) + (x3 * y0 - x0 * y3)) / 2;
    if (!(area > 0.5)) return null;                         // senza area non c'è nulla da disegnare
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    var a, b, c, d, e, f, g, hh;
    if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) { a = x1 - x0; b = x2 - x1; c = x0; d = y1 - y0; e = y2 - y1; f = y0; g = 0; hh = 0; }
    else {
      var den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-12) return null;
      g = (dx3 * dy2 - dx2 * dy3) / den; hh = (dx1 * dy3 - dx3 * dy1) / den;
      a = x1 - x0 + g * x1; b = x3 - x0 + hh * x3; c = x0; d = y1 - y0 + g * y1; e = y3 - y0 + hh * y3; f = y0;
    }
    var v = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1];
    for (var i = 0; i < 16; i++) if (!isFinite(v[i])) return null;
    return 'matrix3d(' + v.map(function (n) { return +n.toPrecision(10); }).join(',') + ')';
  };
  // Punto nello spazio del bersaglio (marker largo 1) → coordinate 0..1 del fotogramma video. wm/pm: matrici MindAR (column-major).
  P.project = function (wx, wy, wz, m, p) {
    var x = m[0] * wx + m[4] * wy + m[8] * wz + m[12], y = m[1] * wx + m[5] * wy + m[9] * wz + m[13], z = m[2] * wx + m[6] * wy + m[10] * wz + m[14], w = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
    var cx = p[0] * x + p[4] * y + p[8] * z + p[12] * w, cy = p[1] * x + p[5] * y + p[9] * z + p[13] * w, cw = p[3] * x + p[7] * y + p[11] * z + p[15] * w;
    if (!(cw > 1e-6)) return null;                      // dietro la fotocamera
    return { x: (cx / cw) * 0.5 + 0.5, y: -(cy / cw) * 0.5 + 0.5 };
  };
  // Il video riempie lo schermo con object-fit:cover: i lati in eccesso sono tagliati. Da frame 0..1 a pixel dello schermo.
  P.cover = function (nx, ny, vw, vh, W, H) {
    var s = Math.max(W / vw, H / vh);
    return [nx * vw * s + (W - vw * s) / 2, ny * vh * s + (H - vh * s) / 2];
  };
  P.bilinear = function (q, u, v) {   // q = {tl,tr,br,bl} con x,y
    var tx = q.tl.x + (q.tr.x - q.tl.x) * u, ty = q.tl.y + (q.tr.y - q.tl.y) * u, bx = q.bl.x + (q.br.x - q.bl.x) * u, by = q.bl.y + (q.br.y - q.bl.y) * u;
    return { x: tx + (bx - tx) * v, y: ty + (by - ty) * v };
  };
  // Molla: la figura sale con un piccolo rimbalzo. s = {h, v}
  P.spring = function (s, target, dt) {
    var n = Math.max(1, Math.ceil(dt / 0.008)), st = dt / n;
    for (var i = 0; i < n; i++) { s.v += (70 * (target - s.h) - 10.5 * s.v) * st; s.h += s.v * st; }
    return s;
  };

  /* ============ 2) dove sta la figura sulla pagina ============ */
  // I bersagli MindAR sono le prime 2 pagine, ritagliate sulla carta (box) e divise a metà se sono un libro aperto (ratio ≥ 1.25).
  // Stesso ordine di compileMindTarget in ar-concepts.js.
  P.targetsFromInfos = function (infos) {
    var out = [];
    (infos || []).slice(0, 2).forEach(function (inf, pi) {
      var two = inf.ratio >= 1.25;
      for (var k = 0; k < (two ? 2 : 1); k++) if (out.length < 2) out.push({ page: pi, half: two ? k : -1, box: inf.box || { x: 0, y: 0, w: 1, h: 1 } });
    });
    return out;
  };
  // Rettangolo della figura (coordinate 0..1 della pagina salvata) → angoli in coordinate 0..1 del bersaglio.
  P.figToTarget = function (fig, targets) {
    var r = fig.r; if (!r) return null;
    for (var ti = 0; ti < targets.length; ti++) {
      var t = targets[ti]; if (t.page !== fig.p) continue;
      var b = t.box, x0 = (r.x - b.x) / b.w, x1 = (r.x + r.w - b.x) / b.w, y0 = (r.y - b.y) / b.h, y1 = (r.y + r.h - b.y) / b.h;
      if (t.half >= 0) {
        var half = (x0 + x1) / 2 < 0.5 ? 0 : 1; if (t.half !== half) continue;
        x0 = (x0 - half * 0.5) / 0.5; x1 = (x1 - half * 0.5) / 0.5;
      }
      x0 = clamp(x0, 0, 1); x1 = clamp(x1, 0, 1); y0 = clamp(y0, 0, 1); y1 = clamp(y1, 0, 1);
      if (x1 - x0 < 0.03 || y1 - y0 < 0.03) return null;
      return { ti: ti, u0: x0, v0: y0, u1: x1, v1: y1 };
    }
    return null;
  };
  // figs: data URL; geo: { sig: {p, r} }. Prima le figure con posizione nota, poi (al massimo 2) quelle senza.
  P.buildItems = function (figs, geo, targets, max) {
    max = max || 6; var anch = [], free = [];
    (figs || []).forEach(function (src) {
      if (typeof src !== 'string') return;
      var g = geo && geo[sig(src)], t = g && g.p >= 0 && g.r ? P.figToTarget(g, targets) : null;
      if (t) anch.push({ src: src, ti: t.ti, u0: t.u0, v0: t.v0, u1: t.u1, v1: t.v1, r: g.r, p: g.p, free: false });
      else if (targets.length) { var k = free.length; free.push({ src: src, ti: 0, u0: 0.32 + k * 0.04, v0: 0.42, u1: 0.68 - k * 0.04, v1: 0.58, r: { x: 0.3, y: 0.4, w: 0.4, h: 0.2 }, p: 0, free: true }); }
    });
    return anch.concat(free.slice(0, 2)).slice(0, max);
  };

  /* ---- ricerca del ritaglio dentro la pagina (correlazione normalizzata ZNCC, più scale) ---- */
  // img = { w, h, d: array di grigi }. Campiona il ritaglio sul rettangolo rw×rh (bilineare) in al più ~600 punti.
  function sampleTpl(tpl, rw, rh) {
    var step = Math.max(1, Math.ceil(Math.sqrt(rw * rh / 360))), ox = [], oy = [], tv = [], sx = tpl.w / rw, sy = tpl.h / rh;
    for (var y = 0; y < rh; y += step) for (var x = 0; x < rw; x += step) {
      var fx = Math.min(tpl.w - 1.001, (x + 0.5) * sx - 0.5), fy = Math.min(tpl.h - 1.001, (y + 0.5) * sy - 0.5); fx = Math.max(0, fx); fy = Math.max(0, fy);
      var ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, i = iy * tpl.w + ix, d = tpl.d;
      tv.push((d[i] * (1 - ax) + d[i + 1] * ax) * (1 - ay) + (d[i + tpl.w] * (1 - ax) + d[i + tpl.w + 1] * ax) * ay);
      ox.push(x); oy.push(y);
    }
    var n = tv.length, m = 0, k; for (k = 0; k < n; k++) m += tv[k]; m /= n;
    var ss = 0; for (k = 0; k < n; k++) { tv[k] -= m; ss += tv[k] * tv[k]; }
    return { ox: ox, oy: oy, tv: tv, n: n, ss: ss };
  }
  function zncc(pg, S, x, y) {
    var n = S.n, sp = 0, spp = 0, sc = 0, d = pg.d, w = pg.w;
    for (var k = 0; k < n; k++) { var v = d[(y + S.oy[k]) * w + x + S.ox[k]]; sp += v; spp += v * v; sc += S.tv[k] * v; }
    var vp = spp - sp * sp / n; if (vp < 1e-6 || S.ss < 1e-6) return 0;
    return sc / Math.sqrt(S.ss * vp);
  }
  function scan(pg, tpl, rw, rh, x0, x1, y0, y1, stride) {
    var S = sampleTpl(tpl, rw, rh), best = { s: -2, x: 0, y: 0 };
    for (var y = y0; y <= y1; y += stride) for (var x = x0; x <= x1; x += stride) { var s = zncc(pg, S, x, y); if (s > best.s) best = { s: s, x: x, y: y }; }
    return best;
  }
  // Cerca il ritaglio nella pagina. coarse: pagina e ritaglio piccoli (~80 px). Risultato normalizzato o null.
  // wfHint (facoltativo): larghezza attesa del ritaglio come frazione della pagina. Il ritaglio è preso alla risoluzione della pagina
  // (se non supera 1200 px), quindi si conosce già la misura: si prova prima quella e, se basta, si evita la ricerca su tutte le scale.
  P.matchCoarse = function (pg, tpl, minScore, wfHint) {
    var asp = tpl.w / tpl.h, best = null;
    function tryScale(wf, fine) {
      var rw = Math.round(Math.min(1, wf) * pg.w), rh = Math.round(rw / asp);
      if (rw < 6 || rh < 6 || rw > pg.w || rh > pg.h) return;
      var stride = fine ? 1 : Math.max(1, Math.round(Math.min(rw, rh) / 14)), b = scan(pg, tpl, rw, rh, 0, pg.w - rw, 0, pg.h - rh, stride);
      if (stride > 1 && (!best || b.s > best.s - 0.2)) b = scan(pg, tpl, rw, rh, Math.max(0, b.x - stride), Math.min(pg.w - rw, b.x + stride), Math.max(0, b.y - stride), Math.min(pg.h - rh, b.y + stride), 1);
      if (!best || b.s > best.s) best = { s: b.s, x: b.x, y: b.y, rw: rw, rh: rh };
    }
    if (wfHint) { [0.97, 0.985, 1, 1.015, 1.03].forEach(function (f) { tryScale(wfHint * f, true); }); }
    if (!(best && best.s >= 0.85)) for (var wf = 0.1; wf <= 1.0001; wf *= 1.045) tryScale(wf);
    if (!best || best.s < (minScore || 0.82)) return null;
    return { x: best.x / pg.w, y: best.y / pg.h, w: best.rw / pg.w, h: best.rh / pg.h, score: best.s };
  };
  // Affina con la versione a più risoluzione attorno al risultato grossolano.
  P.refine = function (pgHi, tplHi, guess) {
    var asp = tplHi.w / tplHi.h, best = null, cx = guess.x * pgHi.w, cy = guess.y * pgHi.h;
    [0.94, 0.97, 1, 1.03, 1.06].forEach(function (f) {
      var rw = Math.round(guess.w * pgHi.w * f), rh = Math.round(rw / asp); if (rw < 6 || rh < 6 || rw > pgHi.w || rh > pgHi.h) return;
      var b = scan(pgHi, tplHi, rw, rh, Math.max(0, Math.round(cx - 5)), Math.min(pgHi.w - rw, Math.round(cx + 5)), Math.max(0, Math.round(cy - 5)), Math.min(pgHi.h - rh, Math.round(cy + 5)), 1);
      if (b.s > -2 && (!best || b.s > best.s)) best = { s: b.s, x: b.x, y: b.y, rw: rw, rh: rh };
    });
    if (!best || best.s < guess.score - 0.15) return guess;
    return { x: best.x / pgHi.w, y: best.y / pgHi.h, w: best.rw / pgHi.w, h: best.rh / pgHi.h, score: best.s };
  };

  /* ---- lettura/salvataggio nel database delle figure (pagefigs.js) ---- */
  function gray(src, width) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.onload = function () {
        var w = Math.max(8, Math.min(width, im.width)), h = Math.max(8, Math.round(w * im.height / im.width)), c = document.createElement('canvas'); c.width = w; c.height = h;
        var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
        var d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
        for (var i = 0, j = 0; i < d.length; i += 4, j++) g[j] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        res({ w: w, h: h, d: g, nw: im.width, nh: im.height });
      }; im.onerror = function () { rej(new Error('img')); }; im.src = src;
    });
  }
  P.gray = gray;
  var pause = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
  // Restituisce { figs, geo, pages }. Le figure già ritagliate prima di questa versione non hanno la posizione: si ritrova
  // cercando il ritaglio dentro le pagine salvate (una volta sola; chi non si trova resta «libero» e si segna per non riprovare).
  P.ensureGeo = function (lessonId) {
    var PF = window.VSPageFigs; if (!PF || !PF._get) return Promise.resolve({ figs: [], geo: {}, pages: [] });
    var figs = [], geo = {}, pages = [];
    return Promise.all([PF._get('figs', lessonId), PF._get('figs', 'geo:' + lessonId), PF._get('pages', lessonId)]).then(function (r) {
      figs = (r[0] || []).filter(function (f) { return typeof f === 'string'; }); geo = r[1] || {}; pages = (r[2] || []).filter(Boolean);
      var miss = figs.filter(function (f) { return !geo[sig(f)]; });
      if (!miss.length || !pages.length) return;
      return Promise.all(pages.slice(0, 6).map(function (p) { return Promise.all([gray(p, 80), gray(p, 240)]).catch(function () { return null; }); })).then(function (pg) {
        var changed = false;
        return miss.reduce(function (chain, f) {
          return chain.then(pause).then(function () {
            return Promise.all([gray(f, 80), gray(f, 240)]).then(function (t) {
              var best = null;
              return pg.reduce(function (c2, pp, pi) {   // una pagina alla volta, cedendo il passo all'interfaccia
                return c2.then(pause).then(function () {
                  if (!pp) return;
                  var m = P.matchCoarse(pp[0], t[0], 0.82, t[0].nw / pp[0].nw);
                  if (m && (!best || m.score > best.m.score)) best = { m: m, p: pi };
                });
              }, Promise.resolve()).then(function () {
                if (best) { var rr = P.refine(pg[best.p][1], t[1], best.m); geo[sig(f)] = { p: best.p, r: { x: rr.x, y: rr.y, w: rr.w, h: rr.h }, s: +rr.score.toFixed(2) }; }
                else geo[sig(f)] = { p: -1, r: null };
                changed = true;
              });
            }).catch(function () { });
          });
        }, Promise.resolve()).then(function () { if (changed) return PF._put('figs', 'geo:' + lessonId, geo); });
      });
    }).then(function () { return { figs: figs, geo: geo, pages: pages }; }, function () { return { figs: figs, geo: geo, pages: pages }; });
  };

  /* ============ 3) strato grafico ============ */
  var CSS = '.vs-ar-figs{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}.vs-ar.xr .vs-ar-figs{display:none}' +
    '.vs-ar-figs-veil{position:absolute;inset:0;background:rgba(2,6,23,.6);opacity:0;transition:opacity .3s;pointer-events:none}.vs-ar-figs.has-big .vs-ar-figs-veil{opacity:1;pointer-events:auto}' +
    '.vs-ar-figs .f{position:absolute;left:0;top:0;margin:0;padding:0;border:0;transform-origin:0 0;will-change:transform,opacity;opacity:0;pointer-events:none;box-sizing:border-box;-webkit-tap-highlight-color:transparent}' +
    '.vs-ar-figs .f.on{pointer-events:auto;cursor:pointer}' +
    '.vs-ar-figs .cut{background:transparent;border-radius:3px;box-shadow:0 0 0 3px rgba(94,234,212,.9),0 0 22px 4px rgba(45,212,191,.55);animation:vsArFigPulse 1.7s ease-in-out infinite}' +
    '.vs-ar-figs .cut.hole{animation:none;background:rgba(2,6,23,.34);box-shadow:inset 0 0 14px 4px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.25)}' +
    '@keyframes vsArFigPulse{0%,100%{filter:brightness(.8)}50%{filter:brightness(1.25)}}' +
    '.vs-ar-figs .sh{background:#000;border-radius:6px;filter:blur(var(--b,6px))}' +
    '.vs-ar-figs .card{background:#fff;border-radius:3px;overflow:hidden;box-shadow:0 0 0 2px #fff}.vs-ar-figs .card img{display:block;width:100%;height:100%;object-fit:fill}' +
    '.vs-ar-figs .card i{position:absolute;inset:0;background:linear-gradient(115deg,transparent 32%,rgba(255,255,255,.42) 48%,transparent 64%);background-size:320% 100%;background-position:var(--sx,50%) 0;pointer-events:none}' +
    '@media (prefers-reduced-motion:reduce){.vs-ar-figs .cut{animation:none}}';
  var cssDone = false;

  // o: { reduced, haptic(ms), onChange({up, count}), onToast(msg) }
  P.createLayer = function (root, o) {
    o = o || {};
    var doc = root.ownerDocument;
    if (!cssDone) { var st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st); cssDone = true; }
    var box = doc.createElement('div'); box.className = 'vs-ar-figs';
    box.innerHTML = '<div class="vs-ar-figs-veil"></div><div class="fc"></div><div class="fs"></div><div class="fk"></div>';
    var veil = box.firstChild, cutBox = box.querySelector('.fc'), shBox = box.querySelector('.fs'), cardBox = box.querySelector('.fk');
    var stage = root.querySelector('.vs-ar-stage'); root.insertBefore(box, stage ? stage.nextSibling : null);
    var items = [], poses = [null, null], poseAt = [0, 0], cv = null, vid = { w: 0, h: 0 }, ori = { beta: 0, gamma: 0 }, lastT = 0, lockStart = 0, autoDone = false, touched = false, dead = false;
    var reduced = !!o.reduced, BASE = 300;

    function notify() { try { o.onChange && o.onChange({ up: items.some(function (i) { return i.state !== 'flat'; }), count: items.length }); } catch (e) { /* ok */ } }
    function haptic(ms) { try { o.haptic && o.haptic(ms); } catch (e) { /* ok */ } }
    function mk(cls, tag) { var e = doc.createElement(tag || 'div'); e.className = 'f ' + cls; return e; }

    function setItems(list) {
      items.forEach(function (it) { it.cut.remove(); it.sh.remove(); it.card.remove(); });
      items = list.map(function (d, i) {
        var it = { d: d, i: i, state: 'flat', h: 0, v: 0, big: 0, popAt: 0, aspect: 1.25, last: null, lastAt: 0 };
        it.cut = mk('cut', 'button'); it.cut.type = 'button'; it.cut.setAttribute('data-fi', i); it.cut.setAttribute('aria-label', 'Fai uscire la figura dalla pagina');
        it.sh = mk('sh'); it.sh.setAttribute('aria-hidden', 'true');
        it.card = mk('card', 'button'); it.card.type = 'button'; it.card.setAttribute('data-fi', i); it.card.setAttribute('aria-label', 'Figura dalla pagina: tocca per ingrandire');
        var img = doc.createElement('img'); img.alt = ''; img.draggable = false;
        img.onload = function () { if (img.naturalWidth) { it.aspect = img.naturalWidth / img.naturalHeight; size(it); } };
        img.src = d.src; var sheen = doc.createElement('i'); it.card.appendChild(img); it.card.appendChild(sheen);
        size(it);
        cutBox.appendChild(it.cut); shBox.appendChild(it.sh); cardBox.appendChild(it.card);
        return it;
      });
      notify();
    }
    function size(it) {
      var h = Math.round(BASE / it.aspect);
      [it.cut, it.sh, it.card].forEach(function (e) { e.style.width = BASE + 'px'; e.style.height = h + 'px'; });
    }

    /* ---- angoli sullo schermo (px) ---- */
    function c3(it, pose, W, H, z0, tx, ty, s, du, dv) {
      var d = it.d, uc = (d.u0 + d.u1) / 2 + du, vc = (d.v0 + d.v1) / 2 + dv, hw = (d.u1 - d.u0) / 2 * s, hh = (d.v1 - d.v0) / 2 * s;
      var off = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], out = [];
      for (var k = 0; k < 4; k++) {
        var u = uc + off[k][0], v = vc + off[k][1], pr = P.project(u - 0.5, pose.asp * (0.5 - v), z0 + tx * off[k][0] + ty * off[k][1], pose.wm, pose.pm);
        if (!pr) return null; out.push(P.cover(pr.x, pr.y, vid.w, vid.h, W, H));
      }
      return out;
    }
    function c2(it, W, H, s, lift, sx, sy) {   // senza posa 3D: quadrilatero della pagina (rilevamento a schermo) + rialzo in 2D
      var r = it.d.r, uc = r.x + r.w / 2, vc = r.y + r.h / 2, hw = r.w / 2 * s, hh = r.h / 2 * s, out = [];
      [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].forEach(function (a) {
        var p = P.bilinear(cv, clamp(uc + a[0], 0, 1), clamp(vc + a[1], 0, 1)), px = P.cover(p.x, p.y, vid.w, vid.h, W, H);
        out.push([W / 2 + (px[0] - W / 2) * (1 + lift) + sx, H / 2 + (px[1] - H / 2) * (1 + lift) + sy]);
      });
      return out;
    }
    function rowQuad(it, n, W, H, bob) {
      var w = Math.min(W * 0.28, 150), h = Math.min(w / it.aspect, H * 0.2), cx = W * (it.i + 1) / (n + 1) + clamp(ori.gamma, -30, 30) * 0.6, cy = H * 0.34 + bob * H;
      return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
    }
    function bigQuad(it, W, H) {
      var w = Math.min(W * 0.9, H * 0.6 * it.aspect), h = w / it.aspect, cx = W / 2, cy = H * 0.42;
      return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
    }
    function mix(a, b, t) { return a.map(function (p, k) { return [p[0] + (b[k][0] - p[0]) * t, p[1] + (b[k][1] - p[1]) * t]; }); }
    function put(e, q, w, h, op) {
      if (!q || op <= 0.004) { e.style.opacity = '0'; e.classList.remove('on'); return; }
      var m = P.rectToMatrix3d(w, h, q); if (!m) { e.style.opacity = '0'; e.classList.remove('on'); return; }
      e.style.transform = m; e.style.opacity = String(+op.toFixed(3));
    }

    function frameItem(it, now, dt, W, H, n) {
      var up = it.state !== 'flat', target = up && now >= it.popAt ? H_UP : 0;
      if (reduced) { it.h = target; it.v = 0; } else P.spring(it, target, dt);
      var pop = clamp(it.h / H_UP, 0, 1.2), bigT = it.state === 'big' ? 1 : 0;
      it.big += (bigT - it.big) * Math.min(1, dt * 9); if (Math.abs(bigT - it.big) < 0.004) it.big = bigT;
      var bob = !reduced && pop > 0.6 ? Math.sin(now / 620 + it.i * 1.7) * 0.012 * pop : 0, hh = Math.max(0, it.h) + bob;
      var d = it.d, rwid = Math.max(0.05, d.u1 - d.u0), sT = clamp(0.32 / rwid, 1.12, 2.6), s = 1 + (sT - 1) * clamp(pop, 0, 1);
      var tx = clamp(ori.gamma / 35, -1, 1) * 0.1 * pop, ty = clamp((ori.beta - 55) / 35, -1, 1) * 0.1 * pop;
      var pose = poses[d.ti], fresh = !!(pose && vid.w && now - poseAt[d.ti] < 700), q = null, q0 = null, qs = null, mode = '3d';
      if (fresh) {
        q = c3(it, pose, W, H, hh, tx, ty, s, 0, 0);
        q0 = d.free ? null : c3(it, pose, W, H, 0.0008, 0, 0, 1, 0, 0);
        qs = c3(it, pose, W, H, 0.0008, 0, 0, s * (1 + 0.1 * pop), 0.5 * hh, 0.4 * hh / (pose.asp || 1.3));
      } else if (cv && vid.w && !d.free) {
        mode = '2d'; var sx = -clamp(ori.gamma, -30, 30) * hh * 2.2, sy = -clamp(ori.beta - 55, -30, 30) * hh * 1.6;
        q = c2(it, W, H, s, 1.2 * hh, sx, sy); q0 = c2(it, W, H, 1, 0, 0, 0); qs = c2(it, W, H, s * (1 + 0.1 * pop), 0, 0.5 * hh * 70, 0.4 * hh * 70);
      } else { mode = 'none'; }
      if (q) { it.last = { q: q, q0: q0, qs: qs, mode: mode }; it.lastAt = now; }
      var lost = false;
      if (!q && it.last && now - it.lastAt < 1500 && up) { q = it.last.q; q0 = it.last.q0; qs = it.last.qs; lost = true; }
      var floating = false;
      if (!q && up) { q = rowQuad(it, n, W, H, bob); floating = true; }
      var bq = it.big > 0.002 ? bigQuad(it, W, H) : null;
      if (bq) q = q ? mix(q, bq, it.big * it.big * (3 - 2 * it.big)) : bq;
      var cardOp = clamp(pop * 2.6, 0, 1) * (lost ? 0.55 : 1) * (it.state === 'big' ? 1 : 1);
      put(it.card, q, BASE, Math.round(BASE / it.aspect), bq ? Math.max(cardOp, it.big) : cardOp);
      it.card.classList.toggle('on', cardOp > 0.5);
      // l'ombra sulla carta e il vuoto lasciato dalla figura
      var shOp = (fresh || lost) && !floating ? clamp(0.5 - hh * 1.1, 0.12, 0.5) * clamp(pop * 1.5, 0, 1) * (1 - it.big) : 0;
      it.sh.style.setProperty('--b', (3 + hh * 55).toFixed(1) + 'px');
      put(it.sh, qs, BASE, Math.round(BASE / it.aspect), shOp);
      var showCut = q0 && !d.free && !floating && (fresh || lost);
      var holeOp = clamp(pop * 1.4, 0, 0.95) * (1 - it.big);
      it.cut.classList.toggle('hole', pop > 0.05);
      put(it.cut, showCut ? q0 : null, BASE, Math.round(BASE / it.aspect), pop > 0.05 ? holeOp : (lost ? 0.4 : 1));
      it.cut.classList.toggle('on', !!showCut && pop <= 0.05);
      var sx2 = 50 + clamp(ori.gamma, -30, 30) * 1.7 + (reduced ? 0 : Math.sin(now / 900 + it.i) * 8);
      it.card.style.setProperty('--sx', sx2.toFixed(1) + '%');
    }
    function frame(now) {
      if (dead || !items.length) return;
      var W = root.clientWidth, H = root.clientHeight; if (!W || !H) return;
      var dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000 || 0.016)); lastT = now;
      var any = !!(poses[0] || poses[1]) || !!cv;
      if (any && !autoDone) { if (!lockStart) lockStart = now; if (now - lockStart > 700) { autoDone = true; if (!touched) { popAll(true, now); try { o.onToast && o.onToast('Le figure escono dalla pagina: toccale per ingrandirle'); } catch (e) { /* ok */ } } } }
      for (var i = 0; i < items.length; i++) { try { frameItem(items[i], now, dt, W, H, items.length); } catch (e) { /* un fotogramma storto non ferma gli altri */ } }
    }

    /* ---- stati ---- */
    function setState(it, st, now) {
      if (it.state === st) return;
      if (st === 'up' && it.state === 'flat') { it.popAt = now || 0; haptic(14); }
      it.state = st; refreshBig(); notify();
    }
    function refreshBig() { box.classList.toggle('has-big', items.some(function (i) { return i.state === 'big'; })); }
    function popAll(on, now) {
      now = now || (window.performance ? performance.now() : 0);
      items.forEach(function (it, k) {
        if (on) { if (it.state === 'flat') { it.popAt = now + (reduced ? 0 : k * 260); it.state = 'up'; } }
        else it.state = 'flat';
      });
      if (on) haptic(18); refreshBig(); notify();
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fi]');
      if (!b) { if (e.target === veil) { items.forEach(function (i) { if (i.state === 'big') i.state = 'up'; }); refreshBig(); notify(); } return; }
      var it = items[+b.getAttribute('data-fi')]; if (!it) return; touched = true;
      var now = window.performance ? performance.now() : 0;
      if (it.state === 'flat') setState(it, 'up', now);
      else if (it.state === 'up') { items.forEach(function (x) { if (x !== it && x.state === 'big') x.state = 'up'; }); setState(it, 'big', now); haptic(8); }
      else setState(it, 'up', now);
    });

    return {
      setItems: setItems,
      setPose: function (ti, pose, at) { if (ti < 0 || ti > 1) return; poses[ti] = pose || null; if (pose) poseAt[ti] = at != null ? at : (window.performance ? performance.now() : Date.now()); },
      setCv: function (q) { cv = q || null; },
      setVideo: function (w, h) { vid.w = w || 0; vid.h = h || 0; },
      setOrient: function (b, g) { ori.beta = b || 0; ori.gamma = g || 0; },
      frame: frame,
      popAll: popAll,
      toggleAll: function () { touched = true; var up = items.some(function (i) { return i.state !== 'flat'; }); popAll(!up); return !up; },
      count: function () { return items.length; },
      isUp: function () { return items.some(function (i) { return i.state !== 'flat'; }); },
      destroy: function () { dead = true; try { box.remove(); } catch (e) { /* ok */ } },
      _items: function () { return items; }
    };
  };

  window.VSARPop = P;
})();
