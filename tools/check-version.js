/* Controllo versione — esegui prima di caricare i file:  node tools/check-version.js
   Fallisce se qualche file contiene un numero di versione scritto a mano diverso da quello di vs/version.js
   (è così che nella 42.9af è rimasto un «42.9ae» che faceva comparire il falso avviso «grafica non aggiornata»). */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const cur = /VS_VERSION\s*=\s*'([^']+)'/.exec(fs.readFileSync(path.join(root, 'vs/version.js'), 'utf8'))[1];
const SKIP = new Set(['vs/sync.js']);   // numero di versione proprio del modulo di sincronizzazione, non dell'app
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/^(vendor|fonts|chars|icons|tools|node_modules)$/.test(f.name)) walk(p); } else if (/\.(js|html)$/.test(f.name)) files.push(p); } })(root);
let bad = 0;
for (const f of files) { const rel = path.relative(root, f).replace(/\\/g, '/'); if (SKIP.has(rel)) continue;
  fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => { for (const m of l.matchAll(/['"](42\.\d+[a-z]*)['"]/g)) if (m[1] !== cur) { bad++; console.log('✗ ' + rel + ':' + (i + 1) + '  ' + m[1] + '  (versione corrente: ' + cur + ')'); } }); }
console.log(bad ? '\n' + bad + ' problema/i' : '✓ versione unica: ' + cur); process.exit(bad ? 1 : 0);
