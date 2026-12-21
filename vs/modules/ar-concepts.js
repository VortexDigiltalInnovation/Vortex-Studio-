/* Vortex Study — AR Concetti (v5 MindAR + ricalcola + crop + dual-page)
   1) MindAR: tracking reale dell'immagine della pagina scansionata (feature matching)
   2) Fallback CV: rilevamento quad della pagina + parallasse
   3) WebXR hit-test se disponibile
   Quiz, connessioni, snapshot, panel definizioni. */
(function () {
  'use strict';

  var css = [
    '.vs-ar{position:fixed;inset:0;z-index:120000;background:#020617;color:#fff;display:flex;flex-direction:column;',
    'font-family:Inter,system-ui,sans-serif;touch-action:none;user-select:none;overflow:hidden}',
    '.vs-ar video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.vs-ar-veil{position:absolute;inset:0;pointer-events:none;background:',
    'radial-gradient(ellipse 90% 55% at 50% 0%,rgba(45,212,191,.14),transparent 50%),',
    'linear-gradient(180deg,rgba(2,6,23,.55) 0%,transparent 22%,transparent 68%,rgba(2,6,23,.75) 100%)}',
    /* HUD top */
    '.vs-ar-hud{position:absolute;left:0;right:0;top:0;z-index:5;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 0;',
    'display:flex;align-items:flex-start;justify-content:space-between;gap:10px;pointer-events:none}',
    '.vs-ar-hud > *{pointer-events:auto}',
    '.vs-ar-status{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:999px;',
    'background:rgba(15,23,42,.72);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
    'border:1px solid rgba(148,163,184,.25);box-shadow:0 8px 24px rgba(0,0,0,.35)}',
    '.vs-ar-status .dot{width:8px;height:8px;border-radius:50%;background:#94a3b8;box-shadow:0 0 0 3px rgba(148,163,184,.2)}',
    '.vs-ar-status.locked .dot{background:#2dd4bf;box-shadow:0 0 0 3px rgba(45,212,191,.35);animation:vsArPulseDot 1.4s ease-in-out infinite}',
    '.vs-ar-status.searching .dot{background:#fbbf24;box-shadow:0 0 0 3px rgba(251,191,36,.25);animation:vsArPulseDot .9s ease-in-out infinite}',
    '@keyframes vsArPulseDot{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.25);opacity:.7}}',
    '.vs-ar-status b{font:700 12px/1 Inter,system-ui;letter-spacing:.04em;text-transform:uppercase;color:#e2e8f0}',
    '.vs-ar-status span{font:500 12px/1.2 Inter,system-ui;color:#94a3b8}',
    '.vs-ar-prog{padding:8px 12px;border-radius:999px;background:rgba(15,23,42,.72);backdrop-filter:blur(12px);',
    'border:1px solid rgba(148,163,184,.25);font:700 12px/1 Inter,system-ui;color:#5eead4}',
    /* scan frame */
    '.vs-ar-scan{position:absolute;left:50%;top:42%;width:min(78vw,320px);height:min(42vh,240px);',
    'transform:translate(-50%,-50%);border-radius:22px;pointer-events:none;opacity:.9;',
    'box-shadow:0 0 0 1.5px rgba(94,234,212,.4),0 0 48px rgba(45,212,191,.12);',
    'animation:vsArPulse 2.4s ease-in-out infinite}',
    '.vs-ar-scan::before,.vs-ar-scan::after{content:"";position:absolute;width:24px;height:24px;border-color:#5eead4;border-style:solid}',
    '.vs-ar-scan::before{left:-2px;top:-2px;border-width:3px 0 0 3px;border-radius:8px 0 0 0}',
    '.vs-ar-scan::after{right:-2px;bottom:-2px;border-width:0 3px 3px 0;border-radius:0 0 8px 0}',
    '.vs-ar-scan i{position:absolute;left:8%;right:8%;height:2px;border-radius:2px;',
    'background:linear-gradient(90deg,transparent,#5eead4,transparent);',
    'animation:vsArSweep 2.2s linear infinite;box-shadow:0 0 14px #5eead4}',
    '@keyframes vsArSweep{0%{top:10%}100%{top:90%}}',
    '@keyframes vsArPulse{0%,100%{opacity:.5}50%{opacity:1}}',
    '@keyframes vsArFloat{0%,100%{transform:translate(-50%,-50%) translateY(0)}50%{transform:translate(-50%,-50%) translateY(-5px)}}',
    '@keyframes vsArIn{from{opacity:0;transform:translate(-50%,-50%) scale(.5)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}',
    '@keyframes vsArGlow{0%,100%{box-shadow:0 0 0 1px rgba(94,234,212,.35),0 10px 28px rgba(0,0,0,.4)}50%{box-shadow:0 0 0 2px rgba(94,234,212,.8),0 0 28px rgba(45,212,191,.45),0 10px 28px rgba(0,0,0,.4)}}',
    /* stage + chips */
    '.vs-ar-stage{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '.vs-ar-links{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
    '.vs-ar-links line{stroke:rgba(94,234,212,.28);stroke-width:1.2;stroke-dasharray:5 6}',
    '.vs-ar-chip{position:absolute;pointer-events:auto;min-height:48px;max-width:min(270px,58vw);',
    'padding:11px 16px 11px 12px;border:0;border-radius:18px;cursor:pointer;text-align:left;',
    'display:flex;align-items:center;gap:10px;transform:translate(-50%,-50%);',
    'background:rgba(15,23,42,.78);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);',
    'border:1px solid rgba(94,234,212,.32);color:#f8fafc;',
    'box-shadow:0 12px 32px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.06);',
    'animation:vsArIn .45s cubic-bezier(.2,.9,.2,1) both, vsArFloat 3.2s ease-in-out infinite;',
    'transition:left .08s linear,top .08s linear,background .2s,border-color .2s,opacity .2s}',
    '.vs-ar-chip .vs-ar-ico{flex:none;width:28px;height:28px;border-radius:10px;display:grid;place-items:center;',
    'background:rgba(45,212,191,.15);font-size:15px}',
    '.vs-ar-chip .vs-ar-label{display:flex;flex-direction:column;gap:2px;min-width:0}',
    '.vs-ar-chip .vs-ar-label>span:first-child{font:800 13.5px/1.2 Inter,system-ui;letter-spacing:-.01em}',
    '.vs-ar-chip small{font:500 11.5px/1.25 Inter,system-ui;color:#94a3b8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.vs-ar-chip.on{background:linear-gradient(145deg,rgba(45,212,191,.95),rgba(94,234,212,.88));color:#0f172a;border-color:transparent}',
    '.vs-ar-chip.on small{color:#134e4a}',
    '.vs-ar-chip.quiz-target{animation:vsArIn .4s both, vsArGlow .9s ease-in-out infinite}',
    '.vs-ar-chip.quiz-wrong{background:rgba(239,68,68,.8)!important;border-color:#fecaca!important}',
    '.vs-ar-chip.found{opacity:.5;filter:saturate(.55)}',
    '.vs-ar-chip.found::after{content:"✓";position:absolute;right:-6px;top:-6px;width:22px;height:22px;border-radius:50%;',
    'background:#2dd4bf;color:#0f172a;font:800 12px/22px Inter,system-ui;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.35)}',
    '.vs-ar-chip.anchored{transition:left .07s linear,top .07s linear}',
    '.vs-ar-chip.lost-track{opacity:.4;filter:grayscale(.35)}',
    /* bottom dock */
    '.vs-ar-dock{position:relative;z-index:6;margin-top:auto;padding:12px 14px calc(14px + env(safe-area-inset-bottom,0px));',
    'display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,transparent,rgba(2,6,23,.55) 30%,rgba(2,6,23,.88))}',
    '.vs-ar-hint-line{text-align:center;font:500 12.5px/1.35 Inter,system-ui;color:#cbd5e1;padding:0 8px}',
    '.vs-ar-bar{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}',
    '.vs-ar-bar button{min-height:48px;min-width:48px;border:0;border-radius:16px;padding:0 14px;',
    'font:700 13px/1 Inter,system-ui;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;',
    'background:rgba(255,255,255,.1);color:#f1f5f9;border:1px solid rgba(255,255,255,.12);',
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .12s,background .15s}',
    '.vs-ar-bar button:active{transform:scale(.96)}',
    '.vs-ar-bar .x{background:rgba(255,255,255,.08)}',
    '.vs-ar-bar .go{background:linear-gradient(135deg,#14b8a6,#2dd4bf);color:#042f2e;border:0;flex:1;min-width:110px;',
    'box-shadow:0 8px 24px rgba(20,184,166,.35)}',
    '.vs-ar-bar .sec{background:rgba(255,255,255,.08);color:#e2e8f0}',
    '.vs-ar-bar button:disabled{opacity:.4}',
    /* toast + panel */
    '.vs-ar-toast{position:absolute;left:50%;bottom:calc(118px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);',
    'z-index:7;max-width:min(92vw,360px);padding:10px 14px;border-radius:14px;opacity:0;pointer-events:none;',
    'background:rgba(15,23,42,.92);border:1px solid rgba(94,234,212,.25);font:500 13px/1.4 Inter,system-ui;color:#e2e8f0;',
    'transition:opacity .25s,transform .25s;box-shadow:0 12px 32px rgba(0,0,0,.45)}',
    '.vs-ar-toast.show{opacity:1;transform:translateX(-50%) translateY(-4px)}',
    '.vs-ar-panel{position:absolute;left:12px;right:12px;bottom:calc(108px + env(safe-area-inset-bottom,0px));z-index:8;',
    'padding:16px 16px 14px;border-radius:20px;background:linear-gradient(165deg,rgba(15,23,42,.96),rgba(30,41,59,.94));',
    'border:1px solid rgba(94,234,212,.3);box-shadow:0 24px 48px rgba(0,0,0,.5);',
    'transform:translateY(120%);opacity:0;transition:transform .35s cubic-bezier(.2,.9,.2,1),opacity .3s;pointer-events:none}',
    '.vs-ar-panel.open{transform:translateY(0);opacity:1;pointer-events:auto}',
    '.vs-ar-panel h3{margin:0 0 6px;font:800 1.08rem/1.25 Inter,system-ui;color:#5eead4;letter-spacing:-.02em}',
    '.vs-ar-panel p{margin:0;font:500 14px/1.5 Inter,system-ui;color:#e2e8f0}',
    '.vs-ar-panel .vs-ar-kind{display:inline-block;margin-bottom:8px;padding:4px 10px;border-radius:999px;',
    'background:rgba(45,212,191,.12);color:#5eead4;font:700 11px/1 Inter,system-ui;letter-spacing:.04em;text-transform:uppercase}',
    /* page outline + extras */
    '.vs-ar-page{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}',
    '.vs-ar-page polygon{fill:rgba(94,234,212,.07);stroke:#5eead4;stroke-width:2.5;stroke-dasharray:10 7;',
    'vector-effect:non-scaling-stroke;transition:opacity .3s,stroke .3s}',
    '.vs-ar-page.lost polygon{opacity:.25;stroke:#94a3b8;stroke-dasharray:4 8}',
    '.vs-ar-page.locked polygon{opacity:1;stroke:#5eead4;stroke-dasharray:none;filter:drop-shadow(0 0 10px rgba(45,212,191,.5))}',
    '.vs-ar-page line.fold{stroke:rgba(94,234,212,.75);stroke-width:1.5;stroke-dasharray:6 5}',
    '.vs-ar-badge{display:none}',
    '.vs-ar.xr{background:transparent}.vs-ar.xr video,.vs-ar.xr .vs-ar-veil,.vs-ar.xr .vs-ar-scan{display:none}',
    '.vs-ar-pics{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '.vs-ar-pic{position:absolute;pointer-events:auto;width:128px;height:96px;padding:4px;border:0;border-radius:14px;',
    'background:rgba(15,23,42,.85);box-shadow:0 10px 28px rgba(0,0,0,.4);overflow:hidden}',
    '.vs-ar-pic img{width:100%;height:100%;object-fit:cover;border-radius:10px}',
    '.vs-ar-burst{position:absolute;pointer-events:none;width:12px;height:12px;border-radius:50%;',
    'background:#5eead4;animation:vsArBurst .7s ease-out forwards}',
    '@keyframes vsArBurst{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}',
    '@media (prefers-reduced-motion:reduce){',
    '.vs-ar-scan,.vs-ar-scan i,.vs-ar-chip,.vs-ar-links line,.vs-ar-status .dot{animation:none!important}}'
  ].join('');


  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var active = null;
  var KIND_ICO = { topic: '📌', term: '✨', section: '📖', remember: '💡' };
  var KIND_LABEL = { topic: 'Argomento', term: 'Concetto', section: 'Sezione', remember: 'Da ricordare' };

  function calm() {
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function conceptsFromLesson(L) {
    if (!L) return [];
    var out = [];
    var seen = {};
    function add(term, def, kind) {
      term = String(term || '').replace(/\s+/g, ' ').trim();
      if (!term || term.length < 2) return;
      var k = term.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ term: term, def: String(def || '').trim(), kind: kind || 'term' });
    }
    if (L.topic) add(L.topic, L.intro || 'Argomento della lezione', 'topic');
    (L.keyTerms || []).forEach(function (t) {
      if (t && t.term) add(t.term, t.definition || '', 'term');
    });
    (L.sections || []).slice(0, 6).forEach(function (s) {
      if (s && s.title) add(s.title, (s.content || '').slice(0, 180), 'section');
    });
    (L.remember || []).slice(0, 4).forEach(function (r) {
      add(typeof r === 'string' ? r : (r && r.text) || '', '', 'remember');
    });
    return out.slice(0, 12);
  }

  function speak(text) {
    try {
      if (window.AlgorKids && AlgorKids.say) return AlgorKids.say(text);
      if (window.VSVoice && VSVoice.speak) return VSVoice.speak(text);
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'it-IT';
      u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
  }

  function hashStr(s) {
    var h = 2166136261;
    s = String(s || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  /** Layout UV-friendly per libro aperto (due pagine).
      Se passi i concepts, distribuisce in modo stabile per termine (hash)
      e mette topic in alto, term a metà, remember in basso. */
  function layoutPositions(n, concepts) {
    var pts = [];
    var leftSlots = [
      [16, 22], [24, 34], [14, 48], [26, 60], [18, 74]
    ];
    var rightSlots = [
      [74, 22], [84, 34], [72, 48], [86, 60], [78, 74]
    ];
    if (concepts && concepts.length) {
      // assegna metà sinistra / metà destra bilanciando
      var left = [], right = [];
      concepts.forEach(function (c, i) {
        var side = (hashStr(c.term) > 0.5) ? 'R' : 'L';
        // topic preferisce alto-centro, remember basso
        if (c.kind === 'topic') side = i % 2 ? 'R' : 'L';
        (side === 'L' ? left : right).push({ c: c, i: i });
      });
      // ribilancia se una pagina è troppo piena
      while (left.length > right.length + 1) right.push(left.pop());
      while (right.length > left.length + 1) left.push(right.pop());
      function place(group, slots) {
        group.forEach(function (item, k) {
          var base = slots[k % slots.length].slice();
          var jx = (hashStr(item.c.term + 'x') - 0.5) * 8;
          var jy = (hashStr(item.c.term + 'y') - 0.5) * 6;
          // kind bias verticale
          if (item.c.kind === 'topic') jy -= 6;
          if (item.c.kind === 'remember') jy += 6;
          var x = Math.max(12, Math.min(88, base[0] + jx));
          var y = Math.max(16, Math.min(82, base[1] + jy));
          pts[item.i] = [x, y];
        });
      }
      place(left, leftSlots);
      place(right, rightSlots);
      // riempi eventuali buchi
      for (var i = 0; i < n; i++) if (!pts[i]) pts[i] = leftSlots[i % leftSlots.length].slice();
      return pts;
    }
    var presets = leftSlots.concat(rightSlots);
    for (var i = 0; i < n; i++) pts.push(presets[i % presets.length].slice());
    return pts;
  }

function supportsWebXrAr() {
    return !!(navigator.xr && navigator.xr.isSessionSupported);
  }

  /* ========== Page tracking (CV, no external deps) ==========
     Rileva il rettangolo chiaro della pagina/libro nella fotocamera,
     stima i 4 angoli, mappa i concetti in coordinate UV sulla pagina.
     Supporta libro aperto (due pagine): fold verticale al centro. */
  function createPageTracker() {
    var proc = document.createElement('canvas');
    var pctx = proc.getContext('2d', { willReadFrequently: true });
    var W = 160, H = 120;
    proc.width = W; proc.height = H;
    var smooth = null; // {tl,tr,br,bl} in 0..1 normalized
    var locked = false;
    var lostFrames = 0;
    var LOCK_NEED = 3;
    var lockCount = 0;

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function detect(video) {
      if (!video || !video.videoWidth) return null;
      pctx.drawImage(video, 0, 0, W, H);
      var img = pctx.getImageData(0, 0, W, H);
      var d = img.data;
      var n = W * H;
      // luminance + "paper score" (bright, low saturation)
      var paper = new Uint8Array(n);
      var sumL = 0;
      for (var i = 0, p = 0; i < n; i++, p += 4) {
        var r = d[p], g = d[p + 1], b = d[p + 2];
        var l = (r * 0.299 + g * 0.587 + b * 0.114) | 0;
        sumL += l;
        var maxc = r > g ? (r > b ? r : b) : (g > b ? g : b);
        var minc = r < g ? (r < b ? r : b) : (g < b ? g : b);
        var sat = maxc === 0 ? 0 : (maxc - minc) / maxc;
        // pagina = luminosa e poco satura
        paper[i] = (l > 95 && sat < 0.28) || (l > 130 && sat < 0.38) ? 1 : 0;
      }
      var meanL = sumL / n;
      // se troppo scuro (poca luce) abbassa soglia
      if (meanL < 60) {
        for (var i = 0, p = 0; i < n; i++, p += 4) {
          var l = (d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114) | 0;
          if (l > 55) paper[i] = 1;
        }
      }
      // dilatazione leggera 1px
      var dil = new Uint8Array(n);
      for (var y = 1; y < H - 1; y++) {
        for (var x = 1; x < W - 1; x++) {
          var i = y * W + x;
          if (paper[i] || paper[i - 1] || paper[i + 1] || paper[i - W] || paper[i + W]) dil[i] = 1;
        }
      }
      // bounding box della regione paper più grande (flood fill sul blob centrale)
      // Approccio: prendi tutti i pixel paper, se coprono abbastanza area usa estremi per quadranti
      var count = 0;
      var minX = W, maxX = 0, minY = H, maxY = 0;
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          if (!dil[y * W + x]) continue;
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      var areaFrac = count / n;
      // pagina deve occupare una fetta ragionevole dello schermo
      if (areaFrac < 0.12 || areaFrac > 0.92) return null;
      var bw = maxX - minX, bh = maxY - minY;
      if (bw < W * 0.35 || bh < H * 0.28) return null;
      // aspetto libro aperto tipicamente largo
      var aspect = bw / Math.max(1, bh);
      if (aspect < 0.55) return null; // troppo stretto = non una pagina

      // Angoli per quadrante: punto paper più estremo in ogni angolo del bbox
      function corner(x0, x1, y0, y1, preferX, preferY) {
        var best = null, bestScore = -1e9;
        for (var y = y0; y <= y1; y++) {
          for (var x = x0; x <= x1; x++) {
            if (!dil[y * W + x]) continue;
            // score: distanza dal centro bbox verso l'angolo preferito
            var sx = preferX < 0 ? (x0 + x1) / 2 - x : x - (x0 + x1) / 2;
            var sy = preferY < 0 ? (y0 + y1) / 2 - y : y - (y0 + y1) / 2;
            var sc = sx * 1.2 + sy;
            if (sc > bestScore) { bestScore = sc; best = { x: x, y: y }; }
          }
        }
        if (!best) {
          return {
            x: preferX < 0 ? x0 : x1,
            y: preferY < 0 ? y0 : y1
          };
        }
        return best;
      }
      var mx = (minX + maxX) >> 1;
      var my = (minY + maxY) >> 1;
      var tl = corner(minX, mx, minY, my, -1, -1);
      var tr = corner(mx, maxX, minY, my, +1, -1);
      var br = corner(mx, maxX, my, maxY, +1, +1);
      var bl = corner(minX, mx, my, maxY, -1, +1);

      // normalizza 0..1
      return {
        tl: { x: tl.x / W, y: tl.y / H },
        tr: { x: tr.x / W, y: tr.y / H },
        br: { x: br.x / W, y: br.y / H },
        bl: { x: bl.x / W, y: bl.y / H },
        area: areaFrac,
        aspect: aspect
      };
    }

    function lerpPt(a, b, t) {
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }

    function smoothQuad(q) {
      if (!q) {
        lostFrames++;
        if (lostFrames > 12) {
          locked = false;
          lockCount = 0;
          smooth = null;
        }
        return smooth;
      }
      lostFrames = 0;
      if (!smooth) {
        smooth = q;
        lockCount = 1;
        locked = false;
        return smooth;
      }
      var a = 0.28; // smoothing factor
      smooth = {
        tl: lerpPt(smooth.tl, q.tl, a),
        tr: lerpPt(smooth.tr, q.tr, a),
        br: lerpPt(smooth.br, q.br, a),
        bl: lerpPt(smooth.bl, q.bl, a),
        area: q.area,
        aspect: q.aspect
      };
      lockCount++;
      if (lockCount >= LOCK_NEED) locked = true;
      return smooth;
    }

    /** UV (0..1 sulla pagina) → coordinate normalizzate schermo 0..1 */
    function uvToScreen(u, v, quad) {
      // bilinear: top = lerp(tl,tr,u), bot = lerp(bl,br,u), then lerp(top,bot,v)
      var top = lerpPt(quad.tl, quad.tr, u);
      var bot = lerpPt(quad.bl, quad.br, u);
      return lerpPt(top, bot, v);
    }

    /** Converte posizione layout (% schermo "virtuale") in UV pagina.
        Layout pensato per libro aperto: x 10-90 → u 0-1, y 18-82 → v 0-1 */
    function layoutToUv(px, py) {
      var u = clamp01((px - 10) / 80);
      var v = clamp01((py - 16) / 68);
      return { u: u, v: v };
    }

    return {
      update: function (video) {
        var raw = detect(video);
        return smoothQuad(raw);
      },
      isLocked: function () { return locked && !!smooth; },
      getQuad: function () { return smooth; },
      mapLayout: function (px, py) {
        if (!smooth) return null;
        var uv = layoutToUv(px, py);
        var s = uvToScreen(uv.u, uv.v, smooth);
        return { x: s.x * 100, y: s.y * 100, u: uv.u, v: uv.v };
      },
      reset: function () {
        smooth = null; locked = false; lostFrames = 0; lockCount = 0;
      }
    };
  }



  /* ========== MindAR image tracking ==========
     Usa le foto pagina salvate in IndexedDB (VSPageFigs) come target.
     Compila .mind a runtime (con cache), poi Controller.processVideo. */
  // Offline-first: vendor in vs/vendor/mind-ar/, poi CDN
  var MINDAR_LOCAL = 'vs/vendor/mind-ar/mindar-image.prod.js';
  (function () {
    try {
      var scripts = document.getElementsByTagName('script');
      for (var i = scripts.length - 1; i >= 0; i--) {
        var src = scripts[i].src || '';
        if (src.indexOf('ar-concepts.js') !== -1) {
          // vs/modules/ar-concepts.js → vs/vendor/mind-ar/mindar-image.prod.js
          MINDAR_LOCAL = src.replace(/modules\/ar-concepts\.js.*$/, 'vendor/mind-ar/mindar-image.prod.js');
          break;
        }
      }
    } catch (e) {}
  })();
  var MINDAR_CDN = 'https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js';
  var mindarLoadPromise = null;
  var MIND_DB = 'vs_mindar_v1';

  function loadMindAR() {
    if (window.MINDAR && window.MINDAR.IMAGE && window.MINDAR.IMAGE.Controller) {
      return Promise.resolve(window.MINDAR.IMAGE);
    }
    if (mindarLoadPromise) return mindarLoadPromise;
    function adopt(mod) {
      var API = (window.MINDAR && window.MINDAR.IMAGE) || {
        Controller: mod.Controller || (mod.default && mod.default.Controller),
        Compiler: mod.Compiler || (mod.default && mod.default.Compiler)
      };
      if (!window.MINDAR) window.MINDAR = {};
      if (!window.MINDAR.IMAGE) window.MINDAR.IMAGE = API;
      // se il modulo ha già settato window.MINDAR.IMAGE, usalo
      return window.MINDAR.IMAGE;
    }
    mindarLoadPromise = import(MINDAR_LOCAL).then(adopt).catch(function () {
      return import(MINDAR_CDN).then(adopt);
    }).catch(function (err) {
      mindarLoadPromise = null;
      throw err;
    });
    return mindarLoadPromise;
  }

  function mindDb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no-idb'));
      var r = indexedDB.open(MIND_DB, 1);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('targets')) d.createObjectStore('targets');
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function mindGet(key) {
    return mindDb().then(function (d) {
      return new Promise(function (res, rej) {
        var q = d.transaction('targets').objectStore('targets').get(key);
        q.onsuccess = function () { res(q.result); };
        q.onerror = function () { rej(q.error); };
      });
    }).catch(function () { return undefined; });
  }
  function mindPut(key, val) {
    return mindDb().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('targets', 'readwrite');
        t.objectStore('targets').put(val, key);
        t.oncomplete = function () { res(); };
        t.onerror = function () { rej(t.error); };
      });
    }).catch(function () {});
  }

  function loadHtmlImage(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { res(img); };
      img.onerror = function () { rej(new Error('img-load')); };
      img.src = src;
    });
  }

  /** Ritaglia la zona "carta" e migliora contrasto per feature tracking più stabili */
  function preparePageForTracking(img, maxSide) {
    maxSide = maxSide || 720;
    var w0 = img.naturalWidth || img.width;
    var h0 = img.naturalHeight || img.height;
    var scale0 = Math.min(1, 900 / Math.max(w0, h0));
    var sw = Math.max(1, Math.round(w0 * scale0));
    var sh = Math.max(1, Math.round(h0 * scale0));
    var c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    var ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, sw, sh);
    var id = ctx.getImageData(0, 0, sw, sh);
    var d = id.data;
    // stima carta: pixel chiari
    var minX = sw, minY = sh, maxX = 0, maxY = 0, hit = 0;
    for (var y = 0; y < sh; y += 2) {
      for (var x = 0; x < sw; x += 2) {
        var i = (y * sw + x) * 4;
        var l = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        if (l > 100) {
          hit++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    var margin = 4;
    if (hit > (sw * sh) / 40) {
      minX = Math.max(0, minX - margin);
      minY = Math.max(0, minY - margin);
      maxX = Math.min(sw - 1, maxX + margin);
      maxY = Math.min(sh - 1, maxY + margin);
    } else {
      minX = 0; minY = 0; maxX = sw - 1; maxY = sh - 1;
    }
    var cw = Math.max(32, maxX - minX + 1);
    var ch = Math.max(32, maxY - minY + 1);
    // contrasto leggero sulla regione
    var crop = document.createElement('canvas');
    var scale = Math.min(1, maxSide / Math.max(cw, ch));
    crop.width = Math.max(32, Math.round(cw * scale));
    crop.height = Math.max(32, Math.round(ch * scale));
    var cctx = crop.getContext('2d');
    cctx.imageSmoothingEnabled = true;
    cctx.drawImage(c, minX, minY, cw, ch, 0, 0, crop.width, crop.height);
    try {
      var id2 = cctx.getImageData(0, 0, crop.width, crop.height);
      var d2 = id2.data;
      // stretch contrasto semplice
      var lo = 255, hi = 0;
      for (var j = 0; j < d2.length; j += 4) {
        var L = d2[j] * 0.299 + d2[j + 1] * 0.587 + d2[j + 2] * 0.114;
        if (L < lo) lo = L;
        if (L > hi) hi = L;
      }
      var range = Math.max(40, hi - lo);
      for (var j = 0; j < d2.length; j += 4) {
        for (var k = 0; k < 3; k++) {
          var v = (d2[j + k] - lo) * (255 / range);
          d2[j + k] = v < 0 ? 0 : v > 255 ? 255 : v;
        }
      }
      cctx.putImageData(id2, 0, 0);
    } catch (e) {}
    // 1.0.53: dove sta il bersaglio dentro la pagina salvata (serve a far uscire le figure dal punto giusto)
    var bx = minX / sw, by = minY / sh;
    crop._box = { x: bx, y: by, w: Math.min(1 - bx, cw / sw), h: Math.min(1 - by, ch / sh) };
    return crop;
  }

  /** Se l'immagine è molto larga (libro aperto), spezza in sinistra/destra */
  function splitIfSpread(canvas) {
    var w = canvas.width, h = canvas.height;
    if (w / h < 1.25) return [canvas];
    var mid = Math.floor(w / 2);
    var left = document.createElement('canvas');
    left.width = mid; left.height = h;
    left.getContext('2d').drawImage(canvas, 0, 0, mid, h, 0, 0, mid, h);
    var right = document.createElement('canvas');
    right.width = w - mid; right.height = h;
    right.getContext('2d').drawImage(canvas, mid, 0, w - mid, h, 0, 0, w - mid, h);
    return [left, right];
  }

  function getLessonPageDataUrls(lesson) {
    if (!lesson || !lesson.id) return Promise.resolve([]);
    if (window.VSPageFigs && typeof window.VSPageFigs._get === 'function') {
      return window.VSPageFigs._get('pages', lesson.id).then(function (pages) {
        return Array.isArray(pages) ? pages.filter(Boolean) : [];
      }).catch(function () { return []; });
    }
    return Promise.resolve([]);
  }

  function mindDel(key) {
    return mindDb().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('targets', 'readwrite');
        t.objectStore('targets').delete(key);
        t.oncomplete = function () { res(); };
        t.onerror = function () { rej(t.error); };
      });
    }).catch(function () {});
  }

  function compileMindTarget(pageDataUrls, onProgress) {
    return loadMindAR().then(function (API) {
      var Compiler = API.Compiler;
      if (!Compiler) return Promise.reject(new Error('no-compiler'));
      return Promise.all(pageDataUrls.slice(0, 2).map(function (src) {
        return loadHtmlImage(src).then(function (img) {
          var prepared = preparePageForTracking(img, 720);
          return splitIfSpread(prepared);
        });
      })).then(function (groups) {
        var images = [];
        groups.forEach(function (g) {
          g.forEach(function (im) {
            if (images.length < 2) images.push(im);
          });
        });
        if (!images.length) return Promise.reject(new Error('no-images'));
        var compiler = new Compiler();
        return compiler.compileImageTargets(images, function (p) {
          if (onProgress) onProgress(p);
        }).then(function () {
          return { buffer: compiler.exportData(), targetCount: images.length };
        });
      });
    });
  }

  /** Proietta punto marker-space → % schermo usando worldMatrix + projectionMatrix column-major */
  function projectMindPoint(wx, wy, wz, worldMatrix, projMatrix) {
    var m = worldMatrix, p = projMatrix;
    var x = m[0] * wx + m[4] * wy + m[8] * wz + m[12];
    var y = m[1] * wx + m[5] * wy + m[9] * wz + m[13];
    var z = m[2] * wx + m[6] * wy + m[10] * wz + m[14];
    var w = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
    var cx = p[0] * x + p[4] * y + p[8] * z + p[12] * w;
    var cy = p[1] * x + p[5] * y + p[9] * z + p[13] * w;
    var cz = p[2] * x + p[6] * y + p[10] * z + p[14] * w;
    var cw = p[3] * x + p[7] * y + p[11] * z + p[15] * w;
    if (Math.abs(cw) < 1e-8) return null;
    var inv = 1 / cw;
    var ndcX = cx * inv;
    var ndcY = cy * inv;
    // NDC → percentuale viewport (y invertita)
    return {
      x: (ndcX * 0.5 + 0.5) * 100,
      y: (-ndcY * 0.5 + 0.5) * 100
    };
  }

  /**
   * Avvia tracking MindAR su un <video> già in play.
   * onTrack(quad|null, locked) dove quad ha tl,tr,br,bl in % schermo 0-100.
   * Ritorna { stop, isLocked }
   */
  function startMindARController(video, mindBuffer, onTrack, targetCount) {
    targetCount = Math.max(1, Math.min(2, targetCount || 1));
    return loadMindAR().then(function (API) {
      var Controller = API.Controller;
      var inputW = 640;
      var inputH = 480;
      if (video.videoWidth && video.videoHeight) {
        var aspect = video.videoWidth / video.videoHeight;
        inputW = 640;
        inputH = Math.round(640 / aspect);
      }
      var quads = [null, null];
      var poses = [null, null];   // 1.0.53: posa 3D di ogni pagina (serve a sollevare le figure davvero)
      var lockedFlags = [false, false];
      var controller = new Controller({
        inputWidth: inputW,
        inputHeight: inputH,
        maxTrack: targetCount,
        onUpdate: function (data) {
          if (!data || data.type !== 'updateMatrix') return;
          var ti = data.targetIndex || 0;
          if (!data.worldMatrix) {
            lockedFlags[ti] = false;
            quads[ti] = null;
            poses[ti] = null;
          } else {
            var md = controller.markerDimensions && controller.markerDimensions[ti];
            var tw = md ? md[0] : 1, th = md ? md[1] : 1;
            var asp = th / Math.max(1, tw);
            var halfW = 0.5;
            var halfH = 0.5 * asp;
            var corners = [
              projectMindPoint(-halfW, halfH, 0, data.worldMatrix, controller.projectionMatrix),
              projectMindPoint(halfW, halfH, 0, data.worldMatrix, controller.projectionMatrix),
              projectMindPoint(halfW, -halfH, 0, data.worldMatrix, controller.projectionMatrix),
              projectMindPoint(-halfW, -halfH, 0, data.worldMatrix, controller.projectionMatrix)
            ];
            if (corners.some(function (c) { return !c; })) {
              lockedFlags[ti] = false;
              quads[ti] = null;
              poses[ti] = null;
            } else {
              lockedFlags[ti] = true;
              poses[ti] = { wm: Array.prototype.slice.call(data.worldMatrix), pm: controller.projectionMatrix, asp: asp };
              quads[ti] = {
                tl: { x: corners[0].x / 100, y: corners[0].y / 100 },
                tr: { x: corners[1].x / 100, y: corners[1].y / 100 },
                br: { x: corners[2].x / 100, y: corners[2].y / 100 },
                bl: { x: corners[3].x / 100, y: corners[3].y / 100 }
              };
            }
          }
          var any = lockedFlags[0] || lockedFlags[1];
          if (!any) {
            if (onTrack) onTrack(null, false, quads, poses);
            return;
          }
          // quad combinato: se due pagine, unione; altrimenti la singola
          var q0 = quads[0], q1 = quads[1];
          var combined = null;
          if (q0 && q1) {
            combined = {
              tl: q0.tl, tr: q1.tr, br: q1.br, bl: q0.bl,
              left: q0, right: q1
            };
          } else {
            combined = q0 || q1;
            if (combined) {
              combined.left = q0 || combined;
              combined.right = q1 || combined;
            }
          }
          if (onTrack) onTrack(combined, true, quads, poses);
        }
      });
      var blob = new Blob([mindBuffer], { type: 'application/octet-stream' });
      var url = URL.createObjectURL(blob);
      return controller.addImageTargets(url).then(function (info) {
        URL.revokeObjectURL(url);
        controller.processVideo(video);
        return {
          stop: function () {
            try { controller.stopProcessVideo(); } catch (e) {}
            try { controller.dispose(); } catch (e) {}
          },
          isLocked: function () { return !!(lockedFlags[0] || lockedFlags[1]); },
          getController: function () { return controller; },
          targetCount: targetCount
        };
      }).catch(function (err) {
        URL.revokeObjectURL(url);
        throw err;
      });
    });
  }

  function burstAt(root, x, y) {

    if (calm()) return;
    for (var i = 0; i < 8; i++) {
      var p = document.createElement('span');
      p.className = 'vs-ar-burst';
      var ang = (Math.PI * 2 * i) / 8;
      var dist = 28 + Math.random() * 24;
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
      root.appendChild(p);
      setTimeout(function (el) { try { el.remove(); } catch (e) {} }.bind(null, p), 720);
    }
  }

  function open(lesson, opts) {
    opts = opts || {};
    close();
    var concepts = conceptsFromLesson(lesson)
      .slice()
      .sort(function (a, b) { return a.term.length - b.term.length; })
      .slice(0, 8);
    if (!concepts.length) {
      try { if (window.VSApp && VSApp.toast) VSApp.toast('Nessun concetto da mostrare in AR'); } catch (e) {}
      return Promise.resolve(false);
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      try { if (window.VSApp && VSApp.toast) VSApp.toast('Fotocamera non disponibile su questo dispositivo'); } catch (e) {}
      return Promise.resolve(false);
    }

    var root = document.createElement('div');
    root.className = 'vs-ar';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Concetti in realtà aumentata');
    root.innerHTML =
      '<div class="vs-ar-hud">' +
        '<div class="vs-ar-status searching" id="vs-ar-status"><i class="dot" aria-hidden="true"></i>' +
          '<div><b id="vs-ar-status-title">Ricerca</b><span id="vs-ar-status-sub">Inquadra la pagina</span></div></div>' +
        '<div class="vs-ar-prog" id="vs-ar-prog">0/' + concepts.length + '</div>' +
      '</div>' +
      '<video playsinline autoplay muted></video>' +
      '<div class="vs-ar-veil"></div>' +
      '<div class="vs-ar-scan" aria-hidden="true"><i></i></div>' +
      '<svg class="vs-ar-page lost" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">' +
      '<polygon points="10,15 90,15 90,85 10,85"/>' +
      '<line class="fold" x1="50" y1="15" x2="50" y2="85"/>' +
      '</svg>' +
      '<svg class="vs-ar-links" aria-hidden="true"></svg>' +
      '<div class="vs-ar-stage"></div>' +
      '<div class="vs-ar-panel" id="vs-ar-panel"><span class="vs-ar-kind"></span><h3></h3><p></p></div>' +
      '<div class="vs-ar-toast" aria-live="polite"></div>' +
      '<div class="vs-ar-dock">' +
        '<div class="vs-ar-hint-line" id="vs-ar-hint">Inquadra la pagina del libro — i concetti si agganciano da soli</div>' +
        '<div class="vs-ar-bar">' +
          '<button type="button" class="x" data-ar="close" aria-label="Chiudi">✕</button>' +
          '<button type="button" class="sec" data-ar="quiz">Quiz</button>' +
          '<button type="button" class="sec" data-ar="pop" id="vs-ar-pop" style="display:none">Estrai</button>' +
          '<button type="button" class="sec" data-ar="snap">Foto</button>' +
          '<button type="button" class="sec" data-ar="recalc" title="Ricalcola tracking">↺</button>' +
          '<button type="button" class="go" data-ar="shuffle">Rimescola</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    var video = root.querySelector('video');
    var stage = root.querySelector('.vs-ar-stage');
    var linksSvg = root.querySelector('.vs-ar-links');
    var toast = root.querySelector('.vs-ar-toast');
    var panel = root.querySelector('#vs-ar-panel');
    var prog = root.querySelector('#vs-ar-prog');
    var badge = root.querySelector('#vs-ar-status'); // status pill (compat name)
    var statusTitle = root.querySelector('#vs-ar-status-title');
    var statusSub = root.querySelector('#vs-ar-status-sub');
    var hintLine = root.querySelector('#vs-ar-hint');
    var scanFrame = root.querySelector('.vs-ar-scan');
    var stream = null;
    var chips = [];
    var orient = { beta: 0, gamma: 0 };
    var base = layoutPositions(concepts.length, concepts);
    var toastTimer = 0;
    var raf = 0;
    var reduced = calm();
    var found = {};
    var mode = 'explore'; // explore | quiz
    var quizTarget = null;
    var quizScore = 0;
    var pageTracker = createPageTracker();
    var pageSvg = root.querySelector('.vs-ar-page');
    var tracking = false;
    var frameSkip = 0;
    var mindSession = null; // { stop, isLocked }
    var mindMode = false;   // true se image tracking MindAR attivo
    var useCvFallback = true;

    /* 1.0.53 — le figure escono dalla pagina (vedi ar-pop.js) */
    var popBtn = root.querySelector('#vs-ar-pop'), popLayer = null;
    try {
      if (window.VSARPop) popLayer = window.VSARPop.createLayer(root, {
        reduced: reduced, haptic: haptic,
        onToast: function (m) { showToast(m); },
        onChange: function (s) { if (popBtn) popBtn.textContent = s.up ? 'Rimetti' : 'Estrai'; }
      });
    } catch (e) { window.VSLog && VSLog.warn('ar-pop', e); }
    // Il video riempie lo schermo con object-fit:cover (i lati in eccesso sono tagliati): da coordinate del fotogramma a coordinate dello schermo.
    function scrQ(q) {
      var vw = video.videoWidth, vh = video.videoHeight, W = root.clientWidth, H = root.clientHeight;
      if (!q || !vw || !vh || !W || !H || !window.VSARPop) return q;
      function f(p) { var a = window.VSARPop.cover(p.x, p.y, vw, vh, W, H); return { x: a[0] / W, y: a[1] / H }; }
      function conv(z) { return { tl: f(z.tl), tr: f(z.tr), br: f(z.br), bl: f(z.bl) }; }
      var out = conv(q);
      out.left = q.left && q.left !== q ? conv(q.left) : out;
      out.right = q.right && q.right !== q ? conv(q.right) : out;
      return out;
    }
    function loadPopFigures() {
      if (!popLayer || !lesson || !lesson.id) return;
      window.VSARPop.ensureGeo(lesson.id).then(function (G) {
        if (!root.isConnected || !G.figs.length || !G.pages.length) return;
        return Promise.all(G.pages.slice(0, 2).map(function (src) {
          return loadHtmlImage(src).then(function (img) { var c = preparePageForTracking(img, 720); return { ratio: c.width / c.height, box: c._box }; })
            .catch(function () { return { ratio: 0.7, box: { x: 0, y: 0, w: 1, h: 1 } }; });
        })).then(function (infos) {
          if (!root.isConnected) return;
          var targets = window.VSARPop.targetsFromInfos(infos), items = window.VSARPop.buildItems(G.figs, G.geo, targets, 6);
          if (!items.length) return;
          popLayer.setItems(items);
          if (popBtn) popBtn.style.display = '';
          showToast(items.length + (items.length === 1 ? ' figura pronta' : ' figure pronte') + ' a uscire dalla pagina');
        });
      }).catch(function (e) { window.VSLog && VSLog.warn('ar-pop', e); });
    }


    function setArStatus(kind, title, sub) {
      if (badge) {
        badge.classList.remove('searching', 'locked', 'tracking');
        if (kind) badge.classList.add(kind);
      }
      if (statusTitle && title) statusTitle.textContent = title;
      if (statusSub && sub) statusSub.textContent = sub;
    }

    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3400);
    }

    function updateProg() {
      var n = Object.keys(found).length;
      prog.textContent = mode === 'quiz'
        ? ('Quiz ' + quizScore + '/' + concepts.length)
        : (n + '/' + concepts.length + ' esplorati');
    }

    function openPanel(c) {
      panel.querySelector('.vs-ar-kind').textContent = KIND_LABEL[c.kind] || 'Concetto';
      panel.querySelector('h3').textContent = c.term;
      panel.querySelector('p').textContent = c.def || 'Tocca di nuovo per ascoltare il nome.';
      panel.classList.add('open');
    }

    function closePanel() {
      panel.classList.remove('open');
    }

    function drawLinks() {
      if (reduced || chips.length < 2) {
        linksSvg.innerHTML = '';
        return;
      }
      var lines = '';
      for (var i = 0; i < chips.length - 1; i++) {
        var a = chips[i];
        var b = chips[i + 1];
        if (!a || !b) continue;
        var x1 = parseFloat(a.style.left) || 50;
        var y1 = parseFloat(a.style.top) || 50;
        var x2 = parseFloat(b.style.left) || 50;
        var y2 = parseFloat(b.style.top) || 50;
        // percent → assume viewBox 100x100
        lines += '<line x1="' + x1 + '%" y1="' + y1 + '%" x2="' + x2 + '%" y2="' + y2 + '%"/>';
      }
      linksSvg.setAttribute('viewBox', '0 0 100 100');
      linksSvg.setAttribute('preserveAspectRatio', 'none');
      linksSvg.innerHTML = lines;
    }

    function placeChips(jitter) {
      stage.innerHTML = '';
      chips = concepts.map(function (c, i) {
        var el = document.createElement('button');
        el.type = 'button';
        el.className = 'vs-ar-chip' + (found[c.term] ? ' found' : '');
        el.style.animationDelay = (reduced ? 0 : i * 0.08) + 's,' + (2.8 + (i % 4) * 0.35) + 's';
        el.setAttribute('aria-label', c.term);
        el.dataset.term = c.term;
        var ico = KIND_ICO[c.kind] || '✨';
        var w = c.term.replace(/[.:;]+$/, '').split(/\s+/);
        var short = w.slice(0, 4).join(' ') + (w.length > 4 ? '…' : '');
        el.innerHTML = '<span class="vs-ar-ico" aria-hidden="true">' + ico + '</span>' +
          '<span class="vs-ar-label"><span>' + short + '</span>' +
          (c.def ? '<small>' + (c.def.length > 48 ? c.def.slice(0, 48) + '…' : c.def) + '</small>' : '') +
          '</span>';
        var p = base[i];
        var jx = jitter ? (Math.random() * 10 - 5) : 0;
        var jy = jitter ? (Math.random() * 10 - 5) : 0;
        el.dataset.x = String(Math.max(12, Math.min(88, p[0] + jx)));
        el.dataset.y = String(Math.max(18, Math.min(80, p[1] + jy)));
        el.style.left = el.dataset.x + '%';
        el.style.top = el.dataset.y + '%';
        el.addEventListener('click', function (ev) {
          onChipTap(c, el, ev);
        });
        stage.appendChild(el);
        return el;
      });
      drawLinks();
      updateProg();
    }

    function onChipTap(c, el, ev) {
      haptic(10);
      if (mode === 'quiz') {
        if (!quizTarget) return;
        if (c.term === quizTarget.term) {
          found[c.term] = 1;
          quizScore++;
          el.classList.add('found');
          el.classList.remove('quiz-target');
          burstAt(root, ev.clientX, ev.clientY);
          haptic([10, 30, 20]);
          showToast('Giusto! «' + c.term + '»');
          speak('Giusto! ' + c.term);
          openPanel(c);
          nextQuiz();
        } else {
          el.classList.add('quiz-wrong');
          haptic(40);
          showToast('Non è questo… cerca: ' + quizTarget.term);
          setTimeout(function () { el.classList.remove('quiz-wrong'); }, 500);
        }
        updateProg();
        return;
      }
      chips.forEach(function (x) { x.classList.remove('on'); });
      el.classList.add('on');
      found[c.term] = 1;
      el.classList.add('found');
      openPanel(c);
      var line = c.def ? (c.term + '. ' + c.def) : c.term;
      showToast(line);
      speak(line);
      if (scanFrame) scanFrame.style.opacity = '0.25';
      burstAt(root, ev.clientX, ev.clientY);
      updateProg();
      if (Object.keys(found).length >= concepts.length) {
        setTimeout(function () {
          showToast('Hai esplorato tutti i concetti! 🌟');
          speak('Complimenti! Hai esplorato tutti i concetti.');
        }, 600);
      }
    }

    function nextQuiz() {
      var left = concepts.filter(function (c) { return !found[c.term]; });
      chips.forEach(function (el) { el.classList.remove('quiz-target', 'on'); });
      if (!left.length) {
        quizTarget = null;
        mode = 'explore';
        showToast('Quiz completato! Punteggio ' + quizScore + '/' + concepts.length);
        speak('Quiz completato. Hai trovato ' + quizScore + ' concetti.');
        var qb = root.querySelector('[data-ar="quiz"]');
        if (qb) qb.textContent = 'Quiz';
        updateProg();
        return;
      }
      quizTarget = left[Math.floor(Math.random() * left.length)];
      showToast('Trova: «' + quizTarget.term + '»');
      speak('Trova: ' + quizTarget.term);
      // subtle highlight after a delay for accessibility, not instant giveaway
      setTimeout(function () {
        if (mode !== 'quiz' || !quizTarget) return;
        chips.forEach(function (el) {
          if (el.dataset.term === quizTarget.term) el.classList.add('quiz-target');
        });
      }, 2200);
    }

    function startQuiz() {
      mode = 'quiz';
      found = {};
      quizScore = 0;
      closePanel();
      chips.forEach(function (el) {
        el.classList.remove('found', 'on', 'quiz-wrong', 'quiz-target');
      });
      var qb = root.querySelector('[data-ar="quiz"]');
      if (qb) qb.textContent = 'Esplora';
      showToast('Modalità quiz: tocca il concetto giusto');
      nextQuiz();
      updateProg();
    }

    function updatePageOutline(quad, isLocked) {
      if (!pageSvg) return;
      if (!quad) {
        pageSvg.classList.add('lost');
        pageSvg.classList.remove('locked');
        return;
      }
      var pts = [
        (quad.tl.x * 100).toFixed(2) + ',' + (quad.tl.y * 100).toFixed(2),
        (quad.tr.x * 100).toFixed(2) + ',' + (quad.tr.y * 100).toFixed(2),
        (quad.br.x * 100).toFixed(2) + ',' + (quad.br.y * 100).toFixed(2),
        (quad.bl.x * 100).toFixed(2) + ',' + (quad.bl.y * 100).toFixed(2)
      ].join(' ');
      var poly = pageSvg.querySelector('polygon');
      if (poly) poly.setAttribute('points', pts);
      // fold line at mid of top/bottom edges
      var mx1 = ((quad.tl.x + quad.tr.x) / 2 * 100).toFixed(2);
      var my1 = ((quad.tl.y + quad.tr.y) / 2 * 100).toFixed(2);
      var mx2 = ((quad.bl.x + quad.br.x) / 2 * 100).toFixed(2);
      var my2 = ((quad.bl.y + quad.br.y) / 2 * 100).toFixed(2);
      var fold = pageSvg.querySelector('line.fold');
      if (fold) {
        fold.setAttribute('x1', mx1); fold.setAttribute('y1', my1);
        fold.setAttribute('x2', mx2); fold.setAttribute('y2', my2);
      }
      pageSvg.classList.toggle('locked', !!isLocked);
      pageSvg.classList.toggle('lost', !isLocked);
    }

    function applyTracking() {
      var locked = pageTracker.isLocked();
      tracking = locked;
      setArStatus(locked ? 'locked' : 'searching',
        locked ? 'Pagina OK' : 'Ricerca',
        locked ? 'Tracking CV attivo' : 'Cerca la pagina');
      if (locked) {
        if (scanFrame) scanFrame.style.opacity = '0';
        chips.forEach(function (el) {
          var px = parseFloat(el.dataset.x);
          var py = parseFloat(el.dataset.y);
          var m = pageTracker.mapLayout(px, py);
          if (!m) return;
          el.style.left = m.x.toFixed(2) + '%';
          el.style.top = m.y.toFixed(2) + '%';
          el.classList.add('anchored');
          el.classList.remove('lost-track');
          el.style.setProperty('--px', '0px');
          el.style.setProperty('--py', '0px');
        });
        drawLinks();
      } else {
        chips.forEach(function (el) {
          el.classList.remove('anchored');
          el.classList.add('lost-track');
        });
        applyParallax();
      }
    }

    function applyParallax() {
      if (reduced) return;
      var dx = (orient.gamma || 0) * 0.38;
      var dy = ((orient.beta || 0) - 45) * 0.28;
      dx = Math.max(-16, Math.min(16, dx));
      dy = Math.max(-14, Math.min(14, dy));
      chips.forEach(function (el, i) {
        var depth = 0.55 + (i % 4) * 0.22;
        var x = parseFloat(el.dataset.x) + dx * depth * 0.12;
        var y = parseFloat(el.dataset.y) + dy * depth * 0.12;
        el.style.left = x + '%';
        el.style.top = y + '%';
        el.style.setProperty('--px', (dx * depth) + 'px');
        el.style.setProperty('--py', (dy * depth) + 'px');
      });
      drawLinks();
    }

    function onOrient(e) {
      if (e.beta != null) orient.beta = e.beta;
      if (e.gamma != null) orient.gamma = e.gamma;
    }

    function tick(now) {
      frameSkip++;
      if (popLayer && !root.classList.contains('xr')) { popLayer.setVideo(video.videoWidth, video.videoHeight); popLayer.setOrient(orient.beta, orient.gamma); popLayer.frame(now || (window.performance ? performance.now() : 0)); }
      if (root.classList.contains('xr')) {
        raf = requestAnimationFrame(tick);
        return;
      }
      // MindAR gestisce i frame internamente (processVideo); qui aggiorniamo solo fallback CV / parallasse
      if (mindMode) {
        // outline e chip aggiornati da onTrack MindAR
        if (!mindSession || !mindSession.isLocked()) {
          // mentre cerca: leggero parallasse
          if (frameSkip % 2 === 0) applyParallax();
        }
      } else if (useCvFallback && frameSkip % 2 === 0 && video && video.readyState >= 2) {
        var quad = pageTracker.update(video);
        if (popLayer) popLayer.setCv(pageTracker.isLocked() ? pageTracker.getQuad() : null);
        updatePageOutline(quad, pageTracker.isLocked());
        applyTracking();
        if (pageTracker.isLocked() && hintLine || root.querySelector('#vs-ar-hint')) {
          var h = hintLine || root.querySelector('#vs-ar-hint');
          if (h && h.dataset.trackHint !== '1') {
            h.dataset.trackHint = '1';
            h.textContent = 'Pagina agganciata — muovi il telefono, i concetti restano sul libro';
          }
        }
      } else if (!pageTracker.isLocked()) {
        applyParallax();
      }
      raf = requestAnimationFrame(tick);
    }

    function onMindTrack(quad, isLocked, quads, posesIn) {
      if (popLayer) { try { popLayer.setPose(0, posesIn && posesIn[0]); popLayer.setPose(1, posesIn && posesIn[1]); } catch (e) { window.VSLog && VSLog.warn('ar-pop', e); } }
      quad = scrQ(quad);   // 1.0.53: tiene conto del ritaglio di object-fit:cover
      updatePageOutline(quad, isLocked);
      tracking = !!isLocked;
      setArStatus(isLocked ? 'locked' : 'searching',
        isLocked ? 'Agganciato' : 'Ricerca',
        isLocked ? 'Concetti sulla pagina' : 'Muovi piano sul libro');
      if (isLocked && quad) {
        if (scanFrame) scanFrame.style.opacity = '0';
        pageTracker.reset();
        try {
          function lerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
          function mapOn(q, u, v) {
            var top = lerp(q.tl, q.tr, u);
            var bot = lerp(q.bl, q.br, u);
            return lerp(top, bot, v);
          }
          chips.forEach(function (el) {
            var px = parseFloat(el.dataset.x);
            var py = parseFloat(el.dataset.y);
            // pagina sinistra se x < 50, destra altrimenti
            var useLeft = px < 50;
            var pageQ = useLeft ? (quad.left || quad) : (quad.right || quad);
            // UV locali sulla singola pagina
            var u = useLeft
              ? Math.max(0, Math.min(1, (px - 10) / 40))
              : Math.max(0, Math.min(1, (px - 50) / 40));
            var v = Math.max(0, Math.min(1, (py - 16) / 68));
            var p = mapOn(pageQ, u, v);
            el.style.left = (p.x * 100).toFixed(2) + '%';
            el.style.top = (p.y * 100).toFixed(2) + '%';
            el.classList.add('anchored');
            el.classList.remove('lost-track');
            el.style.setProperty('--px', '0px');
            el.style.setProperty('--py', '0px');
          });
          drawLinks();
          var h = hintLine || root.querySelector('#vs-ar-hint');
          if (h && h.dataset.trackHint !== '1') {
            h.dataset.trackHint = '1';
            h.textContent = 'Image tracking attivo — i concetti restano sulla pagina';
          }
        } catch (e) {}
      } else {
        chips.forEach(function (el) {
          el.classList.remove('anchored');
          el.classList.add('lost-track');
        });
      }
    }

    function startMindARFromLesson(force) {
      if (!lesson || !lesson.id) return Promise.resolve(false);
      showToast(force ? 'Ricalcolo tracking della pagina…' : 'Preparo il tracking della pagina…');
      return getLessonPageDataUrls(lesson).then(function (pages) {
        if (!pages.length) {
          showToast('Nessuna foto pagina: uso tracking generico');
          return false;
        }
        var cacheKey = 'mind_' + lesson.id + '_v2';
        var targetCount = 1;
        function compileFresh() {
          showToast('Compilo le feature della pagina…');
          return compileMindTarget(pages, function (p) {
            setArStatus('searching', 'Compilo', Math.round(p) + '% feature');
          }).then(function (res) {
            // res = { buffer, targetCount }
            var buf = res && res.buffer ? res.buffer : res;
            targetCount = (res && res.targetCount) || 1;
            mindPut(cacheKey, buf);
            mindPut(cacheKey + '_meta', { targetCount: targetCount, at: Date.now() });
            return buf;
          });
        }
        var loadBuf = force
          ? mindDel(cacheKey).then(function () { return mindDel(cacheKey + '_meta'); }).then(compileFresh)
          : mindGet(cacheKey).then(function (cached) {
              if (cached && cached.byteLength) {
                return mindGet(cacheKey + '_meta').then(function (meta) {
                  if (meta && meta.targetCount) targetCount = meta.targetCount;
                  return cached;
                });
              }
              return compileFresh();
            });
        return loadBuf.then(function (buffer) {
          if (!buffer) return false;
          // stop sessione precedente
          try { if (mindSession) mindSession.stop(); } catch (e) {}
          mindSession = null;
          return startMindARController(video, buffer, onMindTrack, targetCount).then(function (session) {
            mindSession = session;
            mindMode = true;
            useCvFallback = false;
            pageTracker.reset();
            setArStatus('searching', 'MindAR', 'Inquadra la pagina target');
            var tip = targetCount > 1
              ? 'Inquadra il libro aperto (due pagine)'
              : 'Inquadra la stessa pagina del libro';
            showToast(tip);
            try { speak(tip + '. I concetti si attaccano alla pagina.'); } catch (e) {}
            var h = hintLine || root.querySelector('#vs-ar-hint');
            if (h) { h.dataset.trackHint = ''; h.textContent = tip; }
            return true;
          });
        });
      }).catch(function (err) {
        console.warn('MindAR unavailable', err);
        showToast('Image tracking non disponibile — uso tracking pagina');
        mindMode = false;
        useCvFallback = true;
        return false;
      });
    }

    function recalculateTracking() {
      if (!lesson || !lesson.id) {
        showToast('Nessuna lezione con foto pagina');
        return;
      }
      showToast('Ricalcolo in corso…');
      setArStatus('searching', 'Ricalcolo', 'Compilazione feature…');
      startMindARFromLesson(true).then(function (ok) {
        if (!ok) showToast('Ricalcolo non riuscito — resta il tracking generico');
      });
    }

    function takeSnapshot() {
      try {
        var canvas = document.createElement('canvas');
        var w = video.videoWidth || 1280;
        var h = video.videoHeight || 720;
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, w, h);
        // overlay labels
        ctx.fillStyle = 'rgba(15,23,42,0.55)';
        concepts.forEach(function (c, i) {
          var p = base[i];
          var x = (p[0] / 100) * w;
          var y = (p[1] / 100) * h;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(x - 70, y - 18, 140, 36, 12) : ctx.rect(x - 70, y - 18, 140, 36);
          ctx.fill();
          ctx.fillStyle = '#5eead4';
          ctx.font = 'bold 16px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(c.term.slice(0, 22), x, y + 5);
          ctx.fillStyle = 'rgba(15,23,42,0.55)';
        });
        canvas.toBlob(function (blob) {
          if (!blob) {
            showToast('Snapshot non riuscito');
            return;
          }
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'vortex-ar-' + Date.now() + '.jpg';
          a.click();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          showToast('Foto salvata 📷');
          haptic(15);
        }, 'image/jpeg', 0.92);
      } catch (e) {
        showToast('Snapshot non disponibile');
      }
    }

    function onClick(ev) {
      var t = ev.target.closest('[data-ar]');
      if (!t) {
        if (ev.target === panel || panel.contains(ev.target)) return;
        if (!ev.target.closest('.vs-ar-chip')) closePanel();
        return;
      }
      var a = t.getAttribute('data-ar');
      if (a === 'close') close();
      if (a === 'xr') startXR();
      if (a === 'snap') takeSnapshot();
      if (a === 'pop' && popLayer) { var upNow = popLayer.toggleAll(); showToast(upNow ? 'Le figure escono dalla pagina' : 'Figure rimesse nella pagina'); }
      if (a === 'recalc') recalculateTracking();
      if (a === 'quiz') {
        if (mode === 'quiz') {
          mode = 'explore';
          quizTarget = null;
          t.textContent = 'Quiz';
          chips.forEach(function (el) { el.classList.remove('quiz-target', 'quiz-wrong'); });
          showToast('Modalità esplora');
          updateProg();
        } else startQuiz();
      }
      if (a === 'shuffle') {
        base = layoutPositions(concepts.length, concepts).map(function (p) {
          return [p[0] + Math.random() * 10 - 5, p[1] + Math.random() * 10 - 5];
        });
        placeChips(true);
        showToast('Concetti rimescolati');
        haptic(8);
      }
      if (a === 'place' || a === 'xr') { /* handled in XR */ }
    }

    root.addEventListener('click', onClick);
    var xr = null;

    // AR ancorata (WebXR)
    function startXR() {
      if (xr) return;
      xr = {};
      navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test', 'dom-overlay'],
        domOverlay: { root: root }
      }).then(function (session) {
        if (!root.isConnected) return session.end();
        xr.session = session;
        session.addEventListener('end', close);
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        cancelAnimationFrame(raf);
        window.removeEventListener('deviceorientation', onOrient);
        root.classList.add('xr');
        if (scanFrame) scanFrame.style.display = 'none';
        var gl = document.createElement('canvas').getContext('webgl', { xrCompatible: true });
        var hint = hintLine || root.querySelector('#vs-ar-hint');
        var go = root.querySelector('[data-ar="xr"],[data-ar="shuffle"]');
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.classList.add('vs-ar-world');
        root.insertBefore(svg, stage);
        hint.textContent = 'Muovi piano il telefono sopra il libro';
        if (go) {
          go.setAttribute('data-ar', 'place');
          go.textContent = 'Metti qui';
          go.disabled = true;
        }
        chips.forEach(function (c) { c.style.display = 'none'; });
        var hit = null, anchor = null, source = null, t0 = 0, viewer = null;
        if (go) {
          go.addEventListener('click', function () {
            if (!hit) return;
            if (anchor) { anchor = null; return; }
            var m = viewer, len = Math.hypot(m[0], m[2]) || 1, rx = m[0] / len, rz = m[2] / len;
            anchor = { p: hit, r: [rx, rz], f: [rz, -rx] };
            t0 = 0;
            haptic(20);
          });
        }
        function project(view, p) {
          var v = view.transform.inverse.matrix, P = view.projectionMatrix;
          function mul(m, a) {
            return [0, 1, 2, 3].map(function (i) {
              return m[i] * a[0] + m[i + 4] * a[1] + m[i + 8] * a[2] + m[i + 12] * a[3];
            });
          }
          var c = mul(P, mul(v, [p[0], p[1], p[2], 1]));
          if (c[3] <= 0) return null;
          return [(c[0] / c[3] + 1) / 2 * stage.clientWidth, (1 - c[1] / c[3]) / 2 * stage.clientHeight, c[3]];
        }
        var spots = [[-0.07, 0.06, 0.10], [0.07, 0.04, 0.07], [0, -0.01, 0.13], [-0.06, -0.06, 0.05], [0.06, -0.07, 0.09], [-0.02, 0.08, 0.08], [0.04, -0.05, 0.11], [0, 0.02, 0.14]];
        return session.updateRenderState({ baseLayer: new XRWebGLLayer(session, gl) }), Promise.all([
          session.requestReferenceSpace('local'), session.requestReferenceSpace('viewer')
        ]).then(function (sp) {
          var local = sp[0];
          session.requestHitTestSource({ space: sp[1] }).then(function (h) { source = h; });
          session.requestAnimationFrame(function frame(time, fr) {
            session.requestAnimationFrame(frame);
            gl.bindFramebuffer(gl.FRAMEBUFFER, session.renderState.baseLayer.framebuffer);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            var pose = fr.getViewerPose(local);
            if (!pose) return;
            var view = pose.views[0];
            viewer = view.transform.matrix;
            var hits = source ? fr.getHitTestResults(source) : [];
            if (hits.length) {
              var q = hits[0].getPose(local).transform.position;
              hit = [q.x, q.y, q.z];
              if (go) go.disabled = false;
            }
            var lines = '';
            if (anchor) {
              if (!t0) t0 = time;
              chips.forEach(function (el, i) {
                var o = spots[i % spots.length];
                var k = reduced ? 1 : Math.max(0, Math.min(1, (time - t0 - i * 160) / 700));
                var e = 1 - Math.pow(1 - k, 3);
                var x = anchor.p[0] + anchor.r[0] * o[0] + anchor.f[0] * o[1];
                var z = anchor.p[2] + anchor.r[1] * o[0] + anchor.f[1] * o[1];
                var a = project(view, [x, anchor.p[1], z]);
                var b = project(view, [x, anchor.p[1] + o[2] * e, z]);
                el.style.display = a && b && k > 0 ? '' : 'none';
                if (!a || !b || k <= 0) return;
                el.style.left = b[0] + 'px';
                el.style.top = b[1] + 'px';
                el.style.transform = 'translate(-50%,-100%) scale(' + Math.max(0.6, Math.min(1.4, 0.4 / b[2])) * e + ')';
                lines += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>' +
                  '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="10" ry="4"/>';
              });
              pics.forEach(function (el, i) {
                var side = [0, -0.12, 0.12][i];
                var k = reduced ? 1 : Math.max(0, Math.min(1, (time - t0 - 500 - i * 300) / 900));
                var x = anchor.p[0] + anchor.r[0] * side + anchor.f[0] * 0.10;
                var z = anchor.p[2] + anchor.r[1] * side + anchor.f[1] * 0.10;
                var a = project(view, [x, anchor.p[1], z]);
                var b = project(view, [x, anchor.p[1] + 0.04 * k, z]);
                el.style.display = a && b && k > 0 ? '' : 'none';
                if (!a || !b || k <= 0) return;
                if (el.classList.contains('big')) { el.style.left = el.style.top = el.style.transform = ''; return; }
                var size = Math.max(0.5, Math.min(1.6, 0.45 / b[2]));
                el.style.left = b[0] + 'px';
                el.style.top = b[1] + 'px';
                el.style.transform = 'translate(-50%,-100%) scale(' + size + ') perspective(500px) rotateX(' + (90 * Math.pow(1 - k, 3)) + 'deg)';
                lines += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
              });
            } else {
              chips.concat(pics).forEach(function (c) { c.style.display = 'none'; });
              var r = hit && project(view, hit);
              if (r) lines = '<ellipse cx="' + r[0] + '" cy="' + r[1] + '" rx="34" ry="15"/>';
            }
            svg.innerHTML = lines;
            if (hint) {
              hint.textContent = anchor
                ? 'Gira intorno al libro e tocca un concetto'
                : (hit ? 'Punta il centro della pagina e tocca «Metti qui»' : 'Muovi piano il telefono sopra il libro');
            }
            if (go) go.textContent = anchor ? 'Riposiziona' : 'Metti qui';
          });
        });
      }).catch(function (err) {
        window.VSLog && VSLog.warn('ar', err);
        if (xr && xr.session) xr.session.end().catch(function () {});
        else { xr = null; showToast('AR avanzata non disponibile (serve Play Services per AR)'); }
      });
    }

    active = {
      root: root,
      stop: function () {
        try { cancelAnimationFrame(raf); } catch (e) {}
        try { pageTracker.reset(); } catch (e) {}
        try { if (popLayer) popLayer.destroy(); } catch (e) {}
        try { if (mindSession) mindSession.stop(); } catch (e) {}
        mindSession = null; mindMode = false;
        try { if (xr && xr.session) xr.session.end().catch(function () {}); } catch (e) {}
        try { window.removeEventListener('deviceorientation', onOrient); } catch (e) {}
        try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        try {
          if (window.AlgorKids && AlgorKids.hush) AlgorKids.hush();
          else if (speechSynthesis) speechSynthesis.cancel();
        } catch (e) {}
        try { root.remove(); } catch (e) {}
        active = null;
      }
    };

    placeChips(false);
    setTimeout(loadPopFigures, 500);   // 1.0.53

    // foto pop-up (WebXR)
    var pics = [];
    var picBox = document.createElement('div');
    picBox.className = 'vs-ar-pics';
    root.insertBefore(picBox, stage);
    function addPic(src, title) {
      if (!src || pics.length >= 3 || !root.isConnected || pics.some(function (p) { return p.dataset.src === src; })) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vs-ar-pic';
      b.dataset.src = src;
      b.style.display = 'none';
      b.setAttribute('aria-label', 'Ingrandisci: ' + (title || 'foto'));
      var img = document.createElement('img');
      img.alt = title || '';
      img.onerror = function () { b.remove(); pics = pics.filter(function (p) { return p !== b; }); };
      img.src = src;
      b.appendChild(img);
      b.addEventListener('click', function () {
        var big = b.classList.contains('big');
        pics.forEach(function (p) { p.classList.remove('big'); });
        if (!big) b.classList.add('big');
      });
      picBox.appendChild(b);
      pics.push(b);
    }
    Promise.resolve(window.VSPageFigs && VSPageFigs._get && VSPageFigs._get('figs', lesson.id)).catch(function () {}).then(function (figs) {
      (figs || []).forEach(function (x) { addPic(typeof x === 'string' ? x : x && x.src, 'Figura del libro'); });
      return window.AlgorImages && AlgorImages.forPrint && AlgorImages.forPrint(lesson);
    }).then(function (r) {
      if (r) [r.topic].concat(r.sec || []).forEach(function (v) { if (v) addPic(v.src, v.title); });
    }).catch(function (e) { window.VSLog && VSLog.warn('ar', e); });

    return navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    }).then(function (s) {
      if (!root.isConnected) { s.getTracks().forEach(function (t) { t.stop(); }); return false; }
      stream = s;
      video.srcObject = s;
      return video.play().catch(function () {});
    }).then(function (live) {
      if (live === false || !root.isConnected) return false;
      // avvia sempre il loop di rendering
      raf = requestAnimationFrame(tick);
      if (!reduced && window.DeviceOrientationEvent) {
        var needPerm = typeof DeviceOrientationEvent.requestPermission === 'function';
        var startOrient = function () {
          window.addEventListener('deviceorientation', onOrient, { passive: true });
        };
        if (needPerm) {
          DeviceOrientationEvent.requestPermission().then(function (state) {
            if (state === 'granted') startOrient();
          }).catch(function () {});
        } else {
          startOrient();
        }
      }

      // MindAR image tracking (foto pagina della lezione) — async, non blocca l'UI
      startMindARFromLesson().then(function (ok) {
        if (!ok) {
          // resta sul fallback CV page tracker
          useCvFallback = true;
          mindMode = false;
        }
      });

      if (supportsWebXrAr()) {
        navigator.xr.isSessionSupported('immersive-ar').then(function (ok) {
          if (ok) {
            badge.textContent = 'AR+';
            var go = root.querySelector('[data-ar="shuffle"]');
            if (go) {
              go.setAttribute('data-ar', 'xr');
              go.textContent = 'Esci dal libro';
            }
          }
        }).catch(function () {});
      }

      // hide scan frame after a moment
      setTimeout(function () {
        if (scanFrame) scanFrame.style.transition = 'opacity .8s';
        if (scanFrame) scanFrame.style.opacity = '0.2';
      }, 3200);

      showToast((lesson.topic ? '«' + lesson.topic + '» · ' : '') + concepts.length + ' concetti olografici');
      if (opts.speakIntro !== false) {
        speak('Inquadra il libro. Tocca un concetto per ascoltarlo. Puoi anche fare il quiz.');
      }
      return true;
    }).catch(function (err) {
      window.VSLog && VSLog.warn('ar', err);
      if (!root.isConnected) return false;
      close();
      try { if (window.VSApp && VSApp.toast) VSApp.toast('Non riesco ad aprire la fotocamera'); } catch (e) {}
      return false;
    });
  }

  function close() {
    if (active) active.stop();
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) close(); });

  window.VSARConcepts = {
    open: open,
    close: close,
    conceptsFromLesson: conceptsFromLesson,
    isOpen: function () { return !!active; }
  };
})();
