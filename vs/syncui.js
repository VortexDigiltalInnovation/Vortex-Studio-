/* Vortex Study v18.8 — schermata "Sincronizza dispositivi" (usa VSSync). */
(function () {
  'use strict';
  var ov = null, msg = '', busy = false, shownLink = '', mode = 'login', draft = { name: '', url: '', token: '' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aiCfg() { try { return JSON.parse(localStorage.getItem('algormind_ai_engine_v1') || '{}') || {}; } catch (e) { return {}; } }
  function when(t) { if (!t) return 'mai'; var d = new Date(t); if (isNaN(d.getTime())) return 'mai'; var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'adesso' : m < 60 ? m + ' min fa' : d.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  var INP = 'width:100%;box-sizing:border-box;min-height:48px;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:12px;font:500 15px system-ui,sans-serif;margin:4px 0 10px';
  var BTN = 'min-height:48px;padding:0 18px;border:0;border-radius:14px;font:700 15px system-ui,sans-serif;cursor:pointer;';
  var PRI = BTN + 'background:linear-gradient(90deg,#7c5cff,#22d3ee);color:#fff;', SEC = BTN + 'background:#eef2ff;color:#312e81;';

  function body() {
    var c = window.VSSync.config(), st = window.VSSync.status(), h = '';
    if (msg) h += '<p role="status" style="margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#fef3c7;color:#78350f;font-weight:600">' + esc(msg) + '</p>';
    if (!c) {
      var ai = aiCfg(), df = window.VS_SYNC_DEFAULT || {}, hasDef = !!(df.url && df.token);
      var url = df.url || ai.proxyUrl || '', tok = df.token || ai.proxyToken || '';
      var tab = function (m, t) { return '<button type="button" data-a="tab-' + m + '" aria-pressed="' + (mode === m) + '" style="' + (mode === m ? PRI : SEC) + 'flex:1">' + t + '</button>'; };
      h += '<p style="margin:0 0 14px;color:#475569">Entra con il tuo profilo su ogni dispositivo: lezioni, carte, mappe e progressi si ritrovano uguali. I dati partono <b>cifrati</b> con la tua password: il server non può leggerli.</p>' +
        '<div style="display:flex;gap:8px;margin-bottom:14px">' + tab('login', 'Accedi') + tab('create', 'Crea profilo') + '</div>' +
        (function () { var ps = window.VSSync.profiles ? window.VSSync.profiles() : []; return mode === 'login' && ps.length ? '<p style="margin:0 0 6px;font-weight:600">Profili usati su questo dispositivo</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">' + ps.map(function (x) { return '<button type="button" data-a="pick" data-n="' + esc(x.name) + '" style="' + SEC + 'min-height:44px">' + esc(x.name) + '</button>'; }).join('') + '</div>' : ''; })() +
        '<label style="font-weight:600" for="vsy-name">Nome del profilo</label><input id="vsy-name" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" style="' + INP + '" value="' + esc(draft.name) + '">' +
        '<label style="font-weight:600" for="vsy-pw">Password (almeno 8 caratteri)</label><input id="vsy-pw" type="password" autocomplete="' + (mode === 'create' ? 'new-password' : 'current-password') + '" style="' + INP + '">' +
        (mode === 'create' ? '<label style="font-weight:600" for="vsy-pw2">Ripeti la password</label><input id="vsy-pw2" type="password" autocomplete="new-password" style="' + INP + '"><p style="margin:-4px 0 12px;padding:10px 12px;border-radius:12px;background:#fef3c7;color:#78350f;font-size:14px"><b>Non c\'è recupero:</b> se dimentichi la password i dati sul server non si possono più leggere (restano quelli sui dispositivi già collegati).</p>' : '') +
        (hasDef ? '' : '<details' + (draft.url || !url || !tok ? ' open' : '') + ' style="margin-bottom:12px"><summary style="cursor:pointer;font-weight:600">Server di sincronizzazione (una volta sola)</summary>' +
          '<label style="font-weight:600" for="vsy-url">Indirizzo del tuo Worker (https://…)</label><input id="vsy-url" type="url" inputmode="url" autocomplete="off" style="' + INP + '" value="' + esc(draft.url || url) + '">' +
          '<label style="font-weight:600" for="vsy-tok">Token di accesso</label><input id="vsy-tok" type="password" autocomplete="off" style="' + INP + '" value="' + esc(draft.token || tok) + '"></details>') +
        '<button type="button" data-a="' + mode + '" style="' + PRI + 'width:100%"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Un momento…' : mode === 'create' ? 'Crea il profilo e collega' : 'Accedi') + '</button>' +
        '<details style="margin-top:22px"><summary style="cursor:pointer;color:#475569">Collegamento con codice (avanzato)</summary>' +
        '<h4>Primo dispositivo</h4>' +
        '<label style="font-weight:600">Indirizzo del tuo Worker (https://…)</label><input id="vsy-url" type="url" inputmode="url" autocomplete="off" style="' + INP + '" value="' + esc(ai.proxyUrl || '') + '">' +
        '<label style="font-weight:600">Token di accesso (VORTEX_ACCESS_TOKEN)</label><input id="vsy-tok" type="password" autocomplete="off" style="' + INP + '" value="' + esc(ai.proxyToken || '') + '">' +
        '<button type="button" data-a="create-code" style="' + SEC + 'width:100%"' + (busy ? ' disabled' : '') + '>Attiva e crea il codice</button>' +
        '<h4 style="margin-top:18px">Ho già un codice di collegamento</h4>' +
        '<textarea id="vsy-link" rows="3" autocomplete="off" placeholder="Incolla qui il codice che inizia con VS1." style="' + INP + 'resize:vertical"></textarea>' +
        '<button type="button" data-a="connect" style="' + SEC + 'width:100%"' + (busy ? ' disabled' : '') + '>Collega questo dispositivo</button></details>';
    } else {
      var label = { ok: 'Aggiornato', syncing: 'Sincronizzo…', offline: 'Offline: riprovo appena torna la rete', error: 'Errore', idle: 'In attesa', off: 'Spento' }[st.status] || st.status;
      if (c.profile) h += '<p style="margin:0 0 10px;font-size:17px"><b>Profilo:</b> ' + esc(c.profile) + '</p>';
      h += '<p style="margin:0 0 4px"><b>Stato:</b> ' + label + '</p><p style="margin:0 0 14px;color:#475569">Ultima sincronizzazione: ' + esc(when(st.last || c.last)) + '</p>';
      if (st.status === 'error' && st.error) h += '<p role="alert" style="margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#fef2f2;color:#991b1b;font-weight:600">' + esc(st.error) + '</p><button type="button" data-a="now" style="' + PRI + 'width:100%;margin-bottom:12px">Riprova ora</button>';
      if (st.status === 'offline') h += '<p role="status" style="margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#fff7ed;color:#9a3412;font-weight:600">Sei offline. Le modifiche restano su questo dispositivo e partiranno quando torna la rete.</p>';
      if (window.VSSync.hasPending()) h += '<p style="margin:0 0 14px;padding:10px 12px;border-radius:12px;background:#e0f2fe;color:#0c4a6e;font-weight:600">Ci sono dati nuovi da un altro dispositivo (tocca Aggiorna per applicarli).</p><button type="button" data-a="reload" style="' + PRI + 'width:100%;margin-bottom:12px">Aggiorna ora</button>';
      h += '<button type="button" data-a="now" style="' + SEC + 'width:100%;margin-bottom:10px"' + (busy ? ' disabled' : '') + '>Sincronizza ora</button>' +
        (c.profile ? manage(c) : '') + (c.profile ? '<p style="margin:0 0 18px;color:#475569">Su un altro dispositivo: apri questa schermata, scegli «Accedi» e scrivi lo stesso nome e la stessa password.</p>' : '<h4>Collega un altro dispositivo</h4><p style="margin:0 0 8px;color:#475569">Copia questo codice e incollalo su telefono, tablet o PC in Altro → Profilo e sincronizzazione. <b>Contiene il token e la chiave dei tuoi dati: non condividerlo.</b></p>' +
        '<textarea id="vsy-show" rows="3" readonly style="' + INP + '"></textarea>' +
        '<button type="button" data-a="copy" style="' + SEC + 'width:100%;margin-bottom:18px">Copia il codice</button>') + '<button type="button" data-a="off" style="' + BTN + 'background:#fff;color:#b91c1c;border:1.5px solid #fecaca;width:100%">Scollega questo dispositivo</button>' +
        '<p style="margin:8px 0 0;color:#64748b;font-size:13px">Scollegare non cancella nulla qui né sul server.</p>';
    }
    return h;
  }
  function manage(c) {
    var others = (window.VSSync.profiles ? window.VSSync.profiles() : []).filter(function (x) { return x.name.toLowerCase() !== String(c.profile).toLowerCase(); });
    return '<details style="margin:0 0 14px"><summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center">Gestisci il profilo «' + esc(c.profile) + '»</summary>' +
      '<h4 style="margin:10px 0 4px">Cambia nome o password</h4><p style="margin:0 0 8px;color:#475569;font-size:14px">Lascia vuota la nuova password per cambiare solo il nome. I dati vengono ricifrati e spostati sul server.</p>' +
      '<label style="font-weight:600" for="vsy-cur">Password attuale</label><input id="vsy-cur" type="password" autocomplete="current-password" style="' + INP + '">' +
      '<label style="font-weight:600" for="vsy-nn">Nome del profilo</label><input id="vsy-nn" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" style="' + INP + '" value="' + esc(c.profile) + '">' +
      '<label style="font-weight:600" for="vsy-np">Nuova password (facoltativa)</label><input id="vsy-np" type="password" autocomplete="new-password" style="' + INP + '">' +
      '<label style="font-weight:600" for="vsy-np2">Ripeti la nuova password</label><input id="vsy-np2" type="password" autocomplete="new-password" style="' + INP + '">' +
      '<button type="button" data-a="change" style="' + PRI + 'width:100%;margin-bottom:6px"' + (busy ? ' disabled' : '') + '>Salva le modifiche</button>' +
      '<p style="margin:0 0 14px;color:#92400e;font-size:13px">Gli altri dispositivi restano sul vecchio profilo: su ognuno scegli «Scollega» e poi «Accedi» con le nuove credenziali (altrimenti ricreano il vecchio).</p>' +
      (others.length ? '<h4 style="margin:6px 0 4px">Passa a un altro profilo</h4><p style="margin:0 0 8px;color:#92400e;font-size:13px">Attenzione: le lezioni di questo dispositivo si UNISCONO a quelle del profilo scelto. Usalo solo se i dati sono tuoi.</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">' + others.map(function (x) { return '<button type="button" data-a="switch" data-n="' + esc(x.name) + '" style="' + SEC + 'min-height:44px">' + esc(x.name) + '</button>'; }).join('') + '</div>' : '') +
      '<h4 style="margin:6px 0 4px;color:#b91c1c">Elimina il profilo dal server</h4><p style="margin:0 0 8px;color:#475569;font-size:14px">Cancella i dati cifrati dal tuo database. Le lezioni restano su questo dispositivo, che viene scollegato. Non si può annullare.</p>' +
      '<label style="font-weight:600" for="vsy-dpw">Password attuale</label><input id="vsy-dpw" type="password" autocomplete="current-password" style="' + INP + '">' +
      '<button type="button" data-a="delete" style="' + BTN + 'background:#fff;color:#b91c1c;border:1.5px solid #fecaca;width:100%;margin-bottom:6px"' + (busy ? ' disabled' : '') + '>Elimina il profilo dal server</button></details>';
  }
  function rememberDraft() {
    if (!ov) return; var g = function (id) { var e = ov.querySelector(id); return e ? e.value : null; };
    var n = g('#vsy-name'), u = g('details:not(:last-of-type) #vsy-url'), t = g('details:not(:last-of-type) #vsy-tok');
    if (n !== null) draft.name = n; if (u) draft.url = u; if (t) draft.token = t;
  }
  function render() {
    if (!ov) return;
    ov.querySelector('[data-body]').innerHTML = body();
    var s = ov.querySelector('#vsy-show'); if (s && window.VSSync.config()) s.value = window.VSSync.config().link;
  }
  function build() {
    ov = document.createElement('div'); ov.id = 'vs-sync-ui'; ov.className = 'sh-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Sincronizza dispositivi');
    ov.innerHTML = '<div class="sh-sheet"><div class="sh-grab"></div><div class="sh-head"><h3>Sincronizza dispositivi</h3><button type="button" class="sh-x" data-a="close" aria-label="Chiudi">✕</button></div><div data-body></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) {
      if (e.target === ov) return close();
      var t = e.target.closest('[data-a]'); if (!t) return; var a = t.dataset.a, S = window.VSSync;
      if (a === 'close') return close();
      if (a === 'tab-login' || a === 'tab-create') { rememberDraft(); mode = a === 'tab-create' ? 'create' : 'login'; msg = ''; return render(); }
      if (a === 'reload') return S.reload();
      if (a === 'pick') { rememberDraft(); draft.name = t.dataset.n; mode = 'login'; msg = 'Scrivi la password di «' + t.dataset.n + '».'; render(); var pw = ov.querySelector('#vsy-pw'); if (pw) pw.focus(); return; }
      if (a === 'switch') { if (confirm('Passare al profilo «' + t.dataset.n + '»? Le lezioni di questo dispositivo si uniranno a quelle di quel profilo.')) { var pr = (S.profiles() || []).filter(function (x) { return x.name === t.dataset.n; })[0]; S.disconnect(); draft.name = t.dataset.n; if (pr && pr.url) draft.url = pr.url; mode = 'login'; msg = 'Scrivi la password di «' + t.dataset.n + '».'; render(); } return; }
      if (a === 'copy') { var v = S.config().link; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { msg = 'Codice copiato.'; render(); }, function () { var s = ov.querySelector('#vsy-show'); s.focus(); s.select(); msg = 'Seleziona e copia il codice qui sotto.'; render(); }); return; }
      if (a === 'off') { if (confirm('Scollegare questo dispositivo? I dati restano qui e sul server.')) { S.disconnect(); mode = 'login'; msg = 'Dispositivo scollegato.'; render(); } return; }
      if (busy) return;
      var p;
      var val = function (id) { var e = ov.querySelector(id); return e ? e.value : ''; };
      var df = window.VS_SYNC_DEFAULT || {}, pw = val('#vsy-pw');
      if (a === 'login' || a === 'create') { rememberDraft(); p = S.signIn(a, val('#vsy-name'), pw, val('#vsy-url') || df.url, val('#vsy-tok') || df.token, val('#vsy-pw2')); }
      else if (a === 'change') { p = S.changeProfile(val('#vsy-cur'), val('#vsy-nn'), val('#vsy-np'), val('#vsy-np2')).then(function (r) { msg = 'Profilo aggiornato.' + (r && r.removedOld ? '' : ' Il vecchio profilo è rimasto sul server (il Worker non l\'ha eliminato).') + ' Sugli altri dispositivi: Scollega e poi Accedi con le nuove credenziali.'; }); busy = true; render(); p.then(null, function (er) { msg = (er && er.message) || 'Errore'; }).then(function () { busy = false; render(); }); return; }
      else if (a === 'delete') { if (!confirm('Eliminare DAVVERO il profilo dal server? Non si può annullare. Le lezioni restano su questo dispositivo.')) return; p = S.deleteProfile(val('#vsy-dpw')).then(function () { msg = 'Profilo eliminato dal server. Questo dispositivo è stato scollegato.'; }); busy = true; render(); p.then(null, function (er) { msg = (er && er.message) || 'Errore'; }).then(function () { busy = false; render(); }); return; }
      else if (a === 'create-code') p = S.createNew(ov.querySelector('details:last-of-type #vsy-url').value, ov.querySelector('details:last-of-type #vsy-tok').value);
      else if (a === 'connect') p = S.connect(ov.querySelector('#vsy-link').value);
      else if (a === 'now') p = S.syncNow();
      if (!p) return;
      busy = true; msg = ''; render();
      p.then(function () { msg = a === 'create-code' ? 'Attivato. Copia il codice qui sotto e incollalo sugli altri dispositivi.' : a === 'connect' ? 'Collegato.' : (a === 'login' || a === 'create') ? 'Profilo collegato.' : 'Fatto.';
        if (S.hasPending()) { if (a === 'login') { msg = 'Profilo collegato: carico i tuoi dati…'; setTimeout(S.reload, 700); } else msg += ' Premi "Aggiorna ora" per vedere i dati nuovi.'; } },
        function (er) { msg = (er && er.message) || 'Errore'; }).then(function () { busy = false; render(); });
    });
    window.VSSync.onChange(function () { if (ov && ov.classList.contains('open') && !busy) render(); });
  }
  function open() {
    if (!window.VSSync) return false;
    if (!ov) build();
    msg = ''; render(); ov.classList.add('open'); document.body.classList.add('sh-lock'); return true;
  }
  function close() { if (ov) ov.classList.remove('open'); document.body.classList.remove('sh-lock'); }
  window.VSSyncUI = { open: open, close: close };
})();
