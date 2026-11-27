// Prova della lettura: voce del telefono (finta) e voce AI con risposte Gemini simulate. Nessuna chiave reale.
const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2];
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(root,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'application/octet-stream'});r.end(d);});}).listen(0,async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const res=[];const ok=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
 async function run(scenario){
  const pg=await (await b.newContext({viewport:{width:360,height:740},serviceWorkers:'block'})).newPage();
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  const reqs=[];
  await pg.route('https://generativelanguage.googleapis.com/**',async rt=>{const u=rt.request().url();reqs.push(u.split('?')[0].split('/models/')[1]);const body=rt.request().postData()||'';
   if(scenario==='ok-nuovo'&&u.includes('gemini-2.5-flash-preview-tts')){const pcm=Buffer.alloc(48000);for(let i=0;i<24000;i++)pcm.writeInt16LE(Math.round(Math.sin(i/20)*8000),i*2);return rt.fulfill({status:200,contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{inlineData:{mimeType:'audio/L16;codec=pcm;rate=24000',data:pcm.toString('base64')}}]}}]})})}
   if(scenario==='primo-ko-secondo-ok'&&u.includes('gemini-2.5-flash-preview-tts'))return rt.fulfill({status:404,contentType:'application/json',body:JSON.stringify({error:{message:'not found'}})});
   if(scenario==='primo-ko-secondo-ok'&&u.includes('gemini-2.5-pro-preview-tts')){const pcm=Buffer.alloc(9600);return rt.fulfill({status:200,contentType:'application/json',body:JSON.stringify({candidates:[{content:{parts:[{inlineData:{mimeType:'audio/L16;rate=24000',data:pcm.toString('base64')}}]}}]})})}
   if(scenario==='quota')return rt.fulfill({status:429,contentType:'application/json',body:JSON.stringify({error:{message:'Quota exceeded'}})});
   return rt.fulfill({status:404,contentType:'application/json',body:JSON.stringify({error:{message:'model not found'}})})});
  await pg.addInitScript(sc=>{
   localStorage.setItem('vs_level_v1',JSON.stringify({level:'adult'}));
   if(sc!=='telefono')localStorage.setItem('am_vai','1');
   window.__said=[];window.__ended=0;
   const fakeVoices=[{name:'Italian Italy',voiceURI:'it-it-x-itc-local',lang:'it-IT',localService:true,default:false},{name:'Italian Italy',voiceURI:'it-it-x-itd-network',lang:'it-IT',localService:false,default:false}];
   SpeechSynthesis.prototype.getVoices=()=>fakeVoices;
   SpeechSynthesis.prototype.speak=function(u){window.__said.push({t:u.text.slice(0,40),voice:u.voice&&u.voice.voiceURI,lang:u.lang});setTimeout(()=>{u.onstart&&u.onstart({});setTimeout(()=>{window.__ended++;u.onend&&u.onend({})},20)},10)};
   localStorage.setItem('algormind_gemini_key','CHIAVE-DI-PROVA-NON-REALE-0000000000000');
  },scenario);
  await pg.goto('http://localhost:'+srv.address().port+'/index.html');await pg.waitForTimeout(1200);
  const said=await pg.evaluate(()=>{const u=new SpeechSynthesisUtterance('Gli antichi Egizi vivevano lungo il Nilo. Il faraone era il capo. Nel XIX secolo il 5% sapeva leggere.');u.lang='it-IT';u.onend=()=>{window.__done=1};speechSynthesis.speak(u);return 1});
  await pg.waitForTimeout(3500);
  const out=await pg.evaluate(()=>({said:window.__said,tts:window.__amTts,done:!!window.__done,opts:[...document.querySelectorAll('#am-voice-sel option')].map(o=>o.value)}));
  await pg.close();return {out,reqs,errs};
 }
 for(const sc of ['telefono','404-tutti','ok-nuovo','primo-ko-secondo-ok','quota']){
  const {out,reqs,errs}=await run(sc);
  console.log('---',sc,'| richieste Gemini:',JSON.stringify(reqs),'| voce telefono usata:',JSON.stringify(out.said.map(s=>s.voice)),'| fine lettura:',out.done,'| tts:',JSON.stringify(out.tts).slice(0,200),errs.length?'ERR '+errs:'');
  if(sc==='telefono')ok('Voce del telefono: legge, e tra le voci italiane mette per prima la "network" (neurale)',out.said.length>0&&out.done&&out.opts[1]==='it-it-x-itd-network',JSON.stringify(out.opts));
  if(sc==='404-tutti')ok('Modelli inesistenti: ripiega sulla voce del telefono e lo segnala',out.said.length>0&&out.done&&out.tts.ok===false&&/404/.test(out.tts.err));
  if(sc==='ok-nuovo')ok('Modello documentato risponde: riproduce con la voce AI, niente voce del telefono',out.tts.ok===true&&out.tts.model==='gemini-2.5-flash-preview-tts'&&out.said.length===0&&out.done);
  if(sc==='primo-ko-secondo-ok')ok('Primo modello non risponde: il gestore passa al secondo e la voce AI funziona',out.tts.ok===true&&reqs.length===2&&out.said.length===0);
  if(sc==='quota')ok('Quota esaurita (429): ripiega sul telefono e segnala l\'errore',out.said.length>0&&/429/.test(out.tts.err));
 }
 console.log(res.join('\n'));await b.close();srv.close();});
