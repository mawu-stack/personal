/* LAB3:BEGIN */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const make = (tag, text) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const protocols = [
    ['ICMP', 'Network-layer control and error messages. Echo request and reply support ping. ICMP uses types and codes and has no transport ports.'],
    ['UDP', 'Connectionless datagrams with no built-in delivery, ordering or retransmission guarantee. Applications can add those features. DNS often uses UDP 53.'],
    ['TCP', 'A connection-oriented byte stream with ordering, acknowledgments, flow control and retransmission. TCP itself does not encrypt data.'],
    ['FTP', 'File transfer, traditionally using TCP 21 for control and a separate data connection. Traditional FTP exposes application data. FTPS adds TLS.'],
    ['SMTP', 'Email transmission and relay, commonly TCP 25. Encryption depends on TLS negotiation. Submission commonly uses 587 or 465.'],
    ['POP3', 'Email retrieval, commonly TCP 110. Use TLS-protected access, such as implicit TLS on 995, when supported.'],
    ['IMAP', 'Server-based mailbox access and synchronization, commonly TCP 143. Implicit TLS commonly uses TCP 993.']
  ];
  const endpoints = [
    { protocol:'TCP', local:'192.0.2.10:51000', foreign:'203.0.113.20:443', state:'ESTABLISHED', pid:4100 },
    { protocol:'TCP', local:'192.0.2.10:51001', foreign:'203.0.113.30:25', state:'TIME_WAIT', pid:0 },
    { protocol:'TCP', local:'0.0.0.0:80', foreign:'0.0.0.0:0', state:'LISTENING', pid:4200 },
    { protocol:'UDP', local:'0.0.0.0:5353', foreign:'*:*', state:'', pid:4300 }
  ];
  const names = {
    '192.0.2.10:51000':'student.example:51000',
    '192.0.2.10:51001':'student.example:51001',
    '203.0.113.20:443':'web.example:https',
    '203.0.113.30:25':'mail.example:smtp',
    '0.0.0.0:80':'student.example:http'
  };
  const commands = {
    netstat:'Shows active TCP connections. Names may appear when resolution is available.',
    'netstat -a':'Adds listening TCP endpoints and UDP endpoints. A listener is an endpoint awaiting connections.',
    'netstat -n':'Shows active TCP connections with numeric addresses and port numbers.',
    'netstat -o':'Adds the owning PID to active TCP connections. PID 0 in this closing example has no active owner to inspect.',
    'netstat -ano':'Combines all endpoints, numeric addresses and owning PIDs.',
    'netstat -s':'Shows per-protocol counters. These are cumulative statistics, not the count of currently open connections.'
  };
  const packets = window.Lab3Transport.packets;
  const filters = {
    all:'All educational sample packets.',
    arp:'ARP requests and replies on the local Ethernet segment.',
    tcp:'TCP segments, including application protocols carried over TCP.',
    udp:'UDP datagrams, including the sample DNS exchange.',
    icmp:'IPv4 ICMP messages. Use icmpv6 for IPv6 ICMP traffic in Wireshark.',
    dns:'Packets dissected as DNS, regardless of their transport.',
    'tcp.port == 80':'TCP packets whose source or destination port is 80.',
    'tcp.port == 25':'TCP packets whose source or destination port is 25.',
    'tcp.port == 110':'TCP packets whose source or destination port is 110.',
    'tcp.port == 143':'TCP packets whose source or destination port is 143.'
  };
  function filterPackets(filter) {
    if (!Object.hasOwn(filters, filter)) throw Error('Choose a listed filter.');
    if (filter === 'all') return packets;
    const port = filter.match(/^tcp\.port == (\d+)$/);
    if (port) return packets.filter(packet => packet.transport === 'TCP' && [packet.sport, packet.dport].includes(Number(port[1])));
    return packets.filter(packet => filter === 'dns' ? packet.protocol === 'DNS' : packet.transport.toLowerCase() === filter);
  }
  function connectionRows(command) {
    if (!Object.hasOwn(commands, command)) throw Error('Choose a listed Netstat command.');
    if (command === 'netstat -s') return [];
    const flags = command.split(' ')[1] || '';
    const numeric = flags.includes('n');
    const showAll = flags.includes('a');
    const showPID = flags.includes('o');
    return endpoints.filter(row => showAll || row.protocol === 'TCP' && row.state !== 'LISTENING')
      .map(row => [row.protocol, numeric ? row.local : names[row.local] || row.local,
        numeric ? row.foreign : names[row.foreign] || row.foreign, row.state || '—', showPID ? String(row.pid) : '—']);
  }
  const questions = [
    { question:'Which Netstat command combines listeners, numeric endpoints and PIDs?', choices:['netstat -s','netstat -ano','netstat -n'], answer:1, why:'The -a, -n and -o flags combine those three views.' },
    { question:'Does an ESTABLISHED TCP connection prove encryption?', choices:['Yes','No'], answer:1, why:'TCP state describes the connection. Inspect TLS or another security protocol separately.' },
    { question:'Which filter selects packets where either TCP port is 25?', choices:['tcp.port == 25','udp','icmp'], answer:0, why:'tcp.port matches both the source and destination TCP port.' },
    { question:'Which sequence establishes the illustrated TCP connection?', choices:['ACK → SYN → FIN','SYN → SYN/ACK → ACK','UDP → ICMP → DNS'], answer:1, why:'The peers exchange initial sequence numbers and acknowledge each other’s SYN.' }
  ];
  const fields = {
    ...window.Lab3Instructor.fields,
    windows:'Windows version', connection:'Network connection type', observed:'Observation date and time',
    interface:'Interface inspected', netstat:'Netstat observations', capture:'Wireshark header observations',
    protocols:'Identified protocols', states:'Connection states', source:'Sanitized source addresses',
    destination:'Sanitized destination addresses', screenshots:'Screenshot filenames or descriptions',
    problems:'Problems and fixes', conclusions:'Conclusions', references:'References and acknowledgements'
  };
  function validateObservations(values) {
    for (const value of Object.values(values)) {
      if (typeof value !== 'string' || value.length > 2000) throw Error('Use short, sanitized observations.');
      if (/(?:password|passwd|authorization|api[_ -]?key|access[_ -]?token|cookie)\s*[:=]\s*\S+|\bBearer\s+\S+|\b(?:PASS|AUTH LOGIN)\s+\S+|\bSubject\s*:|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(value)) {
        throw Error('Remove credentials, email contents and sensitive payloads before preview or export.');
      }
    }
  }
  function report(values) {
    validateObservations(values);
    const text = key => values[key]?.trim() || '[MISSING: '+fields[key]+']';
    return [
      'Lab 3 — TCP/IP, Netstat & Wireshark', 'Description',
      'This lab explores protocols, connection snapshots and packet headers. The observations below are supplied by the student.',
      'System configuration', text('windows'), text('connection'), text('observed'),
      '\nProcedure and Notes', 'Netstat', text('netstat'), text('states'),
      '[Screenshot: redacted actual Netstat output]', 'Wireshark',
      text('interface'), text('capture'), text('protocols'), text('source'), text('destination'),
      '[Screenshot: redacted actual packet headers and TCP handshake]',
      'Screenshot references', text('screenshots'),
      ...window.Lab3Instructor.report(values),
      '\nResults and Reports', 'Problems and fixes', text('problems'), 'Conclusions', text('conclusions'),
      '\nReference and Acknowledgement', text('references'),
      '\nReal evidence status',
      'Simulations are educational examples. Actual captures, campus access, screenshots and student observations must be supplied separately.'
    ].join('\n');
  }
  function download(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = make('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function boot() {
    if (!$('lab3-network')) return;
    for (const [name, text] of protocols) {
      const card = make('article');
      card.append(make('h4', name), make('p', text));
      $('lab3-protocol-cards').append(card);
    }
    function renderNetstat() {
      const command = $('lab3-command').value;
      const rows = connectionRows(command);
      $('lab3-command-help').textContent = commands[command];
      $('lab3-connections').replaceChildren(...rows.map(values => {
        const row = make('tr');
        row.append(...values.map(value => make('td', value)));
        return row;
      }));
      const statistics = 'IPv4 Statistics\n  Packets Received = 48\n  Received Header Errors = 0\nTCP Statistics for IPv4\n  Segments Received = 30\n  Segments Sent = 35\n  Segments Retransmitted = 1\nUDP Statistics for IPv4\n  Datagrams Received = 12\n  Datagrams Sent = 10\nICMPv4 Statistics\n  Messages Received = 6\n  Messages Sent = 6';
      $('lab3-netstat-output').textContent = 'SIMULATED\n> '+command+'\n'+(command === 'netstat -s' ? statistics : 'Proto  Local Address  Foreign Address  State'+(command.includes('o')?'  PID':'')+'\n'+rows.map(row => row.slice(0, command.includes('o') ? 5 : 4).join('  ')).join('\n'));
      $('lab3-netstat-detail').textContent = command === 'netstat -s'
        ? 'These cumulative teaching counters are independent of the socket snapshot. Counts describe received or sent packets and segments, including one illustrative retransmission.'
        : '0.0.0.0 is an IPv4 wildcard binding. A UDP foreign endpoint of *:* has no fixed peer in this display. Names are fictional. Addresses and PIDs belong only to this example.';
    }
    $('lab3-command').addEventListener('change', renderNetstat);
    renderNetstat();
    for (const filter of Object.keys(filters)) {
      const option = make('option', filter === 'all' ? 'All examples' : filter);
      option.value = filter;
      $('lab3-filter').append(option);
    }
    function inspect(packet) {
      $('lab3-packet-detail').replaceChildren(make('strong', 'SIMULATED packet '+packet.id+' · '+packet.protocol),make('p',packet.source+' → '+packet.destination),make('p',packet.detail));
      $('lab3-headers').replaceChildren(...packet.layers.map(layer=>{
        const branch=make('details'); branch.append(make('summary',layer.name));
        const list=make('ul'); list.append(...layer.fields.map(field=>make('li',field))); branch.append(list); return branch;
      }));
      $('lab3-bytes').textContent=window.Lab3Transport.dump(packet.bytes);
      document.querySelectorAll('#lab3-packet-rows button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.packet===String(packet.id))));
      document.dispatchEvent(new CustomEvent('lab3:packet-selected',{detail:{id:packet.id}}));
    }
    function renderPackets() {
      const filter = $('lab3-filter').value;
      const rows = filterPackets(filter);
      $('lab3-filter-help').textContent = filters[filter];
      $('lab3-packet-count').textContent = rows.length+' matching simulated packets.';
      $('lab3-packet-rows').replaceChildren(...rows.map(packet => {
        const row = make('tr');
        row.append(...[packet.id, packet.source, packet.destination, packet.protocol, packet.summary].map(value => make('td', value)));
        const cell = make('td');
        const button = make('button', 'Inspect '+packet.id);
        button.type = 'button';
        button.dataset.packet=String(packet.id);
        button.className = 'research-button';
        button.addEventListener('click', () => inspect(packet));
        cell.append(button);
        row.append(cell);
        return row;
      }));
      if (rows.length) inspect(rows[0]);
      else $('lab3-packet-detail').textContent = 'No example packets match.';
    }
    $('lab3-filter').addEventListener('change', renderPackets);
    renderPackets();
    let step = 0;
    const handshakeMessages = ['Client sends SYN. Initial sequence number 100.',
      'Server sends SYN/ACK. It acknowledges 101 and starts at sequence 700.',
      'Client sends ACK 701. Both initial sequence numbers are acknowledged.'];
    function handshake() {
      [...$('lab3-handshake').children].forEach((item, i) => {
        if (i === step-1) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      });
      $('lab3-handshake-status').textContent = step ? handshakeMessages[step-1] : 'Ready to inspect SYN.';
      $('lab3-step').disabled = step === 3;
    }
    $('lab3-step').addEventListener('click', () => { step = Math.min(3, step+1); handshake(); document.dispatchEvent(new CustomEvent('lab3:handshake')); });
    $('lab3-reset').addEventListener('click', () => { step = 0; handshake(); });
    questions.forEach((question, i) => {
      const fieldset = make('fieldset');
      fieldset.append(make('legend', question.question));
      question.choices.forEach((text, index) => {
        const label = make('label');
        const input = make('input');
        input.type = 'radio';
        input.name = 'lab3-q'+i;
        input.value = String(index);
        label.append(input, document.createTextNode(text));
        fieldset.append(label);
      });
      $('lab3-quiz').append(fieldset);
    });
    const check = make('button', 'Check answers');
    check.type = 'submit';
    check.className = 'research-button';
    $('lab3-quiz').append(check);
    $('lab3-quiz').addEventListener('submit', event => {
      event.preventDefault();
      const answers = new FormData(event.currentTarget);
      const correct = questions.filter((question, i) => answers.get('lab3-q'+i) === String(question.answer)).length;
      $('lab3-quiz-status').replaceChildren(make('strong', correct+' of '+questions.length+' correct.'),
        ...questions.map((question, i) => make('p', (answers.get('lab3-q'+i) === String(question.answer) ? 'Correct. ' : 'Review. ')+question.why)));
    });
    function observations() {
      const data = new FormData($('lab3-report-form'));
      const values = Object.fromEntries(Object.keys(fields).map(key => [key, String(data.get(key) || '').trim()]));
      validateObservations(values);
      return values;
    }
    function preview(event) {
      event.preventDefault();
      try {
        $('lab3-report').textContent = report(observations());
        $('lab3-report-status').textContent = 'Preview ready. Missing evidence is marked in the report.';
      } catch (error) {
        $('lab3-report').textContent = '';
        $('lab3-report-status').textContent = error.message;
      }
    }
    $('lab3-report-form').addEventListener('submit', preview);
    function exportData(json) {
      try {
        const values = observations();
        if (!$('lab3-reviewed').checked) throw Error('Review your entries and tick the export confirmation.');
        const content = json ? JSON.stringify({ source:'Student-provided sanitized observations', observations:values }, null, 2) : report(values);
        download(json ? 'lab3-observations.json' : 'lab3-report.txt', content, json ? 'application/json' : 'text/plain;charset=utf-8');
        $('lab3-report-status').textContent = 'Local download requested.';
      } catch (error) { $('lab3-report-status').textContent = error.message; }
    }
    $('lab3-export').addEventListener('click', () => exportData(true));
    $('lab3-download').addEventListener('click', () => exportData(false));
    function clear() {
      $('lab3-report-form').reset();
      $('lab3-report').textContent = '';
      $('lab3-report-status').textContent = '[MISSING: your actual observations and screenshots]';
    }
    $('lab3-clear').addEventListener('click', clear);
    document.addEventListener('kean:session-end', clear);
    window.keanCommandRegistry?.register('Open Lab 3',
      ['open lab 3','open lab three','open tcp ip lab','open netstat lab','open wireshark lab'],
      say => { window.switchTab('tab-11'); say('Opened Lab 3. TCP/IP, Netstat and Wireshark.'); },
      'Navigate', $('tab-btn-11'));
  }
  window.Lab3Network = Object.freeze({ connectionRows, filterPackets, report, validateObservations });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once:true });
  else boot();
})();
/* LAB3:END */
