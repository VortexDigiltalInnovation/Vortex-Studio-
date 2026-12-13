/* Vortex Study 42.9ao — SCANSIONE MAGICA: la luce pulisce la pagina, le figure si sollevano e volano nella lezione. */
(function () {
  'use strict';
  var css = '.vw{position:fixed;inset:0;z-index:100000;background:#0d1326;color:#fff;display:flex;flex-direction:column;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px calc(12px + env(safe-area-inset-bottom,0px))}' +
    '.vw h2{margin:0;font-size:18px;text-align:center;color:#fff}.vw-mid{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}' +
    '.vw-page{position:relative;border-radius:12px;box-shadow:0 0 40px rgba(94,234,212,.25)}.vw-page>img{position:absolute;inset:0;width:100%;height:100%;border-radius:12px;object-fit:cover}' +
    '.vw-line{position:absolute;left:-8px;right:-8px;height:3px;top:0;background:#5eead4;box-shadow:0 0 18px 6px rgba(94,234,212,.7);opacity:0}' +
    '.vw-box{position:absolute;min-width:44px;min-height:44px;padding:0;border:3px solid #5eead4;border-radius:10px;background:rgba(94,234,212,.12);box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer;color:#0d1326;font-size:20px}' +
    '.vw-box::after{content:"✓";position:absolute;top:4px;right:4px;width:26px;height:26px;border-radius:50%;background:#5eead4;line-height:26px}' +
    '.vw-box[aria-pressed=false]{border-color:#8b93ab;background:rgba(13,19,38,.6);box-shadow:none}.vw-box[aria-pressed=false]::after{content:"";background:#8b93ab}' +
    '.vw-bar{display:flex;gap:8px;min-height:48px}.vw-bar button{flex:1;min-height:48px;border-radius:14px;border:0;font:600 16px system-ui;background:#26304f;color:#fff}.vw-bar .go{background:#5eead4;color:#0d1326}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function calm() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function load(u) { return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = u; }); }
  function crop(img, r) {
    var k = Math.min(1, 1200 / (r.w * img.width)), c = document.createElement('canvas'); c.width = Math.max(1, r.w * img.width * k); c.height = Math.max(1, r.h * img.height * k);
    c.getContext('2d').drawImage(img, r.x * img.width, r.y * img.height, r.w * img.width, r.h * img.height, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85);
  }
  // show(prima, dopo, {peek}) → Promise<{figs:[], manual:bool}>
  function show(before, after, opts) {
    opts = opts || {};
    return load(after).then(function (img) {
      return new Promise(function (done) {
        var m = document.createElement('div'); m.className = 'vw'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Scansione della pagina');
        m.innerHTML = '<h2 aria-live="polite">Pulisco la pagina…</h2><div class="vw-mid"><div class="vw-page"><img alt=""><img alt="Pagina pulita"><i class="vw-line"></i></div></div><div class="vw-bar"></div>';
        document.body.appendChild(m);
        var mid = m.querySelector('.vw-mid'), page = m.querySelector('.vw-page'), ims = page.querySelectorAll('img'), line = m.querySelector('.vw-line'), title = m.querySelector('h2'), bar = m.querySelector('.vw-bar');
        var k = Math.min(mid.clientWidth / img.width, mid.clientHeight / img.height); page.style.width = img.width * k + 'px'; page.style.height = img.height * k + 'px';
        ims[0].src = before; ims[1].src = after;
        var anims = [], ready = false, closed = false;
        function close(res) { if (closed) return; closed = true; m.remove(); done(res); }
        if (!calm() && ims[1].animate) {
          var o = { duration: 1100, easing: 'ease-in-out', fill: 'both' };
          anims = [ims[1].animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], o), line.animate([{ top: '0%', opacity: 1 }, { top: '100%', opacity: 1, offset: .95 }, { top: '100%', opacity: 0 }], o)];
        }
        function reveal() {
          if (ready || closed) return; ready = true; anims.forEach(function (a) { a.finish(); });
          if (opts.peek) { title.textContent = 'Pagina pronta'; setTimeout(function () { close({ figs: [] }); }, 500); return; }
          var rects = []; try { rects = (window.VSPageFigs.rects ? VSPageFigs.rects(after, img) : VSPageFigs.detect(img)) || []; } catch(e){window.VSLog&&VSLog.warn('wow',e)}
          title.textContent = rects.length ? 'Tocca per scartare una figura' : 'Nessuna figura trovata';
          rects.forEach(function (r, i) {
            var b = document.createElement('button'); b.type = 'button'; b.className = 'vw-box'; b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', 'Figura ' + (i + 1));
            b.style.cssText = 'left:' + r.x * 100 + '%;top:' + r.y * 100 + '%;width:' + r.w * 100 + '%;height:' + r.h * 100 + '%'; b.r = r; page.appendChild(b);
            if (!calm() && b.animate) b.animate([{ transform: 'scale(.9)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1 }, { transform: 'scale(1)' }], { duration: 400, delay: i * 120, fill: 'backwards' });
            b.onclick = function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); count(); };
          });
          bar.innerHTML = '<button type="button">Ritaglio io</button><button type="button" class="go"></button>';
          var manual = bar.firstChild, go = bar.lastChild;
          function picked() { return Array.prototype.slice.call(page.querySelectorAll('.vw-box[aria-pressed=true]')); }
          function count() { var n = picked().length; go.textContent = n ? 'Aggiungi ' + n + (n > 1 ? ' figure' : ' figura') : 'Continua'; }
          count(); go.focus();
          manual.onclick = function () { close({ figs: [], manual: true }); };
          go.onclick = function () {
            var sel = picked(), figs = sel.map(function (b) { return crop(img, b.r); });
            go.disabled = manual.disabled = true;
            if (calm() || !sel.length || !sel[0].animate) return close({ figs: figs });
            sel.forEach(function (b) { b.style.background = 'url(' + crop(img, b.r) + ') center/cover'; b.animate([{ transform: 'none' }, { transform: 'translateY(' + innerHeight + 'px) scale(.3)', opacity: .2 }], { duration: 550, easing: 'cubic-bezier(.5,-0.3,.8,.6)', fill: 'forwards' }); });
            setTimeout(function () { close({ figs: figs }); }, 560);
          };
        }
        page.addEventListener('click', function () { if (!ready) reveal(); });
        if (anims.length) anims[0].onfinish = reveal; else reveal();
        setTimeout(reveal, 1400); // rete di sicurezza
      });
    });
  }
  window.VSWow = { show: show };
})();
