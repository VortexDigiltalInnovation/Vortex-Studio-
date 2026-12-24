/* Vortex Study — Laboratorio di Cucina (Enogastronomia Alberghiero)
   Scaling ricette, conversioni, food cost, HACCP, glossario tecniche. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = s => (window.VSEsc ? window.VSEsc(s) : String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
  function toast(m) {
    try { if (window.VSApp && VSApp.toast) return VSApp.toast(m); } catch (e) {}
    try { if (window.AlgorHub && AlgorHub.toast) return AlgorHub.toast(m); } catch (e) {}
    alert(m);
  }
  function fmtN(n, d) {
    if (!Number.isFinite(n)) return '—';
    const x = Math.round(n * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d);
    return String(x).replace('.', ',');
  }

  /* ---------- Dati didattici ---------- */
  const BRIGATA = [
    { ruolo: 'Chef de cuisine', desc: 'Responsabile della cucina, menu, costi e qualità.' },
    { ruolo: 'Sous-chef', desc: 'Vice dello chef: coordina le partite e sostituisce lo chef.' },
    { ruolo: 'Chef de partie', desc: 'Responsabile di una partita (saucier, garde-manger, pâtissier…).' },
    { ruolo: 'Commis', desc: 'Aiuto di partita: mise en place e supporto operativo.' },
    { ruolo: 'Plongeur', desc: 'Lavaggio e igiene di stoviglie e attrezzature.' }
  ];

  const COTTURE = [
    {
      id: 'bollitura', cat: 'umido', nome: 'Bollitura', temp: '100 °C',
      media: 'Acqua o brodo in ebollizione',
      uso: 'Paste, legumi, tuberi, uova, alcune verdure.',
      passi: [
        'Porta il liquido a ebollizione vigorosa.',
        'Immergi l’alimento (sale nell’acqua per la pasta).',
        'Mantieni l’ebollizione per il tempo previsto.',
        'Scola o raffredda subito se serve (shock termico).'
      ],
      consigli: 'Non sovraccaricare la pentola: l’ebollizione deve riprendere in fretta. Per legumi: ammollo e cottura lunga a fuoco moderato.'
    },
    {
      id: 'sbianchimento', cat: 'umido', nome: 'Sbianchimento (blanching)', temp: '100 °C poi ghiaccio',
      media: 'Acqua bollente + acqua ghiacciata',
      uso: 'Verdure da congelare, pelare pomodori/mandorle, fissare il colore.',
      passi: [
        'Immergi pochi secondi o minuti in acqua bollente.',
        'Trasferisci subito in acqua ghiacciata (shock).',
        'Scola e asciuga prima di usare o surgelare.'
      ],
      consigli: 'Lo shock termico ferma la cottura e conserva colore e croccantezza.'
    },
    {
      id: 'vapore', cat: 'umido', nome: 'Cottura a vapore', temp: '≈ 100 °C',
      media: 'Vapore acqueo',
      uso: 'Pesce, verdure, dim sum, piatti leggeri.',
      passi: [
        'Porta l’acqua a ebollizione sotto il cestello.',
        'Disponi gli alimenti senza sovrapporli troppo.',
        'Copri e cuoci fino a punto desiderato.'
      ],
      consigli: 'Mantiene meglio vitamine idrosolubili e colore rispetto alla bollitura. Non salare l’acqua in eccesso: il vapore è già delicato.'
    },
    {
      id: 'stufatura', cat: 'umido', nome: 'Stufatura', temp: '90–100 °C',
      media: 'Poco liquido a fuoco basso, coperto',
      uso: 'Carni meno pregiati, spezzatini, ragù, verdure.',
      passi: [
        'Rosola leggermente l’alimento se previsto.',
        'Aggiungi poco liquido (fondo, vino, brodo).',
        'Copri e cuoci a fuoco dolce a lungo.'
      ],
      consigli: 'Il liquido non deve bollire con violenza: bollore lento = fibre più tenere.'
    },
    {
      id: 'brasatura', cat: 'misto', nome: 'Brasatura', temp: '160–180 °C (forno)',
      media: 'Rosolatura + liquido parziale + forno',
      uso: 'Brasato, ossobuco, spezzatini di pregio, verdure radice.',
      passi: [
        'Rosola la carne su tutti i lati (reazione di Maillard).',
        'Sfumare con vino se previsto; aggiungi fondo fino a 1/2–2/3 dell’altezza.',
        'Copri e termina in forno a temperatura moderata.',
        'Riduci il liquido di cottura per la salsa.'
      ],
      consigli: 'Tagli ricchi di collagene (cappello del prete, geretto) diventano morbidi con cotture lunghe. Salsa = oro della brasatura.'
    },
    {
      id: 'pocher', cat: 'umido', nome: 'Pocher / affogatura', temp: '80–90 °C',
      media: 'Liquido appena sotto il bollore',
      uso: 'Pesce, uova in camicia, frutta, quenelle.',
      passi: [
        'Porta il liquido a temperatura sotto ebollizione (piccoli moti).',
        'Immergi l’alimento delicatamente.',
        'Mantieni la temperatura senza far bollire.'
      ],
      consigli: 'Se bolle, il pesce si sfalda e l’uovo si disfa. Sale e aceto nell’acqua aiutano l’uovo in camicia.'
    },
    {
      id: 'arrostitura', cat: 'secco', nome: 'Arrostitura', temp: '180–220 °C',
      media: 'Aria calda del forno (calor secco)',
      uso: 'Arrosti di carne, pollame, pesce intero, verdure.',
      passi: [
        'Preriscalda il forno.',
        'Condisci e, se serve, rosola in padella.',
        'Inforna; basta a metà cottura se serve uniformità.',
        'Lascia riposare la carne 5–15 min prima di affettare.'
      ],
      consigli: 'Usa il termometro a sonda: manzo al sangue ≈ 52–55 °C al cuore; cottura media ≈ 60–65 °C; pollame ≥ 75 °C.'
    },
    {
      id: 'grill', cat: 'secco', nome: 'Grill / griglia / piastra', temp: 'alto (superficie)',
      media: 'Calore radiante o contatto metallico',
      uso: 'Bistecche, hamburger, verdure, pesce a fette.',
      passi: [
        'Scalda bene griglia o piastra.',
        'Alimento asciutto e leggero olio (non eccessivo).',
        'Marchia; gira poche volte.',
        'Controlla il punto di cottura al cuore.'
      ],
      consigli: 'Superficie molto calda = crosta saporita (Maillard). Non schiacciare la carne: perdi succhi.'
    },
    {
      id: 'saltare', cat: 'secco', nome: 'Saltare in padella (sauté)', temp: 'medio-alto',
      media: 'Poco grasso in padella calda',
      uso: 'Verdure, scaloppine, gamberi, saltati misti.',
      passi: [
        'Padella ben calda, poco olio o burro.',
        'Alimenti in pezzi uniformi, non troppi per volta.',
        'Muovi/sauté di continuo per cottura uniforme.'
      ],
      consigli: 'Se la padella è fredda o piena, si bolle invece di rosolare: colore e sapore ne risentono.'
    },
    {
      id: 'frittura', cat: 'grasso', nome: 'Frittura', temp: '160–180 °C',
      media: 'Grasso (olio) in immersione o in padella',
      uso: 'Impanati, pastella, chips, dolci fritti.',
      passi: [
        'Porta l’olio alla temperatura corretta (termometro).',
        'Immergi pochi pezzi per volta.',
        'Scola su carta o griglia; sala a caldo se previsto.'
      ],
      consigli: '160 °C cotture più lunghe; 175–180 °C croccantezza rapida. Non superare il punto di fumo dell’olio. Cambia olio quando scurisce.'
    },
    {
      id: 'sottovuoto', cat: 'moderna', nome: 'Sottovuoto / bassa temperatura', temp: '55–85 °C',
      media: 'Acqua termostata + busta sottovuoto',
      uso: 'Carni precise, uova, verdure, pasteurizzazione controllata.',
      passi: [
        'Condisci e sigilla in busta sottovuoto.',
        'Cuoci a temperatura costante nel roner / bagnomaria termostato.',
        'Se serve crosta, finisci in padella o con cannello.',
        'Per conservazione: abbattimento rapido dopo cottura.'
      ],
      consigli: 'Precisione al grado: risultati ripetibili. Rispetta tempi e temperature di sicurezza per la pasteurizzazione.'
    },
    {
      id: 'cookchill', cat: 'moderna', nome: 'Cook & chill', temp: 'cottura + abbattimento',
      media: 'Cottura tradizionale + abbattitore',
      uso: 'Produzione anticipata, catering, ristorazione collettiva.',
      passi: [
        'Cuoci l’alimento fino al punto previsto.',
        'Abbatti da +70 °C a +3 °C entro 90 minuti.',
        'Conserva in frigo etichettato (data, lotto).',
        'Rigenera al momento del servizio a temperatura di sicurezza.'
      ],
      consigli: 'Catena del freddo critica: niente pause a temperatura ambiente. Etichetta sempre.'
    }
  ];

  const CAT_LABEL = {
    umido: 'Cotture in liquido / umido',
    secco: 'Cotture a secco',
    grasso: 'Cotture in grasso',
    misto: 'Cotture miste',
    moderna: 'Tecniche moderne'
  };


  const SALSE = [
    { nome: 'Besciamella', madre: 'Bianca', base: 'latte + roux' },
    { nome: 'Velouté', madre: 'Bianca', base: 'fondo chiaro + roux' },
    { nome: 'Espagnole', madre: 'Bruna', base: 'fondo scuro + roux bruno' },
    { nome: 'Olandese', madre: 'Emulsione', base: 'tuorli + burro chiarificato' },
    { nome: 'Pomodoro', madre: 'Pomodoro', base: 'pomodoro, aromi, olio' }
  ];

  const HACCP = [
    { titolo: 'Temperatura frigo', testo: 'Alimenti deperibili a 0–4 °C. Non sovraccaricare: l’aria deve circolare.' },
    { titolo: 'Temperatura freezer', testo: 'Congelatore a −18 °C o inferiore. Etichetta data e contenuto.' },
    { titolo: 'Cottura sicura', testo: 'Carni rosse al cuore ≥ 70 °C; pollame ≥ 75 °C. Usa il termometro a sonda.' },
    { titolo: 'Contaminazione crociata', testo: 'Taglieri e coltelli separati per crudo/cotto e per allergeni. Lavare e sanificare.' },
    { titolo: 'Abbattimento', testo: 'Da +70 °C a +3 °C entro 90 minuti (abbattitore). Poi conservare in frigo.' },
    { titolo: 'Igiene personale', testo: 'Mani lavate, unghie corte, copricapo, niente gioielli. Cambia guanti tra operazioni diverse.' }
  ];

  const GLOSSARIO = [
    { t: 'Mise en place', d: 'Preparazione anticipata di ingredienti e attrezzature prima del servizio.' },
    { t: 'Fondo', d: 'Liquido aromatico da ossa/verdure: base per salse e zuppe (bianco o scuro).' },
    { t: 'Roux', d: 'Burro e farina cotti insieme: addensa salse (bianco, biondo, bruno).' },
    { t: 'Emulsione', d: 'Unione stabile di grasso e acqua (maionese, olandese) grazie a un emulsionante.' },
    { t: 'Brigata', d: 'Organizzazione gerarchica della cucina professionale.' },
    { t: 'Cook & chill', d: 'Cottura + abbattimento rapido + conservazione refrigerata + rigenerazione.' },
    { t: 'Porzionatura', d: 'Divisione dell’alimento in porzioni standard per servizio e food cost.' },
    { t: 'Food cost', d: 'Costo delle materie prime di un piatto rispetto al prezzo di vendita.' }
  ];

  /* Conversioni comuni in cucina */
  const UNITS = {
    // tutto verso grammi o ml (acqua densità ~1)
    g: { toG: 1, label: 'g' },
    kg: { toG: 1000, label: 'kg' },
    mg: { toG: 0.001, label: 'mg' },
    ml: { toMl: 1, label: 'ml' },
    l: { toMl: 1000, label: 'l' },
    cl: { toMl: 10, label: 'cl' },
    cc: { toMl: 1, label: 'cc' },
    // approssimazioni scolastiche
    cucchiaino: { toMl: 5, label: 'cucchiaino' },
    cucchiaio: { toMl: 15, label: 'cucchiaio' },
    tazza: { toMl: 250, label: 'tazza' }
  };

  /* ---------- UI shell ---------- */
  let modal = null;
  let tab = 'ricetta';

  function makeModal() {
    if (modal) return modal;
    const m = document.createElement('div');
    m.className = 'modal-backdrop av-modal';
    m.id = 'modal-kitchenlab';
    m.innerHTML = `
      <div class="modal-card av-card kk-card" role="dialog" aria-modal="true" aria-labelledby="kk-t">
        <div class="av-hero" style="background:linear-gradient(135deg,#b45309,#7c2d12,#9a3412)">
          <button class="av-x" data-x aria-label="Chiudi">✕</button>
          <h2 id="kk-t">👨‍🍳 Laboratorio di Cucina</h2>
          <p>Ricette, dosi, conversioni, food cost, HACCP e tecniche — percorso alberghiero.</p>
        </div>
        <div class="kk-tabs" role="tablist">
          <button type="button" class="kk-tab on" data-tab="ricetta">Ricetta & dosi</button>
          <button type="button" class="kk-tab" data-tab="conv">Conversioni</button>
          <button type="button" class="kk-tab" data-tab="costo">Food cost</button>
          <button type="button" class="kk-tab" data-tab="haccp">HACCP</button>
          <button type="button" class="kk-tab" data-tab="tecniche">Tecniche</button>
          <button type="button" class="kk-tab" data-tab="glossario">Glossario</button>
        </div>
        <div class="av-body kk-body" id="kk-body"></div>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => {
      if (e.target === m || e.target.closest('[data-x]')) close();
      const t = e.target.closest('[data-tab]');
      if (t) { tab = t.getAttribute('data-tab'); paint(); }
    });
    modal = m;
    injectCss();
    return m;
  }

  function injectCss() {
    if ($('kk-css')) return;
    const st = document.createElement('style');
    st.id = 'kk-css';
    st.textContent = `
#modal-kitchenlab .kk-card{max-width:min(720px,100vw);width:100%}
#modal-kitchenlab .kk-tabs{display:flex;gap:4px;padding:8px 10px;overflow-x:auto;background:#fff7ed;border-bottom:1px solid #fed7aa;flex-wrap:nowrap}
#modal-kitchenlab .kk-tab{border:0;background:transparent;font:600 13px system-ui,sans-serif;padding:8px 12px;border-radius:10px;color:#9a3412;cursor:pointer;white-space:nowrap;min-height:40px}
#modal-kitchenlab .kk-tab.on{background:#fff;color:#7c2d12;box-shadow:0 1px 4px rgba(0,0,0,.08)}
#modal-kitchenlab .kk-body{padding:14px 16px 22px;max-height:min(70vh,640px);overflow:auto;background:#fffaf5;color:#1c1917}
#modal-kitchenlab .kk-grid{display:grid;gap:10px}
#modal-kitchenlab .kk-row{display:flex;flex-wrap:wrap;gap:8px;align-items:end}
#modal-kitchenlab label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:700;color:#78350f;flex:1;min-width:120px}
#modal-kitchenlab input,#modal-kitchenlab select,#modal-kitchenlab textarea{
  font:15px system-ui,sans-serif;padding:10px 12px;border:1.5px solid #fdba74;border-radius:12px;background:#fff;color:#1c1917;min-height:44px}
#modal-kitchenlab textarea{min-height:120px;line-height:1.45}
#modal-kitchenlab .kk-btn{
  border:0;border-radius:12px;padding:12px 16px;font:800 14px system-ui,sans-serif;cursor:pointer;
  background:linear-gradient(135deg,#ea580c,#c2410c);color:#fff;min-height:44px}
#modal-kitchenlab .kk-btn.ghost{background:#fff;color:#9a3412;border:2px solid #fdba74}
#modal-kitchenlab .kk-card-out{
  margin-top:12px;padding:14px;border-radius:16px;background:#fff;border:1.5px solid #fed7aa;color:#1c1917}
#modal-kitchenlab .kk-card-out h3{margin:0 0 8px;font-size:16px;color:#7c2d12}
#modal-kitchenlab .kk-ing{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px dashed #fed7aa;font-size:14.5px}
#modal-kitchenlab .kk-ing:last-child{border-bottom:0}
#modal-kitchenlab .kk-tip{padding:10px 12px;border-radius:12px;background:#fff7ed;border-left:4px solid #ea580c;margin:8px 0;font-size:14px;line-height:1.45}
#modal-kitchenlab .kk-list{display:flex;flex-direction:column;gap:8px}
#modal-kitchenlab .kk-item{padding:12px 14px;border-radius:14px;background:#fff;border:1px solid #fed7aa}
#modal-kitchenlab .kk-item b{display:block;color:#7c2d12;margin-bottom:4px}
#modal-kitchenlab .kk-item span{font-size:13.5px;color:#44403c;line-height:1.45}
#modal-kitchenlab .kk-det summary::-webkit-details-marker{display:none}
#modal-kitchenlab .kk-det[open]{box-shadow:0 2px 10px rgba(154,52,18,.12)}
#modal-kitchenlab .kk-det summary:after{content:'▸';font-size:12px;color:#c2410c}
#modal-kitchenlab .kk-det[open] summary:after{content:'▾'}
#modal-kitchenlab .kk-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#modal-kitchenlab .kk-chip{padding:6px 10px;border-radius:999px;background:#ffedd5;font-size:12px;font-weight:700;color:#9a3412;border:0;cursor:pointer}
#modal-kitchenlab table{width:100%;border-collapse:collapse;font-size:14px}
#modal-kitchenlab th,#modal-kitchenlab td{padding:8px;border-bottom:1px solid #fed7aa;text-align:left}
#modal-kitchenlab th{color:#9a3412;font-size:12px}
`;
    document.head.appendChild(st);
  }

  function open() {
    makeModal();
    modal.classList.add('open');
    paint();
  }
  function close() {
    if (modal) modal.classList.remove('open');
  }

  function paint() {
    modal.querySelectorAll('.kk-tab').forEach(b => b.classList.toggle('on', b.getAttribute('data-tab') === tab));
    const body = $('kk-body');
    if (tab === 'ricetta') body.innerHTML = viewRicetta();
    else if (tab === 'conv') body.innerHTML = viewConv();
    else if (tab === 'costo') body.innerHTML = viewCosto();
    else if (tab === 'haccp') body.innerHTML = viewHaccp();
    else if (tab === 'tecniche') body.innerHTML = viewTecniche();
    else body.innerHTML = viewGlossario();
    wire();
  }

  /* ---------- Ricetta: scaling ---------- */
  function parseIngredients(text) {
    // righe: "200 g farina" oppure "farina 200g" oppure "2 uova"
    const lines = String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
    const out = [];
    lines.forEach(line => {
      let m = line.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|mg|l|ml|cl|cc|cucchiaini?|cucchiai[oi]?|tazze?)?\s+(.+)$/i);
      if (!m) m = line.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(kg|g|mg|l|ml|cl|cc)?$/i);
      if (m && m.length >= 3) {
        if (/^\d/.test(m[1])) {
          out.push({ qty: parseFloat(m[1].replace(',', '.')), unit: (m[2] || 'u').toLowerCase().replace(/cucchiaini?/, 'cucchiaino').replace(/cucchiai[oi]?/, 'cucchiaio').replace(/tazze?/, 'tazza'), name: m[3].trim() });
        } else {
          out.push({ qty: parseFloat(m[2].replace(',', '.')), unit: (m[3] || 'u').toLowerCase(), name: m[1].trim() });
        }
      } else {
        out.push({ qty: null, unit: '', name: line });
      }
    });
    return out;
  }

  function viewRicetta() {
    return `
      <div class="kk-tip">Inserisci gli ingredienti per la <b>dose base</b> (es. per 4 persone). Poi scegli per quante persone ricalcolare.</div>
      <div class="kk-grid">
        <div class="kk-row">
          <label>Persone (dose base)<input id="kk-base" type="number" min="1" value="4"></label>
          <label>Persone (nuova dose)<input id="kk-new" type="number" min="1" value="6"></label>
        </div>
        <label>Ingredienti (uno per riga)
          <textarea id="kk-ings" placeholder="200 g farina 00&#10;100 ml latte&#10;2 uova&#10;1 cucchiaio olio"></textarea>
        </label>
        <div class="kk-row">
          <button type="button" class="kk-btn" id="kk-scale">Calcola dosi</button>
          <button type="button" class="kk-btn ghost" id="kk-sample">Esempio torta</button>
        </div>
        <div id="kk-scale-out"></div>
      </div>`;
  }

  function doScale() {
    const base = Math.max(1, parseFloat($('kk-base').value) || 4);
    const neu = Math.max(1, parseFloat($('kk-new').value) || 4);
    const factor = neu / base;
    const ings = parseIngredients($('kk-ings').value);
    if (!ings.length) { $('kk-scale-out').innerHTML = '<div class="kk-tip">Scrivi almeno un ingrediente.</div>'; return; }
    const rows = ings.map(ing => {
      if (ing.qty == null) return `<div class="kk-ing"><span>${esc(ing.name)}</span><span>—</span></div>`;
      const q = ing.qty * factor;
      const show = (Math.abs(q - Math.round(q)) < 1e-6) ? String(Math.round(q)) : fmtN(q, 2);
      return `<div class="kk-ing"><span>${esc(ing.name)}</span><b>${show} ${esc(ing.unit || '')}</b></div>`;
    }).join('');
    $('kk-scale-out').innerHTML = `<div class="kk-card-out"><h3>Dose per ${neu} persone (× ${fmtN(factor, 3)})</h3>${rows}
      <p class="kk-tip" style="margin-top:10px">Ricorda: sale, spezie e lievito non sempre scalano in modo lineare: assaggia e regola.</p></div>`;
  }

  /* ---------- Conversioni ---------- */
  function viewConv() {
    const opts = Object.keys(UNITS).map(k => `<option value="${k}">${UNITS[k].label}</option>`).join('');
    return `
      <div class="kk-tip">Conversioni tipiche di cucina (approssimazioni scolastiche: 1 cucchiaio ≈ 15 ml, 1 cucchiaino ≈ 5 ml).</div>
      <div class="kk-row">
        <label>Quantità<input id="kk-cq" type="number" step="any" value="250"></label>
        <label>Da<select id="kk-cfrom">${opts}</select></label>
        <label>A<select id="kk-cto">${opts}</select></label>
      </div>
      <button type="button" class="kk-btn" id="kk-cgo" style="margin-top:10px">Converti</button>
      <div id="kk-cout" class="kk-card-out" style="display:none"></div>
      <div class="kk-chips" id="kk-cchips">
        <button type="button" class="kk-chip" data-c="1|kg|g">1 kg → g</button>
        <button type="button" class="kk-chip" data-c="500|ml|l">500 ml → l</button>
        <button type="button" class="kk-chip" data-c="3|cucchiaio|ml">3 cucchiai → ml</button>
        <button type="button" class="kk-chip" data-c="2|tazza|ml">2 tazze → ml</button>
      </div>`;
  }

  function convert(q, from, to) {
    const A = UNITS[from], B = UNITS[to];
    if (!A || !B) return null;
    // peso
    if (A.toG != null && B.toG != null) return q * A.toG / B.toG;
    // volume
    if (A.toMl != null && B.toMl != null) return q * A.toMl / B.toMl;
    // peso/volume acqua (densità 1)
    if (A.toG != null && B.toMl != null) return q * A.toG / B.toMl;
    if (A.toMl != null && B.toG != null) return q * A.toMl / B.toG;
    return null;
  }

  function doConv() {
    const q = parseFloat(($('kk-cq').value || '').replace(',', '.'));
    const from = $('kk-cfrom').value, to = $('kk-cto').value;
    const r = convert(q, from, to);
    const box = $('kk-cout');
    box.style.display = 'block';
    if (r == null || !Number.isFinite(q)) {
      box.innerHTML = '<h3>Conversione</h3><p>Non posso convertire queste unità (peso ↔ volume solo con densità ≈ acqua).</p>';
      return;
    }
    box.innerHTML = `<h3>Risultato</h3><p style="font-size:22px;font-weight:800;color:#c2410c;margin:0">${fmtN(q, 3)} ${esc(from)} = <b>${fmtN(r, 3)} ${esc(to)}</b></p>`;
  }

  /* ---------- Food cost ---------- */
  function viewCosto() {
    return `
      <div class="kk-tip">Calcola il <b>food cost %</b> = (costo ingredienti ÷ prezzo di vendita) × 100. In cucina professionale spesso si punta al 25–35%.</div>
      <label>Ingredienti e costi (riga: nome, quantità, prezzo unitario)
        <textarea id="kk-cost-in" placeholder="farina; 0,2 kg; 1,20 €/kg&#10;uova; 2; 0,25 €/cad&#10;zucchero; 0,1 kg; 1,50 €/kg"></textarea>
      </label>
      <div class="kk-row" style="margin-top:8px">
        <label>Prezzo di vendita del piatto (€)<input id="kk-price" type="number" step="0.01" value="8"></label>
        <label>N. porzioni ricetta<input id="kk-porz" type="number" min="1" value="4"></label>
      </div>
      <button type="button" class="kk-btn" id="kk-costgo" style="margin-top:10px">Calcola food cost</button>
      <div id="kk-cost-out"></div>`;
  }

  function doCosto() {
    const lines = String($('kk-cost-in').value || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
    let total = 0;
    const rows = [];
    lines.forEach(line => {
      const p = line.split(/[;|]/).map(x => x.trim());
      if (p.length < 3) return;
      const qty = parseFloat(p[1].replace(',', '.')) || 0;
      const price = parseFloat(p[2].replace(',', '.')) || 0;
      const lineCost = qty * price;
      total += lineCost;
      rows.push({ name: p[0], qty, price, lineCost });
    });
    const sell = parseFloat(($('kk-price').value || '0').replace(',', '.')) || 0;
    const porz = Math.max(1, parseFloat($('kk-porz').value) || 1);
    const perPorz = total / porz;
    const fc = sell > 0 ? (perPorz / sell) * 100 : 0;
    const html = rows.map(r => `<div class="kk-ing"><span>${esc(r.name)}</span><span>${fmtN(r.lineCost, 2)} €</span></div>`).join('');
    let verdict = 'Nella media professionale.';
    if (fc > 40) verdict = 'Food cost alto: rivedi porzioni, scarti o prezzo di vendita.';
    else if (fc < 20 && sell > 0) verdict = 'Food cost basso: margine buono (verifica qualità e porzione).';
    $('kk-cost-out').innerHTML = `<div class="kk-card-out"><h3>Riepilogo</h3>${html || '<p>Nessuna riga valida.</p>'}
      <p style="margin:10px 0 0"><b>Costo totale ricetta:</b> ${fmtN(total, 2)} € · <b>per porzione:</b> ${fmtN(perPorz, 2)} €</p>
      <p style="font-size:20px;font-weight:800;color:#c2410c;margin:8px 0">Food cost: ${fmtN(fc, 1)}%</p>
      <div class="kk-tip">${verdict}</div></div>`;
  }

  /* ---------- HACCP / Tecniche / Glossario ---------- */
  function viewHaccp() {
    return `<div class="kk-list">${HACCP.map(h => `<div class="kk-item"><b>🛡 ${esc(h.titolo)}</b><span>${esc(h.testo)}</span></div>`).join('')}</div>
      <div class="kk-tip">Queste sono regole di base per il laboratorio scolastico e la cucina professionale. Segui sempre il manuale HACCP della struttura.</div>`;
  }
  function viewTecniche() {
    const order = ['umido', 'misto', 'secco', 'grasso', 'moderna'];
    let blocks = '';
    order.forEach(cat => {
      const items = COTTURE.filter(c => c.cat === cat);
      if (!items.length) return;
      blocks += `<h3 style="margin:16px 0 8px;color:#7c2d12">${esc(CAT_LABEL[cat] || cat)}</h3>`;
      blocks += items.map(c => `
        <details class="kk-item kk-det" style="padding:0">
          <summary style="padding:12px 14px;cursor:pointer;font-weight:800;color:#7c2d12;list-style:none;display:flex;justify-content:space-between;gap:8px;align-items:center">
            <span>${esc(c.nome)}</span>
            <span style="font-weight:600;font-size:12px;color:#c2410c;white-space:nowrap">${esc(c.temp)}</span>
          </summary>
          <div style="padding:0 14px 14px;border-top:1px solid #fed7aa">
            <p style="margin:10px 0 6px;font-size:13.5px"><b>Mezzo di cottura:</b> ${esc(c.media)}</p>
            <p style="margin:0 0 8px;font-size:13.5px"><b>Usi tipici:</b> ${esc(c.uso)}</p>
            <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#9a3412">Procedimento</p>
            <ol style="margin:0 0 10px;padding-left:18px;font-size:13.5px;line-height:1.45">
              ${c.passi.map(p => '<li>' + esc(p) + '</li>').join('')}
            </ol>
            <div class="kk-tip" style="margin:0">${esc(c.consigli)}</div>
          </div>
        </details>`).join('');
    });
    return `
      <div class="kk-tip">Tocca una tecnica per aprire procedimento, temperature e consigli da laboratorio alberghiero.</div>
      <h3 style="margin:0 0 8px;color:#7c2d12">Brigata di cucina</h3>
      <div class="kk-list">${BRIGATA.map(b => `<div class="kk-item"><b>${esc(b.ruolo)}</b><span>${esc(b.desc)}</span></div>`).join('')}</div>
      ${blocks}
      <h3 style="margin:16px 0 8px;color:#7c2d12">Salse madri</h3>
      <div class="kk-list">${SALSE.map(s => `<div class="kk-item"><b>${esc(s.nome)}</b><span>Famiglia: ${esc(s.madre)} · Base: ${esc(s.base)}</span></div>`).join('')}</div>
      <div class="kk-tip">Classificazione pratica: <b>umido</b> (acqua/vapore), <b>secco</b> (aria/contatto), <b>grasso</b> (olio), <b>misto</b> (rosolatura + liquido), <b>moderno</b> (sottovuoto, cook&amp;chill).</div>`;
  }
  function viewGlossario() {
    return `<div class="kk-list">${GLOSSARIO.map(g => `<div class="kk-item"><b>${esc(g.t)}</b><span>${esc(g.d)}</span></div>`).join('')}</div>`;
  }

  function wire() {
    const scale = $('kk-scale'); if (scale) scale.onclick = doScale;
    const sample = $('kk-sample');
    if (sample) sample.onclick = () => {
      $('kk-ings').value = '250 g farina 00\n150 g zucchero\n100 g burro\n3 uova\n1 bustina lievito\n1 cucchiaino vaniglia';
      $('kk-base').value = 8; $('kk-new').value = 12;
    };
    const cgo = $('kk-cgo'); if (cgo) cgo.onclick = doConv;
    document.querySelectorAll('#kk-cchips .kk-chip').forEach(ch => {
      ch.onclick = () => {
        const [q, f, t] = ch.getAttribute('data-c').split('|');
        $('kk-cq').value = q; $('kk-cfrom').value = f; $('kk-cto').value = t; doConv();
      };
    });
    const costgo = $('kk-costgo'); if (costgo) costgo.onclick = doCosto;
  }

  function mountMenu() {
    let btn = document.getElementById('btn-open-kitchenlab');
    const mathBtn = document.getElementById('btn-open-mathlab');
    const menu = mathBtn && mathBtn.parentElement;
    if (!btn && menu) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.id = 'btn-open-kitchenlab';
      btn.innerHTML = '<span>Laboratorio di Cucina</span>';
      menu.appendChild(btn);
    }
    if (btn && !btn.dataset.kkWired) {
      btn.dataset.kkWired = '1';
      btn.addEventListener('click', e => { e.preventDefault(); open(); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountMenu);
  else mountMenu();
  setTimeout(mountMenu, 800);
  setTimeout(mountMenu, 2000);

  window.VSKitchenLab = { open, close };
})();
