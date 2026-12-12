/* Vortex Study v25 — modulo: Immagini nelle lezioni con filtro per minori */
/* Immagini nelle lezioni (v2): Wikipedia it, cache, "cambia immagine", zoom, flashcard, stampa. */
(()=>{
const KEY='am_img_v10',BADKEY='am_img_bad',ON='am_img_on',GEN=/^(il testo|introduzione|approfondimento|conclusion|riassunto|in breve|capitolo|premessa)/i;
const on=()=>{try{return localStorage.getItem(ON)!=='0'}catch{return true}};
let cache={};try{cache=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
const miss=new Map(),inflight=new Map(),whyMap=new Map();let lastWhy='';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 42.9l — PERCHÉ NON COMPARIVA PIÙ NESSUNA FOTO: Wikimedia (da febbraio 2026) risponde 429 alle miniature con una larghezza NON standard. Le ricerche andavano a buon fine, ma l'indirizzo
   della foto chiedeva 640px (non ammesso) e l'immagine non si caricava mai → tutte scartate → «nessuna foto». Larghezze ammesse: 20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840.
   fixW() porta ogni miniatura a una larghezza ammessa (640 → 960); ladder() dà la scaletta di riserva (960, 500, 250, originale) se una larghezza non è disponibile (foto più piccola dell'originale). */
const STEPS=[20,40,60,120,250,330,500,960,1280,1920,3840];
const THUMB=/^(https:\/\/upload\.wikimedia\.org\/.+\/thumb\/.+\/)(\d+)px-([^\/?#]+)$/;
const thumbW=(src,w)=>{const m=String(src||'').match(THUMB);return m?m[1]+w+'px-'+m[3]:String(src||'')};
const fixW=src=>{const m=String(src||'').match(THUMB);if(!m)return String(src||'');const w=+m[2];if(STEPS.includes(w))return String(src);return thumbW(src,STEPS.find(x=>x>=w)||3840)};
const origOf=src=>{const m=String(src||'').match(/^(https:\/\/upload\.wikimedia\.org\/[^\/]+\/[^\/]+)\/thumb\/([0-9a-f]\/[0-9a-f]{2}\/[^\/]+)\/[^\/?#]+$/);return m?m[1]+'/'+m[2]:''};
const ladder=src=>{const a=[fixW(src),thumbW(fixW(src),960),thumbW(fixW(src),500),thumbW(fixW(src),250),origOf(src)].filter(Boolean);return a.filter((x,i)=>a.indexOf(x)===i)};
const saveCache=()=>{const k=Object.keys(cache);if(k.length>120)k.slice(0,40).forEach(x=>delete cache[x]);try{localStorage.setItem(KEY,JSON.stringify(cache))}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}};
/* 41.19 — le pagine di storia hanno quasi sempre una MAPPA come immagine principale: tra una mappa e una foto/dipinto/disegno si sceglie quello che non è una mappa.
   La mappa resta come ripiego (meglio una mappa di niente). */
const MAPRX=/(^|[^a-z])(map|maps|mappa|mappe|carta|cartina|cartine|atlas|atlante|cartograf\w*|locator|regions?|alliances?|routes?|campaigns?|extent|expansion|borders?|distribution)([^a-z]|$)/i;
const isMap=x=>!!x&&(MAPRX.test(String(x.file||''))||/\b(mappa|cartina|carta geografica|cartografia)\b/i.test(String(x.desc||'')));
/* 1.0.2 — MAPPE NELLE LEZIONI. Una mappa è «pertinente» se nasce dall'articolo del soggetto (pg) oppure se nel titolo/descrizione/nome del file compare almeno una parola del soggetto
   (senza «mappa/map/carta»; si confronta la radice, così «romano» trova «Roman»). Mai una mappa generica d'Italia per un capitolo su un'altra cosa. */
const mapPert=(x,q)=>{if(!x)return false;if(x.pg)return true;const tk=String(q||'').toLowerCase().replace(/[^a-zà-ÿ0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>3&&!/^(mappa|mappe|map|maps|carta|cartina|cartine)$/.test(w));
  if(!tk.length)return false;const lab=(String(x.title||'')+' '+String(x.desc||'')+' '+String(x.file||'')).toLowerCase().replace(/[_.\-]/g,' ');return tk.some(w=>lab.includes(w.slice(0,Math.max(4,w.length-2))))};
const clean=t=>String(t||'').replace(/^[\d.)\s]+/,'').replace(/[«»"“”?!:;]/g,' ').replace(/\s+/g,' ').trim();
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const stem=w=>w.length>5?w.slice(0,5):w;
/* --- Filtro per minori: un'immagine viene scartata se titolo, descrizione, categorie Wikipedia o nome del file indicano
   nudità, sesso, violenza, morte, droghe. In Modalità Bambini il filtro è "rigido" (aggiunge stragi, guerre sanguinose, armi, orrore). ---
   Le regole stanno tutte qui: per renderlo più o meno severo basta modificare queste liste. */
const SAFE=(()=>{
  const EXPL='nud[oaie]\\b|nudit|erotic|pornogra|sessual|\\bsesso\\b|prostitu|genital|\\bpene\\b|vagina|\\bseno\\b|\\bseni\\b|topless|lingerie|masturb|feticis|bdsm|stupr|pedofil|molest|cadaver|\\bsalma\\b|decapitat|impiccag|tortur|mutilaz|\\bgore\\b|autolesion|suicid|overdose|cocaina|eroina|marijuana|cannabis|anfetamin|\\bdroga\\b|droghe|stupefacent|\\bgay pride\\b|sadomas|\\bnaked\\b|\\bsex\\b|sexual|\\bsexy\\b|\\bporn|genitalia|\\bbreasts?\\b|buttock|corpse|dead bod|\\btorture|cocaine|heroin|\\bsuicide\\b';
  const STRICT='strage|stragi|massacr|genocid|olocaust|shoah|sterminio|lager|campo di concentramento|attentat|terrorism|omicid|assassini|esecuzion|uccision|\\bmorte\\b|\\bmorti\\b|\\bvittime\\b|violenza|sanguinos|cruent|mostruos|horror|\\barmi da fuoco\\b|pistola|fucile|\\bbomba\\b|bombardament|kamikaze|schiavit|crocifission|martirio|incidente|disastro|catastrofe|epidemia|peste\\b';
  const CAT_STRICT='massacr|genocid|olocaust|crimini di guerra|attentat|terrorism|omicid|tortur|esecuzion|violenza|armi da fuoco|stragi|war crimes|holocaust|terroris|murder|executions?\\b|violence|firearm|weapons?\\b|concentration camp|battle casualties|victims';
  /* 41.26 — livello «kid» (Modalità Bambini): più largo del vecchio «rigido». Esclude SOLO: tutto ciò che già blocca EXPL (nudo, sesso, droghe, cadaveri, decapitazioni, torture, gore),
     scene di palese violenza (stragi, esecuzioni, sterminio, crocifissioni…) e fotografie di organi veri (autopsie, dissezioni, interventi chirurgici, preparati anatomici).
     Passano armi, armature, battaglie, guerre, dipinti storici, malattie e «morte» in senso generale. */
  const KID_TXT='strage|stragi|massacr|genocid|sterminio|esecuzion|uccision|crocifission|martirio|cruent|sanguinos|campo di concentramento|olocaust|shoah|lager|autopsi|dissezion|dissect|visceri|interiora|specimen|esemplar[ei] anatomic|patolog|chirurg|surgery|surgical|organi interni|internal organs|trapiant|transplant';
  const KID_CAT='massacr|genocid|olocaust|holocaust|crimini di guerra|war crimes|tortur|esecuzion|executions?\\b|concentration camp|battle casualties|corpses|autops|dissect|surgery|surgical|specimens|pathology|patolog|internal organs|human organs|organs? \\(anatomy\\)';
  const FILE='(^|[^a-z])(nude|nudity|naked|nsfw|porn|sex|sexy|erotic|topless|lingerie|corpse|cadaver|gore|decapitat|hanging|hanged|torture|bloody|dead_?bod|execution|massacre|lynch|snuff)([^a-z]|$)';
  const mk=(r,f='i')=>new RegExp(r,f);
  const rx={expl:mk(EXPL),strict:mk(STRICT),catStrict:mk(CAT_STRICT),file:mk(FILE),kid:mk(KID_TXT),catKid:mk(KID_CAT)};
  const n=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const fname=u=>{try{return decodeURIComponent(String(u).split('/').pop()||'').toLowerCase().replace(/[%\d]/g,'_')}catch{return String(u).toLowerCase()}};
  /* 41.45 — i livelli «rigido» e «bambini» e l'interruttore nelle Impostazioni sono stati tolti su richiesta: resta UN solo controllo fisso, il blocco di nudo, sesso, droghe, cadaveri e torture (vedi EXPL). */
  const level=()=>'std';
  // c = {title, desc, cats:[...], src}. Restituisce il motivo del blocco oppure null.
  function check(c,lv){lv=lv||level();if(lv==='off')return null;
    const text=n((c.title||'')+' | '+(c.desc||'')),cats=(c.cats||[]).map(n),fn=fname(c.src);
    if(rx.expl.test(text))return'titolo/descrizione';
    if(cats.some(k=>rx.expl.test(k)))return'categoria';
    if(rx.file.test(fn))return'nome del file';
    if(lv==='kid'){if(rx.kid.test(text))return'titolo/descrizione (palese violenza o organi veri)';if(cats.some(k=>rx.catKid.test(k)))return'categoria (palese violenza o organi veri)'}
    if(lv==='strict'){if(rx.strict.test(text))return'titolo/descrizione (rigido)';if(cats.some(k=>rx.catStrict.test(k)))return'categoria (rigido)'}
    return null}
  const textOk=(t,lv)=>!check({title:t,cats:[],src:''},lv);
  return{check,textOk,level,rules:{explicit:EXPL,strictExtra:STRICT,categoriesStrict:CAT_STRICT,fileName:FILE}}})();
const BADDESC=/disambiguazione|elenco|lista di|cronologia|categoria|voce di servizio/i,BADTITLE=/^(elenco|lista|cronologia|categoria|wikipedia|portale)\b/i;
const okImg=p=>p.thumbnail&&p.thumbnail.source&&!SAFE.check({title:p.title,desc:p.description,cats:(p.categories||[]).map(c=>c.title),src:p.thumbnail.source})&&!/\.(svg|gif|tiff?)(\.png)?(\/|$|\?)/i.test(p.thumbnail.source)&&(p.thumbnail.width||999)>=120&&!BADDESC.test(p.description||'')&&!BADTITLE.test(p.title||'');
const rank=(q,p)=>{const qt=norm(q).split(' ').filter(w=>w.length>2),tt=norm(p.title).split(' ');if(!qt.length)return 0;return qt.filter(w=>tt.some(x=>stem(x)===stem(w))).length/qt.length};
/* --- 41.4 Contesto: un'immagine si mostra solo se la pagina di Wikipedia parla DELLO STESSO argomento della lezione (o della carta).
   Si confronta descrizione + primo estratto della pagina con le parole del contesto (titolo, capitolo, termini, testo). Se non torna, niente immagine. */
const OFF=/gruppo musicale|\bband\b|album|singolo|canzone|\bbrano\b|\bfilm\b|serie televisiva|programma televisivo|videogioc|calciator|cantante|\battore\b|\battrice\b|cestista|pallavolist|tennista|politico|comune (?:italiano|francese|spagnolo|svizzero)|frazione|cognome|nome proprio|romanzo|fumett|\bmanga\b|\banime\b|personaggio|azienda|marchio|rivista|quotidiano|etichetta discografica|stazione (?:ferroviaria|della metropolitana)|squadra di|disambigua/i;
const ctxToks=t=>norm(t).split(' ').filter(w=>w.length>3&&!STOPN.has(w));
function mkCtx(){ // parts: [[testo,peso],...]; il primo testo è l'argomento
  const w=new Map(),all=[];
  [...arguments].forEach(([t,wt])=>{t=String(t||'');if(!t)return;all.push(t);const seen=new Set();ctxToks(t).forEach(x=>{const k=stem(x);if(seen.has(k))return;seen.add(k);w.set(k,Math.max(w.get(k)||0,wt))})});
  return{w,text:all.join(' ').toLowerCase(),key:norm(String(arguments[0]&&arguments[0][0]||'')).slice(0,40)+'#'+all.join(' ').length%997}}
/* 41.41 — PERCHÉ NON COMPARIVA NESSUNA FOTO nelle lezioni di geografia e storia: il filtro «fuori tema» scartava ogni pagina il cui riassunto dice «comune italiano», «frazione», «politico»,
   «personaggio»… cioè Genova, Portofino, Sanremo, Cavour, Garibaldi. Restavano solo le pagine di regione/mappa. Per le pagine scelte dall'AI e per le lezioni di geografia, storia, arte e italiano
   il filtro scarta solo lo spettacolo e la musica (film, album, cantanti, videogiochi…). */
const OFF_HARD=/gruppo musicale|\bband\b|album|singolo|canzone|\bbrano\b|\bfilm\b|serie televisiva|programma televisivo|videogioc|calciator|cantante|\battore\b|\battrice\b|cestista|pallavolist|tennista|romanzo|fumett|\bmanga\b|\banime\b|etichetta discografica|disambigua/i;
function relevance(p,q,ctx){
  if(!ctx||!ctx.w.size)return 99;
  /* 41.42 / 41.49 — per geografia, storia, arte, italiano: filtri leggeri (OFF_HARD).
     Per le altre materie: filtri più stretti (OFF). Nessun confronto pesante di parole:
     basta che la pagina esista, abbia una foto e non sia spettacolo/musica fuori tema.
     Il ranking vero lo fanno le query e isMap. */
  const head=String(p.description||'')+' '+String(p.extract||'').slice(0,180);
  const offRx=(trusted.has(String(q).toLowerCase())||/geograf|storia|\barte\b|italiano|cittadinanza|religione/.test(ctx.text||''))?OFF_HARD:OFF;
  if(offRx.test(head)&&!offRx.test(ctx.text||''))return -1;
  /* 42.9k — «Riviera di Ponente» → «Aeroporto di Albenga-Riviera»: la ricerca di riserva (ctx.soft) trovava una pagina che condivideva UNA parola ma parlava di un'infrastruttura (aeroporto, stazione, stadio, hotel…).
     Se il titolo o l'inizio della pagina la descrive così e la lezione non ne parla, la foto non passa (vale anche per la ricerca di riserva). */
  const FACIL=/\b(aeroporto|airport|aerodromo|stazione|stadio|albergo|hotel|resort|centro commerciale|ospedale|autostrada|casello|ferrovia|svincolo)\b/i;
  if(FACIL.test(String(p.title||''))&&!FACIL.test(ctx.text||'')&&!FACIL.test(q||''))return -1;
  if(ctx.soft)return 1;
  // lieve bonus di rilevanza se le parole del contesto compaiono nella pagina (aiuta a preferire la mappa di Liguria rispetto a una foto generica)
  const qk=new Set(ctxToks(q).map(stem));
  const pw=new Set(ctxToks(String(p.description||'')+' '+String(p.extract||'')+' '+String(p.title||'')).map(stem));
  let sc=1;
  ctx.w.forEach((wt,k)=>{if(pw.has(k)&&!qk.has(k))sc+=wt*0.4});
  if(sc<1.5&&ctxToks(q).length>=2&&rank(q,p)>=0.99&&ctxToks(q).every(w=>ctx.w.has(stem(w))))sc=Math.max(sc,1.5);
  return sc}
const badSet=()=>{try{return new Set(JSON.parse(localStorage.getItem(BADKEY)||'[]'))}catch{return new Set()}};
const markBad=(ctx,t)=>{try{if(window.VSImgDiag)dgPush({t:Date.now(),id:ctx&&ctx.L&&ctx.L.id,lesson:ctx&&ctx.L?String(ctx.L.topic||'').slice(0,40):'',slot:ctx&&ctx.slot?String(ctx.slot).replace(/_.*/,''):'',bad:String(t||'').slice(0,50)})}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)};try{const b=[...badSet(),(ctx?ctx.key:'')+'|'+t].slice(-200);localStorage.setItem(BADKEY,JSON.stringify(b))}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}};
/* 41.48 — PERCHÉ LE FOTO COMPARIVANO SOLO UNA VOLTA E POI «CARICA E NIENTE»: ogni foto lanciava decine di richieste a Wikipedia/Commons TUTTE INSIEME (3 ricerche in parallelo x ~10 richieste ciascuna).
   Wikimedia risponde 429 («troppe richieste») e ogni richiesta fallita veniva trattata come «nessuna immagine»: il risultato vuoto restava in memoria (10 minuti per la ricerca, fino alla chiusura dell'app
   per la galleria dell'articolo) e «Riprova» non lo cancellava. Ora: al massimo 4 richieste alla volta, un secondo tentativo su 429/errore di rete, e un errore di rete NON viene più memorizzato come «non c'è la foto». */
let _act=0,netFails=0;const _q=[];
/* 42.9u — Wikipedia SEMPRE tramite il Worker (obbligatorio): niente più richiesta diretta a it/en.wikipedia.org (limite per IP di Wikimedia: 429 senza CORS).
   La via diretta resta solo se il Worker non è configurato oppure è una versione vecchia senza la rotta /v1/wiki (risposta 404). Commons e upload.wikimedia.org restano diretti. */
let noWikiRoute=0;
const wkW=u=>{const m=/^https:\/\/((?:it|en)\.wikipedia\.org)\/(w\/api\.php\?|api\/rest_v1\/page\/summary\/)(.*)$/.exec(u);const w=pixWorker();if(!m||!w)return null;return m[2][0]==='w'?w.u+'/v1/wiki?host='+m[1]+'&kind=api&'+m[3]:w.u+'/v1/wiki?host='+m[1]+'&kind=rest&title='+m[3]};
/* 42.9ah — il Worker è la via PREFERITA, non l'unica: se risponde male per QUALSIASI motivo (404 rotta assente, 403/CORS per origine diversa da ALLOWED_ORIGIN, 429, 5xx, rete)
   si ripiega sulla richiesta diretta a Wikipedia (l'API accetta origin=*). Prima il ripiego c'era solo per il 404: con un'origine non combaciante tutte le ricerche fallivano → «nessuna foto».
   Dopo 3 fallimenti di fila il Worker non si riprova per il resto della sessione (si evita di raddoppiare ogni richiesta). */
let wkFails=0;
async function wfetch(url,opts){const u=!noWikiRoute&&wkW(url);if(!u)return fetch(url,opts);
  try{const r=await fetch(u,opts);
    if(r.ok){wkFails=0;return r}
    if(r.status===404)noWikiRoute=1;                       // Worker non aggiornato
    else if(++wkFails>=3)noWikiRoute=1;
    window.__vsWkWhy='Worker HTTP '+r.status}
  catch(e){if(opts&&opts.signal&&opts.signal.aborted)throw e;   // timeout deciso da chi chiama: non raddoppiare
    if(++wkFails>=3)noWikiRoute=1;window.__vsWkWhy='Worker non raggiungibile ('+(e&&e.message||e)+')'}
  return fetch(url,opts)}
const slot=()=>new Promise(res=>{const go=()=>{_act++;res()};_act<4?go():_q.push(go)});
const slotFree=()=>{_act--;const n=_q.shift();n&&n()};
async function gf(url,ms){await slot();try{
  for(let a=0;a<2;a++){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),ms||8000);
    try{const r=await wfetch(url,{signal:ac.signal});
      if(r.status===429||r.status>=500){if(a===0){await new Promise(z=>setTimeout(z,900));continue}netFails++;return null}
      if(!r.ok){netFails++;return null}
      return r}
    catch{if(a===1){netFails++;return null}}
    finally{clearTimeout(to)}}
  return null}finally{slotFree()}}
async function api(qs){const r=await gf('https://it.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=pageimages|description|categories|extracts&exintro=1&explaintext=1&exsentences=2&exlimit=max&cllimit=max&clshow=!hidden&piprop=thumbnail|name&pithumbsize=960&'+qs,7000);if(!r)throw 0;try{return((await r.json()).query||{}).pages||[]}catch{throw 0}}
const cc=new Map();
/* 41.34 — Ripiego Wikimedia Commons: molte pagine di Wikipedia non hanno un'immagine in testa, ma su Commons ci sono migliaia di foto pertinenti.
   Si cerca tra i FILE (ricerca testuale su nome, descrizione e categorie), si tengono solo le foto il cui testo contiene i termini cercati e si passano per lo stesso filtro di sicurezza. */
/* 1.0.2: nel posto della mappa il filtro «scarta mappe/schemi/svg…» non vale per «map»/«mappa» (prima nessuna mappa arrivava da Commons né dalle immagini dell'articolo) */
const JUNK=/(^|[^a-z])(logo|icon|icona|stub|signature|firma|cover|copertina|poster|banner|screenshot|flag|bandiera|coat of arms|stemma|diagram|schema|chart|grafico|scan|pagina|page|manuscript|map|mappa|svg|pdf)([^a-z]|$)/i;
const JUNKM=new RegExp(JUNK.source.replace('|map|mappa',''),'i');
async function commonsSearch(q,lv,ctx,trust){
  const JK=(ctx&&ctx.map)?JUNKM:JUNK;
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),8000);
  try{
    const url='https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrnamespace=6&gsrlimit=25&gsrsearch='+encodeURIComponent(q+' filetype:bitmap')+'&prop=imageinfo|categories&iiprop=url|size|extmetadata&iiurlwidth=960&iiextmetadatafilter=ImageDescription|ObjectName|Categories&cllimit=max&clshow=!hidden';
    const r=await gf(url,8000);if(!r)return[];
    const pages=((await r.json()).query||{}).pages||[];
    const qt=ctxToks(q).map(stem);if(!qt.length)return[];
    const out=[];
    pages.slice().sort((a,b)=>(a.index||0)-(b.index||0)).forEach(p=>{
      const ii=p.imageinfo&&p.imageinfo[0];if(!ii||!ii.thumburl||!/^https:\/\/upload\.wikimedia\.org\//.test(ii.thumburl))return;
      if((ii.width||0)<500||(ii.height||0)<300)return;
      const md=ii.extmetadata||{},file=fkey(String(p.title||'').replace(/^[^:]+:/,'')),base=file.replace(/\.[a-z0-9]+$/i,'').replace(/_/g,' ');
      const desc=strip((md.ImageDescription||{}).value).replace(/\s+/g,' ').trim(),cats=(p.categories||[]).map(c=>String(c.title).replace(/^[^:]+:/,'')).concat(String((md.Categories||{}).value||'').split('|'));
      if(JK.test(base)||JK.test(desc.slice(0,80)))return;
      const why=SAFE.check({title:(md.ObjectName||{}).value||base,desc,cats,src:file},lv);cc.set(lv+'|'+file,{ok:!why,why});if(why)return;
      const hay=new Set(ctxToks(base+' '+desc.slice(0,200)+' '+cats.join(' ')).map(stem));
      const hit=qt.filter(w=>hay.has(w)).length/qt.length;if(hit<(trust?0.2:(qt.length>1?0.34:0.5)))return;
         // senza titolo scelto dall'AI, anche il testo della lezione deve comparire nel file/descrizione/categorie
      out.push({src:ii.thumburl,title:base.slice(0,80),file,desc:desc.slice(0,90),rel:2+hit,commons:true});
    });
    return out.slice(0,5);
  }catch{return[]}finally{clearTimeout(to)}}

/* 41.43 — PIÙ FONTI. Prima: solo la foto di testa della pagina di Wikipedia + una ricerca su Commons per nome di file. Una pagina come «Porto di Genova» ha decine di foto nell'articolo,
   ma ne veniva guardata una sola (spesso una mappa o niente). Ora, quando le foto buone sono meno di 3:
     1) TUTTE le immagini dell'articolo su Wikipedia italiana e, tramite il collegamento alle lingue, su quella inglese (di solito molto più ricca);
     2) la ricerca su Wikimedia Commons (già c'era);
     3) se ne servono ancora: Openverse (foto e opere d'arte con licenza libera da Flickr, musei, ecc.), che si può spegnere nelle Impostazioni.
   Tutto passa dal filtro di sicurezza. Wikipedia e Commons sono curati; Openverse no (vedi sotto): in Modalità Bambini resta spento finché non lo si accende. */
const OKSRC=/^https:\/\/(upload\.wikimedia\.org|api\.openverse\.org|pixabay\.com|cdn\.pixabay\.com)\//;
const srcLabel=v=>v&&v.label?v.label:(v&&v.commons?'Wikimedia Commons':'Wikipedia');
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch{return d}};
const ovOn=()=>document.body.classList.contains('kids-on')?lsGet('am_img_extra_kids','1')!=='0':lsGet('am_img_extra','1')!=='0';
const UIJUNK=/(^|[^a-z])(commons-logo|wikisource|wikiquote|wikipedia-logo|wikimedia-logo|question[_ ]book|ambox|padlock|increase|decrease|symbol|disambig|nuvola|crystal|folder|cscr|ooui|portal|searchtool|loupe|rating|speaker|sound|commons-emblem|sister|gonfalone|blank|placeholder|no[_ ]image|image[_ ]needed|replace[_ ]this)([^a-z]|$)/i;
async function wmApi(host,qs,ms){const r=await gf('https://'+host+'/w/api.php?action=query&format=json&formatversion=2&origin=*&'+qs,ms||8000);if(!r)return[];try{return((await r.json()).query||{}).pages||[]}catch{return[]}}
const pgMemo=new Map(),ovMemo=new Map();
/* 1) Le immagini dell'articolo (it + en) -> informazioni su Commons -> filtro di sicurezza */
function pageGallery(q,lv,trust,fm){const k=lv+'|'+q.toLowerCase()+'|'+(trust?1:0)+(fm?'|m':'');if(!pgMemo.has(k)){const f0=netFails;pgMemo.set(k,pageGallery_(q,lv,trust,fm).catch(()=>[]).then(v=>{if(!v.length&&netFails>f0)pgMemo.delete(k);return v}))}return pgMemo.get(k)}
async function pageGallery_(q,lv,trust,fm){
  const JK=fm?JUNKM:JUNK;
  const qe=encodeURIComponent(q),props='&prop=images|langlinks|description&imlimit=max&lllang=en&lllimit=max';
  const [ex,se]=await Promise.all([wmApi('it.wikipedia.org','redirects=1&titles='+qe+props),wmApi('it.wikipedia.org','generator=search&gsrnamespace=0&gsrlimit=3&gsrsearch='+qe+props)]);
  const pages=[...ex.filter(p=>p&&!p.missing),...se.filter(p=>p&&rank(q,p)>=(trust?0.2:0.34)).sort((a,b)=>(a.index||0)-(b.index||0))]
    .filter(p=>!BADDESC.test(p.description||'')&&!BADTITLE.test(p.title||'')&&(trust||!OFF_HARD.test(p.description||'')))
    .filter((p,i,a)=>a.findIndex(x=>x.title===p.title)===i).slice(0,3);
  const en=[...new Set(pages.map(p=>((p.langlinks||[]).find(l=>l.lang==='en')||{}).title).filter(Boolean))].slice(0,2);
  const enPages=en.length?await wmApi('en.wikipedia.org','redirects=1&titles='+en.map(encodeURIComponent).join('%7C')+'&prop=images&imlimit=max'):[];
  const names=[];const seen=new Set();
  const take=(list)=>(list||[]).forEach(im=>{const t=String(im.title||'').replace(/^[^:]+:/,'');if(!/\.(jpe?g|png|webp)$/i.test(t))return;const base=t.replace(/\.[a-z0-9]+$/i,'').replace(/_/g,' ');
    if(JK.test(base)||UIJUNK.test(base)||seen.has(fkey(t)))return;seen.add(fkey(t));names.push(t)});
  pages.forEach(p=>take((p.images||[]).slice(0,14)));enPages.forEach(p=>take((p.images||[]).slice(0,14)));
  const IIP='prop=imageinfo|categories&iiprop=url|size|extmetadata&iiurlwidth=960&iiextmetadatafilter=ImageDescription|ObjectName|Categories&cllimit=max&clshow=!hidden';
  const order=new Map(names.map((n,i)=>[fkey(n),i]));
  const toCands=(info,base0)=>{const out=[];info.forEach(p=>{const ii=p.imageinfo&&p.imageinfo[0];if(!ii||!ii.thumburl||!/^https:\/\/upload\.wikimedia\.org\//.test(ii.thumburl))return;
    const w=ii.width||0,h=ii.height||0;if(w<400||h<250||w/h>3||h/w>2.2)return;
    const md=ii.extmetadata||{},file=fkey(String(p.title||'').replace(/^[^:]+:/,'')),base=file.replace(/\.[a-z0-9]+$/i,'').replace(/_/g,' ');
    if(!/\.(jpe?g|png|webp)$/i.test(file)||JK.test(base)||UIJUNK.test(base))return;
    const desc=strip((md.ImageDescription||{}).value).replace(/\s+/g,' ').trim(),cats=(p.categories||[]).map(c=>String(c.title).replace(/^[^:]+:/,'')).concat(String((md.Categories||{}).value||'').split('|'));
    if(JK.test(desc.slice(0,80)))return;
    const why=SAFE.check({title:(md.ObjectName||{}).value||base,desc,cats,src:file},lv);cc.set(lv+'|'+file,{ok:!why,why});if(why)return;
    out.push({src:ii.thumburl,title:base.slice(0,80),file,desc:desc.slice(0,90),rel:2,commons:true,pg:1,o:order.has(file)?order.get(file):base0})});return out};
  /* 41.46 — anche la CATEGORIA di Commons con lo stesso nome (es. «Category:Port of Genoa»): di solito contiene decine di foto vere del luogo, dell'animale, del monumento. */
  const catNames=[...new Set([...en,...pages.map(p=>p.title),...(pages.length?[]:[q])])].slice(0,3);
  const [info,...cats]=await Promise.all([names.length?wmApi('commons.wikimedia.org',IIP+'&titles='+names.slice(0,40).map(n=>encodeURIComponent('File:'+n)).join('%7C'),10000):Promise.resolve([]),
    ...catNames.map(t=>wmApi('commons.wikimedia.org','generator=categorymembers&gcmnamespace=6&gcmtype=file&gcmlimit=30&gcmtitle='+encodeURIComponent('Category:'+t)+'&'+IIP,10000))]);
  const out=toCands(info,0);cats.forEach((c,i)=>toCands(c,50+i).forEach(x=>{if(!out.some(o=>o.src===x.src))out.push(x)}));
  return out.sort((a,b)=>a.o-b.o).slice(0,10)}
/* 3) Openverse. Limiti da conoscere: senza chiave le richieste sono poche (alcune decine al giorno) e a ogni 429 si smette per un'ora; i file arrivano da Flickr e musei,
   dove nessuno controlla le categorie come su Wikipedia: restano il titolo, le etichette e il segnale «mature» di Openverse, che NON guarda l'immagine. */
function openverse(q,lv,trust){const k=lv+'|'+q.toLowerCase();if(!ovMemo.has(k))ovMemo.set(k,openverse_(q,lv,trust).catch(()=>[]));return ovMemo.get(k)}
async function openverse_(q,lv,trust){
  if(!ovOn())return[];
  if(Date.now()<+lsGet('am_ov_cool','0'))return[];
  const qt=ctxToks(q).map(stem);if(!qt.length)return[];
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),8000);
  try{
    const r=await fetch('https://api.openverse.org/v1/images/?q='+encodeURIComponent(q)+'&page_size=20&mature=false&category=photograph,digitized_artwork',{signal:ac.signal});
    if(r.status===429||r.status===401||r.status===403){try{localStorage.setItem('am_ov_cool',String(Date.now()+3600000))}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}return[]}
    if(!r.ok)return[];
    const res=(await r.json()).results||[],out=[];
    res.forEach(x=>{if(!x||x.mature||!x.thumbnail||!OKSRC.test(x.thumbnail)||(x.width||999)<400||(x.height||999)<250)return;
      const tags=(x.tags||[]).map(t=>t&&t.name).filter(Boolean),title=String(x.title||'').trim();
      if(JUNK.test(title)||UIJUNK.test(title))return;
      const why=SAFE.check({title,desc:tags.join(' '),cats:[],src:x.url||''},lv);if(why)return;
      const hay=new Set(ctxToks(title+' '+tags.join(' ')).map(stem));
      const hit=qt.filter(w=>hay.has(w)).length/qt.length;if(hit<(qt.length>1?0.67:0.5))return;
      const file='ov_'+String(x.id||title).replace(/[^a-z0-9]/gi,'').slice(0,40);cc.set(lv+'|'+file,{ok:true});
      out.push({src:x.thumbnail,title:(title||q).slice(0,80),file,desc:'',rel:1.5+hit,label:'Openverse'+(x.source?' · '+x.source:'')+(x.license?' · CC '+String(x.license).toUpperCase():''),commons:false,ov:true,h:hit})});
    return out.sort((a,b)=>b.h-a.h).slice(0,5);
  }catch{return[]}finally{clearTimeout(to)}}

/* 41.46 — Pixabay (chiave GRATUITA e facoltativa, pixabay.com/api/docs): foto vere cercate per parola chiave IN ITALIANO, con «safesearch». Di tutte le fonti è la più regolare per i soggetti generici
   (terrazzamenti, serre di fiori, porto, costa…) che su Wikipedia non hanno una pagina propria. */
const pixKey=()=>String(lsGet('am_pixabay_key','')).trim();
/* 41.70 — se non c'è una chiave Pixabay nel telefono si usa quella del Worker personale (GET /v1/photos?q=…, stesso indirizzo e token dell'AI protetta). */
const pixWorker=()=>{try{const c=window.AlgorAI&&window.AlgorAI.config;const u=String((c&&c.proxyUrl)||(window.VS_SYNC_DEFAULT&&window.VS_SYNC_DEFAULT.url)||'').trim().replace(/\/+$/,'');return /^https:\/\//.test(u)?{u}:null}catch{return null}};   // senza token: il Worker non lo chiede per le foto
function pixabay(q,lv){const k=lv+'|'+q.toLowerCase()+'|'+pixKey()+(pixKey()?'':(pixWorker()?'w':''));if(!ovMemo.has(k))ovMemo.set(k,pixabay_(q,lv).catch(()=>[]));return ovMemo.get(k)}
async function pixabay_(q,lv){
  const key=pixKey(),W=key?null:pixWorker();if(!key&&!W)return[];const qt=ctxToks(q).map(stem);if(!qt.length)return[];
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),8000);
  try{
    const r=W?await fetch(W.u+'/v1/photos?q='+encodeURIComponent(q.slice(0,90)),{signal:ac.signal}):await fetch('https://pixabay.com/api/?key='+encodeURIComponent(key)+'&q='+encodeURIComponent(q.slice(0,90))+'&lang=it&image_type=photo&safesearch=true&per_page=15&orientation=horizontal',{signal:ac.signal});
    if(!r.ok)return[];const out=[];
    ((await r.json()).hits||[]).forEach(x=>{const src=x.webformatURL;if(!src||!OKSRC.test(src)||(x.webformatWidth||999)<300)return;
      const tags=String(x.tags||'').split(',').map(t=>t.trim()).filter(Boolean),why=SAFE.check({title:tags.join(' '),desc:'',cats:[],src:x.pageURL||''},lv);if(why)return;
      const hay=new Set(ctxToks(tags.join(' ')).map(stem)),hit=qt.filter(w=>hay.has(w)).length/qt.length;if(hit<(qt.length>1?0.5:0.34))return;
      const file='px_'+x.id;cc.set(lv+'|'+file,{ok:true});
      out.push({src,title:(tags.slice(0,3).join(', ')||q).slice(0,80),file,desc:'',rel:1.4+hit,label:'Pixabay'+(x.user?' · '+x.user:''),ov:true,h:hit})});
    return out.sort((a,b)=>b.h-a.h).slice(0,5);
  }catch{return[]}finally{clearTimeout(to)}}
const strip=h=>String(h||'').replace(/<[^>]*>/g,' ').replace(/&[a-z#0-9]+;/gi,' ');
const fkey=f=>String(f||'').replace(/ /g,'_');
async function commonsVerdicts(files,lv){
  if(lv==='off')return;
  const need=[...new Set(files.filter(Boolean).map(fkey))].filter(f=>!cc.has(lv+'|'+f));
  for(let k=0;k<need.length;k+=20){
    const batch=need.slice(k,k+20);
    for(let att=0;att<1;att++){          // 41.18: un secondo tentativo (la rete del telefono a volte perde la prima richiesta)
    const ac=new AbortController(),to=setTimeout(()=>ac.abort(),att?10000:7000);
    try{
      const url='https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=categories|imageinfo&cllimit=max&iiprop=extmetadata&iiextmetadatafilter=ImageDescription|ObjectName|Categories&titles='+batch.map(f=>encodeURIComponent('File:'+f)).join('%7C');
      const r=await gf(url,att?10000:7000);if(!r)throw 0;
      ((await r.json()).query||{}).pages.forEach(p=>{
        const key=fkey(String(p.title||'').replace(/^[^:]+:/,'')),md=(p.imageinfo&&p.imageinfo[0]&&p.imageinfo[0].extmetadata)||{};
        const cats=(p.categories||[]).map(c=>String(c.title).replace(/^[^:]+:/,'')).concat(String((md.Categories||{}).value||'').split('|'));
        const why=SAFE.check({title:(md.ObjectName||{}).value,desc:strip((md.ImageDescription||{}).value),cats,src:key},lv);
        cc.set(lv+'|'+key,{ok:!why,why});
      });
      break;
    }catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}finally{clearTimeout(to)}
    }
  }
}
const fileOk=(f,lv)=>{if(lv==='off')return true;const v=cc.get(lv+'|'+fkey(f));if(v)return v.ok;return lv!=='strict'&&lv!=='kid'};
async function wiki(q,ctx){
  const forceMap=!!(ctx&&ctx.map);   // 1.0.2: è il posto della lezione destinato alla mappa
  const key=SAFE.level()+'|'+q.toLowerCase()+'|'+(ctx?ctx.key:'')+(forceMap?'|map':'');if(cache[key])return cache[key];if(miss.has(key)&&Date.now()-miss.get(key)<600000){lastWhy=whyMap.get(key)||'';return null}
  if(inflight.has(key))return inflight.get(key);
  const p=(async()=>{try{
    let fails=0;const f0=netFails;const A=x=>api(x).catch(()=>{fails++;return[]});
    const [ex,se]=await Promise.all([A('redirects=1&titles='+encodeURIComponent(q)),A('generator=search&gsrnamespace=0&gsrlimit=10&pilimit=10&gsrsearch='+encodeURIComponent(q))]);
    const fail=(why,net)=>{if(netFails>f0){net=true;if(/^nessuna/.test(why))why='Wikipedia non ha risposto bene (riprovo)'}whyMap.set(key,why);lastWhy=why;miss.set(key,Date.now()-(net?570000:0));return null};   // la rete che non risponde si riprova dopo 30 secondi, non dopo 10 minuti
    const thumbs=[...ex,...se].filter(p=>p&&p.thumbnail&&p.thumbnail.source);
    const bad=badSet(),mk=(p,rel)=>({src:p.thumbnail.source,title:p.title,file:p.pageimage,desc:String(p.description||'').slice(0,90),rel});
    const okCtx=p=>!bad.has((ctx?(ctx.badKey||ctx.key):'')+'|'+p.title);
    const trust=trusted.has(q.toLowerCase());   // 41.34: titolo scelto dall'AI per questo capitolo: basta che la pagina esista e non sia fuori tema (musica, film…)
    const exact=ex.filter(p=>!p.missing&&okImg(p)&&okCtx(p)).map(p=>({p,rel:relevance(p,q,ctx)})).filter(x=>x.rel>=0).map(x=>mk(x.p,x.rel));   // 41.40: «le voglio tutte» — resta fuori solo ciò che è palesemente di un altro argomento (rel -1) e ciò che blocca il filtro di sicurezza
    const found=se.filter(okImg).filter(okCtx).map(p=>({p,r:rank(q,p),rel:relevance(p,q,ctx)})).filter(x=>x.r>=(ctx&&ctx.loose?0:(trust?0.2:0.34))&&x.rel>=0).sort((a,b)=>b.rel-a.rel||b.r-a.r||a.p.index-b.p.index).map(x=>mk(x.p,x.rel));
    const seen=new Set(),cand=[...exact,...found].filter(x=>!seen.has(x.src)&&seen.add(x.src)).slice(0,8);
    const lv=SAFE.level();await commonsVerdicts(cand.map(x=>x.file),lv);
    const good=()=>cand.filter(x=>fileOk(x.file,lv)&&(forceMap?(isMap(x)&&mapPert(x,q)):!isMap(x))).length,add=a=>a.forEach(x=>{if(!cand.some(c=>c.src===x.src))cand.push(x)});
    if(good()<(forceMap?1:3)){const [pg,cm,px]=await Promise.all([pageGallery(q,lv,trust,forceMap),commonsSearch(q,lv,ctx,trust),pixabay(q,lv)]);add(pg);add(cm);add(px)}   // 41.43: prima le foto dell'articolo, poi la ricerca su Commons
    if(!forceMap&&good()<2){add(await openverse(q,lv,trust))}
    // 41.49: in geografia (e lezioni di regione/confine) la mappa è l'immagine più utile → preferiscila.
    // In storia/arte resta preferita la foto/dipinto (mappa solo come ripiego).
    const preferMap=/geograf|regione|confini|territorio|cartina|mappa|liguria|piemonte|lombardia|veneto|toscana|sicilia|sardegna|lazio|campania|puglia|calabria|emilia|marche|umbria|abruzzo|basilicata|molise|friuli|trentino|valle d'aosta|provincia|comune di/.test((ctx&&ctx.text)||q||'');
    const mscore=x=>isMap(x)?(mapPert(x,q)?2:0.5):0;
    const list=cand.filter(x=>fileOk(x.file,lv)).sort(forceMap?((a,b)=>mscore(b)-mscore(a)):((a,b)=>preferMap?(isMap(b)-isMap(a)):(isMap(a)-isMap(b)))).slice(0,6);
    if(forceMap)list.forEach(x=>{if(isMap(x)&&mapPert(x,q))x.mp=1});
    if(!cand.length){if(fails===2)return fail('la rete non risponde',true);const uns=thumbs.filter(p=>SAFE.check({title:p.title,desc:p.description,cats:(p.categories||[]).map(c=>c.title),src:p.thumbnail.source}));return fail(!thumbs.length?'nessuna pagina con immagine':uns.length===thumbs.length?'filtro per bambini':'nessuna immagine pertinente')}
    if(!list.length){const noV=cand.filter(x=>!cc.has(lv+'|'+fkey(x.file))).length;return fail(noV===cand.length?'il controllo di sicurezza non ha risposto':'filtro per bambini',noV===cand.length)}
    const v={list,i:0};cache[key]=v;saveCache();return v;
  }catch{miss.set(key,Date.now()-570000);whyMap.set(key,'errore di rete');lastWhy='errore di rete';return null}finally{inflight.delete(key)}})();
  inflight.set(key,p);return p;
}
const looseCtx=()=>({w:new Map(),text:'',key:'loose',loose:true});
/* 41.62 — prima la foto del riassunto Wikipedia (una richiesta, circa un secondo).
   La ricerca lunga (Commons, Openverse, Pixabay) parte solo se in 0,7 s non c'è ancora nulla. */
const restMemo=new Map();
let restOn=0;const restQ=[];
function restGate(fn){return new Promise((res,rej)=>{const run=()=>{restOn++;fn().then(res,rej).finally(()=>{restOn--;const n=restQ.shift();if(n)n()})};if(restOn<4)run();else restQ.push(run)})}
/* 41.69 — PERCHÉ LE FOTO ERANO POCO PERTINENTI: la via «veloce» prendeva la pagina di Wikipedia che si chiama come la parola cercata SENZA guardare la lezione.
   Una parola comune («Forza», «Lavoro», «Corona», «Pianta») portava la pagina sbagliata (fisica, economia, gioielli…) e la foto veniva mostrata.
   Ora la pagina trovata deve parlare dello stesso argomento della lezione: se la parola è una sola e non l'ha scelta l'AI, almeno un altro termine della lezione
   deve comparire nel riassunto della pagina; le pagine di disambiguazione e le foto già scartate dall'utente (✕) non passano. */
function restOk(j,q,ctx){
  const no=m=>{if(ctx){ctx.dg=ctx.dg||{};ctx.dg[m]=(ctx.dg[m]||0)+1}return false};   // 42.3: motivo dello scarto, per la diagnostica
  const head=String(j.description||'')+' '+String(j.extract||'').slice(0,420);
  if(j.type==='disambiguation'||/disambigua|pu\u00f2 riferirsi|may refer to|pu\u00f2 indicare/i.test(head))return no('pagina di disambiguazione');
  if(!ctx||!ctx.w||!ctx.w.size)return true;
  try{if(badSet().has((ctx.badKey||ctx.key)+'|'+(j.title||'')))return no('già segnalata come errata')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
  const page={title:j.title||'',description:j.description||'',extract:j.extract||''};
  const rel=relevance(page,q,ctx);
  if(rel<0)return no('fuori tema (spettacolo/musica)');
  if(trusted.has(String(q).toLowerCase()))return true;
  return true}
async function restThumb(q,ctx){
  const title=String(q||'').trim().replace(/\s+/g,' ');
  if(title.length<3)return null;
  const k=title.toLowerCase()+'|'+(ctx&&ctx.key||'');
  if(restMemo.has(k))return restMemo.get(k);
  const p=(async()=>{
    const one=host=>restGate(async()=>{
      try{
        const ac=new AbortController(),to=setTimeout(()=>ac.abort(),5000);
        const r=await wfetch('https://'+host+'/api/rest_v1/page/summary/'+encodeURIComponent(title.replace(/ /g,'_')),{signal:ac.signal});
        clearTimeout(to);
        if(!r.ok){if(ctx){ctx.dg=ctx.dg||{};ctx.dg['pagina inesistente']=(ctx.dg['pagina inesistente']||0)+1}return null}
        const j=await r.json();
        let src=(j.thumbnail&&j.thumbnail.source)||'';
        const og=j.originalimage||{};
        if(src&&THUMB.test(src)){src=(og.source&&og.width&&og.width<=960&&/^https:\/\/upload\.wikimedia\.org\//.test(og.source))?og.source:thumbW(src,960)}   // 42.9l: larghezza ammessa (960) o originale se è più piccolo
        if(!src)src=og.source||'';
        if(!src||!/^https:\/\/upload\.wikimedia\.org\//.test(src)){if(ctx){ctx.dg=ctx.dg||{};ctx.dg['pagina senza foto']=(ctx.dg['pagina senza foto']||0)+1}return null}
        const label=(j.title||title)+' '+(j.description||'');
        if(SAFE&&SAFE.textOk&&!SAFE.textOk(label,'std'))return null;
        if(!restOk(j,title,ctx))return null;
        return {list:[{src,title:j.title||title,file:'',desc:String(j.description||'').slice(0,90)}],i:0};
      }catch(e){return null}
    });
    const out=await Promise.all(['it.wikipedia.org','en.wikipedia.org'].map(one));
    return out[0]||out[1]||null;
  })();
  restMemo.set(k,p);return p;
}
async function restBatch(pairs,ctx){
  const out=await Promise.all(pairs.map(async pair=>{const rt=await restThumb(pair[1],ctx);return rt?{entry:rt,qi:pair[0]}:null}));
  return out.find(Boolean)||null;
}
async function findHeavy(todo,ctx){
  const rs=[];let fb=null;
  /* 1.0.2: nel posto della mappa vale solo una mappa pertinente (mp); altrove le mappe restano un ripiego, ma NON se la lezione ha già un posto per la mappa (niente doppioni) */
  const okType=r=>{const c=r.list[Math.min(r.i,r.list.length-1)];return ctx&&ctx.map?!!(c&&c.mp):!isMap(c)};
  const noFb=!!(ctx&&!ctx.map&&ctx.L&&mapSlotOf(ctx.L));
  for(let b=0;b<todo.length;b+=3){
    const out=await Promise.all(todo.slice(b,b+3).map(async([k,c])=>{const r=await wiki(c,ctx);return{k,r,why:r?'':lastWhy}}));
    for(const o of out){if(o.r){if(okType(o.r))return{entry:o.r,qi:o.k};if(!fb&&!noFb)fb={entry:o.r,qi:o.k}}else if(o.why)rs.push(o.why)}
    if(fb&&b>=3)break}
  if(ctx&&!ctx.loose&&!ctx.soft&&!ctx.map){const sc={w:new Map([['\u0000',0.01]]),text:ctx.text||'',key:(ctx.key||'')+'~s',badKey:ctx.key||'',soft:true},tr=todo.slice(0,4);
    const out=await Promise.all(tr.map(async([k,c])=>{const r=await wiki(c,sc);return{k,r}}));
    for(const o of out){if(o.r&&okType(o.r))return{entry:o.r,qi:o.k};if(o.r&&!fb&&!noFb)fb={entry:o.r,qi:o.k}}}
  if(fb)return fb;
  find.why=rs.find(x=>/rete|sicurezza/.test(x))||rs.find(x=>/filtro/.test(x))||rs[0]||'nessuna immagine pertinente';return null}
async function find(list,from,ctx){const r=await find0(list,from||0,ctx);if(r&&r.entry&&r.entry.list)r.entry.list.forEach(x=>{if(x&&x.src)x.src=fixW(x.src)});return r}   // 42.9l: ogni foto trovata esce con una larghezza ammessa da Wikimedia
async function find0(list,from=0,ctx){
  const todo=list.slice(from).map((x,j)=>[from+j,clean(x)]).filter(x=>x[1].length>=3);
  if(!todo.length){find.why='nessuna immagine pertinente';return null}
  if(ctx&&ctx.map)return findHeavy(todo,ctx);   // 1.0.2: la via veloce prende la foto di testa della pagina, non la mappa
  const fastP=restBatch(todo.slice(0,3),ctx);
  let slowP=null;
  const quick=await Promise.race([fastP,new Promise(r=>setTimeout(()=>r(null),650))]);
  if(quick)return quick;
  slowP=findHeavy(todo,ctx);
  const slow=await Promise.race([slowP,fastP.then(v=>v||null)]);
  if(slow)return slow;
  return (await fastP)||(await slowP);
}
const cur=e=>e.list[Math.min(e.i,e.list.length-1)];
/* 41.69 — LE FOTO SI CERCANO NELLA PREPARAZIONE DELLA LEZIONE e si ricordano.
   Prima: la ricerca partiva solo quando si apriva la lezione, con 12 secondi di tempo, e se falliva il riquadro spariva; alla riapertura si ricominciava da zero.
   Ora: appena la lezione è creata (evento am:lesson) parte la ricerca di una foto per l'introduzione e per ogni capitolo; il risultato (poche righe) si salva in
   localStorage per quella lezione («am_ph_v1_<id>», al massimo 30 lezioni). All'apertura la foto c'è già; se la ricerca è ancora in corso si aspetta la stessa richiesta. */
const PHK='am_ph_v1_',PHIDX='am_ph_idx',ph=new Map(),slotP=new Map(),prepared=new Set();
const phLoad=id=>{if(!ph.has(id)){let o={};try{o=JSON.parse(localStorage.getItem(PHK+id)||'{}')||{}}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}ph.set(id,o)}return ph.get(id)};
const phSave=id=>{try{localStorage.setItem(PHK+id,JSON.stringify(ph.get(id)||{}));const ix=JSON.parse(localStorage.getItem(PHIDX)||'[]').filter(x=>x!==id);ix.push(id);while(ix.length>30){const old=ix.shift();localStorage.removeItem(PHK+old);ph.delete(old)}localStorage.setItem(PHIDX,JSON.stringify(ix))}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}};
const slim=e=>({i:Math.min(e.i||0,4),list:e.list.slice(0,5).map(x=>({src:x.src,title:x.title,file:x.file||'',desc:x.desc||'',label:x.label,commons:x.commons,ov:x.ov}))});
const hash=t=>{let h=0;String(t||'').split('').forEach(c=>{h=(h*31+c.charCodeAt(0))|0});return Math.abs(h).toString(36)};
const phPut=(ctx,entry)=>{if(ctx&&ctx.slot&&ctx.L&&ctx.L.id&&entry&&entry.list&&entry.list.length){phLoad(ctx.L.id)[ctx.slot]=slim(entry);phSave(ctx.L.id)}};
const phDrop=ctx=>{if(ctx&&ctx.slot&&ctx.L&&ctx.L.id){delete phLoad(ctx.L.id)[ctx.slot];phSave(ctx.L.id);slotP.delete(ctx.L.id+'|'+ctx.slot)}};
/* 42.3 — DIAGNOSTICA IMMAGINI: per ogni punto d'immagine si registra cosa è stato cercato, cosa è stato scelto e perché le altre sono state scartate.
   Si legge da Impostazioni → App e sistema → Diagnostica immagini (ultimi 200 punti, solo su questo dispositivo). */
const DGK='am_img_diag_v1';
const dgRead=()=>{try{return JSON.parse(localStorage.getItem(DGK)||'[]')||[]}catch{return[]}};
const dgPush=e=>{try{const a=dgRead();a.push(e);while(a.length>200)a.shift();localStorage.setItem(DGK,JSON.stringify(a))}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}};
window.VSImgDiag={read:dgRead,clear:()=>{try{localStorage.removeItem(DGK)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}},
  /* 42.9ak — le foto possono essere SPENTE (tasto 🖼️ nella lezione, impostazione sincronizzata tra i dispositivi): in quel caso non parte nessuna ricerca e la diagnostica resta vuota. Ora si vede e si riaccende da lì. */
  enabled:()=>on(),
  setEnabled:v=>{try{localStorage.setItem(ON,v?'1':'0')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
    if(!v)document.querySelectorAll('.am-fig').forEach(x=>x.remove());
    const t=document.getElementById('lesson-img-toggle');if(t){t.classList.toggle('off',!on());t.setAttribute('aria-pressed',on())}
    return on()}};
/* 42.7 — FILTRO DI ACCETTAZIONE: «vale la pena tenerla?». Una foto trovata passa solo se aiuta davvero la lezione; altrimenti si prova la ricerca successiva e,
   se non resta nulla, NON compare nessuna immagine (niente riempitivo né illustrazione di ripiego). Controlli locali, senza richieste in più:
   1) già usata in un altro punto della stessa lezione; 2) usata in 2 o più altre lezioni salvate (intercambiabile: bandiere, mappe d'Italia…);
   3) bandiera, stemma, logo o icona se il capitolo non ne parla; 4) mappa se la materia non è geografia/storia e il capitolo non parla di luoghi, confini o territori;
   5) una sola mappa per lezione. I motivi finiscono nella diagnostica («accettazione: …»). */
const filteredSlots=new Set();
const ikey=c=>{const u=String(c&&c.src||'');const m=u.match(/\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^\/]+)\//)||u.match(/\/[0-9a-f]\/[0-9a-f]{2}\/([^\/?#]+)(?:[?#]|$)/);let k=(m&&m[1])||String(c&&c.file||'')||u;try{k=decodeURIComponent(k)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}return k.toLowerCase()};
const FLAGRX=/\b(flag|flags|bandiera|bandiere|coat of arms|stemma|stemmi|logo|logotipo|icon|icona|symbol|simbolo|emblem|emblema|gonfalone|seal|sigillo)\b/i;
const MAPOKRX=/\b(regione|regioni|confin\w*|posizion\w*|territor\w*|cartina|cartine|situat\w*|si trova|impero|espansion\w*|conquist\w*|regni|invasion\w*|migrazion\w*|rotta|rotte)\b/i;
const mapish=c=>isMap(c)||isMap({file:ikey(c),desc:c&&c.desc});   // la scelta rapida (pagina Wikipedia) non porta il nome del file: lo si ricava dall'indirizzo
const ACCEPT_FILTER=false;   // 42.9o: filtro di accettazione SPENTO (resta il filtro di sicurezza per i minori). Per riaccenderlo: true
function accept(entry,ctx){
  if(!ACCEPT_FILTER)return entry;
  if(!entry||!entry.list||!entry.list.length||!ctx||!ctx.L||!ctx.L.id)return entry;
  const L=ctx.L,dg=r=>{ctx.dg=ctx.dg||{};ctx.dg[r]=(ctx.dg[r]||0)+1};
  const mine=phLoad(L.id),usedHere=new Set();let mapsHere=0;
  Object.keys(mine).forEach(sl=>{if(sl===ctx.slot)return;const e=mine[sl];if(!e||!e.list||!e.list.length)return;const c=e.list[Math.min(e.i||0,e.list.length-1)];usedHere.add(ikey(c));if(mapish(c))mapsHere++});
  let others=null;
  const usedElsewhere=k=>{if(!others){others=new Map();let ix=[];try{ix=JSON.parse(localStorage.getItem(PHIDX)||'[]')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
    ix.forEach(id=>{if(id===L.id)return;const o=phLoad(id),seen=new Set();Object.keys(o).forEach(sl=>{const e=o[sl];if(!e||!e.list||!e.list.length)return;const kk=ikey(e.list[Math.min(e.i||0,e.list.length-1)]);if(!seen.has(kk)){seen.add(kk);others.set(kk,(others.get(kk)||0)+1)}})})}
    return others.get(k)||0};
  const text=String(ctx.text||''),geoish=/geograf|storia/.test(String(L.subject||''))||MAPOKRX.test(text);
  const keep=entry.list.filter(c=>{const k=ikey(c);
    if(usedHere.has(k)){dg('accettazione: già usata in questa lezione');return false}
    if(usedElsewhere(k)>=2){dg('accettazione: usata in altre lezioni (troppo generica)');return false}
    const lab=(c.title||'')+' '+(c.desc||'')+' '+(c.file||'')+' '+ikey(c).replace(/[_.]/g,' ');
    if(FLAGRX.test(lab)&&!FLAGRX.test(text)){dg('accettazione: bandiera, stemma o logo');return false}
    if(mapish(c)){if(!geoish){dg('accettazione: mappa non utile in questa materia');return false}if(mapsHere>=1){dg('accettazione: seconda mappa nella lezione');return false}}
    return true});
  return keep.length?{i:0,list:keep}:entry}   // 42.9k: se il filtro le scarta tutte si tiene comunque la foto trovata (meglio una foto discreta che nessuna)
async function pick(queries,ctx,from=0){
  let rejected=false;
  const nothing=()=>{if(rejected){find.why='scartata dal filtro di accettazione';if(ctx&&ctx.slot&&ctx.L)filteredSlots.add(ctx.L.id+'|'+ctx.slot)}return null};
  for(;;){
    const r=await find(queries,from,ctx);
    if(!r)return nothing();
    const ok=accept(r.entry,ctx);
    if(ok){r.entry=ok;return r}
    rejected=true;from=r.qi+1;
    if(from>=queries.length)return nothing()}}
function resolveSlot(L,slot,queries,ctx){
  {const isMapSlot=mapSlotOf(L)===slot;if(ctx)ctx.map=isMapSlot;if(isMapSlot)queries=mapQs(queries,L)}   // 1.0.2: vale per tutti i chiamanti (lezione, Bambini, scanner)
  const k=L.id+'|'+slot,st=phLoad(L.id)[slot];
  if(st&&st.list&&st.list.length&&st.list.every(x=>OKSRC.test(x.src)))return Promise.resolve({entry:{i:st.i||0,list:st.list.map(x=>Object.assign({},x))},qi:0,stored:true});
  if(slotP.has(k))return slotP.get(k);
  const t0=Date.now();if(ctx)ctx.dg={};
  const rec=(r,err)=>{try{const c=r&&r.entry&&r.entry.list&&r.entry.list.length?cur(r.entry):null;dgPush({t:Date.now(),id:L.id,lesson:String(L.topic||'').slice(0,40),slot:String(slot).replace(/_.*/,''),q:queries.slice(0,4),ok:!!r,qi:r?r.qi:-1,pick:c?String(c.title||'').slice(0,50):'',map:!!(c&&isMap(c)),why:r?'':(err?'errore di rete':(find.why||'nessuna immagine pertinente')),rej:(ctx&&ctx.dg)||{},ms:Date.now()-t0})}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}};
  filteredSlots.delete(k);
  const p=pick(queries,ctx,0).then(r=>{rec(r);if(r)phPut(ctx,r.entry);else slotP.delete(k);return r},()=>{rec(null,true);slotP.delete(k);return null});
  slotP.set(k,p);return p}
function fig(res,queries,cls='',ctx,onDead){
  let{entry,qi}=res;const f=document.createElement('figure');f.className='am-fig '+cls;
  const draw=()=>{const v=cur(entry);if(!OKSRC.test(v.src)){onDead?onDead(f):f.remove();return}const cap=v.title+(v.desc?' — '+v.desc:'');const eager=!document.querySelector('#pane-lesson .am-fig img');const lad=ladder(v.src);f.innerHTML=`<img ${eager?'fetchpriority="high" loading="eager"':'loading="lazy"'} decoding="async" alt="${esc(cap)}" src="${esc(lad[0])}"><figcaption>${esc(cap)} · ${esc(srcLabel(v))}</figcaption><button type="button" class="am-no" title="Non c'entra: toglila" aria-label="Non c'entra: toglila">✕</button><button type="button" class="am-swap" title="Cambia immagine" aria-label="Cambia immagine">🔄</button>`;{let li=0;const im=f.querySelector('img');im.onerror=()=>{li++;if(li<lad.length){im.src=lad[li];return}swap(true)}}};   // 42.9l: prima le altre larghezze ammesse e l'originale, poi la foto successiva
  let busy=false;
  let deadN=0;
  async function swap(auto){if(busy)return;busy=true;if(auto)deadN++;
    if(entry.list.length>1&&!(auto&&deadN>=entry.list.length)){entry.i=(entry.i+1)%entry.list.length;saveCache();phPut(ctx,entry);draw()}
    else{const n=await pick(queries,ctx,qi+1);if(n){entry=n.entry;qi=n.qi;phPut(ctx,entry);draw()}else if(!auto){f.querySelector('.am-swap').textContent='✖';setTimeout(()=>{const b=f.querySelector('.am-swap');b&&(b.textContent='🔄')},900)}else if(onDead){phDrop(ctx);onDead(f)}else f.remove()}
    busy=false}
  f.addEventListener('click',e=>{if(e.target.closest('.am-no')){e.stopPropagation();markBad(ctx,cur(entry).title);phDrop(ctx);try{delete cache[Object.keys(cache).find(k=>cache[k]===entry)]}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}f.remove();return}if(e.target.closest('.am-swap')){e.stopPropagation();swap(false)}});
  draw();return f}
/* 41.69 — RIPIEGO CHE C'È SEMPRE. Se nessuna fonte risponde (rete assente, Wikimedia che dice «troppe richieste», soggetto senza foto libere) il riquadro non sparisce più:
   compare un'illustrazione disegnata sul telefono (nessuna rete) con il soggetto scritto, il motivo della materia e il pulsante 🔄 che rifà la ricerca.
   Non è una foto e lo dice nella didascalia; appena una fonte risponde, prende il suo posto. */
const ILL_COL={storia:['#7c2d12','#f59e0b'],geografia:['#075985','#34d399'],scienze:['#166534','#a3e635'],matematica:['#4338ca','#38bdf8'],fisica:['#1e3a8a','#a78bfa'],chimica:['#0f766e','#facc15'],italiano:['#9f1239','#fb923c'],letteratura:['#7e22ce','#f472b6'],inglese:['#1d4ed8','#f87171'],arte:['#be185d','#fbbf24'],musica:['#6d28d9','#22d3ee'],tecnologia:['#334155','#38bdf8'],filosofia:['#44403c','#fcd34d'],civica:['#0e7490','#a3e635'],religione:['#854d0e','#fde68a'],latino:['#7f1d1d','#fdba74']};
const ILL_M={
  storia:'<path d="M20 170h160M30 170V80M70 170V80M110 170V80M150 170V80M20 80h160L100 30z"/>',
  geografia:'<path d="M10 170L70 70l35 50 30-40 55 90z"/><circle cx="150" cy="40" r="20"/>',
  scienze:'<path d="M100 175C40 150 40 70 100 25c60 45 60 125 0 150z"/><path d="M100 175V60M100 110L70 85M100 135l30-25" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="6"/>',
  matematica:'<path d="M20 170L100 30l80 140z"/><circle cx="100" cy="125" r="28" fill="none" stroke="#fff" stroke-width="8"/>',
  fisica:'<circle cx="100" cy="100" r="20"/><ellipse cx="100" cy="100" rx="85" ry="32" fill="none" stroke="#fff" stroke-width="7"/><ellipse cx="100" cy="100" rx="85" ry="32" fill="none" stroke="#fff" stroke-width="7" transform="rotate(60 100 100)"/><ellipse cx="100" cy="100" rx="85" ry="32" fill="none" stroke="#fff" stroke-width="7" transform="rotate(120 100 100)"/>',
  chimica:'<path d="M80 20h40v55l45 85c6 12-2 20-14 20H49c-12 0-20-8-14-20l45-85z"/>',
  libro:'<path d="M100 45C75 30 40 30 15 40v125c25-10 60-10 85 5 25-15 60-15 85-5V40c-25-10-60-10-85 5z"/><path d="M100 45v125" stroke="#000" stroke-opacity=".25" stroke-width="5"/>',
  arte:'<path d="M100 20C45 20 15 60 15 105c0 40 30 70 70 70 20 0 25-12 15-24-10-12-2-26 15-26h35c25 0 35-15 35-35C185 55 150 20 100 20z"/>',
  musica:'<path d="M70 150V45l100-20v100" fill="none" stroke="#fff" stroke-width="12"/><ellipse cx="52" cy="150" rx="26" ry="20"/><ellipse cx="152" cy="125" rx="26" ry="20"/>',
  tecnologia:'<circle cx="100" cy="100" r="42" fill="none" stroke="#fff" stroke-width="30" stroke-dasharray="14 11"/><circle cx="100" cy="100" r="46" fill="none" stroke="#fff" stroke-width="14"/>',
  civica:'<path d="M100 25v140M40 165h120M30 60h140"/><path d="M30 60L8 110h44zM170 60l-22 50h44z"/>',
  def:'<circle cx="150" cy="50" r="24"/><path d="M5 175C45 90 95 90 130 140c20-30 45-40 65-20v55z"/>'};
const ILL_MAP={italiano:'libro',letteratura:'libro',inglese:'libro',latino:'libro',filosofia:'libro',religione:'def'};
function illSvg(L,title){
  const key=(L&&L.subject)||'',c=ILL_COL[key]||['#1e3a8a','#38bdf8'],m=ILL_M[ILL_MAP[key]||key]||ILL_M.def;
  const words=String(title||'').replace(/\s+/g,' ').trim().slice(0,60).split(' '),lines=[''];
  words.forEach(w=>{const l=lines[lines.length-1];if((l+' '+w).trim().length>20&&lines.length<3)lines.push(w);else lines[lines.length-1]=(l+' '+w).trim()});
  const tx=lines.map((l,i)=>`<text x="34" y="${232+i*40}" font-family="Atkinson Hyperlegible,Arial,sans-serif" font-size="34" font-weight="700" fill="#fff">${esc(l)}</text>`).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><g transform="translate(360 30) scale(1.35)" fill="#fff" fill-opacity=".28">${m}</g><rect x="0" y="190" width="640" height="210" fill="#000" fill-opacity=".18"/>${tx}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}
/* 42.9ai — motivo visibile sul telefono (niente console): offline oppure ultimo errore del Worker. */
function whyTxt(){let w='';try{w=navigator.onLine===false?'Sei offline.':(window.__vsWkWhy||'')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}return w?' <small style="opacity:.75">('+esc(w)+')</small>':''}
function illFig(L,title,onRetry,onAsk){
  const f=document.createElement('figure');f.className='am-fig am-ill';
  f.innerHTML=`<img decoding="async" alt="Illustrazione: ${esc(title)}" src="${illSvg(L,title)}"><figcaption>Illustrazione, non una foto: «${esc(title)}» — nessuna fonte ha risposto. Tocca 🔄 per riprovare.${whyTxt()}${onAsk?' <button type="button" class="am-ask" style="font:inherit;border:0;background:none;color:inherit;text-decoration:underline;padding:0">🔎 Cerca io</button>':''}</figcaption><button type="button" class="am-swap" title="Riprova a cercare la foto" aria-label="Riprova a cercare la foto">🔄</button>`;
  f.addEventListener('click',e=>{if(e.target.closest('.am-swap')){e.stopPropagation();onRetry(f,e.target.closest('.am-swap'))}else if(e.target.closest('.am-ask')){e.stopPropagation();onAsk&&onAsk(f)}});
  return f}
const sk=()=>{const f=document.createElement('figure');f.className='am-fig am-sk';return f};
async function place(anchor,mode,queries,cls,after,ctx,note){
  if(!on()||!anchor||anchor.dataset.amImg)return;anchor.dataset.amImg='1';
  const s=sk();mode==='after'?anchor.after(s):anchor.prepend(s);
  // 41.35: tetto di 14 s: con rete lenta o filtrata il riquadro grigio restava «a caricare» per minuti (ogni ricerca ha più richieste in fila); ora dopo 14 s dice perché e si può riprovare
  const guarantee=!!(note||(ctx&&ctx.slot&&ctx.L));const fp=(ctx&&ctx.slot&&ctx.L&&ctx.L.id)?resolveSlot(ctx.L,ctx.slot,queries,ctx):find(queries,0,ctx);let late=false;
  const r=await Promise.race([fp,new Promise(res=>setTimeout(()=>{late=true;find.why='la rete è lenta o non risponde';res(null)},20000))]);if(!s.isConnected)return;
  const subjectName=clean(queries.find(x=>x&&!GEN.test(x))||(ctx&&ctx.L&&ctx.L.topic)||'');
  const reset=()=>{miss.clear();ovMemo.clear();pgMemo.clear();restMemo.clear();if(ctx&&ctx.slot&&ctx.L){slotP.delete(ctx.L.id+'|'+ctx.slot);filteredSlots.delete(ctx.L.id+'|'+ctx.slot)}};
  let onDead=null;
  const retry=async(card,btn)=>{if(card._busy)return;card._busy=true;if(btn)btn.textContent='…';reset();
    const r2=await Promise.race([(ctx&&ctx.slot&&ctx.L&&ctx.L.id?resolveSlot(ctx.L,ctx.slot,queries,ctx):find(queries,0,ctx)),new Promise(z=>setTimeout(()=>z(null),15000))]);
    card._busy=false;if(!card.isConnected)return;
    if(r2){card.replaceWith(fig(r2,queries,cls,ctx,onDead));after&&after()}else if(btn){btn.textContent='✖';setTimeout(()=>{btn.textContent='🔄'},900)}};
  const ask=card=>{const w=(prompt('Che cosa vuoi vedere? (una o due parole, es. «porto Genova»)')||'').trim();if(w.length<3)return;reset();
    find([w,...queries],0,looseCtx()).then(r2=>{if(r2&&card.isConnected){phPut(ctx,r2.entry);card.replaceWith(fig(r2,[w,...queries],cls,ctx,onDead));after&&after()}})};
  const mkCard=()=>illFig(ctx&&ctx.L,subjectName||'Argomento',retry,ask);
  if(guarantee)onDead=f=>{if(f.isConnected)f.replaceWith(mkCard())};   // la foto trovata non si carica (link morto, rete caduta): al suo posto l'illustrazione, non il vuoto
  if(r){
    s.replaceWith(fig(r,queries,cls,ctx,onDead));after&&after();
    // 41.58: la prima foto buona dell'intro diventa anche la copertina della scheda
    try{
      const src=r.entry&&r.entry.list&&r.entry.list[r.entry.i||0]&&r.entry.list[r.entry.i||0].src;
      if(src&&ctx&&ctx.L&&ctx.L.id&&window.AlgorCover&&!ctx._coverSaved){
        ctx._coverSaved=1;
        window.AlgorCover.set(ctx.L.id,fixW(src),true);
      }
    }catch(e){window.VSLog&&VSLog.warn('immagini',e)}
    return;
  }
  if(!guarantee||(ctx&&ctx.slot&&ctx.L&&filteredSlots.has(ctx.L.id+'|'+ctx.slot))){s.remove();return}   // 42.7: scartata dal filtro → nessuna immagine, non l'illustrazione di ripiego
  // 41.69: il riquadro non sparisce e non resta un avviso: compare l'illustrazione di ripiego, che al tocco di 🔄 (o «Cerca io») rifà la ricerca
  const card=mkCard();
  s.replaceWith(card);
  if(late)fp.then(v=>{if(v&&card.isConnected){card.replaceWith(fig(v,queries,cls,ctx,onDead));after&&after()}}).catch(()=>{});
  return;
}
const L_=()=>{try{return window.AlgorScanner.getLessons()}catch{return[]}};
const lessonFor=txt=>{const t=clean(txt).toLowerCase();const m=x=>clean(x).toLowerCase();return L_().find(l=>(l.sections||[]).some(s=>m(s.title)===t)||(l.keyTerms||[]).some(k=>m(k.term)===t)||(l.anecdotes||[]).concat(l.curiosities||[]).some(a=>m(a.title)===t))||window.AlgorScanner.current||null};
const subj=l=>{try{return window.AlgorScanner.SUBJECTS[l.subject].name}catch{return''}};
const currBoost=l=>{try{if(window.VSCurriculum&&l){const b=VSCurriculum.getContextBoost(l.subject,l.topic||'');return[[(b.terms||[]).join(' '),2.5],[(b.nuclei||[]).join(' '),1.5]]}}catch(e){window.VSLog&&VSLog.warn('immagini',e)}return[]};
const STOP=new Set('il lo la i gli le un uno una di del dello della dei degli delle a al allo alla ai agli alle da dal dallo dalla dai dagli dalle in nel nello nella nei negli nelle con su sul sullo sulla sui sugli sulle per tra fra e ed o ma che chi cui non si come quando dove anche più molto era erano fu furono è sono hanno ha aveva avevano essere stato stata stati state questo questa questi queste quello quella loro suo sua suoi sue ogni tutti tutte tutto dopo prima durante molti molte alcuni alcune così poi quale quali fatto fatti parte parti modo anni anno cosa cose chiamato chiamata grande grandi piccolo nuovo nuova primo prima dentro fuori sotto sopra vicino lungo oggi allora ancora sempre mai'.split(' '));
const STOPN=new Set([...STOP].map(norm));
const lctx=(L,title,content)=>{if(!L)return null;const t=clean(title),ct=String(content||''),hay=(ct+' '+t).toLowerCase();
  const cb=(()=>{try{if(window.VSCurriculum){const b=VSCurriculum.getContextBoost(L.subject,L.topic||'');return[[(b.terms||[]).join(' '),2.8],[(b.nuclei||[]).slice(0,4).join(' '),1.8]]}}catch(e){window.VSLog&&VSLog.warn('immagini',e)}return[]})();
  const ctx=mkCtx([L.topic,3],[t&&!GEN.test(t)?t:'',2.5],[ct,1],[subj(L),1],[(L.keyTerms||[]).map(k=>k&&k.term).filter(k=>k&&hay.includes(String(k).toLowerCase())).join(' '),2],[L.intro,0.5],...cb);
  if(ctx)ctx.L=L; // 41.58: serve per salvare la copertina della scheda
  return ctx};
const VERB=/(are|ere|ire|ato|ata|ati|ate|ito|ita|iti|ite|uto|uta|uti|ono|ano|ava|avano|eva|evano|iva|ivano|arono|erono|irono|endo|ando|mente|issimo|zione)$/;
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
function visualQueries(title,L,content){
  const txt=clean(title)+'. '+String(content||''),out=[];const add=x=>{x=clean(x);if(x.length>=3&&!out.some(o=>o.toLowerCase()===x.toLowerCase()))out.push(x)};
  /* 42.9am — il titolo di un capitolo nasce dalle parole-chiave e può contenere un verbo («Egizi · Credevano», «Contadini lavoravano»):
     cercare quel verbo su Wikipedia porta a pagine senza senso. Nella ricerca foto si tolgono le forme verbali di sicuro (-avano, -evano, -arono…) e le parole vuote; se non resta nulla il titolo non si usa. */
  const t0=clean(title),VBF=/(avano|evano|ivano|arono|erono|irono|assero|essero)$/i;
  const tw=t0.split(/\s+/).filter(w=>w&&w!=='·'&&w!==','),tk=tw.filter(w=>!VBF.test(w.replace(/[.,;:·]/g,''))&&!STOP.has(w.toLowerCase()));
  const t=tk.length===tw.length?t0:tk.join(' ');
  if(t&&!GEN.test(t)&&t.split(' ').length<=3)add(t);
  (L&&L.keyTerms||[]).map(k=>clean(k.term)).filter(k=>k&&txt.toLowerCase().includes(k.toLowerCase())).sort((a,b)=>b.length-a.length).slice(0,2).forEach(add);
  const props=new Map();txt.split(/(?<=[.!?])\s+/).forEach(s=>{const w=s.split(/\s+/);let run=[];const flush=()=>{if(run.length){const p=run.join(' ');props.set(p,(props.get(p)||0)+1)}run=[]};w.forEach((x,i)=>{const m=x.replace(/[.,;:!?()"«»]/g,'');if(i>0&&/^[A-ZÀ-Ý][\wà-ÿ'’-]{2,}$/.test(m)&&!STOP.has(m.toLowerCase()))run.push(m);else flush()});flush()});
  [...props].sort((a,b)=>b[1]*b[0].length-a[1]*a[0].length).slice(0,2).forEach(x=>add(x[0]));
  {const bg=new Map(),ws=txt.toLowerCase().replace(/[^a-zà-ÿ ]/g,' ').split(/\s+/).filter(Boolean);
   for(let k=0;k<ws.length-1;k++){const a=ws[k],b=ws[k+1];if(a.length>=5&&b.length>=5&&!STOP.has(a)&&!STOP.has(b)&&!VERB.test(a))bg.set(a+' '+b,(bg.get(a+' '+b)||0)+1)}
   [...bg].sort((x,y)=>y[1]-x[1]||y[0].length-x[0].length).slice(0,2).forEach(x=>add(cap1(x[0])))}
  const fr=new Map();txt.toLowerCase().replace(/[^a-zà-ÿ ]/g,' ').split(/\s+/).forEach(w=>{if(w.length>=5&&!STOP.has(w)&&!VERB.test(w))fr.set(w,(fr.get(w)||0)+1)});
  [...fr].filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length).slice(0,2).forEach(x=>add(cap1(x[0])));
  return out.slice(0,8)}
const aiCache={},trusted=new Set();
/* 41.39 — i soggetti delle foto arrivano GIÀ dentro la lezione (L.visuals): le due AI li propongono mentre scrivono la lezione, che si mostra solo a fusione finita.
   Prima serviva una richiesta in più (in coda 46 s con l'AI gratuita): scadeva e restavano solo le ricerche generiche, che trovano quasi solo mappe. */
const strs=(a,max,n)=>Array.isArray(a)?a.map(x=>String(x==null?'':x).replace(/[<>]/g,'').trim().slice(0,max)).filter(Boolean).slice(0,n):[];
function schemeOk(sc){if(!sc||typeof sc!=='object')return null;const title=strs([sc.title],50,1)[0]||'';
  if(sc.kind==='confronto'){const side=o=>o&&typeof o==='object'?{t:strs([o.t],30,1)[0]||'',p:strs(o.p,48,4)}:null,a=side(sc.a),b=side(sc.b);
    return a&&b&&a.t&&b.t&&a.p.length>=2&&b.p.length>=2?{kind:'confronto',title,a,b}:null}
  if(sc.kind==='flusso'||sc.kind==='ciclo'){const parts=strs(sc.parts,40,6);return parts.length>=3?{kind:sc.kind,title,parts}:null}
  return null}
/* 42.5 — schema didattico disegnato in HTML (testo che va a capo, colori del tema, nessuna rete): fasi in ordine, ciclo o confronto */
function schemeFig(sc){
  const f=document.createElement('figure');f.className='am-fig am-scheme';f.setAttribute('role','group');
  const tt=(sc.title||'').trim();f.setAttribute('aria-label','Schema'+(tt?': '+tt:''));
  const mk=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  if(tt)f.appendChild(mk('div','as-title',tt));
  if(sc.kind==='confronto'){const g=mk('div','as-cmp');[sc.a,sc.b].forEach(c=>{const col=mk('div','as-col');col.appendChild(mk('b','as-h',c.t));const ul=mk('ul');c.p.forEach(x=>ul.appendChild(mk('li',null,x)));col.appendChild(ul);g.appendChild(col)});f.appendChild(g)}
  else{const ol=mk('ol','as-flow'+(sc.kind==='ciclo'?' as-cycle':''));sc.parts.forEach((x,i)=>{const li=mk('li');li.appendChild(mk('span','as-n',String(i+1)));li.appendChild(mk('span','as-t',x));ol.appendChild(li)});f.appendChild(ol);
    if(sc.kind==='ciclo')f.appendChild(mk('div','as-back','↻ poi si ricomincia dall’inizio'))}
  f.appendChild(mk('figcaption',null,'Schema'));
  return f}
/* 42.9o — NUMERO DI FOTO IN BASE ALLA LEZIONE (da zero, senza filtri di accettazione).
   Una foto ogni ~120 parole di lezione, con minimo 2 e massimo 12, e mai più di una per punto (introduzione + un capitolo ciascuno).
   L'introduzione c'è sempre; gli altri posti vanno ai capitoli più ricchi: più parole, soggetti indicati dall'AI, ruolo «esempio» (il ruolo «astratto» pesa meno ma non esclude).
   Le foto già salvate per la lezione restano sempre. Calcolo stabile: usa solo testo e dati della lezione (L.visuals), mai la rete. */
const wantMem=new Map();
function wantSlots(L){
  if(!L||!L.id)return new Set(['intro']);
  const secs=(L.sections||[]),words=t=>(String(t||'').match(/\S+/g)||[]).length;
  const sig=L.id+'|'+secs.length+'|'+words(L.intro)+'|'+secs.reduce((a,s)=>a+words(s&&s.content),0);
  const m=wantMem.get(L.id);if(m&&m.sig===sig)return m.set;
  const vf=(()=>{try{return visFrom(L)}catch{return null}})();
  const rows=secs.map((s,i)=>{if(!s||!s.title)return null;
    const ro=vf&&(vf.roles||[])[i]||'',subj=vf&&(vf.chapters||[])[i]&&vf.chapters[i].length;
    return{i,slot:'s'+i+'_'+hash(s.title),score:words(s.content)+(subj?40:0)+(ro==='esempio'?40:0)-(ro==='astratto'?30:0)}}).filter(Boolean);
  const total=words(L.intro)+secs.reduce((a,s)=>a+words(s&&s.content),0);
  const n=Math.max(2,Math.min(Math.round(total/120),rows.length+1,12));
  const set=new Set(['intro']);
  const ranked=rows.slice().sort((a,b)=>b.score-a.score||a.i-b.i);
  ranked.slice(0,Math.max(0,n-1)).forEach(r=>set.add(r.slot));
  /* 1.0.2 — una MAPPA per lezione, nel capitolo (o nell'introduzione) che parla di luoghi, confini, regni, rotte: ha il suo posto tra le foto; se non era fra i capitoli scelti prende il posto dell'ultimo */
  const ms=mapSlotFor(L,rows);
  if(ms&&!set.has(ms)){const drop=ranked.filter(r=>set.has(r.slot)&&!(phLoad(L.id)||{})[r.slot]).pop();if(drop&&set.size>=n)set.delete(drop.slot);set.add(ms)}
  try{Object.keys(phLoad(L.id)).forEach(k=>set.add(k))}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
  wantMem.set(L.id,{sig,set,map:ms||''});return set}
const MAPSTRONG=/\b(regione|regioni|confin\w*|territor\w*|impero|imperi|regno|regni|espansion\w*|conquist\w*|invasion\w*|migrazion\w*|rotta|rotte|penisola|continent\w*|golfo|catena|pianura|arcipelago|colonie|colonizzazion\w*|esplorazion\w*|viaggi\w*|cartina|cartine|mappa|mappe|fiumi?|montagn\w*|laghi?|mari|oceani?)\b/gi;
function mapScore(t){t=String(t||'');const d=new Set((t.match(MAPSTRONG)||[]).map(x=>x.toLowerCase()));let pn=0;t.split(/(?<=[.!?])\s+/).forEach(sn=>sn.split(/\s+/).forEach((w,i)=>{if(i>0&&/^[A-ZÀ-Ý][\wà-ÿ'’-]{3,}$/.test(w.replace(/[.,;:!?()"«»]/g,'')))pn++}));return d.size*3+Math.min(pn,4)}
function mapSlotFor(L,rows){
  if(!L||!L.id||on()===false)return '';
  const geo=/geograf|storia/.test(String(L.subject||'')),min=geo?6:12;
  const cands=[{slot:'intro',score:mapScore(L.intro)}].concat((rows||[]).map(r=>{const s=(L.sections||[])[r.i];return{slot:r.slot,score:mapScore((s&&s.title)+'. '+(s&&s.content))}}));
  try{const f=localStorage.getItem('am_mapforce_'+L.id);if(f&&cands.some(c=>c.slot===f))return f}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}   // 1.0.5: «Cerca la mappa» scelto dall'utente
  const best=cands.slice().sort((a,b)=>b.score-a.score)[0];return best&&best.score>=min?best.slot:''}
function mapSlotOf(L){try{if(!L||!L.id)return '';wantSlots(L);const m=wantMem.get(L.id);return(m&&m.map)||''}catch(_e){return ''}}
/* la mappa si cerca prima per ARGOMENTO DELLA LEZIONE («Impero romano»: è lì che stanno le mappe di Wikipedia), poi per i soggetti del capitolo; ogni soggetto anche con «map» (i file di Commons hanno nomi inglesi) */
const mapQs=(q,L)=>{const out=[],add=x=>{x=clean(x);if(x.length>=3&&!out.some(o=>o.toLowerCase()===x.toLowerCase()))out.push(x)};
  const t=clean(L&&L.topic);if(t){add(t);add(t+' map')}q.slice(0,3).forEach(x=>{add(x);add(x+' map')});q.slice(3).forEach(add);return out.slice(0,10)};
const roleAt=(L,i)=>{const a=L&&(aiCache[L.id]||visFrom(L));return a?{role:(a.roles||[])[i]||'',scheme:(a.schemes||[])[i]||null}:{role:'',scheme:null}};
function visFrom(L){
  if(!L||!L.id||!L.visuals||typeof L.visuals!=='object')return null;if(aiCache[L.id])return aiCache[L.id];
  const ok=a=>Array.isArray(a)?a.map(x=>clean(x)).filter(x=>x.length>=3&&x.length<60&&SAFE.textOk(x,'std')).slice(0,3):[];
  const res={intro:ok(L.visuals.intro),chapters:(L.visuals.chapters||[]).map(ok)};
  /* 42.5 — ruolo didattico per capitolo ('esempio' → foto, 'struttura' → schema disegnato, 'astratto' → nessuna immagine) */
  res.roles=Array.isArray(L.visuals.roles)?L.visuals.roles.map(r=>['esempio','struttura','astratto'].includes(r)?r:''):[];
  res.schemes=Array.isArray(L.visuals.schemes)?L.visuals.schemes.map(schemeOk):[];
  if(!res.intro.length&&!res.chapters.some(c=>c.length)&&!res.roles.some(Boolean)&&!res.schemes.some(Boolean))return null;
  [...res.intro,...res.chapters.flat()].forEach(x=>trusted.add(x.toLowerCase()));aiCache[L.id]=res;return res}
async function aiSubjects(L){
  if(!L||!L.id)return null;if(aiCache[L.id])return aiCache[L.id];
  {const v=visFrom(L);if(v)return v}
  const ck='am_img_ai_'+L.id;try{const c=JSON.parse(localStorage.getItem(ck)||'null');if(c){aiCache[L.id]=c;[...(c.intro||[]),...(c.chapters||[]).flat()].forEach(x=>trusted.add(String(x).toLowerCase()));return c}}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
  let k=null;try{k=window.AlgorAI.effectiveKey();if(!k)return null;if(window.AlgorAI.isFree(k)&&!['proxy','cloud','puter','ollama'].includes(window.AlgorAI.provider()))return null}catch{return null}   // 41.34: prima con il Worker/AI libera i soggetti NON venivano scelti dall'AI (restavano le euristiche sul testo)
  const secs=(L.sections||[]).filter(s=>!s.extra||true).map((s,i)=>(i+1)+') '+s.title+': '+String(s.content||'').slice(0,220)).join('\n');
  const prompt='Devo mostrare delle foto a un bambino per aiutarlo a ricordare una lezione. Scegli SOLO soggetti adatti ai minori: niente nudo, sesso, violenza, morte, armi, droghe, immagini che possano spaventare. Per ogni capitolo indica 2 o 3 soggetti concreti e fotografabili (luogo, monumento, oggetto, animale, pianta, persona storica, fenomeno naturale), scritti come titolo di una pagina di Wikipedia in italiano (es. "Piramide di Giza", "Geroglifici egizi", "Fotosintesi clorofilliana"). Evita concetti astratti e parole generiche. Argomento: '+L.topic+'. Introduzione: '+(L.intro||'').slice(0,200)+'\nCapitoli:\n'+secs+'\nRestituisci SOLO JSON: {"intro":["soggetto","soggetto"],"chapters":[["soggetto","soggetto"], ...un elemento per capitolo, nello stesso ordine]}';
  try{let r=null;for(const mdl of['gemini-flash-latest','gemini-2.5-flash']){r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+mdl+':generateContent?key='+encodeURIComponent(k),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:0.2}})});if(r.ok||(r.status!==404&&r.status!==400))break}   // 41.69: i modelli 2.5 non sono più disponibili ai nuovi utenti: prima l'alias «latest»
    if(!r||!r.ok)return null;const j=await r.json(),raw=j.candidates[0].content.parts[0].text.replace(/^\s*```(?:json)?|```\s*$/g,'').trim(),v=JSON.parse(raw);
    const ok=a=>Array.isArray(a)?a.map(x=>clean(x)).filter(x=>x.length>=3&&x.length<60&&SAFE.textOk(x,'std')).slice(0,3):[];
    const res={intro:ok(v.intro),chapters:(v.chapters||[]).map(ok)};[...res.intro,...res.chapters.flat()].forEach(x=>trusted.add(x.toLowerCase()));aiCache[L.id]=res;try{localStorage.setItem(ck,JSON.stringify(res))}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}return res}catch{return null}}
const aiP=new Map();
const warm=L=>{if(!L||!L.id)return Promise.resolve(null);if(!aiP.has(L.id))aiP.set(L.id,aiSubjects(L).catch(()=>null).then(v=>{if(!v)setTimeout(()=>aiP.delete(L.id),60000);return v}));return aiP.get(L.id)};   // 41.34: una sola richiesta per lezione, riusata da lezione, Tutor e Bambini
const wait=(L,ms)=>Promise.race([warm(L),new Promise(r=>setTimeout(()=>r(null),ms))]);
const qs=(title,L,content,i,pageFirst)=>{const secs=(L&&L.sections)||[],t=clean(title);
  if(i==null){i=secs.findIndex(s=>clean(s.title).toLowerCase()===t.toLowerCase());if(i>=0&&content==null)content=secs[i].content}
  const ai=L&&(aiCache[L.id]||visFrom(L)),pre=ai?((i>=0?(ai.chapters||[])[i]:ai.intro)||[]):[];
  const own=visualQueries(GEN.test(t)?'':t,L,content);
  return [...(pageFirst?[...own.slice(0,4),...pre,...own.slice(4)]:[...pre,...own]),clean(L&&L.topic)].filter((x,idx,a)=>x&&a.indexOf(x)===idx)}
// Lezione normale
const introQ=(L,ai)=>[...((ai&&ai.intro)||[]),L.topic,L.topic+' '+subj(L)].filter(x=>x&&String(x).trim().length>=3);
const slotCtx=(L,slot,title,content)=>{const c=lctx(L,title,content);if(c){c.slot=slot||'intro';try{c.map=mapSlotOf(L)===c.slot}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}}return c};
/* 41.69 — preparazione: una foto per l'introduzione e una per capitolo, a due alla volta, subito dopo la creazione della lezione (o alla prima apertura). */
async function prepare(L){
  if(!L||!L.id||!on()||prepared.has(L.id))return;prepared.add(L.id);
  try{await wait(L,8000)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
  const ai=aiCache[L.id],jobs=[()=>resolveSlot(L,'intro',introQ(L,ai),slotCtx(L,'','',L.intro))];
  const want=wantSlots(L);(L.sections||[]).forEach((s,i)=>{if(s&&s.title&&want.has('s'+i+'_'+hash(s.title)))jobs.push(()=>resolveSlot(L,'s'+i+'_'+hash(s.title),qs(s.title,L,s.content,i),slotCtx(L,'s'+i+'_'+hash(s.title),s.title,s.content)))});
  let n=0;const worker=async()=>{while(n<jobs.length){const j=jobs[n++];try{await j()}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}}};
  await Promise.all([worker(),worker()])}
addEventListener('am:lesson',e=>{try{prepare(e.detail)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}});
/* 1.0.5 — «Cerca la mappa» (🗺️ nell'intestazione della lezione): per le lezioni già salvate, che avevano solo foto.
   Prova il capitolo più «geografico» e, se lì non c'è una mappa pertinente, il secondo. Se non trova nulla lascia tutto com'era (nessuna foto viene persa). */
const curOf=e=>e&&e.list&&e.list[Math.min(e.i||0,e.list.length-1)];
async function findMap(L){
  if(!L||!L.id)return{ok:false,why:'nessuna lezione aperta'};
  const secs=L.sections||[],hasMap=()=>{const m=mapSlotOf(L),e=m&&phLoad(L.id)[m];return e&&isMap(curOf(e))?m:''};
  const already=hasMap();if(already){const i=secs.findIndex((x,k)=>x&&x.title&&'s'+k+'_'+hash(x.title)===already);return{ok:true,already:true,where:already==='intro'?'l\'introduzione':'«'+((secs[i]||{}).title||'capitolo')+'»'}}
  try{await wait(L,8000)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
  const cands=[{slot:'intro',score:mapScore(L.intro),title:'',content:L.intro,name:'l\'introduzione'}].concat(secs.map((x,i)=>x&&x.title?{slot:'s'+i+'_'+hash(x.title),score:mapScore(x.title+'. '+x.content),title:x.title,content:x.content,i,name:'«'+x.title+'»'}:null).filter(Boolean)).sort((a,b)=>b.score-a.score).slice(0,2);
  const key='am_mapforce_'+L.id;
  for(const c of cands){
    const prev=phLoad(L.id)[c.slot];
    try{localStorage.setItem(key,c.slot)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
    wantMem.delete(L.id);delete phLoad(L.id)[c.slot];slotP.delete(L.id+'|'+c.slot);
    const ai=aiCache[L.id],qq=c.slot==='intro'?introQ(L,ai):qs(c.title,L,c.content,c.i);
    try{await resolveSlot(L,c.slot,qq,slotCtx(L,c.slot==='intro'?'':c.slot,c.title,c.content))}catch(e){window.VSLog&&VSLog.warn('immagini',e)}
    const got=phLoad(L.id)[c.slot];
    if(got&&isMap(curOf(got))){phSave(L.id);return{ok:true,where:c.name}}
    if(prev)phLoad(L.id)[c.slot]=prev;else delete phLoad(L.id)[c.slot];   // niente mappa pertinente qui: torna la foto di prima
    slotP.delete(L.id+'|'+c.slot);phSave(L.id)
  }
  try{localStorage.removeItem(key)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
  wantMem.delete(L.id);return{ok:false,why:'nessuna mappa pertinente'}}
async function decorate(L){
  const pane=document.getElementById('pane-lesson');if(!pane||!L)return;
  pane.querySelectorAll('.am-fig').forEach(x=>x.remove());pane.querySelectorAll('[data-am-img]').forEach(x=>delete x.dataset.amImg);
  const had=!!(aiCache[L.id]||visFrom(L));
  if(!had)warm(L).then(v=>{if(v&&aiCache[L.id]&&document.getElementById('modal-lesson').classList.contains('open')&&window.AlgorScanner.current===L&&!pane.querySelector('.am-fig img'))decorate(L)});
  if(!document.getElementById('modal-lesson').classList.contains('open'))return;{const ai=aiCache[L.id];place(pane.querySelector('.lesson-intro'),'after',introQ(L,ai),'',null,slotCtx(L,'','',L.intro),true)}
  pane.querySelectorAll('.lesson-section').forEach((el,i)=>{const s=(L.sections||[])[i],h=el.querySelector('h3');if(s&&h&&h.querySelector('.num')){const ro=roleAt(L,i);if(ro.role==='struttura'&&ro.scheme)h.insertAdjacentElement('afterend',schemeFig(ro.scheme));if(!wantSlots(L).has('s'+i+'_'+hash(s.title)))return;place(h,'after',qs(s.title,L,s.content,i),'',null,slotCtx(L,'s'+i+'_'+hash(s.title),s.title,s.content),true)}});
}
addEventListener('am:lesson-open',e=>{prepare(e.detail);decorate(e.detail)});
// Modalità Bambini
const km=document.getElementById('k-main');
if(km)new MutationObserver(()=>{
  if(!on())return;
  km.querySelectorAll('.k-card.k-learn:not([data-am])').forEach(card=>{
    if(card.id==='kr-card')return;card.dataset.am='1';
    const tag=card.querySelector('.l-tag'),tx=tag&&tag.firstChild?tag.firstChild.textContent:'';
    const term=card.querySelector('.w-term'),qt=card.querySelector('.k-q-text');
    let title,anchor,cls='';
    if(term){title=term.textContent;anchor=term;cls='am-word'}else if(qt){title=qt.textContent;anchor=qt}else{title=tx.split('·').pop().replace(/^[^\wÀ-ÿ]+/,'');anchor=tag}
    const L=lessonFor(title);if(!L)return;
    wait(L,6000).then(()=>{const body=qt&&(card.querySelector('.l-text')||{}).textContent,q=qs(title,L,body||undefined,undefined,!!qt);if(term){q.unshift(title+' '+subj(L));q.unshift(title)}
    /* 42.9k — Bambini: la foto è quella già preparata per l'introduzione / il capitolo (stesso punto della lezione normale) e, se nessuna fonte risponde, compare comunque l'illustrazione col pulsante 🔄 (prima il riquadro spariva in silenzio) */
    const cx=lctx(L,title,card.textContent);let sl='';
    if(!term){try{const t=clean(title).toLowerCase(),secs=L.sections||[],ix=secs.findIndex(x=>x&&clean(x.title).toLowerCase()===t);sl=ix>=0?'s'+ix+'_'+hash(secs[ix].title):(t===clean(L.topic).toLowerCase()?'intro':'')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}}
    if(sl&&sl!=='intro'&&!wantSlots(L).has(sl))return;   // 42.9o: il capitolo non è tra i punti con foto di questa lezione
    if(cx&&sl)cx.slot=sl;
    place(anchor,'after',q,cls,null,cx,!!sl||(!term&&!qt))});   // 42.9m: anche le carte «Lo sapevi?» (senza capitolo) hanno sempre un riquadro: foto, o illustrazione con 🔄
  });
}).observe(km,{childList:true,subtree:true});
// Flashcard (Studio): immagine sul retro
const ss=document.getElementById('srs-session');
const cardLesson=front=>{const f=clean(front).toLowerCase();const m=front.match(/«(.+?)»/);const term=m?m[1]:null;
  const L=L_().find(l=>(term&&(l.keyTerms||[]).some(k=>k.term===term))||(l.quiz||[]).some(q=>clean((q.question||'').replace(/^Completa:\s*/,'')).toLowerCase()===f));return{L,term}};
function decCard(root){
  if(!on())return;root.querySelectorAll('.flip-card:not([data-am])').forEach(c=>{c.dataset.am='1';
    const front=(c.querySelector('.flip-front .ff-text')||{}).textContent||'',back=c.querySelector('.flip-back');if(!back)return;
    const{L,term}=cardLesson(front),btxt=((c.querySelector('.flip-back .ff-ans')||c.querySelector('.flip-back .ff-text')||{}).textContent||'')+' '+((c.querySelector('.flip-back .ff-why')||{}).textContent||'');
    const q=(term?[term,term+(L?' '+subj(L):'')]:visualQueries(front,L,front+' '+btxt)).concat(L?[L.topic]:[]);
    const ctx=L?lctx(L,front,front+' '+btxt):mkCtx([front,3],[btxt,1.5]);
    place(back.querySelector('.ff-ans')||back.querySelector('.ff-tag'),'after',q.filter(Boolean),'',()=>c.classList.add('am-has'),ctx);
  })}
if(ss)new MutationObserver(()=>decCard(ss)).observe(ss,{childList:true,subtree:true});
// Ripasso Modalità Bambini: immagine quando si gira la carta
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('#kr-card');if(!c||!on())return;
  setTimeout(()=>{const face=document.getElementById('kr-face');if(!face||c.dataset.am||!face.querySelector('.kr-a'))return;c.dataset.am='1';
    let card=null;try{card=JSON.parse(localStorage.getItem('algormind_cards_v1')||'[]').find(x=>x.id===c.dataset.cid)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
    const front=(face.querySelector('.kr-q')||{}).textContent||(card&&card.front)||'',ans=(face.querySelector('.kr-a')||{}).textContent||'',why=(face.querySelector('.kr-why')||{}).textContent||'';
    const l=L_().find(x=>card&&x.id===c.dataset.lid)||(card&&L_().find(x=>x.id===card.lessonId))||null;
    const m=front.match(/«(.+?)»/),term=m?m[1]:null,body=front+' '+ans+' '+why;
    const q=(term?[term+(l?' '+subj(l):''),term]:visualQueries(front,l,body)).concat(l?[l.topic]:[]).filter(Boolean);
    const ctx=l?lctx(l,front,body):mkCtx([front,3],[ans+' '+why,1.5]);
    if(q.length)place(face,'after',q,'',null,ctx);},40)});
// Stampa: immagini precaricate
async function forPrint(L){
  if(!on())return null;const out={topic:null,sec:[]};const get=async(qq,cx)=>{const r=await find(qq,0,cx);return r?cur(r.entry):null};
  const jobs=[get([L.topic],lctx(L,'',L.intro)).then(v=>{out.topic=v}),...(L.sections||[]).map((s,i)=>(s&&s.title&&wantSlots(L).has('s'+i+'_'+hash(s.title)))?get(qs(s.title,L,s.content,i),lctx(L,s.title,s.content)).then(v=>{out.sec[i]=v}):Promise.resolve())];
  await Promise.race([Promise.all(jobs),new Promise(r=>setTimeout(r,6500))]);return out}
const pfig=v=>v&&OKSRC.test(v.src)?`<figure><img src="${esc(fixW(v.src))}" alt="${esc(v.title)}"><figcaption>${esc(v.title)} · ${esc(srcLabel(v))}</figcaption></figure>`:'';
async function waitImgs(root){const im=[...root.querySelectorAll('img')];await Promise.race([Promise.all(im.map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))])}
// Zoom
const lb=document.createElement('div');lb.id='am-lightbox';lb.innerHTML='<img alt="">';document.body.appendChild(lb);
lb.onclick=()=>lb.classList.remove('open');
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.am-swap'))return;const f=e.target.closest&&e.target.closest('.am-fig:not(.am-sk)');if(f&&!f.closest('.flip-back')){lb.firstChild.src=f.querySelector('img').src;lb.classList.add('open')}});
// Interruttore nell'intestazione della lezione (comodo con il pollice)
const hd=document.querySelector('#modal-lesson .lesson-hero'),cl=hd&&hd.querySelector('.lh-close');
if(hd&&cl){const b=document.createElement('button');b.type='button';b.id='lesson-img-toggle';b.className='am-hdr-toggle';b.title='Mostra o nascondi le immagini';b.setAttribute('aria-label','Mostra o nascondi le immagini');b.textContent='🖼️';
  const lab=()=>{b.classList.toggle('off',!on());b.setAttribute('aria-pressed',on())};lab();
  b.onclick=()=>{try{localStorage.setItem(ON,on()?'0':'1')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}lab();const L=window.AlgorScanner.current;if(!on())document.querySelectorAll('.am-fig').forEach(x=>x.remove());else if(L)decorate(L)};
  cl.before(b);
  const mb=document.createElement('button');mb.type='button';mb.id='lesson-map-btn';mb.className='am-hdr-toggle';mb.title='Cerca la mappa per questa lezione';mb.setAttribute('aria-label','Cerca la mappa per questa lezione');mb.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>';   /* 1.0.6: icona di carta geografica piegata; l'emoji 🗺️ veniva sostituita dall'icona della mappa CONCETTUALE (grafo) e si confondeva con la scheda «Mappa / Elenco» */
  const say=t=>{try{VSApp.toast(t)}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}};
  mb.onclick=async()=>{const L=window.AlgorScanner.current;if(!L||mb.dataset.busy)return;
    if(!on()){say('Le immagini sono spente: riaccendile con 🖼️');return}
    mb.dataset.busy='1';mb.classList.add('off');say('Cerco una mappa pertinente…');
    let r;try{r=await findMap(L)}catch(e){window.VSLog&&VSLog.warn('immagini',e);r={ok:false,why:'errore'}}
    delete mb.dataset.busy;mb.classList.remove('off');
    if(r.ok){if(!r.already)decorate(L);say(r.already?'La mappa c\'è già: '+r.where+'.':'Mappa aggiunta: '+r.where+'.')}
    else say(r.why==='errore'?'Non sono riuscito a cercare la mappa. Controlla il Registro errori.':'Non ho trovato una mappa pertinente per questa lezione.')};
  b.before(mb)}
(function(){const exb=document.querySelector('#modal-export .modal-body');if(!exb)return;
  const box=document.createElement('div');box.className='form-group';box.style.cssText='background:#ecfdf5;padding:12px;border-radius:10px;border:1px solid #a7f3d0;';
  box.innerHTML='<label style="color:#065f46;">Fonti delle immagini</label><div style="margin-top:6px"><label for="am-pix" style="color:#065f46">Chiave Pixabay (facoltativa, gratis su pixabay.com/api/docs) — foto per parola chiave in italiano</label><input id="am-pix" class="form-control" type="text" autocomplete="off" placeholder="incolla qui la chiave" style="margin-top:4px"></div><div style="margin:8px 0"><button type="button" class="btn" id="am-img-test">Prova le fonti di foto</button><div id="am-img-test-out" class="hint-text" style="margin-top:6px;white-space:pre-line"></div></div><label style="display:flex;gap:8px;align-items:flex-start;margin-top:6px;color:#065f46"><input type="checkbox" id="am-img-extra" style="margin-top:4px"><span><b>Cerca anche su Openverse</b> (foto Flickr, musei, licenze libere). Aiuta quando Wikipedia non ha foto.</span></label><label style="display:flex;gap:8px;align-items:flex-start;margin-top:8px;color:#065f46"><input type="checkbox" id="am-img-extra-kids" style="margin-top:4px"><span><b>…anche in Modalità Bambini.</b> Su Openverse nessuno controlla le categorie come su Wikipedia. Spenta di default.</span></label>';
  exb.insertBefore(box,exb.children[3]||null);
  const ex1=box.querySelector('#am-img-extra'),ex2=box.querySelector('#am-img-extra-kids');ex1.checked=lsGet('am_img_extra','1')!=='0';ex2.checked=lsGet('am_img_extra_kids','1')!=='0';
  const exChange=()=>{try{localStorage.setItem('am_img_extra',ex1.checked?'1':'0');localStorage.setItem('am_img_extra_kids',ex2.checked?'1':'0');localStorage.removeItem('am_ov_cool')}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}ovMemo.clear();document.querySelectorAll('.am-fig').forEach(x=>x.remove());const L=window.AlgorScanner&&window.AlgorScanner.current;if(L&&document.getElementById('modal-lesson').classList.contains('open')&&on())decorate(L)};
  ex1.addEventListener('change',exChange);ex2.addEventListener('change',exChange);
  const pxi=box.querySelector('#am-pix');pxi.value=pixKey();pxi.addEventListener('change',()=>{try{localStorage.setItem('am_pixabay_key',pxi.value.trim())}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}ovMemo.clear()});
  /* 42.9p — il test è richiamabile anche dalla Diagnostica immagini (Impostazioni), non solo da Esporta */
  const runImgTest=async()=>{
    const T=async(n,url,cnt,hd)=>{const t0=performance.now();try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),9000);const r=await fetch(url,hd?{signal:ac.signal,headers:hd}:{signal:ac.signal});clearTimeout(to);const j=r.ok?await r.json():null;return (r.ok?'✅ ':'❌ ')+n+' — '+(r.ok?cnt(j)+' risultati':'errore '+r.status)+' ('+Math.round(performance.now()-t0)+' ms)'}catch(e){if(e&&e.name==='AbortError')return '❌ '+n+' — nessuna risposta in 9 s';
      /* 42.9q — distingue «dominio irraggiungibile» (rete, DNS, VPN, blocco annunci) da «raggiungibile ma risposta rifiutata» (limite di richieste, CORS) */
      let reach=false;try{const ac2=new AbortController(),t2=setTimeout(()=>ac2.abort(),6000);await fetch(new URL(url).origin+'/',{mode:'no-cors',signal:ac2.signal});clearTimeout(t2);reach=true}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
      return '❌ '+n+' — '+(reach?'il sito risponde ma la richiesta dati è rifiutata (limite di richieste o intestazioni)':'sito NON raggiungibile da questo dispositivo (rete, DNS, VPN o blocco annunci)')}};
    const lines=await Promise.all([
      T('Wikipedia italiana','https://it.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=Porto+di+Genova&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=300',j=>((j.query||{}).pages||[]).filter(p=>p.thumbnail).length),
      T('Wikimedia Commons','https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrsearch=Porto+di+Genova&gsrlimit=10',j=>Object.keys((j.query||{}).pages||{}).length),
      T('Openverse','https://api.openverse.org/v1/images/?q=genova&page_size=3',j=>(j.results||[]).length),
      pixKey()?T('Pixabay','https://pixabay.com/api/?key='+encodeURIComponent(pixKey())+'&q=porto&lang=it&per_page=3',j=>(j.hits||[]).length):(pixWorker()?T('Pixabay (dal tuo Worker)',pixWorker().u+'/v1/photos?q=porto',j=>(j.hits||[]).length):Promise.resolve('➖ Pixabay — nessuna chiave nel telefono e Worker non configurato'))]);
    /* 42.9r — se Wikipedia fallisce: varianti della stessa richiesta, per capire se è colpa dell'indirizzo, dei parametri o del sito */
    if(/^❌/.test(lines[0]||'')){const nP=j=>Object.keys((j.query||{}).pages||{}).length;
      const more=await Promise.all([
        T('  it.wikipedia · richiesta minima','https://it.wikipedia.org/w/api.php?action=query&format=json&origin=*&titles=Genova',nP),
        T('  it.wikipedia · formatversion=2','https://it.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&titles=Genova&prop=pageimages&piprop=thumbnail&pithumbsize=960',j=>((j.query||{}).pages||[]).length),
        T('  it.wikipedia · REST (riassunto)','https://it.wikipedia.org/api/rest_v1/page/summary/Genova',j=>j&&j.title?1:0),
        T('  it.m.wikipedia (mobile)','https://it.m.wikipedia.org/w/api.php?action=query&format=json&origin=*&titles=Genova',nP),
        T('  en.wikipedia','https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&titles=Genoa',nP)]);
      const W=pixWorker();
      if(W)more.push(await T('  Wikipedia tramite il tuo Worker (rotta /v1/wiki)',W.u+'/v1/wiki?host=it.wikipedia.org&kind=api&action=query&format=json&titles=Genova&prop=pageimages&piprop=thumbnail&pithumbsize=300',nP));
      lines.push('Dettaglio Wikipedia:',...more)}
    /* 42.9l — prova vera del CARICAMENTO di una foto (non solo della ricerca): è il punto in cui falliva (larghezza non ammessa → errore 429) */
    const loadImg=(u,ms)=>new Promise(res=>{const im=new Image(),t0=performance.now(),to=setTimeout(()=>{im.src='';res('nessuna risposta in '+Math.round((ms||9000)/1000)+' s')},ms||9000);im.onload=()=>{clearTimeout(to);res('ok ('+im.naturalWidth+'×'+im.naturalHeight+', '+Math.round(performance.now()-t0)+' ms)')};im.onerror=()=>{clearTimeout(to);res(null)};im.src=u});
    try{const r=await fetch('https://it.wikipedia.org/w/api.php?action=query&format=json&origin=*&titles=Genova&prop=pageimages&piprop=thumbnail&pithumbsize=960');const pg=(((await r.json()).query||{}).pages||[]).find(p=>p.thumbnail);
      if(pg){const u=pg.thumbnail.source,a=await loadImg(fixW(u)),b=THUMB.test(u)?await loadImg(thumbW(u,640)):'(non applicabile)';
        lines.push((a&&a!==null&&/^ok/.test(a)?'✅ ':'❌ ')+'Caricamento foto (larghezza ammessa) — '+(a||'errore'));lines.push((/^ok/.test(b)?'✅ ':'➖ ')+'Prova con 640 px (non ammessa) — '+(b||'rifiutata da Wikimedia'))}
      else lines.push('❌ Caricamento foto — nessuna foto trovata da provare')}
    catch(e){/* 42.9q — Wikipedia irraggiungibile: la prova di caricamento si fa comunque con una foto di Commons (upload.wikimedia.org) */
      try{const r=await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrsearch=Colosseo&gsrlimit=3&prop=imageinfo&iiprop=url&iiurlwidth=960');const pg=Object.values(((await r.json()).query||{}).pages||{}).find(p=>p.imageinfo&&p.imageinfo[0]&&p.imageinfo[0].thumburl);
        if(pg){const a=await loadImg(pg.imageinfo[0].thumburl);lines.push((/^ok/.test(a||'')?'✅ ':'❌ ')+'Caricamento foto da Commons (upload.wikimedia.org) — '+(a||'errore'))}
        else lines.push('❌ Caricamento foto — Commons non ha restituito foto da provare')}
      catch(e2){lines.push('❌ Caricamento foto — Commons non raggiungibile')}}
    return lines.join('\n')};
  window.VSImgDiag.test=runImgTest;
  box.querySelector('#am-img-test').onclick=async()=>{const o=box.querySelector('#am-img-test-out');o.textContent='Provo…';o.textContent=await runImgTest()};
})();
/* 42.9al — il riquadro di caricamento compare SUBITO (prima il capitolo restava vuoto fino a 6 s, il tempo di aspettare il piano AI, e se si passava al pezzo dopo la foto era persa).
   Ai Bambini si aspetta il piano AI al massimo 2,5 s: oltre, si parte con le parole chiave del capitolo (il piano, quando arriva, serve ai pezzi successivi). */
const decorateAt=(anchor,L,title,content,i)=>{try{
  const ph=(anchor&&anchor.isConnected&&on()&&!anchor.dataset.amImg)?sk():null;if(ph)anchor.after(ph);
  return wait(L,document.body.classList.contains('kids-on')?2500:6000).then(()=>{if(ph)ph.remove();
  /* 42.9k — Modalità Bambini: la foto si prende dal punto già preparato per la lezione (intro / capitolo), così compare subito e non si ricerca da zero a ogni pezzetto. */
  const ctx=lctx(L,title,content);
  try{if(ctx&&L&&L.id){const sec=(L.sections||[])[i];
    if(sec&&sec.title&&clean(sec.title).toLowerCase()===clean(title).toLowerCase())ctx.slot='s'+i+'_'+hash(sec.title);
    else if(clean(title).toLowerCase()===clean(L.topic).toLowerCase())ctx.slot='intro';
    if(ctx.slot&&!ctx.L)ctx.L=L}}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}
  return place(anchor,'after',qs(title,L,content,i,true),'',null,ctx,document.body.classList.contains('kids-on'))}).catch(()=>{if(ph)ph.remove()})}catch(_e){window.VSLog&&VSLog.warn('immagini',_e)}};   // 41.14: immagini anche nello studio guidato (Tutor)
/* 41.25 — contesto «largo» per le immagini chieste a voce al prof/Tutor: il termine l'ha già scelto l'utente/l'AI, quindi niente confronto con il testo della lezione né parole in comune nel titolo. Il filtro di sicurezza resta. */
window.AlgorImages={findMap,mapSlotOf,mapPert,fixW,ladder,prepare,resolveSlot,illSvg,looseCtx,place,decorateAt,relevance,mkCtx,lctx,OFF,safety:SAFE,commonsVerdicts,fileOk,decorate,find,forPrint,pfig,waitImgs,visualQueries,qs,aiSubjects,get enabled(){return on()}};
})();
