/* LAB3 TRANSPORT:BEGIN */
(() => {
  'use strict';
  const client = '192.0.2.10', gateway = '192.0.2.1';
  const clientMAC = '02:00:00:00:02:0a', gatewayMAC = '02:00:00:00:02:01';
  const resolverMAC = '02:00:00:00:02:35';
  const octets = value => value.split('.').map(Number);
  const mac = value => value.split(':').map(value => parseInt(value, 16));
  const word = value => [(value >>> 8) & 255, value & 255];
  const integer = value => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
  const ascii = text => Array.from(text, character => character.charCodeAt(0));
  const hex = value => '0x'+value.toString(16).padStart(4,'0');
  function checksum(bytes) {
    let sum = 0;
    for (let i=0; i<bytes.length; i+=2) sum += (bytes[i] << 8) | (bytes[i+1] || 0);
    while (sum >>> 16) sum = (sum & 65535) + (sum >>> 16);
    return (~sum) & 65535;
  }
  function setWord(bytes, offset, value) {
    bytes.splice(offset, 2, ...word(value));
  }
  function ethernet(source, destination, type, payload) {
    const frame = [...mac(destination), ...mac(source), ...word(type), ...payload];
    while (frame.length < 60) frame.push(0);
    return frame;
  }
  const layer = (name, fields) => ({name, fields});
  const packets = [];
  function ipPacket({id,source=client,destination,transport,protocol=transport,sport,dport,summary,
    detail,seq=101,ack=701,flags=0x18,payload=[],echoSequence=1,reply=false}) {
    const protocolNumber = {TCP:6,UDP:17,ICMP:1}[transport];
    let segment, fields;
    if (transport === 'TCP') {
      segment = [...word(sport),...word(dport),...integer(seq),...integer(ack),0x50,flags,...word(4096),0,0,0,0,...payload];
      fields = ['Source port '+sport,'Destination port '+dport,'Sequence number '+seq,'Acknowledgment number '+ack,
        'Header length 20 bytes','Flags '+hex(flags)+' · '+[['FIN',1],['SYN',2],['RST',4],['PSH',8],['ACK',16]].filter(([,bit])=>flags&bit).map(([name])=>name).join(', '),
        'Window 4096','Urgent pointer 0'];
    } else if (transport === 'UDP') {
      segment = [...word(sport),...word(dport),...word(8+payload.length),0,0,...payload];
      fields = ['Source port '+sport,'Destination port '+dport,'Length '+segment.length+' bytes (header + data)','Header length 8 bytes'];
    } else {
      segment = [reply?0:8,0,0,0,...word(0x1234),...word(echoSequence),...ascii('LAB3DEMO')];
      setWord(segment,2,checksum(segment));
      fields = ['Type '+(reply?0:8)+' · echo '+(reply?'reply':'request'),'Code 0','Checksum '+hex((segment[2]<<8)|segment[3]),
        'Identifier 4660','Sequence '+echoSequence];
    }
    if (transport !== 'ICMP') {
      const pseudo = [...octets(source),...octets(destination),0,protocolNumber,...word(segment.length)];
      const value = checksum([...pseudo,...segment]) || 65535;
      setWord(segment,transport === 'TCP'?16:6,value);
      fields.push('Checksum '+hex(value)+' · computed over pseudo-header and segment');
    }
    const ip = [0x45,0,...word(20+segment.length),...word(id),0x40,0,64,protocolNumber,0,0,...octets(source),...octets(destination)];
    setWord(ip,10,checksum(ip));
    const localDestination = destination.startsWith('192.0.2.');
    const sourceMac = source === client ? clientMAC : source === '192.0.2.53' ? resolverMAC : gatewayMAC;
    const destinationMac = destination === client ? clientMAC : localDestination && destination === '192.0.2.53' ? resolverMAC : gatewayMAC;
    packets.push({
      id,source,destination,transport,protocol,sport,dport,summary,detail,
      bytes:ethernet(sourceMac,destinationMac,0x0800,[...ip,...segment]),
      layers:[
        layer('Ethernet II',['Destination '+destinationMac+' (first six bytes)','Source '+sourceMac+' (next six bytes)','Type IPv4 · 0x0800']),
        layer('Internet Protocol Version 4',['Source '+source,'Destination '+destination,'Header length 20 bytes','Total length '+(20+segment.length),
          'TTL 64','Protocol '+protocolNumber,'Header checksum '+hex((ip[10]<<8)|ip[11])]),
        layer(transport,fields),
        layer('Application / interpretation',[detail])
      ]
    });
  }
  const web = '203.0.113.20', mail = '203.0.113.30', obi = '203.0.113.40', resolver = '192.0.2.53';
  ipPacket({id:1,destination:web,transport:'TCP',sport:51000,dport:80,seq:100,ack:0,flags:2,summary:'SYN · Seq=100',detail:'The client requests the illustrated HTTP TCP connection.'});
  ipPacket({id:2,source:web,destination:client,transport:'TCP',sport:80,dport:51000,seq:700,ack:101,flags:18,summary:'SYN, ACK · Seq=700 Ack=101',detail:'The server acknowledges SYN and supplies its initial sequence number.'});
  ipPacket({id:3,destination:web,transport:'TCP',sport:51000,dport:80,flags:16,summary:'ACK · Seq=101 Ack=701',detail:'The third segment completes this synthetic handshake.'});
  ipPacket({id:4,destination:web,transport:'TCP',protocol:'HTTP',sport:51000,dport:80,payload:ascii('GET / HTTP/1.1\r\nHost: training.example\r\n\r\n'),summary:'Cleartext HTTP request',detail:'The fictional HTTP request can be read in the ASCII pane. It contains no private data.'});
  const dnsQuestion = [4,...ascii('kean'),3,...ascii('edu'),0,0,1,0,1];
  const dnsQuery = [...word(0x3456),...word(0x0100),0,1,0,0,0,0,0,0,...dnsQuestion];
  const dnsAnswer = [...word(0x3456),...word(0x8180),0,1,0,1,0,0,0,0,...dnsQuestion,0xc0,0x0c,0,1,0,1,0,0,0,60,0,4,...octets(web)];
  ipPacket({id:5,destination:resolver,transport:'UDP',protocol:'DNS',sport:53000,dport:53,payload:dnsQuery,summary:'Query A kean.edu',detail:'SIMULATED nslookup kean.edu query. The source port is an example ephemeral port.'});
  ipPacket({id:6,source:resolver,destination:client,transport:'UDP',protocol:'DNS',sport:53,dport:53000,payload:dnsAnswer,summary:'Synthetic A answer 203.0.113.20',detail:'This documentation address is fictional and is not a measured kean.edu answer.'});
  ipPacket({id:7,destination:gateway,transport:'ICMP',summary:'Echo request 1',detail:'Ping exchange 1 of 4.'});
  ipPacket({id:8,source:gateway,destination:client,transport:'ICMP',reply:true,summary:'Echo reply 1',detail:'The reply matches identifier 4660 and sequence 1.'});
  ipPacket({id:9,source:mail,destination:client,transport:'TCP',protocol:'SMTP',sport:25,dport:51002,seq:900,ack:301,payload:ascii('220 mail.training.example ESMTP demonstration\r\n'),summary:'SMTP fictional greeting',detail:'Fictional server response 220. No server was contacted.'});
  ipPacket({id:10,destination:mail,transport:'TCP',protocol:'POP3',sport:51003,dport:110,payload:ascii('CAPA\r\n'),summary:'POP3 capability request',detail:'Traditional POP3 is readable here. TLS-protected sessions hide application contents.'});
  ipPacket({id:11,destination:mail,transport:'TCP',protocol:'IMAP',sport:51004,dport:143,payload:ascii('a1 CAPABILITY\r\n'),summary:'IMAP capability request',detail:'An IMAP port alone does not establish TLS use.'});
  ipPacket({id:12,destination:web,transport:'TCP',protocol:'TLS',sport:51005,dport:443,payload:[23,3,3,0,8,0xa4,0xc7,0x81,0x2f,0x94,0x01,0x88,0xf1],summary:'Illustrative TLS application record',detail:'Opaque placeholder bytes illustrate protected application data after TLS setup. This is not a cryptographically generated TLS session.'});
  function arp(id, reply) {
    const source = reply?gateway:client, destination = reply?client:gateway;
    const sourceMac = reply?gatewayMAC:clientMAC;
    const destinationMac = reply?clientMAC:'ff:ff:ff:ff:ff:ff';
    const targetMac = reply?clientMAC:'00:00:00:00:00:00';
    const payload = [0,1,8,0,6,4,0,reply?2:1,...mac(sourceMac),...octets(source),...mac(targetMac),...octets(destination)];
    packets.push({id,source,destination,transport:'ARP',protocol:'ARP',summary:reply?'ARP reply · gateway MAC':'ARP request · broadcast',
      detail:reply?'The gateway replies to the requester with its mapping.':'The client asks who has its gateway IP. The Ethernet destination is broadcast.',
      bytes:ethernet(sourceMac,destinationMac,0x0806,payload),
      layers:[layer('Ethernet II',['Destination '+destinationMac+' (first field)','Source '+sourceMac,'Type ARP · 0x0806']),
        layer('Address Resolution Protocol',['Hardware type 1 · Ethernet','Protocol type 0x0800 · IPv4','Hardware size 6','Protocol size 4',
          'Opcode '+(reply?2:1)+' · '+(reply?'reply':'request'),'Sender MAC '+sourceMac,'Sender IP '+source,'Target MAC '+targetMac,'Target IP '+destination])]});
  }
  arp(13,false);arp(14,true);
  for (let sequence=2;sequence<=4;sequence++) {
    const id=15+(sequence-2)*2;
    ipPacket({id,destination:gateway,transport:'ICMP',echoSequence:sequence,summary:'Echo request '+sequence,detail:'Ping exchange '+sequence+' of 4.'});
    ipPacket({id:id+1,source:gateway,destination:client,transport:'ICMP',reply:true,echoSequence:sequence,summary:'Echo reply '+sequence,detail:'The identifier and sequence match the request.'});
  }
  ipPacket({id:21,destination:obi,transport:'TCP',protocol:'TELNET',sport:51006,dport:23,seq:200,ack:0,flags:2,summary:'Telnet example · SYN',detail:'obi2.kean.edu is represented by a fictional documentation address. Actual campus availability is untested. No credentials are included.'});
  ipPacket({id:22,source:obi,destination:client,transport:'TCP',protocol:'TELNET',sport:23,dport:51006,seq:500,ack:201,flags:18,summary:'Telnet example · SYN/ACK',detail:'A hypothetical response illustrates TCP setup. Telnet application traffic would be cleartext.'});
  ipPacket({id:23,destination:obi,transport:'TCP',protocol:'SSH',sport:51007,dport:22,seq:1000,ack:2000,payload:[0x83,0xab,0x17,0xf0,0x95,0x24,0xc8,0xb2],summary:'SSH / SFTP opaque example',detail:'The scenario represents SFTP inside SSH after key exchange. These illustrative opaque bytes are not a complete SSH cryptographic session. No FTP control channel is present.'});
  packets.sort((a,b)=>a.id-b.id);
  function dump(bytes) {
    const lines=[];
    for(let offset=0;offset<bytes.length;offset+=16) {
      const part=bytes.slice(offset,offset+16);
      lines.push(offset.toString(16).padStart(4,'0')+'  '+part.map(value=>value.toString(16).padStart(2,'0')).join(' ').padEnd(47,' ')+'  '+
        part.map(value=>value>=32&&value<=126?String.fromCharCode(value):'.').join(''));
    }
    return lines.join('\n');
  }
  window.Lab3Transport=Object.freeze({packets,checksum,dump});
})();
/* LAB3 TRANSPORT:END */
