/* Vortex Study v14 — guscio: home, navigazione unica e "Tutto".
   Delega ai pulsanti e alle API v13 esistenti: non riscrive nessuna funzione. */
(function () {
  'use strict';
  window.AlgorShell = window.AlgorShell || {};
  window.AlgorShell.version = window.VS_VERSION || '?';
  window.AlgorShell.openImgDiag = function () { return openImgDiag(); };   // 42.9ak: richiamabile anche da fuori (assistenza/test)
  var CAPS = window.VSCaps || [];
  var byId = {};
  CAPS.forEach(function (c) { byId[c.id] = c; });

  // v18.5: famiglia unica — griglia 24, tratto 1.9 arrotondato, riempimento tinto (classe .fl) sulla forma principale.
  var ICON = {
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',   // 42.9o: ingranaggio vero (prima sembrava un sole, come il tema)
    cloud: '<path d="M7.5 18.5a4.2 4.2 0 01-.7-8.3 5.600 5.600 0 0110.600 1.400 3.500 3.500 0 01-.4 6.900z"/>',
    refresh: '<path d="M20 11a8 8 0 00-14.500-3.500M4 4v4h4M4 13a8 8 0 0014.500 3.500M20 20v-4h-4"/>',
    home: '<path class="fl" d="M6 10.2V19a1 1 0 001 1h3.5v-5h3v5H17a1 1 0 001-1v-8.8L12 5z"/><path d="M3.5 11.5L11 4.6a1.4 1.4 0 012 0l7.500 6.900"/><path d="M6 10v9a1 1 0 001 1h3.500v-5h3v5H17a1 1 0 001-1v-9"/>',
    book: '<path class="fl" d="M12 7c-1.700-1.300-4-1.800-7.500-1.600V18c3.500-.2 5.800.3 7.500 1.600 1.700-1.300 4-1.800 7.500-1.600V5.400C16 5.200 13.700 5.700 12 7z"/><path d="M12 7c-1.700-1.300-4-1.800-7.500-1.600V18c3.500-.2 5.800.3 7.500 1.600 1.700-1.300 4-1.800 7.500-1.600V5.400C16 5.200 13.700 5.700 12 7zM12 7v12.600"/>',
    chart: '<rect class="fl" x="4.500" y="12" width="4" height="8" rx="1.200"/><rect class="fl" x="10" y="7" width="4" height="13" rx="1.200"/><rect class="fl" x="15.500" y="4" width="4" height="16" rx="1.200"/><rect x="4.500" y="12" width="4" height="8" rx="1.200"/><rect x="10" y="7" width="4" height="13" rx="1.200"/><rect x="15.500" y="4" width="4" height="16" rx="1.200"/>',
    scan: '<path d="M4 8.500V6a2 2 0 012-2h2.500M15.500 4H18a2 2 0 012 2v2.500M20 15.500V18a2 2 0 01-2 2h-2.500M8.500 20H6a2 2 0 01-2-2v-2.500"/><rect class="fl" x="7.500" y="9" width="9" height="6" rx="1.500"/><path d="M7.500 12h9"/>',
    chat: '<rect class="fl" x="4" y="7.500" width="16" height="12" rx="4.500"/><rect x="4" y="7.500" width="16" height="12" rx="4.500"/><path d="M12 7.500V5M9 12.500h.01M15 12.500h.01M9.500 16c1.400 1 3.600 1 5 0"/><circle cx="12" cy="4" r="1"/>',
    grid: '<rect class="fl" x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect class="fl" x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect class="fl" x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect class="fl" x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/>',
    map: '<circle class="fl" cx="12" cy="12" r="2.800"/><circle cx="12" cy="12" r="2.800"/><circle cx="5" cy="5.500" r="1.900"/><circle cx="19" cy="6" r="1.900"/><circle cx="12" cy="20" r="1.900"/><path d="M10 10.300L6.400 6.900M14 10.500l3.700-3M12 14.800v3.300"/>',
    cards: '<rect class="fl" x="3" y="8" width="13" height="12" rx="2.500"/><rect x="3" y="8" width="13" height="12" rx="2.500"/><path d="M8 8V6.500A2.500 2.500 0 0110.500 4H18a3 3 0 013 3v8a2.500 2.500 0 01-2.500 2.500H16"/>',
    check: '<circle class="fl" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8 12.500l3 3 5-6"/>',
    flag: '<path class="fl" d="M5.500 4.500h11l-2 4 2 4h-11z"/><path d="M5.500 21V4.500h11l-2 4 2 4h-11"/>',
    bag: '<path class="fl" d="M5 8.500h14l-1 11.500H6z"/><path d="M5 8.500h14l-1 11.500H6zM9 8.500V8a3 3 0 016 0v.5"/>',
    lock: '<rect class="fl" x="5" y="11" width="14" height="10" rx="2.800"/><rect x="5" y="11" width="14" height="10" rx="2.800"/><path d="M8 11V8a4 4 0 018 0v3M12 15v2"/>',
    flask: '<path class="fl" d="M10 9.500L5.500 17.500A2.200 2.200 0 007.400 21h9.200a2.200 2.200 0 001.900-3.500L14 9.500z"/><path d="M9 3h6M10 3v6.500l-4.500 8A2.200 2.200 0 007.400 21h9.200a2.200 2.200 0 001.900-3.500L14 9.500V3M8 15h8"/>',
    pen: '<path class="fl" d="M4.500 19.500l1-4L16 5a2.100 2.100 0 013 3L8.500 18.500z"/><path d="M4.500 19.500l1-4L16 5a2.100 2.100 0 013 3L8.500 18.500zM14 7l3 3"/>',
    spark: '<path class="fl" d="M11 4l1.900 5.100L18 11l-5.100 1.900L11 18l-1.900-5.100L4 11l5.100-1.900z"/><path d="M11 4l1.900 5.100L18 11l-5.100 1.900L11 18l-1.900-5.100L4 11l5.100-1.900zM19 15.500l.8 2.200 2.200.8-2.200.8L19 21.500l-.8-2.200-2.200-.8 2.200-.8z"/>',
    save: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 20h14"/>',
    chip: '<rect class="fl" x="6.500" y="6.500" width="11" height="11" rx="2.500"/><rect x="6.500" y="6.500" width="11" height="11" rx="2.500"/><path d="M9.500 2.500v4M14.500 2.500v4M9.500 17.500v4M14.500 17.500v4M2.500 9.500h4M2.500 14.500h4M17.500 9.500h4M17.500 14.500h4"/>',
    smile: '<circle class="fl" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8.500 14c1 1.600 2.300 2.400 3.500 2.400s2.500-.8 3.500-2.400M9 9.500h.01M15 9.500h.01"/>',
    kids: '<circle class="fl" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8.500 14c1 1.600 2.300 2.400 3.500 2.400s2.500-.8 3.500-2.400M9 9.500h.01M15 9.500h.01"/>',
    user: '<circle class="fl" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.600-6 8-6s8 2 8 6"/>',
    help: '<circle class="fl" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M9.500 9.300a2.600 2.600 0 015 .9c0 1.700-2.500 2.200-2.500 3.700M12 17.300h.01"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  var CAPICON = { 'open-scan': 'scan', 'open-hub': 'chart', 'open-lib': 'book', 'open-mathlab': 'flask', 'open-grammarlab': 'pen', 'open-hand': 'pen', 'vs-sync': 'user', 'vs-xtoggle': 'grid', 'open-ai': 'spark', 'vs-data': 'user', 'vs-map': 'map', 'toggle-tutor': 'chat', 'flashcard': 'cards', 'open-export': 'save', 'aiengine': 'chip', 'kids': 'smile', 'help': 'help', 'view-outline': 'list', 'vs-backup': 'save', 'vs-update': 'spark', 'vs-adult': 'lock' };
  function ic(n) { return '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || '') + '</svg>'; }
  function esc(s) { return window.VSEsc(s); }
  function $(s) { return document.querySelector(s); }

  /* 41.74: Scansione fusa nella Home (CTA principale). Barra più leggera: Home, Lezioni, Studio, Ripasso, Altro */
  var NAV_ADULT = [['home', 'Home', 'home'], ['scan', 'Scanner', 'scan'], ['labs', 'Laboratori', 'flask'], ['map', 'Mappe', 'map'], ['profile', 'Profilo', 'user']];
  var NAV_KID = [
    ['kid-missions', 'Sfide', 'flag'], ['home', 'Home', 'home'], ['all', 'Altro', 'grid']];
  var DEST_CAP = { lessons: 'open-lib', study: 'open-hub', scan: 'open-scan', tutor: 'toggle-tutor' };

  var current = 'home';

  function level() { return document.body.classList.contains('kids-on') ? 'kid' : 'adult'; }

  function callPath(code) {
    var m = /^(\w+)\.(\w+)\(\)$/.exec(code);
    if (!m || !window[m[1]] || typeof window[m[1]][m[2]] !== 'function') return false;
    window[m[1]][m[2]](); return true;
  }
  function activate(cap) {
    if (!cap) return false;
    if (cap.requires && !activate(byId[cap.requires])) return false;
    var a = cap.activate || {};
    /* Lazy-load laboratori (math / hand / grammar) se non ancora in memoria */
    if (a.click === '#btn-open-mathlab' && !(window.AlgorMath) && window.VSLabLoader) {
      window.VSLabLoader.openMath(); return true;
    }
    if (a.click === '#btn-open-hand' && !(window.AlgorHand) && window.VSLabLoader) {
      window.VSLabLoader.openHand({}); return true;
    }
    if (a.click === '#btn-open-grammarlab' && window.VSLabLoader && !window.VSLabLoader.isGrammarReady()) {
      window.VSLabLoader.openGrammar(); return true;
    }
    if (a.click) { var el = $(a.click); if (!el) return false; el.click(); return true; }
    if (a.eval) return callPath(a.eval);
    return false;
  }

  /* ---------- home ---------- */
  function subjectName(L) { try { return window.AlgorScanner.SUBJECTS[L.subject].name; } catch (e) { return ''; } }
  function dueCount() { try { return window.AlgorHub.dueCards().length; } catch (e) { return 0; } }
  function partsLine(id) {
    var p = window.VSCore.parts(id), out = [];
    if (!p) return '';
    if (p.cardCount) out.push(p.cardCount + (p.cardCount === 1 ? ' flashcard' : ' flashcard'));
    if (p.quizBest !== null) out.push('Quiz ' + p.quizBest + '%');
    try { var v = window.VSCore.verification(id); if (v && v.done) out.push(v.status === 'verified' ? 'Argomento verificato ✓' : 'Verifica ' + v.done + '/' + v.total); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    return out.join(' · ') || 'Aprila per iniziare';
  }
  function appVersion() { try { return (window.AlgorShell && window.AlgorShell.version) || window.VSCore.version || ''; } catch (e) { return ''; } }
  // 41.38: invito (NON un blocco) a collegare un profilo. Solo per gli adulti, solo se non sei già collegato, e si può chiudere per 7 giorni.
  var NUDGE_KEY = 'vs_sync_nudge_v1';
  function syncConnected() { try { return !!(window.VSSync && window.VSSync.config()); } catch (e) { return true; } }
  function nudgeShown() {
    if (level() !== 'adult' || !window.VSSync || syncConnected()) return false;
    try { return Date.now() > Number(localStorage.getItem(NUDGE_KEY) || 0); } catch (e) { return true; }
  }
  function nudgeHtml() {
    return '<section class="vs-panel vs-sync-nudge" data-sync-nudge><div class="vs-row"><div class="vs-grow"><b>Non sei collegato</b>' +
      '<p class="vs-mu" style="margin:4px 0 10px">Le tue lezioni stanno solo su questo dispositivo. Con un profilo le ritrovi su telefono, tablet e PC.</p>' +
      '<button type="button" class="vs-btn vs-btn--primary" data-act="sync-open">Accedi o crea il profilo</button></div>' +
      '<button type="button" class="vs-link" data-act="sync-later" aria-label="Non ricordarmelo per 7 giorni" style="align-self:flex-start;min-width:44px;min-height:44px">✕</button></div></section>';
  }
  /* Home Adulti «bento» (dal mockup): solo dati veri dell'app */
  function adultHome(cur, due, nudge) {
    var sk = homeSkin();
    function art(n) { return 'vs/ui/' + (sk === 'metal' ? 'm-' : sk === 'poster' && /scan|math|drago/.test(n) ? 'p-' : '') + n + '.webp'; }
    var hub = {}; try { hub = window.AlgorHub.state.hub || {}; } catch (e) {}
    var xp = hub.xp | 0, lv = 1; while (xp >= 50 * lv * (lv + 1)) lv++;
    var lo = 50 * (lv - 1) * lv, hi = 50 * lv * (lv + 1), pc = Math.round((xp - lo) / (hi - lo) * 100);
    var streak = 0, d = new Date(), days = hub.days || {};
    for (var i = 0; i < 400; i++) { var r = days[d.toISOString().slice(0, 10)]; if (r && (r.min > 0 || r.xp > 0)) streak++; else if (i) break; d.setDate(d.getDate() - 1); }
    var p = cur ? window.VSCore.path(cur.id) : null;
    var st = p ? p.stages : [], done = st.filter(function (x) { return x.done; }).length, mp = st.length ? Math.round(done / st.length * 100) : 0;
    function bar(v) { return '<i class="va-bar"><i style="width:' + v + '%"></i></i>'; }
    function b(act, cls, inner, extra) { return '<button type="button" class="va-card ' + cls + '" data-act="' + act + '"' + (extra || '') + '>' + inner + '</button>'; }
    function img(n) { return '<span class="va-img va-sk"><img src="vs/chars/' + n + '.webp" alt="" onload="this.parentNode.classList.remove(\'va-sk\')"></span>'; }
    var id = cur ? ' data-id="' + esc(cur.id) + '"' : '';
    return '<div class="va">' +
      '<header class="va-top"><img src="vs/ui/logo.webp" alt="" width="44" height="44"><b class="va-name">VORTEX<span>STUDY</span></b>' +
        '<div class="va-xp"><strong>Ciao!</strong>' + bar(pc) + '<small>' + xp + ' / ' + hi + ' XP · ' + streak + (streak === 1 ? ' giorno' : ' giorni') + ' 🔥</small></div>' +
        '<button type="button" class="va-avatar" data-act="settings" aria-label="Profilo e impostazioni">' + ic('user') + '<small>LV ' + lv + '</small></button></header>' +
      nudge +
      '<div class="va-grid">' +
        b('scan', 'va-scan', '<img class="va-pic " src="' + art('scan') + '" alt=""><h2>SCANNER AI &amp; STUDIO</h2><p>Inquadra libri o appunti per riassunto, mappa e quiz</p><span class="va-cta">SCANSIONA ORA</span>') +
        b('tutor', 'va-tutor', '<img class="va-pic " src="' + art('tutor') + '" alt=""><h3>TUTOR AI</h3><p>Parla con me</p><span class="va-wave" aria-hidden="true"></span>') +
        b('math', 'va-half', '<img class="va-pic " src="' + art('math') + '" alt=""><h3>LABORATORIO MATEMATICA</h3><p>Figure e formule</p>') +
        b('map', 'va-half', '<img class="va-pic " src="' + art('maps') + '" alt=""><h3>MAPPE MENTALI</h3><p>' + (cur ? esc(cur.topic) : 'Crea la prima lezione') + '</p>') +
      '</div>' +
      (window.VSProfile && window.VSProfile.homeHtml ? window.VSProfile.homeHtml() : '') +
      (cur ? '<section class="va-card va-mission"><em>MISSIONE DI OGGI</em><h3>' + esc(subjectName(cur)) + ': ' + esc(cur.topic) + '</h3><small>' + mp + '% completato</small>' + bar(mp) +
        '<ol class="va-path">' + st.map(function (x) { return '<li class="' + x.state + '"><i>' + (x.done ? '✓' : '') + '</i>' + x.label + '</li>'; }).join('') + '</ol>' +
        '<div class="va-row"><button type="button" class="va-go" data-act="continue"' + id + '>Continua studio</button></div></section>' : '') +
      b('topic', 'va-evo', ic('spark') + '<span><b>Lezione da un argomento</b><small>Due parole e il livello: cerco io le fonti</small></span>') +
      b('pick-tutor', 'va-evo', '<img class="va-pic va-mini" src="' + art('drago') + '" alt=""><span><b>Il tuo compagno</b><small>Livello ' + lv + '</small>' + bar(pc) + '</span>') +
      '<div class="va-three">' +
        b('grammar', '', '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6M9 15l1-3 8-8 2 2-8 8z"/></svg><span>Laboratorio<br>Grammatica</span>') +
        b('voice', '', '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10v4M7 6v12M11 3v18M15 7v10M19 10v4"/></svg><span>Sintesi<br>Vocale AI</span>') +
        b('ar', '', '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/></svg><span>Concetti<br>AR 3D</span>') +
      '</div><div class="va-three va-two">' +
        b('due', '', ic('cards') + '<span>Ripasso · ' + due + ' carte</span>') +
        b('lib', '', ic('book') + '<span>Libreria lezioni</span>') +
      '</div></div>';
  }
  function openMap() { var L = window.VSCore.current() || window.VSCore.lessons()[0]; if (!L) { openNewLessonSheet(); return; } hideLayers(); current = 'map'; window.VSCore.open(L.id, 'map'); markNav(); }

  var HOME_SKINS = { night: 'Notte', light: 'Chiaro', metal: 'Metallo', poster: 'Poster' };
  function homeSkin() { var k = ''; try { k = localStorage.getItem('vs_home_theme') || ''; } catch (e) {} return HOME_SKINS[k] ? k : 'night'; }
  function setHomeSkin(k) {
    try { localStorage.setItem('vs_home_theme', k); } catch (e) {}
    Object.keys(HOME_SKINS).forEach(function (n) { document.body.classList.toggle('va-' + n, n === k); });
  }
  setHomeSkin(homeSkin());
  var KID_SKINS = { pastel: 'Pastello', paper: 'Carta', royal: 'Reale' };
  function kidSkin() { var k = ''; try { k = localStorage.getItem('vs_kids_skin') || ''; } catch (e) {} return KID_SKINS[k] ? k : 'pastel'; }
  function setKidSkin(k) { try { localStorage.setItem('vs_kids_skin', k); } catch (e) {} Object.keys(KID_SKINS).forEach(function (n) { document.body.classList.toggle('ks-' + n, n === k); }); }
  setKidSkin(kidSkin());

  // 1.0.76: modalità giorno per i Bambini
  var KID_MODES = { auto: 'Automatica', light: 'Giorno', dark: 'Notte' };
  function kidMode() { var k = ''; try { k = localStorage.getItem('vs_kids_mode') || ''; } catch (e) {} return KID_MODES[k] ? k : 'auto'; }
  function applyKidMode() {
    var r = document.documentElement, m = document.body.classList.contains('kids-on') ? kidMode() : 'auto';
    if (m !== 'auto') { r.setAttribute('data-vs-theme', m); r.dataset.kidMode = '1'; }
    else if (r.dataset.kidMode) { r.removeAttribute('data-vs-theme'); delete r.dataset.kidMode; }
  }
  function nextKidMode() { var k = Object.keys(KID_MODES); try { localStorage.setItem('vs_kids_mode', k[(k.indexOf(kidMode()) + 1) % k.length]); } catch (e) {} applyKidMode(); }
  applyKidMode();
  new MutationObserver(applyKidMode).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  /** Ruota il tema: Adulti = HOME_SKINS, Bambini = KID_SKINS */
  function cycleTheme() {
    var kids = document.body.classList.contains('kids-on');
    var keys, next, label;
    if (kids) {
      keys = Object.keys(KID_SKINS);
      next = keys[(Math.max(0, keys.indexOf(kidSkin())) + 1) % keys.length];
      setKidSkin(next);
      label = 'Tema: ' + KID_SKINS[next];
      try {
        if (window.AlgorKids && typeof window.AlgorKids.go === 'function') {
          var scr = window.AlgorKids.screen || 'home';
          window.AlgorKids.go(scr);
        }
      } catch (e) { window.VSLog && VSLog.warn('shell', e); }
    } else {
      keys = Object.keys(HOME_SKINS);
      next = keys[(Math.max(0, keys.indexOf(homeSkin())) + 1) % keys.length];
      setHomeSkin(next);
      label = 'Tema: ' + HOME_SKINS[next];
      try { renderHome(); } catch (e) { window.VSLog && VSLog.warn('shell', e); }
    }
    try {
      if (window.VSApp && VSApp.toast) VSApp.toast(label);
      else if (typeof placeToast === 'function') { /* noop */ }
    } catch (e) {}
    // aggiorna etichetta sul pulsante se presente
    try {
      document.querySelectorAll('[data-act="theme"], #kh-theme, #vs-theme-cycle').forEach(function (b) {
        b.setAttribute('title', label);
        b.setAttribute('aria-label', label + ' (tocca per cambiare)');
        var t = b.querySelector('.vs-theme-label');
        if (t) t.textContent = kids ? KID_SKINS[next] : HOME_SKINS[next];
      });
    } catch (e) {}
    return next;
  }

  function renderHome() {
    var home = $('#vs-home'); if (!home) return;
    var lessons = window.VSCore.lessons();
    var cur = window.VSCore.current() || lessons[0] || null;
    var due = dueCount();
    var nextHint = null;
    try {
      if (cur) {
        var nx = window.VSCore.next(cur.id);
        if (nx && nx.act === 'map') nextHint = 'Prossimo passo: mappa concettuale su «' + (cur.topic || 'la lezione') + '»';
        else if (nx && nx.act === 'cards') nextHint = nx.label;
        else if (nx && nx.act === 'drill') nextHint = 'Prossimo passo: esercizi';
        else if (nx && nx.act === 'quiz') nextHint = 'Prossimo passo: verifica';
        else if (nx && nx.act === 'hand') nextHint = 'Prossimo passo: fissa a mano';
        else if (nx && nx.act === 'tutor') nextHint = 'Prossimo passo: studia col Tutor';
      }
    } catch (_e) {}
    var insight = due > 0
      ? (due === 1 ? '1 carta di ripasso in scadenza' : due + ' carte di ripasso in scadenza')
      : (nextHint || (cur ? 'Nessun ripasso urgente · puoi avanzare sul percorso' : 'Inizia scansionando una pagina del libro'));
    var todayMin = 0, weekCards = 0;
    try {
      var hubSt = window.AlgorHub && window.AlgorHub.state;
      if (hubSt && hubSt.hub) {
        var dayKey = new Date().toISOString().slice(0, 10);
        var dayRec = (hubSt.hub.days || {})[dayKey] || (hubSt.hub.today || null);
        if (dayRec && dayRec.min) todayMin = dayRec.min | 0;
        weekCards = hubSt.hub.cardsReviewed | 0;
      }
    } catch (_e2) {}
    var html = '<div class="vs-wrap vs-cockpit">' +
      '<div class="vs-top vs-top--fx">' +
        '<div class="vs-brand"><img class="vs-logo" src="icons/logo-symbol.png" alt="" width="40" height="40">' +
        '<div class="vs-brand-txt"><b>Vortex Study</b><span class="vs-brand-sub">STUDIO · CONTROL</span></div></div>' +
        '<button type="button" class="vs-vtag" data-act="ver" title="Versione dell\'app: tocca per cercare aggiornamenti" aria-label="Versione ' + esc(appVersion()) + ': tocca per cercare aggiornamenti">v' + esc(appVersion()) + '</button>' +
        '<span class="vs-sp"></span>' +
        '<div class="vs-top-right" id="vs-top-right">' +
          '<button type="button" class="vs-kidbtn vs-top-theme" data-act="theme" id="vs-theme-cycle" aria-label="Cambia tema" title="Cambia tema">' +
            '<span aria-hidden="true">🎨</span><span class="vs-gl vs-theme-label">' + (HOME_SKINS[homeSkin()] || 'Tema') + '</span></button>' +
          '<button type="button" class="vs-kidbtn vs-top-gear" data-act="settings" aria-label="Impostazioni">' + ic('cog') + '</button>' +
          '<button type="button" class="vs-kidbtn vs-top-kids" data-act="kids" aria-label="Apri la Modalità Bambini" title="Modalità Bambini">' + ic('kids') + '<span class="vs-gl"> Bambini</span></button>' +
          '<button type="button" class="vs-kidbtn vs-top-guide" data-act="guide" aria-label="Apri la guida passo passo" title="Guida"><span>?<span class="vs-gl"> Guida</span></span></button>' +
        '</div></div>';
    if (nudgeShown()) html += nudgeHtml();

    /* INSIGHT — riga stato sistema */
    html += '<p class="vs-insight" role="status"><span class="vs-insight-dot" aria-hidden="true"></span>' + esc(insight) + '</p>';

    /* 1. CONTINUA — priorità massima */
    if (cur) {
      html += '<section class="vs-panel vs-panel--fx vs-panel--continue" data-continue>' +
        '<div class="vs-sec-label">01 · CONTINUA</div>' +
        '<div class="vs-row vs-row--cover">' +
          '<div class="vs-cover" data-cover="' + esc(cur.id) + '"></div>' +
          '<div class="vs-grow"><p class="vs-mu">Da dove eri rimasto</p>' +
          '<h3 class="vs-h">' + esc(cur.topic) + '</h3>' +
          '<span class="vs-chip">' + esc(subjectName(cur)) + '</span></div></div>' +
        '<p class="vs-mu vs-parts">' + esc(partsLine(cur.id)) + '</p>' +
        pathStrip(cur.id) + homeGo(cur.id) +
        '</section>';
    } else {
      html += '<section class="vs-panel vs-panel--fx vs-panel--empty">' +
        '<div class="vs-sec-label">01 · CONTINUA</div>' +
        '<h3 class="vs-h">Nessuna lezione ancora</h3>' +
        '<p class="vs-mu">Scansiona la prima pagina in pochi secondi: l’AI costruisce struttura, termini e ripasso.</p>' +
        '</section>';
    }

    /* 2. OGGI — metriche + ripasso */
    html += '<section class="vs-panel vs-panel--fx vs-panel--today">' +
      '<div class="vs-sec-label">02 · OGGI</div>' +
      '<div class="vs-metrics">' +
        '<div class="vs-metric' + (due ? ' vs-metric--hot' : '') + '"><b>' + due + '</b><span>in ripasso</span></div>' +
        '<div class="vs-metric"><b>' + (todayMin || '·') + '</b><span>min oggi</span></div>' +
        '<div class="vs-metric"><b>' + lessons.length + '</b><span>lezioni</span></div>' +
      '</div>' +
      (weekCards ? '<p class="vs-mu vs-week-line">Carte ripassate in totale: <b>' + weekCards + '</b></p>' : '') +
      '<button type="button" class="vs-qbtn vs-qbtn--wide" data-act="due">' +
        '<span class="vs-qico">' + ic('cards') + '</span>' +
        '<b>Apri il ripasso</b><small>' + (due ? due + ' carte da consolidare' : 'Sei in pari — ripasso leggero disponibile') + '</small>' +
        (due ? '<i class="vs-qbadge">' + (due > 99 ? '99+' : due) + '</i>' : '') +
      '</button></section>';

    /* 3. CREA — ingresso materiale (priorità alta, sotto il ciclo attivo) */
    html += '<section class="vs-panel vs-panel--fx vs-panel--create">' +
      '<div class="vs-sec-label">03 · CREA</div>' +
      '<button type="button" class="vs-scan-cta vs-scan-cta--fx" data-act="newlesson" aria-label="Crea una nuova lezione">' +
        '<span class="vs-scan-ico" aria-hidden="true">' + ic('scan') + '</span>' +
        '<span class="vs-scan-txt"><b>' + (lessons.length ? 'Nuova lezione' : 'Crea la prima lezione') + '</b>' +
        '<small>Foto del libro · appunti · argomento con AI</small></span>' +
        '<span class="vs-scan-glow" aria-hidden="true"></span>' +
      '</button></section>';

    /* Supporto al ciclo (non compete con Continua / Ripasso) */
    html += '<section class="vs-support">' +
      '<div class="vs-sec-label">SUPPORTO</div>' +
      '<div class="vs-quick vs-quick--fx vs-quick--support">' +
        (cur ? '<button type="button" class="vs-qbtn" data-act="tutor"><span class="vs-qico">' + ic('chat') + '</span><b>Tutor</b><small>Sul materiale in corso</small></button>' : '') +
        '<button type="button" class="vs-qbtn" data-act="lib"><span class="vs-qico">' + ic('book') + '</span><b>Libreria</b><small>Tutte le lezioni</small></button>' +
        '<button type="button" class="vs-qbtn" data-act="all"><span class="vs-qico">' + ic('grid') + '</span><b>Altri strumenti</b><small>Laboratori · mappa · utilità</small></button>' +
      '</div>' +
      '<p class="vs-mu vs-hierarchy-hint">Ciclo consigliato: <b>Continua</b> → studia → verifica → <b>Ripasso</b>. Il resto è supporto.</p>' +
      '</section>';

    html += '</div>';
    home.innerHTML = adultHome(cur, due, nudgeShown() ? nudgeHtml() : '');
    try { if (window.AlgorCover) window.AlgorCover.paintAll(home); } catch (e) { /* ok */ }
  }
  function showHome() {
    // 41.16: ai Bambini «Home» è la Home dei Bambini (prima apriva la Home adulti SOPRA l'app Bambini: le altre voci della barra restavano coperte e «Bambini» non faceva nulla)
    if (level() === 'kid') { hideLayers(); closeModals(); document.body.classList.remove('vs-lesson-open', 'vs-modal-open'); current = 'home'; markNav(); try { window.AlgorKids.go('home'); } catch(e){window.VSLog&&VSLog.warn('shell',e)} return; }
    renderHome(); document.body.classList.add('vs-home-on'); document.body.classList.remove('vs-lesson-open','vs-modal-open'); hideAll(); hideLesson(); closeModals(); current = 'home'; markNav(); }
  function hideHome() { document.body.classList.remove('vs-home-on'); }
  // nasconde anche lo studio guidato (v15): è un'altra schermata a tutto campo sopra la scheda lezione
  function hideLesson() { document.body.classList.remove('vs-lesson-on'); document.body.classList.remove('vs-tutor-on'); }
  function hideLayers() { hideHome(); hideAll(); hideLesson(); }

  /* ---------- Tutto ---------- */
  function hasBackup() { try { return !!localStorage.getItem('vs_backup_pre14'); } catch (e) { return false; } }
  // 41.38: voci di «Altro» che esistevano già in un altro punto visibile. La funzione NON viene tolta: resta dove si usa davvero.
  //   «Compito a mano» → penna nella schermata Studio + passo «Fissa» del percorso (Home/Tutor)
  //   «Narratore della mappa» → è il Tutor, sempre presente nella barra
  //   «Aiuto» (adulti) → «? Guida» in alto nella Home      «Modalità Bambini» (adulti) → pulsante «Bambini» in alto nella Home
  //   «Scansiona» (Bambini) → «Crea un'altra lezione» nella Home dei Bambini
  var MENU_DUP = { a: { 'open-hand': 1, 'toggle-tutor': 1, 'help': 1, 'kids': 1, 'open-ai': 1 }, k: { 'open-hand': 1, 'toggle-tutor': 1, 'open-scan': 1 } };   // 41.90: Bambini torna in barra Home adulti → non in Altro
  var DOCK_DUP = { 'open-scan': 1, 'open-hub': 1, 'open-lib': 1 };   // già nella barra in basso (solo adulti)
  // 41.8: «Tutto» riordinato per SCOPO. Niente voci già presenti nella barra in basso (Scansiona, Lezioni, Home, Studio, Ripasso),
  // niente doppioni (Home, «Vista Elenco» = lo switch Mappa/Elenco di Studio, «Tutor» ≠ Tutor della barra), e ogni voce dice cosa fa.
  // [id, etichetta, descrizione, per chi: 'a' adulti, 'k' bambini, 'ak' entrambi]
  var MENU = [
    /* Nucleo studio adulti = Home (Continua / Oggi / Crea). Qui solo supporto. */
    ['Ciclo di studio', [
      ['open-hub', 'Ripasso e progressi', 'Carte in scadenza, Pomodoro e risultati', 'a'],
      ['vs-map', 'Mappa della lezione', 'Albero dei concetti della lezione corrente', 'a']]],
    ['Approfondisci', [
      ['toggle-tutor', 'Tutor sulla mappa', 'Spiega e interroga i nodi della mappa', 'ak'],
      ['flashcard', 'Mappa a memoria', 'Nasconde i riquadri: provi a ricordare e scopri toccando', 'ak'],
      ['open-hand', 'Fissa a mano', 'Riassunto o mappa scritti a mano: valutazione AI', 'ak'],
      ['open-mathlab', 'Laboratorio matematica', 'Figure, formule ed esercizi guidati', 'a'],
      ['open-grammarlab', 'Laboratorio analisi', 'Grammatica e logica con guida vocale', 'a']]],
    ['Crea altro', [
      ['open-ai', 'Mappa con l’AI', 'Scrivi un argomento e ottieni una mappa pronta', 'a']]],
    ['Le mie lezioni', [
      ['open-scan', 'Scansiona compito', 'Fotografa la pagina e creo la lezione', 'k'],
      ['open-lib', 'Tutte le lezioni', 'Elenco, diario e lezioni salvate', 'k'],
      ['open-hub', 'Progressi e diario', 'Risultati, Pomodoro e diario di studio', 'k']]],
    ['Dati e profilo', [
      ['vs-data', 'Sincronizzazione e backup', 'Profilo, esporta e importa, copia di sicurezza', 'a']]],
    ['Impostazioni e app', [
      ['vs-update', 'Aggiornamenti e cache', 'Cerca nuove versioni, installa l\u2019app, pulisci la cache', 'ak'],
      ['vs-xtoggle', 'Pulsanti X di chiusura', 'Mostra o nascondi le X: nell\u2019app installata su Android si chiude col gesto indietro', 'a'],
      ['aiengine', 'Motore AI', 'Chiave e server per Tutor e mappe con l’AI', 'a'],
      ['kids', 'Modalità Bambini', 'Profilo bambino: nome, stelle e codice genitori', 'a'],   // per i bambini c\u2019è già il lucchetto «Area adulti» nella barra
      ['help', 'Aiuto', 'Come si usa l’app, passo dopo passo', 'a']]],
    ['Aiuto', [['help', 'Come si usa l’app', 'Una guida breve, passo dopo passo', 'k']]],
    ['Genitori', [['vs-adult', 'Area adulti', 'Torna alla versione completa dell’app', 'k']]]
  ];
  function renderAll() {
    var el = $('#vs-all'); if (!el) return;
    var lvl = level(), who = lvl === 'kid' ? 'k' : 'a', groups = '', shown = {};
    var visible = CAPS.filter(function (c) { return !c.internal && !(c.adultOnly && lvl === 'kid'); });
    function tile(id, lab, hint) {
      return '<button type="button" class="vs-panel vs-cap' + (lvl === 'adult' ? ' vs-cap--fx' : '') + '" data-cap="' + esc(id) + '">' +
        ic(CAPICON[id] || 'grid') +
        '<span class="vs-cap-t"><b>' + esc(lab) + '</b><small>' + esc(hint) + '</small></span></button>';
    }
    MENU.forEach(function (g) {
      if (who === 'a' && (g[0] === 'Dati e profilo' || g[0] === 'Impostazioni e app')) return;   // 41.97: adulti → ⚙️
      if (who === 'k' && (g[0] === 'Impostazioni e app' || g[0] === 'Aiuto' || g[0] === 'Genitori')) return;   // 42.9m: Bambini → ⚙️ (Impostazioni)
      var h = '';
      g[1].forEach(function (m) {
        if (m[3].indexOf(who) < 0) return;
        if (MENU_DUP[who] && MENU_DUP[who][m[0]]) return;
        if (m[0] === 'vs-xtoggle') { if (!window.VSGestures) return; }
        else if (m[0] === 'vs-data' || m[0] === 'vs-map') { /* sempre disponibili */ }
        else if (m[0] === 'vs-sync') { if (!window.VSSync) return; }
        else if (m[0] === 'vs-backup') { if (!hasBackup()) return; }
        else if (m[0] === 'vs-adult') { if (!window.VSLevel) return; }
        else if (m[0] === 'vs-update') { /* sempre disponibile */ }
        else if (!visible.some(function (x) { return x.id === m[0]; })) return;
        shown[m[0]] = 1; h += tile(m[0], m[1], m[2]);
      });
      if (h) {
        groups += (lvl === 'adult' ? '<div class="vs-sec-label">' + esc(g[0]).toUpperCase() + '</div>' : '<h3 class="vs-h3">' + g[0] + '</h3>') +
          '<div class="vs-caps">' + h + '</div>';
      }
    });
    // rete di sicurezza: una funzione nuova non prevista dal menu compare comunque (41.90: senza secondo titolo «Altro», unificato nella stessa pagina)
    var rest = '';
    var planned = {}; MENU.forEach(function (g) { g[1].forEach(function (m) { planned[m[0]] = 1; }); });
    visible.forEach(function (c) { if (shown[c.id] || planned[c.id] || c.id === 'view-outline') return; if (DOCK_DUP[c.id] && lvl === 'adult') return; rest += tile(c.id, c.label, ''); });
    if (rest) groups += (lvl === 'adult' ? '<div class="vs-sec-label">ALTRO</div>' : '') + '<div class="vs-caps">' + rest + '</div>';
    el.innerHTML = '<div class="vs-wrap' + (lvl === 'adult' ? ' vs-tools-fx' : '') + '">' +
      (lvl === 'adult' ? '<p class="vs-sec-label">MODULO</p><h2 class="vs-h2">Strumenti</h2><p class="vs-mu" style="margin:0 0 14px">Laboratori, mappa e utilità. Impostazioni e motore AI sono nell’ingranaggio in alto.</p>'
        : '<h2 class="vs-h2">Altro</h2><p class="vs-mu" style="margin:0 0 12px">Lezioni e strumenti. Le impostazioni sono nell’ingranaggio in alto.</p>') +
      groups + '</div>';
  }
  function showAll() {
    /* current PRIMA di chiudere altro, altrimenti il MutationObserver richiama showHome e si blocca */
    current = 'all';
    try { document.body.classList.remove('vs-tutor-on', 'vs-home-on', 'vs-lesson-on'); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    document.body.classList.add('vs-all-on');
    markNav();
    try { renderAll(); } catch (err) { try { var el0 = document.getElementById('vs-all'); if (el0) el0.innerHTML = '<div class="vs-wrap"><h2 class="vs-h2">Altro</h2><p class="vs-mu">Menu temporaneamente non disponibile.</p></div>'; } catch(e2){window.VSLog&&VSLog.warn('shell',e2)} }
    try { var el = document.getElementById('vs-all'); if (el) { el.scrollTop = 0; } } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    try { closeModals(); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
  }
  function hideAll() { document.body.classList.remove('vs-all-on'); }
  function downloadBackup() {
    try {
      var blob = new Blob([localStorage.getItem('vs_backup_pre14') || '{}'], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'vortex-study-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      return true;
    } catch (e) { return false; }
  }


  function openUpdatePanel() {
    var ver = appVersion() || '?';
    var old = document.getElementById('vs-update-panel');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'vs-update-panel';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Aggiornamenti e cache');
    el.innerHTML = '<div class="vs-upd-backdrop" data-upd="close"></div>' +
      '<div class="vs-upd-sheet">' +
      '<header><b>Aggiornamenti e cache</b><button type="button" data-upd="close" aria-label="Chiudi">×</button></header>' +
      '<p class="vs-upd-ver">Versione installata: <strong>v' + esc(ver) + '</strong></p>' +
      '<div class="vs-upd-actions">' +
      '<button type="button" class="vs-btn vs-btn--primary" data-upd="check">Cerca nuove versioni</button>' +
      '<button type="button" class="vs-btn" data-upd="install">Installa l\'app sul dispositivo</button>' +
      '<button type="button" class="vs-btn" data-upd="cache">Pulisci cache e ricarica</button>' +
      '</div>' +
      '<p class="vs-upd-hint" id="vs-upd-msg">Se dopo un aggiornamento non vedi i cambiamenti, usa «Pulisci cache e ricarica».</p>' +
      '</div>';
    document.body.appendChild(el);
    function msg(t) { var m = document.getElementById('vs-upd-msg'); if (m) m.textContent = t; }
    el.addEventListener('click', function (e) {
      var a = e.target.closest('[data-upd]'); if (!a) return;
      var act = a.dataset.upd;
      if (act === 'close') { el.remove(); return; }
      if (act === 'check') {
        msg('Controllo in corso…');
        if (!('serviceWorker' in navigator)) { msg('Service Worker non disponibile in questo browser.'); return; }
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (!reg) { msg('App non registrata come PWA. Apri da https e reinstalla.'); return; }
          return reg.update().then(function () {
            if (reg.waiting) {
              msg('Nuova versione pronta. Ricarico…');
              reg.waiting.postMessage('SKIP_WAITING');
              setTimeout(function () { location.reload(); }, 400);
            } else if (reg.installing) {
              msg('Download nuova versione… attendi qualche secondo.');
              reg.installing.addEventListener('statechange', function () {
                if (reg.waiting) { reg.waiting.postMessage('SKIP_WAITING'); location.reload(); }
              });
            } else {
              msg('Sei già aggiornato alla v' + ver + '. Se non vedi le novità, prova «Pulisci cache».');
            }
          });
        }).catch(function () { msg('Controllo non riuscito. Controlla la connessione.'); });
        return;
      }
      if (act === 'install') {
        el.remove();
        try { if (window.VSInstall) window.VSInstall.prompt(); else msg('Installazione non disponibile.'); } catch(x){window.VSLog&&VSLog.warn('shell',x)}
        return;
      }
      if (act === 'cache') {
        msg('Pulizia cache…');
        var jobs = [];
        if ('serviceWorker' in navigator) {
          jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
            return Promise.all(rs.map(function (r) { return r.unregister(); }));
          }));
        }
        if (window.caches) {
          jobs.push(caches.keys().then(function (ks) {
            return Promise.all(ks.map(function (k) { return caches.delete(k); }));
          }));
        }
        Promise.all(jobs).then(function () {
          msg('Cache svuotata. Ricarico…');
          setTimeout(function () { location.reload(true); }, 350);
        }).catch(function () {
          msg('Pulizia parziale. Ricarico comunque…');
          setTimeout(function () { location.reload(true); }, 350);
        });
      }
    });
    return true;
  }

  /* 41.96 — scheda di scelta riusabile (stile del pannello Aggiornamenti) */
  function openChoiceSheet(title, items, hint) {
    var old = document.getElementById('vs-update-panel'); if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'vs-update-panel';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
    el.innerHTML = '<div class="vs-upd-backdrop" data-ch="close"></div><div class="vs-upd-sheet">' +
      '<header><b>' + esc(title) + '</b><button type="button" data-ch="close" aria-label="Chiudi">×</button></header>' +
      '<div class="vs-upd-actions">' + items.map(function (it, i) {
        return '<button type="button" class="vs-btn' + (i === 0 ? ' vs-btn--primary' : '') + '" data-ch="' + i + '">' + (it.icon ? ic(it.icon) : '') + '<span>' + esc(it.label) + '</span></button>';
      }).join('') + '</div>' + (hint ? '<p class="vs-upd-hint">' + esc(hint) + '</p>' : '') + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ch]'); if (!b) return;
      el.remove();
      if (b.dataset.ch === 'close') return;
      try { items[+b.dataset.ch].run(); } catch(x){window.VSLog&&VSLog.warn('shell',x)}
    });
    return true;
  }
  /* 42.9m — scelta del laboratorio (Home adulti → Laboratori) */
  function openLabsSheet() {
    return openChoiceSheet('Laboratori', [
      { icon: 'flask', label: 'Matematica e geometria', run: function () { try { if (window.AlgorMath) window.AlgorMath.open(); else if (window.VSLabLoader) window.VSLabLoader.openMath(); else openCapability('open-mathlab'); } catch (x) { openCapability('open-mathlab'); } } },
            { icon: 'pen', label: 'Riassunto e compiti a mano', run: function () { openCapability('open-hand'); } },
      { icon: 'cards', label: 'Mappa a memoria', run: function () { openCapability('flashcard'); } }
    ], 'Scegli il laboratorio: figure e formule, analisi con la voce, elaborati scritti a mano.');
  }
  function openNewLessonSheet() {
    return openChoiceSheet('Nuova lezione', [
      { icon: 'scan', label: 'Da una foto del libro', run: function () { openCapability('open-scan'); } },
      { icon: 'spark', label: 'Da un argomento con l’AI', run: function () { openCapability('open-ai'); } }
    ], 'Con la foto creo lezione, mappa e flashcard dalla pagina; con l’argomento scrivi un tema e ottieni una mappa pronta.');
  }
  function openDataSheet() {
    var items = [];
    if (window.VSSyncUI) items.push({ icon: 'user', label: 'Profilo e sincronizzazione', run: function () { openCapability('vs-sync'); } });
    items.push({ icon: 'save', label: 'Esporta, importa e mappe salvate', run: function () { openCapability('open-export'); } });
    if (hasBackup()) items.push({ icon: 'cloud', label: 'Scarica il backup di sicurezza', run: function () { downloadBackup(); } });
    return openChoiceSheet('Sincronizzazione e backup', items, 'Tutto ciò che riguarda salvare, spostare e ritrovare i tuoi dati.');
  }

  /* 42.3 — Diagnostica immagini: perché mancano o sono state scartate (dati solo di questo dispositivo) */
  function imgDiagReport() {
    var a = []; try { a = (window.VSImgDiag && window.VSImgDiag.read()) || []; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var pts = a.filter(function (x) { return x && x.slot !== undefined && x.ok !== undefined; }), bad = a.filter(function (x) { return x && x.bad; });
    if (!pts.length && !bad.length) return { head: 'Ancora nessun dato.', body: 'Apri una lezione nuova o creane una: qui comparirà, per ogni punto d’immagine, cosa è stato cercato e perché è stata scelta o scartata.', text: 'Diagnostica immagini: nessun dato.' };
    var n = pts.length, ok = pts.filter(function (x) { return x.ok; }).length, maps = pts.filter(function (x) { return x.ok && x.map; }).length, none = n - ok;
    var pct = function (v) { return n ? Math.round(v * 100 / n) + '%' : '0%'; };
    var why = {}; pts.forEach(function (x) { if (!x.ok) why[x.why || '?'] = (why[x.why || '?'] || 0) + 1; Object.keys(x.rej || {}).forEach(function (k) { why['scartata: ' + k] = (why['scartata: ' + k] || 0) + x.rej[k]; }); });
    var top = Object.keys(why).sort(function (p, q) { return why[q] - why[p]; }).slice(0, 5).map(function (k) { return why[k] + '× ' + k; });
    var head = 'Ultimi ' + n + ' punti: trovate ' + pct(ok) + ' · mappe ' + pct(maps) + ' · senza immagine ' + pct(none) + (bad.length ? ' · segnalate a mano ' + bad.length : '');
    var rows = pts.slice(-12).reverse().map(function (x) {
      var q = (x.q && x.q[0]) ? '«' + x.q[0] + '»' : '';
      return (x.lesson || '?') + ' · ' + (x.slot || '?') + ' · ' + q + (x.ok ? ' → ' + (x.pick || '?') + (x.map ? ' (mappa)' : '') + (x.qi > 0 ? ' [ricerca n.' + (x.qi + 1) + ']' : '') : ' → ✕ ' + (x.why || ''));
    });
    var body = (top.length ? 'Motivi più frequenti: ' + top.join('; ') + '.\n\n' : '') + rows.join('\n');
    return { head: head, body: body, text: 'Diagnostica immagini — ' + head + '\n' + body };
  }
  function openImgDiag() {
    var r; try { r = imgDiagReport(); } catch (err) { r = { head: 'Impossibile leggere i dati.', body: String(err && err.message || err), text: 'Diagnostica immagini: errore di lettura.' }; }
    var old = document.getElementById('vs-update-panel'); if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'vs-update-panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Diagnostica immagini');
    /* 42.9ak: se le foto sono spente la diagnostica lo dice (e permette di riaccenderle) invece di restare vuota */
    var imgOff = false; try { imgOff = !!(window.VSImgDiag && window.VSImgDiag.enabled && !window.VSImgDiag.enabled()); } catch(x){window.VSLog&&VSLog.warn('shell',x)}
    if (imgOff) r.text = 'ATTENZIONE: le foto nelle lezioni sono DISATTIVATE su questo dispositivo.\n' + r.text;
    var offBox = imgOff ? '<p class="vs-upd-hint" id="vs-img-off" style="background:#fff7d6;color:#3b2f00;border:2px solid #d99a00;border-radius:12px;padding:10px"><b>⚠️ Le foto nelle lezioni sono DISATTIVATE.</b> Per questo non compaiono e qui non c’è nessun dato. L’impostazione si sincronizza tra i dispositivi: basta averle spente una volta.</p>' : '';
    var offBtn = imgOff ? '<button type="button" class="vs-btn vs-btn--primary" data-ch="imgon">' + ic('refresh') + '<span>Riattiva le foto</span></button>' : '';
    el.innerHTML = '<div class="vs-upd-backdrop" data-ch="close"></div><div class="vs-upd-sheet"><header><b>Diagnostica immagini</b><button type="button" data-ch="close" aria-label="Chiudi">×</button></header>' + offBox +
      '<p class="vs-upd-hint"><b>' + esc(r.head) + '</b></p><pre class="vs-diag">' + esc(r.body) + '</pre>' +
      '<div class="vs-upd-actions">' + offBtn + '<button type="button" class="vs-btn' + (imgOff ? '' : ' vs-btn--primary') + '" data-ch="test">' + ic('refresh') + '<span>Prova ora le fonti di foto</span></button><button type="button" class="vs-btn" data-ch="copy">' + ic('save') + '<span>Copia il report</span></button><button type="button" class="vs-btn" data-ch="clear">' + ic('x') + '<span>Azzera i dati</span></button></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ch]'); if (!b) return;
      if (b.dataset.ch === 'close') { el.remove(); return; }
      if (b.dataset.ch === 'clear') { try { window.VSImgDiag.clear(); } catch(x){window.VSLog&&VSLog.warn('shell',x)} el.remove(); return; }
      if (b.dataset.ch === 'imgon') {
        try { window.VSImgDiag.setEnabled(true); } catch(x){window.VSLog&&VSLog.warn('shell',x)}
        var ob = el.querySelector('#vs-img-off'); if (ob) { ob.innerHTML = '<b>✓ Foto riattivate.</b> Chiudi e riapri la lezione: le foto verranno cercate.'; ob.style.background = '#e6f7ec'; ob.style.borderColor = '#2f9e5b'; ob.style.color = '#0b3d1f'; }
        b.remove(); return;
      }
      if (b.dataset.ch === 'test') {   /* 42.9p: prova dal vivo di Wikipedia, Commons, Openverse e del caricamento di una foto */
        var sp = b.querySelector('span'), pre = el.querySelector('.vs-diag');
        if (!window.VSImgDiag || !window.VSImgDiag.test) { pre.textContent = 'Il modulo delle immagini non è ancora pronto: riprova tra un istante.'; return; }
        sp.textContent = 'Provo…'; b.disabled = true;
        window.VSImgDiag.test().then(function (t) { r.text += '\n\nProva fonti:\n' + t; pre.textContent = 'Prova delle fonti (adesso):\n' + t + '\n\n' + r.body; }, function (er) { pre.textContent = 'Prova non riuscita: ' + (er && er.message || er); }).then(function () { sp.textContent = 'Riprova le fonti'; b.disabled = false; });
        return;
      }
      if (b.dataset.ch === 'copy') { try { navigator.clipboard.writeText(r.text); b.querySelector('span').textContent = 'Copiato ✓'; } catch (x) { b.querySelector('span').textContent = 'Copia non riuscita'; } }
    });
    return true;
  }

  /* 41.97 — Impostazioni (⚙️): 3 voci ordinate */
  function openSettingsSheet() {
    if (level() === 'kid') return openChoiceSheet('Impostazioni', [   // 42.9m: ai Bambini l'ingranaggio apre SOLO le impostazioni; «Altro» resta per laboratori e lezioni
      { label: ({ auto: '🌓', light: '☀️', dark: '🌙' })[kidMode()] + ' Modalità: ' + KID_MODES[kidMode()], run: function () { nextKidMode(); openSettingsSheet(); } },
      { label: '🎨 Cambia tema → ' + KID_SKINS[kidSkin()], run: function () { cycleTheme(); openSettingsSheet(); } },
      { icon: 'spark', label: 'Grafica Home: ' + KID_SKINS[kidSkin()], run: function () { openChoiceSheet('Grafica della Home', Object.keys(KID_SKINS).map(function (k) { return { icon: 'spark', label: (k === kidSkin() ? '✓ ' : '') + KID_SKINS[k], run: function () { setKidSkin(k); openSettingsSheet(); } }; }), ''); } },
      { icon: 'lock', label: 'Area genitori', run: function () { try { window.AlgorKids.go('parent'); } catch(x){window.VSLog&&VSLog.warn('shell',x)} } },
      { icon: 'user', label: 'Cambia compagno e Tutor', run: function () { openCharPicker(); } },
      { icon: 'refresh', label: 'Aggiornamenti e cache', run: function () { openUpdatePanel(); } },
      { icon: 'spark', label: 'Sfondi animati: ' + bgState(), run: function () { bgToggle(); openSettingsSheet(); } },
      { icon: 'chart', label: 'Diagnostica immagini', run: function () { openImgDiag(); } },   // 42.9p: mancava nei Bambini
      { icon: 'help', label: 'Registro errori' + (window.VSLog && VSLog.list().length ? ' (' + VSLog.list().length + ')' : ''), run: function () { openErrLog(); } },
      { icon: 'help', label: 'Guida passo passo', run: function () { showOnboard(); } },
      { icon: 'user', label: 'Versione completa (adulti)', run: function () { openCapability('vs-adult'); } }
    ], 'Versione ' + (appVersion() || '?') + '.');
    return openChoiceSheet('Impostazioni', [
      { label: '🎨 Cambia tema → ' + HOME_SKINS[homeSkin()], run: function () { cycleTheme(); openSettingsSheet(); } },
      { icon: 'spark', label: 'Grafica Home: ' + HOME_SKINS[homeSkin()], run: function () { openChoiceSheet('Grafica della Home', Object.keys(HOME_SKINS).map(function (k) { return { icon: 'spark', label: (k === homeSkin() ? '✓ ' : '') + HOME_SKINS[k], run: function () { setHomeSkin(k); renderHome(); openSettingsSheet(); } }; }), ''); } },
      { icon: 'book', label: 'Scuola: ' + ((window.VSProfile && window.VSProfile.label()) || 'da scegliere'), run: function () { if (window.VSProfile) window.VSProfile.openPicker(true); } },
      { icon: 'cloud', label: 'Sincronizzazione e backup', run: function () { openDataSheet(); } },
      { icon: 'chip', label: 'Motore AI', run: function () { openCapability('aiengine'); } },
      { icon: 'cog', label: 'App e sistema', run: function () { openAppSheet(); } },
      { icon: 'smile', label: 'Modalità Bambini', run: function () { try { window.VSLevel.set('kid'); } catch (x) {} } }
    ], 'Versione ' + (appVersion() || '?') + '.');
  }
  /* 42.9i — Sfondi animati: solo Home (adulti) e Home Bambini. Preferenza 'vs_bg_anim' = 'on' | 'off'.
     42.9au: prima, SENZA scelta esplicita, lo sfondo restava spento con «Risparmio dati» o telefoni con poca memoria (e quasi nessuno sapeva di poterlo accendere):
     ora è acceso di default. «on» scelto a mano vince anche sul «Rimuovi animazioni» di Android (classe vs-bg-force); senza scelta, quel ripiego resta rispettato (sfondo fermo). */
  function bgStored() { var v = null; try { v = localStorage.getItem('vs_bg_anim'); } catch(e){window.VSLog&&VSLog.warn('shell',e)} return (v === 'on' || v === 'off') ? v : null; }
  function bgPref() { return bgStored() || 'on'; }
  function bgReduced() { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function bgState() { if (bgPref() === 'off') return 'spenti'; return (bgReduced() && bgStored() !== 'on') ? 'fermi (movimento ridotto del telefono)' : 'attivi'; }
  function bgApply() { document.body.classList.toggle('vs-bg-anim', bgPref() === 'on'); document.body.classList.toggle('vs-bg-force', bgStored() === 'on'); }
  function bgToggle() { var on = bgPref() === 'on' && !(bgReduced() && bgStored() !== 'on'); try { localStorage.setItem('vs_bg_anim', on ? 'off' : 'on'); } catch (e) { window.VSLog && VSLog.warn('sfondo', e); } bgApply(); }
  function bgInit() {
    bgApply();
    document.addEventListener('visibilitychange', function () { document.body.classList.toggle('vs-bg-paused', document.hidden); });
  }
  /* 42.9au — Registro errori: gli errori che prima sparivano nei «catch» vuoti (foto, motori AI, scanner) restano qui. */
  function openErrLog() {
    var old = document.getElementById('vs-update-panel'); if (old) old.remove();
    var L = window.VSLog ? VSLog.list() : [], el = document.createElement('div');
    el.id = 'vs-update-panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Registro errori');
    el.innerHTML = '<div class="vs-upd-backdrop" data-ch="close"></div><div class="vs-upd-sheet"><header><b>Registro errori</b><button type="button" data-ch="close" aria-label="Chiudi">×</button></header>' +
      '<pre style="white-space:pre-wrap;word-break:break-word;max-height:46vh;overflow:auto;font-size:12px;line-height:1.45;margin:8px 0;user-select:text">' + esc(L.length ? VSLog.text() : 'Nessun errore registrato: tutto regolare.') + '</pre>' +
      '<div class="vs-upd-actions"><button type="button" class="vs-btn vs-btn--primary" data-ch="copy"><span>Copia il registro</span></button><button type="button" class="vs-btn" data-ch="clear"><span>Svuota</span></button></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ch]'); if (!b) return;
      if (b.dataset.ch === 'copy') { try { navigator.clipboard.writeText(VSLog.text()); b.querySelector('span').textContent = 'Copiato ✓'; } catch (x) { b.querySelector('span').textContent = 'Copia non riuscita'; } return; }
      el.remove(); if (b.dataset.ch === 'clear') { try { VSLog.clear(); } catch(x){window.VSLog&&VSLog.warn('shell',x)} }
    });
    return true;
  }
  function openAppSheet() {
    var items = [{ icon: 'refresh', label: 'Aggiornamenti e cache', run: function () { openUpdatePanel(); } }];
    if (window.VSGestures) items.push({ icon: 'x', label: 'Mostra o nascondi le X di chiusura', run: function () { openCapability('vs-xtoggle'); } });
    items.push({ icon: 'spark', label: 'Sfondi animati: ' + bgState(), run: function () { bgToggle(); openAppSheet(); } });
    items.push({ icon: 'chart', label: 'Diagnostica immagini', run: function () { openImgDiag(); } });
    items.push({ icon: 'help', label: 'Registro errori' + (window.VSLog && VSLog.list().length ? ' (' + VSLog.list().length + ')' : ''), run: function () { openErrLog(); } });
    items.push({ icon: 'help', label: 'Guida passo passo', run: function () { showOnboard(); } });
    return openChoiceSheet('App e sistema', items, 'Informazioni di versione, pulizia della cache e preferenze di interfaccia.');
  }

  function openCapability(id) {
    if (id === 'vs-home') { showHome(); return true; }
    if (id === 'vs-xtoggle') { try { window.VSGestures.toggleX(); } catch(e){window.VSLog&&VSLog.warn('shell',e)} return true; }
    if (id === 'vs-backup') return downloadBackup();
    if (id === 'vs-adult') { try { window.VSLevel.ask(); } catch(e){window.VSLog&&VSLog.warn('shell',e)} return true; }   // 41.15: era il lucchetto nella barra (il PIN adulto resta disattivato)
    if (id === 'vs-sync') return !!(window.VSSyncUI && window.VSSyncUI.open());
    if (id === 'vs-update') return openUpdatePanel();
    if (id === 'vs-data') return openDataSheet();
    if (id === 'vs-map') { go('studio'); return true; }
    var cap = byId[id];
    if (!cap) return false;
    hideLayers();
    var ok = activate(cap);
    if (ok) { current = id; markNav(); }
    return ok;
  }

  /* ---------- navigazione ---------- */
  function renderNav() {
    var nav = $('#vs-nav'); if (!nav) return;
    var kid = level() === 'kid', list = kid ? NAV_KID : NAV_ADULT;
    nav.innerHTML = list.map(function (t) {
      var cls = t[0] === 'home' ? 'vs-tab vs-home-btn' : 'vs-tab';
      return '<button type="button" class="' + cls + '" data-dest="' + t[0] + '" data-tone="' + t[0] + '"' + (t[3] ? ' title="' + t[3] + '" aria-label="' + t[3] + '"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span></button>';
    }).join('');
    markNav();
  }
  function markNav() {
    if (!document.body.classList.contains('kids-on')) document.body.classList.remove('vs-kids-home', 'kh-home-mock');   // resti della Home Bambini negli adulti
    document.body.classList.toggle('vs-on-map', current === 'map' || current === 'studio');   // la mappa è la schermata attiva
    var nav = $('#vs-nav'); if (!nav) return;
    try {   // 41.10: numero delle carte da ripassare sulla voce Ripasso (al posto della scheda doppia in Home)
      var st = nav.querySelector('[data-dest="study"]'), n = dueCount();
      if (st) { var bd = st.querySelector('.vs-badge'); if (n > 0) { if (!bd) { bd = document.createElement('span'); bd.className = 'vs-badge'; st.appendChild(bd); } bd.textContent = n > 99 ? '99+' : String(n); bd.setAttribute('aria-label', n + ' carte da ripassare'); } else if (bd) bd.remove(); }
    } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var map = { 'open-lib': 'lessons', 'open-hub': level() === 'kid' ? 'study' : 'all', 'open-scan': 'scan', 'toggle-tutor': 'tutor', 'studio': 'lessons', 'study': 'all' };
    var on = current === 'all' ? 'all' : current === 'home' ? 'home' : current === 'map' ? 'map' : (map[current] || '');
    Array.prototype.forEach.call(nav.querySelectorAll('[data-dest]'), function (b) {
      if (b.dataset.dest === on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  // v18.6: la barra in basso passa da una sezione all'altra: le finestre della sezione precedente si chiudono
  // (prima restavano impilate: da Studio, "Home" o "Tutor" non cambiavano nulla perché lo Studio restava sopra).
  function syncModalClass(){try{var any=!!document.querySelector('.modal-backdrop.open, [id^="modal-"].open, .sh-ov.open');document.body.classList.toggle('vs-modal-open',any);
    // 41.5: «vs-lesson-open» segue la finestra della lezione: prima restava accesa dopo la chiusura (es. Mappa/Elenco) e nascondeva la mappa
    document.body.classList.toggle('vs-lesson-open',!!document.querySelector('#modal-lesson.open'));}catch(e){window.VSLog&&VSLog.warn('shell',e)}}
  // 1.0.48: syncModalClass e refreshOpenModals ascoltano gli stessi cambiamenti: un solo osservatore (più sotto) li chiama in sequenza
  function closeModals() {
    try { Array.prototype.forEach.call(document.querySelectorAll('[id^="modal-"].open, .modal-backdrop.open, .sh-ov.open'), function (m) { m.classList.remove('open'); }); document.body.classList.remove('sh-lock'); syncModalClass(); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
  }

  var openModals = new Set();
  function refreshOpenModals() {
    var now = new Set();
    Array.prototype.forEach.call(document.querySelectorAll('.modal-backdrop.open, #tutor-widget.open, .sh-ov.open'), function (m) { now.add(m); });
    var closedAny = false;
    openModals.forEach(function (m) { if (!now.has(m)) closedAny = true; });
    openModals = now;
    if (!closedAny) return;
    var stillOpen = now.size > 0 || document.body.classList.contains('vs-tutor-on') || document.body.classList.contains('vs-lesson-on') || document.body.classList.contains('vs-all-on');
    if (!stillOpen && level() === 'kid') { current = 'home'; markNav(); return; }   // 41.16: ai Bambini, chiusa una finestra si resta dove si era (prima compariva la Home adulti)
    if (!stillOpen && current !== 'home' && current !== 'studio' && current !== 'all') showHome();   // 41.5 + 41.79: né Studio né Altro vengono rubati dall'observer
  }
  try { new MutationObserver(function () { syncModalClass(); refreshOpenModals(); }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true }); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
  document.addEventListener('click', function (e) {
    var del = e.target.closest('[data-del-lesson]');
    if (!del) return;
    e.preventDefault(); e.stopPropagation();
    var id = del.getAttribute('data-del-lesson');
    var L = null; try { L = window.VSCore.lesson(id); } catch(err){window.VSLog&&VSLog.warn('shell',err)}
    var name = L && L.topic ? L.topic : 'questa lezione';
    if (!window.confirm('Eliminare definitivamente "' + name + '"?')) return;
    try { if (window.AlgorLib && window.AlgorLib.remove) window.AlgorLib.remove(id); else if (window.AlgorScanner && window.AlgorScanner.deleteLesson) window.AlgorScanner.deleteLesson(id); } catch(err){window.VSLog&&VSLog.warn('shell',err)}
    try { window.VSApp && window.VSApp.toast && window.VSApp.toast('Lezione eliminata'); } catch(err){window.VSLog&&VSLog.warn('shell',err)}
  });

  function go(dest) {
    try { var bd = document.getElementById('vs-buddy'); if (bd) bd.classList.remove('open'); } catch(e){window.VSLog&&VSLog.warn('shell',e)}   // v40.1: cambiando sezione il vecchio fumetto non resta sopra i comandi
    if (dest !== 'all' || !document.body.classList.contains('vs-all-on')) closeModals();
    if (dest !== 'tutor' && document.body.classList.contains('vs-tutor-on')) { try { openCapability('close-tutor'); } catch (e) { /* ok */ } }
    if (dest !== 'tutor') { var tw = document.getElementById('tutor-widget'), tc = document.getElementById('btn-close-tutor'); if (tw && tc && tw.classList.contains('open')) { try { tc.click(); } catch (e) { /* ok */ } } }
    if (dest === 'studio') {
      hideAll(); hideLesson(); hideHome(); current = 'studio'; markNav();
      // 41.5: nessun fumetto del Tutor sulla mappa: compariva a ogni passaggio e copriva i comandi (il Tutor resta nel suo pulsante)
      return;
    }
    if (dest === 'study') {
      hideAll(); hideLesson(); hideHome();
      try { if (window.AlgorHub && window.AlgorHub.openHub) window.AlgorHub.openHub('srs'); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
      current = 'study'; markNav(); return;
    }
    if (dest === 'home') { showHome(); return; }
    if (dest === 'labs') { openLabsSheet(); return; }
    if (dest === 'map') { openMap(); return; }
    if (dest === 'profile') { openSettingsSheet(); return; }
    if (dest === 'all') { if (document.body.classList.contains('vs-all-on') && current === 'all') { hideAll(); showHome(); return; } showAll(); return; }
    if (dest.indexOf('kid-') === 0) { hideAll(); hideLesson(); hideHome(); current = 'home'; try { window.AlgorKids.go(dest.slice(4)); } catch (e) { /* schermata non disponibile */ } markNav(); return; }
    if (dest === 'tutor' && openStudyTutor()) return;
    if (DEST_CAP[dest]) openCapability(DEST_CAP[dest]);
  }
  // v18.8: il Tutor della barra apre il Tutor guidato sulla lezione corrente (prima apriva solo il narratore della mappa,
  // che resta raggiungibile da "Mappa" nella scheda lezione e da Tutto → Scorciatoie). Senza lezioni: comportamento di prima.
  function openStudyTutor() {
    if (document.body.classList.contains('vs-tutor-on')) return true;
    var L = null; try { L = window.VSCore.current() || window.VSCore.lessons()[0] || null; } catch (e) { /* ok */ }
    if (!L || !window.VSTutor) return false;
    try { return !!window.VSTutor.open(L.id); } catch (e) { return false; }
  }


  /* ---------- scheda lezione: la lezione al centro, le azioni in orbita ---------- */
  var ORBIT_COL = ['#3dd6f5', '#8b7cff', '#ffc83d', '#5be3a6', '#ff8fa3', '#7ad7ff', '#ffa15c', '#d58bff'];
  var sel = null;       // id della lezione mostrata
  // 41.13: il percorso a 5 passi, sempre visibile: dove sei e cosa viene dopo
  function pathStrip(id) {
    var P = null; try { P = window.VSCore.path(id); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    if (!P) return '';
    return '<ol class="vs-path" data-path aria-label="Percorso di studio">' + P.stages.map(function (x, i) {
      return '<li class="' + x.state + '"' + (x.state === 'cur' ? ' aria-current="step"' : '') + '><button type="button" class="vs-step" data-act="step" data-step="' + x.k + '" data-id="' + esc(id) + '" aria-label="' + esc(x.label) + ': vai a questo passo"><i>' + (x.state === 'done' ? '✓' : (i + 1)) + '</i><span>' + esc(x.label) + '</span></button></li>';
    }).join('') + '</ol>';
  }
  var carryT = 0;
  function hideCarry() { var c = $('#vs-carry'); if (c) c.remove(); clearTimeout(carryT); }
  var DONE_MSG = { study: 'Studio completato', map: 'Mappa aperta', fix: 'Lavoro a mano salvato', check: 'Verifica fatta' };
  function showCarry(d) {
    try {
      if (!d || !d.id || document.body.classList.contains('kids-on')) return;
      var n = window.VSCore.next(d.id); if (!n || n.act === 'none') return;
      hideCarry();
      var c = document.createElement('div'); c.id = 'vs-carry'; c.setAttribute('role', 'status');
      c.className = 'vs-carry-fx';
      c.innerHTML = '<div class="cy-t"><span class="cy-kicker">STEP COMPLETATO</span><b>✓ ' + esc(DONE_MSG[d.kind] || 'Fatto') + '</b><span>Ora: ' + esc(n.label) + '</span></div><button type="button" class="cy-go" data-cy="go">Continua →</button><button type="button" class="cy-x" data-cy="x" aria-label="Più tardi">Dopo</button>';
      c.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cy]'); if (!b) return;
        hideCarry();
        if (b.dataset.cy === 'go') {
          try { var tw = document.getElementById('vs-tutor'); if (document.body.classList.contains('vs-tutor-on') && window.VSTutor && window.VSTutor.close) window.VSTutor.close(); } catch(x){window.VSLog&&VSLog.warn('shell',x)}
          api.openLesson(d.id);
          var nb = document.querySelector('#vs-lesson [data-act="next"]'); if (nb) setTimeout(function () { nb.click(); }, 60);
        }
      });
      document.body.appendChild(c);
      carryT = setTimeout(hideCarry, 14000);
    } catch (e) { /* ok */ }
  }
  window.addEventListener('vs:step-done', function (e) { setTimeout(function () { showCarry(e.detail); }, 900); });
  window.addEventListener('vs:lesson-changed', function (e) { try { if (e.detail && e.detail.reason === 'open') hideCarry(); } catch(x){window.VSLog&&VSLog.warn('shell',x)} });
  // 41.14: il pulsante principale della Home fa partire DIRETTAMENTE il passo successivo; «Apri la lezione» resta come alternativa
  function homeGo(id) {
    var n = null; try { n = window.VSCore.next(id); } catch (e) { /* ok */ }
    if (n && n.act !== 'none') return '<div class="vs-go" data-home-next><button type="button" class="vs-btn vs-btn--primary" data-act="go" data-id="' + esc(id) + '">' + esc(n.label) + '</button><button type="button" class="vs-btn" data-act="continue" data-id="' + esc(id) + '">Apri la lezione</button></div>';
    return '<button type="button" class="vs-btn vs-btn--primary" data-act="continue" data-id="' + esc(id) + '">Apri la lezione</button>';
  }
  var notice = null;    // 'cards' | 'quiz' quando manca il contenuto
  // v18.8 / 1.0.13: passo successivo + percorso HUD
  function nextPanel(id) {
    var n = null; try { n = window.VSCore.next(id); } catch (e) { /* ok */ }
    if (!n) return '';
    var head = '<div class="vs-sec-label">PERCORSO</div>' + pathStrip(id);
    if (n.act === 'none') {
      return '<div class="vs-panel vs-panel--fx vs-panel--next" data-next="none">' + head +
        '<div class="vs-next-done"><b>' + esc(n.label) + '</b>' +
        (n.hint ? '<p class="vs-mu">' + esc(n.hint) + '</p>' : '') + '</div></div>';
    }
    return '<div class="vs-panel vs-panel--fx vs-panel--next' + (n.act === 'map' ? ' vs-panel--map' : '') + '" data-next="' + n.act + '">' + head +
      '<div class="vs-next-cta">' +
        '<p class="vs-mu vs-next-kicker">' + (n.act === 'map' ? 'PASSO MAPPA' : 'Prossimo passo consigliato') + '</p>' +
        '<h3 class="vs-h vs-next-title">' + esc(n.label) + '</h3>' +
        (n.hint ? '<p class="vs-mu">' + esc(n.hint) + '</p>' : '') +
        (n.act === 'map' ? '<p class="vs-mu vs-map-tip">Organizza i nodi, collega i concetti, poi passa a verifica o fissa a mano.</p>' : '') +
        '<button type="button" class="vs-btn vs-btn--primary" data-act="next">' + esc(n.label) + '</button>' +
      '</div></div>';
  }
  function renderLesson() {
    var el = $('#vs-lesson'), L = sel && window.VSCore.lesson(sel);
    if (!el || !L) return;
    var p = window.VSCore.parts(L.id);
    var fmt10 = function (n) { return String(n).replace('.', ','); };
    var study = [
      ['read', 'Leggi', 'book', 'Testo e curiosità'],
      ['map', 'Mappa', 'map', 'Concetti collegati'],
      ['aimap', 'Mappa dell\'app', 'map', 'Confrontala con la nostra'],
      ['cards', 'Flashcard', 'cards', p.cardCount ? (p.dueCount ? p.dueCount + ' da ripassare' : p.cardCount + ' carte') : 'Da creare'],
      p.hasMath ? ['math', 'Matematica', 'flask', 'Passo dopo passo'] : null,
      ['tutor', 'Tutor', 'chat', 'Spiega e interroga'],
      window.VSExercises && window.VSExercises.kindOf(L) ? ['drill', 'Esercizi', 'pen', window.VSExercises.done(L.id) ? 'Superati · rifai' : 'Metti in pratica'] : null
    ].filter(Boolean);
    // v41.90: verifica = quiz + lavoro a mano unificato (riassunto O mappa, senza distinzione)
    var bestHw = null;
    if (p.hwSummary !== null && p.hwMap !== null) bestHw = Math.max(p.hwSummary, p.hwMap);
    else if (p.hwSummary !== null) bestHw = p.hwSummary;
    else if (p.hwMap !== null) bestHw = p.hwMap;
    var verify = [
      ['quiz', 'Verifica', 'check', p.quizBest !== null ? 'Migliore ' + p.quizBest + '%' : (p.hasQuiz ? 'Mettiti alla prova' : 'Non ancora pronta'), p.quizBest, 70],
      ['hand', 'Fissa a mano', 'pen', bestHw !== null ? 'Voto ' + fmt10(bestHw) + '/10 · rifai' : 'Riassunto o mappa: scrivi e scansiona', bestHw === null ? null : bestHw * 10, 70]
    ].filter(Boolean);
    var rec = null; try { rec = window.VSCore.next(L.id); } catch (e) { window.VSLog && VSLog.warn('shell', e); }
    var recView = rec && rec.act !== 'none' ? (rec.act === 'mkcards' ? 'cards' : rec.act) : 'read';
    if (!study.concat(verify).some(function (nd) { return nd[0] === recView; })) recView = 'read';
    var V = null; try { V = window.VSCore.verification(L.id); } catch (e) { window.VSLog && VSLog.warn('shell', e); }
    var node = function (nd, k, extra) {
      var done = nd[4] != null && nd[4] >= nd[5], weak = nd[4] != null && nd[4] < nd[5];
      return '<button type="button" class="vs-node vs-node--fx' + (nd[0] === recView ? ' vs-node--main' : '') + (done ? ' vs-node--done' : '') + (weak ? ' vs-node--weak' : '') + '" data-view="' + nd[0] + '" style="--c:' + ORBIT_COL[(k + (extra || 0)) % ORBIT_COL.length] + '"><i>' + ic(done ? 'check' : nd[2]) + '</i><b>' + nd[1] + '</b><small>' + esc(nd[3]) + '</small></button>';
    };
    var STATUS = { none: 'Da verificare', progress: 'In corso', verified: 'Verificato ✓', reinforce: 'Da rinforzare' };
    var html = '<div class="vs-wrap vs-lesson-fx">' +
      '<div class="vs-row vs-lesson-top">' +
        '<button type="button" class="vs-btn vs-btn--ghost" data-act="back">← Indietro</button>' +
        '<span class="vs-grow"></span>' +
        '<span class="vs-chip">' + esc(subjectName(L)) + '</span>' +
      '</div>' +
      '<header class="vs-lesson-hero">' +
        '<p class="vs-sec-label">LEZIONE</p>' +
        '<h2 class="vs-h" data-title>' + esc(L.topic) + '</h2>' +
        (L.intro ? '<p class="vs-mu vs-lesson-intro">' + esc(String(L.intro).slice(0, 180)) + (String(L.intro).length > 180 ? '…' : '') + '</p>' : '') +
      '</header>' +
      nextPanel(L.id) +
      '<section class="vs-panel vs-panel--fx">' +
        '<div class="vs-sec-label">04 · STUDIA</div>' +
        '<p class="vs-mu vs-lesson-pick">Scegli come lavorare su questa lezione. Il passo consigliato è evidenziato.</p>' +
        '<div class="vs-actions vs-actions--study">';
    study.forEach(function (nd, i) { html += node(nd, i); });
    html += '</div></section>';
    if (V && V.total) {
      var segs = '';
      V.steps.filter(function (s) { return s.avail; }).forEach(function (s) {
        segs += '<span class="' + (s.score === null ? '' : (s.score >= 70 ? 'ok' : 'weak')) + '"></span>';
      });
      html += '<section class="vs-verify vs-panel--fx" data-verdict="' + V.status + '" aria-label="Verifica dell\'argomento">' +
        '<div class="vs-sec-label">05 · VERIFICA</div>' +
        '<div class="vs-vhead"><h3>Stato argomento</h3><span class="vs-vchip" data-status="' + V.status + '">' + STATUS[V.status] + '</span></div>' +
        '<p class="vs-mu vs-vsub">Quiz e lavoro a mano: basta una delle due prove per avanzare.</p>' +
        '<div class="vs-vbar" role="img" aria-label="' + V.done + ' prove su ' + V.total + '">' + segs + '</div>' +
        '<p class="vs-vsum">' + (V.done ? V.done + ' di ' + V.total + ' fatte' + (V.avg !== null ? ' · media ' + V.avg + '%' : '') + (V.summary ? ' — ' + esc(V.summary) : '') : 'Nessuna prova ancora.') + '</p>' +
        '<div class="vs-actions vs-actions--verify">';
      verify.forEach(function (nd, i) { html += node(nd, i, 4); });
      html += '</div></section>';
    } else {
      html += '<section class="vs-panel vs-panel--fx"><div class="vs-sec-label">05 · VERIFICA</div><div class="vs-actions">';
      verify.forEach(function (nd, i) { html += node(nd, i, 4); });
      html += '</div></section>';
    }
    if (notice === 'cards') {
      html += '<div class="vs-panel vs-panel--fx" data-notice role="status"><p class="vs-mu" style="margin:0 0 12px">Nessuna flashcard: creale dalla lezione.</p><button type="button" class="vs-btn vs-btn--primary" data-act="mkcards">Crea flashcard</button></div>';
    }
    if (notice === 'quiz') {
      html += '<div class="vs-panel vs-panel--fx" data-notice role="status"><p class="vs-mu" style="margin:0">Questa lezione non ha ancora una verifica.</p></div>';
    }
    el.innerHTML = html + '</div>';
  }
  function onLesson(e) {
    var t = e.target.closest('[data-view],[data-act]'); if (!t || !sel) return;
    var core = window.VSCore;
    if (t.dataset.act === 'back') { notice = null; showHome(); return; }
    if (t.dataset.act === 'step') { runStep(sel, t.dataset.step); return; }
    if (t.dataset.act === 'mkcards') {
      try { window.AlgorHub.cardsFromLesson(core.lesson(sel)); } catch (x) { /* nessuna carta creabile */ }
      notice = null; renderLesson(); return;
    }
    var v = t.dataset.view;
    if (t.dataset.act === 'next') {
      var nx = core.next(sel);
      if (!nx || nx.act === 'none') return;
      if (nx.act === 'mkcards') { try { window.AlgorHub.cardsFromLesson(core.lesson(sel)); } catch (x) { /* nessuna carta creabile */ } notice = null; renderLesson(); return; }
      v = nx.act;
    }
    if (!v) return;
    notice = null;
    if (v === 'drill') { window.VSExercises.open(core.lesson(sel)); return; }
    if (v === 'aimap') { try { window.VSAIMap.openCompare({ lessonId: sel }); } catch (x) { window.VSLog && VSLog.warn('shell', x); } return; }   // 1.0.52
    if (v === 'cards' && !core.parts(sel).cardCount) { notice = 'cards'; renderLesson(); return; }
    if (v === 'quiz' && !core.parts(sel).hasQuiz) { notice = 'quiz'; renderLesson(); return; }
    if (v === 'hand-summary' || v === 'hand-map') { renderLesson(); try { var hop = { lessonId: sel, kind: v === 'hand-map' ? 'map' : 'summary' }; if (window.AlgorHand) window.AlgorHand.open(hop); else if (window.VSLabLoader) window.VSLabLoader.openHand(hop); } catch (x) { /* modulo non disponibile */ } return; }
    if (v === 'hand') { renderLesson(); try { if (window.AlgorHand) window.AlgorHand.open({ lessonId: sel }); else if (window.VSLabLoader) window.VSLabLoader.openHand({ lessonId: sel }); } catch (x) { /* scheda A mano non disponibile */ } return; }
    if (v === 'tutor' && window.VSTutor && window.VSTutor.open(sel)) return; // studio guidato v15; il Prof. Leo v13 resta in VSCore.open(id,'tutor')
    renderLesson();
    if (v === 'map' || v === 'tutor') hideLesson();
    core.open(sel, v);
    if (v === 'map') { hideHome(); hideAll(); current = 'studio'; markNav(); }   // 41.5: la mappa è la sezione Studio: resta lì anche dopo aver chiuso finestre
  }

  /* ---------- eventi ---------- */
  function onHome(e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var act = t.dataset.act;
    if (act === 'step') runStep(t.dataset.id, t.dataset.step);
    else if (act === 'guide') showOnboard();
    else if (act === 'sync-open') { try { window.VSSyncUI.open(); } catch(x){window.VSLog&&VSLog.warn('shell',x)} }
    else if (act === 'sync-later') { try { localStorage.setItem(NUDGE_KEY, String(Date.now() + 7 * 864e5)); } catch(x){window.VSLog&&VSLog.warn('shell',x)} renderHome(); }
    else if (act === 'continue' || act === 'lesson') api.openLesson(t.dataset.id);
    else if (act === 'go') { api.openLesson(t.dataset.id); setTimeout(function () { var nb = document.querySelector('#vs-lesson [data-act="next"]'); if (nb) nb.click(); }, 60); }
    else if (act === 'due') { hideAll(); try { window.AlgorHub.openHub('srs'); } catch (x) { /* hub assente */ } }
    else if (act === 'newlesson') openNewLessonSheet();
    else if (act === 'scan') openCapability('open-scan');
    else if (act === 'lib') openCapability('open-lib');
    else if (act === 'tutor') go('tutor');
    else if (act === 'pick-tutor') openCharPicker();
    else if (act === 'math') { openLabsSheet(); }   // 42.9m: «Laboratori» apre la scelta (prima apriva direttamente Matematica)
    else if (act === 'ver') { var vb = document.getElementById('vs-ver'); if (vb) vb.click(); }
    else if (act === 'theme') { cycleTheme(); }
    else if (act === 'settings') { openSettingsSheet(); }
    else if (act === 'map') openMap();
      else if (act === 'grammar') { try { if (window.VSLabLoader && !window.VSLabLoader.isGrammarReady()) window.VSLabLoader.openGrammar(); else openCapability('open-grammarlab'); } catch (x) { openCapability('open-grammarlab'); } }
      else if (act === 'voice') { var V = window.VSCore.current() || window.VSCore.lessons()[0]; if (V && window.VSTutor) window.VSTutor.open(V.id, { oral: true }); else openNewLessonSheet(); }
      else if (act === 'ar') { var L = window.VSCore.current() || window.VSCore.lessons()[0]; if (L && window.VSARConcepts) window.VSARConcepts.open(window.VSCore.lesson(L.id) || L); else openNewLessonSheet(); }
      else if (act === 'all') { showAll(); }
    else if (act === 'kids') { try { window.VSLevel.set('kid'); } catch (x) { /* livello assente */ } }
  }

  function applyDevice() {
    var w = window.innerWidth || document.documentElement.clientWidth || 0;
    var touch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
    var ua = navigator.userAgent || '';
    var os = /Android/i.test(ua) ? 'android'
      : (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1)) ? 'ios'
      : 'other';
    /* 1.0.6 — «Tablet» = telefono/tablet VERO: Android, iPad/iPhone, oppure puntatore principale al tocco (Surface in modalità tablet).
       1.0.4 usava «c'è un touchscreen»: un portatile Windows/ChromeOS con schermo touch da 1920px perdeva la barra laterale e prendeva la barra in basso. */
    var coarse = false; try { coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var handheld = os !== 'other' || coarse;
    var dev = w < 768 ? 'phone' : (handheld || w < 1200 ? 'tablet' : 'desktop');
    var standalone = false;
    try {
      standalone = (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches))
        || navigator.standalone === true;
    } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var b = document.body;
    b.setAttribute('data-device', dev);
    b.setAttribute('data-os', os);
    b.classList.toggle('vs-touch', touch);
    b.classList.toggle('vs-no-touch', !touch);
    b.classList.toggle('vs-standalone', !!standalone);
    b.classList.toggle('vs-android', os === 'android');
    b.classList.toggle('vs-ios', os === 'ios');
  }
  window.addEventListener('resize', applyDevice);
  window.addEventListener('orientationchange', function () { setTimeout(applyDevice, 200); });
  try {
    if (window.matchMedia) {
      var mm = matchMedia('(display-mode: standalone)');
      if (mm.addEventListener) mm.addEventListener('change', applyDevice);
      else if (mm.addListener) mm.addListener(applyDevice);
    }
  } catch(e){window.VSLog&&VSLog.warn('shell',e)}

  var ONBOARD_KEY = 'vs_onboard_v1';
  var CHAR_KEY = 'vs_tutor_character_v1';
  var CHAR_NAME_KEY = 'vs_tutor_char_name_v1';
  var CHARS = [
    { id: 'luna', emoji: '👩‍🏫', name: 'Prof.ssa Luna', tone: 'precisa e metodica', hi: 'Iniziamo con ordine, un concetto alla volta.', ok: 'Corretto: hai seguito il ragionamento.', ko: 'Rivediamo il passaggio insieme.', img: 'vs/chars/luna.webp', adult: true },
    { id: 'leo', emoji: '👨‍🏫', name: 'Prof. Leo', tone: 'solare e motivante', hi: 'Ciao! Cominciamo: ce la facciamo insieme.', ok: 'Esatto: ottimo ragionamento.', ko: 'Niente paura: lo rivediamo passo passo.', img: 'vs/chars/prof-leo.webp', adult: true },
    { id: 'gufo', emoji: '🦉', name: 'Professor Gufo', tone: 'calmo, chiaro e paziente', hi: 'Procediamo con calmo passo.', ok: 'Ottimo, hai colto il punto.', ko: 'Nessun problema: ripassiamo insieme.', img: 'vs/chars/gufo.webp', adult: true },
    { id: 'roby', emoji: '🤖', name: 'Roby', tone: 'pratico e incoraggiante', hi: 'Pronto a studiare? Partiamo.', ok: 'Risposta corretta: continua così.', ko: 'Errore utile: ora lo chiarisco.', img: 'vs/chars/robot.webp', adult: true },
    { id: 'drago-adulto', emoji: '🐉', name: 'Drago', tone: 'determinato e strategico', hi: 'Affrontiamo questo argomento con metodo.', ok: 'Esatto: ragionamento solido.', ko: 'Analizziamo l’errore e ripartiamo.', img: 'vs/chars/drago-adulto.webp', adult: true },
    { id: 'unicorno-adulto', emoji: '🦄', name: 'Nova', tone: 'creativa e lucida', hi: 'Colleghiamo le idee in modo chiaro.', ok: 'Perfetto: hai trovato il nesso.', ko: 'Rivediamo il punto critico insieme.', img: 'vs/chars/unicorno-adulto.webp', adult: true },
    { id: 'astro', emoji: '🧑‍🚀', name: 'Astro', tone: 'curioso ed esplorativo', hi: 'Prepariamoci a esplorare questo argomento.', ok: 'Missione riuscita: hai capito.', ko: 'Ritorniamo indietro e chiariamo il punto.', img: 'vs/chars/robot.webp', adult: true },
    { id: 'micio', emoji: '🐱', name: 'Micio', tone: 'simpatico e rassicurante', hi: 'Andiamo con calma, senza fretta.', ok: 'Bravo, hai capito!', ko: 'Va bene, riproviamo insieme.', img: 'vs/chars/gatto.webp' },
    { id: 'dino', emoji: '🦖', name: 'Dino', tone: 'energico e divertente', hi: 'Si parte! Oggi conquistiamo questo argomento.', ok: 'Grande! Hai centrato la risposta.', ko: 'Non mollare: lo ripassiamo subito.', img: 'vs/chars/drago.webp' }
  ];
  var CHAR_IMG = {
    gufo: 'vs/chars/gufo.webp', roby: 'vs/chars/robot.webp', micio: 'vs/chars/gatto.webp',
    dino: 'vs/chars/drago.webp', astro: 'vs/chars/robot.webp', luna: 'vs/chars/luna.webp', leo: 'vs/chars/prof-leo.webp',
    'prof-leo': 'vs/chars/prof-leo.webp', uovo: 'vs/chars/uovo.webp',
    drago: 'vs/chars/drago.webp', volpe: 'vs/chars/volpe.webp', panda: 'vs/chars/panda.webp',
    robot: 'vs/chars/robot.webp', unicorno: 'vs/chars/unicorno.webp', gatto: 'vs/chars/gatto.webp',
    'drago-adulto': 'vs/chars/drago-adulto.webp', 'unicorno-adulto': 'vs/chars/unicorno-adulto.webp'
  };
  function charImg(id) { return CHAR_IMG[id] || (char().img) || null; }
  function charFaceHtml(id, cls) {
    var src = charImg(id || charId());
    if (src) return '<span class="vs-card-frame ' + (cls || '') + '"><img src="' + src + '" alt="" loading="lazy"></span>';
    return char().emoji;
  }
  function charId() { try { return localStorage.getItem(CHAR_KEY) || (level() === 'adult' ? 'luna' : 'gufo'); } catch (e) { return 'gufo'; } }
  function char() { var id = charId(); return CHARS.filter(function (c) { return c.id === id; })[0] || CHARS[0]; }
  function charEmoji() { return char().emoji; }
  function charName() { var custom = ''; try { custom = (localStorage.getItem(CHAR_NAME_KEY) || '').trim(); } catch(e){window.VSLog&&VSLog.warn('shell',e)} return custom || char().name; }
  function charLine(kind) { var c = char(); return kind === 'ok' ? c.ok : kind === 'ko' ? c.ko : c.hi; }
  function setChar(id) { try { localStorage.setItem(CHAR_KEY, id); } catch(e){window.VSLog&&VSLog.warn('shell',e)} updateFab(); renderAI(); renderHome(); try { updateBar(); } catch(e){window.VSLog&&VSLog.warn('shell',e)} }
  function renameChar() {
    var n = window.prompt('Come vuoi chiamare il tuo Tutor?', charName());
    if (n === null) return;
    n = String(n).trim().slice(0, 24);
    try { if (n) localStorage.setItem(CHAR_NAME_KEY, n); else localStorage.removeItem(CHAR_NAME_KEY); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    updateFab(); renderAI(); renderHome(); try { updateBar(); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
  }
  function charsForLevel() {
    if (level() === 'adult') return CHARS.filter(function (c) { return c.adult; });
    return CHARS;
  }
  function openCharPicker() {
    var old = document.getElementById('vs-update-panel'); if (old) old.remove();
    var list = charsForLevel();
    var el = document.createElement('div');
    el.id = 'vs-update-panel';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Scegli il Tutor');
    el.innerHTML = '<div class="vs-upd-backdrop" data-ch="close"></div><div class="vs-upd-sheet vs-char-sheet">' +
      '<header><b>Scegli il tuo Tutor</b><button type="button" data-ch="close" aria-label="Chiudi">×</button></header>' +
      '<p class="vs-upd-hint">Ti seguirà nelle lezioni, nelle mappe, nei quiz e nel ripasso. Puoi cambiarlo quando vuoi.</p>' +
      '<div class="vs-ob-chars vs-char-grid">' + list.map(function (c) {
        var face = c.img ? '<span class="vs-card-frame"><img src="' + c.img + '" alt=""></span>' : '<span>' + c.emoji + '</span>';
        return '<button type="button" data-char="' + c.id + '" class="' + (charId() === c.id ? 'on' : '') + '">' + face + '<b>' + esc(c.name) + '</b><small>' + esc(c.tone) + '</small></button>';
      }).join('') + '</div>' +
      '<div class="vs-upd-actions" style="margin-top:12px">' +
        '<button type="button" class="vs-btn" data-ch="rename">' + ic('pen') + '<span>Rinomina</span></button>' +
        '<button type="button" class="vs-btn vs-btn--primary" data-ch="close"><span>Fatto</span></button>' +
      '</div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var ch = e.target.closest('[data-char]');
      if (ch) {
        setChar(ch.getAttribute('data-char'));
        Array.prototype.forEach.call(el.querySelectorAll('[data-char]'), function (b) { b.classList.toggle('on', b.getAttribute('data-char') === charId()); });
        return;
      }
      var b = e.target.closest('[data-ch]'); if (!b) return;
      if (b.dataset.ch === 'rename') { renameChar(); return; }
      el.remove();
    });
    return true;
  }
  window.VSTutorChar = { get emoji() { return charEmoji(); }, get name() { return charName(); }, get tone() { return char().tone; }, line: charLine, set: setChar, rename: renameChar, list: CHARS, pick: openCharPicker, img: function (id) { return charImg(id); }, faceHtml: charFaceHtml };
  window.VSCharArt = CHAR_IMG;

  var STEPS = [
    { t: 'Scegli il tuo prof', d: 'Sarà il tuo Tutor: ti seguirà nelle lezioni, nelle mappe, nei quiz e nel ripasso.', chars: true },
    { t: 'Benvenuto in Vortex Study', d: 'Scatta una foto del compito: la trasformo in lezione, mappa e flashcard.', a: 'Scansiona il primo compito', act: 'scan' },
    { t: 'Studia la lezione', d: 'Dalla lezione apri la mappa, le flashcard, la verifica e il Tutor.', a: 'Avanti', act: 'next' },
    { t: 'Ripassa quando serve', d: 'Le carte da ripassare vengono proposte al momento giusto.', a: 'Avanti', act: 'next' },
    { t: 'Ritrova le lezioni ovunque', acct: true },
    { t: 'Il prof virtuale ti segue', d: 'Tocca il pulsante del tuo prof: sceglie la lezione, spiega, interroga e suggerisce il prossimo passo.', a: 'Inizia', act: 'finish' }
  ];
  var obStep = 0;
  function onboardDone() { try { return localStorage.getItem(ONBOARD_KEY) === '1'; } catch (e) { return true; } }
  function renderOnboard() {
    var el = document.getElementById('vs-onboard'); if (!el) return;
    var s = STEPS[obStep];
    var body = '';
    if (s.chars) {
      body = '<div class="vs-ob-chars">' + charsForLevel().map(function (c) {
        var face = c.img ? '<span class="vs-card-frame"><img src="' + c.img + '" alt=""></span>' : '<span>' + c.emoji + '</span>';
        return '<button type="button" data-char="' + c.id + '" class="' + (charId() === c.id ? 'on' : '') + '">' + face + '<b>' + c.name + '</b><small>' + c.tone + '</small></button>';
      }).join('') + '</div><div class="vs-ob-row"><button type="button" class="vs-link" data-ob="rename">Rinomina</button><span class="vs-grow"></span><button type="button" class="vs-btn vs-btn--primary" data-ob="next">Continua</button></div>' +
        (level() === 'adult' && !syncConnected() ? '<p style="text-align:center;margin:10px 0 0"><button type="button" class="vs-link" data-ob="signin">Ho già un profilo: accedi</button></p>' : '');
    } else if (s.acct) {
      var cf = null; try { cf = window.VSSync && window.VSSync.config(); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
      body = '<p>' + (cf ? '<b>Sei collegato' + (cf.profile ? ' come «' + esc(cf.profile) + '»' : '') + '.</b> Le lezioni si sincronizzano tra i tuoi dispositivi (cifrate).' :
        '<b>Non sei collegato.</b> Le lezioni stanno solo su questo dispositivo. Con un profilo (nome + password) le ritrovi su telefono, tablet e PC.') + '</p>' +
        '<div class="vs-ob-row"><button type="button" class="vs-link" data-ob="next">' + (cf ? 'Avanti' : 'Più tardi') + '</button><span class="vs-grow"></span>' +
        '<button type="button" class="vs-btn vs-btn--primary" data-ob="signin">' + (cf ? 'Gestisci profilo' : 'Accedi o crea il profilo') + '</button></div>';
    } else {
      body = '<p>' + s.d + '</p><div class="vs-ob-row"><button type="button" class="vs-link" data-ob="skip">Salta</button><span class="vs-grow"></span>' +
        (s.act === 'scan' ? '<button type="button" class="vs-link" data-ob="next">Avanti</button>' : '') +
        '<button type="button" class="vs-btn vs-btn--primary" data-ob="' + s.act + '">' + s.a + '</button></div>';
    }
    el.innerHTML = '<div class="vs-ob-card" role="dialog" aria-modal="true" aria-label="Guida iniziale">' +
      '<div class="vs-ob-dots">' + STEPS.map(function (_, i) { return '<span class="' + (i === obStep ? 'on' : '') + '"></span>'; }).join('') + '</div>' +
      '<h2>' + s.t + '</h2>' + body + '</div>';
    el.classList.add('open');
  }
  function showOnboard() { obStep = 0; renderOnboard(); }
  function closeOnboard() { var el = document.getElementById('vs-onboard'); if (el) el.classList.remove('open'); try { localStorage.setItem(ONBOARD_KEY, '1'); } catch(e){window.VSLog&&VSLog.warn('shell',e)} }

  /* ---------- prof virtuale ---------- */
  var AI_KEY = 'vs_ai_chat_v1';
  var ai = { open: false, lessonId: null, messages: [], filter: '', showLessons: false, showChars: false };
  try { var saved = JSON.parse(localStorage.getItem(AI_KEY) || '{}'); if (saved && typeof saved === 'object') { ai.lessonId = saved.lessonId || null; ai.messages = Array.isArray(saved.messages) ? saved.messages.slice(-30) : []; } } catch(e){window.VSLog&&VSLog.warn('shell',e)}
  function saveAI() { try { localStorage.setItem(AI_KEY, JSON.stringify({ lessonId: ai.lessonId, messages: ai.messages.slice(-30) })); } catch(e){window.VSLog&&VSLog.warn('shell',e)} }
  function engineName() {
    try { return (window.AlgorAI && window.AlgorAI.label) ? window.AlgorAI.label() : 'Tutor locale'; } catch (e) { return 'Tutor locale'; }
  }

  /* ---------- v41.0: barra Tutor fissa — sempre a disposizione, propone il passo giusto del momento ---------- */
  // 41.19: ogni passo del percorso si può toccare: da «Verifica» si torna a «Studia», da «Ripasso» a «Fissa», ecc.
  function runAct(id, act) {
    sel = id; var b = document.createElement('button');
    if (act === 'mkcards') b.dataset.act = 'mkcards'; else b.dataset.view = act;
    onLesson({ target: b });
  }
  function runStep(id, key) {
    var core = window.VSCore, P = null; try { P = core.path(id); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    if (!P) return;
    if (key === 'create') { if (level() === 'kid') { try { window.AlgorKids.go('lessons'); } catch(e){window.VSLog&&VSLog.warn('shell',e)} } else api.openLesson(id); return; }
    if (key === 'check' && level() === 'kid') { try { if (window.AlgorKids && window.AlgorKids.verify && window.AlgorKids.verify(id)) return; } catch(e){window.VSLog&&VSLog.warn('shell',e)} }   // 42.9h: Bambini senza domande → domande dalle parole chiave, mai il testo
    var st = P.stages.filter(function (x) { return x.k === key; })[0]; if (!st) return;
    var act = st.act;
    if (key === 'fix') act = 'hand';   // 41.90: Fissa unificato — riassunto o mappa a mano
    if (key === 'map') act = 'map';   // 1.0.13: mappa concettuale nel percorso
    runAct(id, act);
  }
  function runNext(id) {
    // esegue il «prossimo passo» di una lezione come se si toccasse il pulsante nella scheda lezione
    sel = id; var b = document.createElement('button'); b.dataset.act = 'next'; onLesson({ target: b });
  }
  // v41.0: dentro una finestra il consiglio parla di quella finestra (prima la barra diceva «Ripassa» anche nello scanner)
  var WINDOW_TIPS = {
    'modal-scan': 'Foto dritta, con buona luce e tutta la pagina',
    'modal-mathlab': 'Prova prima tu: la soluzione solo se serve',
    'modal-hand': 'Scrivi o disegna con calma, poi scansiona',
    'modal-lib': 'Scegli una lezione da studiare o creane una nuova',
    'modal-hub': 'Poche carte alla volta: meglio ogni giorno'
  };
  function windowTip() {
    for (var id in WINDOW_TIPS) { var m = document.getElementById(id); if (m && m.classList.contains('open')) return WINDOW_TIPS[id]; }
    return null;
  }
  function momentSuggest() {
    var tip = windowTip();
    if (tip) return { hint: tip, label: 'Chiedi aiuto', run: function () { openAI(); } };
    var lessons = []; try { lessons = window.VSCore.lessons() || []; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    if (!lessons.length) return { hint: 'Parti da un compito: lo trasformo in lezione', label: 'Scansiona', run: function () { go('scan'); } };
    var L = null;
    try { L = (sel && document.body.classList.contains('vs-lesson-on') && window.VSCore.lesson(sel)) || window.VSCore.current() || null; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var n = null; if (L) { try { n = window.VSCore.next(L.id); } catch(e){window.VSLog&&VSLog.warn('shell',e)} }
    if (L && n && n.act !== 'none') return { hint: L.topic + ' · ' + (n.hint || ''), label: n.label, run: function () { runNext(L.id); } };
    var due = dueCards();
    if (due) return { hint: 'Ripassarle ora è il momento giusto', label: 'Ripassa ' + due + (due === 1 ? ' carta' : ' carte'), run: function () { go('study'); } };
    return { hint: 'Ti spiego, ti interrogo o scegliamo insieme', label: 'Cosa studio oggi?', run: function () { openAI(); aiAct('today'); } };
  }
  var barMove = null;
  function updateBar() {
    var bar = document.getElementById('vs-tutorbar'); if (!bar) return;
    var m = momentSuggest(); barMove = m;
    var av = bar.querySelector('.vs-tb-av'), nm = bar.querySelector('.vs-tb-tx b'), hi = bar.querySelector('.vs-tb-tx small'), go_ = bar.querySelector('.vs-tb-go');
    if (av) {   // 1.0.48: si riscrive solo ciò che è cambiato (prima ogni 1,5 s si rifaceva tutto e si svegliavano gli osservatori)
      var src = charImg(charId()), cur = av.firstElementChild;
      if (src) {
        if (!av.classList.contains('has-card')) av.classList.add('has-card');
        if (!(cur && cur.tagName === 'IMG' && cur.getAttribute('src') === src)) av.innerHTML = '<img src="' + src + '" alt="">';
      } else {
        if (av.classList.contains('has-card')) av.classList.remove('has-card');
        var em = charEmoji(); if (cur || av.textContent !== em) av.textContent = em;
      }
    }
    var nmText = level() === 'kid' ? 'Tutor' : 'Chiedi al Tutor';
    if (nm && nm.textContent !== nmText) nm.textContent = nmText;   // 41.15: bambini, telefono stretto: il titolo lungo finiva sotto la pillola
    if (hi && hi.textContent !== m.hint) hi.textContent = m.hint;
    if (go_ && go_.textContent !== m.label) go_.textContent = m.label;
  }
  function updateFab() {
    var fab = document.getElementById('vs-fab'); if (!fab) return;
    var src = charImg(charId());
    var due = 0; try { due = dueCards(); } catch (e) { due = 0; }
    var badge = due > 0 ? '<span class="vs-fab-badge" aria-hidden="true">' + (due > 99 ? '99+' : due) + '</span>' : '';
    // 1.0.48: scrittura solo se cambia qualcosa (prima, ogni 1,5 s, classe/titolo/etichetta/contenuto venivano riscritti)
    var html = src ? '<img src="' + src + '" alt="">' + badge : '<span style="font-size:28px;line-height:1">' + charEmoji() + '</span>' + badge;
    if (fab.classList.contains('vs-card-fab') !== !!src) fab.classList.toggle('vs-card-fab', !!src);
    if (fab.__vsHtml !== html || !fab.firstChild) { fab.innerHTML = html; fab.__vsHtml = html; }
    var ttl = charName() + (due ? ' · ' + due + ' carte da ripassare' : ' · ' + engineName());
    if (fab.title !== ttl) fab.title = ttl;
    var aria = 'Apri il prof ' + charName() + (due ? ', ' + due + ' carte da ripassare' : '');
    if (fab.getAttribute('aria-label') !== aria) fab.setAttribute('aria-label', aria);
  }
  function aiLesson() { try { return ai.lessonId ? window.VSCore.lesson(ai.lessonId) : null; } catch (e) { return null; } }
  function dueCards() { try { return window.AlgorHub.dueCards().length; } catch (e) { return 0; } }
  function aiPush(who, text, actions, tmp) {
    text = String(text || '');
    if (who === 'ai') ai.messages = ai.messages.filter(function (m) { return !(m.who === 'ai' && ((m.actions && m.actions.length) || m.tmp || m.text === text)); });   // i consigli vecchi non si accumulano
    ai.messages.push({ who: who, text: text, actions: actions || [], tmp: !!tmp });
    if (ai.messages.length > 30) ai.messages.shift();
    saveAI(); renderAI();
  }
  function aiSuggestions() {
    var L = aiLesson(), out = [];
    if (!L) {
      out.push({ label: 'Scegli lezione', act: 'lessons' });
      out.push({ label: 'Scansiona un compito', act: 'scan' });
      if (dueCards()) out.push({ label: 'Ripassa ' + dueCards() + ' carte', act: 'review' });
      out.push({ label: 'Cosa studio oggi?', act: 'today' });
      return out;
    }
    out.push({ label: 'Spiegami', act: 'explain' });
    out.push({ label: 'Interrogami', act: 'oral' });
    out.push({ label: 'Apri la mappa', act: 'map' });
    out.push({ label: 'Crea flashcard', act: 'cards' });
    out.push({ label: 'Ripassa', act: 'review' });
    out.push({ label: 'Cosa studio oggi?', act: 'today' });
    out.push({ label: 'Cambia lezione', act: 'lessons' });
    out.push({ label: 'Cambia Tutor', act: 'chars' });
    out.push({ label: 'Rinomina Tutor', act: 'rename' });
    return out;
  }
  function renderAI() {
    var el = document.getElementById('vs-ai'); if (!el) return;
    var L = aiLesson();
    var msgs = ai.messages.map(function (m) {
      var acts = (m.actions || []).map(function (a) { return '<button type="button" data-ai-act="' + a.act + '">' + esc(a.label) + '</button>'; }).join('');
      return '<div class="vs-ai-msg vs-ai-msg--' + m.who + '">' + (m.img ? '<div class="vs-ai-img" data-q="' + esc(JSON.stringify(m.img)) + '"></div>' : '') + '<p>' + esc(m.text) + '</p>' + (m.label ? '<small class="vs-mu">' + esc(m.label) + '</small>' : '') + (acts ? '<div class="vs-ai-actions">' + acts + '</div>' : '') + '</div>';
    }).join('');
    var chips = aiSuggestions().map(function (a) { return '<button type="button" data-ai-act="' + a.act + '">' + esc(a.label) + '</button>'; }).join('');
    var lessons = [];
    try { lessons = window.VSCore.lessons() || []; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var f = ai.filter.toLowerCase();
    var list = lessons.filter(function (x) { return !f || (x.topic || '').toLowerCase().indexOf(f) !== -1 || (x.subject || '').toLowerCase().indexOf(f) !== -1; }).slice(0, 8);
    var picker = '<div class="vs-ai-picker"><input id="vs-ai-search" type="search" placeholder="Cerca una lezione…" value="' + esc(ai.filter) + '">' +
      (list.length ? list.map(function (x) { return '<button type="button" data-ai-lesson="' + esc(x.id) + '"><b>' + esc(x.topic) + '</b><small>' + esc(x.subject || '') + '</small></button>'; }).join('') : '<p class="vs-mu">Nessuna lezione trovata. Scansiona un compito per crearne una.</p>') + '</div>';
    var chars = '<div class="vs-ai-picker vs-ob-chars">' + charsForLevel().map(function (c) {
      var face = c.img ? '<span class="vs-card-frame"><img src="' + c.img + '" alt=""></span>' : '<span>' + c.emoji + '</span>';
      return '<button type="button" data-char="' + c.id + '" class="' + (charId() === c.id ? 'on' : '') + '">' + face + '<b>' + c.name + '</b><small>' + c.tone + '</small></button>';
    }).join('') + '</div>';
    var mic = ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) ? '<button type="button" class="vs-ai-mic" data-ai-act="mic" aria-label="Detta il messaggio">' + '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="4" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0012 0M12 17v3"/></svg>' + '</button>' : '';
    var headFace = charImg(charId()) ? '<img src="' + charImg(charId()) + '" alt="">' : charEmoji();
    el.innerHTML = '<div class="vs-ai-card" role="dialog" aria-label="Prof virtuale">' +
      '<div class="vs-ai-head"><span class="vs-ai-avatar">' + headFace + '</span><div class="vs-grow"><b>' + esc(charName()) + '</b><small>' + esc(engineName()) + (L ? ' · ' + esc(L.topic) : '') + '</small></div>' +
      '<button type="button" class="vs-ai-close" data-ai-act="close" aria-label="Chiudi">' + ic('x') + '</button></div>' +
      '<div class="vs-ai-body">' + (msgs || '') + (ai.showLessons ? picker : '') + (ai.showChars ? chars : '') + '<div class="vs-ai-chips">' + chips + '</div></div>' +
      '<form class="vs-ai-form" data-ai-form><input id="vs-ai-input" type="text" placeholder="Chiedi al prof o scegli una lezione…" autocomplete="off">' + mic + '<button type="submit" class="vs-btn vs-btn--primary">Invia</button></form></div>';
    el.querySelectorAll('.vs-ai-img').forEach(function (b) { try { if (window.AlgorImages && window.AlgorImages.place) window.AlgorImages.place(b, 'prepend', JSON.parse(b.getAttribute('data-q')), 'vs-tt-fig', function () { var bd = el.querySelector('.vs-ai-body'); if (bd) bd.scrollTop = bd.scrollHeight; }, window.AlgorImages.looseCtx(), true); } catch(e){window.VSLog&&VSLog.warn('shell',e)} });
    var body = el.querySelector('.vs-ai-body'); if (body) body.scrollTop = body.scrollHeight;
  }
  function openAI() {
    ai.open = true; ai.showLessons = false; ai.showChars = false;
    var panel = document.getElementById('vs-ai'); if (panel) panel.classList.add('open');
    document.body.classList.add('vs-ai-open');
    ai.messages = ai.messages.filter(function (m) { return !(m.who === 'ai' && ((m.actions && m.actions.length) || m.tmp)); });
    {
      var L = null; try { L = window.VSCore.current() || window.VSCore.lessons()[0] || null; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
      if (L && !ai.lessonId) ai.lessonId = L.id;
      L = aiLesson() || L;
      if (L) { ai.lessonId = L.id; aiPush('ai', charLine('hi') + ' Sei su «' + L.topic + '»: vuoi che ti spieghi, ti interroghi o prepari le flashcard?', [], true); }
      else aiPush('ai', charLine('hi') + ' Non hai ancora lezioni: scansiona un compito e lo trasformo in lezione, mappa e flashcard.', [], true);
    }
  }
  function closeAI() { ai.open = false; var el = document.getElementById('vs-ai'); if (el) el.classList.remove('open'); document.body.classList.remove('vs-ai-open'); updateBar(); }
  function pickLesson(id) {
    var L = null; try { L = window.VSCore.lesson(id); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    if (!L) return;
    ai.lessonId = id; ai.showLessons = false; saveAI();
    aiPush('ai', 'Perfetto: lavoriamo su «' + L.topic + '». Cosa vuoi fare?', [{ label: 'Spiegami', act: 'explain' }, { label: 'Interrogami', act: 'oral' }, { label: 'Apri la mappa', act: 'map' }]);
  }
  function aiToday() {
    var due = dueCards();
    var lessons = []; try { lessons = window.VSCore.lessons() || []; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var noQuiz = lessons.filter(function (x) { return !Array.isArray(x.quiz) || !x.quiz.length; })[0];
    if (due) { aiPush('ai', 'Oggi ti consiglio di ripassare ' + due + ' carte in scadenza.', [{ label: 'Ripassa ora', act: 'review' }]); return; }
    if (noQuiz) { ai.lessonId = noQuiz.id; saveAI(); aiPush('ai', 'Ti consiglio «' + noQuiz.topic + '»: non hai ancora fatto la verifica. Vuoi che ti interroghi?', [{ label: 'Interrogami', act: 'oral' }, { label: 'Spiegami', act: 'explain' }]); return; }
    if (lessons.length) { ai.lessonId = lessons[0].id; saveAI(); aiPush('ai', 'Riprendiamo «' + lessons[0].topic + '». Vuoi una spiegazione o un\'interrogazione?', [{ label: 'Spiegami', act: 'explain' }, { label: 'Interrogami', act: 'oral' }]); return; }
    aiPush('ai', 'Non ci sono ancora lezioni: scansiona un compito per iniziare.', [{ label: 'Scansiona un compito', act: 'scan' }]);
  }
  function aiAct(act) {
    var L = aiLesson();
    if (act === 'close') { closeAI(); return; }
    if (act === 'lessons') { ai.showLessons = true; ai.showChars = false; renderAI(); return; }
    if (act === 'chars') { ai.showChars = true; ai.showLessons = false; renderAI(); return; }
    if (act === 'rename') { renameChar(); return; }
    if (act === 'scan') { closeAI(); go('scan'); return; }
    if (act === 'review') { closeAI(); go('study'); return; }
    if (act === 'today') { aiToday(); return; }
    if (act === 'mic') {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { aiPush('ai', 'Il microfono non è disponibile su questo dispositivo.'); return; }
      try {
        var r = new SR(); r.lang = 'it-IT'; r.interimResults = false;
        r.onresult = function (e) { var t = e.results[0][0].transcript; if (t) aiText(t); };
        r.onerror = function () { aiPush('ai', 'Non sono riuscito ad ascoltare. Puoi scrivere il messaggio.'); };
        r.start(); aiPush('ai', 'Sto ascoltando…');
      } catch (e) { aiPush('ai', 'Microfono non disponibile.'); }
      return;
    }
    if (!L) { aiPush('ai', 'Prima scegli una lezione.'); ai.showLessons = true; renderAI(); return; }
    if (act === 'explain') {
      if (level() === 'kid' && window.AlgorKids && window.AlgorKids.study) { closeAI(); window.AlgorKids.study(L.id); return; }
      closeAI(); try { window.VSCore.open(L.id, 'read'); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
      if (window.VSTutor) setTimeout(function () { window.VSTutor.open(L.id); }, 250);
      return;
    }
    if (act === 'oral') { closeAI(); if (window.VSTutor) window.VSTutor.open(L.id, { oral: true }); return; }
    if (act === 'map') { closeAI(); try { window.VSCore.open(L.id, 'map'); } catch(e){window.VSLog&&VSLog.warn('shell',e)} return; }
    if (act === 'cards') { closeAI(); try { window.VSCore.open(L.id, 'cards'); } catch(e){window.VSLog&&VSLog.warn('shell',e)} return; }
  }
  function aiText(text) {
    var q = String(text || '').trim(); if (!q) return;
    aiPush('user', q);
    var low = q.toLowerCase();
    if (/(scegli|cambia|apri) (la )?(lezione|lezioni)|elenca|mostra le lezioni/.test(low)) { ai.showLessons = true; aiPush('ai', 'Certo: scegli una lezione.'); renderAI(); return; }
    if (/(cambia|scegli) (il )?(prof|personaggio|tutor)/.test(low)) { ai.showChars = true; aiPush('ai', 'Certo: scegli il tuo prof.'); renderAI(); return; }
    if (/rinomina|cambia nome/.test(low)) { renameChar(); return; }
    if (/oggi|cosa studio|cosa devo studiare/.test(low)) { aiToday(); return; }
    if (/ripassa|ripasso|carte|flashcard/.test(low) && !aiLesson()) { aiAct('review'); return; }
    if (/scansion|foto|compito/.test(low)) { aiAct('scan'); return; }
    if (/interrog|interroga|verifica|domande/.test(low)) { if (aiLesson()) { aiAct('oral'); return; } aiPush('ai', 'Quale lezione vuoi interrogare?'); ai.showLessons = true; renderAI(); return; }
    if (/spiega|spiegami|non ho capito|aiutami/.test(low)) { if (aiLesson()) { aiAct('explain'); return; } aiPush('ai', 'Quale lezione vuoi spiegare?'); ai.showLessons = true; renderAI(); return; }
    var lessons = []; try { lessons = window.VSCore.lessons() || []; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    var match = lessons.filter(function (x) { return (x.topic || '').toLowerCase().indexOf(low) !== -1 || (x.subject || '').toLowerCase().indexOf(low) !== -1; })[0];
    if (match) { pickLesson(match.id); return; }
    var L = aiLesson();
    if (L && window.VSTutor && window.VSTutor.ask) {
      // 41.24: la risposta compare QUI, nel pannello del prof (prima si chiudeva e la risposta finiva altrove); se la lezione non la contiene, risponde l'AI con una foto
      aiPush('ai', 'Cerco la risposta…', [], true);
      var ph = ai.messages[ai.messages.length - 1];
      Promise.resolve(window.VSTutor.ask(q, L.id)).then(function (r) {
        ph.tmp = false; ph.text = (r && r.text) || 'Non ho trovato una risposta.';
        ph.label = r && r.outside ? 'Non è nella lezione: risposta dell\'AI (controlla sempre sul libro)' : (r && r.source === 'ai' ? 'Risposta tratta dalla lezione' : '');
        if (r && r.images && r.images.length) ph.img = r.images;
        ph.actions = [{ label: 'Apri la lezione con il Tutor', act: 'explain' }];
        ai.messages = ai.messages.filter(function (m) { return m === ph || !(m.who === 'ai' && m.actions && m.actions.length); });
        saveAI(); renderAI();
      }).catch(function () { ph.tmp = false; ph.text = 'Non riesco a rispondere adesso. Riprova tra poco.'; saveAI(); renderAI(); });
      return;
    }
    aiPush('ai', 'Non ho capito. Posso scegliere una lezione, spiegarti un argomento, interrogarti o suggerirti cosa studiare oggi.');
    renderAI();
  }
  // compagno: fumetto del personaggio in ogni fase
  var buddyTimer = null;
  function buddy(text, actions) {
    var el = document.getElementById('vs-buddy'); if (!el) return;
    if (document.body.classList.contains('kids-on')) return;   // 1.0.11: in modalità Bambini il fumetto copriva i pulsanti di fine lezione
    if (document.querySelector('.modal-backdrop.open')) return;   // v40.1: il fumetto non copre i comandi di una finestra aperta (es. «Crea lezione» nello scanner)
    var acts = (actions || []).map(function (a) { return '<button type="button" data-ai-act="' + a.act + '">' + esc(a.label) + '</button>'; }).join('');
    var face = charImg(charId()) ? '<img src="' + charImg(charId()) + '" alt="">' : charEmoji();
    el.innerHTML = '<div class="vs-buddy-card"><div class="vs-buddy-avatar">' + face + '</div><div class="vs-grow"><b>' + esc(charName()) + '</b><p>' + esc(text) + '</p>' + (acts ? '<div class="vs-ai-actions">' + acts + '</div>' : '') + '</div><button type="button" class="vs-buddy-close" data-buddy-close aria-label="Chiudi">✕</button></div>';
    el.classList.add('open');
    clearTimeout(buddyTimer);
    buddyTimer = setTimeout(function () { el.classList.remove('open'); }, 12000);
  }
  function dailyPlan() {
    // v41.0: il consiglio del giorno vive nella barra Tutor (sempre visibile); il fumetto che diceva la stessa cosa non si apre più
    var lessons = []; try { lessons = window.VSCore.lessons() || []; } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    if (!dueCards() && lessons.length) { ai.lessonId = lessons[0].id; saveAI(); }
    updateBar();
  }

  window.addEventListener('am:lesson-open', function (e) {
    var L = e.detail || {};
    if (!L.id || ai.lessonId === L.id) return;
    ai.lessonId = L.id; saveAI();
    var msg = 'Stiamo studiando «' + (L.topic || 'questa lezione') + '». Vuoi che ti spieghi o ti interroghi?';
    var acts = [{ label: 'Spiegami', act: 'explain' }, { label: 'Interrogami', act: 'oral' }];
    if (!window.__vsMapOnly && current !== 'studio') buddy(msg, acts);   // 41.5: aprendo la mappa il fumetto non copre il lavoro
    if (ai.open) aiPush('ai', msg, acts);
  });
  window.addEventListener('am:lessons-changed', function () {
    try {
      var lessons = window.VSCore.lessons() || [];
      var last = lessons[0];
      if (last && ai.lessonId !== last.id) {
        ai.lessonId = last.id; saveAI();
        var msg = 'Ho preparato «' + last.topic + '». Vuoi che ti spieghi o creiamo le flashcard?';
        var acts = [{ label: 'Spiegami', act: 'explain' }, { label: 'Crea flashcard', act: 'cards' }];
        buddy(msg, acts);
        if (ai.open) aiPush('ai', msg, acts);
      }
    } catch(e){window.VSLog&&VSLog.warn('shell',e)}
  });
  window.addEventListener('am:quiz', function (e) {
    var d = e.detail || {};
    if (!d.done || !d.lessonId || !(d.total > 0)) return;
    var pct = Math.round((d.score || 0) / d.total * 100);
    ai.lessonId = d.lessonId; saveAI();
    var msg = pct < 70 ? charLine('ko') + ' Hai fatto ' + pct + '% nella verifica. Vuoi che ti spieghi i punti da ripassare?' : charLine('ok') + ' Hai fatto ' + pct + '% nella verifica. Vuoi continuare?';
    var acts = [{ label: 'Spiegami', act: 'explain' }, { label: 'Ripassa', act: 'review' }];
    buddy(msg, acts);
    if (ai.open) aiPush('ai', msg, acts);
  });
  function refreshViews() {
    try {
      if (sel && document.body.classList.contains('vs-lesson-on')) renderLesson();
      if (document.body.classList.contains('vs-home-on')) renderHome();
      updateBar();
    } catch(e){window.VSLog&&VSLog.warn('shell',e)}
  }
  window.addEventListener('am:quiz', function () { setTimeout(refreshViews, 80); });
  window.addEventListener('am:handwork', function (e) {
    var rec = e.detail || {};
    setTimeout(refreshViews, 80);
    if (!rec.lessonId) return;   // eliminazione di un elaborato: nessun messaggio
    ai.lessonId = rec.lessonId; saveAI();
    var v = null; try { v = window.VSCore.verification(rec.lessonId); } catch(x){window.VSLog&&VSLog.warn('shell',x)}
    var what = rec.kind === 'map' ? 'la tua mappa' : 'il tuo riassunto', msg, acts;
    if (v && v.status === 'verified') {
      msg = charLine('ok') + ' Argomento «' + (rec.topic || 'la lezione') + '» verificato: ' + v.summary + '.';
      acts = [{ label: 'Ripassa', act: 'review' }];
    } else {
      msg = 'Ho salvato ' + what + ' su «' + (rec.topic || 'la lezione') + '»' + (v && v.total ? ' (verifica ' + v.done + ' di ' + v.total + ')' : '') + '.' + (v && v.status === 'reinforce' ? ' Ti consiglio di rinforzare: ' + (v.weakest === 'quiz' ? 'la verifica' : v.weakest === 'summary' ? 'il riassunto' : 'la mappa') + '.' : '') + (rec.kind === 'map' ? ' Vuoi che la usi per interrogarti?' : '');
      acts = rec.kind === 'map' ? [{ label: 'Interrogami', act: 'oral' }, { label: 'Apri la mappa', act: 'map' }] : [{ label: 'Spiegami', act: 'explain' }];
    }
    buddy(msg, acts);
    if (ai.open) aiPush('ai', msg, acts);
  });

  /* 1.0.7 — Con una lezione aperta, il pulsante «Ascolta la lezione», la bolla del tutor e il pulsante del tutor stavano sopra la fila di tasti in fondo
     (Modifica, Copia, Stampa, Nel diario, Mappa + Tutor) e li coprivano. --vs-lift = distanza dal bordo basso dello schermo al bordo alto di quella fila (+8px): il CSS tiene i tre elementi sopra, con max() sul loro posto normale. */
  function liftWatch() {
    var m = document.getElementById('modal-lesson'); if (!m || !window.MutationObserver) return;
    var root = document.documentElement;
    try { var ft = m.querySelector('.lesson-footer'); if (ft) ft.setAttribute('data-vs-protect', ''); } catch (e) { window.VSLog && VSLog.warn('shell', e); }   // gli avvisi brevi (placeToast) si alzano sopra gli elementi «protetti» visibili: ora anche questa fila
    function calc() {
      var f = m.querySelector('.lesson-footer'), h = 0;
      if (f && m.classList.contains('open')) { var r = f.getBoundingClientRect(); if (r.height) h = Math.max(0, Math.round(window.innerHeight - r.top)); }   // distanza dal bordo basso dello schermo al bordo alto della fila (tiene conto anche del margine della lezione su desktop)
      root.style.setProperty('--vs-lift', h ? (h + 8) + 'px' : '0px');
    }
    /* la lezione si apre con un'animazione: la posizione della fila cambia per qualche istante, quindi si rimisura anche dopo */
    new MutationObserver(function () { calc(); setTimeout(calc, 350); setTimeout(calc, 800); }).observe(m, { attributes: true, attributeFilter: ['class'] });
    try { var f0 = m.querySelector('.lesson-footer'); if (f0 && window.ResizeObserver) new ResizeObserver(calc).observe(f0); } catch (e) { window.VSLog && VSLog.warn('shell', e); }
    window.addEventListener('resize', calc); calc();
  }

  function build() {
    var b = document.body;
    applyDevice();
    try { liftWatch(); } catch (e) { window.VSLog && VSLog.warn('shell', e); }
    var nav = document.createElement('nav'); nav.id = 'vs-nav'; nav.setAttribute('data-vs-protect', ''); nav.setAttribute('aria-label', 'Navigazione principale');
    var home = document.createElement('main'); home.id = 'vs-home'; home.setAttribute('aria-label', 'Home');
    var all = document.createElement('section'); all.id = 'vs-all'; all.setAttribute('aria-label', 'Tutte le funzioni');
    var les = document.createElement('section'); les.id = 'vs-lesson'; les.setAttribute('aria-label', 'Lezione');
    var fab = document.createElement('button'); fab.id = 'vs-fab'; fab.type = 'button'; fab.innerHTML = charEmoji();
    var tbar = document.createElement('div'); tbar.id = 'vs-tutorbar'; tbar.setAttribute('role', 'region'); tbar.setAttribute('aria-label', 'Tutor');
    tbar.innerHTML = '<button type="button" class="vs-tb-main" data-tb="open" aria-label="Apri il Tutor"><span class="vs-tb-av" aria-hidden="true"></span><span class="vs-tb-tx"><b></b><small></small></span></button><button type="button" class="vs-tb-go" data-tb="go"></button>';
    var aiPanel = document.createElement('div'); aiPanel.id = 'vs-ai';
    var buddyEl = document.createElement('div'); buddyEl.id = 'vs-buddy';
    var ob = document.createElement('div'); ob.id = 'vs-onboard';
    b.appendChild(home); b.appendChild(les); b.appendChild(all); b.appendChild(nav);
    b.appendChild(tbar); b.appendChild(fab); b.appendChild(aiPanel); b.appendChild(buddyEl); b.appendChild(ob);
    updateFab();
    /* Configurazione raggruppata in Altro: un solo accesso dalla barra superiore */
    try {
      var tb = document.querySelector('header.topbar');
      if (tb && !document.getElementById('vs-top-settings')) {
        var wrap = document.createElement('div');
        wrap.id = 'vs-top-right';
        wrap.className = 'vs-top-right';
        var sb = document.createElement('button');
        sb.id = 'vs-top-settings';
        sb.type = 'button';
        sb.className = 'vs-top-set';
        sb.setAttribute('aria-label', 'Impostazioni');
        sb.innerHTML = ic('cog');
        sb.style.minWidth = '44px'; sb.style.minHeight = '44px'; sb.style.justifyContent = 'center';
        sb.addEventListener('click', function (e) { e.preventDefault(); try { if (level() === 'kid') showAll(); else openSettingsSheet(); } catch (x) { openUpdatePanel(); } });
        wrap.appendChild(sb);
        tb.appendChild(wrap);
      }
    } catch(e){window.VSLog&&VSLog.warn('shell',e)}
    /* FAB trascinabile + tap per aprire Tutor (evita click dopo drag) */
    (function wireFabDrag(el) {
      var dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
      function pos() {
        var r = el.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      }
      function place(x, y) {
        var maxX = window.innerWidth - el.offsetWidth - 6;
        var maxY = window.innerHeight - el.offsetHeight - 6;
        x = Math.max(6, Math.min(maxX, x));
        y = Math.max(6, Math.min(maxY, y));
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        try { localStorage.setItem('vs_fab_pos', JSON.stringify({ x: x, y: y })); } catch(e){window.VSLog&&VSLog.warn('shell',e)}
      }
      try {
        var saved = JSON.parse(localStorage.getItem('vs_fab_pos') || 'null');
        if (saved && typeof saved.x === 'number') place(saved.x, saved.y);
      } catch(e){window.VSLog&&VSLog.warn('shell',e)}
      function down(ev) {
        var t = ev.touches ? ev.touches[0] : ev;
        dragging = true; moved = false;
        sx = t.clientX; sy = t.clientY;
        var p = pos(); ox = p.x; oy = p.y;
        el.classList.add('is-drag');
      }
      function move(ev) {
        if (!dragging) return;
        var t = ev.touches ? ev.touches[0] : ev;
        var dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
        if (moved) {
          if (ev.cancelable) ev.preventDefault();
          place(ox + dx, oy + dy);
        }
      }
      function up(ev) {
        if (!dragging) return;
        dragging = false; el.classList.remove('is-drag');
        if (!moved) {
          ev.preventDefault();
          if (ai.open) closeAI(); else openAI();
        }
      }
      el.addEventListener('pointerdown', down);
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up);
      el.addEventListener('click', function (e) { e.stopPropagation(); if (moved) { e.preventDefault(); return; } });
    })(fab);
    tbar.addEventListener('click', function (e) {
      var x = e.target.closest('[data-tb]'); if (!x) return;
      if (x.dataset.tb === 'open') { openAI(); return; }
      var m = barMove || momentSuggest(); try { m.run(); } catch (err) { openAI(); }
      setTimeout(updateBar, 150);
    });
    document.addEventListener('click', function () { setTimeout(updateBar, 160); }, true);
    /* sincronizza classe body quando #tutor-widget è aperto (nasconde FAB) */
    try {
      var tw = document.getElementById('tutor-widget');
      if (tw) {
        var syncTw = function () { document.body.classList.toggle('vs-tutor-widget-open', tw.classList.contains('open')); };
        new MutationObserver(syncTw).observe(tw, { attributes: true, attributeFilter: ['class'] });
        syncTw();
      }
    } catch(e){window.VSLog&&VSLog.warn('shell',e)}

    updateBar();
    buddyEl.addEventListener('click', function (e) {
      if (e.target.closest('[data-buddy-close]')) { buddyEl.classList.remove('open'); return; }
      var act = e.target.closest('[data-ai-act]'); if (act) { buddyEl.classList.remove('open'); aiAct(act.dataset.aiAct); }
    });
    aiPanel.addEventListener('click', function (e) {
      var act = e.target.closest('[data-ai-act]'); if (act) { aiAct(act.dataset.aiAct); return; }
      var les = e.target.closest('[data-ai-lesson]'); if (les) pickLesson(les.dataset.aiLesson);
      var ch = e.target.closest('[data-char]'); if (ch) { setChar(ch.dataset.char); ai.showChars = false; aiPush('ai', 'Perfetto, ora sono ' + charName() + '. ' + charLine('hi')); }
    });
    aiPanel.addEventListener('input', function (e) { if (e.target.id === 'vs-ai-search') { ai.filter = e.target.value; var scroll = document.querySelector('.vs-ai-body'); var pos = scroll ? scroll.scrollTop : 0; renderAI(); var s2 = document.querySelector('.vs-ai-body'); if (s2) s2.scrollTop = pos; } });
    aiPanel.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-ai-form]'); if (!f) return;
      e.preventDefault();
      var inp = f.querySelector('#vs-ai-input'); if (inp && inp.value.trim()) { var v = inp.value; inp.value = ''; aiText(v); }
    });
    ob.addEventListener('click', function (e) {
      var ch = e.target.closest('[data-char]'); if (ch) { setChar(ch.dataset.char); renderOnboard(); return; }
      var t = e.target.closest('[data-ob]'); if (!t) return;
      var a = t.dataset.ob;
      if (a === 'skip') { closeOnboard(); return; }
      if (a === 'signin') { closeOnboard(); showHome(); setTimeout(function () { try { window.VSSyncUI.open(); } catch(x){window.VSLog&&VSLog.warn('shell',x)} }, 250); return; }
      if (a === 'rename') { renameChar(); renderOnboard(); return; }
      if (a === 'next') { obStep = Math.min(obStep + 1, STEPS.length - 1); renderOnboard(); return; }
      if (a === 'scan') { closeOnboard(); go('scan'); return; }
      closeOnboard(); showHome();
    });
    setInterval(function () { updateFab(); updateBar(); }, 1500);
    if (!onboardDone()) setTimeout(showOnboard, 700);
    else setTimeout(dailyPlan, 1200);
    les.addEventListener('click', onLesson);
    b.classList.add('vs-shell'); bgInit();
    nav.addEventListener('click', function (e) {
      var t = e.target.closest('[data-dest]'); if (t) go(t.dataset.dest);
    });
    home.addEventListener('click', onHome);
    all.addEventListener('click', function (e) { var t = e.target.closest('[data-cap]'); if (t) openCapability(t.dataset.cap); });
  }


  /* ---------- avvisi: uno alla volta, mai sopra ai comandi protetti ---------- */
  var TOAST_MS = 2600, queue = [], activeToast = null, pumping = false, toastBox = null, toastTimer = 0;
  // 1.0.48: il controllo periodico (ogni 150 ms) gira solo finché c'è un avviso in vista, non più a vuoto per sempre
  function toastWatch() {
    if (toastTimer) return;
    toastTimer = setInterval(function () {
      if (activeToast && activeToast.isConnected && toastBox) placeToast(toastBox, activeToast); else { clearInterval(toastTimer); toastTimer = 0; }
    }, 150);
  }
  function visibleRect(e) {
    var r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return (r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden') ? r : null;
  }
  // Sposta il contenitore verso l'alto finché l'avviso non tocca nessun [data-vs-protect] visibile.
  function placeToast(box, t) {
    toastBox = box; toastWatch();
    var dk = parseInt(document.body.style.getPropertyValue('--dock-h'), 10) || 0, lift = Math.max(12, dk + 10), i, hit;   // 41.12: sempre sopra il pannello in basso
    for (i = 0; i < 6; i++) {
      box.style.setProperty('bottom', lift + 'px', 'important'); // v13 forza il bottom con !important (body.sh)
      var a = t.getBoundingClientRect(); hit = 0;
      var prot = document.querySelectorAll('[data-vs-protect]');
      for (var k = 0; k < prot.length; k++) {
        var b = visibleRect(prot[k]);
        if (b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) { lift = Math.max(lift, window.innerHeight - b.top + 10); hit = 1; }
      }
      if (!hit) break;
    }
  }
  function showQueued(text) {
    var box = document.getElementById('toast-container'); if (!box) return;
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('data-vs-toast', ''); t.setAttribute('role', 'status'); t.textContent = text;
    pumping = true; box.appendChild(t); pumping = false;
    activeToast = t; placeToast(box, t);
    setTimeout(function () { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 260); }, TOAST_MS);
  }
  function nextToast() {
    if (activeToast && activeToast.isConnected) return;
    activeToast = null;
    var box = document.getElementById('toast-container');
    var live = box && box.querySelector('.toast:not([data-vs-toast])');
    if (live) { activeToast = live; placeToast(box, live); return; }
    if (queue.length) showQueued(queue.shift());
  }
  function watchToasts() {
    var box = document.getElementById('toast-container'); if (!box) return;
    new MutationObserver(function (muts) {
      if (pumping) return;
      muts.forEach(function (m) {
        [].forEach.call(m.addedNodes, function (n) {
          if (!n.classList || !n.classList.contains('toast') || n.hasAttribute('data-vs-toast')) return;
          if (activeToast && activeToast.isConnected && activeToast !== n) {
            var tx = n.textContent; n.remove();
            if (tx && queue[queue.length - 1] !== tx && queue.length < 5) queue.push(tx);
          } else { activeToast = n; placeToast(box, n); }
        });
      });
      nextToast();
    }).observe(box, { childList: true });
    nextToast(); // avvisi già presenti prima dell'avvio della shell
    // i comandi protetti possono comparire mentre l'avviso è già in vista (es. si apre la mappa): riposiziona
  }

  var lastLevel = null;
  function syncLevel() {
    var lvl = level();
    document.body.classList.toggle('vs-kid', lvl === 'kid');
    document.body.classList.toggle('vs-adult', lvl === 'adult');
    if (lvl === lastLevel) return;
    lastLevel = lvl;
    renderNav();
    if (lvl === 'adult') showHome(); else { hideLayers(); current = 'home'; markNav(); }
  }

  var api = { isStudio: function () { return current === 'studio'; }, newLesson: function () { return openNewLessonSheet(); }, hideLayers: hideLayers, setCurrent: function (id) { current = id; markNav(); }, openLesson: function (id) {
      var L = window.VSCore.lesson(id);
      if (!L) return false;
      window.VSCore.select(id); sel = id; notice = null;
      hideHome(); hideAll(); renderLesson();
      document.body.classList.add('vs-lesson-on'); current = 'lessons'; markNav();
      return true;
    }, go: go, closeGuide: closeOnboard, runNext: runNext, runStep: runStep, refreshBar: function () { try { updateBar(); } catch(e){window.VSLog&&VSLog.warn('shell',e)} }, openCapability: openCapability, openSettings: openSettingsSheet, cycleTheme: cycleTheme, homeSkin: homeSkin, kidSkin: kidSkin, setHomeSkin: setHomeSkin, setKidSkin: setKidSkin, level: level, caps: function () { return CAPS; }, refresh: function () { var b = document.body.classList; if (b.contains('vs-home-on')) renderHome(); if (b.contains('vs-lesson-on')) renderLesson(); } };
  window.VSShell = api;

  // v18.3: pulsante "Ferma la voce" sempre disponibile finché qualcosa sta parlando (Adulto, Bambini, Tutor, modali).
  function stopButton() {
    var ss = window.speechSynthesis; if (!ss) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'vs-stopvoice'; b.setAttribute('aria-label', 'Ferma la voce');
    b.innerHTML = ic('x') + '<span>Ferma la voce</span>'; b.hidden = true;
    b.addEventListener('click', function () { try { ss.cancel(); } catch (x) { /* ok */ } b.hidden = true; });
    document.body.appendChild(b);
    setInterval(function () { if (document.hidden) return; var on = false; try { on = !!(ss.speaking || ss.pending); } catch (x) { /* ok */ } if (b.hidden === on) b.hidden = !on; }, 300);
  }
  function init() {
    build();
    stopButton();
    new MutationObserver(syncLevel).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    syncLevel();
    watchToasts();
    window.VSCore.on('lesson-changed', api.refresh);
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
