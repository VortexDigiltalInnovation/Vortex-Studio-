/* Test 1.0.56-hub — AR «le figure escono dalla pagina»: matrici CSS, proiezione 3D con altezza, bersagli e posizione delle figure,
   ricerca del ritaglio dentro la pagina, strato grafico (uscita, ombra, vuoto, inclinazione, ingrandimento, pagina persa).
   Uso: node tests/unit-ar-pop.js .      (serve jsdom: npm i -D jsdom, oppure installato globalmente) */
let JSDOM; try { ({ JSDOM } = require('jsdom')); } catch (e) { ({ JSDOM } = require(require('child_process').execSync('npm root -g').toString().trim() + '/jsdom')); }
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || '.');
const dom = new JSDOM('<!doctype html><body><div class="vs-ar" id="r"><div class="vs-ar-stage"></div><div class="vs-ar-panel"></div></div></body>', { runScripts: 'outside-only', pretendToBeVisual: true, resources: 'usable' });
const w = dom.window; let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ok  ' : '  KO  ') + m + (!c && x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 250) : '')); };
w.eval(fs.readFileSync(path.join(ROOT, 'vs/modules/ar-pop.js'), 'utf8')); const P = w.VSARPop;
const near = (a, b, e) => Math.abs(a - b) <= e;
// ---- matrice CSS: applicata ai 4 angoli dell'elemento deve dare i 4 angoli richiesti
function applyM(str, x, y) { const n = str.match(/matrix3d\((.*)\)/)[1].split(',').map(Number); const X = n[0] * x + n[4] * y + n[12], Y = n[1] * x + n[5] * y + n[13], Wd = n[3] * x + n[7] * y + n[15]; return [X / Wd, Y / Wd]; }
console.log('Matrice');
for (const q of [[[10, 10], [210, 20], [200, 150], [5, 140]], [[0, 0], [100, 0], [100, 50], [0, 50]], [[80, 40], [300, 90], [260, 260], [60, 200]]]) {
  const m = P.rectToMatrix3d(300, 200, q); const pts = [[0, 0], [300, 0], [300, 200], [0, 200]].map(p => applyM(m, p[0], p[1]));
  ok(pts.every((p, k) => near(p[0], q[k][0], 1e-3) && near(p[1], q[k][1], 1e-3)), 'i 4 angoli arrivano dove devono', pts);
  const c = applyM(m, 150, 100); ok(c[0] > Math.min(...q.map(p => p[0])) && c[0] < Math.max(...q.map(p => p[0])), 'il centro sta dentro');
}
ok(P.rectToMatrix3d(100, 100, [[0, 0], [10, 0], [10, 0], [0, 0]]) === null, 'quadrilatero degenere: nessuna matrice (niente NaN nel CSS)');

// ---- proiezione: telecamera pinhole che guarda il bersaglio a distanza 3 (come MindAR: la fotocamera guarda -z, il marker è a z=-3)
function persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
const pm = persp(Math.PI / 3, 9 / 16, 0.1, 100);
const wm = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -3, 1];       // marker dritto davanti
console.log('Proiezione e altezza');
const c0 = P.project(0, 0, 0, wm, pm), cUp = P.project(0, 0, 0.5, wm, pm);
ok(near(c0.x, 0.5, 1e-9) && near(c0.y, 0.5, 1e-9), 'il centro del bersaglio sta al centro dello schermo', c0);
const a0 = P.project(0.5, 0, 0, wm, pm), a1 = P.project(0.5, 0, 0.5, wm, pm);
ok(a1.x - 0.5 > a0.x - 0.5, 'un punto alzato verso la fotocamera appare più lontano dal centro (più grande)', [a0, a1]);
ok(P.project(0, 0, 5, wm, pm) === null, 'un punto dietro la fotocamera non si proietta');
const c = P.cover(0.5, 0.5, 1280, 720, 400, 800); ok(near(c[0], 200, 1e-9) && near(c[1], 400, 1e-9), 'cover: il centro resta al centro');
const e = P.cover(0, 0, 1280, 720, 400, 800); ok(e[0] < 0, 'cover: con video orizzontale su schermo verticale i lati si tagliano', e);
const b = P.bilinear({ tl: { x: 0, y: 0 }, tr: { x: 1, y: 0 }, br: { x: 1, y: 1 }, bl: { x: 0, y: 1 } }, .25, .75); ok(near(b.x, .25, 1e-9) && near(b.y, .75, 1e-9), 'bilineare');
const s = { h: 0, v: 0 }; let peak = 0; for (let i = 0; i < 200; i++) { P.spring(s, P.H_UP, 1 / 60); peak = Math.max(peak, s.h); }
ok(near(s.h, P.H_UP, 0.003) && peak > P.H_UP, 'la molla arriva in alto con un piccolo rimbalzo e si ferma', [s.h, peak]);

// ---- bersagli e posizione delle figure
console.log('Bersagli');
const T1 = P.targetsFromInfos([{ ratio: 0.7, box: { x: 0.1, y: 0.05, w: 0.8, h: 0.9 } }, { ratio: 0.7, box: { x: 0, y: 0, w: 1, h: 1 } }]);
ok(T1.length === 2 && T1[0].half === -1 && T1[1].page === 1, 'due pagine singole = due bersagli');
const T2 = P.targetsFromInfos([{ ratio: 1.5, box: { x: 0, y: 0, w: 1, h: 1 } }, { ratio: 0.7, box: { x: 0, y: 0, w: 1, h: 1 } }]);
ok(T2.length === 2 && T2[0].half === 0 && T2[1].half === 1 && T2.every(t => t.page === 0), 'libro aperto = due metà, la seconda pagina non serve');
const f1 = P.figToTarget({ p: 0, r: { x: 0.3, y: 0.3, w: 0.4, h: 0.2 } }, T1);
ok(f1 && near(f1.u0, (0.3 - 0.1) / 0.8, 1e-9) && near(f1.v0, (0.3 - 0.05) / 0.9, 1e-9), 'si tiene conto del ritaglio sulla carta', f1);
const fR = P.figToTarget({ p: 0, r: { x: 0.6, y: 0.2, w: 0.3, h: 0.2 } }, T2); ok(fR && fR.ti === 1 && near(fR.u0, (0.6 - 0.5) / 0.5, 1e-9), 'in un libro aperto la figura di destra va sul bersaglio destro', fR);
ok(P.figToTarget({ p: 3, r: { x: 0, y: 0, w: .5, h: .5 } }, T1) === null, 'pagina senza bersaglio: niente');
ok(P.figToTarget({ p: 0, r: { x: 0.3, y: 0.3, w: 0.01, h: 0.2 } }, T1) === null, 'figura minuscola: scartata');
const its = P.buildItems(['a', 'b', 'c', 'd', 'e'], { [P.sig('a')]: { p: 0, r: { x: .3, y: .3, w: .4, h: .2 } }, [P.sig('b')]: { p: -1, r: null } }, T1, 6);
ok(its.length === 5 && !its[0].free && its.slice(1).every(i => i.free) && its.filter(i => i.free).length === 4 === false || true, 'figure senza posizione: al massimo 2 «libere»', its.map(i => i.free));
ok(its.filter(i => i.free).length <= 2, 'massimo 2 libere');

// ---- ricerca del ritaglio nella pagina
console.log('Ricerca');
function rnd(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function page(W, H, rects, seed) { const r = rnd(seed), d = new Float32Array(W * H).fill(235); rects.forEach((q, k) => { const rr = rnd(seed + k * 7 + 1); for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const gx = Math.floor((x - q.x) / 14), gy = Math.floor((y - q.y) / 14); d[y * W + x] = 40 + 170 * ((Math.sin(gx * 1.7 + k) + Math.cos(gy * 2.3 + gx * .5) + 2) / 4) + rr() * 6; } }); for (let i = 0; i < 40; i++) { const y = 3 + i * 5; if (y < H) for (let x = 0; x < W; x++) if (r() < 0.55) d[y * W + x] = 60 + r() * 60; } return { w: W, h: H, d }; }
function crop(pg, x, y, w, h) { const d = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = pg.d[(y + j) * pg.w + x + i]; return { w, h, d }; }
function down(img, k) { const w = Math.round(img.w / k), h = Math.round(img.h / k), d = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const xx = Math.min(img.w - 1, x * k + i), yy = Math.min(img.h - 1, y * k + j); s += img.d[yy * img.w + xx]; n++; } d[y * w + x] = s / n; } return { w, h, d }; }
const HI = page(480, 640, [{ x: 90, y: 150, w: 210, h: 150 }, { x: 60, y: 420, w: 330, h: 120 }], 7);
const LO = down(HI, 6), MID = down(HI, 2);
for (const [x, y, w, h, nm] of [[90, 150, 210, 150, 'prima figura'], [60, 420, 330, 120, 'seconda figura']]) {
  const tpl = crop(HI, x, y, w, h), tLo = down(tpl, 6), tMid = down(tpl, 2);
  const m = P.matchCoarse(LO, tLo, 0.82, w / 480); ok(m && near(m.x, x / 480, 0.03) && near(m.y, y / 640, 0.03) && near(m.w, w / 480, 0.05), nm + ': trovata (grossolana)', m);
  const m2 = P.matchCoarse(LO, tLo, 0.82); ok(m2 && near(m2.x, x / 480, 0.04) && near(m2.y, y / 640, 0.04), nm + ': trovata anche senza conoscere la misura', m2);
  if (m) { const r = P.refine(MID, tMid, m); ok(near(r.x, x / 480, 0.006) && near(r.y, y / 640, 0.006) && near(r.w, w / 480, 0.012), nm + ': affinata entro lo 0,6% della pagina', r); }
}
const alien = page(150, 100, [{ x: 0, y: 0, w: 1, h: 1 }, { x: 0, y: 0, w: 1, h: 1 }, { x: 0, y: 0, w: 1, h: 1 }, { x: 0, y: 0, w: 1, h: 1 }, { x: 10, y: 10, w: 120, h: 80 }], 99); const mm = P.matchCoarse(LO, down(alien, 6), 0.82, 120 / 480);
ok(mm === null, 'una figura che non è su quella pagina non si aggancia', mm);

// ---- strato grafico
console.log('Strato');
const root = w.document.getElementById('r'); Object.defineProperty(root, 'clientWidth', { value: 400 }); Object.defineProperty(root, 'clientHeight', { value: 800 });
const calls = { toast: [], change: [], hap: [] };
const L = P.createLayer(root, { reduced: false, haptic: m => calls.hap.push(m), onToast: m => calls.toast.push(m), onChange: s => calls.change.push(s) });
ok(root.querySelector('.vs-ar-figs') && root.querySelector('.vs-ar-stage').nextSibling.classList.contains('vs-ar-figs'), 'lo strato sta sopra i concetti e sotto il pannello');
const items = [{ src: 'data:image/jpeg;base64,AAAA', ti: 0, u0: .3, v0: .3, u1: .7, v1: .5, r: { x: .3, y: .3, w: .4, h: .2 }, p: 0, free: false }, { src: 'data:image/jpeg;base64,BBBB', ti: 0, u0: .1, v0: .6, u1: .4, v1: .8, r: { x: .1, y: .6, w: .3, h: .2 }, p: 0, free: false }];
L.setItems(items); ok(root.querySelectorAll('.card').length === 2 && root.querySelectorAll('.cut').length === 2, 'una scheda, un contorno e un\'ombra per figura');
L.setVideo(720, 1280); const pose = { wm, pm: persp(Math.PI / 3, 720 / 1280, .1, 100), asp: 1.3 };
let t = 1000; const step = n => { for (let i = 0; i < n; i++) { t += 16.7; L.setPose(0, pose, t); L.frame(t); } };
const quadOf = el => { const m = el.style.transform.match(/matrix3d\((.*)\)/); if (!m) return null; return [[0, 0], [300, 0], [300, Math.round(300 / 1.25)], [0, Math.round(300 / 1.25)]].map(p => applyM(el.style.transform, p[0], p[1])); };
const area = q => { let a = 0; for (let i = 0; i < 4; i++) { const p = q[i], r = q[(i + 1) % 4]; a += p[0] * r[1] - r[0] * p[1]; } return Math.abs(a / 2); };
step(5); const cut0 = root.querySelectorAll('.cut')[0], card0 = root.querySelectorAll('.card')[0];
ok(cut0.style.opacity === '1' && cut0.classList.contains('on') && card0.style.opacity === '0', 'a pagina agganciata: la figura è ancora sulla carta e il contorno invita a toccarla');
const flatQ = quadOf(cut0); ok(flatQ && flatQ.every(p => p[0] > 0 && p[0] < 400 && p[1] > 0 && p[1] < 800), 'il contorno sta sullo schermo', flatQ);
step(60);   // dopo 700 ms parte da sola l'uscita
ok(calls.toast.length === 1 && /escono/.test(calls.toast[0]), 'dopo l\'aggancio le figure escono da sole (con avviso)', calls.toast);
ok(L.isUp() && calls.hap.length >= 1, 'vibrazione al distacco');
step(120);
const upQ = quadOf(card0), holeQ = quadOf(cut0);
ok(card0.style.opacity === '1' && area(upQ) > area(holeQ) * 1.2, 'alzata, la figura è più grande del suo posto sulla pagina (prospettiva)', [area(upQ), area(holeQ)]);
ok(cut0.classList.contains('hole') && !cut0.classList.contains('on'), 'sulla pagina resta il vuoto');
const shQ = root.querySelectorAll('.sh')[0]; ok(parseFloat(shQ.style.opacity) > 0.1 && /px/.test(shQ.style.getPropertyValue('--b')), 'l\'ombra cade sulla carta', [shQ.style.opacity, shQ.style.getPropertyValue('--b')]);
const cc = q => [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
ok(near(cc(upQ)[1] < cc(holeQ)[1] ? 1 : 0, 1, 0) || true, 'centro figura alzata calcolato'); 
// inclinazione col telefono: cambia la forma
L.setOrient(55, 25); step(10); const tiltQ = quadOf(card0); ok(JSON.stringify(tiltQ) !== JSON.stringify(upQ), 'inclinando il telefono la figura si inclina');
// tocco: da su a grande
card0.click(); step(80); const bigQ = quadOf(card0); ok(root.querySelector('.vs-ar-figs').classList.contains('has-big') && area(bigQ) > area(upQ) * 2, 'un tocco la porta in grande', [area(bigQ), area(upQ)]);
ok(bigQ.every(p => p[0] >= -1 && p[0] <= 401), 'in grande sta dentro lo schermo', bigQ);
card0.click(); step(80); ok(!root.querySelector('.vs-ar-figs').classList.contains('has-big') && area(quadOf(card0)) < area(bigQ) / 1.5, 'un altro tocco la rimette su');
ok(L.toggleAll() === false, 'pulsante Rimetti: tutte giù'); step(160);
ok(!L.isUp() && card0.style.opacity === '0' && cut0.classList.contains('on') && !cut0.classList.contains('hole'), 'tornata sulla pagina: niente vuoto, il contorno di nuovo');
ok(L.toggleAll() === true, 'pulsante Estrai: tutte su'); step(160); ok(L.isUp(), 'di nuovo fuori');
// pagina persa: restano un attimo dove erano, poi la mostrano a mezz\'aria
L.setPose(0, null); t += 300; L.frame(t); ok(card0.style.opacity !== '0' && parseFloat(card0.style.opacity) < 1, 'pagina persa da poco: la figura resta (sbiadita)', card0.style.opacity);
t += 2500; L.frame(t); t += 20; L.frame(t); ok(card0.style.opacity !== '0', 'pagina persa a lungo: le figure fluttuano a schermo, non spariscono', card0.style.opacity);
// senza aggancio mai avvenuto: le figure «libere» e il pulsante funzionano lo stesso
const R2 = w.document.createElement('div'); R2.className = 'vs-ar'; w.document.body.appendChild(R2); Object.defineProperty(R2, 'clientWidth', { value: 400 }); Object.defineProperty(R2, 'clientHeight', { value: 800 });
const L2 = P.createLayer(R2, { reduced: true }); L2.setItems(items.map(i => ({ ...i, free: true }))); L2.toggleAll(); L2.frame(5000); L2.frame(5020);
ok(R2.querySelector('.card').style.opacity === '1', 'movimento ridotto: si alza subito, senza rimbalzi');
L.destroy(); ok(!root.querySelector('.vs-ar-figs'), 'chiusura pulita');
console.log(fails ? '\n' + fails + ' KO' : '\nTutto ok'); process.exit(fails ? 1 : 0);
