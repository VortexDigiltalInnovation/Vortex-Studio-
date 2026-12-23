/* Vortex Study — dati della Modalità Bambini (compagni, frasi, missioni, icone, percorsi...).
   Estratti da kids.js nella 1.0.46: puro dato, nessuna dipendenza. Va caricato PRIMA di kids.js. */
(function () {
  const BUDDIES = {
    drago: { e: '🐲', n: 'Drago', a: 'il tuo' }, volpe: { e: '🦊', n: 'Volpe', a: 'la tua' }, panda: { e: '🐼', n: 'Panda', a: 'il tuo' },
    robot: { e: '🤖', n: 'Robot', a: 'il tuo' }, unicorno: { e: '🦄', n: 'Unicorno', a: 'il tuo' }, gatto: { e: '🐱', n: 'Gatto', a: 'il tuo' }
  };
  const BUD_LINE = { drago: 'Io sono il Drago! Insieme siamo imbattibili.', volpe: 'Sono la Volpe: furba, ti aiuto a trovare la risposta.', panda: 'Sono il Panda: con calma si impara tutto.', robot: 'Bip bip! Sono il Robot, preciso come un orologio.', unicorno: 'Sono l\'Unicorno: con te lo studio diventa magia!', gatto: 'Miao! Sono il Gatto: ti faccio le fusa mentre studi.' };
  const COLORS = ['#6c5ce7', '#12b886', '#ff922b', '#4dabf7', '#f06595', '#e8590c', '#2f9e44', '#1c7ed6'];
  const STAGES = [
    { min: 0, n: 'Uovo', acc: '' },
    { min: 40, n: 'Cucciolo', acc: '' },
    { min: 120, n: 'Piccolo', acc: '' },
    { min: 260, n: 'Giovane', acc: '' },
    { min: 450, n: 'Cresciuto', acc: '' },
    { min: 700, n: 'Adulto', acc: '' },
    { min: 1000, n: 'Grande', acc: '' },
    { min: 1500, n: 'Maestoso', acc: '' },
    { min: 2200, n: 'Gigante', acc: '' }
  ];
  const MOODS = [
    { k: 'felice', e: '😄', n: 'Felice' }, { k: 'carico', e: '⚡', n: 'Carico' }, { k: 'cosi', e: '😐', n: 'Così così' },
    { k: 'stanco', e: '😴', n: 'Stanco' }, { k: 'arrabbiato', e: '😠', n: 'Arrabbiato' }
  ];
  const PRAISE = ['Ce l\'hai fatta.', 'Grande lavoro.', 'Che concentrazione.', 'Un altro pezzetto fatto.', 'Continua così, vai fortissimo.', 'Super, il tuo cervello si allena.', 'Che forza.', 'Ottimo impegno.'];
  const RETRY = ['Quasi. Prova un\'altra risposta.', 'Buon tentativo. Guarda le altre.', 'Quasi. Riprova, ce la puoi fare.', 'Ci siamo quasi. Scegline un\'altra.'];
  const MOVES = [
    { e: '🦘', t: 'Fai 10 salti da canguro' }, { e: '🙆', t: 'Allungati verso il cielo e conta fino a 5' },
    { e: '🎈', t: 'Respira come un palloncino: gonfia la pancia, poi sgonfiala piano' }, { e: '🌀', t: 'Fai 5 giri con le braccia, avanti e indietro' },
    { e: '🐸', t: 'Fai 5 salti da rana' }, { e: '🌳', t: 'Stai in equilibrio su un piede come un albero' },
    { e: '🤖', t: 'Cammina come un robot fino alla porta e torna' }, { e: '💃', t: 'Balla per 30 secondi' },
    { e: '🐢', t: 'Muoviti al rallentatore come una tartaruga' }, { e: '✊', t: 'Stringi forte i pugni, poi rilassa le mani' },
    { e: '🧊', t: 'Gioco della statua: resta immobile mentre conti fino a 10' }, { e: '🐻', t: 'Cammina a quattro zampe come un orso' },
    { e: '🏃', t: 'Corri sul posto e conta fino a 20' }, { e: '⭐', t: 'Fai 8 salti a stella, aprendo braccia e gambe' },
    { e: '🦩', t: 'Resta su una gamba come un fenicottero, poi cambia gamba' }, { e: '🦵', t: 'Piega le ginocchia e rialzati 8 volte' },
    { e: '✈️', t: 'Apri le braccia come un aereo e inclinati da un lato e dall\'altro' }, { e: '👣', t: 'Cammina in punta di piedi, poi sui talloni' },
    { e: '🙌', t: 'Tocca le punte dei piedi e poi il cielo, 6 volte' }, { e: '🐧', t: 'Cammina come un pinguino' }
  ];
  const STRATS = [
    { e: '🧸', t: 'Stringi forte un cuscino' }, { e: '💧', t: 'Bevi un bicchiere d\'acqua' }, { e: '🔢', t: 'Conta piano fino a 10' },
    { e: '🖐️', t: '5 cose che vedi, 4 che tocchi, 3 che senti' }, { e: '🖍️', t: 'Disegna quello che senti' }, { e: '🗣️', t: 'Dillo a un adulto con parole tue' }
  ];
  const STEPS = ['Prepara il materiale', 'Leggi la consegna', 'Fai il primo pezzetto', 'Controlla e sistema'];
  const OPT_STYLE = [{ c: '#e64980', s: '▲' }, { c: '#1c7ed6', s: '●' }, { c: '#f59f00', s: '■' }, { c: '#2f9e44', s: '◆' }];
  const MAGIC_TIPS = [
    'Prima di iniziare, metti sul tavolo solo quello che serve.',
    'Un pezzetto alla volta: il cervello ama i traguardi piccoli.',
    'Se ti distrai, va bene: respira e riparti dal punto in cui eri.'
  ];
  const KID_TOOL_ICON = {
    lessons: 'strumenti_icone/icona_le_mie_lezioni.png',
    review: 'strumenti_icone/icona_gioco_del_ripasso.png',
    missions: 'strumenti_icone/icona_sfide.png',
    mathlab: 'strumenti_icone/icona_laboratorio_numeri.png',
    buddy: 'strumenti_icone/icona_il_mio_drago.png',
    grammarlab: 'strumenti_icone/icona_laboratorio_analisi.png',
    walk: 'strumenti_icone/icona_studio_in_movimento.png',
    teach: 'strumenti_icone/icona_spiega_al_buddy.png',
    hand: 'strumenti_icone/icona_scrivo_a_mano.png',
    timer: 'strumenti_icone/icona_timer_magico.png',
    move: 'strumenti_icone/icona_pausa_movimento.png',
    calm: 'strumenti_icone/icona_angolo_calma.png',
    diary: 'strumenti_icone/icona_progressi_e_diario.png'
  };
  const KID_MOOD_ICON = {
    felice: 'umore/umore_1_felice.png',
    carico: 'umore/umore_2_carico.png',
    cosi: 'umore/umore_3_cosi_cosi.png',
    stanco: 'umore/umore_4_stanco.png',
    arrabbiato: 'umore/umore_5_arrabbiato.png'
  };
  const KID_STEP_ICON = {
    create: 'lezione/step_1_crea.png',
    study: 'lezione/step_2_studia.png',
    fix: 'lezione/step_3_fissa.png',
    check: 'lezione/step_4_verifica.png',
    review: 'lezione/step_5_ripasso.png'
  };
  const BUDDY_IMG = {
    drago: 'vs/chars/drago.webp', volpe: 'vs/chars/volpe.webp', panda: 'vs/chars/panda.webp',
    robot: 'vs/chars/robot.webp', unicorno: 'vs/chars/unicorno.webp', gatto: 'vs/chars/gatto.webp'
  };
  const STAGE_IMG = {
    drago:    { adult: 'vs/chars/drago-adulto.webp', maj: 'vs/chars/drago-adulto.webp' },
    unicorno: { adult: 'vs/chars/unicorno-adulto.webp', maj: 'vs/chars/unicorno-adulto.webp' }
  };
  const MOOD_TIP = {
    felice: { t: 'Che bello. Con questa energia buona facciamo una missione?', s: 'missions' },
    carico: { t: 'Hai tanta energia. Prima la scarichiamo con una pausa movimento, poi si parte.', s: 'move' },
    cosi: { t: 'Va bene così. Iniziamo con qualcosa di facile: il gioco del ripasso.', s: 'review' },
    stanco: { t: 'Capito. Oggi facciamo pezzetti piccolissimi e un timer corto da 5 minuti.', s: 'timer' },
    arrabbiato: { t: 'Succede a tutti. Andiamo un momento nell\'angolo calma, poi decidi tu.', s: 'calm' }
  };
  const QUEST_ARCS = {
    matematica: {
      id: 'matematica', ico: '🔢', title: 'Il Regno dei Numeri',
      blurb: 'Salva il regno dalle equazioni ribelli.',
      chapters: [
        { title: 'Il ponte spezzato', need: 1, story: 'Un ponte di numeri si è spezzato. Completa una lezione di matematica per riparare la prima travatura.' },
        { title: 'La torre delle operazioni', need: 2, story: 'Nella torre le operazioni si sono mescolate. Studia ancora per rimettere in ordine addizioni e moltiplicazioni.' },
        { title: 'Il drago delle frazioni', need: 2, story: 'Il drago custodisce il tesoro delle frazioni. Un’altra lezione e lo fai addormentare con la logica.' },
        { title: 'La corona del re', need: 2, story: 'Ultima prova: completa le lezioni e riconsegna la corona al re dei Numeri. Il regno è salvo!' }
      ]
    },
    scienze: {
      id: 'scienze', ico: '🔬', title: 'Laboratorio Segreto',
      blurb: 'Scopri i misteri della natura nel laboratorio nascosto.',
      chapters: [
        { title: 'La porta fluorescente', need: 1, story: 'Una porta fluorescente si apre solo a chi osserva la natura. Completa una lezione di scienze per entrare.' },
        { title: 'Le cellule parlanti', need: 2, story: 'Le cellule hanno un messaggio. Studia per decifrarlo e avanzare nel laboratorio.' },
        { title: 'La tempesta di atomi', need: 2, story: 'Gli atomi danzano in una tempesta. Porta ordine con un’altra lezione.' },
        { title: 'Il cristallo della vita', need: 2, story: 'Raggiungi il cristallo: ultima lezione e il laboratorio rivela il suo segreto.' }
      ]
    },
    storia: {
      id: 'storia', ico: '🏺', title: 'Viaggio nel Tempo',
      blurb: 'Ripara la macchina del tempo e salva il passato.',
      chapters: [
        { title: 'L’ingranaggio antico', need: 1, story: 'Manca un ingranaggio. Completa una lezione di storia per farlo girare di nuovo.' },
        { title: 'Il mercato romano', need: 2, story: 'Sei nel mercato antico. Studia per capire le regole e non restare bloccato nel passato.' },
        { title: 'La lettera del re', need: 2, story: 'Una lettera cambia la storia. Un’altra lezione e la consegni al momento giusto.' },
        { title: 'Il ritorno a casa', need: 2, story: 'Ultima lezione: la macchina del tempo ti riporta al presente. Missione compiuta!' }
      ]
    },
    italiano: {
      id: 'italiano', ico: '📖', title: 'La Biblioteca Incantata',
      blurb: 'Le parole sono scappate dai libri: riportale a casa.',
      chapters: [
        { title: 'Le lettere sparse', need: 1, story: 'Le lettere volano via. Completa una lezione di italiano per catturarne un gruppo.' },
        { title: 'La frase spezzata', need: 2, story: 'Una frase è spezzata a metà. Studia per ricomporla e aprire il corridoio successivo.' },
        { title: 'Il mostro dei refusi', need: 2, story: 'Un mostro mangia le parole sbagliate. Un’altra lezione e lo sconfiggi con la precisione.' },
        { title: 'Il libro d’oro', need: 2, story: 'Ultima lezione: il libro d’oro si apre e la biblioteca torna a brillare.' }
      ]
    },
    geografia: {
      id: 'geografia', ico: '🌍', title: 'Mappa del Mondo Perduta',
      blurb: 'Ricompone la mappa e salva i viaggiatori dispersi.',
      chapters: [
        { title: 'Il pezzo d’Europa', need: 1, story: 'Manca un pezzo d’Europa. Completa una lezione di geografia per ritrovarlo.' },
        { title: 'I venti confusi', need: 2, story: 'I venti hanno mescolato i continenti. Studia per rimetterli al posto giusto.' },
        { title: 'Il fiume nascosto', need: 2, story: 'Un fiume ha cambiato corso. Un’altra lezione e lo riporti sulla mappa.' },
        { title: 'La bussola d’oro', need: 2, story: 'Ultima lezione: la bussola punta a casa. La mappa è completa!' }
      ]
    },
    inglese: {
      id: 'inglese', ico: '🇬🇧', title: 'Missione Word Island',
      blurb: 'Raccogli le parole inglesi sparse sull’isola.',
      chapters: [
        { title: 'La spiaggia delle parole', need: 1, story: 'Parole inglesi sulla spiaggia. Completa una lezione di inglese per raccoglierne alcune.' },
        { title: 'Il ponte dei verbi', need: 2, story: 'Il ponte si attiva solo con i verbi giusti. Studia per attraversarlo.' },
        { title: 'La grotta dei dialoghi', need: 2, story: 'Nella grotta si parla solo inglese. Un’altra lezione e ne esci da campione.' },
        { title: 'Il faro del vocabolario', need: 2, story: 'Ultima lezione: il faro si accende e l’isola è salva.' }
      ]
    },
    altro: {
      id: 'altro', ico: '⭐', title: 'Avventura dello Studioso',
      blurb: 'Una missione per ogni materia: diventa un eroe dello studio.',
      chapters: [
        { title: 'Il primo sigillo', need: 1, story: 'Il primo sigillo si apre studiando. Completa una lezione qualsiasi.' },
        { title: 'Il sentiero dei libri', need: 2, story: 'Il sentiero si allunga. Continua a studiare per avanzare.' },
        { title: 'La prova del focus', need: 2, story: 'Concentrazione: un’altra lezione e superi la prova.' },
        { title: 'La stella del sapere', need: 2, story: 'Ultima lezione: la stella del sapere è tua!' }
      ]
    }
  };
  const KPATH = { create: ['📸', 'Crea'], study: ['🦉', 'Studia'], map: ['🗺️', 'Mappa'], fix: ['✍️', 'Fissa'], check: ['🎯', 'Verifica'], review: ['🃏', 'Ripasso'] };
  const KNEXT = { tutor: '🦉', map: '🗺️', cards: '🃏', quiz: '🎯', hand: '✍️', 'hand-summary': '✍️', 'hand-map': '✍️', mkcards: '🃏' };
  const GAL_B = { drago: [265, 'coraggioso'], volpe: [25, 'furba'], panda: [160, 'tranquillo'], robot: [205, 'preciso'], unicorno: [320, 'magico'], gatto: [45, 'coccolone'] };
  const GAL_T = { gufo: 35, roby: 205, micio: 45, dino: 140, astro: 250, luna: 330, leo: 215 };
  const THERMO = ['#69db7c', '#a9e34b', '#ffd43b', '#ffa94d', '#ff6b6b'];
  const ROUTINE_SUG = [['🎒', 'Prepara lo zaino per domani'], ['📖', 'Leggi 10 minuti'], ['✖️', 'Ripassa le tabelline'], ['🧹', 'Metti in ordine la scrivania'], ['🦷', 'Lavati i denti'], ['🛏️', 'Prepara i vestiti per domani']];
  window.VSKidsData = { BUDDIES, BUD_LINE, COLORS, STAGES, MOODS, PRAISE, RETRY, MOVES, STRATS, STEPS, OPT_STYLE, MAGIC_TIPS, KID_TOOL_ICON, KID_MOOD_ICON, KID_STEP_ICON, BUDDY_IMG, STAGE_IMG, MOOD_TIP, QUEST_ARCS, KPATH, KNEXT, GAL_B, GAL_T, THERMO, ROUTINE_SUG };
})();
