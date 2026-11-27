/* Vortex Study v14 — backup pre-migrazione e marcatore di schema.
   Va caricato per PRIMO nel <head>, prima degli script dell'app, così fotografa i dati v13 ancora intatti.
   Non modifica mai le chiavi esistenti. */
(function () {
  'use strict';
  var BACKUP_KEY = 'vs_backup_pre14';
  var CORE_KEY = 'vs_core_v1';
  var SCHEMA = 1;
  var MAX_CHARS = 2000000; // oltre questa dimensione il backup dimezzerebbe lo spazio libero dell'app
  var OWN = { 'vs_backup_pre14': 1, 'vs_core_v1': 1, 'vs_level_v1': 1 };

  function mine(k) { return /^(algormind_|am_|vs_)/.test(k) && !OWN[k]; }

  function snapshot() {
    var keys = {}, size = 0, n = 0;
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (!mine(k)) continue;
      var v = localStorage.getItem(k);
      keys[k] = v; size += k.length + v.length; n++;
    }
    return { keys: keys, size: size, count: n };
  }

  // Salva la copia in localStorage. Ritorna la stringa salvata, oppure null se non c'era nulla da copiare.
  // Lancia se lo spazio non basta (gestito da run()).
  function backup() {
    var s = snapshot();
    if (!s.count) return null;
    var json = JSON.stringify({ at: new Date().toISOString(), keys: s.keys });
    localStorage.setItem(BACKUP_KEY, json);
    return json;
  }

  var warning = '';
  function showWarning() {
    if (!warning) return;
    var add = function () {
      if (document.getElementById('vs-migrate-warning')) return;
      var d = document.createElement('div');
      d.id = 'vs-migrate-warning'; d.setAttribute('role', 'alert');
      d.style.cssText = 'position:fixed;left:12px;right:12px;top:12px;z-index:9999;padding:12px 14px;border-radius:12px;background:#7c2d12;color:#fff;font:14px/1.4 system-ui,sans-serif;cursor:pointer';
      d.textContent = warning + ' (tocca per chiudere)';
      d.onclick = function () { d.remove(); };
      document.body.appendChild(d);
    };
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  }

  function run() {
    var res = { migrated: false, backedUp: false };
    try {
      if (localStorage.getItem(CORE_KEY)) return res;
      var s = snapshot();
      var state = 'none';
      if (s.count) {
        if (s.size > MAX_CHARS) {
          state = 'skipped-size';
          warning = 'Backup automatico non eseguito: i dati sono molto grandi. Scarica il backup dal menu Esporta.';
        } else {
          try { backup(); state = 'ok'; res.backedUp = true; }
          catch (e) {
            state = 'failed';
            try { localStorage.removeItem(BACKUP_KEY); } catch (e2) { /* niente da fare */ }
            warning = 'Backup automatico non riuscito: spazio insufficiente. Scarica il backup dal menu Esporta.';
          }
        }
      }
      localStorage.setItem(CORE_KEY, JSON.stringify({
        schema: SCHEMA, from: s.count ? '13.0' : null, at: new Date().toISOString(), backup: state
      }));
      res.migrated = true;
    } catch (e) {
      warning = 'Impossibile accedere alla memoria del browser: i dati potrebbero non essere salvati.';
    }
    showWarning();
    return res;
  }

  window.VSMigrate = { run: run, backup: function () { try { return backup(); } catch (e) { return null; } }, SCHEMA: SCHEMA };
  run();
})();
