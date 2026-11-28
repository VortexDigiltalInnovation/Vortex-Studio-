const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2];
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(root,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'application/octet-stream'});r.end(d);});}).listen(0,async()=>{
 const b=await chromium.launch();
 for(const [w,h] of [[360,740],[390,844],[768,1024],[1024,768],[1440,900]]){
  const pg=await (await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'})).newPage();
  await pg.addInitScript(()=>{localStorage.setItem('vs_level_v1',JSON.stringify({level:'adult'}));localStorage.setItem('vs_onboard_v1','1');});
  await pg.goto('http://localhost:'+srv.address().port+'/index.html');await pg.waitForTimeout(1000);
  const res=[];
  for(const [dest,btns] of [['scan',['scan-run-ocr']],['lessons',[]],['study',[]]]){
   await pg.evaluate(d=>VSShell.go(d),dest);await pg.waitForTimeout(500);
   res.push(dest+':'+await pg.evaluate(bs=>{const m=[...document.querySelectorAll('.modal-backdrop.open')].pop();if(!m)return 'nessuna finestra';const nav=document.getElementById('vs-nav').getBoundingClientRect();const r=m.getBoundingClientRect();const ov=r.bottom>nav.top+1&&r.right>nav.left+1&&r.left<nav.right-1&&r.top<nav.bottom;const bad=bs.filter(id=>{const el=document.getElementById(id);if(!el||getComputedStyle(el).display==='none')return false;const q=el.getBoundingClientRect();return document.elementFromPoint(q.left+q.width/2,q.top+q.height/2)!==el&&!el.contains(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2))});return (ov?'SOVRAPPOSTA ALLA BARRA ':'ok ')+(bad.length?'coperti:'+bad:'')},btns));
  }
  console.log(w+'x'+h,res.join(' | '));await pg.close();}
 await b.close();srv.close();});
