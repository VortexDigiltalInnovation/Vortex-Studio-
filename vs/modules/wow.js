/* Vortex Study 1.0.13 — SCANSIONE MAGICA (wow)
   La luce pulisce la pagina, le figure si sollevano e volano nella lezione.
   In modalità Bambini il buddy può commentare a voce alla fine. */
(function () {
  'use strict';

  var css = [
    '.vw{position:fixed;inset:0;z-index:100000;color:#fff;display:flex;flex-direction:column;gap:10px;',
    'padding:calc(12px + env(safe-area-inset-top,0px)) 16px calc(14px + env(safe-area-inset-bottom,0px));',
    'background:radial-gradient(ellipse 120% 80% at 50% -10%,#1e1b4b 0%,#0d1326 55%,#070a14 100%);overflow:hidden}',
    '.vw::before{content:"";position:absolute;inset:0;pointer-events:none;background:',
    'radial-gradient(circle at 20% 30%,rgba(94,234,212,.12),transparent 40%),',
    'radial-gradient(circle at 80% 70%,rgba(167,139,250,.10),transparent 45%);opacity:.9}',
    '.vw h2{position:relative;margin:0;font:700 18px/1.3 system-ui,sans-serif;text-align:center;color:#f8fafc;',
    'text-shadow:0 0 24px rgba(94,234,212,.35);letter-spacing:-.01em}',
    '.vw-mid{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}',
    '.vw-page{position:relative;border-radius:16px;box-shadow:0 0 0 1px rgba(94,234,212,.25),0 0 60px rgba(94,234,212,.18),0 24px 48px rgba(0,0,0,.5);',
    'overflow:hidden;transform-origin:center center}',
    '.vw-page>img{position:absolute;inset:0;width:100%;height:100%;border-radius:16px;object-fit:cover}',
    '.vw-line{position:absolute;left:-12px;right:-12px;height:4px;top:0;border-radius:99px;',
    'background:linear-gradient(90deg,transparent,#5eead4 20%,#a78bfa 50%,#5eead4 80%,transparent);',
    'box-shadow:0 0 22px 8px rgba(94,234,212,.55);opacity:0;pointer-events:none}',
    '.vw-spark{position:absolute;width:6px;height:6px;border-radius:50%;background:#5eead4;pointer-events:none;',
    'box-shadow:0 0 10px 2px rgba(94,234,212,.8);opacity:0}',
    '.vw-box{position:absolute;min-width:44px;min-height:44px;padding:0;border:3px solid #5eead4;border-radius:12px;',
    'background:rgba(94,234,212,.14);box-shadow:0 8px 28px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.15);',
    'cursor:pointer;color:#0d1326;font-size:20px;transition:border-color .15s,background .15s,box-shadow .15s}',
    '.vw-box::after{content:"✓";position:absolute;top:5px;right:5px;width:26px;height:26px;border-radius:50%;',
    'background:#5eead4;color:#0d1326;font:800 14px/26px system-ui;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
    '.vw-box[aria-pressed=false]{border-color:#64748b;background:rgba(13,19,38,.55);box-shadow:none}',
    '.vw-box[aria-pressed=false]::after{content:"";background:#64748b}',
    '.vw-bar{position:relative;display:flex;gap:10px;min-height:52px}',
    '.vw-bar button{flex:1;min-height:52px;border-radius:16px;border:0;font:700 16px system-ui;cursor:pointer;',
    'background:#1e293b;color:#e2e8f0;transition:transform .12s,filter .12s}',
    '.vw-bar button:active{transform:scale(.97)}',
    '.vw-bar .go{background:linear-gradient(135deg,#2dd4bf,#5eead4);color:#0f172a;box-shadow:0 6px 20px rgba(45,212,191,.35)}',
    '.vw-bar .go:disabled{opacity:.6;cursor:default}',
    '.vw-buddy{position:absolute;left:12px;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:64px;height:64px;',
    'border-radius:20px;background:rgba(30,27,75,.85);border:2px solid rgba(167,139,250,.4);',
    'display:grid;place-items:center;font-size:28px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.4);',
    'opacity:0;transform:translateY(12px);transition:opacity .35s,transform .35s}',
    '.vw-buddy.show{opacity:1;transform:none}',
    '.vw-buddy img{width:100%;height:100%;object-fit:cover}',
    '.vw-toast{position:absolute;left:50%;bottom:calc(78px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);',
    'max-width:min(320px,calc(100vw - 32px));padding:10px 16px;border-radius:16px;',
    'background:rgba(15,23,42,.92);border:1px solid rgba(94,234,212,.3);font:600 14px/1.35 system-ui;',
    'text-align:center;opacity:0;pointer-events:none;transition:opacity .3s}',
    '.vw-toast.show{opacity:1}'
  ].join('');

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  function calm() {
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function load(u) {
    return new Promise(function (res, rej) {
      var i = new Image();
      i.onload = function () { res(i); };
      i.onerror = rej;
      i.src = u;
    });
  }

  function crop(img, r) {
    var k = Math.min(1, 1200 / (r.w * img.width));
    var c = document.createElement('canvas');
    c.width = Math.max(1, r.w * img.width * k);
    c.height = Math.max(1, r.h * img.height * k);
    c.getContext('2d').drawImage(
      img,
      r.x * img.width, r.y * img.height, r.w * img.width, r.h * img.height,
      0, 0, c.width, c.height
    );
    return c.toDataURL('image/jpeg', 0.85);
  }

  function isKids() {
    return !!(document.body && document.body.classList.contains('kids-on'));
  }

  function buddyEl() {
    var face = '🦉';
    try {
      if (window.AlgorKids && typeof window.AlgorKids.buddyFace === 'function') {
        face = window.AlgorKids.buddyFace() || face;
      }
    } catch (e) { window.VSLog && VSLog.warn('wow', e); }
    var el = document.createElement('div');
    el.className = 'vw-buddy';
    el.setAttribute('aria-hidden', 'true');
    if (typeof face === 'string' && face.indexOf('<img') === 0) {
      el.innerHTML = face;
    } else {
      el.textContent = face;
    }
    return el;
  }

  function speakKids(text) {
    try {
      if (window.AlgorKids && typeof window.AlgorKids.say === 'function') {
        window.AlgorKids.say(text);
        return;
      }
    } catch (e) { window.VSLog && VSLog.warn('wow', e); }
    if (!('speechSynthesis' in window) || !text) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'it-IT';
      u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) { window.VSLog && VSLog.warn('wow', e); }
  }

  function sparkBurst(page, n) {
    if (calm()) return;
    n = n || 12;
    var rect = page.getBoundingClientRect();
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i');
      s.className = 'vw-spark';
      var x = 20 + Math.random() * 60;
      var y = 15 + Math.random() * 70;
      s.style.left = x + '%';
      s.style.top = y + '%';
      page.appendChild(s);
      if (s.animate) {
        s.animate(
          [
            { opacity: 0, transform: 'scale(.4) translate(0,0)' },
            { opacity: 1, transform: 'scale(1.2) translate(' + (Math.random() * 40 - 20) + 'px,' + (Math.random() * -30) + 'px)', offset: 0.35 },
            { opacity: 0, transform: 'scale(.2) translate(' + (Math.random() * 60 - 30) + 'px,' + (Math.random() * -50) + 'px)' }
          ],
          { duration: 700 + Math.random() * 400, delay: Math.random() * 200, easing: 'ease-out', fill: 'forwards' }
        );
      }
      setTimeout(function (el) { el.remove(); }, 1200, s);
    }
  }

  // show(prima, dopo, {peek, onReady}) → Promise<{figs:[], manual:bool}>
  function show(before, after, opts) {
    opts = opts || {};
    return load(after).then(function (img) {
      return new Promise(function (done) {
        var m = document.createElement('div');
        m.className = 'vw';
        m.setAttribute('role', 'dialog');
        m.setAttribute('aria-modal', 'true');
        m.setAttribute('aria-label', 'Scansione della pagina');
        m.innerHTML =
          '<h2 aria-live="polite">Pulisco la pagina…</h2>' +
          '<div class="vw-mid"><div class="vw-page"><img alt=""><img alt="Pagina pulita"><i class="vw-line"></i></div></div>' +
          '<div class="vw-bar"></div>';
        document.body.appendChild(m);

        var mid = m.querySelector('.vw-mid');
        var page = m.querySelector('.vw-page');
        var ims = page.querySelectorAll('img');
        var line = m.querySelector('.vw-line');
        var title = m.querySelector('h2');
        var bar = m.querySelector('.vw-bar');
        var k = Math.min(mid.clientWidth / img.width, mid.clientHeight / img.height, 1);
        page.style.width = Math.round(img.width * k) + 'px';
        page.style.height = Math.round(img.height * k) + 'px';
        ims[0].src = before;
        ims[1].src = after;

        var kids = isKids();
        var buddy = null;
        if (kids) {
          buddy = buddyEl();
          m.appendChild(buddy);
          setTimeout(function () { buddy.classList.add('show'); }, 200);
        }

        var toast = document.createElement('div');
        toast.className = 'vw-toast';
        toast.setAttribute('aria-live', 'polite');
        m.appendChild(toast);

        var anims = [];
        var ready = false;
        var closed = false;
        m._vsBack = function () { close({ figs: [] }); };   // tasto Indietro di Android

        function close(res) {
          if (closed) return;
          closed = true;
          // Piccolo feedback vocale in modalità Bambini
          if (kids && !opts.peek) {
            var n = (res && res.figs && res.figs.length) || 0;
            var msg = n > 1
              ? 'Perfetto! Ho trovato ' + n + ' figure. Le metto nella lezione.'
              : n === 1
                ? 'Perfetto! Ho trovato una figura. La metto nella lezione.'
                : res && res.manual
                  ? 'Ok, ritagliamo insieme.'
                  : 'Pagina pronta. Ora la trasformo in lezione.';
            setTimeout(function () { speakKids(msg); }, 180);
          }
          m.style.transition = 'opacity .25s';
          m.style.opacity = '0';
          setTimeout(function () {
            m.remove();
            done(res);
          }, 260);
        }

        if (!calm() && ims[1].animate) {
          var o = { duration: 1200, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' };
          anims = [
            ims[1].animate(
              [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }],
              o
            ),
            line.animate(
              [
                { top: '0%', opacity: 1 },
                { top: '100%', opacity: 1, offset: 0.92 },
                { top: '100%', opacity: 0 }
              ],
              o
            )
          ];
          // leggera pulsazione della pagina
          page.animate(
            [
              { boxShadow: '0 0 0 1px rgba(94,234,212,.2),0 0 40px rgba(94,234,212,.1)' },
              { boxShadow: '0 0 0 1px rgba(94,234,212,.45),0 0 70px rgba(94,234,212,.28)', offset: 0.5 },
              { boxShadow: '0 0 0 1px rgba(94,234,212,.25),0 0 60px rgba(94,234,212,.18)' }
            ],
            { duration: 1200, easing: 'ease-in-out' }
          );
        }

        function reveal() {
          if (ready || closed) return;
          ready = true;
          anims.forEach(function (a) { try { a.finish(); } catch (e) {} });
          sparkBurst(page, 14);

          if (opts.peek) {
            title.textContent = 'Pagina pronta';
            setTimeout(function () { close({ figs: [] }); }, 520);
            return;
          }

          var rects = [];
          try {
            rects = (window.VSPageFigs && window.VSPageFigs.rects
              ? VSPageFigs.rects(after, img)
              : (window.VSPageFigs && VSPageFigs.detect ? VSPageFigs.detect(img) : [])) || [];
          } catch (e) {
            window.VSLog && VSLog.warn('wow', e);
          }

          if (rects.length) {
            title.textContent = 'Tocca per tenere o scartare le figure';
            toast.textContent = rects.length + (rects.length > 1 ? ' figure trovate' : ' figura trovata');
            toast.classList.add('show');
            setTimeout(function () { toast.classList.remove('show'); }, 2200);
          } else {
            title.textContent = 'Nessuna figura trovata';
          }

          rects.forEach(function (r, i) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'vw-box';
            b.setAttribute('aria-pressed', 'true');
            b.setAttribute('aria-label', 'Figura ' + (i + 1));
            b.style.cssText =
              'left:' + (r.x * 100) + '%;top:' + (r.y * 100) + '%;' +
              'width:' + (r.w * 100) + '%;height:' + (r.h * 100) + '%';
            b.r = r;
            page.appendChild(b);
            if (!calm() && b.animate) {
              b.animate(
                [
                  { transform: 'scale(.85)', opacity: 0 },
                  { transform: 'scale(1.06)', opacity: 1, offset: 0.7 },
                  { transform: 'scale(1)', opacity: 1 }
                ],
                { duration: 420, delay: 80 + i * 110, fill: 'backwards', easing: 'cubic-bezier(.34,1.4,.64,1)' }
              );
            }
            b.onclick = function () {
              var on = b.getAttribute('aria-pressed') === 'true';
              b.setAttribute('aria-pressed', on ? 'false' : 'true');
              count();
            };
          });

          bar.innerHTML =
            '<button type="button">Ritaglio io</button>' +
            '<button type="button" class="go"></button>';
          var manual = bar.firstChild;
          var go = bar.lastChild;

          function picked() {
            return Array.prototype.slice.call(page.querySelectorAll('.vw-box[aria-pressed=true]'));
          }
          function count() {
            var n = picked().length;
            go.textContent = n
              ? ('Aggiungi ' + n + (n > 1 ? ' figure' : ' figura'))
              : 'Continua senza figure';
          }
          count();
          try { go.focus(); } catch (e) {}

          manual.onclick = function () {
            close({ figs: [], manual: true });
          };

          go.onclick = function () {
            var sel = picked();
            var figs = sel.map(function (b) { return crop(img, b.r); });
            go.disabled = manual.disabled = true;
            title.textContent = figs.length ? 'Le figure volano nella lezione…' : 'Preparo la lezione…';

            if (calm() || !sel.length || !sel[0].animate) {
              return close({ figs: figs });
            }

            // Le figure volano verso il basso (verso la lezione)
            sel.forEach(function (b, i) {
              try {
                b.style.background = 'url(' + crop(img, b.r) + ') center/cover';
                b.style.borderColor = 'transparent';
                b.animate(
                  [
                    { transform: 'none', opacity: 1 },
                    {
                      transform: 'translateY(' + (window.innerHeight * 0.55) + 'px) scale(.25)',
                      opacity: 0.15
                    }
                  ],
                  {
                    duration: 580,
                    delay: i * 70,
                    easing: 'cubic-bezier(.5,-0.25,.7,.6)',
                    fill: 'forwards'
                  }
                );
              } catch (e) {}
            });
            sparkBurst(page, 8);
            setTimeout(function () { close({ figs: figs }); }, 620 + sel.length * 40);
          };
        }

        page.addEventListener('click', function () {
          if (!ready) reveal();
        });
        if (anims.length) {
          anims[0].onfinish = reveal;
        } else {
          reveal();
        }
        setTimeout(reveal, 1500); // rete di sicurezza
      });
    });
  }

  window.VSWow = { show: show };
})();
