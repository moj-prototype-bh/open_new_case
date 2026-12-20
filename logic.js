(function(root){
 'use strict';
 const C=typeof module!=='undefined'&&module.exports?require('./data.js'):root.LawsuitData;
 const uid=prefix=>prefix+'-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
 // Display numbers are illustrative; legacy IndexedDB keys remain unchanged.
 function caseNumber(d){
  const registered=d.status==='registered';
  if(!registered&&/^\d{10}$/.test(d.caseNumber||''))return d.caseNumber;
  if(registered){
   for(const number of [d.registration?.number,d.caseNumber])if(/^\d{2}\/\d{4}\/\d{5}\/\d$/.test(number||''))return number;
  }
  let hash=2166136261;for(const c of String(d.id))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
  if(!registered)return '3'+String(hash%1000000000).padStart(9,'0');
  const digits=String(hash%1000000).padStart(6,'0');
  return ({initial:'01',appeal:'02',cassation:'03'}[d.route]||'01')+'/'+(d.year||String(d.updatedAt||'2026').slice(0,4))+'/'+digits.slice(0,5)+'/'+digits.slice(5);
 }
 function filingNotifications(demo={},filters={}){
  const q=normalizeDigits(filters.query||'').toLowerCase();
  return C.cases.flatMap(record=>record.judgments.map(judgment=>({record,judgment,availability:appealAvailability({route:record.route,reference:{status:'verified',data:record,judgment:judgment.id},demo})})))
   .filter(({record,availability:a})=>(!filters.route||filters.route==='all'||record.route===filters.route)&&
    (!q||normalizeDigits(record.number).includes(q))&&
    (!filters.remaining||filters.remaining==='all'||(filters.remaining==='available'?a.allowed:filters.remaining==='expired'?a.status==='late':filters.remaining==='unavailable'?!a.allowed:a.allowed&&!a.late&&a.remainingDays<=Number(filters.remaining))))
   .sort((a,b)=>Number(b.availability.allowed&&!b.availability.late)-Number(a.availability.allowed&&!a.availability.late)||(a.availability.remainingDays??Infinity)-(b.availability.remainingDays??Infinity)||a.record.number.localeCompare(b.record.number));
 }
 // V2.4: name masking — first and second names visible, the rest replaced by symbols.
 function maskName(name){
  const parts=String(name||'').trim().split(/\s+/).filter(Boolean);
  if(parts.length<=2)return parts.join(' ');
  return parts.slice(0,2).join(' ')+' '+parts.slice(2).map(()=>'****').join(' ');
 }
 const lookupTypes={personal:'الإحصاء',company:'السجلات التجارية'};
 function lookupPartyIdentity(type,identity,mode='valid'){
  const source=lookupTypes[type]||'';
  const id=normalizeDigits(identity).toUpperCase();
  if(!source)return {status:'manual',source:'',identity:id,message:'هذا النوع من الهوية يُدخل يدويًا. أكمل بيانات الطرف.'};
  if(mode==='error')return {status:'error',source,identity:id,message:'تعذر الاتصال بـ'+source+' في المحاكاة. يمكنك إدخال بيانات الطرف يدويًا أو إعادة المحاولة.'};
  const data=mode==='missing'?null:C.identityRecords[type].find(p=>p.identity===id);
  return data?{status:'verified',source,identity:data.identity,data:structuredClone(data),ref:partyRef(type,data.identity),message:'تم ربط الطرف بسجله لدى '+source+' وتعبئة بياناته.'}
   :{status:'manual',source,identity:id,message:'لا يوجد سجل مرتبط لدى '+source+' لهذا الرقم. أدخل بيانات الطرف يدويًا.'};
 }
 // Bahraini Personal-ID records hide gender and nationality (they come from the source entity).
 function isBahrainiLinked(p){return p.identityType==='personal'&&p.lookup?.status==='verified'&&p.nationality==='بحريني';}
 function displayName(p){return !p.isApplicant&&p.identityType==='personal'&&p.lookup?.status==='verified'?maskName(p.name):p.name;}
 // V2.4: POA checks — lawyer active, POA not cancelled, cassation needs a lawyer admitted before the Court of Cassation.
 function lookupAgency(number,route='initial'){
  const record=C.localAgencies.find(a=>a.number===normalizeDigits(number).toUpperCase());
  if(!record)return {status:'missing',message:'لم يُعثر على وكالة محلية بهذا الرقم في سجل التوثيق. للوكالات الخارجية والمعونة القضائية والانتداب اختر «وكالات أخرى».'};
  if(record.status!=='سارية')return {status:'invalid',message:'الوكالة رقم '+record.number+' '+record.status+'؛ لا يمكن القيد بها.'};
  if(record.lawyer.status!=='نشط')return {status:'invalid',message:'المحامي المسجل على الوكالة غير نشط ('+record.lawyer.status+').'};
  if(route==='cassation'&&!record.lawyer.cassation)return {status:'invalid',message:'الطعن بالتمييز يتطلب محاميًا مجازًا أمام محكمة التمييز.'};
  const principals=record.principals.map(p=>{const r=C.identityRecords[p.identityType]?.find(x=>x.identity===p.identity)||{};return {...p,name:r.name||p.identity,gender:r.gender||'',nationality:r.nationality||''};});
  return {status:'verified',number:record.number,lawyer:record.lawyer.name,principals,message:'الوكالة سارية والمحامي نشط'+(route==='cassation'?' ومجاز أمام التمييز':'')+'. اختر الموكلين الذين تقيد الدعوى عنهم.'};
 }
 const address=()=>({location:'local',flat:'',building:'',alpha:'',road:'',block:'',country:'',city:'',detail:''});
 function party(){return {id:'',lookup:{status:'idle'},identityType:'personal',identity:'',name:'',gender:'',nationality:'',mobile:'',email:'',role:'',source:'manual',originalRole:'',agencyNumber:'',principalId:''};}
 // V2.4.9: the party roles of a route, plus a new agent (with a POA) who was not a party in the earlier case.
 const isNewAgent=p=>p?.role===C.newAgentRole;
 function partyRoles(d){return [...C.routes[d.route].roles,C.newAgentRole];}
 function agentPrincipals(d,self){return d.parties.filter(x=>x.id&&x.id!==self&&!isNewAgent(x)&&C.routes[d.route].roles.includes(x.role));}
 const partyRef=(type,identity)=>'LINK-'+type.toUpperCase().slice(0,3)+'-'+identity;
 function linkedParty(identityType,identity,extra={}){
  const r=C.identityRecords[identityType]?.find(x=>x.identity===identity);
  return {...party(),id:uid('PARTY'),identityType,identity,name:r?.name||'',gender:r?.gender||'',nationality:r?.nationality||'',
   lookup:r?{status:'verified',source:lookupTypes[identityType],identity,ref:partyRef(identityType,identity)}:{status:'manual',identity},...extra};
 }
 function referenceParties(record,route){
  return (record?.parties||[]).map(p=>linkedParty(p.identityType,p.identity,{mobile:p.mobile||'+973 3000000'+(p.identity.slice(-1)),role:'',source:'case',originalRole:p.originalRole}));
 }
 function syncCaseParties(d,record){
  const manual=d.parties.filter(p=>p.source!=='case'&&!p.isApplicant);
  d.parties=[...referenceParties(record,d.route),...manual];
  ensureApplicantParty(d);
 }
 // V2.4: the applicant is a party only when filing for himself; he is always on the claimant side.
 // A legal representative (law firm / government) and an agent are not parties; an agent's principals are.
 function ensureApplicantParty(d){
  const a=d.applicant,claimant=C.routes[d.route].roles[0];
  if(a.role!=='self'){
   d.parties=d.parties.filter(x=>!x.isApplicant||x.source==='case').map(x=>{if(x.isApplicant){const y={...x};delete y.isApplicant;y.role='';return y;}return x;});
   return d;
  }
  let p=d.parties.find(x=>x.isApplicant)||d.parties.find(x=>x.identityType==='personal'&&x.identity===a.personalId);
  if(!p){p={...party(),id:uid('PARTY'),identity:a.personalId};d.parties.unshift(p);}
  const rec=C.identityRecords.personal.find(r=>r.identity===a.personalId);
  Object.assign(p,{isApplicant:true,identityType:'personal',identity:a.personalId,name:rec?.name||a.name,gender:rec?.gender||'',nationality:rec?.nationality||'',mobile:a.mobile,email:a.email,role:claimant,source:p.source==='case'?'case':'applicant',lookup:{status:'verified',source:'eKey2',identity:a.personalId,ref:partyRef('personal',a.personalId)}});
  d.parties=[p,...d.parties.filter(x=>x!==p)];
  return d;
 }
 // V2.4: an agent picks the principals from the POA; they become claimant-side parties.
 function setPrincipals(d,identities){
  const check=d.applicant.agencyCheck,claimant=C.routes[d.route].roles[0];
  const chosen=(check?.principals||[]).filter(p=>identities.includes(p.identity)),key=p=>p.identityType+'|'+p.identity,keys=new Set(chosen.map(key));
  d.parties=d.parties.filter(p=>p.source!=='principal'&&!(p.source!=='case'&&!p.isApplicant&&keys.has(key(p))));
  for(const p of d.parties)if(p.principal&&!keys.has(key(p))){p.principal=false;p.role='';}
  for(const p of chosen){
   const caseParty=d.parties.find(x=>key(x)===key(p));
   if(caseParty){caseParty.role=claimant;caseParty.principal=true;continue;}
   d.parties.push(linkedParty(p.identityType,p.identity,{role:claimant,source:'principal',principal:true,mobile:d.applicant.mobile,email:d.applicant.email}));
  }
  d.applicant.principals=identities.slice();
  return d;
 }
 function createDraftBase(route='initial'){
  const id=uid('DRAFT');
  return {id,caseNumber:caseNumber({id,route,year:new Date().getFullYear()}),revision:0,route,step:0,maxStep:0,status:'draft',updatedAt:null,createdAt:new Date().toISOString(),
   flow:3,direct:'',exemption:false,
   applicant:{name:'مستخدم تجريبي',personalId:'DEMO-USER-01',role:'self',agency:'',agencyKind:'local',agencyCheck:{status:'idle'},principals:[],otherAgency:{type:'external',issuer:'',date:''},foreignAgency:{country:'',issuer:'',date:'',authenticated:false},government:'',mobile:'',email:'',confirmEmail:'',address:address()},
   caseType:'',reference:{number:'',status:'idle',judgment:'',data:null},
   topic:{main:'',relatedCase:'',saved:false,courts:[],courtId:'',courtStatus:'idle'},
   subtopics:[],subEditor:subEditor(),parties:[],partyEditor:party(),
   files:[],session:'',ack:false,fee:{status:'idle',items:[]},payMethod:'card',payment:{status:'none',id:''},registration:null,preparation:null,deferral:null,amendments:[],
   demo:{mapping:'configured',asOfDate:C.demoRules.asOfDate,court:'single',fee:'payable',reference:'valid',payment:'success',identity:'valid',cardLimit:'standard'}};
 }
 function subEditor(){return {id:'',name:'',amount:'',inputs:{val1:'',val2:'',rent:'',amount:''},reason:'',against:'all'};}
 function createDraft(route='initial'){return ensureApplicantParty(createDraftBase(route));}
 // Drafts from earlier versions are upgraded in place.
 function migrateDraft(d){
  if(d.flow!==2&&d.flow!==3){
   const map=[0,1,0,2,3];d.step=map[d.step]??0;d.maxStep=map[d.maxStep]??0;
   d.parties=(d.parties||[]).map(p=>({...party(),...p,source:p.source||'manual',lookup:isListed(p.identityType)?{status:'idle'}:{status:'manual',source:lookupTypes[p.identityType]||'',identity:p.identity}}));
   d.flow=2;
  }
  if(d.flow===2){
   d.applicant={agencyKind:'local',agencyCheck:{status:'idle'},principals:[],otherAgency:{type:'external',issuer:'',date:''},foreignAgency:{country:'',issuer:'',date:'',authenticated:false},...d.applicant};
   d.subtopics=(d.subtopics||[]).map(x=>({inputs:{},reason:'',against:'all',...x}));
   d.subEditor=subEditor();d.partyEditor=party();d.direct=d.direct||'';d.feeRequest=d.feeRequest||(d.exemption?'exemption':'');d.createdAt=d.createdAt||d.updatedAt||new Date().toISOString();
   d.payMethod=['card','sadad','benefit'].includes(d.payMethod)?d.payMethod:'card';d.preparation=d.preparation||null;d.deferral=d.deferral||null;d.amendments=d.amendments||[];
   d.flow=3;
  }
  if(d.status==='draft')ensureApplicantParty(d);
  return d;
 }
 function resolveCourts(courts){return {status:courts.length===1?'ready':courts.length>1?'choose':'empty',courtId:courts.length===1?courts[0].id:''};}
 function directFiling(d){return C.directFilings.find(x=>x.id===d.direct)||null;}
 // V2.4: the competent court follows the direct-filing type, or the court that issued the judgment.
 function courtsFor(d){
  if(d.demo.court==='error') throw new Error('تعذر الاتصال بخدمة تحديد المحكمة. أعد المحاولة.');
  if(d.demo.court==='empty') return [];
  const direct=directFiling(d);
  if(direct)return [{id:'direct-court',name:direct.court,remote:true}];
  if(d.route==='appeal'&&d.reference?.data){const name=C.appealCourtMap[d.reference.data.court]||'محكمة الاستئناف العليا المدنية';return [{id:'appeal-court',name,remote:true,auto:true}];}
  if(d.route==='cassation')return [{id:'cassation-court',name:'محكمة التمييز',remote:true}];
  const names=['الصغرى المدنية','الكبرى المدنية'];
  return (d.demo.court==='multiple'?names:[names[0]]).map((name,i)=>({id:d.route+'-court-'+i,name,remote:true}));
 }
 function normalizeDigits(s){return String(s).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace('٫','.').trim();}
 function toFils(value){
  const s=normalizeDigits(value); if(!/^\d+(\.\d{1,3})?$/.test(s))return null;
  const [whole,frac='']=s.split('.'); const n=Number(whole)*1000+Number(frac.padEnd(3,'0'));
  return Number.isSafeInteger(n)?n:null;
 }
 function money(fils){return new Intl.NumberFormat('en-BH',{minimumFractionDigits:3,maximumFractionDigits:3}).format(fils/1000);}
 const isBcdrCassation=d=>d.route==='cassation'&&(d.reference?.data?.originalType==='غرفة البحرين لتسوية المنازعات'||d.direct==='bcdr-direct');
 // V2.4: request options. Challenges are limited to cancel/amend (appeal) or quash-and-remit/cancel (cassation);
 // execution appeals and direct filings have their own lists.
 function subOptions(d){
  if(d.direct)return (directFiling(d)?.requests||C.challengeRequests[d.route]).map(name=>({name,kind:'F',fils:C.directFee.fils}));
  if(d.route!=='initial'&&d.topic.main==='execution')return C.topics.find(t=>t.id==='execution').sub;
  if(d.route==='cassation'){const byJ=C.cassationRequestsByJurisdiction[d.reference?.data?.jurisdiction];if(byJ)return byJ.map(name=>({name,kind:'P'}));}
  if(d.route!=='initial')return C.challengeRequests[d.route].map(name=>({name,kind:'P'}));
  return C.topics.find(t=>t.id===d.topic.main)?.sub||[];
 }
 function subDef(d,name){return subOptions(d).find(x=>x.name===name)||null;}
 function topicOptions(d){
  if(d.route!=='initial')return C.topics;
  const ids=C.topicsByCaseType[d.caseType]||C.generalTopics;
  return C.topics.filter(t=>ids.includes(t.id));
 }
 const avg=(a,b)=>Math.round(((toFils(a)||0)+(toFils(b)||0))/2);
 function proportional(fils){const P=C.feeRules.proportional;return fils<=0?0:Math.min(P.maxFils,Math.max(P.minFils,Math.round(fils*P.rate)));}
 // Basis (in fils) a request contributes, and the fee of a special/fixed request.
 function subFee(d,sub){
  const def=subDef(d,sub.name)||{kind:'P'},F=C.feeRules.formulas,i=sub.inputs||{};
  if(def.kind==='F')return {kind:'F',fils:def.fils,basis:0,text:'رسم ثابت (طلب مجهول القيمة)'};
  if(def.kind==='S'){
   const f=F[def.formula];
   if(def.formula==='partition'){const b=avg(i.val1,i.val2);return {kind:'S',basis:b,fils:Math.round(proportional(b)/f.divisor),text:f.label};}
   if(def.formula==='ownership'){const b=avg(i.val1,i.val2);return {kind:'S',basis:b,fils:Math.min(f.maxFils,Math.round(b*f.rate)),text:f.label};}
   if(def.formula==='percent1'){const b=toFils(i.amount)||0;return {kind:'S',basis:b,fils:Math.round(b*f.rate),text:f.label};}
   if(def.formula==='rent12'){const b=(toFils(i.rent)||0)*f.months;return {kind:'S',basis:b,fils:proportional(b),text:f.label};}
  }
  return {kind:'P',basis:toFils(sub.amount)||0,fils:null,text:'يدخل في الرسم النسبي على مجموع الطلبات'};
 }
 const claimTotal=subs=>(subs||[]).reduce((s,x)=>s+(toFils(x.amount)||0),0);
 function feeRuleFor(d){
  const route=C.feeRules.byRoute[d.route];
  return route?{...C.feeRules.proportional,label:route.label,factor:route.factor}:{...C.feeRules.proportional};
 }
 // V2.4: proportional requests are summed and charged once; fixed and special requests are charged each on its own.
 function baseFee(d,subs=d.subtopics){
  const rule=feeRuleFor(d),parts=(subs||[]).map(x=>({name:x.name,...subFee(d,x)}));
  const propBasis=parts.filter(p=>p.kind==='P').reduce((t,p)=>t+p.basis,0);
  let propFee=parts.some(p=>p.kind==='P')?proportional(propBasis):0;
  if(rule.factor)propFee=Math.round(propFee*rule.factor);
  if(isBcdrCassation(d))propFee=0;
  let fils=propFee+parts.filter(p=>p.kind!=='P').reduce((t,p)=>t+p.fils,0);
  if(!parts.length&&!isBcdrCassation(d))fils=rule.minFils;
  return {label:rule.label,fils,basis:claimTotal(subs),propBasis,propFee,parts,kind:'base'};
 }
 function feesFor(d){
  if(d.demo.fee==='error')return {status:'error',items:[]};
  if(d.demo.fee==='zero')return {status:'ready',items:[]};
  const R=C.feeRules,opponents=Math.max(1,d.parties.filter(p=>p.role===C.routes[d.route].roles[1]).length);
  const base=baseFee(d),items=[];
  if(base.propFee||(!base.parts.length&&!isBcdrCassation(d)))items.push({label:base.parts.length?base.label+' ('+money(base.propBasis)+' د.ب)':'الحد الأدنى للرسم',fils:base.parts.length?base.propFee:base.fils,kind:'base',basisText:base.parts.length?(R.proportional.rate*100)+'% من مجموع الطلبات النسبية'+(feeRuleFor(d).factor?' × '+feeRuleFor(d).factor:''):''});
  for(const p of base.parts.filter(p=>p.kind!=='P'))items.push({label:'رسم الطلب: '+p.name,fils:p.fils,kind:'base',basisText:p.text+(p.basis?' — الأساس '+money(p.basis)+' د.ب':'')});
  if(isBcdrCassation(d))items.push({label:R.bcdr.feeLabel,fils:R.bcdr.fils,kind:'base'});
  if(d.session==='remote')items.push({label:R.remoteSession.label,fils:R.remoteSession.fils,kind:'fixed'});
  items.push(...R.fixed.map(f=>({label:f.label+(f.perOpponent?' × '+opponents:''),fils:f.perOpponent?f.fils*opponents:f.fils,kind:'fixed'})));
  if(d.route==='cassation'){
   const bail=isBcdrCassation(d)?{label:R.bcdr.bailLabel,fils:Math.round(base.propBasis*R.bcdr.bailRate)}:{label:R.cassationBail.label,fils:R.cassationBail.fils};
   items.push({...bail,kind:'bail',note:R.cassationBail.note});
  }
  return {status:'ready',items};
 }
 const feeTotal=fee=>(fee?.items||[]).reduce((s,i)=>s+i.fils,0);
 function cardLimit(d){return d?.demo?.cardLimit==='low'?10000:C.paymentRules.cardLimitFils;}
 // Bank card pays at once (under the card ceiling); Unified Payment and BenefitPay bills use the preparation number.
 function paymentOptions(d){
  const total=feeTotal(d.fee),limit=cardLimit(d),overLimit=total>limit;
  const methods=[
   {id:'sadad',label:'السداد الموحد',disabled:false,help:'يصدر رقم إعداد يُسدد به عبر نظام السداد الموحد، وتُقيد الدعوى بعد تأكيد السداد.'},
   {id:'benefit',label:'فواتير بنفت (BenefitPay)',disabled:false,help:'يصدر رقم إعداد يظهر كفاتورة في بنفت، وتُقيد الدعوى بعد السداد.'},
   {id:'card',label:'البطاقة البنكية',disabled:overLimit,help:overLimit?'المبلغ يتجاوز الحد الائتماني للدفع بالبطاقة.':'الدفع والقيد فورًا.'}];
  if(C.paymentRules.showDeferral)methods.push({id:'deferral',label:'تقديم طلب تأجيل الرسم برقم الإعداد',disabled:false,help:'يصدر رقم إعداد لاستكمال طلب التأجيل.'});
  return {total,limit,overLimit,methods};
 }
 function effectiveMethod(d){const o=paymentOptions(d);return o.methods.find(m=>m.id===d.payMethod&&!m.disabled)?.id||'sadad';}
 function finalAction(fee,d){
  if(fee.status!=='ready')return 'unavailable';
  if(d?.feeRequest&&feeTotal(fee)>0)return 'fee-request';
  if(feeTotal(fee)<=0)return 'register';
  if(!d)return 'pay';
  return effectiveMethod(d)==='card'?'pay':'prepare';
 }
 function preparationNumber(d){
  let hash=2166136261;for(const c of 'PREP'+String(d.id))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
  return '7'+String(hash%1000000000).padStart(9,'0');
 }
 function issuePreparation(d){
  const method=effectiveMethod(d);
  d.preparation={number:preparationNumber(d),method,issuedAt:new Date().toISOString(),totalFils:feeTotal(d.fee),status:method==='deferral'?'awaiting-deferral':'awaiting-payment'};
  d.status='prepared';return d;
 }
 function findByPreparation(items,number){const n=normalizeDigits(number);return items.find(d=>d.preparation?.number===n);}
 function settlePreparation(d,outcome={}){
  if(d.status!=='prepared')return d;
  if(d.preparation.method==='deferral'){
   d.deferral={reason:outcome.reason||'',note:outcome.note||'',status:'approved',date:new Date().toISOString()};
   d.payment={status:'deferred',id:'DEF-'+d.preparation.number,method:'deferral'};
  }else d.payment={status:'paid',id:(d.preparation.method==='benefit'?'BEN-':'SAD-')+d.preparation.number,method:d.preparation.method};
  d.preparation.status='settled';d.status='draft';return completeRegistration(d);
 }
 // V2: a statement of amended requests recalculates the base fee on the amended amounts.
 function amendmentQuote(d,subs){
  const before=baseFee(d,d.subtopics),after=baseFee(d,subs),diff=Math.max(0,after.fils-before.fils);
  const items=[{label:'فرق '+after.label,fils:diff,kind:'diff'}];
  if(C.feeRules.amendment.filingFils)items.push({label:'رسم تقديم لائحة الطلبات',fils:C.feeRules.amendment.filingFils,kind:'fixed'});
  return {before,after,diff,items,total:items.reduce((s,i)=>s+i.fils,0),refundNote:after.fils<before.fils?'انخفض الرسم المحتسب بعد التعديل؛ لا يرد الفرق آليًا في قاعدة التجربة.':''};
 }
 function applyAmendment(d,subs,paymentId=''){
  const quote=amendmentQuote(d,subs);
  d.amendments=d.amendments||[];
  d.amendments.push({id:uid('AMD'),date:new Date().toISOString(),before:structuredClone(d.subtopics),after:structuredClone(subs),items:quote.items,total:quote.total,paymentId});
  d.subtopics=structuredClone(subs);return quote;
 }
 function invalidate(d,scope='fee'){
  d.ack=false;d.fee={status:'idle',items:[]};
  if(scope==='court'){d.topic.saved=false;d.topic.courts=[];d.topic.courtId='';d.topic.courtStatus='idle';d.session='';}
 }
 function lookupReference(route,number,mode){
  if(mode==='error')return {status:'error',message:'تعذر الاتصال بخدمة التحقق. يمكنك حفظ المسودة وإعادة المحاولة.'};
  if(mode==='missing')return {status:'missing',message:'لم نعثر على سجل تجريبي متاح بهذا الرقم.'};
  if(mode==='ineligible')return {status:'ineligible',message:'هذا الحكم غير متاح للطعن ضمن سيناريو التجربة المحدد.'};
  const aliases={'CASE-2026-1001':'01/2026/01001/1','APP-2026-2001':'02/2026/02001/1'};
  const key=normalizeDigits(number).toUpperCase();
  const record=C.cases.find(c=>c.route===route&&c.number===(aliases[key]||key));
  if(!record)return {status:'invalid',message:'استخدم الرقم التجريبي '+(route==='appeal'?'01/2026/01001/1':'02/2026/02001/1')+' لهذا المسار.'};
  return {status:'verified',message:'',data:structuredClone(record)};
 }
 // Resolve the whole chain; never fall back to the general case-type catalogue.
 function challengeMapping(d){
  if(d.route==='initial')return {status:'ready',types:C.caseTypes,message:''};
  const direct=directFiling(d);
  if(direct)return {status:'ready',types:[direct.label],message:'طعن مباشر دون رقم قضية سابقة.'};
  const r=d.reference?.data;
  if(d.reference?.status!=='verified'||!r)return {status:'unverified',types:[],message:'اختر القضية وتحقق من مرجعها لعرض أنواع الطعن المرتبطة بها.'};
  if(r.route!==d.route||!r.type||!r.originalType||!r.original||!r.topic||!r.jurisdiction)return {status:'incomplete',types:[],message:'بيانات نوع القضية أو الموضوع أو الاختصاص أو ارتباطها بالقضية الأصلية غير مكتملة. يلزم استكمالها لدى إدارة المحاكم؛ يمكنك حفظ المسودة.'};
  const rows=d.demo?.mapping==='missing'?[]:C.challengeMappings.filter(m=>m.initialType===(d.route==='appeal'?r.type:r.originalType));
  const types=[...new Set(d.route==='appeal'?rows.map(m=>m.appealType):rows.filter(m=>m.appealType===r.type).flatMap(m=>m.cassationTypes))].filter(Boolean);
  return types.length?{status:'ready',types,message:'تظهر فقط أنواع الطعن المرتبطة بالقضية المختارة.'}:{status:'missing',types:[],message:'لا يوجد نوع '+(d.route==='appeal'?'استئناف':'تمييز')+' مرتبط بالقضية المختارة في إعدادات النظام. يلزم الرجوع إلى إدارة المحاكم لتحديد الإجراء المعتمد. يمكنك حفظ المسودة، ولا يمكن متابعة الطلب حتى يتوفر الربط.'};
 }
 function caseTypeOptions(d){return challengeMapping(d).types;}
 function clearReference(d){
  d.reference={number:d.reference.number,status:'idle',data:null,judgment:'',message:''};
  d.caseType='';d.topic.main='';d.subtopics=[];d.subEditor=subEditor();d.entry='';d.parties=(d.parties||[]).filter(p=>p.source!=='case'||p.isApplicant);
  invalidate(d,'court');
 }
 function validDemoDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
 }
 function appealAvailability(d,asOf=d.demo?.asOfDate||C.demoRules.asOfDate){
  const base={allowed:false,status:'unverified',reason:'تحقق من مرجع القضية أولًا.',asOf,deadline:null,remainingDays:null};
  if(d.route==='initial'||d.direct)return {...base,allowed:true,status:'not-applicable',reason:''};
  if(d.reference.status!=='verified')return {...base,reason:d.reference.message||base.reason};
  const judgment=d.reference.data?.judgments.find(j=>j.id===d.reference.judgment);
  if(!judgment)return {...base,status:'unselected',reason:'اختر الحكم محل الطعن لعرض المدة وإمكانية التقديم.'};
  const result={...base,judgment,deadline:judgment.deadline};
  if(judgment.eligible!==true)return {...result,status:'unavailable',reason:judgment.reason||'الحكم المحدد غير متاح لهذا الإجراء في التجربة.'};
  const P=C.interimAppealPolicy;
  if(judgment.kind&&P.notAppealable[judgment.kind])return {...result,status:'unavailable',reason:P.notAppealable[judgment.kind]};
  if(d.reference.data?.pending&&!P.appealable[judgment.kind])return {...result,status:'unavailable',reason:'الدعوى لم تحسم بعد، والقرار المحدد ليس من القرارات القابلة للاستئناف المستقل.'};
  if(!validDemoDate(asOf)||!validDemoDate(judgment.deadline))return {...result,status:'unknown',reason:'بيانات المدة غير مكتملة. يتعذر تأكيد إمكانية التقديم؛ يمكنك حفظ المسودة.'};
  const remainingDays=Math.round((Date.parse(judgment.deadline+'T00:00:00Z')-Date.parse(asOf+'T00:00:00Z'))/86400000);
  // V2.4: filing after the deadline is still allowed, with a clear warning; the court decides on acceptance.
  if(remainingDays<0)return {...result,remainingDays,allowed:true,late:true,status:'late',reason:'انتهت مدة الطعن المحددة لهذا الحكم منذ '+(-remainingDays)+' يومًا. يمكنك التقديم، وتقدّر المحكمة قبول الطعن شكلًا.'};
  return {...result,remainingDays,allowed:true,status:remainingDays===0?'today':remainingDays<=3?'closing':'open',reason:remainingDays===0?'ينتهي التقديم اليوم وفق تاريخ المحاكاة.':remainingDays<=3?'اقترب انتهاء المدة المتاحة للتقديم.':'التقديم متاح لهذا الحكم في التجربة.'};
 }
 function minimumSubrequests(d){return d.route!=='initial'||C.requestPolicy.requiredCaseTypes.includes(d.caseType)?1:0;}
 function referenceRequests(data){return (data?.requests||[]).map(s=>({...s,id:uid('SUB')}));}
 // V2.4: a challenge starts with the first allowed request; its amount is the judged amount (editable).
 function defaultChallengeRequests(d){
  const opt=subOptions(d)[0];if(!opt)return [];
  const r=d.reference?.data,j=r?.judgments.find(x=>x.id===d.reference.judgment);
  const sum=(r?.requests||[]).reduce((t,x)=>t+(toFils(x.amount)||0),0);
  const amount=j?.amount||(sum?(sum/1000).toFixed(3):'');
  return [{...subEditor(),id:uid('SUB'),name:opt.name,amount:opt.kind==='P'?amount:'',inputs:{val1:'',val2:'',rent:'',amount:opt.formula==='percent1'?amount:''}}];
 }
 function createLinkedDraft(route,number,judgment,demo={}){
  if(!['appeal','cassation'].includes(route))throw new Error('رابط التقديم لا يحدد مسار طعن صالحًا.');
  const d=createDraft(route);d.demo={...d.demo,...demo};
  const result=lookupReference(route,number,d.demo.reference);
  d.reference={number,...result,judgment};
  const availability=appealAvailability(d);
  if(!availability.allowed)throw new Error(availability.reason);
  d.reference.number=result.data.number;d.topic.main=result.data.topic;
  d.subtopics=defaultChallengeRequests(d);syncCaseParties(d,result.data);d.entry='linked';return d;
 }
 function parseFilingLink(hash){
  if(!hash.startsWith('#file?'))return null;
  const params=new URLSearchParams(hash.slice(6)),route=params.get('route'),number=params.get('case'),judgment=params.get('judgment');
  if(!['appeal','cassation'].includes(route)||!number||!judgment)throw new Error('رابط التقديم غير مكتمل أو غير صالح. اختر القضية والحكم من لوحة الطلبات.');
  return {route,number,judgment};
 }

 function docsFor(d){
  const foreign=d.applicant?.role==='agency'&&d.applicant?.agencyKind==='foreign';
  const poa=C.attachments.find(x=>x.id==='foreign-agency');
  const extra=foreign?[{...poa,required:true}]:[];
  // V2.4: partition / ownership requests need the two property valuations.
  const needsValuation=(d.subtopics||[]).some(s=>['partition','ownership'].includes(subDef(d,s.name)?.formula));
  if(needsValuation)extra.push(...C.attachments.filter(x=>x.id.startsWith('valuation')).map(x=>({...x,required:true})));
  // V2.4.9: a civil-claim request before the Public Prosecution needs the prosecution's approval attached.
  const docIds=[...new Set((d.subtopics||[]).map(s=>subDef(d,s.name)?.requiresDoc).filter(Boolean))];
  extra.push(...C.attachments.filter(x=>docIds.includes(x.id)).map(x=>({...x,required:true})));
  const skip=x=>x.id==='foreign-agency'||x.id.startsWith('valuation')||x.id==='prosecution-approval';
  if(d.route==='initial')return [...extra,...C.attachments.filter(x=>!skip(x))];
  return [...extra,
   {id:'identity',name:'مستند هوية مقدم الطعن — مثال تجريبي',required:true},
   {id:'statement',name:d.route==='appeal'?'لائحة الاستئناف — مثال تجريبي':'لائحة الطعن بالتمييز — مثال تجريبي',required:true},
   {id:'judgment',name:'صورة الحكم المطعون فيه — مثال تجريبي',required:true},
   ...C.attachments.filter(x=>['agency','other','translation'].includes(x.id))
  ];
 }
 const present=v=>String(v??'').trim().length>0;
 const email=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
 function addressErrors(a,prefix){
  const required=a.location==='local'?['building','road','block']:['country','city','detail'];
  const labels={building:'المبنى',road:'الطريق',block:'المجمع',country:'الدولة',city:'المدينة',detail:'العنوان التفصيلي'};
  return required.filter(k=>!present(a[k])).map(k=>({field:prefix+'.'+k,message:'أدخل '+labels[k]+' في العنوان.'}));
 }
 const bhPhone=v=>/^(\+?973)?[3617]\d{7}$/.test(String(v||'').replace(/[\s-]/g,''));
 const isIndividual=p=>C.individualTypes.includes(p.identityType);
 // V2.4.5: identity types chosen from a fixed list (no free text).
 const identityList=type=>C[C.listedIdentityTypes?.[type]]||null;
 const isListed=type=>!!identityList(type);
 function validateParty(p,d){
  const e=[];const add=(f,m)=>e.push({field:'partyEditor.'+f,message:m});
  if(!C.identityTypes.some(t=>t.id===p.identityType))add('identityType','اختر نوع الهوية من القائمة.');
  if(isListed(p.identityType)&&!identityList(p.identityType).some(g=>g.id===p.identity&&g.label===p.name))add('identity','اختر '+(p.identityType==='government'?'الهيئة الحكومية':p.identityType==='owners'?'اتحاد الملاك':'المؤسسة / الجمعية')+' من القائمة؛ لا يُقبل الإدخال من خارجها.');
  if(!present(p.identity))add('identity','أدخل رقم هوية الطرف.');
  if(!present(p.name))add('name','أدخل اسم الطرف.');
  // V2.4: gender and nationality are hidden for Bahraini records linked to the source entity.
  if(isIndividual(p)&&!isBahrainiLinked(p)){
   if(!['ذكر','أنثى'].includes(p.gender))add('gender','اختر الجنس.');
   if(!C.nationalities.includes(p.nationality))add('nationality','اختر الجنسية من القائمة.');
  }
  if(!partyRoles(d).includes(p.role))add('role','اختر صفة الطرف.');
  if(isNewAgent(p)){
   if(!present(p.agencyNumber))add('agencyNumber','أدخل رقم الوكالة للوكيل الجديد.');
   if(!agentPrincipals(d,p.id).some(x=>x.id===p.principalId))add('principalId','اختر الطرف الذي يمثله الوكيل (الموكل).');
  }
  if(!present(p.mobile)&&!present(p.email))add('mobile','أدخل رقم الهاتف أو البريد الإلكتروني للطرف (أحدهما على الأقل).');
  if(present(p.mobile)&&!bhPhone(p.mobile))add('mobile','أدخل رقم هاتف بحريني صحيحًا من 8 أرقام (مثال: 3XXXXXXX).');
  if(present(p.email)&&!email(p.email))add('email','أدخل بريدًا إلكترونيًا صحيحًا للطرف.');
  if(d.applicant.role==='self'&&p.identityType==='personal'&&p.identity===d.applicant.personalId&&!p.isApplicant)add('identity','مقدم الطلب مضاف تلقائيًا بصفة '+C.routes[d.route].roles[0]+'، ولا يمكن إضافته خصمًا.');
  if(d.parties.some(x=>x.id!==p.id&&x.identityType===p.identityType&&x.identity.trim()===p.identity.trim()))add('identity','هذا الطرف مضاف بالفعل في جدول الأطراف.');
  return e;
 }
 function validateStep(d,step){
  const e=[]; const add=(field,message)=>e.push({field,message});
  if(step===0){
   const mapping=challengeMapping(d);
   if(!mapping.types.includes(d.caseType))add('caseType',mapping.status!=='ready'?mapping.message:d.route==='initial'?'اختر نوع الدعوى من القائمة.':'اختر نوع طعن من الأنواع المرتبطة بالقضية المختارة.');
   if(d.route!=='initial'&&!d.direct){
    if(d.reference.status!=='verified')add('reference.number','اختر القضية محل الطعن من القائمة أو أدخل رقمها وتحقق منه.');
    if(!d.reference.judgment)add('reference.judgment','اختر الحكم محل الطعن.');
    else {const availability=appealAvailability(d);if(!availability.allowed)add('reference.judgment',availability.reason);}
   }
   if(d.direct&&directFiling(d)?.enabled===false)add('direct',directFiling(d).note);
   const a=d.applicant;
   if(!a.role)add('applicant.role','اختر صفة مقدم الطلب.');
   if(a.role==='agency'){
    if(a.agencyKind==='foreign'){
     const o=a.otherAgency||{};
     if(!C.otherAgencyTypes.some(t=>t.id===o.type))add('applicant.otherAgency.type','اختر نوع الوكالة الأخرى.');
     if(!present(a.agency))add('applicant.agency','أدخل رقم السند (الوكالة / قرار المعونة / قرار الانتداب).');
     if(!present(o.issuer))add('applicant.otherAgency.issuer','أدخل جهة الإصدار.');
     if(!validDemoDate(o.date))add('applicant.otherAgency.date','أدخل تاريخ الإصدار.');
    }else{
     if(!present(a.agency))add('applicant.agency','أدخل رقم الوكالة المحلية.');
     else if(a.agencyCheck?.status!=='verified'||a.agencyCheck.number!==normalizeDigits(a.agency).toUpperCase())add('applicant.agency','تحقق من الوكالة من سجل التوثيق.');
     else if(!(a.principals||[]).length)add('applicant.principals','اختر موكلًا واحدًا على الأقل تقيد الدعوى عنه.');
    }
   }
   if(a.role==='government'&&!C.governments.includes(a.government))add('applicant.government','اختر الجهة الحكومية.');
   // V2.4.1: phone OR email is enough; the email (and its confirmation) is checked only when entered.
   if(!present(a.mobile)&&!present(a.email))add('applicant.mobile','أدخل رقم الهاتف النقال أو البريد الإلكتروني (أحدهما على الأقل).');
   if(present(a.mobile)&&!bhPhone(a.mobile))add('applicant.mobile','أدخل رقم هاتف بحريني صحيحًا من 8 أرقام (مثال: 3XXXXXXX).');
   if(present(a.email)&&!email(a.email))add('applicant.email','أدخل بريدًا إلكترونيًا صحيحًا.');
   if(present(a.email)&&a.email!==a.confirmEmail)add('applicant.confirmEmail','يجب أن يطابق تأكيد البريد البريد الإلكتروني.');
   if(d.parties.some(p=>!partyRoles(d).includes(p.role)))add('parties','اختر صفة كل طرف في جدول الأطراف.');
   if(d.parties.some(p=>isNewAgent(p)&&!agentPrincipals(d,p.id).some(x=>x.id===p.principalId)))add('parties','الوكيل الجديد يجب أن يرتبط بطرف موكل موجود في الجدول؛ عدّل بيانات الوكيل.');
   if(!d.parties.length)add('parties','أضف أطراف الطلب قبل المواصلة.');
   else for(const role of C.routes[d.route].roles)if(!d.parties.some(p=>p.role===role))add('parties','أضف طرفًا بصفة «'+role+'».');
  }
  if(step===1){
   if(!topicOptions(d).some(t=>t.id===d.topic.main)&&!d.direct)add('topic.main','اختر الموضوع الرئيسي.');
   if(d.route!=='initial'&&!d.direct&&d.topic.main!==d.reference.data?.topic)add('topic.main','يجب أن يطابق الموضوع القضية محل الطعن.');
   if(d.subtopics.length<minimumSubrequests(d))add('subtopics','أضف طلبًا واحدًا على الأقل.');
   d.subtopics.forEach((s,i)=>{const m=subError(d,s);if(m)add('subtopics','الطلب رقم '+(i+1)+' «'+s.name+'»: '+m+' اضغط زر التعديل في السطر '+(i+1)+' لإكماله.');});
   if(!d.topic.saved)add('topic.main','احفظ الموضوع لتحديد المحكمة المختصة.');
   if(!d.topic.courtId||!d.topic.courts.some(c=>c.id===d.topic.courtId))add('topic.courtId','حدد المحكمة المختصة بعد حفظ الموضوع.');
   if(d.subEditor.name)add('subEditor.name','أضف الطلب الجاري إدخاله أو ألغِ إدخاله قبل المواصلة.');
  }
  if(step===2){
   for(const doc of docsFor(d))if(doc.required&&!d.files.some(f=>f.category===doc.id&&f.blob instanceof Blob))add('files.'+doc.id,'أرفق: '+doc.name);
   if(!d.session)add('session','اختر طريقة حضور الجلسة.');
  }
  if(step===3){
   if(d.fee.status!=='ready')add('fees','انتظر تأكيد الرسوم أو أعد المحاولة.');
   if(!d.ack)add('ack','يرجى الموافقة على الإقرار.');
  }
  return e.map(x=>({...x,step}));
 }
 // V2.4: one request's inputs: amount for proportional requests, formula inputs for special ones, a reason always.
 function subError(d,s){
  const def=subDef(d,s.name);
  if(!def)return 'اختر طلبًا من القائمة.';
  if(def.kind==='P'&&(toFils(s.amount)===null||toFils(s.amount)<=0))return 'أدخل المبلغ المطالب به (أكبر من صفر، حتى 3 منازل عشرية).';
  if(def.kind==='S')for(const k of C.feeRules.formulas[def.formula].inputs)if(toFils(s.inputs?.[k])===null||toFils(s.inputs[k])<=0)return 'أدخل '+C.feeRules.inputLabels[k].replace(' (د.ب)','')+'.';
  if(!present(s.reason))return 'اكتب سبب الطلب.';
  const opp=C.routes[d.route].roles[1];
  if(s.against&&s.against!=='all'&&!d.parties.some(p=>p.id===s.against&&p.role===opp))return 'اختر الخصم الموجه إليه الطلب من جدول الأطراف.';
  return '';
 }
 // V2.4: validity — drafts 7 days (15 with a fee-exemption request); prepared (awaiting payment) 10 days.
 const DAY=86400000;
 function validity(d,now=Date.now()){
  const V=C.validity;
  if(d.status==='prepared'&&d.preparation){const days=V.incompleteDays,start=Date.parse(d.preparation.issuedAt);return mk('prepared',start,days,now);}
  if(d.status==='draft'&&!['pending','paid'].includes(d.payment?.status)){const days=d.feeRequest?V.draftDaysWithExemption:V.draftDays,start=Date.parse(d.createdAt||d.updatedAt||new Date(now).toISOString());return mk('draft',start,days,now);}
  return null;
  function mk(kind,start,days,now){const expiresAt=start+days*DAY,remaining=Math.ceil((expiresAt-now)/DAY);return {kind,days,expiresAt:new Date(expiresAt).toISOString(),remainingDays:Math.max(0,remaining),expired:expiresAt<=now};}
 }
 function expireStale(d,now=Date.now()){
  const v=validity(d,now);if(!v?.expired)return false;
  d.status='cancelled';d.cancelledAt=new Date(now).toISOString();d.cancelReason=v.kind==='prepared'?'انقضت مدة '+v.days+' أيام دون سداد رقم الإعداد.':'انقضت مدة '+v.days+' أيام دون استكمال الطلب.';
  return true;
 }
 // V2.4: content of the auto-generated statement of claim (لائحة الدعوى).
 function statementData(d){
  const roles=C.routes[d.route].roles,court=d.topic.courts.find(c=>c.id===d.topic.courtId)?.name||'';
  const side=r=>d.parties.filter(p=>p.role===r).map(p=>({name:displayName(p),identity:p.identity,type:C.identityTypes.find(t=>t.id===p.identityType)?.label||''}));
  const opp=roles[1],j=d.reference?.data?.judgments.find(x=>x.id===d.reference.judgment);
  const title=d.route==='initial'?'لائحة دعوى':d.route==='appeal'?'صحيفة استئناف':'صحيفة طعن بالتمييز';
  const requests=d.subtopics.map((s,i)=>{const f=subFee(d,s);const target=s.against&&s.against!=='all'?d.parties.find(p=>p.id===s.against):null;
   return {n:i+1,name:s.name,amount:f.kind==='P'?money(toFils(s.amount)||0):f.basis?money(f.basis):'',reason:s.reason||'',against:target?displayName(target):'جميع الخصوم ('+opp+')',kind:f.kind};});
  return {title,court,caseType:d.caseType,route:C.routes[d.route].label,topic:C.topics.find(t=>t.id===d.topic.main)?.label||directFiling(d)?.label||'',
   claimantLabel:roles[0],defendantLabel:roles[1],claimants:side(roles[0]),defendants:side(roles[1]),
   representative:d.applicant.role==='agency'?{kind:C.agencyKinds.find(k=>k.id===d.applicant.agencyKind)?.label,number:d.applicant.agency,lawyer:d.applicant.agencyCheck?.lawyer||''}:null,
   reference:d.route!=='initial'&&!d.direct?{number:d.reference.number,judgment:j?.label||'',court:d.reference.data?.court||''}:null,
   requests,total:money(claimTotal(d.subtopics.filter(s=>subFee(d,s).kind==='P'))),date:new Date().toISOString().slice(0,10),applicant:d.applicant.name};
 }
 const LAST_STEP=C.stepLabels.length-1;
 function validateFinal(d){return C.stepLabels.map((_,i)=>validateStep(d,i)).flat();}
 function canStartPayment(d){return !['pending','paid'].includes(d.payment.status)&&!['registered','prepared'].includes(d.status);}
 // V2.4.4: a fee exemption / deferral request saves the filing as a locked draft until decided.
 function submitFeeRequest(d){d.feeRequestStatus='submitted';d.feeRequestDate=new Date().toISOString();return d;}
 function decideFeeRequest(d,approved=true){
  if(d.feeRequestStatus!=='submitted')return d;
  if(!approved){d.feeRequestStatus='rejected';d.feeRequest='';return d;}
  d.feeRequestStatus='approved';d.payment={status:d.feeRequest==='deferral'?'deferred':'exempted',id:(d.feeRequest==='deferral'?'DEF-':'EXM-')+preparationNumber(d),method:d.feeRequest};
  return completeRegistration(d);
 }
 const isLocked=d=>d.status==='draft'&&d.feeRequestStatus==='submitted';
 function completeRegistration(d){
  if(d.registration)return d;
  d.status='registered';d.registration={number:caseNumber(d),date:new Date().toISOString()};return d;
 }
 function escape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 const api={LAST_STEP,isNewAgent,partyRoles,agentPrincipals,identityList,isListed,submitFeeRequest,decideFeeRequest,isLocked,linkedParty,maskName,displayName,isBahrainiLinked,setPrincipals,subOptions,subDef,topicOptions,directFiling,subEditor,subError,validity,expireStale,statementData,defaultChallengeRequests,bhPhone,isIndividual,subFee,ensureApplicantParty,lookupAgency,referenceParties,syncCaseParties,migrateDraft,claimTotal,feeRuleFor,baseFee,feeTotal,cardLimit,paymentOptions,effectiveMethod,preparationNumber,issuePreparation,findByPreparation,settlePreparation,amendmentQuote,applyAmendment,challengeMapping,caseTypeOptions,clearReference,caseNumber,filingNotifications,lookupPartyIdentity,uid,address,party,createDraft,resolveCourts,courtsFor,normalizeDigits,toFils,money,feesFor,finalAction,invalidate,lookupReference,validDemoDate,appealAvailability,minimumSubrequests,referenceRequests,createLinkedDraft,parseFilingLink,docsFor,validateParty,validateStep,validateFinal,canStartPayment,completeRegistration,escape};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LawsuitDomain=api;
})(typeof window==='undefined'?globalThis:window);
