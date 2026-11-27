# Moduli Vortex Study v23

- `map-core.js` — Mappa concettuale, stato applicazione e preset di studio
- `scanner.js` — Scanner OCR, riconoscimento materia, creazione lezione
- `hub.js` — Studio Hub: progressi, ripasso SRS (Leitner), Pomodoro, diario
- `kids.js` — Modalità Bambini
- `ai-engine.js` — Motore AI libero
- `lesson-library.js` — Archivio lezioni ed editor della lezione
- `summary-lab.js` — Laboratorio del riassunto
- `math-lab.js` — Laboratorio Matematica/Geometria con Tutor maieutico e Compito a mano

## Stato condiviso: `window.VSApp` (map-core.js)
`toast`, `state`, `uid`, `palette`, `renderAll`, `saveState`, `centerCamera`, `applyAutoLayout`, `loadMap(titolo, nodi)`.

## Voce unica: `window.VSVoice` (vs/voice.js)
Un solo comando: Ascolta (lezione o Tutor, a seconda di cosa è aperto), Pausa/Riprendi, Ferma, velocità 1x / 1.15x / 0.85x (applicata a tutte le voci dell'app e ricordata).
Nascosti perché duplicati: “Ascolta” nella barra della lezione, velocità nell'avatar del Tutor e il vecchio pulsante “Ferma la voce”.

## Laboratorio Matematica & Geometria — Tutor maieutico
Domande su formula e unità, “Controlla un tuo passaggio”, soluzione dopo un tentativo; link dal Diario per le materie scientifiche.
