# Test Vortex Study v25

Servono Node 20+ e `playwright` (`npm i -D playwright && npx playwright install chromium`).

- `npm test` — test unitari della sincronizzazione (`sync-merge`, `sync-worker`; quest'ultimo richiede Node 22+ per `node:sqlite`).
- `npm run e2e` — prove nel browser: quiz, voce (tts), guscio (service worker, installazione, scorciatoie), barra Tutor, verifica dell'argomento (`e2e-verifica` + `verification.test.js`), navigazione, scansione (fallisce se la lezione non si salva), finestre e barra, intestazione Bambini. `e2e-sync` richiede Node 22+ (`npm run e2e:sync`).
- `tests/e2e-sync.js` richiede Node 22+ (`node:sqlite`).

Le prove sulla voce usano un sintetizzatore simulato: l'audio reale va controllato a mano su telefono.
