/* Vortex Study — Profilo scuola al primo avvio
   Filtra laboratori e scorciatoie Home in base al percorso di studi.
   Chiave: localStorage vs_school_profile_v1
*/
(function (root) {
  'use strict';
  var KEY = 'vs_school_profile_v1';
  var SHOW_ALL_KEY = 'vs_labs_show_all_v1';

  var TRACKS = [
    { id: 'primaria', label: 'Scuola primaria', desc: 'Classi 1–5', labs: ['math', 'grammar'], home: ['math', 'grammar', 'scan'] },
    { id: 'media', label: 'Scuola media', desc: 'Secondaria di I grado', labs: ['math', 'grammar'], home: ['math', 'grammar', 'scan'] },
    { id: 'superiori', label: 'Superiori (generico)', desc: 'Licei e istituti non alberghieri', labs: ['math', 'grammar', 'hand'], home: ['math', 'grammar', 'scan'] },
    { id: 'alberghiero', label: 'Istituto alberghiero', desc: 'Enogastronomia, sala, accoglienza', labs: ['math', 'grammar', 'kitchen', 'hand'], home: ['kitchen', 'math', 'scan'], needArt: true },
    { id: 'motorie', label: 'Università Scienze Motorie', desc: 'L-22 · LM-67 · LM-68', labs: ['sport', 'math', 'grammar'], home: ['sport', 'math', 'scan'] },
    { id: 'filosofia', label: 'Università Filosofia', desc: 'L-5 · lezioni pronte', labs: ['grammar'], home: ['filo', 'grammar'] },
    { id: 'misto', label: 'Docente / uso misto', desc: 'Tutti gli strumenti', labs: ['math', 'grammar', 'kitchen', 'sport', 'hand'], home: ['math', 'grammar', 'kitchen', 'sport'] }
  ];

  var ARTS = [
    { id: 'cucina', label: 'Cucina / Enogastronomia' },
    { id: 'sala', label: 'Sala e vendita / Bar' },
    { id: 'accoglienza', label: 'Accoglienza turistica' },
    { id: 'biennio', label: 'Biennio comune' }
  ];

  var LAB_BTNS = {
    math: 'btn-open-mathlab',
    grammar: 'btn-open-grammarlab',
    kitchen: 'btn-open-kitchenlab',
    sport: 'btn-open-sportlab',
    hand: 'btn-open-hand'
  };

  function rd() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function wr(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* */ }
  }
  function showAll() {
    try { return localStorage.getItem(SHOW_ALL_KEY) === '1'; } catch (e) { return false; }
  }
  function setShowAll(v) {
    try { localStorage.setItem(SHOW_ALL_KEY, v ? '1' : '0'); } catch (e) { /* */ }
  }

  function trackInfo(id) {
    for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i];
    return TRACKS[TRACKS.length - 1];
  }

  function allowedLabs(p) {
    if (showAll() || !p || !p.track) return Object.keys(LAB_BTNS);
    var t = trackInfo(p.track);
    var labs = (t.labs || []).slice();
    // articolazione cucina prioritizes kitchen; sala/accoglienza still keep kitchen optional but visible via show all
    if (p.track === 'alberghiero' && p.art === 'cucina' && labs.indexOf('kitchen') < 0) labs.push('kitchen');
    if (p.track === 'motorie' && labs.indexOf('sport') < 0) labs.push('sport');
    return labs;
  }

  function applyFilters() {
    var p = rd();
    var labs = allowedLabs(p);
    var all = showAll();
    Object.keys(LAB_BTNS).forEach(function (k) {
      var el = document.getElementById(LAB_BTNS[k]);
      if (!el) return;
      var ok = all || labs.indexOf(k) >= 0;
      el.style.display = ok ? '' : 'none';
      el.setAttribute('data-profile-lab', k);
    });
    // body class for optional CSS
    // Si tocca la classe solo se cambia davvero: anche un remove() a vuoto conta come modifica per i MutationObserver.
    var want = p && p.track ? 'profile-' + p.track : '';
    TRACKS.forEach(function (t) {
      var c = 'profile-' + t.id, has = document.body.classList.contains(c);
      if (has && c !== want) document.body.classList.remove(c);
      else if (!has && c === want) document.body.classList.add(c);
    });
    renderHomeBlock(p);
    renderProfileChip(p);
  }

  function renderProfileChip(p) {
    var chip = document.getElementById('vs-profile-chip');
    if (!chip) {
      var nav = document.querySelector('.macro-nav') || document.querySelector('.header-actions');
      if (!nav) return;
      chip = document.createElement('button');
      chip.type = 'button';
      chip.id = 'vs-profile-chip';
      chip.className = 'btn';
      chip.style.cssText = 'font-size:12px;font-weight:700;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      chip.title = 'Cambia percorso di studi';
      chip.addEventListener('click', function () { openPicker(true); });
      // put near end of header actions if possible
      var ha = document.querySelector('.header-actions');
      if (ha) ha.appendChild(chip);
      else nav.appendChild(chip);
    }
    if (!p || !p.track) {
      chip.textContent = 'Scegli scuola';
      return;
    }
    chip.textContent = profileLabel(p);
  }

  /* Riquadro nella Home Adulti: scorciatoie del percorso + cambio scuola.
     La Home la disegna shell.js, che chiama VSProfile.homeHtml(); qui si aggiorna il riquadro quando il profilo cambia. */
  var SHORTCUTS = {
    math: ['Matematica', function () { if (root.VSLabLoader) root.VSLabLoader.openMath(); else clickId('btn-open-mathlab'); }],
    grammar: ['Grammatica', function () { if (root.VSLabLoader) root.VSLabLoader.openGrammar(); else clickId('btn-open-grammarlab'); }],
    kitchen: ['Cucina', function () { if (root.VSLabLoader) root.VSLabLoader.openKitchen(); else clickId('btn-open-kitchenlab'); }],
    sport: ['Scienze Motorie', function () { if (root.VSLabLoader) root.VSLabLoader.openSport(); else clickId('btn-open-sportlab'); }],
    filo: ['Lezioni di Filosofia', function () {
      if (!root.VSFilosofia) return;
      root.VSFilosofia.load();
      if (root.VSShell) root.VSShell.openCapability('open-lib');   // chiude la Home, altrimenti la Libreria resta coperta
      else if (root.AlgorLib) root.AlgorLib.open();
    }],
    hand: ['Compito a mano', function () { if (root.VSLabLoader) root.VSLabLoader.openHand({}); else clickId('btn-open-hand'); }]
  };
  function clickId(id) { var b = document.getElementById(id); if (b) b.click(); }

  function profileLabel(p) {
    if (!p || !p.track) return '';
    var label = trackInfo(p.track).label;
    for (var i = 0; i < ARTS.length; i++) if (ARTS[i].id === p.art) label += ' · ' + ARTS[i].label.split('/')[0].trim();
    return label;
  }

  function homeInner(p) {
    if (!p || !p.track) {
      return '<h3>La tua scuola</h3><p>Scegli il percorso per avere gli strumenti adatti a te.</p>' +
        '<div class="vsp-row"><button type="button" class="vsp-btn vsp-main" data-prof="pick">Scegli la scuola</button></div>';
    }
    var labs = allowedLabs(p);
    var keys = showAll() ? labs : (trackInfo(p.track).home || []).filter(function (k) { return labs.indexOf(k) >= 0; });
    // le lezioni non sono un laboratorio: il pulsante resta anche se si filtrano o si mostrano tutti
    if (p.track === 'filosofia') keys = ['filo'].concat(keys.filter(function (k) { return k !== 'filo'; }));
    var html = '<h3>' + profileLabel(p) + '</h3><p>Strumenti per il tuo percorso</p><div class="vsp-row">';
    keys.forEach(function (k) {
      if (SHORTCUTS[k]) html += '<button type="button" class="vsp-btn" data-prof="lab" data-k="' + k + '">' + SHORTCUTS[k][0] + '</button>';
    });
    html += '</div><div class="vsp-row vsp-links">' +
      '<button type="button" class="vsp-link" data-prof="pick">Cambia scuola</button>' +
      '<button type="button" class="vsp-link" data-prof="all">' + (showAll() ? 'Solo i miei laboratori' : 'Mostra tutti i laboratori') + '</button></div>';
    return html;
  }

  function injectHomeCss() {
    if (document.getElementById('vs-profile-css')) return;
    var st = document.createElement('style');
    st.id = 'vs-profile-css';
    st.textContent = [
      '#vs-profile-home h3{margin:0;font-size:13px}',
      '#vs-profile-home .vsp-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}',
      '.va #vs-profile-home .vsp-btn{flex:1 1 30%;border:1px solid var(--va-line);border-radius:10px;background:transparent;font-weight:700;font-size:12px;padding:0 10px}',
      '.va #vs-profile-home .vsp-main{background:var(--va-cy);color:var(--va-on);border-color:var(--va-cy)}',
      '#vs-profile-home .vsp-links{justify-content:space-between}',
      '.va #vs-profile-home .vsp-link{border:0;background:transparent;color:var(--va-cy);font-weight:700;font-size:12px;padding:0 2px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function homeHtml() {
    injectHomeCss();
    return '<section class="va-card" id="vs-profile-home" aria-label="La tua scuola">' + homeInner(rd()) + '</section>';
  }

  function renderHomeBlock(p) {
    var el = document.getElementById('vs-profile-home');
    if (el) el.innerHTML = homeInner(p);
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-prof]') : null;
    if (!b) return;
    var act = b.getAttribute('data-prof');
    if (act === 'pick') openPicker(true);
    else if (act === 'all') { setShowAll(!showAll()); applyFilters(); }
    else if (act === 'lab') { var s = SHORTCUTS[b.getAttribute('data-k')]; if (s) s[1](); }
  });

  function openPicker(force) {
    var existing = document.getElementById('modal-school-profile');
    if (existing) existing.remove();
    var p = rd() || {};
    var step = 'track';
    var chosen = p.track || '';
    var art = p.art || '';
    var m = document.createElement('div');
    m.id = 'modal-school-profile';
    m.className = 'modal-backdrop open';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    function paint() {
      var body = '';
      if (step === 'track') {
        body = '<p class="vsp-sub">Così in Home e nei menu restano gli strumenti utili al tuo caso. Potrai cambiarlo quando vuoi.</p><div class="vsp-grid">';
        TRACKS.forEach(function (t) {
          body += '<button type="button" class="vsp-card' + (chosen === t.id ? ' on' : '') + '" data-track="' + t.id + '"><b>' + t.label + '</b><span>' + t.desc + '</span></button>';
        });
        body += '</div>';
        if (force) body += '<button type="button" class="vsp-skip" data-skip>' + (p.track ? 'Annulla' : 'Non ora') + '</button>';
      } else {
        body = '<p class="vsp-sub">Articolazione (alberghiero)</p><div class="vsp-grid">';
        ARTS.forEach(function (a) {
          body += '<button type="button" class="vsp-card' + (art === a.id ? ' on' : '') + '" data-art="' + a.id + '"><b>' + a.label + '</b></button>';
        });
        body += '</div><button type="button" class="vsp-skip" data-back>Indietro</button>';
      }
      m.innerHTML = '<div class="modal-card vsp-card-wrap" style="max-width:420px;width:94vw;padding:0;overflow:hidden">' +
        '<div style="padding:18px 18px 8px;background:linear-gradient(135deg,#1e3a8a,#312e81);color:#fff">' +
        '<h2 style="margin:0;font-size:20px">Il tuo percorso di studi</h2></div>' +
        '<div style="padding:14px 16px 18px;background:#fff;color:#0f172a">' + body + '</div></div>';
      m.querySelectorAll('[data-track]').forEach(function (btn) {
        btn.onclick = function () {
          chosen = btn.getAttribute('data-track');
          var t = trackInfo(chosen);
          if (t.needArt) { step = 'art'; paint(); return; }
          saveAndClose({ track: chosen, art: '', ts: Date.now() });
        };
      });
      m.querySelectorAll('[data-art]').forEach(function (btn) {
        btn.onclick = function () {
          art = btn.getAttribute('data-art');
          saveAndClose({ track: chosen, art: art, ts: Date.now() });
        };
      });
      var sk = m.querySelector('[data-skip]');
      if (sk) sk.onclick = function () { m.remove(); };
      var bk = m.querySelector('[data-back]');
      if (bk) bk.onclick = function () { step = 'track'; paint(); };
    }
    function saveAndClose(profile) {
      wr(profile);
      setShowAll(false);
      m.remove();
      applyFilters();
      try {
        if (root.VSApp && root.VSApp.toast) root.VSApp.toast('Profilo impostato: ' + trackInfo(profile.track).label);
      } catch (e) { /* */ }
    }
    if (!document.getElementById('vsp-css')) {
      var st = document.createElement('style');
      st.id = 'vsp-css';
      st.textContent = '.vsp-grid{display:flex;flex-direction:column;gap:8px}.vsp-card{text-align:left;border:1.5px solid #e2e8f0;border-radius:14px;padding:12px 14px;background:#f8fafc;cursor:pointer}.vsp-card b{display:block;color:#0f172a;margin-bottom:2px}.vsp-card span{font-size:13px;color:#64748b}.vsp-card.on{border-color:#2563eb;background:#eff6ff}.vsp-sub{margin:0 0 12px;font-size:14px;color:#475569;line-height:1.4}.vsp-skip{margin-top:12px;border:0;background:transparent;color:#64748b;font-weight:600;cursor:pointer;padding:8px}';
      document.head.appendChild(st);
    }
    document.body.appendChild(m);
    paint();
  }

  function maybeFirstRun() {
    // non interrompere intro bambini / webdriver
    if (navigator.webdriver && !/[?&]profile=1\b/.test(location.search)) return;
    if (document.body.classList.contains('kids-on')) return;
    var p = rd();
    if (p && p.track) { applyFilters(); return; }
    // aspetta che intro chiuda (sessionStorage vs_intro_v1)
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var introSeen = false;
      try { introSeen = !!sessionStorage.getItem('vs_intro_v1'); } catch (e) { introSeen = true; }
      var introOpen = !!document.querySelector('.vsi-bg, .vsi-in');
      if ((!introOpen && introSeen) || tries > 40) {
        clearInterval(timer);
        if (document.body.classList.contains('kids-on')) { applyFilters(); return; }
        if (!rd() || !rd().track) openPicker(true);
        else applyFilters();
      }
    }, 400);
  }

  function init() {
    applyFilters();
    maybeFirstRun();
    // re-apply when kids mode toggles (solo quando cambia kids-on, non per ogni classe di body)
    try {
      var wasKids = document.body.classList.contains('kids-on');
      new MutationObserver(function () {
        var kids = document.body.classList.contains('kids-on');
        if (kids === wasKids) return;
        wasKids = kids;
        if (!kids) applyFilters();   // la barra in Bambini è nascosta dal CSS (body.kids-on)
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    } catch (e) { /* */ }
  }

  root.VSProfile = {
    get: rd,
    set: function (p) { wr(p); applyFilters(); },
    openPicker: openPicker,
    homeHtml: homeHtml,
    label: function () { return profileLabel(rd()); },
    apply: applyFilters,
    tracks: TRACKS
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
