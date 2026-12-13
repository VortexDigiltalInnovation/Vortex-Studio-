/* Test 1.0.9 — sincronizzazione: unione a 3 vie e cifratura (senza browser).
   Uso: node tests/unit-sync.js [cartella] */
const path = require('path');
const ROOT = path.resolve(process.argv[2] || '.');
const S = require(path.join(ROOT, 'vs/sync.js'));
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (!c && x !== undefined ? '   → ' + x : '')); };
const J = JSON.stringify, ids = a => a.map(x => x.id + (x.t ? ':' + x.t : '')).join(',');
const M = S._merge3Array;
(async () => {
  console.log('Unione di liste (lezioni, carte) per id');
  ok(ids(M([{ id: 'a' }, { id: 'n1' }], [{ id: 'a' }], [{ id: 'a' }, { id: 'n2' }])) === 'a,n1,n2', 'una lezione aggiunta qui e una aggiunta sull\'altro dispositivo restano entrambe');
  ok(ids(M([{ id: 'a' }], [{ id: 'a' }, { id: 'b' }], [{ id: 'a' }])) === 'a', 'cancellata sull\'altro dispositivo e non toccata qui: sparisce');
  ok(ids(M([{ id: 'a' }, { id: 'b', t: 'mia modifica' }], [{ id: 'a' }, { id: 'b' }], [{ id: 'a' }])) === 'a,b:mia modifica', 'cancellata là ma modificata qui: resta (non si perde il lavoro)');
  ok(ids(M([{ id: 'a' }], [{ id: 'a' }, { id: 'b' }], [{ id: 'a' }, { id: 'b', t: 'modifica altrui' }])) === 'a,b:modifica altrui', 'cancellata qui ma modificata là: resta quella modificata');
  ok(ids(M([{ id: 'a', t: 'x', updatedAt: 100 }], [{ id: 'a', t: 'o' }], [{ id: 'a', t: 'y', updatedAt: 200 }])) === 'a:y', 'stessa lezione cambiata su entrambi: vince la più recente (updatedAt)');
  ok(ids(M([{ id: 'a', t: 'x', updatedAt: 300 }], [{ id: 'a', t: 'o' }], [{ id: 'a', t: 'y', updatedAt: 200 }])) === 'a:x', 'e se è più recente la mia, vince la mia');
  ok(ids(M([{ id: 'a', t: 'x' }], [{ id: 'a', t: 'o' }], [{ id: 'a', t: 'y' }])) === 'a:x', 'a parità di data vince il locale');
  ok(ids(M([{ id: 'a' }, { id: 'b' }], undefined, [{ id: 'b' }, { id: 'c' }])) === 'a,b,c', 'primo collegamento (nessuna base): unione di tutto, senza doppioni');
  ok(ids(M([], [{ id: 'a' }], [])) === '' && ids(M([{ id: 'a' }], [{ id: 'a' }], [{ id: 'a' }])) === 'a', 'liste vuote e identiche non inventano nulla');
  const flash = M([{ id: 'c1', reps: 3 }], [{ id: 'c1', reps: 1 }], [{ id: 'c1', reps: 5 }]); ok(flash[0].reps === 5, 'una flashcard studiata di più su un altro dispositivo non regredisce (reps)');

  console.log('Unione di una chiave intera (stringhe JSON)');
  const K = S._mergeKey, v = x => J(x);
  ok(K('algormind_lessons_v1', v([{ id: 'a' }]), v([{ id: 'a' }]), v([{ id: 'a' }, { id: 'b' }]), 1, 2).value === v([{ id: 'a' }, { id: 'b' }]), 'se qui non è cambiato nulla si prende il remoto');
  ok(K('algormind_lessons_v1', v([{ id: 'a' }, { id: 'z' }]), v([{ id: 'a' }]), v([{ id: 'a' }]), 5, 2).value === v([{ id: 'a' }, { id: 'z' }]), 'se sul remoto non è cambiato nulla si tiene il locale');
  ok(K('algormind_lessons_v1', null, undefined, v([{ id: 'r' }]), 0, 3).value === v([{ id: 'r' }]), 'primo collegamento con il locale vuoto: arriva tutto dal remoto');
  ok(K('vs_core_v1', v({ a: 1 }), undefined, v({ a: 2 }), 9, 3).value === v({ a: 2 }), 'primo collegamento, oggetto: vale il remoto');
  const props = JSON.parse(K('vs_core_v1', v({ a: 1, b: 2, loc: 'x' }), v({ a: 1, b: 1 }), v({ a: 7, b: 1, rem: 'y' }), 5, 4).value);
  ok(props.a === 7 && props.b === 2 && props.loc === 'x' && props.rem === 'y', 'oggetti: ogni proprietà si unisce per conto suo', J(props));
  const sc = K('vs_core_v1', v({ a: 'mio' }), v({ a: 'o' }), v({ a: 'altrui' }), 10, 20).value; ok(JSON.parse(sc).a === 'altrui', 'stessa proprietà cambiata su entrambi: vince il più recente nel tempo', sc);
  ok(K('vs_core_v1', 'non json', v({ a: 1 }), 'neanche questo', 1, 2).value === 'neanche questo', 'valori non leggibili: non si rompe, vince il più recente');
  ok(K('am_img_on', '1', '1', '0', 1, 2).value === '0', 'valori semplici: segue il cambiamento dell\'altro dispositivo');

  console.log('Cifratura (AES-GCM, chiave dal codice personale)');
  const code = S._newCode(), text = J({ v: 1, keys: { algormind_lessons_v1: { v: J([{ id: 'x', topic: 'Gli antichi Romani — città, è già così ✓' }]), t: 5 } } });
  const enc = await S._encrypt(text, code);
  ok(typeof enc === 'string' && !enc.includes('Romani') && !Buffer.from(enc, 'base64').toString('latin1').includes('Romani'), 'sul server il testo non è leggibile');
  ok((await S._decrypt(enc, code)) === text, 'con il codice giusto si rilegge identico (accenti e simboli compresi)');
  ok(enc !== await S._encrypt(text, code), 'ogni invio è diverso (IV casuale)');
  let bad = false; try { await S._decrypt(enc, S._newCode()); } catch (e) { bad = true; } ok(bad, 'con un codice sbagliato non si decifra');
  const flipped = Buffer.from(enc, 'base64'); flipped[flipped.length - 3] ^= 1; let tamp = false; try { await S._decrypt(flipped.toString('base64'), code); } catch (e) { tamp = true; } ok(tamp, 'se i dati vengono alterati si accorge (autenticazione)');
  const big = J({ pad: Array.from({ length: 200000 }, (_, i) => 'riga di prova numero ' + i).join('\n') }); const encBig = await S._encrypt(big, code);
  ok((await S._decrypt(encBig, code)) === big && encBig.length < big.length, 'un archivio grande (~5 MB) si comprime e si rilegge intatto', encBig.length + ' / ' + big.length);
  const c1 = S._newCode(), id1 = await S._deriveId(c1), idFmt = await S._deriveId(c1.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim());
  ok(id1 === idFmt && /^[0-9a-f]{32}$/.test(id1), 'l\'identificativo non dipende da maiuscole, trattini o spazi del codice');
  ok(id1 !== await S._deriveId(S._newCode()), 'codici diversi → identificativi diversi');
  const codes = new Set(Array.from({ length: 200 }, () => S._newCode())); ok(codes.size === 200 && [...codes].every(x => x.replace(/[^A-Z0-9]/gi, '').length === 20), 'i codici sono 200 su 200 diversi e di 20 caratteri');

  console.log('Link di collegamento');
  const mk = o => 'VS1.' + Buffer.from(J(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const goodCode = S._newCode();
  ok(S._parseLink(mk({ u: 'https://sync.example.org/', t: 'tok', c: goodCode })).url === 'https://sync.example.org', 'link valido (toglie la barra finale)');
  const thr = f => { try { f(); return false; } catch (e) { return true; } };
  ok(thr(() => S._parseLink('ciao')) && thr(() => S._parseLink('VS1.@@@')), 'testo qualunque o rotto: rifiutato');
  ok(thr(() => S._parseLink(mk({ u: 'http://sync.example.org', t: 'tok', c: goodCode }))), 'http (non sicuro) fuori da localhost: rifiutato');
  ok(!thr(() => S._parseLink(mk({ u: 'http://127.0.0.1:8787', t: 'tok', c: goodCode }))), 'http su localhost (prove): accettato');
  ok(thr(() => S._parseLink(mk({ u: 'https://x.org', t: 'tok', c: 'CORTO' }))) && thr(() => S._parseLink(mk({ u: 'https://x.org', c: goodCode }))), 'codice corto o token mancante: rifiutato');
  console.log(fails ? '\n' + fails + ' controlli falliti' : '\nTutto ok'); process.exit(fails ? 1 : 0);
})();
