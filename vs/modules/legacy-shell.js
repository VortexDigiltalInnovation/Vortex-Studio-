/* Vortex Study — guscio v12/v13 (estratto da math-lab.js in v40.1, codice invariato).
   Contiene parti VIVE: VSInstall (installazione), controllo file, tasto versione, scorciatoie ?a=, chiave Gemini, icone.
   Dalla 40.1 sono tolti barra, dock e launcher (nascosti da CSS, mai visibili). Resta il foglio di aiuto (usato da VSInstall). Va caricato subito dopo math-lab.js. */
/* ===== AlgorMind v12 — Shell: icone, aiuto "?", installazione, service worker ===== */
(function(){
'use strict';
const VS_VERSION=window.VS_VERSION||'?';   // 42.9aj: prima era scritta a mano (42.9ae) → falso avviso «grafica non aggiornata»; ora viene da vs/version.js
const $=id=>document.getElementById(id);
const P={
scan:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M8 12h8"/>',
ai:'<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h6"/>',
calc:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>',
pen:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>',
trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
cards:'<rect x="3" y="8" width="13" height="12" rx="2.5"/><path d="M8 8V6.5A2.5 2.5 0 0 1 10.5 4H18a3 3 0 0 1 3 3v8a2.5 2.5 0 0 1-2.5 2.5H16"/>',
tutor:'<rect x="4" y="7.5" width="16" height="12" rx="4"/><path d="M12 7.5V5M9 12.5h.01M15 12.5h.01M9.5 16c1.4 1 3.6 1 5 0"/><circle cx="12" cy="4" r="1"/>',
save:'<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14"/>',
kids:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14c1 1.6 2.3 2.4 3.5 2.4s2.5-.8 3.5-2.4M9 9.5h.01M15 9.5h.01"/>',
help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.7M12 17.3h.01"/>',
map:'<circle cx="12" cy="12" r="2.6"/><circle cx="5" cy="5.5" r="1.8"/><circle cx="19" cy="6" r="1.8"/><circle cx="12" cy="20" r="1.8"/><path d="M10 10.3L6.5 7M14 10.5l3.7-3M12 14.6v3.6"/>',
list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
cpu:'<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
edit:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>',
trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
speak:'<path d="M4 9.5v5h3.5L12 18.7v-13L7.5 9.5z"/><path d="M16 9a4 4 0 0 1 0 6M18.7 6.5a8 8 0 0 1 0 11"/>',
copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
print:'<path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1.5"/>',
cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r=".8"/>',
mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
chart:'<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
wand:'<path d="M5 19L16 8M14 6l1.5-3 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5z"/>',
install:'<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
share:'<path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>',
plus:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
};
const sp=document.createElement('div');sp.style.cssText='position:absolute;width:0;height:0;overflow:hidden';sp.setAttribute('aria-hidden','true');
sp.innerHTML='<svg xmlns="http://www.w3.org/2000/svg">'+Object.keys(P).map(k=>`<symbol id="i-${k}" viewBox="0 0 24 24">${P[k]}</symbol>`).join('')+'</svg>';
document.body.appendChild(sp);
const ic=(n,c)=>`<svg class="sh-ic ${c||''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc=t=>String(t).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
document.body.classList.add('sh');

/* ---- Registro unico delle azioni: alimenta aiuto e scorciatoie ?a= ---- */
const A=[
{id:'scan',btn:'btn-open-scan',i:'scan',t:'Scansiona',s:'Fotografa la pagina del libro: diventa una lezione',g:'crea',tone:'v'},
{id:'ai',btn:'btn-open-ai',i:'ai',t:'Crea con AI',s:'Mappa da un testo o da un argomento',g:'crea',tone:'v'},
{id:'hand',btn:'btn-open-hand',i:'pen',t:'A mano',s:'Riassunto o mappa scritti a mano: il Tutor li valuta',g:'crea',tone:'v'},
{id:'lib',btn:'btn-open-lib',i:'book',t:'Lezioni',s:'Le tue lezioni, per materia',g:'studia',tone:'c'},
{id:'tutor',btn:'btn-toggle-tutor',i:'tutor',t:'Tutor',s:'Ti spiega l’argomento, passo dopo passo',g:'studia',tone:'c'},
{id:'flash',btn:'btn-flashcard',i:'cards',t:'Verifica',s:'Flashcard e interrogazione per ripassare',g:'studia',tone:'c'},
{id:'hub',btn:'btn-open-hub',i:'trophy',t:'Studio',s:'Progressi, ripasso, Pomodoro e diario compiti',g:'allenati',tone:'m'},
{id:'math',btn:'btn-open-mathlab',i:'calc',t:'Matematica',s:'Operazioni e geometria con il procedimento',g:'allenati',tone:'m'}
];
const X=[
{id:'install',fn:()=>window.VSInstall&&window.VSInstall.prompt(),i:'install',t:'Installa l’app',s:'Come un’app vera: icona nella home, schermo intero, anche offline',tone:'v'},
{id:'save',btn:'btn-open-export',i:'save',t:'Salva e backup',s:'Esporta le mappe, copia di sicurezza',tone:'g'},
{id:'eng',fn:()=>window.AlgorAI&&window.AlgorAI.open(),i:'cpu',t:'Motore AI e chiave',s:'Scegli l’AI e inserisci la chiave Gemini',tone:'g'},
{id:'kids',fn:()=>window.AlgorNext&&window.AlgorNext.toKids(),i:'kids',t:'Modalità Bambini',s:'Lezioni a pezzetti, stelle e personaggio',tone:'k'}
];
const ALL=A.concat(X);
const run=a=>{if(a.fn){a.fn();return}const b=$(a.btn);b&&b.click()};

/* ---- Barra superiore ---- */
// vista Mappa / Elenco: icone coerenti
const setSeg=(id,n,lab)=>{const b=$(id);if(!b)return;const sv=b.querySelector('svg');const w=document.createElement('span');w.innerHTML=ic(n);sv&&sv.replaceWith(w.firstChild);b.setAttribute('aria-label',lab);b.title=lab};
setSeg('tab-map','map','Mappa concettuale');setSeg('tab-outline','list','Elenco degli argomenti');

/* ---- Aiuto "?" ---- */
const hp=document.createElement('div');hp.id='sh-help';hp.className='sh-ov';
hp.innerHTML=`<div class="sh-sheet" role="dialog" aria-label="Aiuto"><div class="sh-grab"></div>
<div class="sh-head"><h3>Come si usa</h3><button type="button" class="sh-x" data-close aria-label="Chiudi">${ic('x')}</button></div>
<ol class="sh-steps"><li><b>1</b><span><strong>Porta il compito dentro</strong>Tocca <em>Scansiona</em> e fotografa la pagina: l’app crea la lezione.</span></li>
<li><b>2</b><span><strong>Studia</strong>Apri la lezione, ascolta il <em>Tutor</em>, guarda la mappa e fai il quiz.</span></li>
<li><b>3</b><span><strong>Verifica</strong>Con <em>Verifica</em> e <em>Studio</em> ripassi e vedi i progressi.</span></li></ol>
<h4>A cosa serve ogni pulsante</h4>
<div class="sh-list">${ALL.map(a=>`<button type="button" class="sh-row" data-a="${a.id}"><span class="sh-chip t-${a.tone}">${ic(a.i)}</span><span class="tx"><b>${a.t}</b><small>${a.s}</small></span><span class="go">Apri</span></button>`).join('')}</div>
<h4>In alto</h4>
<div class="sh-list"><div class="sh-row stat"><span class="sh-chip t-c">${ic('map')}</span><span class="tx"><b>Mappa</b><small>Vedi gli argomenti come schema da toccare e spostare</small></span></div>
<div class="sh-row stat"><span class="sh-chip t-c">${ic('list')}</span><span class="tx"><b>Elenco</b><small>Gli stessi argomenti in forma di scaletta</small></span></div></div>
<h4 id="sh-inst-how">Come installarla</h4><div class="sh-list"><div class="sh-row stat"><span class="sh-chip t-m">${ic('install')}</span><span class="tx"><b>Android e computer (Chrome, Edge)</b><small>Tocca “Installa l’app”, oppure l’icona di installazione nella barra dell’indirizzo o il menu ⋮ → Installa app.</small></span></div><div class="sh-row stat"><span class="sh-chip t-m">${ic('share')}</span><span class="tx"><b>iPhone e iPad (Safari)</b><small>Condividi → Aggiungi alla schermata Home.</small></span></div></div>
<p class="sh-note">L’app funziona anche senza chiave AI, con il motore offline. Per risultati migliori aggiungi la chiave Gemini da <b>Motore AI e chiave</b>.</p></div>`;
document.body.appendChild(hp);

const openOv=o=>{o.classList.add('open');document.body.classList.add('sh-lock');try{navigator.vibrate&&navigator.vibrate(8)}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}};
const closeOv=o=>{o.classList.remove('open');if(!document.querySelector('.sh-ov.open'))document.body.classList.remove('sh-lock')};
const closeAll=()=>document.querySelectorAll('.sh-ov.open').forEach(closeOv);
document.addEventListener('click',e=>{
 const t=e.target;
 const ov=t.closest('.sh-ov');
 if(ov&&(t===ov||t.closest('[data-close]'))){closeOv(ov);return}
 const b=t.closest('[data-a]');
 if(b&&ov){const a=ALL.find(x=>x.id===b.dataset.a);if(a){closeAll();setTimeout(()=>run(a),30)}}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});

/* ---- Icone nei pulsanti delle schede e dei piè di pagina ---- */
const decorate=(sel,map,key)=>document.querySelectorAll(sel).forEach(b=>{const k=key(b);const n=map[k];if(!n||b.querySelector(':scope>.sh-ic'))return;b.insertAdjacentHTML('afterbegin',ic(n))});
decorate('.lesson-tab',{lesson:'book',map:'map',verify:'target',facts:'bulb',quiz:'target',summary:'pen',oral:'mic',hand:'edit',source:'doc'},b=>b.dataset.pane);
decorate('.hub-tab',{stats:'chart',srs:'cards',pomo:'timer',diary:'cal'},b=>b.dataset.hpane);
decorate('.lesson-footer .btn',{'lesson-edit':'edit','lesson-delete':'trash','lesson-speak':'speak','lesson-copy':'copy','lesson-print':'print','lesson-to-diary':'cal','lesson-to-map':'map','lesson-enrich':'wand'},b=>b.id);
// il pulsante "Curiosità extra" viene creato più tardi
const ft=document.querySelector('.lesson-footer');
if(ft)new MutationObserver(()=>decorate('.lesson-footer .btn',{'lesson-enrich':'wand'},b=>b.id)).observe(ft,{childList:true});

/* ---- Chiave Gemini: un solo posto ---- */
function keyChip(){
 const inp=$('gemini-api-key');if(!inp)return;const g=inp.closest('.form-group');if(!g)return;
 g.classList.add('sh-hidden');
 let c=$('sh-engchip');if(!c){c=document.createElement('div');c.id='sh-engchip';c.className='sh-engchip';g.parentNode.insertBefore(c,g)}
 let l='motore offline';try{l=window.AlgorAI.effectiveKey()?window.AlgorAI.label():'motore offline'}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}
 c.innerHTML=`${ic('cpu')}<span>Motore in uso: <b>${esc(l)}</b></span><button type="button" class="sh-link" id="sh-engchange">Cambia</button>`;
 $('sh-engchange').onclick=()=>{$('modal-ai').classList.remove('open');window.AlgorAI.open()};
}
const bai=$('btn-open-ai');if(bai)bai.addEventListener('click',()=>setTimeout(keyChip,0));keyChip();

// scorciatoie dell'icona (tieni premuto): ?a=scan | ?a=math
try{const q=new URLSearchParams(location.search).get('a');const a=q&&ALL.find(x=>x.id===q);
 if(a)setTimeout(()=>{try{const V=window.VSLevel;if(V&&V.get()==='kid'){if(V.needsPin()){V.ask();return}V.set('adult')}}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}run(a)},900)}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}
/* ---- Installazione, aggiornamenti, offline ---- */
(function(){
 const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const secure=location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 const toast=m=>{try{(window.VSApp && typeof VSApp.toast === 'function')&&VSApp.toast(m)}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}};
 let card=null;
 const kill=()=>{if(card){card.remove();card=null}};
 function show(force){
  if(card||standalone()||!secure||(!window.__bip&&!ios))return;
  if(!force&&(document.body.classList.contains('kids-on')||Date.now()-(+ls('vs_inst_no')||0)<3*864e5))return;
  card=document.createElement('div');card.className='vs-card';card.setAttribute('role','dialog');
  const logo='<span class="vs-logo-bg vs-card-logo"></span>';
  card.innerHTML=window.__bip
   ?`${logo}<div class="tx"><b>Installa Vortex Study</b><small>Si apre come un’app, a schermo intero, anche senza internet.</small></div><div class="bt"><button type="button" class="go" data-i="yes">Installa</button><button type="button" class="no" data-i="no">Non ora</button></div>`
   :`${logo}<div class="tx"><b>Aggiungi Vortex Study alla Home</b><small>Su iPhone e iPad: tocca <b class="k">${ic('share')} Condividi</b> in basso, poi <b class="k">${ic('plus')} Aggiungi alla schermata Home</b>. Funziona da Safari.</small></div><div class="bt"><button type="button" class="no" data-i="no">Ho capito</button></div>`;
  document.body.appendChild(card);
  card.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;if(b.dataset.i==='yes')api.prompt();else{ls('vs_inst_no',String(Date.now()));kill()}});
 }
 const api={
  async prompt(){
   if(standalone()){toast('L’app è già installata');return}
   if(!secure){toast('Per installarla serve una pagina https: pubblica la cartella online (vedi LEGGIMI)');return}
   const e=window.__bip;
   if(e){try{e.prompt();const r=await e.userChoice;window.__bip=null;kill();if(r&&r.outcome==='accepted')toast('Installazione avviata…')}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}return}
   if(ios){kill();show(true);return}
   closeAll();openOv(hp);const t=$('sh-inst-how');t&&t.scrollIntoView({block:'center'});
  },
  show:()=>show(true)
 };
 window.VSInstall=api;
 window.addEventListener('vs:installable',()=>setTimeout(()=>show(false),5000));
 window.addEventListener('appinstalled',()=>{kill();toast('Vortex Study è installata. Trovi l’icona nella Home')});
 if(window.__bip)setTimeout(()=>show(false),5000);else if(ios)setTimeout(()=>show(false),9000);
 // dati al sicuro: chiede al browser di non cancellare lo spazio dell'app
 let pers=false;const keep=()=>{if(pers)return;pers=true;try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}};
 document.addEventListener('pointerdown',keep,{once:true,capture:true});
 // service worker + avviso di aggiornamento
 if('serviceWorker' in navigator&&secure){
  let had=!!navigator.serviceWorker.controller;
  const reg=()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
  document.readyState==='complete'?reg():addEventListener('load',reg);
  /* 1.0.12 — Una PWA installata non ricarica mai la pagina: il browser cerca la nuova versione solo all'avvio. Su telefoni/pieghevoli
     che tengono l'app in memoria per giorni, gli aggiornamenti non arrivavano. Ora si controlla al rientro nell'app, alla riconnessione,
     dopo una piegatura e ogni 20 minuti (al massimo una volta ogni 30 s). */
  let lastChk=0,foldChk=0;const chk=()=>{const n=Date.now();if(n-lastChk<30000)return;lastChk=n;navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});
  addEventListener('focus',chk);addEventListener('pageshow',chk);addEventListener('online',chk);
  addEventListener('resize',()=>{clearTimeout(foldChk);foldChk=setTimeout(chk,1500)});
  setInterval(chk,20*60*1000);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return}
   const u=document.createElement('div');u.className='vs-card upd';u.innerHTML=`<span class="vs-card-ic">${ic('wand')}</span><div class="tx"><b>Nuova versione pronta</b><small>Ricarica per usare le novità.</small></div><div class="bt"><button type="button" class="go">Aggiorna</button><button type="button" class="no">Dopo</button></div>`;
   u.querySelector('.go').onclick=()=>location.reload();u.querySelector('.no').onclick=()=>u.remove();document.body.appendChild(u)})}
 // stato offline
 let chip=null;const net=()=>{if(!navigator.onLine){if(!chip){chip=document.createElement('div');chip.className='vs-off';chip.innerHTML=`${ic('cpu')}<span>Sei offline: mappe, lezioni e matematica funzionano. L’AI e Wikipedia no.</span>`;document.body.appendChild(chip)}}else if(chip){chip.remove();chip=null;toast('Di nuovo online')}};
 addEventListener('online',net);addEventListener('offline',net);net();
 setInterval(()=>{const hide=standalone()||!secure;document.querySelectorAll('[data-a="install"]').forEach(b=>b.classList.toggle('sh-hidden',hide))},700);
})();
/* ---- Controllo file: se la grafica nuova non è stata caricata lo dice, invece di mostrare l'app "vecchia" senza spiegazioni ---- */
addEventListener('load',()=>setTimeout(()=>{try{
  const css=getComputedStyle(document.documentElement).getPropertyValue('--vs-bg').trim();
  const core=window.VSCore&&window.VSCore.version;
  const why=!css?'Manca la grafica nuova (vs/vortex-base.css): accanto a index.html serve tutta la cartella «vs» e la cartella «icons».':(core&&core!==VS_VERSION?'Alcuni file sono di una versione vecchia (app '+VS_VERSION+', moduli '+core+'): la copia salvata nel browser non è aggiornata.':'');
  if(!why||document.getElementById('vs-fileban'))return;
  const b=document.createElement('div');b.id='vs-fileban';b.setAttribute('role','alert');
  b.style.cssText='position:fixed;z-index:99999;left:8px;right:8px;top:8px;background:#fff7d6;color:#3b2f00;border:2px solid #d99a00;border-radius:12px;padding:12px;font:15px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)';
  b.innerHTML='<b>La grafica non è aggiornata.</b> '+why+' <button type="button" id="vs-fileban-go" style="margin-top:8px;padding:10px 14px;border-radius:10px;border:0;background:#3b2f00;color:#fff;font:inherit;font-weight:700">Ricarica pulita</button> <button type="button" id="vs-fileban-no" style="margin-top:8px;padding:10px 14px;border-radius:10px;border:1px solid #3b2f00;background:transparent;color:#3b2f00;font:inherit">Chiudi</button>';
  document.body.appendChild(b);
  if(!css){const u=new URL('vs/vortex-base.css',location.href).href;const sp=document.createElement('div');sp.id='vs-fileban-why';sp.style.cssText='margin-top:6px;font-size:13px;word-break:break-all';sp.textContent='Controllo '+u+' …';b.insertBefore(sp,b.querySelector('button'));
   fetch(u,{cache:'no-store'}).then(r=>{sp.textContent=r.ok?'Il file '+u+' esiste sul server (risposta '+r.status+') ma non viene applicato: prova «Ricarica pulita».':'Il server risponde '+r.status+' per '+u+': il file non è stato caricato. Carica la cartella «vs».'}).catch(()=>{sp.textContent='Impossibile scaricare '+u+' (sei offline o il file manca).'})}
  document.getElementById('vs-fileban-no').onclick=()=>b.remove();
  document.getElementById('vs-fileban-go').onclick=async()=>{try{const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()));const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}location.reload()};
}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}},1500));
/* ---- Versione accanto al logo ---- */
(function(){const lg=document.querySelector('.brand-logo');const br=document.querySelector('header.topbar .brand');if(!br)return;
 const v=document.createElement('button');v.type='button';v.className='vs-ver';v.id='vs-ver';v.textContent='v'+VS_VERSION;v.title='Versione dell’app: tocca per cercare aggiornamenti';
 (lg&&lg.parentNode?lg.parentNode:br).insertBefore(v,lg?lg.nextSibling:null);
 v.addEventListener('click',async()=>{let m='Vortex Study v'+VS_VERSION;try{const r=await navigator.serviceWorker.getRegistration();if(r){await r.update();m+=' · controllo aggiornamenti fatto'}else m+=' · versione da file (non installata)'}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}try{(window.VSApp && typeof VSApp.toast === 'function')&&VSApp.toast(m)}catch(_e){window.VSLog&&VSLog.warn('legacy-shell',_e)}});
 const h=document.querySelector('#sh-help .sh-note');if(h)h.insertAdjacentHTML('afterend','<p class="sh-note" style="margin-top:6px">Vortex Study · versione '+VS_VERSION+'</p>')})();
window.AlgorShell={version:VS_VERSION,help:()=>openOv(hp),actions:ALL};
})();
