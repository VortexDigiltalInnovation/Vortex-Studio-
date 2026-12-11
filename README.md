# Vortex Study PWA — v42.9am

Target principale: **telefono Android in modalità installata (standalone)**.

## Novità 42.9ae

- **Indietro Android**: se la tastiera è aperta, il primo Indietro **chiude la tastiera** (non la schermata / non perde il testo OCR).
- **Scanner a tutto schermo** su `data-device=phone` (sheet full-height, footer sticky + safe-area).
- **Scroll lock** del body con modale aperta su Android (meno scroll “sotto” la finestra).
- Area testo OCR più alta e font 16px (no zoom focus).
- Pulsanti scanner min 48px in standalone Android.

## Stack adattivo

- `data-device` + `data-os` + `vs-standalone` + `vs-keyboard` + `vs-scroll-lock`
- `gestures.js` (Indietro) + `android-adapt.js` (viewport/tastiera) + `navhide.js`

Cache SW: `vortex-study-v` + `VS_VERSION` (vedi sotto).

## Novità 42.9am

- **Foto più pertinenti**: nella ricerca delle foto i titoli dei capitoli non portano più verbi coniugati (es. «Egizi · Credevano» diventa «Egizi»; «Contadini lavoravano» non cerca più nulla di sensato e viene scartato). Prima quelle ricerche finivano su pagine Wikipedia senza relazione con la lezione.
- Nuovo test del percorso principale: `tests/e2e-percorso-principale.js` (testo → lezione → foto → quiz → flashcard, Adulti e Bambini).

## Novità 42.9al

- **Foto ai Bambini più pronte**: il riquadro di caricamento compare subito (prima il capitolo restava vuoto fino a 6 s mentre si aspettava il piano AI); ai Bambini l'attesa del piano AI è al massimo 2,5 s.
- Testo dei capitoli: «Persiana. .» diventa «Persiana.» (doppio punto da lezioni generate male).

## Novità 42.9ak (foto)

- **Diagnostica immagini** ora mostra se le foto nelle lezioni sono DISATTIVATE (tasto 🖼️ nella lezione; l'impostazione `am_img_on` si sincronizza tra i dispositivi) e offre «Riattiva le foto». Con le foto spente non parte nessuna ricerca: nessuna immagine, nessun riquadro, nessun dato in diagnostica.
- `AlgorShell.openImgDiag()` richiamabile da fuori; `VSImgDiag.enabled()` / `setEnabled(bool)`.

## Novità 42.9aj

- **Corretto il falso avviso «La grafica non è aggiornata (app 42.9ae, moduli …)»**: in `vs/modules/legacy-shell.js` era rimasta una versione scritta a mano. Ora la versione mostrata e confrontata viene solo da `vs/version.js`.
- Nuovo controllo prima di caricare i file: `node tools/check-version.js` (segnala numeri di versione scritti a mano).

## Novità 42.9ai

- Se per una lezione non si trova nessuna foto, sotto l'illustrazione di ripiego compare ora il motivo tra parentesi (es. «Worker HTTP 403», «Sei offline»).

## Novità 42.9ah (foto nelle lezioni)

- **Foto: il Worker non è più un punto unico di guasto.** Se la chiamata a `/v1/wiki` fallisce per qualunque motivo (origine diversa da `ALLOWED_ORIGIN`, 403, 429, 5xx, rete) l'app ripiega sulla richiesta diretta a Wikipedia. Prima il ripiego scattava solo con il 404. Dopo 3 fallimenti di fila il Worker non viene più riprovato per la sessione. Il motivo dell'ultimo fallimento è in `window.__vsWkWhy`.

## Novità 42.9ag / 42.9af

- **Versione unica**: `vs/version.js` è l'unico posto dove cambiare il numero. Lo usano app (VSCore, AlgorShell), service worker e nome della cache.
- **Offline**: i laboratori Matematica/Geometria e Grammatica sono ora in precache (funzionano senza rete anche al primo uso).
- **Rete lenta**: il service worker aspetta la rete al massimo 3 s, poi usa la copia in cache (e aggiorna in background).
- **Sicurezza HTML**: tutti gli helper `esc` ora escapano anche l'apice singolo; nel Tutor della mappa (`map-core.js`) spiegazione, domanda e messaggio finale sono ora escapati (prima il testo AI/titolo nodo finiva nell'HTML grezzo).

Per rilasciare: modifica SOLO `vs/version.js`.
