'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('./logic.js');

test('a new draft has separate case links and starts without a court', () => {
 const d = D.createDraft('initial');
 assert.equal(d.route, 'initial');
 assert.equal(d.topic.saved, false);
 assert.equal(d.topic.courtId, '');
 assert.equal(d.reference.number, '');
 assert.equal(d.topic.relatedCase, '');
});
test('court result never selects arbitrarily from multiple options', () => {
 assert.deepEqual(D.resolveCourts([{id:'one'}]), {status:'ready',courtId:'one'});
 assert.deepEqual(D.resolveCourts([{id:'a'},{id:'b'}]), {status:'choose',courtId:''});
 assert.deepEqual(D.resolveCourts([]), {status:'empty',courtId:''});
});
test('fees unavailable are not treated as a zero fee registration', () => {
 assert.equal(D.finalAction({status:'error',items:[]}), 'unavailable');
 assert.equal(D.finalAction({status:'loading',items:[]}), 'unavailable');
 assert.equal(D.finalAction({status:'ready',items:[]}), 'register');
 assert.equal(D.finalAction({status:'ready',items:[{fils:1000}]}), 'pay');
});
test('claim amounts use integer fils and reject invalid precision and negatives', () => {
 assert.equal(D.toFils('١٢.٣٥٠'), 12350);
 assert.equal(D.toFils('0'), 0);
 assert.equal(D.toFils('1.0001'), null);
 assert.equal(D.toFils('-1'), null);
 assert.equal(D.toFils(''), null);
 assert.equal(D.toFils('12abc'), null);
});
test('changing material information invalidates court, fees and acknowledgement', () => {
 const d=D.createDraft('initial');
 d.topic.saved=true; d.topic.courtId='one'; d.topic.courts=[{id:'one'}]; d.ack=true;
 d.fee={status:'ready',items:[{fils:1000}]};
 D.invalidate(d,'court');
 assert.equal(d.topic.saved,false); assert.equal(d.topic.courtId,'');
 assert.equal(d.fee.status,'idle'); assert.equal(d.ack,false);
});
test('appeal and cassation references require distinct demo identifiers', () => {
 assert.equal(D.lookupReference('appeal','01/2026/01001/1','valid').status,'verified');
 assert.equal(D.lookupReference('cassation','01/2026/01001/1','valid').status,'invalid');
 assert.equal(D.lookupReference('cassation','02/2026/02001/1','valid').status,'verified');
 assert.equal(D.lookupReference('appeal','01/2026/01001/1','ineligible').status,'ineligible');
});
test('final validation cannot bypass earlier steps or reference verification', () => {
 const d=D.createDraft('appeal');
 const errors=D.validateFinal(d);
 assert.ok(errors.some(e=>e.field==='reference.number'));
 assert.ok(errors.some(e=>e.field==='applicant.email'));
 assert.ok(errors.some(e=>e.field==='topic.courtId'));
 assert.ok(errors.some(e=>e.field==='parties'));
 assert.ok(errors.some(e=>e.field==='session'));
 assert.ok(errors.some(e=>e.field==='ack'));
});
test('pending payments cannot be started again and confirmed payment registers once', () => {
 const d=D.createDraft('initial');
 d.payment={status:'pending',id:'SIM-PAY-1'};
 assert.equal(D.canStartPayment(d),false);
 d.payment.status='failed'; assert.equal(D.canStartPayment(d),true);
 const r=D.completeRegistration(d);
 assert.equal(r.status,'registered');
 const id=r.registration.number;
 D.completeRegistration(d);
 assert.equal(d.registration.number,id);
});
test('HTML-sensitive user text is escaped', () => {
 assert.equal(D.escape('<img src=x onerror="x">'), '&lt;img src=x onerror=&quot;x&quot;&gt;');
});


test('catalogue values are checked instead of accepting arbitrary text', () => {
 const d=D.createDraft('initial');d.caseType='arbitrary';d.applicant.role='government';d.applicant.government='unlisted';
 const errors=D.validateStep(d,0);
 assert.ok(errors.some(e=>e.field==='caseType'));
 assert.ok(errors.some(e=>e.field==='applicant.government'));
});
test('old subtopics need review after switching the main topic', () => {
 const d=D.createDraft('initial');d.topic.main='contract';d.topic.saved=true;
 d.topic.courtId='one';d.topic.courts=[{id:'one'}];
 d.subtopics=[{id:'s',name:'تعويض عن ضرر مادي',amount:'10'}];
 assert.ok(D.validateStep(d,1).some(e=>e.field==='subtopics'));
});
test('appeal topic is tied to its retrieved reference in this demo policy', () => {
 const d=D.createDraft('appeal');d.reference.status='verified';d.reference.data={topic:'civil'};
 d.topic.main='contract';d.topic.saved=true;d.topic.courtId='one';d.topic.courts=[{id:'one'}];
 assert.ok(D.validateStep(d,1).some(e=>e.field==='topic.main'));
});

test('required subrequests depend on case type and do not block optional cases', () => {
 const d=D.createDraft();d.caseType='مدنية';d.topic.main='civil';d.topic.saved=true;
 d.topic.courts=[{id:'one'}];d.topic.courtId='one';
 assert.ok(D.validateStep(d,1).some(e=>e.field==='subtopics'));
 d.subtopics=[{id:'s1',name:'مطالبة مالية',amount:'15.250'}];
 assert.equal(D.validateStep(d,1).length,0);
 d.caseType='شرعية';d.subtopics=[];
 assert.equal(D.validateStep(d,1).length,0);
});
test('appeal availability follows the selected judgment and exact demo calendar day', () => {
 const d=D.createDraft('appeal');d.reference={number:'01/2026/01001/1',...D.lookupReference('appeal','01/2026/01001/1','valid'),judgment:'J-01'};
 assert.equal(D.appealAvailability(d,'2026-11-12').remainingDays,8);
 d.reference.judgment='J-02';assert.equal(D.appealAvailability(d,'2026-11-12').status,'closing');
 assert.equal(D.appealAvailability(d,'2026-11-14').status,'today');
 assert.equal(D.appealAvailability(d,'2026-11-14').allowed,true);
 assert.equal(D.appealAvailability(d,'2026-11-15').allowed,false);
 d.reference.judgment='unknown';assert.equal(D.appealAvailability(d).allowed,false);
 d.reference.judgment='J-01';d.reference.data.judgments[0].deadline=null;
 assert.equal(D.appealAvailability(d).status,'unknown');
 d.reference.data.judgments[0].eligible=false;
 assert.equal(D.appealAvailability(d).status,'unavailable');
 assert.equal(D.validDemoDate('2026-02-30'),false);
});
test('direct filing prepopulates only an eligible matching case and judgment', () => {
 const d=D.createLinkedDraft('cassation','02/2026/02001/1','J-01');
 assert.equal(d.route,'cassation');assert.equal(d.reference.judgment,'J-01');
 assert.equal(d.reference.number,'02/2026/02001/1');assert.equal(d.topic.main,'civil');
 assert.ok(d.subtopics.length);assert.equal(d.topic.relatedCase,'');
 assert.equal(d.topic.saved,false);assert.equal(d.topic.courtId,'');
 assert.throws(()=>D.createLinkedDraft('appeal','02/2026/02001/1','J-01'));
 assert.throws(()=>D.createLinkedDraft('cassation','02/2026/02001/1','J-02'));
 assert.throws(()=>D.createLinkedDraft('initial','01/2026/01001/1','J-01'));
 assert.throws(()=>D.createLinkedDraft('appeal','01/2026/01001/1','BAD'));
});
test('an expired draft cannot bypass eligibility at final submission', () => {
 const d=D.createLinkedDraft('appeal','01/2026/01001/1','J-01');
 d.demo.asOfDate='2026-11-21';
 assert.ok(D.validateFinal(d).some(e=>e.field==='reference.judgment'&&e.message.includes('انتهت')));
});
test('filing links require a supported route and complete case and judgment identifiers', () => {
 assert.deepEqual(D.parseFilingLink('#file?route=appeal&case=01/2026/01001/1&judgment=J-01'),{route:'appeal',number:'01/2026/01001/1',judgment:'J-01'});
 assert.equal(D.parseFilingLink('#main'),null);
 assert.throws(()=>D.parseFilingLink('#file?route=initial&case=01/2026/01001/1&judgment=J-01'));
 assert.throws(()=>D.parseFilingLink('#file?route=appeal&case=01/2026/01001/1'));
});

test('special filing tariffs and cassation bonds use integer fils',()=>{
 const d=D.createDraft();d.subtopics=[{name:'مثال',amount:'1000.000'}];
 const total=()=>D.feesFor(d).items.reduce((sum,row)=>sum+row.fils,0);
 d.caseType='مدنية';assert.equal(total(),56000);
 d.caseType='فرز وتجنيب';assert.equal(total(),22000);
 d.caseType='تحكيم';assert.equal(total(),42000);
 d.subtopics[0].amount='1500';assert.equal(total(),52000);
 d.route='cassation';assert.ok(D.feesFor(d).items.some(row=>row.label.includes('كفالة')&&row.fils===50000));
 d.subtopics[0].amount='5.0001';assert.equal(D.feesFor(d).status,'error');
});
test('linked appeals import only the source file parties and support selected interim decisions',()=>{
 const d=D.createLinkedDraft('appeal','01/2026/01002/1','I-01');
 assert.deepEqual(d.parties.map(p=>p.ref),['P-02','C-02']);assert.ok(d.parties.every(p=>!p.identity&&!p.name&&p.origin===d.reference.number));
 assert.throws(()=>D.createLinkedDraft('appeal',d.reference.number,'I-02'));
 const exec=D.createLinkedDraft('appeal','04/2026/03001/1','E-01');
 assert.deepEqual(D.caseTypeOptions(exec),['استئناف قرارات التنفيذ']);
 const chamber=D.createLinkedDraft('cassation','05/2026/04001/1','B-01');
 assert.deepEqual(D.caseTypeOptions(chamber),['تمييز أحكام غرفة البحرين لتسوية المنازعات']);
});
test('foreign agencies require the issuing country and a copy of the instrument',()=>{
 const d=D.createDraft();Object.assign(d.applicant,{role:'agency',agency:'F-20',agencyOrigin:'foreign'});
 assert.ok(D.validateStep(d,0).some(e=>e.field==='applicant.agencyCountry'));
 assert.ok(D.validateStep(d,2).some(e=>e.field==='files.agency'));
 d.applicant.agencyOrigin='local';assert.ok(!D.validateStep(d,2).some(e=>e.field==='files.agency'));
});
