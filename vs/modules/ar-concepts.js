/* Vortex Study 1.0.13 — AR leggera: concetti che galleggiano sulla pagina inquadrata.
   Usa la fotocamera posteriore + overlay HTML. Se il browser espone WebXR immersive-ar
   si prova un ancoraggio più stabile; altrimenti parallasse con deviceorientation. */
(function () {
  'use strict';

  var css = [
    '.vs-ar{position:fixed;inset:0;z-index:120000;background:#000;color:#fff;display:flex;flex-direction:column;',
    'font-family:system-ui,sans-serif;touch-action:none;user-select:none}',
    '.vs-ar video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.vs-ar-stage{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '.vs-ar-chip{position:absolute;pointer-events:auto;min-height:44px;max-width:min(240px,46vw);padding:10px 14px;',
    'border-radius:18px;border:2px solid rgba(255,255,255,.55);background:rgba(15,23,42,.72);',
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#f8fafc;font:700 14px/1.25 system-ui;',
    'box-shadow:0 10px 28px rgba(0,0,0,.4),0 0 0 1px rgba(94,234,212,.25);cursor:pointer;',
    'transform:translate(-50%,-50%);transition:transform .2s,box-shadow .2s,background .2s}',
    '.vs-ar-chip small{display:block;font:500 12px/1.3 system-ui;color:#cbd5e1;margin-top:4px;opacity:.95}',
    '.vs-ar-chip.on{background:rgba(45,212,191,.92);color:#0f172a;border-color:#fff;box-shadow:0 12px 32px rgba(45,212,191,.45)}',
    '.vs-ar-chip.on small{color:#134e4a}',
    '.vs-ar-bar{position:relative;z-index:2;margin-top:auto;display:flex;gap:10px;align-items:center;',
    'padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,rgba(0,0,0,.75))}',
    '.vs-ar-bar button{min-height:48px;border:0;border-radius:14px;padding:0 16px;font:700 15px system-ui;cursor:pointer}',
    '.vs-ar-bar .x{background:rgba(255,255,255,.12);color:#fff}',
    '.vs-ar-bar .go{background:linear-gradient(135deg,#2dd4bf,#5eead4);color:#0f172a;flex:1}',
    '.vs-ar-hint{position:absolute;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translateX(-50%);',
    'z-index:2;max-width:min(360px,92vw);text-align:center;padding:8px 14px;border-radius:999px;',
    'background:rgba(15,23,42,.7);font:600 13px/1.3 system-ui;pointer-events:none}',
    '.vs-ar-badge{position:absolute;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:2;',
    'padding:6px 10px;border-radius:999px;background:rgba(15,23,42,.7);font:700 11px system-ui;letter-spacing:.04em}',
    '.vs-ar-toast{position:absolute;left:50%;bottom:calc(88px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);',
    'z-index:3;max-width:min(340px,92vw);padding:12px 16px;border-radius:16px;background:rgba(15,23,42,.92);',
    'border:1px solid rgba(94,234,212,.35);font:600 14px/1.4 system-ui;text-align:center;opacity:0;transition:opacity .25s}',
    '.vs-ar-toast.show{opacity:1}'
  ].join('');

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var active = null;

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
      if (s && s.title) add(s.title, (s.content || '').slice(0, 160), 'section');
    });
    (L.remember || []).slice(0, 4).forEach(function (r) {
      add(typeof r === 'string' ? r : (r && r.text) || '', '', 'remember');
    });
    return out.slice(0, 10);
  }

  function speak(text) {
    try {
      if (window.AlgorKids && typeof window.AlgorKids.say === 'function' && document.body.classList.contains('kids-on')) {
        window.AlgorKids.say(text);
        return;
      }
    } catch (e) { window.VSLog && VSLog.warn('ar', e); }
    if (!('speechSynthesis' in window) || !text) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'it-IT';
      u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) { window.VSLog && VSLog.warn('ar', e); }
  }

  function layoutPositions(n) {
    // Distribuzione stabile a “nuvoletta” sulla pagina (percentuali)
    var presets = [
      [22, 28], [78, 26], [50, 42], [28, 58], [72, 60],
      [18, 78], [82, 80], [50, 22], [40, 70], [60, 34]
    ];
    var pts = [];
    for (var i = 0; i < n; i++) pts.push(presets[i % presets.length]);
    return pts;
  }

  function supportsWebXrAr() {
    return !!(navigator.xr && navigator.xr.isSessionSupported);
  }

  function open(lesson, opts) {
    opts = opts || {};
    close();
    var concepts = conceptsFromLesson(lesson);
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
      '<div class="vs-ar-hint">Inquadra il libro: i concetti galleggiano sulla pagina</div>' +
      '<div class="vs-ar-badge">AR</div>' +
      '<video playsinline autoplay muted></video>' +
      '<div class="vs-ar-stage"></div>' +
      '<div class="vs-ar-toast" aria-live="polite"></div>' +
      '<div class="vs-ar-bar">' +
      '<button type="button" class="x" data-ar="close">Chiudi</button>' +
      '<button type="button" class="go" data-ar="shuffle">Rimescola</button>' +
      '</div>';
    document.body.appendChild(root);

    var video = root.querySelector('video');
    var stage = root.querySelector('.vs-ar-stage');
    var toast = root.querySelector('.vs-ar-toast');
    var badge = root.querySelector('.vs-ar-badge');
    var stream = null;
    var chips = [];
    var orient = { beta: 0, gamma: 0 };
    var base = layoutPositions(concepts.length);
    var mode = 'camera';
    var toastTimer = 0;
    var raf = 0;
    var reduced = calm();

    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3200);
    }

    function placeChips(jitter) {
      stage.innerHTML = '';
      chips = concepts.map(function (c, i) {
        var el = document.createElement('button');
        el.type = 'button';
        el.className = 'vs-ar-chip';
        el.setAttribute('aria-label', c.term);
        var def = c.def ? '<small>' + escapeHtml(c.def.length > 90 ? c.def.slice(0, 87) + '…' : c.def) + '</small>' : '';
        el.innerHTML = escapeHtml(c.term) + def;
        var p = base[i];
        var jx = jitter ? (Math.random() * 8 - 4) : 0;
        var jy = jitter ? (Math.random() * 8 - 4) : 0;
        el.dataset.x = String(Math.max(12, Math.min(88, p[0] + jx)));
        el.dataset.y = String(Math.max(16, Math.min(82, p[1] + jy)));
        el.style.left = el.dataset.x + '%';
        el.style.top = el.dataset.y + '%';
        el.addEventListener('click', function () {
          chips.forEach(function (x) { x.classList.remove('on'); });
          el.classList.add('on');
          var line = c.def ? (c.term + '. ' + c.def) : c.term;
          showToast(line);
          speak(line);
        });
        stage.appendChild(el);
        return el;
      });
    }

    function applyParallax() {
      if (reduced || mode !== 'camera') return;
      var dx = (orient.gamma || 0) * 0.35; // left-right
      var dy = ((orient.beta || 0) - 45) * 0.25; // tilt
      dx = Math.max(-14, Math.min(14, dx));
      dy = Math.max(-12, Math.min(12, dy));
      chips.forEach(function (el, i) {
        var depth = 0.6 + (i % 3) * 0.25;
        var x = parseFloat(el.dataset.x) + dx * depth * 0.15;
        var y = parseFloat(el.dataset.y) + dy * depth * 0.15;
        el.style.left = x + '%';
        el.style.top = y + '%';
        if (!reduced) {
          el.style.transform = 'translate(-50%,-50%) translate3d(' + (dx * depth) + 'px,' + (dy * depth) + 'px,0)';
        }
      });
    }

    function onOrient(e) {
      if (e.beta != null) orient.beta = e.beta;
      if (e.gamma != null) orient.gamma = e.gamma;
    }

    function tick() {
      applyParallax();
      raf = requestAnimationFrame(tick);
    }

    function onClick(ev) {
      var t = ev.target.closest('[data-ar]');
      if (!t) return;
      var a = t.getAttribute('data-ar');
      if (a === 'close') close();
      if (a === 'shuffle') {
        base = layoutPositions(concepts.length).map(function (p) {
          return [p[0] + Math.random() * 10 - 5, p[1] + Math.random() * 10 - 5];
        });
        placeChips(true);
        showToast('Concetti rimescolati');
      }
    }

    root.addEventListener('click', onClick);

    active = {
      root: root,
      stop: function () {
        try { cancelAnimationFrame(raf); } catch (e) {}
        try { window.removeEventListener('deviceorientation', onOrient); } catch (e) {}
        try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        try { if (window.AlgorKids && AlgorKids.hush) AlgorKids.hush(); else if (speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
        try { root.remove(); } catch (e) {}
        active = null;
      }
    };

    placeChips(false);

    return navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    }).then(function (s) {
      stream = s;
      video.srcObject = s;
      return video.play().catch(function () {});
    }).then(function () {
      // Parallasse leggera
      if (!reduced && window.DeviceOrientationEvent) {
        var needPerm = typeof DeviceOrientationEvent.requestPermission === 'function';
        var startOrient = function () {
          window.addEventListener('deviceorientation', onOrient, { passive: true });
          raf = requestAnimationFrame(tick);
        };
        if (needPerm) {
          DeviceOrientationEvent.requestPermission().then(function (state) {
            if (state === 'granted') startOrient();
          }).catch(function () {});
        } else {
          startOrient();
        }
      }

      // WebXR AR opzionale (pochi browser): se disponibile, segnala in badge
      if (supportsWebXrAr()) {
        navigator.xr.isSessionSupported('immersive-ar').then(function (ok) {
          if (ok) {
            mode = 'webxr-ready';
            badge.textContent = 'AR+';
            badge.title = 'Questo browser supporta WebXR AR';
          }
        }).catch(function () {});
      }

      showToast((lesson.topic ? '«' + lesson.topic + '» · ' : '') + concepts.length + ' concetti');
      if (opts.speakIntro !== false) {
        speak('Inquadra il libro. Tocca un concetto per ascoltarlo.');
      }
      return true;
    }).catch(function (err) {
      window.VSLog && VSLog.warn('ar', err);
      close();
      try { if (window.VSApp && VSApp.toast) VSApp.toast('Non riesco ad aprire la fotocamera'); } catch (e) {}
      return false;
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function close() {
    if (active) active.stop();
  }

  window.VSARConcepts = {
    open: open,
    close: close,
    conceptsFromLesson: conceptsFromLesson,
    isOpen: function () { return !!active; }
  };
})();
