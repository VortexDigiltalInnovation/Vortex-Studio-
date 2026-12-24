/* Vortex Study — AlgorMath engine (parser, passi, equazioni 1°/2° grado, disequazioni, geometria). Estratto da math-lab.js. Espone window.AMEngine */
/* ============ AlgorMath engine: parser sicuro, passi, equazioni e disequazioni fino al 2° grado, geometria ============ */
(function (root) {
  'use strict';
  const PI = 3.14; // approssimazione scolastica
  const r4 = n => Math.round(n * 10000) / 10000;
  const gcdAbs = (a, b) => { a = Math.abs(a|0); b = Math.abs(b|0); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
  /** Converte un numero in frazione semplificata se è razionale "semplice", altrimenti decimale scolastico. */
  const toFrac = n => {
    if (!Number.isFinite(n)) return String(n);
    if (Math.abs(n) < 1e-12) return '0';
    const sign = n < 0 ? '−' : '';
    const x = Math.abs(n);
    // intero
    if (Math.abs(x - Math.round(x)) < 1e-9) return sign + String(Math.round(x));
    // cerca p/q con q ≤ 1000
    let bestP = 0, bestQ = 1, bestErr = Infinity;
    for (let q = 1; q <= 1000; q++) {
      const p = Math.round(x * q);
      const err = Math.abs(x * q - p);
      if (err < bestErr - 1e-12 || (Math.abs(err - bestErr) < 1e-12 && q < bestQ)) {
        bestErr = err; bestP = p; bestQ = q;
      }
      if (err < 1e-9) break;
    }
    if (bestErr / bestQ < 1e-8) {
      const g = gcdAbs(bestP, bestQ);
      const p = bestP / g, q = bestQ / g;
      if (q === 1) return sign + String(p);
      return sign + p + '/' + q;
    }
    // decimale scolastico
    let s = String(r4(x));
    if (/e/i.test(s)) s = x.toExponential(3);
    return sign + s.replace('.', ',');
  };
  const fmt = n => {
    if (!Number.isFinite(n)) return String(n);
    return toFrac(n);
  };
  /** Insieme delle soluzioni stile libro: [a; b], [a doppia], [impossibile] */
  const fmtSet = (values, opts) => {
    opts = opts || {};
    if (!values || !values.length) return opts.empty || '[impossibile]';
    if (values.length === 1 && opts.double) return '[' + toFrac(values[0]) + ' doppia]';
    if (values.length === 1) return '[' + toFrac(values[0]) + ']';
    const sorted = values.slice().sort((a, b) => a - b);
    return '[' + sorted.map(toFrac).join('; ') + ']';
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
      if (c === '[' || c === '{') { t.push({ k: '(', b: c }); i++; continue; }
      if (c === ']' || c === '}') { t.push({ k: ')' }); i++; continue; }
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
        const b = tokens[p++].b; const e = expr();
        if (peek() !== ')') throw new Error('paren');
        p++;
        return e.t === 'num' ? e : { t: 'par', e, b };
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
      case 'par': return (n.b || '(') + show(n.e, hide) + (n.b === '[' ? ']' : n.b === '{' ? '}' : ')');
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
    if (BigInt(strip0(B0.i + (B0.d || '0')) || '0') === 0n) return null;

    const g = [];
    /* Metodo scolastico italiano:
       - se il divisore ha la virgola: "sposto la virgola" (stessi posti su dividendo e divisore)
       - NON si moltiplica "per eliminare le virgole"
       - la virgola del quoziente si mette quando si passa quella del dividendo */

    // 1) Divisore con decimali → sposto la virgola
    let shift = B0.d.length;
    let divDigits = B0.i + B0.d;
    let numDigits = A0.i + A0.d;
    let decCount = A0.d.length; // cifre dopo la virgola nel dividendo "lavorato"
    if (shift) {
      const need = shift - A0.d.length;
      if (need > 0) { numDigits += '0'.repeat(need); decCount = 0; }
      else { decCount = A0.d.length - shift; }
      const newDiv = itn(strip0(divDigits) || '0', '');
      const ni = numDigits.length - decCount;
      const newNum = decCount > 0
        ? itn(strip0(numDigits.slice(0, ni)) || '0', numDigits.slice(ni))
        : itn(strip0(numDigits) || '0', '');
      g.push(G('Sposto la virgola',
        `Il divisore ha la virgola. Sposto la virgola di <b>${shift}</b> ${shift === 1 ? 'posto' : 'posti'} a destra nel divisore (così diventa intero) e dello stesso numero di posti anche nel dividendo: <b>${A0.s.replace('.', ',')} : ${B0.s.replace('.', ',')}</b> diventa <b>${newNum} : ${newDiv}</b>.`,
        'Preparazione'));
    }

    const B = BigInt(strip0(divDigits) || '0');
    if (B === 0n) return null;

    // Cifre del dividendo e dove sta la virgola (dopo intLen cifre)
    let digs = numDigits.replace(/^0+(?=\d)/, '') || '0';
    // riallinea decCount se abbiamo tolto zeri iniziali dalla parte intera
    const rawIntLen = (A0.i + (shift ? B0.d.slice(0, Math.max(0, shift - A0.d.length)).replace(/./g, '') : '')).length;
    // più semplice: intLen = totale cifre - decCount, usando numDigits non stripato per la posizione
    let work = numDigits; // può avere zeri iniziali
    let intLen = work.length - decCount;
    // per l'algoritmo usiamo digs senza zeri inutili a sinistra, ma teniamo traccia di quante cifre intere "significative"
    // Approccio robusto: lavora cifra per cifra su work, con indice della virgola = intLen

    const digitsAll = work.split(''); // es. 32,5 → ['3','2','5'], intLen=2
    let pos = 0; // prossima cifra da abbassare
    let cur = 0n;
    let qDigs = []; // cifre del quoziente
    let commaAt = -1; // indice in qDigs dove sta la virgola (prima cifra decimale)
    let explainedComma = false;

    // Quoziente corrente formattato (sempre aggiornato visivamente)
    function fmtQ() {
      if (!qDigs.length) return '…';
      const cAt = commaAt < 0 ? qDigs.length : commaAt;
      const ip = strip0(qDigs.slice(0, cAt).join('')) || '0';
      const dp = qDigs.slice(cAt).join('');
      return dp ? `${ip},${dp}` : (commaAt >= 0 ? ip + ',' : ip);
    }

    function maybeComma() {
      // virgola nel quoziente quando abbiamo finito di consumare le cifre intere del dividendo
      if (!explainedComma && pos === intLen) {
        explainedComma = true;
        commaAt = qDigs.length;
        g.push(G('Metto la virgola', `Ho finito le cifre prima della virgola del dividendo: metto la <b>virgola</b> nel quoziente. Quoziente finora: <b>${fmtQ()}</b>`));
        return true;
      }
      return false;
    }

    // --- primi passi: forma un numero >= B, o esaurisci le intere ---
    const tested = [];
    while (pos < digitsAll.length) {
      cur = cur * 10n + BigInt(digitsAll[pos]);
      pos++;
      if (cur >= B) break;
      tested.push(cur.toString());
      // se abbiamo appena finito le intere e ancora cur < B, la prossima sarà dopo virgola
      if (pos === intLen && cur < B) break;
    }

    if (cur < B && pos >= digitsAll.length && pos <= intLen) {
      // intero più piccolo del divisore e niente decimali da abbassare ancora
      g.push(G('Il divisore è più grande',
        `${il(B, 1)} non entra nemmeno in tutto ${itn(A0.i, A0.d)}: il quoziente intero è <b>0</b>.`,
        'Parte intera e resto'));
      qDigs.push('0');
      if (decCount === 0) {
        g.push(G('Resto', `Il resto è <b>${cur}</b>.`));
        const res = [`Con resto: <b>0</b> con resto <b>${cur}</b>`, `In decimale: <b>0</b>`];
        if (cur > 0n) {
          const gg = gcdB(cur, B);
          res.splice(1, 0, `In frazione: <b>${cur / gg}/${B / gg}</b>${gg > 1n ? ` (semplifico)` : ''}`);
        }
        g.push(G('Riassumendo', res, 'Risultato finale'));
        return g;
      }
    }

    // Se dopo le intere cur < B → quoziente intero 0 e virgola
    if (cur < B && pos === intLen) {
      g.push(G('La parte intera',
        tested.length
          ? `${il(B, 1)} non entra ${tested.map(t => nel(t)).join(' né ')}: la parte intera del quoziente è <b>0</b>.`
          : `${il(B, 1)} non entra nella parte intera: scrivo <b>0</b>.`,
        'Parte intera e resto'));
      qDigs.push('0');
      explainedComma = true;
      commaAt = qDigs.length;
      g.push(G('Metto la virgola', `Metto la <b>virgola</b> nel quoziente e continuo con le cifre decimali (o aggiungo zeri). Quoziente finora: <b>${fmtQ()}</b>`));
    } else if (cur >= B) {
      const firstLabel = tested.length
        ? `${il(B, 1)} non entra ${tested.map(t => nel(t)).join(' né ')}, quindi considero <b>${cur}</b>.`
        : `${il(B, 1)} entra già ${nel(cur.toString())}: parto da <b>${cur}</b>.`;
      g.push(G('Prendi le prime cifre', firstLabel, 'Parte intera e resto'));
    }

    // Loop principale: calcola cifre del quoziente (max 6 cifre dopo la virgola)
    const MAX_DEC = 6;
    let first = qDigs.length === 0;
    let guard = 0;
    while (guard++ < 40) {
      if (cur >= B || qDigs.length === 0 || (explainedComma && cur > 0n)) {
        const q = cur / B, pr = q * B, rem = cur - pr;
        // evita di riscrivere se abbiamo già messo solo lo 0 intero e cur < B e non abbiamo ancora decimali
        if (!(q === 0n && qDigs.length === 1 && qDigs[0] === '0' && !explainedComma)) {
          const lines = [{ t: `Quante volte sta ${il(B)} ${nel(cur.toString())}?`, lv: 0 }];
          if (q > 0n) {
            lines.push({ t: `${B} × ${q} = ${pr}`, lv: 1 });
            lines.push({ t: `${B} × ${q + 1n} = ${(q + 1n) * B} (troppo grande)`, lv: 1 });
          } else {
            lines.push({ t: `${il(B, 1)} non sta ${nel(cur.toString())}: scrivo 0 al quoziente`, lv: 1 });
          }
          qDigs.push(q.toString());
          lines.push({ t: `Scrivo <b>${q}</b> al quoziente e calcolo il resto: ${cur} − ${pr} = <b>${rem}</b>`, lv: 1 });
          lines.push({ t: `Quoziente finora: <b>${fmtQ()}</b>`, lv: 0 });
          g.push(G(first ? 'Prima cifra del quoziente' : 'Cifra successiva del quoziente', lines));
          first = false;
          cur = rem;
        } else {
          cur = cur; // resta
        }
      }

      maybeComma();

      // abbassa prossima cifra oppure zero per continuare i decimali
      if (pos < digitsAll.length) {
        const ch = digitsAll[pos];
        cur = cur * 10n + BigInt(ch);
        g.push(G('Abbasso la cifra successiva', `Abbasso il ${ch}: ottengo <b>${cur}</b>.`));
        pos++;
        maybeComma();
      } else if (cur === 0n) {
        break; // divisione esatta
      } else {
        // aggiungi zero (parte decimale extra)
        if (!explainedComma) {
          explainedComma = true;
          commaAt = qDigs.length;
          g.push(G('Metto la virgola', `Il resto non è zero. Metto la <b>virgola</b> al quoziente e aggiungo uno zero al resto. Quoziente finora: <b>${fmtQ()}</b>`));
        }
        cur = cur * 10n;
        // non spammare "aggiungo zero" ogni volta in modo pesante: messaggio solo la prima / nei decimali
        if (qDigs.length - (commaAt < 0 ? qDigs.length : commaAt) < 1) {
          g.push(G('Continuo con i decimali', `Aggiungo uno zero al resto: diventa <b>${cur}</b>.`, 'Parte decimale'));
        }
        // limite: 6 cifre dopo la virgola
        if (qDigs.length - (commaAt < 0 ? 0 : commaAt) >= MAX_DEC) break;
      }

      // sicurezza: fermati alla 6ª cifra dopo la virgola
      if (explainedComma && commaAt >= 0 && (qDigs.length - commaAt) >= MAX_DEC) break;
    }

    // Rileva periodo sui resti sarebbe meglio; semplifichiamo il risultato finale
    const cAt = commaAt < 0 ? qDigs.length : commaAt;
    const intPart = strip0(qDigs.slice(0, cAt).join('')) || '0';
    let decPart = qDigs.slice(cAt).join('');
    // togli zeri finali inutili se resto 0
    if (cur === 0n) decPart = decPart.replace(/0+$/, '');

    let decDisp = decPart ? `${intPart},${decPart}` : intPart;
    if (cur === 0n) {
      g.push(G('Resto zero: divisione esatta', `Il resto è 0, quindi il risultato è <b>${decDisp}</b>.`));
    } else {
      decDisp = `${intPart},${decPart}…`;
      g.push(G('Mi fermo qui', `Mi fermo alla <b>6ª cifra</b> dopo la virgola. Quoziente: <b>${decDisp}</b> (posso arrotondare se serve).`));
    }

    const res = [];
    const intOnly = (A0.d.length === 0 && B0.d.length === 0);
    if (intOnly && cur !== 0n) {
      res.push(`Con resto: <b>${intPart}</b> con resto <b>${cur}</b> (infatti ${intPart} × ${B} + ${cur} = ${BigInt(intPart) * B + cur})`);
      const gg = gcdB(cur, B);
      res.push(`In frazione: ${intPart} + ${cur}/${B}${gg > 1n ? ` = ${intPart} + <b>${cur / gg}/${B / gg}</b> (semplifico)` : ''}`);
    }
    try {
      res.push(`In decimale: <b>${decDisp}</b>${cur !== 0n ? ` (circa ${fmt(Math.round(a / b * 100) / 100)})` : ''}`);
    } catch (e) {
      res.push(`In decimale: <b>${decDisp}</b>`);
    }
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
    } catch(e){window.VSLog&&VSLog.warn('algor-math-engine',e)}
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

  /* ---------- Polinomio in una incognita (fino al 2° grado, base per 3°) ---------- */
  // coeff[i] = coefficiente di x^i ; name.v = nome variabile
  function poly(n, name) {
    switch (n.t) {
      case 'num': return [n.v];
      case 'var':
        if (name.v && name.v !== n.n) throw new Error('twovars');
        name.v = n.n;
        return [0, 1];
      case 'par': return poly(n.e, name);
      case 'neg': return poly(n.e, name).map(c => -c);
      case 'fn': throw new Error('nonlinear');
      case 'bin': {
        const L = poly(n.l, name), R = poly(n.r, name);
        if (n.op === '+') {
          const m = Math.max(L.length, R.length), o = [];
          for (let i = 0; i < m; i++) o[i] = (L[i] || 0) + (R[i] || 0);
          return o;
        }
        if (n.op === '-') {
          const m = Math.max(L.length, R.length), o = [];
          for (let i = 0; i < m; i++) o[i] = (L[i] || 0) - (R[i] || 0);
          return o;
        }
        if (n.op === '*') {
          const o = [];
          for (let i = 0; i < L.length; i++) for (let j = 0; j < R.length; j++) o[i + j] = (o[i + j] || 0) + L[i] * R[j];
          return o;
        }
        if (n.op === '/') {
          // solo divisione per costante non nulla
          if (R.length > 1 || (R[0] === 0)) throw new Error('nonlinear');
          if (R[0] === 0) throw new Error('div0');
          return L.map(c => c / R[0]);
        }
        if (n.op === '^') {
          // base polinomio, esponente intero non negativo ≤ 4
          if (R.length > 1 || R[0] == null || !Number.isInteger(R[0]) || R[0] < 0 || R[0] > 4) throw new Error('nonlinear');
          const exp = R[0] | 0;
          if (exp === 0) return [1];
          let res = [1];
          for (let k = 0; k < exp; k++) {
            const nxt = [];
            for (let i = 0; i < res.length; i++) for (let j = 0; j < L.length; j++) nxt[i + j] = (nxt[i + j] || 0) + res[i] * L[j];
            res = nxt;
          }
          return res;
        }
      }
    }
    throw new Error('syntax');
  }
  function trimPoly(c) {
    let i = c.length - 1;
    while (i > 0 && Math.abs(c[i]) < 1e-12) i--;
    return c.slice(0, i + 1);
  }
  function polyStr(c, v) {
    c = trimPoly(c);
    if (!c.length) return '0';
    let s = '';
    for (let i = c.length - 1; i >= 0; i--) {
      const a = c[i];
      if (Math.abs(a) < 1e-12) continue;
      const abs = Math.abs(a), neg = a < 0;
      let term = '';
      if (i === 0) term = fmt(abs);
      else if (i === 1) term = (abs === 1 ? '' : fmt(abs)) + v;
      else term = (abs === 1 ? '' : fmt(abs)) + v + '²'.repeat(i === 2 ? 1 : 0) + (i > 2 ? '^' + i : '');
      if (i === 2 && abs !== 1) term = fmt(abs) + v + '²';
      if (i === 2 && abs === 1) term = v + '²';
      if (i > 2) term = (abs === 1 ? '' : fmt(abs)) + v + '^' + i;
      if (!s) s = (neg ? '−' : '') + term;
      else s += (neg ? ' − ' : ' + ') + term;
    }
    return s || '0';
  }
  // compatibilità con il codice lineare esistente
  function lin(n, name) {
    const c = poly(n, name);
    if (c.length > 2) throw new Error('nonlinear');
    return { a: c[1] || 0, b: c[0] || 0 };
  }
  const linStr = (a, b, v) => polyStr([b, a], v);

  function solveLinearFromCoeffs(a, c, v, chain) {
    // a*x = c  →  x = c/a
    let value = null, answer = '';
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(c) < 1e-12) { answer = 'Vale per qualsiasi numero: l’equazione è un’identità.'; chain.push('I termini con ' + v + ' si annullano e restano numeri uguali.'); }
      else { answer = 'Nessuna soluzione: l’equazione è impossibile.'; chain.push('I termini con ' + v + ' si annullano e restano numeri diversi: ' + fmt(0) + ' = ' + fmt(c) + '.'); }
    } else {
      chain.push('Termini con ' + v + ' a sinistra, numeri a destra: ' + (a === 1 ? '' : a === -1 ? '−' : fmt(a)) + v + ' = ' + fmt(c));
      value = c / a;
      if (a !== 1) chain.push(v + ' = ' + fmt(c) + ' ÷ ' + (a < 0 ? '(' + fmt(a) + ')' : fmt(a)) + ' = ' + fmt(value));
      answer = v + ' = ' + fmt(value);
    }
    return { value, answer, values: value == null ? [] : [value] };
  }

  function solveQuadratic(A, B, C, v, chain) {
    // A x² + B x + C = 0
    chain.push('Porto tutto a sinistra: ' + polyStr([C, B, A], v) + ' = 0');
    chain.push('Identifico i coefficienti: a = ' + fmt(A) + ', b = ' + fmt(B) + ', c = ' + fmt(C));
    const delta = B * B - 4 * A * C;
    chain.push('Calcolo il discriminante Δ = b² − 4ac = (' + fmt(B) + ')² − 4·(' + fmt(A) + ')·(' + fmt(C) + ') = ' + fmt(delta));
    let values = [], answer = '';
    if (delta < -1e-12) {
      answer = 'Nessuna soluzione reale (Δ < 0)  →  [impossibile]';
      chain.push('Δ è negativo: l’equazione non ha soluzioni reali.');
    } else if (Math.abs(delta) < 1e-12) {
      const x = -B / (2 * A);
      values = [x];
      chain.push('Δ = 0: una sola soluzione (doppia) ' + v + ' = −b ÷ (2a) = ' + fmt(x));
      answer = v + ' = ' + fmt(x) + ' (soluzione doppia)  →  ' + fmtSet(values, { double: true });
    } else {
      const sq = Math.sqrt(delta);
      const xp = (-B + sq) / (2 * A);
      const xm = (-B - sq) / (2 * A);
      values = xp <= xm ? [xp, xm] : [xm, xp];
      chain.push('Δ > 0: due soluzioni reali');
      chain.push(v + ' = (−b ± √Δ) ÷ (2a)');
      chain.push(v + '₁ = ' + fmt(values[0]) + '  ,  ' + v + '₂ = ' + fmt(values[1]));
      answer = v + '₁ = ' + fmt(values[0]) + '  ;  ' + v + '₂ = ' + fmt(values[1]) + '  →  ' + fmtSet(values);
    }
    return { value: values.length === 1 ? values[0] : null, values, answer, delta };
  }

  function solveEquation(src) {
    const parts = src.split('=');
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) throw new Error('eq');
    const L = parse(tokenize(parts[0], true)), R = parse(tokenize(parts[1], true));
    const name = { v: null };
    const cl = poly(L, name), cr = poly(R, name);
    const v = name.v;
    if (!v) throw new Error('novar');
    // tutto a sinistra: cl - cr = 0
    const m = Math.max(cl.length, cr.length);
    const coeffs = [];
    for (let i = 0; i < m; i++) coeffs[i] = (cl[i] || 0) - (cr[i] || 0);
    const c = trimPoly(coeffs);
    const degree = c.length - 1;
    const chain = [];
    const simpleL = polyStr(cl, v), simpleR = polyStr(cr, v);
    chain.push('Equazione: ' + simpleL + ' = ' + simpleR);
    let value = null, answer = '', values = [], delta = null, a = 0, cc = 0;
    if (degree <= 0) {
      // costante
      if (Math.abs(c[0] || 0) < 1e-12) { answer = 'Vale per qualsiasi numero: l’equazione è un’identità.'; chain.push('I due membri sono identici.'); }
      else { answer = 'Nessuna soluzione: l’equazione è impossibile.'; chain.push('Restano numeri diversi dopo la semplificazione.'); }
    } else if (degree === 1) {
      // a x + b = 0  →  a x = -b
      a = c[1]; cc = -(c[0] || 0);
      const r = solveLinearFromCoeffs(a, cc, v, chain);
      value = r.value; answer = r.answer; values = r.values;
    } else if (degree === 2) {
      const res = solveQuadratic(c[2], c[1] || 0, c[0] || 0, v, chain);
      value = res.value; values = res.values; answer = res.answer; delta = res.delta;
      a = c[2]; cc = c[0] || 0;
      // verifica
      if (values.length) {
        values.forEach((xv, i) => {
          const left = cl.reduce((s, coef, p) => s + coef * Math.pow(xv, p), 0);
          const right = cr.reduce((s, coef, p) => s + coef * Math.pow(xv, p), 0);
          const tag = values.length > 1 ? (i === 0 ? '₁' : '₂') : '';
          chain.push('Verifica ' + v + tag + ': sinistra ≈ ' + fmt(left) + ', destra ≈ ' + fmt(right));
        });
      }
    } else {
      throw new Error('highdegree');
    }
    return {
      kind: 'eq', v, value, values, answer, chain, simpleL, simpleR,
      a: degree === 1 ? a : (c[degree] || 0), c: degree === 1 ? cc : (c[0] || 0),
      coeffs: c, degree, delta,
      needSimplify: /[()]/.test(src) || /[+\-]/.test(parts[0].replace(/^\s*-/, '')) || /[+\-]/.test(parts[1].replace(/^\s*-/, '')),
      l: { a: cl[1] || 0, b: cl[0] || 0 }, r: { a: cr[1] || 0, b: cr[0] || 0 }
    };
  }

  /* ---------- Disequazioni (1° e 2° grado) ---------- */
  const INEQ_OPS = {
    '>': { sym: '>', inv: '<', closed: false },
    '<': { sym: '<', inv: '>', closed: false },
    '>=': { sym: '≥', inv: '≤', closed: true },
    '<=': { sym: '≤', inv: '≥', closed: true },
    '≥': { sym: '≥', inv: '≤', closed: true },
    '≤': { sym: '≤', inv: '≥', closed: true }
  };


  /* Intervalli: {lo, hi, loInc, hiInc}; lo/hi = ±Infinity */
  const NEG_INF = -Infinity, POS_INF = Infinity;
  function rng(lo, hi, loInc, hiInc) { return { lo, hi, loInc: !!loInc, hiInc: !!hiInc }; }
  function rngAll() { return [rng(NEG_INF, POS_INF, false, false)]; }
  function rngEmpty() { return []; }
  function rngFmt(ranges, v) {
    if (!ranges.length) return '∅';
    if (ranges.length === 1 && ranges[0].lo === NEG_INF && ranges[0].hi === POS_INF) return 'ℝ';
    return ranges.map(r => {
      if (r.lo === NEG_INF && r.hi === POS_INF) return 'ℝ';
      if (r.lo === r.hi) return '{' + fmt(r.lo) + '}';
      const L = r.lo === NEG_INF ? '(−∞' : ((r.loInc ? '[' : '(') + fmt(r.lo));
      const R = r.hi === POS_INF ? '+∞)' : (fmt(r.hi) + (r.hiInc ? ']' : ')'));
      return L + '; ' + R;
    }).join(' ∪ ');
  }
  function rngFmtBook(ranges, v) {
    const base = rngFmt(ranges, v);
    if (base === '∅') return '[impossibile]';
    if (base === 'ℝ') return '[∀' + (v || 'x') + ' ∈ ℝ]';
    // stile libro: x=2 ∨ x≥3
    if (!ranges.length) return base;
    const parts = ranges.map(r => {
      if (r.lo === r.hi) return (v || 'x') + ' = ' + fmt(r.lo);
      if (r.lo === NEG_INF && r.hi !== POS_INF)
        return (v || 'x') + (r.hiInc ? ' ≤ ' : ' < ') + fmt(r.hi);
      if (r.hi === POS_INF && r.lo !== NEG_INF)
        return (v || 'x') + (r.loInc ? ' ≥ ' : ' > ') + fmt(r.lo);
      if (r.lo !== NEG_INF && r.hi !== POS_INF) {
        if (r.loInc && r.hiInc) return fmt(r.lo) + ' ≤ ' + (v || 'x') + ' ≤ ' + fmt(r.hi);
        if (!r.loInc && !r.hiInc) return fmt(r.lo) + ' < ' + (v || 'x') + ' < ' + fmt(r.hi);
        if (r.loInc && !r.hiInc) return fmt(r.lo) + ' ≤ ' + (v || 'x') + ' < ' + fmt(r.hi);
        return fmt(r.lo) + ' < ' + (v || 'x') + ' ≤ ' + fmt(r.hi);
      }
      return rngFmt([r], v);
    });
    return parts.join('  ∨  ') + '   →  ' + base;
  }
  function rngIntersect(A, B) {
    const out = [];
    for (const a of A) for (const b of B) {
      const lo = Math.max(a.lo, b.lo);
      const hi = Math.min(a.hi, b.hi);
      if (lo > hi + 1e-12) continue;
      if (Math.abs(lo - hi) < 1e-12) {
        const ok = (lo > a.lo - 1e-15 || a.loInc) && (lo > b.lo - 1e-15 || b.loInc)
          && (lo < a.hi + 1e-15 || a.hiInc) && (lo < b.hi + 1e-15 || b.hiInc);
        // point intersection only if both closed at that point
        const aOk = (Math.abs(lo - a.lo) < 1e-12 ? a.loInc : Math.abs(lo - a.hi) < 1e-12 ? a.hiInc : true);
        const bOk = (Math.abs(lo - b.lo) < 1e-12 ? b.loInc : Math.abs(lo - b.hi) < 1e-12 ? b.hiInc : true);
        if (aOk && bOk) out.push(rng(lo, hi, true, true));
        continue;
      }
      const loInc = (lo > a.lo + 1e-12 ? true : a.loInc) && (lo > b.lo + 1e-12 ? true : b.loInc);
      // more carefully:
      let li = true, ri = true;
      if (Math.abs(lo - a.lo) < 1e-12) li = li && a.loInc;
      if (Math.abs(lo - b.lo) < 1e-12) li = li && b.loInc;
      if (Math.abs(hi - a.hi) < 1e-12) ri = ri && a.hiInc;
      if (Math.abs(hi - b.hi) < 1e-12) ri = ri && b.hiInc;
      // if lo strictly inside both, included
      if (lo > a.lo + 1e-12 && lo > b.lo + 1e-12) li = true;
      if (hi < a.hi - 1e-12 && hi < b.hi - 1e-12) ri = true;
      out.push(rng(lo, hi, li, ri));
    }
    return rngNormalize(out);
  }
  function rngNormalize(arr) {
    if (!arr.length) return [];
    const a = arr.slice().sort((p, q) => p.lo - q.lo || p.hi - q.hi);
    const out = [Object.assign({}, a[0])];
    for (let i = 1; i < a.length; i++) {
      const prev = out[out.length - 1], cur = a[i];
      // merge if overlap or touch with closed ends
      const gap = cur.lo - prev.hi;
      if (gap < -1e-12 || (Math.abs(gap) < 1e-12 && (prev.hiInc || cur.loInc))) {
        prev.hi = Math.max(prev.hi, cur.hi);
        if (Math.abs(prev.hi - cur.hi) < 1e-12) prev.hiInc = prev.hiInc || cur.hiInc;
        else if (cur.hi > prev.hi) prev.hiInc = cur.hiInc;
      } else out.push(Object.assign({}, cur));
    }
    return out;
  }
  function rngFromLinear(sense, k) {
    if (sense === '>' || sense === '≥') return [rng(k, POS_INF, sense === '≥', false)];
    return [rng(NEG_INF, k, false, sense === '≤')];
  }
  function rngFromQuadratic(A, roots, sense, closed) {
    // sense is > ≥ < ≤ relative to 0 for the trinomial with leading A
    const opensUp = A > 0;
    const wantPos = sense === '>' || sense === '≥';
    const wantNeg = sense === '<' || sense === '≤';
    if (!roots.length) {
      // no roots: sign = sign of A
      const alwaysPos = opensUp;
      if ((wantPos && alwaysPos) || (wantNeg && !alwaysPos)) return rngAll();
      return rngEmpty();
    }
    if (roots.length === 1) {
      const x0 = roots[0];
      if (opensUp) {
        if (wantPos) return sense === '>' ? [rng(NEG_INF, x0, false, false), rng(x0, POS_INF, false, false)]
          : rngAll();
        return closed ? [rng(x0, x0, true, true)] : rngEmpty();
      } else {
        if (wantNeg) return sense === '<' ? [rng(NEG_INF, x0, false, false), rng(x0, POS_INF, false, false)]
          : rngAll();
        return closed ? [rng(x0, x0, true, true)] : rngEmpty();
      }
    }
    const x1 = roots[0], x2 = roots[1];
    if (opensUp) {
      if (wantPos) {
        if (sense === '>') return [rng(NEG_INF, x1, false, false), rng(x2, POS_INF, false, false)];
        return [rng(NEG_INF, x1, false, true), rng(x2, POS_INF, true, false)];
      }
      if (sense === '<') return [rng(x1, x2, false, false)];
      return [rng(x1, x2, true, true)];
    }
    // opens down
    if (wantPos) {
      if (sense === '>') return [rng(x1, x2, false, false)];
      return [rng(x1, x2, true, true)];
    }
    if (sense === '<') return [rng(NEG_INF, x1, false, false), rng(x2, POS_INF, false, false)];
    return [rng(NEG_INF, x1, false, true), rng(x2, POS_INF, true, false)];
  }


  /** Estrae numeratore e denominatore se l'AST è (o contiene in cima) una frazione polinomiale. */
  function asRational(ast, name) {
    // porta a N/D
    if (ast.t === 'par') return asRational(ast.e, name);
    if (ast.t === 'bin' && ast.op === '/') {
      return { num: poly(ast.l, name), den: poly(ast.r, name) };
    }
    // intero = N/1
    return { num: poly(ast, name), den: [1] };
  }

  function polyRoots1or2(c) {
    c = trimPoly(c);
    const deg = c.length - 1;
    if (deg <= 0) return [];
    if (deg === 1) {
      if (Math.abs(c[1]) < 1e-12) return [];
      return [-c[0] / c[1]];
    }
    if (deg === 2) {
      const A = c[2], B = c[1] || 0, C = c[0] || 0;
      const d = B * B - 4 * A * C;
      if (d < -1e-12) return [];
      if (Math.abs(d) < 1e-12) return [-B / (2 * A)];
      const sq = Math.sqrt(d);
      let x1 = (-B - sq) / (2 * A), x2 = (-B + sq) / (2 * A);
      if (x1 > x2) { const t = x1; x1 = x2; x2 = t; }
      return [x1, x2];
    }
    throw new Error('highdegree');
  }

  function polyEval(c, x) {
    let s = 0;
    for (let i = c.length - 1; i >= 0; i--) s = s * x + (c[i] || 0);
    return s;
  }

  function signOf(c, x) {
    const v = polyEval(c, x);
    if (Math.abs(v) < 1e-9) return 0;
    return v > 0 ? 1 : -1;
  }

  function solveFracInequality(src) {
    let op = null, idx = -1;
    const candidates = ['>=', '<=', '≥', '≤', '>', '<'];
    for (const cand of candidates) {
      const i = src.indexOf(cand);
      if (i >= 0 && (idx < 0 || i < idx)) { op = cand; idx = i; }
    }
    if (!op || idx < 0) throw new Error('ineq');
    const leftSrc = src.slice(0, idx).trim();
    const rightSrc = src.slice(idx + op.length).trim();
    if (!leftSrc || !rightSrc) throw new Error('ineq');
    const meta = INEQ_OPS[op];
    const L = parse(tokenize(leftSrc, true)), R = parse(tokenize(rightSrc, true));
    const name = { v: null };

    // Forma: left - right ? 0  con left o right frazione
    // Costruisco N/D - rhs = 0 → (N - rhs*D)/D ? 0
    let num, den;
    const leftIsFrac = L.t === 'bin' && L.op === '/' || (L.t === 'par' && L.e && L.e.t === 'bin' && L.e.op === '/');
    const rightIsFrac = R.t === 'bin' && R.op === '/' || (R.t === 'par' && R.e && R.e.t === 'bin' && R.e.op === '/');
    const rightIsZero = R.t === 'num' && Math.abs(R.v) < 1e-12;

    if (leftIsFrac && rightIsZero) {
      const rat = asRational(L, name);
      num = rat.num; den = rat.den;
    } else if (leftIsFrac) {
      // N/D ? R → N/D - R ? 0 → (N - R*D)/D ? 0
      const rat = asRational(L, name);
      const rp = poly(R, name);
      // num = rat.num - rp * rat.den
      const prod = [];
      for (let i = 0; i < rp.length; i++) for (let j = 0; j < rat.den.length; j++)
        prod[i + j] = (prod[i + j] || 0) + rp[i] * rat.den[j];
      const m = Math.max(rat.num.length, prod.length);
      num = [];
      for (let i = 0; i < m; i++) num[i] = (rat.num[i] || 0) - (prod[i] || 0);
      den = rat.den;
    } else if (rightIsFrac) {
      // L ? N/D → L - N/D ? 0 → (L*D - N)/D ? 0
      const rat = asRational(R, name);
      const lp = poly(L, name);
      const prod = [];
      for (let i = 0; i < lp.length; i++) for (let j = 0; j < rat.den.length; j++)
        prod[i + j] = (prod[i + j] || 0) + lp[i] * rat.den[j];
      const m = Math.max(prod.length, rat.num.length);
      num = [];
      for (let i = 0; i < m; i++) num[i] = (prod[i] || 0) - (rat.num[i] || 0);
      den = rat.den;
    } else {
      // prova comunque poly - se fallisce non è fratta gestibile qui
      throw new Error('notfrac');
    }

    num = trimPoly(num); den = trimPoly(den);
    const v = name.v;
    if (!v) throw new Error('novar');
    if (den.length === 1 && Math.abs(den[0]) > 1e-12) {
      // denominatore costante → riduce a polinomiale
      const scaled = num.map(c => c / den[0]);
      // riusa percorso polinomiale costruendo stringa
      const fake = polyStr(scaled, v) + ' ' + meta.sym + ' 0';
      return solveInequality(fake);
    }

    const chain = [];
    chain.push('Disequazione fratta: ' + leftSrc + ' ' + meta.sym + ' ' + rightSrc);
    chain.push('Porto a sinistra in forma N/D ' + meta.sym + ' 0');
    chain.push('Numeratore N = ' + polyStr(num, v));
    chain.push('Denominatore D = ' + polyStr(den, v) + '  (D ≠ 0)');

    const nRoots = polyRoots1or2(num);
    const dRoots = polyRoots1or2(den);
    chain.push('Zeri del numeratore: ' + (nRoots.length ? nRoots.map(fmt).join(', ') : 'nessuno'));
    chain.push('Zeri del denominatore (esclusi): ' + (dRoots.length ? dRoots.map(fmt).join(', ') : 'nessuno'));

    // punti critici ordinati
    const crit = [];
    nRoots.forEach(r => crit.push({ x: r, kind: 'n' }));
    dRoots.forEach(r => crit.push({ x: r, kind: 'd' }));
    crit.sort((a, b) => a.x - b.x);
    // unici
    const pts = [];
    crit.forEach(c => {
      if (!pts.length || Math.abs(pts[pts.length - 1].x - c.x) > 1e-9) pts.push({ x: c.x, kinds: [c.kind] });
      else if (!pts[pts.length - 1].kinds.includes(c.kind)) pts[pts.length - 1].kinds.push(c.kind);
    });

    // intervalli: (-∞,p1), (p1,p2), ..., (pn,+∞)
    const tests = [];
    if (!pts.length) {
      tests.push({ lo: NEG_INF, hi: POS_INF, mid: 0 });
    } else {
      tests.push({ lo: NEG_INF, hi: pts[0].x, mid: pts[0].x - 1 });
      for (let i = 0; i < pts.length - 1; i++) {
        tests.push({ lo: pts[i].x, hi: pts[i + 1].x, mid: (pts[i].x + pts[i + 1].x) / 2 });
      }
      tests.push({ lo: pts[pts.length - 1].x, hi: POS_INF, mid: pts[pts.length - 1].x + 1 });
    }

    const wantPos = meta.sym === '>' || meta.sym === '≥';
    const wantNeg = meta.sym === '<' || meta.sym === '≤';
    const includeZero = meta.closed; // ≥ o ≤ include zeri del numeratore (se D≠0)

    const ranges = [];
    chain.push('Studio del segno sugli intervalli:');
    tests.forEach(t => {
      const sn = signOf(num, t.mid);
      const sd = signOf(den, t.mid);
      const sf = sn * sd; // segno di N/D
      const ok = wantPos ? sf > 0 : sf < 0;
      const L = t.lo === NEG_INF ? '−∞' : fmt(t.lo);
      const R = t.hi === POS_INF ? '+∞' : fmt(t.hi);
      chain.push('  (' + L + '; ' + R + '): N ' + (sn > 0 ? '>' : sn < 0 ? '<' : '=') + ' 0, D ' + (sd > 0 ? '>' : sd < 0 ? '<' : '=') + ' 0 → N/D ' + (sf > 0 ? '>' : sf < 0 ? '<' : '=') + ' 0' + (ok ? ' ✔' : ''));
      if (ok) ranges.push(rng(t.lo, t.hi, false, false));
    });

    // includi zeri del numeratore se closed e non sono zeri del den
    if (includeZero) {
      nRoots.forEach(r => {
        if (dRoots.some(d => Math.abs(d - r) < 1e-9)) return;
        ranges.push(rng(r, r, true, true));
        chain.push('  x = ' + fmt(r) + ' annulla N e D≠0: incluso perché ' + meta.sym + ' 0');
      });
    }

    // escludi sempre zeri del denominatore (già aperti)
    dRoots.forEach(r => chain.push('  x = ' + fmt(r) + ' annulla D: escluso (frazione non definita)'));

    const normalized = rngNormalize(ranges);
    const interval = rngFmt(normalized, v);
    const answer = interval === '∅' ? 'Nessuna soluzione.' : (interval === 'ℝ' ? 'Vera per ogni x con D≠0 (controlla i punti esclusi).' : interval);
    chain.push('Soluzione: ' + answer);

    return {
      kind: 'ineq', v, answer, chain, interval, roots: nRoots, degree: Math.max(num.length, den.length) - 1,
      ranges: normalized, op: meta.sym, frac: true,
      num, den, dRoots
    };
  }

  function solveInequality(src) {
    let op = null, idx = -1;
    const candidates = ['>=', '<=', '≥', '≤', '>', '<'];
    for (const cand of candidates) {
      const i = src.indexOf(cand);
      if (i >= 0 && (idx < 0 || i < idx)) { op = cand; idx = i; }
    }
    if (!op || idx < 0) throw new Error('ineq');
    const leftSrc = src.slice(0, idx).trim();
    const rightSrc = src.slice(idx + op.length).trim();
    if (!leftSrc || !rightSrc) throw new Error('ineq');
    // Disequazione fratta: presenza di / con lettere
    if (/[\/÷]/.test(src) && /[a-z]/i.test(src.replace(/sqrt|pi/gi, ''))) {
      try { return solveFracInequality(src); } catch (e) {
        if (e.message !== 'notfrac') throw e;
      }
    }
    const meta = INEQ_OPS[op];
    const L = parse(tokenize(leftSrc, true)), R = parse(tokenize(rightSrc, true));
    const name = { v: null };
    let cl, cr;
    try {
      cl = poly(L, name); cr = poly(R, name);
    } catch (e) {
      if (e.message === 'nonlinear' && /[\/÷]/.test(src)) return solveFracInequality(src);
      throw e;
    }
    const v = name.v;
    if (!v) throw new Error('novar');
    const mlen = Math.max(cl.length, cr.length);
    const coeffs = [];
    for (let i = 0; i < mlen; i++) coeffs[i] = (cl[i] || 0) - (cr[i] || 0);
    const c = trimPoly(coeffs);
    const degree = c.length - 1;
    const chain = [];
    chain.push('Disequazione: ' + polyStr(cl, v) + ' ' + meta.sym + ' ' + polyStr(cr, v));
    chain.push('Porto tutto a sinistra: ' + polyStr(c, v) + ' ' + meta.sym + ' 0');

    let answer = '', interval = '', roots = [], ranges = rngEmpty();

    if (degree <= 0) {
      const val = c[0] || 0;
      const ok = meta.sym === '>' ? val > 0 : meta.sym === '<' ? val < 0 : meta.sym === '≥' ? val >= 0 : val <= 0;
      answer = ok ? 'Vera per ogni numero reale.' : 'Mai vera: nessuna soluzione.';
      chain.push(ok ? 'Il membro sinistro è una costante del segno giusto.' : 'Il membro sinistro è una costante del segno sbagliato.');
      ranges = ok ? rngAll() : rngEmpty();
      interval = rngFmt(ranges, v);
    } else if (degree === 1) {
      const A = c[1], B = c[0] || 0;
      const rhs = -B;
      chain.push((A === 1 ? '' : A === -1 ? '−' : fmt(A)) + v + ' ' + meta.sym + ' ' + fmt(rhs));
      let sense = meta.sym;
      if (A < 0) {
        sense = INEQ_OPS[op].inv;
        chain.push('Divido per ' + fmt(A) + ' (negativo → inverto il senso): ' + v + ' ' + sense + ' ' + fmt(rhs / A));
      } else if (A !== 1) {
        chain.push('Divido per ' + fmt(A) + ': ' + v + ' ' + sense + ' ' + fmt(rhs / A));
      }
      const k = rhs / A;
      roots = [k];
      ranges = rngFromLinear(sense, k);
      interval = rngFmt(ranges, v);
      answer = v + ' ' + sense + ' ' + fmt(k) + '  →  ' + interval;
    } else if (degree === 2) {
      const A = c[2], B = c[1] || 0, C0 = c[0] || 0;
      const delta = B * B - 4 * A * C0;
      chain.push('Coefficienti del trinomio: a = ' + fmt(A) + ', b = ' + fmt(B) + ', c = ' + fmt(C0));
      chain.push('Discriminante Δ = ' + fmt(delta));
      chain.push(A > 0 ? 'La parabola è rivolta verso l’alto (a > 0).' : 'La parabola è rivolta verso il basso (a < 0).');
      if (delta < -1e-12) {
        roots = [];
      } else if (Math.abs(delta) < 1e-12) {
        roots = [-B / (2 * A)];
        chain.push('Δ = 0: radice doppia ' + v + ' = ' + fmt(roots[0]));
      } else {
        const sq = Math.sqrt(delta);
        let x1 = (-B - sq) / (2 * A), x2 = (-B + sq) / (2 * A);
        if (x1 > x2) { const t = x1; x1 = x2; x2 = t; }
        roots = [x1, x2];
        chain.push('Radici: ' + v + '₁ = ' + fmt(x1) + ' , ' + v + '₂ = ' + fmt(x2));
      }
      ranges = rngFromQuadratic(A, roots, meta.sym, meta.closed);
      interval = rngFmt(ranges, v);
      answer = interval === '∅' ? 'Nessuna soluzione.' : (interval === 'ℝ' ? 'Vera per ogni numero reale.' : interval);
      chain.push('Studio del segno → soluzione: ' + interval);
    } else {
      throw new Error('highdegree');
    }

    return {
      kind: 'ineq', v, answer, chain, interval, roots, degree, ranges,
      op: meta.sym, coeffs: c,
      simpleL: polyStr(cl, v), simpleR: polyStr(cr, v)
    };
  }

  function splitIneqSystem(src) {
    let parts = src.split(/\n+/).map(t => t.trim()).filter(Boolean);
    if (parts.length < 2) parts = src.split(/;+/).map(t => t.trim()).filter(Boolean);
    if (parts.length < 2) {
      const m = src.match(/^(.+?[<>≤≥].+?)\s+(?:e|and|&)\s+(.+?[<>≤≥].+)$/i);
      if (m) parts = [m[1].trim(), m[2].trim()];
    }
    parts = parts.filter(p => /[<>≤≥]|>=|<=/.test(p));
    return parts.length >= 2 ? parts : null;
  }

  function solveIneqSystem(src) {
    const parts = splitIneqSystem(src);
    if (!parts) throw new Error('ineqsys');
    const chain = [];
    chain.push('Sistema di ' + parts.length + ' disequazioni:');
    parts.forEach((p, i) => chain.push('(' + (i + 1) + ')  ' + p));
    let ranges = rngAll();
    let v = null;
    const subs = [];
    for (let i = 0; i < parts.length; i++) {
      const r = solveInequality(parts[i]);
      if (v && r.v !== v) throw new Error('twovars');
      v = r.v;
      chain.push('— Disequazione (' + (i + 1) + ') → ' + r.interval);
      r.chain.forEach((line, j) => { if (j > 0) chain.push('   ' + line); });
      ranges = rngIntersect(ranges, r.ranges || rngEmpty());
      subs.push(r);
    }
    const interval = rngFmt(ranges, v);
    let answer;
    if (!ranges.length) answer = '[impossibile]';
    else if (interval === 'ℝ') answer = '[∀' + v + ' ∈ ℝ]';
    else answer = rngFmtBook(ranges, v);
    chain.push('Intersezione di tutte le condizioni → ' + answer);
    return {
      kind: 'ineqsys', v, answer, chain, interval, ranges, parts: subs, degree: Math.max(...subs.map(x => x.degree || 1))
    };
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


  /* ---------- Sistemi lineari 2x2 ---------- */
  function lin2(n, names) {
    switch (n.t) {
      case 'num': return { a: 0, b: 0, c: n.v };
      case 'var': {
        const v = n.n;
        if (!names.includes(v)) {
          if (names.length >= 2) throw new Error('twovars');
          names.push(v);
        }
        if (v === names[0]) return { a: 1, b: 0, c: 0 };
        return { a: 0, b: 1, c: 0 };
      }
      case 'par': return lin2(n.e, names);
      case 'neg': { const x = lin2(n.e, names); return { a: -x.a, b: -x.b, c: -x.c }; }
      case 'fn': throw new Error('nonlinear');
      case 'bin': {
        const L = lin2(n.l, names), R = lin2(n.r, names);
        if (n.op === '+') return { a: L.a + R.a, b: L.b + R.b, c: L.c + R.c };
        if (n.op === '-') return { a: L.a - R.a, b: L.b - R.b, c: L.c - R.c };
        if (n.op === '*') {
          if (L.a === 0 && L.b === 0) return { a: L.c * R.a, b: L.c * R.b, c: L.c * R.c };
          if (R.a === 0 && R.b === 0) return { a: R.c * L.a, b: R.c * L.b, c: R.c * L.c };
          throw new Error('nonlinear');
        }
        if (n.op === '/') {
          if (R.a || R.b || R.c === 0) throw new Error('nonlinear');
          return { a: L.a / R.c, b: L.b / R.c, c: L.c / R.c };
        }
        if (n.op === '^') throw new Error('nonlinear');
      }
    }
    throw new Error('syntax');
  }
  function eqLine(a, b, c, x, y) {
    let s = '';
    if (a) s += (a === 1 ? '' : a === -1 ? '−' : fmt(a)) + x;
    if (b) {
      const abs = Math.abs(b);
      s += (s ? (b < 0 ? ' − ' : ' + ') : (b < 0 ? '−' : '')) + (abs === 1 ? '' : fmt(abs)) + y;
    }
    if (!s) s = '0';
    return s + ' = ' + fmt(c);
  }
  function splitSystem(src) {
    let parts = src.split(/\n+/).map(t => t.trim()).filter(Boolean);
    if (parts.length < 2) parts = src.split(/;+/).map(t => t.trim()).filter(Boolean);
    if (parts.length < 2) {
      const m = src.match(/^(.+?=.+?)\s+(?:e|and|&)\s+(.+?=.+)$/i);
      if (m) parts = [m[1].trim(), m[2].trim()];
    }
    if (parts.length < 2) return null;
    // ogni parte deve contenere =
    parts = parts.filter(p => p.includes('='));
    if (parts.length < 2) return null;
    return parts.slice(0, 2);
  }
  function solveSystem(src) {
    const parts = splitSystem(src);
    if (!parts) throw new Error('system');
    const names = [];
    const rows = [];
    for (const eq of parts) {
      const sides = eq.split('=');
      if (sides.length !== 2) throw new Error('eq');
      const L = parse(tokenize(sides[0].trim(), true));
      const R = parse(tokenize(sides[1].trim(), true));
      const left = lin2(L, names);
      const right = lin2(R, names);
      const a = left.a - right.a, b = left.b - right.b, c = right.c - left.c;
      rows.push({ a, b, c });
    }
    if (names.length < 2) throw new Error('system');
    const [x, y] = names;
    const [r1, r2] = rows;
    const chain = [];
    chain.push('Sistema:');
    chain.push('(1)  ' + eqLine(r1.a, r1.b, r1.c, x, y));
    chain.push('(2)  ' + eqLine(r2.a, r2.b, r2.c, x, y));
    const D = r1.a * r2.b - r2.a * r1.b;
    const Dx = r1.c * r2.b - r2.c * r1.b;
    const Dy = r1.a * r2.c - r2.a * r1.c;
    chain.push('Metodo di Cramer (riduzione):');
    chain.push('D = a₁b₂ − a₂b₁ = (' + fmt(r1.a) + ')·(' + fmt(r2.b) + ') − (' + fmt(r2.a) + ')·(' + fmt(r1.b) + ') = ' + fmt(D));
    let answer = '', values = {};
    if (Math.abs(D) < 1e-12) {
      if (Math.abs(Dx) < 1e-12 && Math.abs(Dy) < 1e-12) {
        answer = 'Infinite soluzioni: sistema indeterminato.';
        chain.push('D = 0 e Dx = Dy = 0 → le equazioni rappresentano la stessa retta.');
      } else {
        answer = 'Nessuna soluzione: sistema impossibile.';
        chain.push('D = 0 ma Dx o Dy ≠ 0 → rette parallele distinte.');
      }
    } else {
      const xv = Dx / D, yv = Dy / D;
      values = { [x]: xv, [y]: yv };
      chain.push('Dx = c₁b₂ − c₂b₁ = ' + fmt(Dx));
      chain.push('Dy = a₁c₂ − a₂c₁ = ' + fmt(Dy));
      chain.push(x + ' = Dx ÷ D = ' + fmt(xv));
      chain.push(y + ' = Dy ÷ D = ' + fmt(yv));
      const v1 = r1.a * xv + r1.b * yv, v2 = r2.a * xv + r2.b * yv;
      chain.push('Verifica (1): ' + fmt(v1) + ' ≈ ' + fmt(r1.c));
      chain.push('Verifica (2): ' + fmt(v2) + ' ≈ ' + fmt(r2.c));
      answer = x + ' = ' + fmt(xv) + '  ;  ' + y + ' = ' + fmt(yv);
    }
    return { kind: 'sys', vars: names, values, answer, chain, rows, D };
  }

  /* ---------- Entrata unica ---------- */
  function cleanText(raw) {
    return String(raw || '').replace(/ /g, ' ').trim();
  }
  function looksLikeMath(s) { return /^[\d\s+\-*/().^,×÷:xX−–²³π√\[\]{}]+$/.test(s) && /\d/.test(s); }
  function analyze(raw) {
    // 12.976 all'italiana = dodicimilanovecentosettantasei (punto delle migliaia); 0.125 resta un decimale
    const text = cleanText(raw).replace(/(?<![\d.,])[1-9]\d{0,2}(?:\.\d{3})+(?![\d,])/g, m => m.replace(/\./g, ''));
    if (!text) return { error: 'empty' };
    try {
      const norm = text.replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/');
      // 0) sistema di disequazioni
      if ((norm.match(/[<>≤≥]|>=|<=/g) || []).length >= 2 && /[a-z]/i.test(norm.replace(/sqrt|pi/gi, ''))) {
        const isrc = norm.replace(/^[^\dA-Za-z(+\-−]*/, '').replace(/[?]+$/, '');
        if (typeof splitIneqSystem === 'function' && splitIneqSystem(isrc)) {
          return Object.assign({ type: 'ineqsys', text }, solveIneqSystem(isrc));
        }
      }
      // 1) sistema lineare 2x2 (due equazioni)
      if ((norm.match(/=/g) || []).length >= 2 && /[a-z]/i.test(norm.replace(/sqrt|pi/gi, ''))) {
        const sysSrc = norm.replace(/^[^\dA-Za-z(+\-−]*/, '').replace(/[?]+$/, '');
        if (splitSystem(sysSrc)) {
          return Object.assign({ type: 'sys', text }, solveSystem(sysSrc));
        }
      }
      // 2) disequazione singola
      const ineqMatch = /[<>≤≥]|>=|<=/.test(norm);
      if (ineqMatch && /[a-z]/i.test(norm.replace(/sqrt|pi/gi, ''))) {
        const ineqSrc = norm.replace(/^[^\dA-Za-z(+\-−]*/, '').replace(/[?]+$/, '');
        return Object.assign({ type: 'ineq', text }, solveInequality(ineqSrc));
      }
      // 2) equazione
      if (text.includes('=') && /[a-wyz]|[x](?![\d\s]*[×*])/i.test(text.replace(/\bx\b(?=\s*\d)/gi, '*'))) {
        const eq = norm.replace(/^[^\dA-Za-z(+\-−]*/, '').replace(/[?]+$/, '');
        const hasVar = /[a-z]/i.test(eq.replace(/sqrt|pi/gi, ''));
        if (hasVar) return Object.assign({ type: 'eq', text }, solveEquation(eq));
      }
      // 3) geometria
      const g = analyzeGeometry(text);
      if (g) { const b = buildGeometry(g); if (b.error) return { type: 'geo', ...b, text }; return Object.assign({ type: 'geo', text }, b); }
      // 4) espressione
      let e = text.toLowerCase().replace(/(quanto\s+fa|calcola|risultato|risolvi|svolgi|espressione|operazione)[:\s]*/g, '').replace(/=\s*\??\s*$/, '').trim();
      e = e.replace(/\?/g, ' ').trim();
      e = e.replace(/(?<=[\d)\]}²³π])\s*[x×✕·∙*]\s*(?=[\d(\[{π√])/g, ' * ').replace(/[×✕·∙]/g, '*').replace(/÷/g, '/').replace(/(?<=[\d)\]}\s]):(?=[\s\d(\[{])/g, '/').replace(/[−–]/g, '-');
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
      if (m === 'highdegree') return { error: 'highdegree', text };
      if (m === 'system') return { error: 'syntax', text, detail: m };
      if (m === 'ineq') return { error: 'syntax', text, detail: m };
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

  const api = { analyze, solveExpression, solveEquation, solveInequality, solveIneqSystem, solveSystem, fmt, toFrac, fmtSet, parse, tokenize, SHAPES, stepGuide, PI, unitOf };
  root.AMEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
