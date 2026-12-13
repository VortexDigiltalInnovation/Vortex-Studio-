/* Vortex Study 41.3 — icone a linea al posto delle emoji nelle finestre degli adulti.
   Regole prudenti: sostituisce solo emoji NOTE, solo nel testo DIRETTO (figlio immediato) di pulsanti, titoli, etichette, schede e righe
   marcate con data-ico; non tocca l'area Bambini, i campi di testo né ciò che è marcato data-user / data-keep-emoji.
   I testi scritti dall'utente (titoli delle lezioni, materie, appunti) non sono mai in questi punti o restano intatti. */
(function () {
  'use strict';
  var P = function (d) { return d; };
  var ICONS = {
    book: P('<path d="M12 7c-1.7-1.3-4-1.8-7.5-1.6V18c3.5-.2 5.8.3 7.5 1.6 1.7-1.3 4-1.8 7.500-1.600V5.400C16 5.200 13.700 5.700 12 7zM12 7v12.600"/>'),
    camera: P('<path d="M4 8.500A1.500 1.500 0 015.500 7H8l1.200-2h5.600L16 7h2.500A1.500 1.500 0 0120 8.500v9a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 17.500z"/><circle cx="12" cy="13" r="3.500"/>'),
    search: P('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.200-4.200"/>'),
    pen: P('<path d="M4.500 19.500l1-4L16 5a2.100 2.100 0 013 3L8.500 18.500z"/><path d="M14.500 6.500l3 3"/>'),
    folder: P('<path d="M4 7.500A1.500 1.500 0 015.500 6h4l2 2h7A1.500 1.500 0 0120 9.500v8a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 17.500z"/>'),
    trash: P('<path d="M5 7h14M9.500 7V5h5v2M7 7l.8 12h8.400L17 7M10 11v5M14 11v5"/>'),
    refresh: P('<path d="M19 12a7 7 0 01-12 4.900M5 12a7 7 0 0112-4.900"/><path d="M17.500 4v3.500H14M6.500 20v-3.500H10"/>'),
    link: P('<path d="M10 14a3.500 3.500 0 005 0l3-3a3.500 3.500 0 00-5-5l-1 1M14 10a3.500 3.500 0 00-5 0l-3 3a3.500 3.500 0 005 5l1-1"/>'),
    pin: P('<path d="M9 4h6l-1 5 3 3v1.500H7V12l3-3zM12 13.500V20"/>'),
    mic: P('<rect x="9" y="4" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0012 0M12 17v3"/>'),
    speaker: P('<path d="M5 9.500h3L12 6v12l-4-3.500H5z"/><path d="M15.500 9a4 4 0 010 6M18 6.500a7.500 7.500 0 010 11"/>'),
    flame: P('<path d="M12 4c.5 3-3.500 4.500-3.500 9a3.500 3.500 0 007 0c0-1.500-.7-2.500-1.500-3.500 0 1-.7 1.500-1.500 1.500C13 8.500 12.500 6 12 4z"/>'),
    trophy: P('<path d="M8 5h8v5a4 4 0 01-8 0zM8 7H5.500a2 2 0 002.600 3.500M16 7h2.500a2 2 0 01-2.600 3.500M12 14v3.500M9 20h6"/>'),
    timer: P('<circle cx="12" cy="13" r="7"/><path d="M12 9.500V13l2.500 1.500M10 4h4"/>'),
    target: P('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>'),
    bulb: P('<path d="M9.500 16.500h5M10 19.500h4M8 10a4 4 0 118 0c0 1.800-1.200 2.800-2 3.800-.4.500-.5 1.200-.5 2.200h-3c0-1-.1-1.700-.5-2.200-.8-1-2-2-2-3.800z"/>'),
    spark: P('<path d="M11 4l1.900 5.100L18 11l-5.100 1.900L11 18l-1.900-5.100L4 11l5.100-1.900zM18 15.500l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7z"/>'),
    star: P('<path d="M12 4.500l2.300 4.700 5.200.7-3.800 3.600.9 5.100L12 16.100l-4.600 2.500.9-5.100-3.800-3.600 5.200-.7z"/>'),
    check: P('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
    x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
    warn: P('<path d="M12 4.500l8.500 14.500h-17z"/><path d="M12 10v4M12 16.800h.01"/>'),
    map: P('<circle cx="12" cy="12" r="2.800"/><circle cx="5.500" cy="6.500" r="1.800"/><circle cx="18.500" cy="6.500" r="1.800"/><circle cx="12" cy="19" r="1.800"/><path d="M10 10.300L6.800 7.800M14 10.300l3.200-2.500M12 14.800v2.400"/>'),
    chip: P('<rect x="6.500" y="6.500" width="11" height="11" rx="2.500"/><path d="M9.500 3.500v3M14.500 3.500v3M9.500 17.500v3M14.500 17.500v3M3.500 9.500h3M3.500 14.500h3M17.500 9.500h3M17.500 14.500h3"/>'),
    eye: P('<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.500"/>'),
    eyeoff: P('<path d="M4 4l16 16M9.500 6.300A8.500 8.500 0 0112 6c5.500 0 9 6 9 6a15 15 0 01-3 3.600M6.600 8.100A15 15 0 003 12s3.500 6 9 6a8.500 8.500 0 003.200-.6"/>'),
    hand: P('<path d="M8 12V6.500a1.300 1.300 0 012.600 0V11M10.600 10.500V5a1.300 1.300 0 012.600 0v5.500M13.200 10.500V6a1.300 1.300 0 012.600 0v6M15.800 9.500a1.300 1.300 0 012.600 0V14a6 6 0 01-6 6h-.8a5.500 5.500 0 01-4.400-2.200L5 14.500a1.300 1.300 0 012-1.500L8 14.500"/>'),
    lock: P('<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8.500 11V8.500a3.500 3.500 0 017 0V11"/>'),
    image: P('<rect x="4" y="5" width="16" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.500"/><path d="M5 17l4.500-4.500 3 3 2-2L19 17"/>'),
    pulse: P('<path d="M3.500 12h4l2-5 4 10 2-5h5"/>')
  };
  var MAP = {
    '📚': 'book', '📖': 'book', '📘': 'book', '📸': 'camera', '📷': 'camera', '🔎': 'search', '🔍': 'search',
    '✏️': 'pen', '✏': 'pen', '✍️': 'pen', '✍': 'pen', '📝': 'pen', '📁': 'folder', '🗑️': 'trash', '🗑': 'trash',
    '🔄': 'refresh', '🔗': 'link', '📌': 'pin', '🎤': 'mic', '🔊': 'speaker', '🔥': 'flame', '🏆': 'trophy', '🍅': 'timer',
    '🎯': 'target', '💡': 'bulb', '✨': 'spark', '🎉': 'spark', '⭐': 'star', '★': 'star', '✅': 'check', '✔': 'check', '✓': 'check',
    '❌': 'x', '✕': 'x', '✖': 'x', '⚠️': 'warn', '⚠': 'warn', '🗺️': 'map', '🗺': 'map', '🧭': 'map', '🤖': 'chip',
    '👁': 'eye', '👁️': 'eye', '🙈': 'eyeoff', '✋': 'hand', '🔐': 'lock', '🖼️': 'image', '🖼': 'image', '🩺': 'pulse'
  };
  var LABEL = { x: 'Chiudi', trash: 'Elimina', pen: 'Modifica', mic: 'Detta', speaker: 'Ascolta', refresh: 'Aggiorna', search: 'Cerca' };
  var keys = Object.keys(MAP).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
  var SRC = '(' + keys.join('|') + ')\\uFE0F?';
  var RX = new RegExp(SRC, 'g'), RXT = new RegExp(SRC);   // RX ha lo stato (lastIndex): per i controlli si usa RXT
  var HOST = 'button,a,summary,label,legend,h1,h2,h3,h4,th,[role="tab"],[role="button"],[data-ico],.btn,.vs-btn,.vs-chip,.chip,.tab,.macro-item';
  var SKIP = '#kids-app,[data-keep-emoji],[data-user],[contenteditable],input,textarea,select,option,script,style,svg,code,pre';

  function svg(name, iconOnly) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.setAttribute('class', 'vs-ic vs-ic--i' + (iconOnly ? ' vs-ic--solo' : '') + (name === 'star' ? ' vs-ic--fill' : ''));
    s.innerHTML = ICONS[name]; return s;
  }
  function fixNode(t) {
    var txt = t.nodeValue; if (!txt || !RXT.test(txt)) return;
    var el = t.parentElement; if (!el || el.closest(SKIP) || !el.closest(HOST)) return;
    var host = el.closest(HOST); if (host.closest(SKIP)) return;
    if (el !== host) return;   // solo il testo DIRETTO del pulsante/titolo: dentro <b>, <span>, <div> può esserci testo dell'utente (titoli di lezioni, unità…)
    var frag = document.createDocumentFragment(), last = 0, m, used = [];
    var onlyIcons = txt.replace(RX, '').trim() === '';
    var solo = onlyIcons && host === el && !host.textContent.replace(RX, '').trim();
    RX.lastIndex = 0;
    while ((m = RX.exec(txt))) {
      var name = MAP[m[1]] || MAP[m[1].replace(/️/g, '')]; if (!name) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
      frag.appendChild(svg(name, solo)); used.push(name); last = m.index + m[0].length;
    }
    RX.lastIndex = 0;
    if (!used.length) return;
    var rest = txt.slice(last).replace(/^\s+/, ''); if (rest) frag.appendChild(document.createTextNode(rest));
    if (t.parentNode) t.parentNode.replaceChild(frag, t);
    if (onlyIcons && !host.getAttribute('aria-label') && !host.title && !(host.textContent || '').trim() && LABEL[used[0]]) host.setAttribute('aria-label', LABEL[used[0]]);
  }
  function scan(root) {
    if (!root || root.nodeType === 8) return;
    if (root.nodeType === 3) { fixNode(root); return; }
    if (root.nodeType !== 1 || root.matches && root.matches(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fixNode);
  }
  var queue = [], pending = false;
  function flush() { pending = false; var q = queue; queue = []; q.forEach(scan); }
  function schedule(n) { queue.push(n); if (!pending) { pending = true; (window.requestAnimationFrame || setTimeout)(flush); } }
  function start() {
    scan(document.body);
    try {
      new MutationObserver(function (list) {
        list.forEach(function (r) {
          if (r.type === 'characterData') schedule(r.target);
          else r.addedNodes.forEach(function (n) { schedule(n); });
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch(e){window.VSLog&&VSLog.warn('icons',e)}
  }
  window.VSIcons = { scan: scan, map: MAP, icons: ICONS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
