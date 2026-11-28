// Verifica dell'argomento (VSCore.verification) e passo consigliato (VSCore.next) — logica pura, senza browser.
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

function load({ lessons, quiz = {}, hand = [], withHand = true }) {
  const store = new Map([['algormind_handwork_v1', JSON.stringify(hand)], ['vs_core_v1', JSON.stringify({ quiz })], ['algormind_cards_v1', JSON.stringify([{ id: 'c1', lessonId: 'L1', front: 'f', back: 'b', due: Date.now() + 1e9 }])]]);
  const win = { addEventListener() { }, dispatchEvent() { }, AlgorScanner: { getLessons: () => lessons } };
  if (withHand) win.AlgorHand = {};
  const ctx = { window: win, document: { querySelector: () => null }, localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v) }, CustomEvent: function () { }, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'vs', 'core.js'), 'utf8'), ctx);
  return win.VSCore;
}
const L = { id: 'L1', topic: 'Egizi', subject: 'storia', quiz: [{ q: 'x', options: ['a', 'b'], answer: 0 }] };
const hw = (kind, voto) => ({ lessonId: 'L1', kind, voto });

test('senza prove: «none», 3 prove disponibili, nessuna fatta', () => {
  const v = load({ lessons: [L] }).verification('L1');
  assert.equal(v.status, 'none'); assert.equal(v.total, 3); assert.equal(v.done, 0); assert.equal(v.avg, null);
});
test('una prova su tre: «progress»', () => {
  const v = load({ lessons: [L], quiz: { L1: { best: 90 } } }).verification('L1');
  assert.equal(v.status, 'progress'); assert.equal(v.done, 1);
});
test('tutte e tre buone: «verified», media corretta, riepilogo leggibile', () => {
  const v = load({ lessons: [L], quiz: { L1: { best: 80 } }, hand: [hw('summary', 8), hw('map', 7.5)] }).verification('L1');
  assert.equal(v.status, 'verified'); assert.equal(v.avg, 78); assert.equal(v.summary, 'quiz 80%, riassunto 8/10, mappa 7,5/10');
});
test('si usa il voto MIGLIORE degli elaborati a mano', () => {
  const v = load({ lessons: [L], quiz: { L1: { best: 80 } }, hand: [hw('summary', 4), hw('summary', 9), hw('map', 8)] }).verification('L1');
  assert.equal(v.steps.find(s => s.kind === 'summary').score, 90);
});
test('tutte fatte ma una sotto 50: «reinforce» e indica la più debole', () => {
  const v = load({ lessons: [L], quiz: { L1: { best: 95 } }, hand: [hw('summary', 4), hw('map', 9)] }).verification('L1');
  assert.equal(v.status, 'reinforce'); assert.equal(v.weakest, 'summary');
});
test('media sotto 70 anche senza prove sotto 50: «reinforce»', () => {
  const v = load({ lessons: [L], quiz: { L1: { best: 60 } }, hand: [hw('summary', 6), hw('map', 6)] }).verification('L1');
  assert.equal(v.status, 'reinforce'); assert.equal(v.avg, 60);
});
test('lezione senza quiz: la verifica ha 2 prove (riassunto e mappa)', () => {
  const v = load({ lessons: [{ id: 'L1', topic: 'x', subject: 'storia', quiz: [] }], hand: [hw('summary', 8), hw('map', 8)] }).verification('L1');
  assert.equal(v.total, 2); assert.equal(v.status, 'verified');
});
test('senza il modulo «a mano»: solo il quiz', () => {
  const v = load({ lessons: [L], quiz: { L1: { best: 90 } }, withHand: false }).verification('L1');
  assert.equal(v.total, 1); assert.equal(v.status, 'verified');
});
test('lezione inesistente: null', () => { assert.equal(load({ lessons: [L] }).verification('zzz'), null); });

test('next(): un voto basso a mano NON è «lezione ben studiata»', () => {
  const core = load({ lessons: [L], quiz: { L1: { best: 90 } }, hand: [hw('summary', 5), hw('map', 9)] });
  const n = core.next('L1');
  assert.equal(n.act, 'hand-summary'); assert.match(n.label, /Rifai il riassunto/); assert.match(n.hint, /5\/10/);
});
test('next(): mappa debole dopo riassunto buono → rifai la mappa', () => {
  const n = load({ lessons: [L], quiz: { L1: { best: 90 } }, hand: [hw('summary', 9), hw('map', 6.5)] }).next('L1');
  assert.equal(n.act, 'hand-map'); assert.match(n.hint, /6,5\/10/);
});
test('next(): tutto buono → «Argomento verificato» con il riepilogo', () => {
  const n = load({ lessons: [L], quiz: { L1: { best: 90 } }, hand: [hw('summary', 9), hw('map', 8)] }).next('L1');
  assert.equal(n.act, 'none'); assert.equal(n.label, 'Argomento verificato'); assert.match(n.hint, /quiz 90%/);
});
test('next(): senza prove a mano, prima il riassunto poi la mappa (ordine invariato)', () => {
  const a = load({ lessons: [L], quiz: { L1: { best: 90 } } }).next('L1');
  assert.equal(a.act, 'hand-summary');
  const b = load({ lessons: [L], quiz: { L1: { best: 90 } }, hand: [hw('summary', 8)] }).next('L1');
  assert.equal(b.act, 'hand-map');
});
