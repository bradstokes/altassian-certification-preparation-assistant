
/** Run from Apps Script editor as configured owner. Creates a new synthetic
 * workbook, never changes EXAM_DB_ID or any production data. Retains test
 * workbook for inspection; trash it manually afterwards. No real exam content.
 */
function runAcceptanceTests(){
 owner_();must_(!TEST_DB_OVERRIDE_,'Nested test run');
 const db=SpreadsheetApp.create('Academy SYNTHETIC acceptance '+new Date().toISOString());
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
 const results=[];const test=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:String(e)});}};
 const eq=(a,b)=>must_(JSON.stringify(a)===JSON.stringify(b),'Expected '+JSON.stringify(b)+' got '+JSON.stringify(a));
 const reject=(fn,pattern)=>{let err;try{fn();}catch(e){err=String(e);}must_(err&&pattern.test(err),'Expected rejection '+pattern+' got '+err);};
 const source='https://support.atlassian.com/'; // placeholder fixture, not actual evidence
 const seed=()=>{
   const date=utc_();
   append_(SHEETS.specs,['SYN-P','SYNTHETIC','Synthetic fixture','TEST',2,1,3,'SINGLE',source,date,'VERIFIED','{"identity":{"min":50,"max":50},"advanced":{"min":50,"max":50}}']);
   append_(SHEETS.objectives,['SYN-P','O1','identity','Synthetic API objective',true,source,date]);
   append_(SHEETS.objectives,['SYN-P','O2','advanced','Synthetic Rovo objective',true,source,date]);
   append_(SHEETS.banks,['SYN-B','SYN-P','1','DRAFT','','','']);
   ['O1','O2'].forEach((o,i)=>{const item='Q'+(i+1);append_(SHEETS.questions,['SYN-B',item,i+1,o,i?'advanced':'identity','Synthetic question '+item,'["Alpha","Beta","Gamma"]','concept-'+i,source,date,'APPROVED']);append_(SHEETS.keys,['SYN-B',item,JSON.stringify([i]),'Synthetic rationale','APPROVED','APPROVED']);append_(SHEETS.coverage,['SYN-B',o,item,'SUBSTANTIVE','APPROVED']);});
 };
 try{
   TEST_DB_OVERRIDE_=db;TEST_CLOCK_OVERRIDE_=Date.now();
   Object.entries(headers).forEach(([name,h],i)=>{const s=i?db.insertSheet(name):db.getSheets()[0].setName(name);s.getRange(1,1,1,h.length).setValues([h]);});
   seed();
   const mutate=(fn,pattern)=>{const s=snapshot_('SYN-B');fn(s);const v=validate_(s);must_(!v.ok&&v.errors.some(e=>pattern.test(e)),JSON.stringify(v));};
   test('valid fixture',()=>eq(validateBank('SYN-B').ok,true));
   test('missing weights',()=>mutate(s=>s.p.v[11]='',/Weights missing/));
   test('null weights',()=>mutate(s=>s.p.v[11]='null',/Invalid weights/));
   test('wrong distribution',()=>mutate(s=>s.p.v[11]='{"identity":{"min":80,"max":80},"advanced":{"min":20,"max":20}}',/Weighting outside/));
   test('missing required objective including API/Rovo',()=>mutate(s=>s.o.push(['SYN-P','O3','advanced','Required uncovered',true,source,utc_()]),/Required objective omitted/));
   test('duplicate concept',()=>mutate(s=>s.q[1][7]=s.q[0][7],/Duplicate\/missing concept/));
   test('bad key',()=>mutate(s=>s.k[0][2]='[3]',/Invalid key/));
   test('missing entitlement review',()=>mutate(s=>s.k[0][5]='',/Review evidence/));
   test('invalid source date',()=>mutate(s=>s.p.v[9]='bad',/Current official/));
   test('missing required flag',()=>mutate(s=>s.o[0][4]='',/Missing required flag/));
   test('draft bank cannot launch',()=>reject(()=>startExam('SYN-B','STRICT'),/locked/));
   test('lock valid bank',()=>must_(lockBank('SYN-B').digest.length===64,'Digest missing'));
   test('modified locked bank rejected',()=>{const cell=sheet_(SHEETS.questions).getRange(2,6),v=cell.getValue();try{cell.setValue('Changed');SpreadsheetApp.flush();reject(()=>startExam('SYN-B','STRICT'),/unchanged/);}finally{cell.setValue(v);SpreadsheetApp.flush();}});
   let a;
   test('start strict',()=>{a=startExam('SYN-B','STRICT');eq(a.remainingMs,60000);});
   test('question projection has no answers or metadata',()=>{const q=getQuestion(a.attemptId);eq(Object.keys(q.question).sort(),['id','number','options','stem']);eq(q.question.id,'Q1');});
   test('premature results denied',()=>reject(()=>getExamResults(a.attemptId),/unavailable/));
   test('strict pause denied',()=>reject(()=>pauseExam(a.attemptId,0),/Pause unavailable/));
   test('wrong question rejected',()=>reject(()=>submitAnswer(a.attemptId,'Q2',[1],'Confident',0,'bad'),/Wrong item/));
   test('answer saved and retry idempotent',()=>{a=submitAnswer(a.attemptId,'Q1',[2],'Confident',0,'e1');eq(a.currentIndex,1);eq(submitAnswer(a.attemptId,'Q1',[2],'Confident',0,'e1').revision,1);eq(events_(a.attemptId).length,1);});
   test('conflicting retry denied',()=>reject(()=>submitAnswer(a.attemptId,'Q1',[0],'Confident',0,'e1'),/Conflicting retry/));
   test('stale revision denied',()=>reject(()=>submitAnswer(a.attemptId,'Q2',[1],'Confident',0,'e2'),/Stale revision/));
   test('amendment retains original',()=>{a=amendAnswer(a.attemptId,'Q1',[0],'Confident',1,'am1');eq(a.currentIndex,1);eq(events_(a.attemptId).length,2);});
   test('response append crash recovery',()=>{append_(SHEETS.responses,['e2',a.attemptId,'Q2','[1]','Confident','ANSWER',utc_(),3]);a=getExamStatus(a.attemptId);eq(a.currentIndex,2);eq(a.revision,3);});
   test('final score and repeat finalisation',()=>{const r=finishExam(a.attemptId,3);eq(r.correct,2);eq(r.total,2);eq(getExamResults(a.attemptId).review.length,2);eq(finishExam(a.attemptId,3).correct,2);});
   test('completed attempt rejects new submission',()=>reject(()=>submitAnswer(a.attemptId,'Q2',[0],'Confident',4,'late'),/not active/));
   let b;
   test('flexible pause preserves exact remaining time',()=>{b=startExam('SYN-B','FLEXIBLE');TEST_CLOCK_OVERRIDE_+=10000;b=pauseExam(b.attemptId,0);eq(b.remainingMs,50000);TEST_CLOCK_OVERRIDE_+=120000;eq(getExamStatus(b.attemptId).remainingMs,50000);b=resumeExam(b.attemptId,1);eq(b.remainingMs,50000);});
   test('skip and recovery',()=>{b=submitAnswer(b.attemptId,'Q1',[],'Skipped',2,'skip');eq(getQuestion(b.attemptId).question.id,'Q2');});
   test('deadline expiry rejects late answer',()=>{TEST_CLOCK_OVERRIDE_+=50000;reject(()=>submitAnswer(b.attemptId,'Q2',[1],'Confident',3,'late2'),/not active/);eq(getExamStatus(b.attemptId).status,'EXPIRED');eq(getExamResults(b.attemptId).correct,0);});
   test('expired status visible in attempt list',()=>eq(listAttempts().find(x=>x.attemptId===b.attemptId).status,'EXPIRED'));
 } finally {TEST_DB_OVERRIDE_=null;TEST_CLOCK_OVERRIDE_=null;}
 const report={passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results,testWorkbook:db.getUrl()};
 console.log(JSON.stringify(report,null,2));if(report.failed)throw Error('Acceptance failures: '+report.failed+'; see execution log');return report;
}
