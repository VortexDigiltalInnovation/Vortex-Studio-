/* Vortex Study v25 — modulo: Archivio lezioni ed editor della lezione */
// =====================================================================
    // MODULO 16 · Archivio lezioni (materie e unità) + editor della lezione
    // =====================================================================
    (function setupLessonLibrary() {
      const $ = id => document.getElementById(id);
      const S = () => window.AlgorScanner;
      const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const toast = m => ((window.VSApp && typeof VSApp.toast === 'function') ? VSApp.toast(m) : console.log(m));
      const clone = o => JSON.parse(JSON.stringify(o));
      const NOUNIT = '\u0000';

      // ---------------- Annulla (eliminazioni e unioni) ----------------
      let undoSnap = null, undoTimer = null;
      function snapshot() { return clone(S().getLessons()); }
      function offerUndo(text, snap) {
        undoSnap = snap;
        $('lib-undo-text').textContent = text;
        $('lib-undo').classList.add('show');
        clearTimeout(undoTimer);
        undoTimer = setTimeout(() => { $('lib-undo').classList.remove('show'); undoSnap = null; }, 7000);
      }
      $('lib-undo-btn').addEventListener('click', () => {
        if (!undoSnap) return;
        S().storeLessons(undoSnap); undoSnap = null;
        $('lib-undo').classList.remove('show');
        window.dispatchEvent(new CustomEvent('am:lessons-changed'));
        if ($('modal-lib').classList.contains('open')) render();
        toast('Ripristinato');
      });
      function removeLesson(id) {
        const snap = snapshot();
        const L = S().deleteLesson(id);
        if (L) offerUndo(`Lezione "${String(L.topic).slice(0, 40)}" eliminata`, snap);
        return L;
      }

      // ---------------- Archivio ----------------
      const lib = { checked: new Set() };
      function subjName(k) { const s = S().SUBJECTS[k]; return s ? s.icon + ' ' + s.name : '📘 Altro'; }
      function open() {
        const sel = $('lib-subject');
        const subs = [...new Set(S().getLessons().map(l => l.subject))];
        sel.innerHTML = `<option value="">Tutte le materie</option>` + subs.map(k => `<option value="${k}">${esc(subjName(k))}</option>`).join('');
        lib.checked.clear();
        render();
        $('modal-lib').classList.add('open');
      }
      // ---------------- Riscrittura con l'AI gratuita ----------------
      const isLocal = l => /locale/i.test(l.engine || '') && (l.sourceText || '').trim().length >= 15;
      const up = { running: false, stop: false, done: 0, total: 0, fail: 0, cur: '' };
      async function rewriteOne(L) {
        const run = () => S().buildLesson(L.sourceText, L.subject, L.topic, true);
        const p = window.AlgorAI && window.AlgorAI.provider();
        const N = p ? await run() : await window.AlgorAI.withProvider('cloud', run);
        const fresh = S().getLessons().find(x => x.id === L.id) || L;
        const M = { ...N, id: fresh.id, topic: fresh.topic || N.topic, unit: fresh.unit || '', createdAt: fresh.createdAt, updatedAt: Date.now(), sourceText: fresh.sourceText, ocrEngine: fresh.ocrEngine, pages: fresh.pages, rewritten: true };
        try { await S().qualityGate(M, M.sourceText); } catch (e) { console.warn(e); }   // 41.90: controllo coerenza, temi, ripetizioni e foto
        S().saveLesson(M, false);
        return M;
      }
      function renderUpgrade() {
        const box = $('lib-upgrade');
        const n = S().getLessons().filter(isLocal).length;
        if (!up.running && !n) { box.style.display = 'none'; return; }
        box.style.display = 'flex';
        if (up.running) {
          const left = up.total - up.done;
          box.innerHTML = `<div><b>Riscrivo le lezioni con l'AI gratuita…</b> ${up.done} di ${up.total}${up.cur ? ' · ora: ' + esc(up.cur) : ''}</div>
            <div class="lu-bar"><i style="width:${Math.round(up.done / up.total * 100)}%"></i></div>
            <div class="lu-row"><span class="hint-text" style="flex:1;">Il servizio gratuito accetta una richiesta ogni 45 secondi circa: mancano circa ${Math.max(1, Math.round(left * 0.9))} minuti. Puoi continuare a usare l'app, ma tienila aperta.</span><button class="btn lib-small-btn" id="lu-stop">Ferma</button></div>`;
          $('lu-stop').onclick = () => { up.stop = true; $('lu-stop').disabled = true; $('lu-stop').textContent = 'Mi fermo dopo questa'; };
        } else {
          box.innerHTML = `<div><b>${n === 1 ? '1 lezione è stata fatta' : n + ' lezioni sono state fatte'} con il motore semplice.</b> L'AI gratuita può riscriverle partendo dal testo del libro, in modo più chiaro e fedele. Unità, titoli e posizione restano uguali.</div>
            <div class="lu-row"><button class="btn btn-scan lib-small-btn" id="lu-go">🔄 Riscrivi ${n === 1 ? 'la lezione' : 'tutte'} con l'AI gratuita</button><span class="hint-text">circa ${Math.max(1, Math.round(n * 0.9))} min</span></div>`;
          $('lu-go').onclick = () => rewriteAll();
        }
      }
      async function rewriteAll(ids) {
        if (up.running) return;
        if (navigator.onLine === false) { toast('Serve internet per usare l\'AI gratuita'); return; }
        const list = S().getLessons().filter(l => ids ? ids.includes(l.id) : isLocal(l));
        if (!list.length) return;
        Object.assign(up, { running: true, stop: false, done: 0, total: list.length, fail: 0, cur: '' });
        const refresh = () => { if ($('modal-lib').classList.contains('open')) { renderUpgrade(); render(); } };
        refresh();
        for (const L of list) {
          if (up.stop) break;
          up.cur = L.topic; refresh();
          try { await rewriteOne(L); } catch (e) { console.warn(e); up.fail++; if (up.fail >= 2 && up.done === 0) { toast('L\'AI gratuita adesso non risponde. Riprova tra qualche minuto.'); break; } }
          up.done++; refresh();
        }
        const ok = up.done - up.fail;
        up.running = false; up.cur = ''; refresh();
        toast(ok ? `${ok === 1 ? '1 lezione riscritta' : ok + ' lezioni riscritte'} con l'AI${up.fail ? ` (${up.fail} non riuscite, riprova più tardi)` : ''}` : 'Nessuna lezione riscritta: riprova più tardi');
        const cur = S().current;
        if (cur && $('modal-lesson').classList.contains('open') && list.some(l => l.id === cur.id)) { const F = S().getLessons().find(x => x.id === cur.id); if (F) S().openLesson(F); }
      }
      window.addEventListener('am:lesson-open', e => {
        const L = e.detail; if (!L || !isLocal(L)) return;
        const pane = $('pane-lesson'); if (!pane || pane.querySelector('.lesson-upgrade')) return;
        const d = document.createElement('div'); d.className = 'lesson-upgrade';
        d.innerHTML = `<span>Questa lezione è stata fatta con il motore semplice. L'AI gratuita può riscriverla dal testo del libro, più chiara e fedele.</span><button class="btn btn-scan lib-small-btn">🔄 Riscrivi con l'AI</button>`;
        d.querySelector('button').onclick = async ev => {
          const b = ev.currentTarget; b.disabled = true; b.innerHTML = '<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> Riscrivo… (fino a 1 minuto)';
          try { const M = await rewriteOne(L); toast('Lezione riscritta con l\'AI'); if (S().current && S().current.id === L.id) S().openLesson(M); }
          catch (err) { toast('L\'AI gratuita adesso non risponde. Riprova tra poco.'); b.disabled = false; b.textContent = '🔄 Riscrivi con l\'AI'; }
        };
        pane.prepend(d);
      });

      function render() {
        renderUpgrade();
        const q = $('lib-search').value.trim().toLowerCase();
        const fs = $('lib-subject').value;
        const all = S().getLessons().filter(l => (!fs || l.subject === fs) && (!q || (l.topic + ' ' + (l.unit || '') + ' ' + (l.summary || '')).toLowerCase().includes(q)));
        if (!all.length) {
          $('lib-list').innerHTML = `<div class="lib-empty"><div class="lib-empty-ico" aria-hidden="true">◈</div><b>Nessuna lezione qui</b><p>${S().getLessons().length ? 'Prova a cambiare filtro o ricerca.' : 'Scansiona una pagina del libro per creare la prima lezione.'}</p></div>`;
          return;
        }
        const bySub = new Map();
        all.forEach(l => { if (!bySub.has(l.subject)) bySub.set(l.subject, new Map()); const m = bySub.get(l.subject); const u = l.unit || NOUNIT; if (!m.has(u)) m.set(u, []); m.get(u).push(l); });
        let h = '';
        bySub.forEach((units, sk) => {
          const n = [...units.values()].reduce((a, b) => a + b.length, 0);
          h += `<div class="lib-subj"><div class="lib-subj-label">MATERIA</div><h3>${esc(subjName(sk))} <small>${n === 1 ? '1 lezione' : n + ' lezioni'}</small></h3>`;
          const keys = [...units.keys()].sort((a, b) => a === NOUNIT ? 1 : b === NOUNIT ? -1 : a.localeCompare(b, 'it', { numeric: true }));
          keys.forEach(u => {
            const list = units.get(u).slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
            const nu = u === NOUNIT;
            h += `<div class="lib-unit ${nu ? 'nounit' : ''}" data-sub="${sk}" data-unit="${esc(nu ? '' : u)}">
              <div class="lib-unit-head"><b>${nu ? 'Senza unità' : esc(u)}<small>${list.length === 1 ? '1 lezione' : list.length + ' lezioni'}</small></b>
              ${list.length > 1 ? `<button class="btn lib-small-btn" data-merge>Unisci</button>` : ''}
              ${nu ? '' : `<button class="lib-ico-btn" data-rename title="Rinomina unità" aria-label="Rinomina unità">✏️</button>`}</div>
              ${list.map(l => {
                let nextLab = '';
                try {
                  const nx = window.VSCore && window.VSCore.next && window.VSCore.next(l.id);
                  if (nx && nx.act !== 'none') nextLab = nx.label;
                } catch (_e) {}
                return `<div class="lib-row" data-id="${l.id}">
                ${list.length > 1 ? `<input type="checkbox" data-chk ${lib.checked.has(l.id) ? 'checked' : ''} aria-label="Seleziona per unire" />` : ''}
                <span class="vs-cover vs-cover--sm" data-cover="${l.id}"></span>
                <div class="lr-main" data-open role="button" tabindex="0"><b>${esc(l.topic)}</b><small>${window.vsDate(l.updatedAt || l.createdAt || l.at) ? window.vsDate(l.updatedAt || l.createdAt || l.at) + ' · ' : ''}${(l.sections || []).length} ${(l.sections || []).length === 1 ? 'capitolo' : 'capitoli'} · ${(l.quiz || []).length} domande${l.pages > 1 ? ' · ' + l.pages + ' pagine' : ''}${nextLab ? ' · <span class="lib-next">' + esc(nextLab) + '</span>' : ''}</small></div>
                <button class="lib-ico-btn" data-edit title="Modifica" aria-label="Modifica">✏️</button>
                <button class="lib-ico-btn" data-move title="Sposta in un'unità" aria-label="Sposta in un'unità">📁</button>
                <button class="lib-ico-btn danger" data-del title="Elimina" aria-label="Elimina">🗑️</button></div>`;
              }).join('')}
            </div>`;
          });
          h += `</div>`;
        });
        $('lib-list').innerHTML = h;
        // 41.58: dipinge le copertine sulle schede dell'archivio
        try { if (window.AlgorCover) window.AlgorCover.paintAll($('lib-list')); } catch (e) { /* ok */ }
      }
      $('lib-search').addEventListener('input', render);
      $('lib-subject').addEventListener('change', render);
      $('lib-new').addEventListener('click', () => { $('modal-lib').classList.remove('open'); if (window.VSShell && window.VSShell.newLesson) window.VSShell.newLesson(); else $('btn-open-scan').click(); });
      $('lib-list').addEventListener('click', e => {
        const row = e.target.closest('.lib-row'), unitEl = e.target.closest('.lib-unit');
        const L = row ? S().getLessons().find(x => x.id === row.dataset.id) : null;
        if (row && e.target.matches('[data-chk]')) { e.target.checked ? lib.checked.add(L.id) : lib.checked.delete(L.id); return; }
        if (L && e.target.closest('[data-open]')) {
          $('modal-lib').classList.remove('open');
          try {
            if (window.VSShell && typeof window.VSShell.openLesson === 'function') {
              window.VSShell.openLesson(L.id || L);
              return;
            }
          } catch (_e) {}
          S().openLesson(L);
          return;
        }
        if (L && e.target.closest('[data-edit]')) { openEditor(L); return; }
        if (L && e.target.closest('[data-move]')) { askUnit([L.id], L.unit || '', L.subject); return; }
        if (L && e.target.closest('[data-del]')) { removeLesson(L.id); render(); return; }
        if (unitEl && e.target.closest('[data-rename]')) {
          const ids = S().getLessons().filter(x => x.subject === unitEl.dataset.sub && (x.unit || '') === unitEl.dataset.unit).map(x => x.id);
          askUnit(ids, unitEl.dataset.unit, unitEl.dataset.sub, true); return;
        }
        if (unitEl && e.target.closest('[data-merge]')) {
          const inUnit = [...unitEl.querySelectorAll('.lib-row')].map(r => r.dataset.id);
          const chosen = inUnit.filter(id => lib.checked.has(id));
          mergeLessons(chosen.length >= 2 ? chosen : inUnit); return;
        }
      });
      $('lib-list').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-open]')) e.target.click(); });

      // ---------------- Unità: sposta / rinomina ----------------
      let unitTarget = null;
      function askUnit(ids, current, subject, rename) {
        unitTarget = { ids, rename };
        $('lunit-title').textContent = rename ? '✏️ Rinomina l\'unità' : '📁 Sposta in un\'unità';
        const units = [...new Set(S().getLessons().filter(x => x.subject === subject).map(x => x.unit).filter(Boolean))];
        $('lunit-list').innerHTML = units.map(u => `<option value="${esc(u)}"></option>`).join('');
        $('lunit-input').value = current || '';
        $('modal-lunit').classList.add('open');
        setTimeout(() => $('lunit-input').focus(), 50);
      }
      function applyUnit() {
        if (!unitTarget) return;
        const v = $('lunit-input').value.trim();
        const all = S().getLessons();
        all.forEach(l => { if (unitTarget.ids.includes(l.id)) l.unit = v; });
        S().storeLessons(all);
        window.dispatchEvent(new CustomEvent('am:lessons-changed'));
        $('modal-lunit').classList.remove('open');
        toast(v ? (unitTarget.rename ? 'Unità rinominata' : 'Spostata in "' + v + '"') : 'Tolta dall\'unità');
        const cur = S().current; if (cur && unitTarget.ids.includes(cur.id) && $('modal-lesson').classList.contains('open')) S().openLesson(all.find(x => x.id === cur.id));
        unitTarget = null; render();
      }
      $('lunit-ok').addEventListener('click', applyUnit);
      $('lunit-input').addEventListener('keydown', e => { if (e.key === 'Enter') applyUnit(); });

      // ---------------- Unisci lezioni in una sola ----------------
      function mergeLessons(ids) {
        const all = S().getLessons();
        const list = ids.map(id => all.find(x => x.id === id)).filter(Boolean).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        if (list.length < 2) { toast('Seleziona almeno due lezioni'); return; }
        const snap = snapshot();
        const first = list[0];
        const uniq = (arr, key) => { const seen = new Set(); return arr.filter(x => { const k = String(x[key] || '').toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
        // Ogni lezione diventa un capitolo del racconto unico
        const sections = list.map(l => ({ title: l.topic, content: (l.sections || []).map(s => s.content).join(' ') }));
        const M = {
          ...clone(first),
          id: 'L' + Date.now(), createdAt: first.createdAt, updatedAt: Date.now(),
          topic: first.unit || list.map(l => l.topic).join(' e ').slice(0, 80),
          intro: list.map(l => l.intro).filter(Boolean)[0] || '',
          sections: S().unifySections(sections, 4, 0),
          keyTerms: uniq(list.flatMap(l => l.keyTerms || []), 'term').slice(0, 14),
          remember: [...new Set(list.flatMap(l => l.remember || []))].slice(0, 10),
          anecdotes: uniq(list.flatMap(l => l.anecdotes || []), 'title').slice(0, 4),
          curiosities: uniq(list.flatMap(l => l.curiosities || []), 'title').slice(0, 4),
          quiz: uniq(list.flatMap(l => l.quiz || []), 'question').slice(0, 12),
          homeworkTips: list.flatMap(l => l.homeworkTips || []).slice(0, 8),
          summary: list.map(l => l.summary).filter(Boolean).join(' '),
          sourceText: list.map(l => l.sourceText || '').join('\n\n'),
          pages: list.reduce((a, l) => a + (l.pages || 1), 0),
          engine: first.engine
        };
        const rest = all.filter(x => !ids.includes(x.id));
        const at = Math.max(0, all.findIndex(x => ids.includes(x.id)));
        rest.splice(Math.min(at, rest.length), 0, M);
        S().storeLessons(rest);
        window.dispatchEvent(new CustomEvent('am:lessons-changed'));
        lib.checked.clear(); render();
        offerUndo(`${list.length} lezioni unite in una`, snap);
        setTimeout(() => toast('Per un racconto ancora più fluido apri ✏️ e premi "Riscrivi dal testo"'), 1800);
        return M;
      }

      // ---------------- Editor ----------------
      let E = null;
      function openEditor(L) {
        E = clone(L);
        ['sections', 'keyTerms', 'anecdotes', 'curiosities', 'quiz'].forEach(k => { if (!Array.isArray(E[k])) E[k] = []; });
        E.quiz.forEach(q => { q.options = (q.options || []).slice(0, 4); while (q.options.length < 4) q.options.push(''); });
        renderEditor();
        $('modal-ledit').classList.add('open');
      }
      const ta = (path, val, rows = 3, ph = '') => `<textarea class="form-control" data-f="${path}" rows="${rows}" placeholder="${esc(ph)}">${esc(val)}</textarea>`;
      const inp = (path, val, ph = '') => `<input type="text" class="form-control" data-f="${path}" value="${esc(val)}" placeholder="${esc(ph)}" />`;
      const btn = (act, i, label, title, cls = '') => `<button type="button" class="lib-ico-btn ${cls}" data-a="${act}" data-i="${i}" title="${esc(title)}" aria-label="${esc(title)}">${label}</button>`;
      function renderEditor() {
        const SUB = S().SUBJECTS;
        const units = [...new Set(S().getLessons().map(x => x.unit).filter(Boolean))];
        const pairs = (key, a, b, pa, pb, addLabel) => `<div class="ledit-group"><h4>${addLabel[0]}<button type="button" class="btn lib-small-btn" data-a="add-${key}">+ ${addLabel[1]}</button></h4>
          ${E[key].length ? E[key].map((x, i) => `<div class="ledit-pair">${inp(`${key}.${i}.${a}`, x[a], pa)}${ta(`${key}.${i}.${b}`, x[b], 2, pb)}${btn('del-' + key, i, '🗑️', 'Elimina', 'danger')}</div>`).join('') : '<p class="hint-text" style="margin:0;">Nessuno.</p>'}</div>`;
        $('ledit-body').innerHTML = `
          <div class="ledit-meta">
            <div class="form-group"><label>Titolo</label>${inp('topic', E.topic)}</div>
            <div class="form-group"><label>Unità</label><input type="text" class="form-control" data-f="unit" value="${esc(E.unit || '')}" list="ledit-units" placeholder="Nessuna" /><datalist id="ledit-units">${units.map(u => `<option value="${esc(u)}"></option>`).join('')}</datalist></div>
            <div class="form-group"><label>Materia</label><select class="form-control" data-f="subject">${Object.entries(SUB).map(([k, s]) => `<option value="${k}" ${k === E.subject ? 'selected' : ''}>${s.icon} ${s.name}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label>Introduzione</label>${ta('intro', E.intro, 2)}</div>
          <div class="ledit-group"><h4>Capitoli della lezione<button type="button" class="btn lib-small-btn" data-a="add-sec">+ Capitolo</button></h4>
            ${E.sections.map((s, i) => `<div class="ledit-sec"><div class="ledit-sec-head"><span class="num">${i + 1}</span>${inp(`sections.${i}.title`, s.title, 'Titolo del capitolo')}
              ${btn('up', i, '↑', 'Sposta su')}${btn('down', i, '↓', 'Sposta giù')}${i < E.sections.length - 1 ? btn('merge', i, '🔗', 'Unisci con il capitolo successivo') : ''}${btn('del-sec', i, '🗑️', 'Elimina capitolo', 'danger')}</div>
              ${ta(`sections.${i}.content`, s.content, 5)}</div>`).join('')}
          </div>
          <div class="form-group"><label>Riassunto finale</label>${ta('summary', E.summary, 2)}</div>
          ${pairs('keyTerms', 'term', 'definition', 'Parola', 'Significato', ['Parole chiave', 'Parola'])}
          ${pairs('anecdotes', 'title', 'text', 'Titolo', 'Racconto', ['Aneddoti', 'Aneddoto'])}
          ${pairs('curiosities', 'title', 'text', 'Titolo', 'Curiosità', ['Curiosità', 'Curiosità'])}
          <div class="ledit-group"><h4>Quiz <small style="font-weight:500;color:var(--text-light);">il pallino verde indica la risposta giusta</small><button type="button" class="btn lib-small-btn" data-a="add-quiz">+ Domanda</button></h4>
            ${E.quiz.map((q, i) => `<div class="ledit-q"><div class="ledit-sec-head"><span class="num">${i + 1}</span>${inp(`quiz.${i}.question`, q.question, 'Domanda')}${btn('del-quiz', i, '🗑️', 'Elimina domanda', 'danger')}</div>
              ${q.options.map((o, j) => `<label class="ledit-opt"><input type="radio" name="qa${i}" data-ans="${i}" value="${j}" ${q.answer === j ? 'checked' : ''} aria-label="Risposta giusta" />${inp(`quiz.${i}.options.${j}`, o, 'Risposta ' + (j + 1))}</label>`).join('')}
              ${inp(`quiz.${i}.explanation`, q.explanation || '', 'Spiegazione (facoltativa)')}</div>`).join('')}
          </div>
          <div class="form-group"><label>Testo del libro <small style="font-weight:400;color:var(--text-light);">correggilo e premi "Riscrivi dal testo" per rifare la lezione</small></label>${ta('sourceText', E.sourceText || '', 6)}</div>`;
      }
      function setPath(path, v) {
        const k = path.split('.'); let o = E;
        for (let i = 0; i < k.length - 1; i++) o = o[k[i]];
        o[k[k.length - 1]] = v;
      }
      $('ledit-body').addEventListener('input', e => { const f = e.target.dataset.f; if (f) setPath(f, e.target.value); });
      $('ledit-body').addEventListener('change', e => {
        if (e.target.dataset.f) setPath(e.target.dataset.f, e.target.value);
        if (e.target.dataset.ans != null) E.quiz[+e.target.dataset.ans].answer = +e.target.value;
      });
      $('ledit-body').addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a, i = +b.dataset.i, s = E.sections;
        if (a === 'add-sec') s.push({ title: 'Nuovo capitolo', content: '' });
        else if (a === 'up' && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]];
        else if (a === 'down' && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
        else if (a === 'merge') { s[i].content = (s[i].content + ' ' + s[i + 1].content).trim(); s.splice(i + 1, 1); }
        else if (a === 'del-sec') { if (s.length <= 1) { toast('La lezione deve avere almeno un capitolo'); return; } s.splice(i, 1); }
        else if (a.startsWith('add-')) {
          const k = a.slice(4);
          if (k === 'quiz') E.quiz.push({ question: '', options: ['', '', '', ''], answer: 0, explanation: '', type: 'Scelta multipla' });
          else if (k === 'keyTerms') E.keyTerms.push({ term: '', definition: '' });
          else E[k].push({ title: '', text: '' });
        }
        else if (a.startsWith('del-')) E[a.slice(4)].splice(i, 1);
        else return;
        const y = $('ledit-body').scrollTop; renderEditor(); $('ledit-body').scrollTop = y;
      });
      function cleanEdited() {
        const L = clone(E);
        L.topic = (L.topic || '').trim() || 'Lezione';
        L.unit = (L.unit || '').trim();
        L.sections = L.sections.map(x => ({ title: (x.title || '').trim() || 'Capitolo', content: (x.content || '').trim() })).filter(x => x.content);
        if (!L.sections.length) throw new Error('Scrivi almeno un capitolo');
        L.keyTerms = L.keyTerms.filter(x => (x.term || '').trim() && (x.definition || '').trim());
        L.anecdotes = L.anecdotes.filter(x => (x.text || '').trim());
        L.curiosities = L.curiosities.filter(x => (x.text || '').trim());
        L.quiz = L.quiz.map(q => {
          const opts = q.options.map((o, j) => ({ o: (o || '').trim(), j })).filter(x => x.o);
          const ans = opts.findIndex(x => x.j === q.answer);
          return { ...q, question: (q.question || '').trim(), options: opts.map(x => x.o), answer: ans };
        }).filter(q => q.question && q.options.length >= 2 && q.answer >= 0);
        L.updatedAt = Date.now();
        return L;
      }
      $('ledit-save').addEventListener('click', () => {
        let L; try { L = cleanEdited(); } catch (e) { toast(e.message); return; }
        const dropped = E.quiz.length - L.quiz.length;
        S().saveLesson(L, false);
        $('modal-ledit').classList.remove('open');
        toast(dropped > 0 ? `Lezione salvata (${dropped} domande incomplete non salvate)` : 'Lezione salvata');
        if ($('modal-lib').classList.contains('open')) render();
        else S().openLesson(L);
      });
      $('ledit-rewrite').addEventListener('click', async () => {
        const text = (E.sourceText || '').trim();
        if (text.length < 15) { toast('Serve il testo del libro per riscrivere la lezione'); return; }
        const b = $('ledit-rewrite'); b.disabled = true; const old = b.textContent; b.innerHTML = '<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> Riscrivo...';
        try {
          const run = () => S().buildLesson(text, E.subject, E.topic, true);
          const N = window.AlgorAI && window.AlgorAI.provider() ? await run() : await window.AlgorAI.withProvider('cloud', run);
          E = { ...N, id: E.id, unit: E.unit, createdAt: E.createdAt, sourceText: text, ocrEngine: E.ocrEngine, pages: E.pages };
          E.quiz.forEach(q => { q.options = (q.options || []).slice(0, 4); while (q.options.length < 4) q.options.push(''); });
          renderEditor(); $('ledit-body').scrollTop = 0;
          toast('Lezione riscritta: controlla e premi Salva');
        } catch (e) { toast('Non riesco a riscriverla: ' + e.message); }
        finally { b.disabled = false; b.textContent = old; }
      });

      // ---------------- Pulsanti nella lezione ----------------
      $('lesson-edit').addEventListener('click', () => { const L = S().current; if (L) openEditor(S().getLessons().find(x => x.id === L.id) || L); });
      $('lesson-delete').addEventListener('click', () => {
        const L = S().current; if (!L) return;
        removeLesson(L.id);
        $('modal-lesson').classList.remove('open');
        try { speechSynthesis.cancel(); } catch(_e){window.VSLog&&VSLog.warn('lesson-library',_e)}
      });
      document.querySelectorAll('[data-close="modal-lib"], [data-close="modal-ledit"], [data-close="modal-lunit"]').forEach(b => b.addEventListener('click', () => $(b.dataset.close).classList.remove('open')));
      const hb = $('btn-open-lib'); if (hb) hb.addEventListener('click', open);
      const st = $('st-lessons'); if (st && st.parentElement) { st.parentElement.style.cursor = 'pointer'; st.parentElement.title = 'Apri le mie lezioni'; st.parentElement.addEventListener('click', () => { const m = $('modal-hub'); if (m) m.classList.remove('open'); open(); }); }

      window.AlgorLib = { open, openEditor, mergeLessons, rewriteAll, rewriteOne, get upgrade() { return up; }, remove: removeLesson, render };
    })();
