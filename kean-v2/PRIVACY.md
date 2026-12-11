# Storage, privacy and educational boundaries

K.E.A.N. 2.0 is a student workbench, not production authentication or a live network security service.

- Demo credentials are public examples. Never enter a real account password.
- Demo sessions, BYOK provider keys, chat history, photos and imported avatar media stay in the current page's memory. Reload/logout clears the session and keys; imported media is released by its controls/session lifecycle. No credentials are deliberately saved to localStorage.
- The selected theme persists in localStorage (`cyberworkbench-theme`).
- DDoS flow history is optional and stays on this device (`ddos-guard-history`). Its history controls can remove individual entries or clear the list.
- Lab 4 and Lab 5 report drafts save locally under `kean.lab4.observations.v1` and `kean.lab5.observations.v1`. Use each report's confirmed reset to clear its draft before sharing the browser. Screenshots remain in page memory, not these saved drafts.
- Actual observations and simulated examples are separate. Exporting a report saves a local file; review and redact it before sharing. Pattern checks cannot recognize every accidentally entered secret.
- Clicking Connect AI stores a key; it does not verify billing, provider entitlement or a successful request. A live answer is labeled only after a successful response. BYOK sends the question/context to the selected provider; search may incur provider charges. No key is needed for local teaching features.
- External fonts/scripts may contact their hosts. Keys in browser memory are accessible to same-realm scripts; do not enter sensitive research, credentials or personal messages. XSS teaching payloads run in no-script, no-network isolated previews, never the main document.
- The AI film is a short preview. Missing real lab evidence, experiments and the student's Overleaf paper remain pending.

Use only authorized devices and traffic for activities performed outside this website. The site does not launch real scans, crack arbitrary hashes or change operating-system settings.


## Lab 2 observations
Lab 2 uses fictional, deterministic networking data. Its terminal does not execute OS commands, query DNS, capture traffic, or change network settings. Actual written observations stay in page memory unless you explicitly save a reviewed draft to this device under `kean.lab2.observations.v1`. Loading is explicit; Clear saved draft removes that Lab 2 key. Screenshots are bounded image previews kept in memory only, with object URLs revoked on removal/page exit; they are not saved in the draft or uploaded. Exported/printed reports may contain your entered network details: redact before sharing. Actual observations are not passed to the AI assistant, whose Lab 2 actions use only simulator state. Restore Original Configuration resets the model, not the actual-observations workspace or your computer.

## Lab 6
PNG images, hidden text, passwords and student observations stay in page memory. Only explicit local downloads export them; nothing is sent to AI or stored automatically. The virtual SSH/public_html/email exercises perform no remote connection. Unknown supplied account files are excluded from the public release.

## Recorded music preferences
The optional music player stores only approved track IDs, local favorites/recent history, skip and genre/mood/vocal/energy counters and volume in `kean.music.preferences.v1`. These preferences stay in this browser; Reset listening preferences clears them without clearing other coursework. No analytics, login identifiers or external music service are used. Recordings are licensed local static files, loaded on demand after interaction. There is no autoplay on a fresh page load. Genre/context recommendations are deterministic rules, not trained machine learning. Credits/source/license links remain in the player and MUSIC-LICENSES.md.
