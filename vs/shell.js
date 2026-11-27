/* Vortex Study v14 — guscio: home, navigazione unica e "Tutto".
   Delega ai pulsanti e alle API v13 esistenti: non riscrive nessuna funzione. */
(function () {
  'use strict';
  window.AlgorShell = window.AlgorShell || {};
  window.AlgorShell.version = '33.0';
  var CAPS = window.VSCaps || [];
  var byId = {};
  CAPS.forEach(function (c) { byId[c.id] = c; });

  // v18.5: famiglia unica — griglia 24, tratto 1.9 arrotondato, riempimento tinto (classe .fl) sulla forma principale.
  var ICON = {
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
    help: '<circle class="fl" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M9.500 9.300a2.600 2.600 0 015 .9c0 1.700-2.500 2.200-2.500 3.700M12 17.300h.01"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  var CAPICON = { 'open-scan': 'scan', 'open-hub': 'chart', 'open-lib': 'book', 'open-mathlab': 'flask', 'open-hand': 'pen', 'open-ai': 'spark', 'toggle-tutor': 'chat', 'flashcard': 'cards', 'open-export': 'save', 'aiengine': 'chip', 'kids': 'smile', 'help': 'help', 'view-outline': 'list', 'vs-backup': 'save' };
  function ic(n) { return '<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || '') + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s) { return document.querySelector(s); }

  var NAV_ADULT = [['scan', 'Nuova / Scanner', 'scan'], ['lessons', 'Lezioni & Diario', 'book'], ['home', 'Home', 'home'], ['studio', 'Studio & Laboratori', 'map'], ['study', 'Ripasso', 'cards'], ['all', 'Tutto', 'grid']];
  var NAV_KID = [
    ['kid-missions', 'Missioni', 'flag'], ['kid-review', 'Ripasso', 'cards'], ['home', 'Home', 'home'], ['kid-shop', 'Negozio', 'bag'], ['all', 'Tutto', 'grid']];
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
    return out.join(' · ') || 'Aprila per iniziare';
  }
  function appVersion() { try { return (window.AlgorShell && window.AlgorShell.version) || window.VSCore.version || ''; } catch (e) { return ''; } }
  function homeNext(id) {
    var n = null; try { n = window.VSCore.next(id); } catch (e) { /* ok */ }
    return n && n.act !== 'none' ? '<p data-home-next style="margin:0 0 12px"><b>Prossimo passo:</b> ' + esc(n.label) + '</p>' : '';
  }
  function renderHome() {
    var home = $('#vs-home'); if (!home) return;
    var lessons = window.VSCore.lessons();
    var cur = window.VSCore.current() || lessons[0] || null;
    var due = dueCount();
    var html = '<div class="vs-wrap"><div class="vs-top"><img class=\"vs-logo\" src=\"icons/logo-symbol.png\" alt=\"\" width=\"40\" height=\"40\"><b>Vortex Study</b><button type="button" class="vs-vtag" data-act="ver" title="Versione dell\'app: tocca per cercare aggiornamenti" aria-label="Versione ' + esc(appVersion()) + ': tocca per cercare aggiornamenti">v' + esc(appVersion()) + '</button><span class="vs-sp"></span><button type="button" class="vs-kidbtn" data-act="kids" aria-label="Passa alla Modalità Bambini">' + ic('kids') + '<span>Bambini</span></button></div>';
    if (cur) {
      html += '<section class="vs-panel" data-continue><div class="vs-row"><div class="vs-grow"><p class="vs-mu">Continua da dove eri</p><h3 class="vs-h">' + esc(cur.topic) + '</h3></div><span class="vs-chip">' + esc(subjectName(cur)) + '</span></div>' +
        '<p class="vs-mu" style="margin:10px 0 12px">' + esc(partsLine(cur.id)) + '</p>' + homeNext(cur.id) + '<button type="button" class="vs-btn vs-btn--primary" data-act="continue" data-id="' + esc(cur.id) + '">Continua</button></section>';
    } else {
      html += '<section class="vs-panel" data-empty><h3 class="vs-h">Nessuna lezione per ora</h3><p class="vs-mu" style="margin:8px 0 14px">Fotografa una pagina del libro e la trasformo in lezione, mappa e flashcard.</p><button type="button" class="vs-btn vs-btn--primary" data-act="scan">Scansiona il primo compito</button></section>';
    }
    // v18.8: la Home mostra solo ciò che non è già nella barra in basso (Scansiona, Lezioni, Tutor).
    if (due > 0) html += '<button type="button" class="vs-panel vs-tile vs-wide" data-act="due"><span class="vs-row"><span class="vs-n" data-due>' + due + '</span><span class="vs-grow"><b>' + (due === 1 ? 'carta da ripassare' : 'carte da ripassare') + '</b><span class="vs-mu" style="display:block">Ripassarle oggi è il momento giusto.</span></span></span></button>';
    var others = lessons.filter(function (L) { return !cur || L.id !== cur.id; });
    if (others.length) {
      html += '<section class="vs-panel"><div class="vs-row" style="margin-bottom:6px"><b class="vs-grow">Altre lezioni</b><button type="button" class="vs-link" data-act="lib">Vedi tutte (' + lessons.length + ')</button></div>';
      others.slice(0, 3).forEach(function (L) {
        html += '<div class="vs-item vs-item--row" data-lesson-row="' + esc(L.id) + '"><button type="button" class="vs-item vs-item--open" data-act="lesson" data-id="' + esc(L.id) + '"><span class="vs-grow"><b class="vs-ell">' + esc(L.topic) + '</b><span class="vs-mu vs-ell">' + esc(subjectName(L)) + '</span></span>' + ic('book') + '</button><button type="button" class="vs-del" data-del-lesson="' + esc(L.id) + '" title="Elimina lezione" aria-label="Elimina la lezione ' + esc(L.topic) + '">🗑</button></div>';
      });
      html += '</section>';
    }
    html += '</div>';
    home.innerHTML = html;
  }
  function showHome() { renderHome(); document.body.classList.add('vs-home-on'); document.body.classList.remove('vs-lesson-open','vs-modal-open'); hideAll(); hideLesson(); closeModals(); current = 'home'; markNav(); }
  function hideHome() { document.body.classList.remove('vs-home-on'); }
  // nasconde anche lo studio guidato (v15): è un'altra schermata a tutto campo sopra la scheda lezione
  function hideLesson() { document.body.classList.remove('vs-lesson-on'); document.body.classList.remove('vs-tutor-on'); }
  function hideLayers() { hideHome(); hideAll(); hideLesson(); }

  /* ---------- Tutto ---------- */
  function hasBackup() { try { return !!localStorage.getItem('vs_backup_pre14'); } catch (e) { return false; } }
  var DOCK_DUP = { 'open-scan': 1, 'open-hub': 1, 'open-lib': 1 };   // già nella barra in basso
  var GROUPS = [
    ['Nuova / Scanner', ['open-ai']],
    ['Studio & Laboratori', ['open-mathlab', 'view-outline', 'toggle-tutor']],
    ['Ripasso & Verifiche', ['open-hand', 'flashcard']],
    ['Dati e impostazioni', ['open-export', 'aiengine', 'install-pwa', 'kids', 'help']]
  ];
  function renderAll() {
    var el = $('#vs-all'); if (!el) return;
    var lvl = level(), seen = {}, groups = '', rest = '';
    function tile(c) { var lab = c.id === 'toggle-tutor' && lvl === 'adult' ? 'Tutor della mappa (narratore)' : c.label; return '<button type="button" class="vs-panel vs-cap" data-cap="' + esc(c.id) + '">' + ic(CAPICON[c.id] || 'grid') + '<span>' + esc(lab) + '</span></button>'; }
    var visible = CAPS.filter(function (c) { return !c.internal && !(c.adultOnly && lvl === 'kid'); });
    GROUPS.forEach(function (g) {
      var h = '';
      g[1].forEach(function (id) { var c = visible.filter(function (x) { return x.id === id; })[0]; if (c) { seen[id] = 1; h += tile(c); } });   // (nei Bambini 'toggle-tutor' e 'view-outline' non sono visibili: nessun effetto)
      if (g[0] === 'Dati e impostazioni' && lvl === 'adult' && window.VSSync) h += '<button type="button" class="vs-panel vs-cap" data-cap="vs-sync">' + ic('save') + '<span>Sincronizza dispositivi</span></button>';
      if (g[0] === 'Dati e impostazioni' && lvl === 'adult' && hasBackup()) h += '<button type="button" class="vs-panel vs-cap" data-cap="vs-backup">' + ic('save') + '<span>Scarica backup di sicurezza</span></button>';
      if (h) groups += '<h3 class="vs-h3">' + g[0] + '</h3><div class="vs-caps">' + h + '</div>';
    });
    visible.forEach(function (c) { if (seen[c.id]) return; if (DOCK_DUP[c.id] && lvl === 'adult') return; /* già nella barra in basso */ rest += tile(c); });
    if (rest) groups += '<h3 class="vs-h3">Altro</h3><div class="vs-caps">' + rest + '</div>';
    var homeTile = lvl === 'adult' ? '<div class="vs-caps"><button type="button" class="vs-panel vs-cap" data-cap="vs-home">' + ic('home') + '<span>Home: continua da dove eri</span></button></div>' : '';
    el.innerHTML = '<div class="vs-wrap"><h2 class="vs-h2">Tutto</h2>' + homeTile + groups + '</div>';
  }
  function showAll() { renderAll(); document.body.classList.add('vs-all-on'); current = 'all'; markNav(); }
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

  function openCapability(id) {
    if (id === 'vs-home') { showHome(); return true; }
    if (id === 'vs-backup') return downloadBackup();
    if (id === 'vs-sync') return !!(window.VSSyncUI && window.VSSyncUI.open());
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
      return '<button type="button" class="' + cls + '" data-dest="' + t[0] + '" data-tone="' + t[0] + '">' + ic(t[2]) + '<span>' + t[1] + '</span></button>';
    }).join('') + (kid ? '<button type="button" id="vs-lock" class="vs-lock" aria-label="Area adulti">' + ic('lock') + '</button>' : '');
    markNav();
  }
  function markNav() {
    var nav = $('#vs-nav'); if (!nav) return;
    var map = { 'open-lib': 'lessons', 'open-hub': 'study', 'open-scan': 'scan', 'toggle-tutor': 'tutor', 'studio': 'studio' };
    var on = current === 'all' ? 'all' : current === 'home' ? 'home' : (map[current] || '');
    Array.prototype.forEach.call(nav.querySelectorAll('[data-dest]'), function (b) {
      if (b.dataset.dest === on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  // v18.6: la barra in basso passa da una sezione all'altra: le finestre della sezione precedente si chiudono
  // (prima restavano impilate: da Studio, "Home" o "Tutor" non cambiavano nulla perché lo Studio restava sopra).
  function syncModalClass(){try{var any=!!document.querySelector('.modal-backdrop.open, [id^="modal-"].open, .sh-ov.open');document.body.classList.toggle('vs-modal-open',any);}catch(e){}}
  new MutationObserver(syncModalClass).observe(document.body,{attributes:true,attributeFilter:['class'],subtree:true,childList:true});
  function closeModals() {
    try { Array.prototype.forEach.call(document.querySelectorAll('[id^="modal-"].open, .modal-backdrop.open, .sh-ov.open'), function (m) { m.classList.remove('open'); }); document.body.classList.remove('sh-lock'); syncModalClass(); } catch (e) { }
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { }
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
    if (!stillOpen && current !== 'home') showHome();
  }
  try { new MutationObserver(refreshOpenModals).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true }); } catch (e) { }
  document.addEventListener('click', function (e) {
    var del = e.target.closest('[data-del-lesson]');
    if (!del) return;
    e.preventDefault(); e.stopPropagation();
    var id = del.getAttribute('data-del-lesson');
    var L = null; try { L = window.VSCore.lesson(id); } catch (err) {}
    var name = L && L.topic ? L.topic : 'questa lezione';
    if (!window.confirm('Eliminare definitivamente "' + name + '"?')) return;
    try { if (window.AlgorLib && window.AlgorLib.remove) window.AlgorLib.remove(id); else if (window.AlgorScanner && window.AlgorScanner.deleteLesson) window.AlgorScanner.deleteLesson(id); } catch (err) {}
    try { window.VSApp && window.VSApp.toast && window.VSApp.toast('Lezione eliminata'); } catch (err) {}
  });

  function go(dest) {
    if (dest !== 'all' || !document.body.classList.contains('vs-all-on')) closeModals();
    if (dest !== 'tutor' && document.body.classList.contains('vs-tutor-on')) { try { openCapability('close-tutor'); } catch (e) { /* ok */ } }
    if (dest !== 'tutor') { var tw = document.getElementById('tutor-widget'), tc = document.getElementById('btn-close-tutor'); if (tw && tc && tw.classList.contains('open')) { try { tc.click(); } catch (e) { /* ok */ } } }
    if (dest === 'studio') { hideAll(); hideLesson(); hideHome(); current = 'studio'; markNav(); return; }
    if (dest === 'study') {
      hideAll(); hideLesson(); hideHome();
      try { if (window.AlgorHub && window.AlgorHub.openHub) window.AlgorHub.openHub('srs'); } catch (e) { }
      current = 'study'; markNav(); return;
    }
    if (dest === 'home') { showHome(); return; }
    if (dest === 'all') { if (document.body.classList.contains('vs-all-on')) { hideAll(); current = 'home'; markNav(); } else showAll(); return; }
    if (dest.indexOf('kid-') === 0) { hideAll(); hideLesson(); current = 'home'; try { window.AlgorKids.go(dest.slice(4)); } catch (e) { /* schermata non disponibile */ } markNav(); return; }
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
  var notice = null;    // 'cards' | 'quiz' quando manca il contenuto
  function spiralPath() {
    var d = '', n = 120, i, t, a, r;
    for (i = 0; i <= n; i++) { t = i / n; a = t * 3.2 * Math.PI * 2; r = 4 + t * 44; d += (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); }
    return d;
  }
  // v18.8: il passo successivo consigliato, in cima alla scheda lezione
  function nextPanel(id) {
    var n = null; try { n = window.VSCore.next(id); } catch (e) { /* ok */ }
    if (!n) return '';
    if (n.act === 'none') return '<div class="vs-panel" data-next="none"><b>' + esc(n.label) + '</b>' + (n.hint ? '<p class="vs-mu" style="margin:6px 0 0">' + esc(n.hint) + '</p>' : '') + '</div>';
    return '<div class="vs-panel" data-next="' + n.act + '"><p class="vs-mu" style="margin:0 0 4px">Prossimo passo</p><p class="vs-mu" style="margin:0 0 12px">' + esc(n.hint) + '</p><button type="button" class="vs-btn vs-btn--primary" data-act="next">' + esc(n.label) + '</button></div>';
  }
  function renderLesson() {
    var el = $('#vs-lesson'), L = sel && window.VSCore.lesson(sel);
    if (!el || !L) return;
    var p = window.VSCore.parts(L.id);
    var nodes = [
      ['read', 'Leggi', 'book', 'Testo e curiosità'],
      ['map', 'Mappa', 'map', 'Albero dei concetti'],
      ['cards', 'Flashcard', 'cards', p.cardCount ? (p.dueCount ? p.dueCount + ' da ripassare' : p.cardCount + ' carte') : 'Da creare'],
      p.hasMath ? ['math', 'Matematica', 'flask', 'Passo dopo passo'] : null,
      ['tutor', 'Tutor', 'chat', 'Spiega e interroga'],
      ['quiz', 'Verifica', 'check', p.quizBest !== null ? 'Migliore ' + p.quizBest + '%' : (p.hasQuiz ? 'Mettiti alla prova' : 'Non ancora pronta')],
      window.AlgorHand ? ['hand-summary', 'Riassunto a mano', 'pen', p.hwSummary !== null ? 'Voto ' + String(p.hwSummary).replace('.', ',') + '/10' : 'Scrivi e scansiona'] : null,
      window.AlgorHand ? ['hand-map', 'Mappa a mano', 'map', p.hwMap !== null ? 'Voto ' + String(p.hwMap).replace('.', ',') + '/10' : 'Disegna e scansiona'] : null
    ].filter(Boolean);
    var html = '<div class="vs-wrap"><div class="vs-row"><button type="button" class="vs-btn" data-act="back">' + '← Indietro</button><span class="vs-grow"></span><span class="vs-chip">' + esc(subjectName(L)) + '</span></div>' +
      '<h2 class="vs-h" data-title>' + esc(L.topic) + '</h2>' + nextPanel(L.id) + '<p class="vs-mu">Oppure scegli tu come studiare questa lezione.</p>' +
      '<div class="vs-actions">';
    nodes.forEach(function (nd, i) {
      html += '<button type="button" class="vs-node' + (i === 0 ? ' vs-node--main' : '') + '" data-view="' + nd[0] + '" style="--c:' + ORBIT_COL[i] + '"><i>' + ic(nd[2]) + '</i><b>' + nd[1] + '</b><small>' + esc(nd[3]) + '</small></button>';
    });
    html += '</div>';
    if (notice === 'cards') html += '<div class="vs-panel" data-notice role="status"><p style="margin:0 0 12px">Nessuna flashcard: creale dalla lezione.</p><button type="button" class="vs-btn vs-btn--primary" data-act="mkcards">Crea flashcard</button></div>';
    if (notice === 'quiz') html += '<div class="vs-panel" data-notice role="status"><p style="margin:0">Questa lezione non ha ancora una verifica.</p></div>';
    el.innerHTML = html + '</div>';
  }
  function onLesson(e) {
    var t = e.target.closest('[data-view],[data-act]'); if (!t || !sel) return;
    var core = window.VSCore;
    if (t.dataset.act === 'back') { notice = null; showHome(); return; }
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
    if (v === 'cards' && !core.parts(sel).cardCount) { notice = 'cards'; renderLesson(); return; }
    if (v === 'quiz' && !core.parts(sel).hasQuiz) { notice = 'quiz'; renderLesson(); return; }
    if (v === 'hand-summary' || v === 'hand-map') { renderLesson(); try { window.AlgorHand.open({ lessonId: sel, kind: v === 'hand-map' ? 'map' : 'summary' }); } catch (x) { /* modulo non disponibile */ } return; }
    if (v === 'hand') { renderLesson(); try { window.AlgorHand.open({ lessonId: sel }); } catch (x) { /* scheda A mano non disponibile */ } return; }
    if (v === 'tutor' && window.VSTutor && window.VSTutor.open(sel)) return; // studio guidato v15; il Prof. Leo v13 resta in VSCore.open(id,'tutor')
    renderLesson();
    if (v === 'map' || v === 'tutor') hideLesson();
    core.open(sel, v);
  }

  /* ---------- eventi ---------- */
  function onHome(e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var act = t.dataset.act;
    if (act === 'continue' || act === 'lesson') api.openLesson(t.dataset.id);
    else if (act === 'due') { hideAll(); try { window.AlgorHub.openHub('srs'); } catch (x) { /* hub assente */ } }
    else if (act === 'scan') openCapability('open-scan');
    else if (act === 'lib') openCapability('open-lib');
    else if (act === 'tutor') go('tutor');
    else if (act === 'ver') { var vb = document.getElementById('vs-ver'); if (vb) vb.click(); }   // stesso controllo aggiornamenti del pulsante versione originale
    else if (act === 'kids') { try { window.VSLevel.set('kid'); } catch (x) { /* livello assente */ } }
  }

  function applyDevice() {
    var w = window.innerWidth || document.documentElement.clientWidth || 0;
    var dev = w < 768 ? 'phone' : (w < 1200 ? 'tablet' : 'desktop');
    var touch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
    var b = document.body;
    b.setAttribute('data-device', dev);
    b.classList.toggle('vs-touch', touch);
    b.classList.toggle('vs-no-touch', !touch);
  }
  window.addEventListener('resize', applyDevice);
  window.addEventListener('orientationchange', applyDevice);

  var ONBOARD_KEY = 'vs_onboard_v1';
  var STEPS = [
    { t: 'Benvenuto in Vortex Study', d: 'Scatta una foto del compito: la trasformo in lezione, mappa e flashcard.', a: 'Scansiona il primo compito', act: 'scan' },
    { t: 'Studia la lezione', d: 'Dalla lezione apri la mappa, le flashcard, la verifica e il Tutor.', a: 'Avanti', act: 'next' },
    { t: 'Ripassa quando serve', d: 'Le carte da ripassare vengono proposte al momento giusto.', a: 'Avanti', act: 'next' },
    { t: 'Il Tutor ti segue', d: 'Tocca il pulsante del Tutor in basso a destra per spiegazioni, consigli e interrogazione.', a: 'Inizia', act: 'finish' }
  ];
  var obStep = 0;
  function onboardDone() { try { return localStorage.getItem(ONBOARD_KEY) === '1'; } catch (e) { return true; } }
  function renderOnboard() {
    var el = document.getElementById('vs-onboard'); if (!el) return;
    var s = STEPS[obStep];
    el.innerHTML = '<div class="vs-ob-card" role="dialog" aria-modal="true" aria-label="Guida iniziale">' +
      '<div class="vs-ob-dots">' + STEPS.map(function (_, i) { return '<span class="' + (i === obStep ? 'on' : '') + '"></span>'; }).join('') + '</div>' +
      '<h2>' + s.t + '</h2><p>' + s.d + '</p>' +
      '<div class="vs-ob-row"><button type="button" class="vs-link" data-ob="skip">Salta</button><span class="vs-grow"></span>' +
      '<button type="button" class="vs-btn vs-btn--primary" data-ob="' + s.act + '">' + s.a + '</button></div></div>';
    el.classList.add('open');
  }
  function showOnboard() { obStep = 0; renderOnboard(); }
  function closeOnboard() { var el = document.getElementById('vs-onboard'); if (el) el.classList.remove('open'); try { localStorage.setItem(ONBOARD_KEY, '1'); } catch (e) { } }

  // v33: il pulsante mostra il Tutor scelto nelle impostazioni AI
  function tutorIcon() {
    try {
      var p = window.AlgorAI && window.AlgorAI.provider ? window.AlgorAI.provider() : '';
      if (p === 'gemini') return '✦';
      if (p === 'chrome') return '🌐';
      if (p === 'webllm') return '🧠';
      if (p === 'ollama') return '🦙';
      if (p === 'cloud') return '☁️';
      if (p === 'puter') return '🤖';
      if (p === 'proxy') return '🛡️';
      return '📴';
    } catch (e) { return '🤖'; }
  }
  function tutorName() {
    try { return (window.AlgorAI && window.AlgorAI.label) ? window.AlgorAI.label() : 'Tutor locale'; } catch (e) { return 'Tutor locale'; }
  }
  function updateFab() {
    var fab = document.getElementById('vs-fab'); if (!fab) return;
    fab.textContent = tutorIcon();
    fab.title = 'Tutor: ' + tutorName();
    fab.setAttribute('aria-label', 'Apri il Tutor: ' + tutorName());
  }
  function tutorMenu() {
    var el = document.getElementById('vs-fab-menu'); if (!el) return;
    var L = null; try { L = window.VSCore.current() || window.VSCore.lessons()[0] || null; } catch (e) { }
    var canTutor = !!(L && window.VSTutor);
    el.innerHTML = '<div class="vs-fab-card" role="menu">' +
      '<b>Tutor: ' + esc(tutorName()) + '</b>' +
      (canTutor ? '<button type="button" data-fab="tutor">Spiegami la lezione</button>' : '') +
      (canTutor ? '<button type="button" data-fab="oral">Interrogami</button>' : '') +
      '<button type="button" data-fab="scan">Scansiona un compito</button>' +
      '<button type="button" data-fab="review">Ripassa ora</button>' +
      '<button type="button" data-fab="engine">Cambia Tutor AI</button>' +
      '<button type="button" data-fab="guide">Rivedi la guida</button></div>';
    el.classList.toggle('open');
  }
  function fabAction(a) {
    var menu = document.getElementById('vs-fab-menu'); if (menu) menu.classList.remove('open');
    if (a === 'tutor') { var L = null; try { L = window.VSCore.current() || window.VSCore.lessons()[0] || null; } catch (e) { } if (L && window.VSTutor) window.VSTutor.open(L.id); return; }
    if (a === 'oral') { var L2 = null; try { L2 = window.VSCore.current() || window.VSCore.lessons()[0] || null; } catch (e) { } if (L2 && window.VSTutor) window.VSTutor.open(L2.id, { oral: true }); return; }
    if (a === 'scan') { go('scan'); return; }
    if (a === 'review') { go('study'); return; }
    if (a === 'engine') { try { if (window.AlgorAI && window.AlgorAI.open) window.AlgorAI.open(); } catch (e) { } return; }
    if (a === 'guide') { showOnboard(); return; }
  }

  function build() {
    var b = document.body;
    applyDevice();
    var nav = document.createElement('nav'); nav.id = 'vs-nav'; nav.setAttribute('data-vs-protect', ''); nav.setAttribute('aria-label', 'Navigazione principale');
    var home = document.createElement('main'); home.id = 'vs-home'; home.setAttribute('aria-label', 'Home');
    var all = document.createElement('section'); all.id = 'vs-all'; all.setAttribute('aria-label', 'Tutte le funzioni');
    var les = document.createElement('section'); les.id = 'vs-lesson'; les.setAttribute('aria-label', 'Lezione');
    var fab = document.createElement('button'); fab.id = 'vs-fab'; fab.type = 'button'; fab.innerHTML = tutorIcon();
    var fabMenu = document.createElement('div'); fabMenu.id = 'vs-fab-menu';
    var ob = document.createElement('div'); ob.id = 'vs-onboard';
    b.appendChild(home); b.appendChild(les); b.appendChild(all); b.appendChild(nav);
    b.appendChild(fab); b.appendChild(fabMenu); b.appendChild(ob);
    updateFab();
    fab.addEventListener('click', function (e) { e.stopPropagation(); tutorMenu(); });
    fabMenu.addEventListener('click', function (e) { var t = e.target.closest('[data-fab]'); if (t) fabAction(t.dataset.fab); });
    ob.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ob]'); if (!t) return;
      var a = t.dataset.ob;
      if (a === 'skip') { closeOnboard(); return; }
      if (a === 'next') { obStep = Math.min(obStep + 1, STEPS.length - 1); renderOnboard(); return; }
      if (a === 'scan') { closeOnboard(); go('scan'); return; }
      closeOnboard(); showHome();
    });
    document.addEventListener('click', function (e) {
      var menu = document.getElementById('vs-fab-menu');
      if (menu && menu.classList.contains('open') && !e.target.closest('#vs-fab') && !e.target.closest('#vs-fab-menu')) menu.classList.remove('open');
    });
    setInterval(updateFab, 1500);
    if (!onboardDone()) setTimeout(showOnboard, 700);
    les.addEventListener('click', onLesson);
    b.classList.add('vs-shell');
    nav.addEventListener('click', function (e) {
      if (e.target.closest('#vs-lock')) { if (window.VSLevel) window.VSLevel.ask(); return; }
      var t = e.target.closest('[data-dest]'); if (t) go(t.dataset.dest);
    });
    home.addEventListener('click', onHome);
    all.addEventListener('click', function (e) { var t = e.target.closest('[data-cap]'); if (t) openCapability(t.dataset.cap); });
  }


  /* ---------- avvisi: uno alla volta, mai sopra ai comandi protetti ---------- */
  var TOAST_MS = 2600, queue = [], activeToast = null, pumping = false;
  function visibleRect(e) {
    var r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return (r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden') ? r : null;
  }
  // Sposta il contenitore verso l'alto finché l'avviso non tocca nessun [data-vs-protect] visibile.
  function placeToast(box, t) {
    var lift = 12, i, hit;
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
    setInterval(function () { if (activeToast && activeToast.isConnected) placeToast(box, activeToast); }, 150);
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

  var api = { hideLayers: hideLayers, setCurrent: function (id) { current = id; markNav(); }, openLesson: function (id) {
      var L = window.VSCore.lesson(id);
      if (!L) return false;
      window.VSCore.select(id); sel = id; notice = null;
      hideHome(); hideAll(); renderLesson();
      document.body.classList.add('vs-lesson-on'); current = 'lessons'; markNav();
      return true;
    }, go: go, openCapability: openCapability, level: level, caps: function () { return CAPS; }, refresh: function () { var b = document.body.classList; if (b.contains('vs-home-on')) renderHome(); if (b.contains('vs-lesson-on')) renderLesson(); } };
  window.VSShell = api;

  // v18.3: pulsante "Ferma la voce" sempre disponibile finché qualcosa sta parlando (Adulto, Bambini, Tutor, modali).
  function stopButton() {
    var ss = window.speechSynthesis; if (!ss) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'vs-stopvoice'; b.setAttribute('aria-label', 'Ferma la voce');
    b.innerHTML = ic('x') + '<span>Ferma la voce</span>'; b.hidden = true;
    b.addEventListener('click', function () { try { ss.cancel(); } catch (x) { /* ok */ } b.hidden = true; });
    document.body.appendChild(b);
    setInterval(function () { var on = false; try { on = !!(ss.speaking || ss.pending); } catch (x) { /* ok */ } if (b.hidden === on) b.hidden = !on; }, 300);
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
