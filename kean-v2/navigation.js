/* Resolve section links after existing controllers initialize; reuse switchTab. */
(()=>{'use strict';
function boot(){
 const initial=window.KeanLabs.initialHash;
 function route(hash,restore=false){
  if(!hash||hash==='#overview')return;
  let id;try{id=decodeURIComponent(hash.slice(1));}catch{return;}
  const normalized=window.KeanLabs.normalize(id),tab=window.KeanLabs.find(normalized);
  const target=document.getElementById(id),panel=target?.closest('.tab-panel');
  const alias={'lab6':'tab-17','lab2':'tab-16','assignment9':'tab-12','assignment10':'tab-13','lab4':'tab-14','lab5':'tab-15','lab3-network':'tab-11','lab1-network':'tab-1'};
  const owner=tab?.id||panel?.dataset.tab||alias[id];if(!owner)return;
  window.switchTab(owner,tab?null:'#'+id,false);
  if(restore&&location.hash!==hash)history.replaceState(null,'',hash);
 }
 window.addEventListener('hashchange',()=>queueMicrotask(()=>route(location.hash)));
 window.addEventListener('popstate',()=>queueMicrotask(()=>route(location.hash)));
 queueMicrotask(()=>route(initial,true));
 const note=document.createElement('p');note.className='a8-banner';note.textContent='Historical coursework is preserved verbatim below. Its earlier calibration/NIST Diceware descriptions are not current product claims: the corrected generator is a small teaching sample, human strength is heuristic, and timing uses explicit unmeasured assumptions.';
 document.querySelector('#panel-tab-6')?.prepend(note);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
