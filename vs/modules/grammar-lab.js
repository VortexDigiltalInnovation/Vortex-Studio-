/* Vortex Study — Laboratorio Analisi grammaticale e logica
   Motore locale offline + voce tutor dedicata (stile Math Lab) */
(function () {
  'use strict';

  /* ===================== Dizionari e regole ===================== */
  const ARTICOLI = {
    'il': 'articolo determinativo m. sing.', 'lo': 'articolo determinativo m. sing.', 'la': 'articolo determinativo f. sing.',
    'i': 'articolo determinativo m. plur.', 'gli': 'articolo determinativo m. plur.', 'le': 'articolo determinativo f. plur.',
    'l': 'articolo determinativo (eliso)', "l'": 'articolo determinativo (eliso)',
    'un': 'articolo indeterminativo m. sing.', 'uno': 'articolo indeterminativo m. sing.', 'una': 'articolo indeterminativo f. sing.',
    "un'": 'articolo indeterminativo f. sing. (eliso)'
  };
  const PREPOSIZIONI = {
    'di': 1, 'a': 1, 'da': 1, 'in': 1, 'con': 1, 'su': 1, 'per': 1, 'tra': 1, 'fra': 1,
    'del': 1, 'dello': 1, 'della': 1, 'dei': 1, 'degli': 1, 'delle': 1, "dell'": 1,
    'al': 1, 'allo': 1, 'alla': 1, 'ai': 1, 'agli': 1, 'alle': 1, "all'": 1,
    'dal': 1, 'dallo': 1, 'dalla': 1, 'dai': 1, 'dagli': 1, 'dalle': 1, "dall'": 1,
    'nel': 1, 'nello': 1, 'nella': 1, 'nei': 1, 'negli': 1, 'nelle': 1, "nell'": 1,
    'sul': 1, 'sullo': 1, 'sulla': 1, 'sui': 1, 'sugli': 1, 'sulle': 1, "sull'": 1,
    'col': 1, 'collo': 1, 'colla': 1, 'coi': 1, 'verso': 1, 'sopra': 1, 'sotto': 1, 'durante': 1, 'senza': 1, 'contro': 1
  };
  const CONGIUNZIONI = {
    'e': 1, 'o': 1, 'ma': 1, 'però': 1, 'quindi': 1, 'perché': 1, 'poiché': 1, 'quando': 1, 'mentre': 1,
    'se': 1, 'che': 1, 'come': 1, 'dove': 1, 'anzi': 1, 'cioè': 1, 'infatti': 1, 'dunque': 1, 'perciò': 1,
    'né': 1, 'oppure': 1, 'ovvero': 1, 'tuttavia': 1, 'benché': 1, 'sebbene': 1, 'affinché': 1, 'cosicché': 1
  };
  const AVVERBI = {
    'non': 1, 'molto': 1, 'poco': 1, 'più': 1, 'meno': 1, 'già': 1, 'ancora': 1, 'sempre': 1, 'mai': 1,
    'oggi': 1, 'ieri': 1, 'domani': 1, 'ora': 1, 'adesso': 1, 'qui': 1, 'qua': 1, 'lì': 1, 'là': 1,
    'bene': 1, 'male': 1, 'così': 1, 'forse': 1, 'quasi': 1, 'solo': 1, 'soltanto': 1, 'anche': 1, 'pure': 1,
    'dopo': 1, 'prima': 1, 'poi': 1, 'subito': 1, 'presto': 1, 'tardi': 1, 'insieme': 1, 'davvero': 1,
    'proprio': 1, 'appena': 1, 'troppo': 1, 'abbastanza': 1, 'lentamente': 1, 'velocemente': 1, 'facilmente': 1
  };
  const PRONOMI = {
    'io': 'pronome personale 1ª sing.', 'tu': 'pronome personale 2ª sing.', 'egli': 'pronome personale 3ª sing.',
    'essa': 'pronome personale 3ª sing.', 'lui': 'pronome personale 3ª sing.', 'lei': 'pronome personale 3ª sing.',
    'noi': 'pronome personale 1ª plur.', 'voi': 'pronome personale 2ª plur.', 'essi': 'pronome personale 3ª plur.',
    'loro': 'pronome personale 3ª plur.',
    'mi': 'pronome personale atono', 'ti': 'pronome personale atono', 'si': 'pronome personale/riflessivo',
    'ci': 'pronome personale/avverbiale', 'vi': 'pronome personale/avverbiale', 'ne': 'pronome partitivo',
    'lo': 'pronome personale atono m.', 'la': 'pronome personale atono f.', 'li': 'pronome personale atono m. plur.', 'le': 'pronome personale atono f. plur.',
    'me': 'pronome personale tonico', 'te': 'pronome personale tonico', 'sé': 'pronome riflessivo',
    'questo': 'pronome/aggettivo dimostrativo', 'questa': 'pronome/aggettivo dimostrativo',
    'questi': 'pronome/aggettivo dimostrativo', 'queste': 'pronome/aggettivo dimostrativo',
    'quello': 'pronome/aggettivo dimostrativo', 'quella': 'pronome/aggettivo dimostrativo',
    'quelli': 'pronome/aggettivo dimostrativo', 'quelle': 'pronome/aggettivo dimostrativo',
    'chi': 'pronome interrogativo/relativo', 'che': 'pronome relativo/congiunzione', 'cui': 'pronome relativo',
    'qualcuno': 'pronome indefinito', 'qualcosa': 'pronome indefinito', 'niente': 'pronome indefinito', 'nulla': 'pronome indefinito',
    'ognuno': 'pronome indefinito', 'tutto': 'pronome/aggettivo indefinito', 'tutti': 'pronome/aggettivo indefinito',
    'nessuno': 'pronome indefinito', 'alcuni': 'pronome/aggettivo indefinito', 'alcune': 'pronome/aggettivo indefinito'
  };
  const AGG_COMUNI = {
    'bello': 1, 'bella': 1, 'belli': 1, 'belle': 1, 'buono': 1, 'buona': 1, 'buoni': 1, 'buone': 1,
    'grande': 1, 'grandi': 1, 'piccolo': 1, 'piccola': 1, 'piccoli': 1, 'piccole': 1,
    'nuovo': 1, 'nuova': 1, 'nuovi': 1, 'nuove': 1, 'vecchio': 1, 'vecchia': 1, 'vecchi': 1, 'vecchie': 1,
    'alto': 1, 'alta': 1, 'basso': 1, 'bassa': 1, 'lungo': 1, 'lunga': 1, 'corto': 1, 'corta': 1,
    'rosso': 1, 'rossa': 1, 'verde': 1, 'blu': 1, 'nero': 1, 'nera': 1, 'bianco': 1, 'bianca': 1,
    'italiano': 1, 'italiana': 1, 'felice': 1, 'triste': 1, 'importante': 1, 'difficile': 1, 'facile': 1,
    'primo': 1, 'prima': 1, 'secondo': 1, 'seconda': 1, 'ultimo': 1, 'ultima': 1,
    'interessante': 1, 'studioso': 1, 'studiosa': 1, 'bravo': 1, 'brava': 1, 'veloce': 1, 'lento': 1, 'lenta': 1,
    'mio': 1, 'mia': 1, 'tuo': 1, 'tua': 1, 'suo': 1, 'sua': 1, 'nostro': 1, 'nostra': 1, 'vostro': 1, 'vostra': 1,
    'maggiore': 1, 'minore': 1, 'migliore': 1, 'peggiore': 1, 'caro': 1, 'cara': 1, 'povero': 1, 'povera': 1
  };
  const NOMI_COMUNI = {
    'casa': 1, 'scuola': 1, 'libro': 1, 'bambino': 1, 'bambina': 1, 'ragazzo': 1, 'ragazza': 1, 'maestro': 1, 'maestra': 1,
    'insegnante': 1, 'studente': 1, 'studentessa': 1, 'amico': 1, 'amica': 1, 'papà': 1, 'mamma': 1, 'padre': 1, 'madre': 1,
    'fratello': 1, 'sorella': 1, 'nonno': 1, 'nonna': 1, 'cane': 1, 'gatto': 1, 'parco': 1, 'giardino': 1, 'città': 1,
    'paese': 1, 'mondo': 1, 'giorno': 1, 'notte': 1, 'mattina': 1, 'sera': 1, 'anno': 1, 'mese': 1, 'settimana': 1,
    'ora': 1, 'tempo': 1, 'lavoro': 1, 'gioco': 1, 'sport': 1, 'musica': 1, 'film': 1, 'storia': 1, 'geografia': 1,
    'matematica': 1, 'scienza': 1, 'arte': 1, 'tavolo': 1, 'sedia': 1, 'porta': 1, 'finestra': 1, 'strada': 1, 'auto': 1,
    'treno': 1, 'autobus': 1, 'bicicletta': 1, 'acqua': 1, 'pane': 1, 'latte': 1, 'frutto': 1, 'mela': 1, 'fiore': 1,
    'albero': 1, 'mare': 1, 'montagna': 1, 'fiume': 1, 'sole': 1, 'luna': 1, 'stella': 1, 'cielo': 1, 'terra': 1,
    'uomo': 1, 'donna': 1, 'persona': 1, 'gente': 1, 'classe': 1, 'compito': 1, 'lezione': 1, 'esame': 1, 'voto': 1,
    'problema': 1, 'soluzione': 1, 'risposta': 1, 'domanda': 1, 'frase': 1, 'parola': 1, 'lettera': 1, 'numero': 1
  };
  const VERBI_IRREG = {
    'è': { lemma: 'essere', forma: 'indicativo presente 3ª sing.' },
    'sono': { lemma: 'essere', forma: 'indicativo presente 1ª sing. / 3ª plur.' },
    'sei': { lemma: 'essere', forma: 'indicativo presente 2ª sing.' },
    'siamo': { lemma: 'essere', forma: 'indicativo presente 1ª plur.' },
    'siete': { lemma: 'essere', forma: 'indicativo presente 2ª plur.' },
    'era': { lemma: 'essere', forma: 'indicativo imperfetto 3ª sing.' },
    'ero': { lemma: 'essere', forma: 'indicativo imperfetto 1ª sing.' },
    'eri': { lemma: 'essere', forma: 'indicativo imperfetto 2ª sing.' },
    'eravamo': { lemma: 'essere', forma: 'indicativo imperfetto 1ª plur.' },
    'eravate': { lemma: 'essere', forma: 'indicativo imperfetto 2ª plur.' },
    'erano': { lemma: 'essere', forma: 'indicativo imperfetto 3ª plur.' },
    'fu': { lemma: 'essere', forma: 'indicativo passato remoto 3ª sing.' },
    'fui': { lemma: 'essere', forma: 'indicativo passato remoto 1ª sing.' },
    'sarà': { lemma: 'essere', forma: 'indicativo futuro 3ª sing.' },
    'sarò': { lemma: 'essere', forma: 'indicativo futuro 1ª sing.' },
    'sia': { lemma: 'essere', forma: 'congiuntivo presente' },
    'fosse': { lemma: 'essere', forma: 'congiuntivo imperfetto' },
    'ho': { lemma: 'avere', forma: 'indicativo presente 1ª sing.' },
    'hai': { lemma: 'avere', forma: 'indicativo presente 2ª sing.' },
    'ha': { lemma: 'avere', forma: 'indicativo presente 3ª sing.' },
    'abbiamo': { lemma: 'avere', forma: 'indicativo presente 1ª plur.' },
    'avete': { lemma: 'avere', forma: 'indicativo presente 2ª plur.' },
    'hanno': { lemma: 'avere', forma: 'indicativo presente 3ª plur.' },
    'aveva': { lemma: 'avere', forma: 'indicativo imperfetto 3ª sing.' },
    'avevo': { lemma: 'avere', forma: 'indicativo imperfetto 1ª sing.' },
    'avevi': { lemma: 'avere', forma: 'indicativo imperfetto 2ª sing.' },
    'avevano': { lemma: 'avere', forma: 'indicativo imperfetto 3ª plur.' },
    'ebbe': { lemma: 'avere', forma: 'indicativo passato remoto 3ª sing.' },
    'avrà': { lemma: 'avere', forma: 'indicativo futuro 3ª sing.' },
    'vada': { lemma: 'andare', forma: 'congiuntivo presente' },
    'vado': { lemma: 'andare', forma: 'indicativo presente 1ª sing.' },
    'vai': { lemma: 'andare', forma: 'indicativo presente 2ª sing.' },
    'va': { lemma: 'andare', forma: 'indicativo presente 3ª sing.' },
    'andiamo': { lemma: 'andare', forma: 'indicativo presente 1ª plur.' },
    'andate': { lemma: 'andare', forma: 'indicativo presente 2ª plur.' },
    'vanno': { lemma: 'andare', forma: 'indicativo presente 3ª plur.' },
    'andava': { lemma: 'andare', forma: 'indicativo imperfetto 3ª sing.' },
    'andò': { lemma: 'andare', forma: 'indicativo passato remoto 3ª sing.' },
    'faccio': { lemma: 'fare', forma: 'indicativo presente 1ª sing.' },
    'fai': { lemma: 'fare', forma: 'indicativo presente 2ª sing.' },
    'fa': { lemma: 'fare', forma: 'indicativo presente 3ª sing.' },
    'facciamo': { lemma: 'fare', forma: 'indicativo presente 1ª plur.' },
    'fate': { lemma: 'fare', forma: 'indicativo presente 2ª plur.' },
    'fanno': { lemma: 'fare', forma: 'indicativo presente 3ª plur.' },
    'faceva': { lemma: 'fare', forma: 'indicativo imperfetto 3ª sing.' },
    'fece': { lemma: 'fare', forma: 'indicativo passato remoto 3ª sing.' },
    'dire': { lemma: 'dire', forma: 'infinito' },
    'dico': { lemma: 'dire', forma: 'indicativo presente 1ª sing.' },
    'dici': { lemma: 'dire', forma: 'indicativo presente 2ª sing.' },
    'dice': { lemma: 'dire', forma: 'indicativo presente 3ª sing.' },
    'dicono': { lemma: 'dire', forma: 'indicativo presente 3ª plur.' },
    'diceva': { lemma: 'dire', forma: 'indicativo imperfetto 3ª sing.' },
    'disse': { lemma: 'dire', forma: 'indicativo passato remoto 3ª sing.' },
    'do': { lemma: 'dare', forma: 'indicativo presente 1ª sing.' },
    'dai': { lemma: 'dare', forma: 'indicativo presente 2ª sing.' },
    'dà': { lemma: 'dare', forma: 'indicativo presente 3ª sing.' },
    'danno': { lemma: 'dare', forma: 'indicativo presente 3ª plur.' },
    'stare': { lemma: 'stare', forma: 'infinito' },
    'sto': { lemma: 'stare', forma: 'indicativo presente 1ª sing.' },
    'stai': { lemma: 'stare', forma: 'indicativo presente 2ª sing.' },
    'sta': { lemma: 'stare', forma: 'indicativo presente 3ª sing.' },
    'stanno': { lemma: 'stare', forma: 'indicativo presente 3ª plur.' },
    'posso': { lemma: 'potere', forma: 'indicativo presente 1ª sing.' },
    'puoi': { lemma: 'potere', forma: 'indicativo presente 2ª sing.' },
    'può': { lemma: 'potere', forma: 'indicativo presente 3ª sing.' },
    'possiamo': { lemma: 'potere', forma: 'indicativo presente 1ª plur.' },
    'possono': { lemma: 'potere', forma: 'indicativo presente 3ª plur.' },
    'voglio': { lemma: 'volere', forma: 'indicativo presente 1ª sing.' },
    'vuoi': { lemma: 'volere', forma: 'indicativo presente 2ª sing.' },
    'vuole': { lemma: 'volere', forma: 'indicativo presente 3ª sing.' },
    'vogliono': { lemma: 'volere', forma: 'indicativo presente 3ª plur.' },
    'devo': { lemma: 'dovere', forma: 'indicativo presente 1ª sing.' },
    'devi': { lemma: 'dovere', forma: 'indicativo presente 2ª sing.' },
    'deve': { lemma: 'dovere', forma: 'indicativo presente 3ª sing.' },
    'devono': { lemma: 'dovere', forma: 'indicativo presente 3ª plur.' },
    'so': { lemma: 'sapere', forma: 'indicativo presente 1ª sing.' },
    'sai': { lemma: 'sapere', forma: 'indicativo presente 2ª sing.' },
    'sa': { lemma: 'sapere', forma: 'indicativo presente 3ª sing.' },
    'sanno': { lemma: 'sapere', forma: 'indicativo presente 3ª plur.' },
    "c'è": { lemma: 'esserci', forma: 'indicativo presente 3ª sing.' },
    'ci sono': { lemma: 'esserci', forma: 'indicativo presente 3ª plur.' }
  };
  const NOMI_NOT_VERB = {
    divano: 1, mano: 1, piano: 1, anno: 1, uomo: 1, pane: 1, cane: 1, mese: 1, sole: 1, cuore: 1, fiore: 1,
    mare: 1, nome: 1, ponte: 1, dente: 1, gente: 1, studente: 1, interessante: 1, importante: 1, difficile: 1,
    facile: 1, estate: 1, oliva: 1, prova: 1, casa: 1, scuola: 1, libro: 1, parco: 1, gatto: 1, tavolo: 1,
    bambino: 1, bambini: 1, ragazzo: 1, ragazza: 1, persona: 1, problema: 1
  };

  function normalizeToken(w) {
    return String(w || '').toLowerCase().replace(/[«»""„]/g, '').replace(/^['']+|['']+$/g, '');
  }

  function guessVerb(w) {
    const t = normalizeToken(w);
    if (NOMI_NOT_VERB[t] || NOMI_COMUNI[t]) return null;
    if (VERBI_IRREG[t]) return { cat: 'verbo', detail: VERBI_IRREG[t].lemma + ' — ' + VERBI_IRREG[t].forma };
    if (t.length >= 7 && /(avano|evano|ivano)$/.test(t)) return { cat: 'verbo', detail: 'indicativo imperfetto 3ª plur.' };
    if (t.length >= 6 && /(ava|eva|iva)$/.test(t) && !/(divano|mano|piano|estate|oliva|prova)$/.test(t)) return { cat: 'verbo', detail: 'indicativo imperfetto 3ª sing.' };
    if (t.length >= 6 && /(arono|erono|irono)$/.test(t)) return { cat: 'verbo', detail: 'indicativo passato remoto 3ª plur.' };
    if (t.length > 3 && /(ò|ì)$/.test(t)) return { cat: 'verbo', detail: 'indicativo passato remoto 3ª sing.' };
    if (t.length >= 6 && /(eranno|iranno)$/.test(t)) return { cat: 'verbo', detail: 'indicativo futuro 3ª plur.' };
    if (t.length >= 5 && /(erà|irà)$/.test(t)) return { cat: 'verbo', detail: 'indicativo futuro 3ª sing.' };
    if (/(iamo)$/.test(t) && t.length >= 5) return { cat: 'verbo', detail: 'indicativo presente 1ª plur. / congiuntivo' };
    if (t.length >= 5 && /(ate|ete|ite)$/.test(t)) return { cat: 'verbo', detail: 'indicativo presente 2ª plur.' };
    if (t.length >= 5 && /(ano|ono)$/.test(t) && !/(mano|piano|anno|uomo)$/.test(t)) return { cat: 'verbo', detail: 'indicativo presente 3ª plur.' };
    if (/(are|ere|ire)$/.test(t) && t.length >= 4) return { cat: 'verbo', detail: 'infinito' };
    if (/(ando|endo)$/.test(t) && t.length >= 5) return { cat: 'verbo', detail: 'gerundio' };
    if (t.length >= 5 && /(ato|uto|ito|ata|uta|ita|ati|uti|iti)$/.test(t)) return { cat: 'verbo', detail: 'participio passato (o aggettivo)' };
    if (/(nte|bile|ile|ale|are|ere|ore|one|ume|ese)$/.test(t)) return null;
    if (t.length >= 4 && /(ve|ne|ce|ge|me|le|se|pe|be|de|te|rme|rre)$/.test(t) && !ARTICOLI[t] && !PREPOSIZIONI[t] && !CONGIUNZIONI[t] && !AVVERBI[t] && !AGG_COMUNI[t]) {
      if (/(zione|sione|tore|mente|divano|pane|cane|mese|sole|cuore|fiore|mare|nome|ponte|dente|gente|interessante|importante|studente)$/.test(t)) return null;
      if (/e$/.test(t)) return { cat: 'verbo', detail: 'indicativo presente 3ª sing. (probabile)' };
    }
    if (t.length >= 5 && /a$/.test(t) && !ARTICOLI[t] && !PREPOSIZIONI[t] && !CONGIUNZIONI[t] && !AVVERBI[t] && !AGG_COMUNI[t] && !NOMI_NOT_VERB[t] && !NOMI_COMUNI[t]) {
      if (/(ega|ica|ora|era|ara|ina)$/.test(t)) return { cat: 'verbo', detail: 'indicativo presente 3ª sing. (probabile)' };
      if (!/(ità|anza|enza|zia|ma|na|la|ta|sa|ca|ga|pa|ra)$/.test(t)) return { cat: 'verbo?', detail: 'possibile verbo (3ª sing. presente in -a) — verifica' };
    }
    return null;
  }

  function analyzeWord(raw, prev) {
    const w = normalizeToken(raw);
    if (!w) return null;
    if (ARTICOLI[w] || ARTICOLI[w + "'"]) return { word: raw, cat: 'articolo', detail: ARTICOLI[w] || ARTICOLI[w + "'"] };
    if (PREPOSIZIONI[w]) return { word: raw, cat: 'preposizione', detail: w.length > 2 && /^(del|dello|della|al|alla|dal|dalla|nel|nella|sul|sulla)/.test(w) ? 'preposizione articolata' : 'preposizione semplice' };
    if (CONGIUNZIONI[w]) return { word: raw, cat: 'congiunzione', detail: 'congiunzione' };
    if (AVVERBI[w]) return { word: raw, cat: 'avverbio', detail: 'avverbio' };
    if (PRONOMI[w] && !(prev && (prev.cat === 'articolo') && /^(lo|la|le|li)$/.test(w))) {
      return { word: raw, cat: 'pronome', detail: PRONOMI[w] };
    }
    if (AGG_COMUNI[w]) {
      const gen = /a$/.test(w) ? 'f. sing.' : /e$/.test(w) ? 'f./plur.' : /i$/.test(w) ? 'm. plur.' : 'm. sing.';
      return { word: raw, cat: 'aggettivo', detail: 'aggettivo qualificativo (' + gen + ')' };
    }
    if (NOMI_COMUNI[w]) {
      const gen = /a$/.test(w) || /à$/.test(w) ? 'f.' : /i$|e$/.test(w) ? 'plur.' : 'm.';
      return { word: raw, cat: 'nome', detail: 'nome comune (' + gen + ')' };
    }
    const v = guessVerb(w);
    if (v && (v.cat === 'verbo' || v.cat === 'verbo?')) return { word: raw, cat: v.cat, detail: v.detail };
    if (/zione$|sione$|ità$|tore$|trice$|mento$|aggio$|ismo$|ista$/.test(w)) return { word: raw, cat: 'nome', detail: 'nome (derivato)' };
    if (prev && (prev.cat === 'articolo' || prev.cat === 'preposizione')) {
      if (AGG_COMUNI[w] || /mente$/.test(w)) return { word: raw, cat: 'aggettivo', detail: 'aggettivo (dopo articolo/prep.)' };
      return { word: raw, cat: 'nome', detail: 'nome (dopo articolo/preposizione)' };
    }
    if (prev && prev.cat === 'nome' && (AGG_COMUNI[w] || /oso$|osa$|abile$|ibile$|ale$|ico$|ica$/.test(w))) {
      return { word: raw, cat: 'aggettivo', detail: 'aggettivo (dopo nome)' };
    }
    if (/mente$/.test(w)) return { word: raw, cat: 'avverbio', detail: 'avverbio di modo (in -mente)' };
    if (/[aeiouàèéìòù]$/.test(w) && w.length >= 3) return { word: raw, cat: 'nome?', detail: 'possibile nome — verifica nel contesto' };
    return { word: raw, cat: 'altro', detail: 'categoria non determinata con certezza' };
  }

  function tokenizeSentence(sentence) {
    const s = String(sentence || '').replace(/\s+/g, ' ').trim();
    if (!s) return [];
    // mantieni apostrofi attaccati (l'amico, un'ora)
    return s.match(/[A-Za-zÀ-ÖØ-öø-ÿ]+(?:'[A-Za-zÀ-ÖØ-öø-ÿ]+)?|[0-9]+(?:[.,][0-9]+)?|[«»""„]|[.,;:!?…]/g) || [];
  }

  function grammaticalAnalysis(sentence) {
    const toks = tokenizeSentence(sentence).filter(t => /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(t));
    const rows = [];
    let prev = null;
    toks.forEach(raw => {
      const r = analyzeWord(raw, prev);
      if (r) { rows.push(r); prev = r; }
    });
    return rows;
  }

  /* ---------- Analisi logica migliorata ---------- */
  function logicalAnalysis(sentence) {
    const gram = grammaticalAnalysis(sentence);
    const roles = gram.map(g => ({ word: g.word, gram: g, role: null, group: null }));

    // 1) Predicato: primo verbo (o essere + nome/agg = nominale)
    let verbIdx = -1;
    for (let i = 0; i < roles.length; i++) {
      if (roles[i].gram && (roles[i].gram.cat === 'verbo' || roles[i].gram.cat === 'verbo?')) {
        verbIdx = i;
        break;
      }
    }
    if (verbIdx < 0) {
      roles.forEach(r => { r.role = '—'; r.group = ''; });
      return roles;
    }

    const lemma = (roles[verbIdx].gram.detail || '').toLowerCase();
    const isEssere = /essere|è |sono |sei |siamo |era |fu /.test(lemma) || /^(è|sono|sei|siamo|siete|era|ero|fu)$/i.test(roles[verbIdx].word);
    roles[verbIdx].role = isEssere ? 'predicato nominale (copula)' : 'predicato verbale';
    roles[verbIdx].group = 'PV';

    // se essere + nome/agg → nome della predicazione
    if (isEssere && verbIdx + 1 < roles.length) {
      const next = roles[verbIdx + 1];
      if (next.gram && (next.gram.cat === 'nome' || next.gram.cat === 'nome?' || next.gram.cat === 'aggettivo')) {
        next.role = 'nome del predicato';
        next.group = 'PV';
      }
    }

    // 2) Soggetto: prima del verbo — nomi/pronomi (con eventuali articoli/aggettivi)
    //    oppure dopo se c'è inversione
    function markSubjectSpan(from, to) {
      for (let j = from; j <= to; j++) {
        if (!roles[j].role) {
          const c = roles[j].gram && roles[j].gram.cat;
          if (c === 'articolo' || c === 'aggettivo' || c === 'nome' || c === 'nome?' || c === 'pronome') {
            roles[j].role = j === to || (roles[j].gram.cat === 'nome' || roles[j].gram.cat === 'nome?' || roles[j].gram.cat === 'pronome')
              ? 'soggetto' : 'soggetto (determinante)';
            roles[j].group = 'S';
          }
        }
      }
    }

    // cerca nucleo soggetto prima del verbo
    let subjEnd = -1;
    for (let i = verbIdx - 1; i >= 0; i--) {
      const c = roles[i].gram && roles[i].gram.cat;
      if (c === 'nome' || c === 'nome?' || c === 'pronome') { subjEnd = i; break; }
      if (c === 'congiunzione' || c === 'preposizione') break;
    }
    if (subjEnd >= 0) {
      let subjStart = subjEnd;
      for (let i = subjEnd - 1; i >= 0; i--) {
        const c = roles[i].gram && roles[i].gram.cat;
        if (c === 'articolo' || c === 'aggettivo' || c === 'nome' || c === 'nome?') subjStart = i;
        else break;
      }
      markSubjectSpan(subjStart, subjEnd);
    } else {
      // soggetto dopo il verbo (inversione) o implicito
      for (let i = verbIdx + 1; i < roles.length; i++) {
        const c = roles[i].gram && roles[i].gram.cat;
        if (c === 'preposizione' || c === 'congiunzione') break;
        if (c === 'nome' || c === 'nome?' || c === 'pronome') {
          let start = i;
          if (i > 0 && roles[i - 1].gram && (roles[i - 1].gram.cat === 'articolo' || roles[i - 1].gram.cat === 'aggettivo') && !roles[i - 1].role) start = i - 1;
          markSubjectSpan(start, i);
          break;
        }
      }
    }

    // 3) Complemento oggetto: dopo il verbo transitivo, senza preposizione
    const transitiveHint = !isEssere;
    if (transitiveHint) {
      for (let i = verbIdx + 1; i < roles.length; i++) {
        if (roles[i].role) continue;
        const c = roles[i].gram && roles[i].gram.cat;
        if (c === 'preposizione') break;
        if (c === 'congiunzione') break;
        if (c === 'avverbio') continue;
        if (c === 'articolo' || c === 'aggettivo' || c === 'nome' || c === 'nome?' || c === 'pronome') {
          // prendi lo span fino al prossimo prep/cong
          let end = i;
          for (let j = i; j < roles.length; j++) {
            const cj = roles[j].gram && roles[j].gram.cat;
            if (cj === 'preposizione' || cj === 'congiunzione') break;
            if (cj === 'articolo' || cj === 'aggettivo' || cj === 'nome' || cj === 'nome?' || cj === 'pronome') end = j;
            else if (cj === 'avverbio') continue;
            else break;
          }
          for (let j = i; j <= end; j++) {
            if (!roles[j].role) {
              roles[j].role = (roles[j].gram.cat === 'nome' || roles[j].gram.cat === 'nome?' || roles[j].gram.cat === 'pronome')
                ? 'complemento oggetto' : 'complemento oggetto (determinante)';
              roles[j].group = 'CO';
            }
          }
          break;
        }
      }
    }

    // 4) Complementi indiretti introdotti da preposizione
    for (let i = 0; i < roles.length; i++) {
      if (roles[i].role) continue;
      const c = roles[i].gram && roles[i].gram.cat;
      if (c !== 'preposizione') continue;
      const prep = normalizeToken(roles[i].word);
      let label = 'complemento indiretto';
      if (/^(di|del|dello|della|dei|degli|delle|dell)$/.test(prep)) label = 'complemento di specificazione';
      else if (/^(a|al|allo|alla|ai|agli|alle|all)$/.test(prep)) label = 'complemento di termine';
      else if (/^(da|dal|dallo|dalla|dai|dagli|dalle|dall)$/.test(prep)) label = 'complemento di origine/agente';
      else if (/^(in|nel|nello|nella|nei|negli|nelle|nell)$/.test(prep)) label = 'complemento di stato in luogo';
      else if (/^(su|sul|sullo|sulla|sui|sugli|sulle|sull)$/.test(prep)) label = 'complemento di stato in luogo';
      else if (/^(con|col|collo|colla|coi)$/.test(prep)) label = 'complemento di compagnia/mezzo';
      else if (/^per$/.test(prep)) label = 'complemento di fine/causa';
      else if (/^(tra|fra)$/.test(prep)) label = 'complemento di compagnia/luogo';
      else if (/^verso$/.test(prep)) label = 'complemento di moto a luogo';
      else if (/^(sopra|sotto)$/.test(prep)) label = 'complemento di stato in luogo';
      else if (/^senza$/.test(prep)) label = 'complemento di privazione';
      else if (/^durante$/.test(prep)) label = 'complemento di tempo';

      roles[i].role = label + ' (prep.)';
      roles[i].group = 'CI';
      for (let j = i + 1; j < roles.length; j++) {
        if (roles[j].role) break;
        const cj = roles[j].gram && roles[j].gram.cat;
        if (cj === 'preposizione' || cj === 'congiunzione') break;
        if (cj === 'articolo' || cj === 'aggettivo' || cj === 'nome' || cj === 'nome?' || cj === 'pronome') {
          roles[j].role = label;
          roles[j].group = 'CI';
        } else if (cj === 'avverbio') {
          roles[j].role = 'avverbiale';
          roles[j].group = 'CI';
        } else break;
      }
    }

    // 5) Avverbi residui
    roles.forEach(r => {
      if (!r.role && r.gram && r.gram.cat === 'avverbio') {
        r.role = 'avverbiale';
        r.group = 'AV';
      }
      if (!r.role) { r.role = '—'; r.group = ''; }
    });

    return roles;
  }

  /* ===================== Voce tutor ===================== */
  let speaking = false;
  function stopSpeak() {
    speaking = false;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* */ }
  }
  function speak(text, opts) {
    stopSpeak();
    opts = opts || {};
    try {
      if (!window.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'it-IT';
      u.rate = opts.rate || 0.95;
      u.pitch = opts.pitch || 1;
      speaking = true;
      u.onend = u.onerror = function () { speaking = false; updateSpeakBtn(); };
      speechSynthesis.speak(u);
      updateSpeakBtn();
    } catch (e) { speaking = false; }
  }
  function updateSpeakBtn() {
    if (!root) return;
    const b = root.querySelector('[data-gr-speak]');
    if (b) b.textContent = speaking ? '⏹ Ferma la voce' : '🔊 Ascolta la spiegazione';
  }

  function buildExplanation(sentence, mode, rows) {
    if (!rows || !rows.length) return 'Non riesco ad analizzare questa frase. Prova a scriverla per intero.';
    if (mode === 'gram') {
      const parts = rows.map(r => {
        const cat = (r.cat || '').replace('?', ' (incerto)');
        return r.word + ' è ' + cat + (r.detail && r.detail !== cat ? ': ' + r.detail : '');
      });
      return 'Analisi grammaticale della frase. ' + parts.join('. ') + '.';
    }
    // logica
    const byRole = {};
    rows.forEach(r => {
      const key = (r.role || '—').replace(/ \(.*?\)/g, '');
      if (!byRole[key]) byRole[key] = [];
      byRole[key].push(r.word);
    });
    const order = ['soggetto', 'soggetto (determinante)', 'predicato verbale', 'predicato nominale (copula)', 'nome del predicato',
      'complemento oggetto', 'complemento oggetto (determinante)',
      'complemento di specificazione', 'complemento di termine', 'complemento di origine/agente',
      'complemento di stato in luogo', 'complemento di compagnia/mezzo', 'complemento di fine/causa',
      'complemento indiretto', 'avverbiale'];
    const bits = [];
    order.forEach(k => {
      if (byRole[k] && byRole[k].length) {
        bits.push(k + ': ' + byRole[k].join(' '));
        delete byRole[k];
      }
    });
    Object.keys(byRole).forEach(k => {
      if (k !== '—' && byRole[k].length) bits.push(k + ': ' + byRole[k].join(' '));
    });
    return 'Analisi logica. ' + bits.join('. ') + '.';
  }

  function buildStepExplanation(sentence, mode, rows) {
    if (mode === 'gram') {
      return rows.map((r, i) => ({
        title: (i + 1) + '. ' + r.word,
        text: r.word + ' è un ' + r.cat + '. ' + (r.detail || '')
      }));
    }
    const steps = [];
    const S = rows.filter(r => r.group === 'S').map(r => r.word).join(' ');
    const PV = rows.filter(r => r.group === 'PV').map(r => r.word).join(' ');
    const CO = rows.filter(r => r.group === 'CO').map(r => r.word).join(' ');
    const CI = rows.filter(r => r.group === 'CI').map(r => r.word).join(' ');
    if (S) steps.push({ title: 'Soggetto', text: 'Il soggetto è «' + S + '»: è chi compie o subisce l\'azione.' });
    if (PV) steps.push({ title: 'Predicato', text: 'Il predicato è «' + PV + '»: dice qualcosa del soggetto.' });
    if (CO) steps.push({ title: 'Complemento oggetto', text: 'Il complemento oggetto è «' + CO + '»: risponde alla domanda «chi? che cosa?».' });
    if (CI) steps.push({ title: 'Complementi indiretti', text: 'I complementi indiretti sono «' + CI + '»: sono introdotti da preposizioni.' });
    if (!steps.length) steps.push({ title: 'Analisi', text: buildExplanation(sentence, mode, rows) });
    return steps;
  }

  /* ===================== UI ===================== */
  const CSS = `
  .gr-lab{position:fixed;inset:0;z-index:12000;background:rgba(11,16,48,.5);display:flex;align-items:flex-end;justify-content:center;padding:0}
  .gr-lab *{box-sizing:border-box}
  .gr-panel{background:var(--vs-surface,#fff);color:var(--vs-text,#0f172a);width:100%;max-width:760px;max-height:94vh;border-radius:20px 20px 0 0;padding:16px 16px 28px;overflow:auto;font:15px/1.45 system-ui,sans-serif;box-shadow:0 -8px 40px rgba(0,0,0,.28)}
  .gr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
  .gr-head h2{margin:0;font-size:1.15rem;display:flex;align-items:center;gap:8px}
  .gr-head h2 .gr-av{width:36px;height:36px;border-radius:10px;overflow:hidden;flex:none;box-shadow:0 2px 8px rgba(79,70,229,.35)}
  .gr-head h2 .gr-av img{width:100%;height:100%;object-fit:cover;display:block}
  .gr-tabs{display:flex;gap:8px;margin-bottom:12px}
  .gr-tabs button{flex:1;min-height:44px;border-radius:12px;border:1.5px solid var(--vs-line,#e2e8f0);background:var(--vs-bg,#f8fafc);font:inherit;font-weight:700;cursor:pointer}
  .gr-tabs button.on{background:#4f46e5;color:#fff;border-color:#4f46e5}
  .gr-lab textarea{width:100%;min-height:88px;border-radius:12px;border:1.5px solid var(--vs-line,#e2e8f0);padding:12px;font:inherit;resize:vertical}
  .gr-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  .gr-lab .gr-run,.gr-lab .gr-voice,.gr-lab .gr-steps-btn{min-height:48px;border:0;border-radius:14px;font:inherit;font-weight:800;cursor:pointer;padding:0 16px}
  .gr-lab .gr-run{flex:1;background:linear-gradient(135deg,#4f46e5,#7c5cff);color:#fff}
  .gr-lab .gr-voice{background:#0f172a;color:#fff}
  .gr-lab .gr-steps-btn{background:#e0e7ff;color:#3730a3}
  .gr-out{margin-top:14px}
  .gr-table{width:100%;border-collapse:collapse;font-size:14px}
  .gr-table th,.gr-table td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--vs-line,#e8eaf6)}
  .gr-table th{font-size:12px;text-transform:uppercase;letter-spacing:.03em;opacity:.7}
  .gr-chip{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700}
  .gr-chip.articolo{background:#e0e7ff;color:#3730a3}
  .gr-chip.nome,.gr-chip.nome\\?{background:#dcfce7;color:#166534}
  .gr-chip.verbo,.gr-chip.verbo\\?{background:#fef3c7;color:#92400e}
  .gr-chip.aggettivo{background:#fce7f3;color:#9d174d}
  .gr-chip.preposizione{background:#e0f2fe;color:#075985}
  .gr-chip.avverbio{background:#f3e8ff;color:#6b21a8}
  .gr-chip.congiunzione{background:#ffedd5;color:#9a3412}
  .gr-chip.pronome{background:#ccfbf1;color:#115e59}
  .gr-chip.altro{background:#f1f5f9;color:#475569}
  .gr-role{font-weight:700}
  .gr-role.S{color:#166534}.gr-role.PV{color:#92400e}.gr-role.CO{color:#1d4ed8}.gr-role.CI{color:#075985}.gr-role.AV{color:#6b21a8}
  .gr-note{font-size:13px;opacity:.75;margin-top:10px;line-height:1.4}
  .gr-close{min-width:44px;min-height:44px;border-radius:12px;border:1.5px solid var(--vs-line,#e2e8f0);background:var(--vs-bg,#f8fafc);font-size:18px;cursor:pointer}
  .gr-tutor{display:flex;gap:12px;align-items:flex-start;background:linear-gradient(135deg,#eef2ff,#f5f3ff);border:1px solid #c7d2fe;border-radius:16px;padding:12px;margin-top:14px}
  .gr-tutor .gr-tav{width:52px;height:52px;border-radius:14px;overflow:hidden;flex:none;box-shadow:0 4px 12px rgba(79,70,229,.3)}
  .gr-tutor .gr-tav img{width:100%;height:100%;object-fit:cover;display:block}
  .gr-tutor .gr-bub{flex:1;font-size:14px;line-height:1.45}
  .gr-tutor .gr-bub b{display:block;margin-bottom:4px;color:#3730a3}
  .gr-steps{margin-top:12px;display:flex;flex-direction:column;gap:8px}
  .gr-step{border:1.5px solid var(--vs-line,#e2e8f0);border-radius:12px;padding:10px 12px;background:var(--vs-bg,#f8fafc)}
  .gr-step b{display:block;margin-bottom:2px;color:#4f46e5}
  .gr-legend{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;font-size:12px}
  .gr-legend span{padding:3px 8px;border-radius:8px;font-weight:700}
  .gr-legend .S{background:#dcfce7;color:#166534}
  .gr-legend .PV{background:#fef3c7;color:#92400e}
  .gr-legend .CO{background:#dbeafe;color:#1d4ed8}
  .gr-legend .CI{background:#e0f2fe;color:#075985}
  .gr-pick{text-align:left;justify-content:flex-start;white-space:normal;height:auto;padding:8px 10px;border-radius:10px;border:1px solid var(--vs-line,#e2e8f0);background:#fff;cursor:pointer;font:inherit}
  @media(min-width:720px){.gr-lab{align-items:center;padding:20px}.gr-panel{border-radius:20px;max-height:90vh}}
  `;

  let root = null, mode = 'gram', lastRows = null, lastSentence = '';

  function tutorFace() {
    try {
      const art = window.VSCharArt || {};
      return art.luna || art['prof-leo'] || art.gufo || art.leo || 'vs/chars/luna.webp';
    } catch (e) { return 'vs/chars/luna.webp'; }
  }

  function ensureUI() {
    if (root) return;
    const st = document.createElement('style');
    st.id = 'gr-lab-css';
    st.textContent = CSS;
    document.head.appendChild(st);
    root = document.createElement('div');
    root.className = 'gr-lab';
    root.style.display = 'none';
    root.innerHTML = `
      <div class="gr-panel" role="dialog" aria-label="Laboratorio Analisi grammaticale e logica">
        <div class="gr-head">
          <h2><span class="gr-av"><img src="${tutorFace()}" alt=""></span> Analisi · Grammatica e Logica</h2>
          <button type="button" class="gr-close" aria-label="Chiudi">✕</button>
        </div>
        <div class="gr-tabs">
          <button type="button" data-mode="gram" class="on">Grammaticale</button>
          <button type="button" data-mode="log">Logica</button>
        </div>
        <label for="gr-input" style="font-weight:600;display:block;margin-bottom:6px">Scrivi o incolla una frase</label>
        <textarea id="gr-input" placeholder="Es. Il gatto nero mangia il pesce sul tavolo." rows="3"></textarea>
        <div class="gr-actions">
          <button type="button" class="gr-run" id="gr-run">Analizza</button>
          <button type="button" class="gr-voice" data-gr-speak>🔊 Ascolta la spiegazione</button>
          <button type="button" class="gr-steps-btn" id="gr-steps">Passi guidati</button>
        </div>
        <div id="gr-out" class="gr-out"></div>
      </div>`;
    document.body.appendChild(root);
    root.querySelector('.gr-close').onclick = () => { stopSpeak(); root.style.display = 'none'; };
    root.addEventListener('click', e => { if (e.target === root) { stopSpeak(); root.style.display = 'none'; } });
    root.querySelectorAll('.gr-tabs button').forEach(b => {
      b.onclick = () => {
        mode = b.getAttribute('data-mode');
        root.querySelectorAll('.gr-tabs button').forEach(x => x.classList.toggle('on', x === b));
        if ((root.querySelector('#gr-input').value || '').trim()) render();
      };
    });
    root.querySelector('#gr-run').onclick = () => render();
    root.querySelector('[data-gr-speak]').onclick = () => {
      if (speaking) { stopSpeak(); updateSpeakBtn(); return; }
      const text = (root.querySelector('#gr-input').value || '').trim();
      if (!text) { speak('Scrivi prima una frase da analizzare.'); return; }
      const sentence = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean)[0] || text;
      const rows = mode === 'gram' ? grammaticalAnalysis(sentence) : logicalAnalysis(sentence);
      lastRows = rows; lastSentence = sentence;
      speak(buildExplanation(sentence, mode, rows));
    };
    root.querySelector('#gr-steps').onclick = () => {
      const text = (root.querySelector('#gr-input').value || '').trim();
      if (!text) return;
      const sentence = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean)[0] || text;
      const rows = mode === 'gram' ? grammaticalAnalysis(sentence) : logicalAnalysis(sentence);
      lastRows = rows; lastSentence = sentence;
      showSteps(sentence, rows);
    };
  }

  function showSteps(sentence, rows) {
    const out = root.querySelector('#gr-out');
    const steps = buildStepExplanation(sentence, mode, rows);
    out.innerHTML = (mode === 'gram' ? renderGramTable(rows) : renderLogTable(rows)) +
      '<div class="gr-tutor"><div class="gr-tav"><img src="' + tutorFace() + '" alt=""></div><div class="gr-bub"><b>Prof.ssa Luna — passi guidati</b>Tocca un passo per ascoltarlo, oppure «Ascolta tutto».</div></div>' +
      '<div class="gr-steps">' + steps.map((s, i) =>
        '<button type="button" class="gr-step" data-step="' + i + '"><b>' + esc(s.title) + '</b>' + esc(s.text) + '</button>'
      ).join('') + '</div>' +
      '<div class="gr-actions" style="margin-top:10px"><button type="button" class="gr-voice" id="gr-all-steps">🔊 Ascolta tutto</button></div>';
    out.querySelectorAll('[data-step]').forEach(b => {
      b.onclick = () => speak(steps[+b.getAttribute('data-step')].text);
    });
    const all = out.querySelector('#gr-all-steps');
    if (all) all.onclick = () => speak(steps.map(s => s.title + '. ' + s.text).join(' '));
  }

  function renderGramTable(rows) {
    return `<table class="gr-table"><thead><tr><th>Parola</th><th>Categoria</th><th>Dettaglio</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(r.word)}</b></td><td><span class="gr-chip ${esc(r.cat)}">${esc(r.cat)}</span></td><td>${esc(r.detail)}</td></tr>`).join('')}
    </tbody></table>`;
  }

  function renderLogTable(rows) {
    return `<table class="gr-table"><thead><tr><th>Parola</th><th>Funzione logica</th><th>Categoria</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(r.word)}</b></td><td class="gr-role ${esc(r.group || '')}">${esc(r.role || '—')}</td><td>${esc(r.gram && r.gram.cat || '')}</td></tr>`).join('')}
    </tbody></table>
    <div class="gr-legend">
      <span class="S">S soggetto</span>
      <span class="PV">PV predicato</span>
      <span class="CO">CO oggetto</span>
      <span class="CI">CI indiretto</span>
    </div>`;
  }

  function render() {
    ensureUI();
    const text = (root.querySelector('#gr-input').value || '').trim();
    const out = root.querySelector('#gr-out');
    if (!text) { out.innerHTML = '<p class="gr-note">Inserisci una frase da analizzare.</p>'; return; }
    const sentence = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean)[0] || text;
    lastSentence = sentence;
    if (mode === 'gram') {
      const rows = grammaticalAnalysis(sentence);
      lastRows = rows;
      out.innerHTML = renderGramTable(rows) +
        '<div class="gr-tutor"><div class="gr-tav"><img src="' + tutorFace() + '" alt=""></div><div class="gr-bub"><b>Prof.ssa Luna</b>Tocca «Ascolta la spiegazione» per sentirla ad alta voce, oppure «Passi guidati» per andare un pezzo alla volta.</div></div>';
    } else {
      const rows = logicalAnalysis(sentence);
      lastRows = rows;
      out.innerHTML = renderLogTable(rows) +
        '<div class="gr-tutor"><div class="gr-tav"><img src="' + tutorFace() + '" alt=""></div><div class="gr-bub"><b>Prof.ssa Luna</b>Ecco l\'analisi logica. Ascolta la spiegazione o apri i passi guidati.</div></div>';
    }
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function extractExerciseSentences(text) {
    const lines = String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
    const sents = [];
    const reNum = /^\s*(\d+[.)]|[a-d][.)]|[-•])\s+/i;
    const skip = /^(analisi|sottolinea|completa|indicare|scrivi|separa|riconosci|individua|trova|fai l|segui|indicare|indicare|classifica|distingui)/i;
    lines.forEach(l => {
      const clean = l.replace(reNum, '').replace(/^[«"']+|[»"']+$/g, '').trim();
      if (clean.length >= 8 && clean.length <= 200 && /[a-zàèéìòù]/i.test(clean) && !skip.test(clean)) {
        if (/[.!?]/.test(clean) || /\s/.test(clean)) sents.push(clean.replace(/\s+/g, ' '));
      }
    });
    if (!sents.length) {
      String(text || '').split(/[.!?]+/).map(s => s.trim()).filter(s => s.length >= 10 && s.length <= 180).slice(0, 10).forEach(s => {
        if (!skip.test(s)) sents.push(s);
      });
    }
    // frasi tra virgolette tipiche degli esercizi
    const quoted = String(text || '').match(/[«"]([^«»"]{8,160})[»"]/g);
    if (quoted) quoted.forEach(q => {
      const inner = q.replace(/^[«"]|[»"]$/g, '').trim();
      if (inner.length >= 8 && !skip.test(inner)) sents.unshift(inner);
    });
    return [...new Set(sents)].slice(0, 12);
  }

  function open(seed, opts) {
    ensureUI();
    root.style.display = 'flex';
    stopSpeak();
    opts = opts || {};
    if (opts.mode === 'log' || opts.mode === 'gram') {
      mode = opts.mode;
      root.querySelectorAll('.gr-tabs button').forEach(x => x.classList.toggle('on', x.getAttribute('data-mode') === mode));
    }
    // aggiorna avatar se disponibile
    try {
      const face = tutorFace();
      root.querySelectorAll('.gr-av img, .gr-tav img').forEach(img => { img.src = face; });
    } catch (e) { /* */ }
    if (seed) {
      const sents = extractExerciseSentences(seed);
      if (sents.length > 1 && String(seed).length > 100) {
        root.querySelector('#gr-input').value = sents[0];
        const out = root.querySelector('#gr-out');
        out.innerHTML = '<p class="gr-note"><b>Esercizio rilevato.</b> Scegli la frase da analizzare:</p><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">' +
          sents.map((s, i) => '<button type="button" class="gr-pick" data-i="' + i + '">' + (i + 1) + '. ' + esc(s) + '</button>').join('') +
          '</div>';
        out.querySelectorAll('.gr-pick').forEach(b => {
          b.onclick = () => {
            root.querySelector('#gr-input').value = sents[+b.getAttribute('data-i')];
            render();
          };
        });
      } else {
        root.querySelector('#gr-input').value = sents[0] || seed;
        render();
      }
    }
    root.querySelector('#gr-input').focus();
  }

  function mountMenu() {
    // bottone nel menu Studio (accanto a Math Lab)
    let btn = document.getElementById('btn-open-grammarlab');
    const mathBtn = document.getElementById('btn-open-mathlab');
    const menu = mathBtn && mathBtn.parentElement;
    if (!btn && menu) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.id = 'btn-open-grammarlab';
      btn.innerHTML = '<span>Laboratorio Analisi (grammatica e logica)</span>';
      if (mathBtn.nextSibling) menu.insertBefore(btn, mathBtn.nextSibling);
      else menu.appendChild(btn);
    }
    // collega sempre il click (anche se il bottone era già nell'HTML)
    if (btn && !btn.dataset.grWired) {
      btn.dataset.grWired = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        open();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountMenu);
  else mountMenu();
  setTimeout(mountMenu, 800);
  setTimeout(mountMenu, 2000);

  window.VSGrammarLab = {
    open,
    grammaticalAnalysis,
    logicalAnalysis,
    extractExerciseSentences,
    speak,
    stopSpeak
  };
})();
