# Vortex Study PWA — v1.0.109-profile

## Novità 1.0.109

- Filosofia: quattro lezioni di approfondimento su Aristotele.

## Novità 1.0.108

- Filosofia: quattro lezioni di approfondimento su Platone (parafrasi di un passo, domande aperte, quiz).

## Novità 1.0.107
- Corretto «L'hard problem» nella lezione su coscienza e qualia.

# Vortex Study PWA — v1.0.106-profile

## Novità 1.0.106
- Percorso di Filosofia numerato (storia in ordine cronologico, poi temi) e triennale completa: 38 lezioni.

# Vortex Study PWA — v1.0.105-profile

## Novità 1.0.105
- Filosofia: secondo anno completo e storia contemporanea (30 lezioni).

# Vortex Study PWA — v1.0.104-profile

## Novità 1.0.104
- Nuova scuola «Università Filosofia» con il pulsante «Lezioni di Filosofia» in Home.

# Vortex Study PWA — v1.0.103-profile

## Novità 1.0.103
- Filosofia: lezioni di logica, etica e metafisica; primo anno di triennale coperto (20 lezioni).

# Vortex Study PWA — v1.0.102-profile

## Novità 1.0.102
- Filosofia: altre sette lezioni pronte (antica e moderna), in totale 13.

# Vortex Study PWA — v1.0.101-profile

## Novità 1.0.101
- Sei lezioni pronte di filosofia medievale e rinascimentale («Lezione da un argomento» → «Filosofia: 6 lezioni pronte»).

# Vortex Study PWA — v1.0.100-profile

## Novità 1.0.100
- Filosofia triennale allineata al manifesto Statale di Milano 2026/27: Storia moderna al primo anno; Rinascimento in un'unità propria.

# Vortex Study PWA — v1.0.99-profile

## Novità 1.0.99
- Filosofia: nuova unità di storia medievale e rinascimentale (triennale, secondo anno).

# Vortex Study PWA — v1.0.98-profile

## Novità 1.0.98
- Curriculum: aggiunta Filosofia (Laurea Triennale e Magistrale).
- Riconoscimento argomenti: i termini brevi valgono solo come parole intere.

# Vortex Study PWA — v1.0.96-profile

## Novità 1.0.96
- Home Adulti: tolto il riquadro «Il tuo compagno». La scelta del Tutor è in Impostazioni → «Cambia Tutor».

# Vortex Study PWA — v1.0.95-profile

## Novità 1.0.95
- Home Adulti: il riquadro della scuola è sotto lo Scanner, con le scorciatoie del percorso e «Cambia scuola» (anche in Impostazioni → «Scuola»). Sostituisce la barra flottante, che restava nascosta dietro la Home.
- Corretto il blocco dell'app al cambio di classe di `body` (profilo scuola).
- Test: `node tests/unit-profilo.js .`

# Vortex Study PWA — v1.0.56-hub

## Novità 1.0.56-hub
- **AR: le figure escono davvero dalla pagina.** Le foto e i disegni ritagliati dalla pagina si staccano dalla carta nel punto esatto in cui stavano, si alzano con prospettiva e altezza vere (usano la posa 3D che MindAR calcola per la pagina), proiettano l'ombra sulla carta, lasciano un vuoto dove erano, si inclinano con il telefono e hanno un riflesso che si muove. Dopo l'aggancio escono da sole una dopo l'altra; un tocco su una figura la porta in grande, un altro la rimette su; il pulsante «Estrai / Rimetti» le muove tutte. Se la pagina si perde restano a mezz'aria. Con «movimento ridotto» si alzano senza rimbalzi.
- Ogni figura ora ricorda **dove stava sulla pagina** (pagina + rettangolo, salvato nel database delle figure con la chiave `geo:<id lezione>`). Le figure ritagliate prima di questa versione vengono ritrovate cercando il ritaglio dentro le pagine salvate (una volta sola, sul dispositivo); quelle che non si trovano escono comunque, dal centro della pagina.
- **Registrazione corretta**: il video riempie lo schermo con `object-fit: cover` e i lati in eccesso sono tagliati; contorno della pagina e concetti ora tengono conto del ritaglio, quindi sono allineati anche su schermi molto stretti.
- Nuovo `vs/modules/ar-pop.js`; test: `node tests/unit-ar-pop.js .` (serve `jsdom`).

# Vortex Study PWA — v1.0.55-hub

## Novità 1.0.55-hub
- Jarvis può aprire il timer Pomodoro con la durata richiesta (15, 25, 45 o 50 minuti).

## Novità 1.0.54-hub
- Ponte con Jarvis v2: riepilogo aggiornato appena l'app salva, esito delle azioni, parametri ripuliti, nuovi tentativi se l'app non è ancora pronta.

## Novità 1.0.53-hub
- Versione «hub»: ponte con Jarvis (Super AI Hub) già presente, nessun altro cambiamento.

## Novità 1.0.52
- **La mappa dell'app, salvata con la lezione.** Per ogni lezione l'app costruisce la propria mappa concettuale (centro = argomento, 4-7 rami, sotto-nodi brevi, una parola su ogni collegamento) e la salva dentro la lezione (campo `aiMap`): si sincronizza con le lezioni, resta nei backup e sparisce quando si elimina la lezione. Con un motore AI attivo la mappa è fatta dall'AI (solo fatti della lezione, al massimo 30 nodi); senza AI, o se l'AI sbaglia, la costruisce il dispositivo da capitoli e parole chiave e lo dice. Le lezioni appena create ricevono la mappa da sole (in coda, una alla volta); quelle vecchie la ricevono la prima volta che si apre il confronto.
- **Confronto con la nostra.** Tre punti d'ingresso: il pulsante «Confronta» accanto a «Mappa a mano» nello Studio, il riquadro «Mappa dell'app» nella schermata della lezione, e «Confronta con la mappa dell'app» dentro il compito a mano. Si sceglie quale mappa nostra usare (digitale o a mano). La finestra mostra la percentuale di concetti dell'app che la nostra mappa ha, i rami principali (presente / in parte / manca), i concetti che mancano, quelli solo nostri e quelli in comune, più le due mappe ad albero con i segni.
- Il confronto legge le **parole dei riquadri, non i collegamenti**: funziona offline, ma un concetto scritto in modo molto diverso può risultare «mancante». «Solo nella nostra» non significa errore.
- Se la lezione viene modificata dopo la creazione della mappa, compare «Aggiorna la mappa». «Aprila nello Studio» apre una **copia** (titolo «… (mappa dell'app)») che non tocca la mappa vostra.
- Tolto il doppio caricamento di `scanner-logic.js` (in `index.html` e nel precache del service worker).
- Nuovo `vs/modules/ai-map.js`; test: `node tests/unit-mappa-app.js .` (serve `jsdom`).

# Vortex Study PWA — v1.0.51

## Novità 1.0.51
- **Lezione da un argomento** (nuovo pulsante in Home): scrivi poche parole e scegli il livello (primaria, medie, superiori, università). L'app cerca su fonti libere (Wikipedia, Wikibooks, Wikiversità, licenza CC BY-SA), ti fa scegliere le fonti, divide il materiale in più lezioni collegate se l'argomento è vasto (fino a 8) e le crea con quiz e controllo qualità. Il livello adatta le frasi (più brevi alle elementari/medie) e, con un'AI attiva, anche il linguaggio. Ogni lezione riporta fonte e link. Le lezioni di uno stesso argomento sono raggruppate nella Libreria sotto la stessa unità.
- **Skuola.net**: i suoi documenti hanno diritti riservati e non vengono prelevati; nella schermata c'è il collegamento per cercare l'argomento lì e poi incollare il testo nello Scanner.

# Vortex Study PWA — v1.0.50

## Novità 1.0.50
- **Scanner diviso davvero**: 52 blocchi (79 KB) di logica che non toccano lo stato della schermata (rilevamento materia e livello, esercizi, quiz locale, fusione e controllo qualità delle lezioni, salvataggio, pre-elaborazione immagini) spostati in `vs/modules/scanner-logic.js`. `scanner.js` scende da 184 KB a 104 KB. Fatto con un'analisi delle dipendenze (parser), non a occhio: nessun riferimento nascosto allo stato rimasto nel file principale.

# Vortex Study PWA — v1.0.50

## Novità 1.0.50
- **Scanner diviso davvero**: 52 blocchi (77 KB) di analisi e creazione delle lezioni (riconoscimento materia e livello, esercizi, quiz locale, fusione e controllo qualità, pre-elaborazione immagini, lettura e salvataggio lezioni) spostati in `vs/modules/scanner-logic.js`. `scanner.js` passa da 184 KB a 104 KB. Lo spostamento è stato fatto con un parser (solo funzioni senza stato condiviso) e verificato: nessun riferimento nuovo a nomi non dichiarati, tutta la suite e2e ok.

# Vortex Study PWA — v1.0.49

## Novità 1.0.49
- **Schermo fermo = DOM fermo**: il pulsante del Prof, la barra del Tutor e il controllo voce venivano riscritti ogni 0,3–1,5 s anche senza cambiamenti, svegliando 4 osservatori della pagina (compreso quello delle icone). Ora si scrive solo ciò che cambia. Misurato in Home Adulti, 10 s a riposo: chiamate degli osservatori 28 → 0, modifiche al DOM ~85 → 0. In Home Bambini: chiamate 53 → 15 (1.0.42 → 1.0.49).

# Vortex Study PWA — v1.0.48

## Novità 1.0.48
- **Meno lavoro a vuoto in `shell.js`**: due osservatori che guardavano tutto il corpo della pagina sono diventati uno solo (stesso ordine di esecuzione), e il controllo della posizione degli avvisi, che girava ogni 150 ms anche senza avvisi, parte solo quando un avviso è in vista (misurato: 0 timer a riposo, 1 con l'avviso, 0 dopo). Il controllo del tasto «Ferma la voce» salta i giri a pagina nascosta.

# Vortex Study PWA — v1.0.47

## Novità 1.0.47
- **Escape HTML centralizzato**: la funzione che protegge il testo dentro l'HTML era copiata in 16 punti, con piccole differenze. Ora vive in `vs/esc.js` (caricato per primo) e ogni modulo la usa. Null/undefined diventano testo vuoto ovunque (prima 4 copie scrivevano «null»), e il Laboratorio Grammatica ora protegge anche l'apostrofo.

# Vortex Study PWA — v1.0.46

## Novità 1.0.46
- **Test aggiornati alla nuova Home**: `e2e-percorso-principale.js` usa «Scansiona ora»; `e2e-tablet.js` controlla la barra (ora una pillola in basso, nascosta in Home) dopo aver aperto lo Scanner. Suite e2e completa: 7 su 7. Percorso completo (foto → lezione → quiz → flashcard) verificato con Playwright, Adulti e Bambini.
- **Modalità Bambini alleggerita**: compagni, frasi, missioni narrative, icone e percorsi (25 blocchi di solo dato) spostati in `vs/modules/kids-data.js`. `kids.js` scende da 184 KB a 172 KB; comportamento invariato (dati verificati identici agli originali).

# Vortex Study PWA — v1.0.45

## Novità 1.0.45
- **Controllo sicurezza degli `innerHTML`**: verificati ~230 punti dove il testo entra nell'HTML. Lezioni, mappe e matematica erano già protetti (escape alla costruzione).
- Corretti i due punti rimasti scoperti: nome/emoji/immagine del personaggio nel Tutor e nomi delle voci di sintesi vocale (ora con escape completo).

# Vortex Study PWA — v1.0.44

## Novità 1.0.44
- **Scanner alleggerito**: dizionario materie, aneddoti, curiosità e stopword spostati in `vs/modules/scanner-data.js` (solo dati, nessuna logica). `scanner.js` scende da 207 KB a 184 KB; comportamento invariato.

# Vortex Study PWA — v1.0.43

## Novità 1.0.43
- **CSS unificato**: 4 fogli di stile ridotti a 2 (`vs/base.css` = vortex-base + app-base; `vs/theme.css` = app-lab + vortex), con lo stesso ordine di cascata di prima. Meno richieste e meno stratificazione.
- Service worker e avviso «grafica non aggiornata» aggiornati ai nuovi nomi.

# Vortex Study PWA — v1.0.42

## Novità 1.0.42
- **AR UI nuova**: HUD stato tracking (Ricerca/Agganciato), dock inferiore glass, chip ridisegnati, progress pill.
- **Scanner refactor**: riconoscimento Geografia più robusto sulle schede regione; riepilogo multi-pagina nello step 2; badge materia più chiaro; step UI aggiornati.

# Vortex Study PWA — v1.0.41

## Novità 1.0.41
- **AR Ricalcola tracking**: pulsante nella barra AR per ricompilare le feature dalle foto pagina (invalida la cache).
- **Crop + contrasto** automatici prima della compilazione MindAR (meno sfondo, tracking più stabile).
- **Dual-page**: foto molto larghe o 2 pagine → fino a 2 target; concetti sinistra/destra ancorati alla pagina corretta.

# Vortex Study PWA — v1.0.40

## Novità 1.0.40
- **Pulsante tema a rotazione** in Adulti e Bambini (🎨): cicla gli skin disponibili a ogni tocco.
  - Adulti: Notte → Chiaro → Metallo → Poster → …
  - Bambini: Pastello → Carta → Reale → …
- Stessa azione anche da Impostazioni («Cambia tema»).

# Vortex Study PWA — v1.0.39

## Novità 1.0.39
- **MindAR offline**: libreria inclusa in `vs/vendor/mind-ar/` (niente CDN obbligatorio); fallback CDN se manca il vendor.
- **Posizionamento concetti migliorato**: distribuzione stabile sinistra/destra sul libro aperto (hash del termine), topic in alto, remember in basso.
- Service worker aggiornato per precache dei file MindAR.

# Vortex Study PWA — v1.0.38

## Novità 1.0.38
- **AR MindAR image tracking**: le foto pagina della lezione (IndexedDB) vengono compilate a runtime in target `.mind` e tracciate con feature matching (MindAR). I concetti restano ancorati all'immagine del libro.
- Fallback automatico sul tracking CV della pagina se MindAR non è disponibile o non ci sono foto scansionate.
- Cache del target compilato per lezione (riaperture istantanee).

## Novità 1.0.37
- AR page tracking CV (quad) + fix scanner Geografia ≠ Matematica.

# Vortex Study PWA — v1.0.37

## Novità 1.0.37
- **AR page tracking**: rilevamento della pagina del libro dalla fotocamera (quad), ancoraggio dei concetti alle due pagine aperte, outline e badge TRACK.
- **Scanner**: non confonde più le schede di Geografia (regioni, superficie, abitanti, densità…) con esercizi di Matematica.

# Vortex Study PWA — v1.0.17

## Novità 1.0.17
- Percorso senza il passo «Mappa» (Adulti e Bambini): la mappa si fa in «Fissa».
- Mappa in «Fissa»: nuova consegna con schema di partenza e icone al posto delle emoji.

## Novità 1.0.16
- AR: foto pop-up (fino a 3) che si alzano dalla pagina; tocco per ingrandire.

## Novità 1.0.15
- Concetti AR ancorati al libro (WebXR): etichette corte che salgono dalla pagina; spiegazione al tocco.

## Novità 1.0.14 (correzioni)
- Concetti AR: la fotocamera non resta più accesa se chiudi prima che parta o se l'app va in secondo piano.
- Concetti AR: il movimento delle etichette non si blocca più sui telefoni con WebXR.
- Tasto Indietro di Android: ora chiude la schermata AR e l'animazione di scansione, non quello che c'è sotto.

Target principale: **telefono Android in modalità installata (standalone)**.

## Novità 1.0.13 (wow + AR + movimento + prove autentiche + barra)
- **Scansione magica potenziata**: animazione più cinematografica (luce, scintille, figure che volano verso la lezione), feedback visivo più ricco e rispetto di «riduci movimento».
- **Buddy che parla dopo la scansione** (Modalità Bambini): il compagno commenta a voce quante figure ha trovato e che le sta mettendo nella lezione.
- **Spiegamelo a modo tuo** (dopo una scansione fresca in Modalità Bambini):
  - 🗣️ Ascoltami — percorso a pezzetti con lettura
  - 🗺️ La mappa — salto alla sintesi del percorso
  - 🎬 La storia — racconto corto generato dalla lezione e letto ad alta voce
  - ✋ A mano — apre riassunto/mappa a mano
  - 📷 **Concetti sul libro (AR)** — fotocamera + etichette che galleggiano; tocco = definizione a voce; parallasse con il movimento del telefono; badge AR+ se WebXR è supportato
- **Memoria del buddy**: ricorda materie, ultimi argomenti e serie di giorni; fumetto in Home e complimenti contestuali; scheda «Cosa ricordo di te» nel profilo del compagno; lode personalizzata a fine lezione.
- **Missioni narrative** a tema materia (Regno dei Numeri, Laboratorio Segreto, Viaggio nel Tempo, Biblioteca Incantata, Mappa del Mondo, Word Island…):
  - si scelgono in Sfide; avanzano completando lezioni della materia;
  - 4 capitoli per arco, stelle bonus e annuncio vocale a ogni tappa;
  - card in Home con progresso capitolo.
- **Studio in movimento**: rileva la camminata (accelerometro); in Home può proporre un ripasso solo-voce; tile dedicata con carte, parole chiave e quiz a tasti grandi, lettura automatica delle domande.
- **Prove autentiche**: mini-verifica “da scuola” generata dalla lezione (domande aperte + quiz); una domanda alla volta, traccia dopo la risposta, autovalutazione onesta, punteggio finale; accesso da fine lezione e dalla lista lezioni (📝).
- **Insegna al buddy** (Feynman): il bambino insegna l’argomento al compagno; poi 1–2 domande di controllo (aperte o quiz), stelle e ricordo in memoria; tile in Home e da fine lezione.
- **Account al primo avvio**: dopo la scelta Bambino/Adulto, se non c’è già un profilo sincronizzato, si può Accedere, Creare un profilo o continuare solo su questo dispositivo.
- In modalità Bambini, quando la barra inferiore si abbassa (scroll), `#kids-app` arriva fino al bordo dello schermo: non resta più una striscia in cui potevano trasparire altri comandi o layer della versione adulti. La linguetta per rimostrare la barra resta sopra.

## Novità 1.0.12 (pieghevoli e tablet)
- **Aggiornamenti**: l'app controlla la nuova versione al rientro, alla riconnessione, dopo la piegatura e ogni 20 minuti (prima solo all'avvio).
- **Pieghevoli**: piegando/aprendo lo schermo il layout si ricalcola e la «tastiera» non resta segnata come aperta.
- **Fotocamera**: anteprima 1920×1440 a 30 fps, animazioni/sfocature in pausa mentre è aperta, foto a piena risoluzione (ImageCapture), riapertura automatica se Android la spegne.

## Novità 1.0.11 (modalità Bambini)
- A lezione completata «Riassunto o mappa a mano» apre la schermata giusta.
- «Scrivi il riassunto» apre il laboratorio invece di ricominciare la lezione.

## Novità 1.0.10 (pulsanti di fine lezione)
- «Mappa» e «Mappa + Tutor» aprono davvero la mappa (prima restava sopra la Home).
- A percorso completato compare «Vai a Fissa» (riassunto o mappa a mano).
- Corretto un errore dell’avatar che interrompeva la chiusura della voce.

## Novità 1.0.9 (rete di sicurezza di test)

Nessuna funzione cambia: si aggiungono controlli automatici su ciò che costa di più perdere, la sincronizzazione e il backup.

- `tests/unit-sync.js` (Node, senza browser, ~1 s): unione di lezioni e carte per id (aggiunte, cancellazioni, modifiche in conflitto, primo collegamento), unione per proprietà degli oggetti, cifratura AES-GCM (illeggibile sul server, dati alterati rifiutati, 5 MB si comprimono e si rileggono, codice sbagliato), identificativo indipendente da maiuscole/trattini, link di collegamento.
- `tests/e2e-sync.js`: DUE dispositivi con un server simulato. Collegamento, copia di sicurezza prima di unire, modifiche applicate al riavvio, cancellazione + modifica in conflitto + aggiunta, conflitto 409 con riprova, token sbagliato (errore chiaro, dati intatti), scollegamento; sul server non esce nulla di leggibile né fuori dall'elenco delle chiavi sincronizzate.
- `tests/e2e-backup-mappe.js`: Backup JSON delle mappe → importazione su un altro dispositivo identica, ancora lì dopo il riavvio, file non validi rifiutati senza toccare la mappa.
- Scoperto con i test: `VSSync.version` era scritto a mano ('42.9y'); ora segue la versione dell'app.
- `npm run unit` · `npm run e2e` · `npm test` (tutto).

## Novità 1.0.8

- **Errori non più silenziosi**: altri 196 `catch` vuoti (`shell.js` 71, `kids.js` 29, `next-ai-voice.js` 15, `gestures.js` 13, `math-lab.js`, `legacy-shell.js`, `voice.js`, `map-core.js`, `tutor.js`, `index.html` e altri) ora scrivono nel Registro errori con il nome del modulo. Con i 86 della 1.0.0 non restano blocchi vuoti, tranne quelli del registro stesso. In un uso normale il registro resta praticamente vuoto.
- **Registro più leggero e leggibile**: lo stesso errore viene contato una sola volta anche se non è di fila e sale in fondo; salva al massimo una volta ogni 0,8 s (e alla chiusura della pagina); dopo 60 segnalazioni in un secondo ignora il resto, così un errore a raffica (per esempio in un gestore di scroll) non rallenta l'app. Il rumore atteso (audio bloccato dal browser, annullamenti voluti) non entra.
- Test: nuovi controlli su doppioni, raffiche e rumore in `tests/e2e-sfondo-errori.js`.

## Novità 1.0.7

- **Lezione aperta: niente più pulsanti sopra la fila di tasti in fondo** (Modifica, Elimina, Leggi, Copia, Stampa, Nel diario, Mappa + Tutor). Il pulsante «Ascolta la lezione», la bolla del tutor, il pulsante del tutor e gli avvisi brevi stanno ora SOPRA quella fila, su telefono, tablet e desktop; chiusa la lezione tornano al loro posto. La distanza viene misurata (`--vs-lift`, in `shell.js`), quindi segue anche la fila quando va a capo su due o tre righe.
- Test: `tests/e2e-tablet.js` verifica il caso su iPad (verticale e orizzontale), telefono e desktop.

## Novità 1.0.6 (controllo tablet)

- **Intestazione Adulti su tablet e desktop**: le etichette « Bambini» e « Guida» uscivano dai tasti da 56×56 e si sovrapponevano. Ora i tre tasti in alto a destra sono solo icona a tutte le larghezze (come sul telefono); il nome resta in `aria-label` e nel tooltip.
- **Home Bambini su desktop**: era larga 1280px ma partiva a 200px dal bordo (1.0.4) → 200px fuori schermo, con i tasti in alto a destra irraggiungibili. Ora sta nello schermo.
- **Riconoscimento del tablet**: dalla 1.0.4 bastava «c'è un touchscreen», quindi un portatile Windows/ChromeOS con touch da 1920px perdeva la barra laterale. Ora «tablet» = Android, iPad/iPhone oppure puntatore principale al tocco (anche Surface in modalità tablet); un portatile con touch e mouse/trackpad resta desktop.
- **Tasto «Cerca la mappa»**: l'emoji 🗺️ veniva trasformata nell'icona del grafo della mappa CONCETTUALE (uguale alla scheda «Mappa / Elenco»); ora ha un'icona di carta geografica piegata.
- Nuovo test `tests/e2e-tablet.js`: iPad (verticale, orizzontale, Pro), tablet Android, telefono, portatile con touch e desktop; barra in basso/a sinistra, niente bordi fuori schermo, cambio di orientamento, intestazione della lezione.

## Novità 1.0.5

- **Tasto 🗺️ «Cerca la mappa»** nell'intestazione della lezione (accanto a 🖼️), per le lezioni già salvate che hanno solo foto. Prova il capitolo più «geografico» e, se lì non c'è una mappa pertinente, il secondo. Se la trova, prende il posto della foto di quel capitolo; se non la trova, resta tutto com'era (nessuna foto viene persa) e lo dice. Se la lezione ha già una mappa, lo dice senza cercare ancora.
- Il capitolo scelto con il tasto si ricorda (`am_mapforce_<id>`) e vale anche quando la lezione viene ridisegnata.
- Test: `tests/e2e-mappe-lezione.js` copre il tasto (trovata, già presente, non trovata).

## Novità 1.0.4

- **Tablet in orizzontale**: la barra non diventa più fissa a sinistra. I dispositivi touch (telefono e tablet) restano sempre con navigazione in basso, anche se la larghezza supera i 1200px in landscape. Solo desktop senza touch ha la barra laterale.

## Novità 1.0.3

- **Tablet: barra di navigazione in basso** (come sul telefono). Prima su tablet restava fissa a sinistra e non si poteva nascondere; ora è in basso e si nasconde scorrendo, come su telefono. La barra a sinistra resta solo su desktop (≥1200px).

## Novità 1.0.2

- **Mappe tra le immagini della lezione.** Ogni lezione può avere UNA mappa, nel capitolo (o nell'introduzione) che parla di luoghi, confini, regni, rotte, regioni, fiumi o mari; ha il suo posto tra le foto (prende il posto dell'ultimo capitolo se il numero di foto è già al limite). Più soglia alta fuori da geografia e storia: una lezione di matematica non ha mai la mappa.
- **Solo se pertinente**: la mappa vale solo se nasce dall'articolo del soggetto o se nel titolo, nella descrizione o nel nome del file compare una parola del soggetto. Una mappa generica non entra mai: se non ne esiste una adatta, quel posto prende una normale foto.
- **Perché prima non arrivavano**: il filtro dei file scartava ogni nome con «map» o «mappa» (Commons e immagini dell'articolo); ora, nel posto della mappa, passano. Passano comunque dal filtro di sicurezza per i minori.
- Gli altri posti non ripetono la mappa e non ripiegano su un'altra mappa. La ricerca per la mappa parte dall'argomento della lezione (es. «Impero romano»), poi dai soggetti del capitolo, anche con «map» (i file di Commons hanno nomi inglesi).
- Nuovo test `tests/e2e-mappe-lezione.js`.

## Novità 1.0.1

- **Motori AI che si escludono da soli** (solo in «Automatico»; con un motore scelto a mano non cambia nulla). Se un motore fallisce, la richiesta passa al successivo (al massimo 3 tentativi) invece di mostrarti l'errore. Un motore che continua a fallire va «in pausa»: limite raggiunto 15 min · chiave o token non validi 30 min · rete assente 1 min · timeout o altro dopo 3 errori di fila, 5 min. Una risposta in formato non leggibile non conta come guasto.
- Con le foto si ripiega solo su motori che le leggono davvero (server personale, Puter).
- Il pannello «Motore AI» mostra quali motori sono in pausa e perché; riaprendolo si riprova tutto. Ogni guasto finisce nel Registro errori.
- Nuovo test `tests/e2e-motori-ai.js`.

## Numerazione (dalla 1.0.0)

Da qui le versioni sono semplici: **1.0.0** → correzioni **1.0.1, 1.0.2…** → novità **1.1.0, 1.2.0…** → cambiamenti grandi **2.0.0**.
**La 1.0.0 è la ex 42.9av** (stesso codice, solo il numero cambia). Le sezioni «Novità 42.x» qui sotto sono lo storico di prima.
Per rilasciare resta valido: modifica SOLO `vs/version.js`, poi `node tools/check-version.js`.
Al primo avvio il service worker crea la cache `vortex-study-v1.0.0` e cancella quelle `vortex-study-v42…`: l'aggiornamento arriva come sempre; se la grafica sembra vecchia, usa «Aggiornamenti e cache».

## Novità 42.9av

- **Memoria piena**: se il telefono non riesce a salvare (limite del browser, circa 5 MB), compare un avviso una volta per sessione e l'errore entra nel Registro errori; prima il salvataggio falliva in silenzio. Il registro mostra anche quanta memoria usano i dati dell'app.

## Novità 42.9au

- **Sfondi animati**: ora sono accesi di default. Prima restavano spenti, senza dirlo, con «Risparmio dati» o telefoni con poca memoria. Se li accendi a mano (Impostazioni → «Sfondi animati») si muovono anche con «Rimuovi animazioni» di Android; senza scelta quel ripiego resta rispettato. La voce nel menu dice lo stato reale («attivi», «spenti», «fermi (movimento ridotto del telefono)»).
- **Registro errori** (`vs/log.js`, Impostazioni → App e sistema, anche nelle impostazioni Bambini): gli errori che prima sparivano nei «catch» vuoti di foto, motori AI e scanner (86 punti) restano nelle ultime 40 voci, con tasto «Copia il registro». Cattura anche gli errori non gestiti della pagina.
- **Versione**: tolti gli ultimi numeri scritti a mano (`core.js`, `shell.js`, `legacy-shell.js`); `node tools/check-version.js` ora passa.
- `package.json`: lo script `e2e` esegue i test presenti nella cartella `tests/` (prima ne elencava circa 47 che non c'erano); nuovo test `tests/e2e-sfondo-errori.js`.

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
