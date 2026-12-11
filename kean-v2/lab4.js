/* LAB4:BEGIN */
(() => {
  'use strict';
  const node=(tag,text)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=String(text);return element;};
  const text=value=>Array.isArray(value)?value.map(text).join('; '):value&&typeof value==='object'?Object.entries(value).map(([key,item])=>key+': '+text(item)).join('; '):String(value??'Requires manual research');
  const filterPackets=(packets,filter)=>packets.filter(packet=>filter==='all'||filter==='tcp.port == 80'&&[packet.sport,packet.dport].includes(80)||filter==='http'&&packet.protocol==='HTTP'||String(packet.protocol).toLowerCase()===filter||filter==='tcp'&&packet.transport==='TCP');
  window.Lab4UI=Object.freeze({filterPackets});
  function boot(){
    const $=id=>document.getElementById(id),root=$('lab4-workspace'),core=window.Lab4Core,research=window.Lab4Research||{};
    if(!root)return;
    if(!core||!Array.isArray(core.hosts)||!Array.isArray(core.profiles)){$('lab4-scan-status').textContent='The local teaching data is unavailable. Reload the page or check the lab scripts.';return;}
    const hosts=core.hosts,profiles=core.profiles;
    let selectedHost=hosts[0]?.id,result=null,scanTimer=null,captureTimer=null,scanIndex=0,captureIndex=0,captured=[],handshakeStep=0;
    const history=[];
    const active=()=>!document.hidden&&$('panel-tab-14').classList.contains('active');
    function safeLink(label,url){const item=node('a',label);try{const value=new URL(url);if(value.protocol==='https:'){item.href=value.href;item.target='_blank';item.rel='noopener noreferrer';}}catch{}return item;}
    function option(select,value,label){const item=node('option',label);item.value=value;select.append(item);}
    option($('lab4-target'),'subnet','Fixed subnet · four fictional targets');
    for(const host of hosts){option($('lab4-target'),host.id,host.ip+' · '+host.hostname);option($('lab4-risk-host'),host.id,host.ip+' · '+host.hostname);}
    for(const profile of profiles)option($('lab4-profile'),profile.id,profile.name);
    function prepare(){return core.simulate($('lab4-profile').value,$('lab4-target').value);}
    function showPreview(){
      const preview=prepare(),profile=profiles.find(item=>item.id===$('lab4-profile').value);
      $('lab4-command').textContent='SIMULATED — never executed\n'+preview.command;
      $('lab4-profile-help').textContent=profile?.description||'A fixed local teaching example.';
    }
    function resetCaptureForSelection(reason){stopAll(reason);captured=[];captureIndex=0;renderPackets();showPreview();}
    $('lab4-profile').addEventListener('change',()=>resetCaptureForSelection('Profile changed.'));
    $('lab4-target').addEventListener('change',()=>resetCaptureForSelection('Target changed.'));
    $('lab4-ipconfig').addEventListener('click',()=>{$('lab4-ipconfig-output').textContent='SIMULATED Windows IP Configuration\nEthernet adapter Teaching Network\n  Description . . . . : Virtual educational adapter\n  IPv4 Address . . . : '+core.scanner.ip+'\n  Subnet Mask . . . . : 255.255.255.248\n  Default Gateway . . : 192.0.2.1\nThese values are fixed examples, not your device configuration.';});
    function currentHost(){return hosts.find(host=>host.id===selectedHost)||hosts[0];}
    function availability(host){return result?.hosts.find(item=>item.id===host.id)?.availability||'Not yet observed';}
    function hostDetails(host){
      const wrapper=node('div');
      const observed=result?.hosts.find(item=>item.id===host.id);
      for(const [label,value]of [['Address',host.ip],['Hostname',host.hostname],['Availability',availability(host)],['Current-profile OS result',observed?.os||'No OS fingerprinting performed'],['Illustrative match confidence',observed?.confidence===null||observed?.confidence===undefined?'No estimate in this profile':observed.confidence+'% — simulated match estimate, not measured reliability'],['Device category',host.category],['Possible alternatives',observed?.confidence?host.alternatives:'Requires an OS-fingerprinting profile']])wrapper.append(node('p',label+' — '+text(value)));
      wrapper.append(node('p','The fixed service configuration below is teaching ground truth. It is not discovered by a host-only profile or verified on your computer.'));
      const list=node('ul');for(const port of host.ports||[])list.append(node('li',port.port+'/'+(port.protocol||'tcp')+' · '+port.state+' · '+port.service));wrapper.append(list);return wrapper;
    }
    function renderHost(){const host=currentHost();if(!host)return;$('lab4-host-title').textContent=host.hostname+' · '+host.ip;$('lab4-host-inspector').replaceChildren(hostDetails(host));$('lab4-host-details').replaceChildren(hostDetails(host));for(const button of $('lab4-topology').querySelectorAll('button[data-host]')){const chosen=button.dataset.host===host.id;button.setAttribute('aria-pressed',String(chosen));button.parentElement.classList.toggle('lab4-path-selected',chosen);}}
    function showTopologyPath(broadcast=false){
      $('lab4-topology').dataset.broadcast=String(broadcast);
      const toggle=$('lab4-broadcast-show');if(toggle)toggle.setAttribute('aria-pressed',String(broadcast));
      const detail=$('lab4-topology-path');if(detail)detail.textContent=broadcast?'SIMULATED ARP broadcast — the scanner sends one Ethernet broadcast onto the shared layer-2 network. Every connected teaching node receives the frame; only the requested owner should reply.':'Selected path — '+core.scanner.ip+' scanner → shared layer-2 network → '+currentHost().ip+'. Highlighting shows a teaching connection, not a live probe.';
    }
    function selectHost(id){selectedHost=id;$('lab4-risk-host').value=id;showTopologyPath();renderHost();renderRisk();}
    function renderTopology(){
      const scanner=node('div');scanner.className='lab4-scanner-node';scanner.append(node('strong','Virtual scanner'),node('span',core.scanner.ip),node('small','Source MAC '+core.scanner.mac));
      const bus=node('div');bus.className='lab4-l2-bus';bus.append(node('span','Shared layer-2 teaching network · 192.0.2.0/29'));
      const branches=node('div');branches.className='lab4-topology-branches';branches.append(...hosts.map(host=>{
        const branch=node('div');branch.className='lab4-topology-branch';
        const button=node('button');button.type='button';button.dataset.host=host.id;button.setAttribute('aria-pressed',String(host.id===selectedHost));
        button.append(node('strong',host.hostname),node('span',host.ip),node('small',availability(host)));button.addEventListener('click',()=>selectHost(host.id));branch.append(button);return branch;
      }));
      const controls=node('div');controls.className='a8-actions';const broadcast=node('button','Show ARP broadcast branches');broadcast.id='lab4-broadcast-show';broadcast.type='button';broadcast.className='research-button';broadcast.setAttribute('aria-pressed','false');broadcast.addEventListener('click',()=>showTopologyPath($('lab4-topology').dataset.broadcast!=='true'));controls.append(broadcast);
      const path=node('p');path.id='lab4-topology-path';path.setAttribute('role','status');
      $('lab4-topology').replaceChildren(scanner,bus,branches,controls,path);showTopologyPath();renderHost();
    }
    function renderPorts(){
      $('lab4-port-rows').replaceChildren();
      for(const host of result?.hosts||[]){
        const ports=['connect','syn','os','http'].includes(result.profileId)?host.ports||[]:[];
        for(const port of ports.length?ports:[null]){
          const row=node('tr'),cell=node('td'),button=node('button',host.ip);button.type='button';button.className='research-button';button.addEventListener('click',()=>selectHost(host.id));cell.append(button);
          row.append(cell,node('td',host.availability),node('td',port?port.port+'/'+port.protocol:'Not port-scanned'),node('td',port?.state||'—'),node('td',port?.service||'—'));$('lab4-port-rows').append(row);
        }
      }
    }
    function stats(){
      const rows=result?.hosts||[],up=rows.filter(host=>host.availability==='up'||host.availability==='Response observed before stop').length;
      $('lab4-scan-stats').replaceChildren(...[['Responding hosts',up],['Example packets',result?.packets.length||0],['Simulated trace duration',(result?.duration||0).toFixed(3)+' s']].map(([label,value])=>{const article=node('article');article.append(node('span',label),node('strong',value));return article;}));
    }
    function renderRisk(){
      const host=hosts.find(item=>item.id===$('lab4-risk-host').value)||currentHost();if(!host)return;
      const findings=host.findings||[],all=hosts.flatMap(item=>item.findings||[]);
      $('lab4-risk-stats').replaceChildren(...[['Virtual devices',hosts.length],['Configured open ports',hosts.flatMap(item=>item.ports||[]).filter(port=>port.state==='open').length],['Confirmed vulnerabilities',0]].map(([label,value])=>{const article=node('article');article.append(node('span',label),node('strong',value));return article;}));
      $('lab4-risk-details').replaceChildren(node('h4',host.hostname+' · '+host.ip),node('p','Illustrative OS — '+host.os),node('p','Open services — '+(host.ports||[]).filter(port=>port.state==='open').map(port=>port.port+'/'+port.protocol+' '+port.service).join(', ')));
      for(const finding of findings){const section=node('section');section.append(node('h4',finding.title||finding.name||'Review the service configuration'),node('p','SIMULATED POTENTIAL FINDING · '+text(finding.severity||'Unrated')),node('p',finding.description||'Verify product, version and exposure. No vulnerability is confirmed by an open port.'),node('p','Recommended verification / remediation — '+text(finding.remediation)));$('lab4-risk-details').append(section);}
      if(!findings.length)$('lab4-risk-details').append(node('p','No potential review findings are configured for this example. This does not establish that a real host is vulnerability-free.'));
      const counts={};for(const finding of all){const severity=finding.severity||'Unrated';counts[severity]=(counts[severity]||0)+1;}
      $('lab4-severity').replaceChildren(node('strong','Illustrative potential-finding distribution'),...Object.entries(counts).map(([severity,count])=>node('span',severity+' · '+count)));
    }
    $('lab4-risk-host').addEventListener('change',()=>selectHost($('lab4-risk-host').value));
    function finishScan(status){
      clearInterval(scanTimer);scanTimer=null;$('lab4-scan-start').disabled=false;$('lab4-scan-stop').disabled=true;
      if(result&&status!=='Completed')result={...result,hosts:result.hosts.map(host=>({...host,availability:captured.some(packet=>packet.source===host.ip)?'Response observed before stop':'Not observed before stop',ports:[],os:'No completed OS result',confidence:null})),output:'SIMULATED playback interrupted. '+scanIndex+' packets processed. No completed scan or OS inference is asserted.'};
      if(result)$('lab4-nmap-output').textContent=result.output;
      if(result){history.unshift({status,command:result.command,packets:scanIndex,duration:result.duration});history.length=Math.min(history.length,20);$('lab4-scan-history').replaceChildren(...history.map(item=>node('li','SIMULATED '+item.status+' · '+item.command+' · '+item.packets+' displayed packets · trace duration '+item.duration.toFixed(3)+' s')));}
      $('lab4-scan-status').textContent='SIMULATED '+status+'. '+scanIndex+' of '+(result?.packets.length||0)+' teaching packets processed. No probes were transmitted.';
      renderPorts();renderTopology();stats();
    }
    function stopScan(reason){if(scanTimer)finishScan(reason||'Stopped');}
    function stopCapture(reason){if(captureTimer){clearInterval(captureTimer);captureTimer=null;$('lab4-capture-status').textContent=reason||'Example capture stopped.';}$('lab4-capture-start').disabled=false;$('lab4-capture-stop').disabled=true;}
    function stopAll(reason){stopScan(reason);stopCapture(reason);}
    $('lab4-scan-start').addEventListener('click',()=>{
      stopAll('Restarted');result=prepare();scanIndex=0;captured=[];captureIndex=0;renderPackets();$('lab4-scan-progress').value=0;$('lab4-nmap-output').textContent='SIMULATED playback running. Final scan output appears after completion.';$('lab4-scan-start').disabled=true;$('lab4-scan-stop').disabled=false;
      $('lab4-scan-status').textContent='Simulated scan running. Packet playback is a teaching sequence, not measured network elapsed time.';
      const total=Math.max(1,result.packets.length);
      scanTimer=setInterval(()=>{if(!active()){stopAll('Paused because the lab is hidden.');return;}if(scanIndex<result.packets.length)captured.push(result.packets[scanIndex]);scanIndex++;$('lab4-scan-progress').value=Math.min(100,scanIndex/total*100);renderPackets();if(scanIndex>=total)finishScan('Completed');},110);
    });
    $('lab4-scan-stop').addEventListener('click',()=>stopScan('Stopped by student'));
    function inspect(packet){
      const info=node('p','SIMULATED packet '+packet.id+' · '+packet.source+' → '+packet.destination+' · '+packet.length+' bytes');
      $('lab4-packet-details').replaceChildren(info,...(packet.layers||[]).map(layer=>{const branch=node('details');branch.append(node('summary',layer.name));const list=node('ul');for(const field of layer.fields||[])list.append(node('li',field));branch.append(list);return branch;}));
      $('lab4-packet-bytes').textContent=core.dump(packet.bytes);
      for(const button of $('lab4-packet-rows').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.packet===String(packet.id)));
      showTopologyPath(packet.protocol==='ARP'&&packet.bytes.slice(0,6).every(value=>value===255));
    }
    function renderPackets(){
      const visible=filterPackets(captured,$('lab4-packet-filter').value);
      $('lab4-packet-rows').replaceChildren(...visible.map(packet=>{const row=node('tr');for(const value of [packet.id,Number(packet.time).toFixed(3),packet.source,packet.destination,packet.protocol,packet.length,packet.info||packet.summary])row.append(node('td',value));const cell=node('td'),button=node('button','Inspect '+packet.id);button.type='button';button.className='research-button';button.dataset.packet=packet.id;button.addEventListener('click',()=>inspect(packet));cell.append(button);row.append(cell);return row;}));
      if(visible.length)inspect(visible[visible.length-1]);else{$('lab4-packet-details').textContent='No captured example packets match this filter.';$('lab4-packet-bytes').textContent='Select or replay a matching packet.';showTopologyPath();}
      $('lab4-arp-timeline').replaceChildren(...captured.filter(packet=>packet.protocol==='ARP').map(packet=>node('li',Number(packet.time).toFixed(3)+' s · '+(packet.info||packet.summary)+' · '+packet.source+' → '+packet.destination)));
      if(!scanTimer&&!captureTimer)$('lab4-capture-status').textContent=captured.length+' captured teaching packets; '+visible.length+' match the display filter.';
    }
    $('lab4-packet-filter').addEventListener('change',renderPackets);
    function startCapture(restart=false){
      stopScan('Stopped for separate example capture');stopCapture();
      const fixture=prepare();
      if(restart){captured=[];captureIndex=0;}else captureIndex=captured.length;
      if(captureIndex>=fixture.packets.length){captured=[];captureIndex=0;}
      $('lab4-capture-start').disabled=true;$('lab4-capture-stop').disabled=false;$('lab4-capture-status').textContent='Replaying generated example packets. No real capture is active.';
      captureTimer=setInterval(()=>{if(!active()){stopAll('Playback stopped while hidden.');return;}if(captureIndex<fixture.packets.length)captured.push(fixture.packets[captureIndex++]);renderPackets();if(captureIndex>=fixture.packets.length){stopCapture('Example replay complete. '+captured.length+' generated packets captured.');}},140);
    }
    $('lab4-capture-start').addEventListener('click',()=>startCapture());$('lab4-capture-stop').addEventListener('click',()=>stopCapture('Example capture stopped.'));
    $('lab4-capture-restart').addEventListener('click',()=>startCapture(true));$('lab4-capture-clear').addEventListener('click',()=>{stopAll('Examples cleared.');captured=[];captureIndex=0;renderPackets();});
    const viewButtons=[...root.querySelectorAll('[data-lab4-view]')];
    function view(button){for(const item of viewButtons){const selected=item===button;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;$('lab4-'+item.dataset.lab4View+'-view').hidden=!selected;}}
    for(const [index,button]of viewButtons.entries()){button.addEventListener('click',()=>view(button));button.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight')next=(index+1)%viewButtons.length;if(event.key==='ArrowLeft')next=(index+viewButtons.length-1)%viewButtons.length;if(event.key==='Home')next=0;if(event.key==='End')next=viewButtons.length-1;if(next!==undefined){event.preventDefault();view(viewButtons[next]);viewButtons[next].focus();}});}
    function comparison(){
      const connect=core.simulate('connect','web'),syn=core.simulate('syn','web');
      const rows=[['Connection completion','Yes, SYN → SYN/ACK → ACK','No, reset after SYN/ACK'],['Open-port signature','SYN / SYN-ACK / ACK / close','SYN / SYN-ACK / RST'],['Closed-port signature','SYN / RST-ACK','SYN / RST-ACK'],['Filtered-port signature','No reply in the modeled interval','No reply in the modeled interval'],['Raw-packet privileges','Typically not required','Typically required; platform-dependent'],['Simulated discovered open ports',connect.hosts.flatMap(host=>host.ports||[]).filter(port=>port.state==='open').length,syn.hosts.flatMap(host=>host.ports||[]).filter(port=>port.state==='open').length],['Simulated trace duration',connect.duration.toFixed(3)+' s',syn.duration.toFixed(3)+' s'],['Generated packet count',connect.packets.length,syn.packets.length]];
      $('lab4-scan-comparison').replaceChildren(...rows.map(values=>{const row=node('tr');row.append(...values.map(value=>node('td',value)));return row;}));
    }
    function handshake(){
      for(const id of ['lab4-connect-handshake','lab4-syn-handshake'])[...$(id).children].forEach((item,index)=>{if(index===handshakeStep-1)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');});
      $('lab4-handshake-status').textContent=handshakeStep?['Both send SYN.','An open service returns SYN/ACK.','Connect sends ACK; SYN scanning sends RST.','Connect has completed the handshake and closes the example connection.'][handshakeStep-1]:'Ready to compare the first SYN.';$('lab4-handshake-step').disabled=handshakeStep===4;
    }
    $('lab4-handshake-step').addEventListener('click',()=>{handshakeStep=Math.min(4,handshakeStep+1);handshake();});$('lab4-handshake-reset').addEventListener('click',()=>{handshakeStep=0;handshake();});
    const records=research.records||[];
    function recordFields(record){
      const wrapper=node('div'),dl=node('dl');dl.className='lab4-record-fields';
      const fields=[['CVE',record.id||record.cve],['Title',record.title],['Description',record.description],['Affected products',record.products||record.affected],['Published',record.published||record.publicationDate],['Last modified',record.modified||record.lastModified],['CVSS version',record.cvss?.version||record.cvssVersion],['Base score',record.cvss?.baseScore??record.baseScore],['Impact score',record.cvss?.impactScore??record.impactScore],['Exploitability score',record.cvss?.exploitabilityScore??record.exploitabilityScore],['Severity',record.cvss?.severity||record.severity],['Vector',record.cvss?.vector||record.vector],['Remediation',record.remediation],['Record checked',record.checked||research.checked||research.verifiedAt]];
      for(const [label,value]of fields)dl.append(node('dt',label),node('dd',text(value)));wrapper.append(dl);
      if(record.implications)wrapper.append(node('p','Security implications — '+text(record.implications)));
      for(const source of record.references||[]){const p=node('p');p.append(safeLink(source.label||source.name||source.url||String(source),source.url||source));wrapper.append(p);}
      if(record.rapid7)wrapper.append(node('p','Rapid7 research — '+text(record.rapid7)));
      if(record.exploitListing)wrapper.append(node('p','Exploit-listing verification — '+text(record.exploitListing)));
      return wrapper;
    }
    for(const record of records)option($('lab4-cve-select'),record.id||record.cve,(record.id||record.cve)+' · '+record.title);
    function renderRecord(id){const record=records.find(item=>(item.id||item.cve)===id);$('lab4-cve-record').replaceChildren();if(record){$('lab4-cve-record').append(recordFields(record));$('lab4-cve-status').textContent='VERIFIED PUBLIC RECORD SNAPSHOT — source details below. This is not a finding on a simulated or real host.';}else{$('lab4-cve-status').textContent='No saved public snapshot for this identifier. Use the official resources for manual research; no API lookup was made.';if(/^CVE-\d{4}-\d{4,}$/i.test(id))$('lab4-cve-record').append(safeLink('Open official CVE record','https://www.cve.org/CVERecord?id='+encodeURIComponent(id.toUpperCase())));}}
    $('lab4-cve-select').addEventListener('change',()=>renderRecord($('lab4-cve-select').value));$('lab4-cve-show').addEventListener('click',()=>{const id=$('lab4-cve-query').value.trim().toUpperCase();if(!/^CVE-\d{4}-\d{4,}$/.test(id)){$('lab4-cve-status').textContent='Enter a CVE identifier such as CVE-2022-30216.';return;}renderRecord(id);});
    const required=records.find(item=>(item.id||item.cve)==='CVE-2022-30216');$('lab4-case-study').replaceChildren(required?recordFields(required):node('p','The case study snapshot is unavailable. Verify its description, scores, affected products and remediation with Microsoft and NVD before answering.'));
    for(const source of research.sources||[]){const item=node('li');item.append(safeLink(source.label,source.url));$('lab4-research-links').append(item);}if(records.length)renderRecord(records[0].id||records[0].cve);
    let policyLoaded=false;
    $('lab4-policy-import').addEventListener('click',()=>{policyLoaded=true;$('lab4-policy-compare').disabled=false;$('lab4-policy-status').textContent='SIMULATED GPO baseline loaded into page memory. No file or policy was imported into Windows.';});
    $('lab4-policy-compare').addEventListener('click',()=>{if(!policyLoaded)return;const rows=[['Minimum password length','14 characters','8 characters','Different'],['Audit logon events','Success and failure','Success only','Different'],['Account lockout review','Defined example policy','Not recorded','Requires review']];$('lab4-policy-rows').replaceChildren(...rows.map(values=>{const row=node('tr');row.append(...values.map(value=>node('td',value)));return row;}));$('lab4-policy-status').textContent='SIMULATED View / Compare complete. Differences are review prompts, not CVE findings. Never apply a baseline without authorization and compatibility testing.';});
    $('lab4-lynis').addEventListener('click',()=>{$('lab4-lynis-output').textContent='SIMULATED LYNIS-STYLE REPORT\n'+(research.lynis?.lines||['Configuration checks reviewed in an educational example.','Warning: fictional remote-login policy requires review.','Suggestion: verify patch status and logging configuration.','No live system data, audit score, or commands were collected.']).join('\n');});
    const scanners=research.scanners||[];for(const scanner of scanners)option($('lab4-scanner'),scanner.id,scanner.name);
    function renderScanner(){const scanner=scanners.find(item=>item.id===$('lab4-scanner').value);if(!scanner){$('lab4-scanner-details').textContent='Use the official scanner resources to complete the manual comparison.';return;}const dl=node('dl');dl.className='lab4-record-fields';for(const key of ['purpose','environments','reporting','prioritization','remediation','licensing'])dl.append(node('dt',key.charAt(0).toUpperCase()+key.slice(1)),node('dd',text(scanner[key])));$('lab4-scanner-details').replaceChildren(node('h4',scanner.name),dl,safeLink('Official product and licensing details',scanner.url));}
    $('lab4-scanner').addEventListener('change',renderScanner);renderScanner();
    const quiz=[['Does an open port establish a vulnerability?',['Yes','No'],1,'A service needs product, version, configuration and advisory verification.'],['What does -sn do?',['Host discovery without port scanning','Scan every TCP port'],0,'-sn suppresses the port-scanning phase.'],['Does SYN scanning complete a normal open-port handshake?',['Yes','No'],1,'The illustrated exchange resets after SYN/ACK.'],['What does the Security Compliance Toolkit principally assess?',['Policy configuration and baselines','Every possible CVE automatically'],0,'Configuration comparison and vulnerability enumeration are distinct activities.']];
    quiz.forEach(([question,answers],index)=>{const field=node('fieldset');field.append(node('legend',question));answers.forEach((answer,value)=>{const label=node('label'),input=node('input');input.type='radio';input.name='lab4-quiz-'+index;input.value=value;label.append(input,document.createTextNode(answer));field.append(label);});$('lab4-quiz').append(field);});const check=node('button','Check answers');check.className='research-button';$('lab4-quiz').append(check);
    $('lab4-quiz').addEventListener('submit',event=>{event.preventDefault();const values=new FormData(event.currentTarget),correct=quiz.filter((item,index)=>values.get('lab4-quiz-'+index)===String(item[2])).length;$('lab4-quiz-status').replaceChildren(node('strong',correct+' of '+quiz.length+' correct.'),...quiz.map(item=>node('p',item[3])));});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll('Playback stopped because the document is hidden.');});document.addEventListener('kean:session-end',()=>stopAll('Demo session ended.'));
    new MutationObserver(()=>{if(!active())stopAll('Playback stopped after leaving Lab 4.');}).observe($('panel-tab-14'),{attributes:true,attributeFilter:['class']});
    window.keanCommandRegistry?.register('Open Lab 4',['open lab 4','open lab four','open port scanning lab','open vulnerability lab'],say=>{window.switchTab('tab-14');say('Opened Lab 4. Port scanning and system vulnerability.');},'Navigate',$('tab-btn-14'));
    showPreview();renderTopology();renderRisk();renderPackets();comparison();stats();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
/* LAB4:END */
