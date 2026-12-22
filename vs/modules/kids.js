/* Vortex Study v25 — modulo: Modalità Bambini */
// =====================================================================
    // MODULO 14 — MODALITÀ BAMBINI (pensata per bambini con ADHD e DOP)
    // Principi: compiti a pezzetti, feedback immediato e positivo, scelte chiuse,
    // timer visivi, pause di movimento, sistema a gettoni (stelle), angolo calma.
    // =====================================================================
    (function () {
      const KEY = 'algormind_kids_v1';
      const DIARY_KEY = 'algormind_diary_v1';
      const $ = id => document.getElementById(id);
      const esc = window.VSEsc;
      /* Toglie markdown leggero (**grassetto**, *corsivo*, `code`) per titoli UI */
      const plain = s => String(s ?? '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/_{1,2}([^_]+)_{1,2}/g, '$1').trim();
      const escPlain = s => esc(plain(s));
      const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const pick = a => a[Math.floor(Math.random() * a.length)];
      // Dati statici (compagni, frasi, missioni, icone, percorsi) in vs/modules/kids-data.js — caricato prima di questo file.
      if (!window.VSKidsData) throw new Error('Bambini: manca vs/modules/kids-data.js');
      const { BUDDIES, BUD_LINE, COLORS, STAGES, MOODS, PRAISE, RETRY, MOVES, STRATS, STEPS, OPT_STYLE, MAGIC_TIPS, KID_TOOL_ICON, KID_MOOD_ICON, KID_STEP_ICON, BUDDY_IMG, STAGE_IMG, MOOD_TIP, QUEST_ARCS, KPATH, KNEXT, GAL_B, GAL_T, THERMO, ROUTINE_SUG } = window.VSKidsData;
      const uid = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const app = $('kids-app'), main = $('k-main');

      // 41.32: ogni compagno ha la sua frase (prima c'era solo quella del Tutor)

      const DEFAULTS = {
        enabled: true, onboarded: false, name: '', buddy: 'drago', color: '#6c5ce7', stars: 0, totalStars: 0, pin: '',
        settings: { font: 'lexend', textSize: 1, spacing: false, contrast: false, sounds: true, reduceMotion: false, autoRead: false, lessonVoice: true, chunkSize: 2, breakEvery: 0, timerDefault: 10, dailyGoal: 15, starCap: 40, maxMissions: 3 },
        rewards: [
          { id: 'r1', ico: '🎮', text: '10 minuti di gioco', cost: 15 },
          { id: 'r2', ico: '🍝', text: 'Scegli la cena', cost: 30 },
          { id: 'r3', ico: '🛝', text: 'Uscita al parco', cost: 40 },
          { id: 'r4', ico: '🎬', text: 'Film in famiglia', cost: 50 },
          { id: 'r5', ico: '🎡', text: 'Gita speciale (obiettivo)', cost: 120 },
          { id: 'r6', ico: '🎁', text: 'Un regalino (obiettivo)', cost: 200 },
          { id: 'r7', ico: '🍕', text: 'Pizza con gli amici (obiettivo)', cost: 250 }
        ],
        requests: [], moods: [], routines: [{ id: 'rt1', ico: '🎒', text: 'Prepara lo zaino per domani' }],
        routineDone: {}, custom: [], steps: {}, days: {}, progress: {}, firstThen: null, lessonsDone: 0,
        /* Memoria del buddy: materie studiate, ultimi argomenti, serie di giorni */
        memory: { subjects: {}, topics: [], lastStudyAt: 0, streak: 0, lastDay: '' },
        /* Missioni narrative: arco attivo + avanzamento per materia */
        quests: { active: null, progress: {}, completed: [] }
      };
      function load() {
        try {
          const s = JSON.parse(localStorage.getItem(KEY) || 'null');
          if (!s) return JSON.parse(JSON.stringify(DEFAULTS));
          const o = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), s, { settings: Object.assign({}, DEFAULTS.settings, s.settings || {}) });
          return o;
        } catch { return JSON.parse(JSON.stringify(DEFAULTS)); }
      }
      let K = load();
      // Migrazione: le domande ora arrivano a fine capitolo (prima interrompevano ogni 4 pezzetti)
      if (!K._v2) { if (+K.settings.breakEvery === 4) K.settings.breakEvery = 0; K._v2 = 1; try { localStorage.setItem(KEY, JSON.stringify(K)); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} }
      // 42.9p: premi a fascia alta (obiettivi) AGGIUNTI a chi ha già i premi di base: nessun premio o prezzo esistente cambia; i genitori li modificano nell'Area genitori
      if (!K._v3) { [{ id: 'r5', ico: '🎡', text: 'Gita speciale (obiettivo)', cost: 120 }, { id: 'r6', ico: '🎁', text: 'Un regalino (obiettivo)', cost: 200 }, { id: 'r7', ico: '🍕', text: 'Pizza con gli amici (obiettivo)', cost: 250 }].forEach(r => { if (!K.rewards.some(x => x.id === r.id)) K.rewards.push(r); }); K._v3 = 1; try { localStorage.setItem(KEY, JSON.stringify(K)); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} }
      // 41.67: mentre si legge una lezione NON si azzera la sessione (la salvataggio della copertina/foto lancia questo evento e «Ho capito»/«Indietro» smettevano di funzionare)
      window.addEventListener('am:lessons-changed', () => { try { if (typeof P === 'undefined' || !P) return; if (cur === 'player' && lessons().some(x => x.id === P.L.id)) return; P = null; } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} });
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify(K)); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} };
      const day = (k = dayKey()) => (K.days[k] = K.days[k] || { stars: 0, missions: 0, calm: 0, moves: 0, quizOk: 0, quizTot: 0 });

      // ---------------------------------------------------------------
      // Suoni (WebAudio) e voce
      // ---------------------------------------------------------------
      let actx = null;
      function tone(notes, dur = .12, type = 'sine', vol = .12) {
        if (!K.settings.sounds) return;
        try {
          actx = actx || new (window.AudioContext || window.webkitAudioContext)();
          notes.forEach((f, i) => {
            const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * dur;
            o.type = type; o.frequency.value = f;
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + dur * 1.8);
            o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur * 2);
          });
        } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
      }
      const sfx = {
        good: () => tone([523, 659, 784], .1, 'triangle'),
        star: () => tone([880, 1175], .08, 'sine', .08),
        retry: () => tone([392, 349], .14, 'sine', .07),
        done: () => tone([523, 659, 784, 1047, 784, 1047], .11, 'triangle'),
        chime: () => tone([1047, 784, 1047, 1319], .22, 'sine', .1),
        tap: () => tone([660], .05, 'sine', .05)
      };
      let voice = null;
      function say(text, rate = 0.95) {
        if (!('speechSynthesis' in window) || !text) return;
        // 41.20: cancel() subito seguito da speak() su Chrome/Android a volte butta via la frase → piccola pausa + resume(); si usa la voce scelta in Impostazioni se c'è
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(String(text).replace(/[⭐🔊🐢]/g, ''));
        u.lang = 'it-IT'; u.rate = rate; u.pitch = 1.05;
        try { const pv = window.AlgorNext && window.AlgorNext.pickVoice && window.AlgorNext.pickVoice(); if (pv) voice = pv; } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        voice = voice || speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('it'));
        if (voice) u.voice = voice;
        setTimeout(() => { try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} }, 80);
      }
      const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };

      // ---------------------------------------------------------------
      // Stelle, coriandoli, compagno
      // ---------------------------------------------------------------
      const stageOf = (t = K.totalStars) => STAGES.reduce((a, s) => t >= s.min ? s : a, STAGES[0]);
      const nextStage = (t = K.totalStars) => STAGES.find(s => s.min > t);
      const IMG_EGG = 'vs/chars/uovo.webp';

      /* Asset grafici home bambini (3 temi) */
      
      
      function hideAppNavForKids() {
        try {
          document.documentElement.style.setProperty('--vs-navbox', '0px');
          document.documentElement.style.setProperty('--vs-nav-h', '0px');
          document.documentElement.style.setProperty('--vs-stack', '0px');
          const nav = document.getElementById('vs-nav');
          if (nav) {
            nav.style.setProperty('display', 'none', 'important');
            nav.style.setProperty('height', '0', 'important');
            nav.setAttribute('hidden', '');
            nav.setAttribute('aria-hidden', 'true');
          }
          const grip = document.getElementById('vs-navgrip');
          if (grip) {
            grip.style.setProperty('display', 'none', 'important');
            grip.setAttribute('hidden', '');
          }
          const ka = document.getElementById('kids-app');
          if (ka) {
            ka.style.setProperty('bottom', '0', 'important');
            ka.style.setProperty('inset', '0', 'important');
            ka.style.setProperty('padding-bottom', '0', 'important');
          }
          const main = document.getElementById('k-main');
          if (main) {
            main.style.setProperty('padding-bottom', '0', 'important');
            main.style.setProperty('margin-bottom', '0', 'important');
          }
        } catch (_) {}
      }
      function showAppNavAfterKids() {
        try {
          document.documentElement.style.removeProperty('--vs-navbox');
          document.documentElement.style.removeProperty('--vs-nav-h');
          const nav = document.getElementById('vs-nav');
          if (nav) {
            nav.style.removeProperty('display');
            nav.style.removeProperty('height');
            nav.removeAttribute('hidden');
            nav.removeAttribute('aria-hidden');
          }
          const grip = document.getElementById('vs-navgrip');
          if (grip) {
            grip.style.removeProperty('display');
            grip.removeAttribute('hidden');
          }
        } catch (_) {}
      }

      function removeKidsDock() {
        const d = document.getElementById('kh-dock');
        if (d) d.remove();
      }

      function kidThemeKey() {
        try {
          if (document.body.classList.contains('ks-paper')) return 'paper';
          if (document.body.classList.contains('ks-royal')) return 'royal';
          if (document.body.classList.contains('ks-pastel')) return 'pastel';
          const k = localStorage.getItem('vs_kids_skin') || 'pastel';
          return (k === 'paper' || k === 'royal') ? k : 'pastel';
        } catch (_) { return 'pastel'; }
      }
      function kidAsset(rel) {
        return 'vs/ui/kids/' + kidThemeKey() + '/' + rel;
      }
      function kidImg(rel, cls, alt) {
        if (!rel) return '';
        return `<img class="${cls || ''}" src="${kidAsset(rel)}" alt="${alt || ''}" draggable="false">`;
      }


      /* 42.9b — immagini HD locali (sempre, anche se VSCharArt non è ancora pronto) */
      const buddyName = () => (BUDDIES[K.buddy] || BUDDIES.drago).n;
      const buddyArt = () => (BUDDIES[K.buddy] || BUDDIES.drago).a;
      const buddyImg = (id, stars) => {
        try {
          const bid = id || K.buddy;
          const t = (stars != null ? stars : K.totalStars);
          const m = window.VSCharArt || {};
          const base = m[bid] || BUDDY_IMG[bid] || null;
          if (!base) return null;
          const st = STAGE_IMG[bid];
          if (st && t >= 1500 && st.maj) return st.maj;
          if (st && t >= 700 && st.adult) return st.adult;
          return base;
        } catch { return null; }
      };
      /* Preferisce sempre l'immagine vera; emoji solo come ultimo ripiego */
      const buddyFace = () => {
        const s = K.totalStars < STAGES[1].min ? IMG_EGG : buddyImg();
        return s ? '<img src="' + s + '" alt="">' : (BUDDIES[K.buddy] || BUDDIES.drago).e;
      };
      const buddyFaceHtml = (id) => {
        if (K.totalStars < STAGES[1].min && !id) return '<img src="' + IMG_EGG + '" alt="">';
        const src = buddyImg(id || K.buddy);
        if (src) return '<img src="' + src + '" alt="">';
        return (BUDDIES[id || K.buddy] || BUDDIES.drago).e;
      };
      function addStars(n, fromEl) {
        if (!n) return;
        /* 41.99 — tetto giornaliero: oltre il limite le stelle non si accumulano (0 = nessun limite) */
        const cap = +K.settings.starCap || 0;
        if (cap > 0 && n > 0) {
          const room = cap - (day().stars || 0);
          if (room <= 0) {
            if (day()._capSaid !== 1) { day()._capSaid = 1; save(); toast('Per oggi le stelle sono finite: bravissimo! Riposati, domani si riparte.'); }
            return;
          }
          if (n > room) n = room;
        }
        const before = stageOf();
        K.stars += n; K.totalStars += n; day().stars += n; save();
        sfx.star();
        try { window.AlgorHub && window.AlgorHub.addXp(n * 2); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        flyStar(fromEl, n);
        const sEl = $('k-stars'); sEl.classList.remove('bump'); void sEl.offsetWidth; sEl.classList.add('bump');
        renderTop();
        const after = stageOf();
        if (after !== before) { pendingStage = after; setTimeout(flushStage, 900); }
      }
      function flyStar(fromEl, n) {
        if (K.settings.reduceMotion) return;
        const target = $('k-stars').getBoundingClientRect();
        const r = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
        const el = document.createElement('div');
        el.className = 'k-star-fly'; el.textContent = n > 1 ? `⭐+${n}` : '⭐';
        const x = r.left + r.width / 2 - 17, y = r.top + r.height / 2 - 17;
        el.style.left = x + 'px'; el.style.top = y + 'px';
        el.style.setProperty('--dx', (target.left - x) + 'px'); el.style.setProperty('--dy', (target.top - y) + 'px');
        document.body.appendChild(el); setTimeout(() => el.remove(), 950);
      }
      function confetti(n = 70) {
        if (K.settings.reduceMotion) return;
        const box = $('k-confetti');
        const cols = ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#b197fc', '#ffa94d', K.color];
        for (let i = 0; i < n; i++) {
          const c = document.createElement('i');
          c.style.left = Math.random() * 100 + 'vw';
          c.style.background = pick(cols);
          c.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
          c.style.animationDelay = (Math.random() * .4) + 's';
          c.style.transform = `rotate(${Math.random() * 360}deg)`;
          box.appendChild(c); setTimeout(() => c.remove(), 3800);
        }
      }
      function celebrateStage(s) {
        sfx.done(); confetti(120);
        const isHatch = s.min === STAGES[1].min;
        overlayMsg(buddyImg() ? 'IMG:' + buddyImg() : (BUDDIES[K.buddy] || BUDDIES.drago).e,
          isHatch ? `L'uovo si è schiuso. Ecco ${buddyArt()} ${buddyName()}.` : `Nuovo livello per ${buddyArt()} ${buddyName()}: ${s.n}.`,
          'Grazie alle tue stelle sta crescendo. Continua così.');
      }
      function overlayMsg(ico, title, text, btn = 'Evviva') {
        const prev = main.innerHTML, prevScroll = main.scrollTop;
        main.innerHTML = `<div class="k-wrap" style="text-align:center;align-items:center;padding-top:30px;">
          ${ico === 'PRIZE' ? '<div class="vs-prize vs-prize-big" role="img" aria-label="Premio speciale"></div>' : ico.indexOf('IMG:') === 0 ? `<div class="k-buddy happy has-card" style="width:150px;height:150px;"><img src="${ico.slice(4)}" alt=""></div>` : `<div class="k-buddy happy" style="width:150px;height:150px;font-size:80px;">${ico}</div>`}
          <h2 class="k-title">${esc(title)}</h2><p class="k-sub" style="font-size:1.1em;">${esc(text)}</p>
          <button class="k-btn good" id="k-ov-ok" style="min-width:220px;">${esc(btn)}</button></div>`;
        say(title + '. ' + text);
        $('k-ov-ok').onclick = () => { main.innerHTML = prev; main.scrollTop = prevScroll; rebind(); if (pendingStage) setTimeout(flushStage, 400); };
      }
      let rebind = () => go(cur);
      let pendingStage = null;
      function flushStage() {
        if (!pendingStage || $('k-ov-ok') || ['player', 'review', 'onboard', 'parent'].includes(cur)) return;
        const s = pendingStage; pendingStage = null; celebrateStage(s);
      }

      // ---------------------------------------------------------------
      // Impostazioni visive
      // ---------------------------------------------------------------
      function applySettings() {
        const s = K.settings;
        app.classList.toggle('font-atkinson', s.font === 'atkinson');
        app.classList.toggle('font-system', s.font === 'inter');
        app.classList.toggle('contrast', !!s.contrast);
        app.classList.toggle('no-motion', !!s.reduceMotion);
        app.style.setProperty('--k-scale', s.textSize);
        app.style.setProperty('--k-spacing', s.spacing ? 1 : 0);
        app.style.setProperty('--k-accent', K.color);
        app.style.setProperty('--k-accent-soft', K.color + '1f');
      }
      function renderTop() {
        const tb = $('k-top-buddy');
        const src = buddyImg();
        tb.classList.add('has-card');
        tb.innerHTML = K.totalStars >= STAGES[1].min && src ? '<img src="' + src + '" alt="">' : '<img src="' + IMG_EGG + '" alt="">';
        tb.style.background = 'transparent';
        const h = new Date().getHours();
        const hi = h < 12 ? 'Buongiorno' : h < 18 ? 'Ciao' : 'Buonasera';
        $('k-top-hello').innerHTML = `${hi}${K.name ? ', ' + esc(K.name) : ''}<small>${esc(stageOf().n)} · ${day().stars} stelle oggi</small>`;
        $('k-stars-n').textContent = K.stars;
      }

      // ---------------------------------------------------------------
      // Navigazione
      // ---------------------------------------------------------------
      let cur = 'home';
      const SCREENS = {};
      let verifyOnly = false; // 42.9f: il lettore sta facendo solo la Verifica (si spegne uscendo dal lettore)
      function go(name, arg) {
        hush();
        try { const cf = $('k-confetti'); if (cf) cf.textContent = ''; } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}   // 42.9p: niente coriandoli residui al cambio schermata
        if (cur === 'calm' && name !== 'calm') stopBreath();
        if (cur === 'move' && name !== 'move') clearInterval(moveInt);
        if (cur === 'teach' && name !== 'teach') stopTeachMic();
        if (name !== 'player') verifyOnly = false;
        cur = name;
        document.body.classList.toggle('vs-reading', name === 'player');
        document.body.classList.toggle('vs-kids-home', name === 'home');
        document.body.classList.toggle('kh-home-mock', name === 'home');
        removeKidsDock();
        hideAppNavForKids();
        main.classList.remove('active'); void main.offsetWidth; main.classList.add('active');
        (SCREENS[name] || SCREENS.home)(arg);
        main.scrollTop = 0;
        renderTop();
        if (pendingStage) setTimeout(flushStage, 500);
        if (K.settings.autoRead && name !== 'player' && name !== 'parent') setTimeout(readPage, 350);
      }
      function readPage() {
        const el = main.querySelector('[data-read]') || main;
        const t = [...el.querySelectorAll('.k-title, .k-sub, .k-bubble, .l-text, .k-q-text, .m-text')].map(x => x.textContent).join('. ');
        say(t || el.textContent.slice(0, 400));
      }
      const back = (to = 'home', label = 'Torna alla casa') => `<button class="k-back" data-go="${to}">← ${label}</button>`;
      function wire() {
        main.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { sfx.tap(); go(b.dataset.go); }));
      }

      // ---------------------------------------------------------------
      // Onboarding
      // ---------------------------------------------------------------
      let ob = { step: 0 };
      SCREENS.onboard = () => {
        const st = ob.step;
        let h = `<div class="k-wrap" data-read><div class="k-path" style="justify-content:center;">${[0, 1, 2, 3].map(i => `<span class="k-dot ${i < st ? 'done' : i === st ? 'now' : ''}"></span>`).join('')}</div>`;
        if (st === 0) {
          h += `<div style="text-align:center;"><span class="k-egg"><img src="vs/chars/uovo.webp" alt=""></span></div><h2 class="k-title" style="text-align:center;">Ciao, benvenuto in Vortex Study</h2>
            <p class="k-sub" style="text-align:center;">Qui i compiti diventano missioni a pezzetti. Come ti chiami?</p>
            <input class="k-input" id="ob-name" maxlength="20" placeholder="Il tuo nome" value="${esc(K.name)}" autocomplete="off" />
            <button class="k-btn" id="ob-next">Avanti →</button>`;
        } else if (st === 1) {
          h += `<h2 class="k-title">Scegli il tuo compagno di avventura</h2><p class="k-sub">Crescerà insieme a te con le stelle che guadagni.</p>
            <div class="k-buddies">${Object.entries(BUDDIES).map(([k, b]) => {
              const src = buddyImg(k);
              const face = src ? `<span class="k-pick-card"><img src="${src}" alt=""></span>` : `<span>${b.e}</span>`;
              return `<button class="k-buddy-pick ${K.buddy === k ? 'sel' : ''}" data-b="${k}">${face}${b.n}</button>`;
            }).join('')}</div>
            <button class="k-btn" id="ob-next">Avanti →</button>`;
        } else if (st === 2) {
          h += `<h2 class="k-title">Qual è il tuo colore preferito?</h2><p class="k-sub">Lo useremo per colorare la tua app.</p>
            <div class="k-colors">${COLORS.map(c => `<button class="k-color ${K.color === c ? 'sel' : ''}" data-c="${c}" style="background:${c}" aria-label="colore"></button>`).join('')}</div>
            <button class="k-btn" id="ob-next">Avanti →</button>`;
        } else {
          h += `<div style="text-align:center;font-size:72px;">🔐</div><h2 class="k-title">Per mamma, papà o insegnante</h2>
            <p class="k-sub">Scegliete un codice di 4 cifre per l'Area genitori: lì si decidono i premi, si vede il diario dei progressi e si cambiano le impostazioni. Potete anche farlo dopo.</p>
            <div class="k-pin">${[0, 1, 2, 3].map(i => `<input inputmode="numeric" maxlength="1" class="ob-pin" data-i="${i}" />`).join('')}</div>
            <div class="k-row"><button class="k-btn ghost" id="ob-skip">Dopo</button><button class="k-btn good" id="ob-next">Iniziamo</button></div>`;
        }
        main.innerHTML = h + '</div>';
        if (st === 0) { const i = $('ob-name'); setTimeout(() => i.focus(), 50); i.addEventListener('keydown', e => { if (e.key === 'Enter') $('ob-next').click(); }); }
        main.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { K.buddy = b.dataset.b; sfx.tap(); save(); SCREENS.onboard(); });
        main.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { K.color = b.dataset.c; sfx.tap(); save(); applySettings(); SCREENS.onboard(); });
        wirePin('ob-pin');
        const finish = () => { K.onboarded = true; save(); sfx.done(); confetti(); go('home'); };
        if ($('ob-skip')) $('ob-skip').onclick = finish;
        $('ob-next').onclick = () => {
          if (st === 0) { K.name = $('ob-name').value.trim().slice(0, 20); save(); }
          if (st === 3) { const p = readPin('ob-pin'); if (p.length === 4) K.pin = p; else if (p.length) { toast('Il codice deve avere 4 cifre'); return; } finish(); return; }
          ob.step++; sfx.tap(); SCREENS.onboard();
        };
      }
      function wirePin(cls) {
        const ins = [...main.querySelectorAll('.' + cls)];
        ins.forEach((inp, i) => {
          inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && ins[i + 1]) ins[i + 1].focus(); });
          inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); });
        });
        if (ins[0]) setTimeout(() => ins[0].focus(), 60);
      }
      const readPin = cls => [...main.querySelectorAll('.' + cls)].map(i => i.value).join('');
      const toast = m => { try { VSApp.toast(m); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} };

      // ---------------------------------------------------------------
      // Casa
      // ---------------------------------------------------------------
      const todayMood = () => K.moods.filter(m => m.day === dayKey() && MOOD_TIP[m.k]).slice(-1)[0];
      // ---------- Memoria del buddy ----------
      function ensureMemory() {
        if (!K.memory || typeof K.memory !== 'object') {
          K.memory = { subjects: {}, topics: [], lastStudyAt: 0, streak: 0, lastDay: '' };
        }
        if (!K.memory.subjects) K.memory.subjects = {};
        if (!Array.isArray(K.memory.topics)) K.memory.topics = [];
        return K.memory;
      }
      function subjName(s) {
        try { return (window.AlgorScanner && window.AlgorScanner.SUBJECTS[s] || {}).name || s || 'studio'; }
        catch { return s || 'studio'; }
      }
      function rememberStudy(L, opts) {
        if (!L) return;
        opts = opts || {};
        const mem = ensureMemory();
        const sub = L.subject || 'altro';
        const topic = plain(L.topic || '').slice(0, 80);
        mem.subjects[sub] = (mem.subjects[sub] || 0) + 1;
        if (topic) {
          mem.topics = [{ id: L.id, topic: topic, subject: sub, at: Date.now() }]
            .concat(mem.topics.filter(t => t.id !== L.id))
            .slice(0, 12);
        }
        mem.lastStudyAt = Date.now();
        const dk = dayKey();
        if (mem.lastDay !== dk) {
          const y = new Date(); y.setDate(y.getDate() - 1);
          const yk = dayKey(y);
          mem.streak = mem.lastDay === yk ? (mem.streak || 0) + 1 : 1;
          mem.lastDay = dk;
        }
        if (opts.done) mem.subjects[sub] = (mem.subjects[sub] || 0); // già incrementato
        save();
      }
      function topSubject() {
        const mem = ensureMemory();
        let best = null, n = 0;
        Object.keys(mem.subjects).forEach(k => {
          if (mem.subjects[k] > n) { n = mem.subjects[k]; best = k; }
        });
        return best ? { key: best, name: subjName(best), n: n } : null;
      }
      function buddyHomeLine(mood) {
        const mem = ensureMemory();
        const name = K.name ? (' ' + K.name) : '';
        const last = mem.topics[0];
        const top = topSubject();
        const hours = mem.lastStudyAt ? (Date.now() - mem.lastStudyAt) / 36e5 : 99;
        // Priorità: umore forte → memoria recente → serie → generico
        if (mood && (mood.k === 'stanco' || mood.k === 'arrabbiato' || mood.k === 'carico')) {
          return MOOD_TIP[mood.k].t;
        }
        if (last && hours < 8) {
          return `Ciao${name}. L’ultima volta abbiamo fatto «${last.topic}». Vuoi continuare o provarne una nuova?`;
        }
        if (mem.streak >= 3) {
          return `Ciao${name}. Sei a ${mem.streak} giorni di fila: che campione. Oggi cosa studiamo?`;
        }
        if (top && top.n >= 2) {
          return `Ciao${name}. Ti vedo spesso su ${top.name}. Vuoi ripassare o cambiare materia?`;
        }
        if (mood && MOOD_TIP[mood.k]) return MOOD_TIP[mood.k].t;
        return `Ciao${name}. Come ti senti oggi? Io sono pronto quando vuoi.`;
      }
      function buddyPraise(L, stats) {
        const mem = ensureMemory();
        const topic = plain((L && L.topic) || 'questa lezione');
        const sub = subjName(L && L.subject);
        const n = (mem.subjects[L && L.subject] || 1);
        if (stats && stats.ok != null && stats.tot > 0 && stats.ok === stats.tot) {
          return `Perfetto su «${topic}»: tutte le risposte giuste. ${sub} sta diventando un tuo punto di forza.`;
        }
        if (n >= 3) {
          return `Ancora una lezione di ${sub} completata. Continui così e diventi un esperto di «${topic}».`;
        }
        if (mem.streak >= 2) {
          return `Lezione completata e sei a ${mem.streak} giorni di fila. «${topic}» è fatta.`;
        }
        return `Lezione completata: «${topic}». ${pick(PRAISE)}`;
      }

      // ---------- Missioni narrative (archi per materia) ----------
      function ensureQuests() {
        if (!K.quests || typeof K.quests !== 'object') K.quests = { active: null, progress: {}, completed: [] };
        if (!K.quests.progress) K.quests.progress = {};
        if (!Array.isArray(K.quests.completed)) K.quests.completed = [];
        return K.quests;
      }
      function questArcForSubject(sub) {
        const k = (sub || '').toLowerCase();
        if (QUEST_ARCS[k]) return QUEST_ARCS[k];
        // alias comuni
        if (/matem|math|geo|algebr|aritm/.test(k)) return QUEST_ARCS.matematica;
        if (/scienz|natur|biolog|chimic|fisic/.test(k)) return QUEST_ARCS.scienze;
        if (/stor/.test(k)) return QUEST_ARCS.storia;
        if (/ital|gramm|lettur|scritt/.test(k)) return QUEST_ARCS.italiano;
        if (/geogr|geo\b/.test(k)) return QUEST_ARCS.geografia;
        if (/ingl|english/.test(k)) return QUEST_ARCS.inglese;
        return QUEST_ARCS.altro;
      }
      function questProgress(arcId) {
        const q = ensureQuests();
        if (!q.progress[arcId]) q.progress[arcId] = { chapter: 0, toward: 0 };
        return q.progress[arcId];
      }
      function activeQuest() {
        const q = ensureQuests();
        if (!q.active || !QUEST_ARCS[q.active]) return null;
        const arc = QUEST_ARCS[q.active];
        const pr = questProgress(arc.id);
        if (pr.chapter >= arc.chapters.length) return null;
        return { arc, pr, chapter: arc.chapters[pr.chapter] };
      }
      function startQuest(arcId) {
        const q = ensureQuests();
        if (!QUEST_ARCS[arcId]) return;
        q.active = arcId;
        const pr = questProgress(arcId);
        if (pr.chapter >= QUEST_ARCS[arcId].chapters.length) {
          pr.chapter = 0; pr.toward = 0;
        }
        save();
      }
      /** Avanza la missione narrativa se la lezione è della materia giusta (o missione «altro»). Ritorna messaggio o null. */
      function advanceQuest(L) {
        const aq = activeQuest();
        if (!aq || !L) return null;
        const arc = aq.arc;
        const match = arc.id === 'altro' || questArcForSubject(L.subject).id === arc.id;
        if (!match) return null;
        const pr = aq.pr;
        const ch = aq.chapter;
        pr.toward = (pr.toward || 0) + 1;
        let msg = null;
        if (pr.toward >= ch.need) {
          pr.toward = 0;
          pr.chapter += 1;
          if (pr.chapter >= arc.chapters.length) {
            const q = ensureQuests();
            if (!q.completed.includes(arc.id)) q.completed.push(arc.id);
            q.active = null;
            msg = `🏆 Missione completata: «${arc.title}»! Sei un eroe.`;
            addStars(8);
          } else {
            const next = arc.chapters[pr.chapter];
            msg = `📖 Capitolo sbloccato: «${next.title}». ${next.story}`;
            addStars(4);
          }
        } else {
          msg = `📖 Missione «${arc.title}»: ${pr.toward} di ${ch.need} per «${ch.title}».`;
        }
        save();
        return msg;
      }
      function missionsToday() {
        const dk = dayKey();
        const tomorrow = dayKey(new Date(Date.now() + 864e5));
        let diary = [];
        try { diary = JSON.parse(localStorage.getItem(DIARY_KEY) || '[]'); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        const list = [];
        diary.filter(d => !d.done ? (!d.due || d.due <= tomorrow) : (d.doneDay === dk))
          .forEach(d => list.push({ key: 'd:' + d.id, ico: subjIco(d.subject), text: d.text, kind: 'diary', done: !!d.done, id: d.id, sub: d.due ? (d.due < dk ? 'In ritardo' : d.due === dk ? 'Per oggi' : 'Per domani') : '' }));
        return list;
      }
      function subjIco(s) { try { return (window.AlgorScanner.SUBJECTS[s] || {}).icon || '📘'; } catch { return '📘'; } }
      const lessons = () => { try { return window.AlgorScanner.getLessons(); } catch { return []; } };
      const dueCount = () => { try { return window.AlgorHub.dueCards().length; } catch { return 0; } };
      /* 42.9p — il bambino vede il carico della SESSIONE di oggi (come in SCREENS.review: al massimo 6 carte), non il totale grezzo (carte nuove incluse) */
      const sessionCount = () => Math.min(6, dueCount());

      // 41.16 — Home Bambini: layout identico ai mockup (Pastello / Carta / Reale)

      function pathCard() {
        const C = window.VSCore; let L = null, P = null, n = null;
        try {
          const ls = C.lessons() || [];
          L = C.current() || ls[0] || null;
          if (L) { P = C.path(L.id); n = C.next(L.id); }
        } catch { L = null; }

        const order = ['create', 'study', 'fix', 'check', 'review'];
        const labels = { create: 'Crea', study: 'Studia', fix: 'Fissa', check: 'Verifica', review: 'Ripasso' };
        const stageMap = {};
        if (P && P.stages) P.stages.forEach(s => { stageMap[s.k] = s.state; });
        if (P && !stageMap.check) order.splice(order.indexOf('check'), 1);
        if (stageMap.drill) { order.splice(2, 0, 'drill'); labels.drill = 'Esercizi'; }
        let curK = P && P.current ? P.current : (L ? null : 'create');
        if (curK === 'map') curK = 'study';

        const states = order.map((k, i) => {
          let st = 'todo';
          if (!L) st = i === 0 ? 'cur' : 'todo';
          else if (curK && k === curK) st = 'cur';
          else if (order.indexOf(curK) > i) st = 'done';
          else if (stageMap[k] === 'done') st = 'done';
          return { k, state: st, label: labels[k] };
        });
        // cascade: before cur = done
        let seen = false;
        states.forEach(s => {
          if (s.state === 'cur') seen = true;
          else if (!seen) s.state = 'done';
          else s.state = 'todo';
        });

        const icons = { create: '📸', study: '🦉', drill: '🧮', fix: '✍️', check: '🎯', review: '🃏' };
        const strip = (stages, id) => `<div class="kh-path" role="list" aria-label="Percorso di studio">${stages.map(x => {
          const ico = x.state === 'done' ? '✓' : (x.state === 'todo' ? '🔒' : icons[x.k]);
          const body = `<span class="kh-dot ${x.state}" aria-hidden="true">${ico}</span><span class="kh-lab">${x.label}</span>${x.state === 'cur' ? '<span class="kh-tocca">Tocca a te</span>' : ''}`;
          return id
            ? `<button type="button" class="kh-step ${x.state}" data-kstep="${x.k}" data-id="${esc(id)}" role="listitem" aria-label="${x.label}">${body}</button>`
            : `<div class="kh-step ${x.state}" role="listitem">${body}</div>`;
        }).join('')}</div>`;

        if (!L || !P) {
          return `<section class="kh-card kh-route">
            <p class="kh-kicker">Il tuo percorso</p>
            <h2 class="kh-rtitle">Prima crea la lezione</h2>
            <p class="kh-sub">Fotografa la pagina del libro: preparo lezione, mappa e carte.</p>
            ${strip(states)}
            <button type="button" class="kh-cta-route" data-kpath="scan">📸 Crea la tua prima lezione</button>
          </section>`;
        }

        const nCarte = (() => { try { return sessionCount(); } catch { return 0; } })();
        let goBtn = '';
        const nextFirst = n && n.act !== 'none' && n.act !== 'cards';
        if (nextFirst) {
          goBtn = `<button type="button" class="kh-ribbon" data-kpath="next" data-id="${esc(L.id)}">${n.act === 'drill' ? '🧮' : (KNEXT[n.act] || '➡️')} ${esc(n.label)}</button>`
            + (nCarte > 0 ? `<button type="button" class="kh-second" data-act="review">🃏 Ripassa ${nCarte} carte</button>` : '');
        } else if (nCarte > 0) {
          goBtn = `<button type="button" class="kh-ribbon" data-act="review"><span aria-hidden="true">🃏</span> Ripassa ${nCarte} carte di questa lezione</button>`;
        } else if (n && n.act !== 'none') {
          goBtn = `<button type="button" class="kh-ribbon" data-kpath="next" data-id="${esc(L.id)}">${n.act === 'drill' ? '🧮' : (KNEXT[n.act] || '➡️')} ${esc(n.label)}${n.act === 'cards' ? ' di questa lezione' : ''}</button>`;
        } else {
          goBtn = `<p class="kh-sub" style="text-align:center;margin:8px 0 0">🏆 ${esc(n ? n.label : 'Lezione ben studiata')}</p>`;
        }

        return `<section class="kh-card kh-route">
          <p class="kh-kicker">Ora tocca a te</p>
          <h2 class="kh-rtitle">${subjIco(L.subject)} ${escPlain(L.topic)}</h2>
          ${strip(states, L.id)}
          ${goBtn}
        </section>`;
      }

      function pathGo(kind, id) {
        if (kind === 'scan') return openScanner();
        try {
          if (kind === 'next' && id) {
            const n = window.VSCore && window.VSCore.next(id);
            if (n && n.act && n.act !== 'none') {
              const step = n.act === 'cards' ? 'review' : (n.act === 'tutor' ? 'study' : n.act);
              return window.VSShell && window.VSShell.runStep(id, step);
            }
          }
        } catch (e) { window.VSLog && VSLog.warn('kids', e); }
        return go('lessons');
      }

      

      SCREENS.home = () => {
        if (!K.onboarded) { ob.step = 0; return SCREENS.onboard(); }

        const mood = todayMood();
        const ms = missionsToday(), open = ms.filter(m => !m.done);
        const L = lessons();
        const st = stageOf();
        const stageIdx = Math.max(0, STAGES.findIndex(s => s.n === st.n));
        const liv = stageIdx + 1;
        const goal = K.settings.dailyGoal || 15, got = day().stars;
        const first = open[0];
        const rew = K.rewards.find(r => r.id === K.firstThen) || null;
        const miss = rew ? Math.max(0, rew.cost - K.stars) : 0;
        const nCarte = sessionCount();
        const sug = mood ? MOOD_TIP[mood.k].s : (ensureMemory().topics[0] ? 'lessons' : '');

        let streak = 0;
        try {
          const dd = window.AlgorHub.state.hub.days || {}, d = new Date();
          for (let n = 0; n < 400; n++) {
            const r = dd[d.toISOString().slice(0, 10)];
            if (r && (r.min > 0 || r.xp > 0)) streak++;
            else if (n) break;
            d.setDate(d.getDate() - 1);
          }
        } catch (_e) {}

        const src = buddyImg();
        const avatarInner = (K.totalStars >= STAGES[1].min && src)
          ? `<img src="${src}" alt="">`
          : `<img src="${IMG_EGG}" alt="">`;
        const name = K.name || 'amico';
        const starsShow = K.totalStars || K.stars || 0;

        // Mood help
        const moodHelp = (mood && (mood.k === 'stanco' || mood.k === 'arrabbiato') && K.settings._moodHide !== dayKey())
          ? `<section class="kh-card kh-mood-help" role="status">
              <p class="kh-sub"><b>${mood.k === 'arrabbiato' ? 'Facciamo 1 minuto di respiro nell\'Angolo calma prima di iniziare?' : 'Un minuto di pausa prima di iniziare?'}</b></p>
              <div class="kh-row">
                <button type="button" class="kh-btn" data-act="calm">🫧 Angolo calma</button>
                ${mood.k === 'stanco' ? '<button type="button" class="kh-btn ghost" data-act="move">🤸 Pausa movimento</button>' : ''}
                <button type="button" class="kh-btn ghost" data-mood-hide>Dopo</button>
              </div>
            </section>` : '';

        const premioText = rew ? `🎮 Premio: ${esc(rew.text)}` : '🎮 Premio: 10 minuti di gioco';
        const premioNote = rew
          ? (miss ? (miss === 1 ? 'Ti manca 1 stella per il premio' : `Ti mancano ${miss} stelle per il premio`) : 'Hai le stelle per il premio! 🎉')
          : 'Hai le stelle per il premio! 🎉';

        const tiles = [
          ['lessons', '📚', 'Le mie lezioni', L.length === 1 ? '1 lezione' : `${L.length} lezioni`],
          ['review', '🃏', 'Gioco del ripasso', nCarte ? `${nCarte} carte oggi` : 'Quiz veloci'],
          ['missions', '🚩', 'Sfide', 'Missioni e premi'],
          ['mathlab', '🧮', 'Laboratorio numeri', 'Matematica'],
          ['buddy', '🐲', (buddyArt() === 'la tua' ? 'La mia ' : 'Il mio ') + buddyName(), 'Sta crescendo!'],
          ['grammarlab', '📝', 'Laboratorio analisi', 'Grammatica e logica'],
          ['walk', '🚶', 'Studio in movimento', 'Ripasso a voce'],
          ['teach', '🎓', 'Insegna al buddy', 'Diventa tu il maestro'],
          ['hand', '✋', 'Scrivo a mano', 'Riassunto o mappa'],
          ['timer', '⏳', 'Timer magico', 'Il tempo che si vede'],
          ['move', '🤸', 'Pausa movimento', 'Muoviti un minuto'],
          ['calm', '🫧', 'Angolo calma', 'Respira con me'],
          ['diary', '📈', 'Progressi e diario', 'I tuoi risultati']
        ];

        const seenActs = new Set();
        const tileHtml = tiles.filter(x => {
          if (seenActs.has(x[0])) return false;
          seenActs.add(x[0]);
          return true;
        }).map((x) => {
          const full = x[0] === 'diary' ? ' kh-tile-full' : '';
          const sugCls = sug === x[0] ? ' suggest' : '';
          return `<button type="button" class="kh-tile${full}${sugCls}" data-act="${x[0]}">
            <span class="kh-tico">${x[1]}</span>
            <span class="kh-ttext"><b>${esc(x[2])}</b><small>${esc(x[3])}</small></span>
            <span class="kh-chev" aria-hidden="true">›</span>
          </button>`;
        }).join('');

        const moodHtml = !mood && K.settings._moodSkip !== dayKey() ? `<section class="kh-card kh-moods-card">
          <p class="kh-mood-title">Come ti senti adesso?</p>
          <div class="kh-moods">${MOODS.map(m =>
            `<button type="button" class="kh-mood" data-mood="${m.k}" aria-label="${esc(m.n)}"><span>${m.e}</span><b>${esc(m.n)}</b></button>`
          ).join('')}</div>
          <button type="button" class="kh-second" data-mood-skip>Salta per oggi</button>
        </section>` : '';

        main.innerHTML = `<div class="k-wrap k-home2" data-read>
          <header class="kh-head">
            <h1 class="kh-hello">Ciao, ${esc(name)}! <span aria-hidden="true">👋</span></h1>
            <div class="kh-profile">
              <button type="button" class="kh-avatar" data-act="buddy" aria-label="Il mio compagno">
                ${avatarInner}
                <span class="kh-liv">Liv. ${liv}</span>
              </button>
              <span class="kh-pill kh-stars">⭐ ${starsShow}</span>
              <span class="kh-pill kh-streak">🔥 ${streak} ${streak === 1 ? 'giorno' : 'giorni'}</span>
              <span class="kh-grow"></span>
              <button type="button" class="kh-icon" id="kh-read" title="Leggi ad alta voce" aria-label="Leggi">🔊</button>
              <button type="button" class="kh-icon" id="kh-settings" title="Impostazioni" aria-label="Impostazioni">⚙️</button>
            </div>
          </header>

          ${pathCard()}
          <button type="button" class="kh-second" data-guide>🧭 Guidami</button>
          ${first ? `<button type="button" class="kh-second" data-act="missions">📒 Compito dal diario: ${esc(first.text)}</button>` : ''}
          ${L.length ? '<button type="button" class="kh-second" data-act="scan">📸 Fotografa una nuova pagina</button>' : ''}
          ${moodHtml}
          ${moodHelp}

          <details class="kh-more"${K._homeMore ? ' open' : ''}>
            <summary>Altro: giochi, strumenti e premi</summary>
            <section class="kh-card kh-mission">
              <button type="button" class="kh-mline" id="k-ft-then">${premioText}</button>
              <p class="kh-sub">${premioNote}</p>
              <div class="kh-bar"><i style="width:${Math.min(100, Math.round(got / goal * 100))}%"></i></div>
              <p class="kh-sub">${got >= goal ? `Obiettivo di oggi raggiunto: ⭐ ${got} stelle` : `Obiettivo di oggi: ⭐ ${got} di ${goal} stelle`}</p>
            </section>
            <div class="kh-grid show-all" id="kh-tiles">${tileHtml}</div>
          </details>
        </div>`;

        document.body.classList.add('kh-home-mock', 'vs-kids-home');
        removeKidsDock();
        hideAppNavForKids();

        wire();
        const more = main.querySelector('.kh-more');
        if (more) more.ontoggle = () => { K._homeMore = more.open; };
        main.querySelectorAll('[data-mood-skip]').forEach(b => b.onclick = () => { K.settings._moodSkip = dayKey(); save(); go('home'); });
        main.querySelectorAll('[data-mood]').forEach(b => b.onclick = () => {
          const m = MOODS.find(x => x.k === b.dataset.mood);
          K.moods.push({ day: dayKey(), at: Date.now(), k: m.k });
          K.moods = K.moods.slice(-90); save();
          sfx.good(); addStars(1, b);
          if (m.k === 'stanco') K.settings._short = dayKey();
          go('home'); say(MOOD_TIP[m.k].t);
        });
        main.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { sfx.tap(); act(b.dataset.act); });
        main.querySelectorAll('[data-mood-hide]').forEach(b => b.onclick = () => { K.settings._moodHide = dayKey(); save(); go('home'); });
        main.querySelectorAll('[data-kstep]').forEach(b => b.onclick = () => {
          sfx.tap();
          try { window.VSShell.runStep(b.dataset.id, b.dataset.kstep); } catch { go('lessons'); }
        });
        main.querySelectorAll('[data-kpath]').forEach(b => b.onclick = () => { sfx.tap(); pathGo(b.dataset.kpath, b.dataset.id); });
        const ftThen = $('k-ft-then');
        if (ftThen) ftThen.onclick = () => chooseThen();
        const khTheme = main.querySelector('#kh-theme');
        if (khTheme) khTheme.onclick = () => {
          sfx.tap();
          try {
            if (window.VSShell && window.VSShell.cycleTheme) window.VSShell.cycleTheme();
            else {
              // fallback locale se shell non pronta
              const order = ['pastel', 'paper', 'royal'];
              let cur = 'pastel';
              try { cur = localStorage.getItem('vs_kids_skin') || 'pastel'; } catch (_) {}
              const next = order[(order.indexOf(cur) + 1) % order.length];
              try { localStorage.setItem('vs_kids_skin', next); } catch (_) {}
              order.forEach(n => document.body.classList.toggle('ks-' + n, n === next));
              go(cur || 'home');
            }
          } catch (_) {}
        };
        const khSet = main.querySelector('#kh-settings');
        if (khSet) khSet.onclick = () => {
          sfx.tap();
          try { if (window.VSShell && window.VSShell.openSettings) return window.VSShell.openSettings(); } catch (_) {}
          go('parent');
        };
        const khRead = main.querySelector('#kh-read');
        if (khRead) khRead.onclick = () => {
          sfx.tap();
          const btn = $('k-top-read');
          if (btn) btn.click(); else readPage();
        };
      };

      function openHand(o) { if (window.AlgorHand) return window.AlgorHand.open(o); if (window.VSLabLoader) return window.VSLabLoader.openHand(o); }
      function act(a) {
        if (a === 'scan') return openScanner();
        if (a === 'diary') return window.AlgorHub && window.AlgorHub.openHub();
        if (a === 'hand') return openHand({});
        if (a === 'mathlab') return window.AlgorMath ? window.AlgorMath.open() : window.VSLabLoader && window.VSLabLoader.openMath();
        if (a === 'grammarlab') {
          if (window.VSGrammarLab && typeof window.VSGrammarLab.open === 'function') return window.VSGrammarLab.open();
          try { alert('Laboratorio analisi non caricato. Aggiorna l\'app con Ricarica pulita.'); } catch(e){window.VSLog&&VSLog.warn('kids',e)}
          return;
        }
        if (a.startsWith('player:')) { const L = lessons().find(x => x.id === a.slice(7)); if (L) return go('player', L); }
        if (a === 'timer' && K.settings._short === dayKey()) timerSet(5);
        go(a);
      }
      function chooseThen() {
        main.innerHTML = `<div class="k-wrap" data-read>${back()}<h2 class="k-title">Dopo il lavoro, cosa ti piacerebbe?</h2>
          <p class="k-sub">Scegli il premio che vuoi raggiungere. Lo trovi nel negozio quando hai abbastanza stelle.</p>
          <div class="k-shop">${K.rewards.map(r => `<button class="k-reward" data-r="${r.id}" style="cursor:pointer;"><span class="r-ico">${r.ico}</span><b>${esc(r.text)}</b><span class="r-cost">${r.cost} ⭐</span></button>`).join('')}</div></div>`;
        wire();
        main.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { K.firstThen = b.dataset.r; save(); sfx.good(); go('home'); });
      }
      function openScanner() {
        const b = $('btn-open-scan');
        if (b) b.click();
      }

      // ---------------------------------------------------------------
      // Il compagno (pagina dedicata)
      // ---------------------------------------------------------------
      // 41.21: galleria a carte (scorrevole, con aura animata e fumetto)
      function gallery(kind, items, cur) {
        return `<div class="k-gal" role="listbox">${items.map(x => {
          const src = buddyImg(x.id) || (window.VSCharArt && window.VSCharArt[x.id]);
          const face = src ? `<span class="k-gface has-card"><img src="${src}" alt=""></span>` : `<span class="k-gface">${x.e}</span>`;
          return `<button type="button" role="option" aria-selected="${x.id === cur}" class="k-gcard ${x.id === cur ? 'sel' : ''}" ${kind === 'b' ? 'data-b' : 'data-tchar'}="${x.id}" data-line="${esc(x.line)}" style="--h:${x.h}">
          <i class="k-gaura"></i><i class="k-gspark s1">✦</i><i class="k-gspark s2">✦</i>${face}
          <b>${esc(x.n)}</b><small>${esc(x.t)}</small><em>${x.id === cur ? '✓ Scelto' : 'Scegli'}</em></button>`;
        }).join('')}</div>`;
      }
      function tutorChars() {
        try {
          const T = window.VSTutorChar, cur = T.emoji;
          const cur2 = T.list.find(c => c.emoji === cur) || T.list[0];
          return `<div class="k-card k-gal-card"><h3 class="k-title" style="font-size:1.1em;margin:0 0 4px;">Il mio Tutor</h3>
            <p class="k-sub" style="margin:0 0 6px;font-size:.85em;">Chi ti aiuta quando studi. Ogni Tutor ha il suo modo di parlare.</p>
            ${gallery('t', T.list.map(c => ({ id: c.id, e: c.emoji, n: c.name, t: c.tone, h: GAL_T[c.id] || 250, line: c.hi })), cur2.id)}
            <div class="k-bubble">“${esc(cur2.hi)}”</div></div>`;
        } catch { return ''; }
      }
      SCREENS.buddy = () => {
        const st = stageOf();
        const mem = ensureMemory();
        const top = topSubject();
        const last = mem.topics[0];
        let memHtml = '';
        if (last || top || mem.streak > 0) {
          const bits = [];
          if (mem.streak >= 2) bits.push(`Serie: <b>${mem.streak} giorni</b> di fila`);
          if (top) bits.push(`Materia preferita: <b>${esc(top.name)}</b> (${top.n} volte)`);
          if (last) bits.push(`Ultimo argomento: <b>${esc(last.topic)}</b>`);
          memHtml = `<div class="k-card"><h3 class="k-title" style="font-size:1.1em;margin:0 0 6px;">Cosa ricordo di te</h3>
            <p class="k-sub" style="margin:0;line-height:1.5;">${bits.join('<br>')}</p></div>`;
        }
        main.innerHTML = `<div class="k-wrap" data-read>${back()}
          <div class="k-card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
            <div class="k-buddy happy has-card k-buddy--hero">${buddyFaceHtml()}${st.acc ? `<span class="acc">${st.acc}</span>` : ''}</div>
            <h2 class="k-title">${esc(buddyName())} · ${esc(st.n)}</h2>
            <p class="k-sub">Hai raccolto ${K.totalStars} stelle in tutto. Ogni pezzetto di lavoro lo fa crescere.</p>
          </div>
          ${memHtml}
          <div class="k-card"><div class="k-lessons">${STAGES.map(s => { const src = s.min === 0 ? IMG_EGG : (buddyImg(null, s.min) || buddyImg()); return `<div class="k-lesson-item" style="cursor:default;${K.totalStars >= s.min ? '' : 'opacity:.5;'}"><span class="li-ico li-img">${src ? '<img src="' + src + '" alt="">' : (BUDDIES[K.buddy] || BUDDIES.drago).e}</span><b>${esc(s.n)}<small>${s.min} stelle</small></b><span class="li-state ${K.totalStars >= s.min ? 'on' : 'off'}" role="img" aria-label="${K.totalStars >= s.min ? 'Raggiunto' : 'Da sbloccare'}"></span></div>`; }).join('')}</div></div>
          <button class="k-btn" id="k-buddy-talk">Fammi un complimento</button>
          <div class="k-card k-gal-card"><h3 class="k-title" style="font-size:1.1em;margin:0 0 4px;">Il mio compagno</h3>
            <p class="k-sub" style="margin:0 0 6px;font-size:.85em;">Scorri e tocca per sceglierne un altro. Stelle e livello restano tuoi.</p>
            ${gallery('b', Object.entries(BUDDIES).map(([k, b]) => ({ id: k, e: b.e, n: b.n, t: GAL_B[k][1], h: GAL_B[k][0], line: BUD_LINE[k] || (b.n + ' sarà con te in ogni lezione!') })), K.buddy)}
            <div class="k-bubble" id="k-buddy-line">“${esc(BUD_LINE[K.buddy] || '')}”</div></div>
          ${tutorChars()}
          <div class="k-card k-reset"><h3 class="k-title" style="font-size:1.1em;margin:0 0 4px;">Stelline</h3>
            <p class="k-sub" style="margin:0 0 10px;font-size:.85em;">Ora ne hai <b>${K.stars}</b> da spendere e <b>${K.totalStars}</b> in tutto (fanno crescere il compagno).</p>
            <div class="k-row" style="gap:8px;flex-wrap:wrap;">
              <button class="k-speak" id="k-reset-spend">Azzera quelle da spendere</button>
              <button class="k-speak" id="k-reset-all">Ricomincia da zero</button></div></div></div>`;
        wire();
        $('k-buddy-talk').onclick = () => {
          const mem = ensureMemory();
          const last = mem.topics[0];
          const top = topSubject();
          let p;
          if (last && Math.random() < 0.5) p = `Mi è piaciuto quando abbiamo fatto «${last.topic}». Vuoi ripassarlo?`;
          else if (top && top.n >= 2 && Math.random() < 0.5) p = `Sei bravo in ${top.name}: l’hai già studiata ${top.n} volte.`;
          else if (mem.streak >= 3) p = `Sei a ${mem.streak} giorni di fila. Questa è vera costanza.`;
          else p = pick(PRAISE);
          say(p); toast(p);
        };
        const keep = () => { const g = main.querySelector('.k-gal'); return g ? g.scrollLeft : 0; };
        main.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { K.buddy = b.dataset.b; sfx.good(); save(); renderTop(); SCREENS.buddy(); say(b.dataset.line); });
        main.querySelectorAll('[data-tchar]').forEach(b => b.onclick = () => { try { window.VSTutorChar.set(b.dataset.tchar); window.VSShell.refreshBar(); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} sfx.good(); SCREENS.buddy(); say(b.dataset.line); });
        // 41.21: azzerare le stelline (due tocchi di conferma; «da spendere» lascia intatta la crescita del compagno)
        const arm = (id, label, fn) => { const bt = $(id); if (!bt) return; bt.onclick = () => {
          if (!bt.dataset.sure) { bt.dataset.sure = '1'; bt.textContent = 'Sicuro? Tocca ancora'; setTimeout(() => { if (bt.isConnected) { delete bt.dataset.sure; bt.textContent = label; } }, 3500); return; }
          fn(); save(); renderTop(); sfx.tap(); toast('Fatto!'); SCREENS.buddy(); }; };
        arm('k-reset-spend', 'Azzera quelle da spendere', () => { K.stars = 0; });
        arm('k-reset-all', 'Ricomincia da zero', () => { K.stars = 0; K.totalStars = 0; Object.values(K.days || {}).forEach(d => { d.stars = 0; }); });
        // la galleria si apre già sul personaggio scelto
        main.querySelectorAll('.k-gal').forEach(g => { const s = g.querySelector('.sel'); if (s) g.scrollLeft = s.offsetLeft - (g.clientWidth - s.offsetWidth) / 2; });
      };

      // ---------------------------------------------------------------
      // Lezioni
      // ---------------------------------------------------------------
      SCREENS.lessons = () => {
        const L = lessons();
        main.innerHTML = `<div class="k-wrap" data-read>${back()}<h2 class="k-title">Le mie lezioni</h2>
          <p class="k-sub">Ogni lezione è un racconto in pochi capitoli, con una domanda e una pausa alla fine di ciascuno.</p>
          <button class="k-btn" data-act="scan">📸 Fotografa un nuovo compito</button>
          <div class="k-lessons">${L.length ? (() => {
          const groups = new Map();
          L.forEach(x => { const g = x.unit || ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x); });
          const keys = [...groups.keys()].sort((a, b) => !a ? 1 : !b ? -1 : a.localeCompare(b, 'it', { numeric: true }));
          return keys.map(g => (keys.length > 1 || g ? `<div class="k-unit-title">${g ? '📁 ' + esc(g) : 'Altre lezioni'}</div>` : '') + groups.get(g).map(x => {
            const p = K.progress[x.id];
            return `<div class="k-lesson-row">
              <button type="button" class="k-lesson-item" data-l="${x.id}"><span class="li-ico">${subjIco(x.subject)}</span><b>${esc(x.topic)}<small>${esc((window.AlgorScanner.SUBJECTS[x.subject] || {}).name || '')}${p ? ' · riprendi da dove eri' : ''}</small></b><span class="li-go" aria-hidden="true">▶️</span></button>
              <div class="k-lesson-actions">
                <button type="button" class="k-icon-btn" data-modes="${x.id}" aria-label="Altri modi di spiegazione" title="Altri modi">✨</button>
                <button type="button" class="k-icon-btn" data-prova="${x.id}" aria-label="Prova autentica" title="Prova autentica">📝</button>
              </div>
            </div>`;
          }).join('')).join('');
        })() : `<div class="k-card" style="text-align:center;"><div style="font-size:56px;">📖</div><p class="k-sub">Ancora nessuna lezione. Fotografa la pagina del libro e la preparo io.</p></div>`}</div></div>`;
        wire();
        main.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act));
        main.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const x = L.find(y => y.id === b.dataset.l); if (x) go('player', x); });
        main.querySelectorAll('[data-prova]').forEach(b => b.onclick = () => {
          const x = L.find(y => y.id === b.dataset.prova);
          if (x) { sfx.tap(); go('prova', x); }
        });
        main.querySelectorAll('[data-modes]').forEach(b => b.onclick = () => {
          const x = L.find(y => y.id === b.dataset.modes);
          if (x) { sfx.tap(); go('choose4', x); }
        });
      };

      // ---------------------------------------------------------------
      // Insegna al buddy (tecnica di Feynman: insegna per imparare)
      // ---------------------------------------------------------------
      let TE = null;
      let teachRec = null;
      function hasSpeechRec() {
        return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
      }
      function stopTeachMic() {
        try { if (teachRec) teachRec.stop(); } catch (_e) {}
        teachRec = null;
        if (TE) TE.listening = false;
      }
      function scoreTeachAnswer(answer, expected) {
        const STOP = new Set('alla alle allo agli dalla dalle dallo dagli della delle dello degli nella nelle nello negli sulla sulle sullo sugli anche come cosa sono erano essere stato stata questo questa questi queste quello quella quelli quelle loro molto molti molte più pero perche perché quando dove mentre dopo prima ogni tutto tutti tutte infatti quindi inoltre poi cioè ancora sempre circa verso lungo intorno avere aveva avevano hanno viene vengono fatto fanno può possono che con per una uno dei delle degli'.split(' '));
        const words = (t) => [...new Set(String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !STOP.has(w)))];
        const stem = (w) => w.slice(0, Math.max(4, Math.min(6, w.length - 2)));
        const ans = words(answer);
        const exp = words(expected);
        if (!ans.length) return { ok: false, ratio: 0, matched: 0, need: 0, note: 'Non ho trovato una risposta da confrontare.' };
        if (!exp.length) return { ok: ans.length >= 2, ratio: ans.length >= 2 ? 1 : 0, matched: 0, need: 0, note: ans.length >= 2 ? 'Hai risposto: va bene così.' : 'Risposta troppo breve.' };
        const aStem = new Set(ans.map(stem));
        let matched = 0;
        exp.forEach(w => { if (aStem.has(stem(w))) matched++; });
        const need = Math.max(1, Math.min(3, Math.ceil(exp.length * 0.35)));
        const ratio = matched / Math.max(1, exp.length);
        const ok = matched >= need || ratio >= 0.35 || (ans.length >= 5 && matched >= 1);
        return {
          ok,
          ratio,
          matched,
          need,
          note: ok
            ? (ratio >= 0.5 ? 'Ottimo: hai colto le idee importanti.' : 'Bene: hai detto cose giuste.')
            : (matched ? 'C’è qualcosa di giusto, ma mancano pezzi importanti.' : 'Non ho trovato le parole chiave della traccia.')
        };
      }
      function startTeachMic(onText, onErr, seedText) {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
          if (onErr) onErr('Il microfono non è disponibile su questo browser: scrivi la spiegazione.');
          return;
        }
        stopTeachMic();
        try {
          try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (_e) {}
          const rec = new SR();
          teachRec = rec;
          rec.lang = 'it-IT';
          rec.interimResults = true;
          rec.continuous = true;
          let base = seedText != null
            ? String(seedText).replace(/\s+$/, '') + (String(seedText).trim() ? ' ' : '')
            : ((TE && TE.draft) ? String(TE.draft).replace(/\s+$/, '') + ' ' : '');
          rec.onresult = (ev) => {
            let t = '';
            for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript + ' ';
            const full = (base + t).trim();
            if (onText) onText(full, !!(ev.results[ev.results.length - 1] && ev.results[ev.results.length - 1].isFinal));
          };
          rec.onerror = (ev) => {
            if (TE) TE.listening = false;
            const msg = ev && ev.error === 'not-allowed'
              ? 'Consenti l’uso del microfono (nelle impostazioni del browser) oppure scrivi la spiegazione.'
              : (ev && ev.error === 'no-speech'
                ? 'Non ho sentito nulla: avvicina il microfono o scrivi.'
                : 'Microfono non disponibile: scrivi la spiegazione.');
            if (onErr) onErr(msg);
          };
          rec.onend = () => {
            if (TE && TE.listening) {
              TE.listening = false;
              const btn = document.getElementById('kte-mic');
              if (btn) {
                btn.textContent = '🎤 Spiega a voce';
                btn.setAttribute('aria-pressed', 'false');
                btn.classList.remove('on');
              }
            }
            teachRec = null;
          };
          if (TE) TE.listening = true;
          rec.start();
        } catch (_e) {
          if (TE) TE.listening = false;
          if (onErr) onErr('Non riesco ad attivare il microfono: scrivi la spiegazione.');
        }
      }
      function teachTopics() {
        const L = lessons();
        if (!L.length) return [];
        // Preferisci lezioni recenti / in memoria
        const mem = ensureMemory();
        const order = new Map(mem.topics.map((t, i) => [t.id, i]));
        return L.slice().sort((a, b) => {
          const ia = order.has(a.id) ? order.get(a.id) : 999;
          const ib = order.has(b.id) ? order.get(b.id) : 999;
          return ia - ib;
        });
      }
      function buildTeachChecks(L) {
        const checks = [];
        const topic = String((L && L.topic) || 'questa lezione').trim() || 'questa lezione';
        (L.keyTerms || []).filter(k => k && k.term && k.definition).slice(0, 3).forEach(k => {
          checks.push({
            t: 'open',
            q: 'Allora… cos’è «' + k.term + '», in una frase?',
            ok: k.definition
          });
        });
        (L.quiz || []).filter(q => q && (q.q || q.question)).slice(0, 2).forEach(q => checks.push({ t: 'quiz', q }));
        (L.sections || []).slice(0, 2).forEach(s => {
          if (s && s.title) {
            checks.push({
              t: 'open',
              q: 'E «' + s.title + '»: qual è la cosa più importante da ricordare?',
              ok: String(s.content || s.title || '').slice(0, 180)
            });
          }
        });
        // Fallback se la lezione è “magra” (solo titolo/intro): almeno 1–2 controlli aperti
        if (!checks.length) {
          const intro = String((L && L.intro) || '').trim();
          checks.push({
            t: 'open',
            q: 'In una frase: di cosa parla «' + topic + '»?',
            ok: intro || ('L’argomento principale è «' + topic + '».')
          });
          checks.push({
            t: 'open',
            q: 'Cosa diresti a un amico per fargli capire «' + topic + '»?',
            ok: intro ? intro.slice(0, 180) : ('Ripeti le parole più importanti di «' + topic + '».')
          });
        } else if (checks.length === 1) {
          checks.push({
            t: 'open',
            q: 'Se dovessi spiegare «' + topic + '» a un amico, da dove partiresti?',
            ok: String((L && L.intro) || (L.sections && L.sections[0] && L.sections[0].content) || topic).slice(0, 180)
          });
        }
        return checks.sort(() => Math.random() - 0.5).slice(0, 2);
      }
      SCREENS.teach = (Larg) => {
        const list = teachTopics();
        if (Larg && Larg.id) {
          stopTeachMic();
          TE = { L: Larg, phase: 'explain', checks: buildTeachChecks(Larg), ci: 0, stars: 0, ok: 0, draft: '', checkDraft: '', listening: false };
          return renderTeach();
        }
        if (!list.length) {
          main.innerHTML = `<div class="k-wrap" data-read>${back()}
            <div style="font-size:64px;text-align:center;">🎓</div>
            <h2 class="k-title">Prima serve una lezione</h2>
            <p class="k-sub">Fotografa un compito o apri una lezione già salvata: poi potrai insegnarla al tuo buddy, come un piccolo maestro.</p>
            <button class="k-btn" data-act="scan">📸 Fotografa il compito</button>
            <button class="k-btn ghost" data-go="lessons">📚 Le mie lezioni</button></div>`;
          wire();
          const b = main.querySelector('[data-act]'); if (b) b.onclick = openScanner;
          return;
        }
        main.innerHTML = `<div class="k-wrap" data-read>${back()}
          <h2 class="k-title">🎓 Insegna a ${esc(buddyName())}</h2>
          <p class="k-sub">Scegli cosa vuoi insegnarmi. Se riesci a spiegarmelo in modo semplice, vuol dire che l’hai capito per davvero.</p>
          <div class="k-lessons">${list.slice(0, 12).map(x =>
            `<button class="k-lesson-item" data-teach="${x.id}"><span class="li-ico">${subjIco(x.subject)}</span><b>${esc(x.topic)}<small>${esc(subjName(x.subject))}</small></b><span style="font-size:22px;">🎓</span></button>`
          ).join('')}</div></div>`;
        wire();
        main.querySelectorAll('[data-teach]').forEach(b => b.onclick = () => {
          const x = list.find(y => y.id === b.dataset.teach);
          if (!x) return;
          sfx.tap();
          stopTeachMic();
          TE = { L: x, phase: 'explain', checks: buildTeachChecks(x), ci: 0, stars: 0, ok: 0, draft: '', checkDraft: '', listening: false };
          renderTeach();
        });
      };
      function renderTeach() {
        if (!TE || !TE.L) return go('home');
        const L = TE.L;
        const bn = buddyName();

        if (TE.phase === 'done') {
          const line = TE.ok >= 1
            ? `Hai insegnato bene «${L.topic}» a ${bn}. Quando spieghi, il cervello fissa meglio.`
            : `Grazie per la spiegazione su «${L.topic}». Riproviamo dopo un pezzetto di studio.`;
          main.innerHTML = `<div class="k-wrap" style="text-align:center;align-items:center;" data-read>
            <div class="k-buddy happy has-card" style="width:130px;height:130px;">${buddyFaceHtml()}</div>
            <h2 class="k-title">Grazie, maestro!</h2>
            <p class="k-sub" style="font-size:1.12em;">${esc(line)}</p>
            <p class="k-sub">Stelle guadagnate: <b>${TE.stars}</b></p>
            <div class="k-row" style="width:100%;">
              <button class="k-btn ghost" data-go="home">🏠 Casa</button>
              <button class="k-btn" id="kte-again">Un altro argomento</button>
            </div>
          </div>`;
          wire();
          sfx.done(); confetti(90);
          if (TE.stars) addStars(Math.min(5, TE.stars), $('k-stars'));
          try { rememberStudy(L, { done: true }); } catch (_e) {}
          say(line);
          $('kte-again').onclick = () => { sfx.tap(); TE = null; go('teach'); };
          return;
        }

        if (TE.phase === 'explain') {
          const tips = [
            'Usa parole semplici, come se avessi 7 anni.',
            'Puoi fare un esempio della vita vera.',
            'Se ti blocchi, guarda solo il titolo e riparti.'
          ];
          const canMic = hasSpeechRec();
          if (TE.draft == null) TE.draft = '';
          TE.listening = false;
          stopTeachMic();
          main.innerHTML = `<div class="k-wrap" data-read>${back('teach', 'Cambia')}
            <div class="k-card k-buddy-card">
              <div class="k-buddy has-card" style="background:radial-gradient(circle at 50% 60%,#fff 0%,${K.color}33 70%)">${buddyFaceHtml()}</div>
              <div style="flex:1;min-width:0;">
                <div class="k-bubble">Non lo so ancora bene… mi spieghi tu «${escPlain(L.topic)}»?</div>
              </div>
            </div>
            <div class="k-card k-learn">
              <div class="l-tag">🎓 Sei l’insegnante</div>
              <div class="k-q-text" style="font-size:1.25em;">Spiega a ${esc(bn)} di cosa parla questa lezione.</div>
              <p class="k-sub">${esc(pick(tips))}</p>
              ${(L.keyTerms || []).length ? `<p class="k-sub" style="margin-top:8px;"><b>Parole utili:</b> ${esc((L.keyTerms || []).slice(0, 4).map(k => k.term).filter(Boolean).join(' · '))}</p>` : ''}
            </div>
            <label class="k-sub" for="kte-draft" style="font-weight:700;">La tua spiegazione</label>
            <textarea id="kte-draft" class="k-teach-ta" rows="4" maxlength="2000" placeholder="${canMic ? 'Tocca il microfono e parla, oppure scrivi qui…' : 'Scrivi qui la spiegazione (il microfono non è disponibile su questo dispositivo)…'}">${esc(TE.draft || '')}</textarea>
            <p class="k-sub" id="kte-mic-msg" role="status" style="min-height:1.2em;"></p>
            <div class="k-row" style="width:100%;gap:10px;">
              ${canMic ? '<button type="button" class="k-btn warm" id="kte-mic" style="flex:1;min-height:54px;" aria-pressed="false">🎤 Spiega a voce</button>' : ''}
              <button type="button" class="k-btn good" id="kte-done" style="flex:1;min-height:54px;font-size:1.05em;">Ho spiegato ✓</button>
            </div>
            <button class="k-speak" id="kte-prompt">🔊 Cosa devo fare?</button>
            <button class="k-btn ghost" id="kte-hint">💡 Dammi un indizio</button>
          </div>`;
          wire();
          const intro = canMic
            ? `${bn} non lo sa ancora. Spiegagli tu a voce o per iscritto: ${L.topic}. Usa parole semplici.`
            : `${bn} non lo sa ancora. Scrivi tu la spiegazione: ${L.topic}. Usa parole semplici.`;
          setTimeout(() => say(intro), 280);
          const ta = $('kte-draft');
          if (ta) ta.addEventListener('input', () => { TE.draft = ta.value; });
          const micMsg = $('kte-mic-msg');
          const setMicMsg = (m) => { if (micMsg) micMsg.textContent = m || ''; };
          if (!canMic) setMicMsg('Su questo dispositivo non c’è il riconoscimento vocale: puoi spiegare scrivendo.');
          const micBtn = $('kte-mic');
          if (micBtn) micBtn.onclick = () => {
            sfx.tap();
            if (TE.listening) {
              stopTeachMic();
              micBtn.textContent = '🎤 Spiega a voce';
              micBtn.setAttribute('aria-pressed', 'false');
              micBtn.classList.remove('on');
              setMicMsg('Ascolto fermato. Puoi correggere il testo e premere «Ho spiegato».');
              return;
            }
            setMicMsg('Ti ascolto… parla pure, poi tocca di nuovo per fermare.');
            micBtn.textContent = '⏹ Sto ascoltando…';
            micBtn.setAttribute('aria-pressed', 'true');
            micBtn.classList.add('on');
            startTeachMic((text) => {
              TE.draft = text;
              if (ta) ta.value = text;
            }, (err) => {
              setMicMsg(err);
              micBtn.textContent = '🎤 Spiega a voce';
              micBtn.setAttribute('aria-pressed', 'false');
              micBtn.classList.remove('on');
            }, TE.draft || (ta && ta.value) || '');
          };
          $('kte-prompt').onclick = () => say(intro);
          $('kte-hint').onclick = () => {
            const h = L.intro || ((L.sections || [])[0] && (L.sections[0].title + '. ' + String(L.sections[0].content || '').slice(0, 120))) || (L.keyTerms && L.keyTerms[0] && (L.keyTerms[0].term + ': ' + L.keyTerms[0].definition)) || 'Riparti dal titolo e di’ la cosa più importante.';
            toast('Indizio pronto');
            say('Indizio: ' + plain(h));
          };
          $('kte-done').onclick = () => {
            if (ta) TE.draft = ta.value;
            stopTeachMic();
            const text = String(TE.draft || '').trim();
            if (text.length < 8) {
              setMicMsg('Scrivi o dettava almeno una frase (pochi caratteri non bastano).');
              toast('Spiega un po’ di più');
              sfx.retry();
              if (ta) ta.focus();
              return;
            }
            // Valutazione leggera della spiegazione vs intro/sezioni/termini
            const expected = [
              L.intro,
              ...(L.sections || []).map(s => (s.title || '') + ' ' + (s.content || '')),
              ...(L.keyTerms || []).map(k => (k.term || '') + ' ' + (k.definition || '')),
              L.topic
            ].filter(Boolean).join(' ');
            const scored = scoreTeachAnswer(text, expected);
            TE.explainOk = scored.ok;
            TE.stars += scored.ok ? 3 : 1;
            if (scored.ok) { TE.ok++; sfx.good(); toast(scored.note); }
            else { sfx.tap(); toast(scored.note); }
            TE.phase = TE.checks.length ? 'check' : 'done';
            TE.ci = 0;
            say(pick(scored.ok
              ? [
                'Grazie! Ho capito parecchio. Ora una domanda veloce.',
                'Ottima spiegazione. Ti chiedo una cosa per fissarla.',
                'Bene, maestro! Una domanda per vedere se ricordo.'
              ]
              : [
                'Grazie lo stesso. Ora ti faccio una domanda per chiarire.',
                'Ok, sto imparando. Una domanda veloce.',
                'Interessante! Dimmi ancora una cosa.'
              ]));
            setTimeout(renderTeach, 450);
          };
          return;
        }

        // phase === 'check'
        const ch = TE.checks[TE.ci];
        if (!ch) { TE.phase = 'done'; return renderTeach(); }

        if (ch.t === 'quiz') {
          main.innerHTML = `<div class="k-wrap" data-read>${back('teach')}
            <div class="k-card k-buddy-card">
              <div class="k-buddy has-card" style="width:72px;height:72px;">${buddyFace()}</div>
              <div class="k-bubble" style="flex:1;">Ho una domanda su quello che mi hai spiegato…</div>
            </div>
            <p class="k-sub" style="font-weight:700;">${subjIco(L.subject)} Controllo ${TE.ci + 1}/${TE.checks.length}</p>
            ${quizHtml(ch.q)}
            <button class="k-speak" id="kte-say">🔊 Leggi</button>
          </div>`;
          wire();
          const q = ch.q;
          setTimeout(() => say(q.question), 250);
          if ($('kte-say')) $('kte-say').onclick = () => say(q.question);
          wireQuiz(q, first => {
            if (first) { TE.ok++; TE.stars += 2; }
            window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: first, subject: L.subject, done: false, score: 0, total: 0, lessonId: L.id, question: q, kids: true } }));
          }, () => {
            TE.ci++;
            if (TE.ci >= TE.checks.length) TE.phase = 'done';
            renderTeach();
          }, TE);
          return;
        }

        const canMic = hasSpeechRec();
        if (TE.checkDraft == null) TE.checkDraft = '';
        TE.listening = false;
        stopTeachMic();
        // Padding basso così la barra «Pausa / velocità / Ferma» non copre i tasti
        main.innerHTML = `<div class="k-wrap k-teach-check" data-read>${back('teach')}
          <div class="k-card k-buddy-card">
            <div class="k-buddy has-card" style="width:72px;height:72px;">${buddyFace()}</div>
            <div class="k-bubble" style="flex:1;">${esc(ch.q)}</div>
          </div>
          <p class="k-sub" style="font-weight:700;">Controllo ${TE.ci + 1}/${TE.checks.length}</p>
          <p class="k-sub">${canMic ? 'Rispondi a voce o per iscritto: valuto io il confronto con la traccia.' : 'Scrivi la risposta: valuto io il confronto con la traccia.'}</p>
          <textarea id="kte-check" class="k-teach-ta" rows="3" maxlength="1200" placeholder="${canMic ? 'Microfono o tastiera…' : 'Scrivi qui la risposta…'}">${esc(TE.checkDraft || '')}</textarea>
          <p class="k-sub" id="kte-mic-msg" role="status" style="min-height:1.2em;"></p>
          <div class="k-row" style="width:100%;gap:10px;">
            ${canMic ? '<button type="button" class="k-btn warm" id="kte-mic" style="flex:1;min-height:52px;" aria-pressed="false">🎤 A voce</button>' : ''}
            <button type="button" class="k-btn good" id="kte-reveal" style="flex:1;min-height:52px;">Valuta la risposta</button>
          </div>
          <div id="kte-result" style="display:none;" class="k-card" role="status"></div>
          <div id="kte-okbox" style="display:none;" class="k-card"><b>Traccia</b><p class="k-sub" style="margin:6px 0 0;">${esc(ch.ok)}</p></div>
          <div class="k-row" id="kte-grade" style="display:none;width:100%;gap:10px;">
            <button class="k-btn warm" data-tg="0" style="flex:1;min-height:52px;">Non d’accordo</button>
            <button class="k-btn good" data-tg="1" style="flex:1;min-height:52px;">Va bene così</button>
          </div>
          <button class="k-btn" id="kte-next" style="display:none;min-height:54px;">Continua</button>
          <button class="k-speak" id="kte-say">🔊 Rileggi la domanda</button>
        </div>`;
        wire();
        setTimeout(() => say(ch.q), 250);
        $('kte-say').onclick = () => say(ch.q);
        const ta = $('kte-check');
        if (ta) ta.addEventListener('input', () => { TE.checkDraft = ta.value; });
        const micMsg = $('kte-mic-msg');
        const setMicMsg = (m) => { if (micMsg) micMsg.textContent = m || ''; };
        const micBtn = $('kte-mic');
        if (micBtn) micBtn.onclick = () => {
          sfx.tap();
          if (TE.listening) {
            stopTeachMic();
            micBtn.textContent = '🎤 A voce';
            micBtn.setAttribute('aria-pressed', 'false');
            micBtn.classList.remove('on');
            setMicMsg('');
            return;
          }
          setMicMsg('Ti ascolto…');
          micBtn.textContent = '⏹ Sto ascoltando…';
          micBtn.setAttribute('aria-pressed', 'true');
          micBtn.classList.add('on');
          startTeachMic((text) => {
            TE.checkDraft = text;
            if (ta) ta.value = text;
          }, (err) => {
            setMicMsg(err);
            micBtn.textContent = '🎤 A voce';
            micBtn.setAttribute('aria-pressed', 'false');
            micBtn.classList.remove('on');
          }, TE.checkDraft || (ta && ta.value) || '');
        };
        const finishCheck = (ok) => {
          stopTeachMic();
          TE.checkDraft = '';
          if (ok) { TE.ok++; TE.stars += 2; sfx.good(); }
          else sfx.retry();
          TE.ci++;
          if (TE.ci >= TE.checks.length) TE.phase = 'done';
          renderTeach();
        };
        $('kte-reveal').onclick = () => {
          if (ta) TE.checkDraft = ta.value;
          stopTeachMic();
          const ans = String(TE.checkDraft || '').trim();
          if (ans.length < 4) {
            setMicMsg('Scrivi o dettava almeno una risposta breve prima di valutare.');
            toast('Rispondi prima');
            sfx.retry();
            if (ta) ta.focus();
            return;
          }
          const scored = scoreTeachAnswer(ans, ch.ok);
          const res = $('kte-result');
          if (res) {
            res.style.display = '';
            res.innerHTML = scored.ok
              ? `<b style="color:#0a7d59;">✓ ${esc(scored.note)}</b><p class="k-sub" style="margin:6px 0 0;">Stelle per questo controllo: +2</p>`
              : `<b style="color:#c26a00;">✗ ${esc(scored.note)}</b><p class="k-sub" style="margin:6px 0 0;">Puoi riprovare mentalmente con la traccia qui sotto.</p>`;
          }
          $('kte-okbox').style.display = '';
          $('kte-reveal').style.display = 'none';
          if (micBtn) micBtn.style.display = 'none';
          if (ta) ta.disabled = true;
          // Se la valutazione automatica è chiara, un solo «Continua»; altrimenti si può correggere a mano
          if (scored.ok || scored.matched === 0) {
            const nx = $('kte-next');
            if (nx) {
              nx.style.display = '';
              nx.textContent = scored.ok ? 'Continua ✓' : 'Continua';
              nx.onclick = () => finishCheck(scored.ok);
            }
            $('kte-grade').style.display = 'none';
          } else {
            $('kte-grade').style.display = '';
            const nx = $('kte-next');
            if (nx) nx.style.display = 'none';
          }
          if (ch.ok) say((scored.ok ? 'Bene. ' : '') + 'Traccia: ' + plain(ch.ok));
          else sfx.tap();
        };
        main.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => finishCheck(+b.dataset.tg === 1));
      }

      // ---------------------------------------------------------------
      // Prova autentica (mini-verifica “da scuola” dalla lezione)
      // ---------------------------------------------------------------
      function buildProva(L) {
        const items = [];
        const terms = (L.keyTerms || []).filter(k => k && k.term && String(k.definition || '').trim().length > 3);
        terms.slice(0, 3).forEach(k => {
          items.push({
            t: 'open',
            prompt: 'Spiega con parole tue: che cos’è «' + k.term + '»?',
            hint: k.definition,
            topic: L.topic,
            subject: L.subject
          });
        });
        (L.sections || []).slice(0, 2).forEach(s => {
          if (!s || !s.title || !s.content) return;
          items.push({
            t: 'open',
            prompt: 'In due o tre frasi: qual è l’idea principale di «' + s.title + '»?',
            hint: String(s.content).slice(0, 220),
            topic: L.topic,
            subject: L.subject
          });
        });
        (L.quiz || []).slice(0, 2).forEach(q => {
          items.push({ t: 'quiz', q, L });
        });
        // Mescola leggero ma tieni almeno 3 domande se possibile
        const mixed = items.sort(() => Math.random() - 0.5).slice(0, 5);
        if (!mixed.length && L.intro) {
          mixed.push({
            t: 'open',
            prompt: 'Racconta con parole tue di cosa parla «' + (L.topic || 'questa lezione') + '».',
            hint: String(L.intro).slice(0, 220),
            topic: L.topic,
            subject: L.subject
          });
        }
        return mixed;
      }
      let PR = null;
      SCREENS.prova = (L) => {
        if (!L) return go('lessons');
        const items = buildProva(L);
        if (!items.length) {
          main.innerHTML = `<div class="k-wrap" data-read>${back('lessons')}
            <h2 class="k-title">Prova non pronta</h2>
            <p class="k-sub">Questa lezione non ha ancora abbastanza materiale. Studiala un po’ e riprova.</p>
            <button class="k-btn" data-go="player">Studia la lezione</button></div>`;
          wire();
          main.querySelector('[data-go="player"]').onclick = () => { sfx.tap(); go('player', L); };
          return;
        }
        PR = { L, items, i: 0, stars: 0, ok: 0, answers: [] };
        renderProva();
      };
      function renderProva() {
        if (!PR) return go('home');
        const L = PR.L;
        const it = PR.items[PR.i];
        if (!it) {
          const tot = PR.items.length;
          const score = tot ? Math.round((PR.ok / tot) * 100) : 0;
          const verdict = score >= 80 ? 'Ottimo lavoro: prova superata in scioltezza.' :
            score >= 50 ? 'Buona prova: ripassa i punti deboli e riprova.' :
              'Hai fatto il primo passo. Rivedi la lezione e ritenta la prova.';
          main.innerHTML = `<div class="k-wrap" style="text-align:center;align-items:center;" data-read>
            <div class="k-buddy happy has-card" style="width:120px;height:120px;">${buddyFace()}</div>
            <h2 class="k-title">Prova completata</h2>
            <p class="k-sub" style="font-size:1.15em;"><b>${score}%</b> · ${PR.ok} su ${tot} ben fatte · ${PR.stars} ⭐</p>
            <p class="k-sub">${esc(verdict)}</p>
            <div class="k-row" style="width:100%;">
              <button class="k-btn ghost" data-go="home">🏠 Casa</button>
              <button class="k-btn" id="kp-retry-prova">↺ Ritenta</button>
            </div>
            <button class="k-btn ghost" id="kp-prova-study">Studia ancora a pezzetti</button>
          </div>`;
          wire();
          sfx.done(); confetti(100);
          addStars(Math.max(2, Math.min(6, PR.ok + 1)), $('k-stars'));
          say('Prova completata. ' + verdict);
          $('kp-retry-prova').onclick = () => { sfx.tap(); go('prova', L); };
          $('kp-prova-study').onclick = () => { sfx.tap(); P = null; go('player', L); };
          return;
        }
        const head = `<div style="display:flex;justify-content:space-between;align-items:center;">${back('lessons', 'Esci')}
          <span class="k-sub" style="font-weight:700;">📝 Prova ${PR.i + 1}/${PR.items.length}</span></div>
          <div class="k-path">${PR.items.map((_, j) => `<span class="k-dot ${j < PR.i ? 'done' : j === PR.i ? 'now' : ''}"></span>`).join('')}</div>
          <p class="k-sub" style="font-weight:700;">${subjIco(L.subject)} ${escPlain(L.topic)}</p>`;

        if (it.t === 'quiz') {
          main.innerHTML = `<div class="k-wrap" data-read>${head}${quizHtml(it.q)}
            <button class="k-speak" id="kpv-say">🔊 Leggi la domanda</button></div>`;
          wire();
          const q = it.q;
          const readQ = () => say(q.question + '. ' + (window.AlgorMix ? window.AlgorMix.order(q).map((j, pos) => `Risposta ${pos + 1}: ${q.options[j]}`).join('. ') : ''));
          setTimeout(readQ, 280);
          if ($('kpv-say')) $('kpv-say').onclick = readQ;
          wireQuiz(q, first => {
            PR.answers.push({ ok: first, type: 'quiz' });
            if (first) { PR.ok++; PR.stars += 2; }
            window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: first, subject: L.subject, done: false, score: 0, total: 0, lessonId: L.id, question: q, kids: true } }));
          }, () => { PR.i++; renderProva(); }, PR);
          return;
        }

        // Domanda aperta: pensa → svela traccia → autovalutazione onesta
        main.innerHTML = `<div class="k-wrap" data-read>${head}
          <div class="k-card k-learn" style="min-height:36vh;">
            <div class="l-tag">📝 Domanda aperta</div>
            <div class="k-q-text" style="font-size:1.3em;line-height:1.4;" id="kpv-q">${esc(it.prompt)}</div>
            <p class="k-sub" id="kpv-help">Rispondi ad alta voce o nella mente. Poi scopri la traccia.</p>
            <div id="kpv-hint" style="display:none;margin-top:12px;padding:12px;border-radius:14px;background:var(--k-accent-soft,rgba(108,92,231,.12));">
              <b style="font-size:.9em;">Traccia (non copiare a memoria)</b>
              <p class="k-sub" style="margin:6px 0 0;font-size:1em;">${esc(it.hint)}</p>
            </div>
          </div>
          <button class="k-btn good" id="kpv-reveal" style="min-height:54px;">Ho risposto — mostra la traccia</button>
          <div class="k-row" id="kpv-grade" style="display:none;flex-wrap:wrap;">
            <button class="k-btn warm" data-pg="0" style="min-height:52px;flex:1;">🤔 Ancora no</button>
            <button class="k-btn" data-pg="1" style="min-height:52px;flex:1;">🙂 Quasi</button>
            <button class="k-btn good" data-pg="2" style="min-height:52px;flex:1;">✅ Sì, chiara</button>
          </div>
          <button class="k-speak" id="kpv-say">🔊 Leggi la domanda</button>
        </div>`;
        wire();
        setTimeout(() => say(it.prompt), 280);
        $('kpv-say').onclick = () => say(it.prompt);
        $('kpv-reveal').onclick = () => {
          $('kpv-hint').style.display = '';
          $('kpv-help').textContent = 'Confronta la tua risposta con la traccia. Quanto era chiara?';
          $('kpv-reveal').style.display = 'none';
          $('kpv-grade').style.display = '';
          if (it.hint) say('Traccia: ' + it.hint);
          sfx.tap();
        };
        main.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => {
          const g = +b.dataset.pg;
          PR.answers.push({ ok: g >= 1, grade: g, type: 'open' });
          if (g >= 2) { PR.ok++; PR.stars += 2; sfx.good(); addStars(2, b); }
          else if (g === 1) { PR.ok += 0.5; PR.stars += 1; sfx.good(); addStars(1, b); }
          else { sfx.retry(); toast('Va bene: la rivediamo nella lezione'); }
          PR.i++;
          renderProva();
        });
      }

      // ---------------------------------------------------------------
      // Lettore a pezzetti
      // ---------------------------------------------------------------
      const splitSentences = t => String(t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?;])\s+(?=[A-ZÀ-Ý"«(0-9])/).map(s => s.trim()).filter(s => s.length > 2);
      function buildChunks(L) {
        // 42.9f: «Verifica» = solo le domande della lezione (prima si riapriva il testo da leggere)
        if (verifyOnly && (L.quiz || []).length) return [...L.quiz.map(q => ({ t: 'quiz', d: q })), { t: 'end' }];
        const S = K.settings;
        const size = K.settings._short === dayKey() ? 1 : S.chunkSize;
        const out = [];
        const quiz = (L.quiz || []).slice();
        const fun = [...(L.anecdotes || []).map(a => ({ ...a, k: 'Aneddoto' })), ...(L.curiosities || []).map(a => ({ ...a, k: 'Lo sapevi?' }))];
        const terms = (L.keyTerms || []).slice();
        // Pezzetti a misura di paragrafo (non frase per frase) e pause solo tra un capitolo e l'altro:
        // il racconto resta unito e il bambino non perde il filo.
        const maxChars = [0, 150, 260, 380][size] || 260;
        const secs = (L.sections || []).filter(x => x && x.content);
        const nSec = secs.length;
        const every = +S.breakEvery || 0; // 0 = domande alla fine di ogni capitolo
        if (L.intro || nSec > 1) out.push({ t: 'map', d: { intro: L.intro || '', titles: secs.map(x => x.title) } });
        let sinceMove = 0;
        secs.forEach((sec, si) => {
          const ss = splitSentences(sec.content);
          const parts = []; let cur = [];
          ss.forEach(x => { if (cur.length && (cur.join(' ') + ' ' + x).length > maxChars) { parts.push(cur); cur = []; } cur.push(x); });
          if (cur.length) parts.push(cur);
          if (parts.length > 1 && parts[parts.length - 1].join(' ').length < 70) { const last = parts.pop(); parts[parts.length - 1].push(...last); }
          parts.forEach((p, pi) => {
            out.push({ t: 'learn', si, title: sec.title, tag: (nSec > 1 ? `Capitolo ${si + 1} di ${nSec} · ` : '') + sec.title, ico: '📖', text: p.join(' ').replace(/(?<![.\d])\.\s+\.(?!\.)/g, '.'), part: parts.length > 1 ? `${pi + 1}/${parts.length}` : '' });
            sinceMove++;
            if (every && (pi + 1) % every === 0 && pi < parts.length - 1 && quiz.length) out.push({ t: 'quiz', d: quiz.shift() });
          });
          // Fine capitolo: parola magica, una domanda, una curiosità; movimento ogni 2 capitoli
          if (terms.length) out.push({ t: 'word', d: terms.shift() });
          const perSec = Math.min(2, Math.max(1, Math.ceil(quiz.length / (nSec - si + 1))));
          for (let k = 0; k < perSec && quiz.length; k++) out.push({ t: 'quiz', d: quiz.shift() });
          if (fun.length && si < nSec - 1) out.push({ t: 'fun', d: fun.shift() });
          if (si < nSec - 1 && (si % 2 === 1 || sinceMove >= 6)) { out.push({ t: 'move', d: pick(MOVES) }); sinceMove = 0; }
        });
        terms.slice(0, 2).forEach(d => out.push({ t: 'word', d }));
        fun.slice(0, 2).forEach(d => out.push({ t: 'fun', d }));
        quiz.forEach((q, i) => { out.push({ t: 'quiz', d: q }); if (i === 2 && quiz.length > 4) out.push({ t: 'move', d: pick(MOVES) }); });
        out.push({ t: 'end' });
        return out;
      }
      function highlight(text, L) {
        let h = esc(text);
        const terms = (L.keyTerms || []).map(k => k.term).filter(t => t && t.length > 2).sort((a, b) => b.length - a.length).slice(0, 25);
        terms.forEach(t => {
          const re = new RegExp('(^|[^\\wÀ-ÿ])(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\wÀ-ÿ])', 'gi');
          h = h.replace(re, (m, a, b) => `${a}<mark>${b}</mark>`);
        });
        h = h.replace(/(^|[^\w>#&])((?:\d{1,3}(?:\.\d{3})+|\d{2,4})(?:\s?(?:a\.C\.|d\.C\.))?)(?![\w<])/g, (m, a, b) => `${a}<mark>${b}</mark>`);
        return h;
      }
      // ---------------------------------------------------------------
      // Spiegamelo in 4 modi (dopo scansione fresca)
      // ---------------------------------------------------------------
      function buildStory(L) {
        const parts = [];
        const topic = (L.topic || 'questa lezione').trim();
        parts.push('Ti racconto «' + topic + '» come una storia breve.');
        if (L.intro) parts.push(String(L.intro).trim());
        (L.sections || []).slice(0, 3).forEach((s, i) => {
          const t = (s.title || '').trim();
          const c = (s.content || '').trim();
          if (t && c) parts.push((i === 0 ? 'Prima di tutto: ' : i === 1 ? 'Poi: ' : 'Infine: ') + t + '. ' + c);
          else if (c) parts.push(c);
        });
        if ((L.keyTerms || []).length) {
          const terms = L.keyTerms.slice(0, 3).map(k => k.term).filter(Boolean);
          if (terms.length) parts.push('Parole importanti da ricordare: ' + terms.join(', ') + '.');
        }
        parts.push('Fine della storia. Quando vuoi, possiamo studiarla pezzo per pezzo.');
        return parts.join(' ').replace(/\s+/g, ' ').trim();
      }
      SCREENS.choose4 = (L) => {
        if (!L) return go('home');
        try { rememberStudy(L); } catch (_e) {}
        const topic = esc(L.topic || 'la lezione');
        let ico = '📘';
        try { ico = (window.AlgorScanner && window.AlgorScanner.SUBJECTS[L.subject] || {}).icon || '📘'; } catch (_e) {}
        let h = `<div class="k-wrap" data-read>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">${back('lessons', 'Lezioni')}</div>
          <div class="k-card k-buddy-card" style="margin-top:4px;">
            <div class="k-buddy has-card" style="background:radial-gradient(circle at 50% 60%,#fff 0%,${K.color}33 70%)">${buddyFaceHtml()}</div>
            <div style="flex:1;min-width:0;">
              <div class="k-bubble" id="k-c4-bubble">Ho preparato «${topic}». Come vuoi che te la spieghi? Puoi cambiare idea quando vuoi.</div>
            </div>
          </div>
          <h2 class="k-title" style="font-size:1.25em;margin:4px 0 2px;">${ico} Spiegamelo a modo tuo</h2>
          <p class="k-sub" style="margin:0 0 6px;">Scegli un modo. Se non ti piace, torna qui e proovane un altro.</p>
          <div class="k-tiles" style="grid-template-columns:1fr 1fr;">
            <button class="k-tile" data-c4="listen"><span class="t-ico">🗣️</span><b>Ascoltami</b><small>Te la leggo pezzo per pezzo</small></button>
            <button class="k-tile" data-c4="map"><span class="t-ico">🗺️</span><b>La mappa</b><small>Vedi il percorso in sintesi</small></button>
            <button class="k-tile" data-c4="story"><span class="t-ico">🎬</span><b>La storia</b><small>Un racconto corto da ascoltare</small></button>
            <button class="k-tile" data-c4="hand"><span class="t-ico">✋</span><b>A mano</b><small>Scrivi o disegna, ti valuto</small></button>
            <button class="k-tile" data-c4="ar" style="grid-column:1/-1"><span class="t-ico">📷</span><b>Concetti sul libro (AR)</b><small>Inquadra la pagina e tocca i concetti che galleggiano</small></button>
          </div>
          <button class="k-btn ghost" id="k-c4-path" style="align-self:center;margin-top:6px;">Vai al percorso normale →</button>
        </div>`;
        main.innerHTML = h;
        wire();
        say('Ho preparato «' + (L.topic || 'la lezione') + '». Come vuoi che te la spieghi?');
        main.querySelectorAll('[data-c4]').forEach(b => {
          b.onclick = () => {
            sfx.tap();
            const m = b.dataset.c4;
            if (m === 'listen') {
              const prev = K.settings.autoRead;
              K.settings.autoRead = true;
              verifyOnly = false; P = null;
              go('player', L);
              // ripristina la preferenza dopo un attimo (il pezzo corrente viene già letto)
              setTimeout(() => { K.settings.autoRead = prev; save(); }, 800);
              return;
            }
            if (m === 'map') {
              verifyOnly = false;
              const chunks = buildChunks(L);
              const mi = Math.max(0, chunks.findIndex(c => c.t === 'map'));
              P = { L, chunks, i: mi, start: Date.now(), stars: 0, ok: 0, tot: 0, combo: 0, best: 0, verify: false };
              go('player', L);
              return;
            }
            if (m === 'story') return go('story', L);
            if (m === 'hand') {
              openHand({ lessonId: L.id });
              return;
            }
            if (m === 'ar') {
              if (window.VSARConcepts) {
                window.VSARConcepts.open(L).then(() => {
                  // Dopo aver chiuso l'AR si resta liberi di scegliere un altro modo
                });
              } else toast('AR non disponibile in questa versione');
              return;
            }
          };
        });
        const pathBtn = $('k-c4-path');
        if (pathBtn) pathBtn.onclick = () => { sfx.tap(); verifyOnly = false; P = null; go('player', L); };
      };
      SCREENS.story = (L) => {
        if (!L) return go('home');
        const story = buildStory(L);
        const topic = esc(L.topic || 'la lezione');
        let h = `<div class="k-wrap" data-read>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <button class="k-back" id="k-st-back">← Indietro</button>
            <span class="k-sub" style="font-size:.85em;font-weight:700;">Storia</span>
          </div>
          <div class="k-card k-learn fun">
            <div class="l-tag" style="color:#d9480f;">🎬 La storia di oggi</div>
            <div class="k-q-text" style="font-size:1.2em;">${topic}</div>
            <div class="l-text" style="font-size:1.12em;line-height:1.55;" id="k-st-text">${esc(story)}</div>
            <div class="k-row" style="gap:8px;">
              <button class="k-speak" id="k-st-say">🔊 Leggi</button>
              <button class="k-speak" id="k-st-slow">🐢 Più piano</button>
            </div>
          </div>
          <div class="k-row">
            <button class="k-btn ghost" id="k-st-choose">Altri modi</button>
            <button class="k-btn good" id="k-st-study">Studia a pezzetti ⭐</button>
          </div>
        </div>`;
        main.innerHTML = h;
        $('k-st-back').onclick = () => { sfx.tap(); go('choose4', L); };
        $('k-st-say').onclick = () => say(story);
        $('k-st-slow').onclick = () => say(story, 0.75);
        $('k-st-choose').onclick = () => { sfx.tap(); go('choose4', L); };
        $('k-st-study').onclick = () => { sfx.good(); verifyOnly = false; P = null; go('player', L); };
        setTimeout(() => say(story), 350);
      };

      let P = null; // sessione del lettore
      SCREENS.player = (L) => {
        if (!L) return go('lessons');
        if (!P || P.L.id !== L.id || P.L.updatedAt !== L.updatedAt || !!P.verify !== verifyOnly) {
          const chunks = buildChunks(L);
          const isV = verifyOnly && (L.quiz || []).length > 0;
          const startAt = isV ? 0 : Math.min(K.progress[L.id] || 0, chunks.length - 1);
          P = { L, chunks, i: startAt, start: Date.now(), stars: 0, ok: 0, tot: 0, combo: 0, best: 0, verify: isV };
        }
        renderChunk();
      };
      function pathHtml() {
        const n = P.chunks.length;
        return `<div class="k-path">${P.chunks.map((c, j) => `<span class="k-dot ${c.t === 'quiz' ? 'quiz' : c.t === 'move' ? 'move' : ''} ${j < P.i ? 'done' : j === P.i ? 'now' : ''}" title="${j + 1}/${n}"></span>`).join('')}</div>`;
      }
      function restartLesson() {
        // si ricomincia dal primo pezzetto; le stelle del «bravo, hai finito» e il conteggio lezioni si prendono solo la prima volta
        P.i = 0; P.stars = 0; P.ok = 0; P.tot = 0; P.combo = 0; P.best = 0; P.seen = {}; P.again = (P.again || 0) + 1; P.finished = false; P.start = Date.now();
        if (!P.verify) { K.progress[P.L.id] = 0; save(); } sfx.tap(); renderChunk();
      }
      function renderChunk() {
        const c = P.chunks[P.i], L = P.L;
        hush();
        if (c.t !== 'end' && !P.verify) { K.progress[L.id] = P.i; save(); }
        const head = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">${back('lessons', 'Basta per oggi')}<span class="k-sub" style="font-size:.85em;font-weight:700;">${P.i + 1} / ${P.chunks.length}</span></div>${pathHtml()}
          <div class="k-row" style="gap:8px;justify-content:flex-start;flex-wrap:wrap;margin:-2px 0 2px;">
            <button class="k-speak" id="kp-modes">✨ Altri modi</button>
            ${P.i > 0 && ['quiz', 'move', 'end'].includes(c.t) ? '<button class="k-speak" id="kp-hprev">← Indietro</button>' : ''}
            ${c.t === 'end' ? '' : '<button class="k-speak" id="kp-restart">↺ Da capo</button>'}
          </div>`;   // 41.35: via il pulsante «Voce»: la voce parte solo se tocchi «Leggi»
        let h = `<div class="k-wrap">${head}`;
        if (c.t === 'learn') {
          h += `<div class="k-card k-learn"><div class="l-tag">${c.ico} ${esc(c.tag)}${c.part ? `<span style="margin-left:auto;opacity:.7;font-size:.9em;">${c.part}</span>` : ''}</div><div class="l-text">${highlight(c.text, L)}</div>
            <div class="k-row" style="gap:8px;"><button class="k-speak" id="kp-say">🔊 Leggi</button><button class="k-speak" id="kp-slow">🐢 Più piano</button></div></div>
            <div class="k-row"><button class="k-btn ghost" id="kp-prev" ${P.i === 0 ? 'disabled' : ''}>← Indietro</button><button class="k-btn good" id="kp-next">Ho capito ⭐</button></div>`;
        } else if (c.t === 'map') {
          h += `<div class="k-card k-learn"><div class="l-tag">🗺️ La strada di oggi</div>
            <div class="k-q-text" style="font-size:1.3em;">${esc(L.topic)}</div>
            ${c.d.intro ? `<div class="l-text">${highlight(c.d.intro, L)}</div>` : ''}
            ${c.d.titles.length > 1 ? `<ol class="k-roadmap">${c.d.titles.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
            <div class="k-row" style="gap:8px;"><button class="k-speak" id="kp-say">🔊 Leggi</button></div></div>
            <div class="k-row"><button class="k-btn ghost" id="kp-prev" ${P.i === 0 ? 'disabled' : ''}>← Indietro</button><button class="k-btn good" id="kp-next">Partiamo ⭐</button></div>`;
        } else if (c.t === 'fun') {
          h += `<div class="k-card k-learn fun"><div class="l-tag" style="color:#d9480f;">${c.d.k === 'Aneddoto' ? '📜' : '✨'} ${esc(c.d.k)}</div>
            <div class="k-q-text" style="font-size:1.25em;">${esc(c.d.title)}</div><div class="l-text" style="font-size:1.2em;">${esc(c.d.text)}</div>
            <div class="k-row" style="gap:8px;"><button class="k-speak" id="kp-say">🔊 Leggi</button></div></div>
            <div class="k-row"><button class="k-btn ghost" id="kp-prev">← Indietro</button><button class="k-btn warm" id="kp-next">Wow, avanti ⭐</button></div>`;
        } else if (c.t === 'word') {
          h += `<div class="k-card k-learn word"><div class="l-tag" style="justify-content:center;color:#087f5b;">🪄 Parola magica</div>
            <div class="w-term">${esc(c.d.term)}</div><div class="l-text" style="font-size:1.2em;">${esc(c.d.definition)}</div>
            <div class="k-row" style="gap:8px;justify-content:center;"><button class="k-speak" id="kp-say">🔊 Leggi</button></div></div>
            <div class="k-row"><button class="k-btn ghost" id="kp-prev">← Indietro</button><button class="k-btn good" id="kp-next">Me la ricordo ⭐</button></div>`;
        } else if (c.t === 'quiz') {
          h += quizHtml(c.d);
        } else if (c.t === 'move') {
          h += moveHtml(c.d, 45);
        } else {
          const min = Math.max(1, Math.round((Date.now() - P.start) / 60000));
          h += `<div class="k-card" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
            <div class="k-buddy happy has-card" style="width:140px;height:140px;">${buddyFace()}</div>
            <h2 class="k-title">${P.verify ? 'Verifica completata' : 'Lezione completata'}</h2>
            <p class="k-sub" style="font-size:1.1em;">Hai guadagnato <b>${P.stars} stelle</b>${P.tot ? ` e risposto bene a ${P.ok} domande su ${P.tot}` : ''}. ${P.best >= 3 ? `La tua serie migliore: ${P.best} di fila.` : ''}</p>
            <p class="k-sub">${esc(pick(PRAISE))}</p></div>
            <div class="k-row"><button class="k-btn ghost" data-go="home">🏠 Casa</button><button class="k-btn" data-go="review">🃏 Ripasso</button><button class="k-btn warm" data-go="missions">🎁 Premi</button></div>
            <button class="k-btn good" id="kp-modes-end" style="align-self:stretch;">✨ Cambia modo di spiegazione</button>
            <div class="k-end-more">
              <button type="button" class="k-speak" id="kp-more-toggle" aria-expanded="false">Altre azioni ▾</button>
              <div class="k-end-more-panel" id="kp-more-panel" hidden>
                <button class="k-btn ghost" id="kp-again">${P.verify ? '↺ Rifai la verifica' : '↺ Rifai da capo'}</button>
                <button class="k-btn ghost" id="kp-prova">📝 Prova autentica</button>
                <button class="k-btn ghost" id="kp-teach">🎓 Insegna al buddy</button>
                <button class="k-btn ghost" id="kp-ar">📷 Concetti sul libro (AR)</button>
                <button class="k-btn ghost" id="kp-hand">✋ A mano</button>
                <button class="k-btn ghost" id="kp-summary">✍️ Riassunto</button>
              </div>
            </div>`;
          if (!P.finished) {
            P.finished = true; if (!P.verify) { delete K.progress[L.id]; if (!P.again) K.lessonsDone++; } save();
            if (!P.verify) {
              try { window.VSCore && window.VSCore.markStudied(L.id); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}   // 41.17: finita la lezione passo-passo, il percorso passa a «Fissa»
              try { rememberStudy(L, { done: true }); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
            }
            try { window.AlgorHub.addMinutes(min); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
            if (P.tot) window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: false, subject: L.subject, done: true, score: P.ok, total: P.tot, lessonId: L.id, question: -1, kids: true, summary: true } }));
            let praise = buddyPraise(L, { ok: P.ok, tot: P.tot });
            let questMsg = null;
            if (!P.verify && !P.again) {
              try { questMsg = advanceQuest(L); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
            }
            setTimeout(() => {
              sfx.done(); confetti(130);
              if (!P.again) addStars(3, $('k-stars'));
              if (questMsg) {
                say(praise + ' ' + questMsg);
                toast(questMsg);
              } else {
                say(praise);
              }
            }, 200);
          }
        }
        main.innerHTML = h + '</div>';
        main.scrollTop = 0;
        wire();
        // 41.17: le immagini dell'argomento anche nel lettore dei Bambini (filtro «rigido» già attivo ai Bambini)
        try { const AI = window.AlgorImages; if (AI && AI.decorateAt) { const anc = c.t === 'learn' ? main.querySelector('.k-learn .l-tag') : c.t === 'map' ? main.querySelector('.k-learn .k-q-text') : null; if (anc) AI.decorateAt(anc, L, c.t === 'learn' ? c.title : L.topic, c.t === 'learn' ? c.text : (c.d.intro || ''), c.t === 'learn' ? c.si : 0); } } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        const nx = $('kp-next'), pv = $('kp-prev');
        // 41.19: tornare indietro in ogni pagina e ricominciare la lezione da capo (con un secondo tocco di conferma)
        const openModes = () => {
          if (!L) return;
          hush();
          sfx.tap();
          // Esci dal pezzetto e torna alla scelta modi (il percorso si può riprendere dopo)
          try { P = null; } catch (_e) {}
          go('choose4', L);
        };
        const modesBtn = $('kp-modes'); if (modesBtn) modesBtn.onclick = openModes;
        const modesEnd = $('kp-modes-end'); if (modesEnd) modesEnd.onclick = openModes;
        const moreT = $('kp-more-toggle'), moreP = $('kp-more-panel');
        if (moreT && moreP) moreT.onclick = () => {
          const open = moreP.hasAttribute('hidden');
          if (open) moreP.removeAttribute('hidden'); else moreP.setAttribute('hidden', '');
          moreT.setAttribute('aria-expanded', open ? 'true' : 'false');
          moreT.textContent = open ? 'Altre azioni ▴' : 'Altre azioni ▾';
          sfx.tap();
        };
        const hp = $('kp-hprev'); if (hp) hp.onclick = () => { if (!P) return go('lessons'); if (P.i > 0) { P.i--; sfx.tap(); renderChunk(); } };
        const rs = $('kp-restart'); if (rs) rs.onclick = () => {
          if (P.i === 0) return toast('Sei già all\'inizio');
          if (!rs.dataset.sure) { rs.dataset.sure = '1'; rs.textContent = 'Sicuro? Tocca ancora'; setTimeout(() => { if (rs.isConnected) { delete rs.dataset.sure; rs.textContent = '↺ Da capo'; } }, 3500); return; }
          restartLesson();
        };
        const vb = $('kp-voice'); if (vb) vb.onclick = () => { K.settings.lessonVoice = !K.settings.lessonVoice; save(); sfx.tap(); if (!K.settings.lessonVoice) hush(); renderChunk(); };
        const ag = $('kp-again'); if (ag) ag.onclick = () => restartLesson();
        if (pv) pv.onclick = () => { if (!P) return go('lessons'); if (P.i > 0) { P.i--; sfx.tap(); renderChunk(); } };
        if (nx) nx.onclick = () => { if (!P) return go('lessons'); if (!P.seen) P.seen = {}; if (!P.seen[P.i]) { P.seen[P.i] = 1; P.stars++; if (!P.again) addStars(1, nx); } sfx.good(); P.i++; renderChunk(); };
        const txt = c.t === 'map' ? L.topic + '. ' + c.d.intro + (c.d.titles.length > 1 ? ' Oggi vediamo: ' + c.d.titles.join(', ') + '.' : '') : c.t === 'learn' ? c.text : c.t === 'fun' ? c.d.title + '. ' + c.d.text : c.t === 'word' ? c.d.term + '. ' + c.d.definition : '';
        if ($('kp-say')) $('kp-say').onclick = () => say(txt);
        if ($('kp-slow')) $('kp-slow').onclick = () => say(txt, 0.75);
        if (c.t === 'quiz') wireQuiz(c.d, (first) => {
          P.tot++; if (first) P.ok++;
          window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: first, subject: L.subject, done: false, score: P.ok, total: P.tot, lessonId: L.id, question: c.d, qIndex: P.i, kids: true } }));
        }, () => { P.i++; renderChunk(); }, P);
        if (c.t === 'move') wireMove(() => { P.i++; renderChunk(); });
        if ($('kp-summary')) $('kp-summary').onclick = () => window.AlgorSummary && window.AlgorSummary.open(L);
        if ($('kp-hand')) $('kp-hand').onclick = () => openHand({ lessonId: L.id });
        if ($('kp-ar')) $('kp-ar').onclick = () => {
          sfx.tap();
          if (window.VSARConcepts) window.VSARConcepts.open(L);
          else toast('AR non disponibile in questa versione');
        };
        if ($('kp-prova')) $('kp-prova').onclick = () => { sfx.tap(); go('prova', L); };
        if ($('kp-teach')) $('kp-teach').onclick = () => { sfx.tap(); go('teach', L); };
        if (K.settings.autoRead && txt) setTimeout(() => say(txt), 300);   // 41.35: la voce NON parte più da sola (solo se attivi «Lettura automatica» nelle impostazioni): si usa il pulsante «Leggi»
      }

      // ---------------------------------------------------------------
      // Quiz per bambini: niente fretta, riprova sempre
      // ---------------------------------------------------------------
      function quizOrder(q, reshuffle) {
        try {
          if (window.AlgorMix && typeof window.AlgorMix.order === 'function') return window.AlgorMix.order(q, reshuffle);
        } catch (_e) {}
        return (q.options || []).map((_, i) => i);
      }
      function quizHtml(q) {
        return `<div class="k-card" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><div class="l-tag" style="font-size:.8em;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--k-accent);">❓ Domanda${q.type ? ' · ' + esc(q.type) : ''}</div><span id="kq-combo"></span></div>
          <div class="k-q-text">${esc(q.question)}</div>
          <div class="k-opts">${quizOrder(q, true).map((j, pos) => `<button class="k-opt" data-o="${j}"><span class="o-shape" style="background:${OPT_STYLE[pos % 4].c}">${OPT_STYLE[pos % 4].s}</span><span>${esc(q.options[j])}</span></button>`).join('')}</div>
          <div class="k-feedback" id="kq-fb"></div>
          <div class="k-row" style="gap:8px;"><button class="k-speak" id="kq-say">🔊 Leggi la domanda</button></div>
        </div><button class="k-btn good" id="kq-next" style="display:none;">Avanti →</button>`;
      }
      function wireQuiz(q, onAnswer, onNext, ctx) {
        let tries = 0, solved = false;
        $('kq-say').onclick = () => say(q.question + '. ' + quizOrder(q).map((j, pos) => `Risposta ${pos + 1}: ${q.options[j]}`).join('. '));
        const comboEl = $('kq-combo');
        const showCombo = () => { comboEl.innerHTML = ctx.combo >= 2 ? `<span class="k-combo">🔥 ${ctx.combo} di fila</span>` : ''; };
        showCombo();
        main.querySelectorAll('.k-opt').forEach(b => b.onclick = () => {
          if (solved) return;
          const j = +b.dataset.o, fb = $('kq-fb');
          tries++;
          if (j === q.answer) {
            solved = true;
            b.classList.add('right');
            main.querySelectorAll('.k-opt').forEach(x => x.disabled = true);
            const first = tries === 1;
            const st = first ? 2 : 1;
            ctx.combo = first ? ctx.combo + 1 : 0; ctx.best = Math.max(ctx.best || 0, ctx.combo);
            ctx.stars = (ctx.stars || 0) + st + (first && ctx.combo > 0 && ctx.combo % 3 === 0 ? 2 : 0);
            day().quizTot++; if (first) day().quizOk++;
            const p = pick(PRAISE);
            fb.className = 'k-feedback show good';
            fb.innerHTML = `✅ ${esc(p)}${q.explanation ? `<div style="font-weight:500;margin-top:6px;font-size:.92em;">${esc(q.explanation)}</div>` : ''}`;
            sfx.good(); addStars(st, b);
            if (first && ctx.combo > 0 && ctx.combo % 3 === 0) { setTimeout(() => { addStars(2, comboEl); toast(`Serie da ${ctx.combo}: +2 stelle bonus`); }, 500); confetti(60); }
            else if (!K.settings.reduceMotion) confetti(18);
            showCombo();
            onAnswer(first);
            const n = $('kq-next'); n.style.display = ''; n.onclick = () => { sfx.tap(); onNext(); };
            say(p);
          } else {
            b.classList.add('try'); b.disabled = true;
            fb.className = 'k-feedback show retry';
            fb.textContent = '🤔 ' + pick(RETRY);
            sfx.retry();
            if (tries === 1) { ctx.combo = 0; showCombo(); }
          }
        });
      }

      // ---------------------------------------------------------------
      // Studio in movimento (ripasso audio mentre cammini)
      // ---------------------------------------------------------------
      let walkSense = { on: false, steps: 0, lastOffer: 0, score: 0, samples: [] };
      function walkMagnitude(e) {
        const a = e.accelerationIncludingGravity || e.acceleration;
        if (!a || a.x == null) return 0;
        return Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      }
      function onDeviceMotion(e) {
        if (!K.enabled || K.settings.reduceMotion) return;
        const m = walkMagnitude(e);
        if (!m) return;
        const s = walkSense.samples;
        s.push(m);
        if (s.length > 24) s.shift();
        if (s.length < 12) return;
        // Varianza alta ≈ camminata / movimento ritmico
        const avg = s.reduce((a, b) => a + b, 0) / s.length;
        const varr = s.reduce((a, b) => a + (b - avg) ** 2, 0) / s.length;
        walkSense.score = varr;
        const walking = varr > 2.8 && avg > 8.5;
        if (walking) walkSense.steps++;
        else walkSense.steps = Math.max(0, walkSense.steps - 1);
        // Offri al massimo ogni 10 minuti, solo in Home
        if (walkSense.steps >= 8 && cur === 'home' && Date.now() - walkSense.lastOffer > 600000) {
          walkSense.lastOffer = Date.now();
          walkSense.steps = 0;
          offerWalkStudy();
        }
      }
      function startWalkSense() {
        if (walkSense.on || !window.DeviceMotionEvent) return;
        const boot = () => {
          window.addEventListener('devicemotion', onDeviceMotion, { passive: true });
          walkSense.on = true;
        };
        try {
          if (typeof DeviceMotionEvent.requestPermission === 'function') {
            // iOS: permesso solo su gesto utente — si richiede al primo tocco «Studio in movimento»
            return;
          }
          boot();
        } catch (_e) { window.VSLog && VSLog.warn('kids', _e); }
      }
      function requestWalkPermissionThen(fn) {
        const goFn = () => { startWalkSenseForced(); fn && fn(); };
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          DeviceMotionEvent.requestPermission().then(s => { if (s === 'granted') goFn(); else fn && fn(); }).catch(() => fn && fn());
        } else goFn();
      }
      function startWalkSenseForced() {
        if (walkSense.on) return;
        try {
          window.addEventListener('devicemotion', onDeviceMotion, { passive: true });
          walkSense.on = true;
        } catch (_e) { window.VSLog && VSLog.warn('kids', _e); }
      }
      function offerWalkStudy() {
        // Banner non bloccante in Home
        if (cur !== 'home') return;
        const existing = main.querySelector('.k-walk-offer');
        if (existing) return;
        const ban = document.createElement('div');
        ban.className = 'k-card k-walk-offer';
        ban.innerHTML = `<p class="k-sub" style="margin:0 0 8px;font-weight:700;">🚶 Sembra che tu stia camminando</p>
          <p class="k-sub" style="margin:0 0 10px;">Vuoi un ripasso solo con la voce, senza leggere?</p>
          <div class="k-row"><button type="button" class="k-btn good" id="k-walk-yes">Sì, ripasso in movimento</button>
          <button type="button" class="k-btn ghost" id="k-walk-no">No grazie</button></div>`;
        const wrap = main.querySelector('.k-wrap');
        if (wrap) wrap.insertBefore(ban, wrap.firstChild);
        else main.insertBefore(ban, main.firstChild);
        const yes = $('k-walk-yes'), no = $('k-walk-no');
        if (yes) yes.onclick = () => { sfx.tap(); go('walk'); };
        if (no) no.onclick = () => { ban.remove(); sfx.tap(); };
        say('Sembra che tu stia camminando. Vuoi un ripasso solo con la voce?');
      }
      function buildWalkItems() {
        let cards = [];
        try { cards = window.AlgorHub.dueCards().slice(0, 8); } catch (_e) { window.VSLog && VSLog.warn('kids', _e); }
        const qs = [];
        lessons().slice(0, 8).forEach(L => (L.quiz || []).slice(0, 2).forEach(q => qs.push({ t: 'quiz', q, L })));
        const terms = [];
        lessons().slice(0, 6).forEach(L => (L.keyTerms || []).slice(0, 2).forEach(k => {
          if (k && k.term && k.definition) terms.push({ t: 'term', term: k.term, def: k.definition, L });
        }));
        const items = [
          ...cards.map(c => ({ t: 'card', c })),
          ...qs,
          ...terms
        ].sort(() => Math.random() - 0.5).slice(0, 8);
        return items;
      }
      let W = null;
      SCREENS.walk = () => {
        requestWalkPermissionThen(() => {});
        const items = buildWalkItems();
        if (!items.length) {
          main.innerHTML = `<div class="k-wrap" data-read style="text-align:center;">${back()}
            <div style="font-size:64px;margin:12px 0;">🚶</div>
            <h2 class="k-title">Niente da ripassare in movimento</h2>
            <p class="k-sub">Prima fotografa un compito o studia una lezione: poi potrò farti domande a voce mentre cammini.</p>
            <button class="k-btn" data-act="scan">📸 Fotografa il compito</button></div>`;
          wire();
          const b = main.querySelector('[data-act]'); if (b) b.onclick = openScanner;
          return;
        }
        W = { items, i: 0, stars: 0, ok: 0 };
        renderWalk();
      };
      function renderWalk() {
        if (!W) return go('home');
        const it = W.items[W.i];
        if (!it) {
          main.innerHTML = `<div class="k-wrap" style="text-align:center;align-items:center;">
            <div class="k-buddy happy has-card" style="width:120px;height:120px;">${buddyFace()}</div>
            <h2 class="k-title">Ripasso in movimento finito</h2>
            <p class="k-sub" style="font-size:1.15em;">Hai raccolto <b>${W.stars} stelle</b> camminando e studiando.</p>
            <div class="k-row" style="width:100%;"><button class="k-btn ghost" data-go="home">🏠 Casa</button>
            <button class="k-btn" data-go="walk">Ancora</button></div></div>`;
          wire(); sfx.done(); addStars(2, $('k-stars'));
          say('Ripasso in movimento finito. ' + pick(PRAISE));
          return;
        }
        const head = `<div style="display:flex;justify-content:space-between;align-items:center;">${back('home', 'Basta')}
          <span class="k-sub" style="font-weight:700;">🚶 ${W.i + 1}/${W.items.length}</span></div>
          <div class="k-path">${W.items.map((_, j) => `<span class="k-dot ${j < W.i ? 'done' : j === W.i ? 'now' : ''}"></span>`).join('')}</div>`;
        if (it.t === 'card') {
          let P; try { P = window.AlgorHub.cardParts(it.c); } catch { P = { q: it.c.front, a: it.c.back, why: '' }; }
          main.innerHTML = `<div class="k-wrap">${head}
            <div class="k-card k-learn" style="text-align:center;min-height:40vh;display:flex;flex-direction:column;justify-content:center;gap:14px;">
              <div class="l-tag" style="justify-content:center;">🚶 Solo orecchie</div>
              <div class="k-q-text" style="font-size:1.45em;line-height:1.35;" id="kw-q">${esc(P.q)}</div>
              <p class="k-sub" id="kw-hint">Ascolta, pensa, poi tocca «Ho risposto»</p>
            </div>
            <button class="k-btn good" id="kw-reveal" style="min-height:56px;font-size:1.15em;">Ho risposto — mostra la risposta</button>
            <div class="k-row" id="kw-grade" style="display:none;">
              <button class="k-btn warm" data-wg="0" style="min-height:56px;flex:1;">🤔 Non ancora</button>
              <button class="k-btn good" data-wg="2" style="min-height:56px;flex:1;">😄 La sapevo</button>
            </div>
            <button class="k-speak" id="kw-say">🔊 Rileggi la domanda</button></div>`;
          wire();
          const ask = () => say(P.q);
          setTimeout(ask, 300);
          $('kw-say').onclick = ask;
          $('kw-reveal').onclick = () => {
            $('kw-q').innerHTML = `<small class="kr-q">${esc(P.q)}</small><span class="kr-a" style="display:block;margin-top:10px;font-size:1.1em;">${esc(P.a)}</span>`;
            $('kw-hint').textContent = 'Com’è andata?';
            $('kw-reveal').style.display = 'none';
            $('kw-grade').style.display = '';
            say(P.a);
            sfx.tap();
          };
          main.querySelectorAll('[data-wg]').forEach(b => b.onclick = () => {
            const g = +b.dataset.wg;
            try { window.AlgorHub.gradeCard(it.c, g); } catch (_e) { window.VSLog && VSLog.warn('kids', _e); }
            const st = g ? 2 : 1;
            W.stars += st; addStars(st, b);
            if (g) { sfx.good(); W.ok++; } else toast('Va bene: la rivediamo');
            W.i++; renderWalk();
          });
        } else if (it.t === 'term') {
          main.innerHTML = `<div class="k-wrap">${head}
            <div class="k-card k-learn word" style="text-align:center;min-height:40vh;display:flex;flex-direction:column;justify-content:center;gap:12px;">
              <div class="l-tag" style="justify-content:center;">🪄 Parola in movimento</div>
              <div class="w-term" style="font-size:1.8em;">${esc(it.term)}</div>
              <p class="k-sub">Cosa significa? Pensaci, poi scopri la risposta.</p>
            </div>
            <button class="k-btn good" id="kw-reveal" style="min-height:56px;">Mostra il significato</button>
            <div class="k-row" id="kw-grade" style="display:none;">
              <button class="k-btn warm" data-wg="0" style="min-height:56px;flex:1;">Da ripassare</button>
              <button class="k-btn good" data-wg="1" style="min-height:56px;flex:1;">Me la ricordo</button>
            </div>
            <button class="k-speak" id="kw-say">🔊 Leggi la parola</button></div>`;
          wire();
          setTimeout(() => say('Cosa significa: ' + it.term + '?'), 300);
          $('kw-say').onclick = () => say(it.term);
          $('kw-reveal').onclick = () => {
            main.querySelector('.k-learn').insertAdjacentHTML('beforeend', `<div class="l-text" style="font-size:1.2em;margin-top:8px;">${esc(it.def)}</div>`);
            $('kw-reveal').style.display = 'none';
            $('kw-grade').style.display = '';
            say(it.def);
          };
          main.querySelectorAll('[data-wg]').forEach(b => b.onclick = () => {
            const g = +b.dataset.wg;
            const st = g ? 2 : 1;
            W.stars += st; addStars(st, b);
            if (g) sfx.good();
            W.i++; renderWalk();
          });
        } else {
          // quiz a grandi tasti
          main.innerHTML = `<div class="k-wrap">${head}
            <p class="k-sub" style="font-weight:700;">${subjIco(it.L.subject)} ${esc(it.L.topic)}</p>
            ${quizHtml(it.q)}
            <button class="k-speak" id="kw-say">🔊 Leggi la domanda</button></div>`;
          wire();
          const q = it.q;
          const readQ = () => say(q.question + '. ' + (window.AlgorMix ? window.AlgorMix.order(q).map((j, pos) => `Risposta ${pos + 1}: ${q.options[j]}`).join('. ') : q.options.join('. ')));
          setTimeout(readQ, 300);
          if ($('kw-say')) $('kw-say').onclick = readQ;
          wireQuiz(q, first => {
            if (first) { W.ok++; W.stars += 2; }
            window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: first, subject: it.L.subject, done: false, score: 0, total: 0, lessonId: it.L.id, question: q, kids: true } }));
          }, () => { W.i++; renderWalk(); }, W);
        }
      }

      // ---------------------------------------------------------------
      // Ripasso (flashcard + quiz misti)
      // ---------------------------------------------------------------
      let R = null;
      SCREENS.review = () => {
        let cards = []; try { cards = window.AlgorHub.dueCards().slice(0, 6); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        const qs = [];
        lessons().slice(0, 6).forEach(L => (L.quiz || []).forEach(q => qs.push({ q, L })));
        qs.sort(() => Math.random() - .5);
        const items = [...cards.map(c => ({ t: 'card', c })), ...qs.slice(0, Math.max(3, 8 - cards.length)).map(x => ({ t: 'quiz', ...x }))].slice(0, 8);
        if (!items.length) {
          main.innerHTML = `<div class="k-wrap" data-read>${back()}<div class="k-card" style="text-align:center;"><div style="font-size:64px;">🃏</div><h2 class="k-title">Il ripasso è vuoto</h2><p class="k-sub">Fotografa un compito: preparo io le carte e le domande.</p></div><button class="k-btn" data-act="scan">📸 Fotografa il compito</button></div>`;
          wire(); main.querySelector('[data-act]').onclick = openScanner; return;
        }
        R = { items, i: 0, combo: 0, best: 0, stars: 0, ok: 0 };
        renderReview();
      };
      function renderReview() {
        const it = R.items[R.i];
        const head = `<div style="display:flex;justify-content:space-between;align-items:center;">${back()}<span class="k-sub" style="font-weight:700;">${R.i + 1} / ${R.items.length}</span></div>
          <div class="k-path">${R.items.map((x, j) => `<span class="k-dot ${j < R.i ? 'done' : j === R.i ? 'now' : ''}"></span>`).join('')}</div>`;
        if (!it) {
          main.innerHTML = `<div class="k-wrap" style="text-align:center;align-items:center;"><div class="k-buddy happy has-card" style="width:140px;height:140px;">${buddyFace()}</div>
            <h2 class="k-title">Ripasso finito</h2><p class="k-sub" style="font-size:1.1em;">${esc(pick(PRAISE))} Hai raccolto ${R.stars} stelle.</p>
            <div class="k-row" style="width:100%;"><button class="k-btn ghost" data-go="home">🏠 Casa</button><button class="k-btn" data-go="review">Ancora</button></div></div>`;
          wire(); sfx.done(); confetti(100); addStars(2, $('k-stars')); return;
        }
        if (it.t === 'card') {
          main.innerHTML = `<div class="k-wrap">${head}
            <div class="k-card k-learn" id="kr-card" style="text-align:center;cursor:pointer;"><div class="l-tag" style="justify-content:center;">🃏 Carta del ripasso</div>
              <div class="l-text" id="kr-face">${esc(it.c.front)}</div><p class="k-sub" id="kr-hint">Pensa alla risposta, poi tocca la carta per girarla.</p></div>
            <div class="k-row" id="kr-act" style="display:none;"><button class="k-btn warm" data-g="0">🤔 Non ancora</button><button class="k-btn good" data-g="2">😄 La sapevo</button></div></div>`;
          wire();
          $('kr-card').dataset.cid = it.c.id; if (it.c.lessonId) $('kr-card').dataset.lid = it.c.lessonId;
          $('kr-card').onclick = () => {
            if ($('kr-act').style.display === '') return;   // già girata
            let P; try { P = window.AlgorHub.cardParts(it.c); } catch { P = { q: it.c.front, a: it.c.back, why: '' }; }
            // la domanda resta visibile sopra la risposta, così si capisce a cosa risponde
            $('kr-face').innerHTML = `<small class="kr-q">${esc(P.q)}</small><span class="kr-a">${esc(P.a)}</span>${P.why ? `<span class="kr-why">${esc(P.why)}</span>` : ''}`;
            $('kr-hint').textContent = 'Era questa la risposta. Com\'è andata?'; $('kr-act').style.display = ''; sfx.tap();
          };
          main.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
            const g = +b.dataset.g;
            try { window.AlgorHub.gradeCard(it.c, g); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
            const st = g ? 2 : 1; R.stars += st; addStars(st, b);
            if (g) sfx.good(); else toast('Va benissimo: la rivediamo presto');
            R.i++; renderReview();
          });
        } else {
          main.innerHTML = `<div class="k-wrap">${head}<p class="k-sub" style="font-weight:700;">${subjIco(it.L.subject)} ${esc(it.L.topic)}</p>${quizHtml(it.q)}</div>`;
          wire();
          wireQuiz(it.q, first => { if (first) R.ok++; window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: first, subject: it.L.subject, done: false, score: 0, total: 0, lessonId: it.L.id, question: it.q, kids: true } })); }, () => { R.i++; renderReview(); }, R);
        }
      }

      // ---------------------------------------------------------------
      // Missioni (dal diario + routine + missioni personali)
      // ---------------------------------------------------------------
      SCREENS.missions = () => {
        const allMs = missionsToday();
        /* 41.99 — al massimo N missioni aperte per volta */
        const maxM = Math.max(1, +K.settings.maxMissions || 3);
        const openAll = allMs.filter(m => !m.done);
        const hidden = Math.max(0, openAll.length - maxM);
        const shownOpen = new Set(openAll.slice(0, maxM).map(m => m.key));
        const ms = allMs.filter(m => m.done || shownOpen.has(m.key));
        const open = Math.min(openAll.length, maxM);
        const tab = (K._msTab === 'premi') ? 'premi' : 'missioni';

        const sorted = K.rewards.slice().sort((a, b) => a.cost - b.cost);
        const target = sorted.find(r => r.cost > K.stars);
        const mine = K.requests.filter(r => r.status !== 'rejected' && !r.seen).slice(-6).reverse();

        let h = `<div class="k-wrap" data-read>${back()}
          <h2 class="k-title">Sfide</h2>
          <div class="k-tabs k-tabs-pill" role="tablist">
            <button type="button" class="k-tab ${tab === 'missioni' ? 'on' : ''}" data-mst="missioni" role="tab" aria-selected="${tab === 'missioni'}">🚩 Missioni${open ? ` <span class="k-tab-badge">${open}</span>` : ''}</button>
            <button type="button" class="k-tab ${tab === 'premi' ? 'on' : ''}" data-mst="premi" role="tab" aria-selected="${tab === 'premi'}">🎁 Premi · ${K.stars}⭐</button>
          </div>`;

        if (tab === 'missioni') {
          // Missione narrativa attiva o scelta arco
          const aq = activeQuest();
          const qState = ensureQuests();
          if (aq) {
            const pct = Math.min(100, Math.round((aq.pr.toward || 0) / aq.chapter.need * 100));
            h += `<div class="k-card k-quest">
              <p class="k-sub" style="margin:0 0 4px;font-weight:700;">${aq.arc.ico} Missione narrativa</p>
              <h3 class="k-title" style="font-size:1.2em;margin:0 0 6px;">${esc(aq.arc.title)}</h3>
              <b>Capitolo: ${esc(aq.chapter.title)}</b>
              <p class="k-sub" style="margin:8px 0;">${esc(aq.chapter.story)}</p>
              <div class="k-progress"><div style="width:${pct}%"></div></div>
              <p class="k-sub" style="margin:6px 0 0;font-size:.85em;">${aq.pr.toward || 0} di ${aq.chapter.need} lezioni · Capitolo ${aq.pr.chapter + 1}/${aq.arc.chapters.length}</p>
              <div class="k-row" style="margin-top:10px;"><button type="button" class="k-btn ghost small" id="kq-abandon">Cambia missione</button></div>
            </div>`;
          } else {
            const arcs = Object.values(QUEST_ARCS);
            h += `<div class="k-card k-quest">
              <p class="k-sub" style="margin:0 0 6px;font-weight:700;">📖 Scegli una missione narrativa</p>
              <p class="k-sub" style="margin:0 0 10px;">Studia lezioni di quella materia per avanzare nei capitoli e guadagnare stelle bonus.</p>
              <div class="k-tiles" style="grid-template-columns:1fr 1fr;">
                ${arcs.map(a => {
                  const done = qState.completed.includes(a.id);
                  const pr = questProgress(a.id);
                  const label = done ? 'Rifai' : (pr.chapter > 0 ? 'Continua' : 'Inizia');
                  return `<button type="button" class="k-tile" data-qstart="${a.id}"><span class="t-ico">${a.ico}</span><b>${esc(a.title)}</b><small>${esc(a.blurb)}${done ? ' · completata' : ''}</small><span class="k-sub" style="margin-top:4px;font-size:.8em;">${label}</span></button>`;
                }).join('')}
              </div>
            </div>`;
          }
          h += `<p class="k-sub">${ms.length ? (open ? `Ne mancano ${open}. Scegli tu da quale partire: una alla volta, a piccoli passi.${hidden ? ` Altre ${hidden} ti aspettano dopo.` : ''}` : 'Tutte completate. Sei una forza.') : 'Nessun compito dal diario per oggi. Continua con la tua lezione.'}</p>`;
          ms.forEach(m => {
            const steps = K.steps[m.key] || [];
            const nextI = STEPS.findIndex((_, i) => !steps[i]);
            h += `<div class="k-mission ${m.done ? 'done' : ''}"><div class="k-mission-head"><span class="mh-ico">${m.done ? '✅' : m.ico}</span><b>${esc(m.text)}${m.sub ? `<small style="display:block;color:var(--k-muted);font-weight:500;font-size:.78em;">${esc(m.sub)}</small>` : ''}</b><span class="mh-stars">+${m.kind === 'routine' ? 3 : 7} ⭐</span></div>`;
            if (!m.done) {
              if (m.kind === 'routine') h += `<div class="k-row"><button class="k-btn good small" data-done="${esc(m.key)}">Fatto ✓</button></div>`;
              else h += `<div class="k-steps">${STEPS.map((s, i) => `<button class="k-step ${steps[i] ? 'done' : ''} ${i === nextI ? 'next' : ''}" data-step="${esc(m.key)}" data-i="${i}"><span class="s-box">${steps[i] ? '✓' : ''}</span><span>${i + 1}. ${s}</span></button>`).join('')}</div>
                <div class="k-row"><button class="k-btn small ghost" data-timer="${esc(m.text)}">⏳ Usa il timer</button></div>`;
            }
            h += `</div>`;
          });
        } else {
          /* tab Premi */
          h += `<div class="vs-prize vs-prize-hero" role="img" aria-label="Premi speciali" style="margin:4px auto 0;"></div>
            <p class="k-sub">Hai <b>${K.stars} stelle</b>. Scegli un premio: un adulto lo conferma.</p>`;
          if (target) h += `<div class="k-card"><p class="k-sub" style="margin-bottom:8px;">Prossimo premio: <b>${target.ico} ${esc(target.text)}</b> · ancora ${target.cost - K.stars} ⭐</p><div class="k-progress"><div style="width:${Math.round(K.stars / target.cost * 100)}%"></div></div></div>`;
          h += `<div class="k-shop">${sorted.map(r => `<div class="k-reward"><span class="r-ico">${r.ico}</span><b>${esc(r.text)}</b><span class="r-cost">${r.cost} ⭐</span>
            <button class="k-btn small ${K.stars >= r.cost ? 'good' : 'ghost'}" data-buy="${r.id}" ${K.stars >= r.cost ? '' : 'disabled'}>${K.stars >= r.cost ? 'Lo voglio' : 'Non ancora'}</button></div>`).join('')}</div>`;
          if (mine.length) h += `<div><h3 style="margin:6px 0 10px;font-size:1.05em;">I miei premi</h3><div class="k-shop">${mine.map(r => `<div class="k-reward ${r.status}"><span class="r-ico">${r.ico}</span><b>${esc(r.text)}</b><small>${r.status === 'pending' ? 'In attesa di conferma' : 'Pronto da usare'}</small></div>`).join('')}</div></div>`;
        }

        h += `</div>`;
        main.innerHTML = h;
        wire();

        main.querySelectorAll('[data-mst]').forEach(b => b.onclick = () => {
          K._msTab = b.dataset.mst;
          sfx.tap();
          go('missions');
        });

        if (tab === 'missioni') {
          main.querySelectorAll('[data-step]').forEach(b => b.onclick = () => {
            const key = b.dataset.step, i = +b.dataset.i;
            const st = K.steps[key] = K.steps[key] || [];
            if (st[i]) return;
            st[i] = true; save(); sfx.good(); addStars(1, b);
            if (STEPS.every((_, j) => st[j])) completeMission(key, b);
            else go('missions');
          });
          main.querySelectorAll('[data-done]').forEach(b => b.onclick = () => completeMission(b.dataset.done, b));
          main.querySelectorAll('[data-timer]').forEach(b => b.onclick = () => { T.task = b.dataset.timer; go('timer'); });
          main.querySelectorAll('[data-qstart]').forEach(b => b.onclick = () => {
            startQuest(b.dataset.qstart);
            sfx.good();
            const arc = QUEST_ARCS[b.dataset.qstart];
            if (arc) say(`Missione iniziata: ${arc.title}. ${arc.chapters[0].story}`);
            go('missions');
          });
          const ab = $('kq-abandon');
          if (ab) ab.onclick = () => {
            const q = ensureQuests();
            q.active = null;
            save();
            sfx.tap();
            go('missions');
          };
        } else {
          main.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
            const r = K.rewards.find(x => x.id === b.dataset.buy); if (!r || K.stars < r.cost) return;
            K.stars -= r.cost;
            K.requests.push({ id: uid(), rid: r.id, ico: r.ico, text: r.text, cost: r.cost, at: Date.now(), status: 'pending' });
            if (K.firstThen === r.id) K.firstThen = null;
            save(); sfx.done(); confetti(80);
            overlayMsg('PRIZE', 'Premio richiesto', `Hai scelto: ${r.text}. Ora un adulto lo conferma nell'Area genitori.`, 'Ok');
            rebind = () => go('missions');
          });
        }
      };
      function completeMission(key, el) {
        const dk = dayKey();
        const [kind, id] = key.split(':');
        let bonus = 3;
        if (kind === 'rt') { K.routineDone[dk] = K.routineDone[dk] || {}; K.routineDone[dk][id] = true; }
        else if (kind === 'c') { const c = K.custom.find(x => x.id === id); if (c) c.done = true; }
        else if (kind === 'd') {
          try {
            const d = JSON.parse(localStorage.getItem(DIARY_KEY) || '[]');
            const it = d.find(x => x.id === id);
            if (it) { it.done = true; it.doneDay = dk; it.rewarded = true; localStorage.setItem(DIARY_KEY, JSON.stringify(d)); }
            const hd = window.AlgorHub.state.diary; const h2 = hd && hd.find(x => x.id === id); if (h2) { h2.done = true; h2.doneDay = dk; h2.rewarded = true; }
            window.AlgorHub.state.hub.homeworkDone++; window.AlgorHub.saveDiary();
          } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        }
        day().missions++; save();
        sfx.done(); confetti(110); addStars(bonus, el);
        const rew = K.rewards.find(r => r.id === K.firstThen);
        overlayMsg('PRIZE', 'Missione compiuta', rew ? `${pick(PRAISE)} Ti stai avvicinando al premio: ${rew.text}.` : pick(PRAISE), 'Grazie');
        rebind = () => go('missions');
      }

      // ---------------------------------------------------------------
      // Timer magico (stile Time Timer)
      // ---------------------------------------------------------------
      const T = { total: 0, left: 0, running: false, int: null, task: '', warned: false };
      function timerSet(min) { clearInterval(T.int); T.running = false; T.total = T.left = min * 60; T.warned = false; }
      const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      function timerTick() {
        if (!T.running) return;
        T.left--;
        if (!T.warned && T.total >= 240 && T.left === 120) { T.warned = true; say('Mancano due minuti'); }
        if (T.left <= 0) { T.left = 0; T.running = false; clearInterval(T.int); timerDone(); }
        paintTimer();
      }
      function paintTimer() {
        const d = $('kt-disk'); if (d) d.style.setProperty('--p', T.total ? T.left / T.total : 0);
        const l = $('kt-label'); if (l) l.textContent = fmt(T.left);
        const tb = $('k-top-timer');
        tb.style.display = T.running && cur !== 'timer' ? '' : 'none';
        tb.textContent = '⏳ ' + fmt(T.left);
      }
      function timerDone() {
        sfx.chime(); setTimeout(sfx.chime, 700);
        try { window.AlgorHub.addMinutes(Math.round(T.total / 60)); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        confetti(90);
        const n = Math.max(2, Math.round(T.total / 300));
        addStars(n, $('k-stars'));
        say('Tempo finito. Ottimo lavoro. Ora ti meriti una pausa.');
        go('timer');
        main.querySelector('#kt-end').style.display = '';
      }
      SCREENS.timer = () => {
        if (!T.total) timerSet(K.settings.timerDefault);
        main.innerHTML = `<div class="k-wrap" data-read>${back()}<h2 class="k-title">Timer magico</h2>
          <p class="k-sub">Il rosso si rimpicciolisce mentre il tempo passa. Lavora finché c'è il rosso, poi pausa.</p>
          ${T.task ? `<div class="k-focus-task">🎯 ${esc(T.task)}</div>` : ''}
          <div class="k-timer-wrap">
            <div class="k-presets">${[5, 10, 15, 20].map(m => `<button class="k-preset ${T.total === m * 60 ? 'active' : ''}" data-m="${m}" ${T.running ? 'disabled' : ''}>${m} min</button>`).join('')}</div>
            <div class="k-timer" id="kt-disk"></div>
            <div class="k-timer-label" id="kt-label">${fmt(T.left)}</div>
            <div class="k-row" style="width:100%;max-width:440px;">
              <button class="k-btn ghost" id="kt-reset">↺ Ricomincia</button>
              <button class="k-btn ${T.running ? 'warm' : 'good'}" id="kt-go">${T.running ? '⏸ Pausa' : '▶ Via'}</button>
            </div>
          </div>
          <div class="k-card" id="kt-end" style="display:none;text-align:center;"><h3 class="k-title" style="font-size:1.25em;">Tempo finito, grande lavoro</h3><p class="k-sub">Cosa fai adesso?</p>
            <div class="k-row" style="margin-top:10px;"><button class="k-btn warm" data-go="move">🤸 Pausa movimento</button><button class="k-btn calm" data-go="calm">🫧 Respiro</button></div></div></div>`;
        wire(); paintTimer();
        main.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { timerSet(+b.dataset.m); sfx.tap(); SCREENS.timer(); });
        $('kt-go').onclick = () => {
          if (T.left <= 0) timerSet(T.total / 60 || K.settings.timerDefault);
          T.running = !T.running; clearInterval(T.int);
          if (T.running) { T.int = setInterval(timerTick, 1000); sfx.tap(); say('Via. Si parte.'); }
          SCREENS.timer();
        };
        $('kt-reset').onclick = () => { timerSet(T.total / 60 || K.settings.timerDefault); T.task = T.task; SCREENS.timer(); };
      };
      $('k-top-timer').onclick = () => go('timer');

      // ---------------------------------------------------------------
      // Pausa movimento
      // ---------------------------------------------------------------
      let moveInt = null;
      function moveHtml(m, sec) {
        return `<div class="k-card k-move" data-read><div class="l-tag" style="font-weight:800;color:#e8590c;text-transform:uppercase;letter-spacing:.08em;font-size:.8em;">🤸 Pausa movimento</div>
          <div class="m-ico">${m.e}</div><div class="m-text">${esc(m.t)}</div><div class="k-count" id="kmv-count">${sec}</div>
          <div class="k-row" style="width:100%;"><button class="k-btn ghost" id="kmv-other">🔀 Un'altra</button><button class="k-btn good" id="kmv-done">Fatto ⭐</button></div></div>`;
      }
      function wireMove(onDone) {
        clearInterval(moveInt);
        let s = 45;
        const tick = () => { s--; const c = $('kmv-count'); if (!c) { clearInterval(moveInt); return; } c.textContent = Math.max(0, s); if (s === 0) { clearInterval(moveInt); sfx.chime(); } };
        moveInt = setInterval(tick, 1000);
        say(main.querySelector('.m-text').textContent);
        $('kmv-done').onclick = () => { clearInterval(moveInt); day().moves++; save(); sfx.good(); addStars(1, $('kmv-done')); onDone(); };
        $('kmv-other').onclick = () => {
          const m = pick(MOVES);
          main.querySelector('.m-ico').textContent = m.e; main.querySelector('.m-text').textContent = m.t; s = 46; tick(); say(m.t);
        };
      }
      SCREENS.move = () => {
        main.innerHTML = `<div class="k-wrap">${back()}${moveHtml(pick(MOVES), 45)}</div>`;
        wire(); wireMove(() => overlayMsg('🤸', 'Pausa fatta', 'Il corpo si è mosso, ora il cervello è più pronto. Torniamo al lavoro quando vuoi.', 'Torna alla casa'));
        rebind = () => go('home');
      };

      // ---------------------------------------------------------------
      // Angolo calma
      // ---------------------------------------------------------------
      let breathT = [], calmBefore = 0;
      function stopBreath() { breathT.forEach(clearTimeout); breathT = []; }
      SCREENS.calm = (phase) => {
        stopBreath();
        if (phase === 'breath') {
          main.innerHTML = `<div class="k-wrap" style="align-items:center;text-align:center;">${back('calm', 'Indietro')}
            <h2 class="k-title">Respira con il palloncino</h2><p class="k-sub">Quando si gonfia, prendi aria dal naso. Quando si sgonfia, soffia piano dalla bocca.</p>
            <div class="k-breath"><div class="ball" id="kb-ball"></div><div class="b-label" id="kb-label">Pronti</div></div>
            <p class="k-sub" id="kb-round">Respiro 1 di 5</p>
            <button class="k-btn calm" id="kb-end" style="min-width:240px;">Ho finito</button></div>`;
          wire();
          let r = 0;
          const ball = $('kb-ball'), lab = $('kb-label');
          const cycle = () => {
            if (r >= 5) { lab.textContent = 'Ben fatto'; return; }
            $('kb-round').textContent = `Respiro ${r + 1} di 5`;
            ball.className = 'ball in'; lab.textContent = 'Inspira'; if (r < 2) say('Inspira', .85);
            breathT.push(setTimeout(() => { ball.className = 'ball hold'; lab.textContent = 'Trattieni'; }, 4000));
            breathT.push(setTimeout(() => { ball.className = 'ball out'; lab.textContent = 'Soffia piano'; if (r < 2) say('Soffia piano', .85); }, 5500));
            breathT.push(setTimeout(() => { r++; cycle(); }, 11500));
          };
          breathT.push(setTimeout(cycle, 600));
          $('kb-end').onclick = () => { stopBreath(); SCREENS.calm('after'); };
          return;
        }
        if (phase === 'after') {
          main.innerHTML = `<div class="k-wrap" data-read>${back()}<h2 class="k-title">Come va adesso?</h2><p class="k-sub">Tocca il colore che va bene per te ora.</p>
            <div class="k-thermo">${THERMO.map((c, i) => `<button style="background:${c}" data-t="${i + 1}">${i + 1}</button>`).join('')}</div>
            <p class="k-sub" style="font-size:.85em;">1 = calmo come un lago · 5 = forte come un vulcano</p></div>`;
          wire();
          main.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
            const v = +b.dataset.t;
            day().calm++; K.moods.push({ day: dayKey(), at: Date.now(), k: 'calma', before: calmBefore, after: v }); save();
            addStars(2, b); sfx.good();
            const better = calmBefore && v < calmBefore;
            overlayMsg('🫧', better ? 'Ti senti meglio' : 'Hai preso un momento per te', better ? 'Hai calmato il vulcano. Prendersi cura di sé è da campioni.' : 'Fermarsi e respirare è una cosa da campioni. Se serve, chiedi aiuto a un adulto.', 'Torna alla casa');
            rebind = () => go('home');
          });
          return;
        }
        main.innerHTML = `<div class="k-wrap" data-read>${back()}<h2 class="k-title">Angolo calma</h2>
          <p class="k-sub">Va bene sentirsi così. Qui ti fermi un momento: nessuna fretta, nessun compito.</p>
          <div class="k-card"><h3 style="margin:0 0 10px;font-size:1.05em;">Quanto è forte quello che senti?</h3>
            <div class="k-thermo">${THERMO.map((c, i) => `<button style="background:${c}" data-t="${i + 1}">${i + 1}</button>`).join('')}</div>
            <p class="k-sub" style="font-size:.85em;margin-top:8px;">1 = calmo come un lago · 5 = forte come un vulcano</p></div>
          <button class="k-btn calm" id="kc-breath">🎈 Respira con il palloncino</button>
          <div><h3 style="margin:0 0 10px;font-size:1.05em;">Altre idee che aiutano</h3>
            <div class="k-strats">${STRATS.map(s => `<button class="k-tile" data-s="${esc(s.t)}" style="padding:14px 8px;"><span class="t-ico" style="font-size:34px;">${s.e}</span><small style="font-size:.88em;color:var(--k-ink);font-weight:600;">${esc(s.t)}</small></button>`).join('')}</div></div>
          <button class="k-btn ghost" id="kc-done">Mi sento meglio</button></div>`;
        wire();
        main.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { calmBefore = +b.dataset.t; main.querySelectorAll('[data-t]').forEach(x => x.style.outline = ''); b.style.outline = '4px solid #1f2544'; sfx.tap(); say(calmBefore >= 4 ? 'Grazie per avermelo detto. Respiriamo insieme.' : 'Grazie per avermelo detto.'); });
        main.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { say(b.dataset.s); sfx.tap(); });
        $('kc-breath').onclick = () => SCREENS.calm('breath');
        $('kc-done').onclick = () => SCREENS.calm('after');
      };
      /* 42.9o: «Pausa» (angolo calma) tolto dalla barra in alto: resta nella Home → Benessere */

      // ---------------------------------------------------------------
      // Negozio premi (ora fuso in SCREENS.missions)
      // ---------------------------------------------------------------
      SCREENS.shop = () => { go('missions'); };

      // ---------------------------------------------------------------
      // Area genitori
      // ---------------------------------------------------------------
      let parentOk = false, ptab = 'report';
      $('k-top-parent').onclick = () => { sfx.tap(); try { if (window.VSShell && window.VSShell.openSettings) { window.VSShell.openSettings(); return; } } catch(e){window.VSLog&&VSLog.warn('kids',e)} go('parent'); };   // 42.9m: ingranaggio = Impostazioni (l'Area genitori è la prima voce)
      SCREENS.parent = () => {
        if (!parentOk) {
          const creating = !K.pin;
          main.innerHTML = `<div class="k-wrap" style="max-width:460px;text-align:center;">${back()}<div style="font-size:64px;">🔐</div>
            <h2 class="k-title">Area genitori</h2><p class="k-sub">${creating ? 'Create un codice di 4 cifre per proteggere premi e impostazioni.' : 'Inserisci il codice di 4 cifre.'}</p>
            <div class="k-pin">${[0, 1, 2, 3].map(i => `<input type="password" inputmode="numeric" maxlength="1" class="pp-pin" />`).join('')}</div>
            <button class="k-btn" id="pp-ok">${creating ? 'Salva codice' : 'Entra'}</button>
            ${creating ? '' : '<p class="k-sub" style="font-size:.8em;">Codice dimenticato? Esci dalla Modalità Bambini dal menu Esporta e impostazioni della versione completa e reimpostalo da lì.</p>'}</div>`;
          wire(); wirePin('pp-pin');
          const ok = () => {
            const p = readPin('pp-pin');
            if (p.length !== 4) { toast('Servono 4 cifre'); return; }
            if (creating) { K.pin = p; save(); parentOk = true; go('parent'); }
            else if (p === K.pin) { parentOk = true; go('parent'); }
            else { toast('Codice non corretto'); main.querySelectorAll('.pp-pin').forEach(i => i.value = ''); main.querySelector('.pp-pin').focus(); }
          };
          $('pp-ok').onclick = ok;
          main.querySelectorAll('.pp-pin')[3].addEventListener('input', () => setTimeout(ok, 80));
          return;
        }
        const pend = K.requests.filter(r => r.status === 'pending').length;
        const tabs = [['report', 'Diario progressi'], ['rewards', 'Premi' + (pend ? ` (${pend})` : '')], ['settings', 'Impostazioni'], ['tips', 'Consigli']];
        let h = `<div class="k-wrap k-parent"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">${back()}<button class="k-btn small ghost" id="pp-lock">🔒 Esci</button></div>
          <h2 class="k-title" style="font-size:22px;">Area genitori</h2>
          <div class="k-tabs">${tabs.map(([k, n]) => `<button class="k-tab ${ptab === k ? 'active' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>`;
        h += ({ report: parentReport, rewards: parentRewards, settings: parentSettings, tips: parentTips })[ptab]();
        h += `<p style="font-size:12px;color:var(--k-muted);line-height:1.5;">Vortex Study è uno strumento di studio, non un dispositivo medico: non fa diagnosi e non sostituisce il percorso con pediatra, neuropsichiatra infantile o psicologo.</p></div>`;
        main.innerHTML = h;
        wire();
        $('pp-lock').onclick = () => { parentOk = false; go('home'); };
        main.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { ptab = b.dataset.tab; SCREENS.parent(); });
        ({ report: wireReport, rewards: wireRewards, settings: wireSettings, tips: () => { } })[ptab]();
      };
      function last7() { const a = []; for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); a.push({ k: dayKey(d), l: d.toLocaleDateString('it-IT', { weekday: 'short' }).slice(0, 3) }); } return a; }
      function stats7() {
        const ds = last7(); let hub = {};
        try { hub = window.AlgorHub.state.hub; } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        const s = { stars: 0, min: 0, missions: 0, calm: 0, moves: 0, ok: 0, tot: 0 };
        ds.forEach(d => { const x = K.days[d.k] || {}; s.stars += x.stars || 0; s.missions += x.missions || 0; s.calm += x.calm || 0; s.moves += x.moves || 0; s.ok += x.quizOk || 0; s.tot += x.quizTot || 0; s.min += ((hub.days || {})[d.k] || {}).min || 0; });
        return { ds, s };
      }
      function parentReport() {
        const { ds, s } = stats7();
        const max = Math.max(1, ...ds.map(d => (K.days[d.k] || {}).stars || 0));
        const moodRows = K.moods.slice(-8).reverse().map(m => {
          const mm = MOODS.find(x => x.k === m.k);
          const when = new Date(m.at).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          return `<div class="k-list-row"><span style="font-size:22px;">${mm ? mm.e : '🫧'}</span><div class="lr-main">${mm ? mm.n : `Angolo calma: da ${m.before || '?'} a ${m.after}`}</div><small style="color:var(--k-muted)">${when}</small></div>`;
        }).join('');
        return `<div class="k-card"><h3>Ultimi 7 giorni</h3><div class="k-report-grid">
            <div><b>${s.stars}</b><span>stelle guadagnate</span></div><div><b>${s.min}</b><span>minuti di studio</span></div>
            <div><b>${s.missions}</b><span>missioni completate</span></div><div><b>${s.tot ? Math.round(s.ok / s.tot * 100) + '%' : '–'}</b><span>risposte giuste al primo colpo</span></div>
            <div><b>${s.calm}</b><span>visite all'angolo calma</span></div><div><b>${s.moves}</b><span>pause movimento</span></div>
            <div><b>${K.lessonsDone}</b><span>lezioni finite</span></div><div><b>${K.stars}</b><span>stelle da spendere</span></div></div></div>
          <div class="k-card"><h3>Stelle per giorno</h3><div class="k-mini-bars">${ds.map(d => { const v = (K.days[d.k] || {}).stars || 0; return `<div><span>${v}</span><i style="height:${Math.round(v / max * 70)}px"></i>${d.l}</div>`; }).join('')}</div></div>
          <div class="k-card"><h3>Umore e autoregolazione</h3>${moodRows || '<p style="color:var(--k-muted)">Nessun dato ancora.</p>'}</div>
          <div class="k-card"><h3>Scheda giornaliera</h3><p style="margin:0 0 10px;color:var(--k-muted);line-height:1.5;">Un foglio da stampare con obiettivi, stelle e spazio per le note dell'insegnante, per condividere i progressi tra casa e scuola.</p>
            <button class="k-btn small" id="pp-print">🖨️ Stampa la scheda di oggi</button></div>
          <div class="k-card"><h3>Riepilogo della settimana</h3><p style="margin:0 0 10px;color:var(--k-muted);line-height:1.5;">Un messaggio breve da mandare ai genitori o all'insegnante (WhatsApp, e-mail): solo numeri tuoi, nessun dato esce dal telefono finché non lo condividi tu.</p>
            <button class="k-btn small good" id="pp-share">📤 Condividi il riepilogo</button></div>`;
      }
      function weeklyText() {
        const { s } = stats7(); let cards = [], L = [];
        try { cards = window.AlgorHub.state.cards || []; } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        try { L = JSON.parse(localStorage.getItem('algormind_lessons_v1') || '[]'); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        const wk = Date.now() - 7 * 864e5, newL = L.filter(l => (l.createdAt || 0) >= wk).length;
        const due = cards.filter(c => c.due <= Date.now()).length, weak = cards.filter(c => (c.missed || 0) > 0).sort((a, b) => b.missed - a.missed).slice(0, 3).map(c => '«' + String(c.front).replace(/^Spiega:\s*/, '').slice(0, 50) + '»');
        const pct = s.tot ? Math.round(s.ok / s.tot * 100) + '% di risposte giuste al primo colpo (' + s.ok + '/' + s.tot + ')' : 'nessun quiz svolto';
        return ['📚 Settimana di ' + (K.name || 'studio') + ' — Vortex Study', '• Studio: ' + s.min + ' minuti', '• Lezioni nuove: ' + newL + ' (finite in tutto: ' + K.lessonsDone + ')', '• Quiz: ' + pct,
          '• Stelle: ' + s.stars + ' · missioni: ' + s.missions + ' · pause movimento: ' + s.moves, '• Da ripassare: ' + due + ' schede' + (weak.length ? ' (più difficili: ' + weak.join(', ') + ')' : '')].join('\n');
      }
      function wireReport() {
        $('pp-print').onclick = printDaily;
        $('pp-share').onclick = async () => {
          const t = weeklyText();
          try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
          try { await navigator.clipboard.writeText(t); VSApp.toast('Riepilogo copiato: incollalo dove vuoi'); } catch { prompt('Copia il riepilogo:', t); }
        };
      }
      function printDaily() {
        const d = day(), ms = missionsToday();
        const mood = todayMood(); const mm = mood && MOODS.find(x => x.k === mood.k);
        const goals = ['Ho iniziato i compiti quando era il momento', 'Ho lavorato a pezzetti fino alla fine', 'Ho chiesto una pausa quando serviva', 'Ho rispettato le regole della classe'];
        let h = `<h1>Scheda giornaliera di ${esc(K.name || 'studio')}</h1><div class="p-sub">${new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Vortex Study</div>
          <h2>Oggi in numeri</h2><p>Stelle guadagnate: <strong>${d.stars}</strong> · Missioni completate: <strong>${d.missions}</strong> · Risposte giuste al primo colpo: <strong>${d.quizOk}/${d.quizTot}</strong> · Pause movimento: <strong>${d.moves}</strong> · Umore di partenza: <strong>${mm ? mm.n : 'non indicato'}</strong></p>
          <h2>Missioni</h2><ul>${ms.map(m => `<li>${m.done ? '☑' : '☐'} ${esc(m.text)}</li>`).join('') || '<li>Nessuna missione registrata</li>'}</ul>
          <h2>Obiettivi del giorno</h2><table style="width:100%;border-collapse:collapse;font-size:13px;">${goals.map(g => `<tr><td style="border:1px solid #999;padding:8px;">${g}</td><td style="border:1px solid #999;padding:8px;width:230px;text-align:center;white-space:nowrap;">☐ Sì &nbsp; ☐ Quasi &nbsp; ☐ Non ancora</td></tr>`).join('')}</table>
          <h2>Note dell'insegnante</h2><div style="border:1px solid #999;height:90px;"></div>
          <h2>Note della famiglia</h2><div style="border:1px solid #999;height:70px;"></div>`;
        $('print-area').innerHTML = h;
        document.body.classList.add('printing');
        const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
        window.addEventListener('afterprint', done);
        setTimeout(() => { window.print(); setTimeout(done, 1500); }, 60);
      }
      function parentRewards() {
        const pend = K.requests.filter(r => r.status === 'pending');
        return `<div class="k-card"><h3>Richieste da confermare</h3>${pend.length ? pend.map(r => `<div class="k-list-row"><span style="font-size:24px;">${r.ico}</span><div class="lr-main"><b>${esc(r.text)}</b><br><small style="color:var(--k-muted)">${r.cost} stelle · ${new Date(r.at).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></div>
            <button class="k-btn small good" data-ap="${r.id}">Conferma</button><button class="k-btn small ghost" data-rj="${r.id}" title="Le stelle tornano al bambino">Rimanda</button></div>`).join('') : '<p style="color:var(--k-muted);margin:0;">Nessuna richiesta in attesa.</p>'}</div>
          <div class="k-card"><h3>Premi del negozio</h3><p style="margin:0 0 8px;color:var(--k-muted);line-height:1.5;">Meglio premi piccoli e frequenti, decisi insieme. Le stelle si guadagnano e non si tolgono mai.</p>
            ${K.rewards.map(r => `<div class="k-list-row"><input type="text" value="${esc(r.ico)}" data-ico="${r.id}" style="width:46px;text-align:center;font-size:18px;padding:5px;border-radius:8px;border:1px solid #cbd5e1;"/><input type="text" value="${esc(r.text)}" data-txt="${r.id}" style="flex:1;min-width:0;padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-family:inherit;"/><input type="number" min="1" max="999" value="${r.cost}" data-cost="${r.id}" style="width:70px;padding:7px;border-radius:8px;border:1px solid #cbd5e1;"/>⭐<button class="k-icon-btn" data-del="${r.id}" style="width:36px;height:36px;font-size:15px;">🗑️</button></div>`).join('')}
            <div class="k-row" style="margin-top:10px;"><button class="k-btn small" id="pp-addr">+ Aggiungi premio</button><button class="k-btn small ghost" id="pp-gift">🎁 Regala 5 stelle</button></div></div>`;
      }
      function wireRewards() {
        main.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => { const r = K.requests.find(x => x.id === b.dataset.ap); r.status = 'approved'; save(); toast('Premio confermato'); SCREENS.parent(); });
        main.querySelectorAll('[data-rj]').forEach(b => b.onclick = () => { const r = K.requests.find(x => x.id === b.dataset.rj); r.status = 'rejected'; K.stars += r.cost; save(); toast('Rimandato: stelle restituite'); SCREENS.parent(); });
        const upd = (attr, fn) => main.querySelectorAll(`[${attr}]`).forEach(i => i.addEventListener('change', () => { const r = K.rewards.find(x => x.id === i.getAttribute(attr)); if (r) { fn(r, i.value); save(); } }));
        upd('data-ico', (r, v) => r.ico = v.trim() || '🎁'); upd('data-txt', (r, v) => r.text = v.trim() || r.text); upd('data-cost', (r, v) => r.cost = Math.max(1, Math.min(999, parseInt(v) || r.cost)));
        main.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { K.rewards = K.rewards.filter(x => x.id !== b.dataset.del); save(); SCREENS.parent(); });
        $('pp-addr').onclick = () => { K.rewards.push({ id: uid(), ico: '🎁', text: 'Nuovo premio', cost: 20 }); save(); SCREENS.parent(); };
        $('pp-gift').onclick = () => { addStars(5, $('pp-gift')); toast('5 stelle regalate per l\'impegno'); };
      }
      function parentSettings() {
        const S = K.settings;
        const sw = (k, label, sub) => `<div class="k-set-row"><label>${label}<small>${sub}</small></label><button class="k-switch ${S[k] ? 'on' : ''}" data-sw="${k}" aria-label="${label}"></button></div>`;
        const sel = (k, label, sub, opts) => `<div class="k-set-row"><label>${label}<small>${sub}</small></label><select data-sel="${k}">${opts.map(([v, n]) => `<option value="${v}" ${String(S[k] == null && k === 'guide' ? 'light' : S[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
        return `<div class="k-card"><h3>Profilo</h3>
            <div class="k-set-row"><label>Nome del bambino</label><input type="text" id="pp-name" value="${esc(K.name)}" maxlength="20"/></div>
            <div class="k-set-row"><label>Compagno</label><select id="pp-buddy">${Object.entries(BUDDIES).map(([k, b]) => `<option value="${k}" ${K.buddy === k ? 'selected' : ''}>${b.n}</option>`).join('')}</select></div>
            <div class="k-set-row"><label>Nuovo codice<small>4 cifre</small></label><input type="text" id="pp-newpin" inputmode="numeric" maxlength="4" placeholder="••••" style="width:90px;"/></div></div>
          <div class="k-card"><h3>Lettura</h3>
            ${sel('font', 'Carattere', 'Lexend e Atkinson sono pensati per una lettura più facile', [['lexend', 'Lexend'], ['atkinson', 'Atkinson Hyperlegible'], ['inter', 'Standard']])}
            ${sel('textSize', 'Grandezza testo', '', [[0.9, 'Piccolo'], [1, 'Normale'], [1.15, 'Grande'], [1.3, 'Molto grande']])}
            ${sw('spacing', 'Testo più spaziato', 'Più spazio tra lettere e parole')}
            ${sw('contrast', 'Contrasto alto', 'Bordi e testo più marcati')}
            ${sw('autoRead', 'Lettura automatica', 'Legge ad alta voce ogni pezzetto')}</div>
          <div class="k-card"><h3>Ritmo di studio</h3>
            ${sel('chunkSize', 'Grandezza dei pezzetti', 'Quanto testo per schermata', [[1, 'Corto (1-2 frasi)'], [2, 'Medio (un paragrafo breve)'], [3, 'Lungo (un paragrafo)']])}
            ${sel('breakEvery', 'Quando arrivano le domande', 'Alla fine del capitolo il racconto resta unito', [[0, 'Alla fine di ogni capitolo'], [2, 'Anche ogni 2 pezzetti'], [3, 'Anche ogni 3 pezzetti']])}
            ${sel('timerDefault', 'Timer predefinito', 'Sessioni brevi aiutano la concentrazione', [[5, '5 minuti'], [10, '10 minuti'], [15, '15 minuti'], [20, '20 minuti']])}
            ${sel('dailyGoal', 'Obiettivo stelle al giorno', '', [[10, '10'], [15, '15'], [20, '20'], [30, '30']])}
            ${sel('starCap', 'Massimo stelle al giorno', 'Oltre il limite non se ne guadagnano altre', [[20, '20'], [40, '40'], [60, '60'], [0, 'Nessun limite']])}
            ${sel('maxMissions', 'Missioni aperte per volta', 'Le altre aspettano il loro turno', [[2, '2'], [3, '3'], [5, '5']])}</div>
          <div class="k-card"><h3>Guida</h3>
            ${sel('guide', 'Quanto guida l\'app', 'Completa: schermata a ogni apertura. Leggera: schermata solo la prima volta del giorno, poi piccoli suggerimenti. Spenta: solo il pulsante Guidami', [['light', 'Leggera'], ['full', 'Completa'], ['off', 'Spenta']])}</div>
          <div class="k-card"><h3>Sensi</h3>
            ${sw('sounds', 'Suoni', 'Suoni brevi di conferma')}
            ${sw('reduceMotion', 'Meno animazioni', 'Niente coriandoli e movimenti')}</div>
          <div class="k-card"><h3>Intelligenza artificiale</h3><p style="margin:0 0 10px;color:var(--k-muted);line-height:1.5;">Scegli un'AI gratuita che lavora sul dispositivo, senza chiavi: i testi del bambino restano qui.</p>
            <button class="k-btn small" id="pp-ai">🧠 Motore AI</button><button class="k-btn small" id="pp-lib">📚 Gestisci lezioni</button></div>
          <div class="k-card"><h3>Versione completa</h3><p style="margin:0 0 10px;color:var(--k-muted);line-height:1.5;">Mappe concettuali, Studio, Tutor e tutte le funzioni avanzate. Per tornare qui: logo in alto a sinistra oppure menu Esporta e impostazioni (icona di download).</p>
            <div class="k-row"><button class="k-btn small" id="pp-full">Apri app completa</button><button class="k-btn small ghost" id="pp-reset">Azzera le stelle</button></div>
            <button class="k-btn" id="pp-update" style="width:100%;margin-top:10px;">🔄 Aggiornamenti e cache</button></div>`;
      }
      function wireSettings() {
        main.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { const k = b.dataset.sw; K.settings[k] = !K.settings[k]; save(); applySettings(); SCREENS.parent(); });
        main.querySelectorAll('[data-sel]').forEach(s => s.onchange = () => { const k = s.dataset.sel; K.settings[k] = (k === 'font' || k === 'guide') ? s.value : +s.value; save(); applySettings(); P = null; });
        $('pp-name').onchange = e => { K.name = e.target.value.trim(); save(); renderTop(); };
        $('pp-buddy').onchange = e => { K.buddy = e.target.value; save(); renderTop(); };
        $('pp-newpin').onchange = e => { const v = e.target.value.replace(/\D/g, ''); if (v.length === 4) { K.pin = v; save(); toast('Codice aggiornato'); e.target.value = ''; } else toast('Il codice deve avere 4 cifre'); };
        $('pp-full').onclick = () => { parentOk = true; setKids(false, true); try { window.VSShell && window.VSShell.go('home'); } catch(e){window.VSLog&&VSLog.warn('kids',e)} };
        $('pp-ai').onclick = () => window.AlgorAI && window.AlgorAI.open();
        $('pp-lib').onclick = () => window.AlgorLib && window.AlgorLib.open();
        $('pp-reset').onclick = () => { if (confirm('Azzerare le stelle da spendere? Il compagno resta al suo livello.')) { K.stars = 0; save(); renderTop(); } };
        const pu = $('pp-update'); if (pu) pu.onclick = () => { try { window.VSShell && window.VSShell.openCapability('vs-update'); } catch(e){window.VSLog&&VSLog.warn('kids',e)} };
      }
      function parentTips() {
        const T2 = [
          ['Lodi specifiche e subito', 'Dite esattamente cosa ha fatto bene ("hai finito il primo pezzetto da solo") appena succede. Il feedback immediato e positivo funziona meglio della critica.', 'https://www.cdc.gov/adhd/treatment/classroom.html', 'CDC'],
          ['Premi da guadagnare', 'Un sistema a punti o a gettoni con premi concordati aiuta la motivazione: meglio guadagnare privilegi che toglierli.', 'https://www.mayoclinic.org/diseases-conditions/oppositional-defiant-disorder/diagnosis-treatment/drc-20375837', 'Mayo Clinic'],
          ['Scelte su quando, non su se', 'Con l\'oppositività aiuta offrire due opzioni chiuse ("prima matematica o prima lettura?") e istruzioni brevi e positive.', 'https://raisingchildren.net.au/school-age/health-daily-care/school-age-mental-health-concerns/odd', 'Raising Children Network'],
          ['Compiti a pezzetti', 'Spezzare il lavoro in parti piccole e ridurre i tempi morti limita frustrazione e conflitti.', 'https://hermes.cde.state.co.us/islandora/object/co:25917/datastream/OBJ/download/Oppositional_defiant_disorder.pdf', 'Colorado Department of Education'],
          ['Prima / Poi e pause', 'Tabelle "Prima… Poi…", pause di movimento, liste di controllo, timer e la possibilità di chiedere una pausa sono strategie consigliate a scuola.', 'https://www.elft.nhs.uk/sites/default/files/2026-10/Supporting%20ADHD%20in%20Schools.docx', 'NHS East London'],
          ['Segmenti brevi con timer', 'Sessioni da 10–15 minuti con un timer visibile e lodi specifiche aiutano a mantenere l\'attenzione.', 'https://www.naset.com/publications/adhd-series/teaching-students-with-adhd-14-questions-answers-for-supporting-educators/', 'NASET'],
          ['Un posto per calmarsi', 'Uno spazio tranquillo e pause per il cervello aiutano a gestire la rabbia senza punizioni.', 'https://educationgateshead.org/wp-content/uploads/2021/09/3535h-JH-Supporting-Children-with-Oppositionally-Defiant-Behaviours.pdf', 'Gateshead Council'],
          ['Gettoni anche in digitale', 'I sistemi a gettoni digitali sono studiati come supporto per i bambini con ADHD.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12561863/', 'PMC']
        ];
        return `<div class="k-card"><h3>Come usare Vortex Study a casa</h3><div style="display:flex;flex-direction:column;gap:10px;">${T2.map(([t, d, u, s]) => `<div class="k-tip"><b>${t}</b><br>${d} <a href="${u}" target="_blank" rel="noopener">${s}</a></div>`).join('')}</div></div>`;
      }

      // ---------------------------------------------------------------
      // Ingresso / uscita e collegamenti con il resto dell'app
      // ---------------------------------------------------------------
      function setKids(on, announce) {
        K.enabled = on; save();
        document.body.classList.toggle('kids-on', on);
        hush();
        if (on) { applySettings(); startWalkSense(); go('home'); }
        // 41.9: il messaggio compariva a OGNI avvio dell'app da adulti e copriva la barra in basso: solo quando l'adulto sceglie «Versione completa» dall'Area genitori (non all'avvio)
        else { parentOk = false; if (announce) toast('Versione completa. Per tornare alla Modalità Bambini tocca «Bambini» in alto nella Home'); }
      }
      // Lezione appena creata dallo scanner → flag per «Spiegamelo in 4 modi»
      let freshFromScan = false;
      window.addEventListener('am:lesson', () => { if (K.enabled) freshFromScan = true; });
      // Lezione aperta (dallo scanner o altrove) → lettore a pezzetti (o scelta 4 modi se appena scansionata)
      window.addEventListener('am:lesson-open', e => {
        if (!K.enabled || window.__vsView === 'summary') return;   // 1.0.11: «Scrivi il riassunto» apre il laboratorio, non riavvia la lezione
        const wantQuiz = window.__vsView === 'quiz';   // 42.9f: «Verifica» dal percorso apre solo le domande
        setTimeout(() => {
          const ml = $('modal-lesson'); if (ml) ml.classList.remove('open');
          const ms = $('modal-scan'); if (ms) ms.classList.remove('open');
          const sc = $('scan-cam'); if (sc) { const x = sc.querySelector('[data-c="cancel"]'); if (x) x.click(); else sc.remove(); }   // 41.35
          hush();
          const L = e.detail;
          if (freshFromScan && L && !wantQuiz) {
            freshFromScan = false;
            verifyOnly = false; P = null;
            go('choose4', L);
            return;
          }
          freshFromScan = false;
          verifyOnly = wantQuiz; P = null; go('player', L);
        }, 0);
      });
      // Logo → Modalità Bambini
      const logo = document.querySelector('.brand-logo');
      if (logo) { logo.style.cursor = 'pointer'; logo.title = 'Apri la Modalità Bambini'; logo.addEventListener('click', () => setKids(true)); }
      // Riquadro nel menu Esporta e impostazioni
      const exBody = document.querySelector('#modal-export .modal-body');
      if (exBody) {
        const box = document.createElement('div');
        box.className = 'form-group';
        box.style.cssText = 'background:#fff9db;padding:12px;border-radius:10px;border:1px solid #ffe066;';
        box.innerHTML = `<label style="color:#7c5e00;">Modalità Bambini (ADHD e DOP)</label>
          <p class="hint-text" style="margin:0 0 8px 0;">Interfaccia semplice con lezioni a pezzetti, stelle, timer visivo, pause di movimento, angolo calma e Area genitori.</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;"><button class="btn btn-primary" id="btn-kids-on">Apri Modalità Bambini</button><button class="btn" id="btn-kids-pin">Azzera codice genitori</button></div>`;
        exBody.insertBefore(box, exBody.firstChild);
        $('btn-kids-on').onclick = () => { $('modal-export').classList.remove('open'); setKids(true); };
        $('btn-kids-pin').onclick = () => { K.pin = ''; save(); toast('Codice rimosso: impostatene uno nuovo dall\'Area genitori'); };
      }
      $('k-top-buddy').onclick = () => { sfx.tap(); go('buddy'); };   // 41.19: il compagno in alto apre «Il mio compagno», dove si può cambiare compagno e Tutor
      $('k-top-read').onclick = () => {
        const c = P && cur === 'player' ? P.chunks[P.i] : null;
        if (c && c.t === 'learn') return say(c.text);
        if (c && c.t === 'quiz') return say(c.d.question);
        readPage();
      };
      // Aggiorna quando cambia lo stato altrove
      window.addEventListener('am:lesson', () => { if (K.enabled && cur === 'lessons') go('lessons'); });
      { const again = () => { if (K.enabled && cur === 'home' && K.onboarded && window.VSCore) go('home'); }; if (document.readyState === 'complete') setTimeout(again, 0); else window.addEventListener('load', () => setTimeout(again, 50)); }   // 41.16: all'avvio il core del percorso può caricarsi dopo la Home Bambini
      window.addEventListener('vs:lesson-changed', () => { if (K.enabled && cur === 'home' && K.onboarded) setTimeout(() => { if (cur === 'home') go('home'); }, 60); });   // 41.16: il percorso in Home si aggiorna da solo
      setInterval(() => { if (K.enabled) paintTimer(); }, 5000);

      // 42.9h: «Verifica» di una lezione SENZA domande. Prima passava al Tutor, che nei Bambini è il lettore: si rivedeva il testo.
      // Ora: domande fatte con le parole chiave della lezione (almeno 3 con definizione), altrimenti un avviso chiaro.
      function termQuestions(L) {
        const cut = t => { t = String(t).replace(/\s+/g, ' ').trim(); return t.length > 120 ? t.slice(0, 117).replace(/\s+\S*$/, '') + '…' : t; };
        const terms = (L.keyTerms || []).filter(k => k && k.term && k.definition && String(k.definition).trim().length > 3);
        const uniq = []; terms.forEach(k => { if (!uniq.some(u => u.definition === k.definition)) uniq.push(k); });
        if (uniq.length < 3) return [];
        const mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
        return mix(uniq).slice(0, 5).map(k => {
          const wrong = mix(uniq.filter(o => o !== k)).slice(0, 2).map(o => cut(o.definition));
          const right = cut(k.definition);
          const options = mix([right, ...wrong]);
          return { question: 'Che cosa significa «' + k.term + '»?', options, answer: options.indexOf(right), explanation: k.term + ': ' + right, type: 'Parole della lezione' };
        });
      }
      function verifyNoQuiz(id) {
        const L = lessons().find(x => x.id === id) || (window.VSCore && window.VSCore.lesson(id));
        if (!L || (L.quiz || []).length) return false;   // con le domande della lezione si va per la strada normale
        const qs = termQuestions(L);
        if (!qs.length) { toast('Questa lezione non ha ancora domande per la verifica. Prova «Ripasso» o «Studia».'); return true; }
        try { window.VSShell && window.VSShell.hideLayers(); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)}
        if (!K.enabled) setKids(true);
        verifyOnly = true; P = null; go('player', Object.assign({}, L, { quiz: qs }));
        return true;
      }
      window.AlgorKids = { study(id) { const L = lessons().find(x => x.id === id) || (window.VSCore && window.VSCore.lesson(id)); if (!L) return false; try { window.VSShell && window.VSShell.hideLayers(); } catch(_e){window.VSLog&&VSLog.warn('kids',_e)} if (!K.enabled) setKids(true); go('player', L); return true; }, open: () => setKids(true), close: () => setKids(false), go, get screen() { return cur; }, addStars, get state() { return K; }, buddyFace, stageOf, nextStage, say, hush };
      window.AlgorKids.verify = verifyNoQuiz;
      applySettings();
      if (K.enabled) { document.body.classList.add('kids-on'); startWalkSense(); go('home'); }
    })();
