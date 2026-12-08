# Moduli Vortex Study v25

- `map-core.js` — mappa, stato e `window.VSApp`
- `scanner.js` — OCR, materia, creazione lezione, controllo ripetizioni, quiz bilanciati
- `hub.js` — progressi, ripasso SRS, Pomodoro, diario
- `kids.js` — Modalità Bambini
- `ai-engine.js` — motore AI
- `lesson-library.js` — archivio ed editor
- `summary-lab.js` — laboratorio del riassunto
- `images.js` — immagini con filtro per minori (Wikipedia + Wikimedia Commons)
- `next-ai-voice.js` — AI potenziata e voce naturale
- `math-lab.js` — laboratorio Matematica/Geometria, Tutor maieutico, elaborati a mano

## Elaborati a mano
Dentro ogni lezione, scheda “Verifica & A mano” → “A mano”: consegna per riassunto e per mappa, scansione della foto, lettura AI, valutazione, flashcard dalle lacune. Per la mappa: confronto con la mappa della lezione, trasformazione in mappa digitale e rivalutazione con AI.

## Quiz
La risposta giusta non è più quasi sempre la prima: le opzioni vengono riequilibrate quando si salva una lezione e una volta per le lezioni già salvate. La verifica finale del Tutor mescola le risposte senza ripetere la stessa posizione.

## Voce naturale
`next-ai-voice.js` usa i modelli TTS attuali di Gemini; se non rispondono, ripiega sulla voce del telefono. Il comando unico (`vs/voice.js`) controlla anche la voce AI: pausa, riprendi, ferma e velocità.
