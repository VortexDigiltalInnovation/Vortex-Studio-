/* Vortex Study v18.8 — schermata "Sincronizza dispositivi" (usa VSSync). */
(function () {
  'use strict';
  var ov = null, msg = '', busy = false, shownLink = '';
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
      var ai = aiCfg();
      h += '<p style="margin:0 0 14px;color:#475569">Per ritrovare lezioni e preferenze su ogni dispositivo. I dati partono <b>cifrati</b>: il server non può leggerli. Non vengono sincronizzati chiave Gemini, token del backend e immagini.</p>' +
        '<h4>Primo dispositivo</h4>' +
        '<label style="font-weight:600">Indirizzo del tuo Worker (https://…)</label><input id="vsy-url" type="url" inputmode="url" autocomplete="off" style="' + INP + '" value="' + esc(ai.proxyUrl || '') + '">' +
        '<label style="font-weight:600">Token di accesso (VORTEX_ACCESS_TOKEN)</label><input id="vsy-tok" type="password" autocomplete="off" style="' + INP + '" value="' + esc(ai.proxyToken || '') + '">' +
        '<button type="button" data-a="create" style="' + PRI + 'width:100%"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Attivo…' : 'Attiva e crea il codice') + '</button>' +
        '<h4 style="margin-top:22px">Ho già un codice di collegamento</h4>' +
        '<textarea id="vsy-link" rows="3" autocomplete="off" placeholder="Incolla qui il codice che inizia con VS1." style="' + INP + 'resize:vertical"></textarea>' +
        '<button type="button" data-a="connect" style="' + SEC + 'width:100%"' + (busy ? ' disabled' : '') + '>Collega questo dispositivo</button>';
    } else {
      var label = { ok: 'Aggiornato', syncing: 'Sincronizzo…', offline: 'Offline: riprovo appena torna la rete', error: 'Errore: ' + esc(st.error), idle: 'In attesa', off: 'Spento' }[st.status] || st.status;
      h += '<p style="margin:0 0 4px"><b>Stato:</b> ' + label + '</p><p style="margin:0 0 14px;color:#475569">Ultima sincronizzazione: ' + esc(when(st.last || c.last)) + '</p>';
      if (window.VSSync.hasPending()) h += '<p style="margin:0 0 14px;padding:10px 12px;border-radius:12px;background:#e0f2fe;color:#0c4a6e;font-weight:600">Ci sono dati nuovi da un altro dispositivo.</p><button type="button" data-a="reload" style="' + PRI + 'width:100%;margin-bottom:12px">Aggiorna ora</button>';
      h += '<button type="button" data-a="now" style="' + SEC + 'width:100%;margin-bottom:10px"' + (busy ? ' disabled' : '') + '>Sincronizza ora</button>' +
        '<h4>Collega un altro dispositivo</h4><p style="margin:0 0 8px;color:#475569">Copia questo codice e incollalo su telefono, tablet o PC in Tutto → Sincronizza dispositivi. <b>Contiene il token e la chiave dei tuoi dati: non condividerlo.</b></p>' +
        '<textarea id="vsy-show" rows="3" readonly style="' + INP + '"></textarea>' +
        '<button type="button" data-a="copy" style="' + SEC + 'width:100%;margin-bottom:18px">Copia il codice</button>' +
        '<button type="button" data-a="off" style="' + BTN + 'background:#fff;color:#b91c1c;border:1.5px solid #fecaca;width:100%">Scollega questo dispositivo</button>' +
        '<p style="margin:8px 0 0;color:#64748b;font-size:13px">Scollegare non cancella nulla qui né sul server.</p>';
    }
    return h;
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
      if (a === 'reload') return S.reload();
      if (a === 'copy') { var v = S.config().link; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { msg = 'Codice copiato.'; render(); }, function () { var s = ov.querySelector('#vsy-show'); s.focus(); s.select(); msg = 'Seleziona e copia il codice qui sotto.'; render(); }); return; }
      if (a === 'off') { if (confirm('Scollegare questo dispositivo? I dati restano qui e sul server.')) { S.disconnect(); msg = 'Dispositivo scollegato.'; render(); } return; }
      if (busy) return;
      var p;
      if (a === 'create') p = S.createNew(ov.querySelector('#vsy-url').value, ov.querySelector('#vsy-tok').value);
      else if (a === 'connect') p = S.connect(ov.querySelector('#vsy-link').value);
      else if (a === 'now') p = S.syncNow();
      if (!p) return;
      busy = true; msg = ''; render();
      p.then(function () { msg = a === 'create' ? 'Attivato. Copia il codice qui sotto e incollalo sugli altri dispositivi.' : a === 'connect' ? 'Collegato.' : 'Fatto.'; if (S.hasPending()) msg += ' Premi "Aggiorna ora" per vedere i dati nuovi.'; },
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
