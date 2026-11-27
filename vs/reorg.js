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
function setVerifyPane(n){document.querySelectorAll('.lesson-pane').forEach(function(p){p.classList.remove('active');});var pane=$id('pane-'+n);if(pane)pane.classList.add('active');markSub(n);var b=body();if(b){b.classList.add('verify-mode');b.scrollTop=0;}markTab('verify');}
var VER={quiz:1,summary:1,oral:1,hand:1};
window.addEventListener('am:lesson-pane',function(e){var n=e.detail&&e.detail.pane,b=body();if(!b||!n)return;
 if(VER[n]){b.classList.add('verify-mode');markTab('verify');markSub(n);}
 else if(n==='facts'||n==='lesson'){b.classList.remove('verify-mode');markTab('lesson');}
 else if(n==='source'){b.classList.remove('verify-mode');markTab('source');}});
document.querySelectorAll('.lesson-tab:not(.lesson-tab--legacy)').forEach(function(tab){tab.addEventListener('click',function(){var pane=tab.dataset.pane,b=body();if(!b)return;
 if(pane==='lesson'){b.classList.remove('verify-mode');var f=$id('pane-facts');if(f)f.classList.add('active');}
 else if(pane==='map'){var m=$id('modal-lesson');if(m)m.classList.remove('open');var t=$id('lesson-to-map');if(t)t.click();}
 else if(pane==='verify'){setVerifyPane('quiz');}});});
var srs=$id('verify-to-srs');if(srs)srs.addEventListener('click',function(){var m=$id('modal-lesson');if(m)m.classList.remove('open');hubTab('srs');});
document.querySelectorAll('.verify-subtab[data-vpane]').forEach(function(b){b.addEventListener('click',function(){setVerifyPane(b.dataset.vpane);});});
})();
