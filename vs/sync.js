/* Vortex Study v18.8 — sincronizzazione tra dispositivi.
   Va caricato nel <head>, subito dopo migrate.js: se un'altra volta è arrivato un aggiornamento, lo applica PRIMA che l'app legga i dati.
   - I dati escono dal browser solo CIFRATI (AES-GCM, chiave derivata dal codice personale): il server non legge lezioni né preferenze.
   - NON si sincronizzano: chiave Gemini, token e indirizzo del backend AI, livello Adulto/Bambino, immagini in cache (si rigenerano).
   - Unione a 3 vie rispetto all'ultimo stato condiviso: lezioni e flashcard per id (aggiunte e cancellazioni), oggetti per proprietà. */
(function (root) {
  'use strict';

  var CFG = 'vs_sync_v1', PENDING = 'vs_sync_pending', PRESYNC = 'vs_backup_presync';
  var KEYS = ['algormind_lessons_v1', 'algormind_cards_v1', 'algormind_kids_v1', 'algormind_hub_v1', 'algormind_diary_v1',
    'algormind_handwork_v1', 'algormind_summary_drafts_v1', 'algormind_map_state_v1', 'vs_core_v1', 'vs_tutor_v1', 'am_img_on'];
  var ID_ARRAYS = { 'algormind_lessons_v1': 1, 'algormind_cards_v1': 1 };
  var MAX_PLAIN = 5500000;   // oltre questa dimensione il server rifiuta (limite 6 MB dopo cifratura e base64)
  var tracked = {}; KEYS.forEach(function (k) { tracked[k] = 1; });

  /* ===================== unione (pura, testabile) ===================== */
  function parse(s) { if (s == null) return undefined; try { return JSON.parse(s); } catch (e) { return undefined; } }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function pickNewer(a, b) {   // stesso id modificato su entrambi i lati: vince il più recente/avanzato; a parità, il locale
    var f = ['updatedAt', 'reps', 'due'];
    for (var i = 0; i < f.length; i++) { var x = num(a && a[f[i]]), y = num(b && b[f[i]]); if (x !== null && y !== null && x !== y) return x > y ? a : b; }
    return a;
  }
  function itemKey(it, i) { return it && typeof it === 'object' && it.id != null ? 'id:' + it.id : 'js:' + JSON.stringify(it); }

  // L = locale, B = ultimo stato condiviso, R = remoto (array di oggetti con id)
  function merge3Array(L, B, R) {
    function idx(arr) { var m = {}, order = []; (arr || []).forEach(function (it, i) { var k = itemKey(it, i); if (!(k in m)) { m[k] = it; order.push(k); } }); return { m: m, order: order }; }
    var l = idx(L), b = idx(B), r = idx(R), out = [], done = {};
    function push(k, it) { if (!done[k]) { done[k] = 1; out.push(it); } }
    l.order.forEach(function (k) {
      var inL = true, inR = k in r.m, inB = k in b.m, li = l.m[k];
      if (inR) {
        var ri = r.m[k];
        if (same(li, ri)) push(k, li);
        else if (inB && same(li, b.m[k])) push(k, ri);            // cambiato solo sul remoto
        else if (inB && same(ri, b.m[k])) push(k, li);            // cambiato solo in locale
        else push(k, pickNewer(li, ri));                           // cambiato su entrambi (o senza base)
      } else if (inB) { if (!same(li, b.m[k])) push(k, li); }      // cancellato sul remoto: resta solo se l'ho modificato qui
      else push(k, li);                                            // aggiunto in locale
    });
    r.order.forEach(function (k) {
      if (done[k] || k in l.m) return;
      var inB = k in b.m;
      if (inB) { if (!same(r.m[k], b.m[k])) push(k, r.m[k]); }     // cancellato in locale: resta solo se l'ha modificato l'altro
      else push(k, r.m[k]);                                        // aggiunto sul remoto
    });
    return out;
  }

  function isPlain(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  // Oggetti semplici: unione per proprietà; se la stessa proprietà è cambiata su entrambi i lati vince il più recente (tl/tr)
  function merge3Props(L, B, R, tl, tr) {
    var out = {}, names = {}; [L, B, R].forEach(function (o) { Object.keys(o || {}).forEach(function (k) { names[k] = 1; }); });
    Object.keys(names).forEach(function (k) {
      var inL = L && k in L, inR = R && k in R, inB = B && k in B, lv = L && L[k], rv = R && R[k], bv = B && B[k];
      var pick;
      if (inL && inR && same(lv, rv)) pick = { v: lv };
      else if (inL && inR) pick = inB && same(lv, bv) ? { v: rv } : inB && same(rv, bv) ? { v: lv } : (tl >= tr ? { v: lv } : { v: rv });
      else if (inL) pick = inB ? (same(lv, bv) ? null : { v: lv }) : { v: lv };     // sparita sul remoto
      else if (inR) pick = inB ? (same(rv, bv) ? null : { v: rv }) : { v: rv };     // sparita in locale
      if (pick) out[k] = pick.v;
    });
    return out;
  }

  // Valori sono stringhe JSON (o null = chiave assente). base === undefined = primo collegamento.
  // Ritorna { value, t } con t = istante del cambiamento che ha vinto.
  function mergeKey(key, local, base, remote, tl, tr) {
    if (local === remote) return { value: local, t: Math.max(tl || 0, tr || 0) };
    if (base !== undefined) {
      if (local === base) return { value: remote, t: tr || 0 };
      if (remote === base) return { value: local, t: tl || 0 };
    }
    var L = parse(local), R = parse(remote), B = base === undefined ? undefined : parse(base);
    var arr = ID_ARRAYS[key];
    if (arr && (Array.isArray(L) || L === undefined) && (Array.isArray(R) || R === undefined)) {
      var m = merge3Array(L || [], Array.isArray(B) ? B : (base === undefined ? undefined : []), R || []);
      if (base === undefined) m = merge3Array(L || [], undefined, R || []);
      return { value: JSON.stringify(m), t: Math.max(tl || 0, tr || 0) };
    }
    if (base === undefined) return remote != null ? { value: remote, t: tr || 0 } : { value: local, t: tl || 0 };   // primo collegamento: vale il remoto
    if (isPlain(L) && isPlain(R) && (isPlain(B) || B === undefined)) {
      return { value: JSON.stringify(merge3Props(L, B || {}, R, tl || 0, tr || 0)), t: Math.max(tl || 0, tr || 0) };
    }
    return (tl || 0) >= (tr || 0) ? { value: local, t: tl || 0 } : { value: remote, t: tr || 0 };
  }

  /* ===================== cifratura ===================== */
  function b64(bytes) { var s = '', n = 0x8000; for (var i = 0; i < bytes.length; i += n) s += String.fromCharCode.apply(null, bytes.subarray(i, i + n)); return btoa(s); }
  function unb64(str) { var s = atob(str), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function okUrl(u) { return /^https:\/\//.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(u); }   // http solo per prove in locale
  function normCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  var ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // senza 0 O 1 I
  function newCode() {
    var b = new Uint8Array(20); crypto.getRandomValues(b); var s = '';
    for (var i = 0; i < 20; i++) s += ALPHA[b[i] % 32];
    return s.replace(/(.{5})(?=.)/g, '$1-');   // 100 bit di entropia
  }
  function sha(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return new Uint8Array(b); }); }
  function hex(u) { return Array.prototype.map.call(u, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function deriveId(code) { return sha('vs-id|' + normCode(code)).then(function (h) { return hex(h).slice(0, 32); }); }
  function deriveKey(code) { return sha('vs-key|' + normCode(code)).then(function (h) { return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']); }); }

  function pipe(bytes, Stream, mode) {
    var s = new Blob([bytes]).stream().pipeThrough(new Stream(mode));
    return new Response(s).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function encrypt(plain, code) {
    var raw = new TextEncoder().encode(plain);
    var zip = typeof CompressionStream === 'function' ? pipe(raw, CompressionStream, 'gzip') : Promise.resolve(null);
    return Promise.all([zip, deriveKey(code)]).then(function (r) {
      var body = r[0] || raw, flag = r[0] ? 1 : 0, packed = new Uint8Array(body.length + 1); packed[0] = flag; packed.set(body, 1);
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, r[1], packed).then(function (ct) {
        var out = new Uint8Array(12 + ct.byteLength); out.set(iv, 0); out.set(new Uint8Array(ct), 12); return b64(out);
      });
    });
  }
  function decrypt(data, code) {
    var bytes = unb64(data);
    return deriveKey(code).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, k, bytes.subarray(12)); })
      .then(function (pt) {
        var u = new Uint8Array(pt), flag = u[0], body = u.subarray(1);
        return flag === 1 ? pipe(body, DecompressionStream, 'gzip') : body;
      }).then(function (u) { return new TextDecoder().decode(u); });
  }

  /* ===================== archivio locale ===================== */
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var rawSet = null, rawRemove = null;
  function lsSet(k, v) { try { (rawSet || Storage.prototype.setItem).call(localStorage, k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { (rawRemove || Storage.prototype.removeItem).call(localStorage, k); } catch (e) { /* ok */ } }
  function loadCfg() { var c = parse(ls(CFG)); return c && typeof c === 'object' ? c : null; }
  function saveCfg(c) { lsSet(CFG, JSON.stringify(c)); }
  function readLocal() { var o = {}; KEYS.forEach(function (k) { o[k] = ls(k); }); return o; }
  function writeLocal(map) { Object.keys(map).forEach(function (k) { if (!tracked[k]) return; if (map[k] == null) lsDel(k); else lsSet(k, map[k]); }); }

  /* ===================== applicazione dell'aggiornamento in sospeso (all'avvio, prima dell'app) ===================== */
  function applyPending() {
    var p = parse(ls(PENDING)); if (!p || !p.m || !p.snap) { return false; }
    var cfg = loadCfg() || {}, base = cfg.base || {}, lt = cfg.lt || {}, out = {}, changed = false;
    KEYS.forEach(function (k) {
      if (!(k in p.m)) return;
      var cur = ls(k), r = mergeKey(k, cur, p.snap[k] === undefined ? undefined : p.snap[k], p.m[k], lt[k] || 0, 0).value;
      if (r !== cur) { out[k] = r; changed = true; }
    });
    writeLocal(out); lsDel(PENDING);
    return changed;
  }
  try { if (typeof localStorage !== 'undefined') applyPending(); } catch (e) { /* mai bloccare l'avvio */ }

  /* ===================== stato e rete ===================== */
  var state = { status: 'off', last: 0, error: '', busy: false };
  var listeners = [];
  function emit() { listeners.forEach(function (f) { try { f(state); } catch (e) { /* ok */ } }); }
  function setState(s, err) { state.status = s; state.error = err || ''; emit(); }
  var timer = null, running = false, rerun = false;

  function endpoint(cfg, id) { return String(cfg.url || '').replace(/\/+$/, '') + '/v1/sync/' + id; }
  function http(cfg, id, method, body) {
    var w = root.HubWorker, same = w && w.sharedToken() && String(cfg.url || '').replace(/\/+$/, '') === w.url(((root.VS_SYNC_DEFAULT || {}).url));
    var init = { method: method, headers: { 'Authorization': 'Bearer ' + (same ? w.sharedToken() : cfg.token) } };
    if (body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); init.keepalive = body.data.length < 60000; }
    return fetch(endpoint(cfg, id), init).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  function errText(r) { return (r.body && r.body.error && r.body.error.message) || ('errore ' + r.status); }

  function pull(cfg, id) {
    return http(cfg, id, 'GET').then(function (r) {
      if (r.status === 404) return { rev: 0, keys: {} };
      if (r.status !== 200) throw new Error(errText(r));
      return decrypt(r.body.data, cfg.code).then(function (txt) {
        var d = parse(txt); if (!d || !d.keys) throw new Error('dati remoti illeggibili');
        return { rev: r.body.rev, keys: d.keys };
      }, function () { throw new Error('codice di collegamento errato o dati danneggiati'); });
    });
  }

  function syncOnce(cfg, id, reason) {
    return pull(cfg, id).then(function (rem) {
      var local = readLocal(), base = cfg.base || {}, lt = cfg.lt || {}, first = !cfg.linked, merged = {}, times = {}, dirtyRemote = false, dirtyLocal = false;
      KEYS.forEach(function (k) {
        var rk = rem.keys[k], rv = rk ? rk.v : null, rt = rk ? rk.t : 0;
        var b = first ? undefined : (k in base ? base[k] : null);
        // chiave mai vista né qui né in base e assente sul remoto: nulla da fare
        var r = mergeKey(k, local[k], b, rv, lt[k] || 0, rt);
        merged[k] = r.value; times[k] = r.t;
        if (r.value !== rv) dirtyRemote = true;
        if (r.value !== local[k]) dirtyLocal = true;
      });
      // copia di sicurezza dei dati locali prima del PRIMO collegamento, se c'era qualcosa
      if (first && dirtyLocal && !ls(PRESYNC)) { var has = {}, any = false; KEYS.forEach(function (k) { if (local[k] != null) { has[k] = local[k]; any = true; } }); if (any) lsSet(PRESYNC, JSON.stringify({ at: new Date().toISOString(), keys: has })); }
      var packKeys = {}; KEYS.forEach(function (k) { packKeys[k] = { v: merged[k], t: times[k] || 0 }; });
      var plain = JSON.stringify({ v: 1, keys: packKeys });
      if (plain.length > MAX_PLAIN) throw new Error('troppi dati per la sincronizzazione (' + Math.round(plain.length / 1048576 * 10) / 10 + ' MB)');
      function finish(rev) {
        cfg.base = merged; cfg.rev = rev; cfg.linked = true; cfg.last = Date.now();
        var newLt = {}; KEYS.forEach(function (k) { newLt[k] = times[k] || 0; }); cfg.lt = newLt;
        if (dirtyLocal) { lsSet(PENDING, JSON.stringify({ snap: local, m: merged })); }
        saveCfg(cfg);
        return { pulled: dirtyLocal, pushed: dirtyRemote };
      }
      if (!dirtyRemote) return finish(rem.rev);
      return encrypt(plain, cfg.code).then(function (enc) {
        return http(cfg, id, 'PUT', { baseRev: rem.rev, data: enc });
      }).then(function (r) {
        if (r.status === 200) return finish(r.body.rev);
        if (r.status === 409) { var e = new Error('Conflitto: un altro dispositivo ha inviato dati nello stesso momento. Ricarico e riprovo…'); e.conflict = true; throw e; }
        throw new Error(errText(r));
      });
    });
  }

  function syncNow(reason) {
    var cfg = loadCfg(); if (!cfg || !cfg.code || !cfg.url) return Promise.resolve(null);
    if (ls(PENDING)) { showBanner(); return Promise.resolve(null); }   // un aggiornamento aspetta di essere applicato: prima quello
    if (running) { rerun = true; return Promise.resolve(null); }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setState('offline'); return Promise.resolve(null); }
    running = true; setState('syncing');
    return deriveId(cfg.code).then(function (id) {
      var attempt = 0;
      function go() { return syncOnce(cfg, id, reason).catch(function (e) { if (e && e.conflict && ++attempt < 4) { cfg = loadCfg() || cfg; return go(); } throw e; }); }
      return go();
    }).then(function (res) {
      running = false; state.last = Date.now(); setState('ok');
      if (res && res.pulled) { if (reason === 'start') reloadNow(); else showBanner(); }
      if (rerun) { rerun = false; schedule(1500); }
      return res;
    }, function (e) {
      running = false; var em = (e && e.message) || 'errore di sincronizzazione'; if (e && e.conflict) em = 'Conflitto tra dispositivi: scarico i dati aggiornati e riprovo tra pochi secondi…'; setState('error', em); if (rerun || (e && e.conflict)) { rerun = false; schedule(e && e.conflict ? 2500 : 8000); } return null;
    });
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(function () { syncNow('change'); }, ms); }

  /* ===================== avviso e ricarica ===================== */
  var banner = null, idleT = null;
  // Ricarica per applicare i dati nuovi. Protezione anti-ciclo: mai due ricariche automatiche a meno di 20 secondi.
  function reloadNow() {
    try {
      var last = Number(sessionStorage.getItem('vs_sync_rl') || 0);
      if (Date.now() - last < 20000) { return; }
      sessionStorage.setItem('vs_sync_rl', String(Date.now()));
    } catch (e) { /* senza sessionStorage si ricarica comunque */ }
    try { root.location.reload(); } catch (e) { /* ok */ }
  }
  function pendingLabels() {
    var LABELS = {
      algormind_lessons_v1: 'lezioni',
      algormind_cards_v1: 'flashcard',
      algormind_kids_v1: 'modalità bambini',
      algormind_hub_v1: 'progressi',
      algormind_diary_v1: 'diario',
      algormind_handwork_v1: 'compiti a mano',
      algormind_maps_v1: 'mappe',
      vs_core_v1: 'impostazioni studio'
    };
    try {
      var p = parse(ls(PENDING));
      if (!p || !p.snap || !p.m) return '';
      var changed = [];
      KEYS.forEach(function (k) {
        if (p.snap[k] !== p.m[k]) changed.push(LABELS[k] || k.replace(/^algormind_/, '').replace(/_v1$/, ''));
      });
      if (!changed.length) return '';
      return changed.slice(0, 4).join(', ') + (changed.length > 4 ? '…' : '');
    } catch (e) { return ''; }
  }
  function showBanner() {
    if (typeof document === 'undefined' || banner || !document.body) return;
    banner = document.createElement('div'); banner.id = 'vs-sync-banner'; banner.setAttribute('role', 'status');
    banner.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:400;background:#111827;color:#fff;border-radius:16px;padding:12px 14px;display:flex;gap:12px;align-items:center;box-shadow:0 8px 28px rgba(0,0,0,.35);font:600 14px system-ui,sans-serif';
    var what = pendingLabels();
    var msg = what
      ? ('Dati aggiornati da un altro dispositivo: <b style="font-weight:800">' + what + '</b>.')
      : 'Dati aggiornati da un altro dispositivo.';
    banner.innerHTML = '<span style="flex:1">' + msg + '</span><button type="button" style="min-height:44px;padding:0 16px;border:0;border-radius:12px;background:#22d3ee;color:#04222a;font:700 14px system-ui,sans-serif">Aggiorna</button>';
    banner.querySelector('button').addEventListener('click', reloadNow);
    document.body.appendChild(banner);
    var bump = function () { clearTimeout(idleT); idleT = setTimeout(reloadNow, 20000); };   // se non tocchi nulla per 20 s, si aggiorna da sola
    ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { document.addEventListener(ev, bump, true); }); bump();
  }

  /* ===================== intercettazione delle scritture ===================== */
  function hook() {
    if (typeof Storage === 'undefined' || rawSet) return;
    rawSet = Storage.prototype.setItem; rawRemove = Storage.prototype.removeItem;
    function touched(k) {
      if (!tracked[k]) return;
      var cfg = loadCfg(); if (!cfg || !cfg.code) return;
      cfg.lt = cfg.lt || {}; cfg.lt[k] = Date.now(); lsSet(CFG, JSON.stringify(cfg));
      if (!ls(PENDING)) schedule(5000);
    }
    Storage.prototype.setItem = function (k, v) { var r = rawSet.apply(this, arguments); if (this === root.localStorage) touched(String(k)); return r; };
    Storage.prototype.removeItem = function (k) { var r = rawRemove.apply(this, arguments); if (this === root.localStorage) touched(String(k)); return r; };
  }

  function start() {
    var cfg = loadCfg(); if (!cfg || !cfg.code) return;
    hook(); setState('idle');
    setTimeout(function () { syncNow('start'); }, 800);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { clearTimeout(timer); syncNow('hide'); }
      else if (Date.now() - (state.last || 0) > 30000) syncNow('focus');
    });
    root.addEventListener('online', function () { syncNow('online'); });
    root.addEventListener('pagehide', function () { syncNow('hide'); });
    setInterval(function () { if (document.visibilityState === 'visible') syncNow('timer'); }, 120000);
  }

  /* ===================== collegamento tra dispositivi ===================== */
  function b64u(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function makeLink(cfg) { return 'VS1.' + b64u(JSON.stringify({ u: cfg.url, t: cfg.token, c: cfg.code })); }
  function parseLink(text) {
    var m = /VS1\.([A-Za-z0-9_-]+)/.exec(String(text || '')); if (!m) throw new Error('Codice di collegamento non valido');
    var o; try { o = JSON.parse(unb64u(m[1])); } catch (e) { throw new Error('Codice di collegamento non valido'); }
    if (!o || !o.u || !o.t || !o.c || !okUrl(o.u) || normCode(o.c).length !== 20) throw new Error('Codice di collegamento incompleto');
    return { url: String(o.u).replace(/\/+$/, ''), token: o.t, code: o.c };
  }
  function enable(cfg) {   // salva la configurazione e fa subito la prima sincronizzazione; la ricarica avviene da sola se arrivano dati
    saveCfg({ url: cfg.url, token: cfg.token, code: cfg.code, profile: cfg.profile || '', base: {}, lt: {}, linked: false });
    hook(); setState('idle');
    return deriveId(cfg.code).then(function () { return syncNow('link'); }).then(function () {
      var c = loadCfg();
      if (state.status === 'error') { var e = state.error; if (c && !c.linked) lsDel(CFG); throw new Error(e); }
      if (c && !c.linked) { lsDel(CFG); throw new Error(state.status === 'offline' ? 'Sei offline: riprova con la connessione attiva' : 'Prima sincronizzazione non completata: riprova'); }
      if (!listenersStarted) { listenersStarted = true; start(); }
    });
  }
  var listenersStarted = false;
  function createNew(url, token) { var cfg = { url: String(url || '').trim().replace(/\/+$/, ''), token: String(token || '').trim(), code: newCode() };
    if (!okUrl(cfg.url)) return Promise.reject(new Error('L\'indirizzo deve iniziare con https://'));
    if (!cfg.token) return Promise.reject(new Error('Manca il token'));
    return enable(cfg).then(function () { return makeLink(cfg); }); }
  function connect(linkText) { var cfg; try { cfg = parseLink(linkText); } catch (e) { return Promise.reject(e); } return enable(cfg); }
  // 41.6: PROFILO con nome + password. Dal nome e dalla password si derivano (PBKDF2, 310.000 giri) sia l'identificativo sul server sia la chiave di cifratura:
  // su ogni dispositivo basta riscrivere gli stessi nome e password. Niente codice da copiare. La password non viene mai inviata né salvata.
  function profileCode(name, password) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 310000, salt: enc.encode('vortex-study-profile|' + String(name).trim().toLowerCase()) }, k, 256);
    }).then(function (b) { return hex(new Uint8Array(b)).toUpperCase(); });
  }
  function profileCheck(name, password, url, token, mode, password2) {
    name = String(name || '').trim(); url = String(url || '').trim().replace(/\/+$/, ''); token = String(token || '').trim();
    if (name.length < 3) return 'Il nome del profilo deve avere almeno 3 caratteri';
    if (String(password || '').length < 8) return 'La password deve avere almeno 8 caratteri (meglio una frase)';
    if (mode === 'create' && password !== password2) return 'Le due password non coincidono';
    if (!okUrl(url)) return 'L\'indirizzo del server deve iniziare con https://';
    if (!token) return 'Manca il token del server';
    return '';
  }
  function signIn(mode, name, password, url, token, password2) {
    var err = profileCheck(name, password, url, token, mode, password2); if (err) return Promise.reject(new Error(err));
    url = String(url).trim().replace(/\/+$/, ''); token = String(token).trim(); name = String(name).trim();
    return profileCode(name, password).then(function (code) {
      var cfg = { url: url, token: token, code: code, profile: name };
      return deriveId(code).then(function (id) { return http(cfg, id, 'GET'); }).then(function (r) {
        if (r.status === 401 || r.status === 403) throw new Error('Il server ha rifiutato il token: controlla indirizzo e token');
        if (r.status !== 200 && r.status !== 404) throw new Error(errText(r));
        if (mode === 'create' && r.status === 200) throw new Error('Questo profilo esiste già: usa «Accedi» (o scegli un altro nome)');
        if (mode === 'login' && r.status === 404) throw new Error('Profilo non trovato: nome o password sbagliati, oppure non è ancora stato creato');
        return enable(cfg).then(function () { if (name) rememberProfile(name, url); });
      });
    });
  }
  /* ===== 41.38 GESTIONE PROFILO ===== */
  var KNOWN = 'vs_sync_profiles_v1';   // solo nomi e indirizzo, MAI password. Non fa parte dei dati sincronizzati.
  function profiles() { var a = parse(ls(KNOWN)); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.name === 'string'; }) : []; }
  function rememberProfile(name, url) { name = String(name || '').trim(); if (!name) return; var a = profiles().filter(function (x) { return x.name.toLowerCase() !== name.toLowerCase(); }); a.unshift({ name: name, url: url || '' }); lsSet(KNOWN, JSON.stringify(a.slice(0, 8))); }
  function forgetProfile(name) { lsSet(KNOWN, JSON.stringify(profiles().filter(function (x) { return x.name.toLowerCase() !== String(name || '').trim().toLowerCase(); }))); }
  function ownCfg() { var c = loadCfg(); if (!c || !c.code || !c.profile) throw new Error('Questa gestione vale solo per i profili con nome e password'); return c; }
  function checkPassword(c, password) { return profileCode(c.profile, password).then(function (code) { if (code !== c.code) throw new Error('La password attuale non è giusta'); return code; }); }
  // Cambia nome e/o password: i dati vengono ricifrati con la nuova chiave e salvati sotto il nuovo identificativo; poi si elimina il vecchio.
  function changeProfile(curPw, newName, newPw, newPw2) {
    var c; try { c = ownCfg(); } catch (e) { return Promise.reject(e); }
    newName = String(newName || '').trim(); var changePw = !!newPw; newPw = changePw ? String(newPw) : String(curPw);
    if (newName.length < 3) return Promise.reject(new Error('Il nome del profilo deve avere almeno 3 caratteri'));
    if (changePw && newPw.length < 8) return Promise.reject(new Error('La nuova password deve avere almeno 8 caratteri (meglio una frase)'));
    if (changePw && newPw !== newPw2) return Promise.reject(new Error('Le due nuove password non coincidono'));
    return checkPassword(c, curPw).then(function () { return profileCode(newName, newPw); }).then(function (newCode) {
      if (newCode === c.code) throw new Error('Non è cambiato nulla');
      var oldCfg = c, next = { url: c.url, token: c.token, code: newCode, profile: newName };
      return deriveId(newCode).then(function (nid) { return http(next, nid, 'GET'); }).then(function (r) {
        if (r.status === 200) throw new Error('Esiste già un profilo con questo nome e questa password: scegline un altro');
        if (r.status === 401 || r.status === 403) throw new Error('Il server ha rifiutato il token');
        if (r.status !== 404) throw new Error(errText(r));
        return enable(next).catch(function (e) { saveCfg(oldCfg); throw e; });
      }).then(function () {
        rememberProfile(newName, c.url); if (newName.toLowerCase() !== c.profile.toLowerCase()) forgetProfile(c.profile);
        return deriveId(oldCfg.code).then(function (oid) { return http(oldCfg, oid, 'DELETE'); }).then(function (r) { return { removedOld: r.status === 200 }; }, function () { return { removedOld: false }; });
      });
    });
  }
  // Elimina i dati cifrati dal server e scollega questo dispositivo. I dati sul dispositivo restano.
  function deleteProfile(curPw) {
    var c; try { c = ownCfg(); } catch (e) { return Promise.reject(e); }
    return checkPassword(c, curPw).then(function () { return deriveId(c.code); }).then(function (id) { return http(c, id, 'DELETE').catch(function () { throw new Error('Non riesco a contattare il server per eliminare: se il Worker non è aggiornato alla versione 18.10, aggiornalo su Cloudflare; altrimenti controlla la rete'); }); }).then(function (r) {
      if (r.status === 404 || r.status === 405) throw new Error('Il Worker non supporta ancora «elimina»: aggiorna worker.js (versione 18.10) su Cloudflare');
      if (r.status !== 200) throw new Error(errText(r));
      forgetProfile(c.profile); disconnect(); return true;
    });
  }
  function disconnect() { clearTimeout(timer); lsDel(CFG); lsDel(PENDING); state.status = 'off'; emit(); }
  function current() { var c = loadCfg(); return c && c.code ? { url: c.url, linked: !!c.linked, last: c.last || 0, profile: c.profile || '', link: c.profile ? '' : makeLink(c) } : null; }

  var api = {
    version: (root.VS_VERSION || '?'), status: function () { return { status: state.status, last: state.last || (loadCfg() || {}).last || 0, error: state.error }; },
    profiles: profiles, forgetProfile: forgetProfile, changeProfile: changeProfile, deleteProfile: deleteProfile, config: current, createNew: createNew, connect: connect, signIn: signIn, _profileCode: profileCode, _profileCheck: profileCheck, disconnect: disconnect, syncNow: function () { return syncNow('manual'); },
    onChange: function (f) { listeners.push(f); },
    hasBackup: function () { return !!ls(PRESYNC); }, hasPending: function () { return !!ls(PENDING); },
    reload: function () { try { sessionStorage.removeItem('vs_sync_rl'); } catch (e) { /* ok */ } reloadNow(); },
    _mergeKey: mergeKey, _merge3Array: merge3Array, _encrypt: encrypt, _decrypt: decrypt, _newCode: newCode, _deriveId: deriveId, _parseLink: parseLink, _KEYS: KEYS
  };
  root.VSSync = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    listenersStarted = !!(loadCfg() || {}).code;
  }
})(typeof window !== 'undefined' ? window : globalThis);
