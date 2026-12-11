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
