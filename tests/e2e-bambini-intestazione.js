const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2];
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(root,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'application/octet-stream'});r.end(d);});}).listen(0,async()=>{
 const b=await chromium.launch();
 for(const w of [320,360]){const pg=await (await b.newContext({viewport:{width:w,height:740},serviceWorkers:'block'})).newPage();
  await pg.addInitScript(()=>{localStorage.setItem('algormind_kids_v1',JSON.stringify({name:'Leonardo',stars:128,enabled:true,onboarded:true}));});
  await pg.goto('http://localhost:'+srv.address().port+'/index.html');await pg.waitForTimeout(1500);
  const a=await pg.evaluate(()=>{const h=document.getElementById('k-top-hello');return{text:h.innerText.replace(/\n/g,' / '),clipped:h.scrollWidth>h.clientWidth+1,h:Math.round(h.getBoundingClientRect().height)}});
  await pg.evaluate(()=>VSShell.go('kid-missions'));await pg.waitForTimeout(500);
  const k=await pg.evaluate(()=>{const e=document.querySelector('#kids-app .k-back');if(!e)return null;const r=e.getBoundingClientRect();return Math.round(r.height)});
  console.log(w,JSON.stringify(a),'back h=',k);await pg.screenshot({path:'../shots/kidfix-'+w+'.png'});await pg.close();}
 await b.close();srv.close();});
