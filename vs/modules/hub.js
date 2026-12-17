/* Vortex Study v25 — modulo: Studio Hub: progressi, ripasso SRS (Leitner), Pomodoro, diario */
/**
     * ============================================================================
     * 13. STUDIO HUB — Progressi & badge, Ripasso SRS, Pomodoro, Diario compiti,
     *     Interrogazione orale, Stampa lezione, Dettatura vocale
     * ============================================================================
     */
    (function setupStudioHub() {
      const HUB_KEY = 'algormind_hub_v1';
      const CARDS_KEY = 'algormind_cards_v1';
      const DIARY_KEY = 'algormind_diary_v1';
      const SUBJ = window.AlgorScanner.SUBJECTS;
      const $ = id => document.getElementById(id);
      const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
      const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn(e); } };
      const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const addDays = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
      const subjOptions = (withAll) => (withAll ? '<option value="">Tutte le materie</option>' : '') +
        Object.entries(SUBJ).map(([k, s]) => `<option value="${k}">${s.icon} ${s.name}</option>`).join('') + (withAll ? '' : '<option value="altro">📌 Altro</option>');
      const subjName = k => SUBJ[k] ? `${SUBJ[k].icon} ${SUBJ[k].name}` : '📌 Altro';

      // ------------------------------------------------------------------
      // Stato progressi
      // ------------------------------------------------------------------
      const hub = Object.assign({ xp: 0, days: {}, quiz: {}, badges: [], pomodoros: 0, cardsReviewed: 0, homeworkDone: 0, bestOral: 0, perfectQuiz: 0, orals: 0 }, load(HUB_KEY, {}));
      let cards = load(CARDS_KEY, []);
      let diary = load(DIARY_KEY, []);
      const saveHub = () => store(HUB_KEY, hub);
      const saveCards = () => { store(CARDS_KEY, cards); updateHeaderBadge(); };
      const saveDiary = () => { store(DIARY_KEY, diary); updateHeaderBadge(); };

      const LEVELS = ['Apprendista', 'Curioso', 'Esploratore', 'Studioso', 'Ricercatore', 'Esperto', 'Maestro', 'Saggio', 'Genio', 'Leggenda'];
      const levelFromXp = xp => { let lvl = 1; while (xp >= 50 * lvl * (lvl + 1)) lvl++; return lvl; };
      const xpForLevel = lvl => 50 * (lvl - 1) * lvl;

      function today() {
        const k = dayKey();
        hub.days[k] = hub.days[k] || { min: 0, xp: 0 };
        return hub.days[k];
      }

      function xpPop(text) {
        document.querySelectorAll('.xp-pop').forEach(x => x.remove());
        const el = document.createElement('div');
        el.className = 'xp-pop'; el.textContent = text;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 2800);
      }

      function addXp(n, reason) {
        const before = levelFromXp(hub.xp);
        hub.xp += n; today().xp += n;
        saveHub();
        const after = levelFromXp(hub.xp);
        xpPop(`+${n} XP${reason ? ' · ' + reason : ''}`);
        if (after > before) setTimeout(() => VSApp.toast(`Livello ${after} raggiunto: ${LEVELS[Math.min(after - 1, LEVELS.length - 1)]}`), 600);
        checkBadges();
        if ($('modal-hub').classList.contains('open')) renderStats();
      }

      function addMinutes(n) { today().min += n; saveHub(); }

      function streak() {
        let s = 0, d = new Date();
        const active = k => hub.days[k] && (hub.days[k].min > 0 || hub.days[k].xp > 0);
        if (!active(dayKey(d))) d = addDays(-1, d);
        while (active(dayKey(d))) { s++; d = addDays(-1, d); }
        return s;
      }

      // ------------------------------------------------------------------
      // Badge
      // ------------------------------------------------------------------
      const lessonsCount = () => window.AlgorScanner.getLessons().length;
      const subjectsStudied = () => new Set([...window.AlgorScanner.getLessons().map(l => l.subject), ...Object.keys(hub.quiz)]).size;
      const BADGES = [
        { id: 'first_lesson', ico: '📘', name: 'Prima lezione', desc: 'Crea la tua prima lezione dallo scanner', test: () => lessonsCount() >= 1 },
        { id: 'five_lessons', ico: '📚', name: 'Biblioteca', desc: 'Crea 5 lezioni', test: () => lessonsCount() >= 5 },
        { id: 'perfect', ico: '🎯', name: 'Centro perfetto', desc: 'Completa un quiz senza errori', test: () => hub.perfectQuiz >= 1 },
        { id: 'streak3', ico: '🔥', name: 'Costanza', desc: 'Studia 3 giorni di fila', test: () => streak() >= 3 },
        { id: 'streak7', ico: '🏆', name: 'Settimana d\'oro', desc: 'Studia 7 giorni di fila', test: () => streak() >= 7 },
        { id: 'cards50', ico: '🃏', name: 'Memoria d\'acciaio', desc: 'Ripassa 50 flashcard', test: () => hub.cardsReviewed >= 50 },
        { id: 'pomo1', ico: '🍅', name: 'Primo pomodoro', desc: 'Completa una sessione di studio', test: () => hub.pomodoros >= 1 },
        { id: 'pomo10', ico: '⏱️', name: 'Maratoneta', desc: 'Completa 10 sessioni Pomodoro', test: () => hub.pomodoros >= 10 },
        { id: 'multi', ico: '🌈', name: 'Tuttologo', desc: 'Studia almeno 5 materie diverse', test: () => subjectsStudied() >= 5 },
        { id: 'oral8', ico: '🎤', name: 'Interrogazione da 8', desc: 'Prendi almeno 8 in un\'interrogazione', test: () => hub.bestOral >= 8 },
        { id: 'hw10', ico: '✅', name: 'Compiti in ordine', desc: 'Completa 10 compiti del diario', test: () => hub.homeworkDone >= 10 },
        { id: 'lvl5', ico: '⭐', name: 'Livello 5', desc: 'Raggiungi il livello 5', test: () => levelFromXp(hub.xp) >= 5 }
      ];
      function checkBadges() {
        BADGES.forEach(b => {
          if (!hub.badges.includes(b.id) && b.test()) {
            hub.badges.push(b.id); saveHub();
            setTimeout(() => VSApp.toast(`Nuovo badge: ${b.ico} ${b.name}`), 900);
          }
        });
      }

      // ------------------------------------------------------------------
      // UI Hub
      // ------------------------------------------------------------------
      function openHub(pane = 'stats') {
        $('modal-hub').classList.add('open');
        switchHub(pane);
      }
      function switchHub(name) {
        document.querySelectorAll('.hub-tab').forEach(t => t.classList.toggle('active', t.dataset.hpane === name));
        document.querySelectorAll('.hub-pane').forEach(p => p.classList.toggle('active', p.id === 'hpane-' + name));
        document.querySelector('.hub-body').scrollTop = 0;
        renderTop();
        if (name === 'stats') renderStats();
        if (name === 'srs') renderSrs();
        if (name === 'diary') renderDiary();
      }

      function renderTop() {
        const lvl = levelFromXp(hub.xp);
        const a = xpForLevel(lvl), b = xpForLevel(lvl + 1);
        $('hub-level').textContent = lvl;
        $('hub-level-name').textContent = LEVELS[Math.min(lvl - 1, LEVELS.length - 1)];
        $('hub-xp-fill').style.width = Math.round(((hub.xp - a) / (b - a)) * 100) + '%';
        $('hub-xp-label').textContent = `${hub.xp} XP · mancano ${b - hub.xp} XP al livello ${lvl + 1}`;
        const st = streak();
        $('hub-streak').textContent = st;
        $('hub-streak').nextElementSibling.textContent = st === 1 ? '🔥 giorno di fila' : '🔥 giorni di fila';
        const due = dueCards().length;
        $('hub-due-tab').textContent = due ? `(${due})` : '';
        const open = diary.filter(d => !d.done).length;
        $('hub-diary-tab').textContent = open ? `(${open})` : '';
      }

      function renderStats() {
        renderTop();
        $('st-today').textContent = today().min;
        $('st-lessons').textContent = lessonsCount();
        const tot = Object.values(hub.quiz).reduce((s, q) => ({ c: s.c + q.c, t: s.t + q.t }), { c: 0, t: 0 });
        $('st-acc').textContent = tot.t ? Math.round((tot.c / tot.t) * 100) + '%' : '–';
        $('st-cards').textContent = hub.cardsReviewed;

        const days = [...Array(7)].map((_, i) => addDays(i - 6));
        const mins = days.map(d => hub.days[dayKey(d)]?.min || 0);
        const max = Math.max(30, ...mins);
        const names = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
        $('week-chart').innerHTML = days.map((d, i) => `
          <div class="week-col"><span class="week-val">${mins[i] || ''}</span>
          <div class="week-bar ${i === 6 ? 'today' : ''}" style="height:${(mins[i] / max) * 85}%"></div>
          <span class="week-day">${i === 6 ? 'Oggi' : names[d.getDay()]}</span></div>`).join('');

        const rows = Object.entries(hub.quiz).filter(([, q]) => q.t > 0).sort((a, b) => b[1].t - a[1].t);
        $('subj-stats').innerHTML = rows.length ? rows.map(([k, q]) => {
          const pct = Math.round((q.c / q.t) * 100);
          const col = pct >= 75 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
          return `<div class="subj-row"><span class="sr-name">${subjName(k)}</span><div class="sr-track"><div class="sr-fill" style="width:${pct}%;background:${col}"></div></div><span class="sr-pct">${pct}% · ${q.t} risp.</span></div>`;
        }).join('') : '<div class="empty-hint">Completa i quiz delle lezioni per vedere come vai in ogni materia.</div>';

        $('badge-grid').innerHTML = BADGES.map(b => {
          const ok = hub.badges.includes(b.id);
          return `<div class="badge-item ${ok ? 'unlocked' : 'locked'}"><div class="bi-ico">${b.ico}</div><b>${b.name}</b><span>${b.desc}</span></div>`;
        }).join('');
      }

      // ------------------------------------------------------------------
      // Ripasso con flashcard a ripetizione spaziata (sistema Leitner a 5 scatole)
      // ------------------------------------------------------------------
      const INTERVALS = [0, 1, 3, 7, 16, 35]; // giorni per scatola 0..5
      const dueCards = (subject) => {
        const now = Date.now();
        return cards.filter(c => c.due <= now && (!subject || c.subject === subject));
      };
      function addCard(front, back, subject, lessonId) {
        const f = front.trim(), b = back.trim();
        if (!f || !b) return false;
        if (cards.some(c => c.front.toLowerCase() === f.toLowerCase())) return false;
        cards.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), front: f, back: b, subject: subject || 'altro', box: 0, due: Date.now(), lessonId: lessonId || null, reps: 0 });
        return true;
      }
      // ---- 41.4: carte pensate bene. Domanda chiara, risposta breve, spiegazione separata; via i testi rovinati dalla lettura del libro.
      const squash = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
      function trimTo(t, max) {
        t = squash(t); if (t.length <= max) return t;
        const cut = t.slice(0, max), i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
        return i > max * 0.5 ? cut.slice(0, i + 1) : cut.replace(/\s+\S*$/, '') + '…';
      }
      const letterRatio = t => (String(t).match(/[A-Za-zÀ-ÿ]/g) || []).length / Math.max(1, String(t).length);
      function cardOk(f, b) {
        if (f.length < 8 || f.length > 240 || !b || b.length > 420) return false;
        if (/\.\.\.$|…$/.test(f)) return false;                          // domanda troncata
        if (letterRatio(f.replace(/_+/g, ' ')) < 0.6) return false;       // testo rovinato dall'OCR
        if (b.length > 12 && letterRatio(b) < 0.6) return false;
        if (/(.)\1{5,}/.test(f)) return false;
        return true;
      }
      // divide «risposta» e «spiegazione» (la risposta è il primo paragrafo, la spiegazione il resto)
      function cardParts(c) {
        const b = String((c && c.back) || ''), i = b.indexOf('\n\n');
        return { q: String((c && c.front) || ''), a: (i < 0 ? b : b.slice(0, i)).trim(), why: i < 0 ? '' : b.slice(i + 2).replace(/\s+/g, ' ').trim() };
      }
      function cardFromQuestion(q) {
        if (!q || !Array.isArray(q.options) || q.options.length < 2) return null;
        if (/_{3,}/.test(String(q.question || ''))) return null;   // 41.45: niente carte «Completa la frase»
        const ans = squash(q.options[q.answer]); if (!ans) return null;
        const raw = squash(q.question).replace(/^Completa:\s*/i, '').replace(/^["“«]\s*|\s*["”»]$/g, '');
        const expl = squash(q.explanation);
        let front, why = '';
        if (/_{3,}/.test(raw)) {
          front = 'Completa la frase: ' + raw;
          // la frase intera: dal libro (spiegazione) se contiene la risposta, altrimenti ricostruita
          why = expl && expl.toLowerCase().includes(ans.toLowerCase()) && !/^(è vero|è falso)/i.test(expl) ? expl : raw.replace(/_{3,}/, ans);
        } else {
          front = raw; if (!/[?:.!]$/.test(front)) front += '?';
          why = expl && expl.toLowerCase() !== ans.toLowerCase() ? expl : '';
        }
        why = trimTo(why, 220);
        return { front: front, back: trimTo(ans, 160) + (why ? '\n\n' + why : '') };
      }
      function cardsFromLesson(L) {
        let n = 0;
        (L.keyTerms || []).forEach(k => {
          const term = squash(k && k.term), def = trimTo(k && (k.definition || k.def), 260);
          if (!term || def.length < 8 || def.toLowerCase() === term.toLowerCase()) return;
          const front = `Che cosa significa «${term}»?`;
          if (cardOk(front, def) && addCard(front, def, L.subject, L.id)) n++;
        });
        (L.quiz || []).filter(q => q && q.options && q.options.length > 2).slice(0, 8).forEach(q => {
          const cd = cardFromQuestion(q);
          if (cd && cardOk(cd.front, cd.back) && addCard(cd.front, cd.back, L.subject, L.id)) n++;
        });
        if (n) saveCards();
        return n;
      }

      // v18.7: una risposta sbagliata al quiz diventa una flashcard (o, se esiste già, torna da ripassare subito).
      function markMissed(q, subject, lessonId) {
        const cd = cardFromQuestion(q); if (!cd || !cardOk(cd.front, cd.back)) return false;
        const plain = String(q.question || '').replace(/^Completa:\s*/, '').trim().toLowerCase();
        const old = cards.find(c => c.front.toLowerCase() === cd.front.toLowerCase() || c.front.toLowerCase() === plain);
        if (old) { old.box = 0; old.due = Date.now(); old.missed = (old.missed || 0) + 1; saveCards(); return true; }
        if (!addCard(cd.front, cd.back, subject, lessonId)) return false;
        cards[cards.length - 1].missed = 1; saveCards(); return true;
      }
      let srsQueue = [], srsIdx = 0;
      function renderSrs() {
        renderTop();
        const filter = $('srs-filter').value;
        const counts = [0, 0, 0, 0, 0, 0];
        cards.forEach(c => counts[Math.min(c.box, 5)]++);
        $('srs-boxes').innerHTML = counts.map((n, i) => `<span class="srs-box">${i === 0 ? 'Nuove' : 'Scatola ' + i}: ${n}</span>`).join('');
        srsQueue = dueCards(filter).sort((a, b) => a.box - b.box || a.due - b.due);
        srsIdx = 0;
        renderSrsCard();
        renderCardList();
      }
      function renderSrsCard() {
        const box = $('srs-session');
        if (!cards.length) {
          box.innerHTML = '<div class="empty-hint">Non hai ancora flashcard.<br>Si creano da sole quando prepari una lezione con lo Scanner, oppure puoi aggiungerle qui sotto.</div>';
          return;
        }
        if (srsIdx >= srsQueue.length) {
          const next = cards.filter(c => c.due > Date.now()).sort((a, b) => a.due - b.due)[0];
          box.innerHTML = `<div class="empty-hint">Hai finito il ripasso di oggi.<br>${next ? 'Prossima flashcard da ripassare: ' + new Date(next.due).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) : ''}</div>`;
          return;
        }
        const c = srsQueue[srsIdx];
        box.innerHTML = `
          <div style="font-size:12px;color:var(--text-muted);font-weight:600;margin-bottom:8px;">Carta ${srsIdx + 1} di ${srsQueue.length} · ${subjName(c.subject)}</div>
          <div class="flip-card" id="flip-card">
            <div class="flip-inner">
              <div class="flip-face flip-front"><span class="ff-tag">Domanda</span><div class="ff-text">${esc(c.front)}</div><span class="ff-hint">Tocca per girare la carta</span></div>
              <div class="flip-face flip-back"><span class="ff-tag">Risposta</span>${(() => { const P = cardParts(c); return `<div class="ff-q">${esc(P.q)}</div><div class="ff-text ff-ans">${esc(P.a)}</div>${P.why ? `<div class="ff-why">${esc(P.why)}</div>` : ''}`; })()}</div>
            </div>
          </div>
          <div class="srs-actions" id="srs-actions" style="margin-top:12px;visibility:hidden;">
            <button class="btn srs-again" data-g="0">Non la sapevo</button>
            <button class="btn srs-hard" data-g="1">Difficile</button>
            <button class="btn srs-good" data-g="2">La sapevo</button>
          </div>`;
        $('flip-card').addEventListener('click', () => { $('flip-card').classList.toggle('flipped'); $('srs-actions').style.visibility = 'visible'; });
        box.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => gradeCard(c, +b.dataset.g)));
      }
      function gradeCard(c, g) {
        const card = cards.find(x => x.id === c.id);
        if (g === 0) card.box = 0;
        else if (g === 1) card.box = Math.max(1, card.box);
        else card.box = Math.min(5, card.box + 1);
        const days = g === 0 ? 0 : INTERVALS[card.box];
        card.due = g === 0 ? Date.now() + 60 * 1000 : addDays(days).setHours(4, 0, 0, 0);
        card.reps++;
        hub.cardsReviewed++;
        saveCards(); saveHub();
        addXp(g === 2 ? 3 : 2);
        if (g === 0) srsQueue.push(card); // riproponi nella stessa sessione
        srsIdx++;
        renderSrsCard();
        renderTop();
      }
      function renderCardList() {
        const filter = $('srs-filter').value;
        const list = cards.filter(c => !filter || c.subject === filter);
        $('srs-total').textContent = list.length;
        $('srs-list').innerHTML = list.slice().reverse().map(c => `
          <div class="card-row"><span class="cr-front" title="${esc(c.front)}">${esc(c.front)}</span>
          <span class="cr-meta">${c.box === 0 ? 'nuova' : 'scatola ' + c.box}</span>
          <button class="icon-del" data-del="${c.id}" title="Elimina">✕</button></div>`).join('') || '';
        $('srs-list').querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
          cards = cards.filter(c => c.id !== b.dataset.del); saveCards(); renderSrs();
        }));
      }

      // ------------------------------------------------------------------
      // Pomodoro
      // ------------------------------------------------------------------
      const pomo = { mode: 'focus', remaining: 25 * 60, total: 25 * 60, running: false, timer: null, cycle: 0, endAt: 0, minuteAcc: 0 };
      const modeMin = m => +$(m === 'focus' ? 'pomo-focus-min' : m === 'short' ? 'pomo-short-min' : 'pomo-long-min').value || 25;
      function setPomoMode(m) {
        pomo.mode = m; pomo.running = false; clearInterval(pomo.timer);
        pomo.total = pomo.remaining = modeMin(m) * 60;
        document.querySelectorAll('.pomo-mode').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
        $('pomo-arc').setAttribute('stroke', m === 'focus' ? '#f97316' : '#10b981');
        renderPomo();
      }
      function renderPomo() {
        const m = Math.floor(pomo.remaining / 60), s = pomo.remaining % 60;
        $('pomo-time').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        $('pomo-label').textContent = pomo.mode === 'focus' ? (pomo.running ? 'Concentrazione' : 'Pronto a studiare') : 'Pausa';
        $('pomo-arc').setAttribute('stroke-dashoffset', (603.19 * (1 - pomo.remaining / pomo.total)).toFixed(1));
        $('pomo-start').textContent = pomo.running ? 'Pausa' : (pomo.remaining < pomo.total ? 'Riprendi' : 'Avvia');
        $('pomo-dots').innerHTML = [0, 1, 2, 3].map(i => `<span class="pomo-dot ${i < pomo.cycle % 4 || (pomo.cycle && pomo.cycle % 4 === 0 && pomo.mode === 'long') ? 'done' : ''}"></span>`).join('');
        document.title = pomo.running ? `${$('pomo-time').textContent} · ${pomo.mode === 'focus' ? 'Studio' : 'Pausa'} — Vortex Study` : 'Vortex Study — Mappe Concettuali & AI';
      }
      function beep() {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          [0, 0.35, 0.7].forEach(t => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.frequency.value = 880; o.type = 'sine';
            g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
            g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3);
            o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.32);
          });
        } catch(e){window.VSLog&&VSLog.warn('hub',e)}
      }
      function notify(msg) {
        if ('Notification' in window && Notification.permission === 'granted') { try { new Notification('Vortex Study', { body: msg }); } catch(e){window.VSLog&&VSLog.warn('hub',e)} }
      }
      function pomoTick() {
        pomo.remaining = Math.max(0, Math.round((pomo.endAt - Date.now()) / 1000));
        if (pomo.mode === 'focus') {
          pomo.minuteAcc++;
          if (pomo.minuteAcc >= 60) { pomo.minuteAcc = 0; addMinutes(1); }
        }
        if (pomo.remaining <= 0) {
          clearInterval(pomo.timer); pomo.running = false; beep();
          if (pomo.mode === 'focus') {
            pomo.cycle++; hub.pomodoros++; saveHub();
            addXp(25, 'sessione completata');
            notify('Sessione completata. Ora fai una pausa.');
            VSApp.toast('Sessione completata: tempo di una pausa');
            setPomoMode(pomo.cycle % 4 === 0 ? 'long' : 'short');
          } else {
            notify('Pausa finita. Si ricomincia a studiare.');
            VSApp.toast('Pausa finita: si ricomincia');
            setPomoMode('focus');
          }
          return;
        }
        renderPomo();
      }
      function togglePomo() {
        if (pomo.running) { pomo.running = false; clearInterval(pomo.timer); renderPomo(); return; }
        if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
        pomo.running = true; pomo.endAt = Date.now() + pomo.remaining * 1000;
        clearInterval(pomo.timer); pomo.timer = setInterval(pomoTick, 1000);
        renderPomo();
      }

      // Tempo di studio passivo: lezione aperta o ripasso (se il Pomodoro non sta già contando)
      setInterval(() => {
        if (document.hidden || (pomo.running && pomo.mode === 'focus')) return;
        const studying = $('modal-lesson').classList.contains('open') || ($('modal-hub').classList.contains('open') && $('hpane-srs').classList.contains('active'));
        if (studying) { addMinutes(1); }
      }, 60000);

      // ------------------------------------------------------------------
      // Diario compiti
      // ------------------------------------------------------------------
      function addDiary(subject, text, due, lessonId) {
        diary.push({ id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), subject, text: text.trim(), due, done: false, lessonId: lessonId || null });
      }
      function renderDiary() {
        renderTop();
        const view = $('diary-view').value;
        const t = dayKey();
        const list = diary.filter(d => view === 'all' || (view === 'done' ? d.done : !d.done))
          .sort((a, b) => (a.done - b.done) || a.due.localeCompare(b.due));
        $('diary-list').innerHTML = list.length ? list.map(d => {
          const cls = d.done ? 'done' : d.due < t ? 'overdue' : d.due === t ? 'today' : '';
          const dd = new Date(d.due + 'T12:00:00');
          const label = d.due === t ? 'Oggi' : d.due === dayKey(addDays(1)) ? 'Domani' : d.due < t ? 'Scaduto il ' + dd.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : dd.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
          return `<div class="diary-item ${cls}"><input type="checkbox" data-chk="${d.id}" ${d.done ? 'checked' : ''} aria-label="Completato" />
            <div class="di-main"><div class="di-text">${esc(d.text)}</div>
            <div class="di-meta"><span>${subjName(d.subject)}</span><span class="due-chip">${label}</span>${d.lessonId ? `<a href="#" data-open="${d.lessonId}" style="color:var(--primary);">Apri lezione</a>` : ''}${['matematica', 'fisica', 'chimica', 'scienze'].includes(d.subject) ? `<a href="#" data-lab="${d.id}" style="color:var(--primary);">🧮 Laboratorio</a>` : ''}</div></div>
            <button class="icon-del" data-del="${d.id}" title="Elimina">✕</button></div>`;
        }).join('') : `<div class="empty-hint">${view === 'done' ? 'Nessun compito completato.' : 'Nessun compito da fare. Aggiungine uno qui sopra oppure inviali dalla lezione con "Compiti nel diario".'}</div>`;
        $('diary-list').querySelectorAll('[data-chk]').forEach(cb => cb.addEventListener('change', () => {
          const d = diary.find(x => x.id === cb.dataset.chk);
          d.done = cb.checked;
          if (cb.checked && !d.rewarded) { d.rewarded = true; hub.homeworkDone++; saveHub(); addXp(15, 'compito fatto'); }
          saveDiary(); renderDiary();
        }));
        $('diary-list').querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { diary = diary.filter(x => x.id !== b.dataset.del); saveDiary(); renderDiary(); }));
        $('diary-list').querySelectorAll('[data-lab]').forEach(a => a.addEventListener('click', e => {
          e.preventDefault();
          const d = diary.find(x => x.id === a.dataset.lab); if (!d) return;
          const cands = (d.text.match(/[\d(√π][\d\s+\-−×x*÷\/^().,=π√]*[\d)]/g) || []).filter(s => /[+\-−×*÷\/^=]/.test(s)).sort((x, y) => y.length - x.length);
          $('modal-hub').classList.remove('open');
          if (window.AlgorMath) window.AlgorMath.open(cands[0] ? cands[0].trim() : '');
        }));
        $('diary-list').querySelectorAll('[data-open]').forEach(a => a.addEventListener('click', e => {
          e.preventDefault();
          const L = window.AlgorScanner.getLessons().find(x => x.id === a.dataset.open);
          if (L) { $('modal-hub').classList.remove('open'); window.AlgorScanner.openLesson(L); } else VSApp.toast('Lezione non più disponibile');
        }));
      }

      // ------------------------------------------------------------------
      // Badge numerico sul pulsante Studio
      // ------------------------------------------------------------------
      function updateHeaderBadge() {
        const t = dayKey();
        const n = dueCards().length + diary.filter(d => !d.done && d.due <= t).length;
        const el = $('hub-header-count');
        el.textContent = n > 99 ? '99+' : n;
        el.classList.toggle('show', n > 0);
      }

      // ------------------------------------------------------------------
      // Interrogazione orale con Prof. Leo
      // ------------------------------------------------------------------
      const STOP = new Set('alla alle allo agli dalla dalle dallo dagli della delle dello degli nella nelle nello negli sulla sulle sullo sugli anche come cosa sono erano essere stato stata questo questa questi queste quello quella quelli quelle loro molto molti molte più però perché quando dove mentre dopo prima ogni tutto tutti tutte infatti quindi inoltre poi cioè ancora sempre circa verso lungo intorno avere aveva avevano hanno viene vengono fatto fanno può possono'.split(' '));
      const contentWords = t => [...new Set(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !STOP.has(w)))];
      const stem = w => w.slice(0, Math.max(4, Math.min(6, w.length - 2)));

      const oral = { lesson: null, qs: [], idx: 0, grades: [], rec: null, recording: false };

      function buildOralQuestions(L) {
        const qs = [];
        (L.sections || []).slice(0, 4).forEach(s => qs.push({ q: `Parlami di "${s.title}". Cosa sai dirmi?`, expected: s.content }));
        (L.keyTerms || []).slice(0, 2).forEach(k => qs.push({ q: `Che cosa si intende per "${k.term}"?`, expected: k.definition }));
        if (qs.length < 3 && L.summary) qs.push({ q: `Riassumi con parole tue l'argomento "${L.topic}".`, expected: L.summary });
        return qs.slice(0, 5);
      }

      function renderOralIntro(L) {
        oral.lesson = L; oral.qs = buildOralQuestions(L); oral.idx = 0; oral.grades = [];
        const pane = $('pane-oral');
        if (!oral.qs.length) { pane.innerHTML = '<div class="empty-hint">La lezione è troppo breve per un\'interrogazione.</div>'; return; }
        const hasRec = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
        pane.innerHTML = `
          <div class="oral-stage"><div class="oral-avatar">👨‍🏫</div>
          <div class="oral-bubble">Pronto per l'interrogazione su <strong>${esc(L.topic)}</strong>? Ti farò ${oral.qs.length} domande. Puoi rispondere ${hasRec ? 'a voce con il microfono oppure scrivendo' : 'scrivendo'}: alla fine avrai il tuo voto in decimi.</div></div>
          <button class="btn btn-primary" id="oral-start" style="align-self:flex-start;">Inizia l'interrogazione</button>`;
        $('oral-start').addEventListener('click', () => askOral());
      }

      function speak(text) {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'it-IT';
        const v = window.speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith('it'));
        if (v) u.voice = v;
        window.speechSynthesis.speak(u);
      }

      function askOral() {
        const q = oral.qs[oral.idx];
        const hasRec = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
        $('pane-oral').innerHTML = `
          <div class="oral-progress">Domanda ${oral.idx + 1} di ${oral.qs.length}</div>
          <div class="oral-stage"><div class="oral-avatar">👨‍🏫</div><div class="oral-bubble">${esc(q.q)}</div></div>
          <textarea class="form-control oral-answer" id="oral-answer" placeholder="${hasRec ? 'Premi il microfono e parla, oppure scrivi qui la tua risposta...' : 'Scrivi qui la tua risposta...'}"></textarea>
          <div class="oral-ctrls">
            ${hasRec ? '<button class="btn mic-btn" id="oral-mic">🎤 Rispondi a voce</button>' : ''}
            <button class="btn" id="oral-repeat">🔁 Ripeti domanda</button>
            <button class="btn btn-primary" id="oral-submit">Consegna risposta</button>
          </div>
          <div class="oral-feedback" id="oral-feedback"></div>`;
        speak(q.q);
        if (hasRec) $('oral-mic').addEventListener('click', () => toggleDictation($('oral-answer'), $('oral-mic')));
        $('oral-repeat').addEventListener('click', () => speak(q.q));
        $('oral-submit').addEventListener('click', () => gradeOral());
      }

      async function gradeOral() {
        stopDictation();
        const q = oral.qs[oral.idx];
        const ans = $('oral-answer').value.trim();
        const btn = $('oral-submit');
        if (ans.length < 3) { VSApp.toast('Scrivi o detta almeno una frase'); return; }
        btn.disabled = true; btn.textContent = 'Il Prof sta valutando...';
        let grade = null, feedback = '';
        const key = window.AlgorAI.effectiveKey();
        if (key) {
          try {
            const prompt = `Sei un professore italiano gentile ma onesto. Valuta la risposta orale di uno studente.
Domanda: ${q.q}
Contenuto atteso (dal libro): ${q.expected}
Risposta dello studente: ${ans}
Restituisci SOLO JSON: {"voto": numero da 3 a 10 (anche mezzi voti), "feedback": "2-3 frasi: cosa va bene, cosa manca, un consiglio"}`;
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } })
            });
            if (res.ok) {
              const d = await res.json();
              const j = JSON.parse(d?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
              if (typeof j.voto === 'number') { grade = Math.max(3, Math.min(10, Math.round(j.voto * 2) / 2)); feedback = j.feedback || ''; }
            }
          } catch (e) { console.warn('Valutazione locale:', e); }
        }
        if (grade === null) {
          const exp = contentWords(q.expected);
          const orig = new Map(String(q.expected).split(/[^A-Za-zÀ-ÿ0-9]+/).map(w => [w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), w.toLowerCase()]));
          const show = w => orig.get(w) || w;
          const got = new Set(contentWords(ans).map(stem));
          const hit = exp.filter(w => got.has(stem(w)));
          const miss = exp.filter(w => !got.has(stem(w)));
          const target = Math.max(3, Math.min(8, Math.ceil(exp.length * 0.5)));
          const coverage = Math.min(1, hit.length / target);
          const lengthBonus = Math.min(1, contentWords(ans).length / 10);
          grade = Math.round((3 + coverage * 6 + lengthBonus) * 2) / 2;
          grade = Math.max(3, Math.min(10, grade));
          feedback = (hit.length ? `Hai citato concetti importanti: ${hit.slice(0, 5).map(show).join(', ')}. ` : 'Nella risposta mancano i concetti chiave del libro. ') +
            (miss.length && grade < 9 ? `Potevi parlare anche di: ${miss.slice(0, 5).map(show).join(', ')}.` : 'Risposta completa, complimenti.');
        }
        oral.grades.push(grade);
        const fb = $('oral-feedback');
        fb.className = 'oral-feedback show ' + (grade >= 7 ? 'good' : grade >= 6 ? 'mid' : 'low');
        fb.innerHTML = `<span class="oral-grade">${String(grade).replace('.', ',')}</span><strong>${grade >= 8 ? 'Molto bene' : grade >= 6 ? 'Sufficiente' : 'Da ripassare'}</strong><br>${esc(feedback)}`;
        speak(`${grade >= 8 ? 'Molto bene' : grade >= 6 ? 'Sufficiente' : 'Da ripassare'}. ${feedback}`);
        btn.disabled = false;
        btn.textContent = oral.idx + 1 < oral.qs.length ? 'Domanda successiva' : 'Vedi il voto finale';
        btn.onclick = null;
        btn.replaceWith(btn.cloneNode(true));
        $('oral-submit').addEventListener('click', () => { oral.idx++; oral.idx < oral.qs.length ? askOral() : finishOral(); });
      }

      function finishOral() {
        const avg = oral.grades.reduce((a, b) => a + b, 0) / oral.grades.length;
        const final = Math.round(avg * 2) / 2;
        hub.orals++; hub.bestOral = Math.max(hub.bestOral, final); saveHub();
        const subj = oral.lesson.subject;
        hub.quiz[subj] = hub.quiz[subj] || { c: 0, t: 0 };
        addXp(Math.round(final * 5), 'interrogazione');
        const msg = final >= 9 ? 'Eccellente, sei preparatissimo.' : final >= 7 ? 'Bravo, conosci bene l\'argomento.' : final >= 6 ? 'Sufficiente: ripassa le parti più deboli.' : 'Serve ancora un po\' di studio: rileggi la lezione e riprova.';
        $('pane-oral').innerHTML = `
          <div class="oral-final"><span style="font-size:13px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Voto finale</span><b>${String(final).replace('.', ',')}</b><div style="margin-top:6px;">${msg}</div></div>
          <div style="font-size:13px;color:var(--text-muted);">Voti delle singole domande: ${oral.grades.map(g => String(g).replace('.', ',')).join(' · ')}</div>
          <button class="btn btn-primary" id="oral-again" style="align-self:flex-start;">Ripeti l'interrogazione</button>`;
        speak(`Il tuo voto finale è ${Number.isInteger(final) ? final : Math.floor(final) + ' e mezzo'}. ${msg}`);
        $('oral-again').addEventListener('click', () => renderOralIntro(oral.lesson));
      }

      // ------------------------------------------------------------------
      // Dettatura vocale (Speech Recognition)
      // ------------------------------------------------------------------
      let dict = { rec: null, target: null, btn: null, base: '' };
      function stopDictation() {
        if (dict.w) { try { dict.w.finish(); } catch (e) { /* */ } dict.w = null; }
        if (dict.rec) { try { dict.rec.stop(); } catch(e){window.VSLog&&VSLog.warn('hub',e)} }
        if (dict.btn) dict.btn.classList.remove('recording');
        dict.rec = null;
      }
      // 1.0.35: dettatura con Whisper (Groq) dal server personale: funziona anche dove il riconoscimento del browser manca o e' instabile (iPhone, Firefox).
      // Registra finche' non smetti di parlare (o tocchi di nuovo il microfono), poi trascrive in italiano. Se il server non risponde, si usa il browser.
      async function whisperDictation(target, btn, onFinal, fallback) {
        if (dict.w && dict.btn === btn) { try { dict.w.finish(); } catch (e) { /* */ } return; }
        stopDictation();
        let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); }
        catch (e) { VSApp.toast('Consenti l\'uso del microfono per dettare'); return; }
        const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)) || '';
        const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
        const parts = []; mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
        let an = null, src = null, buf = null, timer = null, spoke = false, closed = false;
        const ac0 = dict.ac;
        try { const C = window.AudioContext || window.webkitAudioContext; let ac = ac0; if (C && !ac) ac = new C(); if (ac) { if (ac.state === 'suspended') await ac.resume().catch(() => { }); if (ac.state === 'running') { an = ac.createAnalyser(); an.fftSize = 1024; src = ac.createMediaStreamSource(stream); src.connect(an); buf = new Uint8Array(an.fftSize); } dict.ac = ac; } } catch (e) { an = null; }
        const t0 = Date.now(); let last = t0, floor = 0, nf = 0;
        const finish = (discard) => {
          if (closed) return; closed = true; clearInterval(timer); try { src && src.disconnect(); } catch (e) { /* */ }
          btn.classList.remove('recording'); dict.w = null;
          mr.onstop = async () => {
            stream.getTracks().forEach(t => t.stop());
            if (discard || !parts.length) return;
            const type = (mr.mimeType || mime || 'audio/webm').split(';')[0];
            VSApp.toast('Trascrivo…');
            try {
              const j = await window.AlgorAI.whisper(new Blob(parts, { type }), /mp4/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm', 'it', 'Dettatura di una domanda o di un appunto scolastico in italiano.');
              if (j.nospeech || j.suspect || !String(j.text || '').trim()) { VSApp.toast('Non ho sentito nulla: riprova'); }
              else { target.value = (target.value ? target.value.trim() + ' ' : '') + j.text.trim(); target.dispatchEvent(new Event('input', { bubbles: true })); if (onFinal) onFinal(); }
            } catch (e) { if (fallback) fallback(); else VSApp.toast('Dettatura non riuscita: ' + e.message); }
          };
          try { mr.state !== 'inactive' ? mr.stop() : mr.onstop(); } catch (e) { mr.onstop(); }
        };
        dict = { rec: null, w: { finish: () => finish(false) }, target, btn, base: '', ac: dict.ac };
        btn.classList.add('recording'); mr.start(250);
        timer = setInterval(() => {
          const now = Date.now();
          if (an) {
            an.getByteTimeDomainData(buf); let sum = 0; for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
            const rms = Math.sqrt(sum / buf.length);
            if (now - t0 < 500) { floor += rms; nf++; return; }
            if (rms > Math.max((floor / Math.max(nf, 1)) * 2.8, 0.02)) { spoke = true; last = now; }
            if (spoke && now - last > 1800) finish(false); else if (!spoke && now - t0 > 9000) finish(true);
          }
          if (now - t0 > 60000) finish(false);
        }, 80);
      }
      function toggleDictation(target, btn, onFinal) {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (window.AlgorAI && window.AlgorAI.whisperReady && window.AlgorAI.whisperReady()) return whisperDictation(target, btn, onFinal, SR ? () => { toggleDictationBrowser(target, btn, onFinal); } : null);
        return toggleDictationBrowser(target, btn, onFinal);
      }
      function toggleDictationBrowser(target, btn, onFinal) {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { VSApp.toast('Dettatura non supportata da questo browser'); return; }
        if (dict.rec && dict.btn === btn) { stopDictation(); return; }
        stopDictation();
        const rec = new SR();
        rec.lang = 'it-IT'; rec.interimResults = true; rec.continuous = !onFinal;
        dict = { rec, target, btn, base: target.value ? target.value.trim() + ' ' : '' };
        let finalText = '';
        rec.onresult = e => {
          let interim = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' ';
            else interim += e.results[i][0].transcript;
          }
          target.value = dict.base + finalText + interim;
        };
        rec.onend = () => { btn.classList.remove('recording'); if (onFinal && target.value.trim()) onFinal(); if (dict.rec === rec) dict.rec = null; };
        rec.onerror = ev => { if (ev.error === 'not-allowed') VSApp.toast('Consenti l\'uso del microfono per dettare'); };
        btn.classList.add('recording');
        try { rec.start(); } catch (e) { btn.classList.remove('recording'); }
      }

      // Microfono nel modulo domande del Tutor
      (function addTutorMic() {
        const form = $('tutor-ask-form');
        if (!form || !(window.SpeechRecognition || window.webkitSpeechRecognition || (window.AlgorAI && window.AlgorAI.whisperReady && window.AlgorAI.whisperReady()))) return;
        const mic = document.createElement('button');
        mic.type = 'button'; mic.className = 'tutor-mic-btn'; mic.title = 'Fai la domanda a voce';
        mic.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>';
        form.insertBefore(mic, form.querySelector('.tutor-ask-submit'));
        mic.addEventListener('click', () => toggleDictation($('tutor-ask-input'), mic, () => form.requestSubmit()));
      })();

      // ------------------------------------------------------------------
      // Stampa / PDF della lezione (con quiz e soluzioni)
      // ------------------------------------------------------------------
      async function printLesson(L) {
        const IM = window.AlgorImages ? await window.AlgorImages.forPrint(L).catch(() => null) : null;
        const pf = v => window.AlgorImages ? window.AlgorImages.pfig(v) : '';
        const s = SUBJ[L.subject];
        let h = `<h1>${esc(L.topic)}</h1><div class="p-sub">${s ? s.name : ''} · Vortex Study · ${new Date().toLocaleDateString('it-IT')}</div>`;
        h += `<p><em>${esc(L.intro)}</em></p><h2>Lezione</h2>${pf(IM && IM.topic)}`;
        L.sections.forEach((x, i) => { h += `<h3>${i + 1}. ${esc(x.title)}</h3>${pf(IM && IM.sec[i])}<p>${esc(x.content)}</p>`; });
        if (L.keyTerms?.length) h += `<h2>Parole chiave</h2><ul>${L.keyTerms.map(k => `<li><strong>${esc(k.term)}</strong>: ${esc(k.definition)}</li>`).join('')}</ul>`;
        if (L.anecdotes?.length || L.curiosities?.length) h += `<h2>Aneddoti e curiosità</h2><ul>${[...(L.anecdotes || []), ...(L.curiosities || [])].map(a => `<li><strong>${esc(a.title)}</strong>: ${esc(a.text)}</li>`).join('')}</ul>`;
        if (L.homeworkTips?.length) h += `<h2>Il compito</h2><ul>${L.homeworkTips.map(t => typeof t === 'string' ? `<li>${esc(t)}</li>` : `<li><strong>${esc(t.task)}</strong><br>${esc(t.tip)}</li>`).join('')}</ul>`;
        if (L.quiz?.length) {
          h += `<h2>Verifica</h2>` + L.quiz.map((q, i) => `<div class="p-q"><strong>${i + 1}. ${esc(q.question)}</strong><br>${q.options.map((o, j) => `☐ ${String.fromCharCode(65 + j)}. ${esc(o)}`).join('<br>')}</div>`).join('');
          h += `<div class="p-answers"><h2>Soluzioni</h2><p>${L.quiz.map((q, i) => `${i + 1}: ${String.fromCharCode(65 + q.answer)}`).join(' · ')}</p></div>`;
        }
        $('print-area').innerHTML = h;
        if (IM && window.AlgorImages) await window.AlgorImages.waitImgs($('print-area'));
        document.body.classList.add('printing');
        const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
        window.addEventListener('afterprint', done);
        setTimeout(() => { window.print(); setTimeout(done, 1500); }, 60);
      }

      // ------------------------------------------------------------------
      // Collegamenti con lo Scanner (eventi)
      // ------------------------------------------------------------------
      window.addEventListener('am:lesson', e => {
        const L = e.detail;
        const n = cardsFromLesson(L);
        addXp(20, 'nuova lezione');
        if (n) setTimeout(() => VSApp.toast(`${n} flashcard aggiunte al ripasso`), 1200);
      });
      window.addEventListener('am:quiz', e => {
        const d = e.detail;
        if (!d.summary) {
          hub.quiz[d.subject] = hub.quiz[d.subject] || { c: 0, t: 0 };
          hub.quiz[d.subject].t++;
          if (d.correct) hub.quiz[d.subject].c++;
          saveHub();
          if (d.correct) addXp(10);
          else if (d.question && typeof d.question === 'object') markMissed(d.question, d.subject, d.lessonId);
        }
        if (d.done) {
          if (d.score === d.total) { hub.perfectQuiz++; saveHub(); addXp(30, 'quiz perfetto'); }
          checkBadges();
        }
      });
      window.addEventListener('am:lesson-open', e => { renderOralIntro(e.detail); });
      window.addEventListener('am:lesson-pane', e => { if (e.detail.pane !== 'oral') { stopDictation(); } });

      $('lesson-print').addEventListener('click', () => { const L = window.AlgorScanner.current; if (L) printLesson(L); });
      $('lesson-to-diary').addEventListener('click', () => {
        const L = window.AlgorScanner.current; if (!L) return;
        const tasks = (L.homeworkTips || []).map(t => typeof t === 'string' ? t : t.task).filter(Boolean);
        const due = dayKey(addDays(1));
        const list = tasks.length ? tasks : [`Studiare: ${L.topic}`];
        list.forEach(t => addDiary(L.subject, t, due, L.id));
        saveDiary();
        VSApp.toast(`${list.length} ${list.length === 1 ? 'compito aggiunto' : 'compiti aggiunti'} al diario per domani`);
      });

      // ------------------------------------------------------------------
      // Eventi UI
      // ------------------------------------------------------------------
      $('btn-open-hub').addEventListener('click', () => openHub(dueCards().length ? 'srs' : 'stats'));
      document.querySelectorAll('.hub-tab').forEach(t => t.addEventListener('click', () => switchHub(t.dataset.hpane)));
      $('srs-filter').innerHTML = subjOptions(true);
      $('srs-filter').addEventListener('change', renderSrs);
      $('srs-add-form').addEventListener('submit', e => {
        e.preventDefault();
        if (addCard($('srs-new-front').value, $('srs-new-back').value, $('srs-filter').value || 'altro')) {
          saveCards(); $('srs-new-front').value = ''; $('srs-new-back').value = ''; renderSrs(); VSApp.toast('Flashcard aggiunta');
        } else VSApp.toast('Flashcard già presente o incompleta');
      });

      document.querySelectorAll('.pomo-mode').forEach(b => b.addEventListener('click', () => setPomoMode(b.dataset.mode)));
      $('pomo-start').addEventListener('click', togglePomo);
      $('pomo-reset').addEventListener('click', () => setPomoMode(pomo.mode));
      $('pomo-skip').addEventListener('click', () => { pomo.endAt = Date.now(); if (!pomo.running) { pomo.running = true; } pomoTick(); });
      ['pomo-focus-min', 'pomo-short-min', 'pomo-long-min'].forEach(id => $(id).addEventListener('change', () => { if (!pomo.running) setPomoMode(pomo.mode); }));
      $('pomo-subject').innerHTML = subjOptions(false);

      $('diary-subject').innerHTML = subjOptions(false);
      $('diary-due').value = dayKey(addDays(1));
      $('diary-form').addEventListener('submit', e => {
        e.preventDefault();
        addDiary($('diary-subject').value, $('diary-text').value, $('diary-due').value);
        saveDiary(); $('diary-text').value = ''; renderDiary();
      });
      $('diary-view').addEventListener('change', renderDiary);
      $('diary-clear-done').addEventListener('click', () => { diary = diary.filter(d => !d.done); saveDiary(); renderDiary(); });

      $('hub-export').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ hub, cards, diary, lessons: window.AlgorScanner.getLessons(), exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `algormind_progressi_${dayKey()}.json`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      $('hub-import').addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        try {
          const d = JSON.parse(await f.text());
          if (d.hub) Object.assign(hub, d.hub);
          if (Array.isArray(d.cards)) cards = d.cards;
          if (Array.isArray(d.diary)) diary = d.diary;
          if (Array.isArray(d.lessons)) localStorage.setItem('algormind_lessons_v1', JSON.stringify(d.lessons));
          saveHub(); saveCards(); saveDiary(); switchHub('stats'); VSApp.toast('Progressi importati');
        } catch { VSApp.toast('File non valido'); }
        e.target.value = '';
      });
      $('hub-reset').addEventListener('click', () => {
        if (!confirm('Vuoi davvero azzerare XP, badge, statistiche e flashcard? Le lezioni e il diario restano.')) return;
        Object.assign(hub, { xp: 0, days: {}, quiz: {}, badges: [], pomodoros: 0, cardsReviewed: 0, homeworkDone: 0, bestOral: 0, perfectQuiz: 0, orals: 0 });
        cards = []; saveHub(); saveCards(); switchHub('stats');
      });

      setPomoMode('focus');
      updateHeaderBadge();
      setInterval(updateHeaderBadge, 60000);
      checkBadges();
      window.AlgorHub = { cardParts, addXp, addMinutes, openHub, cardsFromLesson, markMissed, addCard: (f,b,s,l)=>addCard(f,b,s,l), saveDiary: () => saveDiary(), saveCards: () => saveCards(), dueCards: () => dueCards(), gradeCard: (c, g) => { const card = cards.find(x => x.id === c.id); if (!card) return; if (g === 0) card.box = 0; else card.box = Math.min(5, card.box + 1); card.due = g === 0 ? Date.now() + 60000 : addDays(INTERVALS[card.box]).setHours(4, 0, 0, 0); card.reps++; hub.cardsReviewed++; saveCards(); saveHub(); }, get state() { return { hub, cards, diary }; } };
    })();
