/* Profilo scuola: nessun ciclo infinito quando cambiano le classi di <body>.
   Uso: node tests/unit-profilo.js .   (serve playwright) */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }

(async () => {
  const src = fs.readFileSync(path.join(process.argv[2] || '.', 'vs/profile.js'), 'utf8');
  const browser = await chromium.launch(); let fails = 0;
  const ok = (c, msg) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + msg); };
  for (const track of [null, 'media']) {
    console.log(track ? 'Con percorso scelto' : 'Senza percorso');
    const page = await browser.newPage();
    await page.route('http://t/**', r => r.fulfill({ contentType: 'text/html', body: '<body class="sh"><div class="header-actions"></div><div id="home"></div></body>' }));
    await page.goto('http://t/');
    await page.evaluate(t => { localStorage.clear(); if (t) localStorage.setItem('vs_school_profile_v1', JSON.stringify({ track: t })); }, track);
    await page.addScriptTag({ content: src });
    await page.evaluate(() => { document.getElementById('home').innerHTML = VSProfile.homeHtml(); });
    const writes = await page.evaluate(async () => {
      let n = 0; const rem = DOMTokenList.prototype.remove;
      // il limite ferma un eventuale ciclo, che altrimenti bloccherebbe la pagina
      DOMTokenList.prototype.remove = function (...a) { if (this === document.body.classList && ++n > 500) throw new Error('loop'); return rem.apply(this, a); };
      const tick = () => new Promise(r => setTimeout(r, 50));
      for (const c of ['altra', 'kids-on']) { document.body.classList.add(c); await tick(); document.body.classList.remove(c); await tick(); }
      return n;
    });
    ok(writes < 20, 'le classi di body non innescano un ciclo (scritture: ' + writes + ')');
    // la scuola si sceglie e si cambia in qualsiasi momento dal riquadro
    const scegli = async id => { await page.click('#vs-profile-home [data-prof="pick"]'); await page.click('#modal-school-profile [data-track="' + id + '"]'); };
    await scegli('motorie');
    ok(await page.textContent('#vs-profile-home h3') === 'Università Scienze Motorie', 'il riquadro mostra la scuola scelta');
    await scegli('primaria');
    ok(await page.textContent('#vs-profile-home h3') === 'Scuola primaria' && await page.evaluate(() => VSProfile.get().track === 'primaria'), 'la scuola si può cambiare in un secondo momento');
    await page.close();
  }
  await browser.close(); process.exit(fails ? 1 : 0);
})();
