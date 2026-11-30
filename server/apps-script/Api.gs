/** Only signed gateway requests may reach these fixed learner operations. */
function apiObject_(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function apiId_(v){return typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);}
function apiRev_(v){return Number.isSafeInteger(v)&&v>=0;}
function apiArgs_(a,fields){if(!apiObject_(a)||Object.keys(a).sort().join(',')!==fields.slice().sort().join(','))throw Error('INVALID_ARGUMENTS');}
function apiRequire_(v){if(!v)throw Error('INVALID_ARGUMENTS');}
function apiDispatch_(actor,request){
 apiRequire_(typeof actor==='string'&&actor.startsWith('learner:'));
 apiArgs_(request,['action','args']);const a=request.args;
 switch(request.action){
 case 'list_banks':apiArgs_(a,[]);return lock_(()=>rows_(SHEETS.banks).filter(r=>r.v[3]==='LOCKED').map(r=>{const s=snapshot_(r.v[0]);return s.digest===r.v[4]&&validate_(s).ok?{bankId:r.v[0],examCode:s.p.v[1],title:s.p.v[2],version:r.v[2],count:Number(s.p.v[4]),minutes:Number(s.p.v[5])}:null;}).filter(Boolean));
 case 'list_attempts':apiArgs_(a,[]);return listAttemptsFor_(actor);
 case 'start_exam':apiArgs_(a,['bankId','mode']);apiRequire_(apiId_(a.bankId)&&['STRICT','FLEXIBLE'].includes(a.mode));return startExamFor_(actor,a.bankId,a.mode);
 case 'get_question':case 'get_status':case 'get_results':
 apiArgs_(a,['attemptId']);apiRequire_(apiId_(a.attemptId));
 if(request.action==='get_question')return getQuestionFor_(actor,a.attemptId);
 if(request.action==='get_status')return getExamStatusFor_(actor,a.attemptId);
 return getExamResultsFor_(actor,a.attemptId);
 case 'pause_exam':case 'resume_exam':case 'finish_exam':
 apiArgs_(a,['attemptId','revision']);apiRequire_(apiId_(a.attemptId)&&apiRev_(a.revision));
 if(request.action==='pause_exam')return pauseExamFor_(actor,a.attemptId,a.revision);
 if(request.action==='resume_exam')return resumeExamFor_(actor,a.attemptId,a.revision);
 // Explicit terminal action only; results returned after finalisation.
 return finishExamFor_(actor,a.attemptId,a.revision);
 case 'submit_answer':case 'amend_answer':
 apiArgs_(a,['attemptId','itemId','answer','confidence','revision','eventId']);
 apiRequire_(apiId_(a.attemptId)&&apiId_(a.itemId)&&apiId_(a.eventId)&&apiRev_(a.revision)&&Array.isArray(a.answer)&&a.answer.length<=10&&a.answer.every(x=>Number.isInteger(x)&&x>=0&&x<10)&&['Confident','Somewhat confident','Guessing','Skipped'].includes(a.confidence));
 return (request.action==='submit_answer'?submitAnswerFor_:amendAnswerFor_)(actor,a.attemptId,a.itemId,a.answer,a.confidence,a.revision,a.eventId);
 default:throw Error('ACTION_NOT_ALLOWED');
 }
}
function apiReply_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){
 try{
 if(PropertiesService.getScriptProperties().getProperty('WEB_APP_ENABLED')==='TRUE')return apiReply_({ok:false,error:'METHOD_NOT_ALLOWED'});
 if(!e||!e.postData||typeof e.postData.contents!=='string'||e.postData.contents.length>24000)return apiReply_({ok:false,error:'INVALID_REQUEST'});
 const envelope=JSON.parse(e.postData.contents),actor=authenticateGateway_(envelope);
 const request=JSON.parse(envelope.payload);
 return apiReply_({ok:true,data:apiDispatch_(actor,request)});
 }catch(err){
 const m=String(err.message||err);
 // Never echo exception text, spreadsheet IDs, key material or stack traces.
 return apiReply_({ok:false,error:['UNAUTHORISED','INVALID_ARGUMENTS','ACTION_NOT_ALLOWED'].includes(m)?m:'REQUEST_REJECTED'});
 }
}
function doGet(){return typeof webPage_==='function'?webPage_():apiReply_({ok:false,error:'METHOD_NOT_ALLOWED'});}
