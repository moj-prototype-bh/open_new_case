'use strict';
// V2.4 requirements («تعديلات رفع الدعاوى» + home screen / validity / design request).
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./data.js');
const D=require('./logic.js');
const DAY=86400000;
function initialDraft(){
 const d=D.createDraft('initial');
 Object.assign(d.applicant,{mobile:'33334444',email:'a@b.co',confirmEmail:'a@b.co'});
 d.caseType='مدنية';
 d.parties.push(D.linkedParty('company','DEMO-CR-001',{role:'المدعى عليه',mobile:'17000001'}));
 return d;
}
test('names linked to a source entity show only the first two names',()=>{
 assert.equal(D.maskName('أحمد خليل إبراهيم الحسن'),'أحمد خليل **** ****');
 assert.equal(D.maskName('شركة'),'شركة');
 const p=D.linkedParty('personal','DEMO-ID-001');assert.equal(D.displayName(p),'أحمد خليل **** ****');
 const d=D.createDraft();assert.equal(D.displayName(d.parties[0]),d.parties[0].name);// the applicant sees his own name
});
test('gender and nationality are hidden for Bahraini linked records and required otherwise',()=>{
 const d=initialDraft();
 const bh={...D.linkedParty('personal','DEMO-ID-001'),gender:'',nationality:'بحريني',role:'المدعى عليه',mobile:'36000000'};
 assert.equal(D.isBahrainiLinked(bh),true);assert.deepEqual(D.validateParty(bh,d),[]);
 const ind={...D.linkedParty('personal','DEMO-ID-003'),gender:'',role:'المدعى عليه',mobile:'36000000'};
 assert.equal(D.isBahrainiLinked(ind),false);assert.ok(D.validateParty(ind,d).some(e=>e.field==='partyEditor.gender'));
 const pass={...D.party(),identityType:'passport',identity:'P123',name:'x',role:'المدعى عليه',email:'x@y.co'};
 assert.ok(D.validateParty(pass,d).some(e=>e.field==='partyEditor.nationality'));
 assert.equal(D.lookupPartyIdentity('passport','P123').status,'manual');
 const org={...D.party(),identityType:'owners',identity:'OWN-1001',name:'اتحاد ملاك برج الياسمين',role:'المدعى عليه',email:'x@y.co'};assert.deepEqual(D.validateParty(org,d),[]);
});
test('phone numbers are Bahraini and the applicant cannot be added as a defendant',()=>{
 const d=initialDraft();
 for(const ok of ['33334444','+973 3333 4444','17001122','66001122'])assert.ok(D.bhPhone(ok),ok);
 for(const bad of ['3333444','+966501234567','12'])assert.ok(!D.bhPhone(bad),bad);
 d.applicant.mobile='0501234567';assert.ok(D.validateStep(d,0).some(e=>e.field==='applicant.mobile'));
 const self={...D.party(),identity:'DEMO-USER-01',name:'x',gender:'ذكر',nationality:'بحريني',role:'المدعى عليه',email:'x@y.co'};
 assert.ok(D.validateParty(self,d).some(e=>e.message.includes('لا يمكن إضافته خصمًا')));
});
test('POA checks: cancelled, suspended lawyer, cassation admission; principals become claimant parties',()=>{
 assert.equal(D.lookupAgency('DEMO-POA-009').status,'invalid');
 assert.match(D.lookupAgency('DEMO-POA-008').message,/غير نشط/);
 assert.equal(D.lookupAgency('DEMO-POA-002','appeal').status,'verified');
 assert.match(D.lookupAgency('DEMO-POA-002','cassation').message,/مجازًا أمام محكمة التمييز/);
 const d=initialDraft();d.applicant.role='agency';D.ensureApplicantParty(d);
 assert.ok(!d.parties.some(p=>p.isApplicant));// the agent is not a party
 d.applicant.agency='DEMO-POA-001';d.applicant.agencyCheck=D.lookupAgency('DEMO-POA-001');
 D.setPrincipals(d,['DEMO-ID-001','DEMO-CR-001']);
 assert.equal(d.parties.filter(p=>p.principal&&p.role==='المدعي').length,2);
 D.setPrincipals(d,['DEMO-ID-001']);assert.equal(d.parties.filter(p=>p.principal).length,1);
});
test('direct filings need no case number, use a fixed fee and the configured court',()=>{
 const d=D.createDraft('appeal');d.direct='pdp';
 assert.deepEqual(D.caseTypeOptions(d),['الطعن على قرار هيئة حماية البيانات الشخصية']);
 assert.equal(D.appealAvailability(d).allowed,true);
 assert.equal(D.courtsFor(d)[0].name,'المحكمة الكبرى المدنية');
 const reqs=D.defaultChallengeRequests(d);assert.equal(reqs[0].name,'إلغاء أو نقض الحكم والإحالة');
 d.subtopics=reqs;assert.equal(D.baseFee(d).fils,C.directFee.fils);
 assert.equal(C.directFilings.filter(x=>x.route==='appeal').length,7);
 const b=D.createDraft('cassation');b.direct='bcdr-direct';assert.ok(D.validateStep(b,0).some(e=>e.field==='direct'));
});
test('challenge requests are limited; the default request carries the judged amount; appeal court follows the issuing court',()=>{
 const a=D.createLinkedDraft('appeal','01/2026/01001/1','J-01');
 assert.deepEqual(D.subOptions(a).map(x=>x.name),['إلغاء الحكم','تعديل الحكم']);
 assert.equal(a.subtopics[0].amount,'1450.000');
 assert.equal(D.courtsFor(a)[0].name,'المحكمة الكبرى المدنية بصفتها الاستئنافية');assert.equal(D.courtsFor(a)[0].auto,true);
 const c=D.createLinkedDraft('cassation','02/2026/02001/1','J-01');
 assert.deepEqual(D.subOptions(c).map(x=>x.name),['نقض الحكم والإحالة','إلغاء الحكم','إلغاء أو نقض الحكم والإحالة','إلغاء أو نقض الحكم والإحالة – وقف التنفيذ']);
 const e=D.createLinkedDraft('appeal','05/2026/05001/1','E-01');assert.equal(e.subtopics[0].name,'استئناف قرار قاضي التنفيذ');
 assert.equal(D.subFee(e,e.subtopics[0]).fils,22000);
});
test('late appeals are allowed with a warning',()=>{
 const d=D.createLinkedDraft('appeal','01/2026/01001/1','J-02');d.demo.asOfDate='2026-11-20';
 const a=D.appealAvailability(d);assert.equal(a.allowed,true);assert.equal(a.late,true);assert.match(a.reason,/6 يومًا/);
});
test('BCDR cassation: fixed fee plus bail of 1% of the judged amount, paid together',()=>{
 const d=D.createLinkedDraft('cassation','06/2026/06001/1','B-01');d.caseType=D.caseTypeOptions(d)[0];
 const f=D.feesFor(d),bail=f.items.find(i=>i.kind==='bail');
 assert.equal(bail.fils,200000);assert.ok(f.items.some(i=>i.fils===C.feeRules.bcdr.fils));
 assert.match(bail.note,/تُسدد مع رسم الطعن في عملية واحدة/);
});
test('each request needs a reason, its own inputs and a valid opponent; repeats are allowed',()=>{
 const d=initialDraft();d.topic.main='civil';
 const s={...D.subEditor(),name:'مطالبة مالية',amount:'100'};
 assert.match(D.subError(d,s),/سبب/);s.reason='سبب';assert.equal(D.subError(d,s),'');
 s.against='nope';assert.match(D.subError(d,s),/الخصم/);s.against=d.parties[1].id;assert.equal(D.subError(d,s),'');
 d.topic.main='partition';assert.match(D.subError(d,{...D.subEditor(),name:'فرز وتجنيب العقار الشائع',reason:'x'}),/التثمين الأول/);
 d.topic.main='civil';d.subtopics=[{...s,id:'1'},{...s,id:'2'}];d.topic.saved=true;d.topic.courts=[{id:'c'}];d.topic.courtId='c';
 assert.deepEqual(D.validateStep(d,1),[]);
});
test('topics follow the case sub-type; the main classification is derived',()=>{
 const d=initialDraft();d.caseType='دعاوى الإيجارات';assert.deepEqual(D.topicOptions(d).map(t=>t.id),['eviction']);
 d.caseType='مدنية';assert.ok(D.topicOptions(d).some(t=>t.id==='civil'));
 assert.equal(C.caseTypeTree.find(g=>g.subs.includes('دعاوى التحكيم')).main,'تجاري');
});
test('valuation documents are required for partition and ownership requests; other POAs need their document',()=>{
 const d=initialDraft();d.topic.main='ownership';d.subtopics=[{name:'إثبات ملكية العقار',inputs:{val1:'1',val2:'2'}}];
 assert.ok(['valuation1','valuation2'].every(id=>D.docsFor(d).some(x=>x.id===id&&x.required)));
 d.topic.main='civil';d.subtopics=[{name:'مطالبة مالية',amount:'1'}];assert.ok(!D.docsFor(d).some(x=>x.id.startsWith('valuation')));
 d.applicant.role='agency';d.applicant.agencyKind='foreign';assert.ok(D.docsFor(d).some(x=>x.id==='foreign-agency'&&x.required));
});
test('validity: drafts 7 days (15 with exemption), preparation numbers 10 days, then automatic cancellation',()=>{
 const d=initialDraft(),t0=Date.parse(d.createdAt);
 assert.equal(D.validity(d,t0).days,7);d.feeRequest='exemption';assert.equal(D.validity(d,t0).days,15);d.feeRequest='';
 assert.equal(D.validity(d,t0+3*DAY).remainingDays,4);
 assert.equal(D.expireStale(d,t0+6*DAY),false);assert.equal(D.expireStale(d,t0+7*DAY+1),true);assert.equal(d.status,'cancelled');
 const p=initialDraft();p.subtopics=[{name:'مطالبة مالية',amount:'100'}];p.fee=D.feesFor(p);D.issuePreparation(p);
 const t1=Date.parse(p.preparation.issuedAt);assert.equal(D.validity(p,t1).days,C.validity.incompleteDays);
 assert.equal(D.expireStale(p,t1+9*DAY),false);assert.equal(D.expireStale(p,t1+10*DAY+1),true);assert.match(p.cancelReason,/رقم الإعداد/);
 const r=initialDraft();D.completeRegistration(r);assert.equal(D.validity(r),null);assert.equal(D.expireStale(r,Date.now()+99*DAY),false);
});
test('the statement of claim is generated from the filing',()=>{
 const d=initialDraft();d.topic.main='civil';d.subtopics=[{...D.subEditor(),id:'1',name:'مطالبة مالية',amount:'1200',reason:'دين ثابت'}];
 d.topic.courts=[{id:'c',name:'الصغرى المدنية'}];d.topic.courtId='c';
 const s=D.statementData(d);
 assert.equal(s.title,'لائحة دعوى');assert.equal(s.court,'الصغرى المدنية');
 assert.equal(s.claimants.length,1);assert.equal(s.defendants[0].name,'شركة المثال التجريبية');
 assert.equal(s.requests[0].reason,'دين ثابت');assert.equal(s.total,'1,200.000');
 const a=D.createLinkedDraft('appeal','01/2026/01001/1','J-01');assert.equal(D.statementData(a).title,'صحيفة استئناف');
});
test('V2.4.1: the applicant needs a phone OR an email; requests missing a reason are named by row',()=>{
 const d=initialDraft();d.applicant.email='';d.applicant.confirmEmail='';
 assert.ok(!D.validateStep(d,0).some(e=>e.field.startsWith('applicant.')));
 d.applicant.mobile='';d.applicant.email='a@b.co';d.applicant.confirmEmail='a@b.co';assert.ok(!D.validateStep(d,0).some(e=>e.field.startsWith('applicant.')));
 d.applicant.email='';assert.ok(D.validateStep(d,0).some(e=>e.field==='applicant.mobile'&&e.message.includes('أحدهما')));
 const a=D.createLinkedDraft('appeal','01/2026/01001/1','J-01');
 assert.ok(D.validateStep(a,1).some(e=>e.message.startsWith('الطلب رقم 1')));
});
test('V2.4.4: remote hearing fee; exemption OR deferral saves a locked draft until decided',()=>{
 const d=initialDraft();d.topic.main='civil';d.subtopics=[{name:'مطالبة مالية',amount:'1000'}];
 d.session='onsite';assert.ok(!D.feesFor(d).items.some(i=>i.label==='رسم الجلسة عن بعد'));
 d.session='remote';assert.equal(D.feesFor(d).items.find(i=>i.label==='رسم الجلسة عن بعد').fils,6000);
 d.fee=D.feesFor(d);d.feeRequest='deferral';assert.equal(D.finalAction(d.fee,d),'fee-request');
 assert.equal(D.validity(d).days,15);
 D.submitFeeRequest(d);assert.equal(D.isLocked(d),true);
 D.decideFeeRequest(d,true);assert.equal(d.status,'registered');assert.equal(d.payment.status,'deferred');
 const e=initialDraft();e.subtopics=[{name:'مطالبة مالية',amount:'1000'}];e.fee=D.feesFor(e);e.feeRequest='exemption';D.submitFeeRequest(e);
 D.decideFeeRequest(e,false);assert.equal(D.isLocked(e),false);assert.equal(e.feeRequest,'');assert.equal(D.finalAction(e.fee,e),'pay');
});
// V2.4.5: owners' associations, institutions and government bodies come from a list only.
test('listed identity types accept only a record from their list (ID and matching name)',()=>{
 const d=initialDraft();
 for(const [type,key] of Object.entries(C.listedIdentityTypes)){
  assert.ok(D.isListed(type));assert.ok(C[key].length>=4,key+' has demo records');
  const rec=C[key][0],ok={...D.party(),identityType:type,identity:rec.id,name:rec.label,role:'المدعى عليه',mobile:'33334444'};
  assert.deepEqual(D.validateParty(ok,d),[]);
  assert.ok(D.validateParty({...ok,identity:'FREE-TEXT-1'},d).some(e=>e.field==='partyEditor.identity'),type+' rejects an ID outside the list');
  assert.ok(D.validateParty({...ok,name:'اسم مكتوب يدويًا'},d).some(e=>e.field==='partyEditor.identity'),type+' rejects a typed name');
 }
 for(const t of ['personal','passport','gcc','company'])assert.equal(D.isListed(t),false);
});
// V2.4.9 requirements.
test('cassation requests follow the jurisdiction; elections and data-authority challenges have their own request',()=>{
 const l=D.createLinkedDraft('cassation','02/2026/02002/1','L-01');
 assert.deepEqual(D.subOptions(l).map(x=>x.name),['إلغاء أو نقض الحكم والإحالة – من العامل','إلغاء أو نقض الحكم والإحالة – من رب العمل']);
 assert.deepEqual(D.caseTypeOptions(l),['تمييز عمالي']);
 const c=D.createLinkedDraft('cassation','02/2026/02003/1','C-01');
 assert.deepEqual(D.subOptions(c).map(x=>x.name),['إلغاء أو نقض الحكم والإحالة – عقوبة سالبة للحرية','إلغاء أو نقض الحكم والإحالة – الغرامة']);
 assert.deepEqual(D.caseTypeOptions(c),['تمييز جنائي']);
 const e=D.createDraft('appeal');e.direct='elections';assert.deepEqual(D.subOptions(e).map(x=>x.name),['طلب الطعن في الانتخابات']);
 const p=D.createDraft('appeal');p.direct='pdp';assert.deepEqual(D.subOptions(p).map(x=>x.name),['إلغاء أو نقض الحكم والإحالة']);
});
test('a civil claim before the Public Prosecution makes the prosecution approval a required attachment',()=>{
 const d=initialDraft();d.topic.main='civil';
 assert.ok(D.subOptions(d).some(x=>x.name==='طلب الادعاء بالحق المدني أمام النيابة'));
 assert.equal(D.docsFor(d).some(x=>x.id==='prosecution-approval'),false);
 d.subtopics=[{name:'طلب الادعاء بالحق المدني أمام النيابة',amount:'100'}];
 const doc=D.docsFor(d).find(x=>x.id==='prosecution-approval');assert.ok(doc);assert.equal(doc.required,true);
});
test('a new agent with a POA (not in the case) can be added as a party linked to a principal',()=>{
 const d=D.createLinkedDraft('cassation','02/2026/02001/1','J-01');
 assert.ok(D.partyRoles(d).includes(C.newAgentRole));
 const principal=d.parties.find(p=>!p.isApplicant);principal.role='المطعون ضده';
 const agent={...D.party(),id:'',identityType:'personal',identity:'DEMO-ID-003',name:'راجيش كومار نائر',gender:'ذكر',nationality:'هندي',mobile:'33334445',role:C.newAgentRole};
 const errs=D.validateParty(agent,d).map(e=>e.field);
 assert.ok(errs.includes('partyEditor.agencyNumber'));assert.ok(errs.includes('partyEditor.principalId'));
 Object.assign(agent,{agencyNumber:'POA-7788',principalId:principal.id});
 assert.deepEqual(D.validateParty(agent,d),[]);
 d.parties.forEach(p=>{if(!p.role)p.role='المطعون ضده';});
 d.parties.push({...agent,id:'AG-1'});
 assert.ok(!D.validateStep(d,0).some(e=>e.field==='parties'&&/صفة كل طرف|الوكيل الجديد/.test(e.message)));
 d.parties=d.parties.filter(p=>p.id!==principal.id);
 assert.ok(D.validateStep(d,0).some(e=>/الوكيل الجديد/.test(e.message)));
});
