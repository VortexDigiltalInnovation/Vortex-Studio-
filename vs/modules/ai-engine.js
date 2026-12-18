/* Vortex Study v25 — modulo: Motore AI libero */
// =====================================================================
    // MODULO 15 — MOTORE AI LIBERO (senza chiavi)
    // Instrada tutte le richieste "Gemini" dell'app verso un motore gratuito:
    //  - AI integrata di Chrome (Gemini Nano, Prompt API, sul dispositivo)
    //  - WebLLM (modelli aperti Qwen / Llama / Gemma eseguiti nel browser con WebGPU)
    //  - Ollama (modelli aperti sul proprio computer)
    //  - Pollinations Classic (AI nel cloud, gratis, senza account né chiave)
    //  - Puter (grandi modelli, legge anche le foto, account Puter gratuito)
    // Se il motore non risponde, l'app ricade sui motori locali già presenti.
    // =====================================================================
    (function () {
      const CFG_KEY = 'algormind_ai_engine_v1';
      const FREE = 'algormind-free-ai';
      const $ = id => document.getElementById(id);
      const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const WEBLLM_MODELS = [
        { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', n: 'Qwen 2.5 · 1.5B', size: 'circa 1 GB', note: 'Veloce, va bene su quasi tutti i PC' },
        { id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC', n: 'Qwen 2.5 · 3B', size: 'circa 2 GB', note: 'Più preciso in italiano' },
        { id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', n: 'Llama 3.2 · 3B', size: 'circa 2 GB', note: 'Buon equilibrio' },
        { id: 'gemma-2-2b-it-q4f16_1-MLC', n: 'Gemma 2 · 2B', size: 'circa 1,5 GB', note: 'Modello aperto di Google' }
      ];
      const cfg = Object.assign({ provider: 'auto', proxyUrl: '', proxyToken: '', webllmModel: WEBLLM_MODELS[0].id, webllmReady: false, ollamaUrl: 'http://localhost:11434', ollamaModel: 'llama3.2', ollamaOk: false, cloudOk: true, puterOn: false }, (() => { try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch { return {}; } })());
      // 41.68: il Worker personale (lo stesso della sincronizzazione, vs/sync-config.js) è l'indirizzo predefinito del backend AI: resta da inserire solo il token.
      const DEFAULT_PROXY = String((window.VS_SYNC_DEFAULT && window.VS_SYNC_DEFAULT.url) || '').trim().replace(/\/+$/, '');
      if (!String(cfg.proxyUrl || '').trim() && DEFAULT_PROXY) cfg.proxyUrl = DEFAULT_PROXY;
      const save = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} };
      // 41.83: il token del server AI è lo stesso della sincronizzazione (VORTEX_ACCESS_TOKEN). Se qui è vuoto ma il profilo di sincronizzazione punta allo stesso Worker, si usa quello.
      const proxyTok = () => {
        const t = String(cfg.proxyToken || '').trim(); if (t) return t;
        try { const sc = JSON.parse(localStorage.getItem('vs_sync_v1') || 'null'); if (sc && sc.token && sc.url && String(sc.url).replace(/\/+$/, '') === String(cfg.proxyUrl || '').replace(/\/+$/, '')) return String(sc.token).trim(); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
        return '';
      };
      const proxyReady = () => !!(String(cfg.proxyUrl || '').trim() && proxyTok());
      const realKey = () => { try { return (localStorage.getItem('algormind_gemini_key') || '').trim(); } catch { return ''; } };
      let chromeState = 'unknown';   // available | downloadable | downloading | unavailable | no
      let lastUsed = '';

      // ---------------------------------------------------------------
      // Scelta del motore
      // ---------------------------------------------------------------
      let forced = '';
      // Esegue fn usando per forza un motore (es. 'cloud' per riscrivere le lezioni)
      async function withProvider(p, fn) { const old = forced; forced = p; try { return await fn(); } finally { forced = old; } }
      /* 1.0.1 / 1.0.13 — «Interruttore» dei motori in Automatico: un motore lento o in errore viene saltato
         e la richiesta passa al successivo, invece di ripetere lo stesso timeout a ogni lezione.
         quota: 15 min · auth: 30 min · rete: 1 min · timeout: già dal 1° errore, 2 min (dopo 3: 8 min) · altro: dopo 2 errori, 5 min.
         «Risposta in formato non leggibile» NON conta: il motore risponde, è la risposta a essere sbagliata. */
      const badEng = {};
      const isBad = p => !!(badEng[p] && Date.now() < badEng[p].until);
      function noteOk(p) { if (badEng[p]) delete badEng[p]; }
      function noteFail(p, kind, e) {
        if (!p || forced || kind === 'json') return;
        const b = badEng[p] || (badEng[p] = { n: 0, until: 0, kind: '' });
        b.n++; b.kind = kind || 'other';
        let min = 0;
        if (kind === 'quota') min = 15;
        else if (kind === 'auth') min = 30;
        else if (kind === 'network') min = 1;
        else if (kind === 'timeout') min = b.n >= 3 ? 8 : 2;   // 1.0.13: non restare 45s×3 sullo stesso server lento
        else if (b.n >= 2) min = 5;
        if (min) b.until = Date.now() + min * 60000;
        try { window.VSLog && VSLog.warn('motore AI', p + ': ' + (kind || 'other') + ' · ' + String((e && e.message) || e || '').slice(0, 120)); } catch(_e){window.VSLog&&VSLog.warn('ai-engine',_e)}
      }
      const resetBad = () => { Object.keys(badEng).forEach(k => delete badEng[k]); };
      const KIND_TXT = { quota: 'limite raggiunto', auth: 'chiave o token non validi', network: 'non raggiungibile', timeout: 'troppo lento', other: 'non risponde' };
      function skippedNow() { return Object.keys(badEng).filter(isBad).map(k => (NAMES[k] || k) + ' (' + (KIND_TXT[badEng[k].kind] || 'non risponde') + ')'); }
      function freeChain() {
        const out = [];
        if (proxyReady()) out.push('proxy');   // 41.83: server personale (Gemini con la tua chiave sul Worker) prima degli altri motori gratuiti
        if (cfg.puterOn && !puterBad()) out.push('puter');
        if (cfg.ollamaOk) out.push('ollama');
        if (cfg.cloudOk !== false && navigator.onLine !== false) out.push('cloud');
        if (chromeState === 'available') out.push('chrome');
        if (cfg.webllmReady) out.push('webllm');
        return out;
      }
      function freeProvider() {
        if (forced) return forced;
        const p = cfg.provider;
        if (['chrome', 'webllm', 'ollama', 'cloud', 'puter', 'proxy'].includes(p)) return p;
        if (p !== 'auto') return '';
        const c = freeChain();
        return c.find(x => !isBad(x)) || c[0] || '';   // se sono tutti «in pausa» si riprova comunque il primo: meglio un tentativo che nessuna AI
      }
      // Quale motore userebbe adesso l'app ('gemini', 'puter', 'cloud', ... oppure '')
      function provider() { const k = effectiveKey(); return !k ? '' : k === FREE ? freeProvider() : 'gemini'; }
      // Può leggere direttamente una foto con qualità alta?
      const canReadPhotos = () => ['gemini', 'puter', 'proxy'].includes(provider());
      function effectiveKey() {
        if (forced) return FREE;
        const p = cfg.provider;
        if (p === 'local') return '';
        if (p === 'gemini') return realKey();
        if (p === 'proxy') return proxyReady() ? FREE : '';
        if (p === 'auto' && realKey()) return realKey();
        return freeProvider() ? FREE : '';
      }
      const NAMES = { chrome: 'AI di Chrome', webllm: 'WebLLM', ollama: 'Ollama', gemini: 'Gemini AI', cloud: 'AI gratuita online', puter: 'Puter AI' , proxy: 'AI protetta · server personale'};
      function label(vision) {
        const fp = effectiveKey() === FREE ? freeProvider() : 'gemini';
        if (fp === 'gemini') return vision ? 'Gemini Vision' : 'Gemini AI';
        if (fp === 'webllm') { const m = WEBLLM_MODELS.find(x => x.id === cfg.webllmModel); return 'WebLLM · ' + (m ? m.n : cfg.webllmModel); }
        if (fp === 'ollama') return 'Ollama · ' + cfg.ollamaModel;
        if (fp === 'puter') return vision ? 'Puter AI Vision' : 'Puter AI';
        return NAMES[fp] || 'AI';
      }

      // ---------------------------------------------------------------
      // AI integrata di Chrome (Prompt API / Gemini Nano)
      // ---------------------------------------------------------------
      const hasLM = () => typeof self.LanguageModel !== 'undefined';
      function lmOpts(withImage, lang) {
        const o = { expectedInputs: [{ type: 'text', languages: [lang] }], expectedOutputs: [{ type: 'text', languages: [lang] }] };
        if (withImage) o.expectedInputs.push({ type: 'image' });
        return o;
      }
      let chromeLang = 'it';
      async function chromeCheck() {
        if (!hasLM()) { chromeState = 'no'; return chromeState; }
        try {
          let a = await LanguageModel.availability(lmOpts(false, 'it'));
          if (a === 'unavailable') { const b = await LanguageModel.availability(lmOpts(false, 'en')); if (b !== 'unavailable') { chromeLang = 'en'; a = b; } }
          else chromeLang = 'it';
          chromeState = a;
        } catch { chromeState = 'unavailable'; }
        return chromeState;
      }
      async function chromeSession(withImage, onProgress) {
        const opts = Object.assign(lmOpts(withImage, chromeLang), {
          initialPrompts: [{ role: 'system', content: 'Sei un insegnante italiano. Rispondi sempre e solo in italiano, in modo chiaro e corretto.' }],
          monitor(m) { m.addEventListener('downloadprogress', e => onProgress && onProgress(e.loaded)); }
        });
        return LanguageModel.create(opts);
      }
      async function runChrome(req) {
        const s = await chromeSession(req.images.length > 0, req.onProgress);
        try {
          let input = req.prompt + (req.json ? '\n\nRispondi SOLO con JSON valido, senza testo prima o dopo.' : '');
          if (req.images.length) {
            const content = [{ type: 'text', value: input }];
            for (const im of req.images) content.push({ type: 'image', value: await b64ToBlob(im.data, im.mime) });
            return await s.prompt([{ role: 'user', content }]);
          }
          return await s.prompt(input);
        } finally { try { s.destroy(); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} }
      }
      async function b64ToBlob(b64, mime) { const r = await fetch(`data:${mime};base64,${b64}`); return r.blob(); }

      // ---------------------------------------------------------------
      // WebLLM (modelli aperti nel browser)
      // ---------------------------------------------------------------
      let webllm = null, engine = null, engineModel = '', loading = null;
      async function loadWebLLM(onProgress) {
        if (!navigator.gpu) throw new Error('Questo browser non supporta WebGPU (serve Chrome o Edge aggiornati su computer)');
        if (engine && engineModel === cfg.webllmModel) return engine;
        if (loading) return loading;
        loading = (async () => {
          webllm = webllm || await import('https://esm.run/@mlc-ai/web-llm@0.2.89');
          const list = (webllm.prebuiltAppConfig && webllm.prebuiltAppConfig.model_list || []).map(m => m.model_id);
          let id = cfg.webllmModel;
          if (list.length && !list.includes(id)) {
            id = list.find(x => /Qwen2\.5-1\.5B-Instruct-q4f16/i.test(x)) || list.find(x => /Instruct.*q4f16/i.test(x)) || list[0];
            cfg.webllmModel = id; save();
          }
          if (engine) { await engine.reload(id); }
          else engine = await webllm.CreateMLCEngine(id, { initProgressCallback: p => onProgress && onProgress(p.progress, p.text) });
          engineModel = id; cfg.webllmReady = true; save();
          return engine;
        })();
        try { return await loading; } finally { loading = null; }
      }
      async function runWebLLM(req) {
        if (req.images.length) throw new Error('WebLLM non legge le immagini: uso l\'OCR integrato');
        const e = await loadWebLLM(req.onProgress);
        const messages = [
          { role: 'system', content: 'Sei un insegnante italiano. Rispondi sempre in italiano corretto.' + (req.json ? ' Rispondi SOLO con un oggetto JSON valido.' : '') },
          { role: 'user', content: req.prompt }
        ];
        const base = { messages, temperature: req.temperature ?? 0.4, max_tokens: req.json ? 8192 : 4096 };
        let r;
        try { r = await e.chat.completions.create(req.json ? { ...base, response_format: { type: 'json_object' } } : base); }
        catch (err) { if (!req.json) throw err; r = await e.chat.completions.create(base); }
        return r.choices?.[0]?.message?.content || '';
      }

      // ---------------------------------------------------------------
      // Ollama (sul computer di casa)
      // ---------------------------------------------------------------
      async function runOllama(req) {
        const url = cfg.ollamaUrl.replace(/\/+$/, '') + '/api/chat';
        const msg = { role: 'user', content: req.prompt };
        if (req.images.length) msg.images = req.images.map(i => i.data);
        const res = await fetch(url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: cfg.ollamaModel, stream: false, format: req.json ? 'json' : undefined, options: { temperature: req.temperature ?? 0.4 }, messages: [{ role: 'system', content: 'Rispondi sempre in italiano.' }, msg] })
        });
        if (!res.ok) throw new Error('Ollama ha risposto con errore ' + res.status);
        const d = await res.json();
        return d?.message?.content || '';
      }


      // ---------------------------------------------------------------
      // Backend AI protetto (endpoint compatibile OpenAI)
      // Le chiavi del provider restano sul server, mai nel browser.
      // ---------------------------------------------------------------
      function studyMemoryContext() {
        const lines = [];
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i) || '';
            if (!/(lesson|lezion|quiz|flash|study|map|diary|compit)/i.test(key)) continue;
            let value;
            try { value = JSON.parse(localStorage.getItem(key) || 'null'); } catch { continue; }
            const seen = new Set();
            const walk = (v, depth = 0) => {
              if (!v || depth > 4 || lines.join('').length > 2600) return;
              if (typeof v === 'string') {
                const s = v.replace(/\s+/g, ' ').trim();
                if (s.length > 3 && s.length < 180 && !seen.has(s)) { seen.add(s); lines.push(s); }
              } else if (Array.isArray(v)) v.slice(-12).forEach(x => walk(x, depth + 1));
              else if (typeof v === 'object') {
                Object.entries(v).slice(0, 18).forEach(([k, x]) => {
                  if (/password|token|secret|key|email|phone|address/i.test(k)) return;
                  if (typeof x === 'string' && /(title|topic|subject|argoment|materia|question|error|weak|difficult|name)/i.test(k)) walk(x, depth + 1);
                  else if (typeof x === 'object') walk(x, depth + 1);
                });
              }
            };
            walk(value);
            if (lines.length > 28) break;
          }
        } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
        return lines.slice(0, 28).join(' · ').slice(0, 2600);
      }
      let lastProxy = null, blockedDirect = 0;
      async function proxyFetch(url, init) {
        try { return await nativeFetch(url, init); }
        catch (e) { throw new Error('Server non raggiungibile: controlla indirizzo e connessione, e che l’origine dell’app (' + location.origin + ') sia autorizzata sul server (CORS).'); }
      }
      function proxyErr(status, data) {
        const m = data && data.error && data.error.message;
        if (status === 401) return 'Token di accesso non valido: controllalo nel Motore AI.';
        if (status === 403) return 'Il server rifiuta questa origine (' + location.origin + '): aggiungila in ALLOWED_ORIGIN.';
        if (status === 429) return m || 'Troppe richieste al server: riprova tra poco.';
        if (status === 413) return 'La richiesta è troppo grande per il server.';
        if (status === 422) return 'Nessun provider del server può leggere le immagini: uso l’OCR integrato.';
        if (status === 502 && data && data.error && data.error.attempts) return 'Tutti i provider del server hanno fallito (' + data.error.attempts.map(a => a.provider + ' ' + (a.status || a.skipped)).join(', ') + ').';
        return m || `Backend AI non disponibile (${status})`;
      }
      async function runProxy(req) {
        const base = String(cfg.proxyUrl || '').trim().replace(/\/+$/, '');
        if (!/^https:\/\//i.test(base)) throw new Error('Configura l’URL HTTPS del backend AI nel Motore AI.');
        if (!proxyTok()) throw new Error('Inserisci il token di accesso del backend AI.');
        const memory = studyMemoryContext();
        const system = 'Sei il tutor didattico di Vortex Study. Rispondi in italiano, con spiegazioni chiare e adatte al livello dello studente. Non inventare dati. Se il contesto non basta, fai una domanda. ' +
          (memory ? 'Memoria didattica locale recente (può essere incompleta; usala solo se pertinente): ' + memory : 'Non è disponibile memoria didattica precedente.') +
          (req.json ? ' Restituisci esclusivamente JSON valido.' : '');
        const userContent = req.images && req.images.length
          ? [{ type: 'text', text: req.prompt || 'Analizza questa immagine per aiutare nello studio.' },
             ...req.images.map(im => ({ type: 'image_url', image_url: { url: `data:${im.mime || 'image/jpeg'};base64,${im.data}` } }))]
          : (req.prompt || '');
        const response = await proxyFetch(base + '/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + proxyTok() },
          body: JSON.stringify({
            model: 'vortex-study',
            messages: req.raw ? [{ role: 'user', content: userContent }] : [{ role: 'system', content: system }, { role: 'user', content: userContent }],   // 41.85: lezioni e scanner (richieste in stile Gemini) senza il prompt da tutor, come con la chiave nel browser
            temperature: req.temperature ?? 0.35,
            max_tokens: req.json ? 32768 : 16384,   // 42.8: tetti alzati (il Worker li porta al massimo reale di ogni provider). 41.90: senza questo il server tagliava la lezione a 4096 token (JSON incompleto → «AI non disponibile»)
            ...(req.json ? { response_format: { type: 'json_object' } } : {}),
            // 1.0.35: domande del Tutor e strumenti brevi (senza foto, non lezioni/scanner) -> prima Groq sul server: risposta in frazioni di secondo. Si disattiva con cfg.groqFast = false.
            ...(!req.raw && !(req.images && req.images.length) && cfg.groqFast !== false ? { prefer: 'fast' } : {})
          })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) { lastProxy = { ok: false, status: response.status, at: Date.now() }; throw new Error(proxyErr(response.status, data)); }
        lastProxy = { ok: true, provider: data.provider || response.headers.get('X-Vortex-Provider') || '?', fallback: Array.isArray(data.fallback) ? data.fallback.length : 0, at: Date.now() };
        return data?.choices?.[0]?.message?.content || '';
      }

      // ---------------------------------------------------------------
      // Pollinations Classic: gratis, senza account; 1 richiesta ogni ~45 s per rete
      // ---------------------------------------------------------------
      let cloudLast = 0, cloudQueue = Promise.resolve();
      const CLOUD_GAP = 46000;
      function runCloud(req) {
        if (req.images.length) return Promise.reject(new Error('L\'AI gratuita online non legge le foto: uso l\'OCR integrato'));
        const job = cloudQueue.then(async () => {
          const wait = cloudLast + CLOUD_GAP - Date.now();
          if (wait > 0) { try { VSApp.toast(`L'AI gratuita è in coda: pronta tra ${Math.ceil(wait / 1000)} secondi…`); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} await new Promise(r => setTimeout(r, wait)); }
          const body = {
            model: 'openai-fast',
            messages: [
              { role: 'system', content: 'Sei un insegnante italiano esperto e preciso. Rispondi sempre in italiano corretto. Non inventare fatti: usa solo informazioni vere e verificabili.' + (req.json ? ' Rispondi SOLO con un oggetto JSON valido, senza testo prima o dopo.' : '') },
              { role: 'user', content: req.prompt }
            ],
            temperature: req.temperature ?? 0.4,
            referrer: 'algormind-studio'
          };
          if (req.json) body.response_format = { type: 'json_object' };
          let res;
          for (let attempt = 0; attempt < 3; attempt++) {
            cloudLast = Date.now();
            // 41.39: se la richiesta non parte nemmeno (niente rete) non c'è nulla da «far riposare»: la coda non deve aspettare 46 s per fallire anch'essa
            try { res = await nativeFetch('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { cloudLast = 0; throw e; }
            if (res.ok) break;
            if (res.status === 400 && body.response_format) { delete body.response_format; continue; }
            if (res.status === 429 || res.status === 402) { await new Promise(r => setTimeout(r, CLOUD_GAP)); continue; }
            break;
          }
          if (!res.ok) throw new Error('AI gratuita online non disponibile (' + res.status + ')');
          const d = await res.json();
          return d?.choices?.[0]?.message?.content || '';
        });
        cloudQueue = job.catch(() => { });
        return job;
      }

      // ---------------------------------------------------------------
      // Puter: grandi modelli (anche con foto), account Puter gratuito
      // ---------------------------------------------------------------
      let puterLoading = null;
      function loadPuter() {
        if (window.puter && window.puter.ai) return Promise.resolve(window.puter);
        if (puterLoading) return puterLoading;
        puterLoading = new Promise((res, rej) => {
          const sc = document.createElement('script'); sc.src = 'https://js.puter.com/v2/';
          sc.onload = () => res(window.puter); sc.onerror = () => { puterLoading = null; rej(new Error('Impossibile caricare Puter (serve connessione)')); };
          document.head.appendChild(sc);
        });
        return puterLoading;
      }
      function puterText(r) {
        if (typeof r === 'string') return r;
        const c = r?.message?.content;
        if (typeof c === 'string') return c;
        if (Array.isArray(c)) return c.map(x => x.text || '').join('');
        return r?.text || String(r || '');
      }
      // 41.43 — Puter «collegato» ma che non risponde mai: Puter NON rifiuta con un Error ma con un oggetto semplice ({success:false, error:{code,message}}),
      // quindi l'app mostrava «undefined» e non capiva perché; inoltre l'account temporaneo ha crediti gratuiti minimi e, finiti, la chiamata può restare appesa.
      // Ora: errore tradotto in italiano, tempo massimo, e se Puter non risponde viene SALTATO per qualche minuto (si passa al motore successivo).
      let puterBadUntil = 0, puterBadMsg = '';
      const puterBad = () => Date.now() < puterBadUntil;
      function puterErrMsg(e) {
        const x = (e && typeof e === 'object' && e.error) ? e.error : e;
        const code = typeof x === 'string' ? x : String((x && (x.code || x.error_code || x.name)) || '');
        const msg = typeof x === 'string' ? '' : String((x && (x.message || x.msg)) || (e && e.message) || '');
        const all = (code + ' ' + msg).toLowerCase();
        if (/timeout/.test(all)) return { t: 'Puter non ha risposto in tempo', min: 3 };
        if (/insufficient|usage|limit|quota|credit|fund|payment|too_many|rate|balance/.test(all)) return { t: 'Puter: i crediti gratuiti di questo account sono finiti (quelli temporanei sono pochissimi). Crea un account Puter vero su puter.com e ricollegalo, oppure usa un altro motore', min: 30 };
        if (/auth|token|sign|login|unauthor|forbidden|permission|401|403/.test(all)) return { t: 'Puter: la sessione non è più valida, scollegalo e ricollegalo', min: 30 };
        return { t: 'Puter ha dato un errore' + (code || msg ? ': ' + [code, msg].filter(Boolean).join(' — ').slice(0, 160) : ' senza spiegazioni'), min: 5 };
      }
      const puterWithTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
      // 41.47 — «Model not found: undefined»: chiamando chat() con solo {temperature}, Puter non applica più il modello predefinito e cerca un modello «undefined».
      // Ora il modello è SEMPRE esplicito; se uno non esiste si passa al successivo e si ricorda quello che ha funzionato.
      const PUTER_MODELS = ['gpt-5.4-nano', 'gemini-3.5-flash-lite', 'gpt-6-luna'];
      const puterModelErr = e => { const x = (e && typeof e === 'object' && e.error) ? e.error : e; const t = (typeof x === 'string' ? x : String((x && (x.code || '') + ' ' + (x && (x.message || x.msg) || '')) || '')).toLowerCase(); return /model/.test(t) && /not.?found|unknown|invalid|unavailable|unsupported|no longer/.test(t); };
      async function puterChat(P, prompt, file, baseOpts, ms) {
        let saved = ''; try { saved = localStorage.getItem('am_puter_model') || ''; } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
        const chain = PUTER_MODELS.includes(saved) ? [saved, ...PUTER_MODELS.filter(m => m !== saved)] : PUTER_MODELS;
        let lastErr;
        for (const model of chain) {
          const opts = Object.assign({}, baseOpts, { model });
          try {
            const r = file ? await puterWithTimeout(P.ai.chat(prompt, file, false, opts), ms) : await puterWithTimeout(P.ai.chat(prompt, false, opts), ms);
            try { localStorage.setItem('am_puter_model', model); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
            return r;
          } catch (e) { if (puterModelErr(e)) { lastErr = e; continue; } throw e; }
        }
        throw lastErr;
      }
      async function runPuter(req) {
        try {
          const P = await puterWithTimeout(loadPuter(), 15000);
          if (P.auth && P.auth.isSignedIn && !P.auth.isSignedIn()) throw { code: 'auth_required' };
          const sys = 'Rispondi sempre in italiano corretto.' + (req.json ? ' Rispondi SOLO con un oggetto JSON valido, senza testo prima o dopo.' : '');
          const opts = { temperature: req.temperature ?? 0.4 };
          let out;
          if (!req.images.length) out = puterText(await puterChat(P, sys + '\n\n' + req.prompt, null, opts, 60000));
          else {
            // Una foto alla volta (più affidabile), poi unisco i testi
            const parts = [];
            for (let i = 0; i < req.images.length; i++) {
              const im = req.images[i];
              const blob = await b64ToBlob(im.data, im.mime);
              const file = new File([blob], `pagina-${i + 1}.jpg`, { type: im.mime });
              parts.push(puterText(await puterChat(P, sys + '\n\n' + req.prompt, file, opts, 90000)));
            }
            out = parts.join('\n\n');
          }
          if (!String(out || '').trim() || /^\[object Object\]$/.test(String(out).trim())) throw { code: 'empty_response', message: 'risposta vuota' };
          puterBadUntil = 0; puterBadMsg = '';
          return out;
        } catch (e) {
          const m = puterErrMsg(e);
          puterBadMsg = m.t; puterBadUntil = Date.now() + m.min * 60000;
          try { console.warn('Puter:', e); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
          throw new Error(m.t);
        }
      }
      // Il popup di accesso si apre solo se signIn() parte DIRETTAMENTE dal tocco: niente "await" prima.
      function puterSignIn() {
        const P = window.puter;
        if (!P || !P.auth) return Promise.reject({ error: 'not_loaded' });
        const done = () => { cfg.puterOn = true; if (cfg.provider !== 'auto') cfg.provider = 'puter'; save(); };
        try { if (P.auth.isSignedIn && P.auth.isSignedIn()) { done(); return Promise.resolve(); } } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
        return Promise.resolve(P.auth.signIn({ attempt_temp_user_creation: true })).then(done);
      }
      // 41.43 — «Collegato» voleva dire solo «l'accesso è andato a buon fine»: ora si prova una domanda vera e si dice com'è andata
      async function puterProbe() {
        puterBadUntil = 0;
        try { const t = await runPuter({ prompt: 'Rispondi solo con la parola: ok', temperature: 0, images: [] }); return { ok: true, text: String(t).trim().slice(0, 40) }; }
        catch (e) { return { ok: false, msg: e.message }; }
      }
      function puterErrorText(e) {
        const c = e && (e.error || e.code);
        if (location.protocol === 'file:') return 'Puter non funziona se la pagina è aperta come file: pubblicala su un indirizzo https (per esempio GitHub Pages) e riprova';
        if (c === 'popup_blocked') return 'Il browser ha bloccato la finestra di accesso: consenti i popup per questo sito e riprova. Da app installata a volte non si apre: prova dal browser';
        if (c === 'auth_window_closed') return 'Hai chiuso la finestra prima di finire: riprova e completa l’accesso (a volte c’è una verifica "non sono un robot")';
        if (c === 'not_available_in_app') return 'Puter non è disponibile in questa modalità';
        return 'Accesso a Puter non completato' + (e && (e.message || e.msg) ? ': ' + (e.message || e.msg) : (c ? ' (' + c + ')' : ''));
      }
      // ---------------------------------------------------------------
      // Pulizia della risposta JSON dei modelli piccoli
      // ---------------------------------------------------------------
      let jsonrepairFn = null;
      async function cleanJson(t) {
        let s = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
        const a = s.indexOf('{'), b = s.lastIndexOf('}');
        if (a >= 0 && b > a) s = s.slice(a, b + 1); else if (a >= 0) s = s.slice(a);
        try { JSON.parse(s); return s; } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
        const fixed = s.replace(/,\s*([}\]])/g, '$1');
        try { JSON.parse(fixed); return fixed; } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
        // Riparazione robusta (virgolette non chiuse, virgole mancanti, testo troncato)
        try {
          if (!jsonrepairFn) {
            // libreria inclusa nel pacchetto (vs/vendor): niente codice esterno nella pagina che contiene chiavi e token
            if (!window.JSONRepair) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vs/vendor/jsonrepair-3.15.0.min.js'; sc.onload = res; sc.onerror = () => rej(new Error('jsonrepair')); document.head.appendChild(sc); });
            jsonrepairFn = window.JSONRepair.jsonrepair;
          }
          const r = jsonrepairFn(s); JSON.parse(r); return r;
        } catch (e) { console.warn('JSON non riparabile', e); }
        throw new Error('Risposta AI non in formato JSON');
      }

      // API pubblica: riparazione JSON uniforme (usata da tutor/scanner se serve)
      window.VSJson = {
        async clean(t) { return cleanJson(t); },
        parse(t) {
          let s = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
          const a = s.indexOf('{'), b = s.lastIndexOf('}');
          if (a >= 0 && b > a) s = s.slice(a, b + 1);
          try { return JSON.parse(s); } catch(e){window.VSLog&&VSLog.warn('motore AI',e)}
          try { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); } catch(e){window.VSLog&&VSLog.warn('motore AI',e)}
          try {
            const fn = (window.JSONRepair && window.JSONRepair.jsonrepair) || null;
            if (fn) return JSON.parse(fn(s));
          } catch(e){window.VSLog&&VSLog.warn('motore AI',e)}
          throw new Error('JSON non valido');
        }
      };

      // ---------------------------------------------------------------
      // Richiesta generica (usata dall'intercettore e dal pannello)
      // ---------------------------------------------------------------
      // ---------------------------------------------------------------
      // Timeout e classificazione errori (rete di sicurezza uniforme)
      // ---------------------------------------------------------------
      const DEFAULT_TIMEOUT_MS = 45000;
      /** Timeout per motore: proxy/Gemini con foto e JSON lunghi spesso superano 45s */
      function timeoutFor(provider, req) {
        const base = (req && req.timeoutMs) || DEFAULT_TIMEOUT_MS;
        const heavy = !!(req && ((req.images && req.images.length) || req.json));
        if (provider === 'webllm') return Math.max(base, 90000);
        if (provider === 'proxy') return Math.max(base, heavy ? 75000 : 55000);
        if (provider === 'gemini' || provider === 'puter') return Math.max(base, heavy ? 70000 : 50000);
        if (provider === 'cloud') return Math.min(Math.max(base, 40000), 55000);
        return base;
      }
      function withTimeout(promise, ms, label) {
        ms = ms || DEFAULT_TIMEOUT_MS;
        let timer;
        const to = new Promise((_, rej) => {
          timer = setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'timeout', label: label || 'AI' })), ms);
        });
        return Promise.race([promise, to]).finally(() => { try { clearTimeout(timer); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} });
      }
      function classifyAiError(e, provider) {
        const code = String((e && (e.code || e.name)) || '');
        const msg = String((e && (e.message || e.msg)) || e || '');
        const all = (code + ' ' + msg).toLowerCase();
        const name = (NAMES && NAMES[provider]) || provider || 'AI';
        if (code === 'timeout' || /timeout|timed out|aborted|abort_error/.test(all))
          return { kind: 'timeout', text: name + ' non ha risposto in tempo. In Automatico l’app prova un altro motore; altrimenti riprova o cambia in «Motore AI».' };
        if (/failed to fetch|networkerror|network error|offline|net::|load failed|err_network/.test(all))
          return { kind: 'network', text: 'Nessuna connessione o server non raggiungibile. Controlla la rete e riprova.' };
        if (/quota|rate|429|resource_exhausted|too many|insufficient|credit|billing/.test(all))
          return { kind: 'quota', text: name + ': limite o crediti esauriti. Aspetta un momento o cambia motore.' };
        if (/401|403|unauthor|forbidden|invalid.?api.?key|api.?key.?not|permission_denied|token/.test(all))
          return { kind: 'auth', text: name + ': chiave o token non validi. Controlla in «Motore AI».' };
        if (/json|parse|syntax|risposta ai non in formato/.test(all))
          return { kind: 'json', text: name + ' ha risposto in un formato non leggibile. Riprovo spesso risolve; altrimenti semplifica la richiesta.' };
        return { kind: 'other', text: name + ' non disponibile' + (msg ? ': ' + msg.slice(0, 140) : '') + '.' };
      }

      let busyToast = 0;
      async function generateOne(req, provider) {
        req.images = req.images || [];
        if (!provider) throw new Error('Nessun motore AI libero pronto');
        if (Date.now() - busyToast > 8000) {
          busyToast = Date.now();
          try {
            const nm = NAMES[provider] || provider;
            VSApp.toast(provider === 'cloud' || provider === 'puter' || provider === 'proxy' || provider === 'gemini'
              ? `${nm} sta preparando la risposta…`
              : `${nm} sta lavorando sul tuo dispositivo…`);
          } catch (_e) { window.VSLog && VSLog.warn('motore AI', _e); }
        }
        const ms = timeoutFor(provider, req);
        let out;
        try {
          if (provider === 'chrome') out = await withTimeout(runChrome(req), ms, NAMES.chrome);
          else if (provider === 'webllm') out = await withTimeout(runWebLLM(req), ms, NAMES.webllm);
          else if (provider === 'ollama') out = await withTimeout(runOllama(req), ms, NAMES.ollama);
          else if (provider === 'cloud') out = await withTimeout(runCloud(req), ms, NAMES.cloud);
          else if (provider === 'puter') out = await withTimeout(runPuter(req), ms, NAMES.puter);
          else if (provider === 'proxy') out = await withTimeout(runProxy(req), ms, NAMES.proxy);
          else if (provider === 'gemini') throw new Error('Usa la chiave Gemini tramite lo scanner o imposta Automatico');
          else throw new Error('Motore sconosciuto');
        } catch (e) {
          const c = classifyAiError(e, provider);
          const err = new Error(c.text);
          err.code = c.kind; err.provider = provider; err.cause = e;
          throw err;
        }
        lastUsed = provider; window.__aiRaw = out;
        try {
          return req.json ? await cleanJson(out) : String(out || '').trim();
        } catch (e) {
          const c = classifyAiError(e, provider);
          const err = new Error(c.text);
          err.code = c.kind; err.provider = provider; err.cause = e;
          throw err;
        }
      }

      // 1.0.1 — In Automatico, se il motore scelto fallisce (non per una risposta mal formata) si passa al successivo, al massimo 3 tentativi.
      // Con le foto si resta fra i motori che le leggono davvero (server personale, Puter).
      function nextFree(req, tried) {
        const photos = req.images && req.images.length;
        return freeChain().find(x => !tried.includes(x) && !isBad(x) && (!photos || ['proxy', 'puter'].includes(x))) || '';
      }
      async function generate(req, provider) {
        const auto = provider === undefined && !forced && cfg.provider === 'auto';
        let prov = provider === undefined ? freeProvider() : provider;
        const tried = []; let last;
        for (let k = 0; k < (auto ? 3 : 1); k++) {
          tried.push(prov);
          try { const r = await generateOne(req, prov); noteOk(prov); return r; }
          catch (e) {
            last = e; noteFail(prov, e && e.code, e);
            if (!auto || (e && e.code === 'json')) throw e;
            const next = nextFree(req, tried); if (!next) throw e;
            try { VSApp.toast((NAMES[prov] || prov) + ' non risponde: provo con ' + (NAMES[next] || next) + '…'); } catch(_e){window.VSLog&&VSLog.warn('ai-engine',_e)}
            prov = next;
          }
        }
        throw last;
      }

      // Intercetta le chiamate a Gemini fatte con il "gettone" del motore libero
      const nativeFetch = window.fetch.bind(window);
      window.fetch = async function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (cfg.provider === 'proxy' && url.includes('generativelanguage.googleapis.com') && !url.includes('key=' + FREE)) {
          blockedDirect++; console.warn('Modalità server protetto: chiamata diretta a Gemini bloccata');
          return new Response(JSON.stringify({ error: { message: 'Bloccata: in modalità server protetto le chiamate AI passano solo dal tuo server' } }), { status: 403, headers: { 'Content-Type': 'application/json' } });
        }
        if (!url.includes('generativelanguage.googleapis.com') || !url.includes('key=' + FREE)) return nativeFetch(input, init);
        try {
          const body = JSON.parse((init && init.body) || '{}');
          const texts = [], images = [];
          (body.contents || []).forEach(c => (c.parts || []).forEach(p => {
            if (p.text) texts.push(p.text);
            const d = p.inline_data || p.inlineData;
            if (d) images.push({ mime: d.mime_type || d.mimeType || 'image/jpeg', data: d.data });
          }));
          const gc = body.generationConfig || {};
          const text = await generate({ prompt: texts.join('\n\n'), images, json: gc.responseMimeType === 'application/json', temperature: gc.temperature, raw: true });
          if (!text) throw new Error('Risposta vuota');
          return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
          console.warn('Motore AI libero:', e);
          return new Response(JSON.stringify({ error: { message: 'AI libera non disponibile (' + (e.message || e) + ')' } }), { status: 503, headers: { 'Content-Type': 'application/json' } });
        }
      };

      // ---------------------------------------------------------------
      // Pannello "Motore AI"
      // ---------------------------------------------------------------
      const OPTIONS = [
        { k: 'auto', t: 'Automatico', d: 'Usa il motore migliore disponibile: chiave Gemini, Puter, AI gratuita online, poi i motori sul dispositivo, infine quello offline.', tag: 'Consigliato' },
        { k: 'cloud', t: 'AI gratuita online (Pollinations)', d: 'Funziona subito su telefono, tablet e PC: nessun account, nessuna chiave. Scrive lezioni vere dal testo del libro. Al massimo una richiesta ogni 45 secondi.', tag: 'Gratis · subito' },
        { k: 'puter', t: 'Puter AI', d: 'Grandi modelli che leggono anche la foto del libro, molto meglio dell\'OCR. Basta un account Puter gratuito (anche temporaneo, creato in un clic).', tag: 'Gratis · migliore' },
        { k: 'chrome', t: 'AI integrata di Chrome', d: 'Gemini Nano gira sul dispositivo, gratis e senza chiave. Legge anche le foto. Serve Chrome 148 o successivo su computer.', tag: 'Gratis · privato' },
        { k: 'webllm', t: 'AI nel browser (WebLLM)', d: 'Modelli aperti (Qwen, Llama, Gemma) scaricati una volta e poi usati anche offline. Serve WebGPU.', tag: 'Gratis · privato' },
        { k: 'ollama', t: 'Ollama sul computer', d: 'Usa un modello installato sul tuo PC con Ollama. Ideale per una rete di casa o di classe.', tag: 'Gratis · locale' },
        { k: 'proxy', t: 'AI protetta · server personale', d: 'Consigliata per uso continuativo: le chiavi del provider restano sul server, con memoria didattica condivisa tra gli strumenti.', tag: 'Sicura · avanzata' },
        { k: 'gemini', t: 'Gemini con chiave', d: 'Il più potente: usa la tua chiave API di Google AI Studio.', tag: 'Chiave' },
        { k: 'local', t: 'Nessuna AI', d: 'Solo motori locali dell\'app: OCR Tesseract, lezioni e mappe offline.', tag: 'Offline' }
      ];
      function statusOf(k) {
        if (k === 'auto') { const fp = realKey() ? 'gemini' : freeProvider(); const sk = skippedNow(); return fp ? ['ok', 'Ora usa: ' + (NAMES[fp] || fp) + (sk.length ? ' · in pausa: ' + sk.join(', ') : '')] : ['off', 'Ora usa: motore offline']; }
        if (k === 'chrome') return ({ available: ['ok', 'Pronta'], downloadable: ['warn', 'Da scaricare (una volta sola)'], downloading: ['warn', 'Download in corso'], unavailable: ['off', 'Non disponibile su questo dispositivo'], no: ['off', 'Non supportata da questo browser'], unknown: ['warn', 'Verifica in corso'] })[chromeState] || ['off', '—'];
        if (k === 'webllm') return !navigator.gpu ? ['off', 'WebGPU non disponibile'] : cfg.webllmReady ? ['ok', 'Modello scaricato'] : ['warn', 'Da scaricare'];
        if (k === 'ollama') return cfg.ollamaOk ? ['ok', 'Collegato'] : ['warn', 'Da collegare'];
        if (k === 'gemini') return realKey() ? ['ok', 'Chiave salvata'] : ['off', 'Nessuna chiave'];
        if (k === 'proxy') return proxyReady() ? ['ok', 'Backend configurato'] : ['warn', 'Richiede configurazione server'];
        if (k === 'cloud') return navigator.onLine === false ? ['off', 'Serve internet'] : cfg.cloudOk === false ? ['off', 'Disattivata in automatico'] : ['ok', 'Pronta, senza configurazione'];
        if (k === 'puter') return cfg.puterOn ? (puterBad() ? ['warn', 'Collegato ma NON risponde'] : ['ok', 'Account collegato']) : ['warn', 'Da collegare (un clic)'];
        return ['ok', 'Sempre disponibile'];
      }
      function render() {
        const body = $('aieng-body');
        let h = `<p class="hint-text" style="margin:0 0 12px;">Scegli quale intelligenza artificiale usa Vortex Study per lezioni, mappe, Tutor e interrogazioni. Chrome, WebLLM e Ollama lavorano sul dispositivo; Pollinations e Puter ricevono solo il testo o la foto della pagina del libro, mai nomi o dati del bambino.</p><div class="aieng-list">`;
        OPTIONS.forEach(o => {
          const [st, txt] = statusOf(o.k);
          h += `<label class="aieng-opt ${cfg.provider === o.k ? 'sel' : ''}"><input type="radio" name="aieng" value="${o.k}" ${cfg.provider === o.k ? 'checked' : ''}/>
            <div class="ao-main"><div class="ao-head"><b>${o.t}</b><span class="ao-tag">${o.tag}</span></div><span class="ao-desc">${o.d}</span><span class="ao-st ${st}">● ${esc(txt)}</span></div></label>`;
        });
        h += `</div>`;
        const p = cfg.provider;
        if (p === 'chrome' || (p === 'auto' && chromeState === 'downloadable')) {
          h += `<div class="aieng-box"><b>AI integrata di Chrome</b>
            <p class="hint-text">${chromeState === 'no' ? 'Questo browser non ha l\'AI integrata. Usa Chrome 148 o successivo su Windows, macOS, Linux o Chromebook Plus, oppure scegli WebLLM.' : chromeState === 'unavailable' ? 'Il dispositivo non soddisfa i requisiti (memoria o spazio). Prova WebLLM o Ollama.' : chromeState === 'available' ? 'Pronta all\'uso.' : 'Il modello viene scaricato da Chrome una volta sola.'}</p>
            ${chromeState === 'downloadable' || chromeState === 'downloading' ? `<button class="btn btn-primary" id="aieng-chrome-dl">Scarica l'AI di Chrome</button>` : ''}</div>`;
        }
        if (p === 'webllm' || (p === 'auto' && !cfg.webllmReady && chromeState !== 'available' && navigator.gpu)) {
          h += `<div class="aieng-box"><b>Modello WebLLM</b>
            <select id="aieng-model" class="form-control" style="margin:8px 0;">${WEBLLM_MODELS.map(m => `<option value="${m.id}" ${cfg.webllmModel === m.id ? 'selected' : ''}>${m.n} · ${m.size} · ${m.note}</option>`).join('')}</select>
            <button class="btn btn-primary" id="aieng-webllm-dl" ${navigator.gpu ? '' : 'disabled'}>${cfg.webllmReady ? 'Carica il modello' : 'Scarica il modello'}</button>
            <p class="hint-text" style="margin-top:6px;">${navigator.gpu ? 'Il download avviene una volta sola e resta nella cache del browser. Meglio con il Wi-Fi.' : 'WebGPU non è disponibile: serve Chrome o Edge aggiornati su computer.'}</p></div>`;
        }
        if (p === 'ollama') {
          h += `<div class="aieng-box"><b>Collegamento a Ollama</b>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0;"><input class="form-control" id="aieng-ourl" value="${esc(cfg.ollamaUrl)}" placeholder="http://localhost:11434"/><input class="form-control" id="aieng-omodel" value="${esc(cfg.ollamaModel)}" placeholder="llama3.2"/></div>
            <p class="hint-text">Installa Ollama, scarica un modello (es. <code>ollama pull llama3.2</code>, o <code>gemma3</code> per leggere anche le foto) e avvialo permettendo l'accesso dal browser: <code>OLLAMA_ORIGINS=* ollama serve</code>.</p></div>`;
        }
        if (p === 'puter' || p === 'auto') {
          h += `<div class="aieng-box"><b>Puter AI ${cfg.puterOn ? (puterBad() ? '· collegato, ma non risponde' : '· collegato') : ''}</b>
            <p class="hint-text">${cfg.puterOn && puterBad() ? '<b style="color:var(--vs-danger,#c0392b)">' + esc(puterBadMsg) + '.</b> Intanto l’app usa il motore successivo. ' : ''}${cfg.puterOn ? 'Le foto vengono lette da un grande modello AI e le lezioni sono scritte da lui. Puoi scollegarlo quando vuoi.' : 'Per la lettura migliore delle foto: si apre una finestra Puter, scegli "continua" e viene creato un account gratuito temporaneo. Nessuna chiave da copiare.'}</p>
            ${cfg.puterOn ? `<button class="btn" id="aieng-puter-off">Scollega Puter</button>` : `<button class="btn btn-primary" id="aieng-puter-on">Collega Puter (gratis)</button>`}</div>`;
        }
        if (p === 'cloud' || p === 'auto') {
          h += `<div class="aieng-box"><label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" id="aieng-cloud" ${cfg.cloudOk !== false ? 'checked' : ''} style="margin-top:3px;"/><span><b>Usa l'AI gratuita online</b><br><span class="hint-text">Pollinations, senza account. Riceve solo il testo della pagina. Se la disattivi, in automatico userò i motori sul dispositivo.</span></span></label></div>`;
        }
        if (p === 'proxy' || p === 'auto') {
          h += `<div class="aieng-box" id="aieng-proxybox"><b>Server personale (Worker)</b>
            <p class="hint-text">Indirizzo del tuo Worker e token di accesso (VORTEX_ACCESS_TOKEN). Se hai già collegato lo stesso Worker per la sincronizzazione, il token viene usato da lì.</p>
            <input class="form-control" id="aieng-proxy-url" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://…workers.dev" value="${esc(cfg.proxyUrl || '')}" style="margin-top:8px;"/>
            <input class="form-control" id="aieng-proxy-token" type="password" autocomplete="off" spellcheck="false" placeholder="${proxyTok() && !cfg.proxyToken ? 'Uso il token della sincronizzazione' : 'Token di accesso'}" value="${esc(cfg.proxyToken || '')}" style="margin-top:8px;"/></div>`;
        }
        if (p === 'gemini' || p === 'auto') h += `<div class="aieng-box" id="aieng-keybox"><b>Chiave Google Gemini</b>
          <p class="hint-text">Incolla qui la tua chiave (inizia con <code>AIza</code>). Si salva subito, solo in questo browser. Poi tocca "Prova il motore".</p>
          <div style="display:flex;gap:8px;margin-top:8px;"><input class="form-control" id="aieng-key" type="password" autocomplete="off" spellcheck="false" placeholder="AIza…" value="${esc(realKey())}" style="flex:1;min-width:0;"/><button class="btn" type="button" id="aieng-key-eye" aria-label="Mostra o nascondi la chiave" style="min-width:44px;">👁</button></div>
          <p class="hint-text" id="aieng-key-msg" style="margin-top:6px;">${realKey() ? 'Chiave salvata.' : 'Nessuna chiave salvata: finché manca, l’app usa l’AI gratuita.'}</p></div>`;
        h += `<div class="aieng-progress" id="aieng-progress" style="display:none;"><div class="ap-bar"><div id="aieng-bar"></div></div><span id="aieng-ptext"></span></div>
          <div class="aieng-test"><button class="btn" id="aieng-test">Prova il motore</button><span id="aieng-test-out" class="hint-text"></span></div>
          <div class="aieng-test"><button class="btn" id="aieng-diag">Diagnostica</button><button class="btn" id="aieng-diag-copy" style="display:none;">Copia rapporto</button></div>
          <div id="aieng-diag-out" role="status" aria-live="polite"></div>`;
        body.innerHTML = h;
        body.querySelectorAll('input[name=aieng]').forEach(r => r.onchange = () => { cfg.provider = r.value; save(); render(); });
        if ($('aieng-key')) {
          const ki = $('aieng-key'), msg = $('aieng-key-msg');
          $('aieng-key-eye').onclick = () => { ki.type = ki.type === 'password' ? 'text' : 'password'; };
          ki.oninput = () => {
            const v = ki.value.trim();
            try { if (v) localStorage.setItem('algormind_gemini_key', v); else localStorage.removeItem('algormind_gemini_key'); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
            const mirror = document.getElementById('gemini-api-key'); if (mirror) mirror.value = v;
            msg.textContent = !v ? 'Nessuna chiave salvata: finché manca, l’app usa l’AI gratuita.' : /^AIza[\w-]{20,}$/.test(v) ? 'Chiave salvata.' : 'Salvata, ma non sembra una chiave Gemini (di solito inizia con AIza).';
          };
        }
        if ($('aieng-proxy-url')) {
          const pu = $('aieng-proxy-url'), pt = $('aieng-proxy-token');
          const persistProxy = () => { cfg.proxyUrl = pu.value.trim().replace(/\/+$/, ''); cfg.proxyToken = pt.value.trim(); save(); };
          pu.onchange = () => { persistProxy(); render(); }; pt.onchange = () => { persistProxy(); render(); };
        }
        if ($('aieng-model')) $('aieng-model').onchange = e => { cfg.webllmModel = e.target.value; cfg.webllmReady = false; save(); render(); };
        if ($('aieng-ourl')) { $('aieng-ourl').onchange = e => { cfg.ollamaUrl = e.target.value.trim(); cfg.ollamaOk = false; save(); }; $('aieng-omodel').onchange = e => { cfg.ollamaModel = e.target.value.trim(); cfg.ollamaOk = false; save(); }; }
        if ($('aieng-chrome-dl')) $('aieng-chrome-dl').onclick = async () => {
          showProg(0, 'Chrome sta scaricando il modello…'); chromeState = 'downloading';
          try { const s = await chromeSession(false, v => showProg(v, `Download ${Math.round(v * 100)}%`)); s.destroy(); await chromeCheck(); showProg(1, 'AI di Chrome pronta'); }
          catch (e) { showProg(0, 'Errore: ' + e.message); }
          render();
        };
        if ($('aieng-webllm-dl')) $('aieng-webllm-dl').onclick = async () => {
          $('aieng-webllm-dl').disabled = true;
          showProg(0, 'Preparo WebLLM…');
          try { await loadWebLLM((v, t) => showProg(v, t)); showProg(1, 'Modello pronto: funziona anche offline'); setTimeout(render, 900); }
          catch (e) { showProg(0, 'Errore: ' + e.message); $('aieng-webllm-dl').disabled = false; }
        };
        if ($('aieng-puter-on')) {
          loadPuter().catch(() => { });   // lo scarico subito, così al tocco è già pronto
          $('aieng-puter-on').onclick = () => {
            if (!(window.puter && window.puter.auth)) {
              showProg(0.3, 'Carico Puter… tocca di nuovo tra un attimo');
              loadPuter().then(() => { showProg(0, 'Puter è pronto: tocca di nuovo “Collega Puter”'); }).catch(e => showProg(0, 'Errore: ' + e.message));
              return;
            }
            showProg(0.3, 'Apro Puter…');
            puterSignIn().then(async () => { showProg(0.6, 'Controllo che Puter risponda davvero…'); const r = await puterProbe(); showProg(r.ok ? 1 : 0, r.ok ? 'Puter collegato e funzionante' : 'Collegato, ma NON risponde: ' + r.msg); if (!r.ok) { try { VSApp.toast(r.msg); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} } render(); })
              .catch(e => { const m = puterErrorText(e); showProg(0, m); try { VSApp.toast(m); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} });
          };
        }
        if ($('aieng-puter-off')) $('aieng-puter-off').onclick = async () => { cfg.puterOn = false; if (cfg.provider === 'puter') cfg.provider = 'auto'; save(); try { window.puter && puter.auth.signOut(); } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} render(); };
        if ($('aieng-cloud')) $('aieng-cloud').onchange = e => { cfg.cloudOk = e.target.checked; save(); render(); };
        $('aieng-test').onclick = testEngine; $('aieng-diag').onclick = runDiag; $('aieng-diag-copy').onclick = copyDiag; paintDiag();
      }
      function showProg(v, t) {
        const box = $('aieng-progress'); if (!box) return;
        box.style.display = ''; $('aieng-bar').style.width = Math.round((v || 0) * 100) + '%';
        $('aieng-ptext').textContent = String(t || '').slice(0, 140);
      }
      async function testEngine() {
        const out = $('aieng-test-out'), btn = $('aieng-test');
        let prov = cfg.provider === 'auto' ? (realKey() ? 'gemini' : freeProvider()) : cfg.provider;  // auto: freeProvider() sceglie il server personale se pronto
        if (prov === 'local' || !prov) { out.textContent = 'Nessun motore AI attivo: uso i motori offline.'; return; }
        btn.disabled = true; out.textContent = 'Sto provando…';
        const t0 = performance.now();
        try {
          let txt;
          if (prov === 'proxy') {
            txt = await runProxy({ prompt: 'Rispondi in una frase breve: chi era Leonardo da Vinci?', temperature: 0.2, images: [] });
          } else if (prov === 'gemini') {
            const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(realKey())}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: 'Rispondi in una frase: chi era Leonardo da Vinci?' }] }] }) });
            const d = await r.json(); txt = d?.candidates?.[0]?.content?.parts?.[0]?.text || d?.error?.message;
          } else {
            txt = await generate({ prompt: 'Rispondi in una sola frase breve: chi era Leonardo da Vinci?', temperature: 0.3, onProgress: (v, t) => showProg(v, t || `Download ${Math.round(v * 100)}%`) }, prov);
            if (prov === 'ollama') { cfg.ollamaOk = true; save(); }
          }
          out.innerHTML = `<b>${((performance.now() - t0) / 1000).toFixed(1)} s</b> · ${esc(String(txt).slice(0, 220))}`;
        } catch (e) { out.textContent = 'Non funziona: ' + e.message; if (prov === 'ollama') { cfg.ollamaOk = false; save(); } }
        btn.disabled = false; render2();
      }

      // ---------------------------------------------------------------
      // Diagnostica: dice cosa funziona, cosa no e perché (senza mai mostrare token o chiavi)
      // ---------------------------------------------------------------
      let diagText = '', diagHtml = '', diagBusy = false;
      // il pannello si ridisegna da solo (es. dopo il controllo di Chrome): il risultato resta
      function paintDiag() {
        const out = $('aieng-diag-out'); if (!out) return;
        if (diagBusy) out.textContent = 'Controllo in corso…'; else if (diagHtml) out.innerHTML = diagHtml;
        const cp = $('aieng-diag-copy'); if (cp) cp.style.display = diagText && !diagBusy ? '' : 'none';
        const b = $('aieng-diag'); if (b) b.disabled = diagBusy;
      }
      async function runDiag() {
        if (diagBusy) return; diagBusy = true; diagText = ''; diagHtml = ''; paintDiag();
        const rows = []; const add = (s, t, d) => rows.push({ s, t, d: d || '' });
        const online = navigator.onLine !== false;
        add(online ? 'ok' : 'fail', 'Rete', online ? 'Il browser segnala una connessione (non garantisce che i provider rispondano).' : 'Dispositivo offline: restano disponibili mappe, lezioni, Tutor locale e motori sul dispositivo.');
        const eff = provider();
        add(eff ? 'ok' : 'warn', 'Motore in uso adesso', eff ? (NAMES[eff] || eff) : 'Nessun motore AI: l’app usa solo funzioni locali (nessun errore, ma niente testi generati).');
        const base = String(cfg.proxyUrl || '').trim().replace(/\/+$/, '');
        if (cfg.provider === 'proxy' || proxyTok() || (base && base !== DEFAULT_PROXY)) {
          if (!/^https:\/\//i.test(base)) add('fail', 'Server protetto · indirizzo', 'Serve un indirizzo HTTPS (es. https://vortex-study-ai.tuo-nome.workers.dev).');
          else if (!proxyTok()) add('fail', 'Server protetto · token', 'Manca il token di accesso.');
          else {
            let host = base; try { host = new URL(base).host; } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)}
            const t0 = performance.now();
            try {
              const h = await proxyFetch(base + '/health', {}); const hj = await h.json().catch(() => ({}));
              add(h.ok && hj.ok ? 'ok' : 'fail', 'Server protetto · raggiungibile', h.ok && hj.ok ? `${host} risponde in ${Math.round(performance.now() - t0)} ms (versione ${hj.version || 'vecchia'}).` : `Risposta ${h.status} da ${host}: l’indirizzo non sembra il tuo Worker.`);
              /* 42.4 — il Worker pubblicato è più vecchio di quello incluso nell'app: va ripubblicato per avere le correzioni (modelli Gemini/Workers AI) */
              try { const cmp = (x, y) => { const p = String(x || '0').split('.').map(Number), q = String(y).split('.').map(Number); for (let n = 0; n < 3; n++) { const d = (p[n] || 0) - (q[n] || 0); if (d) return d; } return 0; }; if (h.ok && hj.ok && cmp(hj.version, '18.17') < 0) add('warn', 'Server protetto · da aggiornare', 'Il Worker pubblicato è la versione ' + (hj.version || 'vecchia') + ', l’app include la 18.17: ripubblicalo (cartella cloudflare-worker) per correggere gli errori 503 di Gemini e il modello Workers AI dismesso.'); } catch(e){window.VSLog&&VSLog.warn('motore AI',e)}
              if (h.ok && hj.ok) {
                /* v42.9k — /health è una richiesta semplice, /v1/diag no (ha Authorization → preflight CORS) e interroga i provider uno dopo l'altro: se fallisce a livello di rete NON vuol dire che il server è irraggiungibile. Provo prima la versione completa (con timeout), poi quella senza ping dei provider. */
                const diagGet = async (q, ms) => { const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), ms); try { return await proxyFetch(base + '/v1/diag' + q, { headers: { Authorization: 'Bearer ' + proxyTok() }, signal: ac.signal }); } finally { clearTimeout(tm); } };
                let d, pingSkipped = false;
                try { d = await diagGet('', 30000); }
                catch (e1) {
                  try { d = await diagGet('?ping=0', 10000); pingSkipped = true; }
                  catch (e2) { d = null; add('fail', 'Server protetto · diagnostica', 'Il server risponde su /health ma la diagnostica non arriva (rete, timeout o intestazioni CORS sull’endpoint /v1/diag). Le richieste AI possono comunque funzionare: guarda “Ultima richiesta al server”.'); }
                }
                if (d) {
                if (pingSkipped) add('warn', 'Server protetto · test provider', 'Il test dei provider è andato in timeout: mostro solo la configurazione, senza verificare se rispondono.');
                const dj = await d.json().catch(() => ({}));
                if (d.status === 401) add('fail', 'Server protetto · token', 'Il token non è accettato dal server.');
                else if (d.status === 403) add('fail', 'Server protetto · origine', `Il server non autorizza ${location.origin}: aggiungila in ALLOWED_ORIGIN.`);
                else if (d.status === 404) add('warn', 'Server protetto · versione', 'Il server è una versione precedente alla 17.0: funziona, ma senza fallback né diagnostica. Aggiorna worker.js.');
                else if (d.status === 429) add('warn', 'Server protetto · limite', 'Troppe richieste in poco tempo: riprova tra un minuto.');
                else if (!d.ok) add('fail', 'Server protetto · diagnostica', 'Errore ' + d.status + (dj.error && dj.error.message ? ': ' + dj.error.message : ''));
                else {
                  const live = dj.providers.filter(p => p.configured);
                  if (!live.length) add('fail', 'Server protetto · provider', 'Nessun provider configurato sul server (manca GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY o il binding AI).');
                  const anyOk = live.some(p => p.ok);
                  live.forEach(p => add(p.ok ? 'ok' : anyOk ? 'warn' : 'fail', 'Provider · ' + p.provider, p.ok ? `Risponde in ${p.ms} ms${p.images ? ', legge le immagini' : ', solo testo'}.` : `Errore ${p.status}: ${p.error || 'nessun dettaglio'}${anyOk ? ' — il server passa in automatico agli altri provider.' : ''}`));
                  dj.providers.filter(p => !p.configured).forEach(p => add('off', 'Provider · ' + p.provider, 'Non configurato.'));
                  if (live.length && !live.some(p => p.ok)) add('fail', 'Server protetto · risposta', 'Nessun provider risponde adesso: l’app tornerà ai motori locali.');
                  else if (live.length === 1) add('warn', 'Server protetto · ridondanza', 'C’è un solo provider: se ha un problema non c’è alternativa sul server.');
                  if (dj.security && !dj.security.originRestricted) add('warn', 'Server protetto · sicurezza', 'ALLOWED_ORIGIN è "*": qualunque sito può provare a usare il tuo server (serve comunque il token). Indica l’indirizzo esatto dell’app.');
                  else if (dj.security) add('ok', 'Server protetto · sicurezza', `Origine limitata, ${dj.security.tokens} token, nessun limite di richieste.`);
                }
                }
              }
            } catch (e) { add('fail', 'Server protetto · raggiungibile', e.message); }
          }
          if (cfg.provider !== 'proxy') add('warn', 'Server protetto · non selezionato', 'Il server è configurato ma il motore scelto è un altro: scegli "AI protetta · server personale" per usarlo.');
        }
        if (realKey()) add('warn', 'Chiave Gemini nel browser', cfg.provider === 'proxy' ? 'Salvata ma non usata in modalità server protetto. Resta leggibile da chi usa questo dispositivo: cancellala.' : 'È salvata in questo browser: chi usa il dispositivo può leggerla. Per un uso condiviso scegli il server protetto.');
        if (blockedDirect) add('warn', 'Chiamate dirette bloccate', `${blockedDirect} chiamata/e a Gemini con chiave del browser bloccate in modalità protetta (per esempio la voce Gemini): l’app ha usato l’alternativa locale.`);
        if (lastProxy) add(lastProxy.ok ? 'ok' : 'warn', 'Ultima richiesta al server', lastProxy.ok ? `Risposta da ${lastProxy.provider}${lastProxy.fallback ? ` dopo ${lastProxy.fallback} tentativo/i falliti` : ''}.` : `Fallita (${lastProxy.status}).`);
        if (cfg.puterOn) { const r = await puterProbe(); add(r.ok ? 'ok' : 'fail', 'Puter · risposta reale', r.ok ? 'Risponde (' + r.text + ').' : r.msg); }
        add(chromeState === 'available' ? 'ok' : 'off', 'AI di Chrome (sul dispositivo)', chromeState === 'available' ? 'Pronta.' : 'Non disponibile o da scaricare.');
        add(cfg.webllmReady ? 'ok' : 'off', 'WebLLM (sul dispositivo)', cfg.webllmReady ? 'Modello scaricato.' : 'Non scaricato.');
        add(cfg.ollamaOk ? 'ok' : 'off', 'Ollama (sul computer)', cfg.ollamaOk ? 'Collegato.' : 'Non collegato.');
        const bad = rows.filter(r => r.s === 'fail').length, warn = rows.filter(r => r.s === 'warn').length;
        const WORD = { ok: 'OK', warn: 'Attenzione', fail: 'Problema', off: '—' }, COL = { ok: 'var(--vs-ok,#0a7f58)', warn: 'var(--vs-warn,#b97d00)', fail: 'var(--vs-danger,#c0392b)', off: 'var(--text-muted,#667)' };
        const head = bad ? (bad === 1 ? '1 problema da sistemare' : `${bad} problemi da sistemare`) : warn ? (warn === 1 ? 'Funziona, con 1 avviso' : `Funziona, con ${warn} avvisi`) : 'Tutto a posto';
        diagHtml = `<p style="font-weight:700;margin:12px 0 4px;">${esc(head)}</p>` + rows.map(r => `<div style="display:flex;gap:10px;padding:7px 0;border-top:1px solid var(--border,#ccd);"><span style="min-width:84px;font-weight:700;color:${COL[r.s]};">${WORD[r.s]}</span><div><b>${esc(r.t)}</b><div class="hint-text" style="margin:2px 0 0;">${esc(r.d)}</div></div></div>`).join('');
        diagText = `Vortex Study · diagnostica AI · ${new Date().toISOString()}\n` + head + '\n' + rows.map(r => `[${WORD[r.s]}] ${r.t}${r.d ? ' — ' + r.d : ''}`).join('\n');
        diagBusy = false; paintDiag();
      }
      async function copyDiag() {
        const b = $('aieng-diag-copy');
        try { await navigator.clipboard.writeText(diagText); b.textContent = 'Copiato'; }
        catch { const t = document.createElement('textarea'); t.value = diagText; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); b.textContent = 'Copiato'; } catch { b.textContent = 'Seleziona e copia a mano'; } t.remove(); }
        setTimeout(() => { b.textContent = 'Copia rapporto'; }, 2000);
      }
      const render2 = () => { const o = $('aieng-test-out').innerHTML; render(); $('aieng-test-out').innerHTML = o; };
      async function open() { resetBad(); $('modal-aiengine').classList.add('open'); render(); await chromeCheck(); render(); }
      window.openAiEngine = open;

      // Pulsanti di accesso
      const keyInput = $('gemini-api-key');
      if (keyInput) {
        const hint = document.createElement('div');
        hint.className = 'aieng-inline';
        hint.innerHTML = `<span>Niente chiave? L'app usa già un'AI gratuita, senza account. Qui puoi sceglierne un'altra.</span><button class="btn" type="button" id="aieng-open-1">Motore AI gratuito</button>`;
        keyInput.parentElement.appendChild(hint);
        $('aieng-open-1').onclick = open;
      }
      const exBody = document.querySelector('#modal-export .modal-body');
      if (exBody) {
        const box = document.createElement('div');
        box.className = 'form-group';
        box.style.cssText = 'background:#ecfdf5;padding:12px;border-radius:10px;border:1px solid #a7f3d0;';
        box.innerHTML = `<label style="color:#047857;">Motore AI</label><p class="hint-text" style="margin:0 0 8px 0;" id="aieng-ex-status"></p><button class="btn btn-primary" id="aieng-open-2">Scegli il motore AI</button>`;
        exBody.insertBefore(box, exBody.children[1] || null);
        $('aieng-open-2').onclick = () => { $('modal-export').classList.remove('open'); open(); };
        document.getElementById('btn-open-export').addEventListener('click', () => { $('aieng-ex-status').textContent = 'In uso: ' + (effectiveKey() ? label() : 'motore offline') + '. Puoi usare un\'AI gratuita senza chiave.'; });
      }

      // ---------------------------------------------------------------
      // 41.39 — Più motori insieme: la lezione si costruisce interrogandone DUE e fondendo le risposte.
      // engines() dice quali motori sono davvero utilizzabili adesso; ask() chiama un motore preciso SENZA toccare il flag globale
      // «forced» (due richieste in parallelo con withProvider si sarebbero disturbate a vicenda).
      // ---------------------------------------------------------------
      function engines() {
        const p = cfg.provider, out = [];
        if (p === 'local') return out;
        if (p === 'gemini') return realKey() ? ['gemini'] : [];
        if (p === 'proxy') return proxyReady() ? ['proxy'] : [];
        if (['chrome', 'webllm', 'ollama', 'cloud', 'puter'].includes(p)) return [p];
        if (realKey()) out.push('gemini');
        out.push(...freeChain());
        const ok = out.filter(x => !isBad(x));   // 1.0.1: i motori «in pausa» vanno in fondo (non spariscono: se restano solo loro si riprovano)
        return ok.concat(out.filter(x => isBad(x)));
      }
      async function ask(prompt, o = {}) {
        const list = o.provider ? [o.provider] : engines();
        if (!list.length) throw new Error('Nessun motore AI pronto');
        let last;
        for (let k = 0; k < Math.min(list.length, 3); k++) {
          const prov = list[k];
          if (k > 0 && isBad(prov)) continue;
          try { return await askOne(prompt, o, prov); }
          catch (e) {
            last = e;
            if (o.provider || (e && e.code === 'json') || cfg.provider !== 'auto' || k === Math.min(list.length, 3) - 1) throw e;
            try { VSApp.toast(nameOf(prov) + ' non risponde: provo con ' + nameOf(list[k + 1]) + '…'); } catch(_e){window.VSLog&&VSLog.warn('ai-engine',_e)}
          }
        }
        throw last;
      }
      async function askOne(prompt, o, prov) {
        if (prov === 'gemini') {
          const key = realKey();
          if (!key) throw new Error('Manca la chiave Gemini');
          const ms = timeoutFor('gemini', { timeoutMs: o.timeoutMs, json: o.json, images: [] });
          try {
            const res = await withTimeout(window.fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: Object.assign({ temperature: o.temperature ?? 0.2 }, o.json ? { responseMimeType: 'application/json' } : {}) })
            }), ms, NAMES.gemini || 'Gemini');
            if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message || `Errore Gemini (${res.status})`); }
            const d = await res.json();
            const raw = d?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const out = o.json ? await cleanJson(raw) : String(raw).trim();
            noteOk('gemini'); return out;
          } catch (e) {
            const c = classifyAiError(e, 'cloud');
            noteFail('gemini', c.kind, e);
            const err = new Error(c.text); err.code = c.kind; err.provider = 'gemini'; throw err;
          }
        }
        return generate({ prompt, images: [], json: !!o.json, temperature: o.temperature, timeoutMs: o.timeoutMs }, prov);
      }
      const nameOf = pv => pv === 'gemini' ? 'Gemini AI' : (NAMES[pv] || pv);

      // 1.0.35: dettatura con Whisper (Groq) tramite il server personale. Serve l'indirizzo HTTPS e il token del backend AI.
      const whisperReady = () => proxyReady() && cfg.whisper !== false && !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      async function whisper(blob, ext, lang, prompt) {
        const base = String(cfg.proxyUrl || '').trim().replace(/\/+$/, '');
        const fd = new FormData(); fd.append('file', blob, 'dettatura.' + ext); if (lang) fd.append('language', lang); if (prompt) fd.append('prompt', prompt);
        let r; try { r = await nativeFetch(base + '/v1/audio/transcriptions', { method: 'POST', headers: { 'Authorization': 'Bearer ' + proxyTok() }, body: fd }); }
        catch (e) { throw new Error('Server non raggiungibile'); }
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(proxyErr(r.status, j));
        return j;
      }
      // 1.0.36: voce del server (Groq Orpheus) tramite /v1/audio/speech. Orpheus legge SOLO inglese (max 200 caratteri a richiesta): si usa per i testi in inglese; l'italiano resta alla voce AI Gemini o a quella del telefono.
      const speakReady = () => proxyReady() && cfg.ttsServer !== false;
      async function speak(text, voice) {
        const base = String(cfg.proxyUrl || '').trim().replace(/\/+$/, '');
        let r; try { r = await nativeFetch(base + '/v1/audio/speech', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + proxyTok() }, body: JSON.stringify({ input: String(text || '').slice(0, 200), voice: voice || 'hannah' }) }); }
        catch (e) { throw new Error('Server non raggiungibile'); }
        if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(proxyErr(r.status, j)); }
        return r.arrayBuffer();
      }
      window.AlgorAI = { speakReady, speak, whisperReady, whisper, skipped: skippedNow, withProvider, effectiveKey, isFree: k => k === FREE, label, generate, open, provider, canReadPhotos, engines, ask, nameOf, get config() { return cfg; }, chromeCheck, withTimeout, classifyError: classifyAiError, DEFAULT_TIMEOUT_MS };
      // Se Puter era collegato ma la sessione è scaduta, lo scopro al primo uso
      if (cfg.puterOn) loadPuter().then(P => { try { if (P.auth && !P.auth.isSignedIn()) { cfg.puterOn = false; save(); } } catch(_e){window.VSLog&&VSLog.warn('motore AI',_e)} }).catch(() => { });
      chromeCheck();
    })();
