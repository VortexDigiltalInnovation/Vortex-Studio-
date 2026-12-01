const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');
let W;
test.before(async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vwo-')), 'worker.mjs');
  fs.copyFileSync(path.join(__dirname, '..', 'worker.js'), f);
  W = await import('file://' + f);
});
const hit = (allowed, origin) => W.default.fetch(new Request('https://w.test/health', { headers: origin ? { Origin: origin } : {} }), { ALLOWED_ORIGIN: allowed });
test('origine esatta: ammessa', async () => { const r = await hit('https://a.github.io', 'https://a.github.io'); assert.equal(r.status, 200); assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://a.github.io'); });
test('barra finale e maiuscole nel valore: ammessa lo stesso (18.9)', async () => { for (const v of ['https://a.github.io/', 'HTTPS://A.github.io', 'https://a.github.io/app/', ' https://a.github.io ']) assert.equal((await hit(v, 'https://a.github.io')).status, 200, v); });
test('origine diversa: rifiutata (403) e senza CORS', async () => { const r = await hit('https://a.github.io/', 'https://evil.example'); assert.equal(r.status, 403); assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'null'); });
test('più origini separate da virgola', async () => { assert.equal((await hit('https://a.github.io/, https://b.github.io', 'https://b.github.io')).status, 200); });
test('Origin «null» (file://) non passa quando è ristretto', async () => { assert.equal((await hit('https://a.github.io', 'null')).status, 403); });
test('nessun Origin (curl): passa solo /health pubblico', async () => { assert.equal((await hit('https://a.github.io')).status, 200); });
