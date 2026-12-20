(function(){
'use strict';
const C=window.LawsuitData,D=window.LawsuitDomain,U=window.LawsuitUI,Store=window.LawsuitStore;
const main=document.getElementById('main'),modal=document.getElementById('modal');
const state={draft:null,items:[],screen:'dashboard',errors:[],dirty:false,busy:false,version:0,storageError:'',filingFilters:{query:'',route:'all',remaining:'all'},demoDefaults:{mapping:'configured',asOfDate:C.demoRules.asOfDate,court:'single',fee:'payable',reference:'valid',payment:'success',identity:'valid',cardLimit:'standard'},amend:null};
let toastTimer,confirmCallback,lastFocus;
function toast(message,error=false){
 const el=document.getElementById('toast');el.textContent=message;el.className='toast visible'+(error?' error':'');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4500);
}
function render(focus=false){
 if(state.screen==='dashboard')main.innerHTML=U.dashboard(state.items,state.storageError);
 else if(state.screen==='statement')main.innerHTML=U.statementPage(state.draft);
 else if(state.screen==='file')main.innerHTML=U.draftPage(state.draft);
 else if(state.screen==='case')main.innerHTML=U.casePage(state.caseRecord,state.demoDefaults);
 else if(state.screen==='result')main.innerHTML=U.result(state.draft);
 else if(state.screen==='amend')main.innerHTML=U.amendPage(state.draft,state.amend,state.errors);
 else main.innerHTML=U.wizard(state.draft,state.errors,state.busy);
 if(state.partyModal&&modal.open&&state.draft)document.getElementById('modal-content').innerHTML=U.partyModal(state.draft,state.partyErrors||[]);
 if(focus){document.getElementById('step-heading')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
}
function changed(){state.dirty=true;state.version++;if(state.draft)state.draft.ack=false;}
function showErrors(errors){state.errors=errors;render();document.getElementById('error-summary')?.focus();}
function openDialog(html){lastFocus=document.activeElement;document.getElementById('modal-content').innerHTML=html;if(!modal.open)modal.showModal();}
function closeDialog(){modal.close();if(lastFocus?.isConnected)lastFocus.focus();}
function confirmDialog(title,message,callback,label='تأكيد'){
 confirmCallback=callback;
 openDialog(U.modal(title,'<p>'+D.escape(message)+'</p>',U.btn('إلغاء','close-modal','secondary')+U.btn(label,'confirm-action','primary')));
}
async function busyWork(fn){
 if(state.busy)return;
 state.busy=true;main.inert=true;main.setAttribute('aria-busy','true');
 try{await fn();}catch(e){toast(e.message||'تعذر تنفيذ العملية. أعد المحاولة.',true);}
 finally{state.busy=false;main.inert=false;main.removeAttribute('aria-busy');render();}
}
async function persist(silent=false){
 const d=state.draft;if(!d)return false;
 const version=state.version;
 try{
  const saved=await Store.save(d);Object.assign(d,saved);if(version===state.version)state.dirty=false;
  if(!silent)toast('تم حفظ المسودة على هذا المتصفح.');
  return true;
 }catch(e){
  if(e.message.includes('نافذة أخرى'))openDialog(U.modal('تعارض بين نسختين','<p>'+D.escape(e.message)+'</p>',U.btn('الاحتفاظ بهذه الصفحة','close-modal','secondary')+U.btn('حفظ نسخة جديدة','save-copy','primary')));
  else toast(e.message,true);
  return false;
 }
}
async function home(){
 state.screen='dashboard';state.errors=[];
 try{
  state.items=await Store.list();state.storageError='';
  // V2.4: incomplete transactions past their validity are cancelled automatically.
  let cancelled=0;
  for(const d of state.items){D.migrateDraft(d);if(D.expireStale(d)){try{Object.assign(d,await Store.save(d));cancelled++;}catch(e){}}}
  if(cancelled)toast('أُلغي '+cancelled+' طلب تلقائيًا لانقضاء مدة الاستكمال.');
 }catch(e){state.storageError=e.message;}
 render(true);
}
function goHome(){
 if(state.dirty&&state.draft&&state.draft.status!=='registered'){
  openDialog(U.modal('لديك تغييرات غير محفوظة','<p>احفظ تقدمك قبل العودة إلى ملفاتك، أو اخرج دون حفظ التغييرات الأخيرة.</p>',U.btn('البقاء هنا','close-modal','secondary')+U.btn('خروج دون حفظ','discard-home','secondary')+U.btn('حفظ والخروج','save-exit','primary')));
 }else home();
}
function setPath(object,path,value){
 const parts=path.split('.');let target=object;
 for(const part of parts.slice(0,-1))target=target[part];
 target[parts.at(-1)]=value;
}
function boundChange(el,refresh=false){
 const path=el.dataset.bind;if(!path||path.startsWith('demo.')||!state.draft||state.busy)return;
 const d=state.draft;
 const value=el.type==='checkbox'?el.checked:el.value;
 if(d.status==='prepared'&&path.startsWith('deferralDraft.')){d.deferralDraft={reason:'',note:'',...d.deferralDraft};d.deferralDraft[path.split('.')[1]]=value;state.dirty=true;state.version++;return;}
 if(d.status==='registered'||d.status==='prepared'||['paid','pending'].includes(d.payment.status))return;
 const parts=path.split('.');const old=parts.reduce((o,k)=>o?.[k],d);
 if(old===value){if(refresh)render();return;}
 // V2: choosing how to pay keeps the calculated fee; it only changes the final action.
 if(path==='payMethod'){d.payMethod=value;d.ack=false;state.dirty=true;state.version++;render();return;}
 if(path==='feeRequest'){if(!d.ack){render();return;}d.feeRequest=value;d.exemption=!!value;state.dirty=true;state.version++;render();return;}
 if(path==='mode'){d.mode=value;d.direct='';D.clearReference(d);d.caseType='';d.subtopics=[];changed();render();return;}
 if(path==='direct'){d.direct=value;const df=D.directFiling(d);d.caseType=df?.label||'';d.topic.main='';D.invalidate(d,'court');d.subtopics=df?D.defaultChallengeRequests(d):[];d.parties=d.parties.filter(p=>p.source!=='case');D.ensureApplicantParty(d);changed();render();return;}
 if(path==='ack'){d.ack=value;if(!value){d.feeRequest='';d.exemption=false;}state.dirty=true;state.version++;render();return;}
 setPath(d,path,value);
 if(path==='partyEditor.identityType')d.partyEditor={...D.party(),id:d.partyEditor.id,role:d.partyEditor.role,identityType:value};
 if(path==='partyEditor.identity'){
  const p=d.partyEditor,wasLinked=p.lookup?.status==='verified',listed=D.isListed(p.identityType);p.lookup={status:'idle'};if(listed)p.name='';
  if(wasLinked&&!listed){for(const k of ['name','gender','nationality']){p[k]='';const f=document.getElementById(U.fieldId('partyEditor.'+k));if(f){f.value='';f.readOnly=false;const h=document.getElementById(f.id+'-value');if(h)h.value='';}}}
  if(listed){const entity=D.identityList(p.identityType).find(g=>g.id===value);p.name=entity?.label||'';}
  document.getElementById('identity-result')?.replaceChildren();
 }
 if(path==='applicant.agency'){d.applicant.agencyCheck={status:'idle'};D.setPrincipals(d,[]);document.getElementById('agency-result')?.replaceChildren();}
 if(path==='applicant.agencyKind'||path==='applicant.role'){d.applicant.agencyCheck={status:'idle'};D.setPrincipals(d,[]);D.ensureApplicantParty(d);}
 if(path==='subEditor.name'){d.subEditor={...D.subEditor(),id:d.subEditor.id,name:value,reason:d.subEditor.reason,against:d.subEditor.against};const def=D.subDef(d,value);const j=d.reference?.data?.judgments.find(x=>x.id===d.reference.judgment);if(def?.formula==='percent1'&&j?.amount)d.subEditor.inputs.amount=j.amount;}
 if(path==='subEditor.amount'||path.startsWith('subEditor.inputs.')){const box=document.getElementById('sub-preview');if(box)box.innerHTML=U.subPreview(d);}
 if(path==='caseType'&&d.route==='initial'&&!D.topicOptions(d).some(t=>t.id===d.topic.main)){d.topic.main='';d.subtopics=[];d.subEditor=D.subEditor();}
 if(path==='topic.main'){d.subtopics=[];d.subEditor=D.subEditor();}
 changed();state.errors=state.errors.filter(x=>x.field!==path);
 if(path==='applicant.mobile'||path==='applicant.email')D.ensureApplicantParty(d);
 if(path==='reference.judgment'&&d.reference.status==='verified')d.subtopics=D.defaultChallengeRequests(d);
 if(path==='reference.number'){D.clearReference(d);document.getElementById('reference-result')?.replaceChildren();const section=document.getElementById('case-type-section');if(section)section.outerHTML=U.caseTypeSection(d);}
 else if(path==='caseType'||path==='topic.main'||path==='topic.relatedCase'||path==='reference.judgment')D.invalidate(d,'court');
 else if(path==='topic.courtId'){d.session='';D.invalidate(d);}
 else if(!path.startsWith('subEditor.')&&!path.startsWith('partyEditor.'))D.invalidate(d);
 if(refresh)render();
}
document.addEventListener('input',event=>{
 const el=event.target;
 if(el.matches('[data-bind]')&&!el.matches('select,[type=radio],[type=checkbox]'))boundChange(el);
 if(el.id==='draft-search')filterDrafts();
 if(el.id==='filing-search')filterNotifications();
 if(el.dataset.amend!==undefined&&state.amend){state.amend.rows[Number(el.dataset.amend)].amount=el.value;el.classList.toggle('invalid',D.toFils(el.value)===null);refreshAmendQuote();}
});
document.addEventListener('change',event=>{
 const el=event.target;
 if(el.dataset.partyRole&&state.draft){const p=state.draft.parties.find(x=>x.id===el.dataset.partyRole);if(p){p.role=el.value;D.invalidate(state.draft);changed();state.errors=state.errors.filter(e=>e.field!=='parties');render();}return;}
 if(el.dataset.principal!==undefined&&state.draft){const ids=[...main.querySelectorAll('[data-principal]:checked')].map(x=>x.dataset.principal);D.setPrincipals(state.draft,ids);D.invalidate(state.draft);changed();state.errors=state.errors.filter(e=>e.field!=='applicant.principals');render();return;}
 if(el.dataset.category&&el.type==='file'){uploadFiles(el);return;}
 if(['draft-filter','case-type-filter'].includes(el.id)){filterDrafts();return;}
 if(['filing-route','filing-remaining'].includes(el.id)){filterNotifications();return;}
 if(el.matches('[data-bind="partyEditor.identity"]')&&el.tagName==='INPUT'){autoLookupParty();return;}
 if(el.matches('[data-bind]')){
  const path=el.dataset.bind;
  boundChange(el,['applicant.role','applicant.agencyKind','partyEditor.identityType','partyEditor.role','topic.main','topic.courtId','reference.judgment','caseType','subEditor.name','session'].includes(path)||(path==='partyEditor.identity'&&el.tagName==='SELECT'));
  // Text fields have already updated on input; refresh conditional address controls on radio change.
 }
});
// V2.4.5: searchable list (combobox). The hidden <select data-bind> holds the value; the text box only
// filters the list, so nothing outside the list can be entered.
const normSearch=v=>D.normalizeDigits(String(v||'')).toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
function comboParts(el){const box=el.closest('[data-combo]');return box&&{box,input:box.querySelector('.combo-input'),list:box.querySelector('.combo-list'),select:box.querySelector('select'),empty:box.querySelector('.combo-empty')};}
function comboOpen(c,open){c.list.hidden=!open;c.input.setAttribute('aria-expanded',String(open));if(!open){c.list.querySelector('.active')?.classList.remove('active');c.input.removeAttribute('aria-activedescendant');}}
function comboFilter(c,query){
 const q=normSearch(query);let shown=0;
 for(const li of c.list.querySelectorAll('[data-combo-value]')){const hit=!q||normSearch(li.dataset.search).includes(q);li.hidden=!hit;if(hit)shown++;li.classList.remove('active');}
 c.empty.hidden=shown>0;
}
function comboReset(c){const opt=c.select.selectedOptions[0];c.input.value=opt&&opt.value?opt.dataset.text||opt.textContent:'';}
function comboPick(c,value){
 c.select.value=value;comboReset(c);comboOpen(c,false);
 c.select.dispatchEvent(new Event('change',{bubbles:true}));
}
function comboMove(c,step){
 const items=[...c.list.querySelectorAll('[data-combo-value]:not([hidden])')];if(!items.length)return;
 const cur=items.findIndex(li=>li.classList.contains('active'));items[cur]?.classList.remove('active');
 const next=items[(cur+step+items.length)%items.length];next.classList.add('active');c.input.setAttribute('aria-activedescendant',next.id);next.scrollIntoView({block:'nearest'});
}
document.addEventListener('input',event=>{const c=event.target.classList?.contains('combo-input')&&comboParts(event.target);if(!c)return;comboFilter(c,c.input.value);comboOpen(c,true);});
document.addEventListener('focusin',event=>{const c=event.target.classList?.contains('combo-input')&&comboParts(event.target);if(!c)return;comboFilter(c,'');comboOpen(c,true);event.target.select?.();});
document.addEventListener('focusout',event=>{const c=event.target.classList?.contains('combo-input')&&comboParts(event.target);if(!c)return;setTimeout(()=>{if(!c.box.contains(document.activeElement)){comboReset(c);comboOpen(c,false);}},150);});
document.addEventListener('keydown',event=>{
 const c=event.target.classList?.contains('combo-input')&&comboParts(event.target);if(!c)return;
 if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(c.list.hidden){comboFilter(c,c.input.value);comboOpen(c,true);}comboMove(c,event.key==='ArrowDown'?1:-1);}
 else if(event.key==='Enter'){const active=c.list.querySelector('.active:not([hidden])')||(c.list.querySelectorAll('[data-combo-value]:not([hidden])').length===1?c.list.querySelector('[data-combo-value]:not([hidden])'):null);if(active){event.preventDefault();comboPick(c,active.dataset.comboValue);}}
 else if(event.key==='Escape'&&!c.list.hidden){event.preventDefault();event.stopPropagation();comboReset(c);comboOpen(c,false);}
},true);
document.addEventListener('mousedown',event=>{const li=event.target.closest?.('[data-combo-value]');if(li)event.preventDefault();});
document.addEventListener('click',event=>{const li=event.target.closest?.('[data-combo-value]');if(!li)return;const c=comboParts(li);if(c)comboPick(c,li.dataset.comboValue);});
function filterNotifications(){
if(!document.getElementById('filing-search'))return;
 state.filingFilters={query:document.getElementById('filing-search').value,route:document.getElementById('filing-route').value,remaining:document.getElementById('filing-remaining').value};
 document.getElementById('filing-notifications').innerHTML=U.filingNotificationRows(state.demoDefaults,state.filingFilters);
 document.getElementById('filing-count').textContent=D.filingNotifications(state.demoDefaults,state.filingFilters).length+' إشعار';
}
function filterDrafts(){
 const q=D.normalizeDigits(document.getElementById('draft-search')?.value||'').toLowerCase();
 const filter=document.getElementById('draft-filter')?.value||'all',type=document.getElementById('case-type-filter')?.value||'all';
 const items=state.items.filter(d=>(filter==='all'||(filter==='draft'?d.status!=='registered':filter==='registered'?d.status==='registered':false))&&(type==='all'||d.caseType===type)&&[D.caseNumber(d),U.topicLabel(d),d.caseType,d.topic.courts.find(c=>c.id===d.topic.courtId)?.name].join(' ').toLowerCase().includes(q));
 const records=C.cases.filter(c=>['all','linked'].includes(filter)&&(type==='all'||c.type===type)&&[c.number,c.court,c.type,U.topicLabel({topic:{main:c.topic}})].join(' ').toLowerCase().includes(q));
 document.getElementById('draft-rows').innerHTML=U.draftRows(items,records);
 document.getElementById('files-count').textContent=items.length+records.length;
}
async function create(route){
 const d=D.createDraft(route);d.demo={...d.demo,...state.demoDefaults};state.draft=d;state.screen='wizard';state.dirty=true;state.errors=[];state.version++;
 closeDialog();render(true);
}
async function resume(id){
 const d=await Store.get(id);if(!d){toast('هذه المسودة لم تعد متاحة.',true);await home();return;}
 D.migrateDraft(d);d.caseNumber=D.caseNumber(d);d.partyEditor.lookup||={status:'idle'};
 d.demo={mapping:'configured',asOfDate:C.demoRules.asOfDate,identity:'valid',cardLimit:'standard',...d.demo};
 state.draft=d;state.dirty=false;state.errors=[];state.version++;
 if(D.isLocked(d)){state.screen='file';render(true);toast('الطلب بانتظار البت في '+(d.feeRequest==='deferral'?'طلب التأجيل':'طلب الإعفاء')+'، ولا يمكن التعديل عليه.');return;}
 if(d.status==='cancelled'){state.screen='file';render(true);toast(d.cancelReason||'أُلغي هذا الطلب تلقائيًا.',true);return;}
 if(D.expireStale(d)){await Store.save(d).then(r=>Object.assign(d,r)).catch(()=>{});state.screen='file';render(true);toast(d.cancelReason,true);return;}
 if(d.status==='registered'||d.status==='prepared'||['pending','paid'].includes(d.payment.status)){state.screen='result';render(true);return;}
 // Retain entries, but recheck simulated references/court and fees instead of trusting stale results.
 if(d.route!=='initial'&&d.reference.status==='verified'){
  const r=D.lookupReference(d.route,d.reference.number,d.demo.reference);
  d.reference={...d.reference,data:null,...r};
  if(r.status==='verified')d.reference.number=r.data.number;
  if(r.status==='verified'){d.topic.main=r.data.topic;if(!d.subtopics.length)d.subtopics=D.defaultChallengeRequests(d);if(!d.parties.some(p=>p.source==='case'))D.syncCaseParties(d,r.data);}
  if(!D.caseTypeOptions(d).includes(d.caseType)){d.caseType='';D.invalidate(d,'court');d.step=0;}
  if(!D.appealAvailability(d).allowed){D.invalidate(d,'court');d.step=0;}
 }
 if(d.topic.saved){
  try{d.topic.courts=D.courtsFor(d);const r=D.resolveCourts(d.topic.courts);d.topic.courtStatus=r.status;
   if(!d.topic.courts.some(c=>c.id===d.topic.courtId)){d.topic.courtId=r.courtId;d.session='';d.step=Math.min(d.step,1);}
  }catch(e){d.topic.courtStatus='error';d.topic.courtId='';d.step=Math.min(d.step,1);}
 }
 d.ack=false;d.fee={status:'idle',items:[]};state.screen='wizard';render(true);
 if(d.step===D.LAST_STEP)await calculateFees();
}
function delay(ms=350){return new Promise(resolve=>setTimeout(resolve,ms));}
async function lookup(preset=''){
 const d=state.draft;
 if(!d.reference.number.trim()){showErrors([{field:'reference.number',message:'أدخل الرقم التجريبي للمرجع.',step:0}]);return;}
 await busyWork(async()=>{
  D.clearReference(d);d.reference.status='loading';render();await delay();
  const result=D.lookupReference(d.route,d.reference.number,d.demo.reference);
  d.reference={...d.reference,data:null,...result,judgment:''};d.entry='';d.subtopics=[];
  D.invalidate(d,'court');
  if(result.status==='verified'){d.reference.number=result.data.number;d.topic.main=result.data.topic;if(preset)d.reference.judgment=preset;D.syncCaseParties(d,result.data);d.subtopics=D.defaultChallengeRequests(d);d.caseType=D.caseTypeOptions(d)[0]||'';}
  changed();render();
 });
}
async function fetchCourts(){
 const d=state.draft;d.topic.courtStatus='loading';render();await delay();
 try{
  d.topic.courts=D.courtsFor(d);const result=D.resolveCourts(d.topic.courts);
  d.topic.courtId=result.courtId;d.topic.courtStatus=result.status;
 }catch(e){d.topic.courtStatus='error';d.topic.courts=[];d.topic.courtId='';}
 changed();await persist(true);render();
}
async function saveTopic(){
 const d=state.draft;
 const topicErrors=D.validateStep(d,1).filter(e=>e.field!=='topic.courtId'&&!e.message.startsWith('احفظ الموضوع'));
 if(topicErrors.length){showErrors(topicErrors);return;}
 await busyWork(async()=>{
  D.invalidate(d);d.topic.saved=true;d.topic.courtStatus='loading';state.errors=[];
  if(!(await persist(true))){d.topic.saved=false;d.topic.courtStatus='idle';render();return;}
  await fetchCourts();toast('حُفظ الموضوع والمواضيع الفرعية وتم تحديث نتيجة المحكمة.');
 });
}
function addSubtopic(){
 const d=state.draft,s=d.subEditor;
 const item={...D.subEditor(),...structuredClone(s),id:s.id||D.uid('SUB'),amount:D.normalizeDigits(s.amount||'')};
 for(const k of Object.keys(item.inputs||{}))item.inputs[k]=D.normalizeDigits(item.inputs[k]||'');
 const message=s.name?D.subError(d,item):'اختر الطلب من القائمة.';
 if(message){const field=!s.name?'subEditor.name':/المبلغ/.test(message)?'subEditor.amount':/سبب/.test(message)?'subEditor.reason':/الخصم/.test(message)?'subEditor.against':'subEditor.inputs.'+(D.subDef(d,s.name)&&C.feeRules.formulas[D.subDef(d,s.name).formula]?.inputs.find(k=>!(D.toFils(item.inputs[k])>0))||'val1');showErrors([{field,message,step:1}]);return;}
 const i=d.subtopics.findIndex(x=>x.id===item.id);if(i>=0)d.subtopics[i]=item;else d.subtopics.push(item);
 d.subEditor=D.subEditor();D.invalidate(d,'court');changed();state.errors=[];render();toast('أُضيف الطلب. أضف طلبًا آخر أو احفظ الموضوع لتحديد المحكمة.');
}
async function lookupParty(){
 const d=state.draft,p=d.partyEditor;
 if(!p.identity.trim()){showErrors([{field:'partyEditor.identity',message:'أدخل رقم الهوية لربط الطرف.',step:0}]);return;}
 await busyWork(async()=>{
  p.name='';p.lookup={status:'loading'};render();await delay();
  p.lookup=D.lookupPartyIdentity(p.identityType,p.identity,d.demo.identity||'valid');
  if(p.lookup.status==='verified'){p.identity=p.lookup.identity;Object.assign(p,{name:p.lookup.data.name||'',gender:p.lookup.data.gender||'',nationality:p.lookup.data.nationality||''});}
  changed();state.errors=[];render();
 });
}
// V2.2: the party record is retrieved automatically once the ID is entered (no lookup button).
// The DOM is patched in place so a click on «إضافة الطرف» right after typing is not lost to a re-render.
function autoLookupParty(){
 const d=state.draft;if(!d||state.busy)return;const p=d.partyEditor;
 if(D.isListed(p.identityType)||!p.identity.trim()){p.lookup={status:'idle'};return;}
 const id=D.normalizeDigits(p.identity).toUpperCase();
 if(p.lookup?.identity===id&&p.lookup.status!=='idle')return;
 p.lookup=D.lookupPartyIdentity(p.identityType,id,d.demo.identity||'valid');p.identity=id;
 if(p.lookup.status==='verified')Object.assign(p,{name:p.lookup.data.name||'',gender:p.lookup.data.gender||'',nationality:p.lookup.data.nationality||''});
 changed();
 const set=(k,v)=>{const f=document.getElementById(U.fieldId('partyEditor.'+k));if(f){f.value=v;const h=document.getElementById(f.id+'-value');if(h)h.value=v;if(k==='name')f.readOnly=p.lookup.status==='verified'&&!!v;}};
 set('identity',p.identity);if(p.lookup.status==='verified'){for(const k of ['gender','nationality'])set(k,p[k]);set('name',p.identityType==='personal'?D.maskName(p.name):p.name);}
 const hide=!D.isIndividual(p)||D.isBahrainiLinked(p);for(const id of ['gn-gender','gn-nationality']){const w=document.getElementById(id);if(w)w.hidden=hide;}
 const box=document.getElementById('identity-result');
 if(box)box.innerHTML=U.notice(D.escape(p.lookup.message),p.lookup.status==='verified'?'success':p.lookup.status==='error'?'error':'info');
}
async function verifyAgency(){
 const d=state.draft,a=d.applicant;
 if(!a.agency.trim()){showErrors([{field:'applicant.agency',message:'أدخل رقم الوكالة.',step:0}]);return;}
 await busyWork(async()=>{
  await delay();a.agencyCheck=D.lookupAgency(a.agency,d.route);D.setPrincipals(d,[]);
  if(a.agencyCheck.status==='verified')a.agency=a.agencyCheck.number;
  changed();state.errors=state.errors.filter(e=>e.field!=='applicant.agency');render();
 });
}
// V2: preparation number lookup, settlement and request amendments.
async function findPreparation(){
 const value=document.getElementById('prep-number')?.value||'';
 if(!value.trim()){toast('أدخل رقم الإعداد.',true);return;}
 try{state.items=await Store.list();}catch(e){toast(e.message,true);return;}
 const d=D.findByPreparation(state.items,value);
 if(!d){toast('لم يعثر على طلب بهذا الرقم على هذا المتصفح.',true);return;}
 closeDialog();D.migrateDraft(d);
 if(d.status==='cancelled'||D.expireStale(d)){if(d.status==='cancelled')await Store.save(d).then(r=>Object.assign(d,r)).catch(()=>{});state.draft=d;state.screen='file';render(true);toast('انقضت مدة رقم الإعداد وأُلغيت المعاملة تلقائيًا.',true);return;}state.draft=d;state.dirty=false;state.errors=[];state.screen='result';render(true);
}
async function settlePreparation(){
 const d=state.draft;
 if(d.preparation?.method==='deferral'&&!d.deferralDraft?.reason){toast('اختر سبب طلب التأجيل.',true);document.getElementById(U.fieldId('deferralDraft.reason'))?.focus();return;}
 await busyWork(async()=>{
  await delay(450);const before=structuredClone({status:d.status,payment:d.payment,preparation:d.preparation,registration:d.registration,deferral:d.deferral});
  D.settlePreparation(d,d.deferralDraft||{});state.version++;
  if(!(await persist(true))){Object.assign(d,before);return;}
  state.dirty=false;toast(d.payment.status==='deferred'?'قُبل طلب تأجيل الرسم وقيدت الدعوى (محاكاة).':'تم تأكيد السداد وقيدت الدعوى (محاكاة).');
 });
}
async function openAmend(id){
 const d=await Store.get(id);if(!d||d.status!=='registered'){toast('تعديل الطلبات متاح للدعاوى المسجلة فقط.',true);return;}
 D.migrateDraft(d);state.draft=d;state.dirty=false;state.errors=[];
 state.amend={rows:d.subtopics.map(s=>({id:s.id,name:s.name,original:s.amount,amount:s.amount})),newName:''};
 state.screen='amend';render(true);
}
function amendRows(){return state.amend.rows.map(r=>({id:r.id||D.uid('SUB'),name:r.name,amount:D.normalizeDigits(r.amount)}));}
function refreshAmendQuote(){
 const rows=amendRows().filter(r=>D.toFils(r.amount)!==null);
 const quote=D.amendmentQuote(state.draft,rows);
 const box=document.getElementById('amend-quote');if(box)box.innerHTML=U.amendQuoteView(state.draft,quote);
 const b=main.querySelector('[data-action="amend-submit"]');if(b)b.lastChild.textContent=quote.total>0?'دفع الرسم وتقديم اللائحة':'تقديم اللائحة';
}
async function submitAmend(){
 const d=state.draft,rows=amendRows();
 const bad=rows.findIndex(r=>D.toFils(r.amount)===null);
 if(bad>=0){toast('راجع المبلغ المعدل في السطر '+(bad+1)+'.',true);document.getElementById('amend-'+bad)?.focus();return;}
 if(JSON.stringify(rows.map(r=>[r.name,D.toFils(r.amount)]))===JSON.stringify(d.subtopics.map(r=>[r.name,D.toFils(r.amount)]))){toast('لم تُعدّل أي طلبات.',true);return;}
 const quote=D.amendmentQuote(d,rows);
 const go=()=>busyWork(async()=>{
  await delay(450);const snapshot=structuredClone({subtopics:d.subtopics,amendments:d.amendments||[]});
  D.applyAmendment(d,rows,quote.total>0?D.uid('SIM-PAY'):'');state.version++;
  if(!(await persist(true))){Object.assign(d,snapshot);return;}
  state.dirty=false;state.amend=null;state.screen='file';toast('قُدمت لائحة تعديل الطلبات'+(quote.total>0?' وسُدد فرق الرسم (محاكاة).':'.'));
 });
 if(quote.total>0)confirmDialog('سداد رسم لائحة الطلبات','سيتم سداد '+D.money(quote.total)+' د.ب (محاكاة) وتقديم اللائحة بالمبالغ المعدلة.',go,'دفع وتقديم');
 else await go();
}
// V2.4.3: the party form lives in a popup; closing it discards the unsaved entry.
function openPartyModal(errorList=[]){state.partyModal=true;state.partyErrors=errorList;if(modal.open)document.getElementById('modal-content').innerHTML=U.partyModal(state.draft,errorList);else openDialog(U.partyModal(state.draft,errorList));}
modal.addEventListener('close',()=>{document.getElementById('modal-content').replaceChildren();if(state.partyModal){state.partyModal=false;state.partyErrors=[];if(state.draft)state.draft.partyEditor=D.party();}});
function addParty(){
 const d=state.draft,listed=D.isListed(d.partyEditor.identityType);if(!listed&&d.partyEditor.lookup?.status==='idle')autoLookupParty();d.partyEditor.identity=D.normalizeDigits(d.partyEditor.identity).toUpperCase();
 if(listed)d.partyEditor.identity=D.identityList(d.partyEditor.identityType).find(g=>g.id.toUpperCase()===d.partyEditor.identity)?.id||d.partyEditor.identity;
 const errors=D.validateParty(d.partyEditor,d);
 if(errors.length){openPartyModal(errors);document.querySelector('#modal .error-summary')?.focus();return;}
 const item=structuredClone(d.partyEditor);item.id=item.id||D.uid('PARTY');
 const i=d.parties.findIndex(p=>p.id===item.id);if(i>=0)d.parties[i]=item;else d.parties.push(item);
 closeDialog();d.partyEditor=D.party();D.invalidate(d);changed();state.errors=state.errors.filter(e=>e.field!=='parties');render();toast('تمت إضافة الطرف إلى الجدول.');
}
async function uploadFiles(input){
 const files=[...input.files],category=input.dataset.category,d=state.draft;
 if(!d||state.busy||!files.length)return;
 if(d.files.filter(f=>f.category===category).length+files.length>C.demoRules.maxFilesPerCategory){toast('الحد التجريبي 3 ملفات لكل فئة.',true);input.value='';return;}
 await busyWork(async()=>{
  const accepted=[];
  for(const file of files){
   const ext=file.name.split('.').at(-1).toLowerCase();
   if(!C.demoRules.extensions.includes(ext)||file.size>C.demoRules.maxFileBytes||file.size===0)throw new Error('راجع الملف «'+file.name+'»: الصيغ PDF / JPG / PNG، والحجم حتى 10 ميغابايت.');
   const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
   const valid=ext==='pdf'?String.fromCharCode(...bytes.slice(0,5))==='%PDF-':ext==='png'?bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71:bytes[0]===255&&bytes[1]===216;
   if(!valid)throw new Error('محتوى الملف لا يطابق صيغته: '+file.name);
   accepted.push({id:D.uid('FILE'),category,name:file.name,size:file.size,type:file.type,blob:file});
  }
  d.files.push(...accepted);D.invalidate(d);changed();
  if(await persist(true))toast('تم إرفاق الملفات وحفظها مع المسودة.');
  render();
 });input.value='';
}
async function calculateFees(){
 const d=state.draft;d.fee={status:'loading',items:[]};render();await delay();d.fee=D.feesFor(d);d.ack=false;
 if(D.paymentOptions(d).overLimit&&d.payMethod==='card')d.payMethod='sadad';
 render();
}
async function next(){
 const d=state.draft;
 if(d.route!=='initial'&&(!D.appealAvailability(d).allowed||!D.caseTypeOptions(d).includes(d.caseType))){d.step=0;showErrors(D.validateStep(d,0));return;}
 const errors=D.validateStep(d,d.step);
 if(errors.length){showErrors(errors);return;}
 await busyWork(async()=>{
  d.step=Math.min(d.step+1,D.LAST_STEP);d.maxStep=Math.max(d.maxStep,d.step);state.errors=[];changed();
  await persist(true);render(true);if(d.step===D.LAST_STEP)await calculateFees();
 });
}
async function gotoStep(step){
 const d=state.draft;if(step>d.step){for(let i=0;i<step;i++){const e=D.validateStep(d,i);if(e.length){d.step=i;showErrors(e);return;}}}
 d.step=step;state.errors=[];changed();render(true);if(step===D.LAST_STEP)await calculateFees();
}
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function registerPersisted(){
 const d=state.draft,previous={status:d.status,registration:d.registration};
 D.completeRegistration(d);changed();
 if(await persist(true)){state.dirty=false;return true;}
 d.status=previous.status;d.registration=previous.registration;return false;
}
function paymentDialog(){
 const d=state.draft,total=d.fee.items.reduce((s,i)=>s+i.fils,0);
 openDialog(U.modal('محاكاة الدفع',U.notice('لا توجد عملية دفع فعلية، ولن تُطلب منك أي بيانات بطاقة.','warn')+'<div class="fee-total"><span>المبلغ التجريبي</span><strong><bdi>'+D.money(total)+'</bdi> <small>د.ب</small></strong></div><p class="help-text">يمكن تغيير نتيجة العملية من إعدادات التجربة.</p>',U.btn('إلغاء الدفع','cancel-payment','secondary')+U.btn('تنفيذ الدفع التجريبي','confirm-payment','primary','card')));
}
async function finalAction(){
 const d=state.draft,errors=D.validateFinal(d);
 if(errors.length){const first=errors[0];d.step=first.step;showErrors(errors);return;}
 const action=D.finalAction(d.fee,d);
 if(action==='fee-request'){
  await busyWork(async()=>{
   D.submitFeeRequest(d);state.version++;
   if(!(await persist(true))){d.feeRequestStatus='';return;}
   state.dirty=false;state.screen='file';toast((d.feeRequest==='deferral'?'قُدم طلب التأجيل':'قُدم طلب الإعفاء')+' وحُفظت الدعوى كمسودة لحين البت فيه.');
  });
  return;
 }
 if(action==='pay'){if(D.canStartPayment(d))paymentDialog();else{state.screen='result';render(true);}return;}
 if(action==='prepare'){
  await busyWork(async()=>{
   D.issuePreparation(d);state.version++;
   if(!(await persist(true))){d.status='draft';d.preparation=null;return;}
   state.screen='result';state.dirty=false;toast('اكتملت الدعوى وصدر رقم الإعداد '+d.preparation.number+'.');
  });
  return;
 }
 await busyWork(async()=>{
  if(!(await persist(true)))return;
  if(!(await registerPersisted())){render();return;}
  state.screen='result';state.dirty=false;render(true);
 });
}
async function pay(){
 const d=state.draft;
 if(!D.canStartPayment(d))return;
 // Persist a pending attempt before simulating the external service.
 await busyWork(async()=>{
  d.payment={status:'pending',id:D.uid('SIM-PAY')};
  if(!(await persist(true))){d.payment={status:'none',id:''};closeDialog();return;}
  closeDialog();state.screen='result';render(true);await delay(650);
  if(d.demo.payment==='failure'){
   d.payment.status='failed';d.step=D.LAST_STEP;d.ack=false;state.screen='wizard';changed();await persist(true);render(true);toast('لم تنجح محاكاة الدفع. يمكنك المحاولة مجددًا.',true);return;
  }
  if(d.demo.payment==='pending'){await persist(true);render();return;}
  d.payment.status='paid';
  if(!(await persist(true))){render();return;}
  if(d.demo.payment!=='registration')await registerPersisted();
  render(true);
 });
}
async function checkPayment(){
 await busyWork(async()=>{
  await delay(450);const d=state.draft;
  // Reconciliation acts on the same payment id, never creates a new charge.
  d.payment.status='paid';
  if(await persist(true)){
   if(d.demo.payment!=='registration')await registerPersisted();
   render(true);toast('تم تحديث حالة العملية التجريبية نفسها.');
  }
 });
}
async function retryRegistration(){
 await busyWork(async()=>{
  const d=state.draft;await delay(350);
  if(await registerPersisted())render(true);
 });
}
function demoPdf(){
 const stream='BT /F1 18 Tf 50 740 Td (DEMO DOCUMENT - NOT FOR LEGAL USE) Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let text='%PDF-1.4\n',offsets=[0];
 objects.forEach((o,i)=>{offsets.push(text.length);text+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
 const start=text.length;text+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF';
 return new Blob([text],{type:'application/pdf'});
}
async function fillDemo(){
 const d=state.draft;if(!d)return;
 closeDialog();
 const roles=C.routes[d.route].roles;
 if(d.step===0){
  const a=d.applicant;a.mobile='33334444';a.email='demo@example.com';a.confirmEmail='demo@example.com';a.government=C.governments[0];
  if(a.role==='agency'){
   if(a.agencyKind==='foreign'){a.agency='EXT-POA-77';a.otherAgency={type:a.otherAgency?.type||'external',issuer:'كاتب عدل تجريبي',date:'2026-01-15'};}
   else{a.agency='DEMO-POA-001';a.agencyCheck=D.lookupAgency('DEMO-POA-001',d.route);D.setPrincipals(d,[a.agencyCheck.principals[0].identity]);}
  }
  if(d.route!=='initial'&&!d.direct&&d.reference.status==='verified'){d.caseType=d.caseType||D.caseTypeOptions(d)[0]||'';}// keep the case the user picked
  else if(d.route!=='initial'&&!d.direct){
   d.reference.number=d.route==='appeal'?'01/2026/01001/1':'02/2026/02001/1';
   const r=D.lookupReference(d.route,d.reference.number,d.demo.reference);d.reference={...d.reference,...r,judgment:r.status==='verified'?'J-01':''};
   if(r.status==='verified'){d.reference.number=r.data.number;d.topic.main=r.data.topic;D.syncCaseParties(d,r.data);d.subtopics=D.defaultChallengeRequests(d);}
   d.caseType=D.caseTypeOptions(d)[0]||'';
  }else if(d.route==='initial'){
   d.caseType=d.caseType||'مدنية';
   if(!d.parties.some(p=>p.role===roles[1]))d.parties.push(D.linkedParty?D.linkedParty('company','DEMO-CR-001',{role:roles[1],mobile:'17000001'}):{...D.party(),id:D.uid('PARTY'),identityType:'company',identity:'DEMO-CR-001',name:'شركة المثال التجريبية',mobile:'17000001',role:roles[1],lookup:{status:'verified',source:'السجلات التجارية'}});
  }else if(!d.parties.some(p=>p.role===roles[1]))d.parties.push({...D.party(),id:D.uid('PARTY'),identityType:'government',identity:'GOV-01',name:'أمانة العاصمة',email:'gov@example.com',role:roles[1]});
  D.ensureApplicantParty(d);
  if(a.role!=='self'&&!d.parties.some(p=>p.role===roles[0]))d.parties.push({...D.party(),id:D.uid('PARTY'),identityType:'personal',identity:'DEMO-ID-002',name:'مريم يوسف علي السعيد',lookup:{status:'verified',source:'الإحصاء',identity:'DEMO-ID-002'},nationality:'بحريني',gender:'أنثى',mobile:'36660000',role:roles[0]});
  for(const p of d.parties)if(!p.role)p.role=p.isApplicant?roles[0]:roles[1];
  d.partyEditor=D.party();
 }else if(d.step===1){
  if(d.route==='initial'){
   if(!d.topic.main)d.topic.main=D.topicOptions(d)[0]?.id||'civil';
   const sample={P:['12000.000'],partition:{val1:'40000',val2:'50000'},ownership:{val1:'80000',val2:'90000'},rent12:{rent:'300'},percent1:{amount:'15000'}};
   d.subtopics=D.subOptions(d).filter((o,i)=>i<2).map(o=>({...D.subEditor(),id:D.uid('SUB'),name:o.name,amount:o.kind==='P'?(o.name.includes('ضرر')?'250.000':'1200.000'):'',inputs:{...D.subEditor().inputs,...(o.kind==='S'?sample[o.formula]:{})},reason:'سبب تجريبي للطلب: '+o.name+'.'}));
  }else{
   if(!d.subtopics.length)d.subtopics=D.defaultChallengeRequests(d);
   for(const s of d.subtopics)if(!s.reason)s.reason='أسباب الطعن التجريبية: مخالفة الحكم للقانون والخطأ في تطبيقه.';
  }
  d.subEditor=D.subEditor();D.invalidate(d,'court');
 }else if(d.step===2){
  const blob=demoPdf();
  for(const doc of D.docsFor(d).filter(x=>x.required))if(!d.files.some(f=>f.category===doc.id))d.files.push({id:D.uid('FILE'),category:doc.id,name:'demo-'+doc.id+'.pdf',size:blob.size,type:'application/pdf',blob});
  d.session='onsite';
 }
 changed();state.errors=[];render();toast('أضيفت بيانات تجريبية للخطوة الحالية.');
}
async function applyDemo(){
 const values={};modal.querySelectorAll('[data-bind^="demo."]').forEach(el=>{values[el.dataset.bind.split('.')[1]]=el.value;});
 if(!D.validDemoDate(values.asOfDate)){toast('اختر تاريخًا صحيحًا للمحاكاة.',true);return;}
 const d=state.draft;state.demoDefaults={...values};closeDialog();
 if(d&&state.screen==='wizard'){
  const previous=d.demo;d.demo=values;
  if(previous.court!==values.court)D.invalidate(d,'court');
  if(previous.reference!==values.reference&&d.route!=='initial'){D.clearReference(d);d.step=0;}
  if((previous.mapping||'configured')!==values.mapping&&d.route!=='initial'){if(!D.caseTypeOptions(d).includes(d.caseType))d.caseType='';D.invalidate(d,'court');d.step=0;}
  if(previous.fee!==values.fee||previous.asOfDate!==values.asOfDate)D.invalidate(d);
  changed();render();if(d.step===D.LAST_STEP)await calculateFees();
 }
 render();toast('تم تطبيق إعدادات التجربة.');
}
const handlers={
 'new':()=>openDialog(U.routeModal()),
 'stat-detail':el=>openDialog(U.statDetailModal(el.dataset.kind,state.items)),
 'approve-fee-request':()=>busyWork(async()=>{const d=state.draft;await delay(300);D.decideFeeRequest(d,true);state.version++;if(await persist(true)){state.dirty=false;state.screen='result';toast('قُبل الطلب وقُيدت الدعوى (محاكاة).');}}),
 'reject-fee-request':()=>busyWork(async()=>{const d=state.draft;D.decideFeeRequest(d,false);d.ack=false;state.version++;if(await persist(true)){state.dirty=false;toast('رُفض الطلب (محاكاة). يمكنك استكمال الدعوى وسداد الرسوم.',true);}}),
 'complete-request':()=>{openDialog(U.preparationModal());document.getElementById('prep-number')?.focus();},
 'inquiry-link':()=>{if(C.links.inquiry)window.open(C.links.inquiry,'_blank','noopener');else toast('رابط صفحة الاستعلامات العدلية لم يُزوَّد بعد. سيُضاف عند توفره.');},
 'pick-case':el=>{const d=state.draft;d.reference.number=el.dataset.number;lookup(el.dataset.judgment);},
 'statement':async el=>{let d=state.draft;if(el.dataset.id&&d?.id!==el.dataset.id){d=await Store.get(el.dataset.id);if(!d){toast('الملف غير متاح.',true);return;}D.migrateDraft(d);state.draft=d;}state.statementFrom=state.screen;state.screen='statement';render(true);},
 'statement-back':()=>{state.screen=state.statementFrom&&state.statementFrom!=='statement'?state.statementFrom:'result';render(true);},
 'statement-download':()=>{const d=state.draft,doc=document.getElementById('statement-doc');if(!doc)return;const css=[...document.styleSheets].flatMap(sh=>{try{return [...sh.cssRules].map(r=>r.cssText).filter(t=>t.includes('.statement'));}catch(e){return [];}}).join('\n');download(new Blob(['<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>لائحة الدعوى '+D.caseNumber(d)+'</title><style>body{font-family:Tahoma,Arial,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;line-height:1.9}'+css+'</style></head><body>'+doc.outerHTML+'</body></html>'],{type:'text/html'}),'statement-'+D.caseNumber(d).replace(/\//g,'-')+'.html');toast('حُفظت لائحة الدعوى.');},
 'choose-route':el=>create(el.dataset.route),
 'home':goHome,'reload-home':home,
 'view-case':el=>{const record=C.cases.find(c=>c.number===el.dataset.number);if(record){state.caseRecord=record;state.screen='case';render(true);}},
 'resume':el=>resume(el.dataset.id),
 'view-file':async el=>{const d=await Store.get(el.dataset.id);if(!d){toast('الملف غير متاح.',true);return;}D.migrateDraft(d);state.amend=null;state.draft=d;state.dirty=false;state.screen='file';render(true);},
 'close-modal':closeDialog,
 'confirm-action':()=>{const f=confirmCallback;confirmCallback=null;closeDialog();f?.();},
 'guide':()=>openDialog(U.guideModal()),
 'demo':()=>openDialog(U.demoModal(state.screen==='wizard'?state.draft:null,state.demoDefaults)),
 'apply-demo':()=>busyWork(applyDemo),'fill-demo':fillDemo,
 'discard-home':()=>{state.dirty=false;closeDialog();home();},
 'delete-draft':el=>confirmDialog('حذف المسودة','سيتم حذف المسودة ومرفقاتها من هذا المتصفح. لا يمكن التراجع عن الحذف.',async()=>{await Store.remove(el.dataset.id);await home();toast('حُذفت المسودة.');},'حذف المسودة'),
 'save':()=>busyWork(async()=>{if(await persist())render();}),
 'save-exit':()=>busyWork(async()=>{if(await persist()){closeDialog();await home();}}),
 'save-copy':()=>busyWork(async()=>{state.draft.id=D.uid('DRAFT');delete state.draft.caseNumber;state.draft.caseNumber=D.caseNumber(state.draft);state.draft.revision=0;state.draft.updatedAt=null;closeDialog();if(await persist())render();}),
 'lookup':lookup,'lookup-party':lookupParty,'verify-agency':verifyAgency,
 'find-preparation':findPreparation,'settle-preparation':settlePreparation,
 'amend':el=>openAmend(el.dataset.id),'amend-submit':submitAmend,
 'amend-add':()=>{const sel=document.getElementById(U.fieldId('amend.new'));const name=sel?.value;if(!name){toast('اختر الطلب الفرعي المراد إضافته.',true);return;}state.amend.rows.push({name,amount:'0.000',original:'0',added:true});render();document.getElementById('amend-'+(state.amend.rows.length-1))?.focus();},
 'amend-remove':el=>{state.amend.rows.splice(Number(el.dataset.index),1);render();},'save-topic':saveTopic,
 'retry-courts':()=>busyWork(fetchCourts),
 'edit-topic':()=>{D.invalidate(state.draft,'court');changed();render();},
 'add-subtopic':addSubtopic,
 'cancel-subtopic':()=>{state.draft.subEditor=D.subEditor();changed();state.errors=[];render();},
 'edit-subtopic':el=>{state.draft.subEditor={...D.subEditor(),...structuredClone(state.draft.subtopics.find(x=>x.id===el.dataset.id))};render();document.getElementById(U.fieldId('subEditor.name'))?.focus();},
 'delete-subtopic':el=>confirmDialog('حذف الطلب الفرعي','سيعاد تحديد المحكمة والرسوم بعد حذف هذا الطلب.',()=>{state.draft.subtopics=state.draft.subtopics.filter(x=>x.id!==el.dataset.id);if(state.draft.subEditor.id===el.dataset.id)state.draft.subEditor=D.subEditor();D.invalidate(state.draft,'court');changed();render();},'حذف الطلب'),
 'add-party':addParty,
 'open-party':()=>{state.draft.partyEditor=D.party();openPartyModal();document.getElementById(U.fieldId('partyEditor.identity'))?.focus();},
 'cancel-party':()=>{closeDialog();},
 'edit-party':el=>{state.draft.partyEditor=structuredClone(state.draft.parties.find(p=>p.id===el.dataset.id));openPartyModal();document.getElementById(U.fieldId('partyEditor.role'))?.focus();},
 'delete-party':el=>confirmDialog('حذف الطرف','هل تريد إزالة هذا الطرف من الطلب؟',()=>{state.draft.parties=state.draft.parties.filter(p=>p.id!==el.dataset.id);D.invalidate(state.draft);changed();render();},'حذف الطرف'),
 'applicant-party-unused':()=>{const d=state.draft,a=d.applicant;d.partyEditor={...D.party(),identityType:'personal',identity:a.personalId,role:C.routes[d.route].roles[0],lookup:D.lookupPartyIdentity('personal',a.personalId)};changed();render();},
 'upload':el=>document.getElementById('upload-'+el.dataset.category)?.click(),
 'download-file':el=>{const f=state.draft.files.find(f=>f.id===el.dataset.id);if(f)download(f.blob,f.name);},
 'delete-file':el=>confirmDialog('حذف المرفق','هل تريد حذف هذا الملف من الطلب؟',()=>{state.draft.files=state.draft.files.filter(f=>f.id!==el.dataset.id);D.invalidate(state.draft);changed();render();},'حذف المرفق'),
 'next':next,
 'back':()=>state.draft.step===0?goHome():gotoStep(state.draft.step-1),
 'step':el=>gotoStep(Number(el.dataset.step)),
 'edit-step':el=>gotoStep(Number(el.dataset.step)),
 'calculate-fees':()=>busyWork(calculateFees),
 'final':finalAction,
 'cancel-payment':()=>{closeDialog();toast('أُلغيت محاكاة الدفع. طلبك محفوظ.');},
 'confirm-payment':pay,'check-payment':checkPayment,'retry-registration':retryRegistration,
 'print':()=>window.print(),
 'receipt':()=>{const d=state.draft;const text=['إيصال تجريبي — ليس مستندًا رسميًا','رقم القيد: '+D.caseNumber(d),...(d.preparation?['رقم الإعداد: '+d.preparation.number]:[]),...(d.payment.status==='deferred'?['الرسم: مؤجل بقرار (محاكاة)']:[]),'رقم القضية: '+D.caseNumber(d),'المسار: '+C.routes[d.route].label,'التاريخ: '+d.registration.date,'المبلغ التجريبي: '+D.money(d.fee.items.reduce((s,x)=>s+x.fils,0))+' د.ب','لم يتم تقديم دعوى أو سداد رسوم فعلية.'].join('\n');download(new Blob(['\uFEFF'+text],{type:'text/plain;charset=utf-8'}),'demo-receipt.txt');},
 'focus-error':async el=>{const step=el.dataset.step;if(step!==''&&Number(step)!==state.draft.step){state.draft.step=Number(step);render(true);}const target=document.getElementById(U.fieldId(el.dataset.field))||(el.dataset.field==='topic.courtId'?document.getElementById('court-result'):null);target?.focus();target?.scrollIntoView({block:'center',behavior:'smooth'});}
};
document.addEventListener('click',async event=>{
 const el=event.target.closest('[data-action]');if(!el)return;
 if(el.tagName==='A'&&!el.getAttribute('href')?.startsWith('#file?'))event.preventDefault();
 if(state.busy&&el.dataset.action!=='close-modal')return;
 if(modal.open&&modal.contains(el)&&['resume','view-file','statement'].includes(el.dataset.action))closeDialog();
 const handler=handlers[el.dataset.action];if(!handler)return;
 try{await handler(el);}catch(e){toast(e.message||'حدث خطأ في التجربة. يرجى إعادة المحاولة.',true);console.error(e);}
});
window.addEventListener('beforeunload',event=>{if(state.dirty){event.preventDefault();event.returnValue='';}});
modal.addEventListener('click',event=>{if(event.target===modal)closeDialog();});
async function openFilingLink(){
 if(!location.hash.startsWith('#file?'))return;
 if(state.busy){toast('انتظر اكتمال العملية الحالية، ثم افتح رابط التقديم.',true);return;}
 const hash=location.hash;history.replaceState(null,'',location.href.split('#')[0]);
 try{
  const link=D.parseFilingLink(hash);
  const draft=D.createLinkedDraft(link.route,link.number,link.judgment,state.demoDefaults);
  await busyWork(async()=>{
   if(state.dirty&&state.draft&&!(await persist(true)))return;
   state.draft=draft;state.screen='wizard';state.errors=[];state.dirty=true;state.version++;
   await persist(true);render(true);toast('تم تجهيز طلب الطعن ببيانات القضية والحكم المختارين.');
  });
 }catch(error){openDialog(U.modal('تعذر بدء طلب الطعن',U.notice(D.escape(error.message),'error'),U.btn('العودة للمراجعة','close-modal','primary')));}
}
window.addEventListener('hashchange',openFilingLink);
home().then(openFilingLink);
})();
