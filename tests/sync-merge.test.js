const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../vs/sync.js');
const J = JSON.stringify;
const m = (key, l, b, r, tl = 0, tr = 0) => { const x = S._mergeKey(key, l == null ? null : J(l), b === undefined ? undefined : (b == null ? null : J(b)), r == null ? null : J(r), tl, tr); return x.value == null ? null : JSON.parse(x.value); };
const LES = 'algormind_lessons_v1', CARDS = 'algormind_cards_v1', KIDS = 'algormind_kids_v1';

test('lezione nuova su un dispositivo arriva sull\'altro, senza perdere le proprie', () => {
  const base = [{ id: 'a' }];
  const out = m(LES, [{ id: 'a' }, { id: 'b' }], base, [{ id: 'a' }, { id: 'c' }]);
  assert.deepEqual(out.map(x => x.id).sort(), ['a', 'b', 'c']);
});
test('cancellazione su un dispositivo si propaga (non risorge)', () => {
  const base = [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(m(LES, [{ id: 'a' }], base, base).map(x => x.id), ['a']);       // cancellata in locale
  assert.deepEqual(m(LES, base, base, [{ id: 'b' }]).map(x => x.id), ['b']);       // cancellata sul remoto
});
test('cancellata da un lato ma modificata dall\'altro: resta la modificata', () => {
  const base = [{ id: 'a', t: 1 }];
  assert.deepEqual(m(LES, [], base, [{ id: 'a', t: 2 }]), [{ id: 'a', t: 2 }]);
  assert.deepEqual(m(LES, [{ id: 'a', t: 2 }], base, []), [{ id: 'a', t: 2 }]);
});
test('flashcard: stessa carta ripassata su entrambi, vince quella con più ripassi', () => {
  const base = [{ id: 'c1', reps: 1, box: 1 }];
  const out = m(CARDS, [{ id: 'c1', reps: 2, box: 2 }], base, [{ id: 'c1', reps: 3, box: 3 }]);
  assert.equal(out[0].reps, 3);
});
test('flashcard: carta cambiata solo su un lato prende quel lato', () => {
  const base = [{ id: 'c1', reps: 1 }];
  assert.equal(m(CARDS, [{ id: 'c1', reps: 1 }], base, [{ id: 'c1', reps: 5 }])[0].reps, 5);
  assert.equal(m(CARDS, [{ id: 'c1', reps: 4 }], base, [{ id: 'c1', reps: 1 }])[0].reps, 4);
});
test('primo collegamento: dispositivo nuovo e vuoto riceve tutto', () => {
  assert.deepEqual(m(LES, null, undefined, [{ id: 'a' }]), [{ id: 'a' }]);
  assert.deepEqual(m(KIDS, null, undefined, { stars: 40 }), { stars: 40 });
});
test('primo collegamento: dati locali non vanno persi se il remoto è vuoto', () => {
  assert.deepEqual(m(LES, [{ id: 'a' }], undefined, null), [{ id: 'a' }]);
});
test('primo collegamento: unione di due dispositivi con lezioni diverse', () => {
  assert.deepEqual(m(LES, [{ id: 'a' }], undefined, [{ id: 'b' }]).map(x => x.id).sort(), ['a', 'b']);
});
test('oggetti: proprietà diverse modificate su dispositivi diversi si sommano', () => {
  const base = { stars: 10, name: 'Leo', avatar: 'x' };
  const out = m(KIDS, { stars: 25, name: 'Leo', avatar: 'x' }, base, { stars: 10, name: 'Leo', avatar: 'drago' }, 100, 90);
  assert.deepEqual(out, { stars: 25, name: 'Leo', avatar: 'drago' });
});
test('oggetti: stessa proprietà cambiata su entrambi, vince la più recente', () => {
  const base = { stars: 10 };
  assert.equal(m(KIDS, { stars: 20 }, base, { stars: 30 }, 100, 200).stars, 30);
  assert.equal(m(KIDS, { stars: 20 }, base, { stars: 30 }, 300, 200).stars, 20);
});
test('niente cambia: nessun effetto', () => {
  assert.deepEqual(m(LES, [{ id: 'a' }], [{ id: 'a' }], [{ id: 'a' }]), [{ id: 'a' }]);
});
test('JSON locale corrotto non manda in errore', () => {
  const x = S._mergeKey(LES, '{rotto', J([]), J([{ id: 'z' }]), 1, 2);
  assert.ok(x.value != null);
});

test('cifratura: andata e ritorno, anche con accenti e dati grandi', async () => {
  const code = S._newCode();
  const big = J({ t: 'àèìòù ✓ 日本語 '.repeat(200000) });
  const enc = await S._encrypt(big, code);
  assert.equal(await S._decrypt(enc, code), big);
  assert.ok(enc.length < big.length, 'compresso');
});
test('cifratura: codice sbagliato non decifra e il testo non è in chiaro', async () => {
  const enc = await S._encrypt('segreto lezione', 'ABCDE-FGHJK-LMNPQ-RSTUV');
  assert.ok(!Buffer.from(enc, 'base64').toString('latin1').includes('segreto'));
  await assert.rejects(() => S._decrypt(enc, 'ZZZZZ-ZZZZZ-ZZZZZ-ZZZZZ'));
});
test('codice: 20 caratteri, formato a gruppi, diverso a ogni generazione; id stabile e di 32 hex', async () => {
  const a = S._newCode(), b = S._newCode();
  assert.match(a, /^[2-9A-HJ-NP-Z]{5}(-[2-9A-HJ-NP-Z]{5}){3}$/); assert.notEqual(a, b);
  const id = await S._deriveId(a); assert.match(id, /^[a-f0-9]{32}$/);
  assert.equal(await S._deriveId(a.toLowerCase().replace(/-/g, ' ')), id, 'maiuscole e trattini non contano');
});
test('collegamento: rifiuta testi non validi e indirizzi non https', () => {
  assert.throws(() => S._parseLink('ciao'));
  const bad = 'VS1.' + Buffer.from(J({ u: 'http://x.it', t: 't', c: S._newCode() })).toString('base64url');
  assert.throws(() => S._parseLink(bad));
  const good = 'VS1.' + Buffer.from(J({ u: 'https://w.example/', t: 'tok', c: 'ABCDE-FGHJK-LMNPQ-RSTUV' })).toString('base64url');
  assert.equal(S._parseLink('copia: ' + good + ' fine').url, 'https://w.example');
});
test('non si sincronizzano segreti né livello', () => {
  for (const k of ['algormind_gemini_key', 'algormind_ai_engine_v1', 'vs_level_v1', 'am_img_v4', 'vs_sync_v1']) assert.ok(!S._KEYS.includes(k), k);
});
