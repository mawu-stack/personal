/* LAB5: fixed, fictional recovery demonstrations. No cracking or operating-system I/O. */
(() => {
  'use strict';
  const samples=[
    {id:'flower',label:'Predictable fictional word',password:'sunflower'},
    {id:'flower7',label:'Predictable suffix',password:'Sunflower7!'},
    {id:'flower8',label:'One-character change',password:'Sunflower8!'},
    {id:'letmein',label:'Common-pattern fictional example',password:'LetMeIn7!'},
    {id:'unique',label:'Longer fictional password',password:'Cedar-Moon-4-River!'},
    {id:'phrase',label:'Fictional passphrase',password:'violet lanterns cross quiet rivers'}
  ];
  const account=(prefix,n,sampleId)=>({id:'demo-'+prefix+String(n).padStart(2,'0'),sampleId});
  const experiments=[
    {id:'des',name:'Legacy DES-based password exercise',accounts:[account('des',1,'flower'),account('des',2,'flower7'),account('des',3,'letmein'),account('des',4,'phrase')],events:[
      {candidate:'orchid',accountId:null,note:'Fixed mismatch example.'},{candidate:'sunflower',accountId:'demo-des01',note:'Predetermined match.'},{candidate:'Sunflower7!',accountId:'demo-des02',note:'Predetermined match for predictable suffix.'},{candidate:'LetMeIn7!',accountId:'demo-des03',note:'Predetermined match for common pattern.'},{candidate:'tulip',accountId:null,note:'The remaining sample is outside this tiny fixture.'}],stepSeconds:2,
      limitations:'A predetermined teaching trace, not an actual DES-crypt computation or benchmark. Traditional DES-crypt has severe legacy limitations, including an effective eight-character input limit.'},
    {id:'md5',name:'Legacy MD5-based password exercise',accounts:[account('md5',1,'flower'),account('md5',2,'flower7'),account('md5',3,'flower8'),account('md5',4,'phrase')],events:[
      {candidate:'rose',accountId:null,note:'Fixed mismatch example.'},{candidate:'sunflower',accountId:'demo-md501',note:'Predetermined match.'},{candidate:'Sunflower7!',accountId:'demo-md502',note:'Predetermined match.'},{candidate:'lily',accountId:null,note:'No matching sample in this fixture.'},{candidate:'daisy',accountId:null,note:'Remaining records stay unrecovered in the demonstration.'}],stepSeconds:2,
      limitations:'The virtual passwd.md5 file illustrates MD5-based password storage, not necessarily raw MD5. Unix MD5-crypt is a distinct salted construction. Neither is suitable for new password storage; hashes are not decrypted.'},
    {id:'dictionary',name:'Dictionary and fixed hybrid-rule exercise',accounts:[account('md5',1,'flower'),account('md5',2,'flower7'),account('md5',3,'flower8'),account('md5',4,'phrase')],events:[
      {candidate:'sunflower',accountId:'demo-md501',note:'Dictionary example from the fixed virtual wordlist.'},{candidate:'orchid',accountId:null,note:'Dictionary mismatch.'},{candidate:'Sunflower7!',accountId:'demo-md502',note:'Fixed hybrid illustration: capitalization and suffix.'},{candidate:'Sunflower8!',accountId:'demo-md503',note:'Another predefined hybrid variant.'},{candidate:'rose',accountId:null,note:'No search or rule engine runs here.'}],stepSeconds:2,
      limitations:'Only these fixed candidates and outcomes exist. The comparison is not evidence that one hash algorithm is faster than another.'}
  ];
  const baseFiles={
    '/john190/doc/README.txt':{content:'FICTIONAL LAB — use official Openwall documentation for your instructor-directed real activity.',description:'Teaching documentation.'},
    '/john190/run/passwd.des':{content:experiments[0].accounts.map(a=>a.id+':<SIMULATED DES-CRYPT RECORD; NOT A REAL HASH>').join('\n'),description:'Fixed fictional legacy record labels, not usable hashes.'},
    '/john190/run/passwd.md5':{content:experiments[1].accounts.map(a=>a.id+':<SIMULATED MD5-BASED RECORD; NOT A REAL HASH>').join('\n'),description:'Fixed fictional MD5-based record labels.'},
    '/john190/run/password.lst':{content:'sunflower\norchid\nrose',description:'Tiny fixed fictional wordlist.'},
    '/john190/run/john.conf':{content:'SIMULATED configuration illustration. Custom rules are not accepted.',description:'Static teaching configuration.'}
  };
  const actions=['pwd','dir','ls','cd doc','cd run','cd ..','type README.txt','type passwd.des','type passwd.md5','type password.lst','john passwd.des','john passwd.md5','john --wordlist=password.lst --rules passwd.md5','john --show passwd.des','john --show passwd.md5','cleanup','clear'];
  const blank=()=>({status:'ready',position:0,recovered:[],elapsed:0,beforeCount:null,afterCount:null,events:[]});
  const clone=value=>JSON.parse(JSON.stringify(value));
  function createState(){return {cwd:'/john190',files:clone(baseFiles),cache:{des:[],md5:[]},experiments:Object.fromEntries(experiments.map(e=>[e.id,blank()])),history:[]};}
  const definition=id=>{const value=experiments.find(e=>e.id===id);if(!value)throw Error('Choose a predefined experiment.');return value;};
  const runCount=state=>Object.keys(state.files).filter(p=>p.startsWith('/john190/run/')).length;
  function list(state){
    const directories=state.cwd==='/john190'?[{name:'doc',path:'/john190/doc',type:'directory',generated:false,description:'Virtual documentation directory.'},{name:'run',path:'/john190/run',type:'directory',generated:false,description:'Virtual example files.'}]:[];
    return [...directories,...Object.entries(state.files).filter(([p])=>p.slice(0,p.lastIndexOf('/'))===state.cwd).map(([path,value])=>({name:path.slice(path.lastIndexOf('/')+1),path,type:'file',generated:Boolean(value.generated),description:value.description}))];
  }
  function start(state,id){definition(id);const old=state.experiments[id];if(old.status==='paused'){old.status='running';return old;}const run=blank();run.status='running';run.beforeCount=runCount(state);run.afterCount=run.beforeCount;state.experiments[id]=run;return run;}
  function pause(state,id){definition(id);const run=state.experiments[id];if(run.status==='running')run.status='paused';return run;}
  function stop(state,id){definition(id);const run=state.experiments[id];if(['running','paused'].includes(run.status))run.status='stopped';return run;}
  function reset(state,id){definition(id);state.experiments[id]=blank();return state.experiments[id];}
  function step(state,id){
    const def=definition(id),run=state.experiments[id];
    if(!['running','paused'].includes(run.status))return run;
    const event=def.events[run.position];if(!event)return run;
    state.files['/john190/run/'+id+'-demo.rec']={generated:true,content:'SIMULATED session checkpoint '+(run.position+1),description:'Virtual session/recovery checkpoint; not real tool state.'};
    state.files['/john190/run/john.log']={generated:true,content:'SIMULATED event log. No external process executed.',description:'Virtual activity log.'};
    if(event.accountId){
      if(!run.recovered.includes(event.accountId))run.recovered.push(event.accountId);
      const bucket=id==='des'?'des':'md5';if(!state.cache[bucket].includes(event.accountId))state.cache[bucket].push(event.accountId);
      state.files['/john190/run/john.pot']={generated:true,content:'SIMULATED cached fictional IDs: '+[...state.cache.des,...state.cache.md5].join(', ')+'. No real credentials or hash records.',description:'Virtual result cache. Real audit result files are sensitive.'};
    }
    run.events.push(event.candidate+' — '+(event.accountId?'MATCH '+event.accountId:'MISMATCH')+' · '+event.note);
    run.position++;run.elapsed=run.position*def.stepSeconds;run.afterCount=runCount(state);
    if(run.position>=def.events.length)run.status='completed';
    return run;
  }
  function cleanup(state){const removed=Object.keys(state.files).filter(p=>state.files[p].generated);for(const path of removed)delete state.files[path];state.cache={des:[],md5:[]};return removed;}
  function resetLab(state){const fresh=createState();for(const key of Object.keys(state))delete state[key];Object.assign(state,fresh);return state;}
  function stats(state,id){const def=definition(id),run=state.experiments[id];return {accounts:def.accounts.length,recovered:run.recovered.length,remaining:def.accounts.length-run.recovered.length,percent:run.recovered.length/def.accounts.length*100,elapsed:run.elapsed,status:run.status,progress:run.position/def.events.length*100,beforeCount:run.beforeCount??runCount(state),afterCount:run.afterCount??runCount(state)};}
  function terminal(state,action){
    if(!actions.includes(action))throw Error('Choose an allowlisted educational action.');
    state.history.push(action);
    if(action==='clear')return {output:'',clear:true};
    if(action==='pwd')return {output:state.cwd};
    if(['dir','ls'].includes(action)){const rows=list(state);return {output:rows.map(x=>(x.type==='directory'?'<DIR> ':'FILE  ')+x.name+(x.generated?' [generated virtual file]':'')).join('\n')+'\n'+rows.filter(x=>x.type==='file').length+' files · '+rows.filter(x=>x.type==='directory').length+' directories'};}
    if(action==='cd ..'){state.cwd='/john190';return {output:state.cwd};}
    if(action==='cd doc'||action==='cd run'){if(state.cwd!=='/john190')return {output:'Return to john190 with cd .. first.'};state.cwd+='/'+action.slice(3);return {output:state.cwd};}
    if(action==='cleanup'){const removed=cleanup(state);return {output:removed.length+' generated virtual files removed. Real files are untouched.'};}
    if(action.startsWith('type ')){const file=state.files[state.cwd+'/'+action.slice(5)];return {output:file?file.content:'No such file in this virtual directory.'};}
    if(state.cwd!=='/john190/run')return {output:'Enter the virtual run directory first. No operating-system command is executed.'};
    if(action.startsWith('john --show ')){const id=action.endsWith('passwd.des')?'des':'md5',cached=state.files['/john190/run/john.pot']?state.cache[id]:[];return {output:'SIMULATED current cache IDs: '+(cached.join(', ')||'none')+'\nOnly fixed fictional examples are available. Historical experiment statistics are separate from this current virtual result cache.'};}
    const id=action.includes('--wordlist')?'dictionary':action.endsWith('passwd.des')?'des':'md5';
    return {output:'SIMULATED '+definition(id).name+' requested. No external software runs.',effect:{start:id}};
  }
  window.Lab5Core=Object.freeze({samples,experiments,actions,createState,list,start,pause,stop,reset,step,cleanup,resetLab,stats,terminal});
})();
