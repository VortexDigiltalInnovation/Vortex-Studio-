const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2];
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(root,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'application/octet-stream'});r.end(d);});}).listen(0,async()=>{
 const b=await chromium.launch();const res=[];const ok=(n,c,x)=>res.push((c?'PASS ':'FAIL ')+n+(x?' — '+x:''));
 const mk=()=>({id:'L1',topic:'Egizi',subject:'storia',summary:'s',intro:'Intro.',sections:[{title:'Nilo',content:'Gli Egizi vivevano lungo il Nilo.'}],keyTerms:[{term:'Nilo',definition:'Fiume.'}],anecdotes:[],curiosities:[],
  quiz:[{type:'Scelta multipla',question:'Quale fiume?',options:['Nilo','Po','Tevere','Arno'],answer:0,explanation:'Il Nilo.'},{type:'Vero o falso',question:'Il Nilo è un fiume.',options:['Vero','Falso'],answer:0,explanation:'Vero.'},{type:'Scelta multipla',question:'Chi guidava?',options:['Faraone','Re','Doge','Papa'],answer:0,explanation:'Il faraone.'}]});
 const pg=await (await b.newContext({viewport:{width:360,height:740},serviceWorkers:'block'})).newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(l=>{localStorage.setItem('vs_level_v1',JSON.stringify({level:'adult'}));if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');localStorage.setItem('algormind_lessons_v1',JSON.stringify([l]));}},mk());
 await pg.goto('http://localhost:'+srv.address().port+'/index.html');await pg.waitForTimeout(1500);
 // ADULTO
 await pg.evaluate(l=>AlgorScanner.openLesson(l),mk());await pg.waitForTimeout(400);
 await pg.evaluate(()=>document.querySelector('.lesson-tab[data-pane="quiz"]').click());await pg.waitForTimeout(200);
 const pos={0:[0,0,0,0],1:[0,0,0,0]};let vf=[];
 for(let i=0;i<80;i++){
  const r=await pg.evaluate(()=>{const by={};document.querySelectorAll('#pane-quiz .quiz-q').forEach(q=>{by[q.querySelector('.qq-text').textContent]=[...q.querySelectorAll('.quiz-opt')].map(b=>({o:+b.dataset.o,t:b.textContent}))});return [by['Quale fiume?'],by['Il Nilo è un fiume.'],by['Chi guidava?']]});
  pos[0][r[0].findIndex(x=>x.o===0)]++;pos[1][r[2].findIndex(x=>x.o===0)]++;vf.push(r[1].map(x=>x.t.replace(/^\w\. /,'')).join('/'));
  if(i===0){ok('Adulto: lettere A–D in ordine di schermo e testo coerente con l\'indice originale',r[0].every((x,k)=>x.t.startsWith(String.fromCharCode(65+k)+'. '))&&['Nilo','Po','Tevere','Arno'][r[0][0].o]===r[0][0].t.slice(3));}
  await pg.evaluate(()=>document.getElementById('quiz-retry').click());
 }
 console.log('Posizione della risposta giusta in 80 schermate (A,B,C,D):',JSON.stringify(pos[0]),JSON.stringify(pos[1]));
 ok('Adulto: la risposta giusta non è sempre la prima (ogni posizione compare e nessuna supera il 45%)',pos[0].every(n=>n>=8&&n<=36)&&pos[1].every(n=>n>=8&&n<=36));
 ok('Adulto: Vero/Falso resta sempre nell\'ordine Vero, Falso',vf.every(v=>v==='Vero/Falso'));
 // correttezza: clic sulla giusta e sulla sbagliata
 const c1=await pg.evaluate(()=>{const q=[...document.querySelectorAll('#pane-quiz .quiz-q')].find(x=>x.textContent.includes('Quale fiume?'));q.querySelector('.quiz-opt[data-o="0"]').click();return{right:q.querySelector('.quiz-opt.correct').dataset.o,wrong:q.querySelectorAll('.quiz-opt.wrong').length,score:document.getElementById('quiz-score-val').textContent}});
 ok('Adulto: cliccando la giusta (anche se non in prima posizione) conta 1 punto e nessun errore',c1.right==='0'&&c1.wrong===0&&c1.score.startsWith('1 /'),JSON.stringify(c1));
 const c2=await pg.evaluate(()=>{const q=[...document.querySelectorAll('#pane-quiz .quiz-q')].find(x=>x.textContent.includes('Chi guidava?'));q.querySelector('.quiz-opt[data-o="2"]').click();return{right:q.querySelector('.quiz-opt.correct').dataset.o,wrong:[...q.querySelectorAll('.quiz-opt.wrong')].map(x=>x.dataset.o)}});
 ok('Adulto: cliccando una sbagliata si segna in rosso e si evidenzia la giusta',c2.right==='0'&&c2.wrong.join()==='2',JSON.stringify(c2));
 const stored=await pg.evaluate(()=>JSON.parse(localStorage.getItem('algormind_lessons_v1'))[0].quiz[0]);
 ok('I dati salvati non vengono alterati (opzioni e risposta nell\'ordine originale)',stored.options.join()==='Nilo,Po,Tevere,Arno'&&stored.answer===0);
 // BAMBINI
 await pg.evaluate(()=>VSLevel.set&&0);
 const kpos=[0,0,0,0];let kfound=false,kok=true,kvf=[];
 await pg.evaluate(()=>{localStorage.setItem('algormind_kids_v1',JSON.stringify({name:'Leo',onboarded:true,enabled:true}))});
 await pg.reload();await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{AlgorKids.open&&AlgorKids.open()});await pg.waitForTimeout(500);
 const L=mk();
 let i0=-1;
 for(let i=0;i<14&&i0<0;i++){const has=await pg.evaluate(([L,i])=>{L.updatedAt='u'+i;AlgorKids.state.progress[L.id]=i;AlgorKids.go('player',L);return !!document.querySelector('.k-opt')},[L,i]);if(has)i0=i;}
 ok('Bambini: la lezione arriva fino al quiz',i0>=0,'indice '+i0);
 if(i0>=0){
  for(let k=0;k<80;k++){const r=await pg.evaluate(([L,i,k])=>{L.updatedAt='k'+k;AlgorKids.state.progress[L.id]=i;AlgorKids.go('player',L);return [...document.querySelectorAll('.k-opt')].map(b=>({o:+b.dataset.o,t:b.querySelector('span:last-child').textContent}))},[L,i0,k]);
   if(r.length===4)kpos[r.findIndex(x=>x.o===0)]++;else kvf.push(r.map(x=>x.t).join('/'));}
  console.log('Bambini, posizione giusta (4 opzioni):',JSON.stringify(kpos),'V/F:',kvf.length?kvf[0]:'-');
  ok('Bambini: la risposta giusta non è sempre la prima',kpos.reduce((a,b)=>a+b,0)>=20&&kpos.every(n=>n>=Math.floor(kpos.reduce((a,b)=>a+b,0)*0.1)));
  const kc=await pg.evaluate(()=>{const o=[...document.querySelectorAll('.k-opt')];const wrongBtn=o.find(x=>x.dataset.o!=='0'),rightBtn=o.find(x=>x.dataset.o==='0');if(!rightBtn)return null;wrongBtn.click();const t1=wrongBtn.className;rightBtn.click();return{wrong:t1,right:rightBtn.className}});
  ok('Bambini: sbagliata → riprova; giusta (in qualunque posizione) → corretta',kc&&/try/.test(kc.wrong)&&/right/.test(kc.right),JSON.stringify(kc));
 }
 ok('Nessun errore JS',errs.length===0,errs.join(' | '));
 console.log(res.join('\n'));await b.close();srv.close();});
