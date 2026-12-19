/* Vortex Study — logica di analisi e creazione delle lezioni dello Scanner (rilevamento materia/livello, esercizi,
   quiz locale, fusione e controllo qualità, lettura/salvataggio lezioni, pre-elaborazione immagini).
   Estratta da scanner.js nella 1.0.50: funzioni che non toccano lo stato condiviso della schermata.
   Va caricato DOPO scanner-data.js ed esc.js e PRIMA di scanner.js. */
(function () {
  if (!window.VSScanData || !window.VSEsc) throw new Error('Scanner: mancano scanner-data.js o esc.js');
  const { SUBJECTS, ANECDOTES, TOPIC_CURIOSITIES, STOPWORDS } = window.VSScanData;
  const esc = window.VSEsc;

  const LESSONS_KEY = 'algormind_lessons_v1';

  const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

  const $ = id => document.getElementById(id);

  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

  async function sourceImage(im) {
    const img = await loadImage(im.url);
    const rot = im.rot || 0;
    if (!rot && !im.crop) return img;
    const W0 = rot % 180 ? img.height : img.width, H0 = rot % 180 ? img.width : img.height;
    const r = im.crop || { x: 0, y: 0, w: 1, h: 1 };
    const c = document.createElement('canvas'); c.width = Math.round(W0 * r.w); c.height = Math.round(H0 * r.h);
    const ctx = c.getContext('2d'); ctx.translate(-r.x * W0, -r.y * H0); ctx.translate(W0 / 2, H0 / 2); ctx.rotate(rot * Math.PI / 180);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    return c;
  }

  function loadImage(url) {
    return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = url; });
  }

  async function preprocess(src, maxSide = 2000, enhance = true) {
    const img = typeof src === 'string' ? await loadImage(src) : src;
    const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
    const w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    if (enhance) {
      const d = ctx.getImageData(0, 0, w, h); const p = d.data;
      let min = 255, max = 0;
      for (let i = 0; i < p.length; i += 4) {
        const g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        p[i] = g; if (g < min) min = g; if (g > max) max = g;
      }
      const range = Math.max(1, max - min);
      for (let i = 0; i < p.length; i += 4) {
        let v = ((p[i] - min) / range) * 255;
        v = v < 128 ? v * 0.85 : Math.min(255, v * 1.08);
        p[i] = p[i + 1] = p[i + 2] = v;
      }
      ctx.putImageData(d, 0, 0);
    }
    return c;
  }

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = TESSERACT_CDN; s.integrity = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F'; s.crossOrigin = 'anonymous'; s.onload = res;
      s.onerror = () => rej(new Error('Impossibile caricare il motore OCR (serve connessione la prima volta)'));
      document.head.appendChild(s);
    });
  }

  function trimLine(t) {
    const tk = t.split(/\s+/);
    const hasNum = /\d/.test(t);
    const junkTok = (w, edge) => (/^[-–—=~_•·.,;:'"“”«»|\\/<>*^`]+$/.test(w) && !(hasNum && /^[=?]$/.test(w))) || (edge && /^[a-zà-ú]$/i.test(w) && !/^[aeèio]$/i.test(w)) || /^[^a-zà-ú0-9]*[a-zà-ú]{1,2}[^a-zà-ú0-9.,;:!?)]+$/i.test(w);
    while (tk.length > 1 && junkTok(tk[0], true) && !/^\d/.test(tk[1] || '') || (tk.length > 1 && /^[a-zà-úè]$/i.test(tk[0]) && /^[A-ZÀ-Ú]/.test(tk[1]) && !/^[aeèoi]$/i.test(tk[0]))) tk.shift();
    while (tk.length > 1 && junkTok(tk[tk.length - 1], false)) tk.pop();
    return tk.join(' ');
  }

  function pageWords(data) {
    const W = data.width; if (!W || !(data.lines || []).length) return data;
    let segs = [];
    for (const ln of data.lines) {
      const ws = (ln.words || []).filter(w => w.bbox && w.text.trim());
      if (!ws.length) continue;
      const hs = ws.map(w => w.bbox.y1 - w.bbox.y0).sort((a, b) => a - b), h = hs[hs.length >> 1];
      let cur = [ws[0]];
      const push = () => {
        const ok = cur.filter(w => w.confidence > 30); if (!ok.length) return;
        segs.push({ words: ok, x0: cur[0].bbox.x0, x1: cur[cur.length - 1].bbox.x1, y0: Math.min(...ok.map(w => w.bbox.y0)), y1: Math.max(...ok.map(w => w.bbox.y1)), h,
          text: ok.map(w => w.text).join(' '), confidence: ok.reduce((t, w) => t + w.confidence, 0) / ok.length });
      };
      for (let i = 1; i < ws.length; i++) {
        if (ws[i].bbox.x0 - cur[cur.length - 1].bbox.x1 > h * 1.5) { push(); cur = []; }
        cur.push(ws[i]);
      }
      push();
    }
    // pagina accanto: se più righe corte toccano un bordo, si toglie tutta quella striscia
    const narrow = s => s.x1 - s.x0 < W * 0.22;
    const L = segs.filter(s => s.x0 < W * 0.035 && narrow(s)).map(s => s.x1).sort((a, b) => a - b);
    const R = segs.filter(s => s.x1 > W * 0.965 && narrow(s)).map(s => s.x0).sort((a, b) => a - b);
    const lim = L.length > 3 ? L[Math.floor(L.length * 0.75)] : 0, rim = R.length > 3 ? R[Math.floor(R.length * 0.25)] : W;
    segs = segs.filter(s => s.confidence > 45 && !(lim && s.x1 <= lim + s.h) && !(rim < W && s.x0 >= rim - s.h) && !((s.x0 < W * 0.025 || s.x1 > W * 0.975) && narrow(s)));
    // taglio ricorsivo: prima le colonne (spazio verticale vuoto), poi i blocchi dall'alto in basso
    function gap(list, a, b, min) {
      const s = [...list].sort((p, q) => p[a] - q[a]); let end = s[0][b], best = null;
      for (const p of s) { if (p[a] - end > min && (!best || p[a] - end > best.size)) best = { size: p[a] - end, at: p[a] }; end = Math.max(end, p[b]); }
      return best;
    }
    function cut(list) {
      if (list.length < 2) return list;
      const h = list.reduce((t, p) => t + p.h, 0) / list.length;
      const v = gap(list, 'x0', 'x1', h * 0.8);
      if (v && list.filter(p => p.x0 < v.at).length > 2 && list.filter(p => p.x0 >= v.at).length > 2) return cut(list.filter(p => p.x0 < v.at)).concat(cut(list.filter(p => p.x0 >= v.at)));
      const o = gap(list, 'y0', 'y1', h * 0.6);
      if (o) return cut(list.filter(p => p.y0 < o.at)).concat(cut(list.filter(p => p.y0 >= o.at)));
      // stessa riga (anche se inclinata) = sovrapposizione verticale: si legge da sinistra a destra
      const rows = [];
      for (const p of [...list].sort((p, q) => p.y0 - q.y0)) {
        const r = rows.find(r => { const l = r[r.length - 1]; return Math.min(l.y1, p.y1) - Math.max(l.y0, p.y0) > p.h * 0.4 && (p.x0 >= l.x1 - p.h || p.x1 <= l.x0 + p.h); });
        if (r) { r.push(p); r.sort((a, b) => a.x0 - b.x0); } else rows.push([p]);
      }
      return rows.map(r => r.length < 2 ? r[0] : { words: r.flatMap(p => p.words), text: r.map(p => p.text).join(' '), confidence: r.reduce((t, p) => t + p.confidence, 0) / r.length, h: r[0].h });
    }
    if (segs.length) Object.defineProperty(data, 'lines', { value: cut(segs), configurable: true });
    return data;
  }

  function scanClassify(e) {
    try {
      if (window.AlgorAI && window.AlgorAI.classifyError) return window.AlgorAI.classifyError(e, window.AlgorAI.provider && window.AlgorAI.provider());
    } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
    const m = String((e && e.message) || e || '');
    if (/timeout|abort/i.test(m)) return { text: 'L’AI non ha risposto in tempo.' };
    if (/failed to fetch|network/i.test(m)) return { text: 'Nessuna connessione o server non raggiungibile.' };
    return { text: m.slice(0, 140) || 'Errore AI' };
  }

  async function timedFetch(url, init, ms) {
    ms = ms || ((window.AlgorAI && window.AlgorAI.DEFAULT_TIMEOUT_MS) || 45000);
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), ms);
    try {
      const res = await fetch(url, Object.assign({}, init || {}, { signal: ac.signal }));
      return res;
    } catch (e) {
      if (e && (e.name === 'AbortError' || /abort/i.test(String(e.message || '')))) {
        const err = new Error('timeout'); err.code = 'timeout'; throw err;
      }
      throw e;
    } finally { clearTimeout(tm); }
  }

  function cleanOcr(t) {
    return t
      .replace(/\r/g, '')
      .replace(/(\w)-\n(\w)/g, '$1$2')          // parole spezzate a fine riga
      .replace(/[ \t]+/g, ' ')
      .replace(/(^|\n)1[\]|l!]\s/g, '$1Il ')
      .replace(/(^|\n|[.!?]\s)ll\b/g, '$1Il').replace(/\bll\b/g, 'il')
      .replace(/(^|\n)1 (?=[a-zà-ú]{3,})/g, '$1I ')
      .replace(/[|¦]{1,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .split('\n').map(l => l.trim()).join('\n')
      .trim();
  }

  async function aiCorrect(text, apiKey) {
    const prompt = `Questo testo è stato letto da una foto di un libro scolastico con un OCR e contiene errori di riconoscimento (lettere scambiate, parole spezzate, simboli spuri). Correggi SOLO gli errori di lettura: non riassumere, non aggiungere frasi, non cambiare l'ordine, mantieni a capo, elenchi, numeri degli esercizi e formule. Restituisci solo il testo corretto.\n\nTESTO OCR:\n${text.slice(0, 30000)}`;
    let res;
    try {
      res = await timedFetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0 } })
      }, 45000);
    } catch (e) { throw new Error(scanClassify(e).text); }
    if (!res.ok) throw new Error('AI non disponibile');
    const data = await res.json();
    let out = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim().replace(/^```\w*\s*/, '').replace(/```\s*$/, '').replace(/^(ecco|testo corretto)[^\n]*:\s*\n/i, '');
    // Sicurezza: se l'AI ha "inventato" o tagliato troppo, teniamo il testo originale
    const wa = new Set(text.toLowerCase().match(/[a-zà-ú]{4,}/g) || []), wb = out.toLowerCase().match(/[a-zà-ú]{4,}/g) || [];
    const overlap = wb.filter(w => wa.has(w)).length / Math.max(1, wb.length);
    const ratio = out.length / Math.max(1, Math.min(text.length, 30000));
    if (!out || ratio < 0.75 || ratio > 1.3 || overlap < 0.6) throw new Error('Correzione non affidabile');
    return text.length > 30000 ? out + text.slice(30000) : out;
  }

  function detectSubject(text) {
    const t = ' ' + text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ') + ' ';
    const words = Math.max(1, t.split(' ').length);
    const scores = {};
    for (const [key, s] of Object.entries(SUBJECTS)) {
      let sc = 0;
      for (const k of s.kw) {
        const needle = k.startsWith(' ') || k.endsWith(' ') ? k : k;
        let idx = 0, c = 0;
        while ((idx = t.indexOf(needle, idx)) !== -1 && c < 6) {
          // per parole chiave brevi verifica l'inizio di parola
          const prev = t[idx - 1];
          if (needle.startsWith(' ') || !prev || /[\s'(«"]/.test(prev)) c++;
          idx += needle.length;
        }
        sc += Math.min(c, 4) * (k.length > 7 ? 1.4 : 1);
      }
      scores[key] = sc;
    }
    // Indizi strutturali
    const years = (t.match(/\b(1[0-9]{3}|[2-9][0-9]{2})\b/g) || []).length + (t.match(/\b(a\.\s?c\.|d\.\s?c\.|sec\.|secolo)\b/g) || []).length * 2;
    scores.storia += Math.min(years, 10) * 0.8;
    const mathSym = (text.match(/[=+×÷√²³∠π%]|\d\s*[x·:\/]\s*\d|\b\d+\s*\/\s*\d+\b/g) || []).length;
    scores.matematica += Math.min(mathSym, 20) * 0.7;
    const units = (t.match(/\b\d+\s?(m\/s|km\/h|n|j|kg|°c|w|v|pa)\b/g) || []).length;
    scores.fisica += units * 1.5;
    const chemF = (text.match(/\b(H2O|CO2|O2|NaCl|H₂O|CO₂|O₂|[A-Z][a-z]?\d)\b/g) || []).length;
    scores.chimica += chemF * 0.8;
    const enWords = (t.match(/ (the|and|is|are|you|of|to|it|this|that|what|my|your) /g) || []).length;
    if (enWords / words > 0.06) scores.inglese += 12;
    const latin = (t.match(/ (est|sunt|et|non|ad|in|cum|puella|puellae|rosa|rosae|agricola|dominus|domini) /g) || []).length;
    if (/declinazion|nominativo|ablativo/.test(t)) scores.latino += 3;
    scores.latino += latin > 6 && enWords < 3 ? 2 : 0;
    // Se versi brevi e a capo frequenti → poesia
    const lines = text.split('\n').filter(l => l.trim());
    const shortLines = lines.filter(l => l.length > 8 && l.length < 55 && !/[.:;]$/.test(l.trim())).length;
    if (lines.length > 6 && shortLines / lines.length > 0.6) scores.letteratura += 4;

    // Hard boost: scheda "regione italiana" (primaria) → geografia
    const geoRegion = /(superficie|abitanti|densit|capoluogo)/.test(t) &&
      /(regione|territorio|confina|montagna|collina|pianura|clima)/.test(t);
    if (geoRegion) scores.geografia = (scores.geografia || 0) + 14;
    if (/(friuli|venezia giulia|lombardia|piemonte|liguria|toscana|lazio|campania|sicilia|sardegna|puglia|veneto)/.test(t) &&
        /(regione|capoluogo|territorio|clima)/.test(t)) {
      scores.geografia = (scores.geografia || 0) + 10;
    }
    // Penalizza matematica su testi narrativi di geografia/storia senza operatori
    if ((scores.geografia || 0) > 8 || (scores.storia || 0) > 8) {
      if (!/[=+×÷]|calcola|risolvi|equazione/.test(text)) {
        scores.matematica = Math.min(scores.matematica || 0, 2);
      }
    }

    const ranking = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const total = ranking.reduce((s, r) => s + r[1], 0) || 1;
    const [bestKey, bestScore] = ranking[0];
    const second = ranking[1]?.[1] || 0;
    let conf = bestScore === 0 ? 0 : Math.min(0.98, (bestScore / total) * 0.6 + ((bestScore - second) / (bestScore + 1)) * 0.5);
    return {
      key: bestScore === 0 ? 'scienze' : bestKey,
      confidence: conf,
      ranking: ranking.filter(r => r[1] > 0).slice(0, 3).map(([k, v]) => ({ key: k, pct: Math.round((v / total) * 100) }))
    };
  }

  function detectLevel(text, subjectKey) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ') + ' ';
    const words = Math.max(1, t.split(/\s+/).length);
    const avgWord = t.split(/\s+/).filter(Boolean).reduce((s, w) => s + w.length, 0) / Math.max(1, t.split(/\s+/).filter(Boolean).length);
    const sentences = String(text || '').split(/[.!?]+/).filter(s => s.trim().length > 15);
    const avgSent = sentences.length ? sentences.reduce((s, x) => s + x.trim().split(/\s+/).length, 0) / sentences.length : 10;

    let score = { primaria: 0, media: 0, superiori: 0 };

    // --- Indizi lessicali primaria ---
    const primKw = ['bambini', 'bambino', 'maestra', 'maestro', 'compito', 'scheda', 'colorare', 'disegna', 'completa', 'incolla', 'ritaglia',
      'la mia famiglia', 'i miei nonni', 'la mia scuola', 'il mio corpo', 'i cinque sensi', 'le stagioni', 'il calendario',
      'tabellina', 'tabelline', 'unità e decine', 'le lettere', "l'alfabeto", 'stampatello', 'corsivo', 'sillaba', 'sillabe',
      'prima elementare', 'seconda elementare', 'terza elementare', 'quarta elementare', 'quinta elementare',
      'classe prima', 'classe seconda', 'classe terza', 'classe quarta', 'classe quinta',
      // pagine tipiche 4-5 primaria (regioni, schede didattiche)
      'comprendo e imparo', 'strategie di studio', 'imparo con la carta', 'le regioni',
      'capoluogo', 'superficie', 'densità', 'ab/km', 'abitanti',
      'liguria', 'piemonte', 'lombardia', 'veneto', 'toscana', 'lazio', 'campania', 'puglia', 'sicilia', 'sardegna',
      'riviera di', 'cinque terre', 'terrazzamenti', 'genova', 'firenze', 'napoli'];
    primKw.forEach(k => { if (t.includes(k)) score.primaria += k.length > 12 ? 3.5 : 2.2; });
    // Schema classico "pagina regione" primaria 4-5
    if (/capoluogo/.test(t) && /(superficie|abitanti|densit)/.test(t)) score.primaria += 6;
    if (/le regioni|regione italiana|regioni d.italia/.test(t)) score.primaria += 4;
    if (/comprendo e imparo|strategie di studio|imparo con la carta/.test(t)) score.primaria += 5;

    // --- Indizi media ---
    const mediaKw = ['scuola media', 'prima media', 'seconda media', 'terza media', 'classe prima media',
      'teorema di pitagora', 'frazioni equivalenti', 'numeri relativi', 'equazioni di primo',
      'apparato digerente', 'apparato respiratorio', 'catena alimentare', 'ecosistema',
      'rivoluzione francese', 'risorgimento', 'impero romano', 'medioevo', 'feudalesimo',
      'unione europea', 'costituzione italiana', 'carta topografica', 'scala 1:'];
    mediaKw.forEach(k => { if (t.includes(k)) score.media += k.length > 14 ? 3 : 2; });
    // "regioni italiane" da solo è più tipico della primaria 4-5; in media pesa meno se manca lessico da manuale superiore
    if (/regioni italiane/.test(t) && !/unione europea|carta topografica|globalizzazione/.test(t)) score.primaria += 3;
    else if (/regioni italiane/.test(t)) score.media += 2;

    // --- Indizi superiori ---
    const supKw = ['liceo', 'istituto tecnico', 'biennio', 'triennio', 'maturità',
      'derivata', 'integrale', 'limite', 'funzione esponenziale', 'logaritmo', 'trigonometria',
      'discriminante', 'parabola', 'coefficiente angolare', 'sistema lineare',
      'struttura atomica', 'tavola periodica', 'legame covalente', 'stechiometria',
      'campo elettrico', 'principio di newton', 'energia cinetica',
      'illuminismo', 'romanticismo', 'verismo', 'decadentismo', 'pirandello', 'svevo',
      'prima guerra mondiale', 'seconda guerra mondiale', 'guerra fredda', 'totalitarismo'];
    supKw.forEach(k => { if (t.includes(k)) score.superiori += k.length > 14 ? 3 : 2; });

    // Complessità linguistica
    if (avgWord < 5.2 && avgSent < 12) score.primaria += 4;
    else if (avgWord < 6.0 && avgSent < 16) score.media += 3;
    else if (avgWord >= 6.2 || avgSent >= 18) score.superiori += 4;

    // Simboli matematici avanzati
    if (/[∫∑√π≤≥≠±]|dx\b|lim\s|sen\s|cos\s|tan\s|log\s/i.test(text)) score.superiori += 5;
    if (/\b\d+\s*\/\s*\d+\b|×|÷|frazione/.test(t) && score.superiori < 3) score.media += 2;

    // Date storiche dense → media/superiori
    const years = (t.match(/\b(1[0-9]{3}|[2-9][0-9]{2})\b/g) || []).length;
    if (years >= 4) score.superiori += 2;
    else if (years >= 2) score.media += 2;

    // Vocabolario scientifico denso
    const sciHard = (t.match(/\b(mitocondri|cloroplast|fotosintesi|meiosi|mitosi|cromosom|allele|enzima|proteina|dna|rna)\b/g) || []).length;
    if (sciHard >= 3) score.superiori += 3;
    else if (sciHard >= 1) score.media += 2;

    // Boost da curriculum se disponibile
    if (window.VSCurriculum && subjectKey) {
      try {
        const matches = VSCurriculum.findBestTopics(subjectKey, text, 6);
        matches.forEach(m => {
          if (m.level === 'primaria') score.primaria += 2 + Math.min(3, m.score / 3);
          else if (m.level === 'media') score.media += 2 + Math.min(3, m.score / 3);
          else if (m.level === 'superiori') score.superiori += 2 + Math.min(3, m.score / 3);
        });
      } catch(e){window.VSLog&&VSLog.warn('scanner',e)}
    }

    const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
    const [best, bestSc] = ranked[0];
    const secondSc = ranked[1][1];
    const conf = bestSc === 0 ? 0 : Math.min(0.95, (bestSc / (bestSc + secondSc + 1)) * 0.7 + Math.min(bestSc, 12) / 20);

    // Classe approssimativa per primaria
    let yearHint = null;
    if (best === 'primaria') {
      if (/quinta|classe 5|classe quinta|4-5|numeri decimali|percentuali|perimetro e area|capoluogo|le regioni|liguria|lombardia|regioni d/.test(t)) yearHint = '4-5';
      else if (/terza elementare|classe 3|classe terza|tabellina|moltiplicazione e divisione/.test(t)) yearHint = '3';
      else if (/prima elementare|seconda elementare|classe 1|classe 2|classi 1-2|alfabeto|unità e decine/.test(t)) yearHint = '1-2';
      else yearHint = avgWord < 4.8 ? '1-2' : (/capoluogo|superficie|regione/.test(t) ? '4-5' : '3');
    } else if (best === 'media') {
      if (/terza media|classe 3 media|numeri relativi|equazioni di primo|novecento|prima guerra/.test(t)) yearHint = '3';
      else if (/seconda media|classe 2 media|pitagora|percentuali|aree delle figure/.test(t)) yearHint = '2';
      else yearHint = '1';
    } else if (best === 'superiori') {
      if (/derivata|integrale|limite|triennio|maturità/.test(t)) yearHint = '3-5';
      else yearHint = '1-2';
    }

    const labels = {
      primaria: { '1-2': 'Primaria · classi 1-2', '3': 'Primaria · classe 3', '4-5': 'Primaria · classi 4-5' },
      media: { '1': 'Media · prima', '2': 'Media · seconda', '3': 'Media · terza' },
      superiori: { '1-2': 'Superiori · biennio', '3-5': 'Superiori · triennio' }
    };
    const label = (labels[best] && labels[best][yearHint]) || (best === 'primaria' ? 'Scuola primaria' : best === 'media' ? 'Scuola media' : 'Scuola superiore');

    return {
      level: best,
      year: yearHint,
      label,
      confidence: conf,
      scores: score,
      ranking: ranked.map(([k, v]) => ({ key: k, score: v }))
    };
  }

  function guessTopic(text) {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    // Un titolo: riga breve, senza punto finale, spesso maiuscola, nelle prime righe
    const candidates = lines.slice(0, 8).filter(l => l.length >= 4 && l.length <= 70 && !/[.;,]$/.test(l) && /[a-zA-Zà-ú]{3}/.test(l) && !/^(esercizi|pagina|pag\.|unità|capitolo \d+$)/i.test(l));
    const upper = candidates.find(l => l === l.toUpperCase() && /[A-Z]/.test(l));
    let topic = upper || candidates[0] || '';
    if (topic) {
      topic = topic.replace(/^[\d.\s)·-]+/, '').replace(/^(capitolo|unità|lezione)\s*\d*\s*[:.-]?\s*/i, '');
      if (topic === topic.toUpperCase()) topic = cap(topic.toLowerCase());
    }
    if (!topic || topic.length < 4) {
      const kws = extractKeywords(text, 3).map(k => k.word);
      topic = kws.length ? cap(kws.join(', ')) : 'Lezione dal libro';
    }
    return topic.slice(0, 80);
  }

  function detectGrammarExercise(text) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[’`]/g, "'") + ' ';
    let gram = 0, log = 0;
    const gramP = [
      'analisi grammaticale', 'analizza grammaticalmente', 'fai l\'analisi grammaticale',
      'fai analisi grammaticale', 'esegui l\'analisi grammaticale', 'completa l\'analisi grammaticale',
      'analisi morfologica', 'indica la categoria grammaticale', 'categoria grammaticale',
      'riconosci le parti del discorso', 'parti del discorso', 'classifica le parti del discorso',
      'sottolinea i nomi', 'sottolinea i verbi', 'sottolinea gli aggettivi', 'sottolinea gli articoli',
      'sottolinea le preposizioni', 'sottolinea gli avverbi', 'sottolinea le congiunzioni',
      'indica se è nome', 'nome o aggettivo', 'nome verbo aggettivo', 'nome, verbo o aggettivo',
      'coniuga i verbi', 'modo e tempo', 'persona e numero del verbo', 'riconosci il verbo',
      'distingui i nomi', 'individua gli articoli', 'individua gli aggettivi',
      'analisi delle seguenti parole', 'di ogni parola indica', 'natura grammaticale', 'funzione grammaticale'
    ];
    const logP = [
      'analisi logica', 'analizza logicamente', 'fai l\'analisi logica',
      'fai analisi logica', 'esegui l\'analisi logica', 'completa l\'analisi logica', 'segui l\'analisi logica',
      'individua il soggetto', 'trova il soggetto', 'soggetto e predicato', 'cerca il soggetto',
      'complemento oggetto', 'complementi indiretti', 'complemento di specificazione',
      'complemento di termine', 'complemento di luogo', 'complemento di mezzo', 'complemento di causa',
      'complemento di fine', 'complemento di tempo', 'complemento di modo', 'complemento di compagnia',
      'complemento di agente', 'complemento di origine', 'complemento di moto',
      'sottolinea il soggetto', 'sottolinea il predicato', 'predicato verbale', 'predicato nominale',
      'chi compie l\'azione', 'risponde alla domanda chi', 'risponde alla domanda che cosa',
      'analizza le seguenti frasi', 'fai l\'analisi delle frasi', 'analisi della frase'
    ];
    gramP.forEach(p => { if (t.includes(p)) gram += p.length > 22 ? 3 : 2; });
    logP.forEach(p => { if (t.includes(p)) log += p.length > 22 ? 3 : 2; });
    if (/analis[ie]\s+(grammaticale|morfologica)/.test(t)) gram += 3;
    if (/analis[ie]\s+logic/.test(t)) log += 3;
    if (/analizza\s+(le\s+)?(seguenti\s+)?frasi/.test(t)) { gram += 1; log += 1; }
    if (/sottolinea\s+con\s+due\s+colori/.test(t) && /soggetto|predicato/.test(t)) log += 2;
    if (/\bsoggetto\b/.test(t) && /\bpredicato\b/.test(t)) log += 2;
    if (/\bcomplemento\s+oggetto\b/.test(t)) log += 2;
    if (/\bparti\s+del\s+discorso\b/.test(t)) gram += 2;
    if (/\bnome\b.*\bverbo\b.*\baggettiv/.test(t) || /\bverbo\b.*\bnome\b.*\baggettiv/.test(t)) gram += 2;
    const numbered = (String(text || '').match(/^\s*\d+[.)]\s+.+$/gm) || []).length;
    if (numbered >= 2 && (gram > 0 || log > 0)) { gram += 1; log += 1; }
    if (gram === 0 && log === 0) return null;
    const mode = log >= gram ? 'log' : 'gram';
    const conf = Math.min(0.95, (Math.max(gram, log)) / 6);
    return {
      mode,
      label: mode === 'log' ? 'Analisi logica' : 'Analisi grammaticale',
      both: gram > 0 && log > 0,
      confidence: conf,
      scores: { gram, log }
    };
  }

  function detectMathExercise(text) {
    const raw = String(text || '');
    const t = ' ' + raw.toLowerCase().replace(/[’`']/g, "'") + ' ';
    let score = 0;
    const cues = [
      'calcola', 'calcolare', 'risolvi', 'risolvere', 'trova il valore', 'trova l\'area', 'trova il perimetro',
      'trova l\'ampiezza', 'quanto misura', 'quanto fa', 'svolgi', 'esegui i seguenti', 'esegui le seguenti',
      'completa la tabella', 'applica la formula', 'usa la formula', 'dimostra che', 'verifica che',
      'equazione', 'disequazione', 'espressione', 'semplifica', 'riduci ai minimi termini',
      'perimetro', 'area del', 'area di', 'volume', 'ipotenusa', 'cateto', 'raggio', 'diametro',
      'frazione', 'percentuale', 'media aritmetica', 'm.c.m', 'm.c.d', 'massimo comune', 'minimo comune'
    ];
    cues.forEach(p => { if (t.includes(p)) score += p.length > 18 ? 3 : 2; });
    // pattern operativi / equazioni
    if (/\d+\s*[+\-×x*÷/:]\s*\d+/.test(raw)) score += 3;
    if (/\b[a-z]\s*=\s*\d/i.test(raw) || /\d\s*[a-z]\s*[+\-=]/i.test(raw)) score += 3;
    if (/\b\d+\s*\/\s*\d+\b/.test(raw)) score += 1;
    if (/\b(cm|mm|m|km)\b/i.test(raw) && /(area|perimetro|volume|misur)/i.test(t)) score += 2;
    // consegne da compito
    if (/\b(eserciz[io]|problema)\s*\d/i.test(raw)) score += 1;

    // --- Penalità forti per pagine di Geografia / regioni (evita falsi positivi su schede territoriali) ---
    // Pattern tipici: superficie, abitanti, densità, capoluogo, % montagna/collina/pianura, km², ab/km², clima, confini...
    const geoStrong = [
      'superficie', 'abitanti', 'densità', 'densita', 'capoluogo', 'ab/km', 'ab / km',
      'montagna', 'collina', 'pianura', 'territorio', 'regione', 'regioni',
      'clima', 'confina', 'confine', 'confini', 'posizione e territorio',
      'friuli', 'venezia giulia', 'veneto', 'lombardia', 'piemonte', 'liguria',
      'toscana', 'lazio', 'campania', 'sicilia', 'sardegna', 'puglia',
      'alpi', 'appennin', 'prealpi', 'carso', 'laguna', 'golfo di'
    ];
    let geoHits = 0;
    geoStrong.forEach(k => { if (t.includes(k)) geoHits++; });
    // Schema classico "pagina regione" primaria
    if (/(superficie|abitanti|densit)/.test(t) && /capoluogo|regione|territorio/.test(t)) geoHits += 4;
    if (/\d+\s*%\s*(montagna|collina|pianura)/.test(t) || /\d+\s*ab\s*\/\s*km/.test(t)) geoHits += 3;
    if (/km²|km2|km\s*²/.test(t) && /(superficie|estension|territorio)/.test(t)) geoHits += 2;
    // Esercizi tipici di geografia (completa, cancella l'alternativa, osserva la carta...) non sono matematica
    if (/(completa scrivendo|cancella l.alternativa|osserva la carta|imparo con la carta|strategie di studio)/.test(t)) geoHits += 3;

    if (geoHits >= 3) {
      // Forte contesto geografico: richiede segnali matematici molto chiari (equazioni, operatori, "calcola/risolvi")
      const strongMath = /calcola|risolvi|equazione|disequazione|espressione|semplifica|perimetro|ipotenusa|cateto|m\.c\.m|m\.c\.d/.test(t)
        || /\d+\s*[+\-×x*÷]\s*\d+\s*=/.test(raw)
        || /\b[a-z]\s*=\s*\d/i.test(raw);
      if (!strongMath) {
        score = Math.min(score, 1); // sotto la soglia → non è esercizio di matematica
      } else {
        score = Math.max(0, score - 4); // riduci ma non azzerare se ci sono indizi forti
      }
    } else if (geoHits >= 1) {
      score = Math.max(0, score - 2);
    }

    // evita falsi positivi su sola teoria narrativa senza numeri
    const hasNum = /\d/.test(raw);
    if (!hasNum && score < 6) score = Math.min(score, 2);
    const conf = Math.max(0, Math.min(1, score / 10));
    if (score < 3) return null;
    // prova a estrarre una riga "da calcolare" per il lab
    let seed = '';
    const lines = raw.split(/\n+/).map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (/\d/.test(line) && (/[+\-×x*÷/=]/.test(line) || /calcola|risolvi|trova|area|perimetro/i.test(line))) {
        seed = line.length > 180 ? line.slice(0, 180) : line;
        break;
      }
    }
    if (!seed) {
      const m = raw.match(/(?:calcola|risolvi|trova)[^.\n]{0,80}\d[^.\n]{0,60}/i);
      if (m) seed = m[0].trim();
    }
    return { confidence: conf, score, seed: seed || raw.slice(0, 200).trim(), label: 'Matematica e geometria' };
  }

  function renderSubjectBadge(key, conf, ranking) {
    const s = SUBJECTS[key] || SUBJECTS.scienze;
    $('subject-icon').textContent = s.icon;
    $('subject-name').textContent = s.name;
    const confLabel = conf == null ? 'Materia scelta da te' :
      (conf > 0.55 ? 'Alta' : conf > 0.3 ? 'Media' : 'Bassa') + ' affidabilità' +
      (conf != null ? ' (' + Math.round(conf * 100) + '%)' : '');
    $('subject-conf').textContent = conf == null ? confLabel : 'Materia riconosciuta · ' + confLabel;
    const alts = (ranking || []).filter(r => r.key !== key).slice(0, 2)
      .map(r => (SUBJECTS[r.key] ? SUBJECTS[r.key].name : r.key) + (r.pct ? ' ' + r.pct + '%' : ''));
    $('subject-alt').textContent = alts.length
      ? 'Altre possibili: ' + alts.join(' · ') + ' — correggi dal menu se serve'
      : 'Nessuna alternativa forte — la materia sembra corretta';
  }

  function splitSentences(text) {
    return text.replace(/\n(?=[a-zà-ú])/g, ' ').replace(/\n/g, '. ')
      .split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9«"])/)
      .map(s => s.replace(/^[.\s•*·\-–]+/, '').replace(/\.\.+/g, '.').trim())
      .filter(s => s.length > 25 && s.split(' ').length >= 5 && /[a-zà-ú]{3}/.test(s));
  }

  function extractKeywords(text, n = 12) {
    const freq = new Map();
    const proper = new Map();
    const tokens = text.split(/[^A-Za-zÀ-ÿ']+/).filter(Boolean);
    tokens.forEach((raw, i) => {
      const w = raw.replace(/^[a-z]+'/i, '').toLowerCase();
      if (w.length < 4 || STOPWORDS.has(w)) return;
      freq.set(w, (freq.get(w) || 0) + 1);
      if (/^[A-ZÀ-Ú][a-zà-ú]+$/.test(raw) && i > 0 && !/[.!?]$/.test(tokens[i - 1])) proper.set(w, raw);
    });
    return [...freq.entries()]
      .map(([w, f]) => ({ word: proper.get(w) || w, score: f * (proper.has(w) ? 1.6 : 1) * Math.min(1.5, 0.6 + w.length / 10) }))
      .sort((a, b) => b.score - a.score).slice(0, n);
  }

  function scoreSentences(sentences, keywords) {
    const kwSet = new Map(keywords.map(k => [k.word.toLowerCase(), k.score]));
    return sentences.map((s, idx) => {
      const lw = s.toLowerCase();
      let sc = 0;
      kwSet.forEach((v, k) => { if (lw.includes(k)) sc += v; });
      if (/\b(è|sono|si chiama|viene detto|vengono dett|consiste|significa|indica|definisce)\b/.test(lw)) sc *= 1.25;
      if (/\b\d{3,4}\b/.test(s)) sc *= 1.15;
      sc = sc / Math.sqrt(s.split(' ').length);
      return { s, idx, sc };
    });
  }

  function extractDefinitions(sentences) {
    const defs = [];
    const re = /^(?:(?:il|lo|la|i|gli|le|l'|un|una|uno)\s+)?([A-Za-zÀ-ÿ' ]{3,40}?)\s+(?:è|sono|si chiama|si chiamano|viene detto|viene detta|consiste|indica|significa)\s+(.{12,180})$/i;
    sentences.forEach(s => {
      const m = s.match(re);
      if (m && m[1].split(' ').length <= 4) defs.push({ term: cap(m[1].trim()), def: cap(m[2].replace(/[.;]+$/, '')) + '.' });
    });
    const seen = new Set();
    return defs.filter(d => { const k = d.term.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  }

  function makeQuizLocal(sentences, keywords, text) {
    const quiz = [];
    const kwWords = keywords.map(k => k.word).filter(w => w.length >= 4);
    const used = new Set();
    // 41.43 — «Popolazione, Genova, Riviera, Nazionale»: le parole con la maiuscola erano considerate tutte nomi propri, anche quelle maiuscole solo perché iniziano una frase o un titolo.
    // Un nome proprio vero è maiuscolo anche IN MEZZO alla frase; i distrattori di un nome proprio sono solo altri nomi propri veri, e mai la parte di un nome composto («Parco Nazionale»).
    const midCaps = new Set(), partOfName = new Set();
    String(text || sentences.join(' ')).split(/(?<=[.!?:])\s+|\n+/).forEach(sn => {
      const ws = sn.split(/\s+/).map(w => w.replace(/^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ]+$/g, ''));
      ws.forEach((w, i) => { if (i > 0 && /^[A-ZÀ-Ú][a-zà-ÿ]{3,}$/.test(w)) { midCaps.add(w); if (/^[A-ZÀ-Ú]/.test(ws[i - 1] || '') && i > 1) partOfName.add(w); if (/^[A-ZÀ-Ú]/.test(ws[i + 1] || '')) partOfName.add(w); } });
    });
    const properOk = w => midCaps.has(w) && !partOfName.has(w);

    // 41.45 — «Completa la frase» (date e parole mancanti) tolto su richiesta: non serviva.

    // 3) Vero / Falso — 41.90: solo frasi complete e sensate. Prima si scartano titoli, frasi con puntini, domande, frasi in prima persona o spezzate.
    // Una frase falsa si ottiene solo in modi sicuri: numero/anno cambiato, «non» tolto, coppia di contrari (nord↔sud...). Mai più parole scambiate a caso.
    const okStmt = x => {
      const t = String(x || '').trim();
      if (t.length < 40 || t.length > 200) return false;
      if (t.split(/\s+/).length < 7) return false;
      if (/\.\s*\.|…|\.\.\./.test(t)) return false;           // «Imparo con la carta. . . .»
      if (!/[.!]$/.test(t)) return false;                      // frase spezzata
      if (/\?/.test(t)) return false;                          // è già una domanda
      if (/^(imparo|io|mi|ti|ci|ricorda|ricordo|scrivi|leggi|rispondi|completa|osserva|guarda)\b/i.test(t)) return false;
      if ((t.match(/[A-ZÀ-Ú]{4,}/g) || []).length > 1) return false;   // titoli in maiuscolo
      if (t.split(/\s+/).length < 7 || /^[\d\W]/.test(t)) return false;
      return true;
    };
    const OPPOSITES = [['nord','sud'],['est','ovest'],['maggiore','minore'],['più','meno'],['alto','basso'],['alta','bassa'],['prima','dopo'],['antica','moderna'],['antico','moderno'],['caldo','freddo'],['calda','fredda'],['grande','piccolo'],['grandi','piccoli'],['lungo','corto'],['lunga','corta'],['aumenta','diminuisce'],['aumentano','diminuiscono'],['sempre','mai'],['tutti','nessuno'],['montagne','pianure'],['mare','montagna']];
    const falsify = sent => {
      let m = sent.match(/\b(\d{1,4})\b/);
      if (m) { const n = parseInt(m[1], 10); const alt = n >= 1000 ? n + [100, -100, 50, -50][n % 4] : (n > 20 ? n + [10, -10, 5][n % 3] : n + (n % 2 ? 2 : 3)); if (alt > 0 && alt !== n) return sent.replace(m[0], String(alt)); }
      if (/\bnon\s+/.test(sent) && !/\bnon solo\b/i.test(sent)) return sent.replace(/\bnon\s+/, '');
      for (const [a, b] of OPPOSITES) {
        const ra = new RegExp('\\b' + a + '\\b', 'i'), rb = new RegExp('\\b' + b + '\\b', 'i');
        if (ra.test(sent) && !rb.test(sent)) return sent.replace(ra, x => /^[A-ZÀ-Ú]/.test(x) ? cap(b) : b);
        if (rb.test(sent) && !ra.test(sent)) return sent.replace(rb, x => /^[A-ZÀ-Ú]/.test(x) ? cap(a) : a);
      }
      return null;
    };
    const pool = sentences.filter(x => !used.has(x) && okStmt(x));
    const seenTf = new Set();
    let wantFalse = false;
    for (const sent of pool) {
      if (quiz.length >= 8) break;
      const key = sent.toLowerCase().slice(0, 40);
      if (seenTf.has(key)) continue; seenTf.add(key);
      let stmt = sent, isTrue = true;
      if (wantFalse) { const f = falsify(sent); if (f && f !== sent) { stmt = f; isTrue = false; } }
      wantFalse = isTrue ? true : false;   // alterna vero / falso quando possibile
      quiz.push({ type: 'Vero o falso', question: stmt, options: ['Vero', 'Falso'], answer: isTrue ? 0 : 1, explanation: isTrue ? 'È vero: ' + sent : 'È falso. Il testo dice: ' + sent });
    }

    return quiz.slice(0, 10);
  }

  function unifySections(list, max = 3, minLen = 260) {
    const out = list.filter(x => x && String(x.content || '').trim()).map(x => ({ title: String(x.title || '').trim() || 'Capitolo', content: String(x.content).trim() }));
    const join = i => { const a = out[i], b = out[i + 1]; a.content = a.content + ' ' + b.content; if (a.title.length + b.title.length < 46 && a.title !== b.title && !/\s(e|ed)\s/i.test(a.title + ' ' + b.title)) a.title = a.title.replace(/^\d+[.)]\s*/, '') + (/^[aeiouAEIOU]/.test(b.title.replace(/^\d+[.)]\s*/, '')) ? ' ed ' : ' e ') + b.title.replace(/^\d+[.)]\s*/, '').replace(/^./, c => c.toLowerCase()); out.splice(i + 1, 1); };
    while (out.length > 1) {
      let k = -1, best = Infinity;
      out.forEach((x, i) => { if (x.content.length < best) { best = x.content.length; k = i; } });
      if (out.length <= max && best >= minLen) break;
      if (k === out.length - 1) k--; else if (k > 0 && out[k - 1].content.length < out[k + 1].content.length) k--;
      join(k);
    }
    out.forEach(x => x.title = x.title.replace(/^\d+[.)]\s*/, ''));
    return out;
  }

  function pickLocalFacts(subjectKey, topic, text, sentences, ordered) {
    const lowText = ((text || '') + ' ' + (topic || '')).toLowerCase();
    const topicCur = TOPIC_CURIOSITIES.filter(c => c.k.some(k => lowText.includes(k))).map(c => ({ title: 'Lo sapevi?', text: c.x }));
    const pool = shuffle([...(ANECDOTES[subjectKey] || ANECDOTES.scienze)]);
    const isRel = a => a.k && a.k.some(k => lowText.includes(k));
    const relevant = pool.filter(isRel);
    // 41.59: se non c'è match stretto, prendi al massimo 1 aneddoto della materia SENZA parole chiave obbligatorie (ancora utile e non «a caso»)
    const soft = relevant.length ? relevant : pool.filter(a => !a.k).slice(0, 1);
    const anecdotes = soft.slice(0, 3).map(a => ({ title: a.t, text: a.x }));
    const used = new Set(ordered || []);
    const numFacts = (sentences || []).filter(s => !used.has(s)).filter(s => /\b\d+([.,]\d+)?\s?(%|km|metri|anni|milioni|miliardi|°|kg|abitanti|secoli|a\.\s?C)|\b1[0-9]{3}\b/.test(s)).slice(0, 2)
      .map(s => ({ title: 'Dal tuo libro', text: s, fromText: true }));
    const curiosities = [...topicCur.slice(0, 3), ...numFacts];
    if (curiosities.length < 2) curiosities.push(...soft.slice(3, 5).map(a => ({ title: a.t, text: a.x })));
    return { anecdotes, curiosities };
  }

  function ensureFacts(L) {
    if (!L) return L;
    L.anecdotes = Array.isArray(L.anecdotes) ? L.anecdotes : [];
    L.curiosities = Array.isArray(L.curiosities) ? L.curiosities : [];
    if (L.anecdotes.length >= 1 && L.curiosities.length >= 1) return L;
    const text = [L.sourceText || '', L.intro || '', ...(L.sections || []).map(s => (s.title || '') + ' ' + (s.content || ''))].join(' ');
    const sents = text.split(/(?<=[.!?…])\s+/).filter(s => s && s.length > 30).slice(0, 40);
    const extra = pickLocalFacts(L.subject || 'scienze', L.topic || '', text, sents, []);
    if (!L.anecdotes.length && extra.anecdotes.length) L.anecdotes = extra.anecdotes.slice(0, 2);
    if (!L.curiosities.length && extra.curiosities.length) L.curiosities = extra.curiosities.slice(0, 3);
    // evita doppioni titolo+testo
    const seen = new Set();
    const uniq = arr => arr.filter(a => {
      const k = String(a.title || '') + '|' + String(a.text || '').slice(0, 60);
      if (seen.has(k)) return false; seen.add(k); return true;
    });
    L.anecdotes = uniq(L.anecdotes).slice(0, 4);
    L.curiosities = uniq(L.curiosities).slice(0, 5);
    return L;
  }

  function parseAiLesson(raw, text, subjectKey, topic) {
    let L;
    try {
      L = (window.VSJson && window.VSJson.parse) ? window.VSJson.parse(raw) : JSON.parse(raw);
    } catch (e) {
      throw new Error('Risposta AI non leggibile come lezione (JSON non valido)');
    }
    if (!L || !Array.isArray(L.sections)) throw new Error('Lezione non valida');
    L.subject = SUBJECTS[L.subject] ? L.subject : subjectKey;
    L.topic = L.topic || topic;
    L.quiz = (L.quiz || []).map(q => ({ ...q, answer: typeof q.answer === 'string' && Array.isArray(q.options) ? (/^\d+$/.test(q.answer) ? +q.answer : q.options.indexOf(q.answer)) : q.answer }))
      .filter(q => q.question && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length).map(q => ({ ...q, type: 'Scelta multipla' }));
    const subj = a => (Array.isArray(a) ? a : []).map(x => String(x || '').replace(/[«»"“”]/g, '').trim()).filter(x => x.length >= 3 && x.length < 60).slice(0, 3);
    const vr = L.visuals && typeof L.visuals === 'object' ? L.visuals : {};
    /* 42.5 — ogni capitolo può arrivare come elenco di soggetti (vecchio formato) o come {role, subjects, scheme} */
    const cap = x => Array.isArray(x) ? { role: '', subjects: x } : (x && typeof x === 'object' ? x : { role: '', subjects: [] });
    const rawSecs = L.sections.map((x, i) => { if (!(x && x.content)) return null; const c = cap((vr.chapters || [])[i]); const role = ['esempio', 'struttura', 'astratto'].includes(String(c.role || '').toLowerCase()) ? String(c.role).toLowerCase() : ''; return { title: x.title || 'Approfondimento', content: String(x.content), subj: role === 'astratto' ? [] : subj(c.subjects), role, scheme: cleanScheme(c.scheme) }; }).filter(Boolean);
    L._vis = { intro: subj(vr.intro), items: rawSecs.map(s => ({ text: s.title + ' ' + s.content, subj: s.subj, role: s.role, scheme: s.scheme })) };
    delete L.visuals;
    L.sections = rawSecs.map(s => ({ title: s.title, content: s.content }));
    if (!L.sections.length || L.quiz.length < 3) throw new Error('Lezione AI incompleta');
    L.sections = unifySections(L.sections);
    groundLesson(L, text);
    L.anecdotes = L.anecdotes || []; L.curiosities = L.curiosities || []; L.keyTerms = L.keyTerms || []; L.remember = L.remember || [];
    return L;
  }

  function cleanScheme(sc) {
    if (!sc || typeof sc !== 'object') return null;
    const t = (x, n) => String(x == null ? '' : x).replace(/[<>«»"“”]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
    const kind = ['flusso', 'ciclo', 'confronto'].includes(String(sc.kind || '').toLowerCase()) ? String(sc.kind).toLowerCase() : '';
    const title = t(sc.title, 50);
    if (kind === 'confronto') {
      const side = o => o && typeof o === 'object' ? { t: t(o.t || o.title || o.name, 30), p: (Array.isArray(o.p) ? o.p : []).map(x => t(x, 48)).filter(Boolean).slice(0, 4) } : null;
      const a = side(sc.a), b = side(sc.b);
      if (!a || !b || !a.t || !b.t || a.p.length < 2 || b.p.length < 2) return null;
      return { kind, title, a, b };
    }
    if (!kind) return null;
    const parts = (Array.isArray(sc.parts) ? sc.parts : []).map(x => t(x, 40)).filter(x => x.length >= 2).slice(0, 6);
    if (parts.length < 3) return null;
    return { kind, title, parts };
  }

  function finishAiLesson(L, text, extraVis) {
    const items = [].concat((L._vis && L._vis.items) || [], extraVis || []);
    const vis = { intro: [], chapters: L.sections.map(() => []) };
    const roleSeen = L.sections.map(() => ({})), schemeOf = L.sections.map(() => null);
    const vote = new Map();   // soggetto → in quanti elenchi compare
    const add = (arr, subj, w) => { subj.forEach(s => { const k = s.toLowerCase(); if (!arr.some(a => a.toLowerCase() === k)) arr.push(s); vote.set(k, (vote.get(k) || 0) + w); }); };
    const secK = L.sections.map(s => dToks(s.title + ' ' + s.content));
    items.forEach(it => {
      const k = dToks(it.text); let best = 0, bj = -1;
      secK.forEach((sk, j) => { const sim = dSim(k, sk, 2); if (sim > best) { best = sim; bj = j; } });
      if (bj >= 0 && best > 0.15) {
        add(vis.chapters[bj], it.subj, 1);
        if (it.role) roleSeen[bj][it.role] = (roleSeen[bj][it.role] || 0) + 1;
        if (it.scheme && !schemeOf[bj]) schemeOf[bj] = it.scheme;
      }
    });
    add(vis.intro, (L._vis && L._vis.intro) || [], 1);
    vis.chapters = vis.chapters.map(a => a.sort((x, y) => (vote.get(y.toLowerCase()) || 0) - (vote.get(x.toLowerCase()) || 0)).slice(0, 3));
    vis.intro = vis.intro.slice(0, 3);
    /* 42.5 — ruolo per capitolo: con uno schema valido → «struttura»; con soggetti → «esempio»; solo se NESSUNA AI ha un soggetto e almeno una dice «astratto» → nessuna immagine */
    vis.roles = vis.chapters.map((a, i) => schemeOf[i] ? 'struttura' : (a.length ? 'esempio' : (roleSeen[i].astratto ? 'astratto' : '')));
    vis.schemes = schemeOf;
    if (!vis.schemes.some(Boolean)) delete vis.schemes;
    if (!vis.roles.some(Boolean)) delete vis.roles;
    L.visuals = (vis.intro.length || vis.chapters.some(a => a.length) || vis.schemes || vis.roles) ? vis : undefined;
    delete L._vis;
    dedupeLesson(L);
    balanceQuiz(L, true);
    if (!L.summary) L.summary = (L.remember || []).slice(0, 3).join('. ') || L.intro || '';
    ensureFacts(L); // 41.59: aneddoti/curiosità anche se l'AI ne ha lasciati pochi
    return L;
  }

  function fuseLessons(cands, text) {
    const kw = extractKeywords(text, 20).map(k => [...dToks(k.word)][0]).filter(Boolean);
    const srcK = dToks(text);
    const secText = L => L.sections.map(s => s.content).join(' ');
    const covers = L => { const t = dToks(secText(L)); return kw.filter(k => t.has(k)); };
    const score = L => (covers(L).length / Math.max(1, kw.length)) * 0.65 + Math.min(1, (L.faithful || 0) / 100) * 0.35;
    const ranked = cands.map(c => ({ ...c, score: score(c.L) })).sort((a, b) => b.score - a.score);
    const base = ranked[0].L, others = ranked.slice(1);
    const info = { engines: ranked.map(r => r.engine), baseEngine: ranked[0].engine, scores: ranked.map(r => Math.round(r.score * 100)), added: 0, facts: 0, questions: 0, terms: 0 };
    // 1) capitoli: si parte dalla lezione migliore e si aggiungono, dall'altra, le frasi che portano concetti del libro che mancano
    let uncovered = kw.filter(k => !new Set(covers(base)).has(k));
    const basePool = [base.intro, ...base.sections.map(s => s.content)].flatMap(dSplit).map(dToks);
    const perSec = base.sections.map(() => 0);
    others.forEach(o => o.L.sections.forEach(sec => dSplit(sec.content).forEach(sent => {
      if (info.added >= 4 || !uncovered.length) return;
      const st = dToks(sent), hit = uncovered.filter(k => st.has(k));
      if (!hit.length || dSame(sent, basePool, 0.7)) return;
      let bj = 0, best = -1; base.sections.forEach((b, j) => { const sim = dSim(st, dToks(b.content), 2); if (sim > best) { best = sim; bj = j; } });
      if (perSec[bj] >= 2) return;
      base.sections[bj].content = (base.sections[bj].content + ' ' + sent).trim(); perSec[bj]++; info.added++; basePool.push(st);
      uncovered = uncovered.filter(k => !hit.includes(k));
    })));
    if (!base.intro) base.intro = (others.find(o => o.L.intro) || { L: {} }).L.intro || '';
    if (!base.summary) base.summary = (others.find(o => o.L.summary) || { L: {} }).L.summary || '';
    // 2) termini, da ricordare, compiti: unione senza doppioni
    const seenT = new Set(), terms = [];
    [base, ...others.map(o => o.L)].forEach(L => (L.keyTerms || []).forEach(k => { const key = normW(k.term).trim(); if (key && !seenT.has(key)) { seenT.add(key); terms.push(k); } }));
    info.terms = Math.max(0, terms.length - (base.keyTerms || []).length); base.keyTerms = terms.slice(0, 12);
    const seenR = new Set();
    base.remember = [base, ...others.map(o => o.L)].flatMap(L => L.remember || []).filter(r => { const k = normW(r).trim().slice(0, 6); if (!k || seenR.has(k)) return false; seenR.add(k); return true; }).slice(0, 8);
    base.homeworkTips = [base, ...others.map(o => o.L)].flatMap(L => L.homeworkTips || []).filter((h, i, a) => h && h.task && a.findIndex(x => normW(x.task) === normW(h.task)) === i).slice(0, 8);
    // 3) verifica: le domande che controllano la comprensione passano avanti a quelle che ricopiano una frase della lezione
    const lessonSents = [base.intro, ...base.sections.map(s => s.content)].flatMap(dSplit).map(dToks);
    const isCopy = q => { const k = dToks(String(q.question || '').replace(/_{3,}/g, ' ')); return k.size >= 4 && lessonSents.some(p => { let i = 0; k.forEach(x => { if (p.has(x)) i++; }); return i / k.size >= 0.8; }); };
    const isTF = q => (q.options || []).length === 2;
    const lists = [base.quiz || [], ...others.map(o => o.L.quiz || [])], mixed = [];
    for (let i = 0; mixed.length < lists.reduce((a, l) => a + l.length, 0); i++) lists.forEach(l => { if (l[i]) mixed.push(l[i]); });
    const keptQ = [], keptK = [];
    [false, true].forEach(allowCopy => mixed.forEach(q => {
      if (keptQ.length >= 10 || keptQ.includes(q) || (!allowCopy && isCopy(q))) return;
      if (isTF(q) && keptQ.filter(isTF).length >= 2) return;
      const k = dToks(String(q.question || '').replace(/_{3,}/g, (q.options && q.options[q.answer]) || ' ') + ' ' + ((q.options && q.options[q.answer]) || ''));
      if (keptK.some(p => dSim(k, p, 3) >= 0.6)) return;
      keptQ.push(q); keptK.push(k);
    }));
    info.questions = keptQ.filter(q => !(base.quiz || []).includes(q)).length;
    base.quiz = keptQ;
    // 4) aneddoti e curiosità: restano solo quelli legati davvero a QUESTO testo (parole del libro + almeno una parola chiave); un fatto esterno solo se lo confermano entrambe le AI
    const relOf = f => { const t = dToks(f.text); let i = 0; t.forEach(x => { if (srcK.has(x)) i++; }); return t.size ? i / t.size : 0; };
    const kwHit = f => { const t = dToks((f.title || '') + ' ' + (f.text || '')); return kw.filter(k => t.has(k)).length; };
    const usedF = [];   // un fatto non compare due volte, nemmeno una volta come aneddoto e una come curiosità
    const pick = key => {
      const mine = [], all = cands.map((c, ci) => (c.L[key] || []).map(f => ({ ...f, _from: ci })));
      const flat = all.flat();
      flat.forEach(f => {
        if (!f || !f.text || !kwHit(f)) return;
        const inText = relOf(f) >= 0.55;
        const agreed = flat.some(g => g._from !== f._from && dSim(dToks(f.text), dToks(g.text), 3) >= 0.5);
        if (!inText && !agreed && f.fromText !== false) return;   // 42.9k: un fatto esterno passa se parla delle parole chiave della pagina (anche proposto da una sola AI), max 2 per elenco
        if (!inText && mine.filter(x => !x.fromText).length >= 2) return;
        const fk = dToks(f.text); if (usedF.some(p => dSim(fk, p, 3) >= 0.5)) return;
        usedF.push(fk); mine.push({ title: f.title, text: f.text, fromText: inText });
      });
      return mine.slice(0, 3);
    };
    const an = pick('anecdotes'), cu = pick('curiosities');
    info.facts = an.length + cu.length; base.anecdotes = an; base.curiosities = cu;
    // 5) immagini: i soggetti proposti da entrambe (quelli in comune prima)
    const extra = others.flatMap(o => (o.L._vis && o.L._vis.items) || []);
    base._vis = base._vis || { intro: [], items: [] };
    base._vis.intro = [...(base._vis.intro || []), ...others.flatMap(o => (o.L._vis && o.L._vis.intro) || [])];
    finishAiLesson(base, text, extra);
    base.fusion = info;
    return base;
  }

  const normW = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ');

  function groundLesson(L, text) {
    const src = normW(text), srcWords = new Set(src.split(/\s+/).filter(Boolean));
    const nums = t => (String(t).match(/\d+(?:[.,]\d+)?/g) || []).map(n => n.replace(/[.,]/g, ''));
    const srcNums = new Set(nums(text));
    const numsOk = t => nums(t).every(n => srcNums.has(n));
    const stem = w => w.length > 5 ? w.slice(0, w.length - 2) : w;
    const srcStems = new Set([...srcWords].map(stem));
    const overlap = t => { const ws = normW(t).split(/\s+/).filter(w => w.length > 3); if (!ws.length) return 1; return ws.filter(w => srcWords.has(w) || srcStems.has(stem(w))).length / ws.length; };
    const split = t => String(t).split(/(?<=[.!?])\s+/);
    let dropped = 0;
    // Frasi senza numeri inventati e con parole che stanno davvero nel libro (via le aggiunte di fantasia)
    L.sections.forEach(sec => {
      const all = split(sec.content);
      let keep = all.filter(x => numsOk(x) && (x.split(/\s+/).length < 7 || overlap(x) >= 0.4));
      if (keep.length < Math.ceil(all.length / 2)) keep = all.filter(numsOk);
      dropped += all.length - keep.length;
      sec.content = keep.join(' ').trim();
    });
    L.sections = L.sections.filter(x => x.content);
    ['intro', 'summary'].forEach(k => { if (L[k]) L[k] = split(L[k]).filter(numsOk).join(' '); });
    // aneddoti/curiosità: niente numeri inventati; massimo 2 fatti esterni
    let ext = 0;
    const facts = arr => (arr || []).filter(f => numsOk(f.text + ' ' + f.title)).filter(f => {
      const inText = overlap(f.text) >= 0.6;
      f.fromText = inText;
      if (inText) return true;
      return ext++ < 2;
    });
    L.anecdotes = facts(L.anecdotes); L.curiosities = facts(L.curiosities);
    L.keyTerms = (L.keyTerms || []).filter(k => k && k.term && overlap(k.term) >= 0.5);
    (L.quiz || []).forEach(q => { q.options = q.options.map(o => String(o).replace(/^\s*[a-dA-D1-4][).:]\s+/, '').trim()); });
    const goodQ = (L.quiz || []).filter(q => { const a = q.options[q.answer]; return numsOk(q.question + ' ' + a) && overlap(a) >= 0.4; });
    if (goodQ.length >= 3) L.quiz = goodQ;
    L.faithful = Math.round(overlap(L.sections.map(x => x.content).join(' ')) * 100);
    return L;
  }

  const dSplit = t => String(t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(x => x.trim());

  const dToks = t => new Set(normW(t).split(/\s+/).filter(w => w.length > 3).map(w => w.length > 5 ? w.slice(0, w.length - 2) : w));

  const dSim = (a, b, min = 4) => { if (a.size < min || b.size < min) return 0; let i = 0; a.forEach(x => { if (b.has(x)) i++; }); return i / Math.min(a.size, b.size); };

  const dJac = (a, b) => { let i = 0; a.forEach(x => { if (b.has(x)) i++; }); return i / (a.size + b.size - i || 1); };

  const dSame = (t, pool, th) => { const k = dToks(t); return pool.some(p => dSim(k, p) >= th); };

  function condense(sentence) {
    let t = String(sentence).replace(/\s*\([^)]*\)/g, '').trim();
    const cut = t.search(/[,;:]| (?:perché|dove|mentre|affinché|poiché|ma|quindi|infatti) /);
    if (cut > 25) t = t.slice(0, cut);
    const w = t.replace(/[.!?]+$/, '').split(/\s+/); if (w.length > 14) t = w.slice(0, 14).join(' ');
    return t.replace(/[.!?,;:]+$/, '') + '.';
  }

  function dedupeLesson(L) {
    const seen = [], removed = [];
    const note = (where, what) => removed.push({ where, what: String(what).slice(0, 80) });
    // 1) capitoli: una frase già detta (anche in un altro capitolo) non si ripete
    (L.sections || []).forEach((sec, si) => {
      const keep = [];
      dSplit(sec.content).forEach(x => { if (dSame(x, seen, 0.85)) note('capitolo ' + (si + 1), x); else { keep.push(x); seen.push(dToks(x)); } });
      sec.content = keep.join(' ');
    });
    L.sections = (L.sections || []).filter(x => x.content);
    // 2) titolo di capitolo che è l'inizio del suo stesso paragrafo → titolo ricavato dalle parole chiave
    L.sections.forEach((sec, i) => {
      const tt = normW(sec.title).trim().split(/\s+/).filter(Boolean), cc = normW(sec.content).trim().split(/\s+/);
      if (tt.length >= 3 && tt.every((w, k) => cc[k] === w)) {
        const kw = extractKeywords(sec.content, 2).map(k => cap(k.word));
        if (kw.length) { note('titolo ' + (i + 1), sec.title); sec.title = kw.join(' · '); }
      }
    });
    // 3) termini, "da ricordare", aneddoti, curiosità
    const termSeen = new Set();
    L.keyTerms = (L.keyTerms || []).filter(k => { const key = normW(k.term).trim(); if (!key || termSeen.has(key)) { note('termine', k.term); return false; } termSeen.add(key); return true; });
    const termStems = new Set([...termSeen].map(x => x.split(/\s+/)[0].slice(0, 6)));
    const remSeen = new Set();
    L.remember = (L.remember || []).filter(r => { const key = normW(r).trim().slice(0, 6); if (!key || remSeen.has(key) || termStems.has(key)) { note('da ricordare', r); return false; } remSeen.add(key); return true; });
    const factPool = [];
    const keepFact = (kind) => f => {
      const t = f.text || '';
      if (dSame(t, seen, 0.7) || dSame(t, factPool, 0.7)) { note(kind, f.title + ': ' + t); return false; }
      const k = dToks(t); factPool.push(k); seen.push(k); return true;
    };
    L.anecdotes = (L.anecdotes || []).filter(keepFact('aneddoto'));
    L.curiosities = (L.curiosities || []).filter(keepFact('curiosità'));
    // 4) quiz: la stessa domanda non compare due volte (restano almeno 3)
    const qSeen = [], qOk = (L.quiz || []).filter(q => { const k = dToks(q.question); if (qSeen.some(p => dSim(k, p, 3) >= 0.9)) { note('quiz', q.question); return false; } qSeen.push(k); return true; });
    if (qOk.length >= 3) L.quiz = qOk;
    // 5) riassunto: se ricopia frasi dei capitoli, diventa un elenco di idee chiave brevi (una per capitolo)
    const sums = dSplit(L.summary || '');
    const secPool = L.sections.flatMap(x => dSplit(x.content).map(dToks));
    if (sums.length && sums.every(x => dSame(x, secPool, 0.85))) {
      const secSets = L.sections.flatMap(x => dSplit(x.content).map(dToks));
      let idea = L.sections.map(x => condense(dSplit(x.content)[0] || '')).filter((x, i, a) => x.length > 12 && a.indexOf(x) === i).slice(0, 3);
      idea = idea.filter(x => { const k = dToks(x); return !secSets.some(p => dJac(k, p) >= 0.85); });   // accorciata ma ancora uguale a una frase del capitolo: non vale
      if (!idea.length) {                                                                               // frasi già brevi: si riassume con le parole chiave, senza ricopiare
        const kw = extractKeywords(L.sections.map(x => x.content).join(' '), 5).map(k => cap(k.word));
        if (kw.length >= 2) idea = ['Idee chiave: ' + kw.join(', ') + '.'];
      }
      if (idea.length) { note('riassunto', L.summary); L.summary = idea.join(' '); L.summaryCondensed = true; }
    }
    // 6) argomenti: lo stesso tema non si ripete in titoli, "da ricordare" e domande
    {
      const FILL = /^(e|ed|di|del|della|dei|a|ai|il|lo|la)$/;
      const cleanTitle = t => {
        const seenStem = new Set(), out = [];
        String(t).split(/\s*·\s*/).map(x => x.trim()).filter(Boolean).forEach(part => {
          const kept = [];
          part.split(/\s+/).forEach(w => { const k = normW(w).trim(); if (!k) return; if (FILL.test(k)) { kept.push(w); return; } const st = k.slice(0, 5); if (seenStem.has(st)) return; seenStem.add(st); kept.push(w); });
          while (kept.length && FILL.test(normW(kept[kept.length - 1]).trim())) kept.pop();
          while (kept.length && FILL.test(normW(kept[0]).trim())) kept.shift();
          if (kept.length) out.push(kept.join(' '));
        });
        return out.join(' · ');
      };
      L.sections.forEach(sec => { const nt = cleanTitle(sec.title); if (nt && nt !== sec.title) { note('titolo', sec.title); sec.title = nt; } });
      const tSeen = [];
      L.sections.forEach(sec => {
        let k = dToks(sec.title);
        if (k.size && tSeen.some(p => dJac(k, p) >= 0.6)) {
          const kw = extractKeywords(sec.content, 5).map(x => cap(x.word)).filter(w => { const kk = dToks(w); return kk.size && !tSeen.some(p => [...kk].every(z => p.has(z))); }).slice(0, 2);
          if (kw.length) { note('titolo', sec.title); sec.title = kw.join(' · '); k = dToks(sec.title); }
        }
        tSeen.push(k);
      });
      const titleStems = new Set([L.topic, ...L.sections.map(s => s.title)].flatMap(t => [...dToks(t)]));
      const rem2 = (L.remember || []).filter(r => { const k = dToks(r); return !(k.size && [...k].every(z => titleStems.has(z))); });
      if (rem2.length >= 3 || rem2.length === (L.remember || []).length) { (L.remember || []).filter(r => !rem2.includes(r)).forEach(r => note('da ricordare', r)); L.remember = rem2; }
      const fact = q => dToks(String(q.question || '').replace(/_{3,}/g, (q.options && q.options[q.answer] && !/^(vero|falso)$/i.test(q.options[q.answer])) ? q.options[q.answer] : ' '));
      const isTF = q => (q.options || []).length === 2 && /^vero$/i.test(String(q.options[0]).trim());
      const order = (L.quiz || []).map((q, i) => ({ q, i })).sort((a, b) => (isTF(a.q) - isTF(b.q)) || a.i - b.i);
      const kept = [], keptK = [];
      order.forEach(({ q, i }) => { const k = fact(q); if (keptK.some(p => dSim(k, p, 3) >= 0.6)) { note('quiz (stessa informazione)', q.question); return; } keptK.push(k); kept.push({ q, i }); });
      if (kept.length >= 4) L.quiz = kept.sort((a, b) => a.i - b.i).map(x => x.q);
    }
    L.dedupe = removed.length;
    return L;
  }

  function balanceQuiz(L, force) {
    const qs = (L && L.quiz || []).filter(q => q && Array.isArray(q.options) && q.options.length >= 3 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
    if (qs.length < 3) return false;
    if (!force && qs.filter(q => q.answer === 0).length / qs.length < 0.5) return false;
    const n = Math.max(...qs.map(q => q.options.length));
    let bag = [];
    qs.forEach(q => {
      if (!bag.length) { bag = Array.from({ length: n }, (_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      let t = bag.pop(); if (t >= q.options.length) t = q.options.length - 1;
      if (t === q.answer) return;
      const o = q.options.slice(), c = o[q.answer]; o[q.answer] = o[t]; o[t] = c;
      q.options = o; q.answer = t;
    });
    return true;
  }

  function repeatsIn(L) {
    const items = [];
    const add = (where, t) => dSplit(t).forEach(x => { const k = dToks(x); if (k.size >= 4) items.push({ where, x, k }); });
    add('intro', L.intro); (L.sections || []).forEach((s, i) => add('capitolo ' + (i + 1), s.content));
    (L.anecdotes || []).forEach((a, i) => add('aneddoto ' + (i + 1), a.text)); (L.curiosities || []).forEach((a, i) => add('curiosità ' + (i + 1), a.text));
    add('riassunto', L.summary);
    const out = [];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (items[i].where !== items[j].where && ((items[i].where === 'riassunto' || items[j].where === 'riassunto') ? dJac(items[i].k, items[j].k) >= 0.85 : dSim(items[i].k, items[j].k) >= 0.85)) out.push([items[i].where, items[j].where, items[i].x.slice(0, 70)]);
    return out;
  }

  function fillUnitPickers(subjectKey) {
    const all = getLessons();
    const units = [...new Set(all.filter(x => !subjectKey || x.subject === subjectKey).map(x => x.unit).filter(Boolean))];
    $('scan-unit-list').innerHTML = units.map(u => `<option value="${esc(u)}"></option>`).join('');
    const cur = $('scan-attach').value;
    $('scan-attach').innerHTML = `<option value="">Una lezione nuova</option>` + all.slice(0, 30).map(x => `<option value="${x.id}">Il seguito di: ${esc(x.topic)}${x.unit ? ' (' + esc(x.unit) + ')' : ''}</option>`).join('');
    if (cur && all.some(x => x.id === cur)) $('scan-attach').value = cur;
  }

  const gHash = t => { let h = 0; String(t || '').split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) | 0; }); return Math.abs(h).toString(36); };

  const gTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

  async function qualityGate(L, text, say) {
    const say2 = m => { try { say && say(m); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} };
    const fixed = [], warn = [];
    const srcText = String(text || L.sourceText || '');
    const srcTok = dToks(srcText);
    L.sections = Array.isArray(L.sections) ? L.sections : [];
    const lessonTxt = () => [L.intro || '', ...L.sections.map(s => (s.title || '') + ' ' + (s.content || '')), ...(L.keyTerms || []).map(k => (k.term || '') + ' ' + (k.definition || ''))].join(' ');
    const stemOf = w => [...dToks(w)][0];

    // ---- 1) ripetizioni
    say2('Controllo che non ci siano ripetizioni…');
    try { dedupeLesson(L); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
    try {
      let rep = repeatsIn(L);
      for (let n = 0; rep.length && n < 6; n++) {
        const r = rep[0];
        const w = /^(aneddoto|curiosit)/.test(r[1]) ? r[1] : (/^(aneddoto|curiosit)/.test(r[0]) ? r[0] : null);
        if (!w) break;
        const idx = parseInt(w.replace(/\D/g, ''), 10) - 1;
        const arr = /^aneddoto/.test(w) ? L.anecdotes : L.curiosities;
        if (!arr || !arr[idx]) break;
        arr.splice(idx, 1); fixed.push('un fatto ripetuto tolto');
        rep = repeatsIn(L);
      }
      const left = repeatsIn(L); if (left.length) warn.push('restano ' + left.length + ' frasi molto simili');
    } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}

    // ---- 2) domande coerenti
    say2('Controllo le domande…');
    const okQ = q => {
      if (!q || typeof q.question !== 'string') return false;
      const qq = q.question.trim();
      if (qq.length < 12 || /\.\s*\.|…|\.\.\./.test(qq)) return false;
      const opts = Array.isArray(q.options) ? q.options.map(o => String(o == null ? '' : o).trim()) : [];
      if (opts.length < 2 || opts.some(o => !o)) return false;
      if (new Set(opts.map(o => normW(o).trim())).size !== opts.length) return false;
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= opts.length) return false;
      const k = dToks(qq + ' ' + opts[q.answer] + ' ' + (q.explanation || ''));
      if (Math.max(dSim(k, dToks(lessonTxt()), 2), dSim(k, srcTok, 2)) < 0.25) return false;   // la domanda non parla del libro né della lezione
      return true;
    };
    const nBefore = (L.quiz || []).length;
    let quiz = (L.quiz || []).filter(okQ);
    const seenQ = [];
    quiz = quiz.filter(q => { const k = dToks(q.question); if (seenQ.some(p => dSim(k, p, 3) >= 0.8)) return false; seenQ.push(k); return true; });
    if (quiz.length < nBefore) fixed.push((nBefore - quiz.length) + ' domande incoerenti o doppie tolte');
    const addQ = q => { if (!okQ(q)) return false; const k = dToks(q.question); if (seenQ.some(p => dSim(k, p, 3) >= 0.8)) return false; seenQ.push(k); quiz.push(q); return true; };

    // ---- 3) temi principali: nella lezione e nelle domande; ogni capitolo ha almeno una domanda
    say2('Controllo che tutti i temi siano usati…');
    const sents = splitSentences(srcText), kws = extractKeywords(srcText, 14);
    const themes = [];
    ((L.curriculum && L.curriculum.nuclei) || []).forEach(n => { const st = [...dToks(n)]; if (st.length) themes.push({ label: n, stems: st }); });
    kws.slice(0, 6).forEach(k => { const st = stemOf(k.word); if (st && !themes.some(t => t.stems.includes(st))) themes.push({ label: k.word, stems: [st] }); });
    const has = (tok, th) => th.stems.filter(x => tok.has(x)).length >= Math.max(1, Math.ceil(th.stems.length / 2));
    themes.forEach(th => {
      if (has(dToks(lessonTxt()), th)) return;
      const pool = L.sections.flatMap(x => dSplit(x.content).map(dToks));
      const cand = sents.find(x => x.length <= 240 && has(dToks(x), th) && !dSame(x, pool, 0.85));
      if (!cand || !L.sections.length) { warn.push('tema «' + th.label + '» non trovato nel libro'); return; }
      const ck = dToks(cand); let bj = L.sections.length - 1, best = -1;
      L.sections.forEach((x, j) => { const sm = dSim(ck, dToks(x.content), 2); if (sm > best) { best = sm; bj = j; } });
      L.sections[bj].content = L.sections[bj].content.replace(/\s+$/, '') + ' ' + cand;
      fixed.push('tema «' + th.label + '» aggiunto alla lezione');
    });
    const qTok = () => quiz.map(q => dToks(q.question + ' ' + (q.options || []).join(' ')));
    themes.forEach(th => {
      if (qTok().some(k => has(k, th))) return;
      const cands = sents.filter(x => has(dToks(x), th)).slice(0, 3);
      if (cands.length && makeQuizLocal(cands, kws, srcText).some(addQ)) fixed.push('domanda aggiunta sul tema «' + th.label + '»');
    });
    L.sections.forEach(sec => {
      const sk = dToks((sec.title || '') + ' ' + (sec.content || ''));
      if (qTok().some(k => dSim(k, sk, 2) >= 0.35)) return;
      if (makeQuizLocal(dSplit(sec.content), kws, srcText).some(addQ)) fixed.push('domanda aggiunta al capitolo «' + sec.title + '»');
    });
    if (quiz.length < 5) makeQuizLocal(sents, kws, srcText).forEach(q => { if (quiz.length < 5) addQ(q); });
    if (quiz.length < 3) warn.push('poche domande (' + quiz.length + ')');
    if (quiz.length >= 3) L.quiz = quiz.slice(0, 12); else warn.push('domande originali mantenute');
    try { balanceQuiz(L, true); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}

    // ---- 4) foto: introduzione + un capitolo per foto
    const IM = window.AlgorImages;
    if (IM && IM.enabled && L.id) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) warn.push('foto non cercate: sei offline');
      else {
        say2('Cerco le foto…');
        const slotsOf = () => [{ slot: 'intro', title: '', content: L.intro || '', i: -1 }].concat(L.sections.map((s, i) => ({ slot: 's' + i + '_' + gHash(s.title), title: s.title, content: s.content, i })));
        const stored = () => { try { return JSON.parse(localStorage.getItem('am_ph_v1_' + L.id) || '{}') || {}; } catch { return {}; } };
        const missing = () => { const st = stored(); return slotsOf().filter(s => !(st[s.slot] && st[s.slot].list && st[s.slot].list.length)); };
        try { await gTimeout(IM.prepare(L), 30000); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        for (let round = 0; round < 2 && missing().length; round++) {
          say2(round ? 'Riprovo con altre parole di ricerca…' : 'Cerco le foto mancanti…');
          await Promise.all(missing().map(async s => {
            try {
              const ctx = IM.lctx(L, s.title, s.content); if (ctx) ctx.slot = s.slot;
              const subj = (SUBJECTS[L.subject] || {}).name || '';
              const base = s.i >= 0 ? IM.qs(s.title, L, s.content, s.i) : [L.topic, L.topic + ' ' + subj];
              const terms = (L.keyTerms || []).slice(round * 3, round * 3 + 3).map(k => k.term);
              const queries = [...new Set([...base, ...terms, round ? L.topic + ' ' + subj : L.topic].map(x => String(x || '').trim()).filter(x => x.length >= 3))];
              await gTimeout(IM.resolveSlot(L, s.slot, queries, ctx), 15000);
            } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
          }));
        }
        const still = missing();
        if (still.length) warn.push('foto mancanti per ' + still.map(s => s.i < 0 ? 'l’introduzione' : '«' + s.title + '»').join(', '));
        else fixed.push('foto presenti ovunque');
      }
    }

    L.quality = { checkedAt: Date.now(), fixed, warn };
    if (warn.length) { try { VSApp.toast('Lezione pronta. Nota: ' + warn.join('; ').slice(0, 140)); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} }
    return L;
  }

  function renderQuiz(L) {
    const box = $('pane-quiz');
    $('quiz-count-badge').textContent = L.quiz.length ? `(${L.quiz.length})` : '';
    if (!L.quiz.length) { box.innerHTML = '<p class="hint-text">Il testo è troppo breve per generare un quiz. Prova con una pagina più completa.</p>'; return; }
    let correct = 0, answered = 0;
    box.innerHTML = `<div class="quiz-score" id="quiz-score"><span>Rispondi alle domande</span><span id="quiz-score-val">0 / ${L.quiz.length}</span></div>` +
      L.quiz.map((q, i) => `
        <div class="quiz-q" data-q="${i}">
          <div class="qq-head">Domanda ${i + 1} · ${esc(q.type || 'Scelta multipla')}</div>
          <div class="qq-text">${esc(q.question)}</div>
          <div class="quiz-opts">${window.AlgorMix.order(q, true).map((j, pos) => `<button class="quiz-opt" data-o="${j}">${String.fromCharCode(65 + pos)}. ${esc(q.options[j])}</button>`).join('')}</div>
          <div class="quiz-expl">${esc(q.explanation || '')}</div>
        </div>`).join('') +
      `<button class="btn" id="quiz-retry" style="align-self:flex-start;">Ricomincia il quiz</button>`;
    box.querySelectorAll('.quiz-q').forEach(qEl => {
      const q = L.quiz[+qEl.dataset.q];
      qEl.querySelectorAll('.quiz-opt').forEach(b => b.addEventListener('click', () => {
        const j = +b.dataset.o;
        qEl.querySelectorAll('.quiz-opt').forEach(x => { x.disabled = true; if (+x.dataset.o === q.answer) x.classList.add('correct'); });
        if (j !== q.answer) b.classList.add('wrong'); else correct++;
        answered++;
        window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: j === q.answer, subject: L.subject, done: answered === L.quiz.length, score: correct, total: L.quiz.length, lessonId: L.id, question: q } }));
        qEl.querySelector('.quiz-expl').classList.add('show');
        $('quiz-score-val').textContent = `${correct} / ${L.quiz.length}`;
        if (answered === L.quiz.length) {
          const pct = correct / L.quiz.length;
          const msg = pct === 1 ? 'Perfetto, sei pronto per l\'interrogazione' : pct >= 0.7 ? 'Ottimo lavoro, ripassa solo gli errori' : pct >= 0.5 ? 'Buona base, rileggi la lezione e riprova' : 'Rileggi la lezione con calma e riprova';
          $('quiz-score').firstElementChild.textContent = msg;
        }
      }));
    });
    $('quiz-retry').addEventListener('click', () => { L.quiz = shuffle(L.quiz); renderQuiz(L); });
  }

  function lessonAsText(L) {
    let t = `${L.topic} (${SUBJECTS[L.subject]?.name || ''})\n\n${L.intro}\n\n`;
    L.sections.forEach((s, i) => { t += `${i + 1}. ${s.title}\n${s.content}\n\n`; });
    if (L.keyTerms?.length) t += 'PAROLE CHIAVE\n' + L.keyTerms.map(k => `- ${k.term}: ${k.definition}`).join('\n') + '\n\n';
    if (L.anecdotes?.length) t += 'ANEDDOTI\n' + L.anecdotes.map(a => `- ${a.title}: ${a.text}`).join('\n') + '\n\n';
    if (L.curiosities?.length) t += 'CURIOSITÀ\n' + L.curiosities.map(a => `- ${a.title}: ${a.text}`).join('\n') + '\n\n';
    if (L.homeworkTips?.length) t += 'IL TUO COMPITO\n' + L.homeworkTips.map(h => typeof h === 'string' ? `- ${h}` : `- ${h.task}\n  ${h.tip}`).join('\n') + '\n\n';
    if (L.quiz?.length) t += 'QUIZ\n' + L.quiz.map((q, i) => `${i + 1}) ${q.question}\n` + q.options.map((o, j) => `   ${String.fromCharCode(65 + j)}. ${o}`).join('\n') + `\n   Risposta: ${String.fromCharCode(65 + q.answer)}`).join('\n') + '\n';
    return t;
  }

  const isCloze = q => !!q && (/_{3,}/.test(String(q.question || '')) || /^completa/i.test(String(q.type || '')));

  function getLessons() { try { return JSON.parse(localStorage.getItem(LESSONS_KEY) || '[]').map(L => (L && Array.isArray(L.quiz) && L.quiz.some(isCloze)) ? Object.assign({}, L, { quiz: L.quiz.filter(q => !isCloze(q)) }) : L); } catch { return []; } }

  window.VSScanLogic = { LESSONS_KEY, TESSERACT_CDN, $, shuffle, cap, sourceImage, loadImage, preprocess, loadTesseract, trimLine, pageWords, scanClassify, timedFetch, cleanOcr, aiCorrect, detectSubject, detectLevel, guessTopic, detectGrammarExercise, detectMathExercise, renderSubjectBadge, splitSentences, extractKeywords, scoreSentences, extractDefinitions, makeQuizLocal, unifySections, pickLocalFacts, ensureFacts, parseAiLesson, cleanScheme, finishAiLesson, fuseLessons, normW, groundLesson, dSplit, dToks, dSim, dJac, dSame, condense, dedupeLesson, balanceQuiz, repeatsIn, fillUnitPickers, gHash, gTimeout, qualityGate, renderQuiz, lessonAsText, isCloze, getLessons };
})();
