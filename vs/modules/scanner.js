/* Vortex Study v26 — modulo: Scanner OCR (refactor materia + multi-pagina), riconoscimento materia, creazione lezione */
/**
     * ============================================================================
     * 12. SCANNER OCR → RICONOSCIMENTO MATERIA → LEZIONE CON ANEDDOTI E QUIZ
     * ============================================================================
     * - OCR: Gemini Vision (se c'è la API key) oppure Tesseract.js nel browser (ita+eng)
     * - Materia: classificatore a parole chiave pesate + indizi strutturali (date, formule, inglese)
     * - Lezione: Gemini (JSON strutturato) oppure motore locale offline
     */
    (function setupScanner() {
      const LESSONS_KEY = 'algormind_lessons_v1';
      const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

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

      // ------------------------------------------------------------------
      // Stato scanner
      // ------------------------------------------------------------------
      const scan = { images: [], text: '', subjectKey: null, ranking: [], lesson: null, speaking: false };

      const $ = id => document.getElementById(id);
      const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const getApiKey = () => window.AlgorAI.effectiveKey();
      // v18.8: ordine di visualizzazione delle risposte, mescolato a ogni schermata (prima la giusta era quasi sempre la prima).
      // ord[posizione mostrata] = indice originale in q.options: i dati salvati e q.answer restano invariati. Vero/Falso resta fisso.
      const OPT_ORD = new WeakMap();
      window.AlgorMix = { order(q, fresh) {
        const n = q.options.length; let o = OPT_ORD.get(q);
        if (!o || o.length !== n || fresh) {
          o = Array.from({ length: n }, (_, i) => i);
          const vf = n === 2 && /^vero$/i.test(String(q.options[0]).trim()) && /^falso$/i.test(String(q.options[1]).trim());
          if (!vf) for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
          OPT_ORD.set(q, o);
        }
        return o;
      } };
      const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

      // Popola selettore materia
      const sel = $('subject-override');
      sel.innerHTML = Object.entries(SUBJECTS).map(([k, s]) => `<option value="${k}">${s.icon} ${s.name}</option>`).join('');

      // ------------------------------------------------------------------
      // Navigazione step
      // ------------------------------------------------------------------
      function goStep(n) {
        [1, 2, 3].forEach(i => $('scan-step-' + i).classList.toggle('active', i === n));
        $('scan-pane-1').style.display = n === 1 ? 'flex' : 'none';
        $('scan-pane-2').style.display = n === 2 ? 'flex' : 'none';
        $('scan-run-ocr').style.display = n === 1 ? '' : 'none';
        $('scan-make-lesson').style.display = n === 2 ? '' : 'none';
        $('scan-back').style.display = n === 2 ? '' : 'none';
        if (n === 2) { $('scan-topic').dataset.touched = ''; fillUnitPickers(sel.value); }
      }

      function openScanner() {
        goStep(1);
        renderRecent();
        $('modal-scan').classList.add('open');
      }
      function closeScanModal() {
        try { const m = $('modal-scan'); if (m) m.classList.remove('open'); } catch(e){window.VSLog&&VSLog.warn('scanner',e)}
      }

      // ------------------------------------------------------------------
      // Gestione immagini
      // ------------------------------------------------------------------
      function addFiles(files) {
        [...files].filter(f => f.type.startsWith('image/')).forEach(f => {
          const it = { file: f, url: URL.createObjectURL(f) };
          scan.images.push(it);
          loadImage(it.url).then(img => { it.warn = window.VSEnhance ? VSEnhance.check(img) : ''; if (it.warn && scan.images.includes(it)) { renderThumbs(); VSApp.toast(it.warn); } }).catch(() => {});
        });
        renderThumbs();
      }

      function renderThumbs() {
        const box = $('scan-thumbs');
        box.innerHTML = scan.images.map((im, i) => `
          <div class="scan-thumb"><img src="${im.preview || im.url}" alt="Pagina ${i + 1}" /><span class="pg">Pag. ${i + 1}${im.crop ? ' · ritagliata' : ''}${im.warn ? ' ⚠️' : ''}</span>
          <button data-rm="${i}" title="Rimuovi" aria-label="Rimuovi pagina ${i + 1}">✕</button>
          <button class="th-edit" data-ed="${i}" title="Ritaglia e ruota" aria-label="Ritaglia e ruota pagina ${i + 1}">✂ Ritaglia</button>
          ${scan.images.length > 1 ? `<span class="th-mv"><button type="button" data-mv="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Sposta la pagina ${i + 1} prima">◀</button><button type="button" data-mv="${i}" data-dir="1" ${i === scan.images.length - 1 ? 'disabled' : ''} aria-label="Sposta la pagina ${i + 1} dopo">▶</button></span>` : ''}</div>`).join('');
        // 41.5: l'ordine delle pagine è quello in cui le inserisci (e si può cambiare): è lo stesso in cui vengono lette e unite
        box.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => {
          const i = +b.dataset.mv, j = i + (+b.dataset.dir);
          if (j < 0 || j >= scan.images.length) return;
          const t = scan.images[i]; scan.images[i] = scan.images[j]; scan.images[j] = t; renderThumbs();
        }));
        box.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
          const i = +b.dataset.rm;
          URL.revokeObjectURL(scan.images[i].url);
          scan.images.splice(i, 1);
          renderThumbs();
        }));
        box.querySelectorAll('[data-ed]').forEach(b => b.addEventListener('click', () => openCropper(+b.dataset.ed)));
        $('scan-run-ocr').disabled = scan.images.length === 0;
        $('scan-run-ocr').textContent = scan.images.length > 1 ? `Riconosci testo (${scan.images.length} pagine)` : 'Riconosci testo';
        $('scan-tips').style.display = scan.images.length ? '' : 'none';
      }

      // ------------------------------------------------------------------
      // Ritaglio e rotazione della foto (per inquadrare solo il compito)
      // ------------------------------------------------------------------
      const crop = { i: -1, rot: 0, rect: null, img: null };
      async function openCropper(i) {
        const im = scan.images[i]; crop.i = i; crop.rot = im.rot || 0;
        crop.img = await loadImage(im.url);
        crop.rect = im.crop ? { ...im.crop } : { x: 0.04, y: 0.04, w: 0.92, h: 0.92 };
        $('scan-crop').classList.add('show'); drawCrop();
      }
      function cropCanvasSize() {
        const r = crop.rot % 180 ? [crop.img.height, crop.img.width] : [crop.img.width, crop.img.height];
        const box = $('crop-stage').getBoundingClientRect();
        const k = Math.min((box.width || 320) / r[0], (Math.max(240, box.height) || 400) / r[1]);
        return [Math.round(r[0] * k), Math.round(r[1] * k)];
      }
      function drawCrop() {
        const c = $('crop-canvas'), [W, H] = cropCanvasSize(); c.width = W; c.height = H;
        const ctx = c.getContext('2d'); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(crop.rot * Math.PI / 180);
        const dw = crop.rot % 180 ? H : W, dh = crop.rot % 180 ? W : H; ctx.drawImage(crop.img, -dw / 2, -dh / 2, dw, dh); ctx.restore();
        const r = crop.rect, f = $('crop-frame');
        f.style.left = (c.offsetLeft + r.x * W) + 'px'; f.style.top = (c.offsetTop + r.y * H) + 'px';
        f.style.width = (r.w * W) + 'px'; f.style.height = (r.h * H) + 'px';
      }
      (function wireCropper() {
        let drag = null;
        const frame = $('crop-frame');
        frame.addEventListener('pointerdown', e => {
          e.preventDefault(); frame.setPointerCapture(e.pointerId);
          drag = { mode: e.target.dataset.h || 'move', x: e.clientX, y: e.clientY, r: { ...crop.rect } };
        });
        frame.addEventListener('pointermove', e => {
          if (!drag) return;
          const c = $('crop-canvas'), dx = (e.clientX - drag.x) / c.width, dy = (e.clientY - drag.y) / c.height, r = { ...drag.r }, m = drag.mode, min = 0.08;
          if (m === 'move') { r.x = Math.min(1 - r.w, Math.max(0, r.x + dx)); r.y = Math.min(1 - r.h, Math.max(0, r.y + dy)); }
          else {
            if (m.includes('w')) { const nx = Math.min(r.x + r.w - min, Math.max(0, r.x + dx)); r.w += r.x - nx; r.x = nx; }
            if (m.includes('e')) r.w = Math.min(1 - r.x, Math.max(min, r.w + dx));
            if (m.includes('n')) { const ny = Math.min(r.y + r.h - min, Math.max(0, r.y + dy)); r.h += r.y - ny; r.y = ny; }
            if (m.includes('s')) r.h = Math.min(1 - r.y, Math.max(min, r.h + dy));
          }
          crop.rect = r; drawCrop();
        });
        const end = () => { drag = null; };
        frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);
        $('crop-rot-l').onclick = () => { crop.rot = (crop.rot + 270) % 360; crop.rect = { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }; drawCrop(); };
        $('crop-rot-r').onclick = () => { crop.rot = (crop.rot + 90) % 360; crop.rect = { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }; drawCrop(); };
        $('crop-reset').onclick = () => { crop.rect = { x: 0, y: 0, w: 1, h: 1 }; drawCrop(); };
        $('crop-cancel').onclick = () => $('scan-crop').classList.remove('show');
        $('crop-apply').onclick = () => {
          const im = scan.images[crop.i]; im.rot = crop.rot;
          const r = crop.rect; im.crop = (r.w > 0.985 && r.h > 0.985) ? null : r;
          $('scan-crop').classList.remove('show');
          sourceImage(im).then(src => {
            const k = Math.min(1, 240 / Math.max(src.width, src.height)), c = document.createElement('canvas');
            c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
            im.preview = c.toDataURL('image/jpeg', 0.8); renderThumbs();
          });
        };
        window.addEventListener('resize', () => { if ($('scan-crop').classList.contains('show')) drawCrop(); });
      })();
      // Foto con rotazione e ritaglio applicati
      async function sourceImage(im) {
        const img = await loadImage(im.url);
        const rot = im.rot || 0;
        if (!rot && !im.crop) return img;
        const W0 = rot % 180 ? img.height : img.width, H0 = rot % 180 ? img.width : img.height;
        const r = im.crop || { x: 0, y: 0, w: 1, h: 1 };
        const c = document.createElement('canvas'); c.width = Math.round(W0 * r.w); c.height = Math.round(H0 * r.h);
        const ctx = c.getContext('2d'); ctx.translate(-r.x * W0, -r.y * H0); ctx.translate(W0 / 2, H0 / 2); ctx.rotate(rot * Math.PI / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        return c;
      }

      function loadImage(url) {
        return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = url; });
      }

      // ------------------------------------------------------------------
      // Pre-elaborazione OCR avanzata (tutto nel browser, senza librerie):
      // 1) rimozione ombre e luce non uniforme (stima dello sfondo)
      // 2) raddrizzamento automatico (ricerca dell'angolo delle righe)
      // 3) scala ottimale del testo per Tesseract (altezza riga ~ 40 px)
      // 4) variante binarizzata Sauvola per foto difficili
      // ------------------------------------------------------------------
      let OCRP_TARGET = 32;
      const OCRP = (() => {
        function toGray(ctx, w, h) {
          const d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
          for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          return g;
        }
        function boxBlur(src, w, h, r) {
          const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
          for (let y = 0; y < h; y++) { let s = 0, o = y * w; for (let x = -r; x <= r; x++) s += src[o + Math.min(w - 1, Math.max(0, x))];
            for (let x = 0; x < w; x++) { tmp[o + x] = s / (2 * r + 1); s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
          for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
            for (let y = 0; y < h; y++) { out[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
          return out;
        }
        function maxFilter(src, w, h, r) {
          const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, src[y * w + k]); tmp[y * w + x] = m; }
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, tmp[k * w + x]); out[y * w + x] = m; }
          return out;
        }
        // Normalizza lo sfondo: divide per la luminosità locale della carta
        function flatten(g, w, h) {
          const f = 8, sw = Math.max(1, Math.ceil(w / f)), sh = Math.max(1, Math.ceil(h / f)), sm = new Float32Array(sw * sh);
          for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
            let s = 0, n = 0;
            for (let yy = y * f; yy < Math.min(h, y * f + f); yy++) for (let xx = x * f; xx < Math.min(w, x * f + f); xx++) { s += g[yy * w + xx]; n++; }
            sm[y * sw + x] = s / n;
          }
          const bg = boxBlur(maxFilter(sm, sw, sh, 4), sw, sh, 5);
          const out = new Float32Array(w * h);
          for (let y = 0; y < h; y++) {
            const fy = Math.min(sh - 1.001, Math.max(0, y / f - 0.5)), y0 = fy | 0, ty = fy - y0;
            for (let x = 0; x < w; x++) {
              const fx = Math.min(sw - 1.001, Math.max(0, x / f - 0.5)), x0 = fx | 0, tx = fx - x0, i = y0 * sw + x0;
              const b = (bg[i] * (1 - tx) + bg[i + 1 < sm.length ? i + 1 : i] * tx) * (1 - ty) + (bg[i + sw < sm.length ? i + sw : i] * (1 - tx) + bg[i + sw + 1 < sm.length ? i + sw + 1 : i] * tx) * ty;
              let v = (g[y * w + x] / Math.max(30, b)) * 255;
              v = v >= 232 ? 255 : v * 1.06; // carta bianca, inchiostro più scuro
              out[y * w + x] = Math.min(255, v);
            }
          }
          return out;
        }
        function otsu(g) {
          const hist = new Float64Array(256); for (let i = 0; i < g.length; i++) hist[g[i] | 0]++;
          let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
          let sB = 0, wB = 0, best = 0, th = 128;
          for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = g.length - wB; if (!wF) break; sB += t * hist[t];
            const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } }
          return th;
        }
        // Angolo delle righe di testo: massimizza la "nitidezza" del profilo orizzontale
        function findSkew(g, w, h) {
          const th = 128, pts = [];
          let total = 0; for (let i = 0; i < g.length; i++) if (g[i] < th) total++;
          const keepP = Math.min(1, 60000 / Math.max(1, total)); let seed = 7;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y * w + x] < th) { seed = (seed * 16807) % 2147483647; if (seed / 2147483647 < keepP) pts.push(x, y); }
          if (pts.length < 200) return { angle: 0, lineH: 0 };
          const score = deg => {
            const a = deg * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), bins = new Float64Array(Math.ceil(h + w) + 2), off = w;
            for (let i = 0; i < pts.length; i += 2) bins[Math.round(pts[i + 1] * c - pts[i] * s) + off]++;
            let sc = 0; for (let i = 1; i < bins.length; i++) { const d = bins[i] - bins[i - 1]; sc += d * d; } return sc;
          };
          let best = 0, bs = -1;
          for (let a = -20; a <= 20; a += 1) { const s = score(a); if (s > bs) { bs = s; best = a; } }
          let fine = best;
          for (let a = best - 1; a <= best + 1.001; a += 0.1) { const s = score(a); if (s > bs) { bs = s; fine = a; } }
          return { angle: fine };
        }
        // Altezza tipica delle righe (per scegliere lo zoom giusto)
        function lineHeight(g, w, h, th = 160) {
          const rows = new Float32Array(h);
          for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x += 2) if (g[y * w + x] < th) c++; rows[y] = c; }
          const mx = Math.max(...rows); if (!mx) return 0;
          const runs = []; let start = -1;
          for (let y = 0; y < h; y++) { const on = rows[y] > mx * 0.08; if (on && start < 0) start = y; if (!on && start >= 0) { if (y - start > 3) runs.push(y - start); start = -1; } }
          if (runs.length < 2) return 0;
          runs.sort((a, b) => a - b); return runs[runs.length >> 1];
        }
        function sauvola(g, w, h, r, k = 0.25) {
          const W = w + 1, S = new Float64Array(W * (h + 1)), S2 = new Float64Array(W * (h + 1)), out = new Uint8ClampedArray(w * h);
          for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { const v = g[y * w + x]; a += v; b += v * v; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + a; S2[(y + 1) * W + x + 1] = S2[y * W + x + 1] + b; } }
          for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
            for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), n = (y1 - y0) * (x1 - x0);
              const s = S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0], s2 = S2[y1 * W + x1] - S2[y0 * W + x1] - S2[y1 * W + x0] + S2[y0 * W + x0];
              const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m)), t = m * (1 + k * (sd / 128 - 1));
              out[y * w + x] = g[y * w + x] > t || g[y * w + x] > 225 ? 255 : 0; } }
          return out;
        }
        // Componenti connesse: tiene solo i segni grandi come lettere (via bordi pagina, macchie, figure)
        function letterFilter(ink, w, h) {
          const lab = new Int32Array(w * h), stack = new Int32Array(w * h), heights = [];
          const maxW = w * 0.25, maxH = h * 0.08; let id = 0;
          for (let s0 = 0; s0 < ink.length; s0++) {
            if (ink[s0] || lab[s0]) continue;
            id++; let sp = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, touch = false; stack[sp++] = s0; lab[s0] = id;
            const members = [];
            while (sp) {
              const p = stack[--sp], x = p % w, y = (p / w) | 0; members.push(p); n++;
              if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
              if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touch = true;
              if (x > 0 && !ink[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
              if (x < w - 1 && !ink[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
              if (y > 0 && !ink[p - w] && !lab[p - w]) { lab[p - w] = id; stack[sp++] = p - w; }
              if (y < h - 1 && !ink[p + w] && !lab[p + w]) { lab[p + w] = id; stack[sp++] = p + w; }
            }
            const bw = x1 - x0 + 1, bh = y1 - y0 + 1, fill = n / (bw * bh);
            const bad = touch || bw > maxW || bh > maxH || (bw > 24 && bh > 24 && fill > 0.85) || (Math.max(bw, bh) > 30 && fill < 0.06);
            if (bad) for (const p of members) ink[p] = 255;
            else if (bh >= 4 && n >= 6) heights.push(bh);
          }
          heights.sort((a, b) => a - b);
          return heights.length > 20 ? heights[Math.floor(heights.length * 0.6)] : 0;
        }
        function grayToCanvas(g, w, h) {
          const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'), id = ctx.createImageData(w, h), d = id.data;
          for (let i = 0, j = 0; j < g.length; i += 4, j++) { d[i] = d[i + 1] = d[i + 2] = g[j]; d[i + 3] = 255; }
          ctx.putImageData(id, 0, 0); return c;
        }
        async function prepare(img, opts = {}) {
          const rot = ((opts.rotate || 0) % 360 + 360) % 360;
          // 1. disegno con rotazione manuale (90°) e lato lungo max 2200 px
          const sw0 = rot % 180 ? img.height : img.width, sh0 = rot % 180 ? img.width : img.height;
          let r = Math.min(1, 2200 / Math.max(sw0, sh0));
          let w = Math.round(sw0 * r), h = Math.round(sh0 * r);
          let c = document.createElement('canvas'); c.width = w; c.height = h; let ctx = c.getContext('2d');
          ctx.translate(w / 2, h / 2); ctx.rotate(rot * Math.PI / 180);
          const dw = rot % 180 ? h : w, dh = rot % 180 ? w : h; ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
          // 2. ombre via + mappa dell'inchiostro (Sauvola): le zone grigie uniformi diventano carta bianca
          const g = flatten(toGray(ctx, w, h), w, h);
          const ink = sauvola(g, w, h, Math.max(10, Math.round(Math.min(w, h) / 70)), 0.15);
          const charH = letterFilter(ink, w, h);
          const near = new Uint8Array(w * h), R = 3;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!ink[y * w + x]) {
            for (let yy = Math.max(0, y - R); yy <= Math.min(h - 1, y + R); yy++) for (let xx = Math.max(0, x - R); xx <= Math.min(w - 1, x + R); xx++) near[yy * w + xx] = 1;
          }
          for (let i = 0; i < g.length; i++) if (!near[i]) g[i] = 255;
          // 3. raddrizza (angolo calcolato sui soli segni d'inchiostro)
          const { angle } = findSkew(ink, w, h);
          const gc = grayToCanvas(g, w, h);
          const a = Math.abs(angle) > 0.3 ? -angle * Math.PI / 180 : 0;
          const cw = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
          const RW = Math.round(w * cw + h * sn), RH = Math.round(w * sn + h * cw);
          const rc = document.createElement('canvas'); rc.width = RW; rc.height = RH; const rctx = rc.getContext('2d');
          rctx.fillStyle = '#fff'; rctx.fillRect(0, 0, RW, RH); rctx.translate(RW / 2, RH / 2); rctx.rotate(a); rctx.drawImage(gc, -w / 2, -h / 2);
          // 4. zoom: lettere alte circa TARGET px, la misura preferita da Tesseract
          const lh = charH;
          let scale = lh ? Math.min(3, Math.max(0.5, (OCRP_TARGET) / lh)) : 1;
          if (Math.max(RW, RH) * scale > 4400) scale = 4400 / Math.max(RW, RH);
          const W = Math.round(RW * scale), H = Math.round(RH * scale);
          c = document.createElement('canvas'); c.width = W; c.height = H; ctx = c.getContext('2d');
          ctx.imageSmoothingQuality = 'high'; ctx.drawImage(rc, 0, 0, W, H);
          const info = { angle: +angle.toFixed(1), lineH: lh, scale: +scale.toFixed(2) };
          if (opts.variant !== 'bin') return { canvas: c, info };
          const g2 = toGray(ctx, W, H), b = sauvola(g2, W, H, 24, 0.3);
          const g3 = new Float32Array(b.length); for (let i = 0; i < b.length; i++) g3[i] = b[i];
          return { canvas: grayToCanvas(g3, W, H), info };
        }
        return { prepare, set target(v) { OCRP_TARGET = v; } };
      })();

      window.__OCRP = OCRP;
      // Ridimensiona (usato per l'OCR con AI, che preferisce la foto originale)
      async function preprocess(src, maxSide = 2000, enhance = true) {
        const img = typeof src === 'string' ? await loadImage(src) : src;
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        if (enhance) {
          const d = ctx.getImageData(0, 0, w, h); const p = d.data;
          let min = 255, max = 0;
          for (let i = 0; i < p.length; i += 4) {
            const g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
            p[i] = g; if (g < min) min = g; if (g > max) max = g;
          }
          const range = Math.max(1, max - min);
          for (let i = 0; i < p.length; i += 4) {
            let v = ((p[i] - min) / range) * 255;
            v = v < 128 ? v * 0.85 : Math.min(255, v * 1.08);
            p[i] = p[i + 1] = p[i + 2] = v;
          }
          ctx.putImageData(d, 0, 0);
        }
        return c;
      }

      function setProgress(pct, label) {
        $('scan-progress').classList.add('show');
        $('scan-progress-fill').style.width = Math.round(pct) + '%';
        if (label) $('scan-progress-label').textContent = label;
      }

      function loadTesseract() {
        if (window.Tesseract) return Promise.resolve();
        return new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = TESSERACT_CDN; s.integrity = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F'; s.crossOrigin = 'anonymous'; s.onload = res;
          s.onerror = () => rej(new Error('Impossibile caricare il motore OCR (serve connessione la prima volta)'));
          document.head.appendChild(s);
        });
      }

      const SHORT_OK = new Set(['a','e','è','i','o','il','lo','la','le','gli','un','di','da','in','con','su','per','tra','fra','al','ai','del','nel','sul','dal','col','ma','se','si','ci','vi','ne','mi','ti','è','ed','ad','od','no','sì','né','ho','ha','va','fa','sa','re','tu','io','noi','voi','uno','una','the','an','of','to','is','it','be','we','he','do','my','me','on','at','or','and','are','you','was','its','can','new','one','two']);
      const COMMON_IT = 'il lo la le gli un una uno di da in con su per tra fra del della dello delle degli dei nel nella nelle negli nei al alla alle agli ai dal dalla sul sulla che chi non come anche più molto sono era erano essere avere ha hanno questo questa quello quella quando dove perché pianta piante animali animale acqua aria terra luce sole città impero guerra popolo storia numero numeri frazione frazioni parte parti tempo anni anno secolo secoli primo prima poi dopo ogni tutti tutte tutto grande piccolo verbo nome frase frasi esercizi esercizio rispondi domande scrivi completa calcola leggi osserva spiega indica sottolinea'.split(' ');
      // Errori tipici dell'OCR: lettere che si somigliano
      const CONFUSE = [['l','i'],['i','l'],['rn','m'],['m','rn'],['cl','d'],['d','cl'],['0','o'],['1','l'],['1','i'],['ii','u'],['u','ii'],['li','h'],['h','li'],['c','e'],['e','c'],['n','u'],['u','n'],['f','t'],['t','f'],['vv','w'],['é','è'],['è','é']];
      function vocabFix(text) {
        const words = text.toLowerCase().match(/[a-zà-ú0-9]+/g) || [], freq = new Map();
        for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
        for (const w of COMMON_IT) freq.set(w, (freq.get(w) || 0) + 2);
        const fix = new Map();
        for (const [w, f] of freq) {
          if (w.length < 4 || f > 2) continue;
          let best = null, bf = f;
          for (const [a, b] of CONFUSE) {
            let i = w.indexOf(a);
            while (i !== -1) { const v = w.slice(0, i) + b + w.slice(i + a.length), vf = freq.get(v) || 0; if (vf > bf) { best = v; bf = vf; } i = w.indexOf(a, i + 1); }
          }
          if (best && bf >= 2) fix.set(w, best);
        }
        if (!fix.size) return text;
        return text.replace(/[A-Za-zÀ-Úà-ú0-9]+/g, m => {
          const r = fix.get(m.toLowerCase()); if (!r) return m;
          return m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? r[0].toUpperCase() + r.slice(1) : r;
        });
      }
      // Toglie i "rimasugli" ai bordi della riga (trattini, virgolette, lettere isolate)
      function trimLine(t) {
        const tk = t.split(/\s+/);
        const hasNum = /\d/.test(t);
        const junkTok = (w, edge) => (/^[-–—=~_•·.,;:'"“”«»|\\/<>*^`]+$/.test(w) && !(hasNum && /^[=?]$/.test(w))) || (edge && /^[a-zà-ú]$/i.test(w) && !/^[aeèio]$/i.test(w)) || /^[^a-zà-ú0-9]*[a-zà-ú]{1,2}[^a-zà-ú0-9.,;:!?)]+$/i.test(w);
        while (tk.length > 1 && junkTok(tk[0], true) && !/^\d/.test(tk[1] || '') || (tk.length > 1 && /^[a-zà-úè]$/i.test(tk[0]) && /^[A-ZÀ-Ú]/.test(tk[1]) && !/^[aeèoi]$/i.test(tk[0]))) tk.shift();
        while (tk.length > 1 && junkTok(tk[tk.length - 1], false)) tk.pop();
        return tk.join(' ');
      }
      // 42.9at — IMPAGINAZIONE: spezza le righe incollate tra colonne, toglie la pagina accanto, ricompone nell'ordine di lettura
      function pageWords(data) {
        const W = data.width; if (!W || !(data.lines || []).length) return data;
        let segs = [];
        for (const ln of data.lines) {
          const ws = (ln.words || []).filter(w => w.bbox && w.text.trim());
          if (!ws.length) continue;
          const hs = ws.map(w => w.bbox.y1 - w.bbox.y0).sort((a, b) => a - b), h = hs[hs.length >> 1];
          let cur = [ws[0]];
          const push = () => {
            const ok = cur.filter(w => w.confidence > 30); if (!ok.length) return;
            segs.push({ words: ok, x0: cur[0].bbox.x0, x1: cur[cur.length - 1].bbox.x1, y0: Math.min(...ok.map(w => w.bbox.y0)), y1: Math.max(...ok.map(w => w.bbox.y1)), h,
              text: ok.map(w => w.text).join(' '), confidence: ok.reduce((t, w) => t + w.confidence, 0) / ok.length });
          };
          for (let i = 1; i < ws.length; i++) {
            if (ws[i].bbox.x0 - cur[cur.length - 1].bbox.x1 > h * 1.5) { push(); cur = []; }
            cur.push(ws[i]);
          }
          push();
        }
        // pagina accanto: se più righe corte toccano un bordo, si toglie tutta quella striscia
        const narrow = s => s.x1 - s.x0 < W * 0.22;
        const L = segs.filter(s => s.x0 < W * 0.035 && narrow(s)).map(s => s.x1).sort((a, b) => a - b);
        const R = segs.filter(s => s.x1 > W * 0.965 && narrow(s)).map(s => s.x0).sort((a, b) => a - b);
        const lim = L.length > 3 ? L[Math.floor(L.length * 0.75)] : 0, rim = R.length > 3 ? R[Math.floor(R.length * 0.25)] : W;
        segs = segs.filter(s => s.confidence > 45 && !(lim && s.x1 <= lim + s.h) && !(rim < W && s.x0 >= rim - s.h) && !((s.x0 < W * 0.025 || s.x1 > W * 0.975) && narrow(s)));
        // taglio ricorsivo: prima le colonne (spazio verticale vuoto), poi i blocchi dall'alto in basso
        function gap(list, a, b, min) {
          const s = [...list].sort((p, q) => p[a] - q[a]); let end = s[0][b], best = null;
          for (const p of s) { if (p[a] - end > min && (!best || p[a] - end > best.size)) best = { size: p[a] - end, at: p[a] }; end = Math.max(end, p[b]); }
          return best;
        }
        function cut(list) {
          if (list.length < 2) return list;
          const h = list.reduce((t, p) => t + p.h, 0) / list.length;
          const v = gap(list, 'x0', 'x1', h * 0.8);
          if (v && list.filter(p => p.x0 < v.at).length > 2 && list.filter(p => p.x0 >= v.at).length > 2) return cut(list.filter(p => p.x0 < v.at)).concat(cut(list.filter(p => p.x0 >= v.at)));
          const o = gap(list, 'y0', 'y1', h * 0.6);
          if (o) return cut(list.filter(p => p.y0 < o.at)).concat(cut(list.filter(p => p.y0 >= o.at)));
          // stessa riga (anche se inclinata) = sovrapposizione verticale: si legge da sinistra a destra
          const rows = [];
          for (const p of [...list].sort((p, q) => p.y0 - q.y0)) {
            const r = rows.find(r => { const l = r[r.length - 1]; return Math.min(l.y1, p.y1) - Math.max(l.y0, p.y0) > p.h * 0.4 && (p.x0 >= l.x1 - p.h || p.x1 <= l.x0 + p.h); });
            if (r) { r.push(p); r.sort((a, b) => a.x0 - b.x0); } else rows.push([p]);
          }
          return rows.map(r => r.length < 2 ? r[0] : { words: r.flatMap(p => p.words), text: r.map(p => p.text).join(' '), confidence: r.reduce((t, p) => t + p.confidence, 0) / r.length, h: r[0].h });
        }
        if (segs.length) Object.defineProperty(data, 'lines', { value: cut(segs), configurable: true });
        return data;
      }

      // Tiene solo le righe credibili: via macchie, bordi del libro e ombre lette come lettere
      function goodLines(data) {
        const lines = (data.lines || []);
        if (!lines.length) return { text: data.text || '', conf: data.confidence || 0 };
        const keep = []; let cs = 0, cn = 0;
        for (const ln of lines) {
          let ws = (ln.words || []).slice();
          while (ws.length > 1 && (ws[0].confidence || 0) < 55 && !/^\d+[.)]?$/.test(ws[0].text)) ws.shift();
          while (ws.length > 1 && (ws[ws.length - 1].confidence || 0) < 55 && !/^[=?]$/.test(ws[ws.length - 1].text)) ws.pop();
          const raw = ws.length ? ws.map(w => w.text).join(' ') : (ln.text || '');
          const t = trimLine(raw.trim()); if (!t) continue;
          const letters = (t.match(/[a-zà-úA-ZÀ-Ú]/g) || []).length, digits = (t.match(/\d/g) || []).length;
          const words = (ln.words || []).filter(w => /[a-zà-ú]{2,}/i.test(w.text));
          const realWords = t.split(/\s+/).filter(w => /^[«"(“'‘]?[a-zà-úA-ZÀ-Ú][a-zà-ú'’]{2,}[.,;:!?»”)]*$/.test(w) && /[aeiouàèéìòù]/i.test(w) || SHORT_OK.has(w.toLowerCase().replace(/[^a-zà-ú']/g, ''))).length;
          const toks = t.split(/\s+/).length;
          const conf = ln.confidence || 0;
          const junk = (letters + digits) / Math.max(1, t.replace(/\s/g, '').length) < 0.6;
          const isNumbered = /^\d+[.)]\s+\S/.test(t) || /^\d+\s*[/+\-x×:=]/.test(t);
          if (conf < 35 && !isNumbered) continue;
          if (junk && !isNumbered && digits < 3) continue;
          if (letters < 3 && !(digits && conf > 70) ) continue;
          if (realWords === 0 && !isNumbered && conf < 80) continue;
          const heading = /^[A-ZÀ-Úa-zà-ú][a-zà-ú']{3,}( [a-zà-ú']{2,}){0,3}[.,;:!?]?$/.test(t) || /^[A-ZÀ-Ú\s']{5,}$/.test(t);
          if (letters < 12 && conf < (heading ? 40 : 60) && !isNumbered) continue;
          if (!isNumbered && toks >= 3 && realWords / toks < 0.4 && conf < 85) continue;
          keep.push(t); cs += conf * t.length; cn += t.length;
        }
        return { text: keep.join('\n'), conf: cn ? cs / cn : 0, kept: keep.length, total: lines.length };
      }

      async function ocrWithTesseract() {
        setProgress(3, 'Carico il motore OCR...');
        await loadTesseract();
        const n = scan.images.length;
        let current = 0, phase = '';
        const worker = await Tesseract.createWorker('ita+eng', 1, {
          logger: m => {
            if (m.status === 'recognizing text') {
              setProgress(10 + ((current + m.progress) / n) * 88, `Leggo la pagina ${current + 1} di ${n}${phase}... ${Math.round(m.progress * 100)}%`);
            } else if (m.status && m.status.includes('load')) {
              setProgress(6, 'Scarico il dizionario italiano (solo la prima volta)...');
            }
          }
        });
        await worker.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' });
        const out = []; scan.ocrInfo = [];
        try {
          for (current = 0; current < n; current++) {
            let img = await sourceImage(scan.images[current]);
            try { img = window.VSEnhance.dewarp(img); } catch(e){window.VSLog&&VSLog.warn('scanner',e)} // pagine curve o di sbieco
            const rotate = 0;
            setProgress(8 + (current / n) * 88, `Raddrizzo e pulisco la pagina ${current + 1}...`);
            phase = '';
            const A = await OCRP.prepare(img, { rotate });
            const dA = (await worker.recognize(A.canvas)).data; dA.width = A.canvas.width;
            let best = goodLines(pageWords(dA)); best.v = 'gray';
            // Foto difficile? Riprovo con la versione in bianco e nero ad alto contrasto
            if (best.conf < 80 || best.kept < 3) {
              phase = ' (secondo tentativo)';
              const B = await OCRP.prepare(img, { rotate, variant: 'bin' });
              const dB = (await worker.recognize(B.canvas)).data; dB.width = B.canvas.width;
              const r2 = goodLines(pageWords(dB)); r2.v = 'bin';
              if (r2.conf * Math.sqrt(r2.text.length + 1) > best.conf * Math.sqrt(best.text.length + 1)) best = r2;
            }
            scan.ocrInfo.push({ ...A.info, conf: Math.round(best.conf), variant: best.v });
            out.push(best.text);
          }
        } finally {
          await worker.terminate();
        }
        return vocabFix(out.join('\n\n'));
      }

      function scanClassify(e) {
        try {
          if (window.AlgorAI && window.AlgorAI.classifyError) return window.AlgorAI.classifyError(e, window.AlgorAI.provider && window.AlgorAI.provider());
        } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        const m = String((e && e.message) || e || '');
        if (/timeout|abort/i.test(m)) return { text: 'L’AI non ha risposto in tempo.' };
        if (/failed to fetch|network/i.test(m)) return { text: 'Nessuna connessione o server non raggiungibile.' };
        return { text: m.slice(0, 140) || 'Errore AI' };
      }
      async function timedFetch(url, init, ms) {
        ms = ms || ((window.AlgorAI && window.AlgorAI.DEFAULT_TIMEOUT_MS) || 45000);
        const ac = new AbortController();
        const tm = setTimeout(() => ac.abort(), ms);
        try {
          const res = await fetch(url, Object.assign({}, init || {}, { signal: ac.signal }));
          return res;
        } catch (e) {
          if (e && (e.name === 'AbortError' || /abort/i.test(String(e.message || '')))) {
            const err = new Error('timeout'); err.code = 'timeout'; throw err;
          }
          throw e;
        } finally { clearTimeout(tm); }
      }
      async function ocrWithGemini(apiKey) {
        const parts = [{ text: 'Trascrivi fedelmente tutto il testo presente in queste pagine di un libro scolastico, nell\'ordine di lettura. Leggi SOLO la pagina principale di ogni foto: ignora le pagine accanto, tagliate ai bordi, e lo sfondo. Mantieni titoli, elenchi e numerazione degli esercizi. Le formule matematiche scrivile in testo semplice. Restituisci SOLO il testo trascritto, senza commenti.' }];
        for (let i = 0; i < scan.images.length; i++) {
          setProgress(10 + (i / scan.images.length) * 30, `Preparo la pagina ${i + 1}...`);
          const src = await sourceImage(scan.images[i]);
          await new Promise(r => setTimeout(r, 30)); // lascia aggiornare la barra
          let c; try { c = window.VSEnhance.enhance(src, { max: 2200 }); } catch (e) { c = await preprocess(src, 2000, false); }
          if (!i && window.VSWow) { try { VSWow.show(src.src || src.toDataURL('image/jpeg', 0.8), c.toDataURL('image/jpeg', 0.8), { peek: true }).catch(() => {}); } catch(e){window.VSLog&&VSLog.warn('scanner',e)} }
          const b64 = c.toDataURL('image/jpeg', 0.9).split(',')[1];
          parts.push({ text: `[Pagina ${i + 1} di ${scan.images.length}]` });
          parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
        }
        setProgress(55, window.AlgorAI.label(true) + ' sta leggendo le pagine...');
        let res;
        try {
          res = await timedFetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0 } })
          }, 60000);
        } catch (e) { throw new Error(scanClassify(e).text); }
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message || `Errore Gemini (${res.status})`); }
        const data = await res.json();
        const txt = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
        if (!txt.trim()) throw new Error('Nessun testo riconosciuto');
        return txt;
      }

      function cleanOcr(t) {
        return t
          .replace(/\r/g, '')
          .replace(/(\w)-\n(\w)/g, '$1$2')          // parole spezzate a fine riga
          .replace(/[ \t]+/g, ' ')
          .replace(/(^|\n)1[\]|l!]\s/g, '$1Il ')
          .replace(/(^|\n|[.!?]\s)ll\b/g, '$1Il').replace(/\bll\b/g, 'il')
          .replace(/(^|\n)1 (?=[a-zà-ú]{3,})/g, '$1I ')
          .replace(/[|¦]{1,}/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .split('\n').map(l => l.trim()).join('\n')
          .trim();
      }

      // Correzione del testo con l'AI (solo errori di lettura, niente riassunti)
      async function aiCorrect(text, apiKey) {
        const prompt = `Questo testo è stato letto da una foto di un libro scolastico con un OCR e contiene errori di riconoscimento (lettere scambiate, parole spezzate, simboli spuri). Correggi SOLO gli errori di lettura: non riassumere, non aggiungere frasi, non cambiare l'ordine, mantieni a capo, elenchi, numeri degli esercizi e formule. Restituisci solo il testo corretto.\n\nTESTO OCR:\n${text.slice(0, 30000)}`;
        let res;
        try {
          res = await timedFetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0 } })
          }, 45000);
        } catch (e) { throw new Error(scanClassify(e).text); }
        if (!res.ok) throw new Error('AI non disponibile');
        const data = await res.json();
        let out = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim().replace(/^```\w*\s*/, '').replace(/```\s*$/, '').replace(/^(ecco|testo corretto)[^\n]*:\s*\n/i, '');
        // Sicurezza: se l'AI ha "inventato" o tagliato troppo, teniamo il testo originale
        const wa = new Set(text.toLowerCase().match(/[a-zà-ú]{4,}/g) || []), wb = out.toLowerCase().match(/[a-zà-ú]{4,}/g) || [];
        const overlap = wb.filter(w => wa.has(w)).length / Math.max(1, wb.length);
        const ratio = out.length / Math.max(1, Math.min(text.length, 30000));
        if (!out || ratio < 0.75 || ratio > 1.3 || overlap < 0.6) throw new Error('Correzione non affidabile');
        return text.length > 30000 ? out + text.slice(30000) : out;
      }

      async function runOcr() {
        if (!scan.images.length) return;
        const btn = $('scan-run-ocr');
        btn.disabled = true;
        const apiKey = getApiKey();
        const free = apiKey && window.AlgorAI && window.AlgorAI.isFree(apiKey);
        const prov = window.AlgorAI ? window.AlgorAI.provider() : '';
        let text = '';
        scan.aiFixed = false;
        try {
          // Con la chiave Gemini: Gemini Vision legge direttamente la foto (il più preciso)
          // 41.84: anche con il server personale (proxy) la foto viene letta dall'AI (Gemini Vision sul Worker), non solo da Tesseract
          if (apiKey && (!free || prov === 'puter' || prov === 'proxy')) {
            try { text = await ocrWithGemini(apiKey); scan.ocrEngine = window.AlgorAI.label(true); }
            catch (e) { console.warn(e); VSApp.toast('AI non disponibile (' + String((e && e.message) || e || 'motivo sconosciuto').slice(0, 110) + '): uso l’OCR locale…'); }   // 42.9j: mostra il motivo, come per la lezione
          }
          if (!text) { text = await ocrWithTesseract(); scan.ocrEngine = 'Tesseract OCR potenziato'; }
          text = cleanOcr(text);
          // Con un motore AI gratuito: Tesseract legge, l'AI corregge gli errori di lettura
          if (free && text.length > 40 && ['chrome', 'webllm', 'ollama'].includes(prov) && scan.ocrEngine.startsWith('Tesseract')) {
            try { setProgress(97, 'L\'AI sta correggendo gli errori di lettura...'); text = cleanOcr(await aiCorrect(text, apiKey)); scan.aiFixed = true; scan.ocrEngine += ' + ' + window.AlgorAI.label(); }
            catch (e) { console.warn(e); }
          }
          if (text.replace(/\s/g, '').length < 20) {
            VSApp.toast('Ho letto poco testo: ritaglia la foto sul compito o scattala più vicino e con più luce');
          }
          setProgress(100, 'Testo riconosciuto');
          showReview(text);
        } catch (err) {
          console.error(err);
          VSApp.toast('Errore OCR: ' + err.message);
          setProgress(0, 'Errore: ' + err.message);
        } finally {
          btn.disabled = scan.images.length === 0;
        }
      }

      async function manualAiFix() {
        const key = window.AlgorAI && window.AlgorAI.effectiveKey();
        if (!key) { VSApp.toast('Attiva un motore AI gratuito o la chiave Gemini per correggere il testo'); window.AlgorAI && window.AlgorAI.open(); return; }
        const b = $('scan-ai-fix'); b.disabled = true; const old = b.textContent; b.textContent = 'Correggo...';
        try { const t = cleanOcr(await aiCorrect($('scan-ocr-text').value, key)); $('scan-ocr-text').value = t; scan.text = t; updateQuality(t); VSApp.toast('Testo corretto con ' + window.AlgorAI.label()); }
        catch (e) { VSApp.toast('Non sono riuscito a correggere il testo: lo lascio com\'è'); }
        finally { b.disabled = false; b.textContent = old; }
      }

      // Indicatore di qualità della lettura
      function updateQuality(text) {
        const el = $('scan-quality'); if (!el) return;
        const info = scan.ocrInfo || [];
        const conf = info.length ? info.reduce((a, b) => a + b.conf, 0) / info.length : null;
        const words = (text.match(/[a-zà-ú]{3,}/gi) || []).length;
        let lvl, msg;
        if (/Gemini/.test(scan.ocrEngine || '') || scan.aiFixed) { lvl = 'ok'; msg = 'Lettura ottima'; }
        else if (conf == null) { lvl = 'ok'; msg = 'Testo inserito'; }
        else if (conf >= 82 && words > 15) { lvl = 'ok'; msg = `Lettura buona (${Math.round(conf)}%)`; }
        else if (conf >= 65) { lvl = 'mid'; msg = `Lettura discreta (${Math.round(conf)}%): controlla le parole evidenziate dal libro`; }
        else { lvl = 'low'; msg = `Lettura difficile (${Math.round(conf)}%): prova a ritagliare la foto sul compito, con più luce e senza ombre`; }
        const ang = info.find(i => Math.abs(i.angle) >= 1);
        el.className = 'scan-quality ' + lvl;
        el.innerHTML = `<b>${msg}</b><span>${scan.ocrEngine || ''}${ang ? ` · foto raddrizzata di ${Math.abs(ang.angle)}°` : ''}</span>`;
      }

      // ------------------------------------------------------------------
      // Riconoscimento materia
      // ------------------------------------------------------------------
      function detectSubject(text) {
        const t = ' ' + text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ') + ' ';
        const words = Math.max(1, t.split(' ').length);
        const scores = {};
        for (const [key, s] of Object.entries(SUBJECTS)) {
          let sc = 0;
          for (const k of s.kw) {
            const needle = k.startsWith(' ') || k.endsWith(' ') ? k : k;
            let idx = 0, c = 0;
            while ((idx = t.indexOf(needle, idx)) !== -1 && c < 6) {
              // per parole chiave brevi verifica l'inizio di parola
              const prev = t[idx - 1];
              if (needle.startsWith(' ') || !prev || /[\s'(«"]/.test(prev)) c++;
              idx += needle.length;
            }
            sc += Math.min(c, 4) * (k.length > 7 ? 1.4 : 1);
          }
          scores[key] = sc;
        }
        // Indizi strutturali
        const years = (t.match(/\b(1[0-9]{3}|[2-9][0-9]{2})\b/g) || []).length + (t.match(/\b(a\.\s?c\.|d\.\s?c\.|sec\.|secolo)\b/g) || []).length * 2;
        scores.storia += Math.min(years, 10) * 0.8;
        const mathSym = (text.match(/[=+×÷√²³∠π%]|\d\s*[x·:\/]\s*\d|\b\d+\s*\/\s*\d+\b/g) || []).length;
        scores.matematica += Math.min(mathSym, 20) * 0.7;
        const units = (t.match(/\b\d+\s?(m\/s|km\/h|n|j|kg|°c|w|v|pa)\b/g) || []).length;
        scores.fisica += units * 1.5;
        const chemF = (text.match(/\b(H2O|CO2|O2|NaCl|H₂O|CO₂|O₂|[A-Z][a-z]?\d)\b/g) || []).length;
        scores.chimica += chemF * 0.8;
        const enWords = (t.match(/ (the|and|is|are|you|of|to|it|this|that|what|my|your) /g) || []).length;
        if (enWords / words > 0.06) scores.inglese += 12;
        const latin = (t.match(/ (est|sunt|et|non|ad|in|cum|puella|puellae|rosa|rosae|agricola|dominus|domini) /g) || []).length;
        if (/declinazion|nominativo|ablativo/.test(t)) scores.latino += 3;
        scores.latino += latin > 6 && enWords < 3 ? 2 : 0;
        // Se versi brevi e a capo frequenti → poesia
        const lines = text.split('\n').filter(l => l.trim());
        const shortLines = lines.filter(l => l.length > 8 && l.length < 55 && !/[.:;]$/.test(l.trim())).length;
        if (lines.length > 6 && shortLines / lines.length > 0.6) scores.letteratura += 4;

        // Hard boost: scheda "regione italiana" (primaria) → geografia
        const geoRegion = /(superficie|abitanti|densit|capoluogo)/.test(t) &&
          /(regione|territorio|confina|montagna|collina|pianura|clima)/.test(t);
        if (geoRegion) scores.geografia = (scores.geografia || 0) + 14;
        if (/(friuli|venezia giulia|lombardia|piemonte|liguria|toscana|lazio|campania|sicilia|sardegna|puglia|veneto)/.test(t) &&
            /(regione|capoluogo|territorio|clima)/.test(t)) {
          scores.geografia = (scores.geografia || 0) + 10;
        }
        // Penalizza matematica su testi narrativi di geografia/storia senza operatori
        if ((scores.geografia || 0) > 8 || (scores.storia || 0) > 8) {
          if (!/[=+×÷]|calcola|risolvi|equazione/.test(text)) {
            scores.matematica = Math.min(scores.matematica || 0, 2);
          }
        }

        const ranking = Object.entries(scores).sort((a, b) => b[1] - a[1]);
        const total = ranking.reduce((s, r) => s + r[1], 0) || 1;
        const [bestKey, bestScore] = ranking[0];
        const second = ranking[1]?.[1] || 0;
        let conf = bestScore === 0 ? 0 : Math.min(0.98, (bestScore / total) * 0.6 + ((bestScore - second) / (bestScore + 1)) * 0.5);
        return {
          key: bestScore === 0 ? 'scienze' : bestKey,
          confidence: conf,
          ranking: ranking.filter(r => r[1] > 0).slice(0, 3).map(([k, v]) => ({ key: k, pct: Math.round((v / total) * 100) }))
        };
      }


      /** Riconosce livello scolastico dal testo: primaria / media / superiori (+ classe se possibile) */
      function detectLevel(text, subjectKey) {
        const t = ' ' + String(text || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ') + ' ';
        const words = Math.max(1, t.split(/\s+/).length);
        const avgWord = t.split(/\s+/).filter(Boolean).reduce((s, w) => s + w.length, 0) / Math.max(1, t.split(/\s+/).filter(Boolean).length);
        const sentences = String(text || '').split(/[.!?]+/).filter(s => s.trim().length > 15);
        const avgSent = sentences.length ? sentences.reduce((s, x) => s + x.trim().split(/\s+/).length, 0) / sentences.length : 10;

        let score = { primaria: 0, media: 0, superiori: 0 };

        // --- Indizi lessicali primaria ---
        const primKw = ['bambini', 'bambino', 'maestra', 'maestro', 'compito', 'scheda', 'colorare', 'disegna', 'completa', 'incolla', 'ritaglia',
          'la mia famiglia', 'i miei nonni', 'la mia scuola', 'il mio corpo', 'i cinque sensi', 'le stagioni', 'il calendario',
          'tabellina', 'tabelline', 'unità e decine', 'le lettere', "l'alfabeto", 'stampatello', 'corsivo', 'sillaba', 'sillabe',
          'prima elementare', 'seconda elementare', 'terza elementare', 'quarta elementare', 'quinta elementare',
          'classe prima', 'classe seconda', 'classe terza', 'classe quarta', 'classe quinta',
          // pagine tipiche 4-5 primaria (regioni, schede didattiche)
          'comprendo e imparo', 'strategie di studio', 'imparo con la carta', 'le regioni',
          'capoluogo', 'superficie', 'densità', 'ab/km', 'abitanti',
          'liguria', 'piemonte', 'lombardia', 'veneto', 'toscana', 'lazio', 'campania', 'puglia', 'sicilia', 'sardegna',
          'riviera di', 'cinque terre', 'terrazzamenti', 'genova', 'firenze', 'napoli'];
        primKw.forEach(k => { if (t.includes(k)) score.primaria += k.length > 12 ? 3.5 : 2.2; });
        // Schema classico "pagina regione" primaria 4-5
        if (/capoluogo/.test(t) && /(superficie|abitanti|densit)/.test(t)) score.primaria += 6;
        if (/le regioni|regione italiana|regioni d.italia/.test(t)) score.primaria += 4;
        if (/comprendo e imparo|strategie di studio|imparo con la carta/.test(t)) score.primaria += 5;

        // --- Indizi media ---
        const mediaKw = ['scuola media', 'prima media', 'seconda media', 'terza media', 'classe prima media',
          'teorema di pitagora', 'frazioni equivalenti', 'numeri relativi', 'equazioni di primo',
          'apparato digerente', 'apparato respiratorio', 'catena alimentare', 'ecosistema',
          'rivoluzione francese', 'risorgimento', 'impero romano', 'medioevo', 'feudalesimo',
          'unione europea', 'costituzione italiana', 'carta topografica', 'scala 1:'];
        mediaKw.forEach(k => { if (t.includes(k)) score.media += k.length > 14 ? 3 : 2; });
        // "regioni italiane" da solo è più tipico della primaria 4-5; in media pesa meno se manca lessico da manuale superiore
        if (/regioni italiane/.test(t) && !/unione europea|carta topografica|globalizzazione/.test(t)) score.primaria += 3;
        else if (/regioni italiane/.test(t)) score.media += 2;

        // --- Indizi superiori ---
        const supKw = ['liceo', 'istituto tecnico', 'biennio', 'triennio', 'maturità',
          'derivata', 'integrale', 'limite', 'funzione esponenziale', 'logaritmo', 'trigonometria',
          'discriminante', 'parabola', 'coefficiente angolare', 'sistema lineare',
          'struttura atomica', 'tavola periodica', 'legame covalente', 'stechiometria',
          'campo elettrico', 'principio di newton', 'energia cinetica',
          'illuminismo', 'romanticismo', 'verismo', 'decadentismo', 'pirandello', 'svevo',
          'prima guerra mondiale', 'seconda guerra mondiale', 'guerra fredda', 'totalitarismo'];
        supKw.forEach(k => { if (t.includes(k)) score.superiori += k.length > 14 ? 3 : 2; });

        // Complessità linguistica
        if (avgWord < 5.2 && avgSent < 12) score.primaria += 4;
        else if (avgWord < 6.0 && avgSent < 16) score.media += 3;
        else if (avgWord >= 6.2 || avgSent >= 18) score.superiori += 4;

        // Simboli matematici avanzati
        if (/[∫∑√π≤≥≠±]|dx\b|lim\s|sen\s|cos\s|tan\s|log\s/i.test(text)) score.superiori += 5;
        if (/\b\d+\s*\/\s*\d+\b|×|÷|frazione/.test(t) && score.superiori < 3) score.media += 2;

        // Date storiche dense → media/superiori
        const years = (t.match(/\b(1[0-9]{3}|[2-9][0-9]{2})\b/g) || []).length;
        if (years >= 4) score.superiori += 2;
        else if (years >= 2) score.media += 2;

        // Vocabolario scientifico denso
        const sciHard = (t.match(/\b(mitocondri|cloroplast|fotosintesi|meiosi|mitosi|cromosom|allele|enzima|proteina|dna|rna)\b/g) || []).length;
        if (sciHard >= 3) score.superiori += 3;
        else if (sciHard >= 1) score.media += 2;

        // Boost da curriculum se disponibile
        if (window.VSCurriculum && subjectKey) {
          try {
            const matches = VSCurriculum.findBestTopics(subjectKey, text, 6);
            matches.forEach(m => {
              if (m.level === 'primaria') score.primaria += 2 + Math.min(3, m.score / 3);
              else if (m.level === 'media') score.media += 2 + Math.min(3, m.score / 3);
              else if (m.level === 'superiori') score.superiori += 2 + Math.min(3, m.score / 3);
            });
          } catch(e){window.VSLog&&VSLog.warn('scanner',e)}
        }

        const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
        const [best, bestSc] = ranked[0];
        const secondSc = ranked[1][1];
        const conf = bestSc === 0 ? 0 : Math.min(0.95, (bestSc / (bestSc + secondSc + 1)) * 0.7 + Math.min(bestSc, 12) / 20);

        // Classe approssimativa per primaria
        let yearHint = null;
        if (best === 'primaria') {
          if (/quinta|classe 5|classe quinta|4-5|numeri decimali|percentuali|perimetro e area|capoluogo|le regioni|liguria|lombardia|regioni d/.test(t)) yearHint = '4-5';
          else if (/terza elementare|classe 3|classe terza|tabellina|moltiplicazione e divisione/.test(t)) yearHint = '3';
          else if (/prima elementare|seconda elementare|classe 1|classe 2|classi 1-2|alfabeto|unità e decine/.test(t)) yearHint = '1-2';
          else yearHint = avgWord < 4.8 ? '1-2' : (/capoluogo|superficie|regione/.test(t) ? '4-5' : '3');
        } else if (best === 'media') {
          if (/terza media|classe 3 media|numeri relativi|equazioni di primo|novecento|prima guerra/.test(t)) yearHint = '3';
          else if (/seconda media|classe 2 media|pitagora|percentuali|aree delle figure/.test(t)) yearHint = '2';
          else yearHint = '1';
        } else if (best === 'superiori') {
          if (/derivata|integrale|limite|triennio|maturità/.test(t)) yearHint = '3-5';
          else yearHint = '1-2';
        }

        const labels = {
          primaria: { '1-2': 'Primaria · classi 1-2', '3': 'Primaria · classe 3', '4-5': 'Primaria · classi 4-5' },
          media: { '1': 'Media · prima', '2': 'Media · seconda', '3': 'Media · terza' },
          superiori: { '1-2': 'Superiori · biennio', '3-5': 'Superiori · triennio' }
        };
        const label = (labels[best] && labels[best][yearHint]) || (best === 'primaria' ? 'Scuola primaria' : best === 'media' ? 'Scuola media' : 'Scuola superiore');

        return {
          level: best,
          year: yearHint,
          label,
          confidence: conf,
          scores: score,
          ranking: ranked.map(([k, v]) => ({ key: k, score: v }))
        };
      }

      function guessTopic(text) {
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        // Un titolo: riga breve, senza punto finale, spesso maiuscola, nelle prime righe
        const candidates = lines.slice(0, 8).filter(l => l.length >= 4 && l.length <= 70 && !/[.;,]$/.test(l) && /[a-zA-Zà-ú]{3}/.test(l) && !/^(esercizi|pagina|pag\.|unità|capitolo \d+$)/i.test(l));
        const upper = candidates.find(l => l === l.toUpperCase() && /[A-Z]/.test(l));
        let topic = upper || candidates[0] || '';
        if (topic) {
          topic = topic.replace(/^[\d.\s)·-]+/, '').replace(/^(capitolo|unità|lezione)\s*\d*\s*[:.-]?\s*/i, '');
          if (topic === topic.toUpperCase()) topic = cap(topic.toLowerCase());
        }
        if (!topic || topic.length < 4) {
          const kws = extractKeywords(text, 3).map(k => k.word);
          topic = kws.length ? cap(kws.join(', ')) : 'Lezione dal libro';
        }
        return topic.slice(0, 80);
      }


      /** Rileva esercizi di analisi grammaticale / logica (v41.73 — pattern ampliati, tolleranti OCR) */
      function detectGrammarExercise(text) {
        const t = ' ' + String(text || '').toLowerCase().replace(/[’`]/g, "'") + ' ';
        let gram = 0, log = 0;
        const gramP = [
          'analisi grammaticale', 'analizza grammaticalmente', 'fai l\'analisi grammaticale',
          'fai analisi grammaticale', 'esegui l\'analisi grammaticale', 'completa l\'analisi grammaticale',
          'analisi morfologica', 'indica la categoria grammaticale', 'categoria grammaticale',
          'riconosci le parti del discorso', 'parti del discorso', 'classifica le parti del discorso',
          'sottolinea i nomi', 'sottolinea i verbi', 'sottolinea gli aggettivi', 'sottolinea gli articoli',
          'sottolinea le preposizioni', 'sottolinea gli avverbi', 'sottolinea le congiunzioni',
          'indica se è nome', 'nome o aggettivo', 'nome verbo aggettivo', 'nome, verbo o aggettivo',
          'coniuga i verbi', 'modo e tempo', 'persona e numero del verbo', 'riconosci il verbo',
          'distingui i nomi', 'individua gli articoli', 'individua gli aggettivi',
          'analisi delle seguenti parole', 'di ogni parola indica', 'natura grammaticale', 'funzione grammaticale'
        ];
        const logP = [
          'analisi logica', 'analizza logicamente', 'fai l\'analisi logica',
          'fai analisi logica', 'esegui l\'analisi logica', 'completa l\'analisi logica', 'segui l\'analisi logica',
          'individua il soggetto', 'trova il soggetto', 'soggetto e predicato', 'cerca il soggetto',
          'complemento oggetto', 'complementi indiretti', 'complemento di specificazione',
          'complemento di termine', 'complemento di luogo', 'complemento di mezzo', 'complemento di causa',
          'complemento di fine', 'complemento di tempo', 'complemento di modo', 'complemento di compagnia',
          'complemento di agente', 'complemento di origine', 'complemento di moto',
          'sottolinea il soggetto', 'sottolinea il predicato', 'predicato verbale', 'predicato nominale',
          'chi compie l\'azione', 'risponde alla domanda chi', 'risponde alla domanda che cosa',
          'analizza le seguenti frasi', 'fai l\'analisi delle frasi', 'analisi della frase'
        ];
        gramP.forEach(p => { if (t.includes(p)) gram += p.length > 22 ? 3 : 2; });
        logP.forEach(p => { if (t.includes(p)) log += p.length > 22 ? 3 : 2; });
        if (/analis[ie]\s+(grammaticale|morfologica)/.test(t)) gram += 3;
        if (/analis[ie]\s+logic/.test(t)) log += 3;
        if (/analizza\s+(le\s+)?(seguenti\s+)?frasi/.test(t)) { gram += 1; log += 1; }
        if (/sottolinea\s+con\s+due\s+colori/.test(t) && /soggetto|predicato/.test(t)) log += 2;
        if (/\bsoggetto\b/.test(t) && /\bpredicato\b/.test(t)) log += 2;
        if (/\bcomplemento\s+oggetto\b/.test(t)) log += 2;
        if (/\bparti\s+del\s+discorso\b/.test(t)) gram += 2;
        if (/\bnome\b.*\bverbo\b.*\baggettiv/.test(t) || /\bverbo\b.*\bnome\b.*\baggettiv/.test(t)) gram += 2;
        const numbered = (String(text || '').match(/^\s*\d+[.)]\s+.+$/gm) || []).length;
        if (numbered >= 2 && (gram > 0 || log > 0)) { gram += 1; log += 1; }
        if (gram === 0 && log === 0) return null;
        const mode = log >= gram ? 'log' : 'gram';
        const conf = Math.min(0.95, (Math.max(gram, log)) / 6);
        return {
          mode,
          label: mode === 'log' ? 'Analisi logica' : 'Analisi grammaticale',
          both: gram > 0 && log > 0,
          confidence: conf,
          scores: { gram, log }
        };
      }

      function showGrammarExerciseBanner(text) {
        const host = $('scan-curriculum-box') || $('scan-pane-2');
        let box = $('scan-grammar-ex-box');
        if (!box && host) {
          box = document.createElement('div');
          box.id = 'scan-grammar-ex-box';
          box.style.cssText = 'display:none;margin:0 0 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(79,70,229,.08),rgba(124,92,255,.10));border:1.5px solid rgba(79,70,229,.28);';
          // inserisci prima del curriculum o in cima al pane 2
          if ($('scan-curriculum-box') && $('scan-curriculum-box').parentNode) {
            $('scan-curriculum-box').parentNode.insertBefore(box, $('scan-curriculum-box'));
          } else if (host) host.insertBefore(box, host.firstChild);
        }
        if (!box) return;
        const det = detectGrammarExercise(text);
        scan.grammarEx = det;
        if (!det || det.confidence < 0.25) { box.style.display = 'none'; box.innerHTML = ''; return; }
        box.style.display = '';
        const bothNote = det.both ? ' (nel testo compaiono anche indicazioni di analisi ' + (det.mode === 'log' ? 'grammaticale' : 'logica') + ')' : '';
        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:14px;line-height:1.4;">
              <b>✏️ Esercizio di ${det.label} riconosciuto</b>
              <span style="opacity:.75;"> · affidabilità ${det.confidence > 0.5 ? 'alta' : 'media'}${bothNote}</span>
              <div style="margin-top:4px;opacity:.8;font-size:13px;">Il testo chiede esplicitamente questo tipo di analisi. Puoi aprirlo subito nel laboratorio.</div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-primary" id="scan-open-grammar" style="min-height:44px;">Apri ${det.label}</button>
              ${det.both ? '<button type="button" class="btn" id="scan-open-grammar-alt" style="min-height:44px;">Apri anche l\'altra analisi</button>' : ''}
            </div>
          </div>`;
        const openLab = (mode) => {
          const opts = { mode: mode || det.mode };
          const go = () => {
            if (window.VSLabLoader && typeof window.VSLabLoader.openGrammar === 'function') {
              return window.VSLabLoader.openGrammar(text, opts);
            }
            if (window.VSGrammarLab && typeof VSGrammarLab.open === 'function') {
              VSGrammarLab.open(text, opts);
              return Promise.resolve();
            }
            alert('Laboratorio analisi non disponibile. Ricarica l\'app e riprova.');
            return Promise.resolve();
          };
          Promise.resolve(go()).then(() => closeScanModal()).catch(() => {});
        };
        const b1 = box.querySelector('#scan-open-grammar');
        if (b1) b1.onclick = () => openLab(det.mode);
        const b2 = box.querySelector('#scan-open-grammar-alt');
        if (b2) b2.onclick = () => openLab(det.mode === 'log' ? 'gram' : 'log');
      }


      /** Rileva esercizi di matematica da svolgere (non solo teoria) — v42.9aa */
      function detectMathExercise(text) {
        const raw = String(text || '');
        const t = ' ' + raw.toLowerCase().replace(/[’`']/g, "'") + ' ';
        let score = 0;
        const cues = [
          'calcola', 'calcolare', 'risolvi', 'risolvere', 'trova il valore', 'trova l\'area', 'trova il perimetro',
          'trova l\'ampiezza', 'quanto misura', 'quanto fa', 'svolgi', 'esegui i seguenti', 'esegui le seguenti',
          'completa la tabella', 'applica la formula', 'usa la formula', 'dimostra che', 'verifica che',
          'equazione', 'disequazione', 'espressione', 'semplifica', 'riduci ai minimi termini',
          'perimetro', 'area del', 'area di', 'volume', 'ipotenusa', 'cateto', 'raggio', 'diametro',
          'frazione', 'percentuale', 'media aritmetica', 'm.c.m', 'm.c.d', 'massimo comune', 'minimo comune'
        ];
        cues.forEach(p => { if (t.includes(p)) score += p.length > 18 ? 3 : 2; });
        // pattern operativi / equazioni
        if (/\d+\s*[+\-×x*÷/:]\s*\d+/.test(raw)) score += 3;
        if (/\b[a-z]\s*=\s*\d/i.test(raw) || /\d\s*[a-z]\s*[+\-=]/i.test(raw)) score += 3;
        if (/\b\d+\s*\/\s*\d+\b/.test(raw)) score += 1;
        if (/\b(cm|mm|m|km)\b/i.test(raw) && /(area|perimetro|volume|misur)/i.test(t)) score += 2;
        // consegne da compito
        if (/\b(eserciz[io]|problema)\s*\d/i.test(raw)) score += 1;

        // --- Penalità forti per pagine di Geografia / regioni (evita falsi positivi su schede territoriali) ---
        // Pattern tipici: superficie, abitanti, densità, capoluogo, % montagna/collina/pianura, km², ab/km², clima, confini...
        const geoStrong = [
          'superficie', 'abitanti', 'densità', 'densita', 'capoluogo', 'ab/km', 'ab / km',
          'montagna', 'collina', 'pianura', 'territorio', 'regione', 'regioni',
          'clima', 'confina', 'confine', 'confini', 'posizione e territorio',
          'friuli', 'venezia giulia', 'veneto', 'lombardia', 'piemonte', 'liguria',
          'toscana', 'lazio', 'campania', 'sicilia', 'sardegna', 'puglia',
          'alpi', 'appennin', 'prealpi', 'carso', 'laguna', 'golfo di'
        ];
        let geoHits = 0;
        geoStrong.forEach(k => { if (t.includes(k)) geoHits++; });
        // Schema classico "pagina regione" primaria
        if (/(superficie|abitanti|densit)/.test(t) && /capoluogo|regione|territorio/.test(t)) geoHits += 4;
        if (/\d+\s*%\s*(montagna|collina|pianura)/.test(t) || /\d+\s*ab\s*\/\s*km/.test(t)) geoHits += 3;
        if (/km²|km2|km\s*²/.test(t) && /(superficie|estension|territorio)/.test(t)) geoHits += 2;
        // Esercizi tipici di geografia (completa, cancella l'alternativa, osserva la carta...) non sono matematica
        if (/(completa scrivendo|cancella l.alternativa|osserva la carta|imparo con la carta|strategie di studio)/.test(t)) geoHits += 3;

        if (geoHits >= 3) {
          // Forte contesto geografico: richiede segnali matematici molto chiari (equazioni, operatori, "calcola/risolvi")
          const strongMath = /calcola|risolvi|equazione|disequazione|espressione|semplifica|perimetro|ipotenusa|cateto|m\.c\.m|m\.c\.d/.test(t)
            || /\d+\s*[+\-×x*÷]\s*\d+\s*=/.test(raw)
            || /\b[a-z]\s*=\s*\d/i.test(raw);
          if (!strongMath) {
            score = Math.min(score, 1); // sotto la soglia → non è esercizio di matematica
          } else {
            score = Math.max(0, score - 4); // riduci ma non azzerare se ci sono indizi forti
          }
        } else if (geoHits >= 1) {
          score = Math.max(0, score - 2);
        }

        // evita falsi positivi su sola teoria narrativa senza numeri
        const hasNum = /\d/.test(raw);
        if (!hasNum && score < 6) score = Math.min(score, 2);
        const conf = Math.max(0, Math.min(1, score / 10));
        if (score < 3) return null;
        // prova a estrarre una riga "da calcolare" per il lab
        let seed = '';
        const lines = raw.split(/\n+/).map(l => l.trim()).filter(Boolean);
        for (const line of lines) {
          if (/\d/.test(line) && (/[+\-×x*÷/=]/.test(line) || /calcola|risolvi|trova|area|perimetro/i.test(line))) {
            seed = line.length > 180 ? line.slice(0, 180) : line;
            break;
          }
        }
        if (!seed) {
          const m = raw.match(/(?:calcola|risolvi|trova)[^.\n]{0,80}\d[^.\n]{0,60}/i);
          if (m) seed = m[0].trim();
        }
        return { confidence: conf, score, seed: seed || raw.slice(0, 200).trim(), label: 'Matematica e geometria' };
      }

      function showMathExerciseBanner(text) {
        const host = $('scan-curriculum-box') || $('scan-pane-2');
        let box = $('scan-math-ex-box');
        if (!box && host) {
          box = document.createElement('div');
          box.id = 'scan-math-ex-box';
          box.style.cssText = 'display:none;margin:0 0 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(14,165,233,.08),rgba(56,189,248,.10));border:1.5px solid rgba(14,165,233,.28);';
          const gram = $('scan-grammar-ex-box');
          if (gram && gram.parentNode) gram.parentNode.insertBefore(box, gram.nextSibling);
          else if ($('scan-curriculum-box') && $('scan-curriculum-box').parentNode) {
            $('scan-curriculum-box').parentNode.insertBefore(box, $('scan-curriculum-box'));
          } else if (host) host.insertBefore(box, host.firstChild);
        }
        if (!box) return;
        const det = detectMathExercise(text);
        scan.mathEx = det;
        // se c'è già un esercizio di analisi con confidenza alta, non sovrapporre math come primaria
        const g = scan.grammarEx;
        if (g && g.confidence >= 0.45 && (!det || det.confidence < 0.55)) {
          box.style.display = 'none'; box.innerHTML = ''; return;
        }
        if (!det || det.confidence < 0.28) { box.style.display = 'none'; box.innerHTML = ''; return; }
        box.style.display = '';
        const preview = esc((det.seed || '').slice(0, 90));
        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:14px;line-height:1.4;">
              <b>📐 Esercizio di ${det.label} riconosciuto</b>
              <span style="opacity:.75;"> · affidabilità ${det.confidence > 0.5 ? 'alta' : 'media'}</span>
              <div style="margin-top:4px;opacity:.8;font-size:13px;">Il testo sembra un compito da svolgere (calcoli, equazioni o geometria). Puoi aprirlo subito nel laboratorio.</div>
              ${preview ? `<div style="margin-top:6px;font-size:12.5px;opacity:.7;font-family:ui-monospace,monospace;">${preview}${(det.seed || '').length > 90 ? '…' : ''}</div>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-primary" id="scan-open-math" style="min-height:44px;">Apri laboratorio Matematica</button>
            </div>
          </div>`;
        const b = box.querySelector('#scan-open-math');
        if (b) b.onclick = () => {
          let seed = det.seed || text;
          try {
            if (window.AMEngine && typeof window.AMEngine.analyze === 'function') {
              const lines = String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
              for (const line of lines) {
                if (!/\d/.test(line)) continue;
                const r = window.AMEngine.analyze(line);
                if (r && !r.error && (r.type === 'expr' || r.type === 'eq' || r.type === 'geo')) { seed = line; break; }
              }
            }
          } catch (e) { /* seed euristico */ }
          const open = () => {
            if (window.VSLabLoader && typeof window.VSLabLoader.openMath === 'function') {
              return window.VSLabLoader.openMath(seed);
            }
            if (window.AlgorMath && typeof window.AlgorMath.open === 'function') {
              window.AlgorMath.open(seed);
              return Promise.resolve();
            }
            alert('Laboratorio matematica non disponibile. Ricarica l\'app e riprova.');
            return Promise.resolve();
          };
          Promise.resolve(open()).then(() => closeScanModal()).catch(() => {});
        };
      }


      function showCurriculumSuggestions(subjectKey, text) {
        const box = $('scan-curriculum-box');
        const list = $('scan-curriculum-list');
        if (!box || !list || !window.VSCurriculum) { if (box) box.style.display = 'none'; return; }
        let matches = VSCurriculum.findBestTopics(subjectKey, text, 8);
        const levelDet = scan.levelDet || detectLevel(text, subjectKey);
        scan.levelDet = levelDet;
        // Preferisci argomenti del livello riconosciuto
        if (levelDet && levelDet.level && matches.length) {
          const preferred = matches.filter(m => m.level === levelDet.level);
          const others = matches.filter(m => m.level !== levelDet.level);
          matches = (preferred.length ? preferred.concat(others) : matches).slice(0, 4);
        } else {
          matches = matches.slice(0, 4);
        }
        if (!matches.length) { box.style.display = 'none'; list.innerHTML = ''; scan.curriculumPick = null; return; }
        box.style.display = '';
        const levelBadge = levelDet && levelDet.confidence > 0.25
          ? `<div style="font-size:12.5px;margin-bottom:8px;padding:6px 10px;border-radius:8px;background:rgba(79,70,229,.08);border:1px solid rgba(79,70,229,.18);">
              <b>Livello riconosciuto:</b> ${esc(levelDet.label)}
              <span style="opacity:.7;"> · affidabilità ${levelDet.confidence > 0.55 ? 'alta' : levelDet.confidence > 0.35 ? 'media' : 'bassa'}</span>
            </div>`
          : '';
        const levelLabel = (lv) => lv === 'primaria' ? 'Primaria' : lv === 'media' ? 'Media' : lv === 'superiori' ? 'Superiori' : lv;
        list.innerHTML = levelBadge + matches.map((m, i) => {
          const nuclei = (m.nuclei || []).slice(0, 3).join(' · ');
          const sameLevel = levelDet && m.level === levelDet.level;
          return `<button type="button" class="btn scan-curr-item" data-idx="${i}" style="text-align:left;justify-content:flex-start;padding:10px 12px;white-space:normal;height:auto;line-height:1.35;${sameLevel ? 'border-color:rgba(79,70,229,.45);' : ''}">
            <span style="font-weight:600;">${esc(m.topicTitle)}</span>
            <span style="display:block;font-size:12px;opacity:.75;margin-top:2px;">${esc(m.unitTitle)} · ${esc(levelLabel(m.level))}${sameLevel ? ' · consigliato' : ''}</span>
            ${nuclei ? `<span style="display:block;font-size:11.5px;opacity:.65;margin-top:3px;">${esc(nuclei)}</span>` : ''}
          </button>`;
        }).join('');
        scan.curriculumMatches = matches;
        scan.curriculumPick = null;
        list.querySelectorAll('.scan-curr-item').forEach(btn => {
          btn.addEventListener('click', () => {
            list.querySelectorAll('.scan-curr-item').forEach(b => b.style.outline = '');
            btn.style.outline = '2px solid var(--accent, #4f46e5)';
            const m = matches[+btn.dataset.idx];
            scan.curriculumPick = m;
            $('scan-topic').value = m.topicTitle;
            $('scan-topic').dataset.touched = '1';
            if (m.unitTitle && !$('scan-unit').value) $('scan-unit').value = m.unitTitle;
            VSApp.toast('Argomento del curriculum selezionato: ' + m.topicTitle);
          });
        });
      }


      /** Router di competenza sul testo scansionato (v42.9ab) */
      function routeCompetence(text) {
        const g = detectGrammarExercise(text);
        const m = detectMathExercise(text);
        scan.grammarEx = g;
        scan.mathEx = m;
        const gOk = g && g.confidence >= 0.28;
        const mOk = m && m.confidence >= 0.28;
        let kind = 'lesson';
        if (gOk && mOk) kind = (g.confidence >= m.confidence && g.confidence >= 0.45) ? 'grammar' : (m.confidence >= 0.45 ? 'math' : (g.confidence >= m.confidence ? 'grammar' : 'math'));
        else if (gOk) kind = 'grammar';
        else if (mOk) kind = 'math';
        return { kind, grammar: g, math: m };
      }

      function updateMakeLessonGuidance(text) {
        const route = routeCompetence(text || $('scan-ocr-text') && $('scan-ocr-text').value || scan.text || '');
        let tip = $('scan-competence-tip');
        if (!tip) {
          const footer = document.querySelector('#modal-scan .modal-footer');
          const host = $('scan-pane-2');
          tip = document.createElement('div');
          tip.id = 'scan-competence-tip';
          tip.setAttribute('role', 'status');
          tip.style.cssText = 'display:none;margin:0 0 10px;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.4;';
          if (host) host.appendChild(tip);
          else if (footer) footer.parentNode.insertBefore(tip, footer);
        }
        const label = $('scan-make-label');
        if (route.kind === 'grammar' && route.grammar) {
          tip.style.display = '';
          tip.style.background = 'linear-gradient(135deg,rgba(79,70,229,.08),rgba(124,92,255,.10))';
          tip.style.border = '1px solid rgba(79,70,229,.25)';
          tip.innerHTML = '<b>Consiglio:</b> questo testo sembra un esercizio di <b>' + esc(route.grammar.label) + '</b>. Usa il laboratorio sopra per svolgerlo; «Prepara la lezione» resta utile se vuoi anche teoria e ripasso.';
          if (label && !label.querySelector('.spinner')) label.textContent = 'Prepara comunque la lezione';
        } else if (route.kind === 'math' && route.math) {
          tip.style.display = '';
          tip.style.background = 'linear-gradient(135deg,rgba(14,165,233,.08),rgba(56,189,248,.10))';
          tip.style.border = '1px solid rgba(14,165,233,.25)';
          tip.innerHTML = '<b>Consiglio:</b> questo testo sembra un <b>compito di matematica da svolgere</b>. Aprilo nel laboratorio per calcoli e passaggi; «Prepara la lezione» se ti serve anche la teoria.';
          if (label && !label.querySelector('.spinner')) label.textContent = 'Prepara comunque la lezione';
        } else {
          tip.style.display = 'none';
          tip.innerHTML = '';
          if (label && !label.querySelector('.spinner')) {
            const attach = $('scan-attach');
            const isAppend = attach && attach.value;
            label.textContent = isAppend ? 'Aggiungi alla lezione' : 'Prepara la lezione';
          }
        }
        return route;
      }


      function showReview(text) {
        scan.text = text;
        const det = detectSubject(text);
        scan.subjectKey = det.key;
        scan.ranking = det.ranking;
        scan.levelDet = detectLevel(text, det.key);
        $('scan-ocr-text').value = text;
        $('scan-topic').value = guessTopic(text);
        sel.value = det.key;
        renderSubjectBadge(det.key, det.confidence, det.ranking);
        updateQuality(text);
        showCurriculumSuggestions(det.key, text);
        showGrammarExerciseBanner(text);
        showMathExerciseBanner(text);
        updateMakeLessonGuidance(text);
        // banner multi-pagina + riepilogo OCR
        try {
          let box = $('scan-pages-summary');
          if (!box) {
            box = document.createElement('div');
            box.id = 'scan-pages-summary';
            box.style.cssText = 'margin:0 0 10px;padding:10px 12px;border-radius:12px;background:rgba(15,118,110,.08);border:1px solid rgba(15,118,110,.2);font-size:13px;line-height:1.4';
            const pane = $('scan-pane-2');
            if (pane) pane.insertBefore(box, pane.firstChild);
          }
          const n = (scan.images && scan.images.length) || 0;
          const words = (text || '').trim().split(/\s+/).filter(Boolean).length;
          const lvl = scan.levelDet && scan.levelDet.level ? scan.levelDet.level : '';
          box.innerHTML = '<b>' + (n > 1 ? n + ' pagine unite' : (n === 1 ? '1 pagina' : 'Testo')) +
            '</b> · ~' + words + ' parole' +
            (lvl ? ' · livello stimato: ' + lvl : '') +
            '<div style="opacity:.75;margin-top:4px;font-size:12px;">Controlla la materia e correggi il testo se serve, poi prepara la lezione.</div>';
        } catch (_e) {}
        goStep(2);
      }

      function renderSubjectBadge(key, conf, ranking) {
        const s = SUBJECTS[key] || SUBJECTS.scienze;
        $('subject-icon').textContent = s.icon;
        $('subject-name').textContent = s.name;
        const confLabel = conf == null ? 'Materia scelta da te' :
          (conf > 0.55 ? 'Alta' : conf > 0.3 ? 'Media' : 'Bassa') + ' affidabilità' +
          (conf != null ? ' (' + Math.round(conf * 100) + '%)' : '');
        $('subject-conf').textContent = conf == null ? confLabel : 'Materia riconosciuta · ' + confLabel;
        const alts = (ranking || []).filter(r => r.key !== key).slice(0, 2)
          .map(r => (SUBJECTS[r.key] ? SUBJECTS[r.key].name : r.key) + (r.pct ? ' ' + r.pct + '%' : ''));
        $('subject-alt').textContent = alts.length
          ? 'Altre possibili: ' + alts.join(' · ') + ' — correggi dal menu se serve'
          : 'Nessuna alternativa forte — la materia sembra corretta';
      }

      // ------------------------------------------------------------------
      // Motore lezione LOCALE (offline)
      // ------------------------------------------------------------------
      function splitSentences(text) {
        return text.replace(/\n(?=[a-zà-ú])/g, ' ').replace(/\n/g, '. ')
          .split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9«"])/)
          .map(s => s.replace(/^[.\s•*·\-–]+/, '').replace(/\.\.+/g, '.').trim())
          .filter(s => s.length > 25 && s.split(' ').length >= 5 && /[a-zà-ú]{3}/.test(s));
      }

      function extractKeywords(text, n = 12) {
        const freq = new Map();
        const proper = new Map();
        const tokens = text.split(/[^A-Za-zÀ-ÿ']+/).filter(Boolean);
        tokens.forEach((raw, i) => {
          const w = raw.replace(/^[a-z]+'/i, '').toLowerCase();
          if (w.length < 4 || STOPWORDS.has(w)) return;
          freq.set(w, (freq.get(w) || 0) + 1);
          if (/^[A-ZÀ-Ú][a-zà-ú]+$/.test(raw) && i > 0 && !/[.!?]$/.test(tokens[i - 1])) proper.set(w, raw);
        });
        return [...freq.entries()]
          .map(([w, f]) => ({ word: proper.get(w) || w, score: f * (proper.has(w) ? 1.6 : 1) * Math.min(1.5, 0.6 + w.length / 10) }))
          .sort((a, b) => b.score - a.score).slice(0, n);
      }

      function scoreSentences(sentences, keywords) {
        const kwSet = new Map(keywords.map(k => [k.word.toLowerCase(), k.score]));
        return sentences.map((s, idx) => {
          const lw = s.toLowerCase();
          let sc = 0;
          kwSet.forEach((v, k) => { if (lw.includes(k)) sc += v; });
          if (/\b(è|sono|si chiama|viene detto|vengono dett|consiste|significa|indica|definisce)\b/.test(lw)) sc *= 1.25;
          if (/\b\d{3,4}\b/.test(s)) sc *= 1.15;
          sc = sc / Math.sqrt(s.split(' ').length);
          return { s, idx, sc };
        });
      }

      function extractDefinitions(sentences) {
        const defs = [];
        const re = /^(?:(?:il|lo|la|i|gli|le|l'|un|una|uno)\s+)?([A-Za-zÀ-ÿ' ]{3,40}?)\s+(?:è|sono|si chiama|si chiamano|viene detto|viene detta|consiste|indica|significa)\s+(.{12,180})$/i;
        sentences.forEach(s => {
          const m = s.match(re);
          if (m && m[1].split(' ').length <= 4) defs.push({ term: cap(m[1].trim()), def: cap(m[2].replace(/[.;]+$/, '')) + '.' });
        });
        const seen = new Set();
        return defs.filter(d => { const k = d.term.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
      }

      const INTRO_TEMPLATES = {
        storia: t => `Oggi viaggiamo nel tempo per scoprire ${t}. Cercheremo di capire chi erano i protagonisti, quando e dove si sono svolti i fatti, quali sono state le cause e cosa è cambiato dopo.`,
        geografia: t => `Oggi esploriamo ${t}. Osserveremo territorio, ambiente e persone, e capiremo come il luogo influenza il modo di vivere di chi lo abita.`,
        scienze: t => `Oggi indossiamo il camice da scienziati per studiare ${t}. Capiremo come funziona, da quali parti è formato e perché è importante per la vita.`,
        matematica: t => `Oggi lavoriamo su ${t}. Prima capiamo il concetto con parole semplici, poi vediamo le regole da ricordare e infine come applicarle negli esercizi.`,
        fisica: t => `Oggi studiamo ${t}: un fenomeno che incontriamo ogni giorno, anche se spesso non ce ne accorgiamo. Vedremo le grandezze in gioco e le leggi che lo descrivono.`,
        chimica: t => `Oggi entriamo nel mondo della materia con ${t}. Scopriremo di cosa sono fatte le sostanze e come si trasformano.`,
        italiano: t => `Oggi ci occupiamo di ${t}. Capiremo la regola, vedremo esempi chiari e impareremo a riconoscerla nelle frasi.`,
        letteratura: t => `Oggi leggiamo insieme ${t}. Conosceremo il contesto, i personaggi o l'autore, e i temi principali del testo.`,
        inglese: t => `Today we study ${t}! Vediamo insieme le regole principali, le parole nuove e gli esempi per usarle correttamente.`,
        arte: t => `Oggi impariamo a guardare con occhi nuovi ${t}: lo stile, le tecniche, il periodo storico e gli artisti protagonisti.`,
        musica: t => `Oggi ascoltiamo e studiamo ${t}, scoprendo gli elementi principali e come si collegano tra loro.`,
        tecnologia: t => `Oggi scopriamo ${t}: come funziona, da quali materiali o processi dipende e quale impatto ha sulla vita quotidiana e sull'ambiente.`,
        filosofia: t => `Oggi ragioniamo su ${t}. Seguiremo le domande che si ponevano i filosofi e le risposte che hanno proposto.`,
        civica: t => `Oggi parliamo di ${t}: regole, diritti e doveri che riguardano tutti noi come cittadini.`,
        religione: t => `Oggi approfondiamo ${t}, conoscendo testi, personaggi e significati principali.`,
        latino: t => `Oggi studiamo ${t}. Vediamo la regola, le desinenze da memorizzare e qualche esempio di traduzione.`
      };

      // Parole "compatibili": nome proprio con nome proprio, stessa terminazione (genere/numero)
      const isProper = w => /^[A-ZÀ-Ú]/.test(w);
      const compatible = (a, b) => isProper(a) === isProper(b) && (isProper(a) || a.slice(-1).toLowerCase() === b.slice(-1).toLowerCase());
      function makeQuizLocal(sentences, keywords, text) {
        const quiz = [];
        const kwWords = keywords.map(k => k.word).filter(w => w.length >= 4);
        const used = new Set();
        // 41.43 — «Popolazione, Genova, Riviera, Nazionale»: le parole con la maiuscola erano considerate tutte nomi propri, anche quelle maiuscole solo perché iniziano una frase o un titolo.
        // Un nome proprio vero è maiuscolo anche IN MEZZO alla frase; i distrattori di un nome proprio sono solo altri nomi propri veri, e mai la parte di un nome composto («Parco Nazionale»).
        const midCaps = new Set(), partOfName = new Set();
        String(text || sentences.join(' ')).split(/(?<=[.!?:])\s+|\n+/).forEach(sn => {
          const ws = sn.split(/\s+/).map(w => w.replace(/^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ]+$/g, ''));
          ws.forEach((w, i) => { if (i > 0 && /^[A-ZÀ-Ú][a-zà-ÿ]{3,}$/.test(w)) { midCaps.add(w); if (/^[A-ZÀ-Ú]/.test(ws[i - 1] || '') && i > 1) partOfName.add(w); if (/^[A-ZÀ-Ú]/.test(ws[i + 1] || '')) partOfName.add(w); } });
        });
        const properOk = w => midCaps.has(w) && !partOfName.has(w);

        // 41.45 — «Completa la frase» (date e parole mancanti) tolto su richiesta: non serviva.

        // 3) Vero / Falso — 41.90: solo frasi complete e sensate. Prima si scartano titoli, frasi con puntini, domande, frasi in prima persona o spezzate.
        // Una frase falsa si ottiene solo in modi sicuri: numero/anno cambiato, «non» tolto, coppia di contrari (nord↔sud...). Mai più parole scambiate a caso.
        const okStmt = x => {
          const t = String(x || '').trim();
          if (t.length < 40 || t.length > 200) return false;
          if (t.split(/\s+/).length < 7) return false;
          if (/\.\s*\.|…|\.\.\./.test(t)) return false;           // «Imparo con la carta. . . .»
          if (!/[.!]$/.test(t)) return false;                      // frase spezzata
          if (/\?/.test(t)) return false;                          // è già una domanda
          if (/^(imparo|io|mi|ti|ci|ricorda|ricordo|scrivi|leggi|rispondi|completa|osserva|guarda)\b/i.test(t)) return false;
          if ((t.match(/[A-ZÀ-Ú]{4,}/g) || []).length > 1) return false;   // titoli in maiuscolo
          if (t.split(/\s+/).length < 7 || /^[\d\W]/.test(t)) return false;
          return true;
        };
        const OPPOSITES = [['nord','sud'],['est','ovest'],['maggiore','minore'],['più','meno'],['alto','basso'],['alta','bassa'],['prima','dopo'],['antica','moderna'],['antico','moderno'],['caldo','freddo'],['calda','fredda'],['grande','piccolo'],['grandi','piccoli'],['lungo','corto'],['lunga','corta'],['aumenta','diminuisce'],['aumentano','diminuiscono'],['sempre','mai'],['tutti','nessuno'],['montagne','pianure'],['mare','montagna']];
        const falsify = sent => {
          let m = sent.match(/\b(\d{1,4})\b/);
          if (m) { const n = parseInt(m[1], 10); const alt = n >= 1000 ? n + [100, -100, 50, -50][n % 4] : (n > 20 ? n + [10, -10, 5][n % 3] : n + (n % 2 ? 2 : 3)); if (alt > 0 && alt !== n) return sent.replace(m[0], String(alt)); }
          if (/\bnon\s+/.test(sent) && !/\bnon solo\b/i.test(sent)) return sent.replace(/\bnon\s+/, '');
          for (const [a, b] of OPPOSITES) {
            const ra = new RegExp('\\b' + a + '\\b', 'i'), rb = new RegExp('\\b' + b + '\\b', 'i');
            if (ra.test(sent) && !rb.test(sent)) return sent.replace(ra, x => /^[A-ZÀ-Ú]/.test(x) ? cap(b) : b);
            if (rb.test(sent) && !ra.test(sent)) return sent.replace(rb, x => /^[A-ZÀ-Ú]/.test(x) ? cap(a) : a);
          }
          return null;
        };
        const pool = sentences.filter(x => !used.has(x) && okStmt(x));
        const seenTf = new Set();
        let wantFalse = false;
        for (const sent of pool) {
          if (quiz.length >= 8) break;
          const key = sent.toLowerCase().slice(0, 40);
          if (seenTf.has(key)) continue; seenTf.add(key);
          let stmt = sent, isTrue = true;
          if (wantFalse) { const f = falsify(sent); if (f && f !== sent) { stmt = f; isTrue = false; } }
          wantFalse = isTrue ? true : false;   // alterna vero / falso quando possibile
          quiz.push({ type: 'Vero o falso', question: stmt, options: ['Vero', 'Falso'], answer: isTrue ? 0 : 1, explanation: isTrue ? 'È vero: ' + sent : 'È falso. Il testo dice: ' + sent });
        }

        return quiz.slice(0, 10);
      }

      const EXERCISE_VERBS = 'spiega|descrivi|rispondi|completa|indica|sottolinea|scrivi|elenca|individua|calcola|risolvi|leggi|osserva|collega|trova|cerca|confronta|esegui|disegna|inserisci|riassumi|racconta|motiva|analizza|traduci|coniuga|rileggi|costruisci|rappresenta|verifica|esprimi|spiegate|descrivete|rispondete|completate|scegli|cerchia|abbina|ricopia|volgi|trasforma|metti';
      const EXERCISE_RE = new RegExp('^\\s*(?:\\(?\\d+[.)]|[a-h][.)]|[•▪■□*-])?\\s*(?:' + EXERCISE_VERBS + ')\\b', 'i');
      const EXERCISE_HEAD = /^\s*(esercizi|esercitazione|attività|verifica|mettiti alla prova|compito|compiti|laboratorio|ripasso|verifico|lavoro)\b[\s\w]*:?\s*$/i;

      function splitExercises(text) {
        const lines = text.split('\n');
        const content = [], tasks = [];
        let inEx = false;
        lines.forEach(l => {
          const t = l.trim();
          if (!t) { content.push(''); return; }
          if (EXERCISE_HEAD.test(t) && t.length < 40) { inEx = true; return; }
          if (EXERCISE_RE.test(t) || (inEx && /^\(?\d+[.)]/.test(t))) { tasks.push(t.replace(/^\(?\d+[.)]\s*/, '')); inEx = true; return; }
          if (inEx && tasks.length && !/^[A-ZÀ-Ú]{4,}/.test(t) && t.length < 140) { tasks[tasks.length - 1] += ' ' + t; return; }
          inEx = false;
          content.push(l);
        });
        return { content: content.join('\n').trim() || text, tasks };
      }

      const TASK_TIPS = [
        [/^(spiega|motiva|esprimi)/i, 'Rispondi con frasi complete: di\' cosa, perché e con quali conseguenze. Usa le parole chiave della lezione.'],
        [/^(descrivi|racconta)/i, 'Procedi con ordine, dal generale al particolare, e cita le caratteristiche principali con un esempio.'],
        [/^(calcola|risolvi|esegui|verifica)/i, 'Scrivi i dati, individua la regola o la formula da usare, svolgi un passaggio alla volta e controlla il risultato alla fine.'],
        [/^(completa|inserisci|scegli|metti)/i, 'Leggi tutta la frase prima di completarla: la parola deve avere senso e concordare in genere e numero.'],
        [/^(elenca|individua|indica|trova|cerca|sottolinea|cerchia)/i, 'Rileggi il testo cercando solo ciò che chiede la consegna, poi riportalo in un elenco puntato ordinato.'],
        [/^(riassumi|rileggi)/i, 'Trova l\'idea principale di ogni paragrafo e collegale con connettivi come "prima", "poi", "quindi", "infine".'],
        [/^(confronta|analizza)/i, 'Prepara una piccola tabella con somiglianze e differenze: ti aiuta a scrivere una risposta chiara.'],
        [/^(traduci|coniuga|volgi|trasforma)/i, 'Individua prima il verbo e il soggetto, poi gli altri elementi della frase; controlla tempi e desinenze.'],
        [/^(disegna|rappresenta|costruisci|collega|abbina)/i, 'Fai prima uno schizzo o una mappa veloce con i collegamenti principali, poi completa i dettagli.']
      ];

      function buildHomework(tasks, sections) {
        return tasks.slice(0, 8).map(task => {
          const verb = task.replace(/^[^A-Za-zÀ-ÿ]+/, '');
          const tip = (TASK_TIPS.find(([re]) => re.test(verb)) || [null, 'Rileggi con attenzione la consegna e rispondi usando i concetti chiave della lezione.'])[1];
          const kws = extractKeywords(task, 4).map(k => k.word.toLowerCase());
          const sec = sections.find(s => kws.some(k => s.content.toLowerCase().includes(k)));
          return { task, tip: tip + (sec ? ` Ripassa la parte "${sec.title}".` : '') };
        });
      }

      // Tiene la lezione unita: al massimo 3 capitoli, niente paragrafi minuscoli
      function unifySections(list, max = 3, minLen = 260) {
        const out = list.filter(x => x && String(x.content || '').trim()).map(x => ({ title: String(x.title || '').trim() || 'Capitolo', content: String(x.content).trim() }));
        const join = i => { const a = out[i], b = out[i + 1]; a.content = a.content + ' ' + b.content; if (a.title.length + b.title.length < 46 && a.title !== b.title && !/\s(e|ed)\s/i.test(a.title + ' ' + b.title)) a.title = a.title.replace(/^\d+[.)]\s*/, '') + (/^[aeiouAEIOU]/.test(b.title.replace(/^\d+[.)]\s*/, '')) ? ' ed ' : ' e ') + b.title.replace(/^\d+[.)]\s*/, '').replace(/^./, c => c.toLowerCase()); out.splice(i + 1, 1); };
        while (out.length > 1) {
          let k = -1, best = Infinity;
          out.forEach((x, i) => { if (x.content.length < best) { best = x.content.length; k = i; } });
          if (out.length <= max && best >= minLen) break;
          if (k === out.length - 1) k--; else if (k > 0 && out[k - 1].content.length < out[k + 1].content.length) k--;
          join(k);
        }
        out.forEach(x => x.title = x.title.replace(/^\d+[.)]\s*/, ''));
        return out;
      }

      function buildLocalLesson(fullText, subjectKey, topic) {
        const { content: text, tasks } = splitExercises(fullText);
        const sentences = splitSentences(text);
        const keywords = extractKeywords(text, 14);
        const scored = scoreSentences(sentences, keywords);
        const best = sentences.length <= 14 ? scored.slice() : scored.slice().sort((a, b) => b.sc - a.sc).slice(0, Math.min(14, Math.max(6, Math.ceil(sentences.length * 0.5))));
        const ordered = best.sort((a, b) => a.idx - b.idx).map(o => o.s);

        // Raggruppa in 3-4 sezioni
        const nSec = ordered.length >= 10 ? 3 : ordered.length >= 5 ? 2 : 1;
        const per = Math.ceil(ordered.length / nSec) || 1;
        const sections = [];
        const usedTitles = new Set();
        for (let i = 0; i < nSec; i++) {
          const chunk = ordered.slice(i * per, (i + 1) * per);
          if (!chunk.length) continue;
          // Titolo: l'inizio della prima frase (es. "Roma fu fondata"), più naturale delle parole chiave
          let tw = chunk[0].split(/[,;:(]/)[0].replace(/[.!?]+$/, '').split(/\s+/).slice(0, 7);
          const STOPT = /^(il|lo|la|i|gli|le|un|uno|una|di|del|della|dei|delle|degli|a|al|alla|ai|agli|da|dal|dalla|in|nel|nella|nei|con|su|sul|sulla|per|tra|fra|e|o|che|chi|cui|non|si|ma|come|quando|dove|intorno|lungo|era|erano|è|sono|fu|ha|hanno)$/i;
          while (tw.length > 2 && STOPT.test(tw[tw.length - 1])) tw.pop();
          let title = tw.join(' ');
          { const kw2 = extractKeywords(chunk.join(' '), 2).map(k => cap(k.word)); if (kw2.length) title = kw2.join(' · '); }   // il titolo non ricopia l'inizio del paragrafo
          if (title.split(/\s+/).length < 1 || usedTitles.has(title)) {
            const kws = extractKeywords(chunk.join(' '), 2).map(k => k.word);
            title = kws[0] ? cap(kws[0]) : `Parte ${i + 1}`;
          }
          usedTitles.add(title);
          sections.push({ title, content: chunk.join(' ') });
        }
        if (!sections.length) sections.push({ title: 'Il testo', content: text.slice(0, 900) });
        const unified = unifySections(sections); sections.length = 0; sections.push(...unified);

        // 41.50: se c'è un argomento del curriculum, usa i nuclei come titoli di sezione e arricchisci termini
        const curr = (typeof scan !== 'undefined' && scan.curriculumPick) ? scan.curriculumPick : null;
        if (curr && (curr.nuclei || []).length) {
          const byN = curr.nuclei.map(n => {
            const nl = n.toLowerCase();
            const hit = ordered.filter(s => nl.split(/\s+/).filter(w => w.length > 3).some(w => s.toLowerCase().includes(w)));
            return { title: n, content: (hit.length ? hit : ordered.slice(0, 2)).join(' ') };
          }).filter(s => s.content);
          if (byN.length >= 2) { sections.length = 0; sections.push(...byN); }
        }

        let keyTerms = extractDefinitions(sentences).map(d => ({ term: d.term, definition: d.def }));
        if (curr && (curr.terms || []).length) {
          const have = new Set(keyTerms.map(k => k.term.toLowerCase()));
          curr.terms.forEach(t => { if (!have.has(t.toLowerCase())) keyTerms.push({ term: t, definition: '' }); });
          keyTerms = keyTerms.slice(0, 14);
        }
        const remember = (curr && curr.nuclei && curr.nuclei.length) ? curr.nuclei.slice(0, 6) : keywords.slice(0, 8).map(k => cap(k.word));

        // Aneddoti e curiosità (41.59: sempre almeno qualcosa di pertinente se le banche hanno match)
        const lowText = (text + ' ' + topic).toLowerCase();
        const facts = pickLocalFacts(subjectKey, topic, text, sentences, ordered);
        const quiz = makeQuizLocal(sentences, keywords, text);
        const intro = (INTRO_TEMPLATES[subjectKey] || INTRO_TEMPLATES.scienze)(`"${topic}"`);

        return dedupeLesson({
          subject: subjectKey, topic, intro, sections, keyTerms, remember,
          anecdotes: facts.anecdotes, curiosities: facts.curiosities, quiz,
          homeworkTips: buildHomework(tasks, sections),
          summary: ordered.slice(0, 3).join(' '), engine: 'Motore locale'
        });
      }

      /* 41.59 — sceglie aneddoti e curiosità legati al testo (banche + numeri dal libro).
         Usata dal motore locale e, in second'ordine, per riempire lezioni AI che ne sono uscite vuote. */
      function pickLocalFacts(subjectKey, topic, text, sentences, ordered) {
        const lowText = ((text || '') + ' ' + (topic || '')).toLowerCase();
        const topicCur = TOPIC_CURIOSITIES.filter(c => c.k.some(k => lowText.includes(k))).map(c => ({ title: 'Lo sapevi?', text: c.x }));
        const pool = shuffle([...(ANECDOTES[subjectKey] || ANECDOTES.scienze)]);
        const isRel = a => a.k && a.k.some(k => lowText.includes(k));
        const relevant = pool.filter(isRel);
        // 41.59: se non c'è match stretto, prendi al massimo 1 aneddoto della materia SENZA parole chiave obbligatorie (ancora utile e non «a caso»)
        const soft = relevant.length ? relevant : pool.filter(a => !a.k).slice(0, 1);
        const anecdotes = soft.slice(0, 3).map(a => ({ title: a.t, text: a.x }));
        const used = new Set(ordered || []);
        const numFacts = (sentences || []).filter(s => !used.has(s)).filter(s => /\b\d+([.,]\d+)?\s?(%|km|metri|anni|milioni|miliardi|°|kg|abitanti|secoli|a\.\s?C)|\b1[0-9]{3}\b/.test(s)).slice(0, 2)
          .map(s => ({ title: 'Dal tuo libro', text: s, fromText: true }));
        const curiosities = [...topicCur.slice(0, 3), ...numFacts];
        if (curiosities.length < 2) curiosities.push(...soft.slice(3, 5).map(a => ({ title: a.t, text: a.x })));
        return { anecdotes, curiosities };
      }

      /* 41.59 — se la lezione (anche AI) non ha fatti, prova a riempirli dalla banca locale senza inventare. */
      function ensureFacts(L) {
        if (!L) return L;
        L.anecdotes = Array.isArray(L.anecdotes) ? L.anecdotes : [];
        L.curiosities = Array.isArray(L.curiosities) ? L.curiosities : [];
        if (L.anecdotes.length >= 1 && L.curiosities.length >= 1) return L;
        const text = [L.sourceText || '', L.intro || '', ...(L.sections || []).map(s => (s.title || '') + ' ' + (s.content || ''))].join(' ');
        const sents = text.split(/(?<=[.!?…])\s+/).filter(s => s && s.length > 30).slice(0, 40);
        const extra = pickLocalFacts(L.subject || 'scienze', L.topic || '', text, sents, []);
        if (!L.anecdotes.length && extra.anecdotes.length) L.anecdotes = extra.anecdotes.slice(0, 2);
        if (!L.curiosities.length && extra.curiosities.length) L.curiosities = extra.curiosities.slice(0, 3);
        // evita doppioni titolo+testo
        const seen = new Set();
        const uniq = arr => arr.filter(a => {
          const k = String(a.title || '') + '|' + String(a.text || '').slice(0, 60);
          if (seen.has(k)) return false; seen.add(k); return true;
        });
        L.anecdotes = uniq(L.anecdotes).slice(0, 4);
        L.curiosities = uniq(L.curiosities).slice(0, 5);
        return L;
      }

      // ------------------------------------------------------------------
      // Motore lezione GEMINI
      // ------------------------------------------------------------------
      // 41.39 — LA LEZIONE NASCE DALLA FUSIONE DI DUE AI.
      // Due motori (o lo stesso motore con due «ruoli» se ce n'è uno solo) scrivono ognuno la propria lezione dallo stesso testo; poi il codice le fonde:
      // base = la più fedele e completa; dall'altra si prendono solo le frasi che aggiungono concetti del libro mancanti, i termini, le domande migliori,
      // i fatti curiosi confermati dal testo (o da entrambe) e i soggetti per le immagini. La lezione si mostra SOLO dopo la fusione.
      const ROLES = {
        fedele: 'IL TUO RUOLO: precisione. Segui il filo del libro, nello stesso ordine, e non perdere nessun concetto importante.',
        didattico: 'IL TUO RUOLO: chiarezza didattica. Spiega i collegamenti causa-effetto e gli esempi che il libro contiene, in modo vivo e semplice, e prepara domande che controllano la comprensione.'
      };
      function lessonPrompt(text, subjectKey, topic, role) {
        const subjectName = SUBJECTS[subjectKey].name;
        return `Sei un insegnante italiano attento e preciso. Ti do il testo fotografato da un libro scolastico (può contenere piccoli errori di lettura: correggili mentalmente).
${ROLES[role] || ROLES.fedele}
Materia probabile: ${subjectName}. Argomento probabile: ${topic}.
REGOLA PRINCIPALE: la lezione deve dire le STESSE cose del libro, nello stesso ordine, con le stesse parole chiave del libro. Puoi solo spiegarle con frasi più semplici e più brevi. È VIETATO aggiungere informazioni che nel testo non ci sono: niente date, numeri, nomi di persone, luoghi o eventi nuovi. Se una cosa non è scritta nel testo, non scriverla.
1) Conferma o correggi la materia scegliendo UNA chiave tra: ${Object.keys(SUBJECTS).join(', ')}. Come titolo usa il titolo o l'argomento del libro.
2) Scrivi UNA lezione unitaria che segue il filo del libro, in italiano semplice per un bambino. L'introduzione (2 frasi) dice di cosa parla la pagina. Poi 2 o 3 capitoli al massimo: ognuno è un paragrafo unico di 4-8 frasi collegate con connettivi (perché, quindi, infatti, poi) che riprende una parte del libro in ordine. Copri TUTTI i concetti importanti del testo, senza saltarne e senza inventarne.
3) "keyTerms": le parole importanti che compaiono nel testo, con il significato preso dal testo.
4) "anecdotes" e "curiosities": fatti interessanti legati all'argomento di QUESTA pagina, raccontati in modo curioso per un bambino. Se nel testo c'è qualcosa di curioso, usalo ("fromText": true). Se nel testo non c'è nulla, scrivi comunque 1 aneddoto e 1 curiosità (non di più) su ciò che la pagina nomina (il luogo, la persona, l'animale, il fenomeno, l'oggetto), con "fromText": false: devono essere fatti NOTI e SICURI, di quelli che si trovano in un'enciclopedia per ragazzi, SENZA numeri, date o cifre, adatti ai minori. Se non sei sicuro al 100% di un fatto, non scriverlo. Niente storie generiche sulla materia.
5) QUIZ di 8 domande a scelta multipla (4 opzioni, una sola corretta). NON ricopiare le frasi della lezione togliendo una parola: la verifica deve controllare se il bambino ha CAPITO. Varia il tipo: perché…, che cosa succede se…, qual è la differenza…, a cosa serve…, quale collegamento c'è tra…, e al massimo 1 vero/falso. Usa parole diverse da quelle dei capitoli. La risposta giusta deve comunque potersi ricavare dal testo; i 3 distrattori devono essere plausibili (stesso argomento, stessa lunghezza), mai assurdi. Nella spiegazione riporta la frase del libro che contiene la risposta. Cambia la posizione della risposta giusta da una domanda all'altra.
5b) NIENTE RIPETIZIONI: ogni informazione compare UNA SOLA volta in tutta la lezione. Capitoli, aneddoti, curiosità e termini non devono dire due volte la stessa cosa; il riassunto è fatto di poche idee chiave scritte con parole diverse, non di frasi copiate dai capitoli. Contenuti sempre adatti ai minori.
6) Se il testo contiene esercizi o un compito, aggiungi in "homeworkTips" consigli su come svolgerli (senza dare semplicemente le soluzioni).
7) "visuals": per l'introduzione e per OGNI capitolo (nello stesso ordine dei capitoli) decidi COME un'immagine aiuta a capire e ricordare. Per ogni capitolo scegli UN solo ruolo: "esempio" = nel capitolo c'è un luogo, monumento, oggetto, animale, pianta, persona storica o fenomeno reale e riconoscibile: indica da 1 a 2 soggetti, scritti come titolo di una pagina di Wikipedia in italiano (es. "Piramide di Giza", "Fotosintesi clorofilliana"), che compaiono DAVVERO nel capitolo; "struttura" = il capitolo descrive un processo a fasi, un ciclo o un confronto fra due cose: dai uno schema "scheme" con "kind" ("flusso" per fasi in ordine, "ciclo" se l'ultima fase riporta alla prima, "confronto" per due cose a confronto), un "title" breve e i passaggi presi dal testo (flusso e ciclo: da 3 a 6 passaggi "parts" di massimo 5 parole ciascuno; confronto: "a" e "b" con un nome "t" e da 2 a 4 punti "p" di massimo 6 parole); "astratto" = regola, definizione o idea senza nulla di concreto da mostrare: nessun soggetto. Meglio poche immagini giuste che tante generiche: se il capitolo non ha un soggetto preciso scegli "astratto". Per l'introduzione: da 1 a 2 soggetti concreti. Niente nudo, violenza, armi o immagini che spaventano.
Restituisci SOLO JSON valido con questa struttura:
{"subject":"chiave","topic":"Titolo argomento","intro":"2-3 frasi","sections":[{"title":"...","content":"paragrafo unico di 5-8 frasi collegate"}],"keyTerms":[{"term":"...","definition":"..."}],"remember":["concetto da ricordare"],"anecdotes":[{"title":"...","text":"...","fromText":true}],"curiosities":[{"title":"...","text":"...","fromText":true}],"quiz":[{"question":"...","options":["a","b","c","d"],"answer":0,"explanation":"..."}],"homeworkTips":[{"task":"testo dell'esercizio","tip":"come svolgerlo"}],"summary":"riassunto in 3 frasi","visuals":{"intro":["soggetto"],"chapters":[{"role":"esempio","subjects":["soggetto"]},{"role":"struttura","scheme":{"kind":"flusso","title":"titolo breve","parts":["fase 1","fase 2","fase 3"]}},{"role":"astratto"}]}}

TESTO DEL LIBRO:
${text.slice(0, 100000)}`;   // 42.8: era 12000 caratteri
      }
      // Valida la risposta di UN'AI (senza ancora togliere i doppioni: lo si fa dopo la fusione)
      function parseAiLesson(raw, text, subjectKey, topic) {
        let L;
        try {
          L = (window.VSJson && window.VSJson.parse) ? window.VSJson.parse(raw) : JSON.parse(raw);
        } catch (e) {
          throw new Error('Risposta AI non leggibile come lezione (JSON non valido)');
        }
        if (!L || !Array.isArray(L.sections)) throw new Error('Lezione non valida');
        L.subject = SUBJECTS[L.subject] ? L.subject : subjectKey;
        L.topic = L.topic || topic;
        L.quiz = (L.quiz || []).map(q => ({ ...q, answer: typeof q.answer === 'string' && Array.isArray(q.options) ? (/^\d+$/.test(q.answer) ? +q.answer : q.options.indexOf(q.answer)) : q.answer }))
          .filter(q => q.question && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length).map(q => ({ ...q, type: 'Scelta multipla' }));
        const subj = a => (Array.isArray(a) ? a : []).map(x => String(x || '').replace(/[«»"“”]/g, '').trim()).filter(x => x.length >= 3 && x.length < 60).slice(0, 3);
        const vr = L.visuals && typeof L.visuals === 'object' ? L.visuals : {};
        /* 42.5 — ogni capitolo può arrivare come elenco di soggetti (vecchio formato) o come {role, subjects, scheme} */
        const cap = x => Array.isArray(x) ? { role: '', subjects: x } : (x && typeof x === 'object' ? x : { role: '', subjects: [] });
        const rawSecs = L.sections.map((x, i) => { if (!(x && x.content)) return null; const c = cap((vr.chapters || [])[i]); const role = ['esempio', 'struttura', 'astratto'].includes(String(c.role || '').toLowerCase()) ? String(c.role).toLowerCase() : ''; return { title: x.title || 'Approfondimento', content: String(x.content), subj: role === 'astratto' ? [] : subj(c.subjects), role, scheme: cleanScheme(c.scheme) }; }).filter(Boolean);
        L._vis = { intro: subj(vr.intro), items: rawSecs.map(s => ({ text: s.title + ' ' + s.content, subj: s.subj, role: s.role, scheme: s.scheme })) };
        delete L.visuals;
        L.sections = rawSecs.map(s => ({ title: s.title, content: s.content }));
        if (!L.sections.length || L.quiz.length < 3) throw new Error('Lezione AI incompleta');
        L.sections = unifySections(L.sections);
        groundLesson(L, text);
        L.anecdotes = L.anecdotes || []; L.curiosities = L.curiosities || []; L.keyTerms = L.keyTerms || []; L.remember = L.remember || [];
        return L;
      }
      // Fine lavoro comune: soggetti delle immagini allineati ai capitoli finali, doppioni tolti, risposte giuste distribuite
      /* 42.5 — schema didattico: solo testo breve e già ripulito (niente markup); non valido → null */
      function cleanScheme(sc) {
        if (!sc || typeof sc !== 'object') return null;
        const t = (x, n) => String(x == null ? '' : x).replace(/[<>«»"“”]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
        const kind = ['flusso', 'ciclo', 'confronto'].includes(String(sc.kind || '').toLowerCase()) ? String(sc.kind).toLowerCase() : '';
        const title = t(sc.title, 50);
        if (kind === 'confronto') {
          const side = o => o && typeof o === 'object' ? { t: t(o.t || o.title || o.name, 30), p: (Array.isArray(o.p) ? o.p : []).map(x => t(x, 48)).filter(Boolean).slice(0, 4) } : null;
          const a = side(sc.a), b = side(sc.b);
          if (!a || !b || !a.t || !b.t || a.p.length < 2 || b.p.length < 2) return null;
          return { kind, title, a, b };
        }
        if (!kind) return null;
        const parts = (Array.isArray(sc.parts) ? sc.parts : []).map(x => t(x, 40)).filter(x => x.length >= 2).slice(0, 6);
        if (parts.length < 3) return null;
        return { kind, title, parts };
      }
      function finishAiLesson(L, text, extraVis) {
        const items = [].concat((L._vis && L._vis.items) || [], extraVis || []);
        const vis = { intro: [], chapters: L.sections.map(() => []) };
        const roleSeen = L.sections.map(() => ({})), schemeOf = L.sections.map(() => null);
        const vote = new Map();   // soggetto → in quanti elenchi compare
        const add = (arr, subj, w) => { subj.forEach(s => { const k = s.toLowerCase(); if (!arr.some(a => a.toLowerCase() === k)) arr.push(s); vote.set(k, (vote.get(k) || 0) + w); }); };
        const secK = L.sections.map(s => dToks(s.title + ' ' + s.content));
        items.forEach(it => {
          const k = dToks(it.text); let best = 0, bj = -1;
          secK.forEach((sk, j) => { const sim = dSim(k, sk, 2); if (sim > best) { best = sim; bj = j; } });
          if (bj >= 0 && best > 0.15) {
            add(vis.chapters[bj], it.subj, 1);
            if (it.role) roleSeen[bj][it.role] = (roleSeen[bj][it.role] || 0) + 1;
            if (it.scheme && !schemeOf[bj]) schemeOf[bj] = it.scheme;
          }
        });
        add(vis.intro, (L._vis && L._vis.intro) || [], 1);
        vis.chapters = vis.chapters.map(a => a.sort((x, y) => (vote.get(y.toLowerCase()) || 0) - (vote.get(x.toLowerCase()) || 0)).slice(0, 3));
        vis.intro = vis.intro.slice(0, 3);
        /* 42.5 — ruolo per capitolo: con uno schema valido → «struttura»; con soggetti → «esempio»; solo se NESSUNA AI ha un soggetto e almeno una dice «astratto» → nessuna immagine */
        vis.roles = vis.chapters.map((a, i) => schemeOf[i] ? 'struttura' : (a.length ? 'esempio' : (roleSeen[i].astratto ? 'astratto' : '')));
        vis.schemes = schemeOf;
        if (!vis.schemes.some(Boolean)) delete vis.schemes;
        if (!vis.roles.some(Boolean)) delete vis.roles;
        L.visuals = (vis.intro.length || vis.chapters.some(a => a.length) || vis.schemes || vis.roles) ? vis : undefined;
        delete L._vis;
        dedupeLesson(L);
        balanceQuiz(L, true);
        if (!L.summary) L.summary = (L.remember || []).slice(0, 3).join('. ') || L.intro || '';
        ensureFacts(L); // 41.59: aneddoti/curiosità anche se l'AI ne ha lasciati pochi
        return L;
      }
      // La fusione. cands = [{L, engine}] già validate. Restituisce la lezione finale.
      function fuseLessons(cands, text) {
        const kw = extractKeywords(text, 20).map(k => [...dToks(k.word)][0]).filter(Boolean);
        const srcK = dToks(text);
        const secText = L => L.sections.map(s => s.content).join(' ');
        const covers = L => { const t = dToks(secText(L)); return kw.filter(k => t.has(k)); };
        const score = L => (covers(L).length / Math.max(1, kw.length)) * 0.65 + Math.min(1, (L.faithful || 0) / 100) * 0.35;
        const ranked = cands.map(c => ({ ...c, score: score(c.L) })).sort((a, b) => b.score - a.score);
        const base = ranked[0].L, others = ranked.slice(1);
        const info = { engines: ranked.map(r => r.engine), baseEngine: ranked[0].engine, scores: ranked.map(r => Math.round(r.score * 100)), added: 0, facts: 0, questions: 0, terms: 0 };
        // 1) capitoli: si parte dalla lezione migliore e si aggiungono, dall'altra, le frasi che portano concetti del libro che mancano
        let uncovered = kw.filter(k => !new Set(covers(base)).has(k));
        const basePool = [base.intro, ...base.sections.map(s => s.content)].flatMap(dSplit).map(dToks);
        const perSec = base.sections.map(() => 0);
        others.forEach(o => o.L.sections.forEach(sec => dSplit(sec.content).forEach(sent => {
          if (info.added >= 4 || !uncovered.length) return;
          const st = dToks(sent), hit = uncovered.filter(k => st.has(k));
          if (!hit.length || dSame(sent, basePool, 0.7)) return;
          let bj = 0, best = -1; base.sections.forEach((b, j) => { const sim = dSim(st, dToks(b.content), 2); if (sim > best) { best = sim; bj = j; } });
          if (perSec[bj] >= 2) return;
          base.sections[bj].content = (base.sections[bj].content + ' ' + sent).trim(); perSec[bj]++; info.added++; basePool.push(st);
          uncovered = uncovered.filter(k => !hit.includes(k));
        })));
        if (!base.intro) base.intro = (others.find(o => o.L.intro) || { L: {} }).L.intro || '';
        if (!base.summary) base.summary = (others.find(o => o.L.summary) || { L: {} }).L.summary || '';
        // 2) termini, da ricordare, compiti: unione senza doppioni
        const seenT = new Set(), terms = [];
        [base, ...others.map(o => o.L)].forEach(L => (L.keyTerms || []).forEach(k => { const key = normW(k.term).trim(); if (key && !seenT.has(key)) { seenT.add(key); terms.push(k); } }));
        info.terms = Math.max(0, terms.length - (base.keyTerms || []).length); base.keyTerms = terms.slice(0, 12);
        const seenR = new Set();
        base.remember = [base, ...others.map(o => o.L)].flatMap(L => L.remember || []).filter(r => { const k = normW(r).trim().slice(0, 6); if (!k || seenR.has(k)) return false; seenR.add(k); return true; }).slice(0, 8);
        base.homeworkTips = [base, ...others.map(o => o.L)].flatMap(L => L.homeworkTips || []).filter((h, i, a) => h && h.task && a.findIndex(x => normW(x.task) === normW(h.task)) === i).slice(0, 8);
        // 3) verifica: le domande che controllano la comprensione passano avanti a quelle che ricopiano una frase della lezione
        const lessonSents = [base.intro, ...base.sections.map(s => s.content)].flatMap(dSplit).map(dToks);
        const isCopy = q => { const k = dToks(String(q.question || '').replace(/_{3,}/g, ' ')); return k.size >= 4 && lessonSents.some(p => { let i = 0; k.forEach(x => { if (p.has(x)) i++; }); return i / k.size >= 0.8; }); };
        const isTF = q => (q.options || []).length === 2;
        const lists = [base.quiz || [], ...others.map(o => o.L.quiz || [])], mixed = [];
        for (let i = 0; mixed.length < lists.reduce((a, l) => a + l.length, 0); i++) lists.forEach(l => { if (l[i]) mixed.push(l[i]); });
        const keptQ = [], keptK = [];
        [false, true].forEach(allowCopy => mixed.forEach(q => {
          if (keptQ.length >= 10 || keptQ.includes(q) || (!allowCopy && isCopy(q))) return;
          if (isTF(q) && keptQ.filter(isTF).length >= 2) return;
          const k = dToks(String(q.question || '').replace(/_{3,}/g, (q.options && q.options[q.answer]) || ' ') + ' ' + ((q.options && q.options[q.answer]) || ''));
          if (keptK.some(p => dSim(k, p, 3) >= 0.6)) return;
          keptQ.push(q); keptK.push(k);
        }));
        info.questions = keptQ.filter(q => !(base.quiz || []).includes(q)).length;
        base.quiz = keptQ;
        // 4) aneddoti e curiosità: restano solo quelli legati davvero a QUESTO testo (parole del libro + almeno una parola chiave); un fatto esterno solo se lo confermano entrambe le AI
        const relOf = f => { const t = dToks(f.text); let i = 0; t.forEach(x => { if (srcK.has(x)) i++; }); return t.size ? i / t.size : 0; };
        const kwHit = f => { const t = dToks((f.title || '') + ' ' + (f.text || '')); return kw.filter(k => t.has(k)).length; };
        const usedF = [];   // un fatto non compare due volte, nemmeno una volta come aneddoto e una come curiosità
        const pick = key => {
          const mine = [], all = cands.map((c, ci) => (c.L[key] || []).map(f => ({ ...f, _from: ci })));
          const flat = all.flat();
          flat.forEach(f => {
            if (!f || !f.text || !kwHit(f)) return;
            const inText = relOf(f) >= 0.55;
            const agreed = flat.some(g => g._from !== f._from && dSim(dToks(f.text), dToks(g.text), 3) >= 0.5);
            if (!inText && !agreed && f.fromText !== false) return;   // 42.9k: un fatto esterno passa se parla delle parole chiave della pagina (anche proposto da una sola AI), max 2 per elenco
            if (!inText && mine.filter(x => !x.fromText).length >= 2) return;
            const fk = dToks(f.text); if (usedF.some(p => dSim(fk, p, 3) >= 0.5)) return;
            usedF.push(fk); mine.push({ title: f.title, text: f.text, fromText: inText });
          });
          return mine.slice(0, 3);
        };
        const an = pick('anecdotes'), cu = pick('curiosities');
        info.facts = an.length + cu.length; base.anecdotes = an; base.curiosities = cu;
        // 5) immagini: i soggetti proposti da entrambe (quelli in comune prima)
        const extra = others.flatMap(o => (o.L._vis && o.L._vis.items) || []);
        base._vis = base._vis || { intro: [], items: [] };
        base._vis.intro = [...(base._vis.intro || []), ...others.flatMap(o => (o.L._vis && o.L._vis.intro) || [])];
        finishAiLesson(base, text, extra);
        base.fusion = info;
        return base;
      }
      async function buildFusedLesson(text, subjectKey, topic, engs, onStep) {
        const AI = window.AlgorAI;
        const pair = engs.length >= 2 ? [engs[0], engs[1]] : [engs[0], engs[0]];
        const roles = ['fedele', 'didattico'];
        const names = [...new Set(pair)].map(p => AI.nameOf(p));
        onStep && onStep(pair[0] === pair[1] ? names[0] + ': preparo due versioni della lezione…' : names.join(' e ') + ' preparano la lezione…');
        const one = (p, i) => AI.ask(lessonPrompt(text, subjectKey, topic, roles[i]), { provider: p, json: true, temperature: 0.2 })
          .then(raw => ({ ok: true, L: parseAiLesson(raw, text, subjectKey, topic), engine: p }))
          .catch(e => { console.warn('AI ' + p + ':', e); return { ok: false, error: e, engine: p }; });
        const seq = pair[0] === pair[1] && ['chrome', 'webllm', 'ollama'].includes(pair[0]);
        let res;
        if (seq) { res = [await one(pair[0], 0)]; onStep && onStep('Seconda versione…'); res.push(await one(pair[1], 1)); }
        else res = await Promise.all(pair.map(one));   // 42.9k: anche con lo stesso motore le due versioni partono INSIEME (prima la seconda aspettava la prima: tempo raddoppiato)
        const good = res.filter(r => r.ok);
        if (!good.length) throw res[0].error || new Error('Nessuna AI ha risposto');
        onStep && onStep(good.length > 1 ? 'Fondo le due risposte in un’unica lezione…' : 'Rifinisco la lezione…');
        let L;
        if (good.length > 1) L = fuseLessons(good, text);
        else {
          try { VSApp.toast('Una delle due AI non ha risposto: uso l’altra'); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
          L = finishAiLesson(good[0].L, text); L.fusion = { engines: [good[0].engine], baseEngine: good[0].engine, scores: [], added: 0, facts: 0, questions: 0, terms: 0, single: true };
        }
        L.engine = good.length > 1 ? (names.length > 1 ? names.join(' + ') : names[0] + ' · 2 versioni') + ' (fuse)' : AI.nameOf(good[0].engine);
        return L;
      }
      // Percorso con un solo motore «forzato» (riscrittura delle lezioni dall'editor) o senza elenco di motori: una sola AI
      async function buildGeminiLesson(text, subjectKey, topic, apiKey) {
        const prompt = lessonPrompt(text, subjectKey, topic, 'fedele');
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } })
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message || `Errore Gemini (${res.status})`); }
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        const L = finishAiLesson(parseAiLesson(raw, text, subjectKey, topic), text);
        L.engine = window.AlgorAI.label();
        return L;
      }

      // Fedeltà al libro: toglie ciò che l'AI ha inventato (numeri/date assenti dal testo, risposte non presenti nel libro)
      const normW = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ');
      function groundLesson(L, text) {
        const src = normW(text), srcWords = new Set(src.split(/\s+/).filter(Boolean));
        const nums = t => (String(t).match(/\d+(?:[.,]\d+)?/g) || []).map(n => n.replace(/[.,]/g, ''));
        const srcNums = new Set(nums(text));
        const numsOk = t => nums(t).every(n => srcNums.has(n));
        const stem = w => w.length > 5 ? w.slice(0, w.length - 2) : w;
        const srcStems = new Set([...srcWords].map(stem));
        const overlap = t => { const ws = normW(t).split(/\s+/).filter(w => w.length > 3); if (!ws.length) return 1; return ws.filter(w => srcWords.has(w) || srcStems.has(stem(w))).length / ws.length; };
        const split = t => String(t).split(/(?<=[.!?])\s+/);
        let dropped = 0;
        // Frasi senza numeri inventati e con parole che stanno davvero nel libro (via le aggiunte di fantasia)
        L.sections.forEach(sec => {
          const all = split(sec.content);
          let keep = all.filter(x => numsOk(x) && (x.split(/\s+/).length < 7 || overlap(x) >= 0.4));
          if (keep.length < Math.ceil(all.length / 2)) keep = all.filter(numsOk);
          dropped += all.length - keep.length;
          sec.content = keep.join(' ').trim();
        });
        L.sections = L.sections.filter(x => x.content);
        ['intro', 'summary'].forEach(k => { if (L[k]) L[k] = split(L[k]).filter(numsOk).join(' '); });
        // aneddoti/curiosità: niente numeri inventati; massimo 2 fatti esterni
        let ext = 0;
        const facts = arr => (arr || []).filter(f => numsOk(f.text + ' ' + f.title)).filter(f => {
          const inText = overlap(f.text) >= 0.6;
          f.fromText = inText;
          if (inText) return true;
          return ext++ < 2;
        });
        L.anecdotes = facts(L.anecdotes); L.curiosities = facts(L.curiosities);
        L.keyTerms = (L.keyTerms || []).filter(k => k && k.term && overlap(k.term) >= 0.5);
        (L.quiz || []).forEach(q => { q.options = q.options.map(o => String(o).replace(/^\s*[a-dA-D1-4][).:]\s+/, '').trim()); });
        const goodQ = (L.quiz || []).filter(q => { const a = q.options[q.answer]; return numsOk(q.question + ' ' + a) && overlap(a) >= 0.4; });
        if (goodQ.length >= 3) L.quiz = goodQ;
        L.faithful = Math.round(overlap(L.sections.map(x => x.content).join(' ')) * 100);
        return L;
      }

      // ---------------------------------------------------------------
      // Niente ripetizioni: ogni informazione compare una volta sola nella lezione.
      // Si confrontano le frasi (radici delle parole, "contenimento" ≥ soglia) tra capitoli, aneddoti, curiosità, termini, quiz.
      // Il riassunto, che per sua natura riprende il testo, viene accorciato in "idee chiave" invece di copiare frasi intere.
      // ---------------------------------------------------------------
      const dSplit = t => String(t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(x => x.trim());
      const dToks = t => new Set(normW(t).split(/\s+/).filter(w => w.length > 3).map(w => w.length > 5 ? w.slice(0, w.length - 2) : w));
      const dSim = (a, b, min = 4) => { if (a.size < min || b.size < min) return 0; let i = 0; a.forEach(x => { if (b.has(x)) i++; }); return i / Math.min(a.size, b.size); };
      const dJac = (a, b) => { let i = 0; a.forEach(x => { if (b.has(x)) i++; }); return i / (a.size + b.size - i || 1); };
      const dSame = (t, pool, th) => { const k = dToks(t); return pool.some(p => dSim(k, p) >= th); };
      function condense(sentence) {
        let t = String(sentence).replace(/\s*\([^)]*\)/g, '').trim();
        const cut = t.search(/[,;:]| (?:perché|dove|mentre|affinché|poiché|ma|quindi|infatti) /);
        if (cut > 25) t = t.slice(0, cut);
        const w = t.replace(/[.!?]+$/, '').split(/\s+/); if (w.length > 14) t = w.slice(0, 14).join(' ');
        return t.replace(/[.!?,;:]+$/, '') + '.';
      }
      function dedupeLesson(L) {
        const seen = [], removed = [];
        const note = (where, what) => removed.push({ where, what: String(what).slice(0, 80) });
        // 1) capitoli: una frase già detta (anche in un altro capitolo) non si ripete
        (L.sections || []).forEach((sec, si) => {
          const keep = [];
          dSplit(sec.content).forEach(x => { if (dSame(x, seen, 0.85)) note('capitolo ' + (si + 1), x); else { keep.push(x); seen.push(dToks(x)); } });
          sec.content = keep.join(' ');
        });
        L.sections = (L.sections || []).filter(x => x.content);
        // 2) titolo di capitolo che è l'inizio del suo stesso paragrafo → titolo ricavato dalle parole chiave
        L.sections.forEach((sec, i) => {
          const tt = normW(sec.title).trim().split(/\s+/).filter(Boolean), cc = normW(sec.content).trim().split(/\s+/);
          if (tt.length >= 3 && tt.every((w, k) => cc[k] === w)) {
            const kw = extractKeywords(sec.content, 2).map(k => cap(k.word));
            if (kw.length) { note('titolo ' + (i + 1), sec.title); sec.title = kw.join(' · '); }
          }
        });
        // 3) termini, "da ricordare", aneddoti, curiosità
        const termSeen = new Set();
        L.keyTerms = (L.keyTerms || []).filter(k => { const key = normW(k.term).trim(); if (!key || termSeen.has(key)) { note('termine', k.term); return false; } termSeen.add(key); return true; });
        const termStems = new Set([...termSeen].map(x => x.split(/\s+/)[0].slice(0, 6)));
        const remSeen = new Set();
        L.remember = (L.remember || []).filter(r => { const key = normW(r).trim().slice(0, 6); if (!key || remSeen.has(key) || termStems.has(key)) { note('da ricordare', r); return false; } remSeen.add(key); return true; });
        const factPool = [];
        const keepFact = (kind) => f => {
          const t = f.text || '';
          if (dSame(t, seen, 0.7) || dSame(t, factPool, 0.7)) { note(kind, f.title + ': ' + t); return false; }
          const k = dToks(t); factPool.push(k); seen.push(k); return true;
        };
        L.anecdotes = (L.anecdotes || []).filter(keepFact('aneddoto'));
        L.curiosities = (L.curiosities || []).filter(keepFact('curiosità'));
        // 4) quiz: la stessa domanda non compare due volte (restano almeno 3)
        const qSeen = [], qOk = (L.quiz || []).filter(q => { const k = dToks(q.question); if (qSeen.some(p => dSim(k, p, 3) >= 0.9)) { note('quiz', q.question); return false; } qSeen.push(k); return true; });
        if (qOk.length >= 3) L.quiz = qOk;
        // 5) riassunto: se ricopia frasi dei capitoli, diventa un elenco di idee chiave brevi (una per capitolo)
        const sums = dSplit(L.summary || '');
        const secPool = L.sections.flatMap(x => dSplit(x.content).map(dToks));
        if (sums.length && sums.every(x => dSame(x, secPool, 0.85))) {
          const secSets = L.sections.flatMap(x => dSplit(x.content).map(dToks));
          let idea = L.sections.map(x => condense(dSplit(x.content)[0] || '')).filter((x, i, a) => x.length > 12 && a.indexOf(x) === i).slice(0, 3);
          idea = idea.filter(x => { const k = dToks(x); return !secSets.some(p => dJac(k, p) >= 0.85); });   // accorciata ma ancora uguale a una frase del capitolo: non vale
          if (!idea.length) {                                                                               // frasi già brevi: si riassume con le parole chiave, senza ricopiare
            const kw = extractKeywords(L.sections.map(x => x.content).join(' '), 5).map(k => cap(k.word));
            if (kw.length >= 2) idea = ['Idee chiave: ' + kw.join(', ') + '.'];
          }
          if (idea.length) { note('riassunto', L.summary); L.summary = idea.join(' '); L.summaryCondensed = true; }
        }
        // 6) argomenti: lo stesso tema non si ripete in titoli, "da ricordare" e domande
        {
          const FILL = /^(e|ed|di|del|della|dei|a|ai|il|lo|la)$/;
          const cleanTitle = t => {
            const seenStem = new Set(), out = [];
            String(t).split(/\s*·\s*/).map(x => x.trim()).filter(Boolean).forEach(part => {
              const kept = [];
              part.split(/\s+/).forEach(w => { const k = normW(w).trim(); if (!k) return; if (FILL.test(k)) { kept.push(w); return; } const st = k.slice(0, 5); if (seenStem.has(st)) return; seenStem.add(st); kept.push(w); });
              while (kept.length && FILL.test(normW(kept[kept.length - 1]).trim())) kept.pop();
              while (kept.length && FILL.test(normW(kept[0]).trim())) kept.shift();
              if (kept.length) out.push(kept.join(' '));
            });
            return out.join(' · ');
          };
          L.sections.forEach(sec => { const nt = cleanTitle(sec.title); if (nt && nt !== sec.title) { note('titolo', sec.title); sec.title = nt; } });
          const tSeen = [];
          L.sections.forEach(sec => {
            let k = dToks(sec.title);
            if (k.size && tSeen.some(p => dJac(k, p) >= 0.6)) {
              const kw = extractKeywords(sec.content, 5).map(x => cap(x.word)).filter(w => { const kk = dToks(w); return kk.size && !tSeen.some(p => [...kk].every(z => p.has(z))); }).slice(0, 2);
              if (kw.length) { note('titolo', sec.title); sec.title = kw.join(' · '); k = dToks(sec.title); }
            }
            tSeen.push(k);
          });
          const titleStems = new Set([L.topic, ...L.sections.map(s => s.title)].flatMap(t => [...dToks(t)]));
          const rem2 = (L.remember || []).filter(r => { const k = dToks(r); return !(k.size && [...k].every(z => titleStems.has(z))); });
          if (rem2.length >= 3 || rem2.length === (L.remember || []).length) { (L.remember || []).filter(r => !rem2.includes(r)).forEach(r => note('da ricordare', r)); L.remember = rem2; }
          const fact = q => dToks(String(q.question || '').replace(/_{3,}/g, (q.options && q.options[q.answer] && !/^(vero|falso)$/i.test(q.options[q.answer])) ? q.options[q.answer] : ' '));
          const isTF = q => (q.options || []).length === 2 && /^vero$/i.test(String(q.options[0]).trim());
          const order = (L.quiz || []).map((q, i) => ({ q, i })).sort((a, b) => (isTF(a.q) - isTF(b.q)) || a.i - b.i);
          const kept = [], keptK = [];
          order.forEach(({ q, i }) => { const k = fact(q); if (keptK.some(p => dSim(k, p, 3) >= 0.6)) { note('quiz (stessa informazione)', q.question); return; } keptK.push(k); kept.push({ q, i }); });
          if (kept.length >= 4) L.quiz = kept.sort((a, b) => a.i - b.i).map(x => x.q);
        }
        L.dedupe = removed.length;
        return L;
      }
      // Coppie di frasi che dicono la stessa cosa in punti diversi della lezione (per controlli e test)
      function dedupeSource(t) {
        const seen = [];
        return String(t || '').split(/\n{2,}/).map(par => dSplit(par).filter(x => { if (dSame(x, seen, 0.9)) return false; seen.push(dToks(x)); return true; }).join(' ')).filter(Boolean).join('\n\n');
      }
      function balanceQuiz(L, force) {
        const qs = (L && L.quiz || []).filter(q => q && Array.isArray(q.options) && q.options.length >= 3 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
        if (qs.length < 3) return false;
        if (!force && qs.filter(q => q.answer === 0).length / qs.length < 0.5) return false;
        const n = Math.max(...qs.map(q => q.options.length));
        let bag = [];
        qs.forEach(q => {
          if (!bag.length) { bag = Array.from({ length: n }, (_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
          let t = bag.pop(); if (t >= q.options.length) t = q.options.length - 1;
          if (t === q.answer) return;
          const o = q.options.slice(), c = o[q.answer]; o[q.answer] = o[t]; o[t] = c;
          q.options = o; q.answer = t;
        });
        return true;
      }
      function repeatsIn(L) {
        const items = [];
        const add = (where, t) => dSplit(t).forEach(x => { const k = dToks(x); if (k.size >= 4) items.push({ where, x, k }); });
        add('intro', L.intro); (L.sections || []).forEach((s, i) => add('capitolo ' + (i + 1), s.content));
        (L.anecdotes || []).forEach((a, i) => add('aneddoto ' + (i + 1), a.text)); (L.curiosities || []).forEach((a, i) => add('curiosità ' + (i + 1), a.text));
        add('riassunto', L.summary);
        const out = [];
        for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (items[i].where !== items[j].where && ((items[i].where === 'riassunto' || items[j].where === 'riassunto') ? dJac(items[i].k, items[j].k) >= 0.85 : dSim(items[i].k, items[j].k) >= 0.85)) out.push([items[i].where, items[j].where, items[i].x.slice(0, 70)]);
        return out;
      }
      // strict = true: niente ripiego sul motore locale (serve per riscrivere le lezioni)
      async function buildLesson(text, subjectKey, topic, strict = false, onStep) {
        const apiKey = getApiKey();
        if (apiKey) {
          try {
            let engs = []; try { engs = window.AlgorAI.engines ? window.AlgorAI.engines() : []; } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
            // 41.39: con almeno un motore disponibile la lezione nasce dalla fusione di due risposte; la lezione viene mostrata solo a fusione finita
            if (engs.length) return await buildFusedLesson(text, subjectKey, topic, engs, onStep);
            return await buildGeminiLesson(text, subjectKey, topic, apiKey);
          }
          catch (e) { console.warn(e); if (strict) throw e; VSApp.toast('AI non disponibile (' + String((e && e.message) || e || 'motivo sconosciuto').slice(0, 110) + '): uso il motore locale, lezione più semplice'); }
        } else if (strict) throw new Error('Nessuna AI disponibile');
        return buildLocalLesson(text, subjectKey, topic);
      }
      function fillUnitPickers(subjectKey) {
        const all = getLessons();
        const units = [...new Set(all.filter(x => !subjectKey || x.subject === subjectKey).map(x => x.unit).filter(Boolean))];
        $('scan-unit-list').innerHTML = units.map(u => `<option value="${esc(u)}"></option>`).join('');
        const cur = $('scan-attach').value;
        $('scan-attach').innerHTML = `<option value="">Una lezione nuova</option>` + all.slice(0, 30).map(x => `<option value="${x.id}">Il seguito di: ${esc(x.topic)}${x.unit ? ' (' + esc(x.unit) + ')' : ''}</option>`).join('');
        if (cur && all.some(x => x.id === cur)) $('scan-attach').value = cur;
      }

      /* 41.90 — CONTROLLO DI QUALITÀ. Quando l'AI ha finito di preparare la lezione, prima di darla all'utente si controlla che:
         1) non ci siano ripetizioni (capitoli, fatti, termini, domande);
         2) le domande siano coerenti (ben formate, opzioni diverse, risposta valida, parlano davvero del libro / della lezione);
         3) tutti i temi principali del libro siano nella lezione E abbiano almeno una domanda, e ogni capitolo abbia la sua domanda;
         4) le foto ci siano (introduzione + un capitolo per foto): quelle mancanti si cercano di nuovo (2 tentativi).
         Dove manca qualcosa si ripara usando SOLO frasi del libro (niente invenzioni). Se qualcosa non si può riparare la lezione passa lo stesso, con un avviso. */
      const gHash = t => { let h = 0; String(t || '').split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) | 0; }); return Math.abs(h).toString(36); };
      const gTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
      async function qualityGate(L, text, say) {
        const say2 = m => { try { say && say(m); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} };
        const fixed = [], warn = [];
        const srcText = String(text || L.sourceText || '');
        const srcTok = dToks(srcText);
        L.sections = Array.isArray(L.sections) ? L.sections : [];
        const lessonTxt = () => [L.intro || '', ...L.sections.map(s => (s.title || '') + ' ' + (s.content || '')), ...(L.keyTerms || []).map(k => (k.term || '') + ' ' + (k.definition || ''))].join(' ');
        const stemOf = w => [...dToks(w)][0];

        // ---- 1) ripetizioni
        say2('Controllo che non ci siano ripetizioni…');
        try { dedupeLesson(L); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        try {
          let rep = repeatsIn(L);
          for (let n = 0; rep.length && n < 6; n++) {
            const r = rep[0];
            const w = /^(aneddoto|curiosit)/.test(r[1]) ? r[1] : (/^(aneddoto|curiosit)/.test(r[0]) ? r[0] : null);
            if (!w) break;
            const idx = parseInt(w.replace(/\D/g, ''), 10) - 1;
            const arr = /^aneddoto/.test(w) ? L.anecdotes : L.curiosities;
            if (!arr || !arr[idx]) break;
            arr.splice(idx, 1); fixed.push('un fatto ripetuto tolto');
            rep = repeatsIn(L);
          }
          const left = repeatsIn(L); if (left.length) warn.push('restano ' + left.length + ' frasi molto simili');
        } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}

        // ---- 2) domande coerenti
        say2('Controllo le domande…');
        const okQ = q => {
          if (!q || typeof q.question !== 'string') return false;
          const qq = q.question.trim();
          if (qq.length < 12 || /\.\s*\.|…|\.\.\./.test(qq)) return false;
          const opts = Array.isArray(q.options) ? q.options.map(o => String(o == null ? '' : o).trim()) : [];
          if (opts.length < 2 || opts.some(o => !o)) return false;
          if (new Set(opts.map(o => normW(o).trim())).size !== opts.length) return false;
          if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= opts.length) return false;
          const k = dToks(qq + ' ' + opts[q.answer] + ' ' + (q.explanation || ''));
          if (Math.max(dSim(k, dToks(lessonTxt()), 2), dSim(k, srcTok, 2)) < 0.25) return false;   // la domanda non parla del libro né della lezione
          return true;
        };
        const nBefore = (L.quiz || []).length;
        let quiz = (L.quiz || []).filter(okQ);
        const seenQ = [];
        quiz = quiz.filter(q => { const k = dToks(q.question); if (seenQ.some(p => dSim(k, p, 3) >= 0.8)) return false; seenQ.push(k); return true; });
        if (quiz.length < nBefore) fixed.push((nBefore - quiz.length) + ' domande incoerenti o doppie tolte');
        const addQ = q => { if (!okQ(q)) return false; const k = dToks(q.question); if (seenQ.some(p => dSim(k, p, 3) >= 0.8)) return false; seenQ.push(k); quiz.push(q); return true; };

        // ---- 3) temi principali: nella lezione e nelle domande; ogni capitolo ha almeno una domanda
        say2('Controllo che tutti i temi siano usati…');
        const sents = splitSentences(srcText), kws = extractKeywords(srcText, 14);
        const themes = [];
        ((L.curriculum && L.curriculum.nuclei) || []).forEach(n => { const st = [...dToks(n)]; if (st.length) themes.push({ label: n, stems: st }); });
        kws.slice(0, 6).forEach(k => { const st = stemOf(k.word); if (st && !themes.some(t => t.stems.includes(st))) themes.push({ label: k.word, stems: [st] }); });
        const has = (tok, th) => th.stems.filter(x => tok.has(x)).length >= Math.max(1, Math.ceil(th.stems.length / 2));
        themes.forEach(th => {
          if (has(dToks(lessonTxt()), th)) return;
          const pool = L.sections.flatMap(x => dSplit(x.content).map(dToks));
          const cand = sents.find(x => x.length <= 240 && has(dToks(x), th) && !dSame(x, pool, 0.85));
          if (!cand || !L.sections.length) { warn.push('tema «' + th.label + '» non trovato nel libro'); return; }
          const ck = dToks(cand); let bj = L.sections.length - 1, best = -1;
          L.sections.forEach((x, j) => { const sm = dSim(ck, dToks(x.content), 2); if (sm > best) { best = sm; bj = j; } });
          L.sections[bj].content = L.sections[bj].content.replace(/\s+$/, '') + ' ' + cand;
          fixed.push('tema «' + th.label + '» aggiunto alla lezione');
        });
        const qTok = () => quiz.map(q => dToks(q.question + ' ' + (q.options || []).join(' ')));
        themes.forEach(th => {
          if (qTok().some(k => has(k, th))) return;
          const cands = sents.filter(x => has(dToks(x), th)).slice(0, 3);
          if (cands.length && makeQuizLocal(cands, kws, srcText).some(addQ)) fixed.push('domanda aggiunta sul tema «' + th.label + '»');
        });
        L.sections.forEach(sec => {
          const sk = dToks((sec.title || '') + ' ' + (sec.content || ''));
          if (qTok().some(k => dSim(k, sk, 2) >= 0.35)) return;
          if (makeQuizLocal(dSplit(sec.content), kws, srcText).some(addQ)) fixed.push('domanda aggiunta al capitolo «' + sec.title + '»');
        });
        if (quiz.length < 5) makeQuizLocal(sents, kws, srcText).forEach(q => { if (quiz.length < 5) addQ(q); });
        if (quiz.length < 3) warn.push('poche domande (' + quiz.length + ')');
        if (quiz.length >= 3) L.quiz = quiz.slice(0, 12); else warn.push('domande originali mantenute');
        try { balanceQuiz(L, true); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}

        // ---- 4) foto: introduzione + un capitolo per foto
        const IM = window.AlgorImages;
        if (IM && IM.enabled && L.id) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) warn.push('foto non cercate: sei offline');
          else {
            say2('Cerco le foto…');
            const slotsOf = () => [{ slot: 'intro', title: '', content: L.intro || '', i: -1 }].concat(L.sections.map((s, i) => ({ slot: 's' + i + '_' + gHash(s.title), title: s.title, content: s.content, i })));
            const stored = () => { try { return JSON.parse(localStorage.getItem('am_ph_v1_' + L.id) || '{}') || {}; } catch { return {}; } };
            const missing = () => { const st = stored(); return slotsOf().filter(s => !(st[s.slot] && st[s.slot].list && st[s.slot].list.length)); };
            try { await gTimeout(IM.prepare(L), 30000); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
            for (let round = 0; round < 2 && missing().length; round++) {
              say2(round ? 'Riprovo con altre parole di ricerca…' : 'Cerco le foto mancanti…');
              await Promise.all(missing().map(async s => {
                try {
                  const ctx = IM.lctx(L, s.title, s.content); if (ctx) ctx.slot = s.slot;
                  const subj = (SUBJECTS[L.subject] || {}).name || '';
                  const base = s.i >= 0 ? IM.qs(s.title, L, s.content, s.i) : [L.topic, L.topic + ' ' + subj];
                  const terms = (L.keyTerms || []).slice(round * 3, round * 3 + 3).map(k => k.term);
                  const queries = [...new Set([...base, ...terms, round ? L.topic + ' ' + subj : L.topic].map(x => String(x || '').trim()).filter(x => x.length >= 3))];
                  await gTimeout(IM.resolveSlot(L, s.slot, queries, ctx), 15000);
                } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
              }));
            }
            const still = missing();
            if (still.length) warn.push('foto mancanti per ' + still.map(s => s.i < 0 ? 'l’introduzione' : '«' + s.title + '»').join(', '));
            else fixed.push('foto presenti ovunque');
          }
        }

        L.quality = { checkedAt: Date.now(), fixed, warn };
        if (warn.length) { try { VSApp.toast('Lezione pronta. Nota: ' + warn.join('; ').slice(0, 140)); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} }
        return L;
      }

      async function makeLesson() {
        const text = $('scan-ocr-text').value.trim();
        if (text.length < 15) { VSApp.toast('Il testo è troppo corto per preparare una lezione'); return; }
        const route = updateMakeLessonGuidance(text);
        if (route && (route.kind === 'grammar' || route.kind === 'math') && !makeLesson._skipHint) {
          const labName = route.kind === 'grammar' ? (route.grammar && route.grammar.label) : 'Matematica e geometria';
          const ok = confirm('Questo testo sembra un esercizio di ' + labName + '.\n\n• Annulla e usa il laboratorio (consigliato per svolgerlo)\n• OK per preparare comunque una lezione di studio/ripasso');
          if (!ok) return;
        }
        makeLesson._skipHint = false;
        const subjectKey = sel.value;
        const topic = $('scan-topic').value.trim() || guessTopic(text);
        const btn = $('scan-make-lesson'), label = $('scan-make-label');
        try { closeLiveCam(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        btn.disabled = true;
        label.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> Preparo la lezione...`;
        let lesson = null;
        const unit = ($('scan-unit').value || '').trim();
        const prev = $('scan-attach').value ? getLessons().find(x => x.id === $('scan-attach').value) : null;
        const fullText = dedupeSource(prev ? (prev.sourceText || '') + '\n\n' + text : text);
        const topicFinal = prev && !$('scan-topic').dataset.touched ? prev.topic : topic;
        try {
          lesson = await buildLesson(fullText, prev ? prev.subject : subjectKey, topicFinal, false, step => { label.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> ${esc(step)}`; });
          lesson.sourceText = fullText;
          lesson.ocrEngine = scan.ocrEngine || 'Testo inserito';
          lesson.createdAt = prev ? prev.createdAt : Date.now();
          lesson.updatedAt = Date.now();
          lesson.id = prev ? prev.id : 'L' + lesson.createdAt;
          lesson.unit = unit || (prev && prev.unit) || '';
          if (scan.levelDet) {
            lesson.detectedLevel = {
              level: scan.levelDet.level,
              year: scan.levelDet.year,
              label: scan.levelDet.label,
              confidence: scan.levelDet.confidence
            };
          }
          if (scan.curriculumPick) {
            lesson.curriculum = {
              level: scan.curriculumPick.level,
              year: scan.curriculumPick.year,
              unitId: scan.curriculumPick.unitId,
              topicId: scan.curriculumPick.topicId,
              nuclei: scan.curriculumPick.nuclei || [],
              terms: scan.curriculumPick.terms || []
            };
            if (!lesson.unit && scan.curriculumPick.unitTitle) lesson.unit = scan.curriculumPick.unitTitle;
            // Se il motore locale ha prodotto poche sezioni, arricchisci con i nuclei del curriculum
            if ((!lesson.sections || lesson.sections.length < 2) && (scan.curriculumPick.nuclei || []).length) {
              lesson.sections = (scan.curriculumPick.nuclei || []).map(n => ({ title: n, content: (lesson.sections && lesson.sections[0] && lesson.sections[0].content) || '' }));
            }
            if ((!lesson.keyTerms || lesson.keyTerms.length < 2) && (scan.curriculumPick.terms || []).length) {
              const existing = new Set((lesson.keyTerms || []).map(k => (k.term || '').toLowerCase()));
              const extra = scan.curriculumPick.terms.filter(t => !existing.has(t.toLowerCase())).map(t => ({ term: t, definition: '' }));
              lesson.keyTerms = (lesson.keyTerms || []).concat(extra).slice(0, 12);
            }
            if ((!lesson.remember || lesson.remember.length < 2) && (scan.curriculumPick.nuclei || []).length) {
              lesson.remember = scan.curriculumPick.nuclei.slice(0, 5);
            }
          }
          if (prev) lesson.pages = (prev.pages || 1) + 1;
          lesson = await qualityGate(lesson, fullText, step => { label.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle;margin-right:6px;"></span> ${esc(step)}`; });   // 41.90: controllo prima di darla all'utente
          saveLesson(lesson, !prev);
          try { window.dispatchEvent(new CustomEvent('am:pages', { detail: { lessonId: lesson.id, append: !!prev, images: scan.images.map(i => ({ url: i.url, rot: i.rot || 0 })) } })); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}   // 41.38: pagine per «Figure dalla pagina»
          if (prev) VSApp.toast('Pagina aggiunta: la lezione ora è un unico racconto');
          window.dispatchEvent(new CustomEvent('am:lesson', { detail: lesson }));
          $('modal-scan').classList.remove('open');
          openLesson(lesson);
        } catch (err) {
          console.error(err);
          VSApp.toast('Errore: ' + err.message);
        } finally {
          btn.disabled = false;
          label.textContent = 'Prepara la lezione'; $('scan-attach').value = '';
        }
      }

      // ------------------------------------------------------------------
      // Rendering lezione
      // ------------------------------------------------------------------
      function openLesson(L) {
        try { closeLiveCam(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}   // 41.35: la schermata nera «N pagine scattate» non deve restare sopra la lezione appena creata (si usciva solo col gesto indietro)
        scan.lesson = L;
        stopReading();
        const s = SUBJECTS[L.subject] || SUBJECTS.scienze;
        $('lesson-icon').textContent = s.icon;
        $('lesson-subject').textContent = s.name;
        $('lesson-engine').textContent = L.engine;
        $('lesson-title').textContent = L.topic;
        $('lesson-unit').textContent = L.unit ? '📁 ' + L.unit : '';
        $('lesson-unit').style.display = L.unit ? '' : 'none';

        // 41.59: aneddoti/curiosità entrano NELLA lezione (prima erano solo in una scheda nascosta)
        try {
          const beforeA = (L.anecdotes || []).length, beforeC = (L.curiosities || []).length;
          ensureFacts(L);
          if ((L.anecdotes || []).length > beforeA || (L.curiosities || []).length > beforeC) {
            try { saveLesson(L, false); } catch (e2) { /* ok */ }
          }
        } catch (e) { /* ok */ }
        // Lezione
        let h = `<div class="lesson-intro">${esc(L.intro)}</div>`;
        L.sections.forEach((sec, i) => {
          h += `<div class="lesson-section"><h3><span class="num">${i + 1}</span>${esc(sec.title)}</h3><p>${esc(sec.content)}</p></div>`;
          // inserisce una curiosità legata tra un capitolo e l'altro, se c'è
          const cu = (L.curiosities || [])[i];
          if (cu && cu.text) {
            h += `<div class="fact-card ${cu.fromText ? 'fromtext' : 'curio'} fact-card--inline"><div class="fc-ico">${cu.fromText ? '🔎' : '✨'}</div><div><h4>${esc(cu.title || 'Lo sapevi?')}</h4><p>${esc(cu.text)}</p></div></div>`;
          }
        });
        // aneddoti e curiosità rimanenti in blocco dedicato
        const usedCu = Math.min((L.sections || []).length, (L.curiosities || []).length);
        const restCu = (L.curiosities || []).slice(usedCu);
        const an = L.anecdotes || [];
        if (an.length || restCu.length) {
          h += `<div class="pane-title" id="lesson-facts-title">Aneddoti e curiosità</div><div class="lesson-facts">`;
          an.forEach(a => {
            h += `<div class="fact-card ${a.fromText ? 'fromtext' : 'anec'}"><div class="fc-ico">${a.fromText ? '🔎' : '📜'}</div><div><h4>${esc(a.title)}</h4><p>${esc(a.text)}</p></div></div>`;
          });
          restCu.forEach(c => {
            h += `<div class="fact-card ${c.fromText ? 'fromtext' : 'curio'}"><div class="fc-ico">${c.fromText ? '🔎' : '✨'}</div><div><h4>${esc(c.title || 'Lo sapevi?')}</h4><p>${esc(c.text)}</p></div></div>`;
          });
          h += `</div>`;
        }
        if (L.keyTerms?.length) {
          h += `<div class="pane-title">Parole chiave</div><div class="glossary">` +
            L.keyTerms.map(k => `<div class="glossary-item"><strong>${esc(k.term)}</strong><span>${esc(k.definition)}</span></div>`).join('') + `</div>`;
        }
        if (L.remember?.length) {
          h += `<div class="lesson-section"><h3>📌 Da ricordare</h3><ul>${L.remember.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>`;
        }
        if (L.homeworkTips?.length) {
          h += `<div class="lesson-section"><h3>📝 Il tuo compito: come svolgerlo</h3><ul>${L.homeworkTips.map(r => typeof r === 'string' ? `<li>${esc(r)}</li>` : `<li style="margin-bottom:6px;"><strong style="color:var(--text-main);">${esc(r.task)}</strong><br>${esc(r.tip)}</li>`).join('')}</ul></div>`;
        }
        $('pane-lesson').innerHTML = h;

        // Aneddoti e curiosità (pane legacy, resta popolato per compatibilità)
        let f = '';
        if (L.anecdotes?.length) {
          f += `<div class="pane-title">Aneddoti</div>` + L.anecdotes.map(a => `<div class="fact-card ${a.fromText ? 'fromtext' : 'anec'}"><div class="fc-ico">${a.fromText ? '🔎' : '📜'}</div><div><h4>${esc(a.title)}</h4><p>${esc(a.text)}</p></div></div>`).join('');
        }
        if (L.curiosities?.length) {
          f += `<div class="pane-title">Curiosità</div>` + L.curiosities.map(c => `<div class="fact-card ${c.fromText ? 'fromtext' : 'curio'}"><div class="fc-ico">${c.fromText ? '🔎' : '✨'}</div><div><h4>${esc(c.title)}</h4><p>${esc(c.text)}</p></div></div>`).join('');
        }
        $('pane-facts').innerHTML = f || '<p class="hint-text">Nessun aneddoto disponibile per questo testo.</p>';

        renderQuiz(L);
        $('lesson-source').textContent = L.sourceText || '';
        switchPane('lesson');
        $('modal-lesson').classList.add('open');
        document.body.classList.add('vs-lesson-open');
        document.body.classList.remove('vs-home-on');
        window.dispatchEvent(new CustomEvent('am:lesson-open', { detail: L }));
      }

      function renderQuiz(L) {
        const box = $('pane-quiz');
        $('quiz-count-badge').textContent = L.quiz.length ? `(${L.quiz.length})` : '';
        if (!L.quiz.length) { box.innerHTML = '<p class="hint-text">Il testo è troppo breve per generare un quiz. Prova con una pagina più completa.</p>'; return; }
        let correct = 0, answered = 0;
        box.innerHTML = `<div class="quiz-score" id="quiz-score"><span>Rispondi alle domande</span><span id="quiz-score-val">0 / ${L.quiz.length}</span></div>` +
          L.quiz.map((q, i) => `
            <div class="quiz-q" data-q="${i}">
              <div class="qq-head">Domanda ${i + 1} · ${esc(q.type || 'Scelta multipla')}</div>
              <div class="qq-text">${esc(q.question)}</div>
              <div class="quiz-opts">${window.AlgorMix.order(q, true).map((j, pos) => `<button class="quiz-opt" data-o="${j}">${String.fromCharCode(65 + pos)}. ${esc(q.options[j])}</button>`).join('')}</div>
              <div class="quiz-expl">${esc(q.explanation || '')}</div>
            </div>`).join('') +
          `<button class="btn" id="quiz-retry" style="align-self:flex-start;">Ricomincia il quiz</button>`;
        box.querySelectorAll('.quiz-q').forEach(qEl => {
          const q = L.quiz[+qEl.dataset.q];
          qEl.querySelectorAll('.quiz-opt').forEach(b => b.addEventListener('click', () => {
            const j = +b.dataset.o;
            qEl.querySelectorAll('.quiz-opt').forEach(x => { x.disabled = true; if (+x.dataset.o === q.answer) x.classList.add('correct'); });
            if (j !== q.answer) b.classList.add('wrong'); else correct++;
            answered++;
            window.dispatchEvent(new CustomEvent('am:quiz', { detail: { correct: j === q.answer, subject: L.subject, done: answered === L.quiz.length, score: correct, total: L.quiz.length, lessonId: L.id, question: q } }));
            qEl.querySelector('.quiz-expl').classList.add('show');
            $('quiz-score-val').textContent = `${correct} / ${L.quiz.length}`;
            if (answered === L.quiz.length) {
              const pct = correct / L.quiz.length;
              const msg = pct === 1 ? 'Perfetto, sei pronto per l\'interrogazione' : pct >= 0.7 ? 'Ottimo lavoro, ripassa solo gli errori' : pct >= 0.5 ? 'Buona base, rileggi la lezione e riprova' : 'Rileggi la lezione con calma e riprova';
              $('quiz-score').firstElementChild.textContent = msg;
            }
          }));
        });
        $('quiz-retry').addEventListener('click', () => { L.quiz = shuffle(L.quiz); renderQuiz(L); });
      }

      function switchPane(name) {
        document.querySelectorAll('.lesson-tab').forEach(t => t.classList.toggle('active', t.dataset.pane === name));
        document.querySelectorAll('.lesson-pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + name));
        document.querySelector('.lesson-body').scrollTop = 0;
        window.dispatchEvent(new CustomEvent('am:lesson-pane', { detail: { pane: name, lesson: scan.lesson } }));
      }

      function lessonAsText(L) {
        let t = `${L.topic} (${SUBJECTS[L.subject]?.name || ''})\n\n${L.intro}\n\n`;
        L.sections.forEach((s, i) => { t += `${i + 1}. ${s.title}\n${s.content}\n\n`; });
        if (L.keyTerms?.length) t += 'PAROLE CHIAVE\n' + L.keyTerms.map(k => `- ${k.term}: ${k.definition}`).join('\n') + '\n\n';
        if (L.anecdotes?.length) t += 'ANEDDOTI\n' + L.anecdotes.map(a => `- ${a.title}: ${a.text}`).join('\n') + '\n\n';
        if (L.curiosities?.length) t += 'CURIOSITÀ\n' + L.curiosities.map(a => `- ${a.title}: ${a.text}`).join('\n') + '\n\n';
        if (L.homeworkTips?.length) t += 'IL TUO COMPITO\n' + L.homeworkTips.map(h => typeof h === 'string' ? `- ${h}` : `- ${h.task}\n  ${h.tip}`).join('\n') + '\n\n';
        if (L.quiz?.length) t += 'QUIZ\n' + L.quiz.map((q, i) => `${i + 1}) ${q.question}\n` + q.options.map((o, j) => `   ${String.fromCharCode(65 + j)}. ${o}`).join('\n') + `\n   Risposta: ${String.fromCharCode(65 + q.answer)}`).join('\n') + '\n';
        return t;
      }

      // ------------------------------------------------------------------
      // Lettura vocale della lezione
      // ------------------------------------------------------------------
      function stopReading() {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        scan.speaking = false;
        $('lesson-speak-label').textContent = 'Leggi';
      }

      function readLesson() {
        if (!('speechSynthesis' in window)) { VSApp.toast('Sintesi vocale non supportata dal browser'); return; }
        if (scan.speaking) { stopReading(); return; }
        const L = scan.lesson; if (!L) return;
        const chunks = [L.intro, ...L.sections.map(s => `${s.title}. ${s.content}`)];
        if (L.anecdotes?.length) chunks.push('Ora un aneddoto. ' + L.anecdotes[0].title + '. ' + L.anecdotes[0].text);
        if (L.curiosities?.length) chunks.push('E una curiosità. ' + L.curiosities[0].text);
        chunks.push('Fine della lezione. Adesso mettiti alla prova con il quiz.');
        const voices = window.speechSynthesis.getVoices();
        const it = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('it'));
        scan.speaking = true;
        $('lesson-speak-label').textContent = 'Ferma';
        chunks.forEach((c, i) => {
          const u = new SpeechSynthesisUtterance(c);
          u.lang = 'it-IT'; if (it) u.voice = it; u.rate = 1;
          if (i === chunks.length - 1) u.onend = () => stopReading();
          window.speechSynthesis.speak(u);
        });
      }

      // ------------------------------------------------------------------
      // Da lezione a mappa concettuale + Tutor
      // ------------------------------------------------------------------
      async function lessonToMap() {
        const L = scan.lesson; if (!L) return;
        try { if (window.VSCore && window.VSCore.markMapSeen) window.VSCore.markMapSeen(L.id); } catch (_e) {}
        // 41.5: se per questa lezione esiste già una mappa salvata (magari corretta a mano) la riapro invece di rigenerarla
        const saved = VSApp.savedMapFor && VSApp.savedMapFor(L.id);
        const nodes = [];
        const rootId = 'root_' + Date.now().toString(36);
        nodes.push({ id: rootId, parentId: null, text: L.topic, relation: '', colorIdx: 0, x: 0, y: 0 });
        L.sections.slice(0, 5).forEach((s, i) => {
          const cIdx = (i % (VSApp.palette.length - 1)) + 1;
          const bId = rootId + '_b' + i;
          nodes.push({ id: bId, parentId: rootId, text: s.title, relation: i === 0 ? 'introduce' : 'comprende', colorIdx: cIdx, x: 0, y: 0 });
          const sub = s.content.split(/(?<=[.!?])\s+/).filter(x => x.length > 10).slice(0, 2);
          sub.forEach((x, j) => {
            // Frase completa (senza puntino finale); si accorcia solo oltre 110 caratteri e sempre a fine parola
            let short = x.replace(/[.]+$/, '').trim();
            if (short.length > 110) { const cut = short.slice(0, 110), sp = cut.lastIndexOf(' '); short = cut.slice(0, sp > 60 ? sp : 110).replace(/[,;:\s]+$/, '') + '…'; }
            nodes.push({ id: bId + '_' + j, parentId: bId, text: short, relation: 'dettaglio', colorIdx: cIdx, x: 0, y: 0 });
          });
        });
        if (L.keyTerms?.length) {
          const kId = rootId + '_k';
          const cIdx = 5;
          nodes.push({ id: kId, parentId: rootId, text: 'Parole chiave', relation: 'lessico', colorIdx: cIdx, x: 0, y: 0 });
          L.keyTerms.slice(0, 4).forEach((k, j) => nodes.push({ id: kId + '_' + j, parentId: kId, text: k.term, relation: 'termine', colorIdx: cIdx, x: 0, y: 0 }));
        }
        if (!(saved && VSApp.openSavedMap(saved.id))) VSApp.loadMap(L.topic, nodes, L.id);
        stopReading();
        $('modal-lesson').classList.remove('open');
        document.body.classList.remove('vs-lesson-open');   // 41.5: la mappa torna visibile subito (la classe la nascondeva) e si ricentra a contenitore visibile
        // 1.0.10: passa davvero allo Studio; senza, la Home (o la scheda lezione) restava sopra la mappa e ne copriva i pulsanti
        try { if (window.VSShell && !document.body.classList.contains('kids-on')) window.VSShell.go('studio'); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        try { requestAnimationFrame(() => { try { VSApp.centerCamera(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} }); setTimeout(() => { try { VSApp.centerCamera(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} }, 250); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        VSApp.toast('Mappa creata dalla lezione');
        const tutorBtn = document.getElementById('btn-toggle-tutor');
        const widget = document.getElementById('tutor-widget');
        // 41.5: dal pulsante «Mappa» della lezione il Prof. Leo NON si apre da solo (copriva metà mappa); con «Mappa + Tutor» sì
        if (!window.__vsMapOnly && tutorBtn && widget && !widget.classList.contains('open')) setTimeout(() => tutorBtn.click(), 350);
      }

      // ------------------------------------------------------------------
      // Archivio lezioni
      // ------------------------------------------------------------------
      const isCloze = q => !!q && (/_{3,}/.test(String(q.question || '')) || /^completa/i.test(String(q.type || '')));
      // le lezioni già salvate: si ripuliscono una volta anche nella memoria, perché Tutor e Bambini la leggono direttamente
      try { const a = JSON.parse(localStorage.getItem(LESSONS_KEY) || '[]'); if (a.some(L => L && Array.isArray(L.quiz) && L.quiz.some(isCloze))) localStorage.setItem(LESSONS_KEY, JSON.stringify(a.map(L => (L && Array.isArray(L.quiz)) ? Object.assign({}, L, { quiz: L.quiz.filter(q => !isCloze(q)) }) : L))); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
      function getLessons() { try { return JSON.parse(localStorage.getItem(LESSONS_KEY) || '[]').map(L => (L && Array.isArray(L.quiz) && L.quiz.some(isCloze)) ? Object.assign({}, L, { quiz: L.quiz.filter(q => !isCloze(q)) }) : L); } catch { return []; } }
      function storeLessons(all) {
        try { localStorage.setItem(LESSONS_KEY, JSON.stringify(all)); return true; }
        catch (e) { console.warn(e); VSApp.toast('Memoria piena: elimina qualche lezione vecchia'); return false; }
      }
      // Salva: se la lezione esiste la aggiorna al suo posto, altrimenti la mette in cima
      function saveLesson(L, toTop = true) {
        try { balanceQuiz(L); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        const all = getLessons();
        const i = all.findIndex(x => x.id === L.id);
        if (i >= 0 && !toTop) all[i] = L; else { if (i >= 0) all.splice(i, 1); all.unshift(L); }
        storeLessons(all);
        window.dispatchEvent(new CustomEvent('am:lessons-changed'));
      }
      function deleteLesson(id) {
        const all = getLessons();
        const L = all.find(x => x.id === id);
        storeLessons(all.filter(x => x.id !== id));
        window.dispatchEvent(new CustomEvent('am:lessons-changed'));
        return L;
      }
      function renderRecent() {
        const all = getLessons();
        $('recent-lessons-box').style.display = all.length ? 'flex' : 'none';
        $('recent-lessons').innerHTML = all.slice(0, 5).map(L => `
          <div class="recent-item" data-id="${L.id}" role="button" tabindex="0">
            <span>${SUBJECTS[L.subject]?.icon || '📘'}</span>
            <span class="ri-title">${esc(L.topic)}</span>
            <span class="ri-meta">${window.vsDate(L.createdAt || L.updatedAt || L.at) || '—'}</span>
            <button class="ri-del" data-del="${L.id}" title="Elimina">✕</button>
          </div>`).join('');
        $('recent-lessons').querySelectorAll('.recent-item').forEach(el => el.addEventListener('click', e => {
          if (e.target.closest('[data-del]')) {
            if (window.AlgorLib) window.AlgorLib.remove(e.target.dataset.del); else deleteLesson(e.target.dataset.del);
            renderRecent(); return;
          }
          const L = getLessons().find(x => x.id === el.dataset.id);
          if (L) { $('modal-scan').classList.remove('open'); openLesson(L); }
        }));
      }

      // ------------------------------------------------------------------
      // Eventi
      // ------------------------------------------------------------------
      $('btn-open-scan').addEventListener('click', openScanner);
      $('scan-input-camera').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
      // 41.5: fotocamera DENTRO l'app. Sul tablet il modulo «capture» apre l'app Fotocamera e a volte la foto non torna indietro
      // (la pagina viene scaricata dalla memoria): qui l'anteprima è nella pagina, scatti e la pagina è già aggiunta. Più pagine di fila.
      let camStream = null, camShots = 0;
      /* 1.0.12 — Tablet/pieghevoli: l'anteprima a 2560×1920 + sfondi animati sotto lo strato nero facevano laggare la fotocamera.
         Ora: anteprima 1920×1440 a max 30 fps, animazioni in pausa mentre la camera è aperta, foto a piena risoluzione con ImageCapture
         (se disponibile), e se Android spegne la camera (app in background / piegatura) la riapre da sola. */
      let camVis = null;
      function closeLiveCam() {
        try { if (camStream) camStream.getTracks().forEach(t => t.stop()); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        camStream = null; const o = document.getElementById('scan-cam'); if (o) o.remove();
        if (camVis) { document.removeEventListener('visibilitychange', camVis); camVis = null; }
        document.body.classList.remove('vs-cam-open');
      }
      async function openLiveCam() {
        const fallback = () => $('scan-input-camera').click();
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.isSecureContext) { fallback(); return; }
        try {
          camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 }, frameRate: { ideal: 30, max: 30 } }, audio: false });
        } catch (e) { VSApp.toast('Fotocamera non disponibile qui: scegli la foto dalla galleria'); fallback(); return; }
        camShots = 0;
        const o = document.createElement('div'); o.id = 'scan-cam'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Fotocamera');
        o.innerHTML = '<video autoplay playsinline muted></video><div class="sc-bar"><button type="button" class="sc-x" data-c="cancel">Annulla</button><button type="button" class="sc-shot" data-c="shot" aria-label="Scatta"></button><button type="button" class="sc-ok" data-c="done">Fine</button></div><div class="sc-n" aria-live="polite"></div>';
        document.body.appendChild(o);
        document.body.classList.add('vs-cam-open');
        const v = o.querySelector('video'); v.srcObject = camStream; v.play().catch(() => { });
        let ic = null;
        try { const tr = camStream.getVideoTracks()[0]; if (tr && window.ImageCapture) ic = new ImageCapture(tr); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
        // Android spegne la camera in background o quando si piega/spiega il telefono: se la traccia è finita, la riapro
        camVis = () => {
          if (document.hidden) return;
          const tr = camStream && camStream.getVideoTracks()[0];
          if (!tr || tr.readyState === 'ended') { const n = camShots; closeLiveCam(); openLiveCam().then(() => { camShots = n; }); }
          else v.play().catch(() => { });
        };
        document.addEventListener('visibilitychange', camVis);
        let busy = false;
        const accept = b => {
          busy = false;
          if (!b) { VSApp.toast('Foto non riuscita, riprova'); return; }
          addFiles([new File([b], 'pagina-' + Date.now() + '.jpg', { type: 'image/jpeg' })]); camShots++;
          const n = o.querySelector('.sc-n'); if (n) n.textContent = camShots + (camShots === 1 ? ' pagina scattata' : ' pagine scattate');
          o.classList.add('flash'); setTimeout(() => o.classList.remove('flash'), 150);
        };
        const grab = () => {
          const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; cv.getContext('2d').drawImage(v, 0, 0);
          cv.toBlob(accept, 'image/jpeg', 0.92);
        };
        o.addEventListener('click', ev => {
          const c = ev.target.closest('[data-c]'); if (!c) return;
          if (c.dataset.c === 'shot') {
            if (busy) return;
            if (!v.videoWidth) { VSApp.toast('Un attimo: la fotocamera si sta avviando'); return; }
            busy = true;
            if (ic && ic.takePhoto) ic.takePhoto().then(accept).catch(() => { try { grab(); } catch(_e){ busy = false; window.VSLog&&VSLog.warn('scanner',_e); } });
            else grab();
          } else closeLiveCam();
        });
      }
      $('scan-cam-btn').addEventListener('click', openLiveCam);
      $('scan-input-files').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
      $('scan-run-ocr').addEventListener('click', runOcr);
      $('scan-ai-fix').addEventListener('click', manualAiFix);
      $('scan-make-lesson').addEventListener('click', makeLesson);
      const ocrTa = $('scan-ocr-text');
      if (ocrTa && !ocrTa.__vsCompWired) {
        ocrTa.__vsCompWired = true;
        let tmr;
        ocrTa.addEventListener('input', () => {
          clearTimeout(tmr);
          tmr = setTimeout(() => {
            const tx = ocrTa.value || '';
            showGrammarExerciseBanner(tx);
            showMathExerciseBanner(tx);
            updateMakeLessonGuidance(tx);
          }, 400);
        });
      }
      $('scan-back').addEventListener('click', () => goStep(1));
      $('scan-skip-ocr').addEventListener('click', () => {
        scan.ocrEngine = 'Testo inserito';
        $('scan-ocr-text').value = ''; $('scan-topic').value = '';
        renderSubjectBadge(sel.value || 'storia', null, []);
        goStep(2);
        $('scan-ocr-text').focus();
      });
      // Riconoscimento materia live quando l'utente modifica/incolla il testo
      let detTimer = null;
      $('scan-ocr-text').addEventListener('input', () => {
        clearTimeout(detTimer);
        detTimer = setTimeout(() => {
          const t = $('scan-ocr-text').value;
          if (t.trim().length < 40) return;
          const det = detectSubject(t);
          sel.value = det.key;
          renderSubjectBadge(det.key, det.confidence, det.ranking);
          if (!$('scan-topic').value.trim()) $('scan-topic').value = guessTopic(t);
        }, 600);
      });
      sel.addEventListener('change', () => {
        renderSubjectBadge(sel.value, null, scan.ranking);
        fillUnitPickers(sel.value);
        const _tx = $('scan-ocr-text').value || scan.text || ''; showCurriculumSuggestions(sel.value, _tx); showGrammarExerciseBanner(_tx); showMathExerciseBanner(_tx); updateMakeLessonGuidance(_tx);
      });
      $('scan-topic').addEventListener('input', () => { $('scan-topic').dataset.touched = '1'; });
      $('scan-attach').addEventListener('change', () => {
        const L = getLessons().find(x => x.id === $('scan-attach').value);
        if (L) { if (L.unit) $('scan-unit').value = L.unit; if (!$('scan-topic').dataset.touched) $('scan-topic').value = L.topic; sel.value = L.subject; renderSubjectBadge(L.subject, null, scan.ranking); }
        $('scan-make-label').textContent = L ? 'Aggiungi alla lezione' : 'Prepara la lezione';
      });
      $('scan-all-lessons').addEventListener('click', () => { $('modal-scan').classList.remove('open'); window.AlgorLib && window.AlgorLib.open(); });

      const drop = $('scan-drop');
      ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('drag'); }));
      drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
      // Incolla immagine dagli appunti
      document.addEventListener('paste', e => {
        if (!$('modal-scan').classList.contains('open')) return;
        const imgs = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
        if (imgs.length) addFiles(imgs);
      });

      document.querySelectorAll('.lesson-tab').forEach(t => t.addEventListener('click', () => switchPane(t.dataset.pane)));
      $('lesson-speak').addEventListener('click', readLesson);
      $('lesson-copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(lessonAsText(scan.lesson)); VSApp.toast('Lezione copiata negli appunti'); }
        catch { VSApp.toast('Copia non riuscita'); }
      });
      $('lesson-to-map').addEventListener('click', lessonToMap);
      document.querySelectorAll('[data-close="modal-lesson"], [data-close="modal-scan"]').forEach(b => b.addEventListener('click', () => {
        document.getElementById(b.dataset.close).classList.remove('open');
        stopReading();
      }));

      try {
        const MK = 'vs_quizbal_v1', ids = new Set(JSON.parse(localStorage.getItem(MK) || '[]')), all = getLessons();
        let ch = false;
        all.forEach(L => { if (!ids.has(L.id)) { if (balanceQuiz(L)) ch = true; ids.add(L.id); } });
        if (ch) storeLessons(all);
        localStorage.setItem(MK, JSON.stringify([...ids].slice(-300)));
      } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)}
      // Esposto per test
      window.addEventListener('am:lessons-changed', () => { try { renderRecent(); } catch(_e){window.VSLog&&VSLog.warn('scanner',_e)} });
      window.AlgorScanner = { qualityGate, fuseLessons, parseAiLesson, finishAiLesson, buildFusedLesson, lessonPrompt, balanceQuiz, dedupeSource, dedupeLesson, repeatsIn, detectSubject, detectGrammarExercise, detectMathExercise, routeCompetence, buildLocalLesson, buildLesson, groundLesson, unifySections, guessTopic, openLesson, lessonAsText, getLessons, saveLesson, deleteLesson, storeLessons, SUBJECTS, esc, get current() { return scan.lesson; } };
    })();
