/** Synthetic standalone-controller acceptance; no production writes or property changes. */
function runWebAppAcceptanceTests(){
 owner_();must_(!TEST_DB_OVERRIDE_&&!TEST_LEDGER_OVERRIDE_,'Nested test');
 const db=SpreadsheetApp.create('Academy SYNTHETIC web '+new Date().toISOString());
 const ledger=SpreadsheetApp.create('Academy SYNTHETIC web ledger '+new Date().toISOString());
 const results=[],A='synthetic-owner-a',B='synthetic-owner-b';
 const test=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:String(e)});}};
 const eq=(a,b)=>must_(JSON.stringify(a)===JSON.stringify(b),'Expected '+JSON.stringify(b)+' got '+JSON.stringify(a));
 const reject=(fn,p)=>{let e='';try{fn();}catch(x){e=String(x);}must_(p.test(e),'Expected '+p+' got '+e);};
 const call=(actor,action,args={})=>webDispatch_(actor,{action,args});
 const widths={specs:12,objectives:7,banks:7,questions:11,keys:6,coverage:5,attempts:14,responses:8,timing:6,validation:4,audit:6,settings:3};
 try{
 TEST_DB_OVERRIDE_=db;TEST_LEDGER_OVERRIDE_=ledger;TEST_CLOCK_OVERRIDE_=Date.now();
 Object.entries(SHEETS).forEach(([k,n],i)=>{const s=i?db.insertSheet(n):db.getSheets()[0].setName(n);s.getRange(1,1,1,widths[k]).setValues([Array.from({length:widths[k]},(_,j)=>'H'+j)]);});
 Object.entries(LEDGER_HEADERS_).forEach(([n,h],i)=>{const s=i?ledger.insertSheet(n):ledger.getSheets()[0].setName(n);s.getRange(1,1,1,h.length).setValues([h]);});
 const src='https://support.atlassian.com/',date=utc_();
 for(const [bank,format] of [['B1','SINGLE'],['B2','MULTI']]){
 const profile='P'+bank;append_(SHEETS.specs,[profile,'SYN','Synthetic '+format,'TEST',2,1,3,format,src,date,'VERIFIED','{"d":{"min":100,"max":100}}']);
 append_(SHEETS.objectives,[profile,'O','d','Synthetic',true,src,date]);append_(SHEETS.banks,[bank,profile,'1','DRAFT','','','']);
 for(let i=1;i<=2;i++){append_(SHEETS.questions,[bank,'Q'+i,i,'O','d','Synthetic stem '+i,'["Alpha","Beta","Gamma"]',bank+'concept'+i,src,date,'APPROVED']);append_(SHEETS.keys,[bank,'Q'+i,format==='SINGLE'?'[0]':'[0,2]','SECRET_RATIONALE','APPROVED','APPROVED']);append_(SHEETS.coverage,[bank,'O','Q'+i,'SUBSTANTIVE','APPROVED']);}
 lockBank(bank);
 }
 const safe=x=>must_(!/SECRET_RATIONALE|correctOptions|rationale|domains/.test(JSON.stringify(x)),'Premature answer or score leak');
 let a,b;
 test('fresh locked banks visible',()=>{eq(call(A,'banks').length,2);safe(call(A,'banks'));});
 test('admin and arbitrary reads denied',()=>{reject(()=>call(A,'get_sheet',{name:'Answer Keys'}),/ACTION_NOT_ALLOWED/);reject(()=>call(A,'lockBank',{bankId:'B1'}),/ACTION_NOT_ALLOWED/);});
 test('caller identity injection denied',()=>reject(()=>call(A,'attempts',{actor:B}),/INVALID_ARGUMENTS/));
 test('start strict',()=>{a=call(A,'start',{bankId:'B1',mode:'STRICT'});eq(a.status,'ACTIVE');eq(a.question.id,'Q1');safe(a);});
 test('used bank excluded for all principals',()=>eq(call(B,'banks').map(x=>x.bankId),['B2']));
 test('server rejects reused bank',()=>reject(()=>call(B,'start',{bankId:'B1',mode:'STRICT'}),/already been used/));
 test('other principal status denied',()=>reject(()=>call(B,'status',{attemptId:a.attemptId}),/not owned/));
 test('current question format and projection',()=>{const s=call(A,'status',{attemptId:a.attemptId});eq(s.format,'SINGLE');eq(s.question.id,'Q1');safe(s);});
 test('unvisited review denied',()=>reject(()=>call(A,'review',{attemptId:a.attemptId,itemId:'Q2'}),/not previously visited/));
 test('premature results and sync denied',()=>{reject(()=>call(A,'results',{attemptId:a.attemptId}),/unavailable/);reject(()=>call(A,'sync',{attemptId:a.attemptId}),/terminal/);});
 test('finish confirmation required',()=>reject(()=>call(A,'finish',{attemptId:a.attemptId,revision:0,confirmed:false}),/INVALID_ARGUMENTS/));
 test('strict pause denied',()=>reject(()=>call(A,'pause',{attemptId:a.attemptId,revision:0}),/Pause unavailable/));
 test('skip then recover current item',()=>{a=call(A,'answer',{attemptId:a.attemptId,itemId:'Q1',answer:[],confidence:'Skipped',revision:0,eventId:'skip'});eq(a.question.id,'Q2');eq(a.disposed[0].answer,[]);safe(a);const s=call(A,'status',{attemptId:a.attemptId});eq(s.question.id,'Q2');eq(s.disposed[0].answer,[]);safe(s);});
 test('review skipped item without key',()=>{const r=call(A,'review',{attemptId:a.attemptId,itemId:'Q1'});eq(r.answer,[]);safe(r);});
 test('amend skipped item',()=>{a=call(A,'amend',{attemptId:a.attemptId,itemId:'Q1',answer:[0],confidence:'Confident',revision:a.revision,eventId:'am1'});eq(a.currentIndex,1);eq(a.disposed[0].answer,[0]);safe(a);});
 test('single format rejects multiple answers',()=>reject(()=>call(A,'answer',{attemptId:a.attemptId,itemId:'Q2',answer:[0,1],confidence:'Guessing',revision:a.revision,eventId:'bad'}),/Invalid answer/));
 test('finish and results contain review only terminal',()=>{a=call(A,'answer',{attemptId:a.attemptId,itemId:'Q2',answer:[0],confidence:'Confident',revision:a.revision,eventId:'a2'});eq(call(A,'finish',{attemptId:a.attemptId,revision:a.revision,confirmed:true}).attemptId,a.attemptId);const r=call(A,'results',{attemptId:a.attemptId});eq(r.correct,2);eq(r.review[0].stem,'Synthetic stem 1');eq(r.review[0].rationale,'SECRET_RATIONALE');});
 test('terminal ledger verified and retry idempotent',()=>{eq(call(A,'status',{attemptId:a.attemptId}).ledgerStatus,'VERIFIED');const sh=ledger.getSheetByName('Assessment Results'),before=sh.getLastRow();call(A,'sync',{attemptId:a.attemptId});eq(sh.getLastRow(),before);});
 test('flexible multi starts',()=>{b=call(A,'start',{bankId:'B2',mode:'FLEXIBLE'});eq(call(A,'status',{attemptId:b.attemptId}).format,'MULTI');});
 test('pause and resume exact time',()=>{TEST_CLOCK_OVERRIDE_+=10000;b=call(A,'pause',{attemptId:b.attemptId,revision:b.revision});eq(b.remainingMs,50000);TEST_CLOCK_OVERRIDE_+=120000;eq(call(A,'status',{attemptId:b.attemptId}).question,null);b=call(A,'resume',{attemptId:b.attemptId,revision:b.revision});eq(b.remainingMs,50000);});
 test('multi exact match and expiry',()=>{b=call(A,'answer',{attemptId:b.attemptId,itemId:'Q1',answer:[2,0],confidence:'Confident',revision:b.revision,eventId:'multi'});TEST_CLOCK_OVERRIDE_+=50000;const s=call(A,'status',{attemptId:b.attemptId});eq(s.status,'EXPIRED');eq(s.question,null);eq(call(A,'results',{attemptId:b.attemptId}).correct,1);});
 test('late answer denied',()=>reject(()=>call(A,'answer',{attemptId:b.attemptId,itemId:'Q2',answer:[0,2],confidence:'Confident',revision:b.revision,eventId:'late'}),/not active/));
 test('all attempts recoverable without keys',()=>{const r=call(A,'attempts');eq(r.length,2);safe(r);});
 test('combined dashboard is key-free',()=>{const d=call(A,'dashboard');eq(d.attempts.length,2);eq(d.banks.length,0);safe(d);});
 test('request scope invalidates writes and returns detached rows',()=>lock_(()=>{const before=rows_(SHEETS.settings);append_(SHEETS.settings,['perf-fixture','x','y']);const after=rows_(SHEETS.settings);eq(after.length,before.length+1);after[after.length-1].v[1]='changed';eq(rows_(SHEETS.settings).slice(-1)[0].v[1],'x');}));
 test('request scope discarded between locks',()=>{eq(requestScope_,null);lock_(()=>{must_(requestScope_!==null,'Missing scope');});eq(requestScope_,null);});
 }finally{TEST_DB_OVERRIDE_=null;TEST_LEDGER_OVERRIDE_=null;TEST_CLOCK_OVERRIDE_=null;}
 const report={passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results,syntheticExam:db.getUrl(),syntheticLedger:ledger.getUrl()};console.log(JSON.stringify(report,null,2));if(report.failed)throw Error('Web app acceptance failures: '+report.failed);return report;
}
