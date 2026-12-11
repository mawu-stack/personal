/* LAB3 INSTRUCTOR:BEGIN */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const make = (tag,text) => {
    const element=document.createElement(tag);
    if(text!==undefined)element.textContent=text;
    return element;
  };
  const questions=[
    ['ping-packets','3.1','What packets are sent during a ping request?','Echo requests and matching echo replies use ICMP. ARP may precede them when a local next-hop mapping is missing.','The packet list includes four IPv4 echo requests and four replies.'],
    ['broadcast','3.1','What is the hexadecimal broadcast address?','The Ethernet broadcast destination is ff:ff:ff:ff:ff:ff.','Inspect the Ethernet destination in ARP request 13.'],
    ['ethernet-order','3.1','Which Ethernet header field comes first?','In the Ethernet II header, destination MAC precedes source MAC, followed by EtherType. The frame preamble is outside this displayed header.','The first six frame bytes in packet 13 are ff.'],
    ['arp-fields','3.1','What fields appear in the ARP header?','Hardware type, protocol type, address lengths, opcode, sender hardware/protocol addresses and target hardware/protocol addresses.','Packets 13 and 14 show all ARP fields.'],
    ['arp-compare','3.1','What differences exist between ARP requests and replies?','A typical initial request is an Ethernet broadcast with opcode 1 and an unknown target MAC. The reply usually unicasts the mapping to the requester with opcode 2.','Compare packets 13 and 14.'],
    ['ping-protocol','3.1','Which protocol does ping use?','Ping normally uses ICMP echo messages. IPv6 uses ICMPv6.','This IPv4 example uses ICMP types 8 and 0.'],
    ['udp-ports','3.1','What are the observed UDP source and destination ports?','Inspect both transport fields. An ephemeral source port commonly identifies the client socket.','DNS query 5 uses example source port 53000 and destination 53.'],
    ['udp-checksum','3.1','What is the observed UDP checksum?','Record the checksum shown by your actual capture. Checksums can appear unusual with NIC offloading.','Read the computed UDP checksum in packet 5.'],
    ['tcp-ports','3.1','What are the observed TCP source and destination ports?','Record the selected TCP flow and its direction. The server port becomes a source port in the return direction.','Telnet example 21 uses 51006 → 23. SSH example 23 uses 51007 → 22.'],
    ['tcp-checksum','3.1','What is the observed TCP checksum?','TCP covers its header, data and IP pseudo-header with a checksum. Record your selected packet and actual value.','Read the computed TCP checksum in packet 21.'],
    ['headers-compare','3.1','How do TCP and UDP headers differ?','UDP has an 8-byte header with ports, length and checksum. TCP has a minimum 20-byte header with sequence/acknowledgment numbers, flags, window and checksum, plus optional fields.','The synthetic frames use 8-byte UDP and 20-byte TCP headers.'],
    ['passwd','3.2A','What information does /etc/passwd contain?','Account name, password-field placeholder, UID, GID, comment, home directory and login shell. Modern systems commonly keep password hashes in protected shadow storage.','The terminal shows one fictional demo account with x as a placeholder.'],
    ['transfer-protocols','3.2A','Which protocols appear during secure file transfer?','SFTP is a file-transfer protocol carried over SSH, usually over TCP and IP. Verify your own capture.','The local transfer workflow references SSH packet 23.'],
    ['ftp-visible','3.2A','Are FTP packets visible during SFTP?','SFTP does not use FTP commands. A conventional post-key-exchange capture shows encrypted SSH traffic.','The scenario has SSH traffic and no FTP channel.'],
    ['ssh-ports','3.2A','What ports are used during SSH communication?','The server commonly listens on TCP 22. The client usually uses an ephemeral port. Configuration can differ.','The SSH example has 51007 → 22.'],
    ['https-visible','3.2A','Are cleartext HTTP packets visible during HTTPS communication?','An ordinary capture without decryption keys shows TLS-protected application data. IP and transport metadata remain observable.','Compare the readable synthetic HTTP request in 4 with the opaque TLS placeholder in 12.'],
    ['mail-response','3.2B','What response was received from the mail server?','Record only the non-sensitive status response from your authorized activity or explain that access was blocked.','Packet 9 contains a fictional 220 ESMTP greeting. No mail server was contacted.'],
    ['mail-weakness','3.2B','What security weaknesses exist in traditional email transmission?','Legacy unencrypted transport can expose data. Displayed sender fields can be forged. Domain authentication and TLS address different parts of the problem.','The local header comparison illustrates a forged displayed sender.'],
    ['mail-compare','3.2B','How do normal and spoofed email headers differ?','Compare envelope identity, displayed From, Reply-To, trusted Received records and receiver-added authentication results.','The spoofed fixture fails alignment and points replies at an unrelated example domain.'],
    ['investigate','3.2B','How can suspicious sender information be investigated?','Use the provider’s original-header view and trusted receiving-server records. Check SPF, DKIM and DMARC alignment, then verify the request independently. Domain authentication does not establish a person’s identity.','Comparison fields are fictional, receiver-supplied teaching examples.'],
    ['sessions','3.2B','Were additional account sessions observed?','Review active sessions and devices in your own provider settings. Record a sanitized summary without tokens or precise device/location identifiers.','No real account activity is loaded.'],
    ['permissions','3.2B','Were third-party application permissions observed?','Review connected apps and scopes in your own account. Record only a non-sensitive summary and follow provider guidance for removing access.','The local account model includes one fictional read-only app.']
  ].map(([id,part,prompt,theory,example])=>({id,part,prompt,theory,example}));
  const fields={};
  for(const question of questions) {
    fields['theory-'+question.id]='Your theoretical answer · '+question.prompt;
    fields['actual-'+question.id]='Your actual observation · '+question.prompt;
    fields['status-'+question.id]='Observation status · '+question.prompt;
  }
  for(const [name,label] of [['transport-notes','Lab 3.1 Network Transport observations'],['ftp-notes','Lab 3.2 Lab A FTP Communication observations'],
    ['email-notes','Lab 3.2 Lab B Email Protocols observations'],['restrictions','Campus access restrictions and activities not completed'],
    ['solutions','Solutions and limitations'],['analysis','Results and analysis']])fields[name]=label;
  function report(values) {
    const value=key=>String(values[key]||'').trim()||'[MISSING: '+fields[key]+']';
    const output=['\nInstructor procedure workspace'];
    for(const [part,title,key] of [['3.1','Lab 3.1 — Network Transport','transport-notes'],
      ['3.2A','Lab 3.2 — Lab A FTP Communication','ftp-notes'],['3.2B','Lab 3.2 — Lab B Email Protocols','email-notes']]) {
      output.push('\n'+title,value(key));
      for(const question of questions.filter(question=>question.part===part)) {
        const status=values['status-'+question.id]||'pending';
        output.push(question.prompt,'Theoretical answer',value('theory-'+question.id),'Actual observation status',status,
          'Actual student observation',value('actual-'+question.id));
      }
      output.push('[Screenshot: redacted actual '+title+' evidence]');
    }
    output.push('\nResults and analysis',value('analysis'),'Campus restrictions',value('restrictions'),
      'Solutions and limitations',value('solutions'));
    return output;
  }
  function terminal() {
    return {connected:false,cwd:'/home/demo',directory:false,directoryMode:'0700',index:false,uploaded:false};
  }
  const allowedCommands=['ssh demo@obi2.kean.edu','pwd','ls -al','cd public_html','cd ..','cat /etc/passwd','passwd',
    'mkdir public_html','chmod 0755 public_html','create index.html','sftp put index.html','exit'];
  function runTerminal(state,command) {
    if(!allowedCommands.includes(command))return 'Choose a listed simulated command.';
    if(command==='ssh demo@obi2.kean.edu') {
      state.connected=true;state.cwd='/home/demo';
      return 'SIMULATED SSH connection to obi2.kean.edu using fictional account demo. TCP server port 22. Real campus access is untested.';
    }
    if(!state.connected)return 'Start the simulated SSH connection first.';
    switch(command) {
      case 'pwd':return state.cwd;
      case 'ls -al':return 'drwx------ demo demo .\n'+(state.directory?'d'+(state.directoryMode==='0755'?'rwxr-xr-x':'rwx------')+' demo demo public_html\n':'')+
        (state.index&&state.cwd.endsWith('public_html')?'-rw-r--r-- demo demo index.html':'');
      case 'cat /etc/passwd':return 'demo:x:1001:1001:Fictional Student:/home/demo:/bin/bash\nFields: account, placeholder, UID, GID, comment, home, shell.';
      case 'passwd':return 'Concept only. On an authorized server, use the password-change utility and its private prompt. This simulation never asks for a password.';
      case 'mkdir public_html':
        if(state.cwd!=='/home/demo')return 'Return to the simulated home directory first.';
        state.directory=true;return 'Created /home/demo/public_html in memory.';
      case 'chmod 0755 public_html':
        if(!state.directory||state.cwd!=='/home/demo')return 'Create public_html in the home directory first.';
        state.directoryMode='0755';return 'SIMULATED 0755 = owner rwx, group r-x, others r-x. Applied only to the sample directory.';
      case 'cd public_html':
        if(!state.directory)return 'Create public_html first.';
        state.cwd='/home/demo/public_html';return state.cwd;
      case 'cd ..':state.cwd='/home/demo';return state.cwd;
      case 'create index.html':
        if(state.cwd!=='/home/demo/public_html')return 'Enter public_html first.';
        state.index=true;return 'Created a fixed sample index.html in memory. No arbitrary HTML is accepted.';
      case 'sftp put index.html':
        if(!state.index)return 'Create the sample index.html first.';
        state.uploaded=true;return 'SIMULATED SFTP copy complete. Local sample → /home/demo/public_html/index.html. SSH packet 23 illustrates the transport.';
      case 'exit':state.connected=false;return 'Simulated session closed.';
    }
  }
  const emailHeaders={
    normal:[
      'SIMULATED NORMAL EMAIL — training.example is fictional',
      'Envelope MAIL FROM: notices@training.example',
      'Return-Path: <notices@training.example>',
      'From: Training Desk <notices@training.example>',
      'To: Student <student@learner.example>',
      'Reply-To: notices@training.example',
      'Received: from outbound.training.example (192.0.2.25) by mx.learner.example',
      'Authentication-Results: mx.learner.example;',
      ' spf=pass smtp.mailfrom=training.example;',
      ' dkim=pass header.d=training.example;',
      ' dmarc=pass header.from=training.example'
    ].join('\n'),
    spoofed:[
      'SIMULATED SPOOFED EMAIL — local illustration only',
      'Envelope MAIL FROM: notice@unrelated.example',
      'Return-Path: <notice@unrelated.example>',
      'From: Training Desk <notices@training.example>',
      'To: Student <student@learner.example>',
      'Reply-To: notice@unrelated.example',
      'Received: from outbound.unrelated.example (198.51.100.25) by mx.learner.example',
      'Authentication-Results: mx.learner.example;',
      ' spf=pass smtp.mailfrom=unrelated.example;',
      ' dkim=pass header.d=unrelated.example;',
      ' dmarc=fail header.from=training.example'
    ].join('\n')
  };
  function boot() {
    if(!$('lab3-network'))return;
    const completed=new Set();
    const progress=$('lab3-progress');
    function updateProgress() {
      const states=questions.map(question=>form.elements.namedItem('status-'+question.id)?.value);
      const actual=states.filter(value=>value==='observed').length;
      const restricted=states.filter(value=>value==='restricted').length;
      progress.textContent='Educational activities '+completed.size+'/5 · student-marked observations '+actual+'/'+questions.length+
        ' · restricted activities '+restricted+'. Observed status is supplied by the student.';
    }
    const form=$('lab3-report-form');
    function mark(name) {completed.add(name);updateProgress();}
    document.addEventListener('lab3:packet-selected',()=>mark('packet'));
    document.addEventListener('lab3:handshake',()=>mark('handshake'));
    const state=terminal();
    for(const command of allowedCommands) {
      const option=make('option',command);option.value=command;$('lab3-terminal-command').append(option);
    }
    function resetTerminal() {
      Object.assign(state,terminal());
      $('lab3-terminal-output').textContent='SIMULATED TERMINAL — choose a command.';
      $('lab3-transfer-status').textContent='No simulated file transferred.';
      $('lab3-index-preview').hidden=true;$('lab3-index-preview').removeAttribute('srcdoc');
    }
    $('lab3-terminal-form').addEventListener('submit',event=>{
      event.preventDefault();
      const command=$('lab3-terminal-command').value;
      const message=runTerminal(state,command);
      $('lab3-terminal-output').textContent='SIMULATED\n$ '+command+'\n'+message;
      $('lab3-transfer-status').textContent=state.uploaded?'One sample file copied in the simulation. No real server upload occurred.':'No simulated file transferred.';
      if(state.uploaded)mark('sftp');
      $('lab3-index-preview').hidden=!state.index;
      if(state.index)$('lab3-index-preview').srcdoc='<!doctype html><html lang="en"><title>Local lab preview</title><body><h1>Lab 3 sample page</h1><p>Local simulated index.html preview.</p></body></html>';
    });
    $('lab3-terminal-reset').addEventListener('click',resetTerminal);
    const cache=new Map();
    $('lab3-transport-form').addEventListener('submit',event=>{
      event.preventDefault();
      const command=$('lab3-transport-command').value;
      let output;
      if(command==='gateway')output='Default Gateway: 192.0.2.1\nAdapter IPv4: 192.0.2.10/24';
      else if(command==='arp-clear') {cache.clear();output='Sample ARP cache cleared.';}
      else if(command==='arp-view')output=cache.size?[...cache].map(([ip,mac])=>ip+'  '+mac).join('\n'):'Sample ARP cache is empty.';
      else if(command==='dns')output='> nslookup kean.edu\nServer: resolver.training.example\nAddress: 192.0.2.53\nName: kean.edu\nAddress: 203.0.113.20\nFictional answer, not a measurement. Inspect DNS packets 5 and 6.';
      else {
        const mappingMissing=!cache.has('192.0.2.1');
        cache.set('192.0.2.1','02:00:00:00:02:01');
        output=(mappingMissing?'ARP broadcast request and unicast reply resolve the gateway. Inspect packets 13 and 14.\n':'Gateway mapping already cached.\n')+
          Array.from({length:4},(_,i)=>'Reply '+(i+1)+' from 192.0.2.1 · 1 ms · TTL=64').join('\n')+
          '\nFour ICMP echo requests, four replies · 0% sample loss. Inspect the ICMP filter.';
      }
      $('lab3-transport-output').textContent='SIMULATED\n'+output;mark('transport');
    });
    $('lab3-email-normal').textContent=emailHeaders.normal;
    $('lab3-email-spoofed').textContent=emailHeaders.spoofed;
    $('lab3-email-compare').addEventListener('click',()=>{
      $('lab3-email-analysis').textContent='The displayed From is the same in both fixtures. In the spoofed case the envelope, signing domain and Reply-To use unrelated.example. SPF and DKIM can pass for that unrelated domain while DMARC fails alignment with training.example. Trust authentication results only when added by your receiving provider.';
      mark('email');
    });
    const answers=$('lab3-instructor-questions');
    for(const question of questions) {
      const detail=make('details'),summary=make('summary','Lab '+question.part+' · '+question.prompt);
      const hint=make('p','Theory guide — '+question.theory);
      const example=make('p','Simulated example — '+question.example);
      const theoryLabel=make('label','Your theoretical answer');
      const theory=make('textarea');theory.name='theory-'+question.id;theory.rows=2;theory.maxLength=1200;theoryLabel.append(theory);
      const statusLabel=make('label','Actual activity status');
      const status=make('select');status.name='status-'+question.id;
      for(const [value,label] of [['pending','Pending real activity'],['observed','Observed by me'],['restricted','Unable to complete — campus/access restriction']]) {
        const option=make('option',label);option.value=value;status.append(option);
      }
      statusLabel.append(status);
      const actualLabel=make('label','Your actual observation or restriction');
      const actual=make('textarea');actual.name='actual-'+question.id;actual.rows=2;actual.maxLength=1200;
      actual.placeholder='Your actual measurement, sanitized evidence or reason it could not be collected';
      actualLabel.append(actual);
      detail.append(summary,hint,example,theoryLabel,statusLabel,actualLabel);answers.append(detail);
    }
    form.addEventListener('input',updateProgress);
    form.addEventListener('change',updateProgress);
    form.addEventListener('reset',()=>queueMicrotask(updateProgress));
    document.addEventListener('kean:session-end',()=>{cache.clear();completed.clear();resetTerminal();updateProgress();});
    resetTerminal();updateProgress();
  }
  window.Lab3Instructor=Object.freeze({fields,questions,report,terminal,runTerminal,allowedCommands,emailHeaders});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();
/* LAB3 INSTRUCTOR:END */
