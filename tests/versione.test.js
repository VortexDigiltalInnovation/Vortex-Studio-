// Le stringhe di versione devono coincidere ovunque: se no l'app mostra «La grafica non è aggiornata» (successo con 41.43).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('versioni coerenti', () => {
  const sw = r('sw.js').match(/vortex-study-v([\d.]+)-/)[1];
  const found = {
    'vs/modules/legacy-shell.js': r('vs/modules/legacy-shell.js').match(/VS_VERSION='([\d.]+)'/)[1],
    'vs/shell.js': r('vs/shell.js').match(/version = '([\d.]+)'/)[1],
    'vs/core.js': r('vs/core.js').match(/version: '([\d.]+)'/)[1],
    'vs/sync.js': r('vs/sync.js').match(/version: '([\d.]+)'/)[1]
  };
  Object.entries(found).forEach(([f, v]) => assert.strictEqual(v, sw, f + ' ha ' + v + ', sw.js ha ' + sw));
});
