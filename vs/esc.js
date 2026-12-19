/* Vortex Study — escape HTML condiviso (1.0.47): una sola funzione al posto delle 16 copie sparse nei moduli.
   Va caricato PRIMA di tutti gli altri script (subito dopo log.js). Null/undefined diventano testo vuoto. */
(function () {
  'use strict';
  window.VSEsc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
})();
