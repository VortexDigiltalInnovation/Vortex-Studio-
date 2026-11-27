/* Vortex Study v25 — modulo: Immagini nelle lezioni con filtro per minori */
/* Immagini nelle lezioni (v2): Wikipedia it, cache, "cambia immagine", zoom, flashcard, stampa. */
(()=>{
const KEY='am_img_v5',ON='am_img_on',GEN=/^(il testo|introduzione|approfondimento|conclusion|riassunto|in breve|capitolo|premessa)/i;
const on=()=>{try{return localStorage.getItem(ON)!=='0'}catch{return true}};
let cache={};try{cache=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}
const miss=new Map(),inflight=new Map();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const saveCache=()=>{const k=Object.keys(cache);if(k.length>120)k.slice(0,40).forEach(x=>delete cache[x]);try{localStorage.setItem(KEY,JSON.stringify(cache))}catch{}};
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
  const FILE='(^|[^a-z])(nude|nudity|naked|nsfw|porn|sex|sexy|erotic|topless|lingerie|corpse|cadaver|gore|decapitat|hanging|hanged|torture|bloody|dead_?bod|execution|massacre|lynch|snuff)([^a-z]|$)';
  const mk=(r,f='i')=>new RegExp(r,f);
  const rx={expl:mk(EXPL),strict:mk(STRICT),catStrict:mk(CAT_STRICT),file:mk(FILE)};
  const n=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const fname=u=>{try{return decodeURIComponent(String(u).split('/').pop()||'').toLowerCase().replace(/[%\d]/g,'_')}catch{return String(u).toLowerCase()}};
  const level=()=>{try{if(document.body.classList.contains('kids-on'))return'strict';const v=localStorage.getItem('am_img_safe');if(v==='off')return'off';if(v==='strict')return'strict'}catch{}return'std'};
  // c = {title, desc, cats:[...], src}. Restituisce il motivo del blocco oppure null.
  function check(c,lv){lv=lv||level();if(lv==='off')return null;
    const text=n((c.title||'')+' | '+(c.desc||'')),cats=(c.cats||[]).map(n),fn=fname(c.src);
    if(rx.expl.test(text))return'titolo/descrizione';
    if(cats.some(k=>rx.expl.test(k)))return'categoria';
    if(rx.file.test(fn))return'nome del file';
    if(lv==='strict'){if(rx.strict.test(text))return'titolo/descrizione (rigido)';if(cats.some(k=>rx.catStrict.test(k)))return'categoria (rigido)'}
    return null}
  const textOk=(t,lv)=>!check({title:t,cats:[],src:''},lv);
  return{check,textOk,level,rules:{explicit:EXPL,strictExtra:STRICT,categoriesStrict:CAT_STRICT,fileName:FILE}}})();
const BADDESC=/disambiguazione|elenco|lista di|cronologia|categoria|voce di servizio/i,BADTITLE=/^(elenco|lista|cronologia|categoria|wikipedia|portale)\b/i;
const okImg=p=>p.thumbnail&&p.thumbnail.source&&!SAFE.check({title:p.title,desc:p.description,cats:(p.categories||[]).map(c=>c.title),src:p.thumbnail.source})&&!/\.(svg|gif|tiff?)(\.png)?(\/|$|\?)/i.test(p.thumbnail.source)&&(p.thumbnail.width||999)>=180&&!BADDESC.test(p.description||'')&&!BADTITLE.test(p.title||'');
const rank=(q,p)=>{const qt=norm(q).split(' ').filter(w=>w.length>2),tt=norm(p.title).split(' ');if(!qt.length)return 0;return qt.filter(w=>tt.some(x=>stem(x)===stem(w))).length/qt.length};
async function api(qs){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),7000);try{const r=await fetch('https://it.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=pageimages|description|categories&cllimit=max&clshow=!hidden&piprop=thumbnail|name&pithumbsize=640&'+qs,{signal:ac.signal});if(!r.ok)throw 0;return((await r.json()).query||{}).pages||[]}finally{clearTimeout(to)}}
const cc=new Map();
const strip=h=>String(h||'').replace(/<[^>]*>/g,' ').replace(/&[a-z#0-9]+;/gi,' ');
const fkey=f=>String(f||'').replace(/ /g,'_');
async function commonsVerdicts(files,lv){
  if(lv==='off')return;
  const need=[...new Set(files.filter(Boolean).map(fkey))].filter(f=>!cc.has(lv+'|'+f));
  for(let k=0;k<need.length;k+=20){
    const batch=need.slice(k,k+20),ac=new AbortController(),to=setTimeout(()=>ac.abort(),7000);
    try{
      const url='https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=categories|imageinfo&cllimit=max&iiprop=extmetadata&iiextmetadatafilter=ImageDescription|ObjectName|Categories&titles='+batch.map(f=>encodeURIComponent('File:'+f)).join('%7C');
      const r=await fetch(url,{signal:ac.signal});if(!r.ok)throw 0;
      ((await r.json()).query||{}).pages.forEach(p=>{
        const key=fkey(String(p.title||'').replace(/^[^:]+:/,'')),md=(p.imageinfo&&p.imageinfo[0]&&p.imageinfo[0].extmetadata)||{};
        const cats=(p.categories||[]).map(c=>String(c.title).replace(/^[^:]+:/,'')).concat(String((md.Categories||{}).value||'').split('|'));
        const why=SAFE.check({title:(md.ObjectName||{}).value,desc:strip((md.ImageDescription||{}).value),cats,src:key},lv);
        cc.set(lv+'|'+key,{ok:!why,why});
      });
    }catch{}finally{clearTimeout(to)}
  }
}
const fileOk=(f,lv)=>{if(lv==='off')return true;const v=cc.get(lv+'|'+fkey(f));if(v)return v.ok;return lv!=='strict'};
async function wiki(q){
  const key=SAFE.level()+'|'+q.toLowerCase();if(cache[key])return cache[key];if(miss.has(key)&&Date.now()-miss.get(key)<600000)return null;
  if(inflight.has(key))return inflight.get(key);
  const p=(async()=>{try{
    const [ex,se]=await Promise.all([api('redirects=1&titles='+encodeURIComponent(q)).catch(()=>[]),api('generator=search&gsrnamespace=0&gsrlimit=10&pilimit=10&gsrsearch='+encodeURIComponent(q)).catch(()=>[])]);
    const exact=ex.filter(p=>!p.missing&&okImg(p)).map(p=>({src:p.thumbnail.source,title:p.title,file:p.pageimage}));
    const found=se.filter(okImg).map(p=>({p,r:rank(q,p)})).filter(x=>x.r>=0.5).sort((a,b)=>b.r-a.r||a.p.index-b.p.index).map(x=>({src:x.p.thumbnail.source,title:x.p.title,file:x.p.pageimage}));
    const seen=new Set(),cand=[...exact,...found].filter(x=>!seen.has(x.src)&&seen.add(x.src)).slice(0,8);
    const lv=SAFE.level();await commonsVerdicts(cand.map(x=>x.file),lv);
    const list=cand.filter(x=>fileOk(x.file,lv)).slice(0,5);
    if(!list.length){miss.set(key,Date.now());return null}
    const v={list,i:0};cache[key]=v;saveCache();return v;
  }catch{miss.set(key,Date.now());return null}finally{inflight.delete(key)}})();
  inflight.set(key,p);return p;
}
async function find(list,from=0){for(let k=from;k<list.length;k++){const c=clean(list[k]);if(c.length<3)continue;const r=await wiki(c);if(r)return{entry:r,qi:k}}return null}
const cur=e=>e.list[Math.min(e.i,e.list.length-1)];
function fig(res,queries,cls=''){
  let{entry,qi}=res;const f=document.createElement('figure');f.className='am-fig '+cls;
  const draw=()=>{const v=cur(entry);if(!/^https:\/\/upload\.wikimedia\.org\//.test(v.src)){f.remove();return}f.innerHTML=`<img loading="lazy" alt="${esc(v.title)}" src="${esc(v.src)}"><figcaption>${esc(v.title)} · Wikipedia</figcaption><button type="button" class="am-swap" title="Cambia immagine" aria-label="Cambia immagine">🔄</button>`;f.querySelector('img').onerror=()=>swap(true)};
  let busy=false;
  async function swap(auto){if(busy)return;busy=true;
    if(entry.list.length>1){entry.i=(entry.i+1)%entry.list.length;saveCache();draw()}
    else{const n=await find(queries,qi+1);if(n){entry=n.entry;qi=n.qi;draw()}else if(!auto){f.querySelector('.am-swap').textContent='✖';setTimeout(()=>{const b=f.querySelector('.am-swap');b&&(b.textContent='🔄')},900)}else f.remove()}
    busy=false}
  f.addEventListener('click',e=>{if(e.target.closest('.am-swap')){e.stopPropagation();swap(false)}});
  draw();return f}
const sk=()=>{const f=document.createElement('figure');f.className='am-fig am-sk';return f};
async function place(anchor,mode,queries,cls,after){
  if(!on()||!anchor||anchor.dataset.amImg)return;anchor.dataset.amImg='1';
  const s=sk();mode==='after'?anchor.after(s):anchor.prepend(s);
  const r=await find(queries);if(!s.isConnected)return;
  if(r){s.replaceWith(fig(r,queries,cls));after&&after()}else s.remove();
}
const L_=()=>{try{return window.AlgorScanner.getLessons()}catch{return[]}};
const lessonFor=txt=>{const t=clean(txt).toLowerCase();const m=x=>clean(x).toLowerCase();return L_().find(l=>(l.sections||[]).some(s=>m(s.title)===t)||(l.keyTerms||[]).some(k=>m(k.term)===t)||(l.anecdotes||[]).concat(l.curiosities||[]).some(a=>m(a.title)===t))||window.AlgorScanner.current||null};
const subj=l=>{try{return window.AlgorScanner.SUBJECTS[l.subject].name}catch{return''}};
const STOP=new Set('il lo la i gli le un uno una di del dello della dei degli delle a al allo alla ai agli alle da dal dallo dalla dai dagli dalle in nel nello nella nei negli nelle con su sul sullo sulla sui sugli sulle per tra fra e ed o ma che chi cui non si come quando dove anche più molto era erano fu furono è sono hanno ha aveva avevano essere stato stata stati state questo questa questi queste quello quella loro suo sua suoi sue ogni tutti tutte tutto dopo prima durante molti molte alcuni alcune così poi quale quali fatto fatti parte parti modo anni anno cosa cose chiamato chiamata grande grandi piccolo nuovo nuova primo prima dentro fuori sotto sopra vicino lungo oggi allora ancora sempre mai'.split(' '));
const VERB=/(are|ere|ire|ato|ata|ati|ate|ito|ita|iti|ite|uto|uta|uti|ono|ano|ava|avano|eva|evano|iva|ivano|arono|erono|irono|endo|ando|mente|issimo|zione)$/;
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
function visualQueries(title,L,content){
  const txt=clean(title)+'. '+String(content||''),out=[];const add=x=>{x=clean(x);if(x.length>=3&&!out.some(o=>o.toLowerCase()===x.toLowerCase()))out.push(x)};
  const t=clean(title);if(t&&!GEN.test(t)&&t.split(' ').length<=3)add(t);
  (L&&L.keyTerms||[]).map(k=>clean(k.term)).filter(k=>k&&txt.toLowerCase().includes(k.toLowerCase())).sort((a,b)=>b.length-a.length).slice(0,2).forEach(add);
  const props=new Map();txt.split(/(?<=[.!?])\s+/).forEach(s=>{const w=s.split(/\s+/);let run=[];const flush=()=>{if(run.length){const p=run.join(' ');props.set(p,(props.get(p)||0)+1)}run=[]};w.forEach((x,i)=>{const m=x.replace(/[.,;:!?()"«»]/g,'');if(i>0&&/^[A-ZÀ-Ý][\wà-ÿ'’-]{2,}$/.test(m)&&!STOP.has(m.toLowerCase()))run.push(m);else flush()});flush()});
  [...props].sort((a,b)=>b[1]*b[0].length-a[1]*a[0].length).slice(0,2).forEach(x=>add(x[0]));
  const fr=new Map();txt.toLowerCase().replace(/[^a-zà-ÿ ]/g,' ').split(/\s+/).forEach(w=>{if(w.length>=5&&!STOP.has(w)&&!VERB.test(w))fr.set(w,(fr.get(w)||0)+1)});
  [...fr].filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length).slice(0,2).forEach(x=>add(cap1(x[0])));
  return out.slice(0,6)}
const aiCache={};
async function aiSubjects(L){
  if(!L||!L.id)return null;if(aiCache[L.id])return aiCache[L.id];
  const ck='am_img_ai_'+L.id;try{const c=JSON.parse(localStorage.getItem(ck)||'null');if(c){aiCache[L.id]=c;return c}}catch{}
  let k=null;try{k=window.AlgorAI.effectiveKey();if(!k||window.AlgorAI.isFree(k))return null}catch{return null}
  const secs=(L.sections||[]).filter(s=>!s.extra||true).map((s,i)=>(i+1)+') '+s.title+': '+String(s.content||'').slice(0,220)).join('\n');
  const prompt='Devo mostrare delle foto a un bambino per aiutarlo a ricordare una lezione. Scegli SOLO soggetti adatti ai minori: niente nudo, sesso, violenza, morte, armi, droghe, immagini che possano spaventare. Per ogni capitolo indica 2 soggetti concreti e fotografabili (luogo, monumento, oggetto, animale, pianta, persona storica, fenomeno naturale), scritti come titolo di una pagina di Wikipedia in italiano (es. "Piramide di Giza", "Geroglifici egizi", "Fotosintesi clorofilliana"). Evita concetti astratti e parole generiche. Argomento: '+L.topic+'. Introduzione: '+(L.intro||'').slice(0,200)+'\nCapitoli:\n'+secs+'\nRestituisci SOLO JSON: {"intro":["soggetto","soggetto"],"chapters":[["soggetto","soggetto"], ...un elemento per capitolo, nello stesso ordine]}';
  try{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key='+encodeURIComponent(k),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:0.2}})});
    if(!r.ok)return null;const j=await r.json(),raw=j.candidates[0].content.parts[0].text.replace(/^\s*```(?:json)?|```\s*$/g,'').trim(),v=JSON.parse(raw);
    const ok=a=>Array.isArray(a)?a.map(x=>clean(x)).filter(x=>x.length>=3&&x.length<60&&SAFE.textOk(x,'strict')).slice(0,2):[];
    const res={intro:ok(v.intro),chapters:(v.chapters||[]).map(ok)};aiCache[L.id]=res;try{localStorage.setItem(ck,JSON.stringify(res))}catch{}return res}catch{return null}}
const qs=(title,L,content,i)=>{const secs=(L&&L.sections)||[],t=clean(title);
  if(i==null){i=secs.findIndex(s=>clean(s.title).toLowerCase()===t.toLowerCase());if(i>=0&&content==null)content=secs[i].content}
  const ai=L&&aiCache[L.id],pre=ai?((i>=0?(ai.chapters||[])[i]:ai.intro)||[]):[];
  return [...pre,...visualQueries(GEN.test(t)?'':t,L,content),clean(L&&L.topic)].filter((x,idx,a)=>x&&a.indexOf(x)===idx)}
// Lezione normale
async function decorate(L){
  const pane=document.getElementById('pane-lesson');if(!pane||!L)return;
  pane.querySelectorAll('.am-fig').forEach(x=>x.remove());pane.querySelectorAll('[data-am-img]').forEach(x=>delete x.dataset.amImg);
  await Promise.race([aiSubjects(L).catch(()=>null),new Promise(r=>setTimeout(r,4000))]);if(!document.getElementById('modal-lesson').classList.contains('open'))return;{const ai=aiCache[L.id];place(pane.querySelector('.lesson-intro'),'after',[...((ai&&ai.intro)||[]),L.topic,L.topic+' '+subj(L)])}
  pane.querySelectorAll('.lesson-section').forEach((el,i)=>{const s=(L.sections||[])[i],h=el.querySelector('h3');if(s&&h&&h.querySelector('.num'))place(h,'after',qs(s.title,L,s.content,i))});
}
addEventListener('am:lesson-open',e=>decorate(e.detail));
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
    const q=qs(title,L);if(term){q.unshift(title+' '+subj(L));q.unshift(title)}
    place(anchor,'after',q,cls);
  });
}).observe(km,{childList:true,subtree:true});
// Flashcard (Studio): immagine sul retro
const ss=document.getElementById('srs-session');
const cardLesson=front=>{const f=clean(front).toLowerCase();const m=front.match(/«(.+?)»/);const term=m?m[1]:null;
  const L=L_().find(l=>(term&&(l.keyTerms||[]).some(k=>k.term===term))||(l.quiz||[]).some(q=>clean((q.question||'').replace(/^Completa:\s*/,'')).toLowerCase()===f));return{L,term}};
function decCard(root){
  if(!on())return;root.querySelectorAll('.flip-card:not([data-am])').forEach(c=>{c.dataset.am='1';
    const front=(c.querySelector('.flip-front .ff-text')||{}).textContent||'',back=c.querySelector('.flip-back');if(!back)return;
    const{L,term}=cardLesson(front);const q=term?[term,term+(L?' '+subj(L):''),L&&L.topic]:[L&&L.topic];
    place(back.querySelector('.ff-tag'),'after',q.filter(Boolean),'',()=>c.classList.add('am-has'));
  })}
if(ss)new MutationObserver(()=>decCard(ss)).observe(ss,{childList:true,subtree:true});
// Ripasso Modalità Bambini: immagine quando si gira la carta
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('#kr-card');if(!c||!on())return;
  setTimeout(()=>{const face=document.getElementById('kr-face');if(!face||c.dataset.am)return;c.dataset.am='1';
    const front=c.dataset.front||'';const L=window.AlgorScanner.current;const lessons=L_();
    const txt=face.textContent;const l=lessons.find(x=>(x.keyTerms||[]).some(k=>k.definition===txt||txt.startsWith(k.definition)))||lessons.find(x=>(x.quiz||[]).some(q=>(q.options||[])[q.answer]&&txt.startsWith(q.options[q.answer])))||L;
    const k=l&&(l.keyTerms||[]).find(k=>k.definition===txt||txt.startsWith(k.definition));
    const q=[k&&k.term+' '+subj(l),k&&k.term,l&&l.topic].filter(Boolean);if(q.length)place(face,'after',q);},40)});
// Stampa: immagini precaricate
async function forPrint(L){
  if(!on())return null;const out={topic:null,sec:[]};const get=async qq=>{const r=await find(qq);return r?cur(r.entry):null};
  const jobs=[get([L.topic]).then(v=>{out.topic=v}),...(L.sections||[]).map((s,i)=>get(qs(s.title,L,s.content,i)).then(v=>{out.sec[i]=v}))];
  await Promise.race([Promise.all(jobs),new Promise(r=>setTimeout(r,6500))]);return out}
const pfig=v=>v&&/^https:\/\/upload\.wikimedia\.org\//.test(v.src)?`<figure><img src="${esc(v.src)}" alt="${esc(v.title)}"><figcaption>${esc(v.title)} · Wikipedia</figcaption></figure>`:'';
async function waitImgs(root){const im=[...root.querySelectorAll('img')];await Promise.race([Promise.all(im.map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))])}
// Zoom
const lb=document.createElement('div');lb.id='am-lightbox';lb.innerHTML='<img alt="">';document.body.appendChild(lb);
lb.onclick=()=>lb.classList.remove('open');
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.am-swap'))return;const f=e.target.closest&&e.target.closest('.am-fig:not(.am-sk)');if(f&&!f.closest('.flip-back')){lb.firstChild.src=f.querySelector('img').src;lb.classList.add('open')}});
// Interruttore nell'intestazione della lezione (comodo con il pollice)
const hd=document.querySelector('#modal-lesson .lesson-hero'),cl=hd&&hd.querySelector('.lh-close');
if(hd&&cl){const b=document.createElement('button');b.type='button';b.id='lesson-img-toggle';b.className='am-hdr-toggle';b.title='Mostra o nascondi le immagini';b.setAttribute('aria-label','Mostra o nascondi le immagini');b.textContent='🖼️';
  const lab=()=>{b.classList.toggle('off',!on());b.setAttribute('aria-pressed',on())};lab();
  b.onclick=()=>{try{localStorage.setItem(ON,on()?'0':'1')}catch{}lab();const L=window.AlgorScanner.current;if(!on())document.querySelectorAll('.am-fig').forEach(x=>x.remove());else if(L)decorate(L)};
  cl.before(b)}
(function(){const exb=document.querySelector('#modal-export .modal-body');if(!exb)return;
  const box=document.createElement('div');box.className='form-group';box.style.cssText='background:#ecfdf5;padding:12px;border-radius:10px;border:1px solid #a7f3d0;';
  box.innerHTML='<label style="color:#065f46;" for="am-img-safe">Filtro immagini per minori</label><select id="am-img-safe" class="form-control"><option value="std">Standard: niente nudità, violenza esplicita, droghe (consigliato)</option><option value="strict">Rigido: toglie anche guerre, stragi, armi, incidenti</option><option value="off">Disattivato (solo per adulti)</option></select><p class="hint-text" style="margin:8px 0 0">Ogni immagine viene controllata prima di mostrarla: titolo, descrizione e categorie su Wikipedia e su Wikimedia Commons. In Modalità Bambini il filtro è sempre rigido.</p>';
  exb.insertBefore(box,exb.children[3]||null);
  const sel=box.querySelector('select');try{sel.value=localStorage.getItem('am_img_safe')||'std'}catch{}
  sel.addEventListener('change',()=>{try{localStorage.setItem('am_img_safe',sel.value)}catch{}document.querySelectorAll('.am-fig').forEach(x=>x.remove());
    const L=window.AlgorScanner&&window.AlgorScanner.current;if(L&&document.getElementById('modal-lesson').classList.contains('open')&&on())decorate(L)})})();
window.AlgorImages={safety:SAFE,commonsVerdicts,fileOk,decorate,find,forPrint,pfig,waitImgs,visualQueries,qs,aiSubjects,get enabled(){return on()}};
})();
