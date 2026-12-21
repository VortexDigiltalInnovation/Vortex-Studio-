/* Vortex Study — AlgorMath engine (parser, passi, equazioni lineari, geometria). Estratto da math-lab.js. Espone window.AMEngine */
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
  function looksLikeMath(s) { return /^[\d\s+\-*/().^,×÷:xX−–²³π√\[\]{}]+$/.test(s) && /\d/.test(s); }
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
