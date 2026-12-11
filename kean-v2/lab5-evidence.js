/* LAB5 EVIDENCE:BEGIN — local written observations, no password/hash import. */
(() => {
  'use strict';
  const storageKey='kean.lab5.observations.v1';
  const checkpoints=[
    ['location','Locate the John the Ripper teaching directory'],
    ['password-files','Inspect the password-related sample file inventory'],
    ['initial-inventory','Record the initial run-directory file count'],
    ['des','Complete the DES educational exercise'],
    ['des-records','Record DES results using fictional IDs only'],
    ['generated-files','Compare the generated virtual files'],
    ['cleanup','Review virtual generated-file cleanup'],
    ['md5','Complete the MD5 educational exercise'],
    ['md5-records','Record MD5 results using fictional IDs only'],
    ['dictionary','Compare dictionary and hybrid examples'],
    ['defenses','Compare outcomes and defensive password controls'],
    ['recovery','Research an authorized operating-system recovery option']
  ];
  const groups=[];
  const group=(id,title,entries)=>groups.push({id,title,fields:entries.map(([key,label,type='text'])=>({key,label,type}))});
  group('description','Description and setup',[
    ['description','Description in your own words'],['objectives','Objectives'],['tools','Tools actually used'],['os','Operating system and version'],['date','Actual observation date'],['scope','Authorized laboratory scope — no real account identifiers']]);
  group('inventory','Initial file inventory',[
    ['directory-found','Was the John the Ripper directory found?'],['password-file-count','Number of password-related laboratory files','count'],['initial-file-count','Initial run-directory file count','count'],['inventory-notes','Initial directory listing observations — filenames only']]);
  for(const [id,label] of [['des','DES'],['md5','MD5'],['dictionary','Dictionary and hybrid']])group(id,label+' actual laboratory observations',[
    [id+'-accounts',label+' sample account count','count'],[id+'-recovered',label+' passwords recovered during the actual instructor-authorized lab','count'],
    [id+'-account-ids',label+' fictional laboratory account IDs or redacted labels only — never passwords'],[id+'-seconds',label+' actual measured time in seconds','seconds'],
    [id+'-before',label+' directory file count before the exercise','count'],[id+'-after',label+' directory file count afterward','count'],
    [id+'-files',label+' generated filenames and their purposes'],[id+'-cleanup',label+' cleanup observations — were generated files removed?'],
    [id+'-problems',label+' problems encountered and resolutions']]);
  group('comparison','Password security comparison',[
    ['comparison','Compare your actual DES, MD5 and dictionary/hybrid observations'],['limitations','Limitations of comparisons and activities not completed'],['defenses','Security recommendations — unique passphrases, password managers, MFA, rate limiting, lockout and secure salted hashing']]);
  group('recovery','Procedure 12 — authorized recovery research',[
    ['recovery-os','Operating system researched'],['recovery-tool','Selected instructor-authorized recovery tool or official recovery option'],['recovery-purpose','Tool purpose and legitimate recovery versus unauthorized access'],
    ['recovery-compatibility','Compatibility and version requirements'],['recovery-source','Research source URL and date'],['recovery-worked','Did the instructor-authorized exercise work? State not performed when appropriate'],
    ['recovery-seconds','Time taken in seconds, if actually measured','seconds'],['recovery-problems','Problems encountered'],['recovery-resolution','Resolution or access restrictions']]);
  group('results','Results and Reports',[
    ['analysis','Results and analysis — actual observations separately from examples'],['evidence','Redacted screenshot filenames and supporting evidence descriptions'],['problems','Problems encountered'],['resolutions','How problems were resolved'],['recommendations','Defensive security recommendations'],['conclusion','Conclusion']]);
  group('references','Reference and Acknowledgement',[
    ['references','Only the references you personally used'],['acknowledgements','People or assistance you acknowledge']]);
  const statusFields=checkpoints.map(([id,label],index)=>({key:'procedure-'+(index+1)+'-status',label:'Activity '+(index+1)+' status — '+label,type:'status',checkpoint:id}));
  const fields=[...groups.flatMap(g=>g.fields),...statusFields];
  const sensitive=/(?:\b(?:password|passwd|passphrase|hash|credential|secret|api[_ -]?key|access[_ -]?token|authorization|cookie)\s*[:=]\s*\S+)|\bBearer\s+\S+|\$(?:1|2[aby]|5|6|argon2(?:id|i|d)?|scrypt)\$|\b[a-f0-9]{32}\b|\b[a-f0-9]{40}\b|\b[a-f0-9]{64}\b|\b[a-f0-9]{128}\b/i;
  function cleanValues(input={}) {
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Use the observation fields provided.');
    const values={};
    for(const field of fields){
      const value=String(input[field.key]??'').trim();
      if(value.length>1800)throw Error('Keep each observation below 1,800 characters.');
      if(sensitive.test(value))throw Error('Remove passwords, hashes, credentials and tokens. Record only counts, fictional IDs and redacted observations.');
      if(field.key.endsWith('-account-ids')&&value&&!value.split(/[\s,;|]+/).every(id=>/^(?:(?:demo|lab|sample|fictional)-[a-z0-9][a-z0-9_-]{0,59}|\[REDACTED\])$/i.test(id)))throw Error('Use only demo-, lab-, sample- or fictional- account IDs, separated by spaces or commas, or [REDACTED]. Never enter usernames or passwords.');
      if(field.type==='status'&&value&&!['pending','completed','restricted'].includes(value))throw Error('Choose a listed activity status.');
      if(['count','seconds'].includes(field.type)&&value){const n=Number(value);if(!/^\d+(?:\.\d+)?$/.test(value)||!Number.isFinite(n)||n<0||n>1e9||field.type==='count'&&!Number.isInteger(n))throw Error('Use a non-negative measured number, or leave the field blank.');}
      values[field.key]=value;
    }
    for(const id of ['des','md5','dictionary'])if(values[id+'-accounts']!==''&&values[id+'-recovered']!==''&&Number(values[id+'-recovered'])>Number(values[id+'-accounts']))throw Error('Recovered count cannot exceed the sample account count.');
    return values;
  }
  function metrics(input={}) {
    const values=cleanValues(input),number=key=>values[key]===''?null:Number(values[key]);
    return ['des','md5','dictionary'].map(id=>{const accounts=number(id+'-accounts'),recovered=number(id+'-recovered');return {id,label:id==='dictionary'?'Dictionary/hybrid — student-entered actual observations':id.toUpperCase()+' — student-entered actual observations',accounts,recovered,elapsedSeconds:number(id+'-seconds'),recoveryPercent:accounts!==null&&accounts>0&&recovered!==null?100*recovered/accounts:null};});
  }
  function report(input={},screenshots=[]) {
    const values=cleanValues(input),read=field=>values[field.key]||'[MISSING: '+field.label+']';
    const lines=['Lab 5 — Password Security and Authentication','STUDENT-ENTERED OBSERVATIONS — predefined simulations are not actual experiments. Do not include real passwords, hashes or credentials.','\nDescription'];
    for(const field of groups[0].fields)lines.push(field.label,read(field));
    lines.push('\nProcedure and Notes','Twelve activity checkpoints organized from the supplied requirements. Confirm exact numbering against the original instructor handout.');
    for(const field of statusFields)lines.push(field.label,values[field.key]||'pending');
    for(const g of groups.slice(1).filter(g=>!['results','references'].includes(g.id))){lines.push('\n'+g.title);for(const field of g.fields)lines.push(field.label,read(field));lines.push('[Screenshot: redacted actual '+g.title+' evidence — attach separately]');}
    lines.push('\nResults and Reports');for(const field of groups.find(g=>g.id==='results').fields)lines.push(field.label,read(field));
    lines.push('Screenshot attachments');if(screenshots.length)lines.push(...screenshots.map(s=>String(s).slice(0,200)));else lines.push('[MISSING: redacted supporting screenshots, if required]');
    lines.push('\nReference and Acknowledgement');for(const field of groups.find(g=>g.id==='references').fields)lines.push(field.label,read(field));
    return lines.join('\n');
  }
  const completed=new Set();let draft={},progressCallback=null;
  function markDemonstration(id){if(!checkpoints.some(([key])=>key===id))return false;completed.add(id);progressCallback?.();return true;}
  const api={fields,groups,checkpoints,statusFields,storageKey,cleanValues,metrics,report,markDemonstration,getActualMetrics:()=>metrics(draft)};
  window.Lab5Evidence=Object.freeze(api);
  function boot(){
    const $=id=>document.getElementById(id),evidence=$('lab5-evidence-workspace'),workspace=$('lab5-report-workspace');if(!evidence||!workspace)return;
    const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
    const button=(id,label)=>{const b=make('button',label);b.type='button';b.id=id;b.className='research-button';return b;};
    evidence.append(make('h3','Redacted supporting screenshots'),make('p','No password files, hashes, wordlists or arbitrary files can be imported. Screenshot images stay in page memory only. Redact credentials and personal details before selecting a file.'));
    const imageLabel=make('label','PNG, JPEG or WebP screenshot — max 5 MB'),imageInput=make('input');imageInput.id='lab5-screenshot';imageInput.type='file';imageInput.accept='image/png,image/jpeg,image/webp';imageLabel.append(imageInput);
    const imageStatus=make('p');imageStatus.id='lab5-screenshot-status';imageStatus.setAttribute('role','status');const imageList=make('div');imageList.id='lab5-screenshots';evidence.append(imageLabel,imageStatus,imageList);const images=[];
    workspace.append(make('h3','Your actual observations and report'),make('p','Written, sanitized observations automatically save on this device. Never enter real usernames, passwords, credentials or genuine hashes. Use fictional lab IDs or redacted labels. Simulation results never fill these fields. Screenshot images are not saved in browser storage.'));
    const progress=make('p');progress.id='lab5-report-progress';progress.setAttribute('role','status');workspace.append(progress);
    const form=make('form');form.id='lab5-report-form';
    const activity=make('details');activity.append(make('summary','Twelve actual activity checkpoints'));
    activity.append(make('p','These twelve checkpoints organize the supplied requirements. Check their numbering against your original instructor sheet. Completed means marked by you; it is not independent verification.'));
    for(const field of statusFields){const label=make('label',field.label),select=make('select');select.name=field.key;for(const [value,text]of [['pending','Pending actual activity'],['completed','Completed by me'],['restricted','Not completed — explain restriction']]){const option=make('option',text);option.value=value;select.append(option);}label.append(select);activity.append(label);}
    form.append(activity);
    for(const g of groups){const detail=make('details');detail.append(make('summary',g.title));const layout=make('div');layout.className='lab1-fields';for(const field of g.fields){const label=make('label',field.label),input=make(['count','seconds'].includes(field.type)?'input':'textarea');input.name=field.key;input.maxLength=1800;if(input.tagName==='INPUT'){input.type='number';input.min='0';input.max='1000000000';input.step=field.type==='count'?'1':'any';}else input.rows=2;if(field.key.endsWith('account-ids'))input.placeholder='demo-des01, lab-example, or [REDACTED]. IDs only, never passwords.';label.append(input);layout.append(label);}detail.append(layout);form.append(detail);}
    const controls=make('div');controls.className='a8-actions';const preview=button('lab5-report-preview','Preview report'),downloadText=button('lab5-report-download','Download report'),downloadJSON=button('lab5-report-json','Download observations'),print=button('lab5-report-print','Print report'),reset=button('lab5-report-reset','Reset saved draft');controls.append(preview,downloadText,downloadJSON,print,reset);form.append(controls);
    const confirmation=make('div');confirmation.id='lab5-reset-confirm';confirmation.hidden=true;confirmation.append(make('p','Clear this Lab 5 draft and its current screenshot previews? This does not reset other labs.'));const yes=button('lab5-reset-confirm-yes','Confirm reset'),no=button('lab5-reset-confirm-no','Keep draft');confirmation.append(yes,no);form.append(confirmation);
    const status=make('p');status.id='lab5-report-status';status.setAttribute('role','status');const output=make('pre');output.id='lab5-report-output';output.className='lab1-output';workspace.append(form,status,output);
    const values=()=>cleanValues(Object.fromEntries(new FormData(form)));
    function announce(){document.dispatchEvent(new CustomEvent('lab5:observations',{detail:metrics(draft)}));}
    function update(){const actual=statusFields.filter(f=>form.elements.namedItem(f.key)?.value==='completed').length;const written=fields.filter(f=>f.type!=='status'&&String(form.elements.namedItem(f.key)?.value||'').trim()).length;progress.textContent='Educational checkpoints '+completed.size+'/12 · student-marked actual activities '+actual+'/12 · '+written+' written observation fields. These are separate measures, not proof of an experiment.';}
    progressCallback=update;
    function save(){try{draft=values();localStorage.setItem(storageKey,JSON.stringify({version:1,values:draft}));status.textContent='Sanitized draft saved locally on this device.';announce();}catch(error){status.textContent=error.message+' Invalid text is not saved or exported.';}update();}
    form.addEventListener('input',save);form.addEventListener('change',save);form.addEventListener('submit',event=>event.preventDefault());
    try{const raw=localStorage.getItem(storageKey);if(raw){if(raw.length>250000)throw Error('Saved draft is too large. Reset it or use your local download.');const data=JSON.parse(raw);if(data.version!==1)throw Error('Unsupported saved draft version.');draft=cleanValues(data.values);for(const field of fields)form.elements.namedItem(field.key).value=draft[field.key]||(field.type==='status'?'pending':'');status.textContent='Restored your sanitized local Lab 5 draft.';}else status.textContent='Actual observations are empty until you enter them.';}catch(error){status.textContent=error.message;}
    function show(){try{const content=report(values(),images.map(item=>item.name));output.textContent=content;status.textContent='Preview ready. Missing actual evidence stays marked.';return content;}catch(error){output.textContent='';status.textContent=error.message;return null;}}
    function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),anchor=make('a');anchor.href=url;anchor.download=name;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Local download requested. Attach redacted screenshots separately.';}
    preview.addEventListener('click',show);downloadText.addEventListener('click',()=>{const content=show();if(content!==null)download('lab5-report.txt',content,'text/plain;charset=utf-8');});downloadJSON.addEventListener('click',()=>{try{download('lab5-observations.json',JSON.stringify({source:'Student-entered sanitized observations',version:1,values:values(),screenshots:images.map(item=>item.name)},null,2),'application/json');}catch(error){status.textContent=error.message;}});
    print.addEventListener('click',()=>{const content=show();if(content===null)return;const frame=make('iframe');frame.title='Print-only Lab 5 report';frame.style.display='none';document.body.append(frame);const doc=frame.contentDocument;doc.open();doc.write('<!doctype html><html lang="en"><head><title>Lab 5 report</title><style>body{font:12px/1.5 sans-serif;margin:24px}pre{white-space:pre-wrap;overflow-wrap:anywhere}@page{margin:18mm}</style></head><body></body></html>');doc.close();const pre=doc.createElement('pre');pre.textContent=content;doc.body.append(pre);frame.contentWindow.focus();frame.contentWindow.print();setTimeout(()=>frame.remove(),2000);});
    function clearImages(){images.forEach(item=>URL.revokeObjectURL(item.url));images.length=0;imageList.replaceChildren();imageInput.value='';}
    function renderImages(){imageList.replaceChildren(...images.map((item,index)=>{const figure=make('figure'),image=make('img');image.src=item.url;image.alt='Student-provided redacted screenshot '+item.name;image.style.maxWidth='100%';const remove=button('lab5-remove-image-'+index,'Remove screenshot');remove.addEventListener('click',()=>{URL.revokeObjectURL(item.url);images.splice(index,1);renderImages();});figure.append(image,make('figcaption',item.name+' — memory only; attach separately'),remove);return figure;}));}
    imageInput.addEventListener('change',async()=>{try{const file=imageInput.files?.[0];if(!file)return;if(file.size>5*1024*1024)throw Error('Use a screenshot no larger than 5 MB.');if(images.length>=5)throw Error('Keep at most five redacted screenshots in memory.');const b=new Uint8Array(await file.slice(0,12).arrayBuffer()),png=b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v),jpeg=b[0]===255&&b[1]===216&&b[2]===255,webp=b.length>=12&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';if(!png&&!jpeg&&!webp)throw Error('Choose a valid PNG, JPEG or WebP screenshot. Hash files and other formats are not accepted.');images.push({name:file.name.slice(0,200),url:URL.createObjectURL(file)});renderImages();imageStatus.textContent='Redacted screenshot preview is in memory only; its image data is never saved to browser storage.';}catch(error){imageStatus.textContent=error.message;}finally{imageInput.value='';}});
    reset.addEventListener('click',()=>{confirmation.hidden=false;yes.focus();});no.addEventListener('click',()=>{confirmation.hidden=true;reset.focus();});yes.addEventListener('click',()=>{try{localStorage.removeItem(storageKey);}catch{status.textContent='Could not clear browser storage. Check site storage permissions.';return;}form.reset();draft={};clearImages();output.textContent='';confirmation.hidden=true;status.textContent='Lab 5 saved observations and current screenshot previews cleared.';update();announce();reset.focus();});
    document.addEventListener('kean:session-end',clearImages);document.addEventListener('lab5:demo-completed',event=>markDemonstration(event.detail?.id));update();announce();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
/* LAB5 EVIDENCE:END */
