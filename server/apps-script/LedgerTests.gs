/** Synthetic integration tests. Creates two isolated workbooks.
 * No production properties are changed. Run as configured owner.
 */
function runLedgerAcceptanceTests(){
 owner_();must_(!TEST_DB_OVERRIDE_&&!TEST_LEDGER_OVERRIDE_,'Nested tests');
 const exam=SpreadsheetApp.create('Academy SYNTHETIC ledger engine '+new Date().toISOString());
 const ledger=SpreadsheetApp.create('Academy SYNTHETIC achievement ledger '+new Date().toISOString());
 const headers={
 'Settings':['Key','Value','Description'],
 'Exam Specifications':['Profile ID','Exam Code','Title','Edition','Question Count','Duration Minutes','Options Per Item','Answer Format','Official Source','Verified At UTC','Status','Weights JSON'],
 'Official Objectives':['Profile ID','Objective ID','Domain ID','Objective','Required','Source URL','Verified At UTC'],
 'Question Banks':['Bank ID','Profile ID','Version','Status','Digest','Locked At UTC','Reviewer'],
 'Questions':['Bank ID','Item ID','Sequence','Objective ID','Domain ID','Stem','Options JSON','Concept Signature','Source URL','Verified At UTC','Review Status'],
 'Answer Keys':['Bank ID','Item ID','Correct Options JSON','Rationale','Distractor Review','Entitlement Review'],
 'Coverage Matrix':['Bank ID','Objective ID','Item ID','Depth','Review Status'],
 'Exam Attempts':['Attempt ID','Learner ID','Bank ID','Bank Digest','Mode','Status','Started At UTC','Deadline UTC','Paused At UTC','Remaining At Pause Ms','Current Index','Revision','Finished At UTC','Result JSON'],
 'Responses':['Event ID','Attempt ID','Item ID','Answer JSON','Confidence','Event Type','At UTC','Revision'],
 'Timing Events':['Event ID','Attempt ID','Event Type','At UTC','Remaining Ms','Revision'],
 'Validation Results':['Bank ID','Checked At UTC','Status','Checks JSON'],
 'Audit Log':['Event ID','Entity ID','Event Type','At UTC','Actor','Detail JSON']};
 const build=(db,h)=>Object.entries(h).forEach(([name,cols],i)=>{const sh=i?db.insertSheet(name):db.getSheets()[0].setName(name);sh.getRange(1,1,1,cols.length).setValues([cols]);});
 const results=[],test=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:String(e)});}};
 const eq=(a,b)=>must_(JSON.stringify(a)===JSON.stringify(b),'Expected '+JSON.stringify(b)+' got '+JSON.stringify(a));
 const reject=(fn,p)=>{let e='';try{fn();}catch(x){e=String(x);}must_(p.test(e),'Expected '+p+' got '+e);};
 const count=n=>ledger.getSheetByName(n).getLastRow()-1;
 const values=n=>{const sh=ledger.getSheetByName(n);return sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,LEDGER_HEADERS_[n].length).getValues():[];};
 const rowsFor=(n,aid)=>values(n).filter(r=>r[n==='Assessment Results'?0:n==='Question Responses'?1:n==='Exam Checkpoints'?2:2]===aid);
 let a,aid;
 try{
 TEST_DB_OVERRIDE_=exam;TEST_LEDGER_OVERRIDE_=ledger;TEST_CLOCK_OVERRIDE_=Date.now();
 build(exam,headers);build(ledger,LEDGER_HEADERS_);
 const legacy=['LEGACY','SYN','Historical','Completed',1,1,'Confident','Preserve me','fixture'];
 ledger.getSheetByName('Assessment Results').appendRow(legacy);
 const source='https://support.atlassian.com/',date=utc_();
 append_(SHEETS.specs,['P','SYN','Synthetic only','TEST',5,10,3,'SINGLE',source,date,'VERIFIED','{"d":{"min":100,"max":100}}']);
 append_(SHEETS.objectives,['P','O','d','Synthetic objective',true,source,date]);append_(SHEETS.banks,['B','P','1','DRAFT','','','']);
 for(let i=1;i<=5;i++){append_(SHEETS.questions,['B','Q'+i,i,'O','d','PRIVATE_STEM_'+i,'["Alpha","Beta","Gamma"]','concept'+i,source,date,'APPROVED']);append_(SHEETS.keys,['B','Q'+i,'[0]','PRIVATE_RATIONALE_'+i,'APPROVED','APPROVED']);append_(SHEETS.coverage,['B','O','Q'+i,'SUBSTANTIVE','APPROVED']);}
 lockBank('B');
 test('schema validation',()=>eq(validateLedgerConnection().ok,true));
 test('separate target required',()=>{TEST_LEDGER_OVERRIDE_=exam;try{reject(validateLedgerConnection,/separate/);}finally{TEST_LEDGER_OVERRIDE_=ledger;}});
 test('header mismatch fails closed',()=>{const cell=ledger.getSheetByName('Assessment Results').getRange(1,1);cell.setValue('WRONG');try{reject(validateLedgerConnection,/header mismatch/);}finally{cell.setValue('Assessment ID');}});
 test('automatic start checkpoint',()=>{a=startExam('B','FLEXIBLE');aid='ENGINE-'+a.attemptId;eq(count('Exam Checkpoints'),1);});
 test('active result sync denied',()=>reject(()=>syncExamResults(a.attemptId),/terminal/));
 test('manual checkpoint retry is idempotent',()=>{syncExamCheckpoint(a.attemptId);eq(count('Exam Checkpoints'),1);});
 test('answer and amendment checkpoint',()=>{a=submitAnswer(a.attemptId,'Q1',[2],'Confident',a.revision,'e1');a=amendAnswer(a.attemptId,'Q1',[0],'Confident',a.revision,'a1');eq(count('Exam Checkpoints'),2);});
 test('pause resume checkpoints',()=>{a=pauseExam(a.attemptId,a.revision);TEST_CLOCK_OVERRIDE_+=1000;a=resumeExam(a.attemptId,a.revision);eq(count('Exam Checkpoints'),4);});
 test('fifth disposition checkpoint',()=>{for(let i=2;i<=5;i++)a=submitAnswer(a.attemptId,'Q'+i,i===5?[]:[0],i===5?'Skipped':'Confident',a.revision,'e'+i);eq(count('Exam Checkpoints'),5);});
 test('active ledger no results or keys',()=>{eq(count('Assessment Results'),1);eq(count('Question Responses'),0);eq(count('Competency Mastery'),0);const all=JSON.stringify(Object.keys(LEDGER_HEADERS_).map(values));must_(!/PRIVATE_STEM|PRIVATE_RATIONALE|correctOptions/.test(all),'Key or question leak');});
 test('interrupted automatic sync retains final result',()=>{TEST_LEDGER_FAIL_AFTER_=2;try{const r=finishExam(a.attemptId,a.revision);eq(r.correct,4);eq(count('Assessment Results'),1);eq(count('Question Responses'),5);must_(rows_(SHEETS.audit).some(x=>x.v[2]==='LEDGER_SYNC_FAILED'),'Failure not logged');}finally{TEST_LEDGER_FAIL_AFTER_=null;}});
 test('retry completes missing rows',()=>{retryFailedSync(a.attemptId);eq(count('Assessment Results'),2);eq(count('Question Responses'),5);eq(count('Corrections & Audit Log'),1);eq(count('Competency Mastery'),1);});
 test('historical records unchanged',()=>eq(values('Assessment Results')[0],legacy));
 test('final score projection',()=>{const r=rowsFor('Assessment Results',aid)[0];eq(Number(r[4]),4);eq(Number(r[5]),5);});
 test('original and effective answers preserved',()=>{const r=rowsFor('Question Responses',aid)[0];eq(r[5],'[2]');eq(r[6],'[0]');eq(r[8],'Correct');});
 test('amendment audit preserved',()=>{const r=values('Corrections & Audit Log')[0];eq(r[5],'[2]');eq(r[6],'[0]');});
 test('objective evidence does not promote mastery',()=>eq(values('Competency Mastery')[0][5],'TESTED'));
 test('repeat result sync does not duplicate',()=>{const before=Object.keys(LEDGER_HEADERS_).map(count);syncExamResults(a.attemptId);eq(Object.keys(LEDGER_HEADERS_).map(count),before);});
 test('final ledger excludes keys, stems and rationales',()=>must_(!/PRIVATE_STEM|PRIVATE_RATIONALE|correctOptions/.test(JSON.stringify(Object.keys(LEDGER_HEADERS_).map(values))),'Key leakage'));
 test('conflicting existing row rejected',()=>{const sh=ledger.getSheetByName('Assessment Results'),cell=sh.getRange(3,5),old=cell.getValue();cell.setValue(99);try{reject(()=>syncExamResults(a.attemptId),/Ledger conflict/);}finally{cell.setValue(old);}});
 test('duplicate existing ID rejected',()=>{const sh=ledger.getSheetByName('Assessment Results');sh.appendRow(values('Assessment Results')[1]);try{reject(()=>syncExamResults(a.attemptId),/Duplicate existing/);}finally{sh.deleteRow(sh.getLastRow());}});
 test('reconciliation succeeds',()=>must_(reconcileLedger().every(r=>r.ok),'Reconcile failed'));
 }finally{TEST_LEDGER_FAIL_AFTER_=null;TEST_LEDGER_OVERRIDE_=null;TEST_DB_OVERRIDE_=null;TEST_CLOCK_OVERRIDE_=null;}
 const report={passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results,syntheticExam:exam.getUrl(),syntheticLedger:ledger.getUrl()};
 console.log(JSON.stringify(report,null,2));if(report.failed)throw Error('Ledger acceptance failures: '+report.failed);return report;
}
