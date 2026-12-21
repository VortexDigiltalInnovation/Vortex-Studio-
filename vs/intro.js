/* Vortex Study 42.9 — INTRO «Chi studia oggi?» (grafica futuristica)
   Perché: l'app partiva subito nell'ultima modalità (o in quella dei Bambini su un telefono nuovo) senza dire nulla.
   Riconoscere da soli chi tiene il telefono NON è possibile in modo affidabile, quindi l'intro fa una cosa semplice e onesta:
     • prima installazione ........ scelta di un tocco: «Sono Bambino» / «Sono un adulto» (poi parte il percorso giusto di ciascuno)
     • profilo Bambini già creato .. scelta di un tocco, con la modalità dell'ultima volta già selezionata e un conto alla rovescia di 5 s
                                    (se non tocchi niente si continua come l'ultima volta: nessun passo in più per chi studia sempre da solo)
     • solo adulti ................. solo un saluto animato di ~1,5 s, poi l'app
   Si vede una volta a ogni avvio dell'app (sessionStorage). Non c'è PIN: la scelta non protegge nulla, è solo il punto di partenza giusto.
   Nei test automatici (navigator.webdriver) non compare, salvo ?intro=1. Niente rete, niente dati inviati.
   v42.9: emoticon sostituite da ritratti veri (personaggi in vs/chars/), schermata di selezione con glass, griglia e glow neon. */
(function () {
  'use strict';
  var KID_KEY = 'algormind_kids_v1', LV_KEY = 'vs_level_v1', OB_KEY = 'vs_onboard_v1', SEEN = 'vs_intro_v1';
  try { if (sessionStorage.getItem(SEEN)) return; } catch (e) { /* senza sessionStorage: si mostra */ }
  if (navigator.webdriver && !/[?&]intro=1\b/.test(location.search)) return;

  function rd(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function has(k) { try { return localStorage.getItem(k) !== null; } catch (e) { return false; } }
  var kid = rd(KID_KEY) || {}, lv = rd(LV_KEY) || {};
  var hasKid = !!kid.onboarded;
  var first = !lv.level && !hasKid && !has(OB_KEY);
  var last = lv.level === 'adult' || lv.level === 'kid' ? lv.level : (hasKid && kid.enabled !== false ? 'kid' : 'adult');
  var mode = first ? 'ask' : (hasKid || last === 'kid') ? 'ask-count' : 'splash';

  var TIPS = [
    'Studia 25 minuti, poi 5 di pausa: il cervello ringrazia.',
    'Prima prova a ricordare, poi controlla. Ricordare è già studiare.',
    'Ripassare dopo 1, 3 e 7 giorni fissa i ricordi meglio di una maratona.',
    'Spiega a voce alta quello che hai letto: scopri subito cosa non sai.',
    'Meglio poco ogni giorno che tanto una volta sola.',
    'Un errore è un indizio: dillo al Tutor e ripartite da lì.',
    'Alterna materie diverse: tiene la mente sveglia.',
    'Scrivere a mano aiuta a ricordare. Anche un disegnino.',
    'Un bicchiere d’acqua e due minuti di pausa: poi si ricomincia meglio.',
    'Una foto alla pagina e la lezione è pronta: parti da lì.'
  ];
  function day() { var d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); }
  function hello() { var h = new Date().getHours(); return h < 6 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'; }
  function esc(s) { return window.VSEsc(s); }

  /* Personaggi reali al posto delle emoji (v42.9 futuristico) */
  var BUD_IMG = {
    drago: 'vs/chars/drago.webp', volpe: 'vs/chars/volpe.webp', panda: 'vs/chars/panda.webp',
    robot: 'vs/chars/robot.webp', unicorno: 'vs/chars/unicorno.webp', gatto: 'vs/chars/gatto.webp'
  };
  var kidImg = (kid.totalStars || 0) < 5 && !hasKid
    ? 'vs/chars/gufo.webp'
    : (BUD_IMG[kid.buddy] || 'vs/chars/gufo.webp');
  var adultImg = 'vs/chars/luna.webp';
  var kidName = (kid.name || '').trim();

  var root = document.createElement('div');
  root.id = 'vs-intro'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Benvenuto in Vortex Study');
  var art = '<div class="vsi-art" aria-hidden="true">' +
    '<div class="vsi-rings"><svg viewBox="0 0 200 200"><circle class="r1" cx="100" cy="100" r="92"/><circle class="r2" cx="100" cy="100" r="72"/><circle class="r3" cx="100" cy="100" r="52"/><circle class="r4" cx="100" cy="100" r="32"/></svg></div>' +
    '<img class="vsi-logo" src="icons/logo-symbol.png" alt="" width="88" height="88">' +
    '<div class="vsi-orb"></div></div>';
  var head = art + '<h1 class="vsi-t">Vortex Study</h1><p class="vsi-tip">' + esc(TIPS[day() % TIPS.length]) + '</p>';
  var tiles = '';
  if (mode !== 'splash') {
    var kidLabel = kidName ? 'Sono ' + esc(kidName) : 'Sono un bambino';
    tiles = '<p class="vsi-q">' + hello() + '! Chi studia oggi?</p><div class="vsi-tiles">' +
      '<button type="button" class="vsi-tile vsi-tile--kid" data-lv="kid">' +
        '<span class="vsi-card">' +
          '<span class="vsi-portrait"><img src="' + kidImg + '" alt="" width="160" height="168" loading="eager"></span>' +
          '<span class="vsi-meta"><b>' + kidLabel + '</b><small>Modalità Bambini · stelle e avventure</small></span>' +
          '<i class="vsi-bar"></i>' +
        '</span></button>' +
      '<button type="button" class="vsi-tile vsi-tile--adult" data-lv="adult">' +
        '<span class="vsi-card">' +
          '<span class="vsi-portrait"><img src="' + adultImg + '" alt="" width="160" height="168" loading="eager"></span>' +
          '<span class="vsi-meta"><b>Sono un adulto</b><small>Lezioni · Tutor AI · mappe mentali</small></span>' +
          '<i class="vsi-bar"></i>' +
        '</span></button></div>' +
      '<p class="vsi-hint" id="vsi-hint"></p>';
  }
  root.innerHTML = '<div class="vsi-bg" aria-hidden="true"></div><div class="vsi-in">' + head + tiles + '</div>';
  (document.body || document.documentElement).appendChild(root);
  document.documentElement.classList.add('vsi-on');

  var timers = [];
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function done() {
    timers.forEach(clearTimeout); timers = [];
    try { sessionStorage.setItem(SEEN, '1'); } catch (e) { /* ok */ }
    root.classList.add('vsi-out'); document.documentElement.classList.remove('vsi-on');
    setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); }, 420);
  }
  function apply(level, n) {
    if (window.VSLevel && window.VSLevel.set) {
      try { var r = window.VSLevel.set(level); if (r && r.reason === 'pin-required' && window.VSLevel.ask) window.VSLevel.ask(); } catch (e) { /* la modalità resta com'era */ }
    } else if ((n || 0) < 50) setTimeout(function () { apply(level, (n || 0) + 1); }, 100);
  }

  /* Primo avvio: dopo Bambino/Adulto, chiedi account (Accedi / Crea / Continua offline).
     Se c’è già un profilo sincronizzato o non è la prima installazione, si salta. */
  function hasSyncProfile() {
    try {
      if (window.VSSync && typeof window.VSSync.config === 'function') {
        var c = window.VSSync.config();
        if (c && (c.linked || c.name || c.code)) return true;
      }
    } catch (e) { /* ok */ }
    try {
      var raw = localStorage.getItem('vs_sync_v1');
      if (raw) {
        var o = JSON.parse(raw);
        if (o && (o.linked || o.name || o.code)) return true;
      }
    } catch (e2) { /* ok */ }
    return false;
  }

  function showAccountStep(level) {
    var df = window.VS_SYNC_DEFAULT || {};
    var hasDef = !!(df.url && df.token);
    var tab = 'login';
    var busy = false;
    var err = '';
    function paint() {
      var needsServer = !hasDef;
      var html =
        '<div class="vsi-bg" aria-hidden="true"></div><div class="vsi-in vsi-account">' +
        '<p class="vsi-kicker">Account</p>' +
        '<h1 class="vsi-title">Il tuo profilo</h1>' +
        '<p class="vsi-sub">Accedi se ce l’hai già, oppure creane uno nuovo. I dati restano cifrati con la tua password.</p>' +
        '<div class="vsi-tabs" role="tablist">' +
          '<button type="button" class="vsi-tab' + (tab === 'login' ? ' on' : '') + '" data-tab="login">Accedi</button>' +
          '<button type="button" class="vsi-tab' + (tab === 'create' ? ' on' : '') + '" data-tab="create">Crea profilo</button>' +
        '</div>' +
        (err ? '<p class="vsi-err" role="alert">' + err.replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }) + '</p>' : '') +
        '<label class="vsi-lab">Nome utente<input id="vsi-name" autocomplete="username" maxlength="40" placeholder="es. famiglia-rossi"></label>' +
        '<label class="vsi-lab">Password<input id="vsi-pw" type="password" autocomplete="' + (tab === 'create' ? 'new-password' : 'current-password') + '" maxlength="80" placeholder="frase segreta"></label>' +
        (tab === 'create' ? '<label class="vsi-lab">Ripeti password<input id="vsi-pw2" type="password" autocomplete="new-password" maxlength="80"></label>' : '') +
        (needsServer
          ? '<label class="vsi-lab">Indirizzo Worker<input id="vsi-url" type="url" placeholder="https://….workers.dev" value="' + (df.url || '') + '"></label>' +
            '<label class="vsi-lab">Token di accesso<input id="vsi-tok" type="password" autocomplete="off" placeholder="VORTEX_ACCESS_TOKEN"></label>'
          : '') +
        '<button type="button" class="vsi-go" id="vsi-submit" ' + (busy ? 'disabled' : '') + '>' +
          (busy ? 'Un attimo…' : (tab === 'create' ? 'Crea e continua' : 'Accedi e continua')) +
        '</button>' +
        '<button type="button" class="vsi-skip" id="vsi-skip">Continua senza account (solo su questo dispositivo)</button>' +
        '<p class="vsi-hint">Potrai collegare o creare un profilo anche dopo, da Tutto → Sincronizza dispositivi.</p>' +
        '</div>';
      root.innerHTML = html;
      root.querySelectorAll('[data-tab]').forEach(function (b) {
        b.onclick = function () { tab = b.getAttribute('data-tab'); err = ''; paint(); };
      });
      var skip = root.querySelector('#vsi-skip');
      if (skip) skip.onclick = function () { apply(level); done(); };
      var sub = root.querySelector('#vsi-submit');
      if (sub) sub.onclick = function () { doSign(level); };
    }
    function val(id) {
      var el = root.querySelector(id);
      return el ? String(el.value || '').trim() : '';
    }
    function doSign(level) {
      if (busy) return;
      var name = val('#vsi-name');
      var pw = val('#vsi-pw');
      var pw2 = val('#vsi-pw2');
      var url = val('#vsi-url') || (df.url || '');
      var tok = val('#vsi-tok') || (df.token || '');
      if (!name || name.length < 2) { err = 'Scrivi un nome utente (almeno 2 caratteri).'; paint(); return; }
      if (!pw || pw.length < 4) { err = 'La password deve avere almeno 4 caratteri.'; paint(); return; }
      if (tab === 'create' && pw !== pw2) { err = 'Le due password non coincidono.'; paint(); return; }
      if (!url) { err = 'Serve l’indirizzo del Worker di sincronizzazione.'; paint(); return; }
      if (!tok) { err = 'Serve il token di accesso (VORTEX_ACCESS_TOKEN).'; paint(); return; }
      if (!window.VSSync || typeof window.VSSync.signIn !== 'function') {
        err = 'Sincronizzazione non pronta. Continua senza account e riprova da Tutto → Sincronizza.';
        paint();
        return;
      }
      busy = true; err = ''; paint();
      window.VSSync.signIn(tab === 'create' ? 'create' : 'login', name, pw, url, tok, pw2)
        .then(function () {
          busy = false;
          apply(level);
          done();
          try {
            if (window.VSSync.hasPending && window.VSSync.hasPending() && window.VSSync.reload) {
              setTimeout(function () { try { window.VSSync.reload(); } catch (e) { /* ok */ } }, 800);
            }
          } catch (e2) { /* ok */ }
        })
        .catch(function (e) {
          busy = false;
          err = (e && e.message) ? e.message : 'Non sono riuscito a collegare il profilo.';
          paint();
        });
    }
    paint();
  }

  function choose(level) {
    apply(level);
    if (first && !hasSyncProfile()) {
      showAccountStep(level);
      return;
    }
    done();
  }

  if (mode === 'splash') { later(done, 1500); root.addEventListener('click', done); return; }
  root.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.vsi-tile'); if (b) choose(b.getAttribute('data-lv')); });
  var first_tile = root.querySelector('.vsi-tile[data-lv="' + (mode === 'ask-count' ? last : 'kid') + '"]');
  if (mode === 'ask-count' && first_tile) {
    first_tile.classList.add('vsi-last');
    var secs = 5, hint = root.querySelector('#vsi-hint');
    var name = last === 'kid' ? (kidName || 'Bambini') : 'adulto';
    first_tile.querySelector('.vsi-bar').style.animationDuration = secs + 's';
    hint.textContent = 'Continuo come ' + name + ' tra ' + secs + ' s — tocca l’altra scelta per cambiare';
    var iv = setInterval(function () { secs--; if (secs > 0) hint.textContent = 'Continuo come ' + name + ' tra ' + secs + ' s — tocca l’altra scelta per cambiare'; }, 1000); timers.push(iv);
    later(function () { choose(last); }, secs * 1000);
  }
  try { (first_tile || root.querySelector('.vsi-tile')).focus({ preventScroll: true }); } catch (e) { /* ok */ }
})();
