/* Vortex Study v26 — modulo: Scanner OCR (refactor materia + multi-pagina), riconoscimento materia, creazione lezione */
/**
     * ============================================================================
     * 12. SCANNER OCR → RICONOSCIMENTO MATERIA → LEZIONE CON ANEDDOTI E QUIZ
     * ============================================================================
     * - OCR: Gemini Vision (se c'è la API key) oppure Tesseract.js nel browser (ita+eng)
     * - Materia: classificatore a parole chiave pesate + indizi strutturali (date, formule, inglese)
     * - Lezione: Gemini (JSON strutturato) oppure motore locale offline
     */
    (function setupScanner() {

      // Dati (materie, aneddoti, curiosità, stopword) in vs/modules/scanner-data.js — caricato prima di questo file.
      if (!window.VSScanData) throw new Error('Scanner: manca vs/modules/scanner-data.js');
      const { SUBJECTS, ANECDOTES, TOPIC_CURIOSITIES, STOPWORDS } = window.VSScanData;
      // Logica di analisi/creazione lezioni in vs/modules/scanner-logic.js (caricato prima di questo file).
      if (!window.VSScanLogic) throw new Error('Scanner: manca vs/modules/scanner-logic.js');
      const { LESSONS_KEY, TESSERACT_CDN, $, shuffle, cap, sourceImage, loadImage, preprocess, loadTesseract, trimLine, pageWords, scanClassify, timedFetch, cleanOcr, aiCorrect, detectSubject, detectLevel, guessTopic, detectGrammarExercise, detectMathExercise, renderSubjectBadge, splitSentences, extractKeywords, scoreSentences, extractDefinitions, makeQuizLocal, unifySections, pickLocalFacts, ensureFacts, parseAiLesson, cleanScheme, finishAiLesson, fuseLessons, normW, groundLesson, dSplit, dToks, dSim, dJac, dSame, condense, dedupeLesson, balanceQuiz, repeatsIn, fillUnitPickers, gHash, gTimeout, qualityGate, renderQuiz, lessonAsText, isCloze, getLessons } = window.VSScanLogic;
      // ------------------------------------------------------------------
      // Stato scanner
      // ------------------------------------------------------------------
      const scan = { images: [], text: '', subjectKey: null, ranking: [], lesson: null, speaking: false };

      const esc = window.VSEsc;
      const getApiKey = () => window.AlgorAI.effectiveKey();
      // v18.8: ordine di visualizzazione delle risposte, mescolato a ogni schermata (prima la giusta era quasi sempre la prima).
      // ord[posizione mostrata] = indice originale in q.options: i dati salvati e q.answer restano invariati. Vero/Falso resta fisso.
      const OPT_ORD = new WeakMap();
      window.AlgorMix = { order(q, fresh) {
        const n = q.options.length; let o = OPT_ORD.get(q);
        if (!o || o.length !== n || fresh) {
          o = Array.from({ length: n }, (_, i) => i);
          const vf = n === 2 && /^vero$/i.test(String(q.options[0]).trim()) && /^falso$/i.test(String(q.options[1]).trim());
          if (!vf) for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
          OPT_ORD.set(q, o);
        }
        return o;
      } };

      // Popola selettore materia
      const sel = $('subject-override');
      sel.innerHTML = Object.entries(SUBJECTS).map(([k, s]) => `<option value="${k}">${s.icon} ${s.name}</option>`).join('');

      // ------------------------------------------------------------------
      // Navigazione step
      // ------------------------------------------------------------------
      function goStep(n) {
        [1, 2, 3].forEach(i => $('scan-step-' + i).classList.toggle('active', i === n));
        $('scan-pane-1').style.display = n === 1 ? 'flex' : 'none';
        $('scan-pane-2').style.display = n === 2 ? 'flex' : 'none';
        $('scan-run-ocr').style.display = n === 1 ? '' : 'none';
        $('scan-make-lesson').style.display = n === 2 ? '' : 'none';
        $('scan-back').style.display = n === 2 ? '' : 'none';
        if (n === 2) { $('scan-topic').dataset.touched = ''; fillUnitPickers(sel.value); }
      }

      function openScanner() {
        goStep(1);
        renderRecent();
        $('modal-scan').classList.add('open');
      }
      function closeScanModal() {
        try { const m = $('modal-scan'); if (m) m.classList.remove('open'); } catch(e){window.VSLog&&VSLog.warn('scanner',e)}
      }

      // ------------------------------------------------------------------
      // Gestione immagini
      // ------------------------------------------------------------------
      async function addFiles(files) {
        const list = [...files];
        for (const f of list) {
          if (f.type.startsWith('image/')) {
            const it = { file: f, url: URL.createObjectURL(f) };
            scan.images.push(it);
            loadImage(it.url).then(img => { it.warn = window.VSEnhance ? VSEnhance.check(img) : ''; if (it.warn && scan.images.includes(it)) { renderThumbs(); VSApp.toast(it.warn); } }).catch(() => {});
          } else if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '')) {
            try {
              if (!window.pdfjsLib) { VSApp.toast('Supporto PDF non disponibile'); continue; }
              VSApp.toast('Carico PDF: ' + (f.name || 'documento') + '…');
              const buf = await f.arrayBuffer();
              const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
              const n = Math.min(pdf.numPages, 40); // limite pratico
              for (let p = 1; p <= n; p++) {
                const page = await pdf.getPage(p);
                const scale = 2; // buona risoluzione per OCR
                const vp = page.getViewport({ scale });
                const canvas = document.createElement('canvas');
                canvas.width = vp.width; canvas.height = vp.height;
                await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.92));
                if (!blob) continue;
                const pageFile = new File([blob], (f.name || 'pdf').replace(/\.pdf$/i, '') + '-p' + p + '.jpg', { type: 'image/jpeg' });
                const it = { file: pageFile, url: URL.createObjectURL(pageFile), fromPdf: true, pdfPage: p };
                scan.images.push(it);
                loadImage(it.url).then(img => { it.warn = window.VSEnhance ? VSEnhance.check(img) : ''; if (it.warn && scan.images.includes(it)) { renderThumbs(); } }).catch(() => {});
              }
              VSApp.toast(n + (n === 1 ? ' pagina' : ' pagine') + ' dal PDF pronte');
            } catch (err) {
              console.warn(err);
              VSApp.toast('Impossibile leggere il PDF: ' + (err && err.message ? err.message : 'errore'));
            }
          }
        }
        renderThumbs();
      }

      function renderThumbs() {
        const box = $('scan-thumbs');
        box.innerHTML = scan.images.map((im, i) => `
          <div class="scan-thumb"><img src="${im.preview || im.url}" alt="Pagina ${i + 1}" /><span class="pg">Pag. ${i + 1}${im.crop ? ' · ritagliata' : ''}${im.warn ? ' ⚠️' : ''}</span>
          <button data-rm="${i}" title="Rimuovi" aria-label="Rimuovi pagina ${i + 1}">✕</button>
          <button class="th-edit" data-ed="${i}" title="Ritaglia e ruota" aria-label="Ritaglia e ruota pagina ${i + 1}">✂ Ritaglia</button>
          ${scan.images.length > 1 ? `<span class="th-mv"><button type="button" data-mv="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Sposta la pagina ${i + 1} prima">◀</button><button type="button" data-mv="${i}" data-dir="1" ${i === scan.images.length - 1 ? 'disabled' : ''} aria-label="Sposta la pagina ${i + 1} dopo">▶</button></span>` : ''}</div>`).join('');
        // 41.5: l'ordine delle pagine è quello in cui le inserisci (e si può cambiare): è lo stesso in cui vengono lette e unite
        box.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => {
          const i = +b.dataset.mv, j = i + (+b.dataset.dir);
          if (j < 0 || j >= scan.images.length) return;
          const t = scan.images[i]; scan.images[i] = scan.images[j]; scan.images[j] = t; renderThumbs();
        }));
        box.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
          const i = +b.dataset.rm;
          URL.revokeObjectURL(scan.images[i].url);
          scan.images.splice(i, 1);
          renderThumbs();
        }));
        box.querySelectorAll('[data-ed]').forEach(b => b.addEventListener('click', () => openCropper(+b.dataset.ed)));
        $('scan-run-ocr').disabled = scan.images.length === 0;
        $('scan-run-ocr').textContent = scan.images.length > 1 ? `Riconosci testo (${scan.images.length} pagine)` : 'Riconosci testo';
        $('scan-tips').style.display = scan.images.length ? '' : 'none';
      }

      // ------------------------------------------------------------------
      // Ritaglio e rotazione della foto (per inquadrare solo il compito)
      // ------------------------------------------------------------------
      const crop = { i: -1, rot: 0, rect: null, img: null };
      async function openCropper(i) {
        const im = scan.images[i]; crop.i = i; crop.rot = im.rot || 0;
        crop.img = await loadImage(im.url);
        crop.rect = im.crop ? { ...im.crop } : { x: 0.04, y: 0.04, w: 0.92, h: 0.92 };
        $('scan-crop').classList.add('show'); drawCrop();
      }
      function cropCanvasSize() {
        const r = crop.rot % 180 ? [crop.img.height, crop.img.width] : [crop.img.width, crop.img.height];
        const box = $('crop-stage').getBoundingClientRect();
        const k = Math.min((box.width || 320) / r[0], (Math.max(240, box.height) || 400) / r[1]);
        return [Math.round(r[0] * k), Math.round(r[1] * k)];
      }
      function drawCrop() {
        const c = $('crop-canvas'), [W, H] = cropCanvasSize(); c.width = W; c.height = H;
        const ctx = c.getContext('2d'); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(crop.rot * Math.PI / 180);
        const dw = crop.rot % 180 ? H : W, dh = crop.rot % 180 ? W : H; ctx.drawImage(crop.img, -dw / 2, -dh / 2, dw, dh); ctx.restore();
        const r = crop.rect, f = $('crop-frame');
        f.style.left = (c.offsetLeft + r.x * W) + 'px'; f.style.top = (c.offsetTop + r.y * H) + 'px';
        f.style.width = (r.w * W) + 'px'; f.style.height = (r.h * H) + 'px';
      }
      (function wireCropper() {
        let drag = null;
        const frame = $('crop-frame');
        frame.addEventListener('pointerdown', e => {
          e.preventDefault(); frame.setPointerCapture(e.pointerId);
          drag = { mode: e.target.dataset.h || 'move', x: e.clientX, y: e.clientY, r: { ...crop.rect } };
        });
        frame.addEventListener('pointermove', e => {
          if (!drag) return;
          const c = $('crop-canvas'), dx = (e.clientX - drag.x) / c.width, dy = (e.clientY - drag.y) / c.height, r = { ...drag.r }, m = drag.mode, min = 0.08;
          if (m === 'move') { r.x = Math.min(1 - r.w, Math.max(0, r.x + dx)); r.y = Math.min(1 - r.h, Math.max(0, r.y + dy)); }
          else {
            if (m.includes('w')) { const nx = Math.min(r.x + r.w - min, Math.max(0, r.x + dx)); r.w += r.x - nx; r.x = nx; }
            if (m.includes('e')) r.w = Math.min(1 - r.x, Math.max(min, r.w + dx));
            if (m.includes('n')) { const ny = Math.min(r.y + r.h - min, Math.max(0, r.y + dy)); r.h += r.y - ny; r.y = ny; }
            if (m.includes('s')) r.h = Math.min(1 - r.y, Math.max(min, r.h + dy));
          }
          crop.rect = r; drawCrop();
        });
        const end = () => { drag = null; };
        frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);
        $('crop-rot-l').onclick = () => { crop.rot = (crop.rot + 270) % 360; crop.rect = { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }; drawCrop(); };
        $('crop-rot-r').onclick = () => { crop.rot = (crop.rot + 90) % 360; crop.rect = { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }; drawCrop(); };
        $('crop-reset').onclick = () => { crop.rect = { x: 0, y: 0, w: 1, h: 1 }; drawCrop(); };
        $('crop-cancel').onclick = () => $('scan-crop').classList.remove('show');
        $('crop-apply').onclick = () => {
          const im = scan.images[crop.i]; im.rot = crop.rot;
          const r = crop.rect; im.crop = (r.w > 0.985 && r.h > 0.985) ? null : r;
          $('scan-crop').classList.remove('show');
          sourceImage(im).then(src => {
            const k = Math.min(1, 240 / Math.max(src.width, src.height)), c = document.createElement('canvas');
            c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
            im.preview = c.toDataURL('image/jpeg', 0.8); renderThumbs();
          });
        };
        window.addEventListener('resize', () => { if ($('scan-crop').classList.contains('show')) drawCrop(); });
      })();
      // Foto con rotazione e ritaglio applicati


      // ------------------------------------------------------------------
      // Pre-elaborazione OCR avanzata (tutto nel browser, senza librerie):
      // 1) rimozione ombre e luce non uniforme (stima dello sfondo)
      // 2) raddrizzamento automatico (ricerca dell'angolo delle righe)
      // 3) scala ottimale del testo per Tesseract (altezza riga ~ 40 px)
      // 4) variante binarizzata Sauvola per foto difficili
      // ------------------------------------------------------------------
      let OCRP_TARGET = 32;
      const OCRP = (() => {
        function toGray(ctx, w, h) {
          const d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
          for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          return g;
        }
        function boxBlur(src, w, h, r) {
          const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
          for (let y = 0; y < h; y++) { let s = 0, o = y * w; for (let x = -r; x <= r; x++) s += src[o + Math.min(w - 1, Math.max(0, x))];
            for (let x = 0; x < w; x++) { tmp[o + x] = s / (2 * r + 1); s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
          for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
            for (let y = 0; y < h; y++) { out[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
          return out;
        }
        function maxFilter(src, w, h, r) {
          const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, src[y * w + k]); tmp[y * w + x] = m; }
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, tmp[k * w + x]); out[y * w + x] = m; }
          return out;
        }
        // Normalizza lo sfondo: divide per la luminosità locale della carta
        function flatten(g, w, h) {
          const f = 8, sw = Math.max(1, Math.ceil(w / f)), sh = Math.max(1, Math.ceil(h / f)), sm = new Float32Array(sw * sh);
          for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
            let s = 0, n = 0;
            for (let yy = y * f; yy < Math.min(h, y * f + f); yy++) for (let xx = x * f; xx < Math.min(w, x * f + f); xx++) { s += g[yy * w + xx]; n++; }
            sm[y * sw + x] = s / n;
          }
          const bg = boxBlur(maxFilter(sm, sw, sh, 4), sw, sh, 5);
          const out = new Float32Array(w * h);
          for (let y = 0; y < h; y++) {
            const fy = Math.min(sh - 1.001, Math.max(0, y / f - 0.5)), y0 = fy | 0, ty = fy - y0;
            for (let x = 0; x < w; x++) {
              const fx = Math.min(sw - 1.001, Math.max(0, x / f - 0.5)), x0 = fx | 0, tx = fx - x0, i = y0 * sw + x0;
              const b = (bg[i] * (1 - tx) + bg[i + 1 < sm.length ? i + 1 : i] * tx) * (1 - ty) + (bg[i + sw < sm.length ? i + sw : i] * (1 - tx) + bg[i + sw + 1 < sm.length ? i + sw + 1 : i] * tx) * ty;
              let v = (g[y * w + x] / Math.max(30, b)) * 255;
              v = v >= 232 ? 255 : v * 1.06; // carta bianca, inchiostro più scuro
              out[y * w + x] = Math.min(255, v);
            }
          }
          return out;
        }
        // Angolo delle righe di testo: massimizza la "nitidezza" del profilo orizzontale
        function findSkew(g, w, h) {
          const th = 128, pts = [];
          let total = 0; for (let i = 0; i < g.length; i++) if (g[i] < th) total++;
          const keepP = Math.min(1, 60000 / Math.max(1, total)); let seed = 7;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y * w + x] < th) { seed = (seed * 16807) % 2147483647; if (seed / 2147483647 < keepP) pts.push(x, y); }
          if (pts.length < 200) return { angle: 0, lineH: 0 };
          const score = deg => {
            const a = deg * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), bins = new Float64Array(Math.ceil(h + w) + 2), off = w;
            for (let i = 0; i < pts.length; i += 2) bins[Math.round(pts[i + 1] * c - pts[i] * s) + off]++;
            let sc = 0; for (let i = 1; i < bins.length; i++) { const d = bins[i] - bins[i - 1]; sc += d * d; } return sc;
          };
          let best = 0, bs = -1;
          for (let a = -20; a <= 20; a += 1) { const s = score(a); if (s > bs) { bs = s; best = a; } }
          let fine = best;
          for (let a = best - 1; a <= best + 1.001; a += 0.1) { const s = score(a); if (s > bs) { bs = s; fine = a; } }
          return { angle: fine };
        }
        // Altezza tipica delle righe (per scegliere lo zoom giusto)
        function sauvola(g, w, h, r, k = 0.25) {
          const W = w + 1, S = new Float64Array(W * (h + 1)), S2 = new Float64Array(W * (h + 1)), out = new Uint8ClampedArray(w * h);
          for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { const v = g[y * w + x]; a += v; b += v * v; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + a; S2[(y + 1) * W + x + 1] = S2[y * W + x + 1] + b; } }
          for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
            for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), n = (y1 - y0) * (x1 - x0);
              const s = S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0], s2 = S2[y1 * W + x1] - S2[y0 * W + x1] - S2[y1 * W + x0] + S2[y0 * W + x0];
              const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m)), t = m * (1 + k * (sd / 128 - 1));
              out[y * w + x] = g[y * w + x] > t || g[y * w + x] > 225 ? 255 : 0; } }
          return out;
        }
        // Componenti connesse: tiene solo i segni grandi come lettere (via bordi pagina, macchie, figure)
        function letterFilter(ink, w, h) {
          const lab = new Int32Array(w * h), stack = new Int32Array(w * h), heights = [];
          const maxW = w * 0.25, maxH = h * 0.08; let id = 0;
          for (let s0 = 0; s0 < ink.length; s0++) {
            if (ink[s0] || lab[s0]) continue;
            id++; let sp = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, touch = false; stack[sp++] = s0; lab[s0] = id;
            const members = [];
            while (sp) {
              const p = stack[--sp], x = p % w, y = (p / w) | 0; members.push(p); n++;
              if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
              if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touch = true;
              if (x > 0 && !ink[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
              if (x < w - 1 && !ink[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
              if (y > 0 && !ink[p - w] && !lab[p - w]) { lab[p - w] = id; stack[sp++] = p - w; }
              if (y < h - 1 && !ink[p + w] && !lab[p + w]) { lab[p + w] = id; stack[sp++] = p + w; }
            }
            const bw = x1 - x0 + 1, bh = y1 - y0 + 1, fill = n / (bw * bh);
            const bad = touch || bw > maxW || bh > maxH || (bw > 24 && bh > 24 && fill > 0.85) || (Math.max(bw, bh) > 30 && fill < 0.06);
            if (bad) for (const p of members) ink[p] = 255;
            else if (bh >= 4 && n >= 6) heights.push(bh);
          }
          heights.sort((a, b) => a - b);
          return heights.length > 20 ? heights[Math.floor(heights.length * 0.6)] : 0;
        }
        function grayToCanvas(g, w, h) {
          const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'), id = ctx.createImageData(w, h), d = id.data;
          for (let i = 0, j = 0; j < g.length; i += 4, j++) { d[i] = d[i + 1] = d[i + 2] = g[j]; d[i + 3] = 255; }
          ctx.putImageData(id, 0, 0); return c;
        }
        async function prepare(img, opts = {}) {
          const rot = ((opts.rotate || 0) % 360 + 360) % 360;
          // 1. disegno con rotazione manuale (90°) e lato lungo max 2200 px
          const sw0 = rot % 180 ? img.height : img.width, sh0 = rot % 180 ? img.width : img.height;
          let r = Math.min(1, 2200 / Math.max(sw0, sh0));
          let w = Math.round(sw0 * r), h = Math.round(sh0 * r);
          let c = document.createElement('canvas'); c.width = w; c.height = h; let ctx = c.getContext('2d');
          ctx.translate(w / 2, h / 2); ctx.rotate(rot * Math.PI / 180);
          const dw = rot % 180 ? h : w, dh = rot % 180 ? w : h; ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
          // 2. ombre via + mappa dell'inchiostro (Sauvola): le zone grigie uniformi diventano carta bianca
          const g = flatten(toGray(ctx, w, h), w, h);
          const ink = sauvola(g, w, h, Math.max(10, Math.round(Math.min(w, h) / 70)), 0.15);
          const charH = letterFilter(ink, w, h);
          const near = new Uint8Array(w * h), R = 3;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!ink[y * w + x]) {
            for (let yy = Math.max(0, y - R); yy <= Math.min(h - 1, y + R); yy++) for (let xx = Math.max(0, x - R); xx <= Math.min(w - 1, x + R); xx++) near[yy * w + xx] = 1;
          }
          for (let i = 0; i < g.length; i++) if (!near[i]) g[i] = 255;
          // 3. raddrizza (angolo calcolato sui soli segni d'inchiostro)
          const { angle } = findSkew(ink, w, h);
          const gc = grayToCanvas(g, w, h);
          const a = Math.abs(angle) > 0.3 ? -angle * Math.PI / 180 : 0;
          const cw = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
          const RW = Math.round(w * cw + h * sn), RH = Math.round(w * sn + h * cw);
          const rc = document.createElement('canvas'); rc.width = RW; rc.height = RH; const rctx = rc.getContext('2d');
          rctx.fillStyle = '#fff'; rctx.fillRect(0, 0, RW, RH); rctx.translate(RW / 2, RH / 2); rctx.rotate(a); rctx.drawImage(gc, -w / 2, -h / 2);
          // 4. zoom: lettere alte circa TARGET px, la misura preferita da Tesseract
          const lh = charH;
          let scale = lh ? Math.min(3, Math.max(0.5, (OCRP_TARGET) / lh)) : 1;
          if (Math.max(RW, RH) * scale > 4400) scale = 4400 / Math.max(RW, RH);
          const W = Math.round(RW * scale), H = Math.round(RH * scale);
          c = document.createElement('canvas'); c.width = W; c.height = H; ctx = c.getContext('2d');
          ctx.imageSmoothingQuality = 'high'; ctx.drawImage(rc, 0, 0, W, H);
          const info = { angle: +angle.toFixed(1), lineH: lh, scale: +scale.toFixed(2) };
          if (opts.variant !== 'bin') return { canvas: c, info };
          const g2 = toGray(ctx, W, H), b = sauvola(g2, W, H, 24, 0.3);
          const g3 = new Float32Array(b.length); for (let i = 0; i < b.length; i++) g3[i] = b[i];
          return { canvas: grayToCanvas(g3, W, H), info };
        }
        return { prepare, set target(v) { OCRP_TARGET = v; } };
      })();

      window.__OCRP = OCRP;
      // Ridimensiona (usato per l'OCR con AI, che preferisce la foto originale)

      function setProgress(pct, label) {
        $('scan-progress').classList.add('show');
        $('scan-progress-fill').style.width = Math.round(pct) + '%';
        if (label) $('scan-progress-label').textContent = label;
      }


      const SHORT_OK = new Set(['a','e','è','i','o','il','lo','la','le','gli','un','di','da','in','con','su','per','tra','fra','al','ai','del','nel','sul','dal','col','ma','se','si','ci','vi','ne','mi','ti','è','ed','ad','od','no','sì','né','ho','ha','va','fa','sa','re','tu','io','noi','voi','uno','una','the','an','of','to','is','it','be','we','he','do','my','me','on','at','or','and','are','you','was','its','can','new','one','two']);
      const COMMON_IT = 'il lo la le gli un una uno di da in con su per tra fra del della dello delle degli dei nel nella nelle negli nei al alla alle agli ai dal dalla sul sulla che chi non come anche più molto sono era erano essere avere ha hanno questo questa quello quella quando dove perché pianta piante animali animale acqua aria terra luce sole città impero guerra popolo storia numero numeri frazione frazioni parte parti tempo anni anno secolo secoli primo prima poi dopo ogni tutti tutte tutto grande piccolo verbo nome frase frasi esercizi esercizio rispondi domande scrivi completa calcola leggi osserva spiega indica sottolinea'.split(' ');
      // Errori tipici dell'OCR: lettere che si somigliano
      const CONFUSE = [['l','i'],['i','l'],['rn','m'],['m','rn'],['cl','d'],['d','cl'],['0','o'],['1','l'],['1','i'],['ii','u'],['u','ii'],['li','h'],['h','li'],['c','e'],['e','c'],['n','u'],['u','n'],['f','t'],['t','f'],['vv','w'],['é','è'],['è','é']];
      function vocabFix(text) {
        const words = text.toLowerCase().match(/[a-zà-ú0-9]+/g) || [], freq = new Map();
        for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
        for (const w of COMMON_IT) freq.set(w, (freq.get(w) || 0) + 2);
        const fix = new Map();
        for (const [w, f] of freq) {
          if (w.length < 4 || f > 2) continue;
          let best = null, bf = f;
          for (const [a, b] of CONFUSE) {
            let i = w.indexOf(a);
            while (i !== -1) { const v = w.slice(0, i) + b + w.slice(i + a.length), vf = freq.get(v) || 0; if (vf > bf) { best = v; bf = vf; } i = w.indexOf(a, i + 1); }
          }
          if (best && bf >= 2) fix.set(w, best);
        }
        if (!fix.size) return text;
        return text.replace(/[A-Za-zÀ-Úà-ú0-9]+/g, m => {
          const r = fix.get(m.toLowerCase()); if (!r) return m;
          return m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? r[0].toUpperCase() + r.slice(1) : r;
        });
      }
      // Toglie i "rimasugli" ai bordi della riga (trattini, virgolette, lettere isolate)
      // 42.9at — IMPAGINAZIONE: spezza le righe incollate tra colonne, toglie la pagina accanto, ricompone nell'ordine di lettura

      // Tiene solo le righe credibili: via macchie, bordi del libro e ombre lette come lettere
      function goodLines(data) {
        const lines = (data.lines || []);
        if (!lines.length) return { text: data.text || '', conf: data.confidence || 0 };
        const keep = []; let cs = 0, cn = 0;
        for (const ln of lines) {
          let ws = (ln.words || []).slice();
          while (ws.length > 1 && (ws[0].confidence || 0) < 55 && !/^\d+[.)]?$/.test(ws[0].text)) ws.shift();
          while (ws.length > 1 && (ws[ws.length - 1].confidence || 0) < 55 && !/^[=?]$/.test(ws[ws.length - 1].text)) ws.pop();
          const raw = ws.length ? ws.map(w => w.text).join(' ') : (ln.text || '');
          const t = trimLine(raw.trim()); if (!t) continue;
          const letters = (t.match(/[a-zà-úA-ZÀ-Ú]/g) || []).length, digits = (t.match(/\d/g) || []).length;
          const words = (ln.words || []).filter(w => /[a-zà-ú]{2,}/i.test(w.text));
          const realWords = t.split(/\s+/).filter(w => /^[«"(“'‘]?[a-zà-úA-ZÀ-Ú][a-zà-ú'’]{2,}[.,;:!?»”)]*$/.test(w) && /[aeiouàèéìòù]/i.test(w) || SHORT_OK.has(w.toLowerCase().replace(/[^a-zà-ú']/g, ''))).length;
          const toks = t.split(/\s+/).length;
          const conf = ln.confidence || 0;
          const junk = (letters + digits) / Math.max(1, t.replace(/\s/g, '').length) < 0.6;
          const isNumbered = /^\d+[.)]\s+\S/.test(t) || /^\d+\s*[/+\-x×:=]/.test(t);
          if (conf < 35 && !isNumbered) continue;
          if (junk && !isNumbered && digits < 3) continue;
          if (letters < 3 && !(digits && conf > 70) ) continue;
          if (realWords === 0 && !isNumbered && conf < 80) continue;
          const heading = /^[A-ZÀ-Úa-zà-ú][a-zà-ú']{3,}( [a-zà-ú']{2,}){0,3}[.,;:!?]?$/.test(t) || /^[A-ZÀ-Ú\s']{5,}$/.test(t);
          if (letters < 12 && conf < (heading ? 40 : 60) && !isNumbered) continue;
          if (!isNumbered && toks >= 3 && realWords / toks < 0.4 && conf < 85) continue;
          keep.push(t); cs += conf * t.length; cn += t.length;
        }
        return { text: keep.join('\n'), conf: cn ? cs / cn : 0, kept: keep.length, total: lines.length };
      }

      async function ocrWithTesseract() {
        setProgress(3, 'Carico il motore OCR...');
        await loadTesseract();
        const n = scan.images.length;
        let current = 0, phase = '';
        const worker = await Tesseract.createWorker('ita+eng', 1, {
          logger: m => {
            if (m.status === 'recognizing text') {
              setProgress(10 + ((current + m.progress) / n) * 88, `Leggo la pagina ${current + 1} di ${n}${phase}... ${Math.round(m.progress * 100)}%`);
            } else if (m.status && m.status.includes('load')) {
              setProgress(6, 'Scarico il dizionario italiano (solo la prima volta)...');
            }
          }
        });
        await worker.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' });
        const out = []; scan.ocrInfo = [];
        try {
          for (current = 0; current < n; current++) {
            let img = await sourceImage(scan.images[current]);
            try { img = window.VSEnhance.dewarp(img); } catch(e){window.VSLog&&VSLog.warn('scanner',e)} // pagine curve o di sbieco
            const rotate = 0;
            setProgress(8 + (current / n) * 88, `Raddrizzo e pulisco la pagina ${current + 1}...`);
            phase = '';
            const A = await OCRP.prepare(img, { rotate });
            const dA = (await worker.recognize(A.canvas)).data; dA.width = A.canvas.width;
            let best = goodLines(pageWords(dA)); best.v = 'gray';
            // Foto difficile? Riprovo con la versione in bianco e nero ad alto contrasto
            if (best.conf < 80 || best.kept < 3) {
              phase = ' (secondo tentativo)';
              const B = await OCRP.prepare(img, { rotate, variant: 'bin' });
              const dB = (await worker.recognize(B.canvas)).data; dB.width = B.canvas.width;
              const r2 = goodLines(pageWords(dB)); r2.v = 'bin';
              if (r2.conf * Math.sqrt(r2.text.length + 1) > best.conf * Math.sqrt(best.text.length + 1)) best = r2;
            }
            scan.ocrInfo.push({ ...A.info, conf: Math.round(best.conf), variant: best.v });
            out.push(best.text);
          }
        } finally {
          await worker.terminate();
        }
        return vocabFix(out.join('\n\n'));
      }

      async function ocrWithGemini(apiKey) {
        const parts = [{ text: 'Trascrivi fedelmente tutto il testo presente in queste pagine di un libro scolastico, nell\'ordine di lettura. Leggi SOLO la pagina principale di ogni foto: ignora le pagine accanto, tagliate ai bordi, e lo sfondo. Mantieni titoli, elenchi e numerazione degli esercizi. Le formule matematiche scrivile in testo semplice. Restituisci SOLO il testo trascritto, senza commenti.' }];
        for (let i = 0; i < scan.images.length; i++) {
          setProgress(10 + (i / scan.images.length) * 30, `Preparo la pagina ${i + 1}...`);
          const src = await sourceImage(scan.images[i]);
          await new Promise(r => setTimeout(r, 30)); // lascia aggiornare la barra
          let c; try { c = window.VSEnhance.enhance(src, { max: 2200 }); } catch (e) { c = await preprocess(src, 2000, false); }
          if (!i && window.VSWow) { try { VSWow.show(src.src || src.toDataURL('image/jpeg', 0.8), c.toDataURL('image/jpeg', 0.8), { peek: true }).catch(() => {}); } catch(e){window.VSLog&&VSLog.warn('scanner',e)} }
          const b64 = c.toDataURL('image/jpeg', 0.9).split(',')[1];
          parts.push({ text: `[Pagina ${i + 1} di ${scan.images.length}]` });
          parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
        }
        setProgress(55, window.AlgorAI.label(true) + ' sta leggendo le pagine...');
        let res;
        try {
          res = await timedFetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0 } })
          }, 60000);
        } catch (e) { throw new Error(scanClassify(e).text); }
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message || `Errore Gemini (${res.status})`); }
        const data = await res.json();
        const txt = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
        if (!txt.trim()) throw new Error('Nessun testo riconosciuto');
        return txt;
      }


      // Correzione del testo con l'AI (solo errori di lettura, niente riassunti)

      async function runOcr() {
        if (!scan.images.length) return;
        const btn = $('scan-run-ocr');
        btn.disabled = true;
        const apiKey = getApiKey();
        const free = apiKey && window.AlgorAI && window.AlgorAI.isFree(apiKey);
        const prov = window.AlgorAI ? window.AlgorAI.provider() : '';
        let text = '';
        scan.aiFixed = false;
        try {
          // Con la chiave Gemini: Gemini Vision legge direttamente la foto (il più preciso)
          // 41.84: anche con il server personale (proxy) la foto viene letta dall'AI (Gemini Vision sul Worker), non solo da Tesseract
          if (apiKey && (!free || prov === 'puter' || prov === 'proxy')) {
            try { text = await ocrWithGemini(apiKey); scan.ocrEngine = window.AlgorAI.label(true); }
            catch (e) { console.warn(e); VSApp.toast('AI non disponibile (' + String((e && e.message) || e || 'motivo sconosciuto').slice(0, 110) + '): uso l’OCR locale…'); }   // 42.9j: mostra il motivo, come per la lezione
          }
          if (!text) { text = await ocrWithTesseract(); scan.ocrEngine = 'Tesseract OCR potenziato'; }
          text = cleanOcr(text);
          // Con un motore AI gratuito: Tesseract legge, l'AI corregge gli errori di lettura
          if (free && text.length > 40 && ['chrome', 'webllm', 'ollama'].includes(prov) && scan.ocrEngine.startsWith('Tesseract')) {
            try { setProgress(97, 'L\'AI sta correggendo gli errori di lettura...'); text = cleanOcr(await aiCorrect(text, apiKey)); scan.aiFixed = true; scan.ocrEngine += ' + ' + window.AlgorAI.label(); }
            catch (e) { console.warn(e); }
          }
          if (text.replace(/\s/g, '').length < 20) {
            VSApp.toast('Ho letto poco testo: ritaglia la foto sul compito o scattala più vicino e con più luce');
          }
          setProgress(100, 'Testo riconosciuto');
          showReview(text);
        } catch (err) {
          console.error(err);
          VSApp.toast('Errore OCR: ' + err.message);
          setProgress(0, 'Errore: ' + err.message);
        } finally {
          btn.disabled = scan.images.length === 0;
        }
      }

      async function manualAiFix() {
        const key = window.AlgorAI && window.AlgorAI.effectiveKey();
        if (!key) { VSApp.toast('Attiva un motore AI gratuito o la chiave Gemini per correggere il testo'); window.AlgorAI && window.AlgorAI.open(); return; }
        const b = $('scan-ai-fix'); b.disabled = true; const old = b.textContent; b.textContent = 'Correggo...';
        try { const t = cleanOcr(await aiCorrect($('scan-ocr-text').value, key)); $('scan-ocr-text').value = t; scan.text = t; updateQuality(t); VSApp.toast('Testo corretto con ' + window.AlgorAI.label()); }
        catch (e) { VSApp.toast('Non sono riuscito a correggere il testo: lo lascio com\'è'); }
        finally { b.disabled = false; b.textContent = old; }
      }

      // Indicatore di qualità della lettura
      function updateQuality(text) {
        const el = $('scan-quality'); if (!el) return;
        const info = scan.ocrInfo || [];
        const conf = info.length ? info.reduce((a, b) => a + b.conf, 0) / info.length : null;
        const words = (text.match(/[a-zà-ú]{3,}/gi) || []).length;
        let lvl, msg;
        if (/Gemini/.test(scan.ocrEngine || '') || scan.aiFixed) { lvl = 'ok'; msg = 'Lettura ottima'; }
        else if (conf == null) { lvl = 'ok'; msg = 'Testo inserito'; }
        else if (conf >= 82 && words > 15) { lvl = 'ok'; msg = `Lettura buona (${Math.round(conf)}%)`; }
        else if (conf >= 65) { lvl = 'mid'; msg = `Lettura discreta (${Math.round(conf)}%): controlla le parole evidenziate dal libro`; }
        else { lvl = 'low'; msg = `Lettura difficile (${Math.round(conf)}%): prova a ritagliare la foto sul compito, con più luce e senza ombre`; }
        const ang = info.find(i => Math.abs(i.angle) >= 1);
        el.className = 'scan-quality ' + lvl;
        el.innerHTML = `<b>${msg}</b><span>${scan.ocrEngine || ''}${ang ? ` · foto raddrizzata di ${Math.abs(ang.angle)}°` : ''}</span>`;
      }

      // ------------------------------------------------------------------
      // Riconoscimento materia
      // ------------------------------------------------------------------


      /** Riconosce livello scolastico dal testo: primaria / media / superiori (+ classe se possibile) */



      /** Rileva esercizi di analisi grammaticale / logica (v41.73 — pattern ampliati, tolleranti OCR) */

      function showGrammarExerciseBanner(text) {
        const host = $('scan-curriculum-box') || $('scan-pane-2');
        let box = $('scan-grammar-ex-box');
        if (!box && host) {
          box = document.createElement('div');
          box.id = 'scan-grammar-ex-box';
          box.style.cssText = 'display:none;margin:0 0 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(79,70,229,.08),rgba(124,92,255,.10));border:1.5px solid rgba(79,70,229,.28);';
          // inserisci prima del curriculum o in cima al pane 2
          if ($('scan-curriculum-box') && $('scan-curriculum-box').parentNode) {
            $('scan-curriculum-box').parentNode.insertBefore(box, $('scan-curriculum-box'));
          } else if (host) host.insertBefore(box, host.firstChild);
        }
        if (!box) return;
        const det = detectGrammarExercise(text);
        scan.grammarEx = det;
        if (!det || det.confidence < 0.25) { box.style.display = 'none'; box.innerHTML = ''; return; }
        box.style.display = '';
        const bothNote = det.both ? ' (nel testo compaiono anche indicazioni di analisi ' + (det.mode === 'log' ? 'grammaticale' : 'logica') + ')' : '';
        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:14px;line-height:1.4;">
              <b>✏️ Esercizio di ${det.label} riconosciuto</b>
              <span style="opacity:.75;"> · affidabilità ${det.confidence > 0.5 ? 'alta' : 'media'}${bothNote}</span>
              <div style="margin-top:4px;opacity:.8;font-size:13px;">Il testo chiede esplicitamente questo tipo di analisi. Puoi aprirlo subito nel laboratorio.</div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-primary" id="scan-open-grammar" style="min-height:44px;">Apri ${det.label}</button>
              ${det.both ? '<button type="button" class="btn" id="scan-open-grammar-alt" style="min-height:44px;">Apri anche l\'altra analisi</button>' : ''}
            </div>
          </div>`;
        const openLab = (mode) => {
          const opts = { mode: mode || det.mode };
          const go = () => {
            if (window.VSLabLoader && typeof window.VSLabLoader.openGrammar === 'function') {
              return window.VSLabLoader.openGrammar(text, opts);
            }
            if (window.VSGrammarLab && typeof VSGrammarLab.open === 'function') {
              VSGrammarLab.open(text, opts);
              return Promise.resolve();
            }
            alert('Laboratorio analisi non disponibile. Ricarica l\'app e riprova.');
            return Promise.resolve();
          };
          Promise.resolve(go()).then(() => closeScanModal()).catch(() => {});
        };
        const b1 = box.querySelector('#scan-open-grammar');
        if (b1) b1.onclick = () => openLab(det.mode);
        const b2 = box.querySelector('#scan-open-grammar-alt');
        if (b2) b2.onclick = () => openLab(det.mode === 'log' ? 'gram' : 'log');
      }


      /** Rileva esercizi di matematica da svolgere (non solo teoria) — v42.9aa */

      function showMathExerciseBanner(text) {
        const host = $('scan-curriculum-box') || $('scan-pane-2');
        let box = $('scan-math-ex-box');
        if (!box && host) {
          box = document.createElement('div');
          box.id = 'scan-math-ex-box';
          box.style.cssText = 'display:none;margin:0 0 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(14,165,233,.08),rgba(56,189,248,.10));border:1.5px solid rgba(14,165,233,.28);';
          const gram = $('scan-grammar-ex-box');
          if (gram && gram.parentNode) gram.parentNode.insertBefore(box, gram.nextSibling);
          else if ($('scan-curriculum-box') && $('scan-curriculum-box').parentNode) {
            $('scan-curriculum-box').parentNode.insertBefore(box, $('scan-curriculum-box'));
          } else if (host) host.insertBefore(box, host.firstChild);
        }
        if (!box) return;
        const det = detectMathExercise(text);
        scan.mathEx = det;
        // se c'è già un esercizio di analisi con confidenza alta, non sovrapporre math come primaria
        const g = scan.grammarEx;
        if (g && g.confidence >= 0.45 && (!det || det.confidence < 0.55)) {
          box.style.display = 'none'; box.innerHTML = ''; return;
        }
        if (!det || det.confidence < 0.28) { box.style.display = 'none'; box.innerHTML = ''; return; }
        box.style.display = '';
        const preview = esc((det.seed || '').slice(0, 90));
        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:14px;line-height:1.4;">
              <b>📐 Esercizio di ${det.label} riconosciuto</b>
              <span style="opacity:.75;"> · affidabilità ${det.confidence > 0.5 ? 'alta' : 'media'}</span>
              <div style="margin-top:4px;opacity:.8;font-size:13px;">Il testo sembra un compito da svolgere (calcoli, equazioni o geometria). Puoi aprirlo subito nel laboratorio.</div>
              ${preview ? `<div style="margin-top:6px;font-size:12.5px;opacity:.7;font-family:ui-monospace,monospace;">${preview}${(det.seed || '').length > 90 ? '…' : ''}</div>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-primary" id="scan-open-math" style="min-height:44px;">Apri laboratorio Matematica</button>
            </div>
          </div>`;
        const b = box.querySelector('#scan-open-math');
        if (b) b.onclick = () => {
          let seed = det.seed || text;
          try {
            if (window.AMEngine && typeof window.AMEngine.analyze === 'function') {
              const lines = String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
              for (const line of lines) {
                if (!/\d/.test(line)) continue;
                const r = window.AMEngine.analyze(line);
                if (r && !r.error && (r.type === 'expr' || r.type === 'eq' || r.type === 'geo')) { seed = line; break; }
              }
            }
          } catch (e) { /* seed euristico */ }
          const open = () => {
            if (window.VSLabLoader && typeof window.VSLabLoader.openMath === 'function') {
              return window.VSLabLoader.openMath(seed);
            }
            if (window.AlgorMath && typeof window.AlgorMath.open === 'function') {
              window.AlgorMath.open(seed);
              return Promise.resolve();
            }
            alert('Laboratorio matematica non disponibile. Ricarica l\'app e riprova.');
            return Promise.resolve();
          };
          Promise.resolve(open()).then(() => closeScanModal()).catch(() => {});
        };
      }


      function showCurriculumSuggestions(subjectKey, text) {
        const box = $('scan-curriculum-box');
        const list = $('scan-curriculum-list');
        if (!box || !list || !window.VSCurriculum) { if (box) box.style.display = 'none'; return; }
        let matches = VSCurriculum.findBestTopics(subjectKey, text, 8);
        const levelDet = scan.levelDet || detectLevel(text, subjectKey);
        scan.levelDet = levelDet;
        // Preferisci argomenti del livello riconosciuto
        if (levelDet && levelDet.level && matches.length) {
          const preferred = matches.filter(m => m.level === levelDet.level);
          const others = matches.filter(m => m.level !== levelDet.level);
          matches = (preferred.length ? preferred.concat(others) : matches).slice(0, 4);
        } else {
          matches = matches.slice(0, 4);
        }
        if (!matches.length) { box.style.display = 'none'; list.innerHTML = ''; scan.curriculumPick = null; return; }
        box.style.display = '';
        const levelBadge = levelDet && levelDet.confidence > 0.25
          ? `<div style="font-size:12.5px;margin-bottom:8px;padding:6px 10px;border-radius:8px;background:rgba(79,70,229,.08);border:1px solid rgba(79,70,229,.18);">
              <b>Livello riconosciuto:</b> ${esc(levelDet.label)}
              <span style="opacity:.7;"> · affidabilità ${levelDet.confidence > 0.55 ? 'alta' : levelDet.confidence > 0.35 ? 'media' : 'bassa'}</span>
            </div>`
          : '';
        const levelLabel = (lv) => lv === 'primaria' ? 'Primaria' : lv === 'media' ? 'Media' : lv === 'superiori' ? 'Superiori' : lv === 'triennale' ? 'Università · Triennale' : lv === 'magistrale' ? 'Università · Magistrale' : lv;
        list.innerHTML = levelBadge + matches.map((m, i) => {
          const nuclei = (m.nuclei || []).slice(0, 3).join(' · ');
          const sameLevel = levelDet && m.level === levelDet.level;
          return `<button type="button" class="btn scan-curr-item" data-idx="${i}" style="text-align:left;justify-content:flex-start;padding:10px 12px;white-space:normal;height:auto;line-height:1.35;${sameLevel ? 'border-color:rgba(79,70,229,.45);' : ''}">
            <span style="font-weight:600;">${esc(m.topicTitle)}</span>
            <span style="display:block;font-size:12px;opacity:.75;margin-top:2px;">${esc(m.unitTitle)} · ${esc(levelLabel(m.level))}${sameLevel ? ' · consigliato' : ''}</span>
            ${nuclei ? `<span style="display:block;font-size:11.5px;opacity:.65;margin-top:3px;">${esc(nuclei)}</span>` : ''}
          </button>`;
        }).join('');
        scan.curriculumMatches = matches;
        scan.curriculumPick = null;
        list.querySelectorAll('.scan-curr-item').forEach(btn => {
          btn.addEventListener('click', () => {
            list.querySelectorAll('.scan-curr-item').forEach(b => b.style.outline = '');
            btn.style.outline = '2px solid var(--accent, #4f46e5)';
            const m = matches[+btn.dataset.idx];
            scan.curriculumPick = m;
            $('scan-topic').value = m.topicTitle;
            $('scan-topic').dataset.touched = '1';
            if (m.unitTitle && !$('scan-unit').value) $('scan-unit').value = m.unitTitle;
            VSApp.toast('Argomento del curriculum selezionato: ' + m.topicTitle);
          });
        });
      }


      /** Router di competenza sul testo scansionato (v42.9ab) */
      function routeCompetence(text) {
        const g = detectGrammarExercise(text);
        const m = detectMathExercise(text);
        scan.grammarEx = g;
        scan.mathEx = m;
        const gOk = g && g.confidence >= 0.28;
        const mOk = m && m.confidence >= 0.28;
        let kind = 'lesson';
        if (gOk && mOk) kind = (g.confidence >= m.confidence && g.confidence >= 0.45) ? 'grammar' : (m.confidence >= 0.45 ? 'math' : (g.confidence >= m.confidence ? 'grammar' : 'math'));
        else if (gOk) kind = 'grammar';
        else if (mOk) kind = 'math';
        return { kind, grammar: g, math: m };
      }

      function updateMakeLessonGuidance(text) {
        const route = routeCompetence(text || $('scan-ocr-text') && $('scan-ocr-text').value || scan.text || '');
        let tip = $('scan-competence-tip');
        if (!tip) {
          const footer = document.querySelector('#modal-scan .modal-footer');
          const host = $('scan-pane-2');
          tip = document.createElement('div');
          tip.id = 'scan-competence-tip';
          tip.setAttribute('role', 'status');
          tip.style.cssText = 'display:none;margin:0 0 10px;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.4;';
          if (host) host.appendChild(tip);
          else if (footer) footer.parentNode.insertBefore(tip, footer);
        }
        const label = $('scan-make-label');
        if (route.kind === 'grammar' && route.grammar) {
          tip.style.display = '';
          tip.style.background = 'linear-gradient(135deg,rgba(79,70,229,.08),rgba(124,92,255,.10))';
          tip.style.border = '1px solid rgba(79,70,229,.25)';
          tip.innerHTML = '<b>Consiglio:</b> questo testo sembra un esercizio di <b>' + esc(route.grammar.label) + '</b>. Usa il laboratorio sopra per svolgerlo; «Prepara la lezione» resta utile se vuoi anche teoria e ripasso.';
          if (label && !label.querySelector('.spinner')) label.textContent = 'Prepara comunque la lezione';
        } else if (route.kind === 'math' && route.math) {
          tip.style.display = '';
          tip.style.background = 'linear-gradient(135deg,rgba(14,165,233,.08),rgba(56,189,248,.10))';
          tip.style.border = '1px solid rgba(14,165,233,.25)';
          tip.innerHTML = '<b>Consiglio:</b> questo testo sembra un <b>compito di matematica da svolgere</b>. Aprilo nel laboratorio per calcoli e passaggi; «Prepara la lezione» se ti serve anche la teoria.';
          if (label && !label.querySelector('.spinner')) label.textContent = 'Prepara comunque la lezione';
        } else {
          tip.style.display = 'none';
          tip.innerHTML = '';
          if (label && !label.querySelector('.spinner')) {
            const attach = $('scan-attach');
            const isAppend = attach && attach.value;
            label.textContent = isAppend ? 'Aggiungi alla lezione' : 'Prepara la lezione';
          }
        }
        return route;
      }


      function showReview(text) {
        scan.text = text;
        const det = detectSubject(text);
        scan.subjectKey = det.key;
        scan.ranking = det.ranking;
        scan.levelDet = detectLevel(text, det.key);
        $('scan-ocr-text').value = text;
        $('scan-topic').value = guessTopic(text);
        sel.value = det.key;
        renderSubjectBadge(det.key, det.confidence, det.ranking);
        updateQuality(text);
        showCurriculumSuggestions(det.key, text);
        showGrammarExerciseBanner(text);
        showMathExerciseBanner(text);
        updateMakeLessonGuidance(text);
        // banner multi-pagina + riepilogo OCR
        try {
          let box = $('scan-pages-summary');
          if (!box) {
            box = document.createElement('div');
            box.id = 'scan-pages-summary';
            box.style.cssText = 'margin:0 0 10px;padding:10px 12px;border-radius:12px;background:rgba(15,118,110,.08);border:1px solid rgba(15,118,110,.2);font-size:13px;line-height:1.4';
            const pane = $('scan-pane-2');
            if (pane) pane.insertBefore(box, pane.firstChild);
          }
          const n = (scan.images && scan.images.length) || 0;
          const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
          const lvl = scan.levelDet && scan.levelDet.level ? scan.levelDet.level : '';
          box.innerHTML = '<b>' + (n > 1 ? n + ' pagine unite' : (n === 1 ? '1 pagina' : 'Testo')) +
            '</b> · ~' + words + ' parole' +
            (lvl ? ' · livello stimato: ' + lvl : '') +
            '<div style="opacity:.75;margin-top:4px;font-size:12px;">Controlla la materia e correggi il testo se serve, poi prepara la lezione.</div>';
        } catch (_e) {}
        goStep(2);
      }


      // ------------------------------------------------------------------
      // Motore lezione LOCALE (offline)
      // ------------------------------------------------------------------




      const INTRO_TEMPLATES = {
        storia: t => `Oggi viaggiamo nel tempo per scoprire ${t}. Cercheremo di capire chi erano i protagonisti, quando e dove si sono svolti i fatti, quali sono state le cause e cosa è cambiato dopo.`,
        geografia: t => `Oggi esploriamo ${t}. Osserveremo territorio, ambiente e persone, e capiremo come il luogo influenza il modo di vivere di chi lo abita.`,
        scienze: t => `Oggi indossiamo il camice da scienziati per studiare ${t}. Capiremo come funziona, da quali parti è formato e perché è importante per la vita.`,
        matematica: t => `Oggi lavoriamo su ${t}. Prima capiamo il concetto con parole semplici, poi vediamo le regole da ricordare e infine come applicarle negli esercizi.`,
        fisica: t => `Oggi studiamo ${t}: un fenomeno che incontriamo ogni giorno, anche se spesso non ce ne accorgiamo. Vedremo le grandezze in gioco e le leggi che lo descrivono.`,
        chimica: t => `Oggi entriamo nel mondo della materia con ${t}. Scopriremo di cosa sono fatte le sostanze e come si trasformano.`,
        italiano: t => `Oggi ci occupiamo di ${t}. Capiremo la regola, vedremo esempi chiari e impareremo a riconoscerla nelle frasi.`,
        letteratura: t => `Oggi leggiamo insieme ${t}. Conosceremo il contesto, i personaggi o l'autore, e i temi principali del testo.`,
        inglese: t => `Today we study ${t}! Vediamo insieme le regole principali, le parole nuove e gli esempi per usarle correttamente.`,
        arte: t => `Oggi impariamo a guardare con occhi nuovi ${t}: lo stile, le tecniche, il periodo storico e gli artisti protagonisti.`,
        musica: t => `Oggi ascoltiamo e studiamo ${t}, scoprendo gli elementi principali e come si collegano tra loro.`,
        tecnologia: t => `Oggi scopriamo ${t}: come funziona, da quali materiali o processi dipende e quale impatto ha sulla vita quotidiana e sull'ambiente.`,
        filosofia: t => `Oggi ragioniamo su ${t}. Seguiremo le domande che si ponevano i filosofi e le risposte che hanno proposto.`,
        civica: t => `Oggi parliamo di ${t}: regole, diritti e doveri che riguardano tutti noi come cittadini.`,
        religione: t => `Oggi approfondiamo ${t}, conoscendo testi, personaggi e significati principali.`,
        latino: t => `Oggi studiamo ${t}. Vediamo la regola, le desinenze da memorizzare e qualche esempio di traduzione.`
      };

      // Parole "compatibili": nome proprio con nome proprio, stessa terminazione (genere/numero)
      const isProper = w => /^[A-ZÀ-Ú]/.test(w);
      const compatible = (a, b) => isProper(a) === isProper(b) && (isProper(a) || a.slice(-1).toLowerCase() === b.slice(-1).toLowerCase());

      const EXERCISE_VERBS = 'spiega|descrivi|rispondi|completa|indica|sottolinea|scrivi|elenca|individua|calcola|risolvi|leggi|osserva|collega|trova|cerca|confronta|esegui|disegna|inserisci|riassumi|racconta|motiva|analizza|traduci|coniuga|rileggi|costruisci|rappresenta|verifica|esprimi|spiegate|descrivete|rispondete|completate|scegli|cerchia|abbina|ricopia|volgi|trasforma|metti';
      const EXERCISE_RE = new RegExp('^\\s*(?:\\(?\\d+[.)]|[a-h][.)]|[•▪■□*-])?\\s*(?:' + EXERCISE_VERBS + ')\\b', 'i');
      const EXERCISE_HEAD = /^\s*(esercizi|esercitazione|attività|verifica|mettiti alla prova|compito|compiti|laboratorio|ripasso|verifico|lavoro)\b[\s\w]*:?\s*$/i;

      function splitExercises(text) {
        const lines = text.split('\n');
        const content = [], tasks = [];
        let inEx = false;
        lines.forEach(l => {
          const t = l.trim();
          if (!t) { content.push(''); return; }
          if (EXERCISE_HEAD.test(t) && t.length < 40) { inEx = true; return; }
          if (EXERCISE_RE.test(t) || (inEx && /^\(?\d+[.)]/.test(t))) { tasks.push(t.replace(/^\(?\d+[.)]\s*/, '')); inEx = true; return; }
          if (inEx && tasks.length && !/^[A-ZÀ-Ú]{4,}/.test(t) && t.length < 140) { tasks[tasks.length - 1] += ' ' + t; return; }
          inEx = false;
          content.push(l);
        });
        return { content: content.join('\n').trim() || text, tasks };
      }

      const TASK_TIPS = [
        [/^(spiega|motiva|esprimi)/i, 'Rispondi con frasi complete: di\' cosa, perché e con quali conseguenze. Usa le parole chiave della lezione.'],
        [/^(descrivi|racconta)/i, 'Procedi con ordine, dal generale al particolare, e cita le caratteristiche principali con un esempio.'],
        [/^(calcola|risolvi|esegui|verifica)/i, 'Scrivi i dati, individua la regola o la formula da usare, svolgi un passaggio alla volta e controlla il risultato alla fine.'],
        [/^(completa|inserisci|scegli|metti)/i, 'Leggi tutta la frase prima di completarla: la parola deve avere senso e concordare in genere e numero.'],
        [/^(elenca|individua|indica|trova|cerca|sottolinea|cerchia)/i, 'Rileggi il testo cercando solo ciò che chiede la consegna, poi riportalo in un elenco puntato ordinato.'],
        [/^(riassumi|rileggi)/i, 'Trova l\'idea principale di ogni paragrafo e collegale con connettivi come "prima", "poi", "quindi", "infine".'],
        [/^(confronta|analizza)/i, 'Prepara una piccola tabella con somiglianze e differenze: ti aiuta a scrivere una risposta chiara.'],
        [/^(traduci|coniuga|volgi|trasforma)/i, 'Individua prima il verbo e il soggetto, poi gli altri elementi della frase; controlla tempi e desinenze.'],
        [/^(disegna|rappresenta|costruisci|collega|abbina)/i, 'Fai prima uno schizzo o una mappa veloce con i collegamenti principali, poi completa i dettagli.']
      ];

      function buildHomework(tasks, sections) {
        return tasks.slice(0, 8).map(task => {
          const verb = task.replace(/^[^A-Za-zÀ-ÿ]+/, '');
          const tip = (TASK_TIPS.find(([re]) => re.test(verb)) || [null, 'Rileggi con attenzione la consegna e rispondi usando i concetti chiave della lezione.'])[1];
          const kws = extractKeywords(task, 4).map(k => k.word.toLowerCase());
          const sec = sections.find(s => kws.some(k => s.content.toLowerCase().includes(k)));
          return { task, tip: tip + (sec ? ` Ripassa la parte "${sec.title}".` : '') };
        });
      }

      // Tiene la lezione unita: al massimo 3 capitoli, niente paragrafi minuscoli

      function buildLocalLesson(fullText, subjectKey, topic) {
        const { content: text, tasks } = splitExercises(fullText);
        const sentences = splitSentences(text);
        const keywords = extractKeywords(text, 14);
        const scored = scoreSentences(sentences, keywords);
        const best = sentences.length <= 14 ? scored.slice() : scored.slice().sort((a, b) => b.sc - a.sc).slice(0, Math.min(14, Math.max(6, Math.ceil(sentences.length * 0.5))));
        const ordered = best.sort((a, b) => a.idx - b.idx).map(o => o.s);

        // Raggruppa in 3-4 sezioni
        const nSec = ordered.length >= 10 ? 3 : ordered.length >= 5 ? 2 : 1;
        const per = Math.ceil(ordered.length / nSec) || 1;
        const sections = [];
        const usedTitles = new Set();
        for (let i = 0; i < nSec; i++) {
          const chunk = ordered.slice(i * per, (i + 1) * per);
          if (!chunk.length) continue;
          // Titolo: l'inizio della prima frase (es. "Roma fu fondata"), più naturale delle parole chiave
          let tw = chunk[0].split(/[,;:(]/)[0].replace(/[.!?]+$/, '').split(/\s+/).slice(0, 7);
          const STOPT = /^(il|lo|la|i|gli|le|un|uno|una|di|del|della|dei|delle|degli|a|al|alla|ai|agli|da|dal|dalla|in|nel|nella|nei|con|su|sul|sulla|per|tra|fra|e|o|che|chi|cui|non|si|ma|come|quando|dove|intorno|lungo|era|erano|è|sono|fu|ha|hanno)$/i;
          while (tw.length > 2 && STOPT.test(tw[tw.length - 1])) tw.pop();
          let title = tw.join(' ');
          { const kw2 = extractKeywords(chunk.join(' '), 2).map(k => cap(k.word)); if (kw2.length) title = kw2.join(' · '); }   // il titolo non ricopia l'inizio del paragrafo
          if (title.split(/\s+/).length < 1 || usedTitles.has(title)) {
            const kws = extractKeywords(chunk.join(' '), 2).map(k => k.word);
            title = kws[0] ? cap(kws[0]) : `Parte ${i + 1}`;
          }
          usedTitles.add(title);
          sections.push({ title, content: chunk.join(' ') });
        }
        if (!sections.length) sections.push({ title: 'Il testo', content: text.slice(0, 900) });
        const unified = unifySections(sections); sections.length = 0; sections.push(...unified);

        // 41.50: se c'è un argomento del curriculum, usa i nuclei come titoli di sezione e arricchisci termini
        const curr = (typeof scan !== 'undefined' && scan.curriculumPick) ? scan.curriculumPick : null;
        if (curr && (curr.nuclei || []).length) {
          const byN = curr.nuclei.map(n => {
            const nl = n.toLowerCase();
            const hit = ordered.filter(s => nl.split(/\s+/).filter(w => w.length > 3).some(w => s.toLowerCase().includes(w)));
            return { title: n, content: (hit.length ? hit : ordered.slice(0, 2)).join(' ') };
          }).filter(s => s.content);
          if (byN.length >= 2) { sections.length = 0; sections.push(...byN); }
        }

        let keyTerms = extractDefinitions(sentences).map(d => ({ term: d.term, definition: d.def }));
        if (curr && (curr.terms || []).length) {
          const have = new Set(keyTerms.map(k => k.term.toLowerCase()));
          curr.terms.forEach(t => { if (!have.has(t.toLowerCase())) keyTerms.push({ term: t, definition: '' }); });
          keyTerms = keyTerms.slice(0, 14);
        }
        const remember = (curr && curr.nuclei && curr.nuclei.length) ? curr.nuclei.slice(0, 6) : keywords.slice(0, 8).map(k => cap(k.word));

        // Aneddoti e curiosità (41.59: sempre almeno qualcosa di pertinente se le banche hanno match)
        const lowText = (text + ' ' + topic).toLowerCase();
        const facts = pickLocalFacts(subjectKey, topic, text, sentences, ordered);
        const quiz = makeQuizLocal(sentences, keywords, text);
        const intro = (INTRO_TEMPLATES[subjectKey] || INTRO_TEMPLATES.scienze)(`"${topic}"`);

        return dedupeLesson({
          subject: subjectKey, topic, intro, sections, keyTerms, remember,
          anecdotes: facts.anecdotes, curiosities: facts.curiosities, quiz,
          homeworkTips: buildHomework(tasks, sections),
          summary: ordered.slice(0, 3).join(' '), engine: 'Motore locale'
        });
      }

      /* 41.59 — sceglie aneddoti e curiosità legati al testo (banche + numeri dal libro).
         Usata dal motore locale e, in second'ordine, per riempire lezioni AI che ne sono uscite vuote. */

      /* 41.59 — se la lezione (anche AI) non ha fatti, prova a riempirli dalla banca locale senza inventare. */

      // ------------------------------------------------------------------
      // Motore lezione GEMINI
      // ------------------------------------------------------------------
      // 41.39 — LA LEZIONE NASCE DALLA FUSIONE DI DUE AI.
      // Due motori (o lo stesso motore con due «ruoli» se ce n'è uno solo) scrivono ognuno la propria lezione dallo stesso testo; poi il codice le fonde:
      // base = la più fedele e completa; dall'altra si prendono solo le frasi che aggiungono concetti del libro mancanti, i termini, le domande migliori,
      // i fatti curiosi confermati dal testo (o da entrambe) e i soggetti per le immagini. La lezione si mostra SOLO dopo la fusione.
      const ROLES = {
        fedele: 'IL TUO RUOLO: precisione. Segui il filo del libro, nello stesso ordine, e non perdere nessun concetto importante.',
        didattico: 'IL TUO RUOLO: chiarezza didattica. Spiega i collegamenti causa-effetto e gli esempi che il libro contiene, in modo vivo e semplice, e prepara domande che controllano la comprensione.'
      };
      function lessonPrompt(text, subjectKey, topic, role) {
        const subjectName = SUBJECTS[subjectKey].name;
        const AUD = (typeof window.VSLessonAudience === 'function' && window.VSLessonAudience()) || 'un bambino';   // 1.0.51: livello scelto in «Lezione da un argomento»
        return `Sei un insegnante italiano attento e preciso. Ti do il testo fotografato da un libro scolastico (può contenere piccoli errori di lettura: correggili mentalmente).
${ROLES[role] || ROLES.fedele}
Materia probabile: ${subjectName}. Argomento probabile: ${topic}.
REGOLA PRINCIPALE: la lezione deve dire le STESSE cose del libro, nello stesso ordine, con le stesse parole chiave del libro. Puoi solo spiegarle con frasi più semplici e più brevi. È VIETATO aggiungere informazioni che nel testo non ci sono: niente date, numeri, nomi di persone, luoghi o eventi nuovi. Se una cosa non è scritta nel testo, non scriverla.
1) Conferma o correggi la materia scegliendo UNA chiave tra: ${Object.keys(SUBJECTS).join(', ')}. Come titolo usa il titolo o l'argomento del libro.
2) Scrivi UNA lezione unitaria che segue il filo del libro, in italiano adatto a ${AUD}. L'introduzione (2 frasi) dice di cosa parla la pagina. Poi 2 o 3 capitoli al massimo: ognuno è un paragrafo unico di 4-8 frasi collegate con connettivi (perché, quindi, infatti, poi) che riprende una parte del libro in ordine. Copri TUTTI i concetti importanti del testo, senza saltarne e senza inventarne.
3) "keyTerms": le parole importanti che compaiono nel testo, con il significato preso dal testo.
4) "anecdotes" e "curiosities": fatti interessanti legati all'argomento di QUESTA pagina, raccontati in modo curioso per ${AUD}. Se nel testo c'è qualcosa di curioso, usalo ("fromText": true). Se nel testo non c'è nulla, scrivi comunque 1 aneddoto e 1 curiosità (non di più) su ciò che la pagina nomina (il luogo, la persona, l'animale, il fenomeno, l'oggetto), con "fromText": false: devono essere fatti NOTI e SICURI, di quelli che si trovano in un'enciclopedia per ragazzi, SENZA numeri, date o cifre, adatti ai minori. Se non sei sicuro al 100% di un fatto, non scriverlo. Niente storie generiche sulla materia.
5) QUIZ di 8 domande a scelta multipla (4 opzioni, una sola corretta). NON ricopiare le frasi della lezione togliendo una parola: la verifica deve controllare se il bambino ha CAPITO. Varia il tipo: perché…, che cosa succede se…, qual è la differenza…, a cosa serve…, quale collegamento c'è tra…, e al massimo 1 vero/falso. Usa parole diverse da quelle dei capitoli. La risposta giusta deve comunque potersi ricavare dal testo; i 3 distrattori devono essere plausibili (stesso argomento, stessa lunghezza), mai assurdi. Nella spiegazione riporta la frase del libro che contiene la risposta. Cambia la posizione della risposta giusta da una domanda all'altra.
5b) NIENTE RIPETIZIONI: ogni informazione compare UNA SOLA volta in tutta la lezione. Capitoli, aneddoti, curiosità e termini non devono dire due volte la stessa cosa; il riassunto è fatto di poche idee chiave scritte con parole diverse, non di frasi copiate dai capitoli. Contenuti sempre adatti ai minori.
6) Se il testo contiene esercizi o un compito, aggiungi in "homeworkTips" consigli su come svolgerli (senza dare semplicemente le soluzioni).
7) "visuals": per l'introduzione e per OGNI capitolo (nello stesso ordine dei capitoli) decidi COME un'immagine aiuta a capire e ricordare. Per ogni capitolo scegli UN solo ruolo: "esempio" = nel capitolo c'è un luogo, monumento, oggetto, animale, pianta, persona storica o fenomeno reale e riconoscibile: indica da 1 a 2 soggetti, scritti come titolo di una pagina di Wikipedia in italiano (es. "Piramide di Giza", "Fotosintesi clorofilliana"), che compaiono DAVVERO nel capitolo; "struttura" = il capitolo descrive un processo a fasi, un ciclo o un confronto fra due cose: dai uno schema "scheme" con "kind" ("flusso" per fasi in ordine, "ciclo" se l'ultima fase riporta alla prima, "confronto" per due cose a confronto), un "title" breve e i passaggi presi dal testo (flusso e ciclo: da 3 a 6 passaggi "parts" di massimo 5 parole ciascuno; confronto: "a" e "b" con un nome "t" e da 2 a 4 punti "p" di massimo 6 parole); "astratto" = regola, definizione o idea senza nulla di concreto da mostrare: nessun soggetto. Meglio poche immagini giuste che tante generiche: se il capitolo non ha un soggetto preciso scegli "astratto". Per l'introduzione: da 1 a 2 soggetti concreti. Niente nudo, violenza, armi o immagini che spaventano.
Restituisci SOLO JSON valido con questa struttura:
{"subject":"chiave","topic":"Titolo argomento","intro":"2-3 frasi","sections":[{"title":"...","content":"paragrafo unico di 5-8 frasi collegate"}],"keyTerms":[{"term":"...","definition":"..."}],"remember":["concetto da ricordare"],"anecdotes":[{"title":"...","text":"...","fromText":true}],"curiosities":[{"title":"...","text":"...","fromText":true}],"quiz":[{"question":"...","options":["a","b","c","d"],"answer":0,"explanation":"..."}],"homeworkTips":[{"task":"testo dell'esercizio","tip":"come svolgerlo"}],"summary":"riassunto in 3 frasi","visuals":{"intro":["soggetto"],"chapters":[{"role":"esempio","subjects":["soggetto"]},{"role":"struttura","scheme":{"kind":"flusso","title":"titolo breve","parts":["fase 1","fase 2","fase 3"]}},{"role":"astratto"}]}}

TESTO DEL LIBRO:
${text.slice(0, 100000)}`;   // 42.8: era 12000 caratteri
      }
      // Valida la risposta di UN'AI (senza ancora togliere i doppioni: lo si fa dopo la fusione)
      // Fine lavoro comune: soggetti delle immagini allineati ai capitoli finali, doppioni tolti, risposte giuste distribuite
      /* 42.5 — schema didattico: solo testo breve e già ripulito (niente markup); non valido → null */
      // La fusione. cands = [{L, engine}] già validate. Restituisce la lezione finale.
      async function buildFusedLesson(text, subjectKey, topic, engs, onStep) {
        const AI = window.AlgorAI;
        const pair = engs.length >= 2 ? [engs[0], engs[1]] : [engs[0], engs[0]];
        const roles = ['fedele', 'didattico'];
        const names = [...new Set(pair)].map(p => AI.nameOf(p));
        onStep && onStep(pair[0] === pair[1] ? names[0] + ': preparo due versioni della lezione…' : names.join(' e ') + ' preparano la lezione…');
        const one = (p, i) => AI.ask(lessonPrompt(text, subjectKey, topic, roles[i]), { provider: p, json: true, temperature: 0.2 })
          .then(raw => ({ ok: true, L: parseAiLesson(raw, text, subjectKey, topic), engine: p }))
          .catch(e => { console.warn('AI ' + p + ':', e); return { ok: false, error: e, engine: p }; });
        const seq = pair[0] === pair[1] && ['chrome', 'webllm', 'ollama'].includes(pair[0]);
        let res;
        if (seq) { res = [await one(pair[0], 0)]; onStep && onStep('Seconda versione…'); res.push(await one(pair[1], 1)); }
        else res = await Promise.all(pair.map(one));   // 42.9k: anche con lo stesso motore le due versioni partono INSIEME (prima la seconda aspettava la prima: tempo raddoppiato)
        const good = res.filter(r => r.ok);
        if (!good.length) throw res[0].error || new Error('Nessuna AI ha risposto');
        onStep && onStep(good.length > 1 ? 'Fondo le due risposte in un’unica lezione…' : 'Rifinisco la lezione…');
        let L;
        if (good.length > 1) L = fuseLessons(good, text);
        else {
          try { VSApp.toast('Una delle due AI non ha risposto: uso l’altra'); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
          L = finishAiLesson(good[0].L, text); L.fusion = { engines: [good[0].engine], baseEngine: good[0].engine, scores: [], added: 0, facts: 0, questions: 0, terms: 0, single: true };
        }
        L.engine = good.length > 1 ? (names.length > 1 ? names.join(' + ') : names[0] + ' · 2 versioni') + ' (fuse)' : AI.nameOf(good[0].engine);
        return L;
      }
      // Percorso con un solo motore «forzato» (riscrittura delle lezioni dall'editor) o senza elenco di motori: una sola AI
      async function buildGeminiLesson(text, subjectKey, topic, apiKey) {
        const prompt = lessonPrompt(text, subjectKey, topic, 'fedele');
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } })
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message || `Errore Gemini (${res.status})`); }
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        const L = finishAiLesson(parseAiLesson(raw, text, subjectKey, topic), text);
        L.engine = window.AlgorAI.label();
        return L;
      }

      // Fedeltà al libro: toglie ciò che l'AI ha inventato (numeri/date assenti dal testo, risposte non presenti nel libro)

      // ---------------------------------------------------------------
      // Niente ripetizioni: ogni informazione compare una volta sola nella lezione.
      // Si confrontano le frasi (radici delle parole, "contenimento" ≥ soglia) tra capitoli, aneddoti, curiosità, termini, quiz.
      // Il riassunto, che per sua natura riprende il testo, viene accorciato in "idee chiave" invece di copiare frasi intere.
      // ---------------------------------------------------------------
      // Coppie di frasi che dicono la stessa cosa in punti diversi della lezione (per controlli e test)
      function dedupeSource(t) {
        const seen = [];
        return String(t || '').split(/\n{2,}/).map(par => dSplit(par).filter(x => { if (dSame(x, seen, 0.9)) return false; seen.push(dToks(x)); return true; }).join(' ')).filter(Boolean).join('\n\n');
      }
      // strict = true: niente ripiego sul motore locale (serve per riscrivere le lezioni)
      async function buildLesson(text, subjectKey, topic, strict = false, onStep) {
        const apiKey = getApiKey();
        if (apiKey) {
          try {
            let engs = []; try { engs = window.AlgorAI.engines ? window.AlgorAI.engines() : []; } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
            // 41.39: con almeno un motore disponibile la lezione nasce dalla fusione di due risposte; la lezione viene mostrata solo a fusione finita
            if (engs.length) return await buildFusedLesson(text, subjectKey, topic, engs, onStep);
            return await buildGeminiLesson(text, subjectKey, topic, apiKey);
          }
          catch (e) { console.warn(e); if (strict) throw e; VSApp.toast('AI non disponibile (' + String((e && e.message) || e || 'motivo sconosciuto').slice(0, 110) + '): uso il motore locale, lezione più semplice'); }
        } else if (strict) throw new Error('Nessuna AI disponibile');
        return buildLocalLesson(text, subjectKey, topic);
      }

      /* 41.90 — CONTROLLO DI QUALITÀ. Quando l'AI ha finito di preparare la lezione, prima di darla all'utente si controlla che:
         1) non ci siano ripetizioni (capitoli, fatti, termini, domande);
         2) le domande siano coerenti (ben formate, opzioni diverse, risposta valida, parlano davvero del libro / della lezione);
         3) tutti i temi principali del libro siano nella lezione E abbiano almeno una domanda, e ogni capitolo abbia la sua domanda;
         4) le foto ci siano (introduzione + un capitolo per foto): quelle mancanti si cercano di nuovo (2 tentativi).
         Dove manca qualcosa si ripara usando SOLO frasi del libro (niente invenzioni). Se qualcosa non si può riparare la lezione passa lo stesso, con un avviso. */

      async function makeLesson() {
        const text = $('scan-ocr-text').value.trim();
        if (text.length < 15) { VSApp.toast('Il testo è troppo corto per preparare una lezione'); return; }
        const route = updateMakeLessonGuidance(text);
        if (route && (route.kind === 'grammar' || route.kind === 'math') && !makeLesson._skipHint) {
          const labName = route.kind === 'grammar' ? (route.grammar && route.grammar.label) : 'Matematica e geometria';
          const ok = confirm('Questo testo sembra un esercizio di ' + labName + '.\n\n• Annulla e usa il laboratorio (consigliato per svolgerlo)\n• OK per preparare comunque una lezione di studio/ripasso');
          if (!ok) return;
        }
        makeLesson._skipHint = false;
        const subjectKey = sel.value;
        const topic = $('scan-topic').value.trim() || guessTopic(text);
        const btn = $('scan-make-lesson'), label = $('scan-make-label');
        try { closeLiveCam(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        btn.disabled = true;
        label.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> Preparo la lezione...`;
        let lesson = null;
        const unit = ($('scan-unit').value || '').trim();
        const prev = $('scan-attach').value ? getLessons().find(x => x.id === $('scan-attach').value) : null;
        const fullText = dedupeSource(prev ? (prev.sourceText || '') + '\n\n' + text : text);
        const topicFinal = prev && !$('scan-topic').dataset.touched ? prev.topic : topic;
        try {
          lesson = await buildLesson(fullText, prev ? prev.subject : subjectKey, topicFinal, false, step => { label.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> ${esc(step)}`; });
          lesson.sourceText = fullText;
          lesson.ocrEngine = scan.ocrEngine || 'Testo inserito';
          lesson.createdAt = prev ? prev.createdAt : Date.now();
          lesson.updatedAt = Date.now();
          lesson.id = prev ? prev.id : 'L' + lesson.createdAt;
          lesson.unit = unit || (prev && prev.unit) || '';
          if (scan.levelDet) {
            lesson.detectedLevel = {
              level: scan.levelDet.level,
              year: scan.levelDet.year,
              label: scan.levelDet.label,
              confidence: scan.levelDet.confidence
            };
          }
          if (scan.curriculumPick) {
            lesson.curriculum = {
              level: scan.curriculumPick.level,
              year: scan.curriculumPick.year,
              unitId: scan.curriculumPick.unitId,
              topicId: scan.curriculumPick.topicId,
              nuclei: scan.curriculumPick.nuclei || [],
              terms: scan.curriculumPick.terms || []
            };
            if (!lesson.unit && scan.curriculumPick.unitTitle) lesson.unit = scan.curriculumPick.unitTitle;
            // Se il motore locale ha prodotto poche sezioni, arricchisci con i nuclei del curriculum
            if ((!lesson.sections || lesson.sections.length < 2) && (scan.curriculumPick.nuclei || []).length) {
              lesson.sections = (scan.curriculumPick.nuclei || []).map(n => ({ title: n, content: (lesson.sections && lesson.sections[0] && lesson.sections[0].content) || '' }));
            }
            if ((!lesson.keyTerms || lesson.keyTerms.length < 2) && (scan.curriculumPick.terms || []).length) {
              const existing = new Set((lesson.keyTerms || []).map(k => (k.term || '').toLowerCase()));
              const extra = scan.curriculumPick.terms.filter(t => !existing.has(t.toLowerCase())).map(t => ({ term: t, definition: '' }));
              lesson.keyTerms = (lesson.keyTerms || []).concat(extra).slice(0, 12);
            }
            if ((!lesson.remember || lesson.remember.length < 2) && (scan.curriculumPick.nuclei || []).length) {
              lesson.remember = scan.curriculumPick.nuclei.slice(0, 5);
            }
          }
          if (prev) lesson.pages = (prev.pages || 1) + 1;
          lesson = await qualityGate(lesson, fullText, step => { label.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> ${esc(step)}`; });   // 41.90: controllo prima di darla all'utente
          saveLesson(lesson, !prev);
          try { window.dispatchEvent(new CustomEvent('am:pages', { detail: { lessonId: lesson.id, append: !!prev, images: scan.images.map(i => ({ url: i.url, rot: i.rot || 0 })) } })); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}   // 41.38: pagine per «Figure dalla pagina»
          if (prev) VSApp.toast('Pagina aggiunta: la lezione ora è un unico racconto');
          window.dispatchEvent(new CustomEvent('am:lesson', { detail: lesson }));
          $('modal-scan').classList.remove('open');
          openLesson(lesson);
        } catch (err) {
          console.error(err);
          VSApp.toast('Errore: ' + err.message);
        } finally {
          btn.disabled = false;
          label.textContent = 'Prepara la lezione'; $('scan-attach').value = '';
        }
      }

      // ------------------------------------------------------------------
      // Rendering lezione
      // ------------------------------------------------------------------
      function openLesson(L) {
        try { closeLiveCam(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}   // 41.35: la schermata nera «N pagine scattate» non deve restare sopra la lezione appena creata (si usciva solo col gesto indietro)
        scan.lesson = L;
        stopReading();
        const s = SUBJECTS[L.subject] || SUBJECTS.scienze;
        $('lesson-icon').textContent = s.icon;
        $('lesson-subject').textContent = s.name;
        $('lesson-engine').textContent = L.engine;
        $('lesson-title').textContent = L.topic;
        $('lesson-unit').textContent = L.unit ? '📁 ' + L.unit : '';
        $('lesson-unit').style.display = L.unit ? '' : 'none';

        // 41.59: aneddoti/curiosità entrano NELLA lezione (prima erano solo in una scheda nascosta)
        try {
          const beforeA = (L.anecdotes || []).length, beforeC = (L.curiosities || []).length;
          ensureFacts(L);
          if ((L.anecdotes || []).length > beforeA || (L.curiosities || []).length > beforeC) {
            try { saveLesson(L, false); } catch (e2) { /* ok */ }
          }
        } catch (e) { /* ok */ }
        // Lezione
        let h = `<div class="lesson-intro">${esc(L.intro)}</div>`;
        L.sections.forEach((sec, i) => {
          h += `<div class="lesson-section"><h3><span class="num">${i + 1}</span>${esc(sec.title)}</h3><p>${esc(sec.content)}</p></div>`;
          // inserisce una curiosità legata tra un capitolo e l'altro, se c'è
          const cu = (L.curiosities || [])[i];
          if (cu && cu.text) {
            h += `<div class="fact-card ${cu.fromText ? 'fromtext' : 'curio'} fact-card--inline"><div class="fc-ico">${cu.fromText ? '🔎' : '✨'}</div><div><h4>${esc(cu.title || 'Lo sapevi?')}</h4><p>${esc(cu.text)}</p></div></div>`;
          }
        });
        // aneddoti e curiosità rimanenti in blocco dedicato
        const usedCu = Math.min((L.sections || []).length, (L.curiosities || []).length);
        const restCu = (L.curiosities || []).slice(usedCu);
        const an = L.anecdotes || [];
        if (an.length || restCu.length) {
          h += `<div class="pane-title" id="lesson-facts-title">Aneddoti e curiosità</div><div class="lesson-facts">`;
          an.forEach(a => {
            h += `<div class="fact-card ${a.fromText ? 'fromtext' : 'anec'}"><div class="fc-ico">${a.fromText ? '🔎' : '📜'}</div><div><h4>${esc(a.title)}</h4><p>${esc(a.text)}</p></div></div>`;
          });
          restCu.forEach(c => {
            h += `<div class="fact-card ${c.fromText ? 'fromtext' : 'curio'}"><div class="fc-ico">${c.fromText ? '🔎' : '✨'}</div><div><h4>${esc(c.title || 'Lo sapevi?')}</h4><p>${esc(c.text)}</p></div></div>`;
          });
          h += `</div>`;
        }
        if (L.keyTerms?.length) {
          h += `<div class="pane-title">Parole chiave</div><div class="glossary">` +
            L.keyTerms.map(k => `<div class="glossary-item"><strong>${esc(k.term)}</strong><span>${esc(k.definition)}</span></div>`).join('') + `</div>`;
        }
        if (L.remember?.length) {
          h += `<div class="lesson-section"><h3>📌 Da ricordare</h3><ul>${L.remember.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>`;
        }
        if (L.sources && L.sources.length) {   // 1.0.51: fonti libere con link (obbligo di citazione della licenza CC BY-SA)
          h += `<div class="lesson-section"><h3>Fonti</h3><ul>${L.sources.filter(x => x && /^https:\/\//.test(x.url || '')).map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a> · ${esc(x.site)}, licenza ${esc(x.license || 'CC BY-SA')}</li>`).join('')}</ul></div>`;
        }
        if (L.homeworkTips?.length) {
          h += `<div class="lesson-section"><h3>📝 Il tuo compito: come svolgerlo</h3><ul>${L.homeworkTips.map(r => typeof r === 'string' ? `<li>${esc(r)}</li>` : `<li style="margin-bottom:6px;"><strong style="color:var(--text-main);">${esc(r.task)}</strong><br>${esc(r.tip)}</li>`).join('')}</ul></div>`;
        }
        $('pane-lesson').innerHTML = h;

        // Aneddoti e curiosità (pane legacy, resta popolato per compatibilità)
        let f = '';
        if (L.anecdotes?.length) {
          f += `<div class="pane-title">Aneddoti</div>` + L.anecdotes.map(a => `<div class="fact-card ${a.fromText ? 'fromtext' : 'anec'}"><div class="fc-ico">${a.fromText ? '🔎' : '📜'}</div><div><h4>${esc(a.title)}</h4><p>${esc(a.text)}</p></div></div>`).join('');
        }
        if (L.curiosities?.length) {
          f += `<div class="pane-title">Curiosità</div>` + L.curiosities.map(c => `<div class="fact-card ${c.fromText ? 'fromtext' : 'curio'}"><div class="fc-ico">${c.fromText ? '🔎' : '✨'}</div><div><h4>${esc(c.title)}</h4><p>${esc(c.text)}</p></div></div>`).join('');
        }
        $('pane-facts').innerHTML = f || '<p class="hint-text">Nessun aneddoto disponibile per questo testo.</p>';

        renderQuiz(L);
        $('lesson-source').textContent = L.sourceText || '';
        switchPane('lesson');
        $('modal-lesson').classList.add('open');
        document.body.classList.add('vs-lesson-open');
        document.body.classList.remove('vs-home-on');
        window.dispatchEvent(new CustomEvent('am:lesson-open', { detail: L }));
      }


      function switchPane(name) {
        document.querySelectorAll('.lesson-tab').forEach(t => t.classList.toggle('active', t.dataset.pane === name));
        document.querySelectorAll('.lesson-pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + name));
        document.querySelector('.lesson-body').scrollTop = 0;
        window.dispatchEvent(new CustomEvent('am:lesson-pane', { detail: { pane: name, lesson: scan.lesson } }));
      }


      // ------------------------------------------------------------------
      // Lettura vocale della lezione
      // ------------------------------------------------------------------
      function stopReading() {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        scan.speaking = false;
        $('lesson-speak-label').textContent = 'Leggi';
      }

      function readLesson() {
        if (!('speechSynthesis' in window)) { VSApp.toast('Sintesi vocale non supportata dal browser'); return; }
        if (scan.speaking) { stopReading(); return; }
        const L = scan.lesson; if (!L) return;
        const chunks = [L.intro, ...L.sections.map(s => `${s.title}. ${s.content}`)];
        if (L.anecdotes?.length) chunks.push('Ora un aneddoto. ' + L.anecdotes[0].title + '. ' + L.anecdotes[0].text);
        if (L.curiosities?.length) chunks.push('E una curiosità. ' + L.curiosities[0].text);
        chunks.push('Fine della lezione. Adesso mettiti alla prova con il quiz.');
        const voices = window.speechSynthesis.getVoices();
        const it = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('it'));
        scan.speaking = true;
        $('lesson-speak-label').textContent = 'Ferma';
        chunks.forEach((c, i) => {
          const u = new SpeechSynthesisUtterance(c);
          u.lang = 'it-IT'; if (it) u.voice = it; u.rate = 1;
          if (i === chunks.length - 1) u.onend = () => stopReading();
          window.speechSynthesis.speak(u);
        });
      }

      // ------------------------------------------------------------------
      // Da lezione a mappa concettuale + Tutor
      // ------------------------------------------------------------------
      async function lessonToMap() {
        const L = scan.lesson; if (!L) return;
        try { if (window.VSCore && window.VSCore.markMapSeen) window.VSCore.markMapSeen(L.id); } catch (_e) {}
        // 41.5: se per questa lezione esiste già una mappa salvata (magari corretta a mano) la riapro invece di rigenerarla
        const saved = VSApp.savedMapFor && VSApp.savedMapFor(L.id);
        const nodes = [];
        const rootId = 'root_' + Date.now().toString(36);
        nodes.push({ id: rootId, parentId: null, text: L.topic, relation: '', colorIdx: 0, x: 0, y: 0 });
        L.sections.slice(0, 5).forEach((s, i) => {
          const cIdx = (i % (VSApp.palette.length - 1)) + 1;
          const bId = rootId + '_b' + i;
          nodes.push({ id: bId, parentId: rootId, text: s.title, relation: i === 0 ? 'introduce' : 'comprende', colorIdx: cIdx, x: 0, y: 0 });
          const sub = s.content.split(/(?<=[.!?])\s+/).filter(x => x.length > 10).slice(0, 2);
          sub.forEach((x, j) => {
            // Frase completa (senza puntino finale); si accorcia solo oltre 110 caratteri e sempre a fine parola
            let short = x.replace(/[.]+$/, '').trim();
            if (short.length > 110) { const cut = short.slice(0, 110), sp = cut.lastIndexOf(' '); short = cut.slice(0, sp > 60 ? sp : 110).replace(/[,;:\s]+$/, '') + '…'; }
            nodes.push({ id: bId + '_' + j, parentId: bId, text: short, relation: 'dettaglio', colorIdx: cIdx, x: 0, y: 0 });
          });
        });
        if (L.keyTerms?.length) {
          const kId = rootId + '_k';
          const cIdx = 5;
          nodes.push({ id: kId, parentId: rootId, text: 'Parole chiave', relation: 'lessico', colorIdx: cIdx, x: 0, y: 0 });
          L.keyTerms.slice(0, 4).forEach((k, j) => nodes.push({ id: kId + '_' + j, parentId: kId, text: k.term, relation: 'termine', colorIdx: cIdx, x: 0, y: 0 }));
        }
        if (!(saved && VSApp.openSavedMap(saved.id))) VSApp.loadMap(L.topic, nodes, L.id);
        stopReading();
        $('modal-lesson').classList.remove('open');
        document.body.classList.remove('vs-lesson-open');   // 41.5: la mappa torna visibile subito (la classe la nascondeva) e si ricentra a contenitore visibile
        // 1.0.10: passa davvero allo Studio; senza, la Home (o la scheda lezione) restava sopra la mappa e ne copriva i pulsanti
        try { if (window.VSShell && !document.body.classList.contains('kids-on')) window.VSShell.go('studio'); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        try { requestAnimationFrame(() => { try { VSApp.centerCamera(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} }); setTimeout(() => { try { VSApp.centerCamera(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} }, 250); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        VSApp.toast('Mappa creata dalla lezione');
        const tutorBtn = document.getElementById('btn-toggle-tutor');
        const widget = document.getElementById('tutor-widget');
        // 41.5: dal pulsante «Mappa» della lezione il Prof. Leo NON si apre da solo (copriva metà mappa); con «Mappa + Tutor» sì
        if (!window.__vsMapOnly && tutorBtn && widget && !widget.classList.contains('open')) setTimeout(() => tutorBtn.click(), 350);
      }

      // ------------------------------------------------------------------
      // Archivio lezioni
      // ------------------------------------------------------------------
      // le lezioni già salvate: si ripuliscono una volta anche nella memoria, perché Tutor e Bambini la leggono direttamente
      try { const a = JSON.parse(localStorage.getItem(LESSONS_KEY) || '[]'); if (a.some(L => L && Array.isArray(L.quiz) && L.quiz.some(isCloze))) localStorage.setItem(LESSONS_KEY, JSON.stringify(a.map(L => (L && Array.isArray(L.quiz)) ? Object.assign({}, L, { quiz: L.quiz.filter(q => !isCloze(q)) }) : L))); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
      function storeLessons(all) {
        try { localStorage.setItem(LESSONS_KEY, JSON.stringify(all)); return true; }
        catch (e) { console.warn(e); VSApp.toast('Memoria piena: elimina qualche lezione vecchia'); return false; }
      }
      // Salva: se la lezione esiste la aggiorna al suo posto, altrimenti la mette in cima
      function saveLesson(L, toTop = true) {
        try { balanceQuiz(L); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        const all = getLessons();
        const i = all.findIndex(x => x.id === L.id);
        if (i >= 0 && !toTop) all[i] = L; else { if (i >= 0) all.splice(i, 1); all.unshift(L); }
        storeLessons(all);
        window.dispatchEvent(new CustomEvent('am:lessons-changed'));
      }
      function deleteLesson(id) {
        const all = getLessons();
        const L = all.find(x => x.id === id);
        storeLessons(all.filter(x => x.id !== id));
        window.dispatchEvent(new CustomEvent('am:lessons-changed'));
        return L;
      }
      function renderRecent() {
        const all = getLessons();
        $('recent-lessons-box').style.display = all.length ? 'flex' : 'none';
        $('recent-lessons').innerHTML = all.slice(0, 5).map(L => `
          <div class="recent-item" data-id="${L.id}" role="button" tabindex="0">
            <span>${SUBJECTS[L.subject]?.icon || '📘'}</span>
            <span class="ri-title">${esc(L.topic)}</span>
            <span class="ri-meta">${window.vsDate(L.createdAt || L.updatedAt || L.at) || '—'}</span>
            <button class="ri-del" data-del="${L.id}" title="Elimina">✕</button>
          </div>`).join('');
        $('recent-lessons').querySelectorAll('.recent-item').forEach(el => el.addEventListener('click', e => {
          if (e.target.closest('[data-del]')) {
            if (window.AlgorLib) window.AlgorLib.remove(e.target.dataset.del); else deleteLesson(e.target.dataset.del);
            renderRecent(); return;
          }
          const L = getLessons().find(x => x.id === el.dataset.id);
          if (L) { $('modal-scan').classList.remove('open'); openLesson(L); }
        }));
      }

      // ------------------------------------------------------------------
      // Eventi
      // ------------------------------------------------------------------
      $('btn-open-scan').addEventListener('click', openScanner);
      $('scan-input-camera').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
      // 41.5: fotocamera DENTRO l'app. Sul tablet il modulo «capture» apre l'app Fotocamera e a volte la foto non torna indietro
      // (la pagina viene scaricata dalla memoria): qui l'anteprima è nella pagina, scatti e la pagina è già aggiunta. Più pagine di fila.
      let camStream = null, camShots = 0;
      /* 1.0.12 — Tablet/pieghevoli: l'anteprima a 2560×1920 + sfondi animati sotto lo strato nero facevano laggare la fotocamera.
         Ora: anteprima 1920×1440 a max 30 fps, animazioni in pausa mentre la camera è aperta, foto a piena risoluzione con ImageCapture
         (se disponibile), e se Android spegne la camera (app in background / piegatura) la riapre da sola. */
      let camVis = null;
      function closeLiveCam() {
        try { if (camStream) camStream.getTracks().forEach(t => t.stop()); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        camStream = null; const o = document.getElementById('scan-cam'); if (o) o.remove();
        if (camVis) { document.removeEventListener('visibilitychange', camVis); camVis = null; }
        document.body.classList.remove('vs-cam-open');
      }
      async function openLiveCam() {
        const fallback = () => $('scan-input-camera').click();
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.isSecureContext) { fallback(); return; }
        try {
          camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30, max: 30 } }, audio: false });
        } catch (e) { VSApp.toast('Fotocamera non disponibile qui: scegli la foto dalla galleria'); fallback(); return; }
        camShots = 0;
        const o = document.createElement('div'); o.id = 'scan-cam'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Fotocamera');
        o.innerHTML = '<video autoplay playsinline muted></video><div class="sc-bar"><button type="button" class="sc-x" data-c="cancel">Annulla</button><button type="button" class="sc-shot" data-c="shot" aria-label="Scatta"></button><button type="button" class="sc-ok" data-c="done">Fine</button></div><div class="sc-n" aria-live="polite"></div>';
        document.body.appendChild(o);
        document.body.classList.add('vs-cam-open');
        const v = o.querySelector('video'); v.srcObject = camStream; v.play().catch(() => { });
        let ic = null;
        try { const tr = camStream.getVideoTracks()[0]; if (tr && window.ImageCapture) ic = new ImageCapture(tr); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        // Android spegne la camera in background o quando si piega/spiega il telefono: se la traccia è finita, la riapro
        camVis = () => {
          if (document.hidden) return;
          const tr = camStream && camStream.getVideoTracks()[0];
          if (!tr || tr.readyState === 'ended') { const n = camShots; closeLiveCam(); openLiveCam().then(() => { camShots = n; }); }
          else v.play().catch(() => { });
        };
        document.addEventListener('visibilitychange', camVis);
        let busy = false;
        const accept = b => {
          busy = false;
          if (!b) { VSApp.toast('Foto non riuscita, riprova'); return; }
          addFiles([new File([b], 'pagina-' + Date.now() + '.jpg', { type: 'image/jpeg' })]); camShots++;
          const n = o.querySelector('.sc-n'); if (n) n.textContent = camShots + (camShots === 1 ? ' pagina scattata' : ' pagine scattate');
          o.classList.add('flash'); setTimeout(() => o.classList.remove('flash'), 150);
        };
        const grab = () => {
          const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; cv.getContext('2d').drawImage(v, 0, 0);
          cv.toBlob(accept, 'image/jpeg', 0.92);
        };
        o.addEventListener('click', ev => {
          const c = ev.target.closest('[data-c]'); if (!c) return;
          if (c.dataset.c === 'shot') {
            if (busy) return;
            if (!v.videoWidth) { VSApp.toast('Un attimo: la fotocamera si sta avviando'); return; }
            busy = true;
            if (ic && ic.takePhoto) ic.takePhoto().then(accept).catch(() => { try { grab(); } catch(_e){ busy = false; window.VSLog&&VSLog.warn('scanner',_e); } });
            else grab();
          } else closeLiveCam();
        });
      }
      $('scan-cam-btn').addEventListener('click', openLiveCam);
      $('scan-input-files').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
      $('scan-run-ocr').addEventListener('click', runOcr);
      $('scan-ai-fix').addEventListener('click', manualAiFix);
      $('scan-make-lesson').addEventListener('click', makeLesson);
      const ocrTa = $('scan-ocr-text');
      if (ocrTa && !ocrTa.__vsCompWired) {
        ocrTa.__vsCompWired = true;
        let tmr;
        ocrTa.addEventListener('input', () => {
          clearTimeout(tmr);
          tmr = setTimeout(() => {
            const tx = ocrTa.value || '';
            showGrammarExerciseBanner(tx);
            showMathExerciseBanner(tx);
            updateMakeLessonGuidance(tx);
          }, 400);
        });
      }
      $('scan-back').addEventListener('click', () => goStep(1));
      $('scan-skip-ocr').addEventListener('click', () => {
        scan.ocrEngine = 'Testo inserito';
        $('scan-ocr-text').value = ''; $('scan-topic').value = '';
        renderSubjectBadge(sel.value || 'storia', null, []);
        goStep(2);
        $('scan-ocr-text').focus();
      });
      // Riconoscimento materia live quando l'utente modifica/incolla il testo
      let detTimer = null;
      $('scan-ocr-text').addEventListener('input', () => {
        clearTimeout(detTimer);
        detTimer = setTimeout(() => {
          const t = $('scan-ocr-text').value;
          if (t.trim().length < 40) return;
          const det = detectSubject(t);
          sel.value = det.key;
          renderSubjectBadge(det.key, det.confidence, det.ranking);
          if (!$('scan-topic').value.trim()) $('scan-topic').value = guessTopic(t);
        }, 600);
      });
      sel.addEventListener('change', () => {
        renderSubjectBadge(sel.value, null, scan.ranking);
        fillUnitPickers(sel.value);
        const _tx = $('scan-ocr-text').value || scan.text || ''; showCurriculumSuggestions(sel.value, _tx); showGrammarExerciseBanner(_tx); showMathExerciseBanner(_tx); updateMakeLessonGuidance(_tx);
      });
      $('scan-topic').addEventListener('input', () => { $('scan-topic').dataset.touched = '1'; });
      $('scan-attach').addEventListener('change', () => {
        const L = getLessons().find(x => x.id === $('scan-attach').value);
        if (L) { if (L.unit) $('scan-unit').value = L.unit; if (!$('scan-topic').dataset.touched) $('scan-topic').value = L.topic; sel.value = L.subject; renderSubjectBadge(L.subject, null, scan.ranking); }
        $('scan-make-label').textContent = L ? 'Aggiungi alla lezione' : 'Prepara la lezione';
      });
      $('scan-all-lessons').addEventListener('click', () => { $('modal-scan').classList.remove('open'); window.AlgorLib && window.AlgorLib.open(); });

      const drop = $('scan-drop');
      ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('drag'); }));
      drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
      // Incolla immagine dagli appunti
      document.addEventListener('paste', e => {
        if (!$('modal-scan').classList.contains('open')) return;
        const imgs = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
        if (imgs.length) addFiles(imgs);
      });

      document.querySelectorAll('.lesson-tab').forEach(t => t.addEventListener('click', () => switchPane(t.dataset.pane)));
      $('lesson-speak').addEventListener('click', readLesson);
      $('lesson-copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(lessonAsText(scan.lesson)); VSApp.toast('Lezione copiata negli appunti'); }
        catch { VSApp.toast('Copia non riuscita'); }
      });
      $('lesson-to-map').addEventListener('click', lessonToMap);
      document.querySelectorAll('[data-close="modal-lesson"], [data-close="modal-scan"]').forEach(b => b.addEventListener('click', () => {
        document.getElementById(b.dataset.close).classList.remove('open');
        stopReading();
      }));

      try {
        const MK = 'vs_quizbal_v1', ids = new Set(JSON.parse(localStorage.getItem(MK) || '[]')), all = getLessons();
        let ch = false;
        all.forEach(L => { if (!ids.has(L.id)) { if (balanceQuiz(L)) ch = true; ids.add(L.id); } });
        if (ch) storeLessons(all);
        localStorage.setItem(MK, JSON.stringify([...ids].slice(-300)));
      } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
      // Esposto per test
      window.addEventListener('am:lessons-changed', () => { try { renderRecent(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} });
      window.AlgorScanner = { qualityGate, fuseLessons, parseAiLesson, finishAiLesson, buildFusedLesson, lessonPrompt, balanceQuiz, dedupeSource, dedupeLesson, repeatsIn, detectSubject, detectGrammarExercise, detectMathExercise, routeCompetence, buildLocalLesson, buildLesson, groundLesson, unifySections, guessTopic, openLesson, lessonAsText, getLessons, saveLesson, deleteLesson, storeLessons, SUBJECTS, esc, get current() { return scan.lesson; } };
    })();
