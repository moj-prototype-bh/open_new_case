'use strict';
// V2 requirements: merged step, linked parties, fee rules, preparation number, amendments, internal filings, auto parties, interim appeals, cassation bail.
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./data.js');
const D=require('./logic.js');
const link=(type,identity)=>({status:'verified',source:C.partySources[type],identity,ref:'x'});
function initialDraft(){
 const d=D.createDraft('initial');
 Object.assign(d.applicant,{mobile:'33334444',email:'a@b.co',confirmEmail:'a@b.co',address:{...D.address(),building:'1',road:'2',block:'3'}});
 d.caseType='مدنية';
 d.parties[0].role='المدعي';
 d.parties.push({...D.party(),id:'p2',identityType:'company',identity:'DEMO-CR-001',name:'شركة',mobile:'17000001',role:'المدعى عليه',lookup:link('company','DEMO-CR-001')});
 return d;
}
test('1. the wizard has four steps and parties are validated with the applicant',()=>{
 assert.equal(C.stepLabels.length,4);assert.equal(D.LAST_STEP,3);
 const d=initialDraft();assert.deepEqual(D.validateStep(d,0),[]);
 d.parties=[];assert.ok(D.validateStep(d,0).some(e=>e.field==='parties'));
 assert.ok(D.validateFinal(D.createDraft()).every(e=>e.step<=3));
});
test('2. applicant is auto-added (role only); any ID can be added manually; phone or email required',()=>{
 const n=D.createDraft();assert.equal(n.parties.length,1);assert.ok(n.parties[0].isApplicant);assert.equal(n.parties[0].role,'المدعي');// V2.4: role fixed on the claimant side
 const d=initialDraft(),p={...D.party(),identity:'112233456',role:'المدعى عليه',name:'طرف يدوي',gender:'ذكر',nationality:'بحريني'};
 assert.equal(D.lookupPartyIdentity('personal','112233456').status,'manual');
 assert.ok(D.validateParty(p,d).some(e=>e.field==='partyEditor.mobile'));
 p.email='x@y.co';assert.deepEqual(D.validateParty(p,d),[]);
 p.email='';p.mobile='36001122';assert.deepEqual(D.validateParty(p,d),[]);
 p.gender='';assert.ok(D.validateParty(p,d).some(e=>e.field==='partyEditor.gender'));
});
test('3. special requests use their own formulas (V2.4)',()=>{
 const d=initialDraft();d.topic.main='partition';
 const part={name:'فرز وتجنيب العقار الشائع',inputs:{val1:'40000',val2:'50000'}};
 assert.equal(D.subFee(d,part).fils,Math.round(Math.min(2000000,45000000*0.02)/4));// proportional on the average ÷ 4
 d.topic.main='ownership';assert.equal(D.subFee(d,{name:'إثبات ملكية العقار',inputs:{val1:'80000',val2:'90000'}}).fils,1275000);
 assert.equal(D.subFee(d,{name:'إثبات ملكية العقار',inputs:{val1:'900000',val2:'900000'}}).fils,1500000);// capped
 d.topic.main='eviction';assert.equal(D.subFee(d,{name:'إخلاء المأجور',inputs:{rent:'300'}}).fils,72000);// 2% of 3600
 d.topic.main='arbitration';assert.equal(D.subFee(d,{name:'وضع الصيغة التنفيذية على حكم المحكمين',inputs:{amount:'15000'}}).fils,150000);
 assert.equal(D.subFee(d,{name:'بطلان حكم التحكيم'}).fils,50000);
 d.topic.main='civil';d.subtopics=[{name:'مطالبة مالية',amount:'1200'},{name:'تعويض عن ضرر مادي',amount:'250'}];assert.equal(D.baseFee(d).fils,29000);// summed once
});
test('4. fees over the card limit, cheques and deferrals issue a preparation number and register on settlement',()=>{
 const d=initialDraft();d.subtopics=[{amount:'100000'}];d.fee=D.feesFor(d);
 assert.equal(D.paymentOptions(d).overLimit,true);assert.equal(D.finalAction(d.fee,d),'prepare');
 D.issuePreparation(d);assert.equal(d.status,'prepared');assert.match(d.preparation.number,/^7\d{9}$/);assert.equal(d.preparation.method,'sadad');
 assert.equal(D.findByPreparation([d],d.preparation.number),d);assert.equal(D.canStartPayment(d),false);
 D.settlePreparation(d);assert.equal(d.status,'registered');assert.equal(d.payment.method,'sadad');
 const f=initialDraft();f.subtopics=[{amount:'100'}];f.fee=D.feesFor(f);assert.equal(D.finalAction(f.fee,f),'pay');
});
test('5. local POAs are verified and principals chosen; other POAs require issue details and an attachment',()=>{
 assert.equal(D.lookupAgency('DEMO-POA-001').status,'verified');assert.equal(D.lookupAgency('DEMO-POA-009').status,'invalid');
 const d=initialDraft();d.applicant.role='agency';D.ensureApplicantParty(d);d.applicant.agency='DEMO-POA-001';
 assert.ok(D.validateStep(d,0).some(e=>e.field==='applicant.agency'));
 d.applicant.agencyCheck=D.lookupAgency('DEMO-POA-001');assert.ok(D.validateStep(d,0).some(e=>e.field==='applicant.principals'));
 D.setPrincipals(d,['DEMO-ID-001']);assert.deepEqual(D.validateStep(d,0),[]);
 d.applicant.agencyKind='foreign';d.applicant.agency='EXT-1';
 assert.ok(D.validateStep(d,0).some(e=>e.field==='applicant.otherAgency.issuer'));
 d.applicant.otherAgency={type:'legal-aid',issuer:'Y',date:'2026-01-01'};assert.deepEqual(D.validateStep(d,0),[]);
 assert.ok(D.docsFor(d).some(x=>x.id==='foreign-agency'&&x.required));
});
test('6. amending requests recalculates the fee on the amended amounts',()=>{
 const d=initialDraft();d.subtopics=[{id:'s',name:'مطالبة مالية',amount:'1000'}];
 const q=D.amendmentQuote(d,[{id:'s',name:'مطالبة مالية',amount:'3000'}]);
 assert.equal(q.before.fils,20000);assert.equal(q.after.fils,60000);assert.equal(q.diff,40000);assert.equal(q.total,41000);
 assert.equal(D.amendmentQuote(d,[{name:'مطالبة مالية',amount:'10'}]).diff,0);
 D.applyAmendment(d,[{id:'s',name:'مطالبة مالية',amount:'3000'}]);assert.equal(d.subtopics[0].amount,'3000');assert.equal(d.amendments.length,1);
});
test('7. execution-decision appeals and BCDR cassations are available online',()=>{
 const e=D.createLinkedDraft('appeal','05/2026/05001/1','E-01');
 assert.deepEqual(D.caseTypeOptions(e),['استئناف قرارات التنفيذ']);assert.equal(D.courtsFor(e)[0].name,'المحكمة الكبرى المدنية بصفتها الاستئنافية');
 const b=D.createLinkedDraft('cassation','06/2026/06001/1','B-01');
 assert.deepEqual(D.caseTypeOptions(b),['تمييز أحكام غرفة البحرين لتسوية المنازعات']);
});
test('8. appeal parties are added automatically from the first-degree file',()=>{
 const d=D.createLinkedDraft('appeal','01/2026/01001/1','J-01');
 assert.equal(d.parties.length,3);assert.ok(d.parties.every(p=>p.source==='case'));assert.ok(d.parties[0].isApplicant);
 assert.equal(d.parties[0].role,'المستأنف');assert.ok(d.parties.slice(1).every(p=>p.role===''));// others entered manually
 assert.ok(D.validateStep(d,0).some(e=>e.message.includes('صفة كل طرف')));
});
test('9. appeals on undecided cases follow the interim policy',()=>{
 const ok=D.createLinkedDraft('appeal','01/2026/01077/1','D-01');assert.equal(D.appealAvailability(ok).allowed,true);
 assert.throws(()=>D.createLinkedDraft('appeal','01/2026/01077/1','D-03'),/تمهيدية/);
});
test('10. cassation fees include the bail deposit',()=>{
 const d=D.createLinkedDraft('cassation','02/2026/02001/1','J-01');d.caseType='تمييز مدني';
 const bail=D.feesFor(d).items.find(i=>i.kind==='bail');assert.equal(bail.fils,C.feeRules.cassationBail.fils);
 assert.equal(D.feesFor({...initialDraft()}).items.some(i=>i.kind==='bail'),false);
});
test('per-request fee follows amount and request type; payment methods are Sadad, BenefitPay and bank card',()=>{
 const d=initialDraft();d.topic.main='civil';
 assert.equal(D.subFee(d,{name:'مطالبة مالية',amount:'1000'}).kind,'P');
 assert.equal(D.subFee(d,{name:'ندب خبير'}).fils,10000);
 d.subtopics=[{name:'مطالبة مالية',amount:'1000'},{name:'ندب خبير',amount:''}];d.fee=D.feesFor(d);
 assert.deepEqual(d.fee.items.filter(i=>i.kind==='base').map(i=>i.fils),[20000,10000]);
 assert.deepEqual(D.paymentOptions(d).methods.map(m=>m.id),['sadad','benefit','card']);
 d.payMethod='benefit';D.issuePreparation(d);D.settlePreparation(d);assert.equal(d.payment.method,'benefit');
});
test('five-step drafts migrate to the four-step flow',()=>{
 const d=initialDraft();delete d.flow;d.step=3;d.maxStep=4;d.parties=[{id:'p',identityType:'personal',identity:'DEMO-ID-001',name:'x',role:'المدعي',address:{}}];
 D.migrateDraft(d);assert.equal(d.step,2);assert.equal(d.maxStep,3);assert.equal(d.parties[0].isApplicant,true);assert.equal(d.parties[1].lookup.status,'manual');assert.equal(d.flow,3);
});
