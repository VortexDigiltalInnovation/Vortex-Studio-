/* Vortex Study v25 — modulo: Laboratorio Matematica/Geometria, Tutor maieutico, Compito a mano */
/* ============ AlgorMath engine: parser sicuro, passi, equazioni lineari, geometria ============ */
(function (root) {
  'use strict';
  const PI = 3.14; // approssimazione scolastica
  const r4 = n => Math.round(n * 10000) / 10000;
  const fmt = n => {
    if (!Number.isFinite(n)) return String(n);
    let s = String(r4(n));
    if (/e/i.test(s)) s = n.toExponential(3);
    return s.replace('.', ',').replace(/^-/, '−');
  };
  const MAXTOK = 90;

  /* ---------- Tokenizer ---------- */
  function tokenize(src, allowVar) {
    const t = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) {
        let j = i; while (j < src.length && /[\d]/.test(src[j])) j++;
        if (/[.,]/.test(src[j] || '') && /\d/.test(src[j + 1] || '')) { j++; while (j < src.length && /\d/.test(src[j])) j++; }
        t.push({ k: 'n', v: parseFloat(src.slice(i, j).replace(',', '.')) }); i = j; continue;
      }
      if ('+-*/^()'.includes(c)) { t.push({ k: c }); i++; continue; }
      if ('×·✕∙'.includes(c)) { t.push({ k: '*' }); i++; continue; }
      if (c === '÷') { t.push({ k: '/' }); i++; continue; }
      if (c === '−' || c === '–') { t.push({ k: '-' }); i++; continue; }
      if (c === '²') { t.push({ k: '^' }, { k: 'n', v: 2 }); i++; continue; }
      if (c === '³') { t.push({ k: '^' }, { k: 'n', v: 3 }); i++; continue; }
      if (c === 'π') { t.push({ k: 'pi' }); i++; continue; }
      if (c === '√') { t.push({ k: 'sqrt' }); i++; continue; }
      if (/[a-z]/i.test(c)) {
        if (/^sqrt/i.test(src.slice(i))) { t.push({ k: 'sqrt' }); i += 4; continue; }
        if (/^pi\b/i.test(src.slice(i))) { t.push({ k: 'pi' }); i += 2; continue; }
        if (allowVar) { t.push({ k: 'v', v: c.toLowerCase() }); i++; continue; }
      }
      throw new Error('char:' + c);
    }
    if (t.length > MAXTOK) throw new Error('long');
    // moltiplicazione implicita: 2(3+4), (1+2)(3+4), 3x, 2π, x(…)
    const out = [];
    t.forEach((tk, idx) => {
      const prev = out[out.length - 1];
      const startsAtom = ['n', '(', 'v', 'pi', 'sqrt'].includes(tk.k);
      const prevEnds = prev && ['n', ')', 'v', 'pi'].includes(prev.k);
      if (prev && startsAtom && prevEnds && !(prev.k === 'n' && tk.k === 'n')) out.push({ k: '*' });
      out.push(tk);
    });
    return out;
  }

  /* ---------- Parser → AST ---------- */
  function parse(tokens) {
    let p = 0;
    const peek = () => tokens[p] && tokens[p].k;
    function expr() {
      let l = term();
      while (peek() === '+' || peek() === '-') { const op = tokens[p++].k; l = { t: 'bin', op, l, r: term() }; }
      return l;
    }
    function term() {
      let l = unary();
      while (peek() === '*' || peek() === '/') { const op = tokens[p++].k; l = { t: 'bin', op, l, r: unary() }; }
      return l;
    }
    function unary() {
      if (peek() === '-') { p++; const e = unary(); return e.t === 'num' && !e.sym ? { t: 'num', v: -e.v } : { t: 'neg', e }; }
      if (peek() === '+') { p++; return unary(); }
      return pow();
    }
    function pow() {
      const b = atom();
      if (peek() === '^') { p++; const e = unary(); return { t: 'bin', op: '^', l: b, r: e }; }
      return b;
    }
    function atom() {
      const k = peek();
      if (k === 'n') return { t: 'num', v: tokens[p++].v };
      if (k === 'pi') { p++; return { t: 'num', v: PI, sym: 'π' }; }
      if (k === 'v') return { t: 'var', n: tokens[p++].v };
      if (k === 'sqrt') { p++; const e = atom(); return { t: 'fn', name: '√', e: e.t === 'par' ? e : { t: 'par', e } }; }
      if (k === '(') {
        p++; const e = expr();
        if (peek() !== ')') throw new Error('paren');
        p++;
        return e.t === 'num' ? e : { t: 'par', e };
      }
      throw new Error('syntax');
    }
    const ast = expr();
    if (p < tokens.length) throw new Error('syntax');
    return ast;
  }

  /* ---------- Rendering ---------- */
  const SYM = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };
  function show(n, hide) {
    switch (n.t) {
      case 'num': if (n.sym && !n.done) return n.sym; if (hide && n.from != null) return '[risultato del passo ' + (n.from + 1) + ']'; return fmt(n.v);
      case 'var': return n.n;
      case 'neg': return '−' + show(n.e, hide);
      case 'par': return '(' + show(n.e, hide) + ')';
      case 'fn': return n.name + (n.e.t === 'par' && n.e.e.t === 'num' ? show(n.e.e, hide) : show(n.e, hide));
      case 'bin': if (n.op === '^' && n.r.t === 'num' && (n.r.v === 2 || n.r.v === 3) && n.r.from == null && n.l.t !== 'bin') return show(n.l, hide) + (n.r.v === 2 ? '²' : '³');
        return show(n.l, hide) + ' ' + SYM[n.op] + ' ' + show(n.r, hide) + '';
    }
  }
  const showPow = n => n; // segnaposto

  /* ---------- Calcolo in colonna, come a scuola (con i passaggi spiegati) ---------- */
  const POS_I = ['unità', 'decine', 'centinaia', 'migliaia', 'decine di migliaia', 'centinaia di migliaia', 'milioni'];
  const POS_D = ['decimi', 'centesimi', 'millesimi', 'decimillesimi', 'centimillesimi', 'milionesimi'];
  const posName = (p, decs) => p < decs ? POS_D[decs - 1 - p] || 'cifra decimale' : POS_I[p - decs] || 'cifre più a sinistra';
  function dstr(v) {
    if (!Number.isFinite(v) || v < 0) return null;
    const s = (Math.round(v * 1e6) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    if (s.length > 16) return null;
    const [i, d = ''] = s.split('.'); return { i, d, s };
  }
  const itn = (i, d) => d ? i + ',' + d : i;
  const elide = s => { s = String(s); return s === '1' || s === '11' || s[0] === '8'; };
  const nel = s => elide(s) ? 'nell’' + s : 'nel ' + s;
  const il = (s, cap) => (elide(s) ? (cap ? 'L’' : 'l’') : (cap ? 'Il ' : 'il ')) + s;
  const strip0 = s => s.replace(/^0+(?=\d)/, '');
  const G = (h, lines, sec) => ({ h, lines: [].concat(lines), sec });
  const gcdB = (a, b) => { while (b) { [a, b] = [b, a % b]; } return a; };

  function addDetail(a, b, sub) {
    const A = dstr(a), B = dstr(b); if (!A || !B) return null;
    const decs = Math.max(A.d.length, B.d.length);
    const x = A.i + A.d.padEnd(decs, '0'), y = B.i + B.d.padEnd(decs, '0');
    const L = Math.max(x.length, y.length), X = x.padStart(L, '0'), Y = y.padStart(L, '0');
    const g = [G('Incolonna i numeri', decs ? `Scrivo i numeri uno sotto l’altro con la <b>virgola sotto la virgola</b>; aggiungo degli zeri per avere lo stesso numero di decimali: ${itn(A.i, A.d.padEnd(decs, '0'))} e ${itn(B.i, B.d.padEnd(decs, '0'))}.` : 'Scrivo i numeri uno sotto l’altro, con le cifre allineate a destra (unità sotto unità, decine sotto decine…).')];
    if (!sub) {
      let carry = 0, out = '';
      for (let p = 0; p < L; p++) {
        const da = +X[L - 1 - p], db = +Y[L - 1 - p], s = da + db + carry;
        const nm = posName(p, decs);
        g.push(G(`Colonna: ${nm}`, `${da} + ${db}${carry ? ' + ' + carry + ' (riporto)' : ''} = ${s}` + (s >= 10 ? ` → scrivo <b>${s % 10}</b> e riporto <b>1</b>` : ` → scrivo <b>${s}</b>`) + (p === decs - 1 && decs ? '. Ora metto la virgola.' : '')));
        out = (s % 10) + out; carry = s >= 10 ? 1 : 0;
      }
      if (carry) { g.push(G('Riporto finale', 'Resta il riporto 1: lo scrivo a sinistra.')); out = '1' + out; }
      const ri = decs ? out.slice(0, out.length - decs) : out, rd = decs ? out.slice(out.length - decs) : '';
      g.push(G('Risultato', `Leggo il numero ottenuto: <b>${itn(strip0(ri), rd.replace(/0+$/, ''))}</b>`));
      return g;
    }
    let borrow = 0, out = '';
    for (let p = 0; p < L; p++) {
      const da = +X[L - 1 - p], db = +Y[L - 1 - p], top = da - borrow, nm = posName(p, decs);
      let t;
      if (top < db) { const t10 = top + 10, r = t10 - db; t = `${da}${borrow ? ' − 1 (prestito dato)' : ''} è troppo piccolo per togliere ${db}: prendo <b>1 in prestito</b> dalla cifra a sinistra e ho ${t10}. ${t10} − ${db} = <b>${r}</b>`; out = r + out; borrow = 1; }
      else { const r = top - db; t = `${borrow ? da + ' − 1 (prestito dato) = ' + top + '. ' : ''}${top} − ${db} = <b>${r}</b>`; out = r + out; borrow = 0; }
      if (p === decs - 1 && decs) t += '. Ora metto la virgola.';
      g.push(G(`Colonna: ${nm}`, t));
    }
    const ri = decs ? out.slice(0, out.length - decs) : out, rd = decs ? out.slice(out.length - decs) : '';
    g.push(G('Risultato', `Leggo il numero ottenuto: <b>${itn(strip0(ri), rd.replace(/0+$/, ''))}</b>`));
    return g;
  }
  function subDetail(a, b) {
    if (a >= b) return addDetail(a, b, true);
    const g = addDetail(b, a, true); if (!g) return null;
    g.unshift(G('Attenzione: il risultato è negativo', `${fmt(a)} è più piccolo di ${fmt(b)}. Calcolo ${fmt(b)} − ${fmt(a)} (il numero grande meno il piccolo) e davanti al risultato metto il <b>segno meno</b>.`));
    return g;
  }
  function mulDetail(a, b) {
    const A = dstr(a), B = dstr(b); if (!A || !B) return null;
    let xs = strip0(A.i + A.d), ys = strip0(B.i + B.d); const decs = A.d.length + B.d.length;
    if (xs === '0' || ys === '0') return [G('Moltiplicare per zero', 'Qualsiasi numero moltiplicato per 0 dà <b>0</b>.')];
    const g = []; let swapNote = '';
    if (ys.length > xs.length) { [xs, ys] = [ys, xs]; swapNote = ' Scambio i fattori (la moltiplicazione è commutativa) per avere meno righe.'; }
    g.push(G('Prepara la moltiplicazione', (decs ? `Tolgo le virgole e moltiplico ${xs} × ${ys} come se fossero numeri interi: alla fine rimetto la virgola (${decs} ${decs === 1 ? 'cifra decimale' : 'cifre decimali'} in tutto).` : `Scrivo ${xs} sopra e ${ys} sotto, cifre allineate a destra.`) + swapNote));
    const X = BigInt(xs), partials = [];
    for (let p = 0; p < ys.length; p++) {
      const dg = +ys[ys.length - 1 - p], nm = posName(p, 0);
      if (dg === 0) { g.push(G(`Cifra: ${nm} (0)`, 'La cifra è 0: il prodotto parziale è 0, salto la riga.')); continue; }
      const pr = X * BigInt(dg), sh = pr.toString() + '0'.repeat(p);
      partials.push(sh);
      g.push(G(`Cifra: ${nm} (${dg})`, `${xs} × ${dg} = ${pr}` + (p ? ` → scrivo <b>${sh}</b> (sposto di ${p} ${p === 1 ? 'posto' : 'posti'} a sinistra, mettendo ${p === 1 ? 'uno zero' : p + ' zeri'})` : ` → scrivo <b>${pr}</b>`)));
    }
    const tot = BigInt(xs) * BigInt(ys);
    if (partials.length > 1) g.push(G('Somma i prodotti parziali', `${partials.join(' + ')} = <b>${tot}</b>`));
    if (decs) { const ts = tot.toString().padStart(decs + 1, '0'); g.push(G('Rimetti la virgola', `Parto da destra e conto ${decs} ${decs === 1 ? 'cifra' : 'cifre'}: <b>${itn(strip0(ts.slice(0, ts.length - decs)), ts.slice(ts.length - decs).replace(/0+$/, ''))}</b>`)); }
    else g.push(G('Risultato', `Il prodotto è <b>${tot}</b>`));
    return g;
  }
  function powDetail(a, e) {
    const A = dstr(a); if (!A || A.d || !Number.isInteger(e) || e < 2 || e > 6) return null;
    const x = BigInt(A.i), g = [G('Che cosa significa', `${A.i}<sup>${e}</sup> vuol dire ${A.i} moltiplicato per sé stesso ${e} volte: ${Array(e).fill(A.i).join(' × ')}.`)];
    let cur = x;
    for (let k = 2; k <= e; k++) { const nx = cur * x; g.push(G(`Moltiplicazione ${k - 1} di ${e - 1}`, `${cur} × ${A.i} = <b>${nx}</b>`)); cur = nx; }
    return g;
  }
  function divDetail(a, b) {
    const A0 = dstr(a), B0 = dstr(b); if (!A0 || !B0) return null;
    const k = Math.max(A0.d.length, B0.d.length);
    const A = BigInt(strip0(A0.i + A0.d.padEnd(k, '0'))), B = BigInt(strip0(B0.i + B0.d.padEnd(k, '0')));
    if (B === 0n) return null;
    const g = [], dig = A.toString();
    if (k) g.push(G('Elimina le virgole', `Moltiplico dividendo e divisore per ${'1' + '0'.repeat(k)} per avere un divisore intero: ${A0.s.replace('.', ',')} : ${B0.s.replace('.', ',')} diventa <b>${A} : ${B}</b>.`));
    // --- parte intera ---
    let i = 0, cur = 0n; const tested = [];
    while (i < dig.length) { cur = cur * 10n + BigInt(dig[i]); i++; if (cur >= B) break; tested.push(cur.toString()); }
    let qInt = '';
    if (cur < B) {
      g.push(G('Il divisore è più grande', `${il(B, 1)} non entra nemmeno in tutto ${A}: il quoziente intero è <b>0</b> e il resto è <b>${A}</b>.`, 'Parte intera e resto'));
      qInt = '0'; cur = A;
    } else {
      g.push(G('Prendi le prime cifre', tested.length ? `${il(B, 1)} non entra ${tested.map(t => nel(t)).join(' né ')}, quindi considero <b>${cur}</b>.` : `${il(B, 1)} entra già ${nel(cur.toString())}: parto da <b>${cur}</b>.`, 'Parte intera e resto'));
      let first = true;
      while (true) {
        const q = cur / B, pr = q * B, rem = cur - pr;
        const lines = [{ t: `Quante volte sta ${il(B)} ${nel(cur.toString())}?`, lv: 0 }];
        if (q > 0n) { lines.push({ t: `${B} × ${q} = ${pr}`, lv: 1 }); lines.push({ t: `${B} × ${q + 1n} = ${(q + 1n) * B} (troppo grande)`, lv: 1 }); }
        else lines.push({ t: `${il(B, 1)} non sta ${nel(cur.toString())}: scrivo 0 al quoziente`, lv: 1 });
        lines.push({ t: `Scrivo <b>${q}</b> al quoziente e calcolo il resto: ${cur} − ${pr} = <b>${rem}</b>`, lv: 1 });
        g.push(G(first ? 'Prima cifra del quoziente' : 'Cifra successiva del quoziente', lines)); first = false;
        qInt += q.toString();
        if (i < dig.length) { cur = rem * 10n + BigInt(dig[i]); g.push(G('Abbassa la cifra successiva', `Abbasso il ${dig[i]}: ottengo <b>${cur}</b>.`)); i++; }
        else { cur = rem; break; }
      }
    }
    qInt = strip0(qInt); const rInt = cur;
    const intOnly = k === 0;
    if (rInt === 0n) { g.push(G('Resto zero: divisione esatta', `Il resto è 0, quindi il risultato è <b>${qInt}</b>.<br>Verifica: ${qInt} × ${B} = ${BigInt(qInt) * B}.`)); return g; }
    // --- parte decimale ---
    const digits = [], seen = new Map(); seen.set(rInt.toString(), 0); let r = rInt, per = -1, cap = false;
    g.push(G('Il resto non è zero: continuo con i decimali', `Il resto è ${rInt}. Metto la <b>virgola</b> al quoziente e aggiungo uno zero al resto (diventa ${rInt * 10n}).`, 'Parte decimale'));
    for (let n = 0; n < 24; n++) {
      const c = r * 10n, q = c / B, pr = q * B, rem = c - pr; digits.push(q.toString());
      g.push(G(`Decimale ${n + 1}`, `${c} : ${B} → ${B} × ${q} = ${pr}, resto <b>${rem}</b> (quoziente: <b>${qInt},${digits.join('')}</b>)`));
      if (rem === 0n) { r = 0n; break; }
      if (seen.has(rem.toString())) { per = seen.get(rem.toString()); r = rem; break; }
      seen.set(rem.toString(), n + 1); r = rem;
      if (n === 23) cap = true;
    }
    const ov = s => `<span style="text-decoration:overline">${s}</span>`;
    let dec;
    if (r === 0n) { dec = `${qInt},${digits.join('')}`; g.push(G('Resto zero: i decimali finiscono', `La divisione si ferma: i decimali sono finiti.`)); }
    else if (per >= 0) { dec = `${qInt},${digits.slice(0, per).join('')}${ov(digits.slice(per).join(''))}`; g.push(G('Il resto si ripete', `Il resto torna a ${r}, già incontrato: le cifre decimali si ripetono sempre uguali (<b>periodo ${digits.slice(per).join('')}</b>).`)); }
    else { dec = `${qInt},${digits.join('')}…`; g.push(G('Mi fermo qui', 'Ho calcolato abbastanza cifre: posso arrotondare.')); }
    const res = [];
    if (intOnly && qInt !== '0') {
      res.push(`Con resto: <b>${qInt}</b> con resto <b>${rInt}</b> (infatti ${qInt} × ${B} + ${rInt} = ${BigInt(qInt) * B + rInt})`);
      const gg = gcdB(rInt, B); res.push(`In frazione: ${qInt} + ${rInt}/${B}${gg > 1n ? ` = ${qInt} + <b>${rInt / gg}/${B / gg}</b> (semplifico dividendo per ${gg})` : ''}`);
    } else if (intOnly) { const gg = gcdB(rInt, B); res.push(`In frazione: <b>${rInt / gg}/${B / gg}</b>${gg > 1n ? ` (semplifico dividendo per ${gg})` : ''}`); }
    res.push(`In decimale: <b>${dec}</b>${per >= 0 || cap ? ` (circa ${fmt(Math.round(a / b * 100) / 100)})` : ''}`);
    g.push(G('Riassumendo', res, 'Risultato finale'));
    return g;
  }
  function makeDetail(kind, a, b) {
    try {
      if (kind === 'add') return addDetail(a, b, false);
      if (kind === 'sub') return subDetail(a, b);
      if (kind === 'mul') return mulDetail(a, b);
      if (kind === 'div') return divDetail(a, b);
      if (kind === 'pow') return powDetail(a, b);
    } catch (e) { }
    return null;
  }

  /* ---------- Riduzione passo-passo ---------- */
  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const KIND = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '^': 'pow' };
  function ready(n) {
    if (n.t === 'bin') return n.l.t === 'num' && n.r.t === 'num';
    if (n.t === 'neg') return n.e.t === 'num';
    if (n.t === 'fn') return n.e.t === 'par' ? n.e.e.t === 'num' : n.e.t === 'num';
    return false;
  }
  // trova il nodo pronto più profondo (parentesi) e più a sinistra
  function pick(n, depth, best) {
    if (!n) return best;
    const d = n.t === 'par' ? depth + 1 : depth;
    if (n.t === 'bin') { best = pick(n.l, d, best); best = pick(n.r, d, best); }
    else if (n.t === 'neg' || n.t === 'par' || n.t === 'fn') best = pick(n.e, d, best);
    if (ready(n) && (!best || d > best.d)) best = { n, d };
    return best;
  }
  function compute(n) {
    if (n.t === 'neg') return -n.e.v;
    if (n.t === 'fn') { const v = (n.e.t === 'par' ? n.e.e : n.e).v; if (v < 0) throw new Error('sqrtneg'); return Math.sqrt(v); }
    const a = n.l.v, b = n.r.v;
    switch (n.op) {
      case '+': return a + b; case '-': return a - b; case '*': return a * b;
      case '/': if (b === 0) throw new Error('div0'); return a / b;
      case '^': { const v = Math.pow(a, b); if (!Number.isFinite(v) || Math.abs(v) > 1e15) throw new Error('big'); return v; }
    }
  }
  function replaceNode(root, target, rep) {
    if (root === target) return rep;
    if (root.t === 'bin') { const l = replaceNode(root.l, target, rep), r = replaceNode(root.r, target, rep); return (l === root.l && r === root.r) ? root : { ...root, l, r }; }
    if (root.t === 'neg' || root.t === 'par' || root.t === 'fn') {
      const e = replaceNode(root.e, target, rep);
      if (e === root.e) return root;
      if (root.t === 'par' && e.t === 'num') return e;       // (5) → 5 senza passo extra
      if (root.t === 'fn' && root.e.t === 'par' && e.t === 'num') return { ...root, e: { t: 'par', e } };
      return { ...root, e };
    }
    return root;
  }
  function hasAddSub(n) {
    if (n.t === 'bin') return n.op === '+' || n.op === '-' || hasAddSub(n.l) || hasAddSub(n.r);
    if (n.t === 'neg' || n.t === 'par' || n.t === 'fn') return hasAddSub(n.e);
    return false;
  }
  function contains(n, f) { if (f(n)) return true; if (n.t === 'bin') return contains(n.l, f) || contains(n.r, f); if (n.e) return contains(n.e, f); return false; }

  function solveExpression(src) {
    const ast0 = parse(tokenize(src, false));
    if (ast0.t === 'num') return { kind: 'expr', trivial: true, value: ast0.v, steps: [], chain: [show(ast0)], start: show(ast0), usesPi: !!ast0.sym };
    let ast = ast0; const steps = [], chain = [show(ast)];
    const usesPi = contains(ast0, n => n.t === 'num' && n.sym);
    const usesSqrt = contains(ast0, n => n.t === 'fn');
    let guard = 0;
    while (ast.t !== 'num') {
      if (++guard > 60) throw new Error('long');
      const pk = pick(ast, 0, null);
      if (!pk) throw new Error('stuck');
      const n = pk.n, val = compute(n), idx = steps.length;
      const rest = hasAddSub(replaceNode(ast, n, { t: 'num', v: 0 }));
      let step;
      if (n.t === 'bin') {
        const kind = KIND[n.op];
        step = { kind, depth: pk.d, a: show(n.l, true), b: show(n.r, true), aV: show(n.l), bV: show(n.r), op: SYM[n.op], restAddSub: rest, value: val, detail: (n.l.sym && !n.l.done) || (n.r.sym && !n.r.done) ? null : makeDetail(kind, n.l.v, n.r.v) };
      } else if (n.t === 'neg') step = { kind: 'neg', depth: pk.d, a: show(n.e, true), aV: show(n.e), value: val };
      else step = { kind: 'sqrt', depth: pk.d, a: show(n.e, true), aV: show(n.e.t === 'par' ? n.e.e : n.e), value: val };
      steps.push(step);
      const numNode = { t: 'num', v: val, from: idx, done: true };
      ast = replaceNode(ast, n, numNode);
      chain.push(show(ast));
    }
    return { kind: 'expr', value: ast.v, steps, chain, start: chain[0], usesPi, usesSqrt };
  }

  /* ---------- Equazioni lineari in una incognita ---------- */
  function lin(n, name) {
    switch (n.t) {
      case 'num': return { a: 0, b: n.v };
      case 'var': if (name.v && name.v !== n.n) throw new Error('twovars'); name.v = n.n; return { a: 1, b: 0 };
      case 'par': return lin(n.e, name);
      case 'neg': { const x = lin(n.e, name); return { a: -x.a, b: -x.b }; }
      case 'fn': throw new Error('nonlinear');
      case 'bin': {
        const l = lin(n.l, name), r = lin(n.r, name);
        if (n.op === '+') return { a: l.a + r.a, b: l.b + r.b };
        if (n.op === '-') return { a: l.a - r.a, b: l.b - r.b };
        if (n.op === '*') { if (l.a && r.a) throw new Error('nonlinear'); return l.a ? { a: l.a * r.b, b: l.b * r.b } : { a: l.b * r.a, b: l.b * r.b }; }
        if (n.op === '/') { if (r.a) throw new Error('nonlinear'); if (r.b === 0) throw new Error('div0'); return { a: l.a / r.b, b: l.b / r.b }; }
        if (n.op === '^') throw new Error('nonlinear');
      }
    }
    throw new Error('syntax');
  }
  const linStr = (a, b, v) => {
    let s = '';
    if (a) s += (a === 1 ? '' : a === -1 ? '−' : fmt(a)) + v;
    if (b || !a) s += (s ? (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) : fmt(b));
    return s;
  };
  function solveEquation(src) {
    const parts = src.split('=');
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) throw new Error('eq');
    const L = parse(tokenize(parts[0], true)), R = parse(tokenize(parts[1], true));
    const name = { v: null };
    const l = lin(L, name), r = lin(R, name);
    const v = name.v;
    if (!v) throw new Error('novar');
    const a = l.a - r.a, c = r.b - l.b;
    const chain = [];
    const simpleL = linStr(l.a, l.b, v), simpleR = linStr(r.a, r.b, v);
    chain.push('Equazione semplificata: ' + simpleL + ' = ' + simpleR);
    let value = null, answer = '';
    if (a === 0) {
      if (c === 0) { answer = 'Vale per qualsiasi numero: l’equazione è un’identità.'; chain.push('I termini con ' + v + ' si annullano e restano numeri uguali.'); }
      else { answer = 'Nessuna soluzione: l’equazione è impossibile.'; chain.push('I termini con ' + v + ' si annullano e restano numeri diversi: ' + fmt(0) + ' = ' + fmt(c) + '.'); }
    } else {
      chain.push('Termini con ' + v + ' a sinistra, numeri a destra: ' + (a === 1 ? '' : a === -1 ? '−' : fmt(a)) + v + ' = ' + fmt(c));
      value = c / a;
      if (a !== 1) chain.push(v + ' = ' + fmt(c) + ' ÷ ' + (a < 0 ? '(' + fmt(a) + ')' : fmt(a)) + ' = ' + fmt(value));
      const lv = l.a * value + l.b, rv = r.a * value + r.b;
      chain.push('Verifica: a sinistra ' + fmt(lv) + ', a destra ' + fmt(rv) + ' → ' + (Math.abs(lv - rv) < 1e-9 ? 'coincidono ✔' : 'quasi uguali (arrotondamento)'));
      answer = v + ' = ' + fmt(value);
    }
    return { kind: 'eq', v, value, answer, chain, simpleL, simpleR, a, c, l, r, needSimplify: /[()]/.test(src) || l.a !== 0 && /[+\-]/.test(parts[0].replace(/^\s*-/, '')) || /[+\-]/.test(parts[1].replace(/^\s*-/, '')) };
  }

  /* ---------- Geometria ---------- */
  const NUM = '(\\d+(?:[.,]\\d+)?)';
  const SQ = '²';
  const SHAPES = {
    rettangolo: {
      name: 'rettangolo', art: 'il', re: /rettangol/,
      dims: { b: { n: 'base', syn: ['base', 'lunghezza', 'lato maggiore'] }, h: { n: 'altezza', syn: ['altezza', 'larghezza', 'lato minore'] } }, order: ['b', 'h'],
      targets: {
        area: { need: ['b', 'h'], sym: 'A', f: 'A = b × h', expr: v => `${v.b} × ${v.h}`, sq: 1, why: 'Il rettangolo si può riempire di quadratini: ci sono b colonne e h righe, quindi si moltiplicano.' },
        perimetro: { need: ['b', 'h'], sym: 'P', f: 'P = 2 × (b + h)', expr: v => `2 × (${v.b} + ${v.h})`, sq: 0, why: 'Il perimetro è la lunghezza del contorno: due basi e due altezze, cioè 2 × (b + h).' },
        diagonale: { need: ['b', 'h'], sym: 'd', f: 'd = √(b² + h²)', expr: v => `√(${v.b}^2 + ${v.h}^2)`, sq: 0, why: 'La diagonale è l’ipotenusa di un triangolo rettangolo con cateti b e h: teorema di Pitagora.' }
      },
      inverse: [
        { ask: 'h', given: ['area', 'b'], f: 'h = A ÷ b', expr: v => `${v.area} / ${v.b}`, why: 'L’area è b × h, quindi h si trova con l’operazione inversa: A ÷ b.' },
        { ask: 'b', given: ['area', 'h'], f: 'b = A ÷ h', expr: v => `${v.area} / ${v.h}`, why: 'L’area è b × h, quindi b si trova con l’operazione inversa: A ÷ h.' },
        { ask: 'h', given: ['perimetro', 'b'], f: 'h = P ÷ 2 − b', expr: v => `${v.perimetro} / 2 - ${v.b}`, why: 'Il semiperimetro (P ÷ 2) è b + h: togliendo b resta h.' },
        { ask: 'b', given: ['perimetro', 'h'], f: 'b = P ÷ 2 − h', expr: v => `${v.perimetro} / 2 - ${v.h}`, why: 'Il semiperimetro (P ÷ 2) è b + h: togliendo h resta b.' }
      ]
    },
    quadrato: {
      name: 'quadrato', art: 'il', re: /quadrat/,
      dims: { l: { n: 'lato', syn: ['lato'] } }, order: ['l'],
      targets: {
        area: { need: ['l'], sym: 'A', f: 'A = l × l', expr: v => `${v.l} × ${v.l}`, sq: 1, why: 'Il quadrato ha i lati uguali: l colonne e l righe di quadratini.' },
        perimetro: { need: ['l'], sym: 'P', f: 'P = 4 × l', expr: v => `4 × ${v.l}`, sq: 0, why: 'Il quadrato ha 4 lati uguali: il contorno è 4 volte il lato.' },
        diagonale: { need: ['l'], sym: 'd', f: 'd = √(l² + l²)', expr: v => `√(${v.l}^2 + ${v.l}^2)`, sq: 0, why: 'La diagonale è l’ipotenusa di un triangolo rettangolo con due cateti uguali al lato.' }
      },
      inverse: [
        { ask: 'l', given: ['area'], f: 'l = √A', expr: v => `√${v.area}`, why: 'Il lato è il numero che, moltiplicato per sé stesso, dà l’area: la radice quadrata.' },
        { ask: 'l', given: ['perimetro'], f: 'l = P ÷ 4', expr: v => `${v.perimetro} / 4`, why: 'Il perimetro è 4 volte il lato: si divide per 4.' }
      ]
    },
    triangolo: {
      name: 'triangolo', art: 'il', re: /triangol/,
      dims: { b: { n: 'base', syn: ['base'] }, h: { n: 'altezza', syn: ['altezza'] }, c1: { n: 'cateto 1', syn: ['cateto minore', 'primo cateto', 'cateto'] }, c2: { n: 'cateto 2', syn: ['cateto maggiore', 'secondo cateto'] }, a: { n: 'lato 1', syn: ['primo lato', 'lato a'] }, b2: { n: 'lato 2', syn: ['secondo lato', 'lato b'] }, c: { n: 'lato 3', syn: ['terzo lato', 'lato c'] } }, order: ['b', 'h'],
      targets: {
        area: { need: ['b', 'h'], sym: 'A', f: 'A = (b × h) ÷ 2', expr: v => `(${v.b} × ${v.h}) / 2`, sq: 1, why: 'Due triangoli uguali formano un parallelogramma di area b × h: il triangolo ne è la metà.' },
        perimetro: { need: ['a', 'b2', 'c'], order: ['a', 'b2', 'c'], sym: 'P', f: 'P = l₁ + l₂ + l₃', expr: v => `${v.a} + ${v.b2} + ${v.c}`, sq: 0, why: 'Il perimetro è la somma dei tre lati.' },
        ipotenusa: { need: ['c1', 'c2'], order: ['c1', 'c2'], sym: 'i', f: 'i = √(c₁² + c₂²)', expr: v => `√(${v.c1}^2 + ${v.c2}^2)`, sq: 0, why: 'Teorema di Pitagora: in un triangolo rettangolo il quadrato dell’ipotenusa è la somma dei quadrati dei cateti.' }
      },
      inverse: [
        { ask: 'h', given: ['area', 'b'], f: 'h = 2 × A ÷ b', expr: v => `2 × ${v.area} / ${v.b}`, why: 'L’area è (b × h) ÷ 2: si moltiplica l’area per 2 e si divide per b.' },
        { ask: 'b', given: ['area', 'h'], f: 'b = 2 × A ÷ h', expr: v => `2 × ${v.area} / ${v.h}`, why: 'L’area è (b × h) ÷ 2: si moltiplica l’area per 2 e si divide per h.' }
      ]
    },
    cerchio: {
      name: 'cerchio', art: 'il', re: /cerchi|circonferenz/,
      dims: { r: { n: 'raggio', syn: ['raggio'] }, d: { n: 'diametro', syn: ['diametro'] } }, order: ['r'],
      targets: {
        area: { need: ['r'], sym: 'A', f: 'A = π × r²', expr: v => `π × ${v.r}^2`, sq: 1, pi: true, why: 'L’area del cerchio è π volte il quadrato del raggio.' },
        circonferenza: { need: ['r'], sym: 'C', f: 'C = 2 × π × r', expr: v => `2 × π × ${v.r}`, sq: 0, pi: true, why: 'La circonferenza è 2 × π × raggio (π ≈ 3,14).' }
      },
      inverse: [
        { ask: 'r', given: ['circonferenza'], f: 'r = C ÷ (2 × π)', expr: v => `${v.circonferenza} / (2 × π)`, pi: true, why: 'Dalla formula C = 2 × π × r si ricava r con l’operazione inversa.' },
        { ask: 'r', given: ['area'], f: 'r = √(A ÷ π)', expr: v => `√(${v.area} / π)`, pi: true, why: 'Da A = π × r² si ricava r² = A ÷ π, poi la radice quadrata.' }
      ]
    },
    parallelogramma: {
      name: 'parallelogramma', art: 'il', re: /parallelogramm/,
      dims: { b: { n: 'base', syn: ['base'] }, h: { n: 'altezza', syn: ['altezza'] }, l: { n: 'lato obliquo', syn: ['lato obliquo', 'lato'] } }, order: ['b', 'h'],
      targets: {
        area: { need: ['b', 'h'], sym: 'A', f: 'A = b × h', expr: v => `${v.b} × ${v.h}`, sq: 1, why: 'Il parallelogramma si può trasformare in un rettangolo con la stessa base e la stessa altezza.' },
        perimetro: { need: ['b', 'l'], order: ['b', 'l'], sym: 'P', f: 'P = 2 × (b + l)', expr: v => `2 × (${v.b} + ${v.l})`, sq: 0, why: 'I lati opposti sono uguali: il contorno è 2 basi + 2 lati obliqui.' }
      }, inverse: []
    },
    rombo: {
      name: 'rombo', art: 'il', re: /romb/,
      dims: { d1: { n: 'diagonale maggiore', syn: ['diagonale maggiore', 'prima diagonale'] }, d2: { n: 'diagonale minore', syn: ['diagonale minore', 'seconda diagonale'] }, l: { n: 'lato', syn: ['lato'] } }, order: ['d1', 'd2'],
      targets: {
        area: { need: ['d1', 'd2'], sym: 'A', f: 'A = (D × d) ÷ 2', expr: v => `(${v.d1} × ${v.d2}) / 2`, sq: 1, why: 'Il rombo è la metà del rettangolo costruito sulle due diagonali.' },
        perimetro: { need: ['l'], order: ['l'], sym: 'P', f: 'P = 4 × l', expr: v => `4 × ${v.l}`, sq: 0, why: 'Il rombo ha 4 lati uguali.' }
      }, inverse: []
    },
    trapezio: {
      name: 'trapezio', art: 'il', re: /trapezi/,
      dims: { B: { n: 'base maggiore', syn: ['base maggiore'] }, b: { n: 'base minore', syn: ['base minore'] }, h: { n: 'altezza', syn: ['altezza'] } }, order: ['B', 'b', 'h'],
      targets: {
        area: { need: ['B', 'b', 'h'], sym: 'A', f: 'A = ((B + b) × h) ÷ 2', expr: v => `((${v.B} + ${v.b}) × ${v.h}) / 2`, sq: 1, why: 'Si somma la base maggiore alla minore, si moltiplica per l’altezza e si dimezza.' }
      }, inverse: []
    }
  };

  function unitOf(text) { const m = text.match(/\d\s*(mm|cm|dm|dam|hm|km|m)\b/i); return m ? m[1].toLowerCase() : ''; }
  function numVal(s) { return parseFloat(String(s).replace(',', '.')); }

  function extractDims(text, spec) {
    const t = text.toLowerCase(), vals = {}, used = new Set();
    const keys = Object.keys(spec.dims);
    // etichette lunghe prima (es. "base maggiore" prima di "base")
    const all = [];
    keys.forEach(k => spec.dims[k].syn.forEach(s => all.push({ k, s })));
    all.sort((a, b) => b.s.length - a.s.length);
    all.forEach(({ k, s }) => {
      if (vals[k] != null) return;
      const re = new RegExp('(?:^|[^a-zà-ú])' + s.replace(/ /g, '\\s+') + '(?![a-zà-ú])[^\\d]{0,16}?' + NUM, 'g');
      let m;
      while ((m = re.exec(t))) {
        const pos = m.index + m[0].length - m[1].length;
        if (!used.has(pos)) { used.add(pos); vals[k] = numVal(m[1]); break; }
      }
    });
    return { vals, used };
  }
  function allNumbers(text) { const out = [], re = new RegExp(NUM, 'g'); let m; const t = text.toLowerCase(); while ((m = re.exec(t))) out.push({ pos: m.index, v: numVal(m[1]), after: t.slice(m.index + m[0].length, m.index + m[0].length + 4) }); return out; }

  function analyzeGeometry(text) {
    text = text.replace(/\b(mm|cm|dm|dam|hm|km|m)\s*[2²]\b/gi, '$1²');
    const t = text.toLowerCase();
    let key = null;
    // scelta della figura: la prima nominata nel testo
    let bestPos = 1e9;
    Object.keys(SHAPES).forEach(k => { const m = t.match(SHAPES[k].re); if (m && m.index < bestPos) { bestPos = m.index; key = k; } });
    if (!key) return null;
    // triangolo rettangolo?
    const spec = SHAPES[key];
    const unit = unitOf(text);
    const { vals, used } = extractDims(text, spec);
    // area/perimetro/circonferenza dati (problemi inversi)
    const given = {};
    ['area', 'perimetro', 'circonferenza'].forEach(w => {
      const re = new RegExp('\\b' + w + '\\b\\s*(?:di|=|:|è|e|pari a|misura|vale|uguale a)?\\s*' + NUM);
      const m = t.match(re);
      if (m && !/(calcol|trov|determin|quant|qual)/.test(t.slice(Math.max(0, m.index - 14), m.index))) { given[w] = numVal(m[1]); used.add(m.index + m[0].length - m[1].length); }
    });
    // diametro → raggio
    let dNote = null;
    if (key === 'cerchio' && vals.d != null && vals.r == null) { vals.r = vals.d / 2; dNote = { d: vals.d, r: vals.r }; }
    const nums = allNumbers(text).filter(x => !used.has(x.pos));
    // richiesta
    const want = [];
    if (/\barea\b|superficie/.test(t) && given.area == null) want.push('area');
    if (/perimetr/.test(t) && given.perimetro == null) want.push('perimetro');
    if (/circonferenz/.test(t) && given.circonferenza == null) want.push('circonferenza');
    if (/diagonal/.test(t) && spec.targets.diagonale && !/diagonale (maggiore|minore)/.test(t)) want.push('diagonale');
    if (/ipotenus/.test(t) && spec.targets.ipotenusa) want.push('ipotenusa');
    if (key === 'cerchio' && /perimetr/.test(t) && !want.includes('circonferenza') && given.circonferenza == null) { const i = want.indexOf('perimetro'); if (i >= 0) want[i] = 'circonferenza'; }
    // inverso: "trova l'altezza / il lato / il raggio"
    let inv = null;
    const askRe = /(trova|trovare|calcola|calcolare|determina|quanto misura|qual è|quale)[^.?!]{0,30}?\b(base maggiore|base minore|base|altezza|lato|raggio|larghezza|lunghezza)\b/;
    const am = t.match(askRe);
    if (am && Object.keys(given).length) {
      const askWord = am[2];
      const askKey = Object.keys(spec.dims).find(k => spec.dims[k].syn.includes(askWord) || spec.dims[k].n === askWord);
      if (askKey) {
        const dv = { ...vals, ...given };
        inv = (spec.inverse || []).find(iv => iv.ask === askKey && iv.given.every(g => dv[g] != null));
        if (inv) { delete vals[askKey]; }
      }
    }
    const result = { shape: key, spec, unit, vals, given, dNote, nums, want, inv, text };
    // completa i dati mancanti con i numeri non etichettati, nell'ordine
    const fill = (need, order) => { const ord = order || spec.order; const missing = need.filter(k => vals[k] == null); const seq = ord.filter(k => missing.includes(k)); let ni = 0; seq.forEach(k => { if (nums[ni]) { vals[k] = nums[ni].v; ni++; } }); };
    if (inv) { fill(inv.given.filter(g => spec.dims[g] && vals[g] == null), null); }
    else if (want.length) want.forEach(w => { const tg = spec.targets[w]; if (tg) fill(tg.need, tg.order); });
    return result;
  }

  function buildGeometry(a) {
    const spec = a.spec, v = { ...a.vals, ...a.given }, u = a.unit;
    const unitL = u || 'unità', unitA = u ? u + '²' : 'unità quadrate';
    const problems = [];
    const dimTxt = keys => keys.filter(k => v[k] != null && spec.dims[k]).map(k => `${spec.dims[k].n} = ${fmt(v[k])}${u ? ' ' + u : ''}`);
    const out = { kind: 'geo', shape: a.shape, unit: u, dims: v, parts: [] };
    const jobs = [];
    if (a.inv) jobs.push({ inv: a.inv });
    else {
      if (!a.want.length) return { error: 'ask', msg: `Ho riconosciuto un ${spec.name}. Cosa devo calcolare? Scrivi ad esempio: “area del ${spec.name} …” oppure “perimetro del ${spec.name} …”.`, shape: a.shape };
      a.want.forEach(w => { if (spec.targets[w]) jobs.push({ w, tg: spec.targets[w] }); });
      if (!jobs.length) return { error: 'ask', msg: `Per il ${spec.name} so calcolare: ${Object.keys(spec.targets).join(', ')}.`, shape: a.shape };
    }
    for (const j of jobs) {
      if (j.inv) {
        const iv = j.inv, need = iv.given;
        const expr = iv.expr(Object.fromEntries(Object.keys(v).map(k => [k, v[k]])));
        const sol = solveExpression(expr);
        const unitR = iv.ask === 'r' || true ? unitL : unitL;
        out.parts.push({
          title: `Trova ${spec.dims[iv.ask].n}`, f: iv.f, why: iv.why,
          data: need.map(k => k in a.given ? `${k} = ${fmt(v[k])} ${k === 'area' ? unitA : unitL}` : `${spec.dims[k].n} = ${fmt(v[k])} ${unitL}`),
          subst: `${spec.dims[iv.ask].n} = ${show(parse(tokenize(expr)))}`, exprStr: expr, sol, unitR: unitL, ask: spec.dims[iv.ask].n, askKey: iv.ask, inv: true, usesPi: !!iv.pi, sq: 0, sym: iv.ask
        });
        continue;
      }
      const tg = j.tg; const miss = tg.need.filter(k => v[k] == null || !(v[k] > 0));
      if (miss.length) { problems.push(`Per calcolare ${j.w} del ${spec.name} mi serve: ${miss.map(k => spec.dims[k].n).join(', ')}.`); continue; }
      const expr = tg.expr(v), sol = solveExpression(expr);
      const unitR = tg.sq ? unitA : unitL;
      out.parts.push({ title: j.w.charAt(0).toUpperCase() + j.w.slice(1), f: tg.f, why: tg.why, data: dimTxt(tg.need), subst: tg.sym + ' = ' + show(parse(tokenize(expr))), exprStr: expr, sol, unitR, sq: tg.sq, usesPi: !!tg.pi, sym: tg.sym, ask: j.w });
    }
    if (!out.parts.length) return { error: 'missing', msg: problems.join(' ') || 'Dati insufficienti.', shape: a.shape };
    out.warn = problems; out.dNote = a.dNote;
    return out;
  }

  /* ---------- Entrata unica ---------- */
  function cleanText(raw) {
    return String(raw || '').replace(/ /g, ' ').trim();
  }
  function looksLikeMath(s) { return /^[\d\s+\-*/().^,×÷:xX−–²³π√]+$/.test(s) && /\d/.test(s); }
  function analyze(raw) {
    // 12.976 all'italiana = dodicimilanovecentosettantasei (punto delle migliaia); 0.125 resta un decimale
    const text = cleanText(raw).replace(/(?<![\d.,])[1-9]\d{0,2}(?:\.\d{3})+(?![\d,])/g, m => m.replace(/\./g, ''));
    if (!text) return { error: 'empty' };
    try {
      // 1) equazione
      if (text.includes('=') && /[a-wyz]|[x](?![\d\s]*[×*])/i.test(text.replace(/\bx\b(?=\s*\d)/gi, '*'))) {
        const eq = text.replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/^[^\dA-Za-z(+\-−]*/, '').replace(/[?]+$/, '');
        const hasVar = /[a-z]/i.test(eq.replace(/sqrt|pi/gi, ''));
        if (hasVar) return Object.assign({ type: 'eq', text }, solveEquation(eq));
      }
      // 2) geometria
      const g = analyzeGeometry(text);
      if (g) { const b = buildGeometry(g); if (b.error) return { type: 'geo', ...b, text }; return Object.assign({ type: 'geo', text }, b); }
      // 3) espressione
      let e = text.toLowerCase().replace(/(quanto\s+fa|calcola|risultato|risolvi|svolgi|espressione|operazione)[:\s]*/g, '').replace(/=\s*\??\s*$/, '').trim();
      e = e.replace(/\?/g, ' ').trim();
      e = e.replace(/(?<=[\d)²³π])\s*[x×✕·∙*]\s*(?=[\d(π√])/g, ' * ').replace(/[×✕·∙]/g, '*').replace(/÷/g, '/').replace(/(?<=[\d)\s]):(?=[\s\d(])/g, '/').replace(/[−–]/g, '-');
      if (looksLikeMath(e.replace(/[xX]/g, '*'))) {
        const sol = solveExpression(e.replace(/[xX]/g, '*'));
        return Object.assign({ type: 'expr', text }, sol);
      }
      return { error: 'unknown', text };
    } catch (err) {
      const m = String(err.message || err);
      if (m === 'div0') return { error: 'div0', text };
      if (m === 'long') return { error: 'long', text };
      if (m === 'nonlinear') return { error: 'nonlinear', text };
      if (m === 'twovars') return { error: 'twovars', text };
      if (m === 'sqrtneg') return { error: 'sqrtneg', text };
      return { error: 'syntax', text, detail: m };
    }
  }

  /* ---------- Spiegazioni dei passi (senza mai rivelare i risultati) ---------- */
  const OPNAME = { add: 'Somma', sub: 'Sottrai', mul: 'Moltiplica', div: 'Dividi', pow: 'Calcola la potenza', neg: 'Cambia segno a', sqrt: 'Calcola la radice quadrata di' };
  function stepGuide(st, i, total) {
    let line;
    if (st.kind === 'sub') line = `Sottrai ${st.b} da ${st.a}  (${st.a} − ${st.b})`;
    else if (st.kind === 'pow') line = `Calcola la potenza ${st.a} ^ ${st.b}`;
    else if (st.kind === 'neg') line = `Cambia segno a ${st.a}`;
    else if (st.kind === 'sqrt') line = `Calcola la radice quadrata di ${st.a}`;
    else line = `${OPNAME[st.kind]}: ${st.a} ${st.op} ${st.b}`;
    let why = '';
    if (st.depth > 0) why = 'Le parentesi hanno la precedenza: si comincia da dentro.';
    else if (st.kind === 'pow') why = 'Le potenze si calcolano prima di moltiplicazioni e somme.';
    else if (st.kind === 'sqrt') why = 'La radice quadrata cerca il numero che moltiplicato per sé stesso dà quel valore.';
    else if ((st.kind === 'mul' || st.kind === 'div') && st.restAddSub) why = 'Moltiplicazioni e divisioni vengono prima di somme e sottrazioni.';
    else if (i > 0) why = 'Ora resta questa operazione: procedi da sinistra a destra.';
    else why = 'È l’operazione con la priorità più alta.';
    return { line, why };
  }

  const api = { analyze, solveExpression, solveEquation, fmt, parse, tokenize, SHAPES, stepGuide, PI, unitOf };
  root.AMEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== AlgorMind v11 · Laboratorio Matematica + Compito a mano ===== */
(function () {
  'use strict';
  const E = window.AMEngine;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kids = () => document.body.classList.contains('kids-on');
  const fmt = E.fmt;
  function toast(m) { try { if ((window.VSApp && typeof VSApp.toast === 'function')) return VSApp.toast(m); } catch { } alert(m); }
  function tryDo(fn) { try { return fn(); } catch { } }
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
  function closeModal(m) { m.classList.remove('open'); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch { } }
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
  const EXAMPLES = ['125 + 38 × 4', '(12 + 8) ÷ 4 × 3', 'area di un rettangolo 8 cm per 5 cm', 'perimetro di un quadrato con lato 12 cm', 'area del cerchio con raggio 3 cm', 'area di un triangolo con base 10 cm e altezza 6 cm', '2x + 5 = 17', '3(x − 2) = 2x + 4'];
  const ERR = {
    empty: 'Scrivi un’operazione, un’equazione o un problema di geometria.',
    div0: 'Non si può dividere per zero: controlla i numeri.',
    long: 'L’espressione è troppo lunga: dividila in parti più piccole.',
    nonlinear: 'Per ora risolvo equazioni di primo grado (con la x senza potenze). Per le altre puoi provare con il Tutor AI.',
    twovars: 'Ho trovato più di una lettera: per ora risolvo equazioni con una sola incognita.',
    sqrtneg: 'Non esiste la radice quadrata di un numero negativo.',
    syntax: 'Non riesco a leggerla bene. Controlla parentesi e segni, ad esempio: 125 + 38 × 4.',
    unknown: 'Non l’ho riconosciuta come operazione, equazione o figura geometrica. I problemi “a parole” li può affrontare il Tutor AI.'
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
      const steps = [{ h: 'Riconosci l’incognita', body: `L’incognita è <b>${esc(r.v)}</b>. L’uguale divide l’equazione in due membri.` }];
      if (r.needSimplify) steps.push({ h: 'Semplifica ogni membro', why: 'Svolgi le parentesi e fai i calcoli dove puoi, senza spostare ancora nulla.' });
      if (r.a !== 0) {
        steps.push({ h: 'Porta le ' + r.v + ' da una parte e i numeri dall’altra', why: 'Quando un termine attraversa l’uguale cambia segno (si usa l’operazione inversa).' });
        if (r.a !== 1) steps.push({ h: 'Isola ' + r.v, why: r.a === -1 ? 'Cambia segno a entrambi i membri.' : 'Dividi entrambi i membri per il numero che moltiplica ' + r.v + '.' });
        steps.push({ h: 'Verifica', why: 'Sostituisci il valore trovato nell’equazione di partenza: i due membri devono dare lo stesso numero.' });
      } else steps.push({ h: 'Osserva cosa resta', why: 'Se le x si annullano restano solo numeri: puoi dire se l’uguaglianza è sempre vera o mai vera.' });
      parts.push({ kind: 'eq', title: 'Equazione', steps, lines: r.chain, final: r.answer, value: r.value, tol: 0.0051 });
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
      ${p.value != null ? `<div class="av-box tint"><div class="av-h">Prova tu</div><div class="ml-try"><input class="av-input" inputmode="decimal" autocomplete="off" placeholder="Scrivi il tuo risultato" aria-label="Il tuo risultato" data-ans="${i}"><button class="av-btn soft" data-chk="${i}">Controlla</button></div><div class="ml-fb" data-fb="${i}" aria-live="polite"></div></div>` : ''}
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
    ol.innerHTML = p.steps.slice(0, p.shown).map((s, k) => `<li class="ml-step${s.detail ? ' has-det' : ''}"><span class="n">${k + 1}</span><div style="min-width:0;flex:1"><b class="h">${esc(s.h)}</b>${s.body ? `<div>${s.body}</div>` : ''}${s.why ? `<div class="why">${esc(s.why)}</div>` : ''}${s.detail ? detHTML(i, k, s) : ''}</div></li>`).join('');
    const nx = document.querySelector(`[data-next="${i}"]`), al = document.querySelector(`[data-all="${i}"]`);
    if (nx) nx.disabled = p.shown >= p.steps.length;
    if (al) al.disabled = p.shown >= p.steps.length;
  }

  function mlRun(text) {
    const out = $('ml-out'); ML.parts = [];
    const r = E.analyze(text);
    if (r.error) {
      const msg = r.msg || ERR[r.error] || ERR.syntax;
      const aiOk = ['unknown', 'syntax', 'nonlinear', 'twovars'].includes(r.error);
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
PROBLEMA: """${text.slice(0, 1500)}"""`;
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
    p.tried = true; const v = parseFloat(m[0]), diff = Math.abs(v - p.value);
    if (diff <= p.tol) {
      fb.className = 'ml-fb ok'; fb.textContent = '✔ Esatto! Bravo.' + (kids() ? ' ⭐' : '');
      if (!p.rewarded) { p.rewarded = true; reward(1, 4, 'laboratorio matematica'); }
    } else if (diff <= Math.abs(p.value) * 0.12 + 0.2) {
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
    box.innerHTML = `<div class="ml-sol" role="status">${p.lines.map(l => `<div>${esc(l)}</div>`).join('')}<span class="fin">${esc(p.final)}</span></div>`;
    document.querySelector(`[data-sol="${i}"]`).textContent = '🙈 Nascondi la soluzione';
  }

  function mlEnsure() {
    if (ML.el) return ML.el;
    const m = makeModal('modal-mathlab', '', '🧮 Laboratorio Matematica e Geometria', 'Scrivi un’operazione, un’equazione o un problema di geometria. Ti guido un passo alla volta: la soluzione compare solo quando la chiedi.');
    const body = m.querySelector('.av-body');
    body.innerHTML = `<label class="av-label" for="ml-in">Il tuo problema</label>
      <textarea class="av-input" id="ml-in" rows="3" placeholder="Esempi: 125 + 38 × 4  ·  area di un rettangolo 8 cm per 5 cm  ·  2x + 5 = 17" autocomplete="off" spellcheck="false"></textarea>
      <div class="av-chips" id="ml-keys" aria-label="Tasti rapidi">${['(', ')', '+', '−', '×', '÷', '^', '=', 'x', 'π', '√'].map(k => `<button type="button" class="av-chip key" data-k="${k}" aria-label="Inserisci ${k}">${k}</button>`).join('')}</div>
      <div class="av-row"><button class="av-btn" id="ml-go">▶ Guidami</button><button class="av-btn ghost" id="ml-clear">Pulisci</button></div>
      <div><div class="av-label" style="margin-bottom:6px">Prova con un esempio</div><div class="av-chips" id="ml-ex">${EXAMPLES.map(x => `<button type="button" class="av-chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
      <div id="ml-out" aria-live="polite"></div>`;
    const ta = $('ml-in');
    body.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.k) { const s = ta.selectionStart ?? ta.value.length, en = ta.selectionEnd ?? s; ta.value = ta.value.slice(0, s) + t.dataset.k + ta.value.slice(en); ta.focus(); ta.selectionStart = ta.selectionEnd = s + t.dataset.k.length; }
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
        try { localStorage.setItem(HW_KEY, JSON.stringify(b)); return true; } catch { }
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
    const terms = (L.keyTerms || []).slice(0, 4).map(k => k.term);
    const branches = Math.max(3, Math.min((L.sections || []).length || 3, 5));
    return { target, lo: Math.round(target * 0.75), hi: Math.round(target * 1.3), terms, branches };
  }

  function localEval(L, kind, text, structure) {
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
  function finalize(r) {
    r.voto = Math.max(1, Math.min(10, Math.round(Number(r.voto) * 2) / 2 || 1));
    r.stelle = stelleOf(r.voto);
    r.commento = r.commento || commentFor(r.voto);
    ['presi', 'mancanti', 'errori', 'dadubitare', 'criteri'].forEach(k => { if (!Array.isArray(r[k])) r[k] = []; });
    return r;
  }

  async function aiEval(L, kind, text, structure, imgs) {
    const k = kids(), sections = (L.sections || []).map((s, i) => `${i + 1}. ${s.title}: ${s.content}`).join('\n').slice(0, 6500);
    const terms = (L.keyTerms || []).map(t => `${t.term}: ${t.definition}`).join('\n').slice(0, 1500);
    const names = kind === 'summary' ? ['Contenuto', 'Correttezza', 'Parole tue e chiarezza', 'Ordine e forma'] : ['Idee principali', 'Correttezza', 'Struttura e collegamenti', 'Chiarezza'];
    const prompt = `Sei un tutor di scuola italiana. Valuti ${kind === 'summary' ? 'un RIASSUNTO' : 'una MAPPA CONCETTUALE'} scritto/a A MANO da ${k ? 'un bambino della scuola primaria' : 'uno studente'} sull'argomento "${L.topic}".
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
"""${text.slice(0, 4000)}"""
${structure ? 'STRUTTURA DELLA MAPPA COSÌ COME LETTA DALLA FOTO:\n' + JSON.stringify(structure).slice(0, 2500) : ''}

Rispondi SOLO con JSON valido:
{"voto":numero da 1 a 10 (anche .5),"commento":"2-4 frasi: prima ciò che è riuscito","criteri":[${names.map(n => `{"nome":"${n}","punti":0-10,"nota":"max 15 parole"}`).join(',')}],"presi":["concetti della lezione presenti (max 8)"],"mancanti":["concetti importanti assenti (max 6)"],"errori":[{"testo":"frase dell'alunno","correzione":"come è corretto","motivo":"perché, in breve"}],"dadubitare":["parole poco leggibili"],"consiglio":"una frase con il prossimo passo"}
In "errori" metti SOLO affermazioni sbagliate rispetto alla lezione (massimo 5); se non ce ne sono, array vuoto.`;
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
    return finalize(r);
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
      return { data: c.toDataURL('image/jpeg', 0.85), w, h };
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
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; s.onload = res; s.onerror = () => rej(new Error('tess')); document.head.appendChild(s); });
  }
  function grayCanvas(p) {
    return new Promise(res => {
      const i = new Image(); i.onload = () => {
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
        const x = c.getContext('2d'); try { x.filter = 'grayscale(1) contrast(1.7) brightness(1.05)'; } catch { }
        x.drawImage(i, 0, 0); res(c);
      }; i.src = p.data;
    });
  }

  async function readPages(setProg) {
    const L = lessonById(H.lessonId), kind = H.kind;
    let canAI = false; try { canAI = hasAI() && window.AlgorAI.canReadPhotos(); } catch { }
    let texts = [], structure = null, unc = [], info = '';
    if (canAI) {
      try {
        for (let i = 0; i < H.pages.length; i++) {
          setProg((i / H.pages.length) * 100, 'Il Tutor legge la pagina ' + (i + 1) + ' di ' + H.pages.length + '…');
          const img = H.pages[i].data.split(',')[1];
          const prompt = kind === 'summary'
            ? `Trascrivi fedelmente il testo scritto a mano in questa immagine (italiano). NON correggere errori di ortografia o grammatica, NON aggiungere nulla. Mantieni gli a capo. Se una parola è illeggibile scrivi [?]. Rispondi SOLO con JSON: {"testo":"...","incerte":["parole di cui non sei sicuro"]}`
            : `Questa immagine è una MAPPA CONCETTUALE scritta/disegnata a mano su argomento "${L ? L.topic : ''}". Leggi tutte le parole e descrivi la struttura così come è disegnata, senza inventare collegamenti che non vedi e senza correggere gli errori. Rispondi SOLO con JSON: {"testo":"tutte le parole e frasi dei riquadri, una per riga","struttura":{"centro":"...","rami":[{"titolo":"...","figli":["..."],"collegamento":"scritta sulla freccia oppure vuoto"}]},"altri":["riquadri non collegati"],"incerte":["parole dubbie"]}`;
          const j = parseJSON(await aiText(prompt, { json: true, images: [img], temperature: 0.1 }));
          texts.push(String(j.testo || '').trim());
          if (j.struttura && (!structure || !structure.rami || !structure.rami.length)) structure = j.struttura;
          else if (j.struttura && structure) structure.rami = (structure.rami || []).concat(j.struttura.rami || []);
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
  }
  function viewStep1() {
    const lessons = lessonsList();
    if (!lessons.length) return `<div class="av-box warn"><b>Prima serve una lezione.</b><br>Il Tutor valuta il tuo lavoro confrontandolo con l’argomento studiato. Crea una lezione dallo scanner o con “Crea con AI”, poi torna qui.</div>`;
    const L = lessonById(H.lessonId) || lessons[0]; H.lessonId = L.id;
    const A = assignmentFor(L, H.kind), k = kids();
    const terms = A.terms.length ? A.terms.map(t => `<b>${esc(t)}</b>`).join(', ') : '';
    const msg = H.kind === 'summary'
      ? `${k ? 'Ciao! ' : ''}Ti propongo di scrivere <b>a mano</b> un riassunto di <b>«${esc(L.topic)}»</b>: circa <b>${A.target} parole</b> (${Math.max(4, Math.round(A.target / 9))} righe), con parole tue.${terms ? `<br>Prova a usare: ${terms}.` : ''}`
      : `${k ? 'Ciao! ' : ''}Ti propongo di disegnare a mano una <b>mappa concettuale</b> di <b>«${esc(L.topic)}»</b>: l’argomento al centro e almeno <b>${A.branches} rami</b> con le idee principali, parole chiave brevi e frecce che le collegano.${terms ? `<br>Parole utili: ${terms}.` : ''}`;
    const list = H.kind === 'summary'
      ? ['Titolo in alto e scrittura chiara', 'Parole tue, non copiate dal libro', 'Righe distanziate: così la foto si legge bene']
      : ['Argomento al centro in un riquadro', 'Parole chiave brevi dentro riquadri o bolle', 'Frecce o linee tra le idee, con una scritta sul collegamento'];
    return `<div><label class="av-label" for="hw-lesson">Argomento</label><select class="av-select" id="hw-lesson">${lessonOptions()}</select></div>
      <div><div class="av-label" style="margin-bottom:6px">Cosa scrivi?</div><div class="hw-choice">
        <button class="hw-opt" data-kind="summary" aria-pressed="${H.kind === 'summary'}"><span class="ic">✍️</span><b>Riassunto</b><small>Poche righe con parole tue</small></button>
        <button class="hw-opt" data-kind="map" aria-pressed="${H.kind === 'map'}"><span class="ic">🗺️</span><b>Mappa concettuale</b><small>Riquadri e frecce disegnati a mano</small></button></div></div>
      <div class="hw-tutor"><div class="am-buddy" aria-hidden="true"></div><div class="bub">${msg}<ul>${list.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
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
      ${r.criteri.length ? `<div class="hw-bars">${r.criteri.map(c => `<div class="hw-bar"><span>${esc(c.nome)}</span><span class="t"><i style="width:${c.punti == null ? 0 : c.punti * 10}%"></i></span><b>${c.punti == null ? '—' : String(c.punti).replace('.', ',')}</b>${c.nota ? `<small>${esc(c.nota)}</small>` : ''}</div>`).join('')}</div>` : ''}
      ${r.presi.length ? `<div><div class="av-label" style="margin-bottom:6px">✅ Hai preso</div><div class="hw-chips">${r.presi.map(x => `<span class="hw-chip ok">${esc(x)}</span>`).join('')}</div></div>` : ''}
      ${r.mancanti.length ? `<div><div class="av-label" style="margin-bottom:6px">🟡 Da aggiungere</div><div class="hw-chips">${r.mancanti.map(x => `<span class="hw-chip miss">${esc(x)}</span>`).join('')}</div></div>` : ''}
      ${r.errori.length ? `<div><div class="av-label" style="margin-bottom:6px">🔎 Da correggere</div><div style="display:flex;flex-direction:column;gap:8px">${r.errori.map(e => `<div class="hw-err"><s>${esc(e.testo)}</s><br><b>${esc(e.correzione)}</b>${e.motivo ? `<br><span class="av-note">${esc(e.motivo)}</span>` : ''}</div>`).join('')}</div></div>` : ''}
      ${r.dadubitare && r.dadubitare.length ? `<p class="av-note">Parole che potrei aver letto male e che non ho contato come errori: ${r.dadubitare.map(esc).join(', ')}.</p>` : ''}
      ${r.consiglio ? `<div class="av-box tint"><b>Prossimo passo:</b> ${esc(r.consiglio)}</div>` : ''}
      ${r.approx ? `<div class="av-box warn">${r.note ? esc(r.note) + ' ' : ''}Valutazione di base calcolata sul dispositivo (parole chiave, lunghezza, parole proprie). Con un motore AI attivo il Tutor controlla anche la correttezza di ogni frase.</div>` : `<p class="av-note">Valutazione: ${esc(r.engine)}. Il Tutor può sbagliare: se qualcosa non ti torna, chiedi a un adulto.</p>`}
      ${rec.thumb ? `<details><summary class="av-label" style="cursor:pointer">Il tuo foglio e il testo letto</summary><div style="margin-top:8px;display:flex;flex-direction:column;gap:8px"><img class="hw-thumb am-zoomable" src="${rec.thumb}" alt="Foto del tuo foglio"><div class="av-box" style="white-space:pre-wrap;font-size:14px">${esc(rec.text)}</div></div></details>` : `<details><summary class="av-label" style="cursor:pointer">Il testo letto</summary><div class="av-box" style="white-space:pre-wrap;font-size:14px;margin-top:8px">${esc(rec.text)}</div></details>`}
      <p class="av-note">📎 Salvato nell’argomento <b>${esc(rec.topic)}</b>: lo ritrovi nella lezione, scheda “✋ A mano”.</p>
      ${extraHW(rec)}
      <div class="av-row"><button class="av-btn good" data-oral>🎤 Interroga col Tutor</button><button class="av-btn" data-tutor>🤖 Apri nel Tutor</button></div>
      <div class="av-row">${H.view ? '' : '<button class="av-btn" data-again>✍️ Riscrivi e riprova</button>'}<button class="av-btn ghost" data-lesson>📖 Apri la lezione</button>${H.view ? '<button class="av-btn ghost" data-delrec>🗑 Elimina</button>' : ''}<button class="av-btn soft" data-close>Chiudi</button></div>`;
  }

  function structureToNodes(st, topic) {
    const pal = (window.VSApp && VSApp.palette) ? VSApp.palette.length - 1 : 6, id0 = 'hwm_' + Date.now().toString(36), nodes = [];
    nodes.push({ id: id0, parentId: null, text: String(st.centro || topic || 'Mappa'), relation: '', colorIdx: 0, x: 0, y: 0 });
    (st.rami || []).slice(0, 8).forEach((r, i) => {
      const bid = id0 + '_b' + i, c = (i % Math.max(1, pal)) + 1;
      nodes.push({ id: bid, parentId: id0, text: String(r.titolo || '').slice(0, 90) || 'Idea', relation: String(r.collegamento || ''), colorIdx: c, x: 0, y: 0 });
      (r.figli || []).slice(0, 6).forEach((f, j) => nodes.push({ id: bid + '_' + j, parentId: bid, text: String(f).slice(0, 90), relation: 'dettaglio', colorIdx: c, x: 0, y: 0 }));
    });
    return nodes;
  }
  function extraHW(rec) {
    let h = '';
    const r = rec.res || {};
    if (r.approx && hasAI()) h += '<button class="av-btn soft" data-reai>🤖 Rivaluta con l’AI</button>';
    if (rec.kind === 'map' && rec.structure && (rec.structure.rami || []).length) h += '<button class="av-btn soft" data-tomap>🗺️ Trasforma in mappa digitale</button>';
    const L = lessonById(rec.lessonId);
    const ref = rec.kind === 'map' && L ? `<details><summary class="av-label" style="cursor:pointer">Confronta con la mappa della lezione</summary><div class="av-box" style="margin-top:8px"><b>${esc(L.topic)}</b><ul style="margin:6px 0 0;padding-left:20px;font-size:14px">${(L.sections || []).map(s => `<li>${esc(s.title)}</li>`).join('')}</ul>${(L.keyTerms || []).length ? `<p class="av-note" style="margin:6px 0 0">Parole chiave: ${(L.keyTerms || []).map(k => esc(k.term)).join(', ')}</p>` : ''}</div></details>` : '';
    return (h ? `<div class="av-row">${h}</div>` : '') + ref;
  }
  async function reEvalAI() {
    const rec = H.rec; if (!rec) return; const L = lessonById(rec.lessonId); if (!L) return;
    H.busy = true; render();
    try {
      const res = await aiEval(L, rec.kind, rec.text, rec.structure || null, null);
      rec.res = res; rec.voto = res.voto; rec.stelle = res.stelle;
      HW.save(HW.load().map(x => x.id === rec.id ? rec : x));
      try { const hub = window.AlgorHub; if (hub) { [].concat(res.mancanti || []).slice(0, 4).forEach(x => hub.addCard('Quale concetto di «' + L.topic + '» mancava nel tuo elaborato?', String(x), L.subject, L.id)); hub.saveCards(); } } catch { }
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
    else if (d.oral != null) { const rec = H.rec; if (rec && window.VSTutor) { closeModal(H.el); window.VSTutor.open(rec.lessonId, { oral: true }); } }
    else if (d.tutor != null) { const rec = H.rec; if (rec && window.VSTutor) { closeModal(H.el); window.VSTutor.open(rec.lessonId); } }
    else if (d.tomap != null) {
      const rec = H.rec; if (!rec || !rec.structure) return;
      VSApp.loadMap((rec.structure.centro || rec.topic) + ' (la mia mappa)', structureToNodes(rec.structure, rec.topic));
      closeModal(H.el); try { window.VSShell.go('studio'); } catch { }
      VSApp.toast('Mappa creata dal tuo disegno: ora puoi modificarla');
    }
    else if (d.close != null) closeModal(H.el);
  }

  async function doEval() {
    const L = lessonById(H.lessonId); if (!L) return;
    H.step = 4; H.busy = true; render();
    let res, note = '';
    try {
      if (hasAI()) { let canPh = false; try { canPh = window.AlgorAI.canReadPhotos(); } catch { } res = await aiEval(L, H.kind, H.text, H.structure, H.kind === 'map' && canPh ? H.pages.slice(0, 3).map(p => p.data.split(',')[1]) : null); }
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
    } catch (e) { }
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
      ${card('summary', '✍️', 'Riassunto a mano')}${card('map', '🗺️', 'Mappa concettuale a mano')}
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

/* ===== AlgorMind v12 — Shell: icone, dock, launcher, aiuto "?" ===== */
(function(){
'use strict';
const VS_VERSION='46.0';
const $=id=>document.getElementById(id);
const P={
scan:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 12h8"/>',
ai:'<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h6"/>',
calc:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>',
pen:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>',
trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
cards:'<rect x="3" y="8" width="13" height="12" rx="2.5"/><path d="M8 8V6.5A2.5 2.5 0 0 1 10.5 4H18a3 3 0 0 1 3 3v8a2.5 2.5 0 0 1-2.5 2.5H16"/>',
tutor:'<rect x="4" y="7.5" width="16" height="12" rx="4"/><path d="M12 7.5V5M9 12.5h.01M15 12.5h.01M9.5 16c1.4 1 3.6 1 5 0"/><circle cx="12" cy="4" r="1"/>',
save:'<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14"/>',
kids:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14c1 1.6 2.3 2.4 3.5 2.4s2.5-.8 3.5-2.4M9 9.5h.01M15 9.5h.01"/>',
help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.7M12 17.3h.01"/>',
map:'<circle cx="12" cy="12" r="2.6"/><circle cx="5" cy="5.5" r="1.8"/><circle cx="19" cy="6" r="1.8"/><circle cx="12" cy="20" r="1.8"/><path d="M10 10.3L6.5 7M14 10.5l3.7-3M12 14.6v3.6"/>',
list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
cpu:'<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
edit:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>',
trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
speak:'<path d="M4 9.5v5h3.5L12 18.7v-13L7.5 9.5z"/><path d="M16 9a4 4 0 0 1 0 6M18.7 6.5a8 8 0 0 1 0 11"/>',
copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
print:'<path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1.5"/>',
cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r=".8"/>',
mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
chart:'<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
wand:'<path d="M5 19L16 8M14 6l1.5-3 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5z"/>',
install:'<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
share:'<path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>',
plus:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
};
const sp=document.createElement('div');sp.style.cssText='position:absolute;width:0;height:0;overflow:hidden';sp.setAttribute('aria-hidden','true');
sp.innerHTML='<svg xmlns="http://www.w3.org/2000/svg">'+Object.keys(P).map(k=>`<symbol id="i-${k}" viewBox="0 0 24 24">${P[k]}</symbol>`).join('')+'</svg>';
document.body.appendChild(sp);
const ic=(n,c)=>`<svg class="sh-ic ${c||''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc=t=>String(t).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
document.body.classList.add('sh');

/* ---- Registro unico delle azioni: alimenta barra, dock, launcher e aiuto ---- */
const A=[
{id:'scan',btn:'btn-open-scan',i:'scan',t:'Scansiona',s:'Fotografa la pagina del libro: diventa una lezione',g:'crea',tone:'v'},
{id:'ai',btn:'btn-open-ai',i:'ai',t:'Crea con AI',s:'Mappa da un testo o da un argomento',g:'crea',tone:'v'},
{id:'hand',btn:'btn-open-hand',i:'pen',t:'A mano',s:'Riassunto o mappa scritti a mano: il Tutor li valuta',g:'crea',tone:'v'},
{id:'lib',btn:'btn-open-lib',i:'book',t:'Lezioni',s:'Le tue lezioni, per materia',g:'studia',tone:'c'},
{id:'tutor',btn:'btn-toggle-tutor',i:'tutor',t:'Tutor',s:'Ti spiega l’argomento, passo dopo passo',g:'studia',tone:'c'},
{id:'flash',btn:'btn-flashcard',i:'cards',t:'Verifica',s:'Flashcard e interrogazione per ripassare',g:'studia',tone:'c'},
{id:'hub',btn:'btn-open-hub',i:'trophy',t:'Studio',s:'Progressi, ripasso, Pomodoro e diario compiti',g:'allenati',tone:'m'},
{id:'math',btn:'btn-open-mathlab',i:'calc',t:'Matematica',s:'Operazioni e geometria con il procedimento',g:'allenati',tone:'m'}
];
const X=[
{id:'install',fn:()=>window.VSInstall&&window.VSInstall.prompt(),i:'install',t:'Installa l’app',s:'Come un’app vera: icona nella home, schermo intero, anche offline',tone:'v'},
{id:'save',btn:'btn-open-export',i:'save',t:'Salva e backup',s:'Esporta le mappe, copia di sicurezza',tone:'g'},
{id:'eng',fn:()=>window.AlgorAI&&window.AlgorAI.open(),i:'cpu',t:'Motore AI e chiave',s:'Scegli l’AI e inserisci la chiave Gemini',tone:'g'},
{id:'kids',fn:()=>window.AlgorNext&&window.AlgorNext.toKids(),i:'kids',t:'Modalità Bambini',s:'Lezioni a pezzetti, stelle e personaggio',tone:'k'}
];
const ALL=A.concat(X);
const run=a=>{if(a.fn){a.fn();return}const b=$(a.btn);b&&b.click()};
const G={crea:['Crea','Porta i compiti dentro l’app'],studia:['Studia','Impara e ripassa'],allenati:['Allenati','Esercizi e progressi']};

/* ---- Barra superiore ---- */
const hdr=document.querySelector('header.topbar');
const bar=document.createElement('div');bar.id='sh-actions';
const dsk=['scan','ai','tutor'].map(id=>A.find(a=>a.id===id));
bar.innerHTML=dsk.map(a=>`<button type="button" class="sh-top ${a.id==='tutor'?'':'pri'}" data-a="${a.id}">${ic(a.i)}<span>${a.t}</span></button>`).join('')+
`<button type="button" class="sh-top" id="sh-open-menu" aria-label="Tutte le funzioni">${ic('grid')}<span>Tutto</span></button>`+
`<button type="button" class="sh-help" id="sh-open-help" aria-label="Aiuto: a cosa serve ogni pulsante" title="Aiuto">${ic('help')}</button>`;
hdr.appendChild(bar);
// vista Mappa / Elenco: icone coerenti
const setSeg=(id,n,lab)=>{const b=$(id);if(!b)return;const sv=b.querySelector('svg');const w=document.createElement('span');w.innerHTML=ic(n);sv&&sv.replaceWith(w.firstChild);b.setAttribute('aria-label',lab);b.title=lab};
setSeg('tab-map','map','Mappa concettuale');setSeg('tab-outline','list','Elenco degli argomenti');

/* ---- Dock mobile ---- */
const dock=document.createElement('nav');dock.id='sh-dock';dock.setAttribute('aria-label','Navigazione');
const D=(id,cls)=>{const a=A.find(x=>x.id===id);return `<button type="button" class="sh-d ${cls||''}" data-a="${id}" data-dk="${id}">${ic(a.i)}<span>${a.t}</span>${id==='hub'?'<i class="sh-badge" id="sh-hub-badge"></i>':''}</button>`};
dock.innerHTML=D('lib')+D('hub')+`<button type="button" class="sh-d fab" data-a="scan" aria-label="Scansiona il compito"><b>${ic('scan')}</b><span>Scansiona</span></button>`+D('tutor')+`<button type="button" class="sh-d" id="sh-dock-more" data-dk="more">${ic('grid')}<span>Altro</span></button>`;
document.body.appendChild(dock);

/* ---- Launcher (bottom sheet su telefono, scheda su desktop) ---- */
const lau=document.createElement('div');lau.id='sh-menu';lau.className='sh-ov';
const tile=a=>`<button type="button" class="sh-tile t-${a.tone}" data-a="${a.id}"><span class="sh-chip">${ic(a.i)}</span><b>${a.t}</b><small>${a.s}</small></button>`;
lau.innerHTML=`<div class="sh-sheet" role="dialog" aria-label="Tutte le funzioni"><div class="sh-grab"></div>
<div class="sh-head"><h3>Cosa vuoi fare?</h3><button type="button" class="sh-x" data-close aria-label="Chiudi">${ic('x')}</button></div>
${Object.keys(G).map(g=>`<section><h4>${G[g][0]}<span>${G[g][1]}</span></h4><div class="sh-grid">${A.filter(a=>a.g===g).map(tile).join('')}</div></section>`).join('')}
<section><h4>Altro</h4><div class="sh-grid">${X.map(tile).join('')}</div></section>
<button type="button" class="sh-helpbtn" data-help>${ic('help')}<span>Non capisco un pulsante? <b>Apri l’aiuto</b></span></button></div>`;
document.body.appendChild(lau);

/* ---- Aiuto "?" ---- */
const hp=document.createElement('div');hp.id='sh-help';hp.className='sh-ov';
hp.innerHTML=`<div class="sh-sheet" role="dialog" aria-label="Aiuto"><div class="sh-grab"></div>
<div class="sh-head"><h3>Come si usa</h3><button type="button" class="sh-x" data-close aria-label="Chiudi">${ic('x')}</button></div>
<ol class="sh-steps"><li><b>1</b><span><strong>Porta il compito dentro</strong>Tocca <em>Scansiona</em> e fotografa la pagina: l’app crea la lezione.</span></li>
<li><b>2</b><span><strong>Studia</strong>Apri la lezione, ascolta il <em>Tutor</em>, guarda la mappa e fai il quiz.</span></li>
<li><b>3</b><span><strong>Verifica</strong>Con <em>Verifica</em> e <em>Studio</em> ripassi e vedi i progressi.</span></li></ol>
<h4>A cosa serve ogni pulsante</h4>
<div class="sh-list">${ALL.map(a=>`<button type="button" class="sh-row" data-a="${a.id}"><span class="sh-chip t-${a.tone}">${ic(a.i)}</span><span class="tx"><b>${a.t}</b><small>${a.s}</small></span><span class="go">Apri</span></button>`).join('')}</div>
<h4>In alto</h4>
<div class="sh-list"><div class="sh-row stat"><span class="sh-chip t-c">${ic('map')}</span><span class="tx"><b>Mappa</b><small>Vedi gli argomenti come schema da toccare e spostare</small></span></div>
<div class="sh-row stat"><span class="sh-chip t-c">${ic('list')}</span><span class="tx"><b>Elenco</b><small>Gli stessi argomenti in forma di scaletta</small></span></div></div>
<h4 id="sh-inst-how">Come installarla</h4><div class="sh-list"><div class="sh-row stat"><span class="sh-chip t-m">${ic('install')}</span><span class="tx"><b>Android e computer (Chrome, Edge)</b><small>Tocca “Installa l’app”, oppure l’icona di installazione nella barra dell’indirizzo o il menu ⋮ → Installa app.</small></span></div><div class="sh-row stat"><span class="sh-chip t-m">${ic('share')}</span><span class="tx"><b>iPhone e iPad (Safari)</b><small>Condividi → Aggiungi alla schermata Home.</small></span></div></div>
<p class="sh-note">L’app funziona anche senza chiave AI, con il motore offline. Per risultati migliori aggiungi la chiave Gemini da <b>Motore AI e chiave</b>.</p></div>`;
document.body.appendChild(hp);

const openOv=o=>{o.classList.add('open');document.body.classList.add('sh-lock');try{navigator.vibrate&&navigator.vibrate(8)}catch{}};
const closeOv=o=>{o.classList.remove('open');if(!document.querySelector('.sh-ov.open'))document.body.classList.remove('sh-lock')};
const closeAll=()=>document.querySelectorAll('.sh-ov.open').forEach(closeOv);
document.addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('#sh-open-menu,#sh-dock-more')){closeOv(hp);openOv(lau);return}
 if(t.closest('#sh-open-help')){closeOv(lau);openOv(hp);return}
 if(t.closest('[data-help]')){closeOv(lau);openOv(hp);return}
 const ov=t.closest('.sh-ov');
 if(ov&&(t===ov||t.closest('[data-close]'))){closeOv(ov);return}
 const b=t.closest('[data-a]');
 if(b&&(ov||b.closest('#sh-actions,#sh-dock'))){const a=ALL.find(x=>x.id===b.dataset.a);if(a){closeAll();setTimeout(()=>run(a),30)}}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});

/* ---- Icone nei pulsanti delle schede e dei piè di pagina ---- */
const decorate=(sel,map,key)=>document.querySelectorAll(sel).forEach(b=>{const k=key(b);const n=map[k];if(!n||b.querySelector(':scope>.sh-ic'))return;b.insertAdjacentHTML('afterbegin',ic(n))});
decorate('.lesson-tab',{lesson:'book',map:'map',verify:'target',facts:'bulb',quiz:'target',summary:'pen',oral:'mic',hand:'edit',source:'doc'},b=>b.dataset.pane);
decorate('.hub-tab',{stats:'chart',srs:'cards',pomo:'timer',diary:'cal'},b=>b.dataset.hpane);
decorate('.lesson-footer .btn',{'lesson-edit':'edit','lesson-delete':'trash','lesson-speak':'speak','lesson-copy':'copy','lesson-print':'print','lesson-to-diary':'cal','lesson-to-map':'map','lesson-enrich':'wand'},b=>b.id);
// il pulsante "Curiosità extra" viene creato più tardi
const ft=document.querySelector('.lesson-footer');
if(ft)new MutationObserver(()=>decorate('.lesson-footer .btn',{'lesson-enrich':'wand'},b=>b.id)).observe(ft,{childList:true});

/* ---- Chiave Gemini: un solo posto ---- */
function keyChip(){
 const inp=$('gemini-api-key');if(!inp)return;const g=inp.closest('.form-group');if(!g)return;
 g.classList.add('sh-hidden');
 let c=$('sh-engchip');if(!c){c=document.createElement('div');c.id='sh-engchip';c.className='sh-engchip';g.parentNode.insertBefore(c,g)}
 let l='motore offline';try{l=window.AlgorAI.effectiveKey()?window.AlgorAI.label():'motore offline'}catch{}
 c.innerHTML=`${ic('cpu')}<span>Motore in uso: <b>${esc(l)}</b></span><button type="button" class="sh-link" id="sh-engchange">Cambia</button>`;
 $('sh-engchange').onclick=()=>{$('modal-ai').classList.remove('open');window.AlgorAI.open()};
}
const bai=$('btn-open-ai');if(bai)bai.addEventListener('click',()=>setTimeout(keyChip,0));keyChip();

/* ---- Stato: badge e voce attiva del dock ---- */
function sync(){
 const n=$('hub-header-count'),b=$('sh-hub-badge');if(n&&b){const v=(n.textContent||'').trim();b.textContent=v;b.style.display=v&&v!=='0'?'':'none'}
 const open=id=>{const m=$(id);return m&&m.classList.contains('open')};
 const cur=open('modal-lib')?'lib':open('modal-hub')?'hub':document.querySelector('.sh-ov.open')?'more':'';
 dock.querySelectorAll('[data-dk]').forEach(d=>d.classList.toggle('on',d.dataset.dk===cur));
}
setInterval(sync,500);sync();
// scorciatoie dell'icona (tieni premuto): ?a=scan | ?a=math
try{const q=new URLSearchParams(location.search).get('a');const a=q&&ALL.find(x=>x.id===q);
 if(a)setTimeout(()=>{try{const V=window.VSLevel;if(V&&V.get()==='kid'){if(V.needsPin()){V.ask();return}V.set('adult')}}catch{}run(a)},900)}catch{}
/* ---- Installazione, aggiornamenti, offline ---- */
(function(){
 const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const secure=location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 const toast=m=>{try{(window.VSApp && typeof VSApp.toast === 'function')&&VSApp.toast(m)}catch{}};
 let card=null;
 const kill=()=>{if(card){card.remove();card=null}};
 function show(force){
  if(card||standalone()||!secure||(!window.__bip&&!ios))return;
  if(!force&&(document.body.classList.contains('kids-on')||Date.now()-(+ls('vs_inst_no')||0)<3*864e5))return;
  card=document.createElement('div');card.className='vs-card';card.setAttribute('role','dialog');
  const logo='<span class="vs-logo-bg vs-card-logo"></span>';
  card.innerHTML=window.__bip
   ?`${logo}<div class="tx"><b>Installa Vortex Study</b><small>Si apre come un’app, a schermo intero, anche senza internet.</small></div><div class="bt"><button type="button" class="go" data-i="yes">Installa</button><button type="button" class="no" data-i="no">Non ora</button></div>`
   :`${logo}<div class="tx"><b>Aggiungi Vortex Study alla Home</b><small>Su iPhone e iPad: tocca <b class="k">${ic('share')} Condividi</b> in basso, poi <b class="k">${ic('plus')} Aggiungi alla schermata Home</b>. Funziona da Safari.</small></div><div class="bt"><button type="button" class="no" data-i="no">Ho capito</button></div>`;
  document.body.appendChild(card);
  card.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;if(b.dataset.i==='yes')api.prompt();else{ls('vs_inst_no',String(Date.now()));kill()}});
 }
 const api={
  async prompt(){
   if(standalone()){toast('L’app è già installata');return}
   if(!secure){toast('Per installarla serve una pagina https: pubblica la cartella online (vedi LEGGIMI)');return}
   const e=window.__bip;
   if(e){try{e.prompt();const r=await e.userChoice;window.__bip=null;kill();if(r&&r.outcome==='accepted')toast('Installazione avviata…')}catch{}return}
   if(ios){kill();show(true);return}
   closeAll();openOv(hp);const t=$('sh-inst-how');t&&t.scrollIntoView({block:'center'});
  },
  show:()=>show(true)
 };
 window.VSInstall=api;
 window.addEventListener('vs:installable',()=>setTimeout(()=>show(false),5000));
 window.addEventListener('appinstalled',()=>{kill();toast('Vortex Study è installata. Trovi l’icona nella Home')});
 if(window.__bip)setTimeout(()=>show(false),5000);else if(ios)setTimeout(()=>show(false),9000);
 // dati al sicuro: chiede al browser di non cancellare lo spazio dell'app
 let pers=false;const keep=()=>{if(pers)return;pers=true;try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}};
 document.addEventListener('pointerdown',keep,{once:true,capture:true});
 // service worker + avviso di aggiornamento
 if('serviceWorker' in navigator&&secure){
  let had=!!navigator.serviceWorker.controller;
  const reg=()=>navigator.serviceWorker.register('./sw.js').catch(()=>{});
  document.readyState==='complete'?reg():addEventListener('load',reg);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return}
   const u=document.createElement('div');u.className='vs-card upd';u.innerHTML=`<span class="vs-card-ic">${ic('wand')}</span><div class="tx"><b>Nuova versione pronta</b><small>Ricarica per usare le novità.</small></div><div class="bt"><button type="button" class="go">Aggiorna</button><button type="button" class="no">Dopo</button></div>`;
   u.querySelector('.go').onclick=()=>location.reload();u.querySelector('.no').onclick=()=>u.remove();document.body.appendChild(u)})}
 // stato offline
 let chip=null;const net=()=>{if(!navigator.onLine){if(!chip){chip=document.createElement('div');chip.className='vs-off';chip.innerHTML=`${ic('cpu')}<span>Sei offline: mappe, lezioni e matematica funzionano. L’AI e Wikipedia no.</span>`;document.body.appendChild(chip)}}else if(chip){chip.remove();chip=null;toast('Di nuovo online')}};
 addEventListener('online',net);addEventListener('offline',net);net();
 setInterval(()=>{const hide=standalone()||!secure;document.querySelectorAll('[data-a="install"]').forEach(b=>b.classList.toggle('sh-hidden',hide))},700);
})();
/* ---- Controllo file: se la grafica nuova non è stata caricata lo dice, invece di mostrare l'app "vecchia" senza spiegazioni ---- */
addEventListener('load',()=>setTimeout(()=>{try{
  const css=getComputedStyle(document.documentElement).getPropertyValue('--vs-bg').trim();
  const core=window.VSCore&&window.VSCore.version;
  const why=!css?'Manca la grafica nuova (vs/design.css): accanto a index.html serve tutta la cartella «vs» e la cartella «icons».':(core&&core!==VS_VERSION?'Alcuni file sono di una versione vecchia (app '+VS_VERSION+', moduli '+core+'): la copia salvata nel browser non è aggiornata.':'');
  if(!why||document.getElementById('vs-fileban'))return;
  const b=document.createElement('div');b.id='vs-fileban';b.setAttribute('role','alert');
  b.style.cssText='position:fixed;z-index:99999;left:8px;right:8px;top:8px;background:#fff7d6;color:#3b2f00;border:2px solid #d99a00;border-radius:12px;padding:12px;font:15px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)';
  b.innerHTML='<b>La grafica non è aggiornata.</b> '+why+' <button type="button" id="vs-fileban-go" style="margin-top:8px;padding:10px 14px;border-radius:10px;border:0;background:#3b2f00;color:#fff;font:inherit;font-weight:700">Ricarica pulita</button> <button type="button" id="vs-fileban-no" style="margin-top:8px;padding:10px 14px;border-radius:10px;border:1px solid #3b2f00;background:transparent;color:#3b2f00;font:inherit">Chiudi</button>';
  document.body.appendChild(b);
  if(!css){const u=new URL('vs/design.css',location.href).href;const sp=document.createElement('div');sp.id='vs-fileban-why';sp.style.cssText='margin-top:6px;font-size:13px;word-break:break-all';sp.textContent='Controllo '+u+' …';b.insertBefore(sp,b.querySelector('button'));
   fetch(u,{cache:'no-store'}).then(r=>{sp.textContent=r.ok?'Il file '+u+' esiste sul server (risposta '+r.status+') ma non viene applicato: prova «Ricarica pulita».':'Il server risponde '+r.status+' per '+u+': il file non è stato caricato. Carica la cartella «vs».'}).catch(()=>{sp.textContent='Impossibile scaricare '+u+' (sei offline o il file manca).'})}
  document.getElementById('vs-fileban-no').onclick=()=>b.remove();
  document.getElementById('vs-fileban-go').onclick=async()=>{try{const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()));const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch{}location.reload()};
}catch{}},1500));
/* ---- Controllo e aggiornamento automatico ---- */
window.VSCheckUpdate = function(manual){
  const toast=(m)=>{try{(window.VSApp&&typeof VSApp.toast==='function')&&VSApp.toast(m)}catch(e){}};
  if(!('serviceWorker' in navigator)){ toast('Aggiornamenti non disponibili: apri l’app da un server o hosting.'); return; }
  navigator.serviceWorker.getRegistration().then(async r=>{
    if(!r){ toast(manual? 'Nessun Service Worker: apri l’app da un server per gli aggiornamenti.' : ''); return; }
    try{ await r.update(); }catch(e){ toast('Controllo aggiornamenti non riuscito.'); return; }
    const sw=r.waiting||r.installing;
    if(sw){ sw.postMessage('SKIP_WAITING'); toast('Aggiornamento trovato: applicazione in aggiornamento…'); }
    else if(manual){ toast('Vortex Study v'+VS_VERSION+' è aggiornata.'); }
  }).catch(()=>{ if(manual) toast('Controllo aggiornamenti non riuscito.'); });
};
setInterval(()=>{ if(navigator.onLine) window.VSCheckUpdate(false); }, 5*60*1000);
window.addEventListener('online', ()=>window.VSCheckUpdate(false));
navigator.serviceWorker && navigator.serviceWorker.addEventListener('controllerchange', ()=>{ location.reload(); });
/* ---- Versione accanto al logo ---- */
(function(){const lg=document.querySelector('.brand-logo');const br=document.querySelector('header.topbar .brand');if(!br)return;
 const v=document.createElement('button');v.type='button';v.className='vs-ver';v.id='vs-ver';v.textContent='v'+VS_VERSION;v.title='Versione dell’app: tocca per cercare aggiornamenti';
 (lg&&lg.parentNode?lg.parentNode:br).insertBefore(v,lg?lg.nextSibling:null);
 v.addEventListener('click',()=>{ if(window.VSCheckUpdate) window.VSCheckUpdate(true); });
 const h=document.querySelector('#sh-help .sh-note');if(h)h.insertAdjacentHTML('afterend','<p class="sh-note" style="margin-top:6px">Vortex Study · versione '+VS_VERSION+'</p>')})();
window.AlgorShell={version:VS_VERSION,open:()=>openOv(lau),help:()=>openOv(hp),actions:ALL,checkUpdate:()=>window.VSCheckUpdate&&window.VSCheckUpdate(true)};
})();
