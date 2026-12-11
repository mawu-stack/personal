/* LAB4 EVIDENCE:BEGIN */
(() => {
  'use strict';
  const STORAGE_KEY='kean.lab4.observations.v1';
  const MAX_TEXT_BYTES=2*1024*1024;
  const groups=[];
  function group(id,title,entries){groups.push({id,title,fields:entries.map(([key,label])=>({key,label}))});}
  group('description','Description and setup',[
    ['description','Description in your own words'],['objectives','Objectives'],['tools','Tools actually used'],
    ['windows','Windows version or operating system'],['observation-date','Actual observation date and time'],['connection','Network connection and authorized lab scope'],
    ['interface','Network interface information'],['ipv4','Observed IPv4 address'],['mask','Observed subnet mask'],['gateway','Observed default gateway']]);
  group('discovery','Lab 4.1 — Host discovery',[
    ['discovery-command','Actual discovery command and authorized target'],['discovery-count','How many hosts did Nmap find?'],
    ['discovery-ips','What are their IP addresses?'],['discovery-duration','How long did the scan take?'],['discovery-availability','How was host availability determined?']]);
  group('arp','Lab 4.1 — ARP packet analysis',[
    ['arp-broadcasts','Why are there so many ARP broadcasts?'],['arp-timing','What is the timing between broadcasts?'],
    ['arp-sources','What is observed about the source addresses?'],['arp-destinations','What is observed about the broadcast addresses?']]);
  group('connect','Lab 4.1 — TCP Connect scan',[
    ['connect-command','Actual TCP Connect scan command and scope'],['connect-ports','Number of discovered ports and their states'],
    ['connect-duration','TCP Connect scan duration'],['connect-packets','Number of captured packets'],['connect-signatures','Observed TCP packet signatures'],
    ['connect-port80','Port 80 observations and handshake evidence']]);
  group('syn','Lab 4.1 — TCP SYN scan and comparison',[
    ['syn-command','Actual TCP SYN scan command and scope'],['syn-ports','TCP SYN discovered ports and their states'],
    ['syn-duration','TCP SYN scan duration'],['syn-packets','TCP SYN captured packet count'],['syn-signatures','TCP SYN observed packet signatures'],
    ['comparison-completion','How does connection completion differ between TCP Connect and SYN scans?'],
    ['comparison-sequences','Compare the packet sequences'],['comparison-privileges','Compare administrative privilege requirements'],
    ['comparison-ports','Compare discovered ports'],['comparison-duration','Compare measured scan durations'],['comparison-packets','Compare measured packet counts'],
    ['os-guess','Operating system guess obtained during the actual lab'],['os-limitations','Confidence, alternative OS guesses and limitations']]);
  for(const year of ['2016','2019','2022'])group('server-'+year,'Lab 4.2 — Windows Server '+year+' research',[
    ['server-'+year+'-query','Search query'],['server-'+year+'-date','Search date and applied filters'],['server-'+year+'-count','Number of search results actually shown'],
    ['server-'+year+'-domains','Top five result domains actually observed'],['server-'+year+'-vulnerability','Selected vulnerability / CVE'],
    ['server-'+year+'-description','Vulnerability description'],['server-'+year+'-impact','Potential security impact'],['server-'+year+'-source','Supporting source URL']]);
  group('vendor-context','CVE Details rankings — research context',[
    ['vendor-date','Vendor-ranking research date'],['vendor-filters','Current page filters and ranking definitions'],['vendor-source','Vendor and CVSS statistics source URLs']]);
  group('cvss','CVE Explorer and Windows Server 2022 CVSS activity',[
    ['cvss-returned','How many Windows Server 2022 vulnerabilities were returned?'],['cvss-selected','Selected Windows Server 2022 CVE'],
    ['cvss-msrc-description','MSRC vulnerability description'],['cvss-publication','Publication or creation date'],['cvss-modified','Last modification date'],
    ['cvss-title','Vulnerability title and affected products'],['cvss-version','CVSS version and vector'],['cvss-base','CVSS base score'],
    ['cvss-impact','CVSS impact score'],['cvss-exploitability','CVSS exploitability score'],['cvss-severity','Severity'],['cvss-remediation','Remediation guidance'],['cvss-references','Official reference URLs']]);
  group('case-study','Required case study — CVE-2022-30216',[
    ['case-base','What is the CVSS v3.x base score?'],['case-impact','What is the impact score?'],['case-exploitability','What is the exploitability score?'],
    ['case-description','What is the vulnerability about?'],['case-rapid7','Does Rapid7 list an exploit for this vulnerability?'],
    ['case-rapid7-severity','If an exploit is listed, what severity is reported?'],['case-evidence','Source URL, research date and listing type — reference, assessment module or exploit'],
    ['case-products','Affected Microsoft products and security implications'],['case-remediation','Available remediation and official references']]);
  group('assessment','System security assessment — SCT or Lynis',[
    ['assessment-tool','Which tool and version did you actually use?'],['assessment-baseline','Baseline and Group Policy files imported into Policy Analyzer'],
    ['assessment-compare','View/Compare findings and security configuration differences'],['assessment-lgpo','LGPO role and observations — no policy changes required by this website'],
    ['assessment-lynis','Lynis warnings, configuration checks and hardening recommendations, if using Linux/macOS'],
    ['assessment-findings','Actual system security findings'],['assessment-evidence','Supporting evidence and restrictions']]);
  group('scanner','Selected vulnerability scanner research',[
    ['scanner-choice','Selected scanner — OpenVAS/Greenbone, Qualys or Nessus'],['scanner-how','How does the selected scanner work?'],
    ['scanner-findings','Actual authorized scan findings, or why the activity was not performed'],['scanner-vulnerabilities','Identified vulnerabilities and confirmation status'],
    ['scanner-severity','Reported severity and scoring version'],['scanner-remediation','Recommended remediation'],['scanner-evidence','Supporting evidence and source links']]);
  group('results','Results and Reports',[
    ['analysis','Results and analysis — separate examples from actual observations'],['screenshots','Redacted screenshot filenames and descriptions'],
    ['problems','Problems encountered'],['solutions','How problems were resolved'],['limitations','Activities not completed and campus/access restrictions'],['conclusion','Conclusion']]);
  group('references','Reference and Acknowledgement',[
    ['references','Only the sources you actually used'],['acknowledgements','People or assistance you acknowledge']]);
  const vendorKinds=[['total','Top five vendors by vulnerability count'],['per-product','Top five vendors by vulnerabilities per product'],['weighted-cvss','Top five vendors by weighted average CVSS score']];
  const vendorFields=vendorKinds.flatMap(([kind])=>Array.from({length:5},(_,i)=>['vendor','value','source'].map(part=>({key:'rank-'+kind+'-'+(i+1)+'-'+part,label:kind+' rank '+(i+1)+' '+part}))).flat());
  const fields=[...groups.flatMap(group=>group.fields),...vendorFields];
  const byKey=new Map(fields.map(field=>[field.key,field]));
  function cleanValues(input){
    const result={};
    for(const field of fields){
      const value=String(input[field.key]??'').trim();
      if(value.length>2000)throw Error('Keep each observation below 2,000 characters.');
      if(/(?:password|api[_ -]?key|access[_ -]?token|authorization|cookie)\s*[:=]\s*\S+|\bBearer\s+\S+/i.test(value))throw Error('Remove credentials, tokens and sensitive payloads from your observations.');
      result[field.key]=value;
    }
    return result;
  }
  function report(input,imports=[]){
    const values=cleanValues(input),get=field=>values[field.key]||'[MISSING: '+field.label+']';
    const lines=['Lab 4 — Port Scanning and System Vulnerability','STUDENT-ENTERED OBSERVATIONS — simulations are not actual laboratory evidence.','\nDescription'];
    for(const field of groups[0].fields)lines.push(field.label,get(field));
    lines.push('\nProcedure and Notes');
    for(const group of groups.slice(1).filter(group=>!['results','references'].includes(group.id))){
      lines.push('\n'+group.title);
      for(const field of group.fields)lines.push(field.label,get(field));
      if(group.id==='vendor-context')for(const [kind,title]of vendorKinds){lines.push(title);for(let i=1;i<=5;i++)lines.push('Rank '+i+': '+['vendor','value','source'].map(part=>values['rank-'+kind+'-'+i+'-'+part]||'[MISSING: '+part+']').join(' | '));}
      lines.push('[Screenshot: redacted actual '+group.title+' evidence]');
    }
    lines.push('\nResults and Reports');
    for(const field of groups.find(group=>group.id==='results').fields)lines.push(field.label,get(field));
    lines.push('\nImported evidence summary');
    if(imports.length)for(const item of imports)lines.push(item.name+' · '+item.type+' · '+item.summary+' · imported claims require verification.');
    else lines.push('[MISSING: actual authorized scan evidence, if required]');
    lines.push('\nReference and Acknowledgement');
    for(const field of groups.find(group=>group.id==='references').fields)lines.push(field.label,get(field));
    return lines.join('\n');
  }
  function limitedText(text,allowBareNmap=false){
    if(typeof text!=='string'||text.length>MAX_TEXT_BYTES)throw Error('Use a text evidence file no larger than 2 MB.');
    text=text.replace(/^\uFEFF/,'');
    // Nmap's bare marker declares no resources. Remove one exact marker before parsing.
    if(allowBareNmap)text=text.replace(/<!DOCTYPE\s+nmaprun\s*>/,'');
    if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('External/internal DTDs and entity declarations are not accepted. Only a bare <!DOCTYPE nmaprun> marker is supported for Nmap XML.');
    return text;
  }
  function address(value){
    if(typeof value!=='string'||value.length>80)return false;
    if(/^\d+\.\d+\.\d+\.\d+$/.test(value))return value.split('.').every(part=>Number(part)>=0&&Number(part)<=255);
    if(value.includes(':')&&value.includes('.')){
      const boundary=value.lastIndexOf(':'),tail=value.slice(boundary+1);
      if(!address(tail))return false;
      const parts=tail.split('.').map(Number);
      value=value.slice(0,boundary+1)+((parts[0]<<8)|parts[1]).toString(16)+':'+((parts[2]<<8)|parts[3]).toString(16);
    }
    if(!/^[0-9a-f:]+$/i.test(value)||!value.includes(':'))return false;
    const halves=value.split('::'),valid=part=>/^[0-9a-f]{1,4}$/i.test(part);
    if(halves.length===1){const groups=value.split(':');return groups.length===8&&groups.every(valid);}
    if(halves.length!==2)return false;
    const groups=halves.flatMap(part=>part?part.split(':'):[]);return groups.length<=7&&groups.every(valid);
  }
  function parseNmapText(input){
    const text=limitedText(input),hosts=[];let current=null;
    for(const line of text.split(/\r?\n/)){
      if(line.startsWith('Nmap scan report for ')){
        const value=line.slice(21).trim(),match=value.match(/^(.*?)\s+\(([^)]+)\)$/),ip=match?match[2]:value;
        if(!address(ip))throw Error('A Nmap host contains an invalid IP address.');
        current={ip,hostname:match?match[1]:'',status:'not stated',ports:[]};hosts.push(current);
        if(hosts.length>500)throw Error('Limit imports to 500 hosts.');
      } else if(current&&/^Host is up\b/.test(line))current.status='up';
      else if(current&&/^Host seems down\b/.test(line))current.status='down';
      else if(current){
        const match=line.match(/^\s*(\d+)\/(tcp|udp)\s+(open\|filtered|closed\|filtered|open|closed|filtered|unfiltered)\s+(\S+)(?:\s+(.*))?$/);
        if(match){const port=Number(match[1]);if(port<1||port>65535)throw Error('A port is outside 1–65535.');current.ports.push({port,protocol:match[2],state:match[3],service:match[4].slice(0,120),version:(match[5]||'').slice(0,300)});if(current.ports.length>500)throw Error('Limit imports to 500 ports per host.');}
      }
    }
    if(!hosts.length)throw Error('No supported Nmap host records were found.');
    return {type:'Nmap text',hosts,summary:hosts.length+' imported host records'};
  }
  function parseNmapXML(input){
    const text=limitedText(input,true);
    if(typeof DOMParser==='undefined')throw Error('XML import requires a browser DOM parser.');
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(doc.querySelector('parsererror')||doc.documentElement.nodeName!=='nmaprun')throw Error('Choose a well-formed Nmap XML report.');
    const elements=[...doc.querySelectorAll('nmaprun > host')];
    if(!elements.length||elements.length>500)throw Error('Import between 1 and 500 Nmap host records.');
    const hosts=elements.map(host=>{
      const ip=[...host.querySelectorAll('address')].find(item=>['ipv4','ipv6'].includes(item.getAttribute('addrtype')))?.getAttribute('addr');
      if(!address(ip))throw Error('A Nmap host contains an invalid IP address.');
      const rawPorts=[...host.querySelectorAll('ports > port')];if(rawPorts.length>500)throw Error('Limit imports to 500 ports per host.');
      const ports=rawPorts.map(item=>{
        const port=Number(item.getAttribute('portid')),protocol=item.getAttribute('protocol');
        if(!Number.isInteger(port)||port<1||port>65535||!['tcp','udp'].includes(protocol))throw Error('Unsupported port or transport in Nmap XML.');
        const state=item.querySelector('state')?.getAttribute('state')||'not stated';
        if(!['open','closed','filtered','open|filtered','closed|filtered','unfiltered','not stated'].includes(state))throw Error('Unsupported Nmap port state.');
        const service=item.querySelector('service');
        return {port,protocol,state,service:(service?.getAttribute('name')||'unknown').slice(0,120),version:[service?.getAttribute('product'),service?.getAttribute('version')].filter(Boolean).join(' ').slice(0,300)};
      });
      return {ip,hostname:(host.querySelector('hostname')?.getAttribute('name')||'').slice(0,200),status:host.querySelector('status')?.getAttribute('state')||'not stated',ports};
    });
    return {type:'Nmap XML',hosts,summary:hosts.length+' imported host records'};
  }
  function csvRows(input){
    const text=limitedText(input),rows=[];let row=[],cell='',quoted=false,afterQuote=false;
    for(let i=0;i<text.length;i++){
      const character=text[i];
      if(afterQuote&&character!==','&&character!=='\n'&&character!=='\r')throw Error('Invalid characters after a quoted CSV field.');
      if(character==='"'){
        if(quoted&&text[i+1]==='"'){cell+='"';i++;}
        else if(!quoted&&cell.length)throw Error('Invalid CSV quoting.');
        else {if(quoted)afterQuote=true;quoted=!quoted;}
      } else if(!quoted&&(character===','||character==='\n'||character==='\r')){
        row.push(cell);cell='';afterQuote=false;
        if(character!==','){if(character==='\r'&&text[i+1]==='\n')i++;if(row.some(value=>value.trim()))rows.push(row);row=[];if(rows.length>501)throw Error('Limit CSV evidence to 500 findings.');}
      } else cell+=character;
      if(cell.length>2000)throw Error('Keep individual CSV cells below 2,000 characters.');
    }
    if(quoted)throw Error('Unclosed quoted CSV field.');
    if(cell.length||row.length){row.push(cell);if(row.some(value=>value.trim()))rows.push(row);}
    if(rows.length>501)throw Error('Limit CSV evidence to 500 findings.');
    return rows;
  }
  function parseCSV(input){
    const rows=csvRows(input);if(rows.length<2)throw Error('CSV needs a header and at least one finding.');
    const headers=rows.shift().map(value=>value.trim().toLowerCase().replaceAll(' ','_'));
    if(new Set(headers).size!==headers.length)throw Error('CSV headers must be unique.');
    const aliases={host:['host','ip','ip_address'],title:['title','vulnerability','name'],severity:['severity','risk'],cve:['cve','cve_id'],remediation:['remediation','solution']};
    const index=name=>aliases[name].map(key=>headers.indexOf(key)).find(position=>position>=0);
    const positions=Object.fromEntries(Object.keys(aliases).map(name=>[name,index(name)]));
    if(['host','title','severity'].some(key=>positions[key]===undefined))throw Error('CSV requires host, title (or vulnerability), and severity columns. Optional columns: cve and remediation.');
    const findings=rows.map(row=>{
      if(row.length!==headers.length)throw Error('CSV row width does not match its header.');
      const value=name=>positions[name]===undefined?'':row[positions[name]].trim();
      if(!address(value('host')))throw Error('CSV host must be an IPv4 or IPv6 address.');
      if(!value('title'))throw Error('Each finding needs a title.');
      if(!['none','info','informational','low','medium','moderate','high','critical','unknown'].includes(value('severity').toLowerCase()))throw Error('Use a recognized severity label.');
      if(value('cve')&&!/^CVE-\d{4}-\d{4,}$/i.test(value('cve')))throw Error('Use a valid CVE identifier or leave it empty.');
      return {host:value('host'),title:value('title'),severity:value('severity'),cve:value('cve'),remediation:value('remediation')};
    });
    return {type:'Vulnerability CSV',findings,summary:findings.length+' imported scanner findings (not independently confirmed)'};
  }
  const api={groups,fields,vendorKinds,cleanValues,report,address,parseNmapText,parseNmapXML,parseCSV,csvRows,storageKey:STORAGE_KEY};
  window.Lab4Evidence=Object.freeze(api);
  function boot(){
    const $=id=>document.getElementById(id),evidence=$('lab4-evidence-workspace'),workspace=$('lab4-report-workspace');
    if(!evidence||!workspace)return;
    const make=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
    const button=(id,text)=>{const node=make('button',text);node.id=id;node.type='button';node.className='research-button';return node;};
    const imports=[],images=[];let draft={},saveFailed=false;
    const status=make('p');status.id='lab4-evidence-status';status.setAttribute('role','status');
    const help=make('p','Imported actual scan reports remain in this page’s memory. The importer never scans a target. Imported claims require your verification. Use only reports and screenshots you are authorized to inspect.');
    const typeLabel=make('label','Evidence format'),type=make('select');type.id='lab4-import-type';
    for(const [value,label]of [['xml','Nmap XML'],['text','Nmap plain text'],['csv','Vulnerability CSV']]){const option=make('option',label);option.value=value;type.append(option);}typeLabel.append(type);
    const fileLabel=make('label','Local report file — max 2 MB'),file=make('input');file.type='file';file.id='lab4-import-file';file.accept='.xml,.txt,.nmap,.csv';fileLabel.append(file);
    const importButton=button('lab4-import','Import evidence'),clearImports=button('lab4-import-clear','Clear imported evidence');
    const sample=make('details');sample.append(make('summary','Supported CSV columns and limits'),make('p','Required columns: host, title (or vulnerability), severity. Optional: cve, remediation. Use IPv4/IPv6 hosts, recognized severity labels, at most 500 findings. XML imports support Nmap host/port records. A bare <!DOCTYPE nmaprun> marker is removed locally; external/internal DTDs and entity declarations are rejected. Imported content is displayed as text.'));
    const imported=make('div');imported.id='lab4-import-preview';imported.className='lab4-import-preview';
    const screenshotLabel=make('label','Redacted screenshot — PNG, JPEG or WebP, max 5 MB'),screenshot=make('input');screenshot.type='file';screenshot.id='lab4-screenshot';screenshot.accept='image/png,image/jpeg,image/webp';screenshotLabel.append(screenshot);
    const screenshotList=make('div');screenshotList.id='lab4-screenshots';
    evidence.append(help,typeLabel,fileLabel,importButton,clearImports,sample,screenshotLabel,status,imported,screenshotList);
    const form=make('form');form.id='lab4-report-form';
    const notice=make('p','Your written observations automatically save on this device in browser storage. Imports and screenshot images are not saved. Avoid credentials and private payloads. Review or reset this draft on shared devices. Actual observation fields begin empty; simulations never fill them.');
    const progress=make('p');progress.id='lab4-report-progress';progress.setAttribute('role','status');
    const reportStatus=make('p');reportStatus.id='lab4-report-status';reportStatus.setAttribute('role','status');
    for(const group of groups){
      const details=make('details'),summary=make('summary',group.title),grid=make('div');grid.className='lab4-evidence-fields';details.append(summary,grid);
      for(const field of group.fields){const label=make('label',field.label),input=make('textarea');input.name=field.key;input.rows=2;input.maxLength=2000;input.placeholder='Your actual observation or [MISSING: evidence needed]';label.append(input);grid.append(label);}
      if(group.id==='vendor-context')for(const [kind,title]of vendorKinds){
        const wrap=make('div');wrap.className='a8-table';const table=make('table'),head=make('thead'),row=make('tr');table.append(make('caption',title));
        for(const label of ['Rank','Vendor','Observed metric value','Source URL']){const cell=make('th',label);cell.scope='col';row.append(cell);}head.append(row);table.append(head);
        const body=make('tbody');for(let i=1;i<=5;i++){
          const row=make('tr'),rank=make('th',String(i));rank.scope='row';row.append(rank);
          for(const part of ['vendor','value','source']){const cell=make('td'),input=make('input');input.name='rank-'+kind+'-'+i+'-'+part;input.maxLength=2000;input.setAttribute('aria-label',title+' rank '+i+' '+part);cell.append(input);row.append(cell);}body.append(row);
        }table.append(body);wrap.append(table);details.append(wrap);
      }
      form.append(details);
    }
    const actions=make('div');actions.className='a8-actions';
    const preview=button('lab4-report-preview','Preview report'),downloadText=button('lab4-report-download','Download report'),downloadJSON=button('lab4-report-json','Download observations'),print=button('lab4-report-print','Print report'),reset=button('lab4-report-reset','Reset saved draft');
    actions.append(preview,downloadText,downloadJSON,print,reset);
    const resetConfirm=make('div');resetConfirm.id='lab4-reset-confirm';resetConfirm.hidden=true;resetConfirm.append(make('p','Delete the Lab 4 saved observations and current imported evidence? This affects this device’s Lab 4 draft only.'));
    const confirm=button('lab4-reset-confirm-yes','Confirm reset'),cancel=button('lab4-reset-confirm-no','Keep my draft');resetConfirm.append(confirm,cancel);
    const output=make('pre');output.id='lab4-report-output';output.className='lab1-output';output.style.whiteSpace='pre-wrap';
    workspace.append(notice,progress,form,actions,resetConfirm,reportStatus,output);
    function values(){return cleanValues(Object.fromEntries(new FormData(form)));}
    function updateProgress(){const current=Object.fromEntries(new FormData(form));progress.textContent=fields.filter(field=>String(current[field.key]||'').trim()).length+' / '+fields.length+' written fields completed. Counts reflect your entries, not independent verification.';}
    function save(){try{draft=values();localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,values:draft}));reportStatus.textContent='Draft saved locally on this device.';saveFailed=false;}catch(error){reportStatus.textContent=error.message||'Browser storage is unavailable. Download your draft before leaving.';saveFailed=true;}updateProgress();}
    function load(){try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){if(raw.length>500000)throw Error('Saved draft is too large. Reset it or use a local download.');const saved=JSON.parse(raw);if(saved.version!==1)throw Error('Saved draft version is unsupported.');draft=cleanValues(saved.values||{});for(const field of fields)form.elements.namedItem(field.key).value=draft[field.key];reportStatus.textContent='Restored your saved local Lab 4 observations.';}}catch(error){reportStatus.textContent=error.message||'Could not read local draft.';}updateProgress();}
    form.addEventListener('input',save);form.addEventListener('submit',event=>event.preventDefault());
    function renderImports(){imported.replaceChildren();for(const [index,item]of imports.entries()){
      const detail=make('details'),pre=make('pre');detail.append(make('summary','IMPORTED ACTUAL EVIDENCE · '+item.name+' · '+item.data.summary));pre.textContent=JSON.stringify(item.data,null,2);detail.append(pre);
      const remove=button('lab4-import-remove-'+index,'Remove this import');remove.addEventListener('click',()=>{imports.splice(index,1);renderImports();});detail.append(remove);imported.append(detail);
    }}
    importButton.addEventListener('click',async()=>{
      try{const chosen=file.files?.[0];if(!chosen)throw Error('Choose an evidence file first.');if(chosen.size>MAX_TEXT_BYTES)throw Error('Use a report file no larger than 2 MB.');if(imports.length>=5)throw Error('Keep at most five imported reports in memory.');const parser={xml:parseNmapXML,text:parseNmapText,csv:parseCSV}[type.value];if(!parser)throw Error('Choose a listed evidence format.');
        const data=parser(await chosen.text());imports.push({name:chosen.name.slice(0,200),data});renderImports();status.textContent='Imported locally as actual provided evidence. Its claims have not been independently confirmed.';file.value='';
      }catch(error){status.textContent=error.message;}
    });
    clearImports.addEventListener('click',()=>{imports.length=0;renderImports();status.textContent='Imported reports cleared from page memory.';});
    function clearImages(){for(const item of images)URL.revokeObjectURL(item.url);images.length=0;screenshotList.replaceChildren();screenshot.value='';}
    function renderImages(){screenshotList.replaceChildren();images.forEach((item,index)=>{const figure=make('figure'),image=make('img');image.src=item.url;image.alt='Student-provided screenshot '+item.name;image.className='lab4-evidence-image';const remove=button('lab4-image-remove-'+index,'Remove screenshot');remove.addEventListener('click',()=>{URL.revokeObjectURL(item.url);images.splice(index,1);renderImages();});figure.append(image,make('figcaption','IMPORTED SCREENSHOT · '+item.name+' · attach separately to your submission'),remove);screenshotList.append(figure);});}
    screenshot.addEventListener('change',async()=>{
      try{const chosen=screenshot.files?.[0];if(!chosen)return;if(chosen.size>5*1024*1024)throw Error('Screenshot must be at most 5 MB.');if(images.length>=5)throw Error('Keep at most five screenshots in memory.');const bytes=new Uint8Array(await chosen.slice(0,12).arrayBuffer());
        const png=chosen.type==='image/png'&&[137,80,78,71,13,10,26,10].every((value,i)=>bytes[i]===value),jpeg=chosen.type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255,webp=chosen.type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
        if(!png&&!jpeg&&!webp)throw Error('Choose a valid PNG, JPEG or WebP screenshot. SVG and other formats are not accepted.');images.push({name:chosen.name.slice(0,200),url:URL.createObjectURL(chosen)});renderImages();status.textContent='Screenshot preview remains in memory only. It is not embedded in report downloads.';
      }catch(error){status.textContent=error.message;}finally{screenshot.value='';}
    });
    const summaries=()=>imports.map(item=>({name:item.name,type:item.data.type,summary:item.data.summary}));
    function currentReport(){return report(values(),summaries());}
    function show(){try{output.textContent=currentReport();reportStatus.textContent='Preview ready. Missing actual evidence remains marked.';return output.textContent;}catch(error){reportStatus.textContent=error.message;return null;}}
    preview.addEventListener('click',show);
    function download(name,content,mime){const url=URL.createObjectURL(new Blob([content],{type:mime})),anchor=make('a');anchor.href=url;anchor.download=name;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);reportStatus.textContent='Local download requested. Screenshot files must be attached separately.';}
    downloadText.addEventListener('click',()=>{const content=show();if(content!==null)download('lab4-report.txt',content,'text/plain;charset=utf-8');});
    downloadJSON.addEventListener('click',()=>{try{download('lab4-observations.json',JSON.stringify({source:'Student-entered observations',version:1,values:values(),importedEvidence:summaries(),screenshots:images.map(item=>item.name)},null,2),'application/json');}catch(error){reportStatus.textContent=error.message;}});
    print.addEventListener('click',()=>{
      const text=show();if(text===null)return;const frame=make('iframe');frame.className='lab4-report-print';frame.title='Print-only Lab 4 report';frame.style.display='none';document.body.append(frame);
      const doc=frame.contentDocument;doc.open();doc.write('<!doctype html><html lang="en"><head><title>Lab 4 report</title><style>body{font:12px/1.5 sans-serif;margin:24px}pre{white-space:pre-wrap;overflow-wrap:anywhere}@page{margin:18mm}</style></head><body></body></html>');doc.close();doc.body.append(doc.createElement('pre'));doc.querySelector('pre').textContent=text;
      frame.contentWindow.focus();frame.contentWindow.print();setTimeout(()=>frame.remove(),2000);
    });
    reset.addEventListener('click',()=>{resetConfirm.hidden=false;confirm.focus();});cancel.addEventListener('click',()=>{resetConfirm.hidden=true;reset.focus();});
    confirm.addEventListener('click',()=>{try{localStorage.removeItem(STORAGE_KEY);}catch(error){reportStatus.textContent='Could not clear browser storage. Check site storage permissions.';return;}form.reset();draft={};imports.length=0;renderImports();clearImages();output.textContent='';resetConfirm.hidden=true;reportStatus.textContent='Lab 4 saved draft and current evidence cleared.';updateProgress();reset.focus();});
    document.addEventListener('kean:session-end',()=>{imports.length=0;renderImports();clearImages();});
    window.addEventListener('pagehide',clearImages);
    load();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
/* LAB4 EVIDENCE:END */
