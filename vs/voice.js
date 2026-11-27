/* Vortex Study v23 — Voce unica.
   Un solo punto di comando per ascoltare, mettere in pausa, fermare e cambiare velocità
   (lezione, Tutor, Bambini, riassunto). Sostituisce i pulsanti duplicati della barra lezione e dell'avatar. */
(function(){'use strict';
var ss=window.speechSynthesis; if(!ss) return;
var RATES=[1,1.15,0.85], VSVoice={mult:1};
try{var saved=parseFloat(localStorage.getItem('vs_voice_mult'));if(saved>0.5&&saved<2)VSVoice.mult=saved;}catch(e){}
if(!ss.__vsWrapped){var orig=ss.speak.bind(ss);
  ss.speak=function(u){try{if(u&&!u.__vsRate){u.__vsRate=1;u.rate=Math.max(.5,Math.min(2,(u.rate||1)*VSVoice.mult));}}catch(e){}return orig(u);};
  ss.__vsWrapped=true;}
function $(i){return document.getElementById(i);}
function speaking(){try{return !!(ss.speaking||ss.pending);}catch(e){return false;}}
function paused(){try{return !!ss.paused;}catch(e){return false;}}
function kid(){return document.body.classList.contains('vs-kid');}
function ctx(){
  if(kid()) return null;
  var m=$('modal-lesson');
  if(m&&m.classList.contains('open')&&$('lesson-speak')) return {label:'Ascolta la lezione',run:function(){$('lesson-speak').click();}};
  var w=$('tutor-widget'),pb=$('tutor-play-btn');
  if(w&&w.classList.contains('open')&&pb) return {label:'Ascolta il Tutor',run:function(){pb.click();}};
  return null;
}
var box=document.createElement('div'); box.id='vs-voice'; box.hidden=true; box.setAttribute('role','group'); box.setAttribute('aria-label','Voce');
document.addEventListener('DOMContentLoaded',function(){document.body.appendChild(box);});
if(document.body) document.body.appendChild(box);
var lastKey='';
function render(){
  var sp=speaking(), pa=paused(), c=ctx(), key=(sp?'s':'i')+(pa?'p':'')+(c?c.label:'')+VSVoice.mult;
  if(!sp&&!c){box.hidden=true;lastKey='';return;}
  box.hidden=false; if(key===lastKey) return; lastKey=key;
  if(sp){
    box.innerHTML='<button type="button" data-v="pause" aria-label="'+(pa?'Riprendi':'Pausa')+'">'+(pa?'▶ Riprendi':'⏸ Pausa')+'</button>'+
      '<button type="button" data-v="rate" aria-label="Velocità della voce">'+(VSVoice.mult===1?'1x':VSVoice.mult+'x')+'</button>'+
      '<button type="button" data-v="stop" aria-label="Ferma la voce">⏹ Ferma</button>';
  } else {
    box.innerHTML='<button type="button" data-v="listen">🔊 '+c.label+'</button><button type="button" data-v="rate" aria-label="Velocità della voce">'+(VSVoice.mult===1?'1x':VSVoice.mult+'x')+'</button>';
  }
}
box.addEventListener('click',function(e){
  var b=e.target.closest('button[data-v]'); if(!b) return; var a=b.dataset.v;
  if(a==='listen'){var c=ctx(); if(c) c.run();}
  else if(a==='pause'){try{paused()?ss.resume():ss.pause();}catch(x){}}
  else if(a==='rate'){var i=RATES.indexOf(VSVoice.mult); VSVoice.mult=RATES[(i+1)%RATES.length]; try{localStorage.setItem('vs_voice_mult',String(VSVoice.mult));}catch(x){}}
  else if(a==='stop'){VSVoice.stop();}
  lastKey=''; setTimeout(render,50);
});
VSVoice.stop=function(){
  var l=$('lesson-speak-label'),ls=$('lesson-speak');
  try{ if(l&&ls&&/ferma/i.test(l.textContent)) ls.click(); }catch(e){}
  try{ss.cancel();}catch(e){}
  try{ss.resume();}catch(e){}
};
VSVoice.speaking=speaking; VSVoice.render=render;
window.VSVoice=VSVoice;
setInterval(render,300);
})();
