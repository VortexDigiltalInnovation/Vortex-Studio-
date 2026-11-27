const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeD1 } = require('./lib/d1.js');
let W;
test.before(async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vsw-')), 'worker.mjs');
  fs.copyFileSync(path.join(__dirname, '..', 'worker.js'), f);
  W = await import('file://' + f);
});
const ID = 'a'.repeat(32), ID2 = 'b'.repeat(32);
const call = (env, method, p, body, token = 'tok') => W.default.fetch(new Request('https://w.test' + p, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), env);

test('primo salvataggio, lettura, aggiornamento', async () => {
  const env = { VORTEX_ACCESS_TOKEN: 'tok', DB: makeD1() }; W._resetSchema();
  assert.equal((await call(env, 'GET', '/v1/sync/' + ID)).status, 404);
  let r = await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: 'ciao' });
  assert.equal(r.status, 200); assert.equal((await r.json()).rev, 1);
  r = await call(env, 'GET', '/v1/sync/' + ID); const d = await r.json();
  assert.equal(d.data, 'ciao'); assert.equal(d.rev, 1);
  r = await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 1, data: 'due' });
  assert.equal((await r.json()).rev, 2);
  assert.equal((await (await call(env, 'GET', '/v1/sync/' + ID)).json()).data, 'due');
});
test('conflitto: due dispositivi sulla stessa revisione, vince il primo', async () => {
  const env = { VORTEX_ACCESS_TOKEN: 'tok', DB: makeD1() }; W._resetSchema();
  await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: 'v1' });
  const a = await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 1, data: 'A' });
  const b = await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 1, data: 'B' });
  assert.equal(a.status, 200); assert.equal(b.status, 409); assert.equal((await b.json()).rev, 2);
  assert.equal((await (await call(env, 'GET', '/v1/sync/' + ID)).json()).data, 'A');
  const orphan = env.DB._raw.prepare('SELECT COUNT(*) c FROM sync_chunk WHERE id=? AND rev=2').get(ID).c;
  assert.equal(orphan, 1, 'nessun frammento orfano dopo il conflitto');
});
test('primo salvataggio contemporaneo: uno solo passa', async () => {
  const env = { VORTEX_ACCESS_TOKEN: 'tok', DB: makeD1() }; W._resetSchema();
  const [a, b] = await Promise.all([call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: 'A' }), call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: 'B' })]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
});
test('dati grandi spezzati in frammenti e ricomposti, vecchie revisioni ripulite', async () => {
  const env = { VORTEX_ACCESS_TOKEN: 'tok', DB: makeD1() }; W._resetSchema();
  const big = 'x'.repeat(2000000) + 'FINE';
  await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: big });
  await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 1, data: big + '2' });
  const d = await (await call(env, 'GET', '/v1/sync/' + ID)).json();
  assert.equal(d.data, big + '2');
  assert.equal(env.DB._raw.prepare('SELECT COUNT(*) c FROM sync_chunk WHERE rev=1').get().c, 0);
});
test('documenti separati per id', async () => {
  const env = { VORTEX_ACCESS_TOKEN: 'tok', DB: makeD1() }; W._resetSchema();
  await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: 'mio' });
  assert.equal((await call(env, 'GET', '/v1/sync/' + ID2)).status, 404);
});
test('sicurezza e validazione', async () => {
  const env = { VORTEX_ACCESS_TOKEN: 'tok', DB: makeD1() }; W._resetSchema();
  assert.equal((await call(env, 'GET', '/v1/sync/' + ID, null, 'sbagliato')).status, 401);
  assert.equal((await call(env, 'GET', '/v1/sync/..%2F..')).status, 400);
  assert.equal((await call(env, 'GET', '/v1/sync/ABC')).status, 400);
  assert.equal((await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: -1, data: 'x' })).status, 400);
  assert.equal((await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: 5 })).status, 400);
  assert.equal((await call(env, 'PUT', '/v1/sync/' + ID, { baseRev: 0, data: 'x'.repeat(6000001) })).status, 413);
  const noDb = await call({ VORTEX_ACCESS_TOKEN: 'tok' }, 'GET', '/v1/sync/' + ID); assert.equal(noDb.status, 503);
});
test('la chat AI continua a funzionare come prima (404 su percorsi ignoti)', async () => {
  const env = { VORTEX_ACCESS_TOKEN: 'tok', DB: makeD1() };
  assert.equal((await call(env, 'GET', '/v1/altro')).status, 404);
  assert.equal((await W.default.fetch(new Request('https://w.test/health'), env)).status, 200);
});
