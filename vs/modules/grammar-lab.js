/* Vortex Study — Laboratorio Analisi grammaticale e logica (locale, offline) */
(function () {
  'use strict';

  /* ---------- Dizionari e regole (scuola primaria/media) ---------- */
  const ARTICOLI = {
    'il': 'articolo determinativo m. sing.', 'lo': 'articolo determinativo m. sing.', 'la': 'articolo determinativo f. sing.',
    'i': 'articolo determinativo m. plur.', 'gli': 'articolo determinativo m. plur.', 'le': 'articolo determinativo f. plur.',
    'l': 'articolo determinativo (eliso)', "l'": 'articolo determinativo (eliso)',
    'un': 'articolo indeterminativo m. sing.', 'uno': 'articolo indeterminativo m. sing.', 'una': 'articolo indeterminativo f. sing.',
    'un\'': 'articolo indeterminativo f. sing. (eliso)'
  };
  const PREPOSIZIONI = {
    'di': 1, 'a': 1, 'da': 1, 'in': 1, 'con': 1, 'su': 1, 'per': 1, 'tra': 1, 'fra': 1,
    'del': 1, 'dello': 1, 'della': 1, 'dei': 1, 'degli': 1, 'delle': 1, "dell'": 1,
    'al': 1, 'allo': 1, 'alla': 1, 'ai': 1, 'agli': 1, 'alle': 1, "all'": 1,
    'dal': 1, 'dallo': 1, 'dalla': 1, 'dai': 1, 'dagli': 1, 'dalle': 1, "dall'": 1,
    'nel': 1, 'nello': 1, 'nella': 1, 'nei': 1, 'negli': 1, 'nelle': 1, "nell'": 1,
    'sul': 1, 'sullo': 1, 'sulla': 1, 'sui': 1, 'sugli': 1, 'sulle': 1, "sull'": 1,
    'col': 1, 'collo': 1, 'colla': 1, 'coi': 1
  };
  const CONGIUNZIONI = {
    'e': 1, 'o': 1, 'ma': 1, 'però': 1, 'quindi': 1, 'perché': 1, 'poiché': 1, 'quando': 1, 'mentre': 1,
    'se': 1, 'che': 1, 'come': 1, 'dove': 1, 'anzi': 1, 'cioè': 1, 'infatti': 1, 'dunque': 1, 'perciò': 1,
    'né': 1, 'oppure': 1, 'ovvero': 1
  };
  const AVVERBI = {
    'non': 1, 'molto': 1, 'poco': 1, 'più': 1, 'meno': 1, 'già': 1, 'ancora': 1, 'sempre': 1, 'mai': 1,
    'oggi': 1, 'ieri': 1, 'domani': 1, 'ora': 1, 'adesso': 1, 'qui': 1, 'qua': 1, 'lì': 1, 'là': 1,
    'bene': 1, 'male': 1, 'così': 1, 'forse': 1, 'quasi': 1, 'solo': 1, 'soltanto': 1, 'anche': 1, 'pure': 1,
    'dopo': 1, 'prima': 1, 'poi': 1, 'subito': 1, 'presto': 1, 'tardi': 1, 'insieme': 1, 'davvero': 1
  };
  const PRONOMI = {
    'io': 'pronome personale 1ª sing.', 'tu': 'pronome personale 2ª sing.', 'egli': 'pronome personale 3ª sing.',
    'essa': 'pronome personale 3ª sing.', 'lui': 'pronome personale 3ª sing.', 'lei': 'pronome personale 3ª sing.',
    'noi': 'pronome personale 1ª plur.', 'voi': 'pronome personale 2ª plur.', 'essi': 'pronome personale 3ª plur.',
    'loro': 'pronome personale 3ª plur.',
    'mi': 'pronome personale atono', 'ti': 'pronome personale atono', 'ci': 'pronome personale atono',
    'vi': 'pronome personale atono', 'si': 'pronome personale atono/riflessivo',
    'lo': 'pronome personale atono', 'la': 'pronome personale atono', 'li': 'pronome personale atono', 'le': 'pronome personale atono',
    'ne': 'pronome personale/partitivo',
    'mio': 'pronome/aggettivo possessivo', 'mia': 'pronome/aggettivo possessivo', 'miei': 'pronome/aggettivo possessivo', 'mie': 'pronome/aggettivo possessivo',
    'tuo': 'pronome/aggettivo possessivo', 'tua': 'pronome/aggettivo possessivo', 'tuoi': 'pronome/aggettivo possessivo', 'tue': 'pronome/aggettivo possessivo',
    'suo': 'pronome/aggettivo possessivo', 'sua': 'pronome/aggettivo possessivo', 'suoi': 'pronome/aggettivo possessivo', 'sue': 'pronome/aggettivo possessivo',
    'nostro': 'pronome/aggettivo possessivo', 'nostra': 'pronome/aggettivo possessivo', 'nostri': 'pronome/aggettivo possessivo', 'nostre': 'pronome/aggettivo possessivo',
    'vostro': 'pronome/aggettivo possessivo', 'vostra': 'pronome/aggettivo possessivo', 'vostri': 'pronome/aggettivo possessivo', 'vostre': 'pronome/aggettivo possessivo',
    'questo': 'pronome/aggettivo dimostrativo', 'questa': 'pronome/aggettivo dimostrativo', 'questi': 'pronome/aggettivo dimostrativo', 'queste': 'pronome/aggettivo dimostrativo',
    'quello': 'pronome/aggettivo dimostrativo', 'quella': 'pronome/aggettivo dimostrativo', 'quelli': 'pronome/aggettivo dimostrativo', 'quelle': 'pronome/aggettivo dimostrativo',
    'chi': 'pronome interrogativo/relativo', 'che': 'pronome relativo/congiunzione', 'cui': 'pronome relativo',
    'qualcuno': 'pronome indefinito', 'qualcosa': 'pronome indefinito', 'niente': 'pronome indefinito', 'nulla': 'pronome indefinito',
    'ognuno': 'pronome indefinito', 'tutto': 'pronome/aggettivo indefinito', 'tutti': 'pronome/aggettivo indefinito'
  };
  const AGG_COMUNI = {
    'bello': 1, 'bella': 1, 'belli': 1, 'belle': 1, 'buono': 1, 'buona': 1, 'buoni': 1, 'buone': 1,
    'grande': 1, 'grandi': 1, 'piccolo': 1, 'piccola': 1, 'piccoli': 1, 'piccole': 1,
    'nuovo': 1, 'nuova': 1, 'nuovi': 1, 'nuove': 1, 'vecchio': 1, 'vecchia': 1,
    'alto': 1, 'alta': 1, 'basso': 1, 'bassa': 1, 'lungo': 1, 'lunga': 1, 'corto': 1, 'corta': 1,
    'rosso': 1, 'rossa': 1, 'verde': 1, 'blu': 1, 'nero': 1, 'nera': 1, 'bianco': 1, 'bianca': 1,
    'italiano': 1, 'italiana': 1, 'felice': 1, 'tristi': 1, 'triste': 1, 'importante': 1, 'difficile': 1, 'facile': 1,
    'primo': 1, 'prima': 1, 'secondo': 1, 'seconda': 1, 'ultimo': 1, 'ultima': 1,
    'interessante': 1, 'importante': 1, 'difficili': 1, 'facili': 1, 'studioso': 1, 'studiosa': 1,
    'mio': 1, 'mia': 1, 'tuo': 1, 'tua': 1, 'suo': 1, 'sua': 1
  };
  // Verbi irregolari / comuni (lemma -> info)
  const VERBI_IRREG = {
    'è': { lemma: 'essere', forma: 'indicativo presente 3ª sing.' },
    'sono': { lemma: 'essere', forma: 'indicativo presente 1ª sing. / 3ª plur.' },
    'sei': { lemma: 'essere', forma: 'indicativo presente 2ª sing.' },
    'siamo': { lemma: 'essere', forma: 'indicativo presente 1ª plur.' },
    'siete': { lemma: 'essere', forma: 'indicativo presente 2ª plur.' },
    'era': { lemma: 'essere', forma: 'indicativo imperfetto 3ª sing.' },
    'ero': { lemma: 'essere', forma: 'indicativo imperfetto 1ª sing.' },
    'fu': { lemma: 'essere', forma: 'indicativo passato remoto 3ª sing.' },
    'ho': { lemma: 'avere', forma: 'indicativo presente 1ª sing.' },
    'hai': { lemma: 'avere', forma: 'indicativo presente 2ª sing.' },
    'ha': { lemma: 'avere', forma: 'indicativo presente 3ª sing.' },
    'abbiamo': { lemma: 'avere', forma: 'indicativo presente 1ª plur.' },
    'avete': { lemma: 'avere', forma: 'indicativo presente 2ª plur.' },
    'hanno': { lemma: 'avere', forma: 'indicativo presente 3ª plur.' },
    'aveva': { lemma: 'avere', forma: 'indicativo imperfetto 3ª sing.' },
    'vado': { lemma: 'andare', forma: 'indicativo presente 1ª sing.' },
    'vai': { lemma: 'andare', forma: 'indicativo presente 2ª sing.' },
    'va': { lemma: 'andare', forma: 'indicativo presente 3ª sing.' },
    'andiamo': { lemma: 'andare', forma: 'indicativo presente 1ª plur.' },
    'faccio': { lemma: 'fare', forma: 'indicativo presente 1ª sing.' },
    'fai': { lemma: 'fare', forma: 'indicativo presente 2ª sing.' },
    'fa': { lemma: 'fare', forma: 'indicativo presente 3ª sing.' },
    'facciamo': { lemma: 'fare', forma: 'indicativo presente 1ª plur.' },
    'dico': { lemma: 'dire', forma: 'indicativo presente 1ª sing.' },
    'dice': { lemma: 'dire', forma: 'indicativo presente 3ª sing.' },
    'vedo': { lemma: 'vedere', forma: 'indicativo presente 1ª sing.' },
    'vede': { lemma: 'vedere', forma: 'indicativo presente 3ª sing.' },
    'posso': { lemma: 'potere', forma: 'indicativo presente 1ª sing.' },
    'può': { lemma: 'potere', forma: 'indicativo presente 3ª sing.' },
    'deve': { lemma: 'dovere', forma: 'indicativo presente 3ª sing.' },
    'voglio': { lemma: 'volere', forma: 'indicativo presente 1ª sing.' },
    'vuole': { lemma: 'volere', forma: 'indicativo presente 3ª sing.' },
    'sta': { lemma: 'stare', forma: 'indicativo presente 3ª sing.' },
    'sto': { lemma: 'stare', forma: 'indicativo presente 1ª sing.' },
    'c\'è': { lemma: 'esserci', forma: 'indicativo presente 3ª sing.' },
    'ci sono': { lemma: 'esserci', forma: 'indicativo presente 3ª plur.' }
  };

  function normalizeToken(w) {
    return String(w || '').toLowerCase().replace(/[«»""„]/g, '').replace(/^['']+|['']+$/g, '');
  }

  const NOMI_NOT_VERB = { divano:1, mano:1, piano:1, anno:1, uomo:1, pane:1, cane:1, mese:1, sole:1, cuore:1, fiore:1, mare:1, nome:1, ponte:1, dente:1, gente:1, studente:1, interessante:1, importante:1, difficile:1, facile:1, estate:1, oliva:1, prova:1, casa:1, scuola:1, libro:1, parco:1, gatto:1, tavolo:1, bambino:1, bambini:1, ragazzo:1, ragazza:1 };
  function guessVerb(w) {
    const t = normalizeToken(w);
    if (NOMI_NOT_VERB[t]) return null;
    if (VERBI_IRREG[t]) return { cat: 'verbo', detail: VERBI_IRREG[t].lemma + ' — ' + VERBI_IRREG[t].forma };
    // desinenze regolari indicative
    // desinenze chiare (minimo 5-6 lettere per ridurre falsi positivi tipo "divano")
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
    // 3ª sing. presente: desinenze -e su temi verbali tipici (dorme, legge, scrive, parla, mangia…)
    // escludi aggettivi in -nte/-le/-re e nomi comuni
    if (/(nte|bile|ile|ale|are|ere|ore|one|ume|ese)$/.test(t)) return null;
    if (t.length >= 4 && /(ve|ne|ce|ge|me|le|se|pe|be|de|te|rme|rre)$/.test(t) && !ARTICOLI[t] && !PREPOSIZIONI[t] && !CONGIUNZIONI[t] && !AVVERBI[t] && !AGG_COMUNI[t]) {
      if (/(zione|sione|tore|mente|divano|pane|cane|mese|sole|cuore|fiore|mare|nome|pane|ponte|dente|gente|mente|interessante|importante|studente)$/.test(t)) return null;
      if (/e$/.test(t)) return { cat: 'verbo', detail: 'indicativo presente 3ª sing. (probabile)' };
    }
    if (t.length >= 5 && /a$/.test(t) && !ARTICOLI[t] && !PREPOSIZIONI[t] && !CONGIUNZIONI[t] && !AVVERBI[t] && !AGG_COMUNI[t] && !NOMI_NOT_VERB[t]) {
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
    if (PRONOMI[w]) return { word: raw, cat: 'pronome', detail: PRONOMI[w] };
    if (AGG_COMUNI[w]) {
      const gen = /a$/.test(w) ? 'f. sing.' : /e$/.test(w) ? 'f./plur.' : /i$/.test(w) ? 'm. plur.' : 'm. sing.';
      return { word: raw, cat: 'aggettivo', detail: 'aggettivo qualificativo (' + gen + ')' };
    }
    const v = guessVerb(w);
    if (v && v.cat === 'verbo') return { word: raw, cat: 'verbo', detail: v.detail };
    // nome: euristica
    if (/zione$|sione$|ità$|tore$|trice$|mento$|aggio$/.test(w)) return { word: raw, cat: 'nome', detail: 'nome (derivato)' };
    // dopo articolo/preposizione: quasi sempre nome (non verbo)
    if (prev && (prev.cat === 'articolo' || prev.cat === 'preposizione')) {
      return { word: raw, cat: 'nome', detail: 'nome (dopo articolo/preposizione)' };
    }
    // dopo aggettivo: nome, ma solo se non è chiaramente verbo
    if (prev && prev.cat === 'aggettivo') {
      if (v && v.cat === 'verbo') return { word: raw, cat: 'verbo', detail: v.detail };
      return { word: raw, cat: 'nome', detail: 'nome (dopo aggettivo)' };
    }
    if (v && v.cat === 'verbo?') return { word: raw, cat: 'verbo?', detail: v.detail };
    // desinenze aggettivali
    if (/(oso|osa|osi|ose|abile|ibile|ale|ile)$/.test(w)) return { word: raw, cat: 'aggettivo', detail: 'aggettivo (desinenza tipica)' };
    return { word: raw, cat: 'nome?', detail: 'probabile nome — conferma dal contesto' };
  }

  function tokenizeSentence(sentence) {
    return String(sentence || '')
      .replace(/([.,;:!?])/g, ' $1 ')
      .split(/\s+/)
      .map(x => x.trim())
      .filter(Boolean)
      .filter(x => !/^[.,;:!?]+$/.test(x));
  }

  function grammaticalAnalysis(sentence) {
    const tokens = tokenizeSentence(sentence);
    const out = [];
    let prev = null;
    tokens.forEach(tok => {
      const a = analyzeWord(tok, prev);
      if (a) { out.push(a); prev = a; }
    });
    return out;
  }

  /* ---------- Analisi logica (semplificata, frasi semplici) ---------- */
  function logicalAnalysis(sentence) {
    const tokens = tokenizeSentence(sentence);
    const grams = grammaticalAnalysis(sentence);
    const roles = tokens.map((tok, i) => ({ word: tok, gram: grams[i] || analyzeWord(tok), role: null, group: null }));

    // Trova verbo (predicato)
    let verbIdx = -1;
    for (let i = 0; i < roles.length; i++) {
      const c = roles[i].gram && roles[i].gram.cat;
      if (c === 'verbo' || c === 'verbo?') { verbIdx = i; break; }
    }
    // essere/avere + participio
    if (verbIdx >= 0 && verbIdx + 1 < roles.length) {
      const next = roles[verbIdx + 1].gram;
      if (next && (next.cat === 'verbo' || /participio/.test(next.detail || ''))) {
        roles[verbIdx].role = 'predicato verbale';
        roles[verbIdx + 1].role = 'predicato verbale';
        roles[verbIdx].group = roles[verbIdx + 1].group = 'PV';
      } else {
        roles[verbIdx].role = 'predicato verbale';
        roles[verbIdx].group = 'PV';
      }
    } else if (verbIdx >= 0) {
      roles[verbIdx].role = 'predicato verbale';
      roles[verbIdx].group = 'PV';
    }

    // Soggetto: prima del verbo, gruppo articolo/aggettivo + nome, o pronome
    if (verbIdx > 0) {
      let start = 0;
      // salta congiunzioni iniziali
      while (start < verbIdx && roles[start].gram && roles[start].gram.cat === 'congiunzione') start++;
      let end = verbIdx - 1;
      // escludi avverbi attaccati al verbo (non)
      while (end >= start && roles[end].gram && roles[end].gram.cat === 'avverbio' && /non|già|sempre|mai/.test(normalizeToken(roles[end].word))) end--;
      if (end >= start) {
        for (let i = start; i <= end; i++) {
          // se c'è una preposizione, il soggetto di solito finisce prima
          if (roles[i].gram && roles[i].gram.cat === 'preposizione' && i > start) {
            end = i - 1;
            break;
          }
        }
        for (let i = start; i <= end; i++) {
          if (!roles[i].role) {
            roles[i].role = 'soggetto';
            roles[i].group = 'S';
          }
        }
      }
    } else {
      // verbo all'inizio o non trovato: cerca pronome/nome iniziale
      if (roles[0] && roles[0].gram && (roles[0].gram.cat === 'pronome' || roles[0].gram.cat === 'nome' || roles[0].gram.cat === 'nome?')) {
        roles[0].role = 'soggetto';
        roles[0].group = 'S';
      }
    }

    // Complementi dopo il verbo
    if (verbIdx >= 0) {
      let i = verbIdx + 1;
      while (i < roles.length && roles[i].role === 'predicato verbale') i++;
      while (i < roles.length) {
        const g = roles[i].gram;
        if (!g) { i++; continue; }
        if (g.cat === 'congiunzione') { i++; continue; }
        if (g.cat === 'avverbio') {
          roles[i].role = 'complemento di modo/tempo';
          roles[i].group = 'CD';
          i++;
          continue;
        }
        if (g.cat === 'preposizione') {
          // complemento indiretto: prep + (art) + nome
          const start = i;
          i++;
          while (i < roles.length && roles[i].gram && (roles[i].gram.cat === 'articolo' || roles[i].gram.cat === 'aggettivo' || roles[i].gram.cat === 'nome' || roles[i].gram.cat === 'nome?' || roles[i].gram.cat === 'pronome')) {
            i++;
          }
          const prep = normalizeToken(roles[start].word);
          let label = 'complemento indiretto';
          if (/^(di|del|della|dei|delle|dell)$/.test(prep)) label = 'complemento di specificazione';
          else if (/^(a|al|alla|ai|alle|all)$/.test(prep)) label = 'complemento di termine';
          else if (/^(da|dal|dalla|dai|dalle|dall)$/.test(prep)) label = 'complemento di origine/agente';
          else if (/^(in|nel|nella|nei|nelle|nell)$/.test(prep)) label = 'complemento di stato in luogo';
          else if (/^(su|sul|sulla)$/.test(prep)) label = 'complemento di stato in luogo';
          else if (/^con|col/.test(prep)) label = 'complemento di compagnia/mezzo';
          else if (/^per/.test(prep)) label = 'complemento di fine/causa';
          for (let j = start; j < i; j++) {
            roles[j].role = label;
            roles[j].group = 'CI';
          }
          continue;
        }
        // complemento oggetto: nome/pronome senza preposizione
        if (g.cat === 'articolo' || g.cat === 'aggettivo' || g.cat === 'nome' || g.cat === 'nome?' || g.cat === 'pronome') {
          const start = i;
          while (i < roles.length && roles[i].gram && (roles[i].gram.cat === 'articolo' || roles[i].gram.cat === 'aggettivo' || roles[i].gram.cat === 'nome' || roles[i].gram.cat === 'nome?' || roles[i].gram.cat === 'pronome')) {
            i++;
          }
          for (let j = start; j < i; j++) {
            roles[j].role = 'complemento oggetto';
            roles[j].group = 'CO';
          }
          continue;
        }
        i++;
      }
    }

    return roles;
  }

  /* ---------- UI ---------- */
  const CSS = `
  .gr-lab{position:fixed;inset:0;z-index:12000;background:rgba(11,16,48,.45);display:flex;align-items:flex-end;justify-content:center;padding:0}
  .gr-lab *{box-sizing:border-box}
  .gr-panel{background:var(--vs-surface,#fff);color:var(--vs-text,#0f172a);width:100%;max-width:720px;max-height:92vh;border-radius:20px 20px 0 0;padding:16px 16px 28px;overflow:auto;font:15px/1.45 system-ui,sans-serif;box-shadow:0 -8px 40px rgba(0,0,0,.25)}
  .gr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
  .gr-head h2{margin:0;font-size:1.15rem}
  .gr-tabs{display:flex;gap:8px;margin-bottom:12px}
  .gr-tabs button{flex:1;min-height:44px;border-radius:12px;border:1.5px solid var(--vs-line,#e2e8f0);background:var(--vs-bg,#f8fafc);font:inherit;font-weight:700;cursor:pointer}
  .gr-tabs button.on{background:#4f46e5;color:#fff;border-color:#4f46e5}
  .gr-lab textarea{width:100%;min-height:88px;border-radius:12px;border:1.5px solid var(--vs-line,#e2e8f0);padding:12px;font:inherit;resize:vertical}
  .gr-lab .gr-run{margin-top:10px;width:100%;min-height:48px;border:0;border-radius:14px;background:linear-gradient(135deg,#4f46e5,#7c5cff);color:#fff;font:inherit;font-weight:800;cursor:pointer}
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
  .gr-role{font-weight:700}
  .gr-role.S{color:#166534}.gr-role.PV{color:#92400e}.gr-role.CO{color:#1d4ed8}.gr-role.CI{color:#075985}.gr-role.CD{color:#6b21a8}
  .gr-note{font-size:13px;opacity:.75;margin-top:10px;line-height:1.4}
  .gr-close{min-width:44px;min-height:44px;border-radius:12px;border:1.5px solid var(--vs-line,#e2e8f0);background:transparent;font-size:18px;cursor:pointer}
  `;

  let root, mode = 'gram';

  function ensureUI() {
    if (root) return root;
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    root = document.createElement('div');
    root.className = 'gr-lab';
    root.style.display = 'none';
    root.innerHTML = `
      <div class="gr-panel" role="dialog" aria-label="Analisi grammaticale e logica">
        <div class="gr-head">
          <h2>✏️ Analisi grammaticale e logica</h2>
          <button type="button" class="gr-close" aria-label="Chiudi">✕</button>
        </div>
        <div class="gr-tabs">
          <button type="button" data-mode="gram" class="on">Grammaticale</button>
          <button type="button" data-mode="log">Logica</button>
        </div>
        <label for="gr-input" style="font-weight:600;display:block;margin-bottom:6px">Scrivi o incolla una frase</label>
        <textarea id="gr-input" placeholder="Es. Il gatto nero dorme sul divano."></textarea>
        <button type="button" class="gr-run" id="gr-run">Analizza</button>
        <div class="gr-out" id="gr-out"></div>
        <p class="gr-note">Motore <b>locale</b> (senza AI): ottimo per frasi semplici di primaria e media. Per periodi complessi o casi ambigui, verifica con la regola del libro.</p>
      </div>`;
    document.body.appendChild(root);
    root.querySelector('.gr-close').onclick = () => { root.style.display = 'none'; };
    root.addEventListener('click', e => { if (e.target === root) root.style.display = 'none'; });
    root.querySelectorAll('.gr-tabs button').forEach(b => {
      b.onclick = () => {
        mode = b.getAttribute('data-mode');
        root.querySelectorAll('.gr-tabs button').forEach(x => x.classList.toggle('on', x === b));
        render();
      };
    });
    root.querySelector('#gr-run').onclick = render;
    return root;
  }

  function render() {
    ensureUI();
    const text = (root.querySelector('#gr-input').value || '').trim();
    const out = root.querySelector('#gr-out');
    if (!text) { out.innerHTML = '<p class="gr-note">Inserisci una frase da analizzare.</p>'; return; }
    // una frase alla volta
    const sentence = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean)[0] || text;
    if (mode === 'gram') {
      const rows = grammaticalAnalysis(sentence);
      out.innerHTML = `<table class="gr-table"><thead><tr><th>Parola</th><th>Categoria</th><th>Dettaglio</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td><b>${esc(r.word)}</b></td><td><span class="gr-chip ${esc(r.cat)}">${esc(r.cat)}</span></td><td>${esc(r.detail)}</td></tr>`).join('')}
      </tbody></table>`;
    } else {
      const rows = logicalAnalysis(sentence);
      out.innerHTML = `<table class="gr-table"><thead><tr><th>Parola</th><th>Funzione logica</th><th>Categoria</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td><b>${esc(r.word)}</b></td><td class="gr-role ${esc(r.group || '')}">${esc(r.role || '—')}</td><td>${esc(r.gram && r.gram.cat || '')}</td></tr>`).join('')}
      </tbody></table>
      <p class="gr-note"><b>S</b> soggetto · <b>PV</b> predicato verbale · <b>CO</b> complemento oggetto · <b>CI</b> complemento indiretto</p>`;
    }
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function extractExerciseSentences(text) {
    const lines = String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
    const sents = [];
    const reNum = /^\s*(\d+[.)]|[a-d][.)]|[-•])\s+/i;
    lines.forEach(l => {
      const clean = l.replace(reNum, '').replace(/^[«"']+|[»"']+$/g, '').trim();
      // frasi complete tipiche da analizzare
      if (clean.length >= 8 && clean.length <= 180 && /[a-zàèéìòù]/i.test(clean) && !/^(analisi|sottolinea|completa|indicare|scrivi|separa|riconosci)/i.test(clean)) {
        if (/[.!?]/.test(clean) || /\s/.test(clean)) sents.push(clean.replace(/\s+/g, ' '));
      }
    });
    // anche frasi dal blocco continuo
    if (!sents.length) {
      String(text || '').split(/[.!?]+/).map(s => s.trim()).filter(s => s.length >= 10 && s.length <= 160).slice(0, 8).forEach(s => sents.push(s));
    }
    return [...new Set(sents)].slice(0, 10);
  }

  function open(seed, opts) {
    ensureUI();
    root.style.display = 'flex';
    opts = opts || {};
    if (opts.mode === 'log' || opts.mode === 'gram') {
      mode = opts.mode;
      root.querySelectorAll('.gr-tabs button').forEach(x => x.classList.toggle('on', x.getAttribute('data-mode') === mode));
    }
    if (seed) {
      const sents = extractExerciseSentences(seed);
      // se sembra un esercizio lungo, metti la prima frase e lascia le altre come suggerimento
      if (sents.length > 1 && String(seed).length > 120) {
        root.querySelector('#gr-input').value = sents[0];
        const out = root.querySelector('#gr-out');
        out.innerHTML = '<p class="gr-note"><b>Esercizio rilevato.</b> Frasi da analizzare:</p><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">' +
          sents.map((s, i) => '<button type="button" class="btn gr-pick" data-i="' + i + '" style="text-align:left;justify-content:flex-start;white-space:normal;height:auto;padding:8px 10px;">' + (i + 1) + '. ' + s.replace(/</g, '&lt;') + '</button>').join('') +
          '</div>';
        out.querySelectorAll('.gr-pick').forEach(b => {
          b.onclick = () => {
            root.querySelector('#gr-input').value = sents[+b.getAttribute('data-i')];
            render();
          };
        });
      } else {
        root.querySelector('#gr-input').value = sents[0] || seed;
      }
    }
    root.querySelector('#gr-input').focus();
  }

  // Voce di menu
  function mountMenu() {
    const menu = document.querySelector('#btn-open-mathlab') && document.querySelector('#btn-open-mathlab').parentElement;
    if (!menu || document.getElementById('btn-open-grammarlab')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.id = 'btn-open-grammarlab';
    btn.innerHTML = '<span>Analisi grammaticale e logica</span>';
    btn.onclick = () => open();
    menu.appendChild(btn);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountMenu);
  else mountMenu();
  setTimeout(mountMenu, 1500);

  window.VSGrammarLab = { open, grammaticalAnalysis, logicalAnalysis };
})();
