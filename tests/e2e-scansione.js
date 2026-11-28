const { chromium } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2], out=process.argv[3]||'';
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(root,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(p)]||'application/octet-stream'});r.end(d);});}).listen(0,async()=>{
 const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:360,height:740},serviceWorkers:'block'})).newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{localStorage.setItem('vs_level_v1',JSON.stringify({level:'adult'}));localStorage.setItem('vs_onboard_v1','1');});
 await pg.goto('http://localhost:'+srv.address().port+'/index.html');await pg.waitForTimeout(1500);
 await pg.click('#vs-nav [data-dest="scan"]');await pg.waitForTimeout(500);
 const st=async n=>console.log(n,JSON.stringify(await pg.evaluate(()=>{const e=id=>document.getElementById(id);const vis=el=>{if(!el)return 'missing';const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return cs.display+'/'+cs.visibility+'/'+Math.round(r.width)+'x'+Math.round(r.height)+'@'+Math.round(r.top)};return{skip:vis(e('scan-skip-ocr')),run:vis(e('scan-run-ocr')),make:vis(e('scan-make-lesson')),makeDis:e('scan-make-lesson')&&e('scan-make-lesson').disabled,pane2:vis(e('scan-pane-2')),text:vis(e('scan-ocr-text')),topic:vis(e('scan-topic'))}})));
 await st('aperto');await pg.screenshot({path:out+'/sc1.png'});
 await pg.click('#scan-skip-ocr',{timeout:3000}).catch(e=>console.log('CLICK skip fallito:',e.message.split('\n')[0]));await pg.waitForTimeout(500);
 await st('dopo incolla');
 await pg.fill('#scan-ocr-text','Gli antichi Egizi vivevano lungo il Nilo. Il faraone era il capo. Costruirono le piramidi come tombe. La scrittura si chiamava geroglifico.').catch(e=>console.log('FILL fallito:',e.message.split('\n')[0]));
 await pg.fill('#scan-topic','Gli Egizi').catch(e=>console.log('FILL topic fallito'));
 await st('dopo testo');await pg.screenshot({path:out+'/sc2.png'});
 await pg.click('#scan-make-lesson',{timeout:3000}).catch(e=>console.log('CLICK make fallito:',e.message.split('\n')[0]));await pg.waitForTimeout(2500);
 const saved=await pg.evaluate(()=>JSON.parse(localStorage.getItem('algormind_lessons_v1')||'[]').length);console.log('lezioni salvate:',saved,'ERRS',errs.join('|'));if(saved<1||errs.length){console.log('FAIL scansione');process.exitCode=1}
 await pg.screenshot({path:out+'/sc3.png'});await b.close();srv.close();});
