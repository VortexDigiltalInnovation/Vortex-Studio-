/* Vortex Study v25 — modulo: Laboratorio del riassunto */
// =====================================================================
    // MODULO 17 · Laboratorio del riassunto (scaletta → stesura → revisione)
    // Guida chi scrive senza scrivere al posto suo.
    // =====================================================================
    (function setupSummaryLab() {
      const $ = id => document.getElementById(id);
      const S = () => window.AlgorScanner;
      const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const toast = m => ((window.VSApp && typeof VSApp.toast === 'function') ? VSApp.toast(m) : console.log(m));
      const DRAFT_KEY = 'algormind_summary_drafts_v1';
      const loadDrafts = () => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}'); } catch { return {}; } };
      const saveDraft = () => { if (!W.L) return; const d = loadDrafts(); d[W.L.id] = { step: W.step, points: W.points, text: W.text, report: W.report, ai: W.ai, history: W.history, at: Date.now() }; try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch(_e){window.VSLog&&VSLog.warn('summary-lab',_e)} };

      const CONNECTORS = ['Innanzitutto', 'In primo luogo', 'Inoltre', 'In seguito', 'Successivamente', 'Per questo motivo', 'Di conseguenza', 'Infatti', 'Tuttavia', 'Invece', 'Infine', 'In conclusione'];
      const STARTERS = ['Il testo tratta di', 'Il brano spiega che', 'Nella prima parte si descrive', 'L\'argomento principale è'];
      const GUIDE = [
        'Qual è l\'informazione principale di questa parte?',
        'Che cosa aggiunge questa parte rispetto alla precedente?',
        'Qual è la conclusione o la conseguenza descritta qui?'
      ];

      // ---------------- Analisi del testo (locale) ----------------
      const STOP = new Set('alla alle allo agli anche come con contro dalla dalle dallo dagli degli della delle dello dentro dopo dove essere fino fra gli il in la le lo loro molto nella nelle nello negli non nostro oltre ogni perché però più poi prima quale quali quando quello questa queste questi questo sono sopra sotto sua sue suo suoi tra tutto tutti una uno verso era erano fu furono aveva avevano ha hanno che chi cui del dei per sul sulla sui anche ancora così cioè ecco essa esso esse essi fare fatto mentre dunque quindi infatti inoltre infine'.split(' '));
      const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ');
      const words = t => norm(t).split(/\s+/).filter(Boolean);
      const stem = w => w.length > 6 ? w.slice(0, w.length - 3) : w.length > 4 ? w.slice(0, w.length - 1) : w;
      const sentences = t => String(t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(s => s.length > 2);
      function keywordsOf(text, n = 5, globalFreq) {
        const f = new Map();
        words(text).forEach(w => { if (w.length < 5 || STOP.has(w) || /^\d+$/.test(w)) return; const k = stem(w); const e = f.get(k) || { w, c: 0 }; e.c++; f.set(k, e); });
        return [...f.entries()].map(([k, e]) => ({ k, w: e.w, sc: e.c * (globalFreq ? 1 / Math.max(1, globalFreq.get(k) || 1) : 1) + e.w.length / 20 }))
          .sort((a, b) => b.sc - a.sc).slice(0, n);
      }
      // Parole "come nel libro" per ogni capitolo (prende la forma originale con accenti)
      function displayWord(w, text) {
        const re = new RegExp('\\b(' + w.slice(0, Math.max(4, w.length - 1)).split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '[\\wÀ-ÿ]*)', 'i');
        const plain = String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const m = plain.match(re);
        if (!m) return w;
        return String(text).substr(m.index, m[1].length);
      }
      function chaptersOf(L) {
        const secs = (L.sections || []).filter(s => s && s.content);
        const src = L.sourceText || secs.map(s => s.content).join(' ');
        const freq = new Map();
        secs.forEach(s => new Set(words(s.content).map(stem)).forEach(k => freq.set(k, (freq.get(k) || 0) + 1)));
        return secs.map((s, i) => {
          const kws = keywordsOf(s.content, 4, secs.length > 1 ? freq : null);
          return { title: s.title, content: s.content, kws: kws.map(k => ({ k: k.k, w: displayWord(k.w, s.content) })), guide: i === 0 ? GUIDE[0] : i === secs.length - 1 && secs.length > 2 ? GUIDE[2] : GUIDE[1] };
        });
      }
      const NUMW = { tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, dodici: 12, quindici: 15, venti: 20 };
      function targetWords(L) {
        // Se la consegna indica le righe ("in circa dieci righe") usa quelle: circa 10 parole per riga
        const hw = (L.homeworkTips || []).map(t => typeof t === 'string' ? t : t.task).join(' ') + ' ' + (L.sourceText || '');
        const m = norm(hw).match(/(\d+|tre|quattro|cinque|sei|sette|otto|nove|dieci|dodici|quindici|venti)\s+(righe|frasi|parole)/);
        if (m) { const k = +m[1] || NUMW[m[1]]; if (m[2] === 'parole') return [Math.round(k * 0.85), Math.round(k * 1.15)]; if (m[2] === 'frasi') return [k * 10, k * 18]; return [k * 8, k * 12]; }
        const n = words(L.sourceText || (L.sections || []).map(s => s.content).join(' ')).length;
        const lo = Math.max(40, Math.round(n * 0.3 / 5) * 5), hi = Math.max(lo + 30, Math.round(n * 0.55 / 5) * 5);
        return [Math.min(lo, 180), Math.min(hi, 260)];
      }
      function copiedChunks(text, src, n = 7) {
        const a = words(text), b = words(src).join(' ');
        const out = []; let i = 0;
        while (i <= a.length - n) {
          let len = n;
          if (b.includes(' ' + a.slice(i, i + n).join(' ') + ' ') || b.startsWith(a.slice(i, i + n).join(' ') + ' ')) {
            while (i + len < a.length && b.includes(a.slice(i, i + len + 1).join(' '))) len++;
            out.push(a.slice(i, i + len).join(' ')); i += len;
          } else i++;
        }
        // Riporta i passaggi nella forma originale (con accenti e punteggiatura)
        const toks = [...String(text).matchAll(/[\wÀ-ÿ]+/g)].map(m => ({ w: norm(m[0]).trim(), s: m.index, e: m.index + m[0].length }));
        return out.map(c => { const cw = c.split(' '); for (let i = 0; i + cw.length <= toks.length; i++) { if (cw.every((w, j) => toks[i + j].w === w)) return String(text).slice(toks[i].s, toks[i + cw.length - 1].e); } return c; });
      }
      // Errori frequenti di ortografia (controllo locale, senza AI)
      const E = '(?![\\wÀ-ÿ\'])';
      const SPELL = [
        [new RegExp('\\b(perch|poich|affinch|bench|finch|sicch|purch|cosicch)è' + E, 'gi'), m => m.slice(0, -1) + 'é', 'accento acuto'],
        [new RegExp('\\bpò' + E, 'gi'), () => "po'", 'si scrive con l\'apostrofo'],
        [/\bqual'è/gi, () => 'qual è', 'senza apostrofo'],
        [/\bun'altro\b/gi, () => 'un altro', 'maschile: senza apostrofo'],
        [new RegExp('(^|[^\\wÀ-ÿ\'])([cC])è' + E, 'g'), m => m.replace(/([cC])è/, "$1'è"), 'vuole l\'apostrofo'],
        [new RegExp('\\b(stà|fà|quà|quì|sù)' + E, 'gi'), m => m.slice(0, -1) + ({ 'à': 'a', 'ì': 'i', 'ù': 'u' }[m.slice(-1).toLowerCase()]), 'senza accento'],
        [/(^|[\s.!?])E'(?=\s)/g, m => m.replace("E'", 'È'), 'si scrive con l\'accento']
      ];
      function spellCheck(text) {
        const out = [];
        SPELL.forEach(([re, fix, why]) => { (text.match(re) || []).forEach(m => { const t = m.trim(); if (!out.some(o => o.testo === t)) out.push({ testo: t, correzione: fix(m).trim(), motivo: why }); }); });
        if (/\s[,.;:]/.test(text)) out.push({ testo: 'spazio prima della punteggiatura', correzione: 'togli lo spazio', motivo: 'la punteggiatura va attaccata alla parola' });
        return out.slice(0, 8);
      }
      function analyse(L, text) {
        const ch = chaptersOf(L);
        const src = L.sourceText || ch.map(c => c.content).join(' ');
        const tw = words(text), ts = new Set(tw.map(stem));
        const pre = w => w.slice(0, 5);
        const tp = new Set(tw.filter(w => w.length >= 5).map(pre));
        const has = k => ts.has(k.k) || (k.w.length >= 5 && tp.has(pre(norm(k.w).trim())));
        const [lo, hi] = targetWords(L);
        const cover = ch.map(c => { const hit = c.kws.filter(has); return { title: c.title, hit, miss: c.kws.filter(k => !has(k)), ok: hit.length >= Math.min(2, c.kws.length) }; });
        // ordine: posizione della prima parola chiave di ogni capitolo
        const pos = cover.map(c => { const idx = tw.findIndex(w => c.hit.some(k => k.k === stem(w) || (w.length >= 5 && pre(w) === pre(norm(k.w).trim())))); return idx < 0 ? null : idx; });
        const seq = pos.filter(p => p != null);
        const ordered = seq.every((p, i) => i === 0 || p >= seq[i - 1]);
        const low = norm(text);
        const conns = CONNECTORS.filter(c => low.includes(norm(c).trim())).length + (low.match(/\b(poi|quindi|perche|percio|mentre|cosi)\b/g) || []).length;
        const copied = copiedChunks(text, src);
        const copiedWords = copied.reduce((a, c) => a + c.split(' ').length, 0);
        const sents = sentences(text);
        const longS = sents.filter(s => s.split(/\s+/).length > 35);
        const crit = [];
        const covOk = cover.filter(c => c.ok).length;
        crit.push({ id: 'cov', name: 'Completezza', max: 4, score: ch.length ? Math.round(covOk / ch.length * 4) : 0, note: covOk === ch.length ? 'Sono presenti tutte le idee principali.' : `Mancano o sono poco sviluppate ${ch.length - covOk} parti su ${ch.length}.` });
        crit.push({ id: 'own', name: 'Rielaborazione', max: 2, score: copiedWords === 0 ? 2 : copiedWords / Math.max(1, tw.length) < 0.25 ? 1 : 0, note: copiedWords === 0 ? 'Il testo è scritto con parole tue.' : `${copied.length === 1 ? 'Un passaggio è copiato' : copied.length + ' passaggi sono copiati'} quasi alla lettera dal libro.` });
        crit.push({ id: 'ord', name: 'Ordine logico', max: 1, score: ordered ? 1 : 0, note: ordered ? 'Le informazioni seguono l\'ordine del testo.' : 'Le informazioni non seguono l\'ordine del testo.' });
        crit.push({ id: 'con', name: 'Collegamenti', max: 1, score: conns >= Math.max(1, ch.length - 1) ? 1 : 0, note: conns ? `Hai usato ${conns} connettivi.` : 'Mancano parole che collegano le frasi.' });
        const lenOk = tw.length >= lo && tw.length <= hi;
        crit.push({ id: 'len', name: 'Lunghezza', max: 1, score: lenOk ? 1 : (tw.length >= lo * 0.75 && tw.length <= hi * 1.3 ? 0.5 : 0), note: `${tw.length} parole (consigliate ${lo}–${hi}).` });
        crit.push({ id: 'form', name: 'Forma', max: 1, score: (sents.length && !longS.length && /^[A-ZÀ-Ý]/.test(text.trim()) && /[.!?]$/.test(text.trim())) ? 1 : 0.5, note: longS.length ? `${longS.length === 1 ? 'Una frase è molto lunga' : longS.length + ' frasi sono molto lunghe'}: valuta di dividerle.` : 'Frasi di lunghezza adeguata.' });
        const spell = spellCheck(text);
        if (spell.length) { const f = crit.find(c => c.id === 'form'); f.score = Math.max(0, f.score - 0.5); f.note += ` ${spell.length === 1 ? '1 errore di ortografia' : spell.length + ' errori di ortografia'}.`; }
        const total = Math.max(2, Math.min(10, Math.round(crit.reduce((a, c) => a + c.score, 0) * 2) / 2));
        return { crit, total, cover, copied, spell, words: tw.length, lo, hi };
      }

      // ---------------- AI: commenti da insegnante, mai una riscrittura ----------------
      async function aiReview(L, text) {
        const prompt = `Sei un insegnante di italiano della scuola secondaria. Uno studente ha scritto il riassunto di un testo del libro. Valutalo in modo onesto e rispettoso, come faresti con un ragazzo grande.
REGOLE: non riscrivere il riassunto e non scriverne uno tu. Prima di dire che un'idea manca, controlla con attenzione che non sia già scritta nel riassunto, anche con parole diverse. Segnala come errori solo parole che compaiono davvero nel riassunto. Indica solo cosa funziona, cosa manca (riferendoti al testo del libro) e gli errori di ortografia o grammatica, citando la parte sbagliata e la forma corretta.
Restituisci SOLO JSON: {"voto": numero da 1 a 10, "giudizio": "1-2 frasi", "puntiForti": ["..."], "daMigliorare": ["..."], "ideeMancanti": ["idea del libro che manca"], "errori": [{"testo": "parte sbagliata", "correzione": "forma corretta", "motivo": "breve"}]}

TESTO DEL LIBRO:
${String(L.sourceText || (L.sections || []).map(s => s.content).join(' ')).slice(0, 8000)}

RIASSUNTO DELLO STUDENTE:
${text}`;
        const run = async () => {
          const key = window.AlgorAI.effectiveKey();
          if (!key) throw new Error('Nessuna AI disponibile');
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } })
          });
          if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message || 'Errore AI'); }
          const d = await res.json();
          let raw = String(d?.candidates?.[0]?.content?.parts?.[0]?.text || '').replace(/```json|```/g, '');
          const i = raw.indexOf('{'), j = raw.lastIndexOf('}');
          const R = JSON.parse(raw.slice(i, j + 1));
          const arr = x => (Array.isArray(x) ? x : x ? [x] : []).map(v => typeof v === 'string' ? v : v && (v.testo || v.text || JSON.stringify(v))).filter(Boolean);
          // Filtro anti-svista: toglie le "idee mancanti" che in realtà ci sono e i commenti su parole inesistenti
          const tset = new Set(words(text).filter(w => w.length >= 5).map(w => w.slice(0, 5)));
          const already = x => { const ws = words(x).filter(w => w.length >= 5 && !STOP.has(w) && !/^(manca|mancano|includere|inserire|specificare|menzionare|aggiungere|spiegare|indicare|citare|ruolo|fatto|anche|oltre)/.test(w)); return ws.length > 0 && ws.filter(w => tset.has(w.slice(0, 5))).length / ws.length >= 0.75; };
          const quotedOk = x => (String(x).match(/["“«]([^"”»]{2,30})["”»]/g) || []).every(q => norm(text).includes(norm(q.slice(1, -1)).trim()));
          const clean = (a, drop) => arr(a).filter(x => quotedOk(x) && !(drop && already(x)));
          R.puntiForti = clean(R.puntiForti); R.daMigliorare = clean(R.daMigliorare, true); R.ideeMancanti = clean(R.ideeMancanti, true);
          return { voto: Math.max(1, Math.min(10, Number(R.voto) || 0)) || null, giudizio: String(R.giudizio || ''), puntiForti: arr(R.puntiForti).slice(0, 4), daMigliorare: arr(R.daMigliorare).slice(0, 4), ideeMancanti: arr(R.ideeMancanti).slice(0, 4),
            errori: (Array.isArray(R.errori) ? R.errori : []).filter(e => e && e.testo && e.correzione && norm(e.testo).trim() !== norm(e.correzione).trim() && norm(text).includes(norm(e.testo).trim())).slice(0, 8) };
        };
        return window.AlgorAI.provider() ? run() : window.AlgorAI.withProvider('cloud', run);
      }

      // ---------------- Stato e interfaccia ----------------
      const W = { L: null, step: 0, points: [], text: '', report: null, ai: null, history: [], ch: [] };
      const STEPS = ['Scaletta', 'Stesura', 'Revisione'];
      function load(L) {
        const d = loadDrafts()[L.id];
        W.L = L; W.ch = chaptersOf(L);
        Object.assign(W, { step: 0, points: W.ch.map(() => ''), text: '', report: null, ai: null, history: [] });
        if (d) { Object.assign(W, { step: d.step || 0, points: W.ch.map((_, i) => (d.points || [])[i] || ''), text: d.text || '', report: d.report || null, ai: d.ai || null, history: d.history || [] }); }
      }
      const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
      let rec = null;
      function dictate(target, btn) {
        const R = SR(); if (!R) { toast('La dettatura non è supportata da questo browser'); return; }
        if (rec) { try { rec.stop(); } catch(_e){window.VSLog&&VSLog.warn('summary-lab',_e)} return; }
        rec = new R(); rec.lang = 'it-IT'; rec.interimResults = true; rec.continuous = true;
        const base = target.value ? target.value.replace(/\s*$/, ' ') : '';
        let fin = '';
        rec.onresult = e => { let tmp = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += e.results[i][0].transcript + ' '; else tmp += e.results[i][0].transcript; } target.value = base + fin + tmp; target.dispatchEvent(new Event('input', { bubbles: true })); };
        rec.onend = () => { btn.classList.remove('rec'); btn.textContent = '🎤 Detta'; rec = null; };
        rec.onerror = ev => { if (ev.error === 'not-allowed') toast('Consenti l\'uso del microfono per dettare'); };
        btn.classList.add('rec'); btn.textContent = '■ Ferma';
        try { rec.start(); } catch { rec = null; btn.classList.remove('rec'); }
      }
      function stepper() {
        return `<div class="sum-steps">${STEPS.map((s, i) => `<button class="sum-step ${i === W.step ? 'on' : ''} ${i < W.step ? 'done' : ''}" data-go="${i}" ${i > W.step + 1 || (i === 2 && !W.text.trim()) || (i === 1 && !W.points.some(p => p.trim())) ? 'disabled' : ''}><span>${i + 1}</span>${s}</button>`).join('')}</div>`;
      }
      function counter() {
        const [lo, hi] = targetWords(W.L), n = words(W.text).length;
        const pct = Math.min(100, Math.round(n / hi * 100));
        const cls = n < lo ? 'short' : n > hi ? 'long' : 'ok';
        return `<div class="sum-count ${cls}"><div class="sc-bar"><i style="width:${pct}%"></i><b style="left:${Math.round(lo / hi * 100)}%"></b></div><span>${n} parole · obiettivo ${lo}–${hi}</span></div>`;
      }
      function render() {
        const pane = $('pane-summary'); if (!pane || !W.L) return;
        const hasHw = (W.L.homeworkTips || []).some(t => /riassum|riassunt|sintesi/i.test(typeof t === 'string' ? t : t.task));
        let h = `<div class="sum-head"><div><div class="sum-kicker">Laboratorio del riassunto</div><h3>${esc(W.L.topic)}</h3></div>${W.history.length ? `<span class="sum-best">Ultima valutazione: ${W.history[W.history.length - 1].total}/10</span>` : ''}</div>`;
        if (hasHw && W.step === 0 && !W.points.some(Boolean)) h += `<div class="sum-note">La consegna del libro chiede un riassunto. Procedi per fasi: prima la scaletta, poi la stesura, infine la revisione.</div>`;
        h += stepper();
        if (W.step === 0) {
          h += `<p class="sum-intro">Per ogni parte del testo scrivi una o due frasi con l'informazione essenziale. Non serve scrivere bene adesso: conta individuare le idee.</p>`;
          h += W.ch.map((c, i) => `<div class="sum-point">
            <div class="sp-head"><span class="sp-n">${i + 1}</span><div><b>${esc(c.title)}</b><small>${esc(c.guide)}</small></div></div>
            <div class="sp-kws"><span>Parole utili:</span>${c.kws.map(k => `<button class="sum-chip" data-kw="${i}" data-w="${esc(k.w)}">${esc(k.w)}</button>`).join('')}</div>
            <textarea class="form-control sum-ta" data-p="${i}" rows="2" placeholder="L'idea principale di questa parte è…">${esc(W.points[i])}</textarea>
            <div class="sp-tools">${SR() ? `<button class="btn sum-btn" data-dict="p${i}">🎤 Detta</button>` : ''}<button class="btn sum-btn ghost" data-src="${i}">Rileggi questa parte del libro</button></div>
            <div class="sp-src" id="sum-src-${i}" hidden>${esc(c.content)}</div></div>`).join('');
          const n = W.points.filter(p => p.trim()).length;
          h += `<div class="sum-actions"><span class="hint-text">${n} di ${W.ch.length} punti completati</span><button class="btn btn-primary" id="sum-to-draft" ${n ? '' : 'disabled'}>Passa alla stesura →</button></div>`;
        } else if (W.step === 1) {
          h += `<p class="sum-intro">Unisci i punti della scaletta in un testo unico, in terza persona e al presente. Collega le frasi con i connettivi e usa parole tue.</p>
            <div class="sum-bank"><span>Per iniziare:</span>${STARTERS.map(s => `<button class="sum-chip" data-ins="${esc(s)} ">${esc(s)}…</button>`).join('')}</div>
            <div class="sum-bank"><span>Connettivi:</span>${CONNECTORS.map(s => `<button class="sum-chip" data-ins="${esc(s)}, ">${esc(s)}</button>`).join('')}</div>
            <textarea class="form-control sum-ta big" id="sum-text" rows="10" placeholder="Scrivi qui il tuo riassunto…">${esc(W.text)}</textarea>
            <div id="sum-counter">${counter()}</div>
            <div class="sp-tools">${SR() ? `<button class="btn sum-btn" data-dict="text">🎤 Detta</button>` : ''}<button class="btn sum-btn" id="sum-from-points">Inserisci i punti della scaletta</button><button class="btn sum-btn" id="sum-listen">🔊 Ascolta</button></div>
            <details class="sum-outline"><summary>La tua scaletta</summary><ol>${W.points.map((p, i) => `<li><b>${esc(W.ch[i].title)}</b>: ${esc(p) || '<i>vuoto</i>'}</li>`).join('')}</ol></details>
            <div class="sum-actions"><button class="btn" data-go="0">← Scaletta</button><button class="btn btn-primary" id="sum-check" ${W.text.trim() ? '' : 'disabled'}>Verifica il riassunto →</button></div>`;
        } else {
          const R = W.report;
          if (!R) { W.step = 1; return render(); }
          h += `<div class="sum-grade"><div class="sg-score"><b>${R.total}</b><span>/10</span></div><div><b>Valutazione indicativa</b><small>Calcolata confrontando il tuo testo con il libro. Non sostituisce il giudizio dell'insegnante.</small></div></div>
            <table class="sum-rubric"><tbody>${R.crit.map(c => `<tr class="${c.score >= c.max ? 'ok' : c.score > 0 ? 'mid' : 'ko'}"><th>${esc(c.name)}</th><td class="r-sc">${c.score}/${c.max}</td><td>${esc(c.note)}</td></tr>`).join('')}</tbody></table>`;
          const miss = R.cover.filter(c => !c.ok);
          if (miss.length) h += `<div class="sum-box warn"><b>Parti da sviluppare meglio</b><ul>${miss.map(c => `<li><b>${esc(c.title)}</b>: prova a spiegare il ruolo di ${c.miss.slice(0, 3).map(k => `“${esc(k.w)}”`).join(', ')}.</li>`).join('')}</ul></div>`;
          if (R.spell && R.spell.length) h += `<div class="sum-box warn"><b>Ortografia</b><ul>${R.spell.map(e => `<li><s>${esc(e.testo)}</s> → <b>${esc(e.correzione)}</b> <small>(${esc(e.motivo)})</small></li>`).join('')}</ul></div>`;
          if (R.copied.length) h += `<div class="sum-box warn"><b>Passaggi copiati dal libro</b><ul>${R.copied.slice(0, 4).map(c => `<li>“${esc(c)}”</li>`).join('')}</ul><small>Riformula questi passaggi con parole tue: è la parte più importante di un riassunto.</small></div>`;
          h += `<div class="sum-box ai" id="sum-ai">${W.ai ? aiHtml(W.ai) : `<b>Revisione dell'AI</b><p>Commenti da insegnante su contenuto, grammatica e ortografia. L'AI non riscrive il tuo testo.</p><button class="btn btn-primary" id="sum-ai-go">Chiedi la revisione</button>`}</div>`;
          h += `<div class="sum-final"><div class="sum-kicker">Il tuo riassunto</div><div class="sum-final-text">${esc(W.text).replace(/\n/g, '<br>')}</div></div>
            <div class="sum-actions wrap"><button class="btn" id="sum-edit">← Correggi il testo</button><button class="btn" id="sum-copy">Copia</button><button class="btn" id="sum-print">Stampa</button><button class="btn" id="sum-listen">🔊 Ascolta</button>
            <button class="btn" id="sum-ref">Confronta con un riassunto di riferimento</button><button class="btn ghost" id="sum-new">Ricomincia</button></div>
            <div class="sum-box ref" id="sum-ref-box" hidden><b>Riassunto di riferimento</b><p>${esc(W.L.summary || '')}</p><small>Serve solo come confronto: il tuo testo resta il tuo.</small></div>`;
        }
        pane.innerHTML = h;
        wire(pane);
      }
      function aiHtml(A) {
        if (A.error) return `<b>Revisione dell'AI</b><p>${esc(A.error)}</p><button class="btn" id="sum-ai-go">Riprova</button>`;
        return `<b>Revisione dell'AI${A.voto ? ` · ${A.voto}/10` : ''}</b>${A.giudizio ? `<p>${esc(A.giudizio)}</p>` : ''}
          ${A.puntiForti.length ? `<div class="ai-l good"><span>Punti di forza</span><ul>${A.puntiForti.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${A.daMigliorare.length ? `<div class="ai-l"><span>Da migliorare</span><ul>${A.daMigliorare.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${A.ideeMancanti.length ? `<div class="ai-l"><span>Idee del libro che mancano</span><ul>${A.ideeMancanti.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${A.errori.length ? `<div class="ai-l"><span>Errori da correggere</span><ul>${A.errori.map(e => `<li><s>${esc(e.testo)}</s> → <b>${esc(e.correzione)}</b>${e.motivo ? ` <small>(${esc(e.motivo)})</small>` : ''}</li>`).join('')}</ul></div>` : ''}
          <button class="btn sum-btn" id="sum-ai-go">Nuova revisione</button>`;
      }
      function insertAt(ta, str) {
        const s = ta.selectionStart ?? ta.value.length, e = ta.selectionEnd ?? s;
        const before = ta.value.slice(0, s), sep = before && !/\s$/.test(before) ? (/[.!?]$/.test(before.trim()) ? ' ' : ' ') : '';
        ta.value = before + sep + str + ta.value.slice(e);
        const p = (before + sep + str).length; ta.focus(); ta.setSelectionRange(p, p);
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
      function wire(pane) {
        pane.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { W.step = +b.dataset.go; saveDraft(); render(); });
        pane.querySelectorAll('[data-p]').forEach(t => t.oninput = () => { W.points[+t.dataset.p] = t.value; saveDraft(); const n = W.points.filter(p => p.trim()).length; const b = $('sum-to-draft'); if (b) b.disabled = !n; const hs = pane.querySelector('.sum-actions .hint-text'); if (hs) hs.textContent = `${n} di ${W.ch.length} punti completati`; });
        pane.querySelectorAll('[data-kw]').forEach(b => b.onclick = () => insertAt(pane.querySelector(`[data-p="${b.dataset.kw}"]`), b.dataset.w + ' '));
        pane.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { const el = $('sum-src-' + b.dataset.src); el.hidden = !el.hidden; b.textContent = el.hidden ? 'Rileggi questa parte del libro' : 'Nascondi il testo del libro'; });
        pane.querySelectorAll('[data-dict]').forEach(b => b.onclick = () => dictate(b.dataset.dict === 'text' ? $('sum-text') : pane.querySelector(`[data-p="${b.dataset.dict.slice(1)}"]`), b));
        const ta = $('sum-text');
        if (ta) {
          ta.oninput = () => { W.text = ta.value; saveDraft(); $('sum-counter').innerHTML = counter(); $('sum-check').disabled = !W.text.trim(); };
          pane.querySelectorAll('[data-ins]').forEach(b => b.onclick = () => insertAt(ta, b.dataset.ins));
          $('sum-from-points').onclick = () => { const txt = W.points.map(p => p.trim()).filter(Boolean).map(p => /[.!?]$/.test(p) ? p : p + '.').join(' '); if (!txt) return; ta.value = ta.value.trim() ? ta.value.trim() + '\n' + txt : txt; ta.dispatchEvent(new Event('input')); };
          $('sum-check').onclick = () => { W.report = analyse(W.L, W.text); W.ai = null; W.history.push({ at: Date.now(), total: W.report.total, words: W.report.words }); W.history = W.history.slice(-10); W.step = 2; saveDraft(); render(); persist(); };
        }
        if ($('sum-to-draft')) $('sum-to-draft').onclick = () => { W.step = 1; if (!W.text.trim()) W.text = ''; saveDraft(); render(); };
        if ($('sum-listen')) $('sum-listen').onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(W.text); u.lang = 'it-IT'; u.rate = 0.95; speechSynthesis.speak(u); } catch { toast('Lettura non disponibile'); } };
        if ($('sum-edit')) $('sum-edit').onclick = () => { W.step = 1; saveDraft(); render(); };
        if ($('sum-copy')) $('sum-copy').onclick = async () => { try { await navigator.clipboard.writeText(W.text); toast('Riassunto copiato'); } catch { toast('Copia non riuscita'); } };
        if ($('sum-print')) $('sum-print').onclick = printSummary;
        if ($('sum-ref')) $('sum-ref').onclick = () => { const b = $('sum-ref-box'); b.hidden = !b.hidden; };
        if ($('sum-new')) $('sum-new').onclick = () => { if (!confirm('Ricominciare il riassunto da capo? La bozza attuale verrà cancellata.')) return; Object.assign(W, { step: 0, points: W.ch.map(() => ''), text: '', report: null, ai: null }); saveDraft(); render(); };
        if ($('sum-ai-go')) $('sum-ai-go').onclick = async () => {
          const b = $('sum-ai-go'); b.disabled = true; b.innerHTML = '<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> Revisione in corso… (fino a 1 minuto)';
          try { W.ai = await aiReview(W.L, W.text); }
          catch (e) { console.warn(e); W.ai = { error: navigator.onLine === false ? 'Serve internet per la revisione dell\'AI.' : 'L\'AI adesso non risponde. Riprova tra poco.' }; }
          saveDraft(); persist(); if (W.step === 2) render();
        };
      }
      // Salva il riassunto dentro la lezione (visibile anche nell'archivio)
      function persist() {
        const L = S().getLessons().find(x => x.id === W.L.id); if (!L) return;
        L.userSummary = { text: W.text, total: W.report && W.report.total, ai: W.ai && W.ai.voto, at: Date.now() };
        S().storeLessons(S().getLessons().map(x => x.id === L.id ? L : x));
      }
      function printSummary() {
        const w = window.open('', '_blank'); if (!w) { toast('Consenti le finestre popup per stampare'); return; }
        const R = W.report;
        w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Riassunto · ${esc(W.L.topic)}</title><style>body{font-family:Georgia,serif;max-width:700px;margin:40px auto;line-height:1.7;color:#111;padding:0 20px}h1{font-size:22px;margin:0}small{color:#555}p{font-size:17px;text-align:justify}table{border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:13px;margin-top:24px}td,th{border:1px solid #ccc;padding:6px;text-align:left}</style></head><body>
          <h1>Riassunto: ${esc(W.L.topic)}</h1><small>${new Date().toLocaleDateString('it-IT')}${W.L.unit ? ' · ' + esc(W.L.unit) : ''}</small>
          <p>${esc(W.text).replace(/\n/g, '</p><p>')}</p>
          ${R ? `<table><tr><th>Criterio</th><th>Punti</th><th>Nota</th></tr>${R.crit.map(c => `<tr><td>${esc(c.name)}</td><td>${c.score}/${c.max}</td><td>${esc(c.note)}</td></tr>`).join('')}<tr><th>Totale indicativo</th><th>${R.total}/10</th><td></td></tr></table>` : ''}
          <script>setTimeout(()=>print(),300)<\/script>
</body></html>`);
        w.document.close();
      }

      // ---------------- Aggancio alla lezione ----------------
      window.addEventListener('am:lesson-open', e => { if (rec) try { rec.stop(); } catch(_e){window.VSLog&&VSLog.warn('summary-lab',_e)} load(e.detail); render(); });
      window.addEventListener('am:lesson-pane', e => { if (e.detail.pane === 'summary') render(); });
      // Se il compito chiede un riassunto, lo segnala nella lezione
      window.addEventListener('am:lesson-open', e => {
        const L = e.detail;
        const hw = (L.homeworkTips || []).some(t => /riassum|riassunt|sintesi/i.test(typeof t === 'string' ? t : t.task));
        const pane = $('pane-lesson'); if (!pane) return;
        const d = document.createElement('div'); d.className = 'sum-cta';
        d.innerHTML = `<div><b>${hw ? 'Il compito chiede un riassunto' : 'Vuoi scrivere il riassunto?'}</b><span>${hw ? 'Il laboratorio ti guida dalla scaletta alla revisione, senza scriverlo al posto tuo.' : 'Scaletta, stesura e revisione con valutazione.'}</span></div><button class="btn btn-primary">Apri il laboratorio</button>`;
        d.querySelector('button').onclick = () => openLab();
        if (hw) pane.prepend(d);
      });
      function openLab(L) {
        if (L) { window.__vsView = 'summary'; try { S().openLesson(L); } finally { window.__vsView = null; } }
        document.querySelector('.lesson-tab[data-pane="summary"]').click();
        const mb = $('lesson-to-map'); if (mb) mb.style.display = document.body.classList.contains('kids-on') ? 'none' : '';   // 1.0.11: per i bambini la mappa si fa con «A mano»
      }
      window.AlgorSummary = { analyse, chaptersOf, open: openLab, get state() { return W; } };
    })();
