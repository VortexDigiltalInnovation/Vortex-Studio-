/* Vortex Study — AR Concetti (v2 wow)
   Fotocamera + overlay olografico. WebXR se disponibile; altrimenti parallasse + animazioni.
   Quiz "Trova il concetto", connessioni, snapshot, panel definizioni. */
(function () {
  'use strict';

  var css = [
    '.vs-ar{position:fixed;inset:0;z-index:120000;background:#000;color:#fff;display:flex;flex-direction:column;',
    'font-family:Inter,system-ui,sans-serif;touch-action:none;user-select:none;overflow:hidden}',
    '.vs-ar video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.vs-ar-veil{position:absolute;inset:0;pointer-events:none;background:',
    'radial-gradient(ellipse 80% 50% at 50% 0%,rgba(45,212,191,.12),transparent 55%),',
    'linear-gradient(180deg,rgba(0,0,0,.35) 0%,transparent 18%,transparent 72%,rgba(0,0,0,.55) 100%)}',
    '.vs-ar-scan{position:absolute;left:50%;top:42%;width:min(78vw,320px);height:min(42vh,240px);',
    'transform:translate(-50%,-50%);border-radius:18px;pointer-events:none;opacity:.85;',
    'box-shadow:0 0 0 2px rgba(94,234,212,.35),0 0 40px rgba(45,212,191,.15);',
    'animation:vsArPulse 2.4s ease-in-out infinite}',
    '.vs-ar-scan::before,.vs-ar-scan::after{content:"";position:absolute;width:22px;height:22px;border-color:#5eead4;border-style:solid}',
    '.vs-ar-scan::before{left:-2px;top:-2px;border-width:3px 0 0 3px;border-radius:6px 0 0 0}',
    '.vs-ar-scan::after{right:-2px;bottom:-2px;border-width:0 3px 3px 0;border-radius:0 0 6px 0}',
    '.vs-ar-scan i{position:absolute;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#5eead4,transparent);',
    'animation:vsArSweep 2.2s linear infinite;box-shadow:0 0 12px #5eead4}',
    '@keyframes vsArSweep{0%{top:8%}100%{top:92%}}',
    '@keyframes vsArPulse{0%,100%{opacity:.55}50%{opacity:1}}',
    '@keyframes vsArFloat{0%,100%{transform:translate(-50%,-50%) translateY(0)}50%{transform:translate(-50%,-50%) translateY(-6px)}}',
    '@keyframes vsArIn{from{opacity:0;transform:translate(-50%,-50%) scale(.4)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}',
    '@keyframes vsArGlow{0%,100%{box-shadow:0 0 0 1px rgba(94,234,212,.3),0 8px 28px rgba(0,0,0,.45)}50%{box-shadow:0 0 0 2px rgba(94,234,212,.7),0 0 24px rgba(45,212,191,.45),0 8px 28px rgba(0,0,0,.45)}}',
    '.vs-ar-stage{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '.vs-ar-links{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
    '.vs-ar-links line{stroke:rgba(94,234,212,.35);stroke-width:1.5;stroke-dasharray:4 6;animation:vsArDash 1.2s linear infinite}',
    '@keyframes vsArDash{to{stroke-dashoffset:-20}}',
    '.vs-ar-chip{position:absolute;pointer-events:auto;min-height:48px;max-width:min(260px,52vw);padding:10px 14px 10px 12px;',
    'border-radius:20px;border:1.5px solid rgba(255,255,255,.45);',
    'background:linear-gradient(145deg,rgba(15,23,42,.78),rgba(15,23,42,.55));',
    'backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);',
    'color:#f8fafc;font:700 14px/1.25 Inter,system-ui;text-align:left;',
    'box-shadow:0 0 0 1px rgba(94,234,212,.2),0 10px 28px rgba(0,0,0,.4);cursor:pointer;',
    'transform:translate(-50%,-50%);animation:vsArIn .55s cubic-bezier(.2,1.1,.3,1) both, vsArFloat 3.6s ease-in-out infinite;',
    'transition:background .2s,border-color .2s,box-shadow .2s}',
    '.vs-ar-chip .vs-ar-ico{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:10px;',
    'background:rgba(45,212,191,.2);font-size:15px;margin-right:8px;vertical-align:middle}',
    '.vs-ar-chip .vs-ar-label{display:inline-block;vertical-align:middle;max-width:calc(100% - 40px)}',
    '.vs-ar-chip small{display:block;font:500 11px/1.3 Inter,system-ui;color:#94a3b8;margin-top:3px;opacity:.95}',
    '.vs-ar-chip.on{background:linear-gradient(145deg,rgba(45,212,191,.95),rgba(94,234,212,.88));color:#0f172a;',
    'border-color:#fff;animation:vsArIn .4s both, vsArGlow 1.6s ease-in-out infinite}',
    '.vs-ar-chip.on small{color:#134e4a}',
    '.vs-ar-chip.quiz-target{animation:vsArIn .4s both, vsArGlow .9s ease-in-out infinite}',
    '.vs-ar-chip.quiz-wrong{background:rgba(239,68,68,.75)!important;border-color:#fecaca!important}',
    '.vs-ar-chip.found{opacity:.55;filter:saturate(.6)}',
    '.vs-ar-chip.found::after{content:"✓";position:absolute;right:-6px;top:-6px;width:22px;height:22px;border-radius:50%;',
    'background:#2dd4bf;color:#0f172a;font:800 12px/22px system-ui;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
    '.vs-ar-bar{position:relative;z-index:2;margin-top:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap;',
    'padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,rgba(0,0,0,.82))}',
    '.vs-ar-bar button{min-height:48px;border:0;border-radius:14px;padding:0 14px;font:700 14px Inter,system-ui;cursor:pointer}',
    '.vs-ar-bar .x{background:rgba(255,255,255,.12);color:#fff}',
    '.vs-ar-bar .go{background:linear-gradient(135deg,#2dd4bf,#5eead4);color:#0f172a;flex:1;min-width:120px}',
    '.vs-ar-bar .sec{background:rgba(255,255,255,.1);color:#e2e8f0;border:1px solid rgba(255,255,255,.15)}',
    '.vs-ar-bar button:disabled{opacity:.45}',
    '.vs-ar-hint{position:absolute;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translateX(-50%);',
    'z-index:2;max-width:min(380px,92vw);text-align:center;padding:8px 16px;border-radius:999px;',
    'background:rgba(15,23,42,.72);backdrop-filter:blur(8px);font:600 13px/1.35 Inter,system-ui;pointer-events:none;',
    'border:1px solid rgba(94,234,212,.2)}',
    '.vs-ar-badge{position:absolute;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:2;',
    'padding:6px 12px;border-radius:999px;background:linear-gradient(135deg,rgba(45,212,191,.9),rgba(56,189,248,.85));',
    'color:#0f172a;font:800 11px Inter,system-ui;letter-spacing:.06em;box-shadow:0 4px 14px rgba(45,212,191,.35)}',
    '.vs-ar-prog{position:absolute;left:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:2;',
    'padding:6px 12px;border-radius:999px;background:rgba(15,23,42,.72);font:700 12px Inter,system-ui;',
    'border:1px solid rgba(255,255,255,.12)}',
    '.vs-ar-toast{position:absolute;left:50%;bottom:calc(100px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);',
    'z-index:3;max-width:min(360px,92vw);padding:14px 18px;border-radius:18px;background:rgba(15,23,42,.94);',
    'border:1px solid rgba(94,234,212,.4);font:600 14px/1.45 Inter,system-ui;text-align:center;opacity:0;',
    'transition:opacity .25s,transform .25s;pointer-events:none;box-shadow:0 12px 40px rgba(0,0,0,.45)}',
    '.vs-ar-toast.show{opacity:1;transform:translateX(-50%) translateY(-4px)}',
    '.vs-ar-panel{position:absolute;left:12px;right:12px;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:4;',
    'padding:16px 18px;border-radius:20px;background:linear-gradient(160deg,rgba(15,23,42,.96),rgba(30,41,59,.94));',
    'border:1px solid rgba(94,234,212,.35);box-shadow:0 20px 50px rgba(0,0,0,.5);',
    'transform:translateY(120%);opacity:0;transition:transform .35s cubic-bezier(.2,.9,.2,1),opacity .3s;pointer-events:none}',
    '.vs-ar-panel.open{transform:translateY(0);opacity:1;pointer-events:auto}',
    '.vs-ar-panel h3{margin:0 0 6px;font:800 1.05rem/1.25 Inter,system-ui;color:#5eead4}',
    '.vs-ar-panel p{margin:0;font:500 14px/1.5 Inter,system-ui;color:#e2e8f0}',
    '.vs-ar-panel .vs-ar-kind{display:inline-block;margin-bottom:8px;padding:3px 10px;border-radius:999px;',
    'background:rgba(45,212,191,.15);color:#99f6e4;font:700 11px Inter,system-ui;letter-spacing:.03em}',
    '.vs-ar.xr{background:transparent}.vs-ar.xr video,.vs-ar.xr .vs-ar-veil,.vs-ar.xr .vs-ar-scan{display:none}',
    '.vs-ar-pics{position:absolute;inset:0;overflow:hidden;pointer-events:none}',
    '.vs-ar-pic{position:absolute;pointer-events:auto;width:128px;height:96px;padding:4px;border:0;border-radius:12px;',
    'background:#fff;transform-origin:50% 100%;box-shadow:0 14px 28px rgba(0,0,0,.5)}',
    '.vs-ar-pic img{width:100%;height:100%;object-fit:contain;border-radius:8px}',
    '.vs-ar-pic.big{left:50%!important;top:42%!important;transform:translate(-50%,-50%)!important;width:92vw;height:58vh;z-index:5}',
    '.vs-ar svg.vs-ar-world{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
    '.vs-ar svg.vs-ar-world line{stroke:#5eead4;stroke-width:2}',
    '.vs-ar svg.vs-ar-world ellipse{fill:rgba(45,212,191,.35);stroke:#5eead4;stroke-width:2}',
    '.vs-ar-burst{position:absolute;pointer-events:none;width:12px;height:12px;border-radius:50%;',
    'background:#5eead4;box-shadow:0 0 12px #2dd4bf;animation:vsArBurst .7s ease-out forwards}',
    '@keyframes vsArBurst{to{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.2)}}',
    '@media (prefers-reduced-motion:reduce){',
    '.vs-ar-scan,.vs-ar-scan i,.vs-ar-chip,.vs-ar-links line{animation:none!important}}'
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

  function layoutPositions(n) {
    var presets = [
      [22, 28], [78, 26], [50, 48], [18, 62], [82, 60],
      [35, 78], [65, 22], [48, 68], [28, 44], [72, 42]
    ];
    var pts = [];
    for (var i = 0; i < n; i++) pts.push(presets[i % presets.length].slice());
    return pts;
  }

  function supportsWebXrAr() {
    return !!(navigator.xr && navigator.xr.isSessionSupported);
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
      '<div class="vs-ar-hint">Inquadra il libro — i concetti galleggiano sulla pagina</div>' +
      '<div class="vs-ar-prog" id="vs-ar-prog">0/' + concepts.length + '</div>' +
      '<div class="vs-ar-badge">AR</div>' +
      '<video playsinline autoplay muted></video>' +
      '<div class="vs-ar-veil"></div>' +
      '<div class="vs-ar-scan" aria-hidden="true"><i></i></div>' +
      '<svg class="vs-ar-links" aria-hidden="true"></svg>' +
      '<div class="vs-ar-stage"></div>' +
      '<div class="vs-ar-panel" id="vs-ar-panel"><span class="vs-ar-kind"></span><h3></h3><p></p></div>' +
      '<div class="vs-ar-toast" aria-live="polite"></div>' +
      '<div class="vs-ar-bar">' +
      '<button type="button" class="x" data-ar="close">Chiudi</button>' +
      '<button type="button" class="sec" data-ar="quiz">Quiz</button>' +
      '<button type="button" class="sec" data-ar="snap">Foto</button>' +
      '<button type="button" class="go" data-ar="shuffle">Rimescola</button>' +
      '</div>';
    document.body.appendChild(root);

    var video = root.querySelector('video');
    var stage = root.querySelector('.vs-ar-stage');
    var linksSvg = root.querySelector('.vs-ar-links');
    var toast = root.querySelector('.vs-ar-toast');
    var panel = root.querySelector('#vs-ar-panel');
    var prog = root.querySelector('#vs-ar-prog');
    var badge = root.querySelector('.vs-ar-badge');
    var scanFrame = root.querySelector('.vs-ar-scan');
    var stream = null;
    var chips = [];
    var orient = { beta: 0, gamma: 0 };
    var base = layoutPositions(concepts.length);
    var toastTimer = 0;
    var raf = 0;
    var reduced = calm();
    var found = {};
    var mode = 'explore'; // explore | quiz
    var quizTarget = null;
    var quizScore = 0;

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
          '<span class="vs-ar-label">' + short +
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
        // float animation handles translate(-50%,-50%); parallax adds 3d offset via filter/perspective proxy
        el.style.setProperty('--px', (dx * depth) + 'px');
        el.style.setProperty('--py', (dy * depth) + 'px');
      });
      drawLinks();
    }

    function onOrient(e) {
      if (e.beta != null) orient.beta = e.beta;
      if (e.gamma != null) orient.gamma = e.gamma;
    }

    function tick() {
      applyParallax();
      raf = requestAnimationFrame(tick);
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
        base = layoutPositions(concepts.length).map(function (p) {
          return [p[0] + Math.random() * 12 - 6, p[1] + Math.random() * 12 - 6];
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
        var hint = root.querySelector('.vs-ar-hint');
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
