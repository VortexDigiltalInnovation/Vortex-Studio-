/* Vortex Study v25 — navigazione a 4 macro-aree e lezione a 4 viste */
(function(){'use strict';
var $id=function(s){return document.getElementById(s);};
function closeMenus(){document.querySelectorAll('.macro-item.open').forEach(function(o){o.classList.remove('open');});}
document.querySelectorAll('.macro-item').forEach(function(item){var b=item.querySelector('.macro-btn');if(!b)return;
 b.addEventListener('click',function(e){e.stopPropagation();var was=item.classList.contains('open');closeMenus();if(!was)item.classList.add('open');});});
document.addEventListener('click',function(e){if(!e.target.closest('.macro-item'))closeMenus();});
function hubTab(h){var hub=$id('btn-open-hub');if(hub)hub.click();setTimeout(function(){var t=document.querySelector('.hub-tab[data-hpane="'+h+'"]');if(t)t.click();},90);}
var back=$id('menu-back-studio');if(back)back.addEventListener('click',function(){closeMenus();if(window.VSShell&&VSShell.go)VSShell.go('studio');});
var diary=$id('menu-open-diary');if(diary)diary.addEventListener('click',function(){closeMenus();hubTab('diary');});
var ai=$id('quick-aiengine');if(ai)ai.addEventListener('click',function(){closeMenus();if(typeof window.openAiEngine==='function')window.openAiEngine();else{var m=$id('modal-aiengine');if(m)m.classList.add('open');}});
var kids=$id('quick-kids');if(kids)kids.addEventListener('click',function(){closeMenus();var ex=$id('modal-export');if(!ex)return;ex.classList.add('open');setTimeout(function(){var on=$id('btn-kids-on');if(on)on.click();else ex.classList.remove('open');},80);});
var body=function(){return document.querySelector('.lesson-body');};
function markTab(name){document.querySelectorAll('.lesson-tab:not(.lesson-tab--legacy)').forEach(function(t){t.classList.toggle('active',t.dataset.pane===name);});}
function markSub(n){document.querySelectorAll('.verify-subtab[data-vpane]').forEach(function(b){b.classList.toggle('active',b.dataset.vpane===n);});}
function setVerifyPane(n){document.querySelectorAll('.lesson-pane').forEach(function(p){p.classList.remove('active');});var pane=$id('pane-'+n);if(pane)pane.classList.add('active');markSub(n);var b=body();if(b){b.classList.add('verify-mode');b.scrollTop=0;}markTab('verify');verifyLook(true);}
var VER={quiz:1,summary:1,oral:1,hand:1};
/* 42.2 — la Verifica è una schermata a sé: intestazione verde con «Verifica · materia», senza le schede della lezione, con «← Lezione» per tornare */
function verifyLook(on){var m=$id('modal-lesson'),sj=$id('lesson-subject'),ic=$id('lesson-icon');if(!m)return;
 m.classList.toggle('is-verify',!!on);
 if(sj){var base=sj.textContent.replace(/^Verifica · /,'');sj.textContent=on?'Verifica · '+base:base;}
 if(ic){if(on){if(!ic.dataset.orig)ic.dataset.orig=ic.textContent;ic.textContent='✅';}else if(ic.dataset.orig){ic.textContent=ic.dataset.orig;delete ic.dataset.orig;}}}
(function(){var st=document.querySelector('.verify-subtabs');if(st&&!st.querySelector('.verify-back')){var bk=document.createElement('button');bk.type='button';bk.className='verify-subtab verify-back';bk.textContent='← Lezione';bk.addEventListener('click',function(){var t=document.querySelector('.lesson-tab[data-pane="lesson"]:not(.lesson-tab--legacy)');if(t)t.click();});st.insertBefore(bk,st.firstChild);}})();
window.addEventListener('am:lesson-pane',function(e){var n=e.detail&&e.detail.pane,b=body();if(!b||!n)return;
 if(VER[n]){b.classList.add('verify-mode');markTab('verify');markSub(n);verifyLook(true);}
 else if(n==='facts'||n==='lesson'){b.classList.remove('verify-mode');markTab('lesson');verifyLook(false);}
 else if(n==='source'){b.classList.remove('verify-mode');markTab('source');verifyLook(false);}});
document.querySelectorAll('.lesson-tab:not(.lesson-tab--legacy)').forEach(function(tab){tab.addEventListener('click',function(){var pane=tab.dataset.pane,b=body();if(!b)return;
 if(pane==='lesson'){b.classList.remove('verify-mode');verifyLook(false);var f=$id('pane-facts');if(f)f.classList.add('active');}
 else if(pane==='map'){var m=$id('modal-lesson');if(m)m.classList.remove('open');var t=$id('lesson-to-map');if(t)t.click();}
 else if(pane==='verify'){setVerifyPane('quiz');}});});
var srs=$id('verify-to-srs');if(srs)srs.addEventListener('click',function(){var m=$id('modal-lesson');if(m)m.classList.remove('open');hubTab('srs');});
document.querySelectorAll('.verify-subtab[data-vpane]').forEach(function(b){b.addEventListener('click',function(){setVerifyPane(b.dataset.vpane);});});
})();
