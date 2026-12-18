/* Vortex Study v25 — modulo: AI potenziata e voce (AI naturale e voci del telefono) */
/* AlgorNext: AI potenziata, voce migliore, avatar unico, passaggio Bambini/Adulti dal logo, grafica futuristica */
(()=>{
const $=id=>document.getElementById(id),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const kidsOn=()=>document.body.classList.contains('kids-on');
const realKey=()=>{try{const k=window.AlgorAI.effectiveKey();return k&&!window.AlgorAI.isFree(k)?k:null}catch{return null}};
/* ---------- 1. AI: modelli aggiornati, ripetizioni, ripiego, regole di qualità ---------- */
const MODELS=['gemini-3.8-flash','gemini-3.6-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-2.5-flash','gemini-2.5-flash-lite'],TTS=['gemini-3.1-flash-tts-preview'];   // v40.1: ID riportato nella documentazione Google (ai.google.dev, «speech generation», interactions); 'gemini-3.8-flash-tts' non risulta documentato. Se Google cambia nome, la voce ripiega sul telefono.
const BASE='[Regole di qualità] Scrivi in italiano corretto e naturale. Sii accurato: non inventare date, nomi o fatti; se non sei certo di un dato, resta generico. Rispetta esattamente il formato di output richiesto.';
const KIDS='[Stile] Chi studia è un bambino di 8-11 anni, anche con difficoltà di attenzione: frasi brevi, parole semplici, un solo concetto alla volta, esempi concreti della vita di ogni giorno, tono caldo e incoraggiante, mai colpevolizzante.';
function augment(j){
  const cs=j.contents||[];const p=cs[0]&&cs[0].parts;if(!p)return;
  const hasImg=cs.some(c=>(c.parts||[]).some(x=>x.inline_data||x.inlineData)),t=p.find(x=>typeof x.text==='string');
  if(!t||hasImg||t.text.includes('[Regole di qualità]')||/trascri|ocr\b|correggi gli errori di lettura/i.test(t.text))return;
  t.text=BASE+(kidsOn()?'\n'+KIDS:'')+'\n\n'+t.text;
}
const baseFetch=window.fetch.bind(window);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* I modelli nuovi possono restituire più parti (anche "pensieri"): unisco il testo vero in parts[0] e, se serve JSON, lo controllo */
async function checkRes(r,wantJson){
  let j;try{j=await r.clone().json()}catch{return{res:r,ok:false}}
  const c=j&&j.candidates&&j.candidates[0],parts=c&&c.content&&c.content.parts;if(!parts)return{res:r,ok:false};
  const txt=parts.filter(p=>typeof p.text==='string'&&!p.thought).map(p=>p.text).join('');if(!txt.trim())return{res:r,ok:false};
  if(wantJson){try{JSON.parse(txt.replace(/^\s*```(?:json)?|```\s*$/g,'').trim())}catch{return{res:r,ok:false}}}
  if(parts.length===1&&parts[0].text===txt)return{res:r,ok:true};
  j.candidates[0].content.parts=[{text:txt}];return{res:new Response(JSON.stringify(j),{status:200,headers:{'Content-Type':'application/json'}}),ok:true}}
window.fetch=async function(input,init){
  const url=typeof input==='string'?input:(input&&input.url)||'';
  const m=url.match(/generativelanguage\.googleapis\.com\/[^?]*\/models\/([^:?]+):generateContent/);
  if(/\/interactions/.test(url))return baseFetch(input,init);
  if(!m||(init&&init.__am))return baseFetch(input,init);
  const key=(url.match(/[?&]key=([^&]+)/)||[])[1];let free=false;try{free=window.AlgorAI.isFree(decodeURIComponent(key||''))}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
  const isTts=/tts/.test(m[1]);let body=init&&init.body,wantJson=false;
  if(typeof body==='string'&&!isTts){try{const j=JSON.parse(body);wantJson=!!(j.generationConfig&&j.generationConfig.responseMimeType==='application/json');augment(j);body=JSON.stringify(j)}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}}
  const opt=Object.assign({},init,{body});
  if(free)return baseFetch(url,opt);
  const saved=ls('am_gem_model'),chain=isTts?TTS:(saved&&MODELS.includes(saved)?[saved,...MODELS.filter(x=>x!==saved)]:MODELS);
  let last=null,soft=null;
  for(let i=0;i<chain.length;i++){
    const ac=new AbortController(),to=setTimeout(()=>ac.abort(),isTts?45000:80000);
    if(init&&init.signal){if(init.signal.aborted)ac.abort();else init.signal.addEventListener('abort',()=>ac.abort())}
    try{
      const r=await baseFetch(url.replace(m[1],chain[i]),Object.assign({},opt,{signal:ac.signal}));clearTimeout(to);
      if(r.ok){if(isTts){return r}const c=await checkRes(r,wantJson);if(c.ok){ls('am_gem_model',chain[i]);return c.res}soft=soft||c.res;continue}
      last=r;let txt='';try{txt=await r.clone().text()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
      if(r.status===401||/API_KEY_INVALID|API key not valid|API key expired/i.test(txt))return r;
      if(r.status===429||r.status>=500)await sleep(600*(i+1));
    }catch(e){clearTimeout(to);if(init&&init.signal&&init.signal.aborted)throw e;await sleep(400)}
  }
  if(soft)return soft;
  if(!isTts&&window.AlgorAI&&window.AlgorAI.config&&!['local','gemini'].includes(window.AlgorAI.config.provider)){
    try{const r=await baseFetch(url.replace(/([?&])key=[^&]+/,'$1key=algormind-free-ai'),opt);if(r.ok)return r}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
  }
  if(last)return last;throw new Error('Rete non raggiungibile');
};
/* ---------- 2. Voce ---------- */
const VS={voice:ls('am_voice')||'',rate:+(ls('am_vrate')||1),ai:ls('am_vai')==='1'};
const sv=()=>{ls('am_voice',VS.voice);ls('am_vrate',VS.rate);ls('am_vai',VS.ai?'1':'0')};
const ORD=['','primo','secondo','terzo','quarto','quinto','sesto','settimo','ottavo','nono','decimo','undicesimo','dodicesimo','tredicesimo','quattordicesimo','quindicesimo','sedicesimo','diciassettesimo','diciottesimo','diciannovesimo','ventesimo','ventunesimo'];
const rom=s=>{const v={I:1,V:5,X:10};let n=0;for(let i=0;i<s.length;i++){const a=v[s[i]],b=v[s[i+1]]||0;n+=a<b?-a:a}return n};
function prep(t){return String(t||'')
 .replace(/[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu,' ')
 .replace(/[*_#`~|]+/g,' ').replace(/[«»“”]/g,'"').replace(/\s*[–—]\s*/g,', ')
 .replace(/\b([IVX]{1,5})\s+(secolo|sec\.)/g,(a,r,w)=>{const n=rom(r);return ORD[n]?ORD[n]+' secolo':a})
 .replace(/\bH₂O\b/g,'acqua').replace(/\bCO₂\b/g,'anidride carbonica').replace(/\bO₂\b/g,'ossigeno')
 .replace(/\ba\.\s?C\./g,'avanti Cristo').replace(/\bd\.\s?C\./g,'dopo Cristo').replace(/\bes\.\s/gi,'ad esempio ').replace(/\becc\./gi,'eccetera').replace(/\bpag\.\s?(\d)/gi,'pagina $1')
 .replace(/(\d)\s?%/g,'$1 per cento').replace(/(\d)\s?°\s?C\b/g,'$1 gradi').replace(/(\d)\s?km\b/g,'$1 chilometri').replace(/(\d)\s?cm\b/g,'$1 centimetri').replace(/(\d)\s?kg\b/g,'$1 chilogrammi')
 .replace(/\s*\n+\s*/g,'. ').replace(/\.\s*\./g,'.').replace(/\s{2,}/g,' ').trim()}
function split(t,max){const out=[];let cur='';t.split(/(?<=[.!?;:])\s+/).forEach(s=>{if((cur+' '+s).length>max&&cur){out.push(cur);cur=s}else cur=cur?cur+' '+s:s});if(cur)out.push(cur);
 return out.flatMap(c=>{if(c.length<=max+60)return[c];const a=[];let x='';c.split(/,\s+/).forEach(p=>{if((x+', '+p).length>max&&x){a.push(x);x=p}else x=x?x+', '+p:p});if(x)a.push(x);return a})}
const score=v=>{const n=(v.name||'')+' '+(v.voiceURI||'');if(!/^it/i.test(v.lang||''))return -1;let s=100;
 if(/natural|neural|online/i.test(n))s+=60;if(/network|wavenet|studio/i.test(n))s+=55;if(/embedded|local|-x-\w+-local/i.test(n)&&!/network/i.test(n))s-=10;if(/premium|enhanced|migliorata|potenziata/i.test(n))s+=45;if(/google/i.test(n))s+=30;if(/siri/i.test(n))s+=25;if(/elsa|isabella|alice|federica|paola|luca|diego/i.test(n))s+=8;if(/compact/i.test(n))s-=15;if(v.localService)s+=3;return s};
const itVoices=()=>{try{return speechSynthesis.getVoices().filter(v=>score(v)>=0).sort((a,b)=>score(b)-score(a))}catch{return[]}};
const pickVoice=()=>{const vs=itVoices();return vs.find(v=>v.voiceURI===VS.voice||v.name===VS.voice)||vs[0]||null};
let aiTok=0,aiSrc=null,aiCtx=null,aiBad=0;const aiCache=new Map();
function stopAI(){aiTok++;try{aiSrc&&aiSrc.stop()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}aiSrc=null}
// Modelli TTS di Gemini (documentati: gemini-2.5-flash-preview-tts). Si prova il primo che risponde e si ricorda quale.
const TTS_MODELS=[TTS[0]];   // la scelta/ripiego tra i modelli la fa il gestore di rete qui sopra
window.__amTts={ok:false,model:'',err:'',tried:[]};
async function aiChunk(text){
  if(aiCache.has(text))return aiCache.get(text);const k=realKey();if(!k)throw new Error('nokey');
  const style=kidsOn()?'calmo, chiaro e incoraggiante, adatto a un bambino':'naturale, chiaro e ben scandito';
  const voiceName=kidsOn()?'Kore':'Aoede',tried=[];let j=null,lastErr='';
  try{
    const r=await window.fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':k,'Api-Revision':'2026-05-20'},body:JSON.stringify({model:TTS_MODELS[0],input:[{type:'user_input',content:[{type:'text',text}]}],response_format:{type:'audio',mime_type:'audio/wav',sample_rate:24000},generation_config:{speech_config:[{voice:voiceName}]},speech_metadata:{style}})});
    if(r.ok){j=await r.json();window.__amTts.model=TTS_MODELS[0]}
    else{let msg='';try{msg=((await r.json()).error||{}).message||''}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}lastErr=r.status+(msg?' '+msg.slice(0,120):'');tried.push(lastErr)}
  }catch(e){lastErr='rete: '+(e&&e.message||e);tried.push(lastErr)}
  window.__amTts.tried=tried;
  if(!j){window.__amTts.ok=false;window.__amTts.err=lastErr||'nessuna risposta';throw new Error('tts '+(lastErr||'?'))}
  const data=j.steps&&j.steps.filter(x=>x.type==='model_output').flatMap(x=>x.content||[]).filter(x=>x.type==='audio').pop();
  const b64=(data&&data.data)||(j.output_audio&&j.output_audio.data);   // v40.1: la documentazione indica anche output_audio.data
  if(!b64){window.__amTts.ok=false;window.__amTts.err='risposta senza audio';throw new Error('no audio')}
  window.__amTts.ok=true;window.__amTts.err='';
  const bin=atob(b64),f=new Float32Array(bin.length>>1);
  for(let i=0;i<f.length;i++){let s=bin.charCodeAt(2*i)|(bin.charCodeAt(2*i+1)<<8);if(s>=32768)s-=65536;f[i]=s/32768}
  const v={f,rate:24000};aiCache.set(text,v);if(aiCache.size>25)aiCache.delete(aiCache.keys().next().value);return v}
async function playAI(chunks,u,fallback){
  const tok=++aiTok;aiCtx=aiCtx||new (window.AudioContext||window.webkitAudioContext)();try{await aiCtx.resume()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
  let started=false,next=aiChunk(chunks[0]);
  for(let i=0;i<chunks.length;i++){
    let a;try{a=await next}catch(e){if(tok!==aiTok)return;aiBad=Date.now();fallback(chunks.slice(i));return}
    if(tok!==aiTok)return;if(i+1<chunks.length)next=aiChunk(chunks[i+1]);next&&next.catch&&next.catch(()=>{});
    if(!started){started=true;u.onstart&&u.onstart({})}
    await new Promise(res=>{const b=aiCtx.createBuffer(1,a.f.length,a.rate);b.copyToChannel(a.f,0);const s=aiCtx.createBufferSource();s.buffer=b;s.playbackRate.value=Math.min(1.25,Math.max(.8,(u.rate||1)*VS.rate));s.connect(aiCtx.destination);s.onended=res;aiSrc=s;s.start()});
    if(tok!==aiTok)return}
  u.onend&&u.onend({})}
window.AlgorVoiceAI={
  playing:()=>window.__aiOn===true||(aiSrc!==null&&Date.now()-aiBad>0),
  paused:()=>{try{return window.__aiPaused===true||(aiCtx&&aiCtx.state==='suspended')}catch{return false}},
  pause:()=>{try{window.__aiPaused=true;aiCtx&&aiCtx.suspend()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}},
  resume:()=>{try{window.__aiPaused=false;aiCtx&&aiCtx.resume()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}},
  stop:()=>{window.__aiPlaying=false;window.__aiPaused=false;stopAI();try{aiCtx&&aiCtx.close()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}aiCtx=null}
};
/* 1.0.36 — Voce del server (Groq Orpheus) per i testi in INGLESE. Orpheus non legge l'italiano: l'italiano resta come prima (voce AI Gemini o del telefono).
   Se il server non risponde si ripiega sulla voce del telefono. */
const srvReady=()=>{try{return !!(window.AlgorAI&&window.AlgorAI.speakReady&&window.AlgorAI.speakReady())}catch{return false}};
const srvCache=new Map();
async function fetchSrv(text){
  if(srvCache.has(text))return srvCache.get(text);
  const ab=await window.AlgorAI.speak(text,ls('am_ttsvoice')||(kidsOn()?'hannah':'autumn'));
  const buf=await aiCtx.decodeAudioData(ab.slice(0));
  srvCache.set(text,buf);if(srvCache.size>25)srvCache.delete(srvCache.keys().next().value);return buf}
function playServer(u,self,oSpeak,oCancel){
  const text=prep(u.text);if(!text)return false;
  const chs=split(text,190).map(c=>c.slice(0,200));
  const tok=++aiTok;oCancel.call(self);
  (async()=>{
    let started=false;
    const fallback=rest=>{const x=new SpeechSynthesisUtterance(rest.join(' '));x.__am=1;x.lang=u.lang||'en-US';x.rate=u.rate||1;x.onend=e=>u.onend&&u.onend(e);x.onerror=e=>u.onerror&&u.onerror(e);if(!started){started=true;u.onstart&&u.onstart({})}oSpeak.call(self,x)};
    try{
      aiCtx=aiCtx||new (window.AudioContext||window.webkitAudioContext)();
      try{await aiCtx.resume()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
      let next=fetchSrv(chs[0]);
      for(let i=0;i<chs.length;i++){
        let buf;try{buf=await next}catch(e){if(tok!==aiTok)return;fallback(chs.slice(i));return}
        if(tok!==aiTok)return;
        if(i+1<chs.length){next=fetchSrv(chs[i+1]);next.catch(()=>{})}
        if(!started){started=true;u.onstart&&u.onstart({})}
        await new Promise(res=>{const s=aiCtx.createBufferSource();s.buffer=buf;s.playbackRate.value=Math.min(1.25,Math.max(.8,(u.rate||1)*VS.rate));s.connect(aiCtx.destination);s.onended=res;aiSrc=s;s.start()});
        if(tok!==aiTok)return}
      aiSrc=null;u.onend&&u.onend({})
    }catch(e){if(tok!==aiTok)return;fallback(chs)}
  })();
  return true}
if(typeof SpeechSynthesis!=='undefined'&&window.speechSynthesis&&window.SpeechSynthesisUtterance){
  const P=SpeechSynthesis.prototype,oSpeak=P.speak,oCancel=P.cancel;
  P.cancel=function(){stopAI();return oCancel.call(this)};
  P.speak=function(u){
    if(u&&!u.__am&&/^en/i.test(u.lang||'')&&srvReady()&&playServer(u,this,oSpeak,oCancel))return;
    if(!u||u.__am||(u.lang&&!/^it/i.test(u.lang)))return oSpeak.call(this,u);
    const text=prep(u.text);if(!text)return oSpeak.call(this,u);
    const kid=kidsOn(),self=this;
    const nat=(chs)=>{const v=pickVoice();chs.forEach((c,i)=>{const x=new SpeechSynthesisUtterance(c);x.__am=1;x.lang=u.lang||'it-IT';try{if(v)x.voice=v}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
      x.rate=Math.min(1.5,Math.max(.6,(u.rate||1)*VS.rate*(kid?.95:1)));x.pitch=(u.pitch||1)*(kid?1.06:1);x.volume=u.volume==null?1:u.volume;
      if(i===0&&nat.first)x.onstart=e=>u.onstart&&u.onstart(e);if(i===chs.length-1)x.onend=e=>u.onend&&u.onend(e);x.onerror=e=>{if(e&&(e.error==='canceled'||e.error==='interrupted'))return;u.onerror&&u.onerror(e)};
      oSpeak.call(self,x)})};
    if(VS.ai&&realKey()&&Date.now()-aiBad>300000){oCancel.call(this);const chs=split(text,420);let fb=false;
      playAI(chs,u,rest=>{if(fb)return;fb=true;nat.first=0;u.onstart&&u.onstart({});nat(split(rest.join(' '),190))});return}
    nat.first=1;nat(split(text,190));
  };
}
/* ---------- 3. Avatar unico + passaggio Bambini/Adulti ---------- */
const face=()=>{try{return window.AlgorKids.buddyFace()}catch{return'🥚'}};
function applyAvatar(){const f=face();
  window.AlgorBuddy3D&&window.AlgorBuddy3D.refresh();
  const st=document.querySelector('.tutor-avatar-stage');if(st&&!st.querySelector('.am-buddy')){const b=document.createElement('span');b.className='am-buddy';st.appendChild(b)}
  const lg=document.querySelector('.brand-logo');if(lg&&!lg.querySelector('.am-buddy')){lg.classList.add('am-logo');lg.title='Tocca per passare alla Modalità Bambini';const b=document.createElement('span');b.className='am-buddy';lg.appendChild(b)}}
applyAvatar();setInterval(applyAvatar,1500);
const sl=$('tutor-status-label');if(sl)new MutationObserver(()=>{const t=/spiega/i.test(sl.textContent);document.querySelectorAll('.tutor-avatar-stage .am-buddy').forEach(e=>e.classList.toggle('talk',t))}).observe(sl,{childList:true,characterData:true,subtree:true});
let lastL=null,lastAt=0;addEventListener('am:lesson-open',e=>{lastL=e.detail;lastAt=Date.now()});
const fresh=()=>lastL&&Date.now()-lastAt<1800000?lastL:null;
const toKids=()=>{const L=fresh();window.VSLevel.set('kid');applyAvatar();if(L)setTimeout(()=>window.AlgorScanner.openLesson(L),150)};
const toAdult=(p)=>{const L=fresh();const r=window.VSLevel.set('adult',p);if(!r.ok)return r;applyAvatar();if(L)setTimeout(()=>window.AlgorScanner.openLesson(L),220);return r};
const logo=document.querySelector('.brand-logo');
if(logo)logo.addEventListener('click',e=>{e.stopImmediatePropagation();toKids()},true);
// PIN
const pin=document.createElement('div');pin.id='am-pin';pin.innerHTML='<div class="box"><div style="font-size:40px">🔐</div><b>Area genitori</b><div style="font-size:13px;color:#64748b;margin-top:4px">Inserisci il codice per passare alla versione adulti</div><input type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Codice a 4 cifre"><div class="row"><button class="no" type="button">Annulla</button><button class="ok" type="button">Entra</button></div></div>';document.body.appendChild(pin);
const pi=pin.querySelector('input'),submit=()=>{if(toAdult(pi.value).ok){pin.classList.remove('open','bad');pi.value=''}else{pin.classList.add('bad');pi.value='';setTimeout(()=>pin.classList.remove('bad'),400)}};
pin.querySelector('.ok').onclick=submit;pin.querySelector('.no').onclick=()=>pin.classList.remove('open');pi.onkeydown=e=>{if(e.key==='Enter')submit()};
function askAdult(){window.VSLevel.ask()}
// Tocco prolungato sul personaggio (in alto a sinistra) in Modalità Bambini
const kb=$('k-top-buddy');if(kb){let t=null,fired=false;
  kb.title='Tocco: casa · Tieni premuto: versione adulti';
  const go=()=>{fired=false;clearTimeout(t);t=setTimeout(()=>{fired=true;try{navigator.vibrate&&navigator.vibrate(25)}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}askAdult()},650)},end=()=>clearTimeout(t);
  kb.addEventListener('pointerdown',go);['pointerup','pointerleave','pointercancel'].forEach(n=>kb.addEventListener(n,end));
  kb.addEventListener('contextmenu',e=>e.preventDefault());
  kb.addEventListener('click',e=>{if(fired){e.stopImmediatePropagation();e.preventDefault();fired=false}},true)}
/* ---------- 4. Impostazioni: voce e aspetto ---------- */
const FX=ls('am_fx')!=='0';document.body.classList.toggle('am-fx',FX);
const exb=document.querySelector('#modal-export .modal-body');
if(exb){const box=document.createElement('div');box.className='form-group';box.style.cssText='background:#f5f3ff;padding:12px;border-radius:10px;border:1px solid #ddd6fe;';
  box.innerHTML='<label style="color:#5b21b6;">Aspetto, voce e modalità</label><label style="display:flex;gap:8px;align-items:center;font-weight:500;margin:6px 0"><input type="checkbox" id="am-fx-on"> Grafica futuristica</label><div style="margin:8px 0"><div style="font-size:12px;margin-bottom:4px">Voce</div><select id="am-voice-sel" class="form-control"></select></div><div style="margin:8px 0"><div style="font-size:12px">Velocità della voce: <b id="am-rate-v"></b></div><input type="range" id="am-voice-rate" min="0.75" max="1.25" step="0.05" style="width:100%"></div><label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin:6px 0"><input type="checkbox" id="am-voice-ai" style="margin-top:3px"> <span>Voce AI naturale (Gemini). Serve una chiave Gemini; se non funziona usa la voce del telefono.</span></label><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="am-voice-test" type="button">🔊 Prova la voce</button><button class="btn" id="am-ai-test" type="button">🩺 Prova l\u2019AI</button></div><div id="am-ai-out" class="hint-text" style="margin-top:8px;word-break:break-word"></div><p class="hint-text" style="margin:8px 0 0">Per cambiare modalità: tocca il logo in alto (versione adulti) oppure tieni premuto il personaggio in alto a sinistra (versione bambini).</p>';
  exb.insertBefore(box,exb.children[2]||null);
  const sel=$('am-voice-sel'),fill=()=>{const vs=itVoices(),eh=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));sel.innerHTML='<option value="">Automatica (la migliore disponibile)</option>'+vs.map(v=>`<option value="${eh(v.voiceURI||v.name)}">${eh(v.name)}</option>`).join('');sel.value=VS.voice};
  fill();try{speechSynthesis.addEventListener('voiceschanged',fill)}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
  sel.onchange=()=>{VS.voice=sel.value;sv()};
  const rg=$('am-voice-rate');rg.value=VS.rate;$('am-rate-v').textContent=VS.rate.toFixed(2)+'x';rg.oninput=()=>{VS.rate=+rg.value;$('am-rate-v').textContent=VS.rate.toFixed(2)+'x';sv()};
  const ai=$('am-voice-ai');ai.checked=VS.ai;ai.onchange=()=>{VS.ai=ai.checked;sv();if(ai.checked&&!realKey())alert('Per la voce AI inserisci prima una chiave Gemini nel pannello "Genera con AI".')};
  $('am-voice-test').onclick=()=>{speechSynthesis.cancel();aiBad=0;const o=$('am-ai-out'),u=new SpeechSynthesisUtterance('Ciao! Oggi studiamo insieme. Nel diciannovesimo secolo, il 5% delle persone sapeva leggere. Che cosa scopriremo?');u.lang='it-IT';speechSynthesis.speak(u);
    const pv=pickVoice();if(o)o.textContent=VS.ai&&realKey()?'⏳ Provo la voce AI…':(VS.ai?'Voce AI attiva ma manca la chiave Gemini: uso la voce del telefono'+(pv?' ('+pv.name+')':'')+'.':'Voce del telefono: '+(pv?pv.name:'predefinita (nessuna voce italiana trovata)')+'.');
    if(VS.ai&&realKey())setTimeout(()=>{const t=window.__amTts;if(o)o.textContent=t.ok?'✅ Voce AI funzionante ('+t.model+').':'⚠️ Voce AI non disponibile: '+(t.err||'nessuna risposta')+(t.tried.length?' · '+t.tried.join(' | '):'')+'. Uso la voce del telefono'+(pv?' ('+pv.name+')':'')+'.'},4500)};
  {const tb=document.createElement('button');tb.type='button';tb.className='btn';tb.textContent='🔊 Prova la voce del server (inglese)';
    tb.onclick=()=>{if(!srvReady()){alert('Per la voce del server servono l\'indirizzo e il token del server AI (pannello Motore AI).');return}
      speechSynthesis.cancel();const u=new SpeechSynthesisUtterance('Hello! This is your study voice. Today we will learn something new together.');u.lang='en-US';speechSynthesis.speak(u)};
    const t=$('am-voice-test');if(t&&t.parentNode)t.parentNode.appendChild(tb)}
  
  const out=$('am-ai-out');
  $('am-ai-test').onclick=async()=>{
    let k=null;try{k=window.AlgorAI.effectiveKey()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}let lab='';try{lab=window.AlgorAI.label()}catch(_e){window.VSLog&&VSLog.warn('next-ai-voice',_e)}
    if(!k){out.textContent='❌ Nessun motore AI disponibile: manca internet o la chiave. L’app usa solo il motore offline.';return}
    const free=window.AlgorAI.isFree(k);out.textContent=free?'⏳ Provo l’AI gratuita (può richiedere fino a un minuto per la coda)…':'⏳ Provo Gemini…';
    const t0=Date.now();
    try{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key='+encodeURIComponent(k),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:'Rispondi con una sola parola: funziona'}]}]})});
      const j=await r.json().catch(()=>({}));const sec=((Date.now()-t0)/1000).toFixed(1);
      if(r.ok&&j.candidates){out.textContent='✅ L’AI risponde ('+(free?lab||'AI gratuita':'Gemini, modello '+(ls('am_gem_model')||'?'))+', '+sec+' s): «'+String(j.candidates[0].content.parts[0].text).trim().slice(0,60)+'»'}
      else out.textContent='❌ Errore '+r.status+': '+((j.error&&j.error.message)||'risposta non valida')+(free?'':' — controlla la chiave Gemini in “Scegli il motore AI”.')}
    catch(e){out.textContent='❌ Nessuna risposta: '+(e.message||e)+'. Controlla la connessione.'}};
  const fx=$('am-fx-on');fx.checked=FX;fx.onchange=()=>{ls('am_fx',fx.checked?'1':'0');document.body.classList.toggle('am-fx',fx.checked)};
}
window.AlgorNext={prep,split,pickVoice,itVoices,toKids,toAdult,get voice(){return VS}};
})();
