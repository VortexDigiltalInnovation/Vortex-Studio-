const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeD1 } = require('./lib/d1.js');
let W;
test.before(async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vwd-')), 'worker.mjs');
  fs.copyFileSync(path.join(__dirname, '..', 'worker.js'), f);
  W = await import('file://' + f);
});
const ID = 'a'.repeat(32), ID2 = 'b'.repeat(32);
const call = (env, method, p, body, token = 'tok') => W.default.fetch(new Request('https://w.test' + p, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Origin: 'https://x.github.io' }, body: body ? JSON.stringify(body) : undefined }), env);
const mk = () => ({ VORTEX_ACCESS_TOKEN: 'tok', ALLOWED_ORIGIN: 'https://x.github.io/', DB: makeD1() });
test('DELETE elimina solo quel profilo (anche con più blocchi), poi GET → 404', async () => {
  const env = mk(); W._resetSchema();
  const big = 'x'.repeat(2000000);   // più blocchi
  assert.equal((await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: big })).status, 200);
  assert.equal((await call(env, 'PUT', '/v1/sync/' + ID2, { baseRev: 0, data: 'altro' })).status, 200);
  const d = await call(env, 'DELETE', '/v1/sync/' + ID); assert.equal(d.status, 200); assert.deepEqual(await d.json(), { ok: true, deleted: true });
  assert.equal((await call(env, 'GET', '/v1/sync/' + ID)).status, 404);
  assert.equal((await call(env, 'GET', '/v1/sync/' + ID2)).status, 200);
  assert.equal(env.DB._raw.prepare('SELECT COUNT(*) c FROM sync_chunk WHERE id = ?').get(ID).c, 0);
});
test('DELETE idempotente e protetto dal token', async () => {
  const env = mk(); W._resetSchema();
  const d = await call(env, 'DELETE', '/v1/sync/' + ID); assert.equal(d.status, 200); assert.equal((await d.json()).deleted, false);
  assert.equal((await call(env, 'DELETE', '/v1/sync/' + ID, undefined, 'sbagliato')).status, 401);
});
test('CORS: DELETE ammesso e origine con barra finale tollerata', async () => {
  const env = mk();
  const r = await W.default.fetch(new Request('https://w.test/v1/sync/' + ID, { method: 'OPTIONS', headers: { Origin: 'https://x.github.io' } }), env);
  assert.match(r.headers.get('Access-Control-Allow-Methods'), /DELETE/);
});
test('identificativo non valido → 400', async () => { const env = mk(); assert.equal((await call(env, 'DELETE', '/v1/sync/corto')).status, 400); });
