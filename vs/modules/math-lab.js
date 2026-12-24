/* Vortex Study — Laboratorio Matematica/Geometria + Compito a mano (UI). Dipende da algor-math-engine.js (window.AMEngine) */
/* ===== AlgorMind v11 · Laboratorio Matematica + Compito a mano ===== */
(function () {
  'use strict';
  const E = window.AMEngine;
  const $ = id => document.getElementById(id);
  const esc = window.VSEsc;
  const kids = () => document.body.classList.contains('kids-on');
  const fmt = E.fmt;
  function toast(m) { try { if ((window.VSApp && typeof VSApp.toast === 'function')) return VSApp.toast(m); } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)} alert(m); }
  function tryDo(fn) { try { return fn(); } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)} }
  function reward(stars, xp, why) {
    tryDo(() => { if (kids() && window.AlgorKids) window.AlgorKids.addStars(stars, $('k-stars') || undefined); });
    tryDo(() => window.AlgorHub && window.AlgorHub.addXp(xp, why));
  }
  function parseJSON(t) {
    t = String(t || '').replace(/```json|```/gi, '');
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('json');
    return JSON.parse(t.slice(a, b + 1));
  }
  function hasAI() { try { return !!(window.AlgorAI && window.AlgorAI.effectiveKey()); } catch { return false; } }
  async function aiText(prompt, opts) {
    opts = opts || {};
    const AI = window.AlgorAI, key = AI && AI.effectiveKey();
    if (!key) throw new Error('NO_AI');
    const parts = [{ text: prompt }];
    (opts.images || []).forEach(im => parts.push({ inline_data: { mime_type: 'image/jpeg', data: im } }));
    const body = { contents: [{ parts }], generationConfig: { temperature: opts.temperature ?? 0.2, ...(opts.json ? { responseMimeType: 'application/json' } : {}) } };
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ('Errore ' + r.status));
    return ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || '').join('');
  }
  function makeModal(id, heroClass, title, sub) {
    const m = document.createElement('div');
    m.className = 'modal-backdrop av-modal'; m.id = id;
    m.innerHTML = `<div class="modal-card av-card" role="dialog" aria-modal="true" aria-labelledby="${id}-t">
      <div class="av-hero ${heroClass}"><button class="av-x" data-x aria-label="Chiudi">✕</button><h2 id="${id}-t">${title}</h2><p>${sub}</p><div class="hw-stepper" hidden></div></div>
      <div class="av-body"></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) closeModal(m); });
    return m;
  }
  function openModal(m) { m.classList.add('open'); }
  function closeModal(m) { m.classList.remove('open'); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)} }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const lb = $('am-lightbox'); if (lb && lb.classList.contains('open')) { lb.classList.remove('open'); return; }
    ['modal-hand', 'modal-mathlab'].forEach(id => { const m = $(id); if (m && m.classList.contains('open')) closeModal(m); });
  });

  /* ---------- Lightbox condiviso per le immagini ---------- */
  function zoom(src) {
    let lb = $('am-lightbox');
    if (!lb) { lb = document.createElement('div'); lb.id = 'am-lightbox'; lb.innerHTML = '<img alt="">'; lb.onclick = () => lb.classList.remove('open'); document.body.appendChild(lb); }
    let img = lb.querySelector('img'); if (!img) { img = document.createElement('img'); lb.appendChild(img); }
    img.src = src; lb.classList.add('open');
  }
  document.addEventListener('click', e => { const z = e.target.closest && e.target.closest('.am-zoomable'); if (z && z.src) { e.preventDefault(); zoom(z.src); } });

  /* =====================================================================
     LABORATORIO MATEMATICA E GEOMETRIA
     ===================================================================== */
  const ML = { el: null, parts: [], last: '' };
  const EXAMPLES = ['125 + 38 × 4', '2x + 5 = 17', 'x² − 5x + 6 = 0', 'x² − 4 ≥ 0', '2x − 3 < 5', '(x+2)/(x-8)<0', '(x-1)/(x+3)≥0', 'x + y = 5\n2x − y = 4', 'x − 2 ≥ 0\n6 + x > 0\nx² − 5x + 6 ≥ 0'];
  const ERR = {
    empty: 'Scrivi un’operazione, un’equazione, una disequazione o un problema di geometria.',
    div0: 'Non si può dividere per zero: controlla i numeri.',
    long: 'L’espressione è troppo lunga: dividila in parti più piccole.',
    nonlinear: 'Questa espressione non è un polinomio elementare (radicali, potenze non intere o prodotti tra incognite). Prova a riscriverla o usa il Tutor AI.',
    highdegree: 'Per ora risolvo equazioni e disequazioni fino al 2° grado. Per gradi superiori puoi usare il Tutor AI.',
    twovars: 'Ho trovato più di una lettera: per ora risolvo equazioni e disequazioni con una sola incognita.',
    sqrtneg: 'Non esiste la radice quadrata di un numero negativo.',
    syntax: 'Non riesco a leggerla bene. Controlla parentesi e segni, ad esempio: x² − 5x + 6 = 0 oppure 2x − 3 < 5.',
    unknown: 'Non l’ho riconosciuta come operazione, equazione, disequazione o figura geometrica. I problemi “a parole” li può affrontare il Tutor AI.'
  };

  function lbl(t, x, y, anchor, red) { return `<text x="${x}" y="${y}" text-anchor="${anchor || 'middle'}" font-size="15" font-weight="800" font-family="Inter,system-ui,sans-serif" fill="${red ? '#dc2626' : '#312e81'}">${esc(t)}</text>`; }
  function drawFig(shape, v, unit, askKey, opts) {
    opts = opts || {};
    const u = unit ? ' ' + unit : '';
    const L = k => (v[k] != null && k !== askKey) ? fmt(v[k]) + u : '?';
    const red = k => k === askKey || v[k] == null;
    const fill = 'url(#fg)', st = 'stroke="#4c1d95" stroke-width="3" stroke-linejoin="round"';
    let g = '';
    if (shape === 'rettangolo' || shape === 'quadrato') {
      const bb = shape === 'quadrato' ? 1 : Math.max(0.45, Math.min(2.4, (v.b || 1) / (v.h || 1)));
      let w = 220, h = 220 / bb; if (h > 140) { h = 140; w = h * bb; }
      const x = (340 - w) / 2, y = (200 - h) / 2 + 5;
      g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" ${st}/>`;
      const kb = shape === 'quadrato' ? 'l' : 'b', kh = shape === 'quadrato' ? 'l' : 'h';
      g += lbl(L(kb), 170, y + h + 22, 'middle', red(kb)) + lbl(L(kh), x + w + 10, y + h / 2 + 5, 'start', red(kh));
      if (opts.diag) g += `<line x1="${x}" y1="${y + h}" x2="${x + w}" y2="${y}" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="7 5"/>` + lbl('d = ?', x + w / 2 - 28, y + h / 2 - 8, 'middle', true);
    } else if (shape === 'triangolo') {
      if (v.c1 != null || v.c2 != null) {
        g += `<polygon points="70,170 270,170 70,50" fill="${fill}" ${st}/><path d="M70 150 h20 v20" fill="none" stroke="#4c1d95" stroke-width="2"/>`;
        g += lbl(L('c1'), 170, 192, 'middle', red('c1')) + lbl(L('c2'), 58, 115, 'end', red('c2')) + lbl('i = ?', 190, 100, 'start', true);
      } else if (v.a != null || v.b2 != null || v.c != null) {
        g += `<polygon points="50,170 290,170 200,45" fill="${fill}" ${st}/>`;
        g += lbl(L('a'), 120, 105, 'end', red('a')) + lbl(L('b2'), 260, 100, 'start', red('b2')) + lbl(L('c'), 170, 192, 'middle', red('c'));
      } else {
        g += `<polygon points="50,170 290,170 210,45" fill="${fill}" ${st}/><line x1="210" y1="45" x2="210" y2="170" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="7 5"/><path d="M210 152 h-16 v18" fill="none" stroke="#dc2626" stroke-width="2"/>`;
        g += lbl(L('b'), 170, 192, 'middle', red('b')) + lbl(L('h'), 218, 112, 'start', red('h'));
      }
    } else if (shape === 'cerchio') {
      g += `<circle cx="170" cy="105" r="80" fill="${fill}" ${st}/><circle cx="170" cy="105" r="3.5" fill="#4c1d95"/>`;
      if (opts.diam) g += `<line x1="90" y1="105" x2="250" y2="105" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="7 5"/>` + lbl('d = ' + fmt(opts.diam) + u, 170, 96, 'middle');
      g += `<line x1="170" y1="105" x2="250" y2="105" stroke="#dc2626" stroke-width="3"/>` + lbl('r = ' + (v.r != null && askKey !== 'r' ? fmt(v.r) + u : '?'), 212, opts.diam ? 128 : 96, 'middle', askKey === 'r' || v.r == null);
    } else if (shape === 'parallelogramma') {
      g += `<polygon points="30,170 230,170 310,50 110,50" fill="${fill}" ${st}/><line x1="110" y1="50" x2="110" y2="170" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="7 5"/>`;
      g += lbl(L('b'), 130, 192, 'middle', red('b')) + lbl(L('h'), 116, 118, 'start', red('h')) + lbl(L('l'), 285, 120, 'start', v.l == null && false);
    } else if (shape === 'rombo') {
      g += `<polygon points="170,25 280,105 170,185 60,105" fill="${fill}" ${st}/><line x1="170" y1="25" x2="170" y2="185" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="7 5"/><line x1="60" y1="105" x2="280" y2="105" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="7 5"/>`;
      g += lbl(L('d1'), 176, 70, 'start', red('d1')) + lbl(L('d2'), 120, 126, 'middle', red('d2'));
    } else if (shape === 'trapezio') {
      g += `<polygon points="30,170 310,170 250,50 90,50" fill="${fill}" ${st}/><line x1="250" y1="50" x2="250" y2="170" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="7 5"/>`;
      g += lbl(L('B'), 170, 192, 'middle', red('B')) + lbl(L('b'), 170, 40, 'middle', red('b')) + lbl(L('h'), 258, 118, 'start', red('h'));
    }
    return `<svg viewBox="0 0 340 210" role="img" aria-label="Figura: ${esc(shape)}"><defs><linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ddd6fe"/><stop offset="1" stop-color="#a5f3fc"/></linearGradient></defs>${g}</svg>`;
  }

  function shiftRefs(line, off) { return line.replace(/passo (\d+)\]/g, (m, n) => 'passo ' + (+n + off) + ']'); }
  function calcSteps(sol, off) {
    const out = [];
    if (!sol.steps.length) return out;
    sol.steps.forEach((st, i) => {
      const g = E.stepGuide(st, i, sol.steps.length);
      out.push({ h: shiftRefs(g.line, off), why: g.why, detail: st.detail || null, dn: 0 });
    });
    return out;
  }
  const roundFinal = (v, pi) => pi ? Math.round(v * 100) / 100 : v;

  function buildParts(r) {
    const parts = [];
    if (r.type === 'expr') {
      const steps = [{ h: 'Leggi l’espressione', body: `<code>${esc(r.start)}</code>`, why: r.steps.length > 1 ? 'Ordine: prima le parentesi, poi le potenze, poi × e ÷, infine + e −.' : 'C’è una sola operazione da fare.' }];
      calcSteps(r, 1).forEach(s => steps.push(s));
      steps.push({ h: 'Scrivi il risultato', why: 'Rileggi: il numero ha senso rispetto ai numeri di partenza?' });
      const lines = r.chain.map((c, i) => i ? '= ' + c : c);
      parts.push({ kind: 'expr', title: 'Espressione', steps, lines, final: 'Risultato: ' + fmt(r.value), value: r.value, tol: 0.0051 });
    } else if (r.type === 'eq') {
      const deg = r.degree != null ? r.degree : (r.a !== 0 ? 1 : 0);
      const steps = [{ h: 'Riconosci l’incognita', body: `L’incognita è <b>${esc(r.v)}</b>. L’uguale divide l’equazione in due membri.` + (deg >= 2 ? ` È un’equazione di <b>${deg}° grado</b>.` : '') }];
      if (r.needSimplify) steps.push({ h: 'Semplifica ogni membro', why: 'Svolgi le parentesi e fai i calcoli dove puoi, senza spostare ancora nulla.' });
      if (deg === 0) {
        steps.push({ h: 'Osserva cosa resta', why: 'Se le x si annullano restano solo numeri: puoi dire se l’uguaglianza è sempre vera o mai vera.' });
      } else if (deg === 1) {
        steps.push({ h: 'Porta le ' + r.v + ' da una parte e i numeri dall’altra', why: 'Quando un termine attraversa l’uguale cambia segno (si usa l’operazione inversa).' });
        if (r.a !== 1 && r.a !== -1) steps.push({ h: 'Isola ' + r.v, why: 'Dividi entrambi i membri per il numero che moltiplica ' + r.v + '.' });
        else if (r.a === -1) steps.push({ h: 'Isola ' + r.v, why: 'Cambia segno a entrambi i membri.' });
        steps.push({ h: 'Verifica', why: 'Sostituisci il valore trovato nell’equazione di partenza: i due membri devono dare lo stesso numero.' });
      } else if (deg === 2) {
        steps.push({ h: 'Porta tutto a sinistra (= 0)', why: 'Si ottiene la forma standard ax² + bx + c = 0.' });
        steps.push({ h: 'Calcola il discriminante Δ = b² − 4ac', why: 'Il segno di Δ dice quanti soluzioni reali ci sono: Δ > 0 due, Δ = 0 una (doppia), Δ < 0 nessuna.' });
        steps.push({ h: 'Applica la formula risolutiva', why: r.v + ' = (−b ± √Δ) ÷ (2a)' });
        steps.push({ h: 'Verifica', why: 'Sostituisci ogni soluzione nell’equazione di partenza.' });
      }
      const vals = r.values && r.values.length ? r.values : (r.value != null ? [r.value] : []);
      parts.push({ kind: 'eq', title: deg >= 2 ? 'Equazione di ' + deg + '° grado' : 'Equazione', steps, lines: r.chain, final: r.answer, value: r.value, values: vals, v: r.v, tol: 0.0051, degree: deg });
    } else if (r.type === 'ineq') {
      const deg = r.degree != null ? r.degree : 1;
      const steps = [{ h: 'Riconosci l’incognita e il senso', body: `L’incognita è <b>${esc(r.v)}</b>. Il segno è <b>${esc(r.op)}</b>.` + (deg >= 2 ? ` Disequazione di <b>${deg}° grado</b>.` : '') }];
      steps.push({ h: 'Porta tutto a sinistra', why: 'Si ottiene un polinomio confrontato con zero: più facile studiare il segno.' });
      if (deg === 1) {
        steps.push({ h: 'Isola l’incognita', why: 'Ricorda: se dividi o moltiplichi per un numero negativo, il senso della disequazione si inverte.' });
      } else if (deg === 2) {
        steps.push({ h: 'Trova le radici del trinomio (se esistono)', why: 'Calcola Δ e, se Δ ≥ 0, le radici con la formula risolutiva.' });
        steps.push({ h: 'Studio del segno', why: 'La parabola è rivolta in alto se a > 0, in basso se a < 0. Il trinomio ha il segno di a fuori dalle radici e il segno opposto tra le radici.' });
      }
      steps.push({ h: 'Scrivi l’insieme delle soluzioni', why: 'Usa intervalli: parentesi tonde se l’estremo è escluso, quadre se è incluso.' });
      parts.push({ kind: 'ineq', title: deg >= 2 ? 'Disequazione di ' + deg + '° grado' : 'Disequazione', steps, lines: r.chain, final: r.answer, interval: r.interval, roots: r.roots || [], v: r.v, tol: 0.0051, degree: deg });
    } else if (r.type === 'ineqsys') {
      const steps = [
        { h: 'Leggi il sistema', body: `Ci sono <b>${(r.parts && r.parts.length) || 'più'} disequazioni</b> nella stessa incognita <b>${esc(r.v)}</b>.` },
        { h: 'Risolvi ogni disequazione', why: 'Trova l’intervallo di soluzioni di ciascuna, come se fosse da sola.' },
        { h: 'Fai l’intersezione', why: 'Restano solo i valori di x che soddisfano TUTTE le disequazioni insieme.' },
        { h: 'Scrivi l’insieme finale', why: 'Usa intervalli o il simbolo ∅ se non c’è nessun valore comune.' }
      ];
      parts.push({ kind: 'ineqsys', title: 'Sistema di disequazioni', steps, lines: r.chain, final: r.answer, interval: r.interval, v: r.v, tol: 0.0051 });
    } else if (r.type === 'sys') {

      const vars = r.vars || [];
      const steps = [
        { h: 'Riconosci le incognite', body: `Le incognite sono <b>${vars.map(esc).join('</b> e <b>')}</b>. Hai due equazioni e due incognite.` },
        { h: 'Scrivi il sistema in forma normale', why: 'Porta ogni equazione nella forma ax + by = c.' },
        { h: 'Calcola il determinante D', why: 'D = a₁b₂ − a₂b₁. Se D ≠ 0 c’è una sola soluzione.' },
        { h: 'Calcola Dx e Dy', why: 'Dx e Dy si ottengono sostituendo la colonna dei termini noti.' },
        { h: 'Trova le soluzioni', why: 'x = Dx ÷ D  e  y = Dy ÷ D (con i nomi delle tue lettere).' },
        { h: 'Verifica', why: 'Sostituisci i valori in entrambe le equazioni di partenza.' }
      ];
      const vals = r.values || {};
      const valList = vars.map(v => vals[v]).filter(v => v != null);
      parts.push({ kind: 'sys', title: 'Sistema lineare', steps, lines: r.chain, final: r.answer, values: valList, vars, vmap: vals, tol: 0.0051 });
    } else if (r.type === 'geo') {

      r.parts.forEach(p => {
        const steps = [
          { h: 'Leggi il problema', body: `<b>Figura:</b> ${esc(r.shape)}<br><b>Dati:</b> ${p.data.map(esc).join(' · ') || '—'}<br><b>Cerco:</b> ${esc(p.ask)}` + (r.dNote ? `<br><span class="av-note">Il diametro è ${fmt(r.dNote.d)}: il raggio è la metà.</span>` : '') },
          { h: 'Scegli la formula', body: `<span class="ml-formula">${esc(p.f)}</span>`, why: p.why },
          { h: 'Sostituisci i numeri', body: `<span class="ml-formula">${esc(p.subst)}</span>`, why: 'Al posto delle lettere scrivi i numeri del problema (con le parentesi, se servono).' }
        ];
        calcSteps(p.sol, 3).forEach(s => steps.push(s));
        steps.push({ h: 'Scrivi il risultato con l’unità', body: `Si misura in <b>${esc(p.unitR)}</b>.` + (p.usesPi ? ' Uso π ≈ 3,14, come a scuola.' : ''), why: 'Controlla: il numero ha senso per la figura?' });
        const lines = [p.subst]; p.sol.chain.slice(1).forEach(c => lines.push('= ' + c));
        const val = roundFinal(p.sol.value, p.usesPi);
        const sym = p.inv ? p.ask : p.sym;
        parts.push({ kind: 'geo', f: p.f, unitR: p.unitR, title: p.title, steps, lines, final: `${sym} = ${fmt(val)} ${p.unitR}`.trim(), value: p.sol.value, tol: (p.usesPi || p.sol.usesSqrt) ? Math.abs(p.sol.value) * 0.012 + 0.011 : 0.0051, fig: drawFig(r.shape, r.dims, r.unit, p.askKey || null, { diag: /diagonale/i.test(p.title), diam: r.dNote && r.dNote.d }) });
      });
    }
    return parts;
  }


  const FORM_POOL = ["A = ((B + b) × h) ÷ 2", "A = (D × d) ÷ 2", "A = (b × h) ÷ 2", "A = b × h", "A = l × l", "A = π × r²", "C = 2 × π × r", "P = 2 × (b + h)", "P = 2 × (b + l)", "P = 4 × l", "P = l₁ + l₂ + l₃", "b = 2 × A ÷ h", "b = A ÷ h", "b = P ÷ 2 − h", "d = √(b² + h²)", "d = √(l² + l²)", "h = 2 × A ÷ b", "h = A ÷ b", "h = P ÷ 2 − b", "i = √(c₁² + c₂²)", "l = P ÷ 4", "l = √A", "r = C ÷ (2 × π)", "r = √(A ÷ π)"];
  const mqHash = n => { let h = 7 * (n + 3); return () => (h = (h * 9301 + 49297) % 233280) / 233280; };
  function mqBuild(p, i) {
    if (p.kind !== 'geo' || !p.f) return null;
    const rnd = mqHash(i + p.f.length);
    const sameSym = FORM_POOL.filter(x => x !== p.f && x[0] === p.f[0]);
    const other = FORM_POOL.filter(x => x !== p.f && x[0] !== p.f[0]);
    const pick = a => a.splice(Math.floor(rnd() * a.length), 1)[0];
    const d = [];
    while (d.length < 2 && (sameSym.length || other.length)) d.push(sameSym.length ? pick(sameSym) : pick(other));
    const fo = d.concat([p.f]); const fs = Math.floor(rnd() * fo.length); [fo[fo.length - 1], fo[fs]] = [fo[fs], fo[fo.length - 1]];
    const base = String(p.unitR || '').replace(/[²³]/g, '').trim();
    const uo = [base, base + '²', base + '³'].filter(Boolean);
    return { f: { opts: fo, ok: fo.indexOf(p.f), done: false, tries: 0 }, u: { opts: uo, ok: Math.max(0, uo.indexOf(String(p.unitR || '').trim())), done: false, tries: 0 } };
  }
  function mqHTML(p, i) {
    p.mq = mqBuild(p, i); if (!p.mq) return '';
    const q = (k, title) => `<div class="mq-q"><div>${title}</div><div class="av-chips">${p.mq[k].opts.map((o, j) => `<button type="button" class="av-chip" data-mq="${i}:${k}:${j}">${esc(o)}</button>`).join('')}</div><div class="ml-fb" data-mqfb="${i}:${k}" aria-live="polite"></div></div>`;
    return `<div class="av-box tint ml-mq"><div class="av-h">🧭 Prima prova tu</div><p class="av-note" style="margin:0">Non ti do subito la strada: scegli tu, poi guarda i passi.</p>${q('f', '1) Quale formula useresti?')}${q('u', '2) In che unità di misura sarà il risultato?')}</div>`;
  }
  function mlQuestion(btn) {
    const [i, k, j] = btn.dataset.mq.split(':'), p = ML.parts[+i], q = p && p.mq && p.mq[k]; if (!q) return;
    const fb = document.querySelector(`[data-mqfb="${i}:${k}"]`); p.tried = true;
    if (+j === q.ok) {
      q.done = true; btn.classList.add('right');
      document.querySelectorAll(`[data-mq^="${i}:${k}:"]`).forEach(b => { b.disabled = true; });
      fb.className = 'ml-fb ok';
      fb.textContent = k === 'f' ? '✔ Esatto. ' + ((p.steps[1] && p.steps[1].why) || '') : '✔ Giusto. Una lunghezza si misura in cm, una superficie in cm², un volume in cm³.';
      if (!q.rewarded) { q.rewarded = true; reward(1, 2, 'laboratorio matematica'); }
    } else {
      q.tries++; btn.disabled = true; fb.className = 'ml-fb no';
      fb.textContent = k === 'f'
        ? (q.tries === 1 ? 'Non ancora. Indizio: guarda che cosa cerchi (area, perimetro, lato…) e quali dati hai.' : 'Ancora no. Pensa alla figura: come si riempie o come si percorre il suo contorno?')
        : (q.tries === 1 ? 'Non ancora. Indizio: la lunghezza è una linea, l’area una superficie, il volume uno spazio.' : 'Ancora no. Quante dimensioni ha quel tipo di grandezza: 1, 2 o 3?');
    }
  }
  function mlStepCheck(i) {
    const p = ML.parts[i], inp = document.querySelector(`[data-stpin="${i}"]`), fb = document.querySelector(`[data-stpfb="${i}"]`);
    let raw = String(inp.value || '').trim(); if (!raw) { fb.className = 'ml-fb'; fb.textContent = 'Scrivi un tuo passaggio, per esempio un calcolo o un’equazione.'; return; }
    p.tried = true;
    if (p.kind !== 'eq') { const mm = raw.match(/^\s*[A-Za-zπ₁₂]{1,3}\s*=\s*([^=]+)$/); if (mm) raw = mm[1]; }
    let r; try { r = E.analyze(raw); } catch (e) { r = { error: 1 }; }
    if (!r || r.error || r.value == null) { fb.className = 'ml-fb no'; fb.textContent = 'Non riesco a leggerlo: usa numeri, + − × ÷, parentesi e, se serve, x.'; return; }
    const tol = Math.max(p.tol || 0.0051, 1e-9), diff = r.value - p.value;
    if (Math.abs(diff) <= tol) {
      fb.className = 'ml-fb ok'; fb.textContent = '✔ Passaggio corretto: il valore è quello giusto. Puoi proseguire da qui.';
      if (!p.stepRewarded) { p.stepRewarded = true; reward(1, 2, 'laboratorio matematica'); }
    } else {
      fb.className = 'ml-fb no';
      fb.textContent = 'Qui qualcosa non torna: ' + (diff > 0 ? 'il valore che ottieni è più grande del previsto.' : 'il valore che ottieni è più piccolo del previsto.') + ' Controlla segni, ordine delle operazioni e che sia lo stesso problema. Nessuna fretta: puoi chiedere il passo successivo.';
    }
  }
  function stepHTML(p, i) {
    if (p.value == null) return '';
    return `<div class="av-box"><div class="av-h">✏️ Controlla un tuo passaggio</div><div class="ml-try"><input class="av-input" autocomplete="off" placeholder="Scrivi un tuo passaggio, es. 8 × 5" aria-label="Un tuo passaggio" data-stpin="${i}"><button class="av-btn soft" data-stp="${i}">Controlla</button></div><div class="ml-fb" data-stpfb="${i}" aria-live="polite"></div></div>`;
  }

  function partHTML(p, i) {
    return `<section class="ml-part" data-i="${i}" aria-label="${esc(p.title)}">
      <h3>${esc(p.title)}</h3>
      ${p.fig ? `<div class="ml-fig">${p.fig}</div>` : ''}
      ${mqHTML(p, i)}
      <ol class="ml-steps" id="ml-steps-${i}"></ol>
      <div class="av-row"><button class="av-btn ghost" data-next="${i}">Prossimo passo ▸</button><button class="av-btn ghost" data-all="${i}">Mostra tutti i passi</button></div>
      ${(p.value != null || (p.values && p.values.length === 1)) ? `<div class="av-box tint"><div class="av-h">Prova tu</div><div class="ml-try"><input class="av-input" inputmode="decimal" autocomplete="off" placeholder="Scrivi il tuo risultato" aria-label="Il tuo risultato" data-ans="${i}"><button class="av-btn soft" data-chk="${i}">Controlla</button></div><div class="ml-fb" data-fb="${i}" aria-live="polite"></div></div>` : (p.values && p.values.length > 1 ? `<div class="av-box tint"><div class="av-h">Due soluzioni</div><p class="av-note" style="margin:0">Controlla i passi e poi apri la soluzione: ci sono due valori.</p></div>` : '')}
      ${stepHTML(p, i)}
      <div class="av-row"><button class="av-btn warm" data-sol="${i}">👁 Mostra la soluzione</button></div>
      <div id="ml-sol-${i}"></div></section>`;
  }
  function detHTML(i, k, s) {
    const N = s.detail.length, n = s.dn || 0;
    if (!n) return `<div class="av-row" style="margin-top:8px"><button class="av-btn soft" data-det="${i}:${k}">Mostra il calcolo passo dopo passo ▸</button></div>`;
    const lineH = l => typeof l === 'string' ? `<div class="dl">${l}</div>` : `<div class="dl lv${l.lv || 0}">${l.t}</div>`;
    const body = s.detail.slice(0, n).map((g, j) => `${g.sec ? `<div class="det-sec">${g.sec}</div>` : ''}<div class="det-g"><b>${esc(g.h)}</b>${g.lines.map(lineH).join('')}</div>`).join('');
    const more = n < N ? `<div class="av-row" style="margin-top:8px"><button class="av-btn soft" data-det="${i}:${k}">Prossimo passaggio ▸ <small>(${n}/${N})</small></button><button class="av-btn ghost" data-detall="${i}:${k}">Mostra tutto</button></div>` : '';
    return `<div class="ml-det">${body}</div>${more}`;
  }
  function paintSteps(i) {
    const p = ML.parts[i], ol = $('ml-steps-' + i); if (!ol) return;
    ol.innerHTML = p.steps.slice(0, p.shown).map((s, k) => `<li class="ml-step${s.detail ? ' has-det' : ''}"><span class="n">${k + 1}</span><div class="ml-step-main"><b class="h">${esc(s.h)}</b>${s.body ? `<div class="bd">${s.body}</div>` : ''}${s.why ? `<div class="why">${esc(s.why)}</div>` : ''}${s.detail ? detHTML(i, k, s) : ''}</div></li>`).join('');
    const nx = document.querySelector(`[data-next="${i}"]`), al = document.querySelector(`[data-all="${i}"]`);
    if (nx) nx.disabled = p.shown >= p.steps.length;
    if (al) al.disabled = p.shown >= p.steps.length;
  }

  function mlRun(text) {
    const out = $('ml-out'); ML.parts = [];
    const r = E.analyze(text);
    if (r.error) {
      const msg = r.msg || ERR[r.error] || ERR.syntax;
      const aiOk = ['unknown', 'syntax', 'nonlinear', 'twovars', 'highdegree'].includes(r.error);
      out.innerHTML = `<div class="av-box warn">${esc(msg)}</div>` + (aiOk ? `<div class="av-row" style="margin-top:10px"><button class="av-btn" id="ml-ai">🤖 Chiedi al Tutor AI</button><span class="av-note">${hasAI() ? 'Userà il motore AI scelto in “Motore AI”.' : 'Serve un motore AI: apri Esporta → “Scegli il motore AI”.'}</span></div>` : '');
      const b = $('ml-ai'); if (b) b.onclick = () => mlAI(text);
      return;
    }
    ML.parts = buildParts(r).map(p => ({ ...p, shown: 1, rewarded: false }));
    out.innerHTML = ML.parts.map(partHTML).join('') + (r.warn && r.warn.length ? `<div class="av-box warn">${r.warn.map(esc).join('<br>')}</div>` : '');
    ML.parts.forEach((_, i) => paintSteps(i));
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function mlAI(text) {
    const out = $('ml-out'); out.innerHTML = '<div class="av-box tint"><span class="hw-spin"></span> Il Tutor sta preparando il procedimento…</div>';
    try {
      const prompt = `Sei un tutor di matematica per la scuola italiana. Aiuta a risolvere il problema SENZA dare subito la soluzione.
Rispondi SOLO con JSON valido con questi campi:
{"richiesta":"cosa si chiede, in una frase","dati":["dato 1","dato 2"],"passi":["cosa fare, spiegato in modo semplice"],"calcolo":["righe di calcolo CON i risultati"],"risposta":"frase finale con risultato e unità","valore":numero oppure null}
Regole: massimo 7 passi; i "passi" spiegano COSA fare e PERCHÉ ma NON contengono risultati di calcoli né la risposta; i risultati stanno solo in "calcolo" e "risposta". Linguaggio semplice. Se il testo non è un problema di matematica rispondi con {"errore":"non è un problema di matematica"}.
PROBLEMA: """${text.slice(0, 8000)}"""`;
      const j = parseJSON(await aiText(prompt, { json: true }));
      if (j.errore) { out.innerHTML = `<div class="av-box warn">${esc(j.errore)}</div>`; return; }
      const steps = [{ h: 'Leggi il problema', body: `<b>Cerco:</b> ${esc(j.richiesta || '')}<br><b>Dati:</b> ${(j.dati || []).map(esc).join(' · ')}` }].concat((j.passi || []).slice(0, 8).map((s, i) => ({ h: 'Passo ' + (i + 1), body: esc(s) })));
      const val = typeof j.valore === 'number' ? j.valore : null;
      ML.parts = [{ title: 'Problema (Tutor AI)', steps, lines: (j.calcolo || []).map(String), final: String(j.risposta || ''), value: val, tol: val != null ? Math.abs(val) * 0.01 + 0.01 : 0, shown: 1, rewarded: false }];
      out.innerHTML = ML.parts.map(partHTML).join('') + '<p class="av-note">Procedimento generato dall’AI: ricontrolla sempre i calcoli.</p>';
      paintSteps(0);
    } catch (e) {
      out.innerHTML = `<div class="av-box err">${e.message === 'NO_AI' ? 'Nessun motore AI attivo: scegline uno in Esporta → “Scegli il motore AI”.' : 'Il Tutor AI non ha risposto (' + esc(e.message) + '). Riprova tra poco.'}</div>`;
    }
  }

  function mlCheck(i) {
    const p = ML.parts[i], inp = document.querySelector(`[data-ans="${i}"]`), fb = document.querySelector(`[data-fb="${i}"]`);
    const raw = String(inp.value || '').replace(/[−–]/g, '-').replace(',', '.');
    const m = raw.match(/-?\d+(?:\.\d+)?/);
    if (!m) { fb.className = 'ml-fb'; fb.textContent = 'Scrivi un numero.'; return; }
    p.tried = true;
    const target = p.value != null ? p.value : (p.values && p.values.length === 1 ? p.values[0] : null);
    if (target == null) { fb.className = 'ml-fb'; fb.textContent = 'Apri la soluzione: ci sono più valori da controllare.'; return; }
    const v = parseFloat(m[0]), diff = Math.abs(v - target);
    if (diff <= p.tol) {
      fb.className = 'ml-fb ok'; fb.textContent = '✔ Esatto! Il risultato è ' + fmt(target) + '.' + (kids() ? ' ⭐' : '');
      fb.scrollIntoView({ block: 'nearest' });
      if (!p.rewarded) { p.rewarded = true; reward(1, 4, 'laboratorio matematica'); }
    } else if (diff <= Math.abs(target) * 0.12 + 0.2) {
      fb.className = 'ml-fb no'; fb.textContent = 'Ci sei quasi: controlla l’ultimo calcolo e riprova.';
    } else {
      fb.className = 'ml-fb no'; fb.textContent = 'Non ancora. Rileggi i passi (anche uno alla volta) e riprova: la soluzione è qui se serve.';
    }
  }
  function mlSolution(i) {
    const p = ML.parts[i], box = $('ml-sol-' + i);
    if (!p.tried && !p.nudged && !box.innerHTML) { p.nudged = true; box.dataset.nudge = '1'; box.innerHTML = '<div class="av-box warn">Prima prova tu: rispondi alle domande qui sopra o scrivi un tuo passaggio. Se vuoi comunque vedere la soluzione, tocca di nuovo il pulsante.</div>'; return; }
    if (box.dataset.nudge) { delete box.dataset.nudge; box.innerHTML = ''; }
    if (box.innerHTML) { box.innerHTML = ''; document.querySelector(`[data-sol="${i}"]`).textContent = '👁 Mostra la soluzione'; return; }
    let extra = '';
    if (p.kind === 'ineqsys' && p.interval) {
      extra = `<div class="ml-interval">${esc(p.interval)}</div>`;
    } else if (p.kind === 'sys' && p.vmap) {
      extra = `<div class="ml-roots">${Object.keys(p.vmap).map(k => `<span class="ml-root">${esc(k)} = ${fmt(p.vmap[k])}</span>`).join('')}</div>`;
    } else if (p.values && p.values.length > 1) {
      extra = `<div class="ml-roots">${p.values.map((v, j) => `<span class="ml-root">${esc(p.v || 'x')}<sub>${j + 1}</sub> = ${fmt(v)}</span>`).join('')}</div>`;
    } else if (p.interval) {
      extra = `<div class="ml-interval">${esc(p.interval)}</div>`;
    }
    box.innerHTML = `<div class="ml-sol" role="status">${p.lines.map(l => `<div class="ml-line">${esc(l)}</div>`).join('')}${extra}<span class="fin">${esc(p.final)}</span></div>`;
    document.querySelector(`[data-sol="${i}"]`).textContent = '🙈 Nascondi la soluzione';
  }

  const mlKeys = (list, cls) => `<div class="ml-grid ${cls || ''}">${list.map(([k, n]) => `<button type="button" class="ml-key" data-k="${k}" aria-label="${n}"><b>${k}</b><small>${n}</small></button>`).join('')}</div>`;
  const mlPad = () => `<h3 class="ml-h">Operazioni</h3>${mlKeys([['+', 'più'], ['−', 'meno'], ['×', 'per'], ['÷', 'diviso'], ['=', 'uguale'], [',', 'virgola'], ['x', 'incognita']])}
    <h3 class="ml-h">Parentesi</h3>${mlKeys([['(', 'tonda'], [')', 'chiudi'], ['[', 'quadra'], [']', 'chiudi'], ['{', 'graffa'], ['}', 'chiudi']], 'six')}
    <h3 class="ml-h">Potenze e radici</h3>${mlKeys([['²', 'quadrato'], ['³', 'cubo'], ['^', 'potenza'], ['√', 'radice'], ['π', 'pi greco']])}
    <details class="ml-sci"><summary>Simboli scientifici</summary>${mlKeys([['%', 'per cento'], ['!', 'fattoriale'], ['±', 'più o meno'], ['≠', 'diverso'], ['≈', 'circa'], ['<', 'minore'], ['>', 'maggiore'], ['≤', 'min. uguale'], ['≥', 'magg. uguale'], ['∞', 'infinito'], ['°', 'gradi'], ['α', 'alfa'], ['β', 'beta'], ['θ', 'theta'], ['Δ', 'delta'], ['Σ', 'somma'], ['∫', 'integrale'], ['sin(', 'seno'], ['cos(', 'coseno'], ['tan(', 'tangente'], ['log(', 'logaritmo'], ['ln(', 'log. naturale']])}</details>`;

  /* ---------- Operazioni da foto: AI se c'è, altrimenti OCR sul telefono ---------- */
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const r = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
      img.src = url;
    });
  }
  const opLines = list => list.map(t => String(t || '').trim().replace(/^(?:\d{1,2}[).]|[a-h]\))\s+/i, '').replace(/\s*=\s*[?_.…]*$/, ''))
    .filter(t => t.length > 2 && t.length < 200 && /\d/.test(t) && /[+\-−×÷*:^=√²³]|area|perimetro|volume/i.test(t)).slice(0, 12);
  async function readPhoto(file) {
    const c = await shrink(file);
    if (hasAI()) {
      try {
        const t = await aiText('Trascrivi le operazioni, espressioni, equazioni o problemi di geometria presenti nella foto, senza risolverli. Mantieni esattamente parentesi tonde, quadre e graffe. Usa × ÷ − ² ³ √. Rispondi solo in JSON: {"operazioni":["..."]}', { images: [c.toDataURL('image/jpeg', 0.85).split(',')[1]], json: true, temperature: 0 });
        const found = opLines(parseJSON(t).operazioni || []);
        if (found.length) return found;
      } catch (e) { window.VSLog && VSLog.warn('math-lab', e); }
    }
    await window.VSScanLogic.loadTesseract();
    const out = await window.Tesseract.recognize(c, 'ita');
    return opLines(out.data.text.split('\n'));
  }
  async function mlPhoto(input) {
    const file = input.files && input.files[0]; input.value = ''; if (!file) return;
    const box = $('ml-found');
    box.innerHTML = '<p class="av-note" role="status">Leggo la foto…</p><div class="ml-skel"></div><div class="ml-skel"></div>';
    try {
      const found = await readPhoto(file);
      box.innerHTML = found.length
        ? `<p class="av-note">Tocca l’operazione da svolgere, poi controlla che sia uguale alla foto.</p>${found.map(f => `<button type="button" class="ml-op" data-op="${esc(f)}">${esc(f)}</button>`).join('')}`
        : '<div class="av-box warn">Non ho trovato operazioni. Inquadra da vicino, con buona luce, oppure scrivile con i tasti.</div>';
    } catch (e) {
      window.VSLog && VSLog.warn('math-lab', e);
      box.innerHTML = '<div class="av-box warn">Non riesco a leggere la foto. Controlla la connessione e riprova.</div>';
    }
  }

  function mlEnsure() {
    if (ML.el) return ML.el;
    const m = makeModal('modal-mathlab', '', '🧮 Laboratorio Matematica e Geometria', 'Scrivi un’operazione, un’equazione, una disequazione (anche di 2° grado) o un problema di geometria. Ti guido un passo alla volta: la soluzione compare solo quando la chiedi.');
    const body = m.querySelector('.av-body');
    body.innerHTML = `<div class="ml-photo">
        <label class="ml-shot main"><span aria-hidden="true">📷</span>Fotografa<input type="file" accept="image/*" capture="environment" id="ml-cam"></label>
        <label class="ml-shot"><span aria-hidden="true">🖼️</span>Scegli una foto<input type="file" accept="image/*" id="ml-file"></label></div>
      <div id="ml-found" aria-live="polite"></div>
      <label class="av-label" for="ml-in">Oppure scrivi il problema</label>
      <textarea class="av-input" id="ml-in" rows="3" placeholder="Sistema: una disequazione per riga (es. x-2≥0)" autocomplete="off" spellcheck="false"></textarea>
      <div class="av-row"><button type="button" class="av-btn ghost" data-del>⌫ Cancella un carattere</button></div>
      <div id="ml-keys">${mlPad()}</div>
      <div class="av-row"><button class="av-btn" id="ml-go">▶ Guidami</button><button class="av-btn ghost" id="ml-clear">Pulisci</button></div>
      <details class="ml-sci"><summary>Prova con un esempio</summary><div class="av-chips" id="ml-ex">${EXAMPLES.map(x => `<button type="button" class="av-chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div></details>
      <div id="ml-out" aria-live="polite"></div>`;
    const ta = $('ml-in');
    body.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.k) { const s = ta.selectionStart ?? ta.value.length, en = ta.selectionEnd ?? s; ta.value = ta.value.slice(0, s) + t.dataset.k + ta.value.slice(en); ta.selectionStart = ta.selectionEnd = s + t.dataset.k.length; }
      else if (t.dataset.del != null) { const en = ta.selectionEnd, s = ta.selectionStart === en ? Math.max(0, en - 1) : ta.selectionStart; ta.setRangeText('', s, en, 'end'); }
      else if (t.dataset.op != null) { ta.value = t.dataset.op; $('ml-out').innerHTML = ''; ta.scrollIntoView({ block: 'center' }); }
      else if (t.dataset.ex) { ta.value = t.dataset.ex; mlRun(ta.value); }
      else if (t.id === 'ml-go') mlRun(ta.value);
      else if (t.id === 'ml-clear') { ta.value = ''; $('ml-out').innerHTML = ''; ta.focus(); }
      else if (t.dataset.det != null || t.dataset.detall != null) {
        const [pi, k] = (t.dataset.det ?? t.dataset.detall).split(':').map(Number), st = ML.parts[pi].steps[k];
        st.dn = t.dataset.detall != null ? st.detail.length : Math.min(st.detail.length, (st.dn || 0) + 1); paintSteps(pi);
        const lst = document.querySelectorAll('#ml-steps-' + pi + ' .det-g'); if (lst.length) lst[lst.length - 1].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      else if (t.dataset.next != null) { const i = +t.dataset.next; ML.parts[i].shown = Math.min(ML.parts[i].steps.length, ML.parts[i].shown + 1); paintSteps(i); }
      else if (t.dataset.all != null) { const i = +t.dataset.all; ML.parts[i].shown = ML.parts[i].steps.length; paintSteps(i); }
      else if (t.dataset.mq != null) mlQuestion(t);
      else if (t.dataset.stp != null) mlStepCheck(+t.dataset.stp);
      else if (t.dataset.chk != null) mlCheck(+t.dataset.chk);
      else if (t.dataset.sol != null) mlSolution(+t.dataset.sol);
    });
    // i tasti dell'app non aprono né chiudono la tastiera del telefono
    body.addEventListener('pointerdown', e => { if (e.target.closest('[data-k],[data-del]')) e.preventDefault(); });
    $('ml-cam').onchange = e => mlPhoto(e.target); $('ml-file').onchange = e => mlPhoto(e.target);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) { e.preventDefault(); mlRun(ta.value); } });
    body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.stpin != null) { e.preventDefault(); mlStepCheck(+e.target.dataset.stpin); return; } if (e.key === 'Enter' && e.target.dataset && e.target.dataset.ans != null) { e.preventDefault(); mlCheck(+e.target.dataset.ans); } });
    ML.el = m; return m;
  }
  window.AlgorMath = {
    open(text) { const m = mlEnsure(); openModal(m); const ta = $('ml-in'); if (text) { ta.value = text; mlRun(text); } setTimeout(() => ta.focus(), 120); },
    analyze: E.analyze
  };

  /* =====================================================================
     COMPITO A MANO: riassunto o mappa scritti a mano → foto → Tutor
     ===================================================================== */
  const HW_KEY = 'algormind_handwork_v1';
  const HW = {
    load() { try { return JSON.parse(localStorage.getItem(HW_KEY) || '[]'); } catch { return []; } },
    save(a) {
      for (const keepThumbs of [60, 12, 4, 0]) {
        const b = a.slice(0, 60).map((x, i) => i < keepThumbs ? x : { ...x, thumb: '' });
        try { localStorage.setItem(HW_KEY, JSON.stringify(b)); return true; } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)}
      }
      return false;
    },
    forLesson(id) { return this.load().filter(x => x.lessonId === id); }
  };
  const lessonsList = () => { try { return window.AlgorScanner.getLessons() || []; } catch { return []; } };
  const lessonById = id => lessonsList().find(x => x.id === id);

  const H = { el: null, step: 1, lessonId: '', kind: 'summary', closed: false, pages: [], text: '', structure: null, uncertain: [], readInfo: '', rec: null, view: false, busy: false };

  /* ---- Analisi locale (funziona senza AI) ---- */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ');
  const STOP = new Set('il lo la gli le un uno una dei del dello della degli delle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle con per tra fra che non come anche sono era essere hanno molto piu dal dalla dai dalle alla alle allo agli ogni quando dove cosa suo sua suoi sue loro questo questa questi queste quello quella'.split(' '));
  const toks = s => norm(s).split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  const stem = w => w.length > 5 ? w.slice(0, 5) : w;
  const wordCount = s => (String(s || '').match(/\S+/g) || []).length;
  function lessonText(L) { return [L.intro || '', ...(L.sections || []).map(s => (s.title || '') + '. ' + (s.content || ''))].join(' '); }
  function coverageOf(concept, stems) {
    const t = toks(concept).map(stem); if (!t.length) return 0;
    return t.filter(x => stems.has(x)).length / t.length;
  }
  function assignmentFor(L, kind) {
    const words = wordCount(lessonText(L));
    const target = Math.max(40, Math.min(kids() ? 90 : 170, Math.round(words * 0.18)));
    // Rami principali = titoli dei capitoli (idee primarie). Se pochi, completa con termini chiave.
    const secTitles = (L.sections || []).map(s => (s.title || '').trim()).filter(t => t && t.length > 2 && t.toLowerCase() !== (L.topic || '').toLowerCase());
    const branches = Math.max(3, Math.min(secTitles.length || 3, 5));
    // Termini utili: prima i titoli dei rami, poi keyTerms brevi e distinti (evita frasi lunghe descrittive)
    const seen = new Set(secTitles.map(t => norm(t)));
    const shortTerms = (L.keyTerms || [])
      .map(k => (k.term || '').trim())
      .filter(t => t && t.split(/\s+/).length <= 5 && !seen.has(norm(t)))
      .slice(0, 8);
    const terms = [...secTitles.slice(0, branches), ...shortTerms].slice(0, 8);
    // Geografia: segnala se servono confini / posizione
    const isGeo = /geograf|territorio|regione|confini|cartina|mappa|rilievo|clima|popolazione|idrografia/.test(
      [(L.subject || ''), (L.topic || ''), ...(L.sections || []).map(s => s.title || '')].join(' ').toLowerCase()
    );
    return { target, lo: Math.round(target * 0.75), hi: Math.round(target * 1.3), terms, branches, primary: secTitles.slice(0, branches), secondary: shortTerms.slice(0, 6), isGeo };
  }

  /* 41.39 — Una MAPPA non è un riassunto: si guardano concetti chiave, gerarchia/collegamenti e parole chiave brevi (non lunghezza, frasi o «parole tue»). */
  function localEvalMap(L, text, structure) {
    const st = structure && (structure.rami || []).length ? structure : null;
    const nodes = st
      ? [st.centro, ...st.rami.flatMap(r => [r.titolo, ...(r.figli || [])])].map(x => String(x || '').trim()).filter(Boolean)
      : String(text).split(/\n|;|•|·/).map(x => x.trim()).filter(x => x.length > 1);
    const stems = new Set(toks(text + ' ' + (st ? nodes.join(' ') + ' ' + st.rami.map(r => r.collegamento || '').join(' ') : '')).map(stem));
    const refs = [], seen = new Set();
    const addRef = (t, cov, thr) => { const k = norm(t).trim(); if (!k || seen.has(k)) return; seen.add(k); refs.push({ t, cov, thr }); };
    (L.sections || []).forEach(s => {
      const kw = [...new Set(toks(s.title + ' ' + s.content))].filter(w => w.length > 4).slice(0, 10).map(stem);
      const hit = kw.filter(k => stems.has(k)).length;
      addRef(s.title, kw.length ? Math.min(1, hit / Math.max(2, kw.length * 0.3)) : 0, 0.5);
    });
    (L.keyTerms || []).forEach(k => addRef(k.term, coverageOf(k.term, stems), 0.6));
    const found = refs.filter(r => r.cov >= r.thr), missing = refs.filter(r => r.cov < r.thr);
    const cov = refs.length ? refs.reduce((a, r) => a + Math.min(1, r.cov), 0) / refs.length : 0;
    const content = Math.min(10, 1 + 9 * Math.min(1, cov * 1.15));
    // centro, rami, figli, scritte sulle frecce
    const centerTxt = st ? String(st.centro || '') : (nodes[0] || '');
    const centerOk = coverageOf(L.topic, new Set(toks(centerTxt).map(stem))) >= 0.5 || coverageOf(L.topic, stems) >= 0.8;
    const A = assignmentFor(L, 'map'), expected = Math.max(3, A.branches);
    const branchN = st ? st.rami.length : Math.max(0, Math.round((nodes.length - 1) / 2));
    const childN = st ? st.rami.reduce((a, r) => a + (r.figli || []).length, 0) : 0;
    const linkRatio = st ? st.rami.filter(r => r.collegamento).length / Math.max(1, st.rami.length) : 0;
    const struct = Math.min(10, (centerOk ? 2.5 : 0.5) + Math.min(3.5, branchN / expected * 3.5) + (st ? Math.min(2, childN * 0.5) + Math.min(2, linkRatio * 2) : Math.min(2, nodes.length * 0.2)));
    const wpn = nodes.length ? nodes.map(wordCount) : [0], avg = wpn.reduce((a, b) => a + b, 0) / wpn.length;
    const longShare = nodes.length ? nodes.filter(n => wordCount(n) > 8).length / nodes.length : 0;
    const brief = Math.max(2, Math.min(10, 10 - Math.max(0, avg - 4) * 1.6 - longShare * 3));
    const crit = [
      { nome: 'Concetti chiave', punti: content, nota: cov >= 0.6 ? 'Ci sono le idee e le parole chiave della lezione.' : 'Mancano alcune idee o parole chiave della lezione.' },
      { nome: 'Correttezza dei collegamenti', punti: null, nota: st ? 'Senza AI controllo le parole chiave, non se ogni freccia dice una cosa vera.' : 'Senza AI non vedo le frecce: controllo solo le parole chiave.' },
      { nome: 'Gerarchia e struttura', punti: struct, nota: !centerOk ? 'Metti l’argomento al centro in un riquadro.' : branchN < expected - 1 ? 'Prova ad aggiungere altri rami per le idee principali.' : st && linkRatio < 0.5 ? 'Scrivi sulle frecce il tipo di legame (per esempio «serve a», «causa»).' : 'Centro e rami ben distribuiti.' + (st ? '' : ' (stimato dai riquadri letti)') },
      { nome: 'Parole chiave brevi', punti: brief, nota: longShare > 0.4 || avg > 8 ? 'Sembrano frasi, come in un riassunto: in una mappa dentro i riquadri vanno parole chiave brevi.' : 'Riquadri brevi e chiari.' }
    ];
    const w = [0.45, 0, 0.35, 0.2];
    const sum = crit.reduce((a, c, i) => a + (c.punti != null ? c.punti * w[i] : 0), 0) / crit.reduce((a, c, i) => a + (c.punti != null ? w[i] : 0), 0);
    let v = sum * (0.25 + 0.75 * Math.min(1, cov * 2));
    if (nodes.length < 3) v = Math.min(v, 4);
    const miss = missing.map(r => r.t).slice(0, 6);
    return finalize(generous({
      voto: Math.max(1, Math.min(10, Math.round(v * 2) / 2)), criteri: crit.map(c => ({ ...c, punti: c.punti == null ? null : Math.round(c.punti * 10) / 10 })),
      presi: found.map(r => r.t).slice(0, 8), mancanti: miss, errori: [], dadubitare: [],
      consiglio: miss.length ? 'Aggiungi un riquadro o un ramo per: ' + miss.slice(0, 3).join(', ') + '. Collegali con frecce e scrivi sopra il legame.' : (st && linkRatio < 0.5 ? 'Scrivi su ogni freccia il legame tra le idee (per esempio «serve a», «causa»).' : 'Prova a ridisegnarla a memoria, senza guardare la lezione.'),
      engine: 'Valutazione sul dispositivo', approx: true
    }));
  }

  function localEval(L, kind, text, structure) {
    if (kind === 'map') return localEvalMap(L, text, structure);
    const stems = new Set(toks(text).map(stem));
    const secs = (L.sections || []).map(s => {
      const kw = [...new Set(toks(s.title + ' ' + s.content))].filter(w => w.length > 4).slice(0, 10).map(stem);
      const hit = kw.filter(k => stems.has(k)).length;
      return { title: s.title, cov: kw.length ? Math.min(1, hit / Math.max(2, kw.length * 0.45)) : 0 };
    });
    const terms = (L.keyTerms || []).map(k => ({ term: k.term, cov: coverageOf(k.term, stems) }));
    const secCov = secs.length ? secs.reduce((a, x) => a + x.cov, 0) / secs.length : 0;
    const termCov = terms.length ? terms.reduce((a, x) => a + (x.cov >= 0.6 ? 1 : 0), 0) / terms.length : secCov;
    const cov = secCov * 0.6 + termCov * 0.4;
    const uniq = a => { const seen = new Set(); return a.filter(x => { const k = norm(x).trim(); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
    const presi = uniq([...terms.filter(x => x.cov >= 0.6).map(x => x.term), ...secs.filter(x => x.cov >= 0.5).map(x => x.title)]);
    const mancanti = uniq([...terms.filter(x => x.cov < 0.6).map(x => x.term), ...secs.filter(x => x.cov < 0.5).map(x => x.title)]).filter(x => !presi.some(p => norm(p).trim() === norm(x).trim()));
    const wc = wordCount(text), A = assignmentFor(L, kind);
    const content = Math.min(10, 1 + 9 * Math.min(1, cov * 1.15));
    let own, form, crit;
    // parole proprie: sovrapposizione di sequenze di 5 parole con la lezione
    const ref = norm(lessonText(L)).split(/\s+/).filter(Boolean), me = norm(text).split(/\s+/).filter(Boolean);
    const sh = new Set(); for (let i = 0; i + 5 <= ref.length; i++) sh.add(ref.slice(i, i + 5).join(' '));
    let tot = 0, hit = 0; for (let i = 0; i + 5 <= me.length; i++) { tot++; if (sh.has(me.slice(i, i + 5).join(' '))) hit++; }
    const copy = tot ? hit / tot : 0;
    if (kind === 'summary') {
      own = copy > 0.5 ? 3.5 : 10 - copy * 8;
      const sents = (String(text).match(/[.!?]/g) || []).length;
      const conn = (norm(text).match(/\b(poi|quindi|perche|infatti|inoltre|mentre|cosi|cioe|dopo|prima|invece|percio|quando|se)\b/g) || []).length;
      const lenOk = wc >= A.lo * 0.7 ? 1 : wc / (A.lo * 0.7);
      form = Math.min(10, 3 + (sents >= 3 ? 2.5 : sents) + Math.min(2, conn * 0.7) + 2.5 * lenOk);
      crit = [
        { nome: 'Contenuto', punti: content, nota: cov >= 0.6 ? 'Le idee principali ci sono.' : 'Mancano alcune idee importanti.' },
        { nome: 'Correttezza', punti: null, nota: 'Senza AI non posso controllare ogni frase: ho verificato le parole chiave.' },
        { nome: 'Parole tue e chiarezza', punti: own, nota: copy > 0.5 ? 'Sembra molto copiato dal testo: prova con parole tue.' : 'Hai usato parole tue.' },
        { nome: 'Ordine e forma', punti: form, nota: wc < A.lo * 0.7 ? 'Un po’ corto: aggiungi qualche dettaglio.' : 'Lunghezza e frasi adeguate.' }
      ];
    } else {
      const nodes = structure ? (1 + (structure.rami || []).reduce((a, r) => a + 1 + (r.figli || []).length, 0)) : String(text).split(/\n|;|,/).filter(x => x.trim().length > 1).length;
      const branchN = structure ? (structure.rami || []).length : null;
      own = null;
      form = Math.min(10, 2 + Math.min(8, nodes * 0.9));
      const links = structure ? (structure.rami || []).filter(r => r.collegamento).length : 0;
      crit = [
        { nome: 'Idee principali', punti: content, nota: cov >= 0.6 ? 'Hai preso le idee centrali.' : 'Mancano alcune idee centrali.' },
        { nome: 'Correttezza', punti: null, nota: 'Senza AI ho controllato solo le parole chiave.' },
        { nome: 'Struttura e collegamenti', punti: structure ? Math.min(10, 3 + Math.min(4, branchN * 1.2) + Math.min(3, links)) : form * 0.8, nota: structure ? (branchN >= A.branches - 1 ? 'Rami ben distribuiti.' : 'Prova ad aggiungere altri rami.') : 'Struttura stimata dal numero di parole scritte.' },
        { nome: 'Chiarezza', punti: Math.min(10, form), nota: nodes < 5 ? 'Pochi riquadri: aggiungine.' : 'Numero di riquadri adeguato.' }
      ];
    }
    const rated = crit.filter(c => c.punti != null);
    const w = kind === 'summary' ? [0.5, 0, 0.25, 0.25] : [0.5, 0, 0.3, 0.2];
    const sum = crit.reduce((a, c, i) => a + (c.punti != null ? c.punti * w[i] : 0), 0) / crit.reduce((a, c, i) => a + (c.punti != null ? w[i] : 0), 0);
    // il voto dipende soprattutto dai contenuti: fuori tema o testo vuoto non possono prendere voti alti
    const gate = Math.min(1, cov * 2);
    let v = sum * (0.25 + 0.75 * gate);
    if (kind === 'summary' && copy > 0.5) v = Math.min(v, 6);
    const voto = Math.max(1, Math.min(10, Math.round(v * 2) / 2));
    return finalize({ voto, criteri: crit.map(c => ({ ...c, punti: c.punti == null ? null : Math.round(c.punti * 10) / 10 })), presi: presi.slice(0, 8), mancanti: mancanti.slice(0, 6), errori: [], dadubitare: [], consiglio: mancanti.length ? 'Rileggi la lezione e aggiungi: ' + mancanti.slice(0, 3).join(', ') + '.' : 'Prova a spiegarlo ad alta voce a qualcuno, senza guardare.', engine: 'Valutazione sul dispositivo', approx: true });
  }
  function stelleOf(v) { return v >= 9 ? 5 : v >= 8 ? 4 : v >= 6.5 ? 3 : v >= 5 ? 2 : 1; }
  function commentFor(v) {
    const k = kids();
    if (v >= 8) return k ? 'Che bel lavoro! Hai scritto le idee giuste e si capisce bene. Sono fiero di te.' : 'Ottimo lavoro: le idee principali ci sono e sono espresse con chiarezza.';
    if (v >= 6.5) return k ? 'Bravo! Hai preso le cose importanti. Ti manca ancora qualche pezzetto: guarda le parole gialle.' : 'Buon lavoro: hai colto i punti centrali, ma manca ancora qualche elemento.';
    if (v >= 5) return k ? 'Buon inizio! Hai scritto qualcosa di giusto. Rileggi la lezione e aggiungi le parole gialle.' : 'Sufficiente: la base c’è, ma vanno recuperati alcuni concetti importanti.';
    return k ? 'Grazie per averci provato! Rileggi la lezione con calma e riprova: ce la fai.' : 'Per ora è incompleto: rileggi la lezione e riprova concentrandoti sulle idee principali.';
  }
  // 1.0.75: voti più generosi per le mappe (6 → 7,5 · 8 → 8,5)
  function generous(r) {
    const up = v => v >= 3 ? Math.min(10, Math.round((v + (10 - v) * 0.35) * 2) / 2) : v;
    r.voto = up(Number(r.voto));
    r.criteri = (r.criteri || []).map(c => c.punti == null ? c : { ...c, punti: up(c.punti) });
    return r;
  }
  // 1.0.75: albero fedele al disegno (tutte le frecce, a qualsiasi profondità)
  function handTree(st, text, topic) {
    st = st || {};
    const key = s => String(s || '').trim().toLowerCase();
    const root = { t: String(st.centro || topic || 'Mappa'), rel: '', kids: [] };
    const seen = { [key(root.t)]: root };
    const add = (p, t, rel) => { const k = key(t); if (!k) return null; if (seen[k]) return seen[k]; const n = { t: String(t).slice(0, 90), rel: String(rel || ''), kids: [] }; seen[k] = n; p.kids.push(n); return n; };
    let left = (st.archi || []).filter(a => Array.isArray(a) && a[0] && a[1]);
    for (let moved = true; moved && left.length;) { moved = false; left = left.filter(a => { const p = seen[key(a[0])]; if (!p) return true; add(p, a[1], a[2]); moved = true; return false; }); }
    (st.rami || []).forEach(r => { const b = add(root, r.titolo || 'Idea', r.collegamento); if (b) (r.figli || []).forEach(f => add(b, f)); });
    left.forEach(a => { const p = add(root, a[0]); if (p) add(p, a[1], a[2]); });
    (st.altri || []).forEach(f => add(root, f));
    if (!root.kids.length) String(text || '').split(/\n/).filter(x => x.trim().length > 1).slice(0, 40).forEach(l => add(root, l.trim()));
    return root;
  }
  window.VSHandTree = handTree;
  function handMapHtml(rec) {
    const root = handTree(rec.structure, rec.text, rec.topic);
    if (!root.kids.length) return '';
    const li = n => `<li>${n.rel ? `<em>${esc(n.rel)}</em>` : ''}<span>${esc(n.t)}</span>${n.kids.length ? `<ul>${n.kids.map(li).join('')}</ul>` : ''}</li>`;
    return `<figure class="hw-map"><figcaption>La tua mappa</figcaption><div class="hw-map-root">${esc(root.t)}</div><ul class="hw-map-branches">${root.kids.map(li).join('')}</ul></figure>`;
  }
  function finalize(r) {
    r.voto = Math.max(1, Math.min(10, Math.round(Number(r.voto) * 2) / 2 || 1));
    r.stelle = stelleOf(r.voto);
    r.commento = r.commento || commentFor(r.voto);
    ['presi', 'mancanti', 'errori', 'dadubitare', 'criteri'].forEach(k => { if (!Array.isArray(r[k])) r[k] = []; });
    return r;
  }

  async function aiEval(L, kind, text, structure, imgs) {
    const k = kids(), sections = (L.sections || []).map((s, i) => `${i + 1}. ${s.title}: ${s.content}`).join('\n').slice(0, 40000);
    const terms = (L.keyTerms || []).map(t => `${t.term}: ${t.definition}`).join('\n').slice(0, 8000);
    const names = kind === 'summary' ? ['Contenuto', 'Correttezza', 'Parole tue e chiarezza', 'Ordine e forma'] : ['Concetti chiave', 'Correttezza dei collegamenti', 'Gerarchia e struttura', 'Parole chiave brevi'];
    const promptSummary = `Sei un tutor di scuola italiana. Valuti ${kind === 'summary' ? 'un RIASSUNTO' : 'una MAPPA CONCETTUALE'} scritto/a A MANO da ${k ? 'un bambino della scuola primaria' : 'uno studente'} sull'argomento "${L.topic}".
Come riferimento di ciò che è corretto usa SOLO la lezione qui sotto.
Il testo è stato letto da una foto di scrittura a mano e può contenere errori di lettura: NON segnare come errori le parole storpiate che sembrano un errore di lettura, mettile in "dadubitare".
Sii gentile ma onesto: non dare voti alti se mancano idee importanti. ${kind === 'summary' ? 'Un buon riassunto usa parole proprie e non copia la lezione.' : 'Una buona mappa ha un centro, rami per le idee principali, parole chiave brevi e collegamenti sensati.'}
${k ? 'Parla direttamente al bambino con "tu", frasi brevi e incoraggianti.' : 'Tono rispettoso e chiaro.'}
LEZIONE
Argomento: ${L.topic}
${L.intro || ''}
${sections}
Parole chiave:
${terms}
${kind === 'map' ? '\nMAPPA DI RIFERIMENTO (idee principali della lezione): centro «' + L.topic + '»; rami: ' + (L.sections || []).map(s => s.title).join(' | ') + '; parole chiave: ' + (L.keyTerms || []).map(t => t.term).join(', ') + (imgs && imgs.length ? '\nHai anche la FOTO della mappa: valuta pure la disposizione, le frecce e le scritte sui collegamenti.' : '') : ''}
ELABORATO DELL'ALUNNO (${wordCount(text)} parole):
"""${text.slice(0, 30000)}"""
${structure ? 'STRUTTURA DELLA MAPPA COSÌ COME LETTA DALLA FOTO:\n' + JSON.stringify(structure).slice(0, 12000) : ''}

Rispondi SOLO con JSON valido:
{"voto":numero da 1 a 10 (anche .5),"commento":"2-4 frasi: prima ciò che è riuscito","criteri":[${names.map(n => `{"nome":"${n}","punti":0-10,"nota":"max 15 parole"}`).join(',')}],"presi":["concetti della lezione presenti (max 8)"],"mancanti":["concetti importanti assenti (max 6)"],"errori":[{"testo":"frase dell'alunno","correzione":"come è corretto","motivo":"perché, in breve"}],"dadubitare":["parole poco leggibili"],"consiglio":"una frase con il prossimo passo"}
In "errori" metti SOLO affermazioni sbagliate rispetto alla lezione (massimo 5); se non ce ne sono, array vuoto.`;
    // 41.39: una MAPPA si valuta come mappa (concetti, gerarchia, collegamenti, parole chiave brevi), mai come un riassunto
    const nodesTxt = text.slice(0, 30000);
    const promptMap = `Sei un tutor di scuola italiana. Valuti una MAPPA CONCETTUALE disegnata A MANO da ${k ? 'un bambino della scuola primaria' : 'uno studente'} sull'argomento "${L.topic}".
ATTENZIONE: NON è un riassunto. Non giudicare lunghezza, periodi, ortografia delle frasi né «parole proprie»: giudica come si giudica una mappa.
Criteri (dai un punteggio da 0 a 10 a ciascuno, nell'ordine dato):
1) ${names[0]}: ci sono le idee principali e le parole chiave della lezione? Quali mancano?
2) ${names[1]}: ogni freccia o legame dice una cosa VERA secondo la lezione (per esempio «Nilo → fertilità» sì, «Nilo → deserto freddo» no)? Se la scritta su un legame è assente o generica, dillo.
3) ${names[2]}: argomento al centro, dalle idee generali ai dettagli, rami distinti, nessun riquadro isolato o ripetuto.
4) ${names[3]}: dentro i riquadri parole chiave brevi (1-4 parole); sulle frecce un verbo o un legame. Frasi lunghe = difetto.
Come riferimento di ciò che è corretto usa SOLO la lezione qui sotto. Il testo viene da una foto e può contenere errori di lettura: le parole storpiate mettile in "dadubitare", non tra gli errori. Se la struttura (chi è collegato a chi) non è nota, NON inventare collegamenti e NON penalizzarla: dillo nel commento.
Sii generoso e incoraggiante: premia l\'impegno e tutto ciò che è presente, anche se detto con parole diverse o messo in un altro ramo; piccole mancanze tolgono poco. ${k ? 'Parla direttamente al bambino con "tu", frasi brevi e incoraggianti.' : 'Tono rispettoso e chiaro.'}
LEZIONE
Argomento: ${L.topic}
${L.intro || ''}
${sections}
Parole chiave:
${terms}
MAPPA DI RIFERIMENTO (idee principali): centro «${L.topic}»; rami: ${(L.sections || []).map(s => s.title).join(' | ')}; parole chiave: ${(L.keyTerms || []).map(t => t.term).join(', ')}.${imgs && imgs.length ? '\nHai anche la FOTO della mappa: guarda la disposizione, le frecce e le scritte sui collegamenti.' : ''}
RIQUADRI E SCRITTE DELLA MAPPA DELL'ALUNNO (${text.split(/\n/).filter(x => x.trim()).length} righe):
"""${nodesTxt}"""
${structure ? 'STRUTTURA COSÌ COME LETTA DALLA FOTO:\n' + JSON.stringify(structure).slice(0, 12000) : ''}

Rispondi SOLO con JSON valido:
{"voto":numero da 1 a 10 (anche .5),"commento":"2-4 frasi sulla MAPPA: prima ciò che è riuscito","criteri":[${names.map(n => `{"nome":"${n}","punti":0-10,"nota":"max 15 parole"}`).join(',')}],"presi":["concetti della lezione presenti (max 8)"],"mancanti":["concetti importanti assenti (max 6)"],"errori":[{"testo":"collegamento o riquadro sbagliato, per esempio «Nilo → deserto freddo»","correzione":"come dovrebbe essere","motivo":"perché, in breve"}],"dadubitare":["parole poco leggibili"],"consiglio":"una frase con il prossimo passo per migliorare la mappa"}
In "errori" metti SOLO collegamenti o riquadri sbagliati rispetto alla lezione (massimo 5); se non ce ne sono, array vuoto.`;
    const prompt = kind === 'map' ? promptMap : promptSummary;
    const j = parseJSON(await aiText(prompt, Object.assign({ json: true, temperature: 0.2 }, imgs && imgs.length ? { images: imgs } : {})));
    const r = {
      voto: Number(j.voto), commento: String(j.commento || ''),
      criteri: (j.criteri || []).slice(0, 5).map(c => ({ nome: String(c.nome || ''), punti: Math.max(0, Math.min(10, Number(c.punti) || 0)), nota: String(c.nota || '') })),
      presi: (j.presi || []).slice(0, 8).map(String), mancanti: (j.mancanti || []).slice(0, 6).map(String),
      errori: (j.errori || []).slice(0, 5).map(e => ({ testo: String(e.testo || ''), correzione: String(e.correzione || ''), motivo: String(e.motivo || '') })),
      dadubitare: (j.dadubitare || []).slice(0, 8).map(String), consiglio: String(j.consiglio || ''),
      engine: (window.AlgorAI && window.AlgorAI.label && window.AlgorAI.label()) || 'Tutor AI', approx: false
    };
    if (!Number.isFinite(r.voto)) throw new Error('json');
    return finalize(kind === 'map' ? generous(r) : r);
  }

  /* ---- Foto ---- */
  async function fileToPage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = url; });
      const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      let o = c; try { o = window.VSEnhance.enhance(c, { max: Math.max(w, h), deskew: false }); } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)}
      return { data: o.toDataURL('image/jpeg', 0.88), w: o.width, h: o.height };
    } finally { URL.revokeObjectURL(url); }
  }
  function rotatePage(p) {
    return new Promise(res => {
      const i = new Image(); i.onload = () => {
        const c = document.createElement('canvas'); c.width = p.h; c.height = p.w;
        const x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(i, 0, 0);
        res({ data: c.toDataURL('image/jpeg', 0.85), w: p.h, h: p.w });
      }; i.src = p.data;
    });
  }
  function thumbOf(p) {
    return new Promise(res => {
      const i = new Image(); i.onload = () => {
        const k = Math.min(1, 480 / Math.max(i.width, i.height)), c = document.createElement('canvas');
        c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.6));
      }; i.onerror = () => res(''); i.src = p.data;
    });
  }
  function loadTess() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.integrity = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F'; s.crossOrigin = 'anonymous'; s.onload = res; s.onerror = () => rej(new Error('tess')); document.head.appendChild(s); });
  }
  function grayCanvas(p) {
    return new Promise(res => {
      const i = new Image(); i.onload = () => {
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
        const x = c.getContext('2d'); try { x.filter = 'grayscale(1) contrast(1.7) brightness(1.05)'; } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)}
        x.drawImage(i, 0, 0); res(c);
      }; i.src = p.data;
    });
  }

  async function readPages(setProg) {
    const L = lessonById(H.lessonId), kind = H.kind;
    let canAI = false; try { canAI = hasAI() && window.AlgorAI.canReadPhotos(); } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)}
    let texts = [], structure = null, unc = [], info = '';
    if (canAI) {
      try {
        for (let i = 0; i < H.pages.length; i++) {
          setProg((i / H.pages.length) * 100, 'Il Tutor legge la pagina ' + (i + 1) + ' di ' + H.pages.length + '…');
          const img = H.pages[i].data.split(',')[1];
          const prompt = kind === 'summary'
            ? `Trascrivi fedelmente il testo scritto a mano in questa immagine (italiano). NON correggere errori di ortografia o grammatica, NON aggiungere nulla. Mantieni gli a capo. Se una parola è illeggibile scrivi [?]. Rispondi SOLO con JSON: {"testo":"...","incerte":["parole di cui non sei sicuro"]}`
            : `Questa immagine è una MAPPA CONCETTUALE scritta/disegnata a mano su argomento "${L ? L.topic : ''}". Leggi tutte le parole e descrivi la struttura così come è disegnata, senza inventare collegamenti che non vedi e senza correggere gli errori. Rispondi SOLO con JSON: {"testo":"tutte le parole e frasi dei riquadri, una per riga","struttura":{"centro":"...","rami":[{"titolo":"...","figli":["..."],"collegamento":"scritta sulla freccia oppure vuoto"}],"archi":[["riquadro di partenza","riquadro di arrivo","scritta sulla freccia oppure vuoto"]]},"altri":["riquadri non collegati"],"incerte":["parole dubbie"]}`;
          const j = parseJSON(await aiText(prompt, { json: true, images: [img], temperature: 0.1 }));
          texts.push(String(j.testo || '').trim());
          if (j.struttura && (!structure || !structure.rami || !structure.rami.length)) structure = j.struttura;
          else if (j.struttura && structure) { structure.rami = (structure.rami || []).concat(j.struttura.rami || []); structure.archi = (structure.archi || []).concat(j.struttura.archi || []); }
          unc = unc.concat(j.incerte || []);
        }
        info = 'Letto con ' + ((window.AlgorAI.label && window.AlgorAI.label(true)) || 'AI') + '.';
      } catch (e) { texts = []; structure = null; info = 'La lettura con AI non è riuscita (' + e.message + '): provo il riconoscimento di base.'; }
    }
    if (!texts.length || !texts.join('').trim()) {
      try {
        await loadTess();
        for (let i = 0; i < H.pages.length; i++) {
          setProg((i / H.pages.length) * 100, 'Riconoscimento di base, pagina ' + (i + 1) + '…');
          const cv = await grayCanvas(H.pages[i]);
          const r = await window.Tesseract.recognize(cv, 'ita');
          texts.push(String((r && r.data && r.data.text) || '').trim());
        }
        info += (info ? ' ' : '') + 'Riconoscimento di base: la scrittura a mano viene letta in modo approssimativo, quindi correggi il testo qui sotto prima di far valutare.';
      } catch (e) { info += (info ? ' ' : '') + 'Non sono riuscito a leggere la foto: scrivi o incolla qui sotto il testo del foglio.'; }
    }
    return { text: texts.filter(Boolean).join('\n\n'), structure, unc: [...new Set(unc.map(String))].slice(0, 10), info };
  }

  /* ---- Interfaccia ---- */
  function hwEnsure() {
    if (H.el) return H.el;
    const m = makeModal('modal-hand', 'pink', '✋ Compito a mano', 'Scrivi un riassunto o disegna una mappa sul foglio, fotografalo: il Tutor lo legge, lo valuta e lo aggancia all’argomento.');
    m.querySelector('.hw-stepper').hidden = false;
    H.el = m;
    m.querySelector('.av-body').addEventListener('click', onHwClick);
    m.querySelector('.av-body').addEventListener('change', onHwChange);
    m.querySelector('.av-body').addEventListener('input', e => { if (e.target.id === 'hw-text') { H.text = e.target.value; const ev = m.querySelector('[data-eval]'); if (ev) ev.disabled = H.text.trim().length < 8; } });
    return m;
  }
  function stepper() {
    const s = H.el.querySelector('.hw-stepper'); s.innerHTML = [1, 2, 3, 4].map(i => `<i class="${i <= H.step ? 'on' : ''}"></i>`).join('');
  }
  const bodyEl = () => H.el.querySelector('.av-body');
  function lessonOptions() {
    const L = lessonsList();
    return L.map(x => `<option value="${esc(x.id)}" ${x.id === H.lessonId ? 'selected' : ''}>${esc(x.topic)}${x.unit ? ' · ' + esc(x.unit) : ''}</option>`).join('');
  }
  function render() {
    stepper();
    const b = bodyEl();
    if (H.step === 1) b.innerHTML = viewStep1();
    else if (H.step === 2) b.innerHTML = viewStep2();
    else if (H.step === 3) b.innerHTML = viewStep3();
    else b.innerHTML = viewStep4();
    b.scrollTop = 0;
    tryDo(() => window.AlgorBuddy3D && window.AlgorBuddy3D.refresh && window.AlgorBuddy3D.refresh());
    if (H.step === 1 && H.kind === 'map') tryDo(loadHwRefImg);
    // 41.50 — trading card del tutor nei fumetti del compito a mano
    tryDo(() => {
      const art = (window.VSCharArt && (window.VSCharArt['prof-leo'] || window.VSCharArt.gufo)) || 'vs/chars/prof-leo.webp';
      document.querySelectorAll('.hw-tutor .am-buddy').forEach(el => {
        if (el.querySelector('img')) return;
        el.classList.add('has-card');
        el.innerHTML = '<img src="' + art + '" alt="Tutor">';
      });
    });
  }

  /* 41.49 — nella consegna della mappa a mano mostra una cartina/foto di riferimento (soprattutto geografia: confini). */
  async function loadHwRefImg() {
    const slot = document.getElementById('hw-ref-img');
    if (!slot || !window.AlgorImages || !window.AlgorImages.find) return;
    const topic = slot.dataset.topic || '';
    const subject = (slot.dataset.subject || '').toLowerCase();
    if (!topic || topic.length < 2) return;
    const isGeo = /geograf|territorio|regione|confini|cartina|mappa/.test(subject + ' ' + topic.toLowerCase());
    try {
      const queries = isGeo
        ? [topic + ' mappa', topic + ' cartina geografica', topic, 'confini ' + topic]
        : [topic];
      const ctx = window.AlgorImages.mkCtx
        ? window.AlgorImages.mkCtx([topic, 3], [subject, 1.5])
        : { w: new Map(), text: topic + ' ' + subject, soft: true };
      if (ctx) ctx.soft = true;
      const res = await window.AlgorImages.find(queries, 0, ctx);
      if (!res || !res.entry || !res.entry.list || !res.entry.list.length) return;
      const img = res.entry.list[Math.min(res.entry.i || 0, res.entry.list.length - 1)];
      if (!img || !img.src) return;
      slot.hidden = false;
      slot.innerHTML = `<div class="hw-ref-card"><img src="${esc(img.src)}" alt="Riferimento: ${esc(topic)}" loading="lazy"><div class="hw-ref-cap">${isGeo ? 'Cartina di riferimento — osserva confini e posizione' : 'Immagine di riferimento'} · ${esc(img.title || topic)}</div></div>`;
    } catch (e) { /* silenzioso: la consegna funziona anche senza foto */ }
  }
  function viewStep1() {
    const lessons = lessonsList();
    if (!lessons.length) return `<div class="av-box warn"><b>Prima serve una lezione.</b><br>Il Tutor valuta il tuo lavoro confrontandolo con l’argomento studiato. Crea una lezione dallo scanner o con “Crea con AI”, poi torna qui.</div>`;
    const L = lessonById(H.lessonId) || lessons[0]; H.lessonId = L.id;
    const A = assignmentFor(L, H.kind), k = kids();
    const terms = A.terms.length ? A.terms.map(t => `<b>${esc(t)}</b>`).join(', ') : '';
    let msg, list, extra = '';
    if (H.kind === 'summary') {
      msg = `${k ? 'Ciao! ' : ''}Ti propongo di scrivere <b>a mano</b> un riassunto di <b>«${esc(L.topic)}»</b>: circa <b>${A.target} parole</b> (${Math.max(4, Math.round(A.target / 9))} righe), con parole tue.${terms ? `<br>Prova a usare: ${terms}.` : ''}`;
      list = ['Titolo in alto e scrittura chiara', 'Parole tue, non copiate dal libro', 'Righe distanziate: così la foto si legge bene'];
    } else {
      // Mappa: mostra la gerarchia (primari → secondari) invece di 4 termini casuali
      const prim = (A.primary && A.primary.length) ? A.primary : A.terms.slice(0, A.branches);
      const sec = (A.secondary || []).filter(t => !prim.some(p => String(p).toLowerCase() === String(t).toLowerCase()));
      const schema = `<figure class="hw-schema"><figcaption>Schema di partenza</figcaption><div class="hw-root">${esc(L.topic)}</div><ul>${prim.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${sec.length ? `<p><b>Da collegare ai rami:</b> ${sec.map(esc).join(', ')}</p>` : ''}</figure>`;
      const geoTip = A.isGeo ? `<div class="hw-geo-tip"><b>Geografia:</b> indica anche posizione e confini (Stati vicini, mari, montagne).</div>` : '';
      msg = `${k ? 'Ciao! ' : ''}Disegna a mano la mappa concettuale di <b>«${esc(L.topic)}»</b>: argomento al centro e almeno <b>${A.branches} rami</b>.`;
      list = [
        '<b>Centro:</b> l’argomento, in un riquadro ben visibile',
        '<b>Rami:</b> le idee principali della lezione',
        '<b>Dettagli:</b> collegati al ramo a cui appartengono',
        '<b>Legami:</b> frecce con una parola che spiega il rapporto'
      ];
      extra = schema + geoTip;
    }
    // Slot per eventuale cartina/immagine di riferimento (riempito dopo il render se disponibile)
    const imgSlot = H.kind === 'map' ? `<div class="hw-ref-img" id="hw-ref-img" data-topic="${esc(L.topic)}" data-subject="${esc(L.subject || '')}" hidden></div>` : '';
    return `<div><label class="av-label" for="hw-lesson">Argomento</label><select class="av-select" id="hw-lesson">${lessonOptions()}</select></div>
      <div><div class="av-label" style="margin-bottom:6px">Cosa scrivi?</div><div class="hw-choice">
        <button class="hw-opt" data-kind="summary" aria-pressed="${H.kind === 'summary'}"><span class="ic"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 20l4-1L19 8l-3-3L5 16z"/></svg></span><b>Riassunto</b><small>Poche righe con parole tue</small></button>
        <button class="hw-opt" data-kind="map" aria-pressed="${H.kind === 'map'}"><span class="ic"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="8" y="3" width="8" height="5" rx="1"/><rect x="2" y="16" width="8" height="5" rx="1"/><rect x="14" y="16" width="8" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/></svg></span><b>Mappa concettuale</b><small>Riquadri e frecce disegnati a mano</small></button></div></div>
      <div class="hw-tutor ${H.kind === 'map' ? 'plain' : ''}">${H.kind === 'map' ? '' : '<div class="am-buddy" aria-hidden="true"></div>'}<div class="bub">${msg}${extra}<ul>${list.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
      ${imgSlot}
      <label class="av-row" style="gap:8px"><input type="checkbox" id="hw-closed" ${H.closed ? 'checked' : ''} style="width:22px;height:22px"> <span><b>Sfida:</b> lo scrivo senza guardare la lezione</span></label>
      <div class="av-row"><button class="av-btn ghost" data-say>🔊 Ascolta la consegna</button><button class="av-btn" data-go="2">Ho scritto: faccio la foto ▸</button></div>`;
  }
  function viewStep2() {
    const pg = H.pages.map((p, i) => `<div class="hw-page"><img class="am-zoomable" src="${p.data}" alt="Pagina ${i + 1}"><div class="bar"><button data-rot="${i}" aria-label="Ruota la pagina ${i + 1}">⟳</button><button data-del="${i}" aria-label="Elimina la pagina ${i + 1}">🗑</button></div></div>`).join('');
    return `<div class="av-box tint"><b>Come fare una buona foto</b><ul class="av-note" style="margin:6px 0 0;padding-left:18px"><li>Foglio intero, ben illuminato, senza ombre</li><li>Scrittura scura (penna o matita morbida), foto dritta dall’alto</li><li>Se la foto è girata, usa il tasto ⟳</li></ul></div>
      <div class="av-row"><button class="av-btn" data-cam>📷 Scatta la foto</button><button class="av-btn ghost" data-gal>🖼 Scegli dalla galleria</button></div>
      <input type="file" id="hw-cam" accept="image/*" capture="environment" hidden><input type="file" id="hw-gal" accept="image/*" multiple hidden>
      ${pg ? `<div class="hw-pages">${pg}</div><p class="av-note">${H.pages.length} ${H.pages.length === 1 ? 'pagina' : 'pagine'} (massimo 3).</p>` : '<p class="av-note">Nessuna foto ancora.</p>'}
      <div class="av-row"><button class="av-btn ghost" data-go="1">◂ Indietro</button><button class="av-btn" data-read ${H.pages.length ? '' : 'disabled'}>Leggi il mio scritto ▸</button><button class="av-btn soft" data-type>Preferisco scrivere al computer</button></div>`;
  }
  function viewStep3() {
    if (H.busy) return `<div class="av-box tint"><div class="av-h"><span class="hw-spin"></span> <span id="hw-msg">Preparo la lettura…</span></div><div class="hw-prog"><div id="hw-bar"></div></div></div>`;
    const struct = H.structure && (H.structure.rami || []).length ? `<div class="av-box"><div class="av-h">Struttura letta dalla foto</div><div class="av-note"><b>Centro:</b> ${esc(H.structure.centro || '—')}</div><ul style="margin:6px 0 0;padding-left:20px;font-size:14px">${H.structure.rami.map(r => `<li><b>${esc(r.titolo || '')}</b>${r.collegamento ? ` <i>(${esc(r.collegamento)})</i>` : ''}${(r.figli || []).length ? ': ' + r.figli.map(esc).join(', ') : ''}</li>`).join('')}</ul></div>` : '';
    return `${H.readInfo ? `<div class="av-box ${/non sono riuscito|non è riuscita|approssimativo/i.test(H.readInfo) ? 'warn' : 'ok'}">${esc(H.readInfo)}</div>` : ''}
      ${H.uncertain.length ? `<div class="av-box warn"><b>Parole dubbie:</b> ${H.uncertain.map(esc).join(', ')}</div>` : ''}
      ${struct}
      <div><label class="av-label" for="hw-text">Ecco cosa ho letto: correggi se serve</label><textarea class="av-input hw-ta" id="hw-text" spellcheck="false" placeholder="Il testo del tuo foglio">${esc(H.text)}</textarea><p class="av-note">Se una parola è stata letta male, sistemala: così la valutazione è giusta. Non correggere i tuoi errori veri: il Tutor ti aiuta a vederli.</p></div>
      <div class="av-row"><button class="av-btn ghost" data-go="2">◂ Rifai la foto</button><button class="av-btn good" data-eval ${H.text.trim().length < 8 ? 'disabled' : ''}>⚖️ Valuta il mio lavoro</button></div>`;
  }
  function stars(n) { return `<span style="color:#f59e0b">${'★'.repeat(n)}</span><span style="color:#cbd5e1">${'★'.repeat(5 - n)}</span>`; }
  function viewStep4() {
    if (H.busy) return `<div class="av-box tint"><div class="av-h"><span class="hw-spin"></span> Il Tutor sta leggendo il tuo lavoro e lo confronta con la lezione…</div></div>`;
    const rec = H.rec; if (!rec) return '<div class="av-box err">Nessuna valutazione disponibile.</div>';
    const r = rec.res, k = kids();
    const prev = HW.load().filter(x => x.id !== rec.id && x.lessonId === rec.lessonId && x.kind === rec.kind && x.at < rec.at)[0];
    const delta = prev ? rec.voto - prev.voto : null;
    return `<div class="hw-tutor"><div class="am-buddy" aria-hidden="true"></div><div class="bub">${esc(r.commento)}</div></div>
      <div class="hw-score">${k ? '' : `<div class="hw-ring" style="--p:${rec.voto * 10}"><b>${String(rec.voto).replace('.', ',')}</b></div>`}<div><div class="hw-stars" aria-label="${rec.stelle} stelle su 5">${stars(rec.stelle)}</div><div class="av-note">${rec.kind === 'summary' ? 'Riassunto' : 'Mappa concettuale'} · ${esc(rec.topic)}${delta != null ? ` · rispetto all’ultima volta: <b>${delta > 0 ? '+' : ''}${String(delta).replace('.', ',')}</b>` : ''}${rec.closed ? ' · <b>sfida senza libro</b> 🏅' : ''}</div></div></div>
      ${rec.kind === 'map' ? handMapHtml(rec) : ''}
      ${r.criteri.length ? `<div class="hw-bars">${r.criteri.map(c => `<div class="hw-bar"><span>${esc(c.nome)}</span><span class="t"><i style="width:${c.punti == null ? 0 : c.punti * 10}%"></i></span><b>${c.punti == null ? '—' : String(c.punti).replace('.', ',')}</b>${c.nota ? `<small>${esc(c.nota)}</small>` : ''}</div>`).join('')}</div>` : ''}
      ${r.presi.length ? `<div><div class="av-label" style="margin-bottom:6px">✅ Hai preso</div><div class="hw-chips">${r.presi.map(x => `<span class="hw-chip ok">${esc(x)}</span>`).join('')}</div></div>` : ''}
      ${r.mancanti.length ? `<div><div class="av-label" style="margin-bottom:6px">🟡 Da aggiungere</div><div class="hw-chips">${r.mancanti.map(x => `<span class="hw-chip miss">${esc(x)}</span>`).join('')}</div></div>` : ''}
      ${r.errori.length ? `<div><div class="av-label" style="margin-bottom:6px">🔎 Da correggere</div><div style="display:flex;flex-direction:column;gap:8px">${r.errori.map(e => `<div class="hw-err"><s>${esc(e.testo)}</s><br><b>${esc(e.correzione)}</b>${e.motivo ? `<br><span class="av-note">${esc(e.motivo)}</span>` : ''}</div>`).join('')}</div></div>` : ''}
      ${r.dadubitare && r.dadubitare.length ? `<p class="av-note">Parole che potrei aver letto male e che non ho contato come errori: ${r.dadubitare.map(esc).join(', ')}.</p>` : ''}
      ${r.consiglio ? `<div class="av-box tint"><b>Prossimo passo:</b> ${esc(r.consiglio)}</div>` : ''}
      ${r.approx ? `<div class="av-box warn">${r.note ? esc(r.note) + ' ' : ''}Valutazione di base calcolata sul dispositivo (${rec.kind === 'map' ? 'concetti chiave, struttura, riquadri brevi' : 'parole chiave, lunghezza, parole proprie'}). Con un motore AI attivo il Tutor controlla anche la correttezza di ${rec.kind === 'map' ? 'ogni collegamento' : 'ogni frase'}.</div>` : `<p class="av-note">Valutazione: ${esc(r.engine)}. Il Tutor può sbagliare: se qualcosa non ti torna, chiedi a un adulto.</p>`}
      ${rec.thumb ? `<details><summary class="av-label" style="cursor:pointer">Il tuo foglio e il testo letto</summary><div style="margin-top:8px;display:flex;flex-direction:column;gap:8px"><img class="hw-thumb am-zoomable" src="${rec.thumb}" alt="Foto del tuo foglio"><div class="av-box" style="white-space:pre-wrap;font-size:14px">${esc(rec.text)}</div></div></details>` : `<details><summary class="av-label" style="cursor:pointer">Il testo letto</summary><div class="av-box" style="white-space:pre-wrap;font-size:14px;margin-top:8px">${esc(rec.text)}</div></details>`}
      <p class="av-note">📎 Salvato nell’argomento <b>${esc(rec.topic)}</b>: lo ritrovi nella lezione, scheda “✋ A mano”.</p>
      ${fixBox(rec)}
      ${extraHW(rec)}
      <div class="av-row"><button class="av-btn good" data-oral>🎤 Interroga col Tutor</button><button class="av-btn" data-tutor>🤖 Apri nel Tutor</button></div>
      <div class="av-row">${H.view ? '' : '<button class="av-btn" data-again>✍️ Riscrivi e riprova</button>'}<button class="av-btn ghost" data-lesson>📖 Apri la lezione</button>${H.view ? '<button class="av-btn ghost" data-delrec>🗑 Elimina</button>' : ''}<button class="av-btn soft" data-close>Chiudi</button></div>`;
  }

  function structureToNodes(st, topic) {
    const pal = (window.VSApp && VSApp.palette) ? VSApp.palette.length - 1 : 6, id0 = 'hwm_' + Date.now().toString(36), nodes = [];
    let k = 0;
    const walk = (n, pid, c) => { const id = id0 + '_' + (k++); nodes.push({ id, parentId: pid, text: n.t, relation: n.rel, colorIdx: c, x: 0, y: 0 }); n.kids.forEach((x, i) => walk(x, id, pid ? c : (i % Math.max(1, pal)) + 1)); };
    walk(handTree(st, '', topic), null, 0);
    return nodes;
  }
  // 41.5: dopo aver corretto il proprio testo (riassunto o mappa) si può far rivalutare: il voto precedente resta nello storico
  function fixBox(rec) {
    const st = rec.storia || [];
    const hist = st.length ? `<p class="av-note">Valutazioni precedenti: ${st.map(x => String(x.voto).replace('.', ',')).join(' → ')} → <b>${String(rec.voto).replace('.', ',')}</b></p>` : '';
    return `${hist}<details${st.length ? ' open' : ''}><summary class="av-label" style="cursor:pointer">✏️ Correggi il testo e fallo rivalutare</summary><div style="margin-top:8px;display:flex;flex-direction:column;gap:8px"><textarea class="av-input hw-ta" id="hw-fix" spellcheck="false" aria-label="Testo da rivalutare">${esc(rec.text || '')}</textarea><button class="av-btn good" data-fixeval>⚖️ Rivaluta il testo corretto</button><p class="av-note">${hasAI() ? 'Lo rilegge il Tutor AI.' : 'Valutazione di base sul dispositivo: con un motore AI attivo è più precisa.'}</p></div></details>`;
  }
  async function reEvalText() {
    const rec = H.rec; if (!rec) return; const L = lessonById(rec.lessonId); if (!L) return;
    const ta = $('hw-fix'); const text = ta ? ta.value.trim() : ''; if (text.length < 8) { toast('Scrivi almeno qualche parola da valutare'); return; }
    if (text === String(rec.text || '').trim()) { toast('Non hai cambiato il testo: correggilo e poi rivaluta'); return; }
    H.busy = true; render();
    let res;
    try { res = hasAI() ? await aiEval(L, rec.kind, text, null, null) : localEval(L, rec.kind, text, null); }
    catch (e) { res = localEval(L, rec.kind, text, null); res.note = 'Il Tutor AI non ha risposto (' + (e && e.message || e) + '): valutazione di base.'; }
    rec.storia = [...(rec.storia || []), { voto: rec.voto, stelle: rec.stelle, at: rec.at }];
    rec.text = text; rec.structure = null; rec.res = res; rec.voto = res.voto; rec.stelle = res.stelle; rec.at = Date.now();
    HW.save(HW.load().map(x => x.id === rec.id ? rec : x));
    window.dispatchEvent(new CustomEvent('am:handwork', { detail: rec }));
    H.busy = false; render();
    const prev = rec.storia[rec.storia.length - 1].voto;
    toast(res.voto > prev ? 'Rivalutato: sei migliorato!' : res.voto === prev ? 'Rivalutato: stesso voto' : 'Rivalutato: il voto è sceso, guarda cosa manca');
  }
  function extraHW(rec) {
    let h = '';
    const r = rec.res || {};
    if (r.approx && hasAI()) h += '<button class="av-btn soft" data-reai>🤖 Rivaluta con l’AI</button>';
    if (rec.kind === 'map' && rec.structure && (rec.structure.rami || []).length) h += '<button class="av-btn soft" data-tomap>🗺️ Trasforma in mappa digitale</button>';
    const L = lessonById(rec.lessonId);
    const ref = rec.kind === 'map' && L ? `<details><summary class="av-label" style="cursor:pointer">Confronta con la mappa della lezione</summary><div class="av-box" style="margin-top:8px"><b>${esc(L.topic)}</b><ul style="margin:6px 0 0;padding-left:20px;font-size:14px">${(L.sections || []).map(s => `<li>${esc(s.title)}</li>`).join('')}</ul>${(L.keyTerms || []).length ? `<p class="av-note" style="margin:6px 0 0">Parole chiave: ${(L.keyTerms || []).map(k => esc(k.term)).join(', ')}</p>` : ''}<button class="av-btn soft" style="margin-top:10px" data-cmpmap="${esc(rec.id)}">Confronta con la mappa dell\u2019app</button></div></details>` : '';
    return (h ? `<div class="av-row">${h}</div>` : '') + ref;
  }
  async function reEvalAI() {
    const rec = H.rec; if (!rec) return; const L = lessonById(rec.lessonId); if (!L) return;
    H.busy = true; render();
    try {
      const res = await aiEval(L, rec.kind, rec.text, rec.structure || null, null);
      rec.res = res; rec.voto = res.voto; rec.stelle = res.stelle;
      HW.save(HW.load().map(x => x.id === rec.id ? rec : x));
      try { const hub = window.AlgorHub; if (hub) { [].concat(res.mancanti || []).slice(0, 4).forEach(x => hub.addCard('Quale concetto di «' + L.topic + '» mancava nel tuo elaborato?', String(x), L.subject, L.id)); hub.saveCards(); } } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)}
      window.dispatchEvent(new CustomEvent('am:handwork', { detail: rec }));
    } catch (e) { VSApp.toast('Il Tutor AI non ha risposto (' + (e && e.message || e) + ')'); }
    H.busy = false; render();
  }
  async function onHwChange(e) {
    const t = e.target;
    if (t.id === 'hw-lesson') { H.lessonId = t.value; render(); return; }
    if (t.id === 'hw-closed') { H.closed = t.checked; return; }
    if (t.id === 'hw-cam' || t.id === 'hw-gal') {
      const files = [...(t.files || [])].slice(0, 3 - H.pages.length);
      for (const f of files) { try { H.pages.push(await fileToPage(f)); } catch { toast('Non riesco a leggere questa immagine'); } }
      render();
    }
  }
  async function onHwClick(e) {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if (d.kind) { H.kind = d.kind; render(); }
    else if (d.say) { tryDo(() => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(bodyEl().querySelector('.bub').textContent); u.lang = 'it-IT'; speechSynthesis.speak(u); }); }
    else if (d.go) { H.step = +d.go; render(); }
    else if (d.cam != null) $('hw-cam').click();
    else if (d.gal != null) $('hw-gal').click();
    else if (d.rot != null) { const i = +d.rot; H.pages[i] = await rotatePage(H.pages[i]); render(); }
    else if (d.del != null) { H.pages.splice(+d.del, 1); render(); }
    else if (d.type != null) { H.text = ''; H.structure = null; H.uncertain = []; H.readInfo = 'Scrivi qui il testo del tuo foglio.'; H.step = 3; render(); }
    else if (d.read != null) {
      H.step = 3; H.busy = true; render();
      const setProg = (p, m) => { const b = $('hw-bar'), s = $('hw-msg'); if (b) b.style.width = p + '%'; if (s) s.textContent = m; };
      const r = await readPages(setProg);
      H.text = r.text; H.structure = r.structure; H.uncertain = r.unc; H.readInfo = r.info; H.busy = false; render();
    }
    else if (d.eval != null) await doEval();
    else if (d.again != null) { H.step = 1; H.pages = []; H.text = ''; H.structure = null; H.rec = null; H.view = false; render(); }
    else if (d.lesson != null) { const L = lessonById(H.rec ? H.rec.lessonId : H.lessonId); closeModal(H.el); if (L) tryDo(() => window.AlgorScanner.openLesson(L)); }
    else if (d.delrec != null) { if (confirm('Eliminare questo compito dall’argomento?')) { HW.save(HW.load().filter(x => x.id !== H.rec.id)); window.dispatchEvent(new CustomEvent('am:handwork')); closeModal(H.el); } }
    else if (d.reai != null) await reEvalAI();
    else if (d.fixeval != null) await reEvalText();
    else if (d.oral != null) { const rec = H.rec; if (rec && window.VSTutor) { closeModal(H.el); window.VSTutor.open(rec.lessonId, { oral: true }); } }
    else if (d.tutor != null) { const rec = H.rec; if (rec && window.VSTutor) { closeModal(H.el); window.VSTutor.open(rec.lessonId); } }
    else if (d.cmpmap != null) { const rec = H.rec; if (rec && window.VSAIMap) window.VSAIMap.openCompare({ lessonId: rec.lessonId, ourKey: 'hw:' + rec.id }); }   // 1.0.52
    else if (d.tomap != null) {
      const rec = H.rec; if (!rec || !rec.structure) return;
      VSApp.loadMap((rec.structure.centro || rec.topic) + ' (la mia mappa)', structureToNodes(rec.structure, rec.topic));
      closeModal(H.el); try { window.VSShell.go('studio'); } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)}
      VSApp.toast('Mappa creata dal tuo disegno: ora puoi modificarla');
    }
    else if (d.close != null) closeModal(H.el);
  }

  async function doEval() {
    const L = lessonById(H.lessonId); if (!L) return;
    H.step = 4; H.busy = true; render();
    let res, note = '';
    try {
      if (hasAI()) { let canPh = false; try { canPh = window.AlgorAI.canReadPhotos(); } catch(_e){window.VSLog&&VSLog.warn('math-lab',_e)} res = await aiEval(L, H.kind, H.text, H.structure, H.kind === 'map' && canPh ? H.pages.slice(0, 3).map(p => p.data.split(',')[1]) : null); }
      else res = localEval(L, H.kind, H.text, H.structure);
    } catch (e) {
      res = localEval(L, H.kind, H.text, H.structure);
      res.note = e.message === 'json' ? 'Il Tutor AI ha risposto in un formato non valido.' : 'Il Tutor AI non ha risposto (' + e.message + ').';
    }
    const thumb = H.pages.length ? await thumbOf(H.pages[0]) : '';
    const rec = { id: 'hw_' + Date.now().toString(36), lessonId: L.id, topic: L.topic, subject: L.subject || '', unit: L.unit || '', kind: H.kind, at: Date.now(), text: H.text, voto: res.voto, stelle: res.stelle, res, thumb, pages: H.pages.length, closed: !!H.closed, structure: H.structure || null };
    const all = HW.load(); all.unshift(rec);
    if (!HW.save(all)) toast('Memoria piena: non sono riuscito a salvare il compito. Libera spazio dalle lezioni vecchie.');
    H.rec = rec; H.busy = false; H.view = false;
    reward(Math.max(1, res.stelle), 8 + Math.round(res.voto * 2) + (H.closed ? 5 : 0), 'compito a mano');
    try {
      const hub = window.AlgorHub; let n = 0;
      const add = (f, b) => { if (f && b && hub.addCard(f, b, L.subject, L.id)) n++; };
      (res.mancanti || []).slice(0, 4).forEach(x => add('Quale concetto di «' + L.topic + '» mancava nel tuo elaborato?', String(x)));
      (res.errori || []).slice(0, 4).forEach(e => { if (e && e.testo) add('Correggi: «' + e.testo + '»', (e.correzione || '') + (e.motivo ? '\n\n' + e.motivo : '')); });
      if (n) { hub.saveCards(); setTimeout(() => VSApp.toast(n + (n === 1 ? ' flashcard aggiunta al ripasso' : ' flashcard aggiunte al ripasso')), 1400); }
    } catch(e){window.VSLog&&VSLog.warn('math-lab',e)}
    window.dispatchEvent(new CustomEvent('am:handwork', { detail: rec }));
    toast((rec.kind === 'map' ? 'Mappa salvata: la ritrovi in “Verifica & A mano” e nel Tutor.' : 'Elaborato salvato in “Verifica & A mano”.'));
    render();
  }

  window.AlgorHand = {
    open(o) {
      o = o || {}; const m = hwEnsure();
      const cur = tryDo(() => window.AlgorScanner.current);
      const lessons = lessonsList();
      Object.assign(H, { step: 1, pages: [], text: '', structure: null, uncertain: [], readInfo: '', rec: null, view: false, busy: false, closed: false });
      H.kind = o.kind || H.kind || 'summary';
      H.lessonId = o.lessonId || (cur && cur.id) || (lessons[0] && lessons[0].id) || '';
      if (o.step) H.step = o.step;
      render(); openModal(m);
    },
    view(id) {
      const rec = HW.load().find(x => x.id === id); if (!rec) return;
      const m = hwEnsure(); Object.assign(H, { step: 4, rec, view: true, busy: false, lessonId: rec.lessonId });
      render(); openModal(m);
    },
    forLesson: id => HW.forLesson(id),
    localEval
  };

  /* ---- Scheda "A mano" dentro la lezione ---- */
  function renderPane(L) {
    const box = $('pane-hand'); if (!box || !L) return;
    const list = HW.forLesson(L.id);
    const dt = t => window.vsDate(t, { day: 'numeric', month: 'short' }) || '—';
    const best = k => { const v = list.filter(x => x.kind === k); return v.length ? v.reduce((a, b) => (b.voto > a.voto ? b : a)) : null; };
    const card = (k, ico, title) => {
      const b = best(k), A = assignmentFor(L, k);
      const asg = k === 'summary'
        ? `Scrivi su carta un riassunto di circa <b>${A.target} parole</b>, con parole tue${A.terms.length ? `, usando: ${A.terms.map(t => '<b>' + esc(t) + '</b>').join(', ')}` : ''}.`
        : `Disegna su carta una mappa con <b>«${esc(L.topic)}»</b> al centro e almeno <b>${A.branches} rami</b>: parole chiave brevi e frecce con una scritta sul collegamento.`;
      return `<div class="av-box hw-card"><div class="av-h">${ico} ${title} ${b ? `<span class="hw-ok">✔ ${String(b.voto).replace('.', ',')}/10</span>` : '<span class="hw-todo">da fare</span>'}</div><p class="av-note" style="margin:4px 0 10px">${asg}</p><div class="av-row"><button class="av-btn" data-hscan="${k}">📷 Ho scritto: scansiona</button><button class="av-btn ghost" data-hk="${k}">Vedi la consegna</button></div></div>`;
    };
    box.innerHTML = `<div class="pane-title">Elaborati a mano</div>
      <p class="av-note" style="margin:0">1) Scrivi o disegna su carta · 2) Scansiona il foglio · 3) Il Tutor AI lo legge, lo valuta rispetto a questa lezione e trasforma le lacune in flashcard.</p>
      ${card('summary', '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 20l4-1L19 8l-3-3L5 16z"/></svg>', 'Riassunto a mano')}${card('map', '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="8" y="3" width="8" height="5" rx="1"/><rect x="2" y="16" width="8" height="5" rx="1"/><rect x="14" y="16" width="8" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/></svg>', 'Mappa concettuale')}
      ${list.length ? `<div class="hw-hist">${list.map(x => `<button class="hw-h" data-hv="${esc(x.id)}">${x.thumb ? `<img src="${x.thumb}" alt="">` : `<span style="font-size:34px;width:64px;text-align:center">${x.kind === 'map' ? '🗺️' : '✍️'}</span>`}<span class="m"><b>${x.kind === 'map' ? 'Mappa concettuale' : 'Riassunto'}</b><small>${dt(x.at)} · ${esc(x.res && x.res.engine || '')}</small></span><span class="st"><span style="color:#f59e0b">${stars(x.stelle)}</span><br><small>${String(x.voto).replace('.', ',')}/10</small></span></button>`).join('')}</div>` : '<div class="empty-hint">Ancora nessun elaborato a mano per questo argomento.</div>'}`;
    box.onclick = e => {
      const s = e.target.closest('[data-hscan]'), a = e.target.closest('[data-hk]'), v = e.target.closest('[data-hv]');
      if (s) window.AlgorHand.open({ lessonId: L.id, kind: s.dataset.hscan, step: 2 });
      else if (a) window.AlgorHand.open({ lessonId: L.id, kind: a.dataset.hk });
      else if (v) window.AlgorHand.view(v.dataset.hv);
    };
  }
  function badge(L) { const b = $('hand-count-badge'); if (b) b.textContent = L ? (HW.forLesson(L.id).length || '') : ''; }
  window.addEventListener('am:lesson-open', e => { const L = e.detail; badge(L); renderPane(L); });
  window.addEventListener('am:lesson-pane', e => { if (e.detail && e.detail.pane === 'hand') renderPane(e.detail.lesson); });
  window.addEventListener('am:handwork', () => { const L = tryDo(() => window.AlgorScanner.current); badge(L); renderPane(L); });

  /* ---- Pulsanti ---- */
  function wire() {
    const a = $('btn-open-mathlab'), b = $('btn-open-hand');
    if (a) a.addEventListener('click', () => window.AlgorMath.open());
    if (b) b.addEventListener('click', () => window.AlgorHand.open({}));
    const mh = $('btn-map-hand');
    if (mh) mh.addEventListener('click', () => {
      const ls = lessonsList(), title = norm((document.getElementById('map-title') || {}).value || '');
      const L = ls.find(x => norm(x.topic) === title) || tryDo(() => window.AlgorScanner.current) || ls[0];
      window.AlgorHand.open({ lessonId: L && L.id, kind: 'map' });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
