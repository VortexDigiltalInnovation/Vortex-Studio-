/* Vortex Study — dati dello Scanner (dizionario materie, aneddoti, curiosità, stopword).
   Estratti da scanner.js nella 1.0.44: puro dato, nessuna dipendenza. Va caricato PRIMA di scanner.js. */
(function () {
  // ------------------------------------------------------------------
  // Dizionario materie
  // ------------------------------------------------------------------
  const SUBJECTS = {
    storia: { name: 'Storia', icon: '🏛️', kw: ['impero','imperator','guerra','guerre','battaglia','secolo','secoli','dinastia','rivoluzion','romani','roma','greci','egizi','egitto','faraon','medioevo','medievale','feudal','vassall','papa','crociat','trattato','regno','re ','sovrano','colonie','coloniz','repubblica','senato','esercito','conquist','a.c.','d.c.','civiltà','barbari','rinasciment','risorgimento','fascis','nazis','mondiale','napoleone','monarchia','assolutismo','sumeri','babilones','fenici','etruschi','longobardi','carlo magno','unità d\'italia','garibaldi','industriale','borghesia','nobili','clero'] },
    geografia: { name: 'Geografia', icon: '🌍', kw: ['clima','climatic','territorio','regione','regioni','fiume','fiumi','montagn','pianura','pianure','collin','popolazione','confin','capitale','continent','oceano','mare ','mari ','latitudine','longitudine','abitanti','agricoltura','industria','turismo','catena montuosa','lago','laghi','coste','costa','provinc','penisola','isola','isole','europa','africa','asia','america','oceania','emisfero','equatore','meridian','paralleli','carta geografica','densità','città','metropol','alpi','appennin'] },
    scienze: { name: 'Scienze', icon: '🧬', kw: ['cellul','organism','pianta','piante','animal','specie','dna','ecosistem','fotosintesi','apparato','organo','organi','tessut','batteri','virus','evoluzion','sangue','cuore','respira','digest','minerali','rocce','roccia','vulcan','terremot','nutriment','vertebrat','invertebrat','mammifer','rettil','anfibi','uccelli','pesci','clorofilla','radici','foglie','semi','fiore','vegetal','muscol','scheletro','ossa','sistema nervoso','cervello','genetic','cromosom','nucleo','membrana','biologia','habitat','catena alimentare','atmosfera','idrosfera'] },
    matematica: { name: 'Matematica', icon: '📐', kw: ['numero','numeri','equazion','frazion','somma','prodotto','divisione','moltiplic','sottrazion','addizion','calcol','triangol','angol','area','perimetro','teorema','geometri','poligon','cerchio','circonferenza','raggio','diametr','potenz','radice','espression','insiem','multipl','divisor','percentual','proporzion','funzion','grafico','risolvi','calcola','quadrato','rettangolo','rombo','trapezio','lato','lati','cateto','ipotenusa','pitagora','m.c.m','m.c.d','numeratore','denominatore','decimal','intero','interi','pari','dispari','primo','primi','problema','dati','soluzione','volume','solido','cubo','piramide','cilindro'] },
    fisica: { name: 'Fisica', icon: '⚛️', kw: ['forza','forze','velocità','accelerazion','massa','peso','newton','gravità','gravitazion','moto','pressione','temperatura','calore','joule','watt','elettric','magnet','onda','onde','luce','suono','attrito','leva','energia cinetica','energia potenziale','lavoro','potenza','vettore','grandezza','misura','unità di misura','corrente','circuito','resistenza','ottica','dinamica','cinematica','galileo','einstein'] },
    chimica: { name: 'Chimica', icon: '🧪', kw: ['elemento','elementi','composto','composti','reazion','molecol','atomo','atomi','atomic','elettron','proton','neutron','legame','legami','acido','acidi','basi','ph','ossigeno','idrogeno','carbonio','azoto','tavola periodica','mole','soluzion','miscugl','sostanza','sostanze','stato fisico','solido','liquido','gassoso','ossidazion','sali','ione','ioni','valenza','mendeleev','formula chimica'] },
    italiano: { name: 'Italiano · Grammatica', icon: '✏️', kw: ['verbo','verbi','nome','nomi','aggettiv','pronome','pronomi','articolo','articoli','soggetto','predicato','complemento','congiunzion','preposizion','avverbi','sillab','frase','frasi','proposizion','analisi logica','analisi grammaticale','analisi del periodo','coniugazion','indicativo','congiuntivo','condizionale','imperativo','infinito','participio','gerundio','singolare','plurale','maschile','femminile','sinonim','contrari','ortografia','accento','apostrofo','punteggiatura','lessico','sottolinea','completa','coniuga','trasitiv','intransitiv'] },
    letteratura: { name: 'Italiano · Letteratura ed Epica', icon: '📚', kw: ['poeta','poesia','poesie','romanzo','autore','scrittore','scrittrice','versi','verso','strofa','strofe','rima','rime','narratore','personaggi','personaggio','protagonista','racconto','fiaba','favola','mito','miti','epica','eroe','eroi','odissea','iliade','eneide','ulisse','achille','enea','omero','virgilio','dante','commedia','inferno','canto','metafora','similitudine','novella','sonetto','leopardi','manzoni','petrarca','boccaccio','pascoli','ungaretti','antologia','testo narrativo','testo poetico','figure retoriche','parafrasi','sequenze','fabula','intreccio'] },
    inglese: { name: 'Inglese', icon: '🇬🇧', kw: [' the ',' and ',' is ',' are ',' you ',' what ',' this ',' with ',' have ',' has ',' they ',' she ',' he ',' was ',' were ',' do ',' does ','present simple','present continuous','past simple','grammar','vocabulary','listening','reading','exercise','complete the','read and','unit ','english'] },
    arte: { name: 'Arte e Immagine', icon: '🎨', kw: ['pittore','pittura','dipinto','dipinti','quadro','affresco','affreschi','scultura','scultore','architettura','architetto','colore','colori','prospettiva','tela','stile','opera d\'arte','gotico','barocco','romanico','rinascimentale','museo','tempio','colonne','colonna','capitello','mosaico','impressionis','leonardo','michelangelo','raffaello','giotto','caravaggio','chiaroscuro','composizione','ritratto','paesaggio','natura morta'] },
    musica: { name: 'Musica', icon: '🎵', kw: ['nota','note musicali','pentagramma','ritmo','melodia','strumento','strumenti','compositore','sinfonia','chiave di violino','chiave di sol','accordo','orchestra','battuta','armonia','opera lirica','mozart','beethoven','bach','verdi','pianoforte','violino','flauto','semiminima','minima','croma','semibreve','pausa','timbro','intensità','altezza del suono'] },
    tecnologia: { name: 'Tecnologia', icon: '⚙️', kw: ['materiali','materiale','legno','metalli','plastica','carta','vetro','fibre tessili','energia rinnovabil','fonti energetiche','centrale','macchina','macchine','motore','disegno tecnico','proiezioni ortogonali','produzione','riciclo','raccolta differenziata','computer','informatica','hardware','software','internet','rete','algoritmo','robot','ciclo produttivo','alimenti','conservazione'] },
    filosofia: { name: 'Filosofia', icon: '🦉', kw: ['filosofo','filosofi','filosofia','pensiero','essere','anima','ragione','verità','conoscenza','etica','socrate','platone','aristotele','kant','logica','metafisica','presocratici','talete','eraclito','parmenide','sofisti','idee','virtù','dialettica','cartesio','hegel'] },
    civica: { name: 'Educazione Civica', icon: '⚖️', kw: ['costituzione','diritti','doveri','cittadin','legge','leggi','parlamento','governo','democrazia','voto','comune','stato italiano','presidente della repubblica','unione europea','onu','legalità','cittadinanza','sostenibilità','agenda 2030','rispetto','regole'] },
    religione: { name: 'Religione', icon: '🕊️', kw: ['dio','bibbia','gesù','chiesa','profeta','profeti','vangelo','vangeli','fede','apostol','religion','preghiera','sacramenti','antico testamento','nuovo testamento','mosè','abramo','islam','ebraismo','cristianesimo','buddismo','santo','santi','parabola'] },
    latino: { name: 'Latino', icon: '🏺', kw: ['declinazion','nominativo','genitivo','dativo','accusativo','ablativo','vocativo','latino','latina','rosa rosae','traduci','paradigma','desinenz','tema','prima declinazione','seconda declinazione','perfetto','supino','est ','sunt ','puella','agricola'] }
  };

  // ------------------------------------------------------------------
  // Banca aneddoti per materia (verificati) + curiosità legate a parole chiave
  // ------------------------------------------------------------------
  const ANECDOTES = {
    storia: [
      { k: ['napoleon','francia','rivoluzion','ottocento'], t: 'Napoleone non era basso', x: 'Era alto circa 1,69 m, nella media dell\'epoca. Il mito nacque dalla confusione tra pollici francesi e inglesi e dalle vignette della propaganda britannica.' },
      { k: ['coloni','britannic','africa','ottocento','imperialis'], t: 'La guerra più breve della storia', x: 'Nel 1896 la guerra tra Regno Unito e Zanzibar durò meno di un\'ora: circa 38-45 minuti prima della resa.' },
      { k: ['greci','grecia','persian','atene','maratona'], t: 'La corsa di Maratona', x: 'Secondo la leggenda, nel 490 a.C. il messaggero Fidippide corse da Maratona ad Atene, circa 40 km, per annunciare la vittoria sui Persiani: da qui nasce la gara della maratona.' },
      { k: ['carlo magno','franchi','medioevo','sacro romano'], t: 'L\'imperatore che si esercitava a scrivere', x: 'Il biografo Eginardo racconta che Carlo Magno teneva tavolette sotto il cuscino per esercitarsi a scrivere, ma iniziò troppo tardi e con scarsi risultati.' },
      { k: ['egizi','egitto','scrib','geroglific'], t: 'Il segreto dei geroglifici', x: 'Per secoli nessuno seppe leggere i geroglifici. Nel 1822 Jean-François Champollion li decifrò grazie alla Stele di Rosetta, che riportava lo stesso testo in geroglifico, demotico e greco.' },
      { k: ['egizi','egitto','piramid','faraon','cleopatra','nilo'], t: 'Cleopatra e la Luna', x: 'Cleopatra visse più vicina nel tempo allo sbarco sulla Luna (1969) che alla costruzione della Grande Piramide di Giza (circa 2560 a.C.).' },
      { k: ['romani','roma','impero','imperator'], t: '"Pecunia non olet"', x: 'L\'imperatore Vespasiano tassò l\'urina raccolta nei bagni pubblici (serviva ai tintori). Al figlio che protestava rispose: "il denaro non puzza".' }
    ],
    geografia: [
      { t: 'Il paese dei laghi', x: 'Il Canada ospita più laghi di quasi tutti gli altri paesi del mondo messi insieme: circa il 60% dei laghi del pianeta.' },
      { t: 'Undici fusi orari', x: 'La Russia è così estesa da attraversare 11 fusi orari: quando a Mosca è sera, sulla costa del Pacifico è già il mattino dopo.' },
      { t: 'Due Stati dentro l\'Italia', x: 'Nel territorio italiano si trovano due Stati indipendenti: la Repubblica di San Marino e la Città del Vaticano.' },
      { t: 'Più profondo dell\'Everest', x: 'La Fossa delle Marianne scende a circa 11 km di profondità: se ci mettessimo dentro l\'Everest (8.849 m), la sua vetta resterebbe sott\'acqua.' }
    ],
    scienze: [
      { k: ['batteri','antibiotic','malatti','muffe'], t: 'Una scoperta nata dal disordine', x: 'Nel 1928 Alexander Fleming tornò dalle vacanze e trovò una piastra contaminata da una muffa che uccideva i batteri: era la penicillina, il primo antibiotico.' },
      { k: ['dna','cellul','genetic'], t: 'Due metri in ogni cellula', x: 'Se srotolassimo il DNA contenuto in una sola cellula umana, sarebbe lungo circa 2 metri.' },
      { k: ['invertebrat','molluschi','cuore','sangue'], t: 'Tre cuori e sangue blu', x: 'Il polpo ha tre cuori e sangue blu, perché trasporta l\'ossigeno con l\'emocianina, una proteina a base di rame.' },
      { t: 'Non siamo mai soli', x: 'Nel nostro corpo vivono più o meno tante cellule batteriche quante sono le nostre cellule umane, soprattutto nell\'intestino.' }
    ],
    matematica: [
      { k: ['somma','addizion','numeri'], t: 'Il piccolo Gauss', x: 'Si racconta che il maestro chiese di sommare i numeri da 1 a 100. Gauss, bambino, notò che 1+100, 2+99, ... fanno sempre 101: 50 coppie × 101 = 5050, in pochi secondi.' },
      { t: 'Chi ha inventato il segno "="', x: 'Il gallese Robert Recorde nel 1557, perché "nessuna cosa può essere più uguale di due linee parallele".' },
      { t: 'Lo zero arriva in Europa', x: 'Fu Leonardo Fibonacci, con il Liber Abaci del 1202, a diffondere in Europa le cifre indo-arabe e lo zero.' },
      { t: 'Pi greco infinito', x: 'Pi greco ha infinite cifre decimali senza ripetizioni: i computer ne hanno calcolate oltre 100.000 miliardi.' }
    ],
    fisica: [
      { t: 'La mela di Newton', x: 'Fu lo stesso Newton, ormai anziano, a raccontare che l\'idea della gravitazione gli venne osservando una mela cadere nel giardino di casa.' },
      { t: 'Luce di 8 minuti fa', x: 'La luce del Sole impiega circa 8 minuti e 20 secondi per raggiungere la Terra: vediamo il Sole com\'era qualche minuto prima.' },
      { t: 'Il Nobel di Einstein', x: 'Einstein vinse il Nobel nel 1921 non per la relatività, ma per la spiegazione dell\'effetto fotoelettrico.' },
      { t: 'Leggeri sulla Luna', x: 'Sulla Luna la gravità è circa un sesto di quella terrestre: chi pesa 60 kg sulla bilancia ne segnerebbe circa 10.' }
    ],
    chimica: [
      { t: 'Le caselle vuote di Mendeleev', x: 'Mendeleev lasciò spazi vuoti nella sua tavola periodica, prevedendo elementi non ancora scoperti come il gallio e il germanio. Aveva ragione.' },
      { t: 'Scoperto prima nel Sole', x: 'L\'elio fu individuato nel 1868 osservando la luce del Sole, molti anni prima di essere trovato sulla Terra. Il nome viene dal greco hélios, sole.' },
      { t: 'L\'oro è incredibilmente malleabile', x: 'Un solo grammo d\'oro può essere battuto in una lamina sottilissima di circa un metro quadrato.' }
    ],
    italiano: [
      { t: 'Ciao, il saluto dello schiavo', x: 'La parola "ciao" deriva dal veneziano "s-ciào", cioè "(sono vostro) schiavo", una formula di cortesia.' },
      { t: 'Una parola lunghissima', x: '"Precipitevolissimevolmente" ha 26 lettere ed è spesso citata come una delle parole più lunghe della lingua italiana.' },
      { t: 'Perché si chiama Accademia della Crusca', x: 'Fondata a Firenze nel 1583, prende il nome dalla crusca, lo scarto della farina: voleva separare la lingua "buona" da quella scorretta.' }
    ],
    letteratura: [
      { k: ['dante','commedia','inferno'], t: 'Divina, ma non per Dante', x: 'Dante intitolò il suo poema semplicemente "Commedia". L\'aggettivo "Divina" lo usò Boccaccio e comparve nel titolo solo in un\'edizione del 1555.' },
      { k: ['manzoni','promessi'], t: 'Panni sciacquati in Arno', x: 'Manzoni andò a Firenze per "risciacquare i panni in Arno": riscrisse I promessi sposi nel fiorentino colto per renderli comprensibili a tutti gli italiani.' },
      { k: ['leopardi'], t: 'Studio matto e disperatissimo', x: 'Leopardi passò circa sette anni chiuso nella biblioteca paterna di Recanati, imparando da solo greco, latino ed ebraico.' },
      { k: ['omero','iliade','odissea','epica'], t: 'Omero è esistito?', x: 'Non sappiamo con certezza se Omero sia davvero esistito: è la famosa "questione omerica", dibattuta da secoli.' }
    ],
    inglese: [
      { t: 'Una frase con tutto l\'alfabeto', x: '"The quick brown fox jumps over the lazy dog" contiene tutte le 26 lettere dell\'alfabeto inglese.' },
      { t: 'La parola con più significati', x: '"Set" è considerata una delle parole inglesi con più significati: l\'Oxford English Dictionary ne elenca centinaia.' },
      { t: 'Le parole di Shakespeare', x: 'Shakespeare è indicato come primo autore conosciuto di molte parole ed espressioni inglesi, come "eyeball" e "break the ice".' }
    ],
    arte: [
      { t: 'Il furto della Gioconda', x: 'Nel 1911 la Gioconda fu rubata dal Louvre dall\'italiano Vincenzo Peruggia. Fu ritrovata a Firenze nel 1913: il furto la rese ancora più famosa.' },
      { t: 'Michelangelo non era sdraiato', x: 'Per affrescare la volta della Cappella Sistina (1508-1512) Michelangelo lavorava in piedi su un ponteggio, piegato all\'indietro, non sdraiato.' },
      { t: 'Il pittore che non vendeva', x: 'Van Gogh, oggi tra i pittori più amati, in vita vendette pochissimi quadri: si cita spesso "Il vigneto rosso".' }
    ],
    musica: [
      { t: 'Le note vengono da un inno', x: 'Guido d\'Arezzo diede i nomi alle note (ut-re-mi-fa-sol-la) usando le prime sillabe dei versi di un inno a San Giovanni. L\'"ut" divenne poi "do".' },
      { t: 'La Nona di un compositore sordo', x: 'Beethoven compose la Nona Sinfonia quando era ormai quasi completamente sordo.' },
      { t: 'Un bambino prodigio', x: 'Mozart componeva brevi pezzi già a 5 anni e a 6 si esibiva nelle corti d\'Europa.' }
    ],
    tecnologia: [
      { t: 'Il primo "bug"', x: 'Nel 1947 il gruppo di Grace Hopper trovò una vera falena dentro il computer Harvard Mark II: la incollarono sul registro come "primo caso di bug trovato".' },
      { t: 'Vetro all\'infinito', x: 'Il vetro si può riciclare infinite volte senza perdere qualità.' },
      { t: 'Lattine velocissime', x: 'Una lattina di alluminio riciclata può tornare sugli scaffali come lattina nuova in circa 60 giorni.' }
    ],
    filosofia: [
      { t: 'Il filosofo che non scrisse nulla', x: 'Socrate non lasciò scritti: conosciamo il suo pensiero soprattutto grazie ai dialoghi di Platone e alle opere di Senofonte.' },
      { t: 'Spostati, mi copri il sole', x: 'Si racconta che Alessandro Magno chiese a Diogene cosa potesse fare per lui. Il filosofo rispose: "Spostati, mi stai coprendo il sole".' },
      { t: 'Talete e l\'eclissi', x: 'Secondo Erodoto, Talete predisse l\'eclissi di Sole del 585 a.C.' }
    ],
    civica: [
      { t: 'Il primo voto delle donne', x: 'Nel 1946 le donne italiane votarono per la prima volta a livello nazionale, al referendum del 2 giugno tra monarchia e repubblica.' },
      { t: 'Una Costituzione del 1948', x: 'La Costituzione italiana è entrata in vigore il 1° gennaio 1948: ha 139 articoli e 18 disposizioni transitorie e finali.' }
    ],
    religione: [
      { t: 'Il libro più tradotto', x: 'La Bibbia è il libro più tradotto al mondo: esiste completa in oltre 700 lingue.' },
      { t: 'Un calendario sfasato', x: 'Il monaco Dionigi il Piccolo calcolò l\'anno 1, ma probabilmente sbagliò di qualche anno: oggi molti studiosi collocano la nascita di Gesù tra il 7 e il 4 a.C.' }
    ],
    latino: [
      { t: 'Pagati con il sale?', x: 'La parola "salario" viene dal latino "salarium", legato al sale (sal): secondo la tradizione, una parte della paga dei soldati serviva a comprarlo.' },
      { t: 'Una lingua ancora ufficiale', x: 'Il latino è ancora una lingua ufficiale della Città del Vaticano: c\'è perfino un bancomat con le istruzioni in latino.' },
      { t: 'SPQR', x: 'La sigla SPQR significa "Senatus Populusque Romanus", il Senato e il popolo romano: si legge ancora oggi sui tombini di Roma.' }
    ]
  };

  const TOPIC_CURIOSITIES = [
    { k: ['fotosintesi','clorofill','ossigeno'], x: 'Circa la metà dell\'ossigeno che respiriamo è prodotta non dagli alberi, ma dal fitoplancton, microscopiche alghe che vivono negli oceani.' },
    { k: ['cellul'], x: 'Il corpo umano è formato da circa 37.000 miliardi di cellule, e ogni secondo milioni di esse vengono sostituite.' },
    { k: ['dna','genetic','cromosom'], x: 'Il DNA di due persone qualsiasi è identico per circa il 99,9%: le differenze che ci rendono unici stanno nello 0,1%.' },
    { k: ['pianet','sistema solare','venere','giove','saturno'], x: 'Su Venere un giorno (243 giorni terrestri) dura più di un suo anno (225 giorni terrestri).' },
    { k: ['luna'], x: 'La Luna si allontana dalla Terra di circa 3,8 cm ogni anno.' },
    { k: ['romani','roma','impero romano'], x: 'I Romani costruirono una rete di oltre 80.000 km di strade lastricate: alcune, come la via Appia, si percorrono ancora oggi.' },
    { k: ['egizi','egitto','piramid','faraon'], x: 'La Grande Piramide di Giza è rimasta l\'edificio più alto costruito dall\'uomo per circa 3.800 anni.' },
    { k: ['greci','grecia','olimpi'], x: 'Le prime Olimpiadi documentate si svolsero nel 776 a.C.: durante i giochi si proclamava una tregua sacra tra le città greche.' },
    { k: ['medioevo','medievale','feudal','castell'], x: 'Nel Medioevo le persone istruite sapevano benissimo che la Terra è sferica: il mito della "Terra piatta medievale" nacque nell\'Ottocento.' },
    { k: ['rivoluzione francese','bastiglia','1789'], x: 'Il 14 luglio 1789, quando fu assaltata, la Bastiglia conteneva soltanto sette prigionieri.' },
    { k: ['prima guerra mondiale','1914','trincea'], x: 'Nel Natale del 1914 soldati inglesi e tedeschi in alcune zone del fronte smisero di combattere, si scambiarono doni e cantarono insieme: è la "tregua di Natale".' },
    { k: ['seconda guerra mondiale','1939','1945'], x: 'Durante la Seconda guerra mondiale i matematici di Bletchley Park, tra cui Alan Turing, decifrarono i messaggi della macchina Enigma.' },
    { k: ['dante','commedia','inferno'], x: 'Dante fu condannato all\'esilio da Firenze nel 1302 e non vi fece mai più ritorno: morì a Ravenna nel 1321.' },
    { k: ['vulcan','etna','vesuvio'], x: 'L\'Etna è il vulcano attivo più alto d\'Europa ed è uno dei più attivi del mondo.' },
    { k: ['terremot','sismic'], x: 'Ogni anno nel mondo si registrano circa mezzo milione di terremoti, ma solo circa 100.000 sono abbastanza forti da essere avvertiti.' },
    { k: ['cuore','sangue','circolazion'], x: 'Il cuore di un adulto batte circa 100.000 volte al giorno, e i suoi vasi sanguigni messi in fila misurerebbero circa 100.000 km.' },
    { k: ['acqua','ghiaccio'], x: 'L\'acqua è una delle poche sostanze il cui stato solido galleggia sul liquido: per questo i laghi ghiacciano in superficie e i pesci sopravvivono sotto.' },
    { k: ['pitagora','triangol','ipotenusa','cateto'], x: 'Il "teorema di Pitagora" era già usato dai Babilonesi più di mille anni prima di Pitagora, come mostra la tavoletta Plimpton 322.' },
    { k: ['leopardi'], x: 'Leopardi era molto goloso: a Napoli amava i gelati e i sorbetti delle botteghe vicino a casa.' },
    { k: ['ulisse','odissea'], x: 'Il viaggio di ritorno di Ulisse a Itaca dura dieci anni, tanti quanti era durata la guerra di Troia.' },
    { k: ['leonardo'], x: 'Leonardo da Vinci scriveva spesso al contrario, da destra a sinistra: i suoi appunti si leggono facilmente con uno specchio.' },
    { k: ['frazion'], x: 'Gli antichi Egizi usavano quasi solo frazioni con numeratore 1 (come 1/2, 1/3, 1/4): le chiamiamo ancora oggi "frazioni egizie".' },
    { k: ['atomo','atomi'], x: 'Un atomo è quasi tutto vuoto: se il nucleo fosse grande come una pallina al centro di uno stadio, gli elettroni girerebbero intorno alle tribune.' }
  ];

  const STOPWORDS = new Set(('a ad al allo alla ai agli alle anche avere ha hanno abbiamo aveva avevano c che chi ci con contro cui da dal dallo dalla dai dagli dalle degli dei del dell della delle dello di dove e è ed era erano essere essi fra gli ha i il in io la le lei li lo loro lui ma mi mio ne negli nei nel nell nella nelle nello noi non nostro o per perché più poi quale quali quando quanto quella quelle quelli quello questa queste questi questo se sei si sia siamo sono su sua sue sui sul sull sulla sulle sullo suo suoi tra tu tutti tutto un una uno vi voi già molto molti molte ogni come così cosa fu furono stato stata stati state viene vengono essa esse egli ella può possono anche inoltre infatti quindi però mentre dopo prima sempre ancora tanto tanta tante tanti altro altri altra altre stesso stessa grande grandi nuovo nuova parte modo intorno circa verso sopra sotto dentro fuori presso lungo oltre insieme invece ecco tutte tutta quel spesso infine allora durante secondo erano aveva avevano essere questo the and of to is are in on for with').split(' '));
  window.VSScanData = { SUBJECTS, ANECDOTES, TOPIC_CURIOSITIES, STOPWORDS };
})();
