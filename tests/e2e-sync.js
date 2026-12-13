/* Test 1.0.9 — sincronizzazione tra DUE dispositivi con un server simulato (https://sync.test).
   Uso: node tests/e2e-sync.js . /tmp */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (!c && x !== undefined ? '   → ' + (typeof x === 'string' ? x : JSON.stringify(x)) : '')); };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
const server = { rev: 0, data: null, puts: 0, gets: 0, conflictOnce: false, token: 'tok' };   // il «server» di prova: un solo archivio cifrato
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET,PUT,OPTIONS' };
const send = (r, status, body) => r.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
srv.listen(0, async () => {
  const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/';
  async function device() {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const pg = await c.newPage();
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await pg.route('https://sync.test/**', r => {
      const q = r.request(), m = q.method(); if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
      if ((q.headers()['authorization'] || '') !== 'Bearer ' + server.token) return send(r, 401, { error: { message: 'Token non valido' } });
      if (m === 'GET') { server.gets++; return server.data ? send(r, 200, { rev: server.rev, data: server.data }) : send(r, 404, {}); }
      if (m === 'PUT') { server.puts++; const body = JSON.parse(q.postData() || '{}');
        if (server.conflictOnce) { server.conflictOnce = false; return send(r, 409, {}); }
        if (body.baseRev !== server.rev) return send(r, 409, {});
        server.rev++; server.data = body.data; return send(r, 200, { rev: server.rev }); }
      return send(r, 405, {});
    });
    await pg.addInitScript(() => { try { localStorage.setItem('vs_onboard_v1', '1'); } catch (e) { } });
    await pg.goto(url); await pg.waitForTimeout(1800); return { c, pg };
  }
  const ev = async (pg, fn, arg) => { for (let i = 0; i < 4; i++) { try { return await pg.evaluate(fn, arg); } catch (e) { if (!/context was destroyed|navigation/i.test(String(e))) throw e; await pg.waitForTimeout(1800); } } throw new Error('pagina instabile'); };
  const settle = async (pg, ms) => pg.waitForTimeout(ms || 2600);
  const reload = async pg => { await pg.reload(); await settle(pg); };
  const lessons = pg => ev(pg, () => (JSON.parse(localStorage.getItem('algormind_lessons_v1') || '[]')).map(x => x.id + (x.topic ? '=' + x.topic : '')).sort().join(','));
  const setL = (pg, arr) => ev(pg, a => localStorage.setItem('algormind_lessons_v1', JSON.stringify(a)), arr);
  const decryptServer = (pg) => ev(pg, async d => { const code = JSON.parse(localStorage.getItem('vs_sync_v1')).code; return JSON.parse(await VSSync._decrypt(d, code)); }, server.data);

  console.log('Primo dispositivo crea il collegamento');
  const A = await device(), B = await device();
  await setL(A.pg, [{ id: 'l1', topic: 'Romani', updatedAt: 100 }, { id: 'l2', topic: 'Egizi', updatedAt: 100 }]);
  await ev(A.pg, () => { localStorage.setItem('algormind_cards_v1', JSON.stringify([{ id: 'c1', reps: 1 }])); localStorage.setItem('vs_segreto_prova', 'NON-DEVE-USCIRE'); });
  const link = await ev(A.pg, () => VSSync.createNew('https://sync.test', 'tok').catch(e => 'ERRORE: ' + e.message));
  ok(/^VS1\./.test(link) && server.rev === 1, 'crea il link e invia i dati (revisione 1)', link + ' rev ' + server.rev);
  const p1 = await decryptServer(A.pg);
  ok(!server.data.includes('Romani') && !Buffer.from(server.data, 'base64').toString('latin1').includes('Romani'), 'sul server non c\'è niente di leggibile');
  ok(JSON.parse(p1.keys.algormind_lessons_v1.v).length === 2 && JSON.parse(p1.keys.algormind_cards_v1.v).length === 1, 'dopo la decifratura ci sono le 2 lezioni e la carta');
  ok(Object.keys(p1.keys).every(k => ['algormind_lessons_v1', 'algormind_cards_v1', 'algormind_kids_v1', 'algormind_hub_v1', 'algormind_diary_v1', 'algormind_handwork_v1', 'algormind_summary_drafts_v1', 'algormind_map_state_v1', 'vs_core_v1', 'vs_tutor_v1', 'am_img_on'].includes(k)) && !JSON.stringify(p1).includes('NON-DEVE-USCIRE'), 'partono solo le chiavi previste: i dati non elencati restano sul dispositivo');

  console.log('Secondo dispositivo con lezioni sue si collega');
  await setL(B.pg, [{ id: 'lB', topic: 'Greci', updatedAt: 50 }]);
  const cn = await ev(B.pg, l => VSSync.connect(l).then(() => 'ok', e => 'ERRORE: ' + e.message), link);
  ok(cn === 'ok', 'si collega con il link', cn);
  ok(await ev(B.pg, () => VSSync.hasBackup()), 'prima di unire, salva una copia di sicurezza dei dati che aveva');
  ok(await ev(B.pg, () => VSSync.hasPending()), 'i dati nuovi aspettano di essere applicati al prossimo avvio (non si cambia sotto le mani)');
  await reload(B.pg); ok(await lessons(B.pg) === 'l1=Romani,l2=Egizi,lB=Greci', 'dopo il riavvio ha le sue lezioni e quelle dell\'altro', await lessons(B.pg));
  const pB = await decryptServer(B.pg);
  ok(server.rev >= 2 && JSON.parse(pB.keys.algormind_lessons_v1.v).some(x => x.id === 'lB'), 'le sue lezioni sono state inviate al server (revisione ' + server.rev + ')', server.rev);
  await ev(A.pg, () => VSSync.syncNow()); await reload(A.pg);
  ok(await lessons(A.pg) === 'l1=Romani,l2=Egizi,lB=Greci', 'il primo dispositivo riceve la lezione del secondo', await lessons(A.pg));

  console.log('Modifiche contemporanee: cancellazione, modifica in conflitto, aggiunta');
  await setL(A.pg, [{ id: 'l1', topic: 'Romani v2', updatedAt: 200 }, { id: 'lB', topic: 'Greci', updatedAt: 50 }]);        // A: cancella l2, modifica l1 (più recente)
  await setL(B.pg, [{ id: 'l1', topic: 'Romani B', updatedAt: 100 }, { id: 'l2', topic: 'Egizi', updatedAt: 100 }, { id: 'lB', topic: 'Greci', updatedAt: 50 }, { id: 'lB2', topic: 'Persiani', updatedAt: 120 }]);   // B: modifica l1 (meno recente) e aggiunge lB2
  await ev(A.pg, () => VSSync.syncNow()); const revA = server.rev;
  await ev(B.pg, () => VSSync.syncNow()); await reload(B.pg);
  const lb = await lessons(B.pg);
  ok(lb === 'l1=Romani v2,lB2=Persiani,lB=Greci', 'B: vince la modifica più recente, la cancellata sparisce e la sua aggiunta resta', lb);
  await ev(B.pg, () => VSSync.syncNow()); await ev(A.pg, () => VSSync.syncNow()); await reload(A.pg);
  ok(await lessons(A.pg) === lb, 'dopo un altro giro i due dispositivi hanno esattamente le stesse lezioni', await lessons(A.pg));
  ok(server.rev > revA, 'il server ha ricevuto gli aggiornamenti', server.rev);

  console.log('Conflitto sul server (409) e riprova');
  await setL(A.pg, JSON.parse(await ev(A.pg, () => localStorage.getItem('algormind_lessons_v1'))).concat([{ id: 'lC', topic: 'Fenici', updatedAt: 300 }]));
  server.conflictOnce = true; const p0 = server.puts;
  await ev(A.pg, () => VSSync.syncNow());
  const stA = await ev(A.pg, () => VSSync.status());
  ok(stA.status === 'ok' && server.puts - p0 >= 2, 'al conflitto riprova da solo e riesce (tentativi: ' + (server.puts - p0) + ')', stA);
  const p2 = await decryptServer(A.pg); ok(JSON.parse(p2.keys.algormind_lessons_v1.v).some(x => x.id === 'lC'), 'la lezione nuova è sul server');

  console.log('Token sbagliato: errore chiaro e nessun dato toccato');
  const before = await lessons(A.pg);
  await ev(A.pg, () => { const c = JSON.parse(localStorage.getItem('vs_sync_v1')); c.token = 'sbagliato'; localStorage.setItem('vs_sync_v1', JSON.stringify(c)); });
  await ev(A.pg, () => VSSync.syncNow()); const stE = await ev(A.pg, () => VSSync.status());
  ok(stE.status === 'error' && /Token non valido/.test(stE.error), 'lo stato dice «Token non valido»', stE);
  ok(await lessons(A.pg) === before, 'le lezioni locali restano intatte');
  console.log('Scollegamento');
  await ev(A.pg, () => VSSync.disconnect()); ok(await ev(A.pg, () => VSSync.config() === null && VSSync.status().status === 'off'), 'scollegato: nessuna configurazione e stato «off»');
  await A.c.close(); await B.c.close(); await b.close(); srv.close(); console.log(fails ? '\n' + fails + ' controlli falliti' : '\nTutto ok'); process.exit(fails ? 1 : 0);
});
