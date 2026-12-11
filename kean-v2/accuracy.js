/* Pure educational calculations. Rates are explicit assumptions, never hardware benchmarks. */
(()=>{'use strict';
function randomIndex(length,fill=values=>crypto.getRandomValues(values)){
  if(!Number.isInteger(length)||length<1||length>0x100000000)throw Error('Invalid sample count.');
  const limit=Math.floor(0x100000000/length)*length,values=new Uint32Array(1);
  do{fill(values);}while(values[0]>=limit);
  return values[0]%length;
}
function generation(words,draws=4,fill){
  if(new Set(words).size!==words.length)throw Error('Word list must be unique.');
  const selected=Array.from({length:draws},()=>words[randomIndex(words.length,fill)]);
  return {phrase:selected.join('-'),bits:draws*Math.log2(words.length),combinations:words.length**draws,wordCount:words.length,draws};
}
function times(bits,rate){
  if(!Number.isFinite(bits)||bits<0||!Number.isFinite(rate)||rate<=0)throw Error('Use finite nonnegative bits and a positive guesses/second rate.');
  const space=2**bits;return {space,rate,maximumSeconds:space/rate,expectedSeconds:(space+1)/(2*rate)};
}
function cvss31(vector){
  const v=Object.fromEntries(vector.replace(/^CVSS:3\.1\//,'').split('/').map(x=>x.split(':')));
  const w={AV:{N:.85,A:.62,L:.55,P:.2},AC:{L:.77,H:.44},UI:{N:.85,R:.62},C:{H:.56,L:.22,N:0},I:{H:.56,L:.22,N:0},A:{H:.56,L:.22,N:0}};
  if(!['U','C'].includes(v.S)||!['N','L','H'].includes(v.PR)||Object.keys(w).some(k=>w[k][v[k]]===undefined))throw Error('Invalid CVSS 3.1 base vector.');
  const changed=v.S==='C',iss=1-(1-w.C[v.C])*(1-w.I[v.I])*(1-w.A[v.A]);
  const impact=changed?7.52*(iss-.029)-3.25*(iss-.02)**15:6.42*iss;
  const exploit=8.22*w.AV[v.AV]*w.AC[v.AC]*{N:.85,L:changed?.68:.62,H:changed?.5:.27}[v.PR]*w.UI[v.UI];
  return impact<=0?0:Math.ceil(Math.round(Math.min((changed?1.08:1)*(impact+exploit),10)*1e5)/1e4)/10;
}
const controls=Object.freeze({sessionManagement:'Unpredictable tokens, expiry and session validation (not modeled by these five toggles)',objectAuthorization:'Application object-level authorization',protectedAudit:'Protected audit records (not modeled by WAF)',agentPolicy:'Least-privilege tool permissions and explicit approval'});
function isolatedMarkup(payload){const escaped=String(payload).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');return '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; script-src &#39;none&#39;; img-src &#39;none&#39;; style-src &#39;none&#39;; form-action &#39;none&#39;"><p>Unsafe rendering outcome simulated. No payload executes.</p><pre>'+escaped+'</pre>';}
window.KeanAccuracy=Object.freeze({randomIndex,generation,times,cvss31,controls,isolatedMarkup});
})();
