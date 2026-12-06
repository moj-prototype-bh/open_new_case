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
    (!filters.remaining||filters.remaining==='all'||(filters.remaining==='available'?a.allowed:filters.remaining==='expired'?a.status==='expired':filters.remaining==='unavailable'?!a.allowed&&a.status!=='expired':a.allowed&&a.remainingDays<=Number(filters.remaining))))
   .sort((a,b)=>Number(b.availability.allowed)-Number(a.availability.allowed)||(a.availability.remainingDays??Infinity)-(b.availability.remainingDays??Infinity)||a.record.number.localeCompare(b.record.number));
 }
 function lookupPartyIdentity(type,identity,mode='valid'){
  const source=type==='personal'?'الإحصاء':type==='company'?'السجلات التجارية':'';
  if(!source)return {status:'invalid',message:'اختر نوع هوية يدعم الاسترجاع.'};
  if(mode==='error')return {status:'error',source,message:'تعذر الاتصال بـ'+source+' في المحاكاة. يمكنك إدخال بيانات الطرف يدويًا أو إعادة المحاولة.'};
  const data=mode==='missing'?null:C.identityRecords[type].find(p=>p.identity===normalizeDigits(identity).toUpperCase());
  // V2.1: a match pre-fills the party; no match never blocks — the party is entered manually.
  return data?{status:'verified',source,identity:data.identity,data:structuredClone(data),ref:partyRef(type,data.identity),message:'تم ربط الطرف بسجله لدى '+source+' وتعبئة بياناته.'}
   :{status:'manual',source,identity:normalizeDigits(identity).toUpperCase(),message:'لا يوجد سجل مرتبط لدى '+source+' لهذا الرقم. أدخل بيانات الطرف يدويًا.'};
 }
 // V2: local POAs are verified against the (simulated) notarisation registry; foreign POAs are entered manually.
 function lookupAgency(number,principal){
  const record=C.localAgencies.find(a=>a.number===normalizeDigits(number).toUpperCase());
  if(!record)return {status:'missing',message:'لم يعثر على وكالة محلية بهذا الرقم في سجل التوثيق التجريبي. إذا كانت الوكالة صادرة خارج البحرين اختر «وكالة خارجية».'};
  if(record.status!=='سارية')return {status:'invalid',message:'الوكالة غير سارية ('+record.status+') في سجل التجربة.'};
  return {status:'verified',number:record.number,message:'تم التحقق من سريان الوكالة رقم '+record.number+' من سجل التوثيق (محاكاة).'};
 }
 const address=()=>({location:'local',flat:'',building:'',alpha:'',road:'',block:'',country:'',city:'',detail:''});
 function party(){return {id:'',lookup:{status:'idle'},identityType:'personal',identity:'',name:'',gender:'',nationality:'',mobile:'',email:'',role:'',source:'manual',originalRole:''};}
 const partyRef=(type,identity)=>'LINK-'+type.toUpperCase().slice(0,3)+'-'+identity;
 // V2: parties of an appeal/cassation file are copied from the earlier-degree file.
 function referenceParties(record,route){
  const roles=C.routes[route].roles;
  return (record?.parties||[]).map(p=>({...party(),...pick(C.identityRecords[p.identityType]?.find(r=>r.identity===p.identity)),mobile:p.mobile||'+973 3000000'+(p.identity.slice(-1)),id:uid('PARTY'),identityType:p.identityType,identity:p.identity,role:'',source:'case',originalRole:p.originalRole,
   lookup:{status:'verified',source:C.partySources[p.identityType]||'',identity:p.identity,ref:partyRef(p.identityType,p.identity)}}));
 }
 function syncCaseParties(d,record){
  const manual=d.parties.filter(p=>p.source!=='case'&&!p.isApplicant);
  d.parties=[...referenceParties(record,d.route),...manual];
  ensureApplicantParty(d);
 }
 const pick=r=>r?{name:r.name||'',gender:r.gender||'',nationality:r.nationality||''}:{};
 // V2.1: the applicant is always a party; only the role is chosen.
 function ensureApplicantParty(d){
  const a=d.applicant;
  let p=d.parties.find(x=>x.isApplicant)||d.parties.find(x=>x.identityType==='personal'&&x.identity===a.personalId);
  if(!p){p={...party(),id:uid('PARTY'),identity:a.personalId,role:''};d.parties.unshift(p);}
  const rec=C.identityRecords.personal.find(r=>r.identity===a.personalId);
  Object.assign(p,{isApplicant:true,identityType:'personal',identity:a.personalId,name:a.name,gender:p.gender||rec?.gender||'',nationality:p.nationality||rec?.nationality||'',mobile:a.mobile,email:a.email,source:p.source==='case'?'case':'applicant',lookup:{status:'verified',source:'eKey2',identity:a.personalId,ref:partyRef('personal',a.personalId)}});
  d.parties=[p,...d.parties.filter(x=>x!==p)];
  return d;
 }
 function createDraftBase(route='initial'){
  const id=uid('DRAFT');
  return {id,caseNumber:caseNumber({id,route,year:new Date().getFullYear()}),revision:0,route,step:0,maxStep:0,status:'draft',updatedAt:null,
   flow:2,
   applicant:{name:'مستخدم تجريبي',personalId:'DEMO-USER-01',role:'self',agency:'',agencyKind:'local',agencyCheck:{status:'idle'},foreignAgency:{country:'',issuer:'',date:'',authenticated:false},government:'',mobile:'',email:'',confirmEmail:'',address:address()},
   caseType:'',reference:{number:'',status:'idle',judgment:'',data:null},
   topic:{main:'',relatedCase:'',saved:false,courts:[],courtId:'',courtStatus:'idle'},
   subtopics:[],subEditor:{id:'',name:'',amount:''},parties:[],partyEditor:party(),
   files:[],session:'',ack:false,fee:{status:'idle',items:[]},payMethod:'card',payment:{status:'none',id:''},registration:null,preparation:null,deferral:null,amendments:[],
   demo:{mapping:'configured',asOfDate:C.demoRules.asOfDate,court:'single',fee:'payable',reference:'valid',payment:'success',identity:'valid',cardLimit:'standard'}};
 }
 function createDraft(route='initial'){return ensureApplicantParty(createDraftBase(route));}
 // V2: drafts saved by the five-step version are upgraded in place.
 function migrateDraft(d){
  if(d.flow===2){if(d.status==='draft')ensureApplicantParty(d);return d;}
  const map=[0,1,0,2,3];d.step=map[d.step]??0;d.maxStep=map[d.maxStep]??0;
  d.applicant={agencyKind:'local',agencyCheck:{status:d.applicant.agency?'verified':'idle',number:d.applicant.agency},foreignAgency:{country:'',issuer:'',date:'',authenticated:false},...d.applicant};
  d.parties=(d.parties||[]).map(p=>({...party(),...p,source:p.source||'manual',lookup:p.identityType==='government'?{status:'idle'}:{status:'manual',source:C.partySources[p.identityType]||'',identity:p.identity}}));
  d.partyEditor=party();d.payMethod=d.payMethod&&d.payMethod!=='cheque'?d.payMethod:'card';d.preparation=d.preparation||null;d.deferral=d.deferral||null;d.amendments=d.amendments||[];
  d.flow=2;if(d.status==='draft')ensureApplicantParty(d);return d;
 }
 function resolveCourts(courts){return {status:courts.length===1?'ready':courts.length>1?'choose':'empty',courtId:courts.length===1?courts[0].id:''};}
 function courtsFor(d){
  if(d.demo.court==='error') throw new Error('تعذر الاتصال بخدمة تحديد المحكمة. أعد المحاولة.');
  if(d.demo.court==='empty') return [];
  if(d.reference?.data?.courts?.length)return d.reference.data.courts.map((name,i)=>({id:d.route+'-court-x'+i,name,remote:true}));
  const names=d.route==='initial'?['الصغرى المدنية','الكبرى المدنية']:d.route==='appeal'?['محكمة الاستئناف العليا المدنية','المحكمة الكبرى بصفتها الاستئنافية']:['محكمة التمييز','محكمة التمييز - دائرة تجريبية ثانية'];
  return (d.demo.court==='multiple'?names:[names[0]]).map((name,i)=>({id:d.route+'-court-'+i,name,remote:true}));
 }
 function normalizeDigits(s){return String(s).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace('٫','.').trim();}
 function toFils(value){
  const s=normalizeDigits(value); if(!/^\d+(\.\d{1,3})?$/.test(s))return null;
  const [whole,frac='']=s.split('.'); const n=Number(whole)*1000+Number(frac.padEnd(3,'0'));
  return Number.isSafeInteger(n)?n:null;
 }
 function money(fils){return new Intl.NumberFormat('en-BH',{minimumFractionDigits:3,maximumFractionDigits:3}).format(fils/1000);}
 const claimTotal=subs=>(subs||[]).reduce((s,x)=>s+(toFils(x.amount)||0),0);
 // V2: the base fee follows the case type (partition, arbitration, ...) and the claimed amounts.
 function feeRuleFor(d){
  const R=C.feeRules,special=R.byCaseType[d.caseType];
  if(special)return {...special,special:true};
  const route=R.byRoute[d.route];
  return route?{...R.general,label:route.label,factor:route.factor}:{...R.general};
 }
 // V2.2: each sub-request carries its own fee, from its amount and its request type.
 function subFee(d,sub){
  const R=C.feeRules,amount=toFils(sub.amount)||0,byType=R.bySubrequest[sub.name],rule=feeRuleFor(d);
  let fils,basis;
  if(byType){fils=byType.method==='none'?0:byType.fils;basis=byType.label;}
  else if(rule.method==='fixed'){fils=rule.fils;basis='رسم ثابت لنوع الدعوى';}
  else{fils=Math.min(rule.maxFils,Math.max(rule.minFils,Math.round(amount*rule.rate)));basis=(rule.rate*100).toFixed(1)+'% من المبلغ';}
  if(rule.factor&&!rule.special)fils=Math.round(fils*rule.factor);
  return {fils,basis};
 }
 function baseFee(d,subs=d.subtopics){
  const rule=feeRuleFor(d),basis=claimTotal(subs);
  const parts=(subs||[]).map(x=>({name:x.name,...subFee(d,x)}));
  let fils=parts.reduce((t,x)=>t+x.fils,0);
  if(!parts.length){fils=rule.method==='fixed'?rule.fils:rule.minFils;if(rule.factor&&!rule.special)fils=Math.round(fils*rule.factor);}
  return {label:rule.label,fils,basis,parts,kind:'base',note:rule.note||'',method:rule.method,rate:rule.rate};
 }
 function feesFor(d){
  if(d.demo.fee==='error')return {status:'error',items:[]};
  if(d.demo.fee==='zero')return {status:'ready',items:[]};
  const R=C.feeRules,opponents=Math.max(1,d.parties.filter(p=>p.role===C.routes[d.route].roles[1]).length);
  const base=baseFee(d);
  const baseItems=base.parts.length?base.parts.map(x=>({label:'رسم الطلب: '+x.name,fils:x.fils,kind:'base',basisText:x.basis,note:''})):[{label:base.label,fils:base.fils,kind:'base',basisText:'الحد الأدنى للرسم',note:base.note}];
  const items=[...baseItems,...R.fixed.map(f=>({label:f.label+(f.perOpponent?' × '+opponents:''),fils:f.perOpponent?f.fils*opponents:f.fils,kind:'fixed'}))];
  if(d.route==='cassation')items.push({label:R.cassationBail.label,fils:R.cassationBail.fils,kind:'bail',note:R.cassationBail.note});
  return {status:'ready',items};
 }
 const feeTotal=fee=>(fee?.items||[]).reduce((s,i)=>s+i.fils,0);
 function cardLimit(d){return d?.demo?.cardLimit==='low'?10000:C.paymentRules.cardLimitFils;}
 // V2.2: bank card pays at once (under the card ceiling); Unified Payment (السداد الموحد), BenefitPay bills and deferral go through a preparation number.
 function paymentOptions(d){
  const total=feeTotal(d.fee),limit=cardLimit(d),overLimit=total>limit;
  return {total,limit,overLimit,methods:[
   {id:'sadad',label:'السداد الموحد',disabled:false,help:'يصدر رقم إعداد يُسدد به عبر نظام السداد الموحد، وتقيد الدعوى بعد تأكيد السداد.'},
   {id:'benefit',label:'فواتير بنفت (BenefitPay)',disabled:false,help:'يصدر رقم إعداد يظهر كفاتورة في بنفت، وتقيد الدعوى بعد السداد.'},
   {id:'card',label:'البطاقة البنكية',disabled:overLimit,help:overLimit?'المبلغ يتجاوز الحد الائتماني للدفع بالبطاقة.':'الدفع والقيد فورًا.'},
   {id:'deferral',label:'تقديم طلب تأجيل الرسم برقم الإعداد',disabled:false,help:'يصدر رقم إعداد لاستكمال طلب التأجيل، ويقيد بعد البت فيه.'}]};
 }
 function effectiveMethod(d){const o=paymentOptions(d);return o.methods.find(m=>m.id===d.payMethod&&!m.disabled)?.id||'sadad';}
 function finalAction(fee,d){
  if(fee.status!=='ready')return 'unavailable';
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
  d.caseType='';d.topic.main='';d.subtopics=[];d.subEditor={id:'',name:'',amount:''};d.entry='';d.parties=(d.parties||[]).filter(p=>p.source!=='case'||p.isApplicant);
  invalidate(d,'court');
 }
 function validDemoDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
 }
 function appealAvailability(d,asOf=d.demo?.asOfDate||C.demoRules.asOfDate){
  const base={allowed:false,status:'unverified',reason:'تحقق من مرجع القضية أولًا.',asOf,deadline:null,remainingDays:null};
  if(d.route==='initial')return {...base,allowed:true,status:'not-applicable',reason:''};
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
  if(remainingDays<0)return {...result,remainingDays,status:'expired',reason:'انتهت مدة التقديم في السيناريو التجريبي لهذا الحكم.'};
  return {...result,remainingDays,allowed:true,status:remainingDays===0?'today':remainingDays<=3?'closing':'open',reason:remainingDays===0?'ينتهي التقديم اليوم وفق تاريخ المحاكاة.':remainingDays<=3?'اقترب انتهاء المدة المتاحة للتقديم.':'التقديم متاح لهذا الحكم في التجربة.'};
 }
 function minimumSubrequests(d){return d.route==='initial'&&C.requestPolicy.requiredCaseTypes.includes(d.caseType)?1:0;}
 function referenceRequests(data){return (data?.requests||[]).map(s=>({...s,id:uid('SUB')}));}
 function createLinkedDraft(route,number,judgment,demo={}){
  if(!['appeal','cassation'].includes(route))throw new Error('رابط التقديم لا يحدد مسار طعن صالحًا.');
  const d=createDraft(route);d.demo={...d.demo,...demo};
  const result=lookupReference(route,number,d.demo.reference);
  d.reference={number,...result,judgment};
  const availability=appealAvailability(d);
  if(!availability.allowed)throw new Error(availability.reason);
  d.reference.number=result.data.number;d.topic.main=result.data.topic;
  d.subtopics=referenceRequests(result.data);syncCaseParties(d,result.data);d.entry='linked';return d;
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
  if(d.route==='initial')return [...extra,...C.attachments.filter(x=>x.id!=='foreign-agency')];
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
 function validateParty(p,d){
  const e=[];const add=(f,m)=>e.push({field:'partyEditor.'+f,message:m});
  if(!C.identityTypes.some(t=>t.id===p.identityType))add('identityType','اختر نوع الهوية من القائمة.');
  if(p.identityType==='government'&&!C.governmentEntities.some(g=>g.id===p.identity&&g.label===p.name))add('identity','اختر الهيئة الحكومية من القائمة.');
  if(!present(p.identity))add('identity','أدخل رقم هوية الطرف.');
  if(!present(p.name))add('name','أدخل اسم الطرف.');
  if(p.identityType==='personal'){
   if(!['ذكر','أنثى'].includes(p.gender))add('gender','اختر الجنس.');
   if(!C.nationalities.includes(p.nationality))add('nationality','اختر الجنسية من القائمة.');
  }
  if(!C.routes[d.route].roles.includes(p.role))add('role','اختر صفة الطرف.');
  if(!present(p.mobile)&&!present(p.email))add('mobile','أدخل رقم الهاتف أو البريد الإلكتروني للطرف (أحدهما على الأقل).');
  if(present(p.email)&&!email(p.email))add('email','أدخل بريدًا إلكترونيًا صحيحًا للطرف.');
  if(d.parties.some(x=>x.id!==p.id&&x.identityType===p.identityType&&x.identity.trim()===p.identity.trim()&&x.role===p.role))add('identity','هذا الطرف مضاف بالفعل بالهوية والصفة نفسيهما.');
  return e;
 }
 function validateStep(d,step){
  const e=[]; const add=(field,message)=>e.push({field,message});
  if(step===0){
   const mapping=challengeMapping(d);
   if(!mapping.types.includes(d.caseType))add('caseType',mapping.status!=='ready'?mapping.message:d.route==='initial'?'اختر نوع دعوى من قائمة التجربة.':'اختر نوع طعن من الأنواع المرتبطة بالقضية المختارة.');
   if(d.route!=='initial'){
    if(d.reference.status!=='verified')add('reference.number','تحقق من مرجع الدعوى أو الاستئناف قبل المواصلة.');
    if(!d.reference.judgment)add('reference.judgment','اختر الحكم محل الطعن.');
    else {const availability=appealAvailability(d);if(!availability.allowed)add('reference.judgment',availability.reason);}
   }
   const a=d.applicant;
   if(!a.role)add('applicant.role','اختر صفة مقدم الطلب.');
   if(a.role==='agency'){
    if(a.agencyKind==='foreign'){
     const f=a.foreignAgency||{};
     if(!present(a.agency))add('applicant.agency','أدخل رقم الوكالة الخارجية.');
     if(!present(f.country))add('applicant.foreignAgency.country','أدخل دولة إصدار الوكالة.');
     if(!present(f.issuer))add('applicant.foreignAgency.issuer','أدخل جهة إصدار الوكالة.');
     if(!validDemoDate(f.date))add('applicant.foreignAgency.date','أدخل تاريخ إصدار الوكالة.');
     if(!f.authenticated)add('applicant.foreignAgency.authenticated','أقر بأن الوكالة الخارجية مصدقة من الجهات المختصة.');
    }else{
     if(!present(a.agency))add('applicant.agency','أدخل رقم الوكالة لاستكمال التجربة.');
     else if(a.agencyCheck?.status!=='verified'||a.agencyCheck.number!==normalizeDigits(a.agency).toUpperCase())add('applicant.agency','تحقق من الوكالة المحلية من سجل التوثيق.');
    }
   }
   if(a.role==='government'&&!C.governments.includes(a.government))add('applicant.government','اختر الجهة الحكومية.');
   if(!present(a.mobile))add('applicant.mobile','أدخل رقم الهاتف النقال.');
   if(!email(a.email))add('applicant.email','أدخل بريدًا إلكترونيًا صحيحًا.');
   if(!present(a.confirmEmail)||a.email!==a.confirmEmail)add('applicant.confirmEmail','يجب أن يطابق تأكيد البريد البريد الإلكتروني.');
   e.push(...addressErrors(a.address,'applicant.address'));
   // V2: parties are part of step 0.
   if(d.parties.some(p=>p.isApplicant&&!C.routes[d.route].roles.includes(p.role)))add('parties','اختر صفة مقدم الطلب في جدول الأطراف.');
   if(d.parties.some(p=>!p.isApplicant&&!C.routes[d.route].roles.includes(p.role)))add('parties','اختر صفة كل طرف مضاف من الملف السابق في جدول الأطراف.');
   if(!d.parties.length)add('parties','أضف أطراف الطلب قبل المواصلة.');
   else for(const role of C.routes[d.route].roles)if(!d.parties.some(p=>p.role===role))add('parties','أضف طرفًا بصفة «'+role+'» لاستكمال السيناريو التجريبي.');
   if(d.partyEditor.identity&&!d.partyEditor.id)add('partyEditor.identity','أضف الطرف الجاري إدخاله أو ألغِ إدخاله قبل المواصلة.');
  }
  if(step===1){
   if(!C.topics.some(t=>t.id===d.topic.main))add('topic.main','اختر الموضوع الرئيسي.');
   if(d.route!=='initial'&&d.topic.main!==d.reference.data?.topic)add('topic.main','يجب أن يطابق الموضوع مرجع الطعن في هذا النموذج.');
   if(d.subtopics.length<minimumSubrequests(d))add('subtopics','أضف طلبًا فرعيًا واحدًا على الأقل لهذا النوع من الدعاوى وفق سياسة التجربة.');
   const allowed=C.topics.find(t=>t.id===d.topic.main)?.sub||[];
   if(d.subtopics.some(s=>!allowed.includes(s.name)))add('subtopics','راجع الطلبات الفرعية بعد تغيير الموضوع الرئيسي.');
   if(!d.topic.saved)add('topic.main','احفظ الموضوع الرئيسي لتحديد المحكمة.');
   if(!d.topic.courtId||!d.topic.courts.some(c=>c.id===d.topic.courtId))add('topic.courtId','حدد المحكمة المختصة بعد حفظ الموضوع.');
   if(d.subEditor.name||d.subEditor.amount)add('subEditor.name','أضف الطلب الفرعي الجاري إدخاله أو ألغِ إدخاله قبل المواصلة.');
   if(d.subtopics.some(x=>toFils(x.amount)===null))add('subtopics','راجع مبالغ الطلبات الفرعية.');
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
 const LAST_STEP=C.stepLabels.length-1;
 function validateFinal(d){return C.stepLabels.map((_,i)=>validateStep(d,i)).flat();}
 function canStartPayment(d){return !['pending','paid'].includes(d.payment.status)&&!['registered','prepared'].includes(d.status);}
 function completeRegistration(d){
  if(d.registration)return d;
  d.status='registered';d.registration={number:caseNumber(d),date:new Date().toISOString()};return d;
 }
 function escape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 const api={LAST_STEP,subFee,ensureApplicantParty,lookupAgency,referenceParties,syncCaseParties,migrateDraft,claimTotal,feeRuleFor,baseFee,feeTotal,cardLimit,paymentOptions,effectiveMethod,preparationNumber,issuePreparation,findByPreparation,settlePreparation,amendmentQuote,applyAmendment,challengeMapping,caseTypeOptions,clearReference,caseNumber,filingNotifications,lookupPartyIdentity,uid,address,party,createDraft,resolveCourts,courtsFor,normalizeDigits,toFils,money,feesFor,finalAction,invalidate,lookupReference,validDemoDate,appealAvailability,minimumSubrequests,referenceRequests,createLinkedDraft,parseFilingLink,docsFor,validateParty,validateStep,validateFinal,canStartPayment,completeRegistration,escape};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LawsuitDomain=api;
})(typeof window==='undefined'?globalThis:window);
