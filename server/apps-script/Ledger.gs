/** Owner-only, append-only achievement ledger projection.
 * Install alongside Code.gs. No keys, stems, rationales or learner email exported.
 * Automatic sync is opt-in; manual retry is safe after partial writes.
 */
const LEDGER_HEADERS_={
 'Assessment Results':['Assessment ID','Exam Code','Assessment','Status','Correct','Scored','Confidence Summary','Notes','Source'],
 'Question Responses':['Item ID','Assessment ID','Exam Code','Question','Scenario','Original Response','Effective Response','Confidence','Result','Source'],
 'Exam Checkpoints':['Checkpoint ID','Exam Code','Assessment ID','Profile Version','Bank ID','Bank Version','Last Event ID','Current Question','Next Question','Responses and Confidence','Skipped Questions','Amendments','Timing Status','Scoring Rules','Status','Created At'],
 'Corrections & Audit Log':['Event ID','Exam Code','Assessment ID','Item ID','Event Type','Previous Value','New Value','Reason','Event Date','Source'],
 'Competency Mastery':['Exam Code','Profile Version','Objective ID','Competency','Evidence','Mastery Status','Next Verification','Source']
};
let TEST_LEDGER_OVERRIDE_=null;
let TEST_LEDGER_FAIL_AFTER_=null;
function ledgerDb_(){
 if(TEST_DB_OVERRIDE_)must_(TEST_LEDGER_OVERRIDE_,'Synthetic execution cannot access the live ledger');
 const db=TEST_LEDGER_OVERRIDE_||SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('LEDGER_DB_ID')||'');
 must_(db.getId()!==db_().getId(),'Ledger must be separate from exam database');return db;
}
function ledgerTables_(db){
 const tables={};
 Object.entries(LEDGER_HEADERS_).forEach(([name,h])=>{
 const sh=db.getSheetByName(name);must_(sh,'Missing ledger tab: '+name);
 const header=sh.getRange(1,1,1,h.length).getDisplayValues()[0];
 must_(JSON.stringify(header)===JSON.stringify(h),'Ledger header mismatch: '+name);tables[name]=sh;
 });return tables;
}
function validateLedgerConnection(){owner_();return lock_(()=>{ledgerTables_(ledgerDb_());return {ok:true,tables:Object.keys(LEDGER_HEADERS_)};});}
function ledgerNorm_(v){return v instanceof Date?v.toISOString():String(v==null?'':v);}
function ledgerEqual_(a,b){return a.length===b.length&&a.every((v,i)=>ledgerNorm_(v)===ledgerNorm_(b[i]));}
function ledgerKey_(name,row){
 const indices=name==='Question Responses'?[1,0]:name==='Competency Mastery'?[0,1,2,4]:[0];
 return JSON.stringify(indices.map(i=>ledgerNorm_(row[i])));
}
function ledgerWrite_(sh,name,wanted){
 const n=LEDGER_HEADERS_[name].length;
 if(!wanted.length)return {inserted:0,existing:0};
 const last=sh.getLastRow();perfCount_('ledgerTableReads');
 const rows=last>1?sh.getRange(2,1,last-1,n).getValues():[];
 const index=new Map();
 rows.forEach(r=>{const k=ledgerKey_(name,r);if(!index.has(k))index.set(k,[]);index.get(k).push(r);});
 const missing=[];const keys=new Set();
 wanted.forEach(r=>{must_(r.length===n,'Projection width mismatch');const k=ledgerKey_(name,r);must_(!keys.has(k),'Duplicate projection ID');keys.add(k);const matches=index.get(k)||[];must_(matches.length<=1,'Duplicate existing ledger ID: '+name);if(matches.length)must_(ledgerEqual_(matches[0],r),'Ledger conflict: '+name);else missing.push(r);});
 if(missing.length){const at=last+1,max=sh.getMaxRows();const need=at+missing.length-1-max;if(need>0)sh.insertRowsAfter(max,need);const range=sh.getRange(at,1,missing.length,n);range.setNumberFormat('@');range.setValues(missing.map(r=>r.map(safeCell_)));perfCount_('ledgerTableWrites');SpreadsheetApp.flush();const back=range.getValues();must_(back.every((r,i)=>ledgerEqual_(r,missing[i])),'Ledger read-back mismatch: '+name);}
 return {inserted:missing.length,existing:wanted.length-missing.length};
}
function ledgerAnswer_(e){return e?JSON.stringify(json_(e[3])):'';}
function ledgerId_(a){return 'ENGINE-'+a.v[0];}
function ledgerProjection_(a,s,checkpointOnly){
 const aid=ledgerId_(a),code=String(s.p.v[1]),profile=String(s.p.v[0]),bank=String(s.b.v[0]),version=String(s.b.v[2]),source='Academy engine; bank '+bank+'; digest '+a.v[3];
 const ev=events_(a.v[0]).sort((x,y)=>Number(x[7])-Number(y[7])),effective=new Map(ev.map(e=>[e[2],e])),last=ev[ev.length-1],terminal=['COMPLETED','EXPIRED'].includes(a.v[5]);
 const revision=Number(a.v[11]),disposition=Number(a.v[10]);
 const timing=rows_(SHEETS.timing).filter(r=>r.v[1]===a.v[0]).map(r=>({event:String(r.v[2]),at:ledgerNorm_(r.v[3]),remainingMs:Number(r.v[4]),revision:Number(r.v[5])})).sort((x,y)=>x.revision-y.revision);
 const checkpointTime=terminal?ledgerNorm_(a.v[12]):(timing.filter(t=>t.revision===revision).pop()?.at|| (last&&Number(last[7])===revision?ledgerNorm_(last[6]):ledgerNorm_(a.v[6])));
 const answers=s.q.filter(q=>effective.has(q[1])).map(q=>({item:q[1],answer:json_(effective.get(q[1])[3]),confidence:effective.get(q[1])[4]}));
 const amendments=ev.filter(e=>e[5]==='AMEND').map(e=>({id:e[0],item:e[2],answer:json_(e[3]),confidence:e[4],at:ledgerNorm_(e[6])}));
 const output=Object.fromEntries(Object.keys(LEDGER_HEADERS_).map(n=>[n,[]]));
 output['Exam Checkpoints'].push([aid+'-R'+revision,code,aid,profile,bank,version,last?String(last[0]):'',disposition,terminal?'None':(s.q[disposition]?.[1]||'None'),JSON.stringify(answers),JSON.stringify(answers.filter(x=>!x.answer.length).map(x=>x.item)),JSON.stringify(amendments),JSON.stringify({mode:a.v[4],started:ledgerNorm_(a.v[6]),deadline:ledgerNorm_(a.v[7]),paused:ledgerNorm_(a.v[8]),remainingAtPauseMs:Number(a.v[9]),finished:ledgerNorm_(a.v[12]),events:timing}), 'Exact match; zero-based choices; unanswered incorrect',a.v[5],checkpointTime]);
 if(checkpointOnly||!terminal)return output;
 const result=resultWithReview_(a,s),review=new Map(result.review.map(r=>[r.itemId,r])),counts={};
 result.review.forEach(r=>counts[r.confidence]=(counts[r.confidence]||0)+1);
 output['Assessment Results'].push([aid,code,'Engine mock',a.v[5],Number(result.correct),Number(result.total),JSON.stringify(counts),JSON.stringify({domains:result.domains,reason:result.reason,finishedAt:ledgerNorm_(a.v[12]),startedAt:ledgerNorm_(a.v[6]),mode:a.v[4],timingEvents:timing}),source]);
 const objectiveCounts=new Map();
 s.q.forEach(q=>{
 const history=ev.filter(e=>e[2]===q[1]),original=history[0],end=effective.get(q[1]),r=review.get(q[1]);
 output['Question Responses'].push([aid+'-'+q[1],aid,code,Number(q[2]),'Item '+q[1],ledgerAnswer_(original),ledgerAnswer_(end),r.confidence,r.correct?'Correct':'Incorrect',source]);
 let prev=original;
 history.slice(1).forEach(e=>{if(e[5]==='AMEND')output['Corrections & Audit Log'].push([aid+'-'+e[0],code,aid,aid+'-'+q[1],'Answer amendment',ledgerAnswer_(prev),ledgerAnswer_(e),'Authorised response amendment; confidence '+e[4],ledgerNorm_(e[6]),source]);prev=e;});
 const o=objectiveCounts.get(q[3])||{correct:0,total:0};o.correct+=Number(r.correct);o.total++;objectiveCounts.set(q[3],o);
 });
 objectiveCounts.forEach((v,id)=>{const o=s.o.find(x=>x[1]===id);output['Competency Mastery'].push([code,profile,id,String(o[3]),aid+' '+v.correct+'/'+v.total,'TESTED','Review evidence and objective depth; no automatic mastery promotion',source]);});
 return output;
}
function syncLedgerLocked_(a,s,checkpointOnly){
 const started=Date.now();try{
 const tables=ledgerTables_(ledgerDb_()),projection=ledgerProjection_(a,s,checkpointOnly),summary={};
 // Results last: a visible completed result implies the other projections succeeded.
 const order=['Exam Checkpoints','Question Responses','Corrections & Audit Log','Competency Mastery','Assessment Results'];
 order.forEach((name,i)=>{if(TEST_LEDGER_FAIL_AFTER_===i)throw Error('Synthetic interrupted sync');summary[name]=ledgerWrite_(tables[name],name,projection[name]);});
 return summary;
 }finally{if(perfMetrics_)perfMetrics_.ledgerMs=(perfMetrics_.ledgerMs||0)+Date.now()-started;}
}
function syncExamCheckpoint(attemptId){const actor=owner_();return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a);return syncLedgerLocked_(a,s,true);});}
function syncExamResults(attemptId){const actor=owner_();return lock_(()=>{const a=attempt_(attemptId,actor),s=bankFor_(a);must_(['COMPLETED','EXPIRED'].includes(a.v[5]),'Only terminal attempts can sync results');return syncLedgerLocked_(a,s,false);});}
function retryFailedSync(attemptId){const actor=owner_();return lock_(()=>{const a=attempt_(attemptId,actor);return syncLedgerLocked_(a,bankFor_(a),!['COMPLETED','EXPIRED'].includes(a.v[5]));});}
function reconcileLedger(){const actor=owner_();return lock_(()=>rows_(SHEETS.attempts).filter(r=>r.v[1]===actor&&['COMPLETED','EXPIRED'].includes(r.v[5])).map(a=>{try{return {attemptId:a.v[0],ok:true,summary:syncLedgerLocked_(a,bankFor_(a),false)};}catch(e){return {attemptId:a.v[0],ok:false,error:String(e)};}}));}
function maybeSyncLedger_(a,s,terminal){
 if(TEST_DB_OVERRIDE_&&!TEST_LEDGER_OVERRIDE_)return;
 if(!TEST_LEDGER_OVERRIDE_&&PropertiesService.getScriptProperties().getProperty('LEDGER_AUTO_SYNC')!=='TRUE')return;
 try{const summary=syncLedgerLocked_(a,s,!terminal);append_(SHEETS.audit,[id_(),a.v[0],'LEDGER_SYNC_OK',utc_(),a.v[1],JSON.stringify({revision:a.v[11],summary})]);}catch(e){try{append_(SHEETS.audit,[id_(),a.v[0],'LEDGER_SYNC_FAILED',utc_(),a.v[1],JSON.stringify({revision:a.v[11],error:String(e).slice(0,500)})]);}catch(ignore){}console.warn('Ledger sync failed; use retryFailedSync or reconcileLedger');}
}
