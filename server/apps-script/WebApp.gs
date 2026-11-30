/** Personal Plus fallback: Google-authenticated, owner-only HTML service.
 * Never deploy to anyone/anonymous. No external MCP or API required.
 * Owner can inspect workbook/source: this is practice isolation, not proctoring.
 */
function webAuthorise_(){
 const actor=owner_();
 must_(PropertiesService.getScriptProperties().getProperty('WEB_APP_ENABLED')==='TRUE','Web app disabled');
 must_(PropertiesService.getScriptProperties().getProperty('API_ENABLED')!=='TRUE','Disable external API first');
 return actor;
}
function webPage_(){
 try{webAuthorise_();return HtmlService.createHtmlOutputFromFile('ExamApp').setTitle('Atlassian Certification Academy').addMetaTag('viewport','width=device-width, initial-scale=1');}
 catch(e){return HtmlService.createHtmlOutput('Access unavailable. Sign in as the configured owner and verify deployment settings.');}
}
function webStatus_(actor,id){
 return lock_(()=>{
 const a=attempt_(id,actor),s=bankFor_(a);return webProject_(a,s);
 });
}
function webProject_(a,s){
 const id=a.v[0],now=now_();expire_(a,s,now);
 const terminal=['COMPLETED','EXPIRED'].includes(a.v[5]);
 const syncEvents=terminal?rows_(SHEETS.audit).filter(r=>r.v[1]===id&&['LEDGER_SYNC_OK','LEDGER_SYNC_FAILED'].includes(r.v[2])&&Number(json_(r.v[5]).revision)===Number(a.v[11])):[];
 const lastSync=syncEvents.length?syncEvents[syncEvents.length-1].v[2]:null;
 const q=s.q[Number(a.v[10])],map=effective_(id);
 return {...status_(a,now),bankId:String(s.b.v[0]),title:String(s.p.v[2]),examCode:String(s.p.v[1]),total:s.q.length,format:String(s.p.v[7]),
 question:a.v[5]==='ACTIVE'&&q?{id:String(q[1]),number:Number(q[2]),stem:String(q[5]),options:json_(q[6])}:null,
 disposed:s.q.slice(0,Number(a.v[10])).map(x=>({id:String(x[1]),number:Number(x[2]),answer:map.has(x[1])?json_(map.get(x[1])[3]):[],confidence:map.has(x[1])?String(map.get(x[1])[4]):'Skipped'})),terminal,ledgerStatus:terminal?(lastSync==='LEDGER_SYNC_OK'?'VERIFIED':lastSync==='LEDGER_SYNC_FAILED'?'FAILED':'UNKNOWN'):null};
}
function webReviewItem_(actor,id,item){
 return lock_(()=>{
 const a=attempt_(id,actor),s=bankFor_(a),now=now_();expire_(a,s,now);must_(a.v[5]==='ACTIVE','Attempt not active');
 const q=s.q.slice(0,Number(a.v[10])).find(x=>x[1]===item);must_(q,'Item not previously visited');
 const e=effective_(id).get(item);must_(e,'No prior response');
 return {id:String(q[1]),number:Number(q[2]),stem:String(q[5]),options:json_(q[6]),answer:json_(e[3]),confidence:String(e[4])};
 });
}
function webBankList_(actor){
 return lock_(()=>{
 const used=new Set(rows_(SHEETS.attempts).map(r=>String(r.v[2])));
 return rows_(SHEETS.banks).filter(r=>r.v[3]==='LOCKED'&&!used.has(String(r.v[0]))).map(r=>{
 const s=snapshot_(r.v[0]);return s.digest===r.v[4]&&validate_(s).ok?{bankId:String(r.v[0]),examCode:String(s.p.v[1]),title:String(s.p.v[2]),version:String(r.v[2]),count:Number(s.p.v[4]),minutes:Number(s.p.v[5])}:null;
 }).filter(Boolean);
 });
}
function webDispatch_(actor,request){
 apiArgs_(request,['action','args']);const a=request.args;
 switch(request.action){
 case 'banks':apiArgs_(a,[]);return webBankList_(actor);
 case 'dashboard':apiArgs_(a,[]);return {attempts:listAttemptsFor_(actor),banks:webBankList_(actor)};
 case 'attempts':apiArgs_(a,[]);return listAttemptsFor_(actor);
 case 'start':apiArgs_(a,['bankId','mode']);apiRequire_(apiId_(a.bankId)&&['STRICT','FLEXIBLE'].includes(a.mode));
 // Reuse guard also enforced in startExamFor_ under engine lock.
 return startExamFor_(actor,a.bankId,a.mode,true,webProject_);
 case 'status':apiArgs_(a,['attemptId']);apiRequire_(apiId_(a.attemptId));return webStatus_(actor,a.attemptId);
 case 'review':apiArgs_(a,['attemptId','itemId']);apiRequire_(apiId_(a.attemptId)&&apiId_(a.itemId));return webReviewItem_(actor,a.attemptId,a.itemId);
 case 'answer':case 'amend':
 apiArgs_(a,['attemptId','itemId','answer','confidence','revision','eventId']);
 apiRequire_(apiId_(a.attemptId)&&apiId_(a.itemId)&&apiId_(a.eventId)&&apiRev_(a.revision)&&Array.isArray(a.answer)&&a.answer.length<=10&&a.answer.every(x=>Number.isInteger(x)&&x>=0&&x<10)&&['Confident','Somewhat confident','Guessing','Skipped'].includes(a.confidence));
 return (request.action==='answer'?submitAnswerFor_:amendAnswerFor_)(actor,a.attemptId,a.itemId,a.answer,a.confidence,a.revision,a.eventId,webProject_);
 case 'pause':case 'resume':case 'finish':
 apiArgs_(a,request.action==='finish'?['attemptId','revision','confirmed']:['attemptId','revision']);apiRequire_(apiId_(a.attemptId)&&apiRev_(a.revision));
 if(request.action==='finish'){apiRequire_(a.confirmed===true);return finishExamFor_(actor,a.attemptId,a.revision,webProject_);}
 return (request.action==='pause'?pauseExamFor_:resumeExamFor_)(actor,a.attemptId,a.revision,webProject_);
 case 'results':
 apiArgs_(a,['attemptId']);apiRequire_(apiId_(a.attemptId));return lock_(()=>{const at=attempt_(a.attemptId,actor),s=bankFor_(at);expire_(at,s,now_());must_(['COMPLETED','EXPIRED'].includes(at.v[5]),'Results unavailable until finished');const r=resultWithReview_(at,s);return {...r,review:r.review.map((x,i)=>({...x,number:Number(s.q[i][2]),stem:String(s.q[i][5]),options:json_(s.q[i][6])}))};});
 case 'sync':
 apiArgs_(a,['attemptId']);apiRequire_(apiId_(a.attemptId));
 return lock_(()=>{const at=attempt_(a.attemptId,actor),s=bankFor_(at);must_(['COMPLETED','EXPIRED'].includes(at.v[5]),'Only terminal attempts can sync');const summary=syncLedgerLocked_(at,s,false);append_(SHEETS.audit,[id_(),at.v[0],'LEDGER_SYNC_OK',utc_(),actor,JSON.stringify({revision:at.v[11],summary})]);return summary;});
 default:throw Error('ACTION_NOT_ALLOWED');
 }
}
function webRequest(request){
 const start=Date.now(),previous=perfMetrics_;perfMetrics_={};
 try{const actor=webAuthorise_();must_(JSON.stringify(request).length<=16000,'Request too large');const data=JSON.parse(JSON.stringify(webDispatch_(actor,request)));return {ok:true,data,performance:{...perfMetrics_,serverMs:Date.now()-start}};}
 catch(e){return {ok:false,error:['INVALID_ARGUMENTS','ACTION_NOT_ALLOWED'].includes(String(e.message))?String(e.message):'Request rejected or unavailable. Refresh status before retrying.'};}
 finally{perfMetrics_=previous;}
}
