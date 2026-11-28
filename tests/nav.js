const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2],out=process.argv[3];
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(root,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'application/octet-stream'});r.end(d);});}).listen(0,async()=>{
 const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:360,height:740},serviceWorkers:'block'})).newPage();
 await pg.addInitScript(()=>{localStorage.setItem('vs_level_v1',JSON.stringify({level:'adult'}));localStorage.setItem('vs_onboard_v1','1');if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');localStorage.setItem('algormind_lessons_v1',JSON.stringify([{id:'L1',topic:'La fotosintesi',subject:'scienze',summary:'s',sections:[],keyTerms:[{term:'a',definition:'b'}],quiz:[]}]));}});
 await pg.goto('http://localhost:'+srv.address().port+'/index.html');await pg.waitForTimeout(1500);
 const txt=async s=>(await pg.evaluate(s=>document.querySelector(s).innerText,s)).replace(/\n+/g,' · ');
 console.log('HOME:',await txt('#vs-home'));
 await pg.screenshot({path:out+'/n-home.png'});
 await pg.click('#vs-nav [data-dest="all"]');await pg.waitForTimeout(400);
 console.log('TUTTO:',await txt('#vs-all'));await pg.screenshot({path:out+'/n-tutto.png',fullPage:false});
 await pg.evaluate(()=>{const d=document.querySelector('#vs-all details');if(d)d.open=true});await pg.waitForTimeout(200);
 console.log('TUTTO(aperto):',await txt('#vs-all'));await pg.screenshot({path:out+'/n-tutto2.png'});
 await pg.evaluate(()=>VSShell.openLesson('L1'));await pg.waitForTimeout(400);console.log('SCHEDA LEZIONE:',await txt('#vs-lesson'));await pg.screenshot({path:out+'/n-lezione.png'});
 await b.close();srv.close();});
