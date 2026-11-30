
/** Academy examination engine, single-owner Apps Script MVP.
 * Bind to the private examination workbook. Never share it with learners or
 * grant a learner-facing connector access. HTTP access, if installed, is restricted by Api.gs; direct functions remain owner-only.
 */
const SHEETS = {
  specs:'Exam Specifications', objectives:'Official Objectives', banks:'Question Banks',
  questions:'Questions', keys:'Answer Keys', coverage:'Coverage Matrix',
  attempts:'Exam Attempts', responses:'Responses', timing:'Timing Events',
  validation:'Validation Results', audit:'Audit Log', settings:'Settings'
};
let TEST_DB_OVERRIDE_ = null;
let TEST_CLOCK_OVERRIDE_ = null;
function now_(){return TEST_CLOCK_OVERRIDE_===null?Date.now():TEST_CLOCK_OVERRIDE_;}
function db_(){if(TEST_DB_OVERRIDE_)return TEST_DB_OVERRIDE_;const id=PropertiesService.getScriptProperties().getProperty('EXAM_DB_ID'); if(!id)throw Error('Configure EXAM_DB_ID');if(requestScope_&&requestScope_.db)return requestScope_.db;perfCount_('workbookOpens');const db=SpreadsheetApp.openById(id);if(requestScope_)requestScope_.db=db;return db;}
function sheet_(name){if(requestScope_&&requestScope_.sheets.has(name))return requestScope_.sheets.get(name);const s=db_().getSheetByName(name);if(!s)throw Error('Missing table: '+name);if(requestScope_)requestScope_.sheets.set(name,s);return s;}
function rows_(name){let rows;if(requestScope_&&requestScope_.rows.has(name))rows=requestScope_.rows.get(name);else{const s=sheet_(name),last=s.getLastRow();perfCount_('tableReads');rows=last<2?[]:s.getRange(2,1,last-1,s.getLastColumn()).getValues().map((v,i)=>({v,row:i+2}));if(requestScope_)requestScope_.rows.set(name,rows);}return rows.map(r=>({row:r.row,v:r.v.slice()}));}
function one_(name,id){const a=rows_(name).filter(r=>String(r.v[0])===String(id));if(a.length!==1)throw Error('Missing or duplicate ID in '+name);return a[0];}
function append_(name,v){sheet_(name).appendRow(v.map(safeCell_));if(requestScope_)requestScope_.rows.delete(name);perfCount_('tableWrites');}
function safeCell_(v){return typeof v==='string'&&/^[=+@-]/.test(v)?"'"+v:v;}
function save_(name,r){sheet_(name).getRange(r.row,1,1,r.v.length).setValues([r.v.map(safeCell_)]);if(requestScope_)requestScope_.rows.delete(name);perfCount_('tableWrites');}
// Cache only within a single lock scope; never across independent operations.
let requestScope_=null;
let perfMetrics_=null;
function perfCount_(name){if(perfMetrics_)perfMetrics_[name]=(perfMetrics_[name]||0)+1;}
function lock_(fn){
 const l=LockService.getScriptLock(),started=Date.now();l.waitLock(30000);
 if(perfMetrics_)perfMetrics_.lockWaitMs=(perfMetrics_.lockWaitMs||0)+Date.now()-started;
 const previous=requestScope_;requestScope_={db:null,sheets:new Map(),rows:new Map()};
 try{return fn();}finally{try{SpreadsheetApp.flush();}finally{requestScope_=previous;l.releaseLock();}}
}
function utc_(t){return new Date(t===undefined?now_():t).toISOString();}
function ms_(v){const n=new Date(v).getTime();if(!Number.isFinite(n))throw Error('Invalid timestamp');return n;}
function json_(v){return JSON.parse(String(v));}
function id_(){return Utilities.getUuid();}
function must_(x,m){if(!x)throw Error(m);}
function digest_(v){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(v),Utilities.Charset.UTF_8).map(x=>('0'+(x&255).toString(16)).slice(-2)).join('');}
function official_(url){return /^https:\/\/([a-z0-9-]+\.)*atlassian\.com(?:\/|$)/i.test(String(url));}
function recent_(v){const t=new Date(v).getTime(),age=now_()-t;return Number.isFinite(t)&&age>=0&&age<=30*86400000;}
function owner_(){const email=Session.getActiveUser().getEmail();const expected=PropertiesService.getScriptProperties().getProperty('OWNER_EMAIL');must_(expected&&email&&email.toLowerCase()===expected.toLowerCase(),'Owner identity unavailable or unauthorised');return email.toLowerCase();}
function admin_(){return owner_();}
function snapshot_(bankId){
 const b=one_(SHEETS.banks,bankId),p=one_(SHEETS.specs,b.v[1]);
 const o=rows_(SHEETS.objectives).filter(r=>r.v[0]===p.v[0]).map(r=>r.v);
 const q=rows_(SHEETS.questions).filter(r=>r.v[0]===bankId).map(r=>r.v).sort((a,b)=>Number(a[2])-Number(b[2]));
 const k=rows_(SHEETS.keys).filter(r=>r.v[0]===bankId).map(r=>r.v).sort((a,b)=>String(a[1]).localeCompare(String(b[1])));
 const c=rows_(SHEETS.coverage).filter(r=>r.v[0]===bankId).map(r=>r.v).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 return {b,p,o,q,k,c,digest:digest_([p.v,o,q,k,c])};
}
function validate_(s){
 const p=s.p.v, errors=[],check=(ok,msg)=>{if(!ok)errors.push(msg);};
 const n=Number(p[4]),mins=Number(p[5]),options=Number(p[6]),format=String(p[7]);
 check(p[10]==='VERIFIED'&&official_(p[8])&&recent_(p[9]),'Current official profile verification required');
 check(Number.isInteger(n)&&n>0&&n<=200&&Number.isFinite(mins)&&mins>0&&Number.isInteger(options)&&options>=2&&options<=10&&['SINGLE','MULTI'].includes(format),'Invalid format');
 let weights={};try{weights=json_(p[11]);}catch(e){errors.push('Weights missing');}
 if(!weights||typeof weights!=='object'||Array.isArray(weights)){errors.push('Invalid weights object');weights={};}
 const domains=Object.keys(weights);check(domains.every(d=>/^[A-Za-z0-9_-]+$/.test(d)&&!['__proto__','constructor','prototype'].includes(d)),'Invalid domain identifier');check(domains.length>0,'Published weights required');
 check(s.q.length===n&&s.k.length===n,'Question/key count mismatch');
 const seen=new Set(),concepts=new Set(),counts=Object.create(null),objectiveIds=new Set(),objectiveMap=new Map();
 s.o.forEach(o=>{check(!objectiveIds.has(o[1])&&!!o[1]&&domains.includes(o[2])&&official_(o[5])&&recent_(o[6]),'Invalid objective '+o[1]);check(['TRUE','YES','FALSE','NO'].includes(String(o[4]).toUpperCase()),'Missing required flag '+o[1]);objectiveIds.add(o[1]);objectiveMap.set(o[1],o);});
 check(s.o.length>0,'Objective register missing');
 s.q.forEach((q,i)=>{
 const name=q[1],obj=objectiveMap.get(q[3]),key=s.k.filter(k=>k[1]===name);
 check(!!name&&!seen.has(name)&&Number(q[2])===i+1,'Duplicate ID or invalid sequence '+name);seen.add(name);
 const signature=String(q[7]).trim().toLowerCase();check(!!signature&&!concepts.has(signature),'Duplicate/missing concept '+name);concepts.add(signature);
 check(obj&&obj[2]===q[4]&&domains.includes(q[4]),'Incorrect objective/domain '+name);
 counts[q[4]]=(counts[q[4]]||0)+1;
 let opts=[],correct=[];try{opts=json_(q[6]);if(key.length===1)correct=json_(key[0][2]);}catch(e){errors.push('Invalid option JSON '+name);}
 check(Array.isArray(opts)&&opts.length===options&&opts.every(x=>typeof x==='string'&&x.trim())&&new Set(opts).size===options&&!!q[5],'Invalid choices '+name);
 check(key.length===1&&Array.isArray(correct)&&correct.length>0&&(format!=='SINGLE'||correct.length===1)&&new Set(correct).size===correct.length&&correct.every(x=>Number.isInteger(x)&&x>=0&&x<options),'Invalid key '+name);
 check(q[10]==='APPROVED'&&official_(q[8])&&recent_(q[9])&&key.length===1&&!!key[0][3]&&key[0][4]==='APPROVED'&&key[0][5]==='APPROVED','Review evidence missing '+name);
 check(s.c.some(c=>c[1]===q[3]&&c[2]===name&&c[3]==='SUBSTANTIVE'&&c[4]==='APPROVED'),'Coverage evidence missing '+name);
 });
 s.o.filter(o=>o[4]===true||String(o[4]).toUpperCase()==='TRUE'||String(o[4]).toUpperCase()==='YES').forEach(o=>check(s.q.some(q=>q[3]===o[1]),'Required objective omitted '+o[1]));
 let lo=0,hi=0;
 domains.forEach(d=>{const w=weights[d]||{},a=typeof w.min==='number'?w.min:NaN,b=typeof w.max==='number'?w.max:NaN,pct=100*(counts[d]||0)/n;check(Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b<=100&&a<=b,'Invalid weighting '+d);lo+=a;hi+=b;check(pct>=a-1e-9&&pct<=b+1e-9,'Weighting outside range '+d);});
 check(lo<=100&&hi>=100,'Weighting ranges cannot sum to 100%');
 check(Object.keys(counts).every(d=>domains.includes(d)),'Unknown domain');
 return {ok:errors.length===0,errors,counts};
}
function validateBank(bankId){admin_();return lock_(()=>{const v=validate_(snapshot_(bankId));append_(SHEETS.validation,[bankId,utc_(),v.ok?'PASS':'FAIL',JSON.stringify(v)]);return v;});}
function lockBank(bankId){const actor=admin_();return lock_(()=>{const s=snapshot_(bankId);must_(s.b.v[3]==='DRAFT','Only draft banks can be locked');const v=validate_(s);append_(SHEETS.validation,[bankId,utc_(),v.ok?'PASS':'FAIL',JSON.stringify(v)]);must_(v.ok,v.errors.join('; '));s.b.v[3]='LOCKED';s.b.v[4]=s.digest;s.b.v[5]=utc_();s.b.v[6]=actor;save_(SHEETS.banks,s.b);append_(SHEETS.audit,[id_(),bankId,'BANK_LOCKED',utc_(),actor,JSON.stringify({digest:s.digest})]);return {bankId,digest:s.digest};});}
function attempt_(id,actor){const a=one_(SHEETS.attempts,id);must_(a.v[1]===actor,'Attempt not owned by caller');if(['ACTIVE','PAUSED'].includes(a.v[5]))reconcileResponses_(a);return a;}
function reconcileResponses_(a){const pending=events_(a.v[0]).filter(e=>Number(e[7])>Number(a.v[11])).sort((x,y)=>Number(x[7])-Number(y[7]));if(!pending.length)return;must_(a.v[5]==='ACTIVE','Pending response in non-active attempt');const s=bankFor_(a);for(const e of pending){must_(Number(e[7])===Number(a.v[11])+1,'Response revision gap');if(e[5]==='AMEND'){must_(s.q.slice(0,Number(a.v[10])).some(q=>q[1]===e[2]),'Invalid pending amendment');}else{must_(['ANSWER','SKIP'].includes(e[5])&&s.q[Number(a.v[10])]?.[1]===e[2],'Invalid pending response');a.v[10]=Number(a.v[10])+1;}a.v[11]=Number(e[7]);}save_(SHEETS.attempts,a);}
function bankFor_(a){const s=snapshot_(a.v[2]);must_(s.b.v[3]==='LOCKED'&&s.digest===a.v[3]&&s.digest===s.b.v[4],'Locked bank changed; recovery blocked');return s;}
function remaining_(a,now){if(a.v[5]==='PAUSED')return Number(a.v[9]);if(a.v[5]!=='ACTIVE')return 0;return Math.max(0,ms_(a.v[7])-now);}
function status_(a,now){return {attemptId:a.v[0],mode:a.v[4],status:a.v[5],remainingMs:remaining_(a,now),currentIndex:Number(a.v[10]),revision:Number(a.v[11]),serverTime:utc_(now)};}
function timing_(a,type,now){append_(SHEETS.timing,[id_(),a.v[0],type,utc_(now),remaining_(a,now),a.v[11]]);}
function startExam(bankId,mode){return startExamFor_(owner_(),bankId,mode);}
function startExamFor_(actor,bankId,mode,requireUnused,project){return lock_(()=>{must_(['STRICT','FLEXIBLE'].includes(mode),'Invalid mode');if(requireUnused)must_(!rows_(SHEETS.attempts).some(r=>String(r.v[2])===String(bankId)),'Bank has already been used; create a fresh bank');const s=snapshot_(bankId);must_(s.b.v[3]==='LOCKED'&&s.b.v[4]===s.digest,'Bank must be locked and unchanged');const validation=validate_(s);must_(validation.ok,validation.errors.join('; '));must_(!rows_(SHEETS.attempts).some(r=>r.v[1]===actor&&['ACTIVE','PAUSED'].includes(r.v[5])),'Resume or finish existing attempt');const now=now_(),a=[id_(),actor,bankId,s.digest,mode,'ACTIVE',utc_(now),utc_(now+Number(s.p.v[5])*60000),'',0,0,0,'',''];append_(SHEETS.attempts,a);timing_({v:a},'START',now);if(typeof maybeSyncLedger_==='function')maybeSyncLedger_({v:a},s,false);return project?project({v:a},s):status_({v:a},now);});}
function events_(id){return rows_(SHEETS.responses).filter(r=>r.v[1]===id).map(r=>r.v);}
function effective_(id){const map=new Map();events_(id).sort((a,b)=>Number(a[7])-Number(b[7])).forEach(e=>map.set(e[2],e));return map;}
function finish_(a,s,now,reason){
 if(['COMPLETED','EXPIRED'].includes(a.v[5]))return resultWithReview_(a,s);
 const effective=effective_(a.v[0]),domains=Object.create(null),review=[];let correct=0;
 s.q.forEach(q=>{const e=effective.get(q[1]),k=s.k.find(x=>x[1]===q[1]);const actual=e?json_(e[3]):[],expected=json_(k[2]);const ok=JSON.stringify(actual.slice().sort())===JSON.stringify(expected.slice().sort());correct+=Number(ok);const d=domains[q[4]]||(domains[q[4]]={correct:0,total:0});d.correct+=Number(ok);d.total++;review.push({itemId:q[1],answer:actual,correctOptions:expected,correct:ok,confidence:e?e[4]:'Unanswered',rationale:k[3]});});
 const result={attemptId:a.v[0],correct,total:s.q.length,domains,review,reason,finishedAt:utc_(now)};
 a.v[5]=reason==='TIME_EXPIRED'?'EXPIRED':'COMPLETED';a.v[11]=Number(a.v[11])+1;a.v[12]=utc_(now);a.v[13]=JSON.stringify({...result,review:undefined});save_(SHEETS.attempts,a);timing_(a,reason,now);if(typeof maybeSyncLedger_==='function')maybeSyncLedger_(a,s,true);return result;
}
function expire_(a,s,now){if(a.v[5]==='ACTIVE'&&remaining_(a,now)===0)finish_(a,s,now,'TIME_EXPIRED');}
function getExamStatus(attemptId){return getExamStatusFor_(owner_(),attemptId);}
function getExamStatusFor_(actor,attemptId){return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a),now=now_();expire_(a,s,now);return status_(a,now);});}
function getQuestion(attemptId){return getQuestionFor_(owner_(),attemptId);}
function getQuestionFor_(actor,attemptId){return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a),now=now_();expire_(a,s,now);must_(a.v[5]==='ACTIVE','Attempt not active');const q=s.q[Number(a.v[10])];return {...status_(a,now),total:s.q.length,question:q?{id:q[1],number:Number(q[2]),stem:q[5],options:json_(q[6])}:null};});}
function submitAnswer(attemptId,itemId,answer,confidence,revision,eventId){return submitAnswerFor_(owner_(),attemptId,itemId,answer,confidence,revision,eventId);}
function submitAnswerFor_(actor,attemptId,itemId,answer,confidence,revision,eventId,project){return lock_(()=>{
 const a=attempt_(attemptId,actor),s=bankFor_(a),now=now_();expire_(a,s,now);must_(typeof eventId==='string'&&eventId.length>0&&eventId.length<=128,'Event ID required');
 const prior=events_(attemptId).find(e=>e[0]===eventId);if(prior){must_(prior[2]===itemId&&prior[3]===JSON.stringify(answer)&&prior[4]===confidence&&['ANSWER','SKIP'].includes(prior[5]),'Conflicting retry');return project?project(a,s):status_(a,now);}
 must_(a.v[5]==='ACTIVE','Attempt not active');
 must_(Number(a.v[11])===revision,'Stale revision');const q=s.q[Number(a.v[10])];must_(q&&q[1]===itemId,'Wrong item');
 must_(Array.isArray(answer)&&new Set(answer).size===answer.length&&answer.every(x=>Number.isInteger(x)&&x>=0&&x<Number(s.p.v[6]))&&(s.p.v[7]!=='SINGLE'||answer.length<=1),'Invalid answer');
 must_(answer.length===0?confidence==='Skipped':['Confident','Somewhat confident','Guessing'].includes(confidence),'Invalid confidence');
 const rev=revision+1;append_(SHEETS.responses,[eventId,attemptId,itemId,JSON.stringify(answer),confidence,answer.length?'ANSWER':'SKIP',utc_(now),rev]);a.v[10]=Number(a.v[10])+1;a.v[11]=rev;save_(SHEETS.attempts,a);if(Number(a.v[10])%5===0&&typeof maybeSyncLedger_==='function')maybeSyncLedger_(a,s,false);return project?project(a,s):status_(a,now);
 });}
function pauseExam(attemptId,revision){return pauseExamFor_(owner_(),attemptId,revision);}
function pauseExamFor_(actor,attemptId,revision,project){return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a),now=now_();expire_(a,s,now);must_(a.v[5]==='ACTIVE'&&a.v[4]==='FLEXIBLE'&&a.v[11]===revision,'Pause unavailable or stale revision');a.v[9]=remaining_(a,now);a.v[8]=utc_(now);a.v[5]='PAUSED';a.v[11]++;save_(SHEETS.attempts,a);timing_(a,'PAUSE',now);if(typeof maybeSyncLedger_==='function')maybeSyncLedger_(a,s,false);return project?project(a,s):status_(a,now);});}
function resumeExam(attemptId,revision){return resumeExamFor_(owner_(),attemptId,revision);}
function resumeExamFor_(actor,attemptId,revision,project){return lock_(()=>{const a=attempt_(attemptId,actor),now=now_(),s=bankFor_(a);must_(a.v[5]==='PAUSED'&&a.v[11]===revision,'Resume unavailable or stale revision');a.v[7]=utc_(now+Number(a.v[9]));a.v[8]='';a.v[9]=0;a.v[5]='ACTIVE';a.v[11]++;save_(SHEETS.attempts,a);timing_(a,'RESUME',now);if(typeof maybeSyncLedger_==='function')maybeSyncLedger_(a,s,false);return project?project(a,s):status_(a,now);});}
function finishExam(attemptId,revision){return finishExamFor_(owner_(),attemptId,revision);}
function finishExamFor_(actor,attemptId,revision,project){return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a),now=now_();expire_(a,s,now);if(['COMPLETED','EXPIRED'].includes(a.v[5]))return project?project(a,s):resultWithReview_(a,s);must_(a.v[11]===revision&&['ACTIVE','PAUSED'].includes(a.v[5]),'Stale revision or invalid state');const result=finish_(a,s,now,'SUBMITTED');return project?project(a,s):result;});}
function getExamResults(attemptId){return getExamResultsFor_(owner_(),attemptId);}
function getExamResultsFor_(actor,attemptId){return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a);expire_(a,s,now_());must_(['COMPLETED','EXPIRED'].includes(a.v[5]),'Results unavailable until finished');return resultWithReview_(a,s);});}
function resultWithReview_(a,s){const result=json_(a.v[13]);if(result.review)return result;const map=effective_(a.v[0]);result.review=s.q.map(q=>{const e=map.get(q[1]),k=s.k.find(x=>x[1]===q[1]),answer=e?json_(e[3]):[],correctOptions=json_(k[2]);return {itemId:q[1],answer,correctOptions,correct:JSON.stringify(answer.slice().sort())===JSON.stringify(correctOptions.slice().sort()),confidence:e?e[4]:'Unanswered',rationale:k[3]};});return result;}
function listAttempts(){return listAttemptsFor_(owner_());}
function listAttemptsFor_(actor){return lock_(()=>rows_(SHEETS.attempts).filter(r=>r.v[1]===actor).map(r=>{const a=attempt_(r.v[0],actor);if(a.v[5]==='ACTIVE')expire_(a,bankFor_(a),now_());return status_(a,now_());}));}
function onOpen(){SpreadsheetApp.getUi().createMenu('Academy').addItem('Check configuration','checkConfiguration').addToUi();}
function checkConfiguration(){admin_();const tabs=Object.values(SHEETS);tabs.forEach(sheet_);SpreadsheetApp.getUi().alert('All '+tabs.length+' tables found. This is an owner-only backend; no learner endpoint is deployed.');}

function amendAnswer(attemptId,itemId,answer,confidence,revision,eventId){return amendAnswerFor_(owner_(),attemptId,itemId,answer,confidence,revision,eventId);}
function amendAnswerFor_(actor,attemptId,itemId,answer,confidence,revision,eventId,project){return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a),now=now_();expire_(a,s,now);must_(typeof eventId==='string'&&eventId.length>0&&eventId.length<=128,'Event ID required');const prior=events_(attemptId).find(e=>e[0]===eventId);if(prior){must_(prior[5]==='AMEND'&&prior[2]===itemId&&prior[3]===JSON.stringify(answer)&&prior[4]===confidence,'Conflicting retry');return project?project(a,s):status_(a,now);}must_(a.v[5]==='ACTIVE'&&Number(a.v[11])===revision,'Attempt not active or stale revision');must_(effective_(attemptId).has(itemId)&&s.q.slice(0,Number(a.v[10])).some(q=>q[1]===itemId),'Only previously disposed items may be amended');must_(Array.isArray(answer)&&answer.length>0&&new Set(answer).size===answer.length&&answer.every(x=>Number.isInteger(x)&&x>=0&&x<Number(s.p.v[6]))&&(s.p.v[7]!=='SINGLE'||answer.length===1),'Invalid answer');must_(['Confident','Somewhat confident','Guessing'].includes(confidence),'Invalid confidence');append_(SHEETS.responses,[eventId,attemptId,itemId,JSON.stringify(answer),confidence,'AMEND',utc_(now),revision+1]);a.v[11]=revision+1;save_(SHEETS.attempts,a);if(typeof maybeSyncLedger_==='function')maybeSyncLedger_(a,s,false);return project?project(a,s):status_(a,now);});}
