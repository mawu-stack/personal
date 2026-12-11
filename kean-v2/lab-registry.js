/* Shared metadata, separate from instructor lab numbering. */
(()=>{'use strict';
const rows=[
 ['AuthGuard','Credentials','password entropy passphrase cryptography audit','Password education, generation-space arithmetic and heuristic estimates.'],
 ['SentrySim','Threat simulation','attack defenses waf topology forensic','Eight educational attack scenarios and their modeled defenses.'],
 ['K.E.A.N. AI Terminal','AI security','assistant voice gemini claude prompt injection','Local explanations, optional BYOK and shared voice controls.'],
 ['STRIDE Threat Matrix','Threat modeling','cvss filters threat report','Illustrative threat scenarios, vectors and control requirements.'],
 ['Secure Architecture','Assignment 3','frontend database encryption architecture assignment three','Trace a proposed system and its trust boundaries.'],
 ['Academic Coursework','Portfolio','biography skills interests goals reflections proposal academic','Original coursework, reflections and project proposal.'],
 ['DDoS Guard AI','Assignment 7','traffic detection machine learning ddos flow movie','Measured offline flow classification and a short movie preview.'],
 ['Identity & AI','Assignment 4','authentication authorization roles chatbot avatar assignment four','Demo identity, permissions, chatbot and local/imported avatar.'],
 ['XSS & Research','Assignment 6','validation encoding textcontent dataset assignment six','Safe output demonstrations and research with explicit pending work.'],
 ['Security Monitor','Assignment 8','monitor dashboard classroom telemetry assignment eight','Classroom events, simulated replay and allowlisted site controls.'],
 ['Lab 3 · TCP/IP & Wireshark','Networking laboratory','lab three netstat ports packets tcp udp icmp','Synthetic packets and a separate actual-observations workspace.'],
 ['Assignment 9 · DDoS Research','Machine learning study','assignment nine model comparison mlp proposed algorithm','Saved experiments, limitations and reproducible research.'],
 ['Assignment 10 · AI Evaluation','Research evaluation','assignment ten evaluation charts comparison results','Scientific visualizations; research paper intentionally pending.'],
 ['Lab 4 · Ports & Vulnerabilities','Security laboratory','lab four nmap discovery cve vulnerabilities','Fixed-network simulations and authorized evidence research.'],
 ['Lab 5 · Password Security','Security laboratory','lab five hashing john passwords recovery','Fictional password exercises, real hash examples and actual report fields.'],
 ['Lab 2 — Network Configuration and Connectivity','Networking laboratory','lab two localhost hosts dns cache nslookup netstat ipv6 wireshark','Browser-only network simulation and separate actual-observations report.'] ,
 ['Lab 6 — Steganography & Easter Eggs','Security laboratory','lab six steganography camouflage hidden messages easter eggs word','Local image demonstration and separate actual-observations report.']
];
const tabs=Object.freeze(rows.map(([name,category,aliases,description],i)=>Object.freeze({id:'tab-'+(i+1),tab:i+1,name,category,aliases,description})));
window.KeanLabs=Object.freeze({tabs,initialHash:location.hash,find:id=>tabs.find(x=>x.id===id),normalize:id=>String(id).replace(/^#|^panel-/g,'').replace(/^tab(\d+)$/,'tab-$1')});
})();
