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

  /* ---------- Adattivo: livello in base alle risposte, con AI se disponibile ---------- */
  var GOAL = 4;
  function memo(id) { try { return JSON.parse(localStorage.getItem('vs_adapt_v1') || '{}')[id] || { level: 1, errors: [] }; } catch (e) { return { level: 1, errors: [] }; } }
  function remember() {
    try { var all = JSON.parse(localStorage.getItem('vs_adapt_v1') || '{}'); all[st.id] = { level: st.level, errors: st.errors.slice(-3) }; localStorage.setItem('vs_adapt_v1', JSON.stringify(all)); } catch (e) { /* ok */ }
  }
  function hasAI() { try { return !!(window.AlgorAI && window.AlgorAI.effectiveKey()); } catch (e) { return false; } }
  function askAI(prompt) {
    var timer;
    var late = new Promise(function (_, rej) { timer = setTimeout(function () { rej(new Error('timeout')); }, 9000); });
    return Promise.race([window.AlgorAI.generate({ prompt: prompt, images: [], json: true, temperature: 0.7 }), late])
      .then(function (t) { clearTimeout(timer); t = String(t); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); });
  }
  var RULES = { 1: 'senza parentesi', 2: 'con parentesi tonde', 3: 'con parentesi quadre o graffe' };
  // L'AI propone solo il testo: il risultato lo calcola sempre l'app, e ciò che non torna si scarta
  function accept(q, lv) {
    q = String(q || '').trim();
    if (q.length > 60 || !/^[\d\s+−×÷()\[\]{}²³√]+$/.test(q) || st.seen[q]) return null;
    if ((lv === 1 && /[(\[{]/.test(q)) || (lv === 2 && (q.indexOf('(') < 0 || /[\[{]/.test(q))) || (lv === 3 && !/[\[{]/.test(q))) return null;
    try { var v = solve(q); return v <= 500 ? { q: q, ans: v, ask: '=', lv: lv, ai: true } : null; } catch (e) { return null; }
  }
  function local(lv) {
    for (var n = 0; n < 200; n++) {
      try { var e = make(st.kind, lv); if (!st.seen[e.q]) { e.lv = lv; return e; } } catch (x) { /* numeri non adatti */ }
    }
    var f = build(st.kind)[(lv - 1) * 2]; return f;
  }
  function read(k) { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } }
  // prende dalla riserva il primo esercizio ancora valido e non già visto
  function fromStock(key, lv) {
    var all = read('vs_stock_v1'), list = all[key] || [], e = null;
    while (list.length && !e) e = accept(list.shift(), lv);
    all[key] = list; write('vs_stock_v1', all);
    return e;
  }
  function nextExercise() {
    var lv = st.level, arith = st.kind === 'expr' || st.kind === 'pow' || st.kind === 'root';
    if (!arith) return Promise.resolve(local(lv));
    var key = st.id + ':' + lv, ready = fromStock(key, lv);
    if (ready) return Promise.resolve(ready);
    if (!hasAI()) return Promise.resolve(local(lv));
    var what = st.kind === 'pow' ? 'con potenze ² o ³' : st.kind === 'root' ? 'con radici quadrate esatte' : RULES[lv];
    return askAI('Crea 5 esercizi di aritmetica diversi per la scuola, argomento "' + st.topic + '", difficoltà ' + lv + ' su 3, ' + what + '. Solo numeri naturali, ogni passaggio deve dare un numero intero e non negativo.' +
      (st.errors.length ? ' Lo studente ha sbagliato: ' + st.errors.join(' ; ') + '. Allena la stessa difficoltà con numeri diversi.' : '') +
      ' Usa solo cifre e + − × ÷ ( ) [ ] { } ² ³ √. Rispondi solo in JSON: {"esercizi":["..."]}')
      .then(function (j) {
        var all = read('vs_stock_v1'); all[key] = (j.esercizi || []).slice(0, 5); write('vs_stock_v1', all);
        return fromStock(key, lv) || local(lv);
      }, function () { return local(lv); });
  }

  /* Suggerimenti senza AI: si rifà l'errore tipico e si controlla se dà la risposta dello studente */
  function leftToRight(q) {
    var t = window.AMEngine.tokenize(q, false), i = 0;
    function atom() {
      var k = t[i++], v;
      if (k.k === 'n') v = k.v;
      else if (k.k === '(') { v = run(); i++; }
      else if (k.k === 'sqrt') v = Math.sqrt(atom());
      else throw new Error('no');
      while (t[i] && t[i].k === '^') { i++; v = Math.pow(v, atom()); }
      return v;
    }
    function run() {
      var v = atom();
      while (t[i] && '+-*/'.indexOf(t[i].k) >= 0) { var op = t[i++].k, b = atom(); v = op === '+' ? v + b : op === '-' ? v - b : op === '*' ? v * b : v / b; }
      return v;
    }
    return run();
  }
  function ruleHint(q, v) {
    function same(f) { try { return Math.abs(f() - v) < 1e-9; } catch (e) { return false; } }
    if (same(function () { return leftToRight(q); })) return 'Hai calcolato in ordine da sinistra a destra. Moltiplicazioni e divisioni si fanno prima di addizioni e sottrazioni.';
    if (/[(\[{]/.test(q) && same(function () { return solve(q.replace(/[()\[\]{}]/g, '')); })) return 'Sembra che tu abbia saltato le parentesi. Prima le tonde, poi le quadre, poi le graffe.';
    if (/[²³]/.test(q) && same(function () { return solve(q.replace(/(\d+)²/g, '($1×2)').replace(/(\d+)³/g, '($1×3)')); })) return 'Una potenza non è una moltiplicazione per l’esponente: 5² vuol dire 5 × 5.';
    if (/√/.test(q) && same(function () { return solve(q.replace(/√(\d+)/g, function (_, n) { return n / 2; })); })) return 'La radice quadrata non è la metà: √36 fa 6, perché 6 × 6 = 36.';
    return '';
  }
  function showHint(box, label, text) { box.innerHTML = '<div class="av-box warn"></div>'; box.firstChild.textContent = label + text; }

  function modal() {
    if (el) return el;
    el = document.createElement('div');
    el.className = 'modal-backdrop av-modal'; el.id = 'modal-exercises';
    el.innerHTML = '<div class="modal-card av-card" role="dialog" aria-modal="true" aria-labelledby="lx-t"><div class="av-hero"><button class="av-x" data-x aria-label="Chiudi">✕</button><h2 id="lx-t">✏️ Esercizi</h2><p id="lx-sub"></p></div><div class="av-body" id="lx-body"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (ev) {
      if (ev.target === el || ev.target.closest('[data-x]')) return el.classList.remove('open');
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.chk != null) check();
      else if (b.dataset.lab != null) lab();
      else if (b.dataset.next != null) load();
    });
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.dataset.in != null) check(); });
    return el;
  }
  function load() {
    var s = st; s.cur = null; s.loading = true; paint();
    nextExercise().then(function (e) { s.seen[e.q] = 1; s.cur = e; s.loading = false; if (s === st) paint(); });
  }
  function paint() {
    $('lx-sub').textContent = st.topic;
    var head = '<p class="av-note">Giuste: ' + st.right + (done(st.id) ? '' : ' di ' + GOAL) + '. Livello ' + st.level + ' di 3.</p>';
    if (st.loading) { $('lx-body').innerHTML = head + '<p class="av-note" role="status">Preparo il prossimo esercizio…</p><div class="ml-skel"></div><div class="ml-skel"></div>'; return; }
    var e = st.cur;
    $('lx-body').innerHTML = head + '<div class="av-box tint lx-ex"><div class="av-h">' + (e.ai ? 'Esercizio creato dall’AI' : 'Esercizio') + '</div><div class="lx-q">' + e.q + '</div>' +
      '<label class="lx-ans"><span>' + e.ask + '</span><input class="av-input" data-in inputmode="decimal" autocomplete="off" aria-label="Il tuo risultato"></label>' +
      '<div class="av-row"><button class="av-btn" data-chk>Controlla</button><button class="av-btn ghost" data-lab>🧮 Laboratorio</button></div><div class="ml-fb" data-fb role="status"></div><div data-hint aria-live="polite"></div></div>' +
      '<button class="av-btn soft" data-next>' + (e.solved ? 'Prossimo esercizio ▸' : 'Cambia esercizio') + '</button>';
  }
  function check() {
    var s = st, e = s.cur; if (!e || e.solved) return;
    var inp = el.querySelector('[data-in]'), fb = el.querySelector('[data-fb]'), raw = inp.value.trim(), v = Number(raw.replace(',', '.'));
    if (!raw) { fb.className = 'ml-fb no'; fb.textContent = 'Scrivi il risultato.'; return; }
    if (v === e.ans) {
      e.solved = true; s.right++; inp.disabled = true;
      // due giuste di fila al primo colpo: si sale
      if (!e.missed && ++s.streak >= 2 && s.level < 3) { s.level++; s.streak = 0; }
      if (!e.missed) s.errors.shift();
      fb.className = 'ml-fb ok'; fb.textContent = '✔ Giusto! Il risultato è ' + e.ans + '.';
      el.querySelector('[data-hint]').innerHTML = '';
      el.querySelector('[data-next]').textContent = 'Prossimo esercizio ▸';
      try { window.AlgorHub.addXp(2, 'esercizi'); } catch (x) { /* ok */ }
      remember();
      if (!done(s.id) && s.right >= GOAL) pass(s.id);
      return;
    }
    fb.className = 'ml-fb no'; fb.textContent = 'Non ancora. Riprova, oppure fatti guidare nel Laboratorio.';
    s.streak = 0;
    if (e.missed) return;
    e.missed = true; s.errors.push(e.q + ' (risposta data: ' + raw.slice(0, 12) + ', corretta: ' + e.ans + ')');
    // il secondo esercizio sbagliato di fila abbassa il livello
    if (++s.wrong >= 2 && s.level > 1) { s.level--; s.wrong = 0; }
    remember();
    var hint = el.querySelector('[data-hint]');
    var rule = e.ask === '=' && ruleHint(e.q, v);
    if (rule) return showHint(hint, 'Suggerimento: ', rule);
    var hk = e.q + '|' + raw.slice(0, 12), saved = read('vs_hint_v1')[hk];
    if (saved) return showHint(hint, 'Suggerimento AI: ', saved);
    if (!hasAI()) return;
    hint.innerHTML = '<div class="ml-skel"></div>';
    askAI('Uno studente ha svolto "' + e.q + '" e ha risposto ' + raw.slice(0, 12) + ' invece di ' + e.ans + '. In una frase semplice, in italiano, digli quale regola ricontrollare. NON scrivere il risultato. Rispondi solo in JSON: {"aiuto":"..."}')
      .then(function (j) {
        var t = String(j.aiuto || '');
        if (s.cur !== e || e.solved || !t || new RegExp('(^|\\D)' + e.ans + '(\\D|$)').test(t)) { if (s.cur === e) hint.innerHTML = ''; return; }
        var all = read('vs_hint_v1'), keys = Object.keys(all); if (keys.length >= 50) delete all[keys[0]];
        all[hk] = t.slice(0, 240); write('vs_hint_v1', all);
        showHint(hint, 'Suggerimento AI: ', all[hk]);
      }, function () { hint.innerHTML = ''; });
  }
  function lab() {
    el.classList.remove('open');
    window.VSLabLoader.openMath(st.cur.q).then(function () {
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
      var fresh = !st || st.id !== L.id;
      if (fresh) { var mm = memo(L.id); st = { id: L.id, kind: kind, topic: L.topic || 'Matematica', level: mm.level, errors: mm.errors, right: 0, streak: 0, wrong: 0, seen: {} }; }
      var m = modal(); document.body.appendChild(m); m.classList.add('open');
      if (fresh) load(); else paint();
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
  // A fine tappa (studio, esercizi, lavoro a mano, verifica): un solo pulsante porta alla successiva
  var STEP = { tutor: 'study', cards: 'review', mkcards: 'review', drill: 'drill', hand: 'fix', quiz: 'check', map: 'map' };
  function offer(id) {
    setTimeout(function () {
      var old = $('lx-float'); if (old) old.remove();
      var L = lessonOf(id), n = null; try { n = window.VSCore.next(id); } catch (e) { /* ok */ }
      if (!L || !n || !STEP[n.act]) return;
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'lx-float'; b.className = 'av-btn'; b.textContent = 'Continua: ' + n.label + ' ▸';
      b.onclick = function () {
        b.remove();
        document.querySelectorAll('.modal-backdrop.open').forEach(function (m) { m.classList.remove('open'); });
        if (n.act === 'drill') return open(L);
        if (n.act === 'mkcards') { try { window.AlgorHub.cardsFromLesson(L); } catch (e) { /* nessuna carta */ } }
        window.VSShell.runStep(id, STEP[n.act]);
      };
      document.body.appendChild(b);
      setTimeout(function () { b.remove(); }, 30000);
    }, 400);
  }
  window.addEventListener('am:quiz', function (ev) { var d = ev.detail || {}; if (d.done && d.lessonId) offer(d.lessonId); });
  window.addEventListener('vs:step-done', function (ev) { var d = ev.detail || {}; if (d.id) offer(d.id); });
  window.VSExercises = { open: open, kindOf: kindOf, done: done, build: build };
})();
