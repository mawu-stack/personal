/* Assignment 12: local media controls and final-project navigation only. */
(() => {
  'use strict';
  const PAPER_URL = 'ddos-detection-research-paper.pdf';
  const OVERLEAF_URL = null; // No source URL was provided; never invent one.
  const KNOWLEDGE = 'A 3-minute animation made for this project showing a campus network, a botnet attack, TCP SYN/UDP/ICMP floods, SDN flow data, ten classifiers, and blocking.';
  const normalize = text => String(text || '').trim().toLowerCase().replace(/[.!?]+$/, '');
  let video, output, mediaVersion = 0;
  const commands = new Map();
  function speak(text) { if (output) output.textContent = text; try { window.keanSpeak?.(text); } catch (_) {} return text; }
  function go(id) {
    const target=document.getElementById(id);if(!target)return;
    window.switchTab?.('tab-7',null,false);
    const finish=()=>{const raf=window.requestAnimationFrame||((fn)=>fn());raf(()=>{target.scrollIntoView({block:'start',behavior:'auto'});(id==='a12-ddos-video-card'?video:target).focus?.({preventScroll:true});if(window.history&&window.location?.hash!=='#'+id)window.history.pushState(null,'','#'+id);});};
    const panel=target.closest?.('.tab-panel');
    if(!panel||panel.classList.contains('active'))finish();
    else{const observer=new MutationObserver(()=>{if(panel.classList.contains('active')){observer.disconnect();finish();}});observer.observe(panel,{attributes:true,attributeFilter:['class']});setTimeout(()=>observer.disconnect(),2000);}
  }
  function allowed() { return !window.authorize || window.authorize('site.control'); }
  function pauseOthers() {
    if(window.KEAN?.music?.snapshot().id) window.KEAN.music.pause();
    document.querySelectorAll('audio,video').forEach(item => { if(item !== video) { try { item.pause(); } catch (_) {} } });
    // Pause A8's media/lesson through its existing authorized action path.
    window.Assignment8?.run('pause video',{source:'click',quiet:true,localOnly:true});
  }
  async function play(restart=false) {
    if(!allowed())return speak('Sign in to the demo before playing the DDoS video.');
    const job=++mediaVersion; go('a12-ddos-video-card');pauseOthers();
    if(restart)video.currentTime=0;
    try{await video.play();if(job!==mediaVersion)return;return speak(restart?'Restarted the DDoS video.':'Playing the DDoS video.');}
    catch(error){if(job!==mediaVersion)return;if(error.name==='NotAllowedError')return speak('Press Enter or Space to start');return speak('The DDoS video could not start. Use its download link.');}
  }
  function pause(){++mediaVersion;video.pause();return speak('Paused the DDoS video.');}
  function stop(){++mediaVersion;video.pause();video.currentTime=0;return speak('Stopped the DDoS video.');}
  async function fullscreen(){go('a12-ddos-video-card');try{if(!video.requestFullscreen)throw Error('Unavailable');await video.requestFullscreen();return speak('DDoS video fullscreen.');}catch(_){return speak('Use the video fullscreen button; the browser requires a direct keyboard or click action.');}}
  function install(){const original=window.routeCommand;if(typeof original!=='function'||original.__assignment12)return;const wrapped=function(raw,options){const command=commands.get(normalize(raw));if(command){document.dispatchEvent(new Event('kean:command-start'));return command();}return original.apply(this,arguments);};wrapped.__assignment12=true;window.routeCommand=wrapped;}
  function boot(){
    video=document.getElementById('a12-ddos-video');output=document.getElementById('a12-video-status');if(!video||!output)return;
    const entries=[['play the ddos video',()=>play()],['pause the ddos video',pause],['resume the ddos video',()=>play()],['stop the ddos video',stop],['restart the ddos video',()=>play(true)],['fullscreen the ddos video',fullscreen],['open final project',()=>{go('final-project');return speak('Opened Assignment 12: Final Project.');}],['show the project files',()=>{go('a12-project-files');return speak('Opened Project Files.');}],['download the project zip',()=>{go('a12-project-files');const zip=document.getElementById('a12-project-zip');if(!zip)return speak('The project ZIP is not available. Use the individual downloads.');zip.click();return speak('Project ZIP download requested.');}],['show the research paper',()=>{go('a12-paper');return speak('Opened the research paper.');}],['open the paper pdf',()=>{if(!PAPER_URL)return speak('The research paper PDF has not been supplied.');window.open(PAPER_URL,'_blank','noopener');return speak('Opening the research paper PDF.');}],['show the results figures',()=>{go('a12-figures');return speak('Opened the three supplied results figures.');}],['open the overleaf',()=>{if(!OVERLEAF_URL)return speak('No Overleaf source URL was provided.');window.open(OVERLEAF_URL,'_blank','noopener,noreferrer');return speak('Opening the Overleaf source.');}],['show the dataset',()=>{go('a12-dataset');return speak('Opened DDoS attack SDN Dataset.');}],['what is the ddos video',()=>speak(KNOWLEDGE)]];
    for(const [phrase,action] of entries){commands.set(phrase,action);window.keanCommandRegistry?.register(phrase,[phrase],()=>action(),phrase.startsWith('what')?'Explain':'Action');}
    document.getElementById('a12-video-knowledge').textContent=KNOWLEDGE;
    const nav=document.createElement('a');nav.href='#final-project';nav.id='a12-nav';nav.className='wb-button';nav.textContent='Final Project';nav.addEventListener('click',e=>{e.preventDefault();go('final-project');});document.querySelector('.nav-controls')?.append(nav);
    const filesNav=document.createElement('a');filesNav.href='#a12-project-files';filesNav.id='a12-files-nav';filesNav.className='wb-button';filesNav.textContent='Project Files';filesNav.addEventListener('click',event=>{event.preventDefault();go('a12-project-files');});document.querySelector('.nav-controls')?.append(filesNav);
    document.querySelectorAll('[data-a12-target]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();go(link.dataset.a12Target);}));
    const list=document.getElementById('a12-course-list');
    for(const item of window.KeanLabs?.tabs||[]){const li=document.createElement('li'),link=document.createElement('a'),description=document.createElement('p');link.href='#'+item.id;link.textContent=item.name+' — '+item.category;link.addEventListener('click',e=>{e.preventDefault();window.switchTab?.(item.id);});description.textContent=/pending/i.test(item.description||'')?'Open the original assignment for its research, demonstrations and submission status.':item.description||'Open the original assignment.';li.append(link,description);list.append(li);}
    const li=document.createElement('li'),link=document.createElement('a');link.href='#lab1-network';link.textContent='Lab 1 — Identity and Security';link.addEventListener('click',e=>{e.preventDefault();window.switchTab?.('tab-1','#lab1-network');});const notes=document.createElement('p');notes.textContent='IP configuration, ping, traceroute, ARP and a separate actual-observations report.';li.append(link,notes);list.append(li);
    document.querySelectorAll('#a12-figures img').forEach(image=>{const failed=()=>{image.hidden=true;const notice=image.closest('figure')?.querySelector('[data-a12-figure-error]');if(notice)notice.hidden=false;};image.addEventListener('error',failed);if(image.complete&&image.naturalWidth===0)failed();});
    const videoKey=event=>!event.altKey&&!event.ctrlKey&&!event.metaKey&&[' ','Enter','f','F'].includes(event.key);
    video.addEventListener('keydown',event=>{if(!videoKey(event))return;event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;if(event.key===' '||event.key==='Enter'){video.paused?play():pause();}else fullscreen();},true);
    // Cancel native keyup/keypress toggles too, so one key press causes one action.
    for(const type of ['keyup','keypress'])video.addEventListener(type,event=>{if(videoKey(event)){event.preventDefault();event.stopImmediatePropagation();}},true);
    video.addEventListener('play',pauseOthers);
    document.addEventListener('play',event=>{if(event.target!==video&&['AUDIO','VIDEO'].includes(event.target?.tagName)){++mediaVersion;video.pause();}},true);
    document.addEventListener('a8:feedback',event=>{const text=String(event.detail?.text||'');if(/^Playing (?:Under Siege|Interactive phishing)/i.test(text)){++mediaVersion;video.pause();}});
    document.addEventListener('kean:session-end',()=>{++mediaVersion;video.pause();video.currentTime=0;});
    install();
  }
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot,{once:true});window.addEventListener('DOMContentLoaded',install,{once:true});}else boot();
})();
