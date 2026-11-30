// OAuth resource server; external Auth0 issuer handles code + PKCE and login.
// No token or secret is logged. A single explicitly allowed subject and client.
const SCOPE='exam:operate';
function https(s){const u=new URL(s);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('config');return u;}
export function oauthConfig(env){
 const resource=https(env.OAUTH_RESOURCE),issuer=https(env.OAUTH_ISSUER);
 if(resource.pathname!=='/mcp'||issuer.pathname!=='/'||!issuer.hostname.endsWith('.auth0.com')||!env.OAUTH_SUBJECT||!env.OAUTH_CLIENT_ID||typeof env.GATEWAY_HMAC_KEY!=='string'||env.GATEWAY_HMAC_KEY.length<43)throw Error('config');
 return {resource:resource.href,issuer:issuer.href,subject:env.OAUTH_SUBJECT,client:env.OAUTH_CLIENT_ID};
}
export function protectedMetadata(c){return {resource:c.resource,authorization_servers:[c.issuer],scopes_supported:[SCOPE],bearer_methods_supported:['header']};}
export function challenge(c){return 'Bearer resource_metadata="'+new URL('/.well-known/oauth-protected-resource/mcp',c.resource).href+'", scope="'+SCOPE+'"';}
function decode(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('token');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));}
function parse(s){return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(s)));}
export async function authenticate(header,c,fetcher=fetch,now=Math.floor(Date.now()/1000)){
 if(typeof header!=='string'||header.length>12000||!header.startsWith('Bearer '))throw Error('token');
 const parts=header.slice(7).split('.');if(parts.length!==3)throw Error('token');
 const h=parse(parts[0]),p=parse(parts[1]);
 if(h.alg!=='RS256'||typeof h.kid!=='string'||h.kid.length>200||h.crit!==undefined||h.jku!==undefined||h.jwk!==undefined||h.x5u!==undefined)throw Error('token');
 if(p.iss!==c.issuer||!(Array.isArray(p.aud)?p.aud:[p.aud]).includes(c.resource)||p.sub!==c.subject||(p.azp??p.client_id)!==c.client||(p.azp!==undefined&&p.client_id!==undefined&&p.azp!==p.client_id)||!Number.isSafeInteger(p.exp)||p.exp<=now||!Number.isSafeInteger(p.iat)||p.iat>now+30||p.exp-p.iat>3600||p.exp<=p.iat||(p.nbf!==undefined&&(!Number.isSafeInteger(p.nbf)||p.nbf>now))||typeof p.scope!=='string'||!p.scope.split(' ').includes(SCOPE))throw Error('claims');
 const response=await fetcher(new URL('.well-known/jwks.json',c.issuer).href,{redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error('jwks');
 const jwks=await response.json();const keys=Array.isArray(jwks.keys)?jwks.keys.filter(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256')):[];
 if(keys.length!==1)throw Error('key');
 const key=await crypto.subtle.importKey('jwk',keys[0],{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(key.algorithm.modulusLength<2048||!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1])))throw Error('signature');
 return p.sub;
}
