/* Vortex Study — registro errori (42.9au)
   Prima molti errori finivano in «catch {}» vuoti e sparivano: ora restano nelle ultime 40 voci (anche dopo il riavvio dell'app).
   Uso:  VSLog.warn('immagini', errore)   ·   VSLog.list()   ·   VSLog.text()   ·   VSLog.clear()
   Lo vedi in: Impostazioni → App e sistema → Registro errori. Cattura anche gli errori non gestiti della pagina. */
(function (g) {
  'use strict';
  var KEY = 'vs_errlog', MAX = 40, buf = [];
  try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) buf = s.slice(-MAX); } catch (e) { buf = []; }
  /* 1.0.8 — con quasi 200 punti che ora scrivono qui, il registro non deve pesare: si salva al massimo una volta ogni 0,8 s (non a ogni errore)
     e dopo 60 segnalazioni in un secondo ne ignora il resto (un errore che si ripete a raffica da un gestore di scroll non deve rallentare l'app). */
  var timer = 0, wnd = 0, cnt = 0;
  function saveNow() { timer = 0; try { localStorage.setItem(KEY, JSON.stringify(buf)); } catch (e) { /* memoria piena: il registro resta solo in questa sessione */ } }
  function save() { if (!timer) timer = setTimeout(saveNow, 800); }
  try { g.addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); saveNow(); } }); } catch (e) { }
  function msgOf(err) {
    if (err == null) return 'errore sconosciuto';
    if (typeof err === 'string') return err;
    var m = err.message || err.reason || err.code || '';
    try { return String(m || err).slice(0, 220); } catch (e) { return 'errore'; }
  }
  /* rumore atteso: non è un guasto (annullamenti voluti, JSON vuoto letto dalla memoria, ecc.) */
  var QUIET = /AbortError|The user aborted|signal is aborted|The operation was aborted|ResizeObserver loop|Unexpected end of JSON|is not valid JSON|"undefined" is not valid|NotAllowedError|play\(\) request|user didn.t interact|Document is not focused|Share canceled|Permission denied|Script error/i;
  function warn(tag, err) {
    var m = msgOf(err); if (QUIET.test(m) || (err && err.name && QUIET.test(String(err.name)))) return;
    var now = Date.now(); if (now - wnd > 1000) { wnd = now; cnt = 0; } if (++cnt > 60) return;
    var t = String(tag || 'app'), hit = -1;
    for (var i = buf.length - 1; i >= 0; i--) if (buf[i].tag === t && buf[i].msg === m) { hit = i; break; }   // stesso errore già nel registro: si conta e sale in fondo
    if (hit >= 0) { var e0 = buf.splice(hit, 1)[0]; e0.n = (e0.n || 1) + 1; e0.at = now; buf.push(e0); }
    else buf.push({ at: now, tag: t, msg: m, n: 1 });
    if (buf.length > MAX) buf = buf.slice(-MAX);
    save();
  }
  /* 42.9av — quanta memoria del telefono usano i dati dell'app (il limite tipico del browser è circa 5 MB) */
  function usageKB() {
    var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^(algormind_|am_|vs_)/.test(k)) n += k.length + (localStorage.getItem(k) || '').length; } } catch (e) { return -1; }
    return Math.round(n * 2 / 1024);   // il browser conta 2 byte per carattere
  }
  function list() { return buf.slice(); }
  function clear() { buf = []; if (timer) { clearTimeout(timer); timer = 0; } try { localStorage.removeItem(KEY); } catch (e) { } }
  function text() {
    var head = 'Vortex Study ' + (g.VS_VERSION || '?') + ' — registro errori (' + buf.length + ')\n' + (g.navigator ? g.navigator.userAgent : '') + '\nMemoria dati app: ~' + usageKB() + ' KB su ~5000 KB\n';
    return head + buf.map(function (x) {
      var d = new Date(x.at), p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + '  [' + x.tag + '] ' + x.msg + (x.n > 1 ? '  (×' + x.n + ')' : '');
    }).join('\n');
  }
  g.addEventListener('error', function (e) { warn('pagina', (e && e.error) || (e && e.message)); });
  g.addEventListener('unhandledrejection', function (e) { warn('promessa', e && e.reason); });
  /* 42.9av — memoria piena: prima setItem falliva in silenzio e lezioni, foto o progressi potevano non essere salvati senza che nessuno se ne accorgesse.
     Ora lo registro e avviso UNA volta per sessione; l'errore viene comunque rilanciato (il comportamento del codice esistente non cambia). */
  var warned = false;
  function quotaToast() {
    if (warned || !g.document || !g.document.body) return; warned = true;
    var d = g.document.createElement('div'); d.setAttribute('role', 'alert'); d.id = 'vs-quota-warn';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:99999;background:#7a1f1f;color:#fff;padding:12px 14px;border-radius:14px;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)';
    d.textContent = 'Memoria del telefono quasi piena: l’ultimo salvataggio potrebbe non essere riuscito. Fai un backup da Impostazioni → Sincronizzazione e backup, poi elimina le lezioni che non ti servono.';
    d.addEventListener('click', function () { d.remove(); });
    g.document.body.appendChild(d); setTimeout(function () { try { d.remove(); } catch (e) { } }, 12000);
  }
  try {
    var _set = g.Storage && g.Storage.prototype.setItem;
    if (_set) g.Storage.prototype.setItem = function (k, v) {
      try { return _set.apply(this, arguments); }
      catch (e) {
        if (this === g.localStorage && (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014))) { warn('memoria piena', 'Salvataggio non riuscito: ' + String(k).slice(0, 60)); quotaToast(); }
        throw e;
      }
    };
  } catch (e) { /* ambiente senza Storage: nessun avviso */ }
  g.VSLog = { warn: warn, list: list, clear: clear, text: text, usageKB: usageKB };
})(typeof self !== 'undefined' ? self : this);
