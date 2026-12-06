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
  const source={personal:'الإحصاء',company:'السجلات التجارية',government:'دليل الجهات الحكومية'}[type];
  if(!source)return {status:'invalid',message:'اختر نوع الهوية.'};
  if(mode==='error')return {status:'error',message:'تعذر الربط بالجهة المعنية. أعد المحاولة.'};
  const ref=mode==='missing'?null:C.authorityLinks[type][normalizeDigits(identity).toUpperCase()];
  return typeof ref==='string'?{status:'verified',ref,source,message:'تم ربط الطرف بالجهة المعنية.'}:{status:'missing',message:'لم يُعثر على سجل مطابق. راجع الرقم وأعد المحاولة.'};
 }
 function importAppealParties(d){
  if(d.route!=='appeal')return;
  const number=d.reference.data?.original;
  const rows=C.firstInstanceParties[number]||[];
  d.parties=rows.map(([ref,identityType,side])=>({id:'source-'+ref,ref,identityType,role:C.routes.appeal.roles[side],origin:number}));
  d.partyEditor=party();
 }
 function migrateDraft(d){
  if(d.workflowVersion===2)return d;
  const map=[0,1,0,2,3];
  d.step=map[d.step]??0;d.maxStep=Math.max(d.step,[0,1,1,2,3][d.maxStep]??0);
  d.parties=(d.parties||[]).flatMap(p=>{
   const link=lookupPartyIdentity(p.identityType,p.identity);
   return link.status==='verified'?[{id:p.id,ref:link.ref,role:p.role,identityType:p.identityType}]:[];
  });
  d.partyEditor=party();
  if(d.route==='appeal'&&d.reference.status==='verified')importAppealParties(d);
  if(d.status==='draft'&&d.payment.status!=='pending'&&d.payment.status!=='paid'){
   if(validateStep(d,0).length)d.step=0;
   invalidate(d);
  }
  d.workflowVersion=2;d.method='card';return d;
 }
 const address=()=>({location:'local',flat:'',building:'',alpha:'',road:'',block:'',country:'',city:'',detail:''});
 function party(){return {id:'',lookup:{status:'idle'},identityType:'personal',identity:'',role:''};}
 function createDraft(route='initial'){
  const id=uid('DRAFT');
  return {id,workflowVersion:2,method:'card',caseNumber:caseNumber({id,route,year:new Date().getFullYear()}),revision:0,route,step:0,maxStep:0,status:'draft',updatedAt:null,
   applicant:{name:'مستخدم تجريبي',personalId:'DEMO-USER-01',role:'self',agency:'',agencyOrigin:'local',agencyCountry:'',government:'',mobile:'',email:'',confirmEmail:'',address:address()},
   caseType:'',reference:{number:'',status:'idle',judgment:'',data:null},
   topic:{main:'',relatedCase:'',saved:false,courts:[],courtId:'',courtStatus:'idle'},
   subtopics:[],subEditor:{id:'',name:'',amount:''},parties:[],partyEditor:party(),
   files:[],session:'',ack:false,fee:{status:'idle',items:[]},payment:{status:'none',id:''},registration:null,
   demo:{mapping:'configured',asOfDate:C.demoRules.asOfDate,court:'single',fee:'payable',reference:'valid',payment:'success',identity:'valid'}};
 }
 function resolveCourts(courts){return {status:courts.length===1?'ready':courts.length>1?'choose':'empty',courtId:courts.length===1?courts[0].id:''};}
 function courtsFor(d){
  if(d.demo.court==='error') throw new Error('تعذر الاتصال بخدمة تحديد المحكمة. أعد المحاولة.');
  if(d.demo.court==='empty') return [];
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
 function feesFor(d){
  if(d.demo.fee==='error')return {status:'error',items:[]};
  if(d.demo.fee==='zero')return {status:'ready',items:[]};
  const special=specialTopic(d);
  const rule=C.tariffs[special||'ordinary'];
  let total=0;
  for(const row of d.subtopics){
   const amount=toFils(row.amount);
   if(amount===null||!Number.isSafeInteger(total+amount))return {status:'error',items:[]};
   total+=amount;
  }
  if(!Number.isSafeInteger(total*rule.bps))return {status:'error',items:[]};
  const items=[{label:rule.label,fils:rule.base+Math.round(total*rule.bps/10000)},
   {label:'رسوم اللائحة',fils:1000},{label:'رسوم الإحضاريات',fils:1000}];
  if(d.route==='cassation')items.push({label:'كفالة الطعن بالتمييز',fils:C.tariffs.cassationBond});
  return {status:'ready',items};
 }
 function specialTopic(d){
  if(d.route!=='initial')return '';
  if(d.caseType==='فرز وتجنيب')return 'partition';
  return d.caseType==='تحكيم'?'arbitration':'';
 }
 function finalAction(fee){
  if(fee.status!=='ready')return 'unavailable';
  return fee.items.reduce((s,i)=>s+i.fils,0)>0?'pay':'register';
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
  if(d.route==='appeal'){d.parties=[];d.partyEditor=party();}
  d.caseType='';d.topic.main='';d.subtopics=[];d.subEditor={id:'',name:'',amount:''};d.entry='';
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
  d.subtopics=referenceRequests(result.data);d.entry='linked';importAppealParties(d);return d;
 }
 function parseFilingLink(hash){
  if(!hash.startsWith('#file?'))return null;
  const params=new URLSearchParams(hash.slice(6)),route=params.get('route'),number=params.get('case'),judgment=params.get('judgment');
  if(!['appeal','cassation'].includes(route)||!number||!judgment)throw new Error('رابط التقديم غير مكتمل أو غير صالح. اختر القضية والحكم من لوحة الطلبات.');
  return {route,number,judgment};
 }

 function docsFor(d){
  const docs=d.route==='initial'?C.attachments:[
   {id:'identity',name:'مستند هوية مقدم الطعن — مثال تجريبي',required:true},
   {id:'statement',name:d.route==='appeal'?'لائحة الاستئناف — مثال تجريبي':'لائحة الطعن بالتمييز — مثال تجريبي',required:true},
   {id:'judgment',name:'صورة الحكم المطعون فيه — مثال تجريبي',required:true},
   ...C.attachments.filter(x=>['agency','other','translation'].includes(x.id))
  ];
  return docs.map(doc=>doc.id==='agency'&&d.applicant.role==='agency'&&d.applicant.agencyOrigin==='foreign'?{...doc,name:'صورة الوكالة الخارجية',required:true}:doc);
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
  if(!C.routes[d.route].roles.includes(p.role))add('role','اختر صفة الطرف.');
  const expected=lookupPartyIdentity(p.identityType,p.identity,d.demo.identity);
  if(expected.status!=='verified'||p.lookup?.ref!==expected.ref)add('identity','اربط هوية الطرف بالجهة المعنية أولاً.');
  if(d.parties.some(x=>x.id!==p.id&&x.ref===expected.ref&&x.role===p.role))add('identity','هذا الطرف مضاف بالصفة نفسها.');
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
   if(a.role==='agency'&&!present(a.agency))add('applicant.agency','أدخل رقم الوكالة لاستكمال التجربة.');
   if(a.role==='agency'&&a.agencyOrigin==='foreign'&&!present(a.agencyCountry))add('applicant.agencyCountry','أدخل بلد إصدار الوكالة الخارجية.');
   if(a.role==='government'&&!C.governments.includes(a.government))add('applicant.government','اختر الجهة الحكومية.');
   if(!present(a.mobile))add('applicant.mobile','أدخل رقم الهاتف النقال.');
   if(!email(a.email))add('applicant.email','أدخل بريدًا إلكترونيًا صحيحًا.');
   if(!present(a.confirmEmail)||a.email!==a.confirmEmail)add('applicant.confirmEmail','يجب أن يطابق تأكيد البريد البريد الإلكتروني.');
   e.push(...addressErrors(a.address,'applicant.address'));
   if(!d.parties.length)add('parties','أضف أطراف الطلب قبل المواصلة.');
   else for(const role of C.routes[d.route].roles)if(!d.parties.some(p=>p.role===role))add('parties','أضف طرفًا بصفة «'+role+'» لاستكمال السيناريو التجريبي.');
   if(d.partyEditor.identity)add('partyEditor.identity','أضف الطرف الجاري إدخاله أو ألغِ إدخاله قبل المواصلة.');
  }
  if(step===1){
   if(d.route==='initial'&&(specialTopic(d)||['partition','arbitration'].includes(d.topic.main))&&d.topic.main!==specialTopic(d))add('topic.main','استخدم الموضوع المرتبط بنوع الدعوى.');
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
   if(finalAction(d.fee)==='pay'&&!C.paymentMethods.some(m=>m.id===d.method))add('method','اختر طريقة استكمال القيد.');
   if(!d.ack)add('ack','يرجى الموافقة على الإقرار.');
  }
  return e.map(x=>({...x,step}));
 }
 function validateFinal(d){return [0,1,2,3].flatMap(i=>validateStep(d,i));}
 function canStartPayment(d){return !['pending','paid'].includes(d.payment.status)&&d.status==='draft';}
 function completeRegistration(d){
  if(d.registration)return d;
  d.status='registered';d.registration={number:caseNumber(d),date:new Date().toISOString()};return d;
 }
 function escape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 const api={specialTopic,migrateDraft,importAppealParties,challengeMapping,caseTypeOptions,clearReference,caseNumber,filingNotifications,lookupPartyIdentity,uid,address,party,createDraft,resolveCourts,courtsFor,normalizeDigits,toFils,money,feesFor,finalAction,invalidate,lookupReference,validDemoDate,appealAvailability,minimumSubrequests,referenceRequests,createLinkedDraft,parseFilingLink,docsFor,validateParty,validateStep,validateFinal,canStartPayment,completeRegistration,escape};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LawsuitDomain=api;
})(typeof window==='undefined'?globalThis:window);
