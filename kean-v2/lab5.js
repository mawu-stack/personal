/* LAB5:BEGIN */
(() => {
  'use strict';
  const element=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);return node;};
  const word=value=>Array.isArray(value)?value.map(word).join('; '):value&&typeof value==='object'?Object.entries(value).map(([k,v])=>k+': '+word(v)).join('; '):String(value??'Not available');
  const format=value=>typeof value==='number'&&Number.isFinite(value)?value.toLocaleString(undefined,{maximumFractionDigits:2}):'Not recorded';
  function boot(){
    const $=id=>document.getElementById(id),root=$('lab5-workspace'),core=window.Lab5Core,research=window.Lab5Research||{};
    if(!root)return;
    if(!core||!Array.isArray(core.samples)||!Array.isArray(core.experiments)){$('lab5-experiment-status').textContent='The fixed teaching model is unavailable. Check the Lab 5 assets.';return;}
    let state=core.createState(),timer=null,hashRequest=0;
    const experiments=core.experiments,samples=core.samples.map(sample=>({...sample,...(research.hashSamples||[]).find(item=>item.id===sample.id)}));
    const option=(select,value,label)=>{const node=element('option',label);node.value=value;select.append(node);};
    const mark=id=>window.Lab5Evidence?.markDemonstration(id);
    function safeLink(label,url){const a=element('a',label);try{const parsed=new URL(url);if(parsed.protocol==='https:'){a.href=parsed.href;a.target='_blank';a.rel='noopener noreferrer';}}catch{}return a;}

    // This toy identity is separate from the website's existing session controller.
    let identity=null;
    function authTrace(lines){$('lab5-auth-trace').replaceChildren(...lines.map(line=>element('li',line)));}
    function resetAuth(){identity=null;$('lab5-auth-status').textContent='No fictional identity authenticated.';authTrace([]);}
    $('lab5-auth-login').addEventListener('click',()=>{
      identity=null;const name=$('lab5-auth-identity').value,matching=$('lab5-auth-password').value==='matching',mfa=$('lab5-auth-requirement').value==='mfa',factor=$('lab5-auth-factor').value==='verified';
      const trace=['Identification — '+(name==='administrator'?'Demo Administrator':'Demo Reader'),'Password evidence — '+(matching?'fictional match':'fictional mismatch')];
      if(!matching){$('lab5-auth-status').textContent='SIMULATED — authentication failed. No role permissions were granted.';authTrace(trace);return;}
      if(mfa){trace.push('Possession factor — '+(factor?'account owner presents the illustrative factor':'missing'));if(!factor){$('lab5-auth-status').textContent='SIMULATED — password known, but the second factor is missing. Authentication remains incomplete.';authTrace(trace);mark('defenses');return;}}
      identity={role:name};trace.push('Authenticated — yes. Authorization is checked separately for each action.');$('lab5-auth-status').textContent='SIMULATED — '+(name==='administrator'?'Demo Administrator':'Demo Reader')+' authenticated with '+(mfa?'two illustrative factor categories.':'one knowledge factor.');authTrace(trace);mark('defenses');
    });
    function authorizeDemo(action){return Boolean(identity&&action==='administrator-demo'&&identity.role==='administrator');}
    $('lab5-auth-admin').addEventListener('click',()=>{$('lab5-auth-status').textContent='SIMULATED — Authenticated: '+(identity?'yes':'no')+'. Authorized: '+(authorizeDemo('administrator-demo')?'yes. Fictional administrator action allowed.':'no. This action requires the fictional administrator role.');});
    $('lab5-auth-reset').addEventListener('click',resetAuth);
    for(const id of ['lab5-auth-identity','lab5-auth-password','lab5-auth-requirement','lab5-auth-factor'])$(id).addEventListener('change',resetAuth);

    for(const sample of samples){option($('lab5-hash-preset'),sample.id,sample.label+' — '+sample.password);option($('lab5-strength-preset'),sample.id,sample.label+' — '+sample.password);}
    const bytesHex=buffer=>Array.from(new Uint8Array(buffer),value=>value.toString(16).padStart(2,'0')).join('');
    async function sha(text){if(!window.crypto?.subtle)throw Error('Web Crypto is unavailable in this browser context. Use the localhost preview to inspect the actual digest.');return bytesHex(await window.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)));}
    const algorithms=[
      ['Legacy DES-based crypt','A historical password-hash construction based on DES, not ordinary reversible DES encryption.','Legacy limitations make it unsuitable for new password storage.'],
      ['MD5','An ordinary fast digest. Historical MD5-crypt is a separate password-hash construction.','Both raw MD5 and legacy MD5-based password storage are unsuitable for new systems.'],
      ['SHA-256','An ordinary cryptographic digest.','Fast general-purpose hashes are not a substitute for a reviewed password-hashing scheme.'],
      ['bcrypt','A dedicated password-hashing scheme with a configurable work factor.','Review current guidance, implementation limits and work factor.'],
      ['scrypt','A memory-hard key-derivation/password-hashing construction.','Use reviewed parameters appropriate to the deployment.'],
      ['Argon2id','A password-hashing scheme with configurable memory, time and parallelism costs.','Follow current password-storage guidance and deployment-specific resource limits.']
    ];
    for(const row of algorithms){const tr=element('tr');tr.append(...row.map(value=>element('td',value)));$('lab5-hash-methods').append(tr);}
    async function inspectHash(){
      const request=++hashRequest,sample=samples.find(item=>item.id===$('lab5-hash-preset').value),algorithm=$('lab5-hash-algorithm').value,salt=$('lab5-hash-salt').value;
      if(!sample)return;$('lab5-hash-status').textContent='Preparing the selected fictional example…';$('lab5-hash-run').disabled=true;
      try{
        let output,notes;
        if(algorithm==='sha256'){
          const prefix=salt==='none'?'':(salt==='alpha'?'teaching-salt-A:':'teaching-salt-B:'),input=prefix+sample.password;
          const [digest,repeated,changed,otherSalt]=await Promise.all([sha(input),sha(input),sha(prefix+sample.password+'!'),sha((salt==='beta'?'teaching-salt-A:':'teaching-salt-B:')+sample.password)]);
          if(request!==hashRequest)return;
          output='ACTUAL Web Crypto SHA-256 digest of a fixed fictional input\nInput: '+sample.password+'\nInput prefix: '+(prefix||'(none)')+'\nDigest: '+digest+'\nRepeated input: '+repeated+'\nFixed one-character-change variant: '+changed+'\nDifferent salt prefix: '+otherSalt;
          notes='Repeated verification '+(digest===repeated?'matches':'does not match')+'. The fixed one-character variant '+(digest===changed?'matches':'does not match')+'. Different salt prefix '+(digest===otherSalt?'matches':'does not match')+'. This is a visual digest lesson, not a recommended SHA-256 password-storage scheme.';
        }else if(algorithm==='md5'){
          output=sample.md5?'PRECOMPUTED ACTUAL raw MD5 digest for this fixed fictional input\nInput: '+sample.password+'\nDigest: '+sample.md5:'FORMAT / CONCEPT ONLY — no raw MD5 vector is available for this preset.';
          notes='This is an ordinary unsalted MD5 digest, not the Unix MD5-crypt record used conceptually by passwd.md5. The salt selector does not change this saved digest. MD5 is not decrypted.';
        }else if(algorithm==='scrypt'&&(sample.scryptSaltA||sample.scryptSaltB)){
          const useB=salt==='beta',derived=useB?sample.scryptSaltB:sample.scryptSaltA;
          output='PRECOMPUTED ACTUAL scrypt example for a fixed fictional input\nInput: '+sample.password+'\nSelected teaching salt: '+(useB?'B':'A')+'\nActual teaching salt: '+(useB?(research.scrypt?.saltB||'lab5-salt-B'):(research.scrypt?.saltA||'lab5-salt-A'))+'\nParameters: N='+(research.scrypt?.n||16384)+', r='+(research.scrypt?.r||8)+', p='+(research.scrypt?.p||1)+', output bytes='+(research.scrypt?.dklen||32)+'\nDerived key: '+word(derived)+'\nOther fixed salt derived key: '+word(useB?sample.scryptSaltA:sample.scryptSaltB);
          notes='The saved fixed-input vectors were computed using Python hashlib.scrypt. These small teaching parameters are not deployment recommendations. The salt and parameters belong to the saved fixture. No arbitrary input or password-recovery computation runs here. With “No salt” selected, the salted A fixture is shown; dedicated password storage still needs a unique salt.';
        }else{
          const formats={des:'DES-based crypt: [salt][encoded derived value]',bcrypt:'bcrypt: $2b$[cost]$[salt and derived value]',scrypt:'scrypt: [cost parameters] [salt] [derived value]',argon2id:'Argon2id: $argon2id$[version]$[memory,time,parallelism]$[salt]$[derived value]'};
          output='FORMAT ILLUSTRATION ONLY — not a computed or usable password hash\n'+(formats[algorithm]||'No format example available.')+'\nChosen fictional input: '+sample.password+'\nSalt illustration: '+salt;
          notes='Brackets are explanatory placeholders, not real hash bytes. No '+algorithm+' implementation is installed or invoked by this format illustration.';
        }
        if(request!==hashRequest)return;$('lab5-hash-output').textContent=output;$('lab5-hash-comparison').textContent=notes;$('lab5-hash-status').textContent='Selected representation ready. Provenance is identified in the output.';
      }catch(error){if(request===hashRequest){$('lab5-hash-status').textContent=error.message;$('lab5-hash-output').textContent='';$('lab5-hash-comparison').textContent='';}}
      finally{if(request===hashRequest)$('lab5-hash-run').disabled=false;}
    }
    $('lab5-hash-run').addEventListener('click',inspectHash);
    for(const id of ['lab5-hash-preset','lab5-hash-algorithm','lab5-hash-salt'])$(id).addEventListener('change',()=>{hashRequest++;$('lab5-hash-run').disabled=false;$('lab5-hash-status').textContent='Selection changed. Inspect the new representation.';$('lab5-hash-output').textContent='';$('lab5-hash-comparison').textContent='';});

    for(const action of core.actions)option($('lab5-terminal-action'),action,action);
    for(const experiment of experiments)option($('lab5-experiment'),experiment.id,experiment.name);
    function selected(){return $('lab5-experiment').value;}
    function displayAction(action){return $('lab5-terminal-mode').value==='macos'?action.replace(/^type /,'cat ').replace(/^john(?= |$)/,'./john').replace(/^dir$/,'ls'):action.replace(/^john(?= |$)/,'john.exe');}
    function renderActionLabels(){for(const option of $('lab5-terminal-action').options)option.textContent=displayAction(option.value);}
    function pathDisplay(){return $('lab5-terminal-mode').value==='windows'?'C:\\Teaching'+state.cwd.replaceAll('/','\\'):'/Users/demo/Teaching'+state.cwd;}
    function renderFiles(){
      const listing=core.list(state);$('lab5-current-directory').textContent='VIRTUAL current directory — '+pathDisplay();
      $('lab5-file-caption').textContent='VIRTUAL inventory of '+pathDisplay();
      $('lab5-file-rows').replaceChildren(...listing.map(item=>{const row=element('tr');row.append(element('td',item.name),element('td',item.type+(item.generated?' · generated':'')),element('td',item.description||'Fixed teaching fixture'));return row;}));
      const files=listing.filter(item=>item.type==='file').length;$('lab5-file-count').textContent=files+' virtual files and '+(listing.length-files)+' virtual directories in this listing.';
    }
    function renderHistory(){$('lab5-command-history').replaceChildren(...(state.history||[]).map(item=>element('li',typeof item==='string'?item:word(item))));}
    function active(){return !document.hidden&&$('panel-tab-15').classList.contains('active');}
    function clearTimer(){if(timer){clearInterval(timer);timer=null;}}
    function pausePlayback(){clearTimer();const run=state.experiments[selected()];if(run?.status==='running')core.pause(state,selected());renderExperiment();}
    function startPlayback(id){
      pausePlayback();$('lab5-experiment').value=id;core.start(state,id);renderExperiment();
      timer=setInterval(()=>{if(!active()){pausePlayback();return;}core.step(state,id);renderExperiment();if(state.experiments[id].status==='completed'||state.experiments[id].status==='complete'){clearTimer();mark(id);if(id==='des')mark('des-records');if(id==='md5')mark('md5-records');mark('generated-files');}},650);
    }
    function renderExperiment(){
      const id=selected(),definition=experiments.find(item=>item.id===id),run=state.experiments[id],stats=core.stats(state,id);
      $('lab5-experiment-progress').value=stats.progress;
      $('lab5-experiment-status').textContent='SIMULATED — '+definition.name+' · '+stats.status+'. '+stats.recovered+' of '+stats.accounts+' fixed accounts recovered in '+format(stats.elapsed)+' model-clock seconds. Not a real cracking benchmark.';
      const cards=[['Sample accounts',stats.accounts],['Recovered',stats.recovered],['Remaining',stats.remaining],['Recovery fraction',format(stats.percent)+'%'],['Model-clock time',format(stats.elapsed)+' s']];
      $('lab5-experiment-stats').replaceChildren(...cards.map(([label,value])=>{const card=element('article');card.append(element('span',label),element('strong',value));return card;}));
      $('lab5-account-rows').replaceChildren(...definition.accounts.map(account=>{const row=element('tr'),recovered=run.recovered.includes(account.id);row.append(element('td',account.id),element('td',account.record||'<SIMULATED '+id.toUpperCase()+' RECORD — NOT A REAL HASH>'),element('td',recovered?'Demonstrated match':'Not recovered in this example'));return row;}));
      $('lab5-match-events').replaceChildren(...run.events.map(event=>element('li',word(event))));
      $('lab5-generated-summary').textContent='Virtual run-directory file count before this example: '+format(stats.beforeCount)+' · recorded count at the last example step: '+format(stats.afterCount)+' · current virtual run-directory count: '+Object.keys(state.files).filter(path=>path.startsWith('/john190/run/')).length+'. Counts refer only to this model; cleanup can change the current count.';
      const generated=Object.entries(state.files).filter(([,entry])=>entry.generated);
      $('lab5-generated-files').replaceChildren(...(generated.length?generated.map(([path,file])=>element('li',path+' — '+(file.description||'Generated teaching artifact'))):[element('li','No generated virtual files currently exist.')]));
      $('lab5-experiment-pause').disabled=stats.status!=='running';$('lab5-experiment-stop').disabled=!['running','paused'].includes(stats.status);
      renderFiles();renderHistory();renderComparison();
    }
    function renderComparison(){
      const rows=experiments.map(experiment=>{const stats=core.stats(state,experiment.id);return {name:experiment.name,...stats,limitations:experiment.limitations||'Fixed teaching outcomes, not performance measurements.'};});
      $('lab5-comparison-rows').replaceChildren(...rows.map(row=>{const tr=element('tr');tr.append(...[row.name,row.accounts,row.recovered,format(row.percent)+'%',format(row.elapsed)+' s',word(row.limitations)].map(value=>element('td',value)));return tr;}));
      const brute=element('tr');brute.append(...['Brute force — concept only','Not evaluated','Not evaluated','Not evaluated','Not evaluated','No exhaustive search runs in this page. The number of candidates depends on the defined search space.'].map(value=>element('td',value)));$('lab5-comparison-rows').append(brute);
      const chart=$('lab5-recovery-chart');chart.replaceChildren(element('h4','SIMULATED recovery fraction · 0–100%'));
      for(const row of rows){const line=element('div');line.className='lab5-chart-row';const track=element('div');track.className='lab5-chart-track';const bar=element('div');bar.className='lab5-chart-bar';bar.style.width=Math.max(0,Math.min(100,row.percent))+'%';track.append(bar);line.append(element('span',row.name),track,element('strong',format(row.percent)+'%'));chart.append(line);}
      const actual=window.Lab5Evidence?.getActualMetrics?.()||[];
      const existing=$('lab5-actual-comparison');existing?.remove();
      const actualSection=element('section');actualSection.id='lab5-actual-comparison';actualSection.append(element('h4','Student-entered actual results — separate from simulation'));
      const meaningful=actual.filter(row=>row.accounts!==null||row.recovered!==null||row.elapsedSeconds!==null);
      if(!meaningful.length)actualSection.append(element('p','No actual experimental results entered. Record them in your report; the simulation does not supply them.'));
      else for(const row of meaningful)actualSection.append(element('p',(row.label||row.id)+' · sample accounts '+format(row.accounts)+' · recovered '+format(row.recovered)+' · recovery '+(row.recoveryPercent===null?'not calculated':format(row.recoveryPercent)+'%')+' · actual recorded time '+format(row.elapsedSeconds)+' s. Student-reported, not independently verified.'));
      chart.append(actualSection);
    }
    $('lab5-experiment-start').addEventListener('click',()=>startPlayback(selected()));
    $('lab5-experiment-pause').addEventListener('click',pausePlayback);
    $('lab5-experiment-step').addEventListener('click',()=>{clearTimer();const id=selected();if(state.experiments[id].status==='ready')core.start(state,id);core.step(state,id);if(state.experiments[id].status==='running')core.pause(state,id);renderExperiment();if(['completed','complete'].includes(state.experiments[id].status)){mark(id);mark('generated-files');}});
    $('lab5-experiment-stop').addEventListener('click',()=>{clearTimer();core.stop(state,selected());renderExperiment();});
    $('lab5-experiment-reset').addEventListener('click',()=>{clearTimer();core.reset(state,selected());renderExperiment();});
    $('lab5-experiment').addEventListener('change',()=>{clearTimer();for(const experiment of experiments)if(state.experiments[experiment.id].status==='running')core.pause(state,experiment.id);renderExperiment();});
    $('lab5-clean-generated').addEventListener('click',()=>{pausePlayback();const output=core.cleanup(state);$('lab5-terminal-output').textContent='SIMULATED virtual cleanup\n'+word(output||'Generated virtual artifacts removed. Real files were not touched.');mark('cleanup');renderExperiment();});
    $('lab5-terminal-run').addEventListener('click',()=>{
      const action=$('lab5-terminal-action').value;
      try{if(action==='cleanup')pausePlayback();const response=core.terminal(state,action);if(response.clear)$('lab5-terminal-output').textContent='SIMULATED terminal cleared.';else $('lab5-terminal-output').textContent='SIMULATED '+pathDisplay()+'\n> '+displayAction(action)+'\n'+word(response.output);
        if(action==='pwd'||action.startsWith('cd '))mark('location');if(['dir','ls'].includes(action)){mark('initial-inventory');mark('password-files');}if(action==='type passwd.des')mark('des-records');if(action==='type passwd.md5')mark('md5-records');if(action==='cleanup')mark('cleanup');if(response.effect?.start)startPlayback(response.effect.start);renderExperiment();
      }catch(error){$('lab5-terminal-output').textContent=error.message;}
    });
    $('lab5-terminal-clear').addEventListener('click',()=>{$('lab5-terminal-output').textContent='SIMULATED terminal cleared. Virtual files and experiments are unchanged.';});
    $('lab5-terminal-reset').addEventListener('click',()=>{clearTimer();state=core.resetLab(state)||core.createState();$('lab5-terminal-output').textContent='SIMULATED laboratory reset. Only virtual files, demonstrations and command history were reset. Your actual report is unchanged.';renderExperiment();});
    $('lab5-terminal-mode').addEventListener('change',()=>{renderActionLabels();renderFiles();});
    document.addEventListener('lab5:observations',renderComparison);

    function renderStrength(){const sample=samples.find(item=>item.id===$('lab5-strength-preset').value);if(!sample)return;const words=sample.password.split(/[- ]+/).filter(Boolean).length,description=sample.defense||sample.note||(sample.password.length>=20?'Longer fictional passphrase example. Length helps, but fixed published classroom phrases are predictable and must not be used as real passwords.':sample.password.length>=12?'Longer fictional example. Length and apparent character variety do not prove randomness, uniqueness or resistance to targeted guessing.':'Short or predictable fictional example. Common words and familiar substitutions can appear in candidate lists.');$('lab5-strength-details').replaceChildren(element('strong',sample.label),element('p','Published fictional example: '+sample.password),element('p','Length '+sample.password.length+' characters · '+words+' displayed word segment(s). No recovery-time estimate is asserted.'),element('p',word(description)),element('p','Use a unique password-manager-generated secret or an independently chosen passphrase, supported by appropriate MFA and secure storage.'));mark('defenses');}
    $('lab5-strength-preset').addEventListener('change',renderStrength);
    const recovery=research.recovery||research.recoveryGuidance||[
      {title:'Windows and Microsoft accounts',description:'Use the supported recovery path for the account type. A Microsoft account, local Windows account, work account and encrypted disk can require different recovery processes.'},
      {title:'macOS and Apple accounts',description:'Use Apple’s supported login-password or account-recovery process. Availability depends on the account setup and recovery material. This website does not reset an account or bypass disk protection.'}
    ];
    for(const entry of Array.isArray(recovery)?recovery:[recovery]){const article=element('article');article.append(element('h4',entry.title||entry.name||'Recovery research'),element('p',entry.description||entry.note||word(entry)));if(entry.url)article.append(safeLink('Official recovery guidance',entry.url));$('lab5-recovery-research').append(article);}
    for(const source of research.sources||research.links||[]){const item=element('li');item.append(safeLink(source.label||source.title||'Official source',source.url||source.href));$('lab5-research-links').append(item);}
    const quiz=[
      ['Is hashing the same as reversible encryption?',['No','Yes'],0,'Password verification derives and compares values; a password hash is not simply decrypted.'],
      ['Does an administrator role automatically authorize access to another person’s credentials?',['Yes','No'],1,'Authorization depends on explicit scope and permission, not just technical privileges.'],
      ['Do these model-clock timings benchmark real DES or MD5 recovery?',['No','Yes'],0,'The events and time increments are predetermined teaching examples.'],
      ['Are a password and a PIN automatically two distinct authentication factors?',['Yes','No'],1,'Both are knowledge evidence. Distinct factor categories are needed for the illustrated two-factor protection.']
    ];
    quiz.forEach(([question,answers],index)=>{const field=element('fieldset');field.append(element('legend',question));answers.forEach((answer,value)=>{const label=element('label'),input=element('input');input.type='radio';input.name='lab5-quiz-'+index;input.value=String(value);label.append(input,document.createTextNode(answer));field.append(label);});$('lab5-quiz').append(field);});
    const check=element('button','Check answers');check.className='research-button';$('lab5-quiz').append(check);
    $('lab5-quiz').addEventListener('submit',event=>{event.preventDefault();const answers=new FormData(event.currentTarget),correct=quiz.filter(([, ,answer],index)=>answers.get('lab5-quiz-'+index)===String(answer)).length;$('lab5-quiz-status').replaceChildren(element('strong',correct+' of '+quiz.length+' correct.'),...quiz.map(([, , ,why])=>element('p',why)));});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pausePlayback();});
    document.addEventListener('kean:session-end',()=>{pausePlayback();resetAuth();});
    new MutationObserver(()=>{if(!active())pausePlayback();}).observe($('panel-tab-15'),{attributes:true,attributeFilter:['class']});
    window.keanCommandRegistry?.register('Open Lab 5',['open lab 5','open lab five','open password security lab','open password cracking lab'],say=>{window.switchTab('tab-15');say('Opened Lab 5. Password security and authentication.');},'Navigate',$('tab-btn-15'));
    renderActionLabels();renderExperiment();renderStrength();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
/* LAB5:END */
