/* Vortex Study 42.9an — MIGLIORAMENTO FOTO (tutto sul telefono).
   Raddrizza, toglie ombre, bilancia la carta, allarga il contrasto, rende nitido. Il colore resta (serve all'AI e alle figure). */
(function () {
  'use strict';
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function ctx2d(c) { var x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return x; }
  function fit(src, max) { // riduzione a passi: il testo resta leggibile
    var k = Math.min(1, max / Math.max(src.width, src.height)), W = src.width * k, H = src.height * k, c = src;
    while (c.width > W * 2) { var s = canvas(c.width / 2, c.height / 2); ctx2d(s).drawImage(c, 0, 0, s.width, s.height); c = s; }
    var o = canvas(W, H), x = ctx2d(o); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0, o.width, o.height); return o;
  }
  function lum(d, i) { return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; }
  // inclinazione delle righe: l'angolo in cui il profilo orizzontale dell'inchiostro è più «a picchi»
  function skew(src) {
    var c = fit(src, 600), w = c.width, h = c.height, d = ctx2d(c).getImageData(0, 0, w, h).data, pts = [], x, y;
    for (y = 0; y < h - 1; y++) for (x = 0; x < w; x += 2) if (Math.abs(lum(d, (y * w + x) * 4) - lum(d, ((y + 1) * w + x) * 4)) > 28) pts.push(x, y); // bordi orizzontali: reggono anche con ombre
    if (pts.length < 400) return 0;
    function score(a) { var t = Math.tan(a * Math.PI / 180), bins = new Float64Array(h * 2), s = 0; for (var j = 0; j < pts.length; j += 2) bins[Math.round(pts[j + 1] - pts[j] * t + h / 2)]++; for (j = 0; j < bins.length; j++) s += bins[j] * bins[j] || 0; return s; }
    var zero = score(0), best = 0, bs = zero;
    for (var a = -8; a <= 8; a += 0.5) { var v = score(a); if (v > bs) { bs = v; best = a; } }
    return bs > zero * 1.08 && Math.abs(best) < 8 ? best : 0;
  }
  function rotate(c, deg) {
    var a = -deg * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), o = canvas(c.width * cs + c.height * sn, c.width * sn + c.height * cs), x = ctx2d(o);
    x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.translate(o.width / 2, o.height / 2); x.rotate(a); x.drawImage(c, -c.width / 2, -c.height / 2); return o;
  }
  // luce della carta a riquadri: il massimo dei vicini evita di schiarire le foto stampate
  function paper(d, w, h) {
    var S = Math.max(24, Math.round(Math.max(w, h) / 40)), gw = Math.ceil(w / S), gh = Math.ceil(h / S), g = [], gx, gy;
    for (gy = 0; gy < gh; gy++) for (gx = 0; gx < gw; gx++) {
      var v = [];
      for (var y = gy * S; y < Math.min(h, (gy + 1) * S); y += 3) for (var x = gx * S; x < Math.min(w, (gx + 1) * S); x += 3) { var i = (y * w + x) * 4; v.push([lum(d, i), d[i], d[i + 1], d[i + 2]]); }
      v.sort(function (a, b) { return a[0] - b[0]; }); g.push(v[Math.floor(v.length * 0.9)]);
    }
    function pass(src, r, max) {
      return src.map(function (_, k) {
        var cx = k % gw, cy = (k / gw) | 0, acc = [0, 0, 0, 0], n = 0;
        for (var y = Math.max(0, cy - r); y <= Math.min(gh - 1, cy + r); y++) for (var x = Math.max(0, cx - r); x <= Math.min(gw - 1, cx + r); x++) {
          var p = src[y * gw + x];
          if (max) { if (p[0] > acc[0]) acc = p; } else { for (var j = 0; j < 4; j++) acc[j] += p[j]; n++; }
        }
        return max ? acc : acc.map(function (s) { return s / n; });
      });
    }
    // riquadri che non sono carta (figure grandi, colorate o scure): prendono la luce della carta vicina
    var top = g.map(function (p) { return p[0]; }).sort(function (a, b) { return a - b; })[Math.floor(g.length * 0.9)];
    var ok = g.map(function (p) { return p[0] > top * 0.42 && Math.max(p[1], p[2], p[3]) - Math.min(p[1], p[2], p[3]) < 60 ? p : null; });
    for (var it = 0; it < gw + gh && ok.indexOf(null) >= 0; it++) ok = ok.map(function (p, k) {
      if (p) return p;
      var cx = k % gw, near = [cx > 0 && ok[k - 1], cx < gw - 1 && ok[k + 1], ok[k - gw], ok[k + gw]].filter(Boolean);
      return near.length ? [0, 1, 2, 3].map(function (j) { return near.reduce(function (t, q) { return t + q[j]; }, 0) / near.length; }) : null;
    });
    g = ok.map(function (p, k) { return p || g[k]; });
    return { S: S, gw: gw, gh: gh, g: pass(pass(g, 1, true), 2, false) };
  }
  function enhance(src, opts) {
    opts = opts || {};
    var c = fit(src, opts.max || 2200), a = opts.deskew === false ? 0 : skew(c);
    var w = c.width, h = c.height, x = ctx2d(c), id = x.getImageData(0, 0, w, h), d = id.data, bg = paper(d, w, h), hist = new Uint32Array(256), px, py, j;
    for (py = 0; py < h; py++) {
      var fy = Math.min(bg.gh - 1, Math.max(0, py / bg.S - 0.5)), y0 = fy | 0, y1 = Math.min(bg.gh - 1, y0 + 1), ty = fy - y0;
      for (px = 0; px < w; px++) {
        var fx = Math.min(bg.gw - 1, Math.max(0, px / bg.S - 0.5)), x0 = fx | 0, x1 = Math.min(bg.gw - 1, x0 + 1), tx = fx - x0, i = (py * w + px) * 4;
        for (j = 0; j < 3; j++) {
          var p = (bg.g[y0 * bg.gw + x0][j + 1] * (1 - tx) + bg.g[y0 * bg.gw + x1][j + 1] * tx) * (1 - ty) + (bg.g[y1 * bg.gw + x0][j + 1] * (1 - tx) + bg.g[y1 * bg.gw + x1][j + 1] * tx) * ty;
          d[i + j] = d[i + j] * Math.min(2, Math.max(1, 242 / Math.max(1, p)));
        }
        hist[lum(d, i) | 0]++;
      }
    }
    function perc(q) { var s = 0, t = w * h * q; for (var v = 0; v < 256; v++) { s += hist[v]; if (s >= t) return v; } return 255; }
    var lo = Math.min(90, perc(0.01)), hi = Math.max(180, perc(0.92)), k = 255 / (hi - lo), L = new Float32Array(w * h);
    for (var n = 0, m = 0; m < L.length; n += 4, m++) { for (j = 0; j < 3; j++) d[n + j] = (d[n + j] - lo) * k; L[m] = lum(d, n); }
    for (py = 1; py < h - 1; py++) for (px = 1; px < w - 1; px++) { // maschera di contrasto
      var q = py * w + px, diff = L[q] - (L[q - 1] + L[q + 1] + L[q - w] + L[q + w]) / 4;
      if (Math.abs(diff) > 3) for (j = 0; j < 3; j++) d[q * 4 + j] += diff * 0.8;
    }
    x.putImageData(id, 0, 0); return Math.abs(a) >= 0.5 ? rotate(c, a) : c; // si ruota alla fine: i bordi bianchi non falsano la luce
  }
  // controllo qualità sull'originale
  function check(src) {
    var c = fit(src, 800), w = c.width, h = c.height, d = ctx2d(c).getImageData(0, 0, w, h).data, g = new Float32Array(w * h), mean = 0, i;
    for (i = 0; i < g.length; i++) { g[i] = lum(d, i * 4); mean += g[i]; }
    mean /= g.length;
    var s = 0, s2 = 0, n = 0;
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) { i = y * w + x; var l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; s += l; s2 += l * l; n++; }
    var sharp = s2 / n - (s / n) * (s / n);
    if (Math.max(src.width, src.height) < 1000) return 'Foto piccola: avvicinati';
    if (mean < 70) return 'Foto scura: più luce';
    if (sharp < 60) return 'Forse sfocata: riscatta';
    return '';
  }
  window.VSEnhance = { enhance: enhance, check: check };
})();
