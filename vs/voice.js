/* Vortex Study v25 — Voce unica: ascolto, pausa, stop e velocità in un solo comando.
   Funziona con le voci del telefono (speechSynthesis) e con la voce AI naturale (window.AlgorVoiceAI, definita in next-ai-voice.js). */
(function(){'use strict';
var ss=window.speechSynthesis; if(!ss) return;
var RATES=[1,1.15,0.85], VSVoice={mult:1};
try{var saved=parseFloat(localStorage.getItem('vs_voice_mult'));if(saved>0.5&&saved<2)VSVoice.mult=saved;}catch(e){window.VSLog&&VSLog.warn('voice',e)}
if(!ss.__vsWrapped){var orig=ss.speak.bind(ss);
  ss.speak=function(u){try{if(u&&!u.__vsRate){u.__vsRate=1;u.rate=Math.max(.5,Math.min(2,(u.rate||1)*VSVoice.mult));}}catch(e){window.VSLog&&VSLog.warn('voice',e)}return orig(u);};
  ss.__vsWrapped=true;}
function $(i){return document.getElementById(i);}
function AI(){return window.AlgorVoiceAI||null;}
function aiOn(){try{return !!(AI()&&AI().playing());}catch(e){return false;}}
function speaking(){try{return !!(ss.speaking||ss.pending)||aiOn();}catch(e){return aiOn();}}
function paused(){try{return aiOn()?!!AI().paused():!!ss.paused;}catch(e){return false;}}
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
function rateLabel(){return VSVoice.mult===1?'1x':VSVoice.mult+'x';}
function render(){
  var sp=speaking(), pa=paused(), c=ctx(), key=(sp?'s':'i')+(pa?'p':'')+(c?c.label:'')+VSVoice.mult;
  if(!sp&&!c){if(!box.hidden)box.hidden=true;lastKey='';return;}   /* 1.0.48: niente riscritture a vuoto ogni 300 ms */
  if(box.hidden)box.hidden=false; if(key===lastKey) return; lastKey=key;
  if(sp){
    box.innerHTML='<button type="button" data-v="pause" aria-label="'+(pa?'Riprendi':'Pausa')+'">'+(pa?'▶ Riprendi':'⏸ Pausa')+'</button>'+
      '<button type="button" data-v="rate" aria-label="Velocità della voce">'+rateLabel()+'</button>'+
      '<button type="button" data-v="stop" aria-label="Ferma la voce">⏹ Ferma</button>';
  } else {
    box.innerHTML='<button type="button" data-v="listen">🔊 '+c.label+'</button><button type="button" data-v="rate" aria-label="Velocità della voce">'+rateLabel()+'</button>';
  }
}
box.addEventListener('click',function(e){
  var b=e.target.closest('button[data-v]'); if(!b) return; var a=b.dataset.v;
  if(a==='listen'){var c=ctx(); if(c) c.run();}
  else if(a==='pause'){try{if(aiOn()){paused()?AI().resume():AI().pause();}else{paused()?ss.resume():ss.pause();}}catch(x){window.VSLog&&VSLog.warn('voice',x)}}
  else if(a==='rate'){var i=RATES.indexOf(VSVoice.mult); VSVoice.mult=RATES[(i+1)%RATES.length]; try{localStorage.setItem('vs_voice_mult',String(VSVoice.mult));}catch(x){window.VSLog&&VSLog.warn('voice',x)}}
  else if(a==='stop'){VSVoice.stop();}
  lastKey=''; setTimeout(render,50);
});
VSVoice.stop=function(){
  var l=$('lesson-speak-label'),ls=$('lesson-speak');
  try{ if(l&&ls&&/ferma/i.test(l.textContent)) ls.click(); }catch(e){window.VSLog&&VSLog.warn('voice',e)}
  try{ if(aiOn()){AI().resume();AI().stop();} }catch(e){window.VSLog&&VSLog.warn('voice',e)}
  try{ss.cancel();}catch(e){window.VSLog&&VSLog.warn('voice',e)}
  try{ss.resume();}catch(e){window.VSLog&&VSLog.warn('voice',e)}
};
VSVoice.speaking=speaking; VSVoice.render=render;
window.VSVoice=VSVoice;
setInterval(render,300);
})();
