/* Vortex Study v15 — Tutor di studio guidato.
   Questa parte: motore locale (funzioni pure, nessun accesso al DOM). Funziona senza AI e senza rete. */
(function () {
  'use strict';

  var STOP = { cosa: 1, come: 1, sono: 1, della: 1, delle: 1, degli: 1, dello: 1, dove: 1, quando: 1, perche: 1, perché: 1, quale: 1, quali: 1, questo: 1, questa: 1, nella: 1, nelle: 1, anche: 1, fare: 1, fanno: 1, essere: 1, molto: 1, tutto: 1 };

  function str(x) { return typeof x === 'string' ? x.trim() : ''; }
  function sentences(text) { return str(text).split(/(?<=[.!?])\s+/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function first(text) { var s = sentences(text); return s.length ? s[0] : ''; }

  function validQ(x) {
    if (!x || typeof x !== 'object') return null;
    var q = str(x.q || x.question);
    var o = x.options;
    if (!q || !Array.isArray(o) || o.length < 2 || o.length > 4) return null;
    for (var i = 0; i < o.length; i++) if (typeof o[i] !== 'string' || !o[i].trim()) return null;
    if (!Number.isInteger(x.answer) || x.answer < 0 || x.answer >= o.length) return null;
    return { q: q, options: o.map(function (s) { return s.trim(); }), answer: x.answer, why: str(x.why || x.explanation) };
  }
  function qList(arr, max) {
    var out = [];
    if (Array.isArray(arr)) arr.forEach(function (x) { var v = validQ(x); if (v && out.length < max) out.push(v); });
    return out;
  }

  function buildLocalPack(lesson, cards) {
    var pack = { v: 1, source: 'local', at: Date.now(), concepts: [], finalQuiz: [] };
    if (!lesson || typeof lesson !== 'object') return pack;
    var quiz = qList(lesson.quiz, 8);
    var summary = first(lesson.summary);
    var example = Array.isArray(lesson.remember) && typeof lesson.remember[0] === 'string' ? lesson.remember[0] : '';
    var secs = Array.isArray(lesson.sections) ? lesson.sections.filter(function (s) { return s && str(s.content); }) : [];
    if (secs.length) {
      secs.forEach(function (s, i) {
        var explain = str(s.content);
        pack.concepts.push({
          id: 'c' + (i + 1), title: str(s.title) || str(lesson.topic) || 'Concetto ' + (i + 1), explain: explain,
          simple: first(explain) + (summary ? ' In breve: ' + summary : ''), example: example,
          questions: quiz.slice(i * 2, i * 2 + 2)
        });
      });
    } else {
      var base = str(lesson.summary) || str(lesson.intro);
      if (base) pack.concepts.push({ id: 'c1', title: str(lesson.topic) || 'Lezione', explain: base, simple: first(base), example: example, questions: quiz.slice(0, 2) });
    }
    pack.finalQuiz = quiz;
    return pack;
  }

  function validatePack(x) {
    if (!x || typeof x !== 'object' || !Array.isArray(x.concepts)) return null;
    var concepts = [];
    x.concepts.forEach(function (c, i) {
      if (!c || typeof c !== 'object' || !str(c.explain)) return;
      concepts.push({
        id: str(c.id) || 'c' + (i + 1), title: str(c.title) || 'Concetto ' + (i + 1), explain: str(c.explain),
        simple: str(c.simple) || first(c.explain), example: str(c.example), questions: qList(c.questions, 4)
      });
    });
    if (!concepts.length) return null;
    return { v: 1, source: 'ai', at: Date.now(), concepts: concepts, finalQuiz: qList(x.finalQuiz, 12) };
  }

  function words(text) {
    var seen = {}, out = [];
    String(text || '').toLowerCase().replace(/<[^>]*>/g, ' ').split(/[^a-zàèéìòù0-9]+/).forEach(function (w) {
      if (w.length >= 4 && !STOP[w] && !seen[w]) { seen[w] = 1; out.push(w); }
    });
    return out;
  }
  function answerFromLesson(lesson, question) {
    var l = lesson && typeof lesson === 'object' ? lesson : {};
    var pool = sentences(l.intro);
    (Array.isArray(l.sections) ? l.sections : []).forEach(function (s) { if (s) pool = pool.concat(sentences(s.content)); });
    pool = pool.concat(sentences(l.summary));
    var qw = words(question), scored = [];
    pool.forEach(function (s, i) {
      var low = s.toLowerCase(), n = 0;
      qw.forEach(function (w) { if (low.indexOf(w.slice(0, 5)) !== -1) n++; });
      if (n > 0) scored.push({ s: s, n: n, i: i });
    });
    if (!scored.length) return { text: 'Non trovo la risposta nella lezione. Prova a rileggere: ' + (str(l.topic) || 'la lezione'), source: 'lesson' };
    scored.sort(function (a, b) { return b.n - a.n || a.i - b.i; });
    var top = scored.slice(0, 2).sort(function (a, b) { return a.i - b.i; }).map(function (x) { return x.s; });
    return { text: top.join(' '), source: 'lesson' };
  }

  /* ---------- salvataggio (vs_tutor_v1) ---------- */
  var KEY = 'vs_tutor_v1';
  var config = { timeoutMs: 15000, retryMs: 60000 };
  var mem = {};          // pacchetti AI tenuti in memoria se il salvataggio non riesce
  var inflight = {};     // lessonId → true mentre aspetta l'AI
  var failedAt = {};     // lessonId → istante dell'ultimo fallimento

  function emptyState() { return { schema: 1, packs: {}, errors: {}, progress: {} }; }
  function readState() {
    var st;
    try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { st = null; }
    if (!st || typeof st !== 'object' || Array.isArray(st)) st = emptyState();
    ['packs', 'errors', 'progress'].forEach(function (k) { if (!st[k] || typeof st[k] !== 'object' || Array.isArray(st[k])) st[k] = {}; });
    st.schema = 1;
    return st;
  }
  function writeState(patch) {
    try { localStorage.setItem(KEY, JSON.stringify(Object.assign(readState(), patch))); return true; } catch (e) { return false; }
  }
  var store = { read: readState, write: writeState };

  function lessonOf(id) { try { return window.VSCore.lesson(id); } catch (e) { return null; } }

  function handMaps(id) {
    try {
      var all = JSON.parse(localStorage.getItem('algormind_handwork_v1') || '[]');
      return (Array.isArray(all) ? all : []).filter(function (x) {
        return x && x.lessonId === id && x.kind === 'map' && String(x.text || '').trim();
      }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    } catch (e) { return []; }
  }
  function handContext(id) {
    var ms = handMaps(id);
    if (!ms.length) return '';
    return '\n\nMAPPA CONCETTUALE FATTA A MANO (usala per spiegazioni e interrogazione):\n' +
      ms.slice(0, 3).map(function (m, i) { return (i + 1) + '. ' + String(m.text || '').slice(0, 6000); }).join('\n');
  }
  function charLine(kind) { try { return window.VSTutorChar.line(kind); } catch (e) { return ''; } }

  function getPack(id) {
    var L = lessonOf(id);
    if (!L) return null;
    var saved = sane(mem[id]) || sane(readState().packs[id]);
    return saved || buildLocalPack(L, []);
  }
  // un pacchetto salvato vale solo se passa di nuovo la validazione (dati modificati o di una versione diversa → locale)
  function sane(p) {
    if (!p || typeof p !== 'object' || (p.source !== 'ai' && p.source !== 'local')) return null;
    var v = validatePack(p);
    if (!v) return null;
    v.source = p.source; v.at = typeof p.at === 'number' ? p.at : v.at;
    return v;
  }
  function hasAIPack(id) { var p = sane(mem[id]) || sane(readState().packs[id]); return !!(p && p.source === 'ai'); }

  function promptFor(L) {
    var secs = (Array.isArray(L.sections) ? L.sections : []).filter(Boolean).map(function (s, i) { return (i + 1) + '. ' + str(s.title) + ': ' + str(s.content); }).join('\n');
    var text = ('Titolo: ' + str(L.topic) + '\nIntroduzione: ' + str(L.intro) + '\n' + secs + '\nRiassunto: ' + str(L.summary)).slice(0, 40000);
    text += handContext(L.id);
    return 'Sei un tutor paziente per studenti italiani. Dalla lezione qui sotto prepara un percorso di studio. ' +
      'Rispondi SOLO con JSON in questo formato: {"v":1,"concepts":[{"id":"c1","title":"...","explain":"spiegazione chiara","simple":"stessa idea con parole più semplici e diverse","example":"un esempio concreto","questions":[{"q":"domanda","options":["A","B","C","D"],"answer":0,"why":"perché la risposta giusta è questa"}]}],"finalQuiz":[{"q":"...","options":["A","B","C","D"],"answer":0,"why":"..."}]}. ' +
      'Da 2 a 6 concetti, 1-2 domande per concetto, 5-8 domande nella verifica finale; "answer" è l\'indice (da 0) dell\'opzione giusta. Usa solo informazioni della lezione.\n\nLEZIONE:\n' + text;
  }

  function requestAI(id) {
    var L = lessonOf(id);
    if (!L || hasAIPack(id)) return Promise.resolve('skipped');
    if (inflight[id]) return Promise.resolve('busy');
    if (failedAt[id] && Date.now() - failedAt[id] < config.retryMs) return Promise.resolve('kept-local');
    inflight[id] = true;
    var timer, giveUp = new Promise(function (_, rej) { timer = setTimeout(function () { rej(new Error('timeout')); }, config.timeoutMs); });
    var call;
    try { call = Promise.resolve(window.VSCore.ai({ prompt: promptFor(L), json: true })); } catch (e) { call = Promise.reject(e); }
    // anche una risposta arrivata dopo il timeout viene adottata (l'AI libera può metterci più di 15 s)
    function adopt(out) {
      var obj = out;
      if (typeof out === 'string') obj = JSON.parse(out);
      var pack = validatePack(obj);
      if (!pack) throw new Error('pacchetto non valido');
      if (hasAIPack(id)) return 'ai';
      mem[id] = pack;
      var st = readState(); st.packs[id] = pack; writeState({ packs: st.packs });
      try { window.VSCore.emit('tutor-pack', { id: id, source: 'ai' }); } catch (e) { /* nessun ascoltatore */ }
      return 'ai';
    }
    var timedOut = false;
    call.then(function (out) { if (timedOut) { try { adopt(out); } catch (e) { /* tardiva e non valida */ } } }, function () { });
    return Promise.race([call, giveUp]).then(adopt, function (e) { timedOut = true; throw e; }).catch(function () {
      failedAt[id] = Date.now();
      return 'kept-local';
    }).then(function (r) { clearTimeout(timer); delete inflight[id]; return r; });
  }

  /* ---------- schermata di studio ---------- */
  var S = null;       // sessione in corso
  var layer = null;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;   // sempre testo: mai HTML dalla lezione
    return e;
  }
  function concept() { return S && S.pack.concepts[S.order[S.pos]]; }
  function shuffled(q) {
    var idx = q.options.map(function (_, i) { return i; });
    for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    return { q: q.q, why: q.why, options: idx.map(function (k) { return q.options[k]; }), answer: idx.indexOf(q.answer) };
  }
  function pickQuestion() {
    var qs = concept().questions;
    if (!qs.length) return null;
    var q = qs[Math.min(S.tries, qs.length - 1)];
    return copyQ(q);   // v18.8: sempre mescolata (prima la prima proposta usciva nell'ordine di scrittura, con la giusta spesso per prima)
  }
  function state() {
    if (!S || !concept()) return S ? { phase: S.phase, i: S.pos, level: S.level, conceptId: '', tries: S.tries, marked: S.marked.slice() } : null;
    return { phase: S.phase, i: S.pos, level: S.level, conceptId: concept().id, tries: S.tries, marked: S.marked.slice() };
  }

  function ensureLayer() {
    if (layer && layer.isConnected) return layer;
    layer = document.createElement('section');
    layer.id = 'vs-tutor'; layer.setAttribute('aria-label', 'Studio con il Tutor');
    document.body.appendChild(layer);
    layer.addEventListener('click', onClick);
    layer.addEventListener('submit', function (e) {
      var f = e.target.closest && e.target.closest('[data-ask-form]'); if (!f) return;
      e.preventDefault();
      var inp = f.querySelector('input');
      if (S && !S.thinking && inp && inp.value.trim()) ask(inp.value);
    });
    return layer;
  }

  function errorsFor(id) { var e = readState().errors[id]; return e && typeof e === 'object' ? e : {}; }
  function setErrors(id, obj) { var st = readState(); st.errors[id] = obj; writeState({ errors: st.errors }); }
  function levelFor(c) { return c && errorsFor(S.id)[c.id] > 0 ? 'simple' : 'normal'; }
  function orderFor(id, pack) {
    var errs = errorsFor(id), idx = pack.concepts.map(function (_, i) { return i; });
    var bad = idx.filter(function (i) { return errs[pack.concepts[i].id] > 0; });
    return bad.concat(idx.filter(function (i) { return bad.indexOf(i) === -1; }));
  }

  // Ripasso: anticipa la carta della lezione che copre il concetto, oppure ne crea una (id fisso → mai duplicata).
  function norm(t) { return String(t || '').toLowerCase().replace(/[.\s]+$/, ''); }
  function cardMatches(card, c) {
    var back = norm(String(card.back || '').split('\n')[0]);
    return (norm(card.front).indexOf(norm(c.title)) !== -1) || (back.length >= 12 && norm(c.explain).indexOf(back) !== -1);
  }
  function reviewCard(L, c) {
    var list;
    try { list = window.AlgorHub.state.cards; } catch (e) { return; }   // lista viva di v13: la si modifica sul posto
    if (!Array.isArray(list)) return;
    var now = Date.now(), id = 't_' + L.id + '_' + c.id;
    var card = list.filter(function (x) { return x && x.id === id; })[0] ||
      list.filter(function (x) { return x && x.lessonId === L.id && cardMatches(x, c); })[0];
    if (card) { if (card.due <= now) return; card.due = now; }
    else list.push({ id: id, front: 'Spiega: ' + c.title, back: c.explain, subject: L.subject || 'altro', box: 0, due: now, lessonId: L.id, reps: 0 });
    try { window.AlgorHub.saveCards(); } catch (e) { /* resta in memoria */ }
  }

  // se il disegno fallisce per un dato inatteso, resta sempre un messaggio e il tasto per tornare indietro
  function render() {
    try { renderInner(); } catch (e) {
      try {
        var root = ensureLayer(); root.textContent = '';
        var w = el('div', 'vs-wrap'); w.appendChild(el('p', 'vs-mu', 'Non riesco a mostrare questo percorso. Torna alla lezione e riprova.'));
        var b = el('button', 'vs-btn vs-btn--primary', 'Torna alla lezione'); b.type = 'button'; b.setAttribute('data-act', 'back');
        w.appendChild(b); root.appendChild(w);
      } catch (e2) { /* ultima difesa: niente */ }
    }
  }
  function renderInner() {
    var root = ensureLayer();
    var keepTop = root.scrollTop;   // 41.23: ogni render ricostruisce la pagina: senza questo la vista tornava in cima e la risposta restava sotto
    root.textContent = '';
    if (!S) return;
    var wrap = el('div', 'vs-wrap'), row = el('div', 'vs-row');
    var back = el('button', 'vs-btn', '← Lezione'); back.type = 'button'; back.setAttribute('data-act', 'back');
    row.appendChild(back);
    if (canPrev()) { var pv = el('button', 'vs-btn', '◂ Indietro'); pv.type = 'button'; pv.setAttribute('data-act', 'prev'); pv.setAttribute('aria-label', 'Torna al passo precedente'); row.appendChild(pv); }
    if (S.pos > 0 || S.phase !== 'explain') { var rsb = el('button', 'vs-btn', '↺ Da capo'); rsb.type = 'button'; rsb.setAttribute('data-act', 'restart'); rsb.setAttribute('aria-label', 'Ricomincia la lezione da capo'); row.appendChild(rsb); }   // 41.19
    row.appendChild(el('span', 'vs-grow'));
    var n = S.pack.concepts.length, fq = S.pack.finalQuiz.length;
    var inFinal = S.phase === 'final';
    if (n) row.appendChild(el('span', 'vs-chip', S.phase === 'done' ? 'Fine percorso' : inFinal ? 'Verifica: domanda ' + (S.f.i + 1) + ' di ' + fq : 'Concetto ' + (S.pos + 1) + ' di ' + n));
    wrap.appendChild(row);
    var focus = null, h;
    S.cur = '';

    if (!n) {
      var em = el('div', 'vs-panel'); em.setAttribute('data-empty', ''); em.setAttribute('role', 'status');
      em.appendChild(el('p', '', 'Questa lezione non ha ancora contenuto da studiare.'));
      wrap.appendChild(em);
    } else if (S.phase === 'oral') {
      oralView(wrap); focus = null;
    } else if (S.phase === 'done') {
      h = el('h2', 'vs-tt-title', 'Percorso completato'); h.tabIndex = -1; focus = h; wrap.appendChild(h);
      var sum = el('p', 'vs-tt-text', fq ? 'Verifica finale: ' + S.f.score + ' su ' + fq + '.' : 'Hai finito tutti i concetti di questa lezione.'); sum.setAttribute('data-summary', '');
      wrap.appendChild(sum);
      var rv = el('div', 'vs-panel'); rv.setAttribute('data-review-box', '');
      if (S.marked.length) {
        rv.appendChild(el('p', '', 'Da ripassare (ho anticipato le flashcard):'));
        var ul = el('ul', ''); ul.setAttribute('data-review', '');
        S.marked.forEach(function (cid) {
          var c = S.pack.concepts.filter(function (x) { return x.id === cid; })[0];
          ul.appendChild(el('li', '', c ? c.title : cid));
        });
        rv.appendChild(ul);
      } else rv.appendChild(el('p', '', 'Nessun concetto da ripassare.'));
      wrap.appendChild(rv);
      // 41.86: dopo il percorso completato con successo → sezione Fissa (riassunto o mappa a mano, unificati)
      if (window.AlgorHand || window.VSLabLoader) {   // 1.0.10: il laboratorio si carica al primo uso, prima i pulsanti non comparivano
        var fixBox = el('div', 'vs-panel');
        fixBox.appendChild(el('p', '', 'Prossimo passo: fissa ciò che hai imparato.'));
        fixBox.appendChild(el('p', 'vs-mu', 'Scrivi un riassunto o disegna una mappa a mano, poi scansionala. Basta una delle due: il Tutor AI la valuta.'));
        var fixBtn = el('button', 'vs-btn vs-btn--primary', 'Vai a Fissa');
        fixBtn.type = 'button';
        fixBtn.setAttribute('data-act', 'go-fix');
        fixBtn.setAttribute('aria-label', 'Apri riassunto o mappa a mano');
        fixBox.appendChild(fixBtn);
        wrap.appendChild(fixBox);
      }
    } else {
      var c = inFinal ? null : concept();
      var done = inFinal ? S.f.i : S.pos, total = inFinal ? fq : n;
      var bar = el('div', 'vs-tt-bar'), fill = el('span'); fill.style.width = Math.round(done / total * 100) + '%'; bar.appendChild(fill); wrap.appendChild(bar);
      h = el('h2', 'vs-tt-title', inFinal ? 'Verifica finale' : c.title);
      if (!inFinal) h.setAttribute('data-concept-title', '');
      h.tabIndex = -1; focus = h; wrap.appendChild(h);
      // 41.14: l'immagine dell'argomento sta anche nello studio guidato (come nella lettura della lezione)
      if (!inFinal && S.phase === 'explain') { try { var LL = lessonOf(S.id); if (LL && window.AlgorImages && window.AlgorImages.decorateAt) window.AlgorImages.decorateAt(h, LL, c.title, c.explain, S.order[S.pos]); } catch (e) { /* senza immagine */ } }
      var fbOn = S.phase === 'feedback' || (inFinal && S.fb);
      var txt;
      if (S.phase === 'explain') txt = S.level === 'simple' ? (c.simple || c.explain) : c.explain;
      else if (S.phase === 'feedback' && !S.lastRight) txt = c.simple || c.explain;
      else txt = S.q ? S.q.q : '';
      var t = el('p', 'vs-tt-text', txt); t.setAttribute('data-text', ''); wrap.appendChild(t);
      S.cur = txt;
      if (S.phase !== 'explain' && S.q) {
        var ol = el('ul', 'vs-tt-opts');
        S.q.options.forEach(function (o, i) {
          var li = el('li'), b = el('button', 'vs-tt-opt', o); b.type = 'button'; b.setAttribute('data-opt', String(i));
          if (fbOn) {
            b.disabled = true;
            if (i === S.q.answer) b.classList.add('is-right'); else if (i === S.picked) b.classList.add('is-wrong');
          }
          li.appendChild(b); ol.appendChild(li);
        });
        wrap.appendChild(ol);
      }
      if (fbOn) {
        var fb = el('p', 'vs-tt-fb', (S.lastRight ? 'Giusto! ' : 'Non proprio. ') + (S.q.why || '')); fb.setAttribute('data-feedback', ''); fb.setAttribute('role', 'status');
        S.cur = S.cur + ' ' + fb.textContent;
        wrap.appendChild(fb);
      }
      if (S.phase !== 'question' && !(inFinal && !S.fb)) {
        var label = S.phase === 'explain' ? (c.questions.length ? 'Ti faccio una domanda' : 'Avanti') : (inFinal && S.f.i + 1 >= fq ? 'Vedi il risultato' : 'Avanti');
        var nx = el('button', 'vs-btn vs-btn--primary', label); nx.type = 'button'; nx.setAttribute('data-act', 'next'); wrap.appendChild(nx);
      }
    }
    if (n && S.phase !== 'done' && !inFinal && S.phase !== 'oral') wrap.appendChild(helpBox());
    var maps = handMaps(S.id);
    if (maps.length) {
      var mb = el('button', 'vs-btn vs-tt-mapbtn', 'La mia mappa concettuale'); mb.type = 'button'; mb.setAttribute('data-act', 'open-map');
      wrap.appendChild(mb);
    }
    var ch = window.VSTutorChar || {};
    var charLine = el('p', 'vs-tt-char');
    var chImg = ch.img ? ch.img() : null;
    var escT = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    charLine.innerHTML = (chImg ? '<span class="vs-tt-face"><img src="' + escT(chImg) + '" alt=""></span>' : '<span>' + escT(ch.emoji || '') + '</span>') + '<b>' + escT(ch.name || 'Tutor') + '</b>';
    wrap.insertBefore(charLine, wrap.firstChild);
    root.appendChild(wrap);
    if (focus) { try { focus.focus({ preventScroll: true }); } catch (e) { /* ok */ } }
    var stepKey = S.id + '|' + S.phase + '|' + S.pos + '|' + (S.f && S.f.i) + '|' + S.tries + '|' + S.picked;
    var sameStep = root.getAttribute('data-step-key') === stepKey; root.setAttribute('data-step-key', stepKey);
    try {
      if (S.reveal) {   // domanda/risposta nuova: si porta in vista
        S.reveal = false;
        var tgt = root.querySelector('[data-thinking]') || (function () { var m = root.querySelectorAll('.vs-tt-m'); return m[m.length - 1]; })();
        if (tgt) { var top = tgt.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 12; root.scrollTop = Math.max(0, top); }
      } else root.scrollTop = sameStep ? keepTop : 0;
    } catch (e) { /* ok */ }
    var key = S.phase + '|' + S.pos + '|' + (S.f && S.f.i) + '|' + S.tries + '|' + S.picked;
    if (S.cur && key !== S.spokeKey) { S.spokeKey = key; if (voiceOn()) say(S.cur); }
  }

  /* ---------- aiuti rapidi, dialogo e voce ---------- */
  function kidOn() { return document.body.classList.contains('vs-kid'); }
  function voiceOn() { return false; }   // 41.35: la voce non parte più da sola, nemmeno ai Bambini: c'è il pulsante «Leggi»
  function stopSpeech() { try { var ss = window.speechSynthesis; if (ss && ss.cancel) ss.cancel(); } catch (e) { /* ok */ } }
  function say(text) {
    var ss = window.speechSynthesis;
    if (!text || !ss || typeof window.SpeechSynthesisUtterance === 'undefined') return;
    try {
      if (ss.cancel) ss.cancel();
      var u = new window.SpeechSynthesisUtterance(text); u.lang = 'it-IT';
      try { var v = window.AlgorNext && window.AlgorNext.pickVoice && window.AlgorNext.pickVoice(); if (v) u.voice = v; } catch (e) { /* voce di sistema */ }
      // 41.20: cancel() subito seguito da speak() su Chrome/Android a volte butta via la frase → pausa breve + resume()
      setTimeout(function () { try { if (ss.resume) ss.resume(); ss.speak(u); } catch (e) { /* ok */ } }, 80);
    } catch (e) { /* la voce è un di più */ }
  }
  function pushMsg(who, text, label, img) { S.reveal = true; var m = { who: who, text: String(text), label: label || '' }; if (img && img.length) m.img = img; S.chat.push(m); if (S.chat.length > 20) S.chat.shift(); }

  function helpBox() {
    var box = el('div', 'vs-tt-help');
    var row = el('div', 'vs-tt-quickrow');
    [['oral', 'Interrogazione'], ['help', 'Non ho capito'], ['example', 'Fammi un esempio'], ['repeat', 'Ripeti']].forEach(function (a) {
      var b = el('button', 'vs-btn vs-tt-quick', a[1]); b.type = 'button'; b.setAttribute('data-act', a[0]); row.appendChild(b);
    });
    var sp = el('button', 'vs-btn vs-tt-quick', '🔊 Leggi'); sp.type = 'button'; sp.setAttribute('data-act', 'speak'); row.appendChild(sp);
    box.appendChild(row);
    var chat = el('div', 'vs-tt-chat'); chat.setAttribute('data-chat', ''); chat.setAttribute('aria-live', 'polite');
    S.chat.forEach(function (m) {
      var wrapM = el('div', 'vs-tt-m vs-tt-m--' + m.who), p = el('p', '', m.text); p.setAttribute('data-msg', ''); p.setAttribute('data-who', m.who);
      wrapM.appendChild(p);
      if (m.img && window.AlgorImages && window.AlgorImages.find) { var ib = el('div', 'vs-tt-img'); wrapM.appendChild(ib); try { window.AlgorImages.place(ib, 'prepend', m.img, 'vs-tt-fig', null, window.AlgorImages.looseCtx(), true); } catch (e) { /* senza immagine */ } }
      if (m.label) wrapM.appendChild(el('small', 'vs-mu', m.label));
      chat.appendChild(wrapM);
    });
    if (S.thinking) { var th = el('p', 'vs-mu', 'Sto pensando…'); th.setAttribute('data-thinking', ''); chat.appendChild(th); }
    box.appendChild(chat);
    {
      var f = el('form', 'vs-tt-form'); f.setAttribute('data-ask-form', '');
      var inp = el('input', 'vs-tt-input'); inp.id = 'vs-tutor-ask'; inp.type = 'text'; inp.maxLength = 300; inp.autocomplete = 'off'; inp.placeholder = 'Chiedi qualcosa su questa lezione'; inp.setAttribute('aria-label', 'Scrivi una domanda al Tutor');
      var go = el('button', 'vs-btn vs-btn--primary', 'Chiedi'); go.type = 'submit'; if (S.thinking) go.disabled = true;
      f.appendChild(inp); f.appendChild(go); box.appendChild(f);
    }
    return box;
  }

  function quick(act) {
    if (!S || !concept()) return;
    var c = concept();
    if (act === 'help') { S.level = 'simple'; pushMsg('tutor', c.simple || c.explain); }
    else if (act === 'example') {
      var L = lessonOf(S.id), ex = c.example || (L && Array.isArray(L.remember) && typeof L.remember[0] === 'string' ? L.remember[0] : '');
      pushMsg('tutor', ex || 'Non ho un esempio per questo punto');
    } else if (act === 'repeat') { pushMsg('tutor', S.cur || c.explain); S.spokeKey = ''; }
    else if (act === 'speak') { say(S.cur); }
    render();
  }

  var asking = false;   // una sola richiesta AI di dialogo alla volta

  function oralQuestions(L) {
    var qs = [], secs = (Array.isArray(L.sections) ? L.sections : []).filter(function (s) { return s && str(s.content); });
    secs.forEach(function (s) {
      qs.push({ q: 'Spiegami con parole tue: ' + (str(s.title) || 'questo punto') + '.', key: words(str(s.title) + ' ' + str(s.content)).slice(0, 8), a: str(s.content) });
    });
    handMaps(L.id).slice(0, 3).forEach(function (m) {
      qs.push({ q: 'Raccontami la tua mappa su «' + str(L.topic) + '»: quali sono le idee principali e come sono collegate?', key: words(String(m.text || '')).slice(0, 10), a: String(m.text || '') });
    });
    if (!qs.length) qs.push({ q: 'Raccontami tutto ciò che ricordi di «' + str(L.topic) + '».', key: words(str(L.summary) || str(L.intro) || ''), a: str(L.summary) || str(L.intro) || '' });
    return qs.slice(0, 8);
  }
  function startOral() {
    if (!S) return false;
    var L = lessonOf(S.id); if (!L) return false;
    S.oral = { qs: oralQuestions(L), i: 0, votes: [], score: 0, fb: null, finished: false, busy: false, draft: '', listening: false, micErr: '' };
    S.phase = 'oral'; S.q = null; S.answered = false; S.lastRight = null; S.picked = null;
    render(); speakOral(); return true;
  }
  // Sistema di valutazione locale (senza AI): quante idee chiave dell'argomento ci sono, confrontando le radici delle parole.
  function stemOf(w) { return w.length > 6 ? w.slice(0, w.length - 2) : w.length > 4 ? w.slice(0, w.length - 1) : w; }
  function oralScore(ans, key) {
    var aw = words(ans).map(stemOf), hit = 0;
    key.forEach(function (k) { var sk = stemOf(k); if (aw.some(function (a) { return a === sk || (sk.length >= 5 && (a.indexOf(sk) === 0 || sk.indexOf(a) === 0 && a.length >= 5)); })) hit++; });
    return key.length ? hit / key.length : 0;
  }
  function localGrade(ans, q) {
    var pct = oralScore(ans, q.key), nw = String(ans).trim().split(/\s+/).length;
    var v = 3 + Math.round(pct * 7 * 2) / 2;            // 3 .. 10 a mezzi punti
    if (nw < 6) v = Math.min(v, 4);                      // risposta troppo breve
    v = Math.max(3, Math.min(10, v));
    var missing = q.key.filter(function (k) { return oralScore(ans, [k]) === 0; }).slice(0, 4);
    return { voto: v, comment: v >= 8 ? 'Hai citato le idee principali.' : v >= 6 ? 'Sei sulla strada giusta, ma manca qualcosa.' : 'Ripassa questo punto e riprova a spiegarlo con parole tue.', missing: missing, engine: 'locale' };
  }
  function parseGrade(t) {
    var m = String(t || '').match(/\{[\s\S]*\}/); if (!m) return null;
    try {
      var j = JSON.parse(m[0]), v = Number(String(j.voto).replace(',', '.'));
      if (!isFinite(v)) return null;
      return { voto: Math.max(1, Math.min(10, Math.round(v * 2) / 2)), comment: str(j.commento) || '', missing: Array.isArray(j.mancanti) ? j.mancanti.map(str).filter(Boolean).slice(0, 4) : [], engine: 'AI' };
    } catch (e) { return null; }
  }
  function oralAnswer(text) {
    if (!S || !S.oral || S.oral.finished || S.oral.busy) return;
    var o = S.oral, q = o.qs[o.i], ans = String(text == null ? o.draft : text).trim(), mine = S;
    if (ans.length < 3) { o.micErr = 'Scrivi o detta la risposta, poi premi Invia.'; render(); return; }
    o.micErr = ''; stopListen();
    var fin = function (g) {
      if (S !== mine || !S.oral || S.oral !== o) return;
      o.busy = false; o.fb = g; o.votes[o.i] = g.voto; if (g.voto >= 6) o.score++; render();
    };
    var L = lessonOf(S.id);
    if (!window.AlgorAI || navigator.onLine === false || !L) { fin(localGrade(ans, q)); return; }
    o.busy = true; render();
    var timer, prompt = 'Sei un insegnante italiano che interroga uno studente. Argomento: «' + str(L.topic) + '». Domanda: ' + q.q + '\nRiferimento corretto (dalla lezione): ' + String(q.a || '').slice(0, 1500) +
      '\nRisposta dello studente (può essere stata dettata a voce: ignora errori di trascrizione): ' + ans.slice(0, 4000) +
      '\nValuta con onestà ma gentilezza: non dare voti alti se mancano idee importanti. Rispondi SOLO in JSON: {"voto": numero da 1 a 10, "commento": "una o due frasi rivolte allo studente", "mancanti": ["idee mancanti"]}';
    var call; try { call = Promise.resolve(window.VSCore.ai({ prompt: prompt })); } catch (e) { call = Promise.reject(e); }
    var giveUp = new Promise(function (_, rej) { timer = setTimeout(function () { rej(new Error('timeout')); }, config.timeoutMs); });
    Promise.race([call, giveUp]).then(function (out) { clearTimeout(timer); var g = parseGrade(out); if (!g) throw new Error('formato'); fin(g); })
      .catch(function () { clearTimeout(timer); var g = localGrade(ans, q); g.engine = 'locale'; fin(g); });
  }
  function oralNext() {
    if (!S || !S.oral) return;
    var o = S.oral;
    if (o.i + 1 < o.qs.length) { o.i++; o.fb = null; o.draft = ''; o.micErr = ''; render(); speakOral(); return; }
    o.finished = true;
    var total = o.qs.length, sum = 0, n = 0; o.votes.forEach(function (v) { if (typeof v === 'number') { sum += v; n++; } });
    o.final = n ? Math.round(sum / n * 10) / 10 : 0;
    try {
      var st = readState(); st.progress[S.id] = Object.assign({}, st.progress[S.id], { oral: { at: Date.now(), score: o.score, total: total, voto: o.final } });
      writeState({ progress: st.progress });
    } catch(e){window.VSLog&&VSLog.warn('tutor',e)}
    render();
  }
  function speakOralNow() { try { if (S && S.oral) say(S.oral.qs[S.oral.i].q); } catch(e){window.VSLog&&VSLog.warn('tutor',e)} }
  function speakOral() { try { if (S && S.oral && !S.oral.finished && voiceOn()) say(S.oral.qs[S.oral.i].q); } catch(e){window.VSLog&&VSLog.warn('tutor',e)} }

  // --- dettatura (Web Speech API): dove il browser non la offre il pulsante lo dice e resta la tastiera
  var rec = null;
  function stopListen() { try { if (rec) rec.stop(); } catch(e){window.VSLog&&VSLog.warn('tutor',e)} rec = null; if (S && S.oral) S.oral.listening = false; }
  function toggleListen() {
    if (!S || !S.oral) return;
    var o = S.oral;
    if (o.listening) { stopListen(); render(); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { o.micErr = 'Il dettato vocale non è disponibile su questo browser: scrivi la risposta.'; render(); return; }
    try {
      stopSpeech();
      rec = new SR(); rec.lang = 'it-IT'; rec.interimResults = false; rec.continuous = true;
      var base = o.draft ? o.draft.replace(/\s+$/, '') + ' ' : '';
      rec.onresult = function (ev) {
        var t = ''; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript + ' ';
        if (S && S.oral === o) { o.draft = (base + t).trim(); var ta = document.getElementById('vs-oral-ans'); if (ta) ta.value = o.draft; }
      };
      rec.onerror = function (ev) { if (S && S.oral === o) { o.listening = false; o.micErr = ev && ev.error === 'not-allowed' ? 'Consenti l\'uso del microfono per rispondere a voce.' : 'Non ho sentito bene: riprova o scrivi.'; render(); } };
      rec.onend = function () { if (S && S.oral === o && o.listening) { o.listening = false; render(); } };
      o.listening = true; o.micErr = ''; rec.start(); render();
    } catch (e) { o.listening = false; o.micErr = 'Non riesco ad attivare il microfono: scrivi la risposta.'; render(); }
  }
  function oralView(wrap) {
    var o = S.oral, q = o.qs[o.i];
    var h = el('h2', 'vs-tt-title', 'Interrogazione'); wrap.appendChild(h);
    if (o.finished) {
      var f = el('div', 'vs-panel vs-oral-final'); f.setAttribute('data-oral-final', '');
      f.appendChild(el('p', 'vs-oral-vote', String(o.final).replace('.', ',') + ' / 10'));
      f.appendChild(el('p', '', o.final >= 8 ? 'Ottima interrogazione!' : o.final >= 6 ? 'Sufficiente: ripassa i punti dove hai preso meno.' : 'Da rivedere: rifai la lezione e riprova.'));
      f.appendChild(el('p', 'vs-mu', 'Risposte con almeno 6: ' + o.score + ' su ' + o.qs.length + '.'));
      var bb = el('button', 'vs-btn vs-btn--primary', 'Torna alla lezione'); bb.type = 'button'; bb.setAttribute('data-act', 'back'); f.appendChild(bb);
      wrap.appendChild(f); return;
    }
    wrap.appendChild(el('p', 'vs-mu', 'Domanda ' + (o.i + 1) + ' di ' + o.qs.length));
    var qq = el('p', 'vs-tt-text', q.q); qq.setAttribute('data-oral-q', ''); wrap.appendChild(qq); S.cur = q.q;
    var rp = el('button', 'vs-btn vs-tt-quick', 'Ripeti la domanda'); rp.type = 'button'; rp.setAttribute('data-act', 'oral-repeat'); wrap.appendChild(rp);
    if (o.fb) {
      var g = o.fb, fb = el('div', 'vs-panel vs-oral-fb'); fb.setAttribute('data-feedback', ''); fb.setAttribute('role', 'status');
      fb.appendChild(el('p', 'vs-oral-vote', String(g.voto).replace('.', ',') + ' / 10'));
      fb.appendChild(el('p', '', (charLine(g.voto >= 6 ? 'ok' : 'ko') + ' ' + g.comment).trim()));
      if (g.missing && g.missing.length) fb.appendChild(el('p', 'vs-mu', 'Da aggiungere: ' + g.missing.join(', ') + '.'));
      if (g.engine === 'locale') fb.appendChild(el('p', 'vs-mu', 'Valutazione di base sul dispositivo (parole chiave). Con un motore AI attivo il Tutor capisce anche il senso della risposta.'));
      wrap.appendChild(fb);
      var nx = el('button', 'vs-btn vs-btn--primary', o.i + 1 < o.qs.length ? 'Prossima domanda' : 'Vedi il voto'); nx.type = 'button'; nx.setAttribute('data-act', 'oral-next'); wrap.appendChild(nx);
      return;
    }
    var box = el('div', 'vs-oral-box');
    var ta = el('textarea', 'vs-tt-input vs-oral-ta'); ta.id = 'vs-oral-ans'; ta.rows = 5; ta.value = o.draft || ''; ta.maxLength = 1500;
    ta.placeholder = 'Rispondi a voce con il microfono oppure scrivi qui'; ta.setAttribute('aria-label', 'La tua risposta'); if (o.busy) ta.disabled = true;
    ta.addEventListener('input', function () { o.draft = ta.value; });
    box.appendChild(ta);
    var row2 = el('div', 'vs-oral-row');
    var mic = el('button', 'vs-btn vs-oral-mic' + (o.listening ? ' on' : ''), o.listening ? 'Sto ascoltando… tocca per fermare' : '🎤 Rispondi a voce'); mic.type = 'button'; mic.setAttribute('data-act', 'oral-mic'); mic.setAttribute('aria-pressed', o.listening ? 'true' : 'false'); if (o.busy) mic.disabled = true;
    var sd = el('button', 'vs-btn vs-btn--primary', o.busy ? 'Il Tutor sta valutando…' : 'Invia'); sd.type = 'button'; sd.setAttribute('data-act', 'oral-send'); if (o.busy) sd.disabled = true;
    row2.appendChild(mic); row2.appendChild(sd); box.appendChild(row2);
    if (o.micErr) { var er = el('p', 'vs-mu', o.micErr); er.setAttribute('role', 'alert'); box.appendChild(er); }
    wrap.appendChild(box);
  }
  // Indietro: dal passo corrente al precedente (prima non c'era modo di tornare indietro)
  function canPrev() {
    if (!S || !S.pack.concepts.length) return false;
    if (S.phase === 'explain') return S.pos > 0;
    return true;
  }
  // gesto «indietro» di Android: un passo indietro nello studio guidato; dal primo passo si esce dalla lezione
  function back() { if (S && canPrev()) { prev(); return true; } close(); return true; }
  function prev() {
    if (!S || !canPrev()) return;
    stopSpeech(); stopListen();
    var n = S.pack.concepts.length;
    if (S.phase === 'oral') { S.oral = null; S.phase = 'explain'; if (S.pos >= n) S.pos = n - 1; }
    else if (S.phase === 'explain') { S.pos--; }
    else if (S.phase === 'final' || S.phase === 'done') { S.pos = n - 1; S.phase = 'explain'; S.f = { i: 0, score: 0 }; S.fb = false; }
    else { S.phase = 'explain'; }       // domanda o risposta → torna alla spiegazione dello stesso concetto
    S.tries = 0; S.q = null; S.answered = false; S.lastRight = null; S.picked = null; S.spokeKey = '';
    S.level = levelFor(concept());
    render();
  }
  // 41.25: più ricerche da provare in ordine (prima il termine dell'AI, poi parole chiave della domanda e della risposta)
  function imgList(aiQ, question, answer) {
    var out = [], add = function (x) { x = String(x || '').trim(); if (x.length >= 3 && !out.some(function (o) { return o.toLowerCase() === x.toLowerCase(); })) out.push(x); };
    add(aiQ);
    if (!aiQ && !/\b(vedere|mostra|foto|immagine|disegn|com'era|come era|come erano|aspetto)\b/i.test(question)) return null;   // nessun termine dell'AI e la domanda non chiede di vedere: niente immagine
    try { if (window.AlgorImages && window.AlgorImages.visualQueries) window.AlgorImages.visualQueries(question, null, answer).forEach(add); } catch (e) { /* ok */ }
    return out.length ? out.slice(0, 5) : null;
  }
  function ask(text, lessonId) {   // 41.24: lessonId opzionale → si può chiedere anche dal pannello del prof, senza aprire il percorso
    text = String(text == null ? '' : text).trim().slice(0, 300);
    var L = lessonId ? lessonOf(lessonId) : (S ? lessonOf(S.id) : (window.VSCore.current && window.VSCore.current()));
    if (!text) return Promise.resolve({ text: 'Scrivi una domanda.', source: 'lesson' });
    var mine = S;
    if (mine && S.phase === 'oral') { oralAnswer(text); return Promise.resolve({ text: '', source: 'oral' }); }   // compatibilità: stessa strada della nuova interrogazione
    if (mine) pushMsg('user', text);
    function fromLesson() {
      var r = answerFromLesson(L, text);
      if (/^Non trovo la risposta/.test(r.text)) r.text += (navigator.onLine === false ? ' Sei offline: con internet e l\'AI attiva posso cercarla anche fuori dalla lezione.' : ' L\'AI ora non risponde: riprova tra poco.');   // 41.22
      if (S && S === mine) { S.thinking = false; pushMsg('tutor', r.text, 'Risposta tratta dalla lezione'); render(); }
      r.outside = false; return r;
    }
    if (asking || !window.AlgorAI || navigator.onLine === false || !L) return Promise.resolve(fromLesson());
    asking = true;
    if (S) { S.thinking = true; render(); }
    var c = S && concept(), timer;
    var persona = (window.VSTutorChar && window.VSTutorChar.name) ? window.VSTutorChar.name : 'tutor';
    var tono = (window.VSTutorChar && window.VSTutorChar.tone) ? window.VSTutorChar.tone : 'paziente e chiaro';
    // 41.22: se la lezione non contiene la risposta il Tutor non si ferma: risponde con l'AI (dichiarandolo) e propone un'immagine da cercare su Wikipedia/Commons
    var kidMode = document.body.classList.contains('kids-on');
    var prompt = 'Sei ' + persona + ', un tutor per studenti italiani con tono ' + tono + '. ' + (kidMode ? 'Lo studente è un bambino: parole semplici e contenuti adatti ai minori. ' : '') +
      'Rispondi SOLO con un oggetto JSON {"inLesson":true|false,"answer":"...","image":"..."}. ' +
      'Se la lezione qui sotto contiene la risposta: inLesson=true e answer in al massimo 4 frasi semplici, usando solo la lezione. ' +
      'Se NON la contiene (o la domanda chiede di vedere o descrivere qualcosa): inLesson=false e answer = una risposta corretta e prudente dalle tue conoscenze, in italiano, al massimo 6 frasi semplici; se non sei sicuro dillo, non inventare. ' +
      'image = da 1 a 4 parole italiane per cercare su Wikipedia UNA foto, un dipinto o un disegno che mostri bene ciò che si chiede (es. "Oplita"), oppure "" se un\'immagine non aiuta.\n\nLezione: ' + str(L.topic) + handContext(L.id) +
      (c ? '\nConcetto in corso: ' + c.title + '\n' + c.explain : '') + '\n\nDomanda dello studente: ' + text;
    var call;
    try { call = Promise.resolve(window.VSCore.ai({ prompt: prompt })); } catch (e) { call = Promise.reject(e); }
    var giveUp = new Promise(function (_, rej) { timer = setTimeout(function () { rej(new Error('timeout')); }, config.timeoutMs); });
    return Promise.race([call, giveUp]).then(function (out) {
      var raw = String(out == null ? '' : out).trim(), t = raw, inL = null, imgQ = '';
      var jm = raw.match(/\{[\s\S]*\}/);
      if (jm) { try { var j = (window.VSJson && window.VSJson.parse) ? window.VSJson.parse(jm[0]) : JSON.parse(jm[0]); if (j && typeof j.answer === 'string' && j.answer.trim()) { t = j.answer.trim(); inL = j.inLesson !== false; imgQ = String(j.image || '').replace(/[^\wÀ-ÿ' -]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); } } catch (e) { /* testo semplice */ } }
      t = t.slice(0, 900);
      if (!t) throw new Error('vuota');
      clearTimeout(timer); asking = false;
      var imgs = imgList(imgQ, text, t);
      var label = inL === false ? 'Non è nella lezione: risposta dell\'AI (controlla sempre sul libro)' : (inL ? 'Risposta tratta dalla lezione' : '');
      if (S && S === mine) { S.thinking = false; pushMsg('tutor', t, label, imgs); render(); }
      return { text: t, source: 'ai', outside: inL === false, image: imgQ, images: imgs || [] };
    }).catch(function () { clearTimeout(timer); asking = false; return fromLesson(); });
  }

  function copyQ(q) {
    if (q.options.length === 2 && /^vero$/i.test(String(q.options[0]).trim())) return { q: q.q, why: q.why, options: q.options.slice(), answer: q.answer };
    var s = shuffled(q), tries = 0;
    while (S && S.lastPos === s.answer && tries++ < 8 && s.options.length > 2) s = shuffled(q);
    if (S) S.lastPos = s.answer;
    return s;
  }
  function startFinal() {
    S.q = null; S.phase = 'final'; S.fb = false; S.answered = false; S.lastRight = null; S.picked = null;
    S.f = { i: 0, score: 0 };
    // un pacchetto AI arrivato a percorso iniziato non cambia i concetti già in corso: porta solo la verifica finale
    if (S.pend && S.pend.finalQuiz && S.pend.finalQuiz.length) S.pack = Object.assign({}, S.pack, { finalQuiz: S.pend.finalQuiz });
    S.pend = null;
    if (!S.pack.finalQuiz.length) { finish(); return; }
    S.q = copyQ(S.pack.finalQuiz[0]);
  }
  function finish() {
    S.phase = 'done'; S.q = null;
    try { window.VSCore.markStudied(S.id); } catch (e) { /* ok */ }   // 41.13: fine dello studio guidato → il percorso avanza
    var total = S.pack.finalQuiz.length;
    if (total) {
      var L = lessonOf(S.id);
      try { window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: false, subject: L ? L.subject : '', done: true, score: S.f.score, total: total, lessonId: S.id, question: -1, tutor: true, summary: true } })); } catch (e) { /* ok */ }
    }
  }
  function advance() {
    S.pos++; S.tries = 0; S.q = null; S.answered = false; S.lastRight = null; S.picked = null;
    if (S.pos >= S.pack.concepts.length) { startFinal(); return; }
    S.phase = 'explain'; S.level = levelFor(concept());
  }
  function onNext() {
    if (!S) return;
    if (S.phase === 'explain') {
      S.q = pickQuestion(); S.answered = false;
      if (S.q) S.phase = 'question'; else advance();
    } else if (S.phase === 'feedback') {
      if (S.lastRight || S.tries >= 2) advance();
      else { S.q = pickQuestion(); S.answered = false; S.phase = 'question'; }
    } else if (S.phase === 'final' && S.fb) {
      S.f.i++;
      if (S.f.i >= S.pack.finalQuiz.length) finish();
      else { S.q = copyQ(S.pack.finalQuiz[S.f.i]); S.fb = false; S.answered = false; S.lastRight = null; S.picked = null; }
    }
    render();
  }
  function onAnswer(i) {
    if (!S || S.answered || !S.q || i < 0 || i >= S.q.options.length) return;
    if (S.phase === 'final' && !S.fb) {
      S.answered = true; S.picked = i; S.lastRight = i === S.q.answer;
      if (S.lastRight) S.f.score++;
      S.fb = true; render(); return;
    }
    if (S.phase !== 'question') return;
    var c = concept();
    S.answered = true; S.picked = i;
    S.lastRight = i === S.q.answer;
    if (!S.lastRight) {
      S.tries++; S.level = 'simple';
      var e = errorsFor(S.id); e[c.id] = (e[c.id] || 0) + 1; setErrors(S.id, e);
      if (S.tries >= 2 && S.marked.indexOf(c.id) === -1) { S.marked.push(c.id); var L = lessonOf(S.id); if (L) reviewCard(L, c); }
    } else if (S.tries === 0) {
      var e2 = errorsFor(S.id);
      if (e2[c.id]) { delete e2[c.id]; setErrors(S.id, e2); }   // risposto giusto al primo colpo: l'errore è superato
    }
    S.phase = 'feedback';
    render();
  }
  function onClick(e) {
    var t = e.target.closest('[data-act],[data-opt]'); if (!t) return;
    if (t.hasAttribute('data-opt')) { onAnswer(parseInt(t.getAttribute('data-opt'), 10)); return; }
    var a = t.getAttribute('data-act');
    if (a === 'next') onNext();
    else if (a === 'oral') startOral();
    else if (a === 'oral-next') oralNext();
    else if (a === 'oral-send') oralAnswer();
    else if (a === 'oral-mic') toggleListen();
    else if (a === 'oral-repeat') speakOralNow();
    else if (a === 'prev') prev();
    else if (a === 'restart') { if (window.confirm('Ricominciare la lezione da capo?')) { stopSpeech(); stopListen(); open(S.id, { keep: true }); } }
    else if (a === 'open-map') {
      var ms = handMaps(S.id);
      if (ms.length && window.AlgorHand && window.AlgorHand.view) { try { window.AlgorHand.view(ms[0].id); } catch(e){window.VSLog&&VSLog.warn('tutor',e)} }
    }
    else if (a === 'go-fix') {
      // 41.86: dal percorso completato si passa alla sezione Fissa (riassunto o mappa a mano, unificati)
      var lid = S && S.id;
      close();
      if (lid && (window.AlgorHand || window.VSLabLoader)) {
        try { if (window.AlgorHand) window.AlgorHand.open({ lessonId: lid }); else if (window.VSLabLoader) window.VSLabLoader.openHand({ lessonId: lid }); } catch (e) { /* modulo non disponibile */ }
      }
    }
    else if (a === 'back') close();
    else quick(a);
  }

  function open(id, opts) {
    var L = lessonOf(id);
    if (!L) return false;
    // 41.17: ai Bambini il «Tutor» è la lezione passo-passo dei Bambini; l'interrogazione orale e le domande libere restano qui
    if (document.body.classList.contains('kids-on') && !(opts && (opts.oral || opts.keep)) && window.AlgorKids && window.AlgorKids.study) { try { if (window.AlgorKids.study(id)) return true; } catch (e) { /* ripiega sul Tutor */ } }
    var pack = getPack(id);
    S = { id: id, pack: pack, order: orderFor(id, pack), pos: 0, phase: 'explain', level: 'normal', tries: 0, marked: [], q: null, answered: false, lastRight: null, picked: null, pend: null, fb: false, f: { i: 0, score: 0 }, chat: [], thinking: false, voice: undefined, cur: '', spokeKey: '' };
    S.level = levelFor(concept());
    if (window.VSShell) { window.VSShell.hideLayers(); window.VSShell.setCurrent('toggle-tutor'); }
    document.body.classList.add('vs-tutor-on');
    try { if (window.VSCore.select) window.VSCore.select(id); } catch (e) { /* ok */ }
    render();
    if (opts && opts.oral) startOral();
    if (navigator.onLine !== false) requestAI(id).catch(function () { });
    return true;
  }
  function close() {
    var id = S && S.id;
    document.body.classList.remove('vs-tutor-on');
    stopSpeech(); stopListen();
    S = null;
    if (window.VSShell && window.VSShell.go) window.VSShell.go('home');
  }
  var lastKid = null, levelAt = 0;
  try {
    lastKid = kidOn();
    new MutationObserver(function () {
      // uscendo dal Tutor con la navigazione la sessione finisce e la voce si ferma
      var k = kidOn(), levelChanged = k !== lastKid;
      if (levelChanged) levelAt = Date.now();
      // il cambio di livello fa nascondere lo strato dalla shell (anche in un secondo giro di mutazioni): il percorso si conserva
      if (S && !document.body.classList.contains('vs-tutor-on')) { stopSpeech(); if (Date.now() - levelAt > 250) S = null; }
      if (S && document.body.classList.contains('vs-all-on')) stopSpeech(); // "Tutto" copre il Tutor: la voce tace
      if (levelChanged) { lastKid = k; if (S && document.body.classList.contains('vs-tutor-on')) render(); }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  } catch (e) { /* senza osservatore il livello si aggiorna alla prossima azione */ }
  try {
    window.VSCore.on('tutor-pack', function (d) { if (S && d && S.id === d.id) S.pend = getPack(d.id); });
  } catch (e) { /* VSCore assente: nessun pacchetto tardivo */ }


  window.VSTutor = { version: '41.11', back: back, config: config, engine: { buildLocalPack: buildLocalPack, validatePack: validatePack, answerFromLesson: answerFromLesson }, store: store, getPack: getPack, requestAI: requestAI, open: open, close: close, state: state, errorsFor: errorsFor, ask: ask, startOral: startOral, handMaps: handMaps };
})();
