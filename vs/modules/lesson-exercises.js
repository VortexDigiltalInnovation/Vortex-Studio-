/* Vortex Study — esercizi dopo la lezione di matematica, collegati al Laboratorio. */
(function () {
  'use strict';
  var st = null, el = null;
  var $ = function (id) { return document.getElementById(id); };
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };

  function kindOf(L) {
    if (!L) return null;
    var t = [L.topic, L.unit].join(' ').toLowerCase(), m = /matemat|aritmet|geometr|algebra/.test(String(L.subject || '').toLowerCase());
    if (/espression/.test(t)) return /letteral|algebric/.test(t) ? null : 'expr';
    if (!m) return null;
    if (/equazion/.test(t)) return /secondo grado|disequazion|sistem/.test(t) ? null : 'eq';
    if (/potenz/.test(t)) return 'pow';
    if (/radic/.test(t)) return 'root';
    if (/perimetr|\barea\b|\baree\b/.test(t)) return 'geo';
    if (/operazion|precedenz|parentesi/.test(t)) return 'expr';
    return null;
  }

  function value(n) {
    if (n.t === 'num') return n.v;
    if (n.t === 'par') return value(n.e);
    if (n.t === 'neg') return -value(n.e);
    if (n.t === 'fn') return Math.sqrt(value(n.e));
    var a = value(n.l), b = value(n.r), v = n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : Math.pow(a, b);
    if (!Number.isInteger(v) || v < 0) throw new Error('scarta'); // solo passaggi con numeri naturali
    return v;
  }
  function solve(text) { var E = window.AMEngine; return value(E.parse(E.tokenize(text, false))); }

  function make(kind, lv) {
    var a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 6), d = rnd(2, 9), x = rnd(2, 12);
    if (kind === 'eq') {
      var q = ['', 'x + ' + a + ' = ' + (x + a), a + 'x + ' + b + ' = ' + (a * x + b), (a + c) + 'x − ' + b + ' = ' + c + 'x + ' + (a * x - b)][lv];
      return { q: q, ans: x, ask: 'x =' };
    }
    if (kind === 'geo') {
      if (lv === 1) return { q: 'area di un rettangolo ' + a + ' cm per ' + b + ' cm', ans: a * b, ask: 'cm² =' };
      if (lv === 2) return { q: 'perimetro di un rettangolo ' + x + ' cm per ' + b + ' cm', ans: 2 * (x + b), ask: 'cm =' };
      return { q: 'area di un triangolo con base ' + 2 * a + ' cm e altezza ' + b + ' cm', ans: a * b, ask: 'cm² =' };
    }
    var t = {
      expr: [a + ' + ' + b + ' × ' + c, '(' + a + ' + ' + b + ') × ' + c + ' − ' + d, '{' + d + ' + [' + a * c + ' ÷ ' + a + ' + ' + b + '] × ' + c + '} − ' + a],
      pow: [a + '² + ' + b, c + '³ − ' + d, '(' + a + '² − ' + c + ') × ' + c + ' + ' + b + '²'],
      root: ['√' + a * a + ' + ' + b, '√' + a * a + ' × √' + b * b, '(√' + (a * a) + ' + ' + d + ') × ' + c]
    }[kind][lv - 1];
    return { q: t, ans: solve(t), ask: '=' };
  }
  function build(kind) {
    var out = [], seen = {}, i = 0, n = 0;
    while (i < 6 && n++ < 400) {
      try {
        var e = make(kind, 1 + Math.floor(i / 2));
        if (seen[e.q]) continue;
        seen[e.q] = 1; e.lv = 1 + Math.floor(i / 2); out.push(e); i++;
      } catch (err) { /* numeri non adatti: si rigenera */ }
    }
    return out;
  }

  function passed() { try { return JSON.parse(localStorage.getItem('vs_drill_v1') || '{}'); } catch (e) { return {}; } }
  function done(id) { return !!passed()[id]; }
  function pass(id) {
    var m = passed(); m[id] = Date.now();
    try { localStorage.setItem('vs_drill_v1', JSON.stringify(m)); } catch (e) { return; }
    ['step-done', 'lesson-changed'].forEach(function (n) { window.dispatchEvent(new CustomEvent('vs:' + n, { detail: { id: id, kind: 'drill', reason: 'drill' } })); });
    try { window.VSApp.toast('Esercizi superati!'); } catch (e) { /* ok */ }
  }

  function modal() {
    if (el) return el;
    el = document.createElement('div');
    el.className = 'modal-backdrop av-modal'; el.id = 'modal-exercises';
    el.innerHTML = '<div class="modal-card av-card" role="dialog" aria-modal="true" aria-labelledby="lx-t"><div class="av-hero"><button class="av-x" data-x aria-label="Chiudi">✕</button><h2 id="lx-t">✏️ Esercizi</h2><p id="lx-sub"></p></div><div class="av-body" id="lx-body"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (ev) {
      if (ev.target === el || ev.target.closest('[data-x]')) return el.classList.remove('open');
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.chk != null) check(+b.dataset.chk);
      else if (b.dataset.lab != null) lab(+b.dataset.lab);
      else if (b.dataset.more != null) { st.list = build(st.kind); paint(); $('lx-body').scrollTop = 0; }
    });
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.dataset.in != null) check(+ev.target.dataset.in); });
    return el;
  }
  function paint() {
    $('lx-sub').textContent = st.topic + ': dal più facile al più difficile.';
    $('lx-body').innerHTML = st.list.map(function (e, i) {
      return '<div class="av-box tint lx-ex"><div class="av-h">Esercizio ' + (i + 1) + ' · livello ' + e.lv + '</div><div class="lx-q">' + e.q + '</div>' +
        '<label class="lx-ans"><span>' + e.ask + '</span><input class="av-input" data-in="' + i + '" inputmode="decimal" autocomplete="off" aria-label="Risultato esercizio ' + (i + 1) + '"></label>' +
        '<div class="av-row"><button class="av-btn" data-chk="' + i + '">Controlla</button><button class="av-btn ghost" data-lab="' + i + '">🧮 Laboratorio</button></div><div class="ml-fb" data-fb="' + i + '" role="status"></div></div>';
    }).join('') + '<button class="av-btn soft" data-more>Altri esercizi</button>';
  }
  function check(i) {
    var e = st.list[i], inp = el.querySelector('[data-in="' + i + '"]'), fb = el.querySelector('[data-fb="' + i + '"]');
    var v = Number(inp.value.trim().replace(',', '.'));
    if (!inp.value.trim()) { fb.className = 'ml-fb no'; fb.textContent = 'Scrivi il risultato.'; return; }
    var ok = v === e.ans;
    fb.className = 'ml-fb ' + (ok ? 'ok' : 'no');
    fb.textContent = ok ? '✔ Giusto! Il risultato è ' + e.ans + '.' : 'Non ancora. Riprova, oppure fatti guidare nel Laboratorio.';
    if (ok && !e.done) { e.done = true; try { window.AlgorHub.addXp(2, 'esercizi'); } catch (x) { /* ok */ } }
    if (ok && !done(st.id) && st.list.filter(function (q) { return q.done; }).length >= 4) pass(st.id);
  }
  function lab(i) {
    el.classList.remove('open');
    window.VSLabLoader.openMath(st.list[i].q).then(function () {
      var body = document.querySelector('#modal-mathlab .av-body'); if (!body) return;
      var back = $('lx-back');
      if (!back) {
        back = document.createElement('button'); back.id = 'lx-back'; back.type = 'button'; back.className = 'av-btn soft'; back.textContent = '← Torna agli esercizi';
        back.onclick = function (ev) { ev.stopPropagation(); $('modal-mathlab').classList.remove('open'); back.remove(); el.classList.add('open'); };
        body.prepend(back);
      }
      body.scrollTop = 0;
    });
  }

  function lessonOf(id) { try { return window.VSCore.lesson(id); } catch (e) { return null; } }
  function open(L) {
    var kind = kindOf(L); if (!kind) return;
    window.VSLabLoader.ensureMath().then(function () {
      if (!st || st.id !== L.id) st = { id: L.id, kind: kind, topic: L.topic || 'Matematica', list: build(kind) };
      var m = modal(); document.body.appendChild(m); paint(); m.classList.add('open');
    }).catch(function () { try { window.VSApp.toast('Esercizi non disponibili: riprova.'); } catch (e) { /* ok */ } });
  }

  function button(L, id) {
    var b = document.createElement('button');
    b.type = 'button'; b.id = id; b.className = 'av-btn'; b.textContent = '✏️ Fai gli esercizi';
    b.onclick = function () { b.id === 'lx-float' && b.remove(); open(L); };
    return b;
  }
  // In fondo alla pagina della lezione
  window.addEventListener('am:lesson-open', function (ev) {
    var L = ev.detail, pane = $('pane-lesson');
    if (pane && kindOf(L) && !$('lx-inline')) pane.appendChild(button(L, 'lx-inline'));
  });
  // Appena finito di studiare (Tutor o percorso bambini)
  function offer(id) {
    var L = lessonOf(id); if (!kindOf(L)) return;
    var old = $('lx-float'); if (old) old.remove();
    var b = button(L, 'lx-float'); document.body.appendChild(b);
    setTimeout(function () { b.remove(); }, 20000);
  }
  window.addEventListener('am:quiz', function (ev) { var d = ev.detail || {}; if (d.done && d.lessonId) offer(d.lessonId); });
  window.addEventListener('vs:step-done', function (ev) { var d = ev.detail || {}; if (d.kind === 'study') offer(d.id); });
  window.VSExercises = { open: open, kindOf: kindOf, done: done, build: build };
})();
