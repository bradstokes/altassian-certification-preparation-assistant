/** Isolated API security tests; no real bank, no live properties changed. */
function runApiSecurityTests(){
 owner_();must_(!TEST_DB_OVERRIDE_,'Nested test');
 const db=SpreadsheetApp.create('Academy SYNTHETIC API '+new Date().toISOString()),results=[];
 const test=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:String(e)});}};
 const reject=(fn,p)=>{let e='';try{fn();}catch(x){e=String(x);}must_(p.test(e),'Expected '+p+' got '+e);};
 const eq=(a,b)=>must_(JSON.stringify(a)===JSON.stringify(b),'Unexpected result');
 const key='synthetic-only-'+ 'x'.repeat(64),now=Date.now();
 const env=(payload,t=now)=>{const nonce=Utilities.getUuid();return {payload,timestamp:t,nonce,signature:authHex_(Utilities.computeHmacSha256Signature(t+'\n'+nonce+'\n'+payload,key,Utilities.Charset.UTF_8))};};
 const call=(actor,action,args={})=>apiDispatch_(actor,{action,args});
 const A='learner:syntheticA',B='learner:syntheticB';
 try{
 TEST_DB_OVERRIDE_=db;TEST_CLOCK_OVERRIDE_=now;
 const widths={specs:12,objectives:7,banks:7,questions:11,keys:6,coverage:5,attempts:14,responses:8,timing:6,validation:4,audit:6,settings:3};
 Object.entries(SHEETS).forEach(([k,n],i)=>{const s=i?db.insertSheet(n):db.getSheets()[0].setName(n);s.getRange(1,1,1,widths[k]).setValues([Array.from({length:widths[k]},(_,j)=>'H'+j)]);});
 const src='https://support.atlassian.com/',date=utc_();
 append_(SHEETS.specs,['P','SYN','Synthetic','TEST',2,1,3,'SINGLE',src,date,'VERIFIED','{"d":{"min":100,"max":100}}']);
 append_(SHEETS.objectives,['P','O','d','Synthetic',true,src,date]);append_(SHEETS.banks,['B','P','1','DRAFT','','','']);
 for(let i=1;i<=2;i++){append_(SHEETS.questions,['B','Q'+i,i,'O','d','Synthetic stem '+i,'["A","B","C"]','concept'+i,src,date,'APPROVED']);append_(SHEETS.keys,['B','Q'+i,'[0]','SECRET_RATIONALE','APPROVED','APPROVED']);append_(SHEETS.coverage,['B','O','Q'+i,'SUBSTANTIVE','APPROVED']);}
 lockBank('B');
 test('valid HMAC',()=>eq(authVerify_(env('{}'),key,now),true));
 test('wrong HMAC key',()=>eq(authVerify_(env('{}'),'z'.repeat(64),now),false));
 test('tampered payload',()=>{const e=env('{}');e.payload='{"x":1}';eq(authVerify_(e,key,now),false);});
 test('stale timestamp',()=>eq(authVerify_(env('{}',now-61000),key,now),false));
 test('future timestamp',()=>eq(authVerify_(env('{}',now+61000),key,now),false));
 test('missing signature',()=>{const e=env('{}');delete e.signature;eq(authVerify_(e,key,now),false);});
 test('extra envelope property',()=>eq(authVerify_({...env('{}'),actor:A},key,now),false));
 test('invalid actor rejected',()=>reject(()=>call('owner','list_banks'),/INVALID_ARGUMENTS/));
 test('admin action denied',()=>reject(()=>call(A,'lockBank',{bankId:'B'}),/ACTION_NOT_ALLOWED/));
 test('arbitrary sheet read denied',()=>reject(()=>call(A,'get_sheet',{name:'Answer Keys'}),/ACTION_NOT_ALLOWED/));
 test('actor override denied',()=>reject(()=>call(A,'list_banks',{actor:B}),/INVALID_ARGUMENTS/));
 test('bank listing safe',()=>{const b=call(A,'list_banks');eq(b.length,1);must_(!/SECRET_RATIONALE|correctOptions/.test(JSON.stringify(b)),'Key leak');});
 let a;
 test('start learner attempt',()=>{a=call(A,'start_exam',{bankId:'B',mode:'STRICT'});eq(a.status,'ACTIVE');});
 test('other learner cannot get question',()=>reject(()=>call(B,'get_question',{attemptId:a.attemptId}),/not owned/));
 test('other learner cannot finish',()=>reject(()=>call(B,'finish_exam',{attemptId:a.attemptId,revision:0}),/not owned/));
 test('other learner list excludes attempt',()=>eq(call(B,'list_attempts'),[]));
 test('current question projection safe',()=>{const q=call(A,'get_question',{attemptId:a.attemptId});eq(Object.keys(q.question).sort(),['id','number','options','stem']);});
 test('results unavailable while active',()=>reject(()=>call(A,'get_results',{attemptId:a.attemptId}),/unavailable/));
 test('malformed revision denied',()=>reject(()=>call(A,'pause_exam',{attemptId:a.attemptId,revision:'0'}),/INVALID_ARGUMENTS/));
 test('late submission denied',()=>{TEST_CLOCK_OVERRIDE_+=60000;reject(()=>call(A,'submit_answer',{attemptId:a.attemptId,itemId:'Q1',answer:[0],confidence:'Confident',revision:0,eventId:'e1'}),/not active/);});
 test('terminal results accessible to owner principal only',()=>{eq(call(A,'get_results',{attemptId:a.attemptId}).correct,0);reject(()=>call(B,'get_results',{attemptId:a.attemptId}),/not owned/);});
 }finally{TEST_DB_OVERRIDE_=null;TEST_CLOCK_OVERRIDE_=null;}
 const report={passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results,testWorkbook:db.getUrl()};console.log(JSON.stringify(report,null,2));if(report.failed)throw Error('API security acceptance failures');return report;
}
