/* LAB4 deterministic teaching model. This module performs no I/O. */
(() => {
  'use strict';
  const scanner={ip:'192.0.2.2',mac:'02:00:00:00:04:02'};
  const host=(id,last,hostname,os,category,ports,up=true)=>({id,ip:'192.0.2.'+last,mac:'02:00:00:00:04:'+last.toString(16).padStart(2,'0'),hostname,os,category,confidence:up?92:null,alternatives:up?['Other TCP/IP stacks may produce similar responses.']:[],availability:up?'up':'no response',ports:ports.map(([port,state,service])=>({port,state,service,protocol:'tcp'})),findings:up?[{title:'Service exposure needs authorized review',severity:'Review',status:'Potential — not a confirmed vulnerability',remediation:'Confirm service ownership, exact version and patch state; restrict unnecessary exposure. An open port does not prove a vulnerability.'}]:[]});
  const hosts=[
    host('gateway',1,'gateway.lab.example','Illustrative network appliance','Gateway',[[22,'open','ssh'],[80,'closed','http'],[443,'open','https'],[445,'filtered','microsoft-ds']]),
    host('web',3,'web.lab.example','Illustrative Linux system','Web server',[[22,'open','ssh'],[80,'open','http'],[443,'open','https'],[445,'filtered','microsoft-ds']]),
    host('server',4,'server.lab.example','Illustrative Windows Server 2022','Server',[[22,'closed','ssh'],[80,'closed','http'],[443,'open','https'],[445,'open','microsoft-ds']]),
    host('offline',5,'unresponsive.lab.example','Unknown','Unknown',[],false)
  ];
  const profiles=[
    {id:'single',name:'Single-host discovery',command:'nmap -sn',description:'Illustrative local Ethernet discovery for one fixed host; no port scan.'},
    {id:'discovery',name:'Subnet host discovery',command:'nmap -sn',description:'Condensed ARP discovery of four virtual teaching targets; no port scan.'},
    {id:'ping',name:'ICMP ping sweep example',command:'nmap -sn -PE --send-ip',description:'Illustrates ICMP echo after next-hop resolution. Actual discovery probes depend on platform and privilege.'},
    {id:'connect',name:'TCP Connect scan (-sT)',command:'nmap -sT -p 22,80,443,445',description:'Connects to each illustrated open TCP port. Four explicitly selected ports, not every TCP port.'},
    {id:'syn',name:'TCP SYN scan (-sS)',command:'nmap -sS -p 22,80,443,445',description:'Shows SYN/SYN-ACK/reset for open ports without completing the connection. Raw-packet privileges generally required.'},
    {id:'os',name:'OS fingerprinting example (-O)',command:'nmap -O -p 22,80,443,445',description:'Illustrative stack-fingerprint estimate, not a guaranteed identification or measured confidence.'},
    {id:'http',name:'HTTP application inspection sample',command:'Illustrative HTTP exchange',description:'A separate application example after connection setup. A normal -sT scan does not send this HTTP request.'}
  ];
  const word=x=>[x>>>8&255,x&255],integer=x=>[x>>>24&255,x>>>16&255,x>>>8&255,x&255];
  const ip=x=>x.split('.').map(Number),mac=x=>x.split(':').map(v=>parseInt(v,16));
  function checksum(bytes){let s=0;for(let i=0;i<bytes.length;i+=2)s+=(bytes[i]<<8)+(bytes[i+1]||0);while(s>>>16)s=(s&65535)+(s>>>16);return ~s&65535;}
  function frame(src,dst,type,data){const bytes=[...mac(dst),...mac(src),...word(type),...data];while(bytes.length<60)bytes.push(0);return bytes;}
  function dump(bytes){return Array.from({length:Math.ceil(bytes.length/16)},(_,i)=>{const a=bytes.slice(i*16,i*16+16);return(i*16).toString(16).padStart(4,'0')+'  '+a.map(x=>x.toString(16).padStart(2,'0')).join(' ').padEnd(47)+'  '+a.map(x=>x>=32&&x<=126?String.fromCharCode(x):'.').join('');}).join('\n');}
  function simulate(profileId,targetId='subnet'){
    const profile=profiles.find(p=>p.id===profileId);
    if(!profile)throw Error('Choose a listed simulation profile.');
    if(targetId!=='subnet'&&!hosts.some(h=>h.id===targetId))throw Error('Choose a fixed virtual target.');
    if(profileId==='single'&&targetId==='subnet')targetId='web';
    const selected=hosts.filter(h=>targetId==='subnet'||h.id===targetId);
    const packets=[];let clock=0;
    const add=(protocol,source,destination,bytes,layers,info,flags='',delay=.02,meta={})=>{
      clock=Number((clock+delay).toFixed(3));
      packets.push({id:packets.length+1,time:clock,timestamp:clock.toFixed(3)+' s',source,destination,protocol,transport:protocol==='HTTP'?'TCP':protocol,length:bytes.length,bytes,layers,info,summary:info,flags,...meta});
    };
    function arp(h,reply=false){
      const sender=reply?h:scanner,target=reply?scanner:h;
      const destination=reply?scanner.mac:'ff:ff:ff:ff:ff:ff';
      const data=[0,1,8,0,6,4,0,reply?2:1,...mac(sender.mac),...ip(sender.ip),...mac(reply?scanner.mac:'00:00:00:00:00:00'),...ip(target.ip)];
      add('ARP',sender.ip,target.ip,frame(sender.mac,destination,0x0806,data),[
        {name:'Ethernet II',fields:['Destination '+destination+' (first field)','Source '+sender.mac,'EtherType 0x0806']},
        {name:'Address Resolution Protocol',fields:['Hardware type Ethernet (1)','Protocol IPv4 (0x0800)','Hardware length 6','Protocol length 4','Opcode '+(reply?2:1),'Sender MAC '+sender.mac,'Sender IPv4 '+sender.ip,'Target MAC '+(reply?scanner.mac:'00:00:00:00:00:00'),'Target IPv4 '+target.ip]}
      ],reply?'ARP reply · '+h.ip+' is at '+h.mac:'ARP broadcast · who has '+h.ip+'?', '',reply?.02:.08);
    }
    function transport(h,kind,reverse=false,port=80,flags=2,seq=100,ack=0,payload=[]){
      const source=reverse?h:scanner,destination=reverse?scanner:h,sport=reverse?port:51000,dport=reverse?51000:port;
      let segment,fields,number=kind==='ICMP'?1:6;
      if(kind==='ICMP'){
        segment=[reverse?0:8,0,0,0,0x12,0x34,0,1,...Array.from('LAB4DEMO',c=>c.charCodeAt(0))];const c=checksum(segment);segment[2]=c>>>8;segment[3]=c&255;
        fields=['Type '+(reverse?0:8),'Code 0','Echo identifier 4660','Sequence 1','Checksum 0x'+c.toString(16).padStart(4,'0')];
      }else{
        segment=[...word(sport),...word(dport),...integer(seq),...integer(ack),0x50,flags,...word(4096),0,0,0,0,...payload];
        const c=checksum([...ip(source.ip),...ip(destination.ip),0,6,...word(segment.length),...segment]);segment[16]=c>>>8;segment[17]=c&255;
        fields=['Source port '+sport,'Destination port '+dport,'Sequence '+seq,'Acknowledgment '+ack,'Header length 20','Flags 0x'+flags.toString(16)+' '+[[1,'FIN'],[2,'SYN'],[4,'RST'],[8,'PSH'],[16,'ACK']].filter(([n])=>flags&n).map(([,s])=>s).join(', '),'Window 4096','Checksum 0x'+c.toString(16).padStart(4,'0')];
      }
      const header=[0x45,0,...word(20+segment.length),...word(packets.length+1),0x40,0,64,number,0,0,...ip(source.ip),...ip(destination.ip)];const c=checksum(header);header[10]=c>>>8;header[11]=c&255;
      const protocol=payload.length?'HTTP':kind;
      add(protocol,source.ip,destination.ip,frame(source.mac,destination.mac,0x0800,[...header,...segment]),[
        {name:'Ethernet II',fields:['Destination '+destination.mac,'Source '+source.mac,'EtherType IPv4 (0x0800)']},
        {name:'IPv4',fields:['Source '+source.ip,'Destination '+destination.ip,'TTL 64','Total length '+(20+segment.length),'Header checksum 0x'+c.toString(16).padStart(4,'0')]},
        {name:kind,fields},...(payload.length?[{name:'HTTP application example',fields:['GET / HTTP/1.1','Host: web.lab.example','Separate illustration, not an Nmap scan payload.']}]:[])
      ],kind==='ICMP'?(reverse?'ICMP echo reply':'ICMP echo request'):sport+' → '+dport+' '+fields[5],kind==='ICMP'?'':fields[5],.02,kind==='ICMP'?{}:{sport,dport});
    }
    for(const h of selected){
      arp(h);if(h.availability==='up')arp(h,true);else{clock=Number((clock+.3).toFixed(3));continue;}
      if(profileId==='ping'){transport(h,'ICMP');transport(h,'ICMP',true);}
      if(['connect','syn','os','http'].includes(profileId)){
        const ports=profileId==='http'?h.ports.filter(p=>p.port===80):h.ports;
        for(const p of ports){
          transport(h,'TCP',false,p.port,2,100,0);
          if(p.state==='open'){
            transport(h,'TCP',true,p.port,18,700,101);
            if(['connect','http'].includes(profileId)){
              transport(h,'TCP',false,p.port,16,101,701);
              const application=profileId==='http'?Array.from('GET / HTTP/1.1\r\nHost: web.lab.example\r\n\r\n',c=>c.charCodeAt(0)):[];
              if(application.length)transport(h,'TCP',false,p.port,24,101,701,application);
              transport(h,'TCP',false,p.port,20,101+application.length,701);
            }else transport(h,'TCP',false,p.port,4,101,0);
          }else if(p.state==='closed')transport(h,'TCP',true,p.port,20,0,101);
          else{transport(h,'TCP',false,p.port,2,100,0);clock=Number((clock+.3).toFixed(3));}
        }
      }
    }
    const duration=Number((clock+.1).toFixed(3)),portScan=['connect','syn','os','http'].includes(profileId);
    const found=selected.map(h=>({...h,ports:portScan&&h.availability==='up'?h.ports.filter(p=>profileId!=='http'||p.port===80).map(p=>({...p})):[],os:profileId==='os'?h.os:'Not fingerprinted in this profile',confidence:profileId==='os'?h.confidence:null,findings:portScan?h.findings:[]}));
    const command=profile.command+' '+(targetId==='subnet'?'192.0.2.0/29':selected[0].ip);
    return {profileId,targetId,hosts:found,packets,duration,command,
      output:'SIMULATED — no Nmap process, probes or remote service connections.\n'+command+'\nCondensed trace of fixed virtual targets only; not an exhaustive subnet capture.\n'+found.map(h=>'Host '+h.ip+' ('+h.hostname+'): '+h.availability+'\n'+h.ports.map(p=>p.port+'/tcp '+p.state+' '+p.service+' (conventional port label, no banner verification)').join('\n')).join('\n')+'\n'+found.filter(h=>h.availability==='up').length+' responsive virtual hosts · '+packets.length+' illustrated packets · '+duration.toFixed(3)+' simulated seconds.\nNo response alone cannot prove a device is powered off. Filtered means this trace has no conclusive response, not a verified firewall configuration.'};
  }
  window.Lab4Core=Object.freeze({hosts,profiles,scanner,simulate,checksum,dump});
})();
