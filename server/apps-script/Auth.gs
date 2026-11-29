/** Single-learner gateway authentication. Secrets are Script Properties, never source.
 * The gateway signs the exact payload using a separate backend HMAC key.
 */
function authHex_(bytes){return bytes.map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');}
function authEqual_(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function authVerify_(envelope,key,now){
 if(!envelope||typeof envelope!=='object'||Object.keys(envelope).sort().join(',')!=='nonce,payload,signature,timestamp')return false;
 const {timestamp,nonce,payload,signature}=envelope;
 if(typeof key!=='string'||key.length<43||!Number.isSafeInteger(timestamp)||Math.abs(now-timestamp)>60000||typeof nonce!=='string'||! /^[a-f0-9-]{36}$/.test(nonce)||typeof payload!=='string'||payload.length>16000||typeof signature!=='string'||! /^[a-f0-9]{64}$/.test(signature))return false;
 const expected=authHex_(Utilities.computeHmacSha256Signature(timestamp+'\n'+nonce+'\n'+payload,key,Utilities.Charset.UTF_8));
 return authEqual_(expected,signature);
}
function authenticateGateway_(envelope){
 const p=PropertiesService.getScriptProperties();
 if(p.getProperty('API_ENABLED')!=='TRUE'||!authVerify_(envelope,p.getProperty('GATEWAY_HMAC_KEY'),Date.now()))throw Error('UNAUTHORISED');
 const actor=p.getProperty('API_LEARNER_ID');
 if(!actor||! /^[A-Za-z0-9_-]{8,100}$/.test(actor))throw Error('UNAUTHORISED');
 // Persistent nonce claim under a separate short lock; no nested engine lock.
 const l=LockService.getScriptLock();l.waitLock(10000);
 try{
 const now=Date.now(),all=p.getProperties();
 Object.keys(all).filter(k=>k.startsWith('API_NONCE_')&&Number(all[k])<now).forEach(k=>p.deleteProperty(k));
 const k='API_NONCE_'+envelope.nonce;
 if(p.getProperty(k))throw Error('UNAUTHORISED');
 p.setProperty(k,String(now+125000));
 }finally{l.releaseLock();}
 return 'learner:'+actor;
}
