/* Central K.E.A.N. music. Keyless public streams; no uploads or credential storage. */
(() => {
  'use strict';
  if (window.KEAN?.music) return;
  // Optional user-selected YouTube recordings: { title, artist, id } (11-character ID).
  const PRESETS = [];
  const APP = 'KEAN_WORKBENCH';
  const MOODS = ['lofi hip hop','synthwave','smooth jazz','ambient chill','indie pop','classic soul'];
  const catalog = window.KeanMusicCatalog || [];
  const norm = v => String(v || '').toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9]+/g,' ').trim();
  const A8 = /^(?:play|pause|resume|stop) (?:the )?(?:music|ambient audio|video|interactive phishing training lesson|under siege preview)$|^(?:change|set) (?:the )?music\b|^activate audio$|phishing|under siege/;
  const generic = q => /^(?:(?:some|a|an) )?(?:music|songs?|something|anything|surprise me|random song|lofi(?: hip hop)?|lo fi(?: hip hop)?|chill(?: music)?|ambient(?: chill)?|jazz|smooth jazz|indie pop|classic soul|synthwave|hip hop|rap|trap|house|deep house|electronic|soul|r b|afrobeats|amapiano|relaxing|study|coding|focus|calm|night|energetic)(?: music)?$/.test(norm(q));
  const audio = new Audio(); audio.preload = 'none'; audio.id = 'kean-music-audio';
  let queue = [], index = -1, revision = 0, mediaRevision = 0, volume = .6, muted = false, ducked = false;
  let ui, yt, ytReady, ytTimer, loadTimer, duckTimer, ytFallback, history = [], favorites = [], extraQueue = [];
  let repeat = 'none', shuffle = false, selection = {genre:'all',mood:'all'}, failed = new Set();
  const make = (tag, text) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; };
  const current = () => queue[index];
  const active = () => Boolean(current());
  const source = () => current()?.source || '';
  const say = text => { try { window.keanSpeak?.(text); } catch (_) {} };
  const log = text => window.SecurityState?.logEvent('MUSIC',text,'info');
  const authorized = () => { if (window.authorize && !window.authorize('site.control')) throw Error('Sign in to the demo before using music controls.'); };
  function https(v) { try { const u = new URL(String(v)); return u.protocol === 'https:' ? u.href : ''; } catch (_) { return ''; } }
  function status(text) { build(); ui.status.textContent = text; ui.root.hidden = false; }
  function appliedVolume() { return muted ? 0 : volume * (ducked ? .18 : 1); }
  function updateVolume() { audio.volume = appliedVolume(); yt?.setVolume?.(appliedVolume()*100); }
  function setVolume(v) { volume = Math.max(0,Math.min(1,Number(v)||0)); updateVolume(); if(ui)ui.vol.value=String(Math.round(volume*100)); return 'Music volume '+Math.round(volume*100)+' percent.'; }
  function duck(on = true) { ducked = Boolean(on); updateVolume(); clearTimeout(duckTimer); if(on)duckTimer=setTimeout(()=>duck(false),5000); }
  function stopOthers() {
    document.querySelectorAll('audio,video').forEach(e => { if(e !== audio) { try { e.pause(); } catch (_) {} } });
    // Cooperating YouTube embeds receive only an official IFrame API pause command.
    document.querySelectorAll('iframe').forEach(frame => {
      try { const u=new URL(frame.src); if(/(^|\.)youtube(?:-nocookie)?\.com$/.test(u.hostname) && frame !== yt?.getIframe?.())frame.contentWindow?.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),u.origin); } catch (_) {}
    });
  }
  function halt() { clearTimeout(loadTimer); clearTimeout(ytTimer); audio.pause(); yt?.pauseVideo?.(); }
  function button(label, fn) { const b=make('button',label);b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',()=>Promise.resolve().then(fn).catch(e=>{status(e.message);say(e.message);}));return b; }
  function build() {
    if(ui)return;
    const root=make('section');root.id='kean-music';root.hidden=true;root.setAttribute('aria-label','K.E.A.N. central music player');
    const title=make('strong','K.E.A.N. / Music'),artist=make('small'),info=make('p');info.setAttribute('role','status');info.setAttribute('aria-live','polite');
    const art=make('img');art.alt='';art.width=44;art.height=44;
    const head=make('div');head.className='music-head';const text=make('div');text.append(title,artist);head.append(art,text);
    const controls=make('div');controls.className='music-controls';
    const toggle=button('Play / pause',()=>isPlaying()?pause():resume());
    controls.append(button('Previous',previous),toggle,button('Next',next),button('Stop',stop));
    const vol=make('input');vol.type='range';vol.min='0';vol.max='100';vol.value='60';vol.setAttribute('aria-label','Music volume');vol.addEventListener('input',()=>setVolume(vol.value/100));
    const youtube=make('div');youtube.id='kean-youtube-visible';youtube.hidden=true;
    const frame=make('div');frame.id='kean-youtube-frame';youtube.append(frame);
    const details=make('details'),summary=make('summary','Approved local library · '+catalog.length+' tracks');const list=make('ul');
    for(const t of catalog){const li=make('li');li.append(button(t.title+' — '+t.artist,()=>playLocal(t.id)));list.append(li);}
    const credits=make('a','Local music credits');credits.href='MUSIC-LICENSES.md';details.append(summary,list,credits);
    audio.hidden=true;root.append(audio,head,controls,vol,info,youtube,details);document.body.append(root);
    ui={root,title,artist,art,status:info,vol,youtube,toggle};
    const launcher=button('Music',open);launcher.id='kean-music-open';launcher.className='wb-button';document.querySelector('.nav-controls')?.append(launcher);
  }
  function open(){build();ui.root.hidden=false;ui.toggle.focus();return 'Music player opened.';}
  function isPlaying(){return current()?.kind==='youtube'?yt?.getPlayerState?.()===1:!audio.paused;}
  function timed(task,ms=6000){const ctl=new AbortController();let timer;return Promise.race([Promise.resolve().then(()=>task(ctl.signal)),new Promise((_,reject)=>{timer=setTimeout(()=>{ctl.abort();reject(Error('Music service timed out'));},ms);})]).finally(()=>clearTimeout(timer));}
  function json(url,signal){return fetch(url,{signal,credentials:'omit'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();});}
  function jsonp(url){return new Promise((resolve,reject)=>{const script=make('script'),name='keanMusicCb'+Date.now()+Math.floor(Math.random()*1e6);let timer;const clean=()=>{clearTimeout(timer);delete window[name];script.remove();};window[name]=d=>{clean();resolve(d);};script.onerror=()=>{clean();reject(Error('Apple search unavailable'));};timer=setTimeout(()=>{clean();reject(Error('Apple search timed out'));},6000);script.src=url+'&callback='+name;document.head.append(script);});}
  function apple(q){const url='https://itunes.apple.com/search?term='+encodeURIComponent(q)+'&media=music&entity=song&limit=12';return timed(signal=>json(url,signal)).catch(()=>jsonp(url)).then(d=>(Array.isArray(d.results)?d.results:[]).filter(t=>https(t.previewUrl)).slice(0,12).map(t=>({id:String(t.trackId||t.previewUrl),title:String(t.trackName||'Unknown'),artist:String(t.artistName||''),art:https(t.artworkUrl100),src:https(t.previewUrl),kind:'audio',source:'30-second preview (Apple)'})));}
  function audius(q){return timed(async signal=>{const discovery=await json('https://api.audius.co/?app_name='+APP,signal);const hosts=(Array.isArray(discovery.data)?discovery.data:[]).map(https).filter(Boolean);if(!hosts.length)throw Error('No Audius discovery host');const host=hosts[Math.floor(Math.random()*hosts.length)].replace(/\/$/,'');const d=await json(host+'/v1/tracks/search?query='+encodeURIComponent(q)+'&limit=12&app_name='+APP,signal);return (Array.isArray(d.data)?d.data:[]).filter(t=>t.id&&t.is_streamable!==false&&!t.is_stream_gated&&!t.is_delete&&!t.is_unlisted).slice(0,12).map(t=>({id:String(t.id),title:String(t.title||'Unknown'),artist:String(t.user?.name||''),art:https(t.artwork?.['150x150']||t.artwork?.['480x480']),src:host+'/v1/tracks/'+encodeURIComponent(t.id)+'/stream?app_name='+APP,kind:'audio',source:'Full track (Audius)'}));});}
  async function search(q){const first=generic(q)?audius:apple,second=generic(q)?apple:audius;let tracks;try{tracks=await first(q);if(tracks.length)return tracks;}catch(e){log(e.message+'; trying next source.');}tracks=await second(q);if(!tracks.length)throw Error('No playable tracks found. Try another title, artist or mood.');return tracks;}
  function preset(q){const n=norm(q), numbered=n.match(/^song (\d+)$/);if(numbered)return PRESETS[Number(numbered[1])-1];return PRESETS.find(t=>{const title=norm(t.title),artist=norm(t.artist);return title&& (n.includes(title)||title.includes(n)) || artist && (n.includes(artist)||artist.includes(n));});}
  function youtubeReady(){if(window.YT?.Player)return Promise.resolve();if(ytReady)return ytReady;ytReady=timed(()=>new Promise((resolve,reject)=>{const previous=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{try{previous?.();}finally{resolve();}};let script=document.querySelector('script[src="https://www.youtube.com/iframe_api"]');if(!script){script=make('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>reject(Error('YouTube API unavailable'));document.head.append(script);}}),6000).catch(e=>{ytReady=null;throw e;});return ytReady;}
  async function playYoutube(t,job){ui.youtube.hidden=false;await youtubeReady();if(job!==mediaRevision)return;return new Promise((resolve,reject)=>{let settled=false;const ready=()=>{if(job!==mediaRevision)return resolve();yt.setVolume(appliedVolume()*100);yt.loadVideoById(t.id);resolve();};
    if(yt){ready();return;}
    yt=new window.YT.Player('kean-youtube-frame',{width:240,height:200,playerVars:{playsinline:1,origin:location.origin},events:{onReady:()=>{settled=true;ready();},onStateChange:e=>{if(current()?.kind!=='youtube')return;if(e.data===1){clearTimeout(ytTimer);stopOthers();status('YouTube');}if(e.data===0)next();},onError:e=>{if(!settled){settled=true;reject(Error('YouTube embed error '+e.data));}else fallbackYoutube();}}});
  });}
  function fallbackYoutube(){if(current()?.kind!=='youtube'||!ytFallback)return;const q=ytFallback;ytFallback=null;clearTimeout(ytTimer);yt?.stopVideo?.();play(q,true).catch(e=>{status(e.message);say(e.message);});}
  async function load(i){if(!queue.length)return;halt();index=(i+queue.length)%queue.length;const t=current(),job=++mediaRevision;build();stopOthers();audio.removeAttribute('src');ui.youtube.hidden=t.kind!=='youtube';ui.title.textContent=t.title;ui.artist.textContent=t.artist||'';if(https(t.art))ui.art.src=https(t.art);else ui.art.removeAttribute('src');status(t.source+' · Loading…');
    try{
      if(t.kind==='youtube'){ytTimer=setTimeout(()=>{if(job===mediaRevision)fallbackYoutube();},8000);await timed(()=>playYoutube(t,job),6000);}
      else{audio.src=t.src;updateVolume();loadTimer=setTimeout(()=>{if(job===mediaRevision)skipFailed();},8000);await audio.play();if(job!==mediaRevision)return;clearTimeout(loadTimer);status(t.source);}
      if(job!==mediaRevision)return;history.push(t.id);history=history.slice(-50);say('Playing '+t.title);return 'Playing '+t.title;
    }catch(e){if(job!==mediaRevision)return;if(e.name==='NotAllowedError'){clearTimeout(loadTimer);clearTimeout(ytTimer);status(t.source+' · Press Play to allow audio.');return 'Press Play to allow audio.';}if(e.name==='AbortError')return;if(t.kind==='youtube'){fallbackYoutube();return;}return skipFailed();}
  }
  async function play(q,bypassPreset=false){authorized();const job=++revision;status('Searching…');const p=!bypassPreset&&preset(q);if(p&&/^[\w-]{11}$/.test(p.id)){ytFallback=q;queue=[{...p,kind:'youtube',source:'YouTube'}];failed.clear();return load(0);}try{const tracks=await search(q);if(job!==revision)return 'Search canceled.';ytFallback=null;queue=tracks.slice(0,12);failed.clear();return load(0);}catch(e){if(job!==revision)return 'Search canceled.';status(e.message);say('I could not reach a playable music source. Please try another search.');return e.message;}}
  function playLocal(id){authorized();const t=catalog.find(t=>t.id===id);if(!t)throw Error('Unknown approved recording.');++revision;ytFallback=null;queue=[t,...catalog.filter(x=>x.id!==id).slice(0,11)].map(x=>({...x,kind:'audio',art:'',source:'Approved local recording · CC BY 4.0'}));failed.clear();return load(0);}
  function pause(){halt();status(source()+' · Paused');return 'Music paused.';}
  async function resume(){authorized();if(!active())return playLocal(recommend().id);stopOthers();if(current().kind==='youtube'){yt?.playVideo?.();status('YouTube');return 'Music resumed.';}try{await audio.play();status(source());return 'Music resumed.';}catch(e){status(source()+' · Press Play to allow audio.');return 'Press Play to allow audio.';}}
  function stop(){++revision;++mediaRevision;halt();yt?.stopVideo?.();audio.removeAttribute('src');queue=[];index=-1;ytFallback=null;failed.clear();clearTimeout(duckTimer);ducked=false;if(ui)ui.root.hidden=true;return 'Music stopped.';}
  function next(){if(extraQueue.length)return playLocal(extraQueue.shift());if(!active())return resume();if(failed.size>=queue.length)return 'No playable tracks remain.';if(repeat==='one')return load(index);let n=shuffle?Math.floor(Math.random()*queue.length):(index+1)%queue.length;while(failed.has(n))n=(n+1)%queue.length;return load(n);}
  function previous(){if(!active())return resume();return load(index-1);}
  function skipFailed(){clearTimeout(loadTimer);if(!active()||failed.has(index))return;failed.add(index);if(failed.size>=queue.length){halt();status('No playable tracks remain. Try another search.');say('These tracks could not be played. Please try another search.');return 'No playable tracks remain.';}let n=(index+1)%queue.length;while(failed.has(n))n=(n+1)%queue.length;return load(n);}
  function recommend(options={}){let list=catalog.filter(t=>(selection.genre==='all'||t.genre===selection.genre||t.subgenre===selection.genre)&&(selection.mood==='all'||t.moods.includes(selection.mood))&&(!options.vocal||t.vocal===options.vocal)&&(!options.favorites||favorites.includes(t.id)));if(!list.length)throw Error('No approved local recording matches that selection.');return list[Math.floor(Math.random()*list.length)];}
  function snapshot(){return {id:current()?.id||null,playing:isPlaying(),position:current()?.kind==='youtube'?yt?.getCurrentTime?.()||0:audio.currentTime,duration:current()?.kind==='youtube'?yt?.getDuration?.()||0:audio.duration,volume:Math.round(volume*100),muted,ducked,genre:selection.genre,mood:selection.mood,repeat,shuffle,queue:queue.map(t=>t.id),history:[...history],favorites:[...favorites],source:source()};}
  const one=a=>v=>typeof v==='string'&&a.includes(v),num=(a,b)=>v=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
  const genres=[...new Set(catalog.flatMap(t=>[t.genre,t.subgenre]))].sort(),moods=[...new Set(catalog.flatMap(t=>t.moods))].sort();
  const action=(schema,fn,optional=[])=>({schema,optional,permission:'site.control',run:p=>{authorized();return fn(p||{});}});
  const actions={
    'music.play':action({id:one(catalog.map(t=>t.id))},p=>playLocal(p.id||recommend().id),['id']),
    'music.pause':action({},pause),'music.resume':action({},resume),'music.stop':action({},stop),'music.next':action({dislike:v=>typeof v==='boolean'},next,['dislike']),'music.previous':action({},previous),
    'music.setVolume':action({value:num(0,100)},p=>setVolume(p.value/100)),'music.adjustVolume':action({delta:num(-30,30)},p=>setVolume(volume+p.delta/100)),
    'music.setGenre':action({genre:one(genres),volume:num(0,100)},p=>{selection={genre:p.genre,mood:'all'};if(p.volume!==undefined)setVolume(p.volume/100);return playLocal(recommend().id);},['volume']),
    'music.setMood':action({mood:one(moods)},p=>{selection={mood:p.mood,genre:'all'};return playLocal(recommend().id);}),
    'music.shuffle':action({enabled:v=>typeof v==='boolean'},p=>{shuffle=p.enabled;return 'Shuffle '+(shuffle?'on.':'off.');}),
    'music.repeat':action({mode:one(['none','one','all'])},p=>{repeat=p.mode;return 'Repeat '+repeat;}),
    'music.mute':action({},()=>{muted=true;updateVolume();return 'Music muted.';}),'music.unmute':action({},()=>{muted=false;updateVolume();return 'Music unmuted.';}),
    'music.seek':action({seconds:num(0,7200)},p=>{const d=snapshot().duration;if(!Number.isFinite(d)||p.seconds>d)throw Error('Seek must be within this recording.');if(current()?.kind==='youtube')yt?.seekTo?.(p.seconds,true);else audio.currentTime=p.seconds;return 'Playback position changed.';}),
    'music.getCurrentTrack':action({},()=>current()?current().title+' by '+current().artist:'No track selected.'),'music.getPlaylist':action({},open),
    'music.getHistory':action({},()=>history.length?'Recently played: '+history.map(id=>catalog.find(t=>t.id===id)?.title||queue.find(t=>t.id===id)?.title||id).slice(-5).join(', '):'No listening history yet.'),
    'music.addFavorite':action({},()=>{if(!current())throw Error('Select a track first.');if(!favorites.includes(current().id))favorites.push(current().id);return 'Added to device-session favorites.';}),
    'music.removeFavorite':action({},()=>{favorites=favorites.filter(id=>id!==current()?.id);return 'Removed from favorites.';}),
    'music.playFavorites':action({},()=>{selection={genre:'all',mood:'all'};return playLocal(recommend({favorites:true}).id);}),
    'music.recommend':action({vocal:one(['vocal','instrumental']),similar:v=>typeof v==='boolean',surprise:v=>typeof v==='boolean'},p=>playLocal(recommend(p).id),['vocal','similar','surprise']),
    'music.enqueue':action({id:one(catalog.map(t=>t.id))},p=>{if(extraQueue.length>=12)throw Error('Queue is full.');extraQueue.push(p.id);return 'Track queued.';}),'music.clearQueue':action({},()=>{extraQueue=[];return 'Queue cleared.';}),
    'music.resetPreferences':action({},()=>{favorites=[];history=[];selection={genre:'all',mood:'all'};setVolume(.6);return 'Listening preferences reset.';}),
    'music.unavailable':action({genre:v=>typeof v==='string'},p=>play(p.genre))
  };
  function handle(raw){const c=norm(raw).replace(/^(?:(?:hey|ok|okay) )?kean /,'').replace(/^(?:please|can you|could you|would you) /,'');let m;
    if(active()){
      if(/^pause(?: the)?(?: music| song| track| playback)?$/.test(c))return pause();
      if(/^(?:resume|continue|unpause)(?: the)?(?: music| song| track| playback)?$/.test(c)||c==='play music'&&!isPlaying())return resume();
      if(/^stop(?: the)?(?: music| song| track| playback| playing)?$/.test(c))return stop();
      if(/^(?:next|skip|next up)(?: the)?(?: song| track| one)?$/.test(c))return next();
      if(/^(?:volume up|turn it up|louder|turn (?:the )?(?:music )?up)$/.test(c))return setVolume(volume+.2);
      if(/^(?:volume down|turn it down|quieter|softer|turn (?:the )?(?:music )?down)$/.test(c))return setVolume(volume-.2);
      if((m=c.match(/^(?:set )?(?:the )?(?:music )?volume (?:to )?(\d{1,3})(?: percent)?$/)))return setVolume(+m[1]/100);
    }
    if(A8.test(c))return false;
    if((m=c.match(/^play (.+)$/))){let q=m[1].replace(/^(?:me |us )/,'').replace(/^(?:some |the song |the track |a song called |songs by |music by |something by )/,'').trim();if(!q)return false;if(/^(?:something|anything|a song|songs|a random song|surprise me|some music)$/.test(q))q=MOODS[Math.floor(Math.random()*MOODS.length)];return play(q);}
    return false;
  }
  function install(){if(typeof window.routeCommand!=='function')return;const original=window.routeCommand;if(original.__centralMusic)return;const wrapped=function(raw,opts){if(typeof raw==='string'){try{const result=handle(raw);if(result!==false){document.dispatchEvent(new Event('kean:command-start'));return Promise.resolve(result).catch(e=>{status(e.message);say(e.message);return e.message;});}}catch(e){status(e.message);say(e.message);return Promise.resolve(e.message);}}return original.apply(this,arguments);};wrapped.__centralMusic=true;window.routeCommand=wrapped;}
  const accepts=text=>/^(?:play |pause(?: |$)|resume(?: |$)|continue(?: |$)|stop(?: |$)|next(?: |$)|skip(?: |$)|(?:set )?(?:music )?volume |change music |activate audio$)/.test(norm(text))&&!/phishing/.test(norm(text));
  const api={play,pause,resume,next,stop,setVolume,handle,accepts,open,duck,snapshot,actions,genres,moods,dispatch:(name,p={})=>actions[name]?.run(p)};
  window.KEAN=window.KEAN||{};window.KEAN.music=api;window.KeanMusic=api;
  audio.addEventListener('ended',()=>next());audio.addEventListener('error',()=>{if(current()?.kind==='audio')skipFailed();});
  document.addEventListener('kean:command-start',()=>duck(true));document.addEventListener('kean:utterance',()=>duck(true));document.addEventListener('kean:session-end',stop);
  document.addEventListener('play',e=>{if(e.target!==audio&&active())pause();},true);
  install();
  window.addEventListener?.('DOMContentLoaded',install,{once:true});
  function boot(){install();build();window.keanCommandRegistry?.register('Open music player',['open music player','show playlist'],()=>open(),'Action');for(const [command,fn] of [['play lofi',()=>play('lofi')],['play something',()=>play('lofi hip hop')],['pause music',()=>actions['music.pause'].run({})],['resume music',()=>actions['music.resume'].run({})],['next song',()=>actions['music.next'].run({})],['stop music',()=>actions['music.stop'].run({})]])window.keanCommandRegistry?.register(command,[command],reply=>Promise.resolve(fn()).then(result=>{if(result)reply?.(result);}).catch(e=>reply?.(e.message)),'Action');}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* Deterministic natural-language intents; no model and no arbitrary source URLs. */
(()=>{'use strict';const intent=(action,params={})=>({action,params});
const genreAliases={'hip hop':'Hip-Hop','hip-hop':'Hip-Hop','rap':'Hip-Hop','trap':'Trap-influenced','r&b':'R&B','r and b':'R&B','soul':'Soul','jazz':'Jazz','synthwave':'Synthwave','electronic':'Electronic','electronica':'Electronic','house':'House','ambient':'Ambient','african':'African'};
const unavailable={'afrobeats':'Afrobeats','afrobeat':'Afrobeats','amapiano':'Amapiano','highlife':'Highlife','afro-house':'Afro-House','afro house':'Afro-House','afro-fusion':'Afro-Fusion','afro fusion':'Afro-Fusion','drill':'Drill','uk rap':'UK Rap','old-school hip-hop':'Old-School Hip-Hop','old school hip hop':'Old-School Hip-Hop','boom bap':'Boom Bap','melodic rap':'Melodic Rap','lo-fi hip-hop':'Lo-fi Hip-Hop','lofi hip hop':'Lo-fi Hip-Hop','deep house':'Deep House','neo-soul':'Neo-Soul','neo soul':'Neo-Soul','chillhop':'Chillhop'};
function parse(text){const q=String(text).trim().toLowerCase().replace(/[.!?]+$/,'').replace(/[’]/g,"'").replace(/^(?:please|can you|could you)\s+/,'');let m;
if(/\b(?:video|lesson)\b/.test(q)||/^play (?:the )?under siege/.test(q))return null;
// These three old action names remain compatible, but now use the recorded-music engine.
if(/^(?:play|resume) (?:the )?(?:music|ambient audio)$/.test(q)||/^pause (?:the )?(?:music|ambient audio)$/.test(q)||/^(?:change|set) (?:the )?music to (?:focus|calm|night)$/.test(q))return null;
if(/^(?:play (?:some )?good music|put on (?:some )?music)$/.test(q))return intent('music.recommend');
if(/^(?:change (?:the )?music|play another (?:song|track)|skip (?:this )?(?:song|track))$/.test(q))return intent('music.next');
if(/^(?:i don't like (?:this )?(?:song|track),? (?:change|skip) it|dislike (?:this )?(?:song|track))$/.test(q))return intent('music.next',{dislike:true});
if(/^play (?:the )?previous (?:song|track)$/.test(q))return intent('music.previous');
if(/^surprise me(?: with a song)?$/.test(q))return intent('music.recommend',{surprise:true});
if(/^play (?:something|music) similar to (?:this|the current) (?:song|track)$/.test(q))return intent('music.recommend',{similar:true});
if(/^(?:resume playback|resume (?:the )?music)$/.test(q))return intent('music.resume');
if(/^stop (?:the )?music$/.test(q))return intent('music.stop');
if(/^mute (?:the )?music$/.test(q))return intent('music.mute');if(/^unmute (?:the )?music$/.test(q))return intent('music.unmute');
if(/^(?:turn (?:the )?volume down|decrease (?:the )?volume)$/.test(q))return intent('music.adjustVolume',{delta:-10});
if(/^(?:turn (?:the )?volume up|increase (?:the )?volume)$/.test(q))return intent('music.adjustVolume',{delta:10});
if((m=q.match(/^set (?:the )?(?:music )?volume to (\d+(?:\.\d+)?) (?:percent|%)$/)))return intent('music.setVolume',{value:Number(m[1])});
if(/^shuffle (?:the )?playlist$/.test(q))return intent('music.shuffle',{enabled:true});if(/^(?:turn off|disable) shuffle$/.test(q))return intent('music.shuffle',{enabled:false});
if(/^repeat (?:this )?(?:song|track)$/.test(q))return intent('music.repeat',{mode:'one'});if(/^repeat (?:the )?playlist$/.test(q))return intent('music.repeat',{mode:'all'});if(/^stop repeating$/.test(q))return intent('music.repeat',{mode:'none'});
if(/^(?:what song is playing|who is the artist|what genre is this)$/.test(q))return intent('music.getCurrentTrack');
if(/^show (?:me )?(?:the )?playlist$/.test(q))return intent('music.getPlaylist');
if(/^what songs have i played$/.test(q))return intent('music.getHistory');
if(/^add (?:this )?(?:song|track) to my favorites$/.test(q))return intent('music.addFavorite');
if(/^remove (?:this )?(?:song|track) from my favorites$/.test(q))return intent('music.removeFavorite');
if(/^play my favorite songs$/.test(q))return intent('music.playFavorites');
if(/^reset (?:my )?listening preferences$/.test(q))return intent('music.resetPreferences');
if((m=q.match(/^seek to (\d+(?:\.\d+)?) seconds$/)))return intent('music.seek',{seconds:Number(m[1])});
if((m=q.match(/^(?:play|put on|switch to)\s+(?:some\s+|an?\s+)?(.+)$/))){let wanted=m[1].replace(/ music$/,'');let vol;const vm=wanted.match(/ at (\d+(?:\.\d+)?) (?:percent|%) volume$/);if(vm){vol=Number(vm[1]);wanted=wanted.slice(0,vm.index).replace(/ music$/,'');}if(Object.hasOwn(unavailable,wanted))return intent('music.unavailable',{genre:unavailable[wanted]});if(Object.hasOwn(genreAliases,wanted))return intent('music.setGenre',{genre:genreAliases[wanted],...(vol===undefined?{}:{volume:vol})});
if(/^(?:an? )?instrumental$/.test(wanted))return intent('music.recommend',{vocal:'instrumental'});
if(/(?:with vocals|vocal music)$/.test(wanted))return intent('music.recommend',{vocal:'vocal'});
for(const [pat,mood] of [[/relaxing/,'relaxing'],[/energetic/,'energetic'],[/heavy bass/,'bass'],[/study/,'study'],[/cybersecurity/,'cybersecurity'],[/coding/,'coding'],[/presentation/,'presentation'],[/chill/,'chill']])if(pat.test(wanted))return intent('music.setMood',{mood});
const exact=(window.KeanMusicCatalog||[]).find(t=>t.title.toLowerCase()===wanted);if(exact)return intent('music.play',{id:exact.id});}
return null;}
function expand(text){return String(text).replace(/i don['’]t like this (song|track),? (?:change|skip) it/ig,'dislike this $1').replace(/\s+while i (?:complete|work on) lab 5\b/i,', open lab 5');}
window.KeanMusicCommands=Object.freeze({parse,expand});
})();
