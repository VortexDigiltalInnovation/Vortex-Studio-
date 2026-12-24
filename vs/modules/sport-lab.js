/* Vortex Study — Laboratorio Scienze Motorie (scuola + Università L-22) */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => (window.VSEsc ? window.VSEsc(s) : String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
  function fmtN(n, d) {
    if (!Number.isFinite(n)) return '—';
    const x = Math.round(n * Math.pow(10, d == null ? 1 : d)) / Math.pow(10, d == null ? 1 : d);
    return String(x).replace('.', ',');
  }

  const ZONE = [
    { nome: 'Zona 1 – Recupero', pct: '50–60% FC max', uso: 'Riscaldamento, defaticamento, recupero attivo.' },
    { nome: 'Zona 2 – Aerobica leggera', pct: '60–70% FC max', uso: 'Base aerobica, grassi come combustibile, volume.' },
    { nome: 'Zona 3 – Aerobica media', pct: '70–80% FC max', uso: 'Resistenza, miglioramento VO2, ritmo sostenuto.' },
    { nome: 'Zona 4 – Soglia', pct: '80–90% FC max', uso: 'Soglia anaerobica, intervalli medi, lattato.' },
    { nome: 'Zona 5 – Massimale', pct: '90–100% FC max', uso: 'Sprint, HIIT breve, potenza anaerobica (poco volume).' }
  ];

  const PRINCIPI = [
    { t: 'Sovraccarico progressivo', d: 'Lo stimolo deve superare il livello abituale; aumentare carico, volume o densità nel tempo.' },
    { t: 'Specificità', d: 'L’adattamento rispecchia il tipo di allenamento (gesto, metabolismo, gruppo muscolare).' },
    { t: 'Individualizzazione', d: 'Età, livello, storia di infortuni e obiettivi guidano il programma.' },
    { t: 'Reversibilità', d: 'Senza stimolo gli adattamenti calano (detraining).' },
    { t: 'Variabilità / recupero', d: 'Alternare carico e scarico evita overtraining e favorisce supercompensazione.' }
  ];

  const CONDIZIONALI = [
    { t: 'Forza massima', d: 'Carichi alti, basse ripetizioni (es. 1–5 RM). Tecnica prioritaria.' },
    { t: 'Forza esplosiva / potenza', d: 'Espressione rapida della forza (salti, alzate olimpiche, sprint).' },
    { t: 'Forza resistente', d: 'Carichi moderati, molte ripetizioni o circuiti.' },
    { t: 'Resistenza aerobica', d: 'Lavoro prolungato in zona 2–3; base per quasi tutti gli sport.' },
    { t: 'Velocità', d: 'Sprint, reattività, frequenza gestuale; richiede recupero completo tra prove.' },
    { t: 'Mobilità', d: 'Range articolare utile al gesto; non confondere con allungamento passivo eccessivo pre-forza.' }
  ];

  const PREVENZIONE = [
    { t: 'Riscaldamento', d: '10–20 min: attivazione generale → mobilità → attivazione specifica del gesto.' },
    { t: 'Progressione', d: 'Non aumentare volume e intensità insieme nella stessa settimana.' },
    { t: 'Tecnica', d: 'Carichi solo con schema motorio stabile; filmare e confrontare.' },
    { t: 'Recupero', d: 'Sonno, alimentazione, giorni di scarico. Dolore acuto ≠ “bruciore” da allenamento.' },
    { t: 'Overtraining (segnali)', d: 'Calo prestazione, insonnia, irritabilità, FC a riposo elevata, infortuni ricorrenti.' }
  ];

  const GLOSSARIO = [
    { t: 'VO₂max', d: 'Massimo consumo di ossigeno; indicatore di potenza aerobica.' },
    { t: 'FC max', d: 'Frequenza cardiaca massima. Stima grezza: 220 − età (solo orientativa).' },
    { t: '1RM', d: 'Massimale su una ripetizione; riferimento per percentuali di carico.' },
    { t: 'Soglia anaerobica / lattacidemica', d: 'Intensità oltre la quale il lattato sale in modo marcato.' },
    { t: 'EPOC', d: 'Excess Post-exercise Oxygen Consumption: consumo di O₂ elevato dopo lo sforzo.' },
    { t: 'ATP-PCr', d: 'Sistema dei fosfageni: energia immediata per sforzi massimali brevissimi.' },
    { t: 'SSC', d: 'Stretch-Shortening Cycle: ciclo stiramento-accorciamento (es. salto).' },
    { t: 'Supercompensazione', d: 'Dopo carico + recupero, la capacità supera il livello precedente.' },
    { t: 'Periodizzazione', d: 'Organizzazione del carico in macro/meso/microcicli verso un obiettivo.' },
    { t: 'VBT', d: 'Velocity-Based Training: regolazione del carico in base alla velocità di esecuzione.' },
    { t: 'RSA', d: 'Repeated Sprint Ability: capacità di ripetere sprint con recupero incompleto.' },
    { t: 'RED-S', d: 'Relative Energy Deficiency in Sport: deficit energetico relativo con effetti su salute e performance.' },
    { t: 'WADA / TUE', d: 'Agenzia mondiale antidoping; TUE = esenzione a fini terapeutici.' },
    { t: 'Return to play', d: 'Rientro allo sport dopo infortunio guidato da criteri oggettivi e progressione.' },
    { t: 'Catena cinetica', d: 'Sequenza di articolazioni e muscoli che collaborano nel gesto.' },
    { t: 'Propriocezione', d: 'Sensibilità della posizione e del movimento corporeo.' }
  ];

  const BIO_LEVE = [
    { t: 'Leva di I genere', d: 'Fulcro tra resistenza e potenza (es. articolazione atlanto-occipitale; bilanciere su trapezio). Vantaggio o svantaggio secondo le braccia.' },
    { t: 'Leva di II genere', d: 'Resistenza tra fulcro e potenza (es. sollevarsi sulle punte: fulcro = avampiede). Quasi sempre vantaggio meccanico.' },
    { t: 'Leva di III genere', d: 'Potenza tra fulcro e resistenza (es. flessione del gomito con bicipite). La più comune nel corpo: svantaggio di forza, vantaggio di velocità/escursione.' }
  ];
  const BIO_CONCETTI = [
    { t: 'Momento di una forza', d: 'M = F × d⊥ (forza per braccio del momento). Ruota un segmento attorno a un’articolazione.' },
    { t: 'Centro di massa (CoM)', d: 'Punto in cui si considera concentrata la massa. La stabilità cresce se la proiezione del CoM resta nella base di appoggio.' },
    { t: 'Lavoro e potenza', d: 'Lavoro W = F × s (lungo lo spostamento). Potenza P = W/t = F × v. La potenza lega forza e velocità del gesto.' },
    { t: 'Impulso', d: 'Impulso = F × Δt = variazione di quantità di moto (mΔv). Utile in stacco e atterraggio.' },
    { t: 'SSC (stretch-shortening cycle)', d: 'Stiramento rapido seguito da accorciamento: accumulo elastico e riflesso miotatico (es. contromovimento nel salto).' },
    { t: 'Stiffness', d: 'Rigidezza del sistema muscolo-tendineo: influenza economia di corsa e restituzione elastica.' }
  ];
  const BIO_GESTI = [
    { t: 'Cammino', d: 'Ciclo del passo: appoggio e oscillazione. Doppio appoggio tipico. Analisi di cadenza, lunghezza del passo, simmetria.' },
    { t: 'Corsa', d: 'Fase aerea (nessun doppio appoggio). Importanti: tempo di contatto, vertical oscillation, foot strike (rear/mid/fore).' },
    { t: 'Salto verticale', d: 'Fasi: caricamento, stacco, volo, atterraggio. CMJ vs squat jump evidenziano il contributo del SSC.' },
    { t: 'Atterraggio', d: 'Assorbire l’impulso aumentando il tempo di decelerazione (flessione anche/ginocchio) riduce i picchi di forza articolare.' }
  ];
  const BIO_STRUMENTI = [
    { t: 'Videoanalisi', d: 'Angoli articolari e timing del gesto; 2D sufficiente in didattica, 3D in laboratorio avanzato.' },
    { t: 'Piattaforma di forza', d: 'Forza di reazione al suolo (GRF), rate of force development, asimmetrie.' },
    { t: 'IMU / accelerometri', d: 'Accelerazioni segmentarie, stima di carico esterno sul campo.' },
    { t: 'GPS / LPS', d: 'Distanze, velocità, accelerazioni nei giochi di squadra (match analysis).' }
  ];

  const PERCORSO = [
    { livello: 'L-22 Triennale (180 CFU)', profilo: 'Chinesiologo di base', sbocchi: 'Fitness, preparazione atletica di base, educazione motoria, centri sportivi, promozione della salute.' },
    { livello: 'LM-67 Magistrale (120 CFU)', profilo: 'Chinesiologo attività motorie preventive e adattate', sbocchi: 'Esercizio adattato a cronicità e disabilità, terza età, postura, collaborazione con équipe sanitarie.' },
    { livello: 'LM-68 Magistrale (120 CFU)', profilo: 'Chinesiologo sportivo', sbocchi: 'Preparazione atletica evoluta, performance analysis, staff di club e federazioni.' }
  ];

  const AREE_L22 = [
    { area: 'Biomedica', items: 'Anatomia funzionale · Biochimica e bioenergetica · Fisiologia dell\'esercizio · Biomeccanica · Medicina dello sport · Nutrizione' },
    { area: 'Motoria e metodologica', items: 'Didattica del movimento · Capacità condizionali e coordinative · Metodologia dell\'allenamento · Periodizzazione' },
    { area: 'Trasversale', items: 'Diritto e organizzazione sportiva · Statistica · Inglese scientifico · Tirocinio e prova finale' }
  ];


  let modal = null, tab = 'fc';

  function injectCss() {
    if ($('sm-css')) return;
    const st = document.createElement('style');
    st.id = 'sm-css';
    st.textContent = `
#modal-sportlab .sm-card{max-width:min(720px,100vw);width:100%}
#modal-sportlab .sm-tabs{display:flex;gap:4px;padding:8px 10px;overflow-x:auto;background:#ecfdf5;border-bottom:1px solid #a7f3d0;flex-wrap:nowrap}
#modal-sportlab .sm-tab{border:0;background:transparent;font:600 13px system-ui,sans-serif;padding:8px 12px;border-radius:10px;color:#065f46;cursor:pointer;white-space:nowrap;min-height:40px}
#modal-sportlab .sm-tab.on{background:#fff;color:#064e3b;box-shadow:0 1px 4px rgba(0,0,0,.08)}
#modal-sportlab .sm-body{padding:14px 16px 22px;max-height:min(70vh,640px);overflow:auto;background:#f0fdf4;color:#14532d}
#modal-sportlab label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:700;color:#065f46;flex:1;min-width:120px}
#modal-sportlab input,#modal-sportlab select{font:15px system-ui,sans-serif;padding:10px 12px;border:1.5px solid #6ee7b7;border-radius:12px;background:#fff;color:#14532d;min-height:44px}
#modal-sportlab .sm-btn{border:0;border-radius:12px;padding:12px 16px;font:800 14px system-ui,sans-serif;cursor:pointer;background:linear-gradient(135deg,#059669,#047857);color:#fff;min-height:44px}
#modal-sportlab .sm-row{display:flex;flex-wrap:wrap;gap:8px;align-items:end}
#modal-sportlab .sm-out{margin-top:12px;padding:14px;border-radius:16px;background:#fff;border:1.5px solid #a7f3d0}
#modal-sportlab .sm-out h3{margin:0 0 8px;color:#065f46;font-size:16px}
#modal-sportlab .sm-tip{padding:10px 12px;border-radius:12px;background:#ecfdf5;border-left:4px solid #059669;margin:8px 0;font-size:14px;line-height:1.45}
#modal-sportlab .sm-item{padding:12px 14px;border-radius:14px;background:#fff;border:1px solid #a7f3d0;margin-bottom:8px}
#modal-sportlab .sm-item b{display:block;color:#065f46;margin-bottom:4px}
#modal-sportlab .sm-item span{font-size:13.5px;color:#374151;line-height:1.45}
#modal-sportlab table{width:100%;border-collapse:collapse;font-size:14px}
#modal-sportlab th,#modal-sportlab td{padding:8px;border-bottom:1px solid #a7f3d0;text-align:left}
#modal-sportlab th{color:#065f46;font-size:12px}
`;
    document.head.appendChild(st);
  }

  function makeModal() {
    if (modal) return modal;
    injectCss();
    const m = document.createElement('div');
    m.className = 'modal-backdrop av-modal';
    m.id = 'modal-sportlab';
    m.innerHTML = `
      <div class="modal-card av-card sm-card" role="dialog" aria-modal="true" aria-labelledby="sm-t">
        <div class="av-hero" style="background:linear-gradient(135deg,#059669,#047857,#064e3b)">
          <button class="av-x" data-x aria-label="Chiudi">✕</button>
          <h2 id="sm-t">🏃 Laboratorio Scienze Motorie</h2>
          <p>L-22 · LM-67 · LM-68 — zone FC, carico, principi, prevenzione e mappa del percorso universitario.</p>
        </div>
        <div class="sm-tabs" role="tablist">
          <button type="button" class="sm-tab on" data-tab="fc">Zone FC</button>
          <button type="button" class="sm-tab" data-tab="carico">Carico</button>
          <button type="button" class="sm-tab" data-tab="principi">Principi</button>
          <button type="button" class="sm-tab" data-tab="condizionali">Condizionali</button>
          <button type="button" class="sm-tab" data-tab="prev">Prevenzione</button>
          <button type="button" class="sm-tab" data-tab="bio">Biomeccanica</button>
          <button type="button" class="sm-tab" data-tab="percorso">Percorso uni</button>
          <button type="button" class="sm-tab" data-tab="glossario">Glossario</button>
        </div>
        <div class="av-body sm-body" id="sm-body"></div>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => {
      if (e.target === m || e.target.closest('[data-x]')) close();
      const t = e.target.closest('[data-tab]');
      if (t) { tab = t.getAttribute('data-tab'); paint(); }
    });
    modal = m;
    return m;
  }

  function open() { makeModal(); modal.classList.add('open'); paint(); }
  function close() { if (modal) modal.classList.remove('open'); }

  function paint() {
    modal.querySelectorAll('.sm-tab').forEach(b => b.classList.toggle('on', b.getAttribute('data-tab') === tab));
    const body = $('sm-body');
    if (tab === 'fc') body.innerHTML = viewFc();
    else if (tab === 'carico') body.innerHTML = viewCarico();
    else if (tab === 'principi') body.innerHTML = PRINCIPI.map(p => `<div class="sm-item"><b>${esc(p.t)}</b><span>${esc(p.d)}</span></div>`).join('');
    else if (tab === 'condizionali') body.innerHTML = CONDIZIONALI.map(p => `<div class="sm-item"><b>${esc(p.t)}</b><span>${esc(p.d)}</span></div>`).join('');
    else if (tab === 'prev') body.innerHTML = PREVENZIONE.map(p => `<div class="sm-item"><b>${esc(p.t)}</b><span>${esc(p.d)}</span></div>`).join('') +
      '<div class="sm-tip">In caso di dolore acuto, gonfiore o trauma: interrompi e consulta un professionista sanitario. Questo laboratorio non sostituisce valutazione medica.</div>';
    else if (tab === 'bio') body.innerHTML = viewBio();
    else if (tab === 'percorso') body.innerHTML = viewPercorso();
    else body.innerHTML = GLOSSARIO.map(g => `<div class="sm-item"><b>${esc(g.t)}</b><span>${esc(g.d)}</span></div>`).join('');
    wire();
  }

  function viewFc() {
    return `
      <div class="sm-tip">Stima orientativa della FC max = <b>220 − età</b> (formula grezza). Per l’allenamento serio si preferiscono test sul campo o lab.</div>
      <div class="sm-row">
        <label>Età (anni)<input id="sm-age" type="number" min="10" max="90" value="20"></label>
        <label>FC a riposo (opz.)<input id="sm-rest" type="number" min="30" max="120" placeholder="es. 60"></label>
      </div>
      <button type="button" class="sm-btn" id="sm-fcgo" style="margin-top:10px">Calcola zone</button>
      <div id="sm-fcout"></div>
      <h3 style="margin:16px 0 8px;color:#065f46">Zone (riferimento % FC max)</h3>
      <div style="overflow:auto"><table><thead><tr><th>Zona</th><th>% FC max</th><th>Uso</th></tr></thead>
      <tbody>${ZONE.map(z => `<tr><td><b>${esc(z.nome)}</b></td><td>${esc(z.pct)}</td><td>${esc(z.uso)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function doFc() {
    const age = parseFloat($('sm-age').value);
    if (!Number.isFinite(age) || age < 10 || age > 90) {
      $('sm-fcout').innerHTML = '<div class="sm-tip">Inserisci un’età valida.</div>';
      return;
    }
    const fcMax = 220 - age;
    const rest = parseFloat($('sm-rest').value);
    const hasRest = Number.isFinite(rest) && rest > 30 && rest < fcMax;
    // Karvonen if rest available
    const rows = [
      [0.50, 0.60, 'Z1 Recupero'],
      [0.60, 0.70, 'Z2 Aerobica leggera'],
      [0.70, 0.80, 'Z3 Aerobica media'],
      [0.80, 0.90, 'Z4 Soglia'],
      [0.90, 1.00, 'Z5 Massimale']
    ].map(([a, b, name]) => {
      let lo, hi;
      if (hasRest) {
        const hrn = fcMax - rest;
        lo = Math.round(rest + hrn * a);
        hi = Math.round(rest + hrn * b);
      } else {
        lo = Math.round(fcMax * a);
        hi = Math.round(fcMax * b);
      }
      return `<div class="sm-item"><b>${esc(name)}</b><span>${lo} – ${hi} bpm</span></div>`;
    }).join('');
    $('sm-fcout').innerHTML = `<div class="sm-out"><h3>FC max stimata: ${fcMax} bpm</h3>
      <p style="margin:0 0 8px;font-size:13px">${hasRest ? 'Metodo Karvonen (usa FC a riposo).' : 'Percentuali su FC max (inserisci FC riposo per Karvonen).'}</p>
      ${rows}
      <div class="sm-tip">Valori didattici: non sostituiscono test individuali né parere medico.</div></div>`;
  }

  function viewCarico() {
    return `
      <div class="sm-tip">Stima didattica del volume: <b>serie × ripetizioni × carico (kg)</b> = tonnellaggio di sessione per un esercizio.</div>
      <div class="sm-row">
        <label>Serie<input id="sm-ser" type="number" min="1" value="4"></label>
        <label>Ripetizioni<input id="sm-rep" type="number" min="1" value="8"></label>
        <label>Carico (kg)<input id="sm-kg" type="number" min="0" step="0.5" value="60"></label>
      </div>
      <div class="sm-row" style="margin-top:8px">
        <label>1RM stimato (kg, opz.)<input id="sm-1rm" type="number" min="0" step="0.5" placeholder="es. 80"></label>
      </div>
      <button type="button" class="sm-btn" id="sm-loadgo" style="margin-top:10px">Calcola</button>
      <div id="sm-loadout"></div>`;
  }

  function doCarico() {
    const ser = parseFloat($('sm-ser').value) || 0;
    const rep = parseFloat($('sm-rep').value) || 0;
    const kg = parseFloat($('sm-kg').value) || 0;
    const rm = parseFloat($('sm-1rm').value);
    const vol = ser * rep * kg;
    let extra = '';
    if (Number.isFinite(rm) && rm > 0) {
      const pct = (kg / rm) * 100;
      extra = `<p><b>% sul 1RM:</b> ${fmtN(pct, 0)}% — orientativo per zona di forza
        (${pct >= 85 ? 'forza massima / bassa rep' : pct >= 70 ? 'ipertrofia / forza' : pct >= 50 ? 'forza resistente / tecnica' : 'carico leggero / apprendimento'}).</p>`;
    }
    $('sm-loadout').innerHTML = `<div class="sm-out"><h3>Tonnellaggio esercizio</h3>
      <p style="font-size:22px;font-weight:800;color:#047857;margin:0">${fmtN(vol, 0)} kg</p>
      <p style="margin:8px 0 0">${ser} × ${rep} × ${fmtN(kg, 1)} kg</p>
      ${extra}
      <div class="sm-tip">Somma gli esercizi per il volume di seduta. Confronta settimane simili per la progressione.</div></div>`;
  }


  function viewBio() {
    return `
      <div class="sm-tip">Strumenti didattici di biomeccanica (L-22): leve, momento, potenza e idee chiave sull’analisi del gesto. I calcoli sono modelli semplificati.</div>
      <h3 style="margin:0 0 8px;color:#065f46">Calcolo rapido</h3>
      <div class="sm-row">
        <label>Forza F (N)<input id="sm-bf" type="number" step="any" value="200"></label>
        <label>Braccio d (m)<input id="sm-bd" type="number" step="any" value="0,05"></label>
      </div>
      <button type="button" class="sm-btn" id="sm-bmom" style="margin-top:8px">Momento M = F×d</button>
      <div class="sm-row" style="margin-top:10px">
        <label>Forza F (N)<input id="sm-pf" type="number" step="any" value="500"></label>
        <label>Velocità v (m/s)<input id="sm-pv" type="number" step="any" value="1,2"></label>
      </div>
      <button type="button" class="sm-btn" id="sm-bpow" style="margin-top:8px">Potenza P = F×v</button>
      <div class="sm-row" style="margin-top:10px">
        <label>Massa m (kg)<input id="sm-jm" type="number" step="any" value="70"></label>
        <label>Tempo di volo t (s)<input id="sm-jt" type="number" step="any" value="0,55"></label>
      </div>
      <button type="button" class="sm-btn" id="sm-bjump" style="margin-top:8px">Altezza salto (da tempo di volo)</button>
      <div id="sm-bio-out"></div>

      <h3 style="margin:18px 0 8px;color:#065f46">Leve nel corpo umano</h3>
      ${BIO_LEVE.map(x => `<div class="sm-item"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></div>`).join('')}

      <h3 style="margin:18px 0 8px;color:#065f46"> Concetti chiave</h3>
      ${BIO_CONCETTI.map(x => `<div class="sm-item"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></div>`).join('')}

      <h3 style="margin:18px 0 8px;color:#065f46">Gesti di riferimento</h3>
      ${BIO_GESTI.map(x => `<div class="sm-item"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></div>`).join('')}

      <h3 style="margin:18px 0 8px;color:#065f46">Strumenti di analisi</h3>
      ${BIO_STRUMENTI.map(x => `<div class="sm-item"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></div>`).join('')}

      <div class="sm-tip">In laboratorio: confronta angoli e timing su video a 60–120 fps; per GRF serve piattaforma di forza. Non interpretare da soli eventuali asimmetrie cliniche.</div>`;
  }

  function viewPercorso() {
    return `
      <div class="sm-tip">Mappa didattica di riferimento (syllabus tipico italiano). Ogni ateneo definisce esami, CFU e SSD in autonomia: verifica sempre il regolamento del tuo corso.</div>
      ${PERCORSO.map(p => `<div class="sm-item"><b>${esc(p.livello)}</b><span><b>Profilo:</b> ${esc(p.profilo)}<br><b>Sbocchi:</b> ${esc(p.sbocchi)}</span></div>`).join('')}
      <h3 style="margin:16px 0 8px;color:#065f46">Aree L-22</h3>
      ${AREE_L22.map(a => `<div class="sm-item"><b>${esc(a.area)}</b><span>${esc(a.items)}</span></div>`).join('')}
      <div class="sm-tip">Curriculum L-22 UNIFG (corso 1690) integrato: anatomia, biochimica, pedagogia, malattie apparato locomotore, atletica, metodologia, psicologia, fisiologia+nutrizione, pedagogia speciale, teoria allenamento, attività preventiva, farmacologia, riabilitazione, statistica/diritto, sport di squadra + LM-67/LM-68.</div>`;
  }

  function parseNum(id) {
    const el = $(id); if (!el) return NaN;
    return parseFloat(String(el.value).replace(',', '.'));
  }
  function doMoment() {
    const F = parseNum('sm-bf'), d = parseNum('sm-bd');
    const out = $('sm-bio-out');
    if (!Number.isFinite(F) || !Number.isFinite(d)) { out.innerHTML = '<div class="sm-tip">Inserisci forza e braccio validi.</div>'; return; }
    const M = F * d;
    out.innerHTML = `<div class="sm-out"><h3>Momento</h3>
      <p style="font-size:22px;font-weight:800;color:#047857;margin:0">${fmtN(M, 2)} N·m</p>
      <p style="margin:8px 0 0">M = ${fmtN(F,1)} N × ${fmtN(d, 3)} m. Braccio = distanza <i>perpendicolare</i> dalla linea di forza al fulcro.</p></div>`;
  }
  function doPower() {
    const F = parseNum('sm-pf'), v = parseNum('sm-pv');
    const out = $('sm-bio-out');
    if (!Number.isFinite(F) || !Number.isFinite(v)) { out.innerHTML = '<div class="sm-tip">Inserisci forza e velocità valide.</div>'; return; }
    const P = F * v;
    out.innerHTML = `<div class="sm-out"><h3>Potenza meccanica</h3>
      <p style="font-size:22px;font-weight:800;color:#047857;margin:0">${fmtN(P, 0)} W</p>
      <p style="margin:8px 0 0">P = ${fmtN(F,0)} N × ${fmtN(v, 2)} m/s (${fmtN(P/1000, 2)} kW). Nella pratica si stima anche da encoder o da piattaforme di forza.</p></div>`;
  }
  function doJump() {
    const m = parseNum('sm-jm'), t = parseNum('sm-jt');
    const out = $('sm-bio-out');
    if (!Number.isFinite(t) || t <= 0) { out.innerHTML = '<div class="sm-tip">Inserisci un tempo di volo valido (s).</div>'; return; }
    // h = g t^2 / 8
    const g = 9.81;
    const h = g * t * t / 8;
    const hcm = h * 100;
    let extra = '';
    if (Number.isFinite(m) && m > 0) {
      // rough takeoff velocity v = g t / 2
      const v = g * t / 2;
      extra = `<p>Velocità di stacco stimata ≈ ${fmtN(v, 2)} m/s. Massa ${fmtN(m,0)} kg usata solo come riferimento antropometrico (l’altezza da tempo di volo non dipende dalla massa).</p>`;
    }
    out.innerHTML = `<div class="sm-out"><h3>Altezza di salto (modello)</h3>
      <p style="font-size:22px;font-weight:800;color:#047857;margin:0">${fmtN(hcm, 1)} cm</p>
      <p style="margin:8px 0 0">h = g·t²/8 con t = ${fmtN(t, 3)} s (g = 9,81). Valido se il corpo è “rigido” in aria e il timer è preciso (tappetino o fotocellule).</p>
      ${extra}</div>`;
  }
  function wire() {
    const a = $('sm-fcgo'); if (a) a.onclick = doFc;
    const b = $('sm-loadgo'); if (b) b.onclick = doCarico;
    const m = $('sm-bmom'); if (m) m.onclick = doMoment;
    const pw = $('sm-bpow'); if (pw) pw.onclick = doPower;
    const j = $('sm-bjump'); if (j) j.onclick = doJump;
  }

  function mountMenu() {
    let btn = document.getElementById('btn-open-sportlab');
    const mathBtn = document.getElementById('btn-open-mathlab');
    const menu = mathBtn && mathBtn.parentElement;
    if (!btn && menu) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.id = 'btn-open-sportlab';
      btn.innerHTML = '<span>Laboratorio Scienze Motorie</span>';
      menu.appendChild(btn);
    }
    if (btn && !btn.dataset.smWired) {
      btn.dataset.smWired = '1';
      btn.addEventListener('click', e => { e.preventDefault(); open(); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountMenu);
  else mountMenu();
  setTimeout(mountMenu, 800);
  setTimeout(mountMenu, 2000);

  window.VSSportLab = { open, close };
})();
