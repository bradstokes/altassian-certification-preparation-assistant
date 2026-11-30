import {oauthConfig, authenticate, challenge, protectedMetadata} from './oauth.mjs';
// Dependency-free single-learner Streamable HTTP MCP adapter for Cloudflare Workers.
const id={type:'string',pattern:'^[A-Za-z0-9_-]{1,128}$'};
const rev={type:'integer',minimum:0};
const attempt={attemptId:id};
const answer={...attempt,itemId:id,answer:{type:'array',items:{type:'integer',minimum:0,maximum:9},maxItems:10},confidence:{type:'string',enum:['Confident','Somewhat confident','Guessing','Skipped']},revision:rev,eventId:id};
const defs={
 list_banks:['List validated locked banks',{}],
 list_attempts:['List own attempts',{}],
 start_exam:['Start a selected bank in strict or flexible mode',{bankId:id,mode:{type:'string',enum:['STRICT','FLEXIBLE']}}],
 get_question:['Get current question without answer key',attempt],
 get_status:['Get authoritative remaining time and revision',attempt],
 submit_answer:['Record answer or skip (empty array and Skipped)',answer],
 amend_answer:['Amend previously disposed question',answer],
 pause_exam:['Pause flexible attempt',{...attempt,revision:rev}],
 resume_exam:['Resume paused attempt',{...attempt,revision:rev}],
 finish_exam:['Finalise attempt ONLY after explicit learner confirmation',{...attempt,revision:rev}],
 get_results:['Retrieve results of a terminal attempt',attempt]
};
const tools=Object.entries(defs).map(([name,[description,properties]])=>({name,description,annotations:{readOnlyHint:['list_banks','list_attempts','get_question','get_status','get_results'].includes(name),destructiveHint:name==='finish_exam',openWorldHint:false},securitySchemes:[{type:'oauth2',scopes:['exam:operate']}],inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false}}));
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const rpc=(id,result)=>({jsonrpc:'2.0',id,result});
const err=(id,code,message)=>({jsonrpc:'2.0',id,error:{code,message}});
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0;}
function backendUrl(value){const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='script.google.com'||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname)||u.search||u.hash||u.username||u.password)throw Error('Invalid backend configuration');return u.href;}
async function gateway(env,action,args,fetcher=fetch){
 const payload=JSON.stringify({action,args}),timestamp=Date.now(),nonce=crypto.randomUUID();
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(env.GATEWAY_HMAC_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,enc.encode(timestamp+'\n'+nonce+'\n'+payload));
 const signature=Array.from(new Uint8Array(sig),b=>b.toString(16).padStart(2,'0')).join('');
 const url=backendUrl(env.APPS_SCRIPT_URL);
 // Google ContentService redirects to a one-time script.googleusercontent.com URL.
 // Never forward a signed POST body to a redirect destination.
 let res=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({timestamp,nonce,payload,signature}),redirect:'manual',signal:AbortSignal.timeout(25000)});
 if([301,302,303].includes(res.status)){
 const target=new URL(res.headers.get('Location')||'');
 if(target.protocol!=='https:'||target.hostname!=='script.googleusercontent.com'||target.username||target.password)throw Error('Unexpected redirect');
 res=await fetcher(target.href,{method:'GET',redirect:'error',signal:AbortSignal.timeout(25000)});
 }
 if(!res.ok)throw Error('Backend unavailable');
 const data=await res.json();if(data.ok!==true)throw Error('Backend rejected request');
 return data.data;
}
export async function handle(request,env,fetcher=fetch){
 const url=new URL(request.url);
 let cfg;try{cfg=oauthConfig(env);}catch{return json({error:'Unavailable'},503);}
 if(url.origin!==new URL(cfg.resource).origin)return json({error:'Unknown host'},404);
 if(url.pathname==='/.well-known/oauth-protected-resource'||url.pathname==='/.well-known/oauth-protected-resource/mcp'){
 if(request.method!=='GET')return new Response(null,{status:405});return json(protectedMetadata(cfg));
 }
 if(url.pathname!=='/mcp')return new Response('Not found',{status:404});
 try{await authenticate(request.headers.get('Authorization'),cfg,fetcher);}catch{return new Response('Unauthorised',{status:401,headers:{'WWW-Authenticate':challenge(cfg),'Cache-Control':'no-store'}});}
 // No browser origins are expected. Do not enable cross-origin access.
 if(request.headers.has('Origin'))return json({error:'Origin not permitted'},403);
 if(request.method!=='POST')return new Response('Method not allowed',{status:405,headers:{Allow:'POST'}});
 let m;try{const body=await request.text();if(body.length>20000)return json({error:'Too large'},413);m=JSON.parse(body);}catch{return json(err(null,-32700,'Parse error'),400);}
 if(!m||Array.isArray(m)||m.jsonrpc!=='2.0'||typeof m.method!=='string')return json(err(null,-32600,'Invalid request'),400);
 if(m.id===undefined){return new Response(null,{status:202});}
 if(typeof m.id!=='string'&&typeof m.id!=='number')return json(err(null,-32600,'Invalid ID'),400);
 if(m.method==='initialize'){
 const supported=['2025-03-26','2025-06-18','2025-11-25'];
 const protocolVersion=supported.includes(m.params?.protocolVersion)?m.params.protocolVersion:'2025-03-26';
 return json(rpc(m.id,{protocolVersion,capabilities:{tools:{}},serverInfo:{name:'academy-exam',version:'0.2.0'}}));
 }
 if(m.method==='ping')return json(rpc(m.id,{}));
 if(m.method==='tools/list')return json(rpc(m.id,{tools}));
 if(m.method!=='tools/call')return json(err(m.id,-32601,'Method not found'));
 const name=m.params?.name,args=m.params?.arguments??{};
 if(!Object.hasOwn(defs,name)||!args||typeof args!=='object'||Array.isArray(args))return json(err(m.id,-32602,'Invalid tool'));
 const fields=Object.keys(defs[name][1]);if(Object.keys(args).sort().join(',')!==fields.sort().join(','))return json(err(m.id,-32602,'Invalid arguments'));
 try{const result=await gateway(env,name,args,fetcher);return json(rpc(m.id,{content:[{type:'text',text:JSON.stringify(result)}]}));}
 catch{return json(rpc(m.id,{isError:true,content:[{type:'text',text:'Examination request rejected or unavailable. Check attempt status before retrying a mutation.'}]}));}
}
export default {fetch:handle};
