(function(root){
'use strict';
const C=root.LawsuitData,D=root.LawsuitDomain,esc=D.escape;
const paths={
 plus:'M12 5v14M5 12h14',chevron:'m14 6-6 6 6 6',left:'M19 12H5m6-6-6 6 6 6',right:'M5 12h14m-6-6 6 6-6 6',check:'m5 12 4 4L19 6',
 file:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Zm0 0v6h6M8 13h8M8 17h5',
 layers:'m12 3 10 5-10 5L2 8Zm-9 9 9 5 9-5M3 17l9 5 9-5',
 scale:'M12 3v18M7 21h10M3 7h18M6 7l-4 8h8L6 7Zm12 0-4 8h8l-4-8Z',
 save:'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2ZM7 3v6h10V3M7 21v-8h10v8',
 search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 folder:'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
 edit:'m16 3 5 5-12 12H4v-5ZM14 5l5 5',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 info:'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 user:'M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 users:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 3a4 4 0 0 1 0 8M22 21v-2a5 5 0 0 0-3-4.6',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',
 close:'m6 6 12 12M6 18 18 6',
 card:'M2 8h20M2 5h20v14H2ZM6 14h3',
 building:'M3 21h18M5 21V9h14v12M3 9l9-6 9 6ZM9 12v6M15 12v6',
 download:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
 print:'M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6Z',
 shield:'M12 3 3 7v5c0 5 9 10 9 10s9-5 9-10V7Zm-5 9 3 3 7-7',
 refresh:'M20 7V3l-3 3A8 8 0 0 0 4 10M4 17v4l3-3a8 8 0 0 0 13-4'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.file)+'"/></svg>';}
function btn(label,action,style='secondary',ico='',attrs=''){return '<button type="button" class="btn '+style+'" data-action="'+action+'" '+attrs+'>'+ (ico?icon(ico):'')+label+'</button>';}
const fieldId=path=>'field-'+path.replaceAll('.','-');
let errors=[];
function input(label,path,value,options={}){
 const id=fieldId(path),err=errors.find(e=>e.field===path);
 return '<div class="field '+(options.full?'full':'')+'"><label for="'+id+'">'+label+(options.required?'<span class="req" aria-hidden="true">*</span>':'')+'</label><input id="'+id+'" data-bind="'+path+'" type="'+(options.type||'text')+'" value="'+esc(value)+'" '+(options.required?'aria-required="true" ':'')+(options.readonly?'readonly ':'')+(options.ltr?'dir="ltr" ':'')+(options.list?'list="list-'+id+'" ':'')+(options.placeholder?'placeholder="'+esc(options.placeholder)+'" ':'')+(options.inputmode?'inputmode="'+options.inputmode+'" ':'')+'class="'+(err?'invalid':'')+'" '+(err?'aria-invalid="true" aria-describedby="error-'+id+'"':'')+' autocomplete="'+(options.autocomplete||'off')+'">'+(options.list?'<datalist id="list-'+id+'">'+options.list.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>':'')+(options.help?'<small>'+options.help+'</small>':'')+(err?'<p class="field-error" id="error-'+id+'">'+esc(err.message)+'</p>':'')+'</div>';
}
function select(label,path,value,options,required=false,full=false,disabled=false){
 const id=fieldId(path),err=errors.find(e=>e.field===path);
 return '<div class="field '+(full?'full':'')+'"><label for="'+id+'">'+label+(required?'<span class="req" aria-hidden="true">*</span>':'')+'</label><select id="'+id+'" data-bind="'+path+'" '+(disabled?'disabled ':'')+(required?'aria-required="true" ':'')+(err?'class="invalid" aria-invalid="true" aria-describedby="error-'+id+'"':'')+'><option value="">اختر من القائمة</option>'+options.map(x=>{const v=typeof x==='string'?x:x.id,l=typeof x==='string'?x:x.label;return '<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(l)+'</option>';}).join('')+'</select>'+(err?'<p class="field-error" id="error-'+id+'">'+esc(err.message)+'</p>':'')+'</div>';
}
// V2.4.5: searchable list. A hidden <select data-bind> keeps the value; the text box only searches.
function combo(label,path,value,options,{required=false,full=false,placeholder='ابحث بالاسم أو الرقم',showId=false,help=''}={}){
 const id=fieldId(path),err=errors.find(e=>e.field===path);
 const items=options.map(x=>{const v=typeof x==='string'?x:x.id,l=typeof x==='string'?x:x.label;return {v,l,text:showId?l+' — '+v:l};});
 const current=items.find(x=>x.v===value);
 return '<div class="field combo '+(full?'full':'')+'" data-combo><label for="'+id+'">'+label+(required?'<span class="req" aria-hidden="true">*</span>':'')+'</label>'+
 '<select id="'+id+'-value" data-bind="'+path+'" hidden tabindex="-1" aria-hidden="true"><option value=""></option>'+items.map(x=>'<option value="'+esc(x.v)+'" data-text="'+esc(x.text)+'" '+(x.v===value?'selected':'')+'>'+esc(x.text)+'</option>').join('')+'</select>'+
 '<div class="combo-box">'+icon('search')+'<input id="'+id+'" class="combo-input'+(err?' invalid':'')+'" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+id+'-list" value="'+esc(current?.text||'')+'" placeholder="'+esc(placeholder)+'" autocomplete="off" '+(required?'aria-required="true" ':'')+(err?'aria-invalid="true" aria-describedby="error-'+id+'"':'')+'></div>'+
 '<ul id="'+id+'-list" class="combo-list" role="listbox" hidden>'+items.map((x,i)=>'<li id="'+id+'-opt-'+i+'" role="option" data-combo-value="'+esc(x.v)+'" data-search="'+esc(x.l+' '+x.v)+'" aria-selected="'+(x.v===value)+'">'+esc(x.l)+(showId?'<bdi>'+esc(x.v)+'</bdi>':'')+'</li>').join('')+'<li class="combo-empty" hidden>لا توجد نتائج مطابقة</li></ul>'+
 (help?'<small>'+help+'</small>':'')+(err?'<p class="field-error" id="error-'+id+'">'+esc(err.message)+'</p>':'')+'</div>';
}
function radio(label,path,value,options,required=false){
 return '<fieldset class="radio-group full" id="'+fieldId(path)+'"><legend class="field-label">'+label+(required?'<span class="req">*</span>':'')+'</legend>'+options.map(x=>'<label class="radio-option"><input type="radio" name="'+path+'" data-bind="'+path+'" value="'+x.id+'" '+(value===x.id?'checked':'')+'>'+x.label+'</label>').join('')+'</fieldset>';
}
function notice(text,type='info'){return '<div class="notice '+type+'">'+icon(type==='success'?'check':'info')+'<div>'+text+'</div></div>';}
function address(a,prefix){
 const local=a.location==='local';
 return radio('العنوان',prefix+'.location',a.location,[{id:'local',label:'داخل البحرين'},{id:'foreign',label:'خارج البحرين'}],true)+'<div class="address-grid '+(!local?'foreign':'')+'">'+(local?
 input('شقة',prefix+'.flat',a.flat)+input('مبنى',prefix+'.building',a.building,{required:true})+select('ألفا',prefix+'.alpha',a.alpha,['A','B','C','N'])+input('طريق',prefix+'.road',a.road,{required:true})+input('مجمع',prefix+'.block',a.block,{required:true}):
 input('الدولة',prefix+'.country',a.country,{required:true})+input('المدينة',prefix+'.city',a.city,{required:true})+input('العنوان التفصيلي',prefix+'.detail',a.detail,{required:true,full:true}))+'</div>';
}
function addr(a){return a.location==='local'?[a.flat&&'شقة '+a.flat,a.building&&'مبنى '+a.building,a.alpha,a.road&&'طريق '+a.road,a.block&&'مجمع '+a.block].filter(Boolean).join('، '):[a.country,a.city,a.detail].filter(Boolean).join('، ');}
const topicLabel=d=>C.topics.find(t=>t.id===d.topic.main)?.label||'لم يحدد الموضوع بعد';
const date=s=>s?new Intl.DateTimeFormat('ar-BH-u-nu-latn',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(s)):'لم تحفظ بعد';
function listData(items){return '<dl class="data-list">'+items.map(([k,v])=>'<div><dt>'+k+'</dt><dd><bdi dir="'+(/^[+\dA-Za-z]/.test(String(v))?'ltr':'auto')+'">'+esc(v||'—')+'</bdi></dd></div>').join('')+'</dl>';}
function errorSummary(list){return list.length?'<div class="error-summary" role="alert" tabindex="-1" id="error-summary"><strong>يرجى مراجعة البيانات التالية</strong><ul>'+list.map(e=>'<li><button data-action="focus-error" data-field="'+e.field+'" data-step="'+(e.step??'')+'">'+esc(e.message)+'</button></li>').join('')+'</ul></div>':'';}
function breadcrumb(current){return '<div class="breadcrumb"><button data-action="home">الخدمات العدلية</button>'+icon('chevron')+'<button data-action="home">رفع الدعاوى</button>'+(current?icon('chevron')+'<span>'+current+'</span>':'')+'</div>';}
function caseFlags(c){return (c.internal?'<span class="badge amber flag">كانت تقيد داخليًا</span>':'')+(c.pending?'<span class="badge amber flag">دعوى غير محسومة</span>':'');}
function statusLabel(d){return d.feeRequestStatus==='submitted'&&d.status==='draft'?(d.feeRequest==='deferral'?'بانتظار البت في طلب التأجيل':'بانتظار البت في طلب الإعفاء'):d.status==='cancelled'?'ملغاة تلقائيًا':d.status==='registered'?(d.payment?.status==='deferred'?'مسجلة · الرسم مؤجل':d.payment?.status==='exempted'?'مسجلة · معفاة من الرسوم':'مسجلة'):d.status==='prepared'?'بانتظار السداد برقم الإعداد':d.payment.status==='pending'?'الدفع معلق':d.payment.status==='paid'?'بانتظار التسجيل':'غير مستكملة';}
function statusTone(d){return d.status==='registered'?'green':d.status==='cancelled'?'rose':'amber';}
function draftRows(items){
 return items.map(d=>`<tr><td data-label="رقم القضية"><strong class="ltr">${esc(D.caseNumber(d))}</strong></td><td data-label="النوع">${esc(d.caseType||'غير محدد')}<small>${C.routes[d.route].label}</small></td><td data-label="المحكمة">${esc(d.topic.courts.find(c=>c.id===d.topic.courtId)?.name||'—')}</td><td data-label="الحالة"><span class="badge ${statusTone(d)}">${statusLabel(d)}</span>${d.cancelReason?'<small>'+esc(d.cancelReason)+'</small>':''}</td><td data-label="الإجراء"><div class="actions">${btn('التفاصيل','view-file','secondary small','file','data-id="'+esc(d.id)+'"')}${d.status==='registered'?btn('لائحة الدعوى','statement','soft small','print','data-id="'+esc(d.id)+'"'):''}${d.status==='cancelled'?'<button class="icon-button" data-action="delete-draft" data-id="'+esc(d.id)+'" aria-label="حذف">'+icon('trash')+'</button>':''}</div></td></tr>`).join('')||'<tr><td colspan="5"><div class="empty"><p>لا توجد دعاوى في هذا القسم.</p></div></td></tr>';
}
function draftPage(d){
 return breadcrumb('تفاصيل القضية')+'<div class="page-head"><div><p class="eyebrow">ملف محفوظ على هذا المتصفح</p><h1 id="step-heading" tabindex="-1">تفاصيل القضية</h1></div><div class="actions">'+btn('العودة إلى الرئيسية','home','secondary','right')+(d.status==='cancelled'||D.isLocked(d)?'':btn(d.status==='registered'?'عرض النتيجة':'طلب استكمال','resume','primary','','data-id="'+esc(d.id)+'"'))+'</div></div><section class="panel case-overview">'+listData([['رقم القضية',D.caseNumber(d)],['نوع الدعوى',d.caseType],['المسار',C.routes[d.route].label],['المحكمة',d.topic.courts.find(c=>c.id===d.topic.courtId)?.name],['الموضوع الرئيسي',topicLabel(d)],['آخر حفظ',date(d.updatedAt)],['مقدم الطلب',d.applicant.name],['حالة الملف',statusLabel(d)],...(d.preparation?[['رقم الإعداد',d.preparation.number]]:[])])+'</section>'+(D.isLocked(d)?'<section class="panel case-overview">'+notice('<b>'+statusLabel(d)+'.</b> الطلب محفوظ كمسودة ولا يمكن التعديل عليه. تُقيد الدعوى تلقائيًا عند قبول الطلب.','warn')+'<div class="actions">'+btn('محاكاة قبول الطلب','approve-fee-request','primary','check','data-id="'+esc(d.id)+'"')+btn('محاكاة رفض الطلب','reject-fee-request','secondary','close','data-id="'+esc(d.id)+'"')+'</div></section>':'')+'<section class="panel case-overview"><div class="review-title"><h2>المواضيع الفرعية</h2>'+(d.status==='registered'?btn('لائحة الدعوى','statement','secondary small','file','data-id="'+esc(d.id)+'"'):'')+(d.status==='registered'&&d.route==='initial'?btn('تقديم لائحة تعديل الطلبات','amend','primary small','edit','data-id="'+esc(d.id)+'"'):'')+'</div>'+subtopicTable(d,false)+amendmentHistory(d)+'</section><section class="panel case-overview"><h2>أطراف القضية</h2>'+(d.parties.length?partyTable(d,false):'<p>لم تضف أطراف بعد.</p>')+'</section>';
}

function amendmentHistory(d){
 if(!d.amendments?.length)return '';
 return '<h3 class="subheading">لوائح تعديل الطلبات المقدمة</h3><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>إجمالي الطلبات قبل</th><th>إجمالي الطلبات بعد</th><th>الرسم المسدد (د.ب)</th></tr></thead><tbody>'+d.amendments.map(a=>'<tr><td>'+date(a.date)+'</td><td><bdi>'+D.money(D.claimTotal(a.before))+'</bdi></td><td><bdi>'+D.money(D.claimTotal(a.after))+'</bdi></td><td><bdi>'+D.money(a.total)+'</bdi></td></tr>').join('')+'</tbody></table></div>';
}
function amendPage(d,editor,errorList=[]){
 errors=errorList;
 const t=C.topics.find(x=>x.id===d.topic.main),quote=D.amendmentQuote(d,editor.rows.filter(r=>D.toFils(r.amount)!==null)),used=editor.rows.map(r=>r.name);
 const rows=editor.rows.map((r,i)=>'<tr><td><span class="request-index">'+(i+1)+'</span>'+esc(r.name)+(r.added?' <span class="badge green">جديد</span>':'')+'</td><td><bdi>'+D.money(D.toFils(r.original??'0')||0)+'</bdi></td><td><input class="amend-amount '+(D.toFils(r.amount)===null?'invalid':'')+'" id="amend-'+i+'" data-amend="'+i+'" dir="ltr" inputmode="decimal" value="'+esc(r.amount)+'" aria-label="المبلغ المعدل لـ '+esc(r.name)+'"></td><td>'+(r.added?'<button class="icon-button" data-action="amend-remove" data-index="'+i+'" aria-label="إزالة '+esc(r.name)+'">'+icon('trash')+'</button>':'')+'</td></tr>').join('');
 const free=(t?.sub||[]).filter(x=>!used.includes(x));
 return breadcrumb('لائحة تعديل الطلبات')+'<div class="page-head"><div><p class="eyebrow">'+esc(D.caseNumber(d))+' · '+esc(topicLabel(d))+'</p><h1 id="step-heading" tabindex="-1">لائحة تقديم طلبات (تعديل الطلبات)</h1><p>عدّل مبالغ الطلبات أو أضف طلبًا فرعيًا؛ يُعاد احتساب الرسم تلقائيًا على المبالغ المعدلة.</p></div>'+btn('إلغاء','view-file','secondary','right','data-id="'+esc(d.id)+'"')+'</div><section class="panel form-card">'+errorSummary(errorList)+'<div class="table-wrap"><table><thead><tr><th>الطلب الفرعي</th><th>المبلغ الحالي (د.ب)</th><th>المبلغ المعدل (د.ب)</th><th></th></tr></thead><tbody id="amend-rows">'+rows+'</tbody></table></div>'+
 (free.length?'<div class="form-grid amend-add">'+select('إضافة طلب فرعي','amend.new',editor.newName||'',free)+'<div class="field"><label>&nbsp;</label>'+btn('إضافة إلى اللائحة','amend-add','secondary small','plus')+'</div></div>':'')+
 '<div id="amend-quote">'+amendQuoteView(d,quote)+'</div><div class="bottom-actions"><span class="spacer"></span>'+btn(quote.total>0?'دفع الرسم وتقديم اللائحة':'تقديم اللائحة','amend-submit','primary',quote.total>0?'card':'check')+'</div></section>';
}
function amendQuoteView(d,q){
 return '<div class="review-section"><div class="review-title"><h3>الرسم المحتسب تلقائيًا</h3><span class="badge amber">قاعدة قابلة للتهيئة</span></div>'+listData([['قاعدة الرسم',q.after.label],['إجمالي الطلبات قبل التعديل',D.money(q.before.basis)+' د.ب'],['إجمالي الطلبات بعد التعديل',D.money(q.after.basis)+' د.ب'],['الرسم الأساسي قبل',D.money(q.before.fils)+' د.ب'],['الرسم الأساسي بعد',D.money(q.after.fils)+' د.ب']])+'<div class="table-wrap"><table><tbody>'+q.items.map(i=>'<tr><td>'+esc(i.label)+'</td><td><bdi>'+D.money(i.fils)+'</bdi></td></tr>').join('')+'</tbody></table></div><div class="fee-total"><span>المستحق لتقديم اللائحة</span><span><strong><bdi id="amend-total">'+D.money(q.total)+'</bdi></strong> <small>د.ب</small></span></div>'+(q.refundNote?notice(esc(q.refundNote),'warn'):'')+'</div>';
}
function preparationPanel(){
 return '<section class="panel prep-panel" aria-labelledby="prep-title"><div class="panel-head"><div><h2 id="prep-title">استكمال طلب برقم الإعداد</h2><p class="help-text">للسداد عبر السداد الموحد أو فواتير بنفت (ومنها الرسوم التي تتجاوز الحد الائتماني للبطاقة)، أو لاستكمال طلب تأجيل الرسم.</p></div></div><div class="lookup-row"><div class="field"><label for="prep-number">رقم الإعداد</label><input id="prep-number" dir="ltr" inputmode="numeric" placeholder="7xxxxxxxxx" autocomplete="off"></div>'+btn('بحث واستكمال','find-preparation','primary','search')+'</div></section>';
}
function dayLabel(value){return D.validDemoDate(value)?new Intl.DateTimeFormat('ar-BH-u-nu-latn',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z')):'غير متاح';}
function availabilityPanel(d){
 const a=D.appealAvailability(d),mapping=D.challengeMapping(d);
 if(a.allowed&&mapping.status!=='ready'){a.allowed=false;a.status='mapping';a.reason=mapping.message;}
 const tone=a.allowed?(a.status==='open'?'success':'warn'):a.status==='unselected'?'info':'error';
 const count=a.remainingDays===null?'—':a.remainingDays<0?'انتهت':a.remainingDays===0?'اليوم':a.remainingDays+' أيام';
 return '<div class="filing-availability '+tone+'" aria-live="polite"><div class="availability-heading">'+icon('clock')+'<strong>'+(a.late?'التقديم متاح بعد انتهاء المدة':a.allowed?'التقديم متاح':a.status==='unselected'?'اختر الحكم محل الطعن':'التقديم غير متاح')+'</strong><span class="badge">محاكاة</span></div><p>'+esc(a.reason)+'</p>'+(a.judgment?'<div class="deadline-data"><div><small>المدة المتبقية</small><strong>'+count+'</strong></div><div><small>آخر يوم للتقديم</small><strong>'+dayLabel(a.deadline)+'</strong></div></div>':'')+'<small class="simulation-note">الاحتساب بتاريخ '+dayLabel(a.asOf)+' في المحاكاة. المواعيد أمثلة وليست مددًا قانونية معتمدة.</small></div>';
}
function referenceDraft(record,judgment,demo){return {route:record.route,reference:{status:'verified',data:record,judgment},demo};}
function filingLink(record,judgment,label){
 const href='#file?route='+record.route+'&case='+encodeURIComponent(record.number)+'&judgment='+encodeURIComponent(judgment);
 return '<a class="btn primary small" href="'+esc(href)+'">'+label+icon('left')+'</a>';
}
function filingNotificationRows(demo,filters={}){
 const entries=D.filingNotifications(demo,filters);
 return entries.map(({record,judgment,availability:a})=>{
  const label=C.routes[record.route].label;
  return `<article class="filing-notification" data-case="${esc(record.number)}" data-judgment="${judgment.id}"><div class="notification-icon">${icon('clock')}</div><div class="notification-copy"><h3>${a.allowed?(a.status==='today'?'آخر يوم للتقديم':label+' متاح · متبقي '+a.remainingDays+' أيام'):'التقديم غير متاح'}</h3><p><bdi>${esc(record.number)}</bdi> · ${esc(judgment.label)}</p><small>${esc(a.reason)}</small></div><div class="notification-actions">${a.allowed?filingLink(record,judgment.id,'بدء '+label):'<span class="badge rose">'+(a.status==='expired'?'انتهت المدة':a.status==='unknown'?'المدة غير متاحة':'غير متاح')+'</span>'}${btn('تفاصيل القضية','view-case','secondary small','','data-number="'+esc(record.number)+'"')}</div></article>`;
 }).join('')||'<div class="empty"><h3>لا توجد إشعارات مطابقة</h3><p>غيّر النوع أو المدة المتبقية أو عبارة البحث.</p></div>';
}
function filingInbox(demo,filters={}){
 const opts=(items,value)=>items.map(([id,label])=>'<option value="'+id+'" '+(id===(value||'all')?'selected':'')+'>'+label+'</option>').join('');
 return `<section class="panel filing-panel" aria-labelledby="filing-inbox-title"><div class="panel-head"><div><h2 id="filing-inbox-title">إشعارات التقديم والقضايا المرتبطة</h2><p class="help-text">فرص التقديم المتاحة مرتبة حسب المدة المتبقية من الأقرب إلى الأبعد.</p></div><span class="badge amber">قضايا تجريبية</span></div><div class="filing-filters"><div class="field"><label for="filing-search">البحث في الإشعارات</label><input id="filing-search" type="search" placeholder="رقم القضية" value="${esc(filters.query||'')}"></div><div class="field"><label for="filing-route">نوع الإجراء</label><select id="filing-route">${opts([['all','جميع الأنواع'],['appeal','استئناف'],['cassation','تمييز']],filters.route)}</select></div><div class="field"><label for="filing-remaining">المدة المتبقية</label><select id="filing-remaining">${opts([['all','جميع المدد'],['0','ينتهي اليوم'],['3','خلال 3 أيام'],['7','خلال 7 أيام'],['available','التقديم متاح'],['expired','انتهت المدة'],['unavailable','غير متاح / مدة غير معروفة']],filters.remaining)}</select></div></div><div class="filing-inbox-grid"><div id="filing-notifications" class="filing-notifications">${filingNotificationRows(demo,filters)}</div><div class="linked-cases"><h3>القضايا المرتبطة</h3>${C.cases.map(c=>'<article><strong><bdi>'+esc(c.number)+'</bdi></strong><p>'+esc(c.court)+'</p><small>'+esc(c.state)+'</small>'+btn('عرض القضية والأحكام','view-case','secondary small','file','data-number="'+esc(c.number)+'"')+'</article>').join('')}</div></div><p class="inbox-footnote"><span id="filing-count" role="status">${D.filingNotifications(demo,filters).length} إشعار</span> · تاريخ المحاكاة: ${dayLabel(demo.asOfDate||C.demoRules.asOfDate)}</p></section>`;
}

function casePage(record,demo){
 return breadcrumb('تفاصيل القضية')+'<div class="page-head"><div><p class="eyebrow">قضية مرتبطة · بيانات تجريبية</p><h1 id="step-heading" tabindex="-1">تفاصيل القضية والأحكام</h1><p>اختر الحكم المتاح لبدء '+C.routes[record.route].label+' مرتبط بهذه القضية.</p></div>'+btn('العودة إلى الرئيسية','home','secondary','right')+'</div><section class="panel case-overview">'+listData([['رقم القضية',record.number],['نوع الدعوى',record.type],['المحكمة',record.court],['حالة القضية',record.state],['الدعوى الأصلية',record.original],['موضوع الطلب الرئيسي',topicLabel({topic:{main:record.topic}})]])+caseFlags(record)+(record.pending?notice('الدعوى لم تحسم بعد. يتاح الاستئناف المستقل فقط على القرارات والأحكام المحددة في سياسة الاستئناف (مثل الحكم بعدم الاختصاص والأحكام الوقتية).','info'):'')+(record.internal?notice('هذا النوع من الطعون كان يقيد داخليًا، وأصبح متاحًا للقيد الإلكتروني في هذه النسخة.','info'):'')+'</section><h2 class="case-judgments-title">الأحكام والإجراءات المتاحة</h2><div class="case-judgments">'+record.judgments.map(j=>{
 const d=referenceDraft(record,j.id,demo),a=D.appealAvailability(d);
 return '<article class="panel judgment-card"><h3>'+esc(j.label)+'</h3><p class="help-text">رقم الحكم: <bdi>'+j.id+'</bdi> · تاريخ الحكم: '+dayLabel(j.date)+'</p>'+availabilityPanel(d)+(a.allowed?filingLink(record,j.id,'بدء طلب '+C.routes[record.route].label):'<p class="help-text">يمكنك استعراض الحكم؛ بدء الطعن غير متاح لهذا السيناريو.</p>')+'</article>';
 }).join('')+'</div>';
}

function dashboard(items,storageError=''){
 const incomplete=items.filter(d=>!['registered','cancelled'].includes(d.status)).sort((a,b)=>(D.validity(a)?.remainingDays??99)-(D.validity(b)?.remainingDays??99));
 const registered=items.filter(d=>d.status==='registered'),cancelled=items.filter(d=>d.status==='cancelled'),awaiting=incomplete.filter(d=>d.status==='prepared').length;
 const V=C.validity;
 return '<section class="hero"><div class="hero-inner"><div class="hero-copy"><p class="hero-kicker">الخدمات العدلية الإلكترونية</p><h1>رفع الدعاوى القضائية</h1><p class="hero-sub">ابتدائي · استئناف · تمييز</p><p>قدّم دعواك أو طعنك إلكترونيًا، واستكمل طلباتك المحفوظة قبل انتهاء مدتها.</p><div class="hero-actions">'+btn('رفع دعوى جديدة','new','pill gold','plus')+btn('طلب استكمال برقم الإعداد','complete-request','pill outline','search')+'</div></div><div class="hero-emblem" aria-hidden="true">'+icon('scale')+'</div></div></section>'+
 '<section class="stat-frame" aria-label="ملخص معاملاتك"><div class="hero-stats stat-cards">'+[['incomplete','folder',incomplete.length,'دعاوى غير مستكملة'],['awaiting','card',awaiting,'بانتظار السداد'],['registered','check',registered.length,'دعاوى مسجلة'],['validity','clock',V.incompleteDays,'أيام لاستكمال المعاملة']].map(([k,i,n,l])=>'<button type="button" class="stat-tile" data-action="stat-detail" data-kind="'+k+'" aria-label="'+l+': '+n+' — عرض التفاصيل">'+icon(i)+'<strong>'+n+'</strong><span>'+l+'</span><small>عرض التفاصيل ‹</small></button>').join('')+'</div></section>'+
 (storageError?notice(esc(storageError)+' '+btn('إعادة المحاولة','reload-home','secondary small','refresh'),'error'):'')+
 '<div class="guide-strip">'+
 '<div class="guide-card warn">'+icon('clock')+'<div><strong>مدة استكمال المعاملات</strong><p>يُمنح مقدم الطلب مدة <b>'+V.incompleteDays+' أيام</b> لاستكمال المعاملات غير المستكملة (ومنها السداد برقم الإعداد)، وبعدها <b>تُلغى تلقائيًا</b>. المسودة صالحة '+V.draftDays+' أيام، و'+V.draftDaysWithExemption+' يومًا عند طلب الإعفاء من الرسوم.</p></div></div>'+
 '<div class="guide-card">'+icon('search')+'<div><strong>الاستعلام عن الدعاوى المسجلة</strong><p>للاستعلام عن الدعاوى المسجلة يمكنك الدخول لصفحة الاستعلام على القضايا المدنية والشرعية في خدمة الاستعلامات العدلية، أو <a href="'+(C.links.inquiry||'#')+'" data-action="inquiry-link" class="inline-link">اضغط هنا</a>.</p></div></div>'+
 '</div>'+
 '<section class="section-block" aria-labelledby="incomplete-title"><div class="section-title"><h2 id="incomplete-title">الدعاوى غير المستكملة <span class="count">'+incomplete.length+'</span></h2><p>رُتبت حسب المدة المتبقية قبل الإلغاء التلقائي. اضغط «طلب استكمال» للمتابعة من حيث توقفت.</p></div>'+
 (incomplete.length?'<div class="case-grid" id="incomplete-list">'+incomplete.map(incompleteCard).join('')+'</div>':'<div class="empty-state" id="incomplete-list"><div class="empty-icon">'+icon('folder')+'</div><h3>لا توجد دعاوى غير مستكملة</h3><p>ابدأ دعوى جديدة، وسيظهر طلبك هنا إذا حفظته قبل إتمامه.</p>'+btn('رفع دعوى جديدة','new','pill dark','plus')+'</div>')+'</section>'+
 '<details class="panel collapsible" id="registered-list"'+(registered.length&&!incomplete.length?' open':'')+'><summary><span>الدعاوى المسجلة من هذا المتصفح</span><span class="count">'+registered.length+'</span></summary><p class="help-text">من تفاصيل الدعوى المسجلة يمكنك تقديم لائحة تعديل الطلبات أو عرض لائحة الدعوى.</p><div class="table-wrap"><table class="stack-table"><thead><tr><th>رقم القضية</th><th>النوع</th><th>المحكمة</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>'+draftRows(registered)+'</tbody></table></div></details>'+
 (cancelled.length?'<details class="panel collapsible" id="cancelled-list"><summary><span>طلبات أُلغيت تلقائيًا</span><span class="count">'+cancelled.length+'</span></summary><div class="table-wrap"><table class="stack-table"><thead><tr><th>رقم الطلب</th><th>النوع</th><th>المحكمة</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>'+draftRows(cancelled)+'</tbody></table></div></details>':'')+
 '<p class="service-note">نموذج تجريبي: الأرقام والبيانات للعرض، والطلبات محفوظة على هذا المتصفح فقط.</p>';
}
function caseTypeSection(d){
 const mapping=D.challengeMapping(d),initial=d.route==='initial';
 if(d.direct)return '<section class="form-section" id="case-type-section"></section>';
 if(initial){
  const main=C.caseTypeTree.find(g=>g.subs.includes(d.caseType))?.main;
  const id=fieldId('caseType'),err=errors.find(e=>e.field==='caseType');
  return '<section class="form-section" id="case-type-section"><h3 class="subheading">نوع الدعوى</h3><div class="form-grid"><div class="field"><label for="'+id+'">نوع الدعوى<span class="req">*</span></label><select id="'+id+'" data-bind="caseType" '+(err?'class="invalid" aria-invalid="true"':'')+'><option value="">اختر نوع الدعوى</option>'+C.caseTypeTree.map(g=>'<optgroup label="'+esc(g.main)+'">'+g.subs.map(s=>'<option '+(s===d.caseType?'selected':'')+'>'+esc(s)+'</option>').join('')+'</optgroup>').join('')+'</select>'+(err?'<p class="field-error">'+esc(err.message)+'</p>':'')+'</div><div class="field"><label>التصنيف الرئيسي</label><div class="derived" id="case-main">'+(main?'<span class="badge navy">'+esc(main)+'</span> <small>يُحدد تلقائيًا من نوع الدعوى</small>':'<small>يظهر بعد اختيار نوع الدعوى</small>')+'</div></div></div></section>';
 }
 return '<section class="form-section" id="case-type-section"><div class="form-grid">'+select(d.route==='appeal'?'نوع دعوى الاستئناف':'نوع دعوى التمييز','caseType',d.caseType,mapping.types,true,true,!mapping.types.length)+'</div>'+(mapping.status!=='ready'?notice(esc(mapping.message),mapping.status==='unverified'?'info':'warn'):'')+'</section>';
}
// V2.4: cases eligible for appeal / cassation are listed in the filing screen itself, grouped by route.
function applicant(d){
 const a=d.applicant;
 const tips=[d.route==='initial'?'اختر <b>نوع الدعوى</b>؛ يُحدد التصنيف الرئيسي تلقائيًا.':'اختر القضية والحكم من القائمة؛ تُسترجع الأطراف تلقائيًا وتختار صفة كل طرف.',
  'إذا كنت تقدم الدعوى <b>لشخصك</b> تُضاف تلقائيًا إلى الأطراف بصفة '+C.routes[d.route].roles[0]+'.',
  'الوكيل لا يُعد طرفًا؛ بعد التحقق من الوكالة اختر الموكلين الذين تقيد الدعوى عنهم.',
  'أدخل <b>رقم الهاتف أو البريد الإلكتروني</b> (أحدهما يكفي)؛ الهاتف بحريني من 8 أرقام.'];
 return guide('إرشادات هذه الخطوة',tips)+referenceBlock(d)+caseTypeSection(d)+
 '<section class="form-section"><h3 class="subheading">بيانات مقدم الطلب</h3><div class="identity-card"><div class="avatar">'+icon('user')+'</div><div><strong>'+esc(a.name)+'</strong><span>الرقم الشخصي: <bdi>'+esc(a.personalId)+'</bdi> · الدخول بالمفتاح الإلكتروني</span></div><span class="badge green">'+icon('check')+' موثق</span></div><div class="form-grid">'+
 select('صفة مقدم الطلب','applicant.role',a.role,C.applicantRoles,true,true)+
 (a.role==='agency'?agencyFields(a,d):'')+
 (a.role==='government'?combo('الجهة الحكومية','applicant.government',a.government,C.governments,{required:true,full:true,placeholder:'ابحث عن الجهة الحكومية'}):'')+
 (a.role==='lawfirm'?'<div class="full">'+notice('ممثل مكتب المحاماة لا يُعد طرفًا في الدعوى؛ أضف الأطراف في الجدول أدناه.')+'</div>':'')+
 input('رقم الهاتف النقال','applicant.mobile',a.mobile,{type:'tel',ltr:true,placeholder:'3XXXXXXX',help:'رقم بحريني من 8 أرقام. الهاتف أو البريد الإلكتروني: أحدهما إلزامي.'})+
 '<div></div>'+input('البريد الإلكتروني','applicant.email',a.email,{type:'email',ltr:true,placeholder:'name@example.com'})+
 input('تأكيد البريد الإلكتروني','applicant.confirmEmail',a.confirmEmail,{type:'email',ltr:true,help:'مطلوب فقط عند إدخال البريد الإلكتروني.'})+'</div></section>'+
 '<section class="form-section parties-section" id="parties-section"><h3 class="subheading">'+icon('users')+' أطراف الدعوى</h3>'+parties(d)+'</section>';
}
function agencyFields(a,d){
 const o=a.otherAgency||{},check=a.agencyCheck||{status:'idle'};
 let html='<div class="full">'+radio('نوع الوكالة','applicant.agencyKind',a.agencyKind||'local',C.agencyKinds,true)+'</div>';
 if(a.agencyKind==='foreign'){
  return html+select('نوع السند','applicant.otherAgency.type',o.type,C.otherAgencyTypes,true)+input('رقم السند','applicant.agency',a.agency,{required:true,ltr:true})+
  input('جهة الإصدار','applicant.otherAgency.issuer',o.issuer,{required:true,placeholder:'كاتب العدل / السفارة / المحكمة'})+input('تاريخ الإصدار','applicant.otherAgency.date',o.date,{required:true,type:'date',ltr:true})+
  '<div class="full">'+notice('يلزم إرفاق السند (الوكالة الخارجية مصدقة ومترجمة، أو قرار المعونة القضائية، أو قرار الانتداب) في خطوة المرفقات، ويراجع عند القيد. أضف الموكلين يدويًا في جدول الأطراف.','warn')+'</div>';
 }
 html+='<div class="full lookup-row">'+input('رقم الوكالة المحلية','applicant.agency',a.agency,{required:true,ltr:true,help:'للتجربة: <bdi>DEMO-POA-001</bdi> سارية · <bdi>DEMO-POA-002</bdi> محامٍ غير مجاز للتمييز · <bdi>DEMO-POA-008</bdi> محامٍ موقوف · <bdi>DEMO-POA-009</bdi> ملغاة'})+btn('التحقق من الوكالة','verify-agency','secondary','shield')+'</div><div class="full" id="agency-result">';
 if(check.message)html+=notice(esc(check.message),check.status==='verified'?'success':'error');
 if(check.status==='verified'){
  const errP=errors.find(e=>e.field==='applicant.principals');
  html+='<fieldset class="principals" id="'+fieldId('applicant.principals')+'" tabindex="-1"><legend>الموكلون في الوكالة <span class="req">*</span></legend><p class="help-text">المحامي: '+esc(check.lawyer)+'. اختر من تقيد الدعوى عنه؛ يُضاف كل موكل إلى الأطراف بصفة '+C.routes[d.route].roles[0]+'.</p>'+check.principals.map(p=>'<label class="check-row"><input type="checkbox" data-principal="'+esc(p.identity)+'" '+((a.principals||[]).includes(p.identity)?'checked':'')+'><span><strong>'+esc(D.maskName(p.name))+'</strong><small>'+esc(C.identityTypes.find(t=>t.id===p.identityType)?.label||'')+' · <bdi>'+esc(p.identity)+'</bdi></small></span></label>').join('')+(errP?'<p class="field-error">'+esc(errP.message)+'</p>':'')+'</fieldset>';
 }
 return html+'</div>';
}
function subtopicTable(d,editable=true){
 const opp=C.routes[d.route].roles[1];
 const target=s=>s.against&&s.against!=='all'?D.displayName(d.parties.find(p=>p.id===s.against)||{})||'—':'جميع الخصوم';
 const base=D.baseFee(d);
 const body=d.subtopics.length?'<div class="table-wrap"><table class="stack-table subs-table"><thead><tr><th>الطلب</th><th>المبلغ / الأساس (د.ب)</th><th>الرسم (د.ب)</th><th>موجه ضد</th>'+(editable?'<th>الإجراء</th>':'')+'</tr></thead><tbody>'+d.subtopics.map((s,i)=>{const def=D.subDef(d,s.name);return '<tr'+(editable&&D.subError(d,s)?' class="incomplete-row"':'')+'><td data-label="الطلب"><span class="request-index">'+(i+1)+'</span><strong class="inline">'+esc(s.name)+'</strong> <span class="badge kind-'+(def?.kind||'P')+'">'+(kindLabel[def?.kind]||'')+'</span>'+(s.reason?'<small class="reason">السبب: '+esc(s.reason)+'</small>':'')+(editable&&D.subError(d,s)?'<small class="row-missing">'+icon('info')+esc(D.subError(d,s))+' اضغط «تعديل» لإكماله.</small>':'')+'</td><td data-label="المبلغ / الأساس">'+subBasisText(d,s)+'</td><td data-label="الرسم" class="sub-fee">'+subFeeCell(d,s)+'</td><td data-label="موجه ضد"><small>'+esc(target(s))+'</small></td>'+(editable?'<td data-label="الإجراء"><button class="icon-button" data-action="edit-subtopic" data-id="'+s.id+'" aria-label="تعديل '+esc(s.name)+'">'+icon('edit')+'</button><button class="icon-button" data-action="delete-subtopic" data-id="'+s.id+'" aria-label="حذف '+esc(s.name)+'">'+icon('trash')+'</button></td>':'')+'</tr>';}).join('')+'</tbody></table></div>'+
  '<div class="fee-summary"><div><span>مجموع الطلبات النسبية</span><bdi>'+D.money(base.propBasis)+' د.ب</bdi></div><div><span>الرسم النسبي على المجموع'+(D.feeRuleFor(d).factor?' × '+D.feeRuleFor(d).factor:'')+'</span><bdi>'+D.money(base.propFee)+' د.ب</bdi></div><div><span>رسوم الطلبات الثابتة والخاصة</span><bdi>'+D.money(base.parts.filter(p=>p.kind!=='P').reduce((t,p)=>t+p.fils,0))+' د.ب</bdi></div><div class="total"><span>إجمالي رسوم الطلبات</span><bdi id="sub-fee-total">'+D.money(base.fils)+' د.ب</bdi></div></div>':'<p class="subrequest-empty">لم تُضف طلبات بعد.</p>';
 return '<div id="'+fieldId('subtopics')+'" tabindex="-1">'+body+'</div>';
}
function topic(d){
 const direct=D.directFiling(d),options=D.subOptions(d),opp=C.routes[d.route].roles[1],opponents=d.parties.filter(p=>p.role===opp);
 let court='';
 if(d.topic.saved){
  if(d.topic.courtStatus==='loading')court=notice('<span class="spinner"></span> جارٍ تحديد المحكمة المختصة…');
  else if(d.topic.courtStatus==='error')court=notice('تعذر جلب المحكمة المختصة. '+btn('إعادة المحاولة','retry-courts','secondary small','refresh'),'error');
  else if(d.topic.courtStatus==='empty')court=notice('لا توجد محكمة مطابقة في هذا السيناريو.','warn');
  else if(d.topic.courts.length===1)court='<div class="court-single">'+icon('building')+'<div><small>المحكمة المختصة</small><strong>'+esc(d.topic.courts[0].name)+'</strong><small>'+(d.topic.courts[0].auto?'حُددت تلقائيًا بحسب المحكمة التي أصدرت الحكم.':'حُددت تلقائيًا.')+'</small></div><span class="badge green">محددة</span></div>';
  else court=select('المحكمة المختصة','topic.courtId',d.topic.courtId,d.topic.courts.map(x=>({id:x.id,label:x.name})),true,true);
  court='<div class="court-box" id="court-result" tabindex="-1">'+court+'</div>';
 }
 const tips=['أضف كل طلب مع <b>سببه</b>. يمكن تكرار الطلب نفسه لأكثر من خصم.','<b>الطلبات النسبية</b> تُجمع مبالغها ويحتسب عليها الرسم مرة واحدة؛ الطلبات <b>مجهولة القيمة</b> لها رسم ثابت مستقل.','بعض الطلبات (الفرز، إثبات الملكية، الإخلاء، الصيغة التنفيذية) تحتاج مدخلات خاصة تظهر عند اختيارها.'];
 if(d.route!=='initial')tips.unshift(d.route==='appeal'?'المحكمة الاستئنافية تُحدد تلقائيًا بحسب المحكمة التي أصدرت الحكم.':'الطلبات في التمييز: نقض الحكم والإحالة أو إلغاء الحكم.');
 const topicHtml=direct?'<div class="saved-topic">'+icon('file')+'<div><small>الطعن المباشر</small><strong>'+esc(direct.label)+'</strong></div></div>':
  d.route!=='initial'?'<div class="saved-topic">'+icon('file')+'<div><small>موضوع الدعوى محل الطعن</small><strong>'+esc(topicLabel(d))+'</strong></div></div>':
  d.topic.saved?'<div class="saved-topic">'+icon('check')+'<div><small>الموضوع الرئيسي المحفوظ</small><strong>'+esc(topicLabel(d))+'</strong>'+(d.topic.relatedCase?'<small>الدعوى المقابلة / الضمان: '+esc(d.topic.relatedCase)+'</small>':'')+'</div>'+btn('تعديل الموضوع','edit-topic','secondary small','edit')+'</div>':
  '<div class="form-grid">'+select('الموضوع الرئيسي','topic.main',d.topic.main,D.topicOptions(d).map(x=>({id:x.id,label:x.label})),true,true)+input('رقم الدعوى المقابلة / دعوى الضمان الأصلية (إن وجدت)','topic.relatedCase',d.topic.relatedCase,{full:true,ltr:true})+'</div>';
 const s=d.subEditor,editing=!d.topic.saved;
 const editor=!options.length?notice(d.route==='initial'?'اختر الموضوع الرئيسي أولًا لعرض الطلبات المتاحة.':'لا توجد طلبات متاحة.'):!editing?'':
  '<div class="subtopic-form" id="sub-editor"><div class="form-grid">'+select('الطلب','subEditor.name',s.name,options.map(o=>({id:o.name,label:o.name+' — '+kindLabel[o.kind]})),true,true)+subInputs(d)+
  (opponents.length>1?select('موجه ضد','subEditor.against',s.against||'all',[{id:'all',label:'جميع الخصوم'},...opponents.map(p=>({id:p.id,label:D.displayName(p)}))],true):'')+
  '<div class="field full"><label for="'+fieldId('subEditor.reason')+'">سبب الطلب<span class="req">*</span></label><textarea id="'+fieldId('subEditor.reason')+'" data-bind="subEditor.reason" rows="3" placeholder="اذكر باختصار الوقائع والأساس الذي يستند إليه الطلب">'+esc(s.reason||'')+'</textarea></div></div>'+
  '<p class="sub-preview" id="sub-preview" aria-live="polite">'+subPreview(d)+'</p><div class="actions">'+btn(s.id?'حفظ تعديل الطلب':'إضافة الطلب','add-subtopic','secondary small','plus')+btn('إلغاء الإدخال','cancel-subtopic','secondary small')+'</div></div>';
 return guide('إرشادات هذه الخطوة',tips)+(d.route==='initial'?notice('<b>الطلبات التحفظية والمستعجلة</b> (مثل الحجز التحفظي أو المنع من السفر) تقدم بنوع الدعوى «مدنية مستعجلة».','info'):'')+
 '<div class="request-hierarchy"><div class="request-main-heading"><span class="request-index">1</span><div><h3>الموضوع الرئيسي</h3></div></div>'+topicHtml+
 '<div class="request-children"><div class="review-title"><h3><span class="request-index">2</span>الطلبات</h3><span class="badge">'+d.subtopics.length+' طلب</span></div>'+
 (editing?editor:notice('الطلبات محفوظة مع الموضوع. '+btn('تعديل الطلبات','edit-topic','secondary small','edit')))+subtopicTable(d,editing)+'</div>'+
 '<section class="topic-save-section"><h3><span class="request-index">3</span>حفظ الموضوع وتحديد المحكمة المختصة</h3>'+(!d.topic.saved?'<div class="topic-save-actions">'+btn('حفظ الموضوع والمحكمة المختصة','save-topic','primary','save')+'</div>':'')+court+'</section></div>';
}
function partyStatus(p){
 if(p.isApplicant)return '<span class="badge green">'+icon('check')+' مقدم الطلب</span>';
 if(p.principal)return '<span class="badge green">'+icon('check')+' موكل من الوكالة</span>';
 if(D.isNewAgent(p))return '<span class="badge navy">وكيل بوكالة</span>';
 if(p.identityType==='government')return '<span class="badge green">جهة حكومية</span>';
 if(D.isListed(p.identityType))return '<span class="badge green">'+icon('check')+' من القائمة المعتمدة</span>';
 return p.lookup?.status==='verified'?'<span class="badge green">'+icon('check')+' مرتبط بـ'+esc(p.lookup.source)+'</span>':'<span class="badge amber">إدخال يدوي</span>';
}
function partyTable(d,editable=true){
 const roles=C.routes[d.route].roles;
 return '<div class="table-wrap parties-table" id="'+fieldId('parties')+'" tabindex="-1"><table><thead><tr><th>الطرف</th><th>الصفة</th><th>التواصل</th><th>الحالة</th>'+(editable?'<th>الإجراء</th>':'')+'</tr></thead><tbody>'+d.parties.map(p=>{
  const fixed=p.isApplicant||p.principal;
  const role=editable&&!fixed&&p.source==='case'?'<select class="role-inline '+(roles.includes(p.role)?'':'invalid')+'" data-party-role="'+p.id+'" aria-label="صفة '+esc(D.displayName(p)||p.identity)+'"><option value="">اختر الصفة</option>'+roles.map(r=>'<option '+(r===p.role?'selected':'')+'>'+esc(r)+'</option>').join('')+'</select>':'<span class="role-fixed">'+esc(p.role||'—')+'</span>'+(D.isNewAgent(p)?'<small>عن: '+esc(D.displayName(d.parties.find(x=>x.id===p.principalId)||{})||'—')+' · وكالة <bdi>'+esc(p.agencyNumber)+'</bdi></small>':'');
  const details=D.isIndividual(p)&&!D.isBahrainiLinked(p)&&(p.gender||p.nationality)?' · '+esc([p.gender,p.nationality].filter(Boolean).join(' · ')):'';
  return '<tr'+(p.isApplicant?' class="applicant-row"':'')+'><td data-label="الطرف"><strong>'+esc(D.displayName(p)||'—')+(p.isApplicant?' <span class="badge">مقدم الطلب</span>':'')+'</strong><small>'+esc(C.identityTypes.find(t=>t.id===p.identityType)?.label||p.identityType)+' · <bdi>'+esc(p.identity)+'</bdi>'+details+'</small></td><td data-label="الصفة" class="role-cell">'+role+(p.originalRole?'<small>صفته في الدعوى السابقة: '+esc(p.originalRole)+'</small>':'')+'</td><td data-label="التواصل"><small><bdi>'+esc(p.mobile||'—')+'</bdi></small><small><bdi>'+esc(p.email||'')+'</bdi></small></td><td data-label="الحالة">'+partyStatus(p)+(p.source==='case'?'<small>من الدعوى السابقة</small>':'')+'</td>'+(editable?'<td data-label="الإجراء">'+(fixed?'<small>الصفة ثابتة</small>':'<button class="icon-button" data-action="edit-party" data-id="'+p.id+'" aria-label="تعديل الطرف '+esc(D.displayName(p)||p.identity)+'">'+icon('edit')+'</button><button class="icon-button" data-action="delete-party" data-id="'+p.id+'" aria-label="حذف الطرف '+esc(D.displayName(p)||p.identity)+'">'+icon('trash')+'</button>')+'</td>':'')+'</tr>';
 }).join('')+'</tbody></table></div>';
}
function parties(d){
 const p=d.partyEditor,government=p.identityType==='government',individual=D.isIndividual(p),lookup=p.lookup||{status:'idle'},linked=lookup.status==='verified';
 const identity=government?select('الهيئة الحكومية','partyEditor.identity',p.identity,C.governmentEntities,true):input(identityLabels[p.identityType]||'رقم الهوية','partyEditor.identity',p.identity,{required:true,ltr:true,help:p.identityType==='personal'?'تُسترجع البيانات تلقائيًا من الإحصاء عند إدخال الرقم. للتجربة: <bdi>DEMO-ID-001</bdi> بحريني · <bdi>DEMO-ID-003</bdi> غير بحريني':p.identityType==='company'?'تُسترجع البيانات تلقائيًا من السجلات التجارية. للتجربة: <bdi>DEMO-CR-001</bdi>':''});
 const tone=linked?'success':lookup.status==='error'?'error':'info',hideGN=!individual||D.isBahrainiLinked(p);
 const nameValue=linked&&p.identityType==='personal'?D.maskName(p.name):p.name;
 return (d.route!=='initial'&&d.reference.status==='verified'?notice('أُضيفت أطراف الدعوى السابقة تلقائيًا <b>دون صفة</b>؛ اختر صفة كل طرف من الجدول.','info'):'')+
 '<div class="review-title"><h3>الأطراف المضافة</h3><span class="badge">'+d.parties.length+' طرف</span></div>'+(d.parties.length?partyTable(d):'<p class="help-text" id="'+fieldId('parties')+'" tabindex="-1">لم يُضف أي طرف بعد.</p>')+
 '<div class="actions add-party-bar">'+btn('إضافة طرف','open-party','primary','plus')+'<small class="help-text">تُفتح نافذة لإدخال بيانات الطرف؛ تُسترجع البيانات تلقائيًا عند إدخال رقم الهوية.</small></div>';
}
// V2.4.3: the party form opens in a popup.
function partyModal(d,errorList=[]){
 errors=errorList;
 const p=d.partyEditor,list=D.identityList(p.identityType),government=!!list,individual=D.isIndividual(p),lookup=p.lookup||{status:'idle'},linked=lookup.status==='verified';
 const listLabel={government:'الهيئة الحكومية',owners:'اتحاد الملاك',institution:'المؤسسة / الجمعية'}[p.identityType];
 const identity=list?combo(listLabel+' (الرقم والاسم)','partyEditor.identity',p.identity,list,{required:true,full:true,showId:true,help:'ابحث بالاسم أو الرقم واختر من القائمة؛ لا يُقبل الإدخال من خارجها.'}):input(identityLabels[p.identityType]||'رقم الهوية','partyEditor.identity',p.identity,{required:true,ltr:true,help:p.identityType==='personal'?'تُسترجع البيانات تلقائيًا من الإحصاء عند إدخال الرقم. للتجربة: <bdi>DEMO-ID-001</bdi> بحريني · <bdi>DEMO-ID-003</bdi> غير بحريني':p.identityType==='company'?'تُسترجع البيانات تلقائيًا من السجلات التجارية. للتجربة: <bdi>DEMO-CR-001</bdi>':''});
 const tone=linked?'success':lookup.status==='error'?'error':'info',hideGN=!individual||D.isBahrainiLinked(p);
 const nameValue=linked&&p.identityType==='personal'?D.maskName(p.name):p.name;
 return modal(p.id?'تعديل الطرف':'إضافة طرف',errorSummary(errorList)+'<div class="form-grid" id="party-form">'+
 select('نوع الهوية','partyEditor.identityType',p.identityType,C.identityTypes,true)+identity+
 (!government?'<div class="full" id="identity-result" aria-live="polite">'+(lookup.message?notice(esc(lookup.message),tone):'')+'</div>':'')+
 input(individual?'اسم الطرف':government?'اسم '+listLabel:'الاسم','partyEditor.name',nameValue,{required:true,readonly:government||(linked&&!!p.name),full:!individual,help:government?'يُعبأ تلقائيًا من القائمة.':linked&&p.identityType==='personal'?'يظهر الاسم الأول والثاني فقط حفاظًا على الخصوصية.':''})+
 (individual?'<div class="gn-field" id="gn-gender"'+(hideGN?' hidden':'')+'>'+select('الجنس','partyEditor.gender',p.gender,['ذكر','أنثى'],true)+'</div><div class="gn-field" id="gn-nationality"'+(hideGN?' hidden':'')+'>'+combo('الجنسية','partyEditor.nationality',p.nationality,C.nationalities,{required:true,placeholder:'ابحث عن الجنسية'})+'</div>':'')+
 select('صفة الطرف','partyEditor.role',p.role,D.partyRoles(d),true)+
 (D.isNewAgent(p)?'<div class="full">'+notice('وكيل جديد بموجب وكالة، غير مدرج في الدعوى السابقة. أدخل رقم الوكالة واختر الطرف الذي يمثله.','info')+'</div>'+input('رقم الوكالة','partyEditor.agencyNumber',p.agencyNumber,{required:true,ltr:true,placeholder:'رقم الوكالة الموثقة'})+select('الموكل (الطرف الذي يمثله)','partyEditor.principalId',p.principalId,D.agentPrincipals(d,p.id).map(x=>({id:x.id,label:(D.displayName(x)||x.identity)+' — '+x.role})),true):'')+
 input('رقم الهاتف النقال','partyEditor.mobile',p.mobile,{type:'tel',ltr:true,placeholder:'3XXXXXXX',help:'الهاتف أو البريد الإلكتروني: أحدهما إلزامي. الهاتف بحريني من 8 أرقام.'})+input('البريد الإلكتروني','partyEditor.email',p.email,{type:'email',ltr:true,placeholder:'name@example.com'})+'</div>',btn('إلغاء','cancel-party','secondary')+btn(p.id?'حفظ تعديل الطرف':'إضافة الطرف','add-party','primary','plus'));
}
function attachments(d){
 return notice('للتجربة: PDF أو JPG أو PNG، حتى 10 ميغابايت للملف و3 ملفات لكل فئة. هذه حدود عرض وليست سياسة الخدمة الفعلية.')+
 (d.route!=='initial'?notice('قائمة مستندات الطعن هنا مثال لتجربة الواجهة، وتحتاج اعتماد مالك الخدمة قبل الاستخدام الفعلي.','warn'):'')+
 '<div class="attachments">'+D.docsFor(d).map(doc=>{
 const files=d.files.filter(f=>f.category===doc.id);
 return '<div class="attachment-row" id="'+fieldId('files.'+doc.id)+'"><div class="attachment-top"><div class="attachment-icon">'+icon('file')+'</div><div class="attachment-name">'+esc(doc.name)+'<small>'+(doc.required?'مستند مطلوب':'مستند اختياري')+'</small></div><span class="badge '+(files.length?'green':doc.required?'rose':'')+'">'+(files.length?'مرفق':doc.required?'مطلوب':'اختياري')+'</span><input id="upload-'+doc.id+'" type="file" accept=".pdf,.png,.jpg,.jpeg" multiple data-category="'+doc.id+'">'+btn('إرفاق','upload','secondary small','upload','data-category="'+doc.id+'"')+'</div>'+
 files.map(f=>'<div class="file-row">'+icon('check')+'<span class="file-name">'+esc(f.name)+' <small>'+Math.max(1,Math.round(f.size/1024))+' كيلوبايت · مرفق محليًا</small></span><button class="icon-button" data-action="download-file" data-id="'+f.id+'" aria-label="تنزيل '+esc(f.name)+'">'+icon('download')+'</button><button class="icon-button" data-action="delete-file" data-id="'+f.id+'" aria-label="حذف '+esc(f.name)+'">'+icon('trash')+'</button></div>').join('')+'</div>';
 }).join('')+'</div><hr class="divider"><h3 class="subheading">طريقة حضور الجلسة</h3>'+radio('اختر طريقة الحضور','session',d.session,[{id:'onsite',label:'جلسة حضورية'},{id:'remote',label:'جلسة عن بعد (رسم '+D.money(C.feeRules.remoteSession.fils)+' د.ب)'}],true)+(d.session==='remote'?notice('يُضاف رسم الجلسة عن بعد ('+D.money(C.feeRules.remoteSession.fils)+' د.ب) إلى الرسوم في خطوة المراجعة.','info'):'')+'<p class="step-footnote">خيارات الحضور المعروضة تجريبية، وتتحدد فعليًا حسب المحكمة والقواعد المعتمدة.</p>';
}
function reviewSection(title,step,content){return '<section class="review-section"><div class="review-title"><h3>'+title+'</h3><button class="text-button" data-action="edit-step" data-step="'+step+'">'+icon('edit')+' تعديل</button></div>'+content+'</section>';}
function paymentMethodView(d){
 const o=D.paymentOptions(d);if(o.total<=0)return '';
 const current=D.effectiveMethod(d);
 return '<div class="pay-methods"><h4>طريقة السداد</h4>'+(o.overLimit?notice('مجموع الرسوم ('+D.money(o.total)+' د.ب) يتجاوز الحد الائتماني للدفع بالبطاقة ('+D.money(o.limit)+' د.ب). اختر السداد الموحد أو فواتير بنفت.','warn'):'')+
 '<fieldset class="radio-group full" id="'+fieldId('payMethod')+'"><legend class="sr-only">طريقة السداد</legend>'+o.methods.map(m=>'<label class="radio-option pay-option '+(m.disabled?'disabled':'')+'"><input type="radio" name="payMethod" data-bind="payMethod" value="'+m.id+'" '+(current===m.id?'checked':'')+' '+(m.disabled?'disabled':'')+'><span><strong>'+m.label+'</strong><small>'+m.help+'</small></span></label>').join('')+'</fieldset>'+
 guide('ما هو رقم الإعداد؟',['عند اختيار <b>السداد الموحد</b> أو <b>فواتير بنفت</b> تكتمل الدعوى ويصدر <b>رقم إعداد</b> من 10 أرقام.','ادفع بالرقم خلال <b>'+C.validity.incompleteDays+' أيام</b>؛ تُقيد الدعوى تلقائيًا بعد تأكيد السداد، وإلا تُلغى المعاملة.','يمكنك متابعة الطلب من «طلب استكمال برقم الإعداد» في الصفحة الرئيسية.'])+'</div>';
}
function feeView(d){
 if(d.fee.status==='loading')return notice('<span class="spinner"></span> جارٍ احتساب الرسوم…');
 if(d.fee.status!=='ready')return '<div id="'+fieldId('fees')+'">'+notice('لم يتم تأكيد الرسوم. '+btn('إعادة المحاولة','calculate-fees','secondary small','refresh'),'error')+'</div>';
 const total=d.fee.items.reduce((s,i)=>s+i.fils,0),bail=d.fee.items.find(i=>i.kind==='bail');
 return (total?'<div class="table-wrap"><table><thead><tr><th>نوع الرسم</th><th>المبلغ (د.ب)</th></tr></thead><tbody>'+d.fee.items.map(i=>'<tr class="fee-'+i.kind+'"><td>'+esc(i.label)+(i.basisText?'<small>'+esc(i.basisText)+'</small>':'')+'</td><td><bdi>'+D.money(i.fils)+'</bdi></td></tr>').join('')+'</tbody></table></div>':notice('لا توجد رسوم مستحقة.','success'))+
 '<div class="fee-total"><span>المجموع المستحق'+(bail?' (الرسم والكفالة)':'')+'</span><span><strong><bdi>'+D.money(total)+'</bdi></strong> <small>د.ب</small></span></div>'+
 (bail?notice('<b>الرسم والكفالة يُسددان معًا في عملية واحدة</b>، ويفصل النظام بينهما آليًا. '+esc(bail.note||''),'info'):'')+
 '<p class="step-footnote">قيم الرسوم والنسب تجريبية وقابلة للتهيئة، وليست تعرفة قضائية معتمدة.</p>';
}
function review(d){
 const a=d.applicant,court=d.topic.courts.find(c=>c.id===d.topic.courtId)?.name,av=D.appealAvailability(d),v=D.validity(d);
 return '<div class="print-only"><h1>ملخص الطلب — رفع دعوى قضائية</h1></div>'+
 guide('قبل التأكيد',['راجع البيانات، ويمكنك العودة لأي خطوة بزر «تعديل».','اقرأ الإقرار ووافق عليه، ثم اختر طريقة السداد.','بعد الإتمام تُنشأ <b>لائحة الدعوى</b> تلقائيًا ويمكنك طباعتها أو حفظها.'])+
 (av.late?notice('<b>تنبيه:</b> '+esc(av.reason),'warn'):'')+
 reviewSection('مقدم الطلب ونوع الدعوى',0,listData([['المسار',C.routes[d.route].label],['نوع الدعوى',d.caseType],['مقدم الطلب',a.name],['الصفة',C.applicantRoles.find(r=>r.id===a.role)?.label],['الهاتف النقال',a.mobile],['البريد الإلكتروني',a.email],...(a.role==='agency'?[['نوع الوكالة',C.agencyKinds.find(k=>k.id===a.agencyKind)?.label],['رقم الوكالة / السند',a.agency]]:[]),...(a.role==='government'?[['الجهة الحكومية',a.government]]:[])]))+
 (d.route!=='initial'&&!d.direct?reviewSection('الحكم محل الطعن',0,listData([['رقم الدعوى',d.reference.number],['المحكمة مصدرة الحكم',d.reference.data?.court],['الحكم',d.reference.data?.judgments.find(j=>j.id===d.reference.judgment)?.label]])):'')+
 reviewSection('الموضوع والطلبات والمحكمة',1,listData([['الموضوع',topicLabel(d)],['المحكمة المختصة',court]])+subtopicTable(d,false))+
 reviewSection('الأطراف',0,partyTable(d,false))+
 reviewSection('المرفقات وطريقة الجلسة',2,'<ul class="file-list">'+d.files.map(f=>'<li>'+icon('check')+esc(D.docsFor(d).find(x=>x.id===f.category)?.name||f.category)+' — <small>'+esc(f.name)+'</small></li>').join('')+'</ul><p class="help-text">طريقة حضور الجلسة: <strong>'+(d.session==='remote'?'جلسة عن بعد':'جلسة حضورية')+'</strong></p>')+
 '<section class="review-section"><div class="review-title"><h3>الرسوم</h3></div>'+feeView(d)+'</section>'+
 '<label class="ack-box" id="'+fieldId('ack')+'"><input type="checkbox" data-bind="ack" '+(d.ack?'checked':'')+'><span><strong>الإقرار</strong> أقر أن جميع المعلومات والمرفقات المقدمة صحيحة، وأتحمل كامل المسؤولية القانونية إن ثبت غير ذلك.<span class="req">*</span></span></label>'+
 '<fieldset class="fee-request'+(d.ack?'':' disabled')+'" id="'+fieldId('feeRequest')+'"'+(d.ack?'':' disabled')+'><legend>طلب بشأن الرسوم (اختياري)</legend>'+(d.ack?'':'<p class="help-text">'+icon('info')+' وافق على الإقرار أولًا لتتمكن من اختيار طلب الإعفاء أو التأجيل.</p>')+
 '<div class="radio-group">'+C.feeRequests.map(o=>'<label class="radio-option"><input type="radio" name="feeRequest" data-bind="feeRequest" value="'+o.id+'" '+((d.feeRequest||'')===o.id?'checked':'')+(d.ack?'':' disabled')+'>'+o.label+'</label>').join('')+'</div>'+
 (d.feeRequest?notice('<b>'+(d.feeRequest==='deferral'?'طلب تأجيل الرسوم':'طلب الإعفاء من الرسوم')+':</b> سيُحفظ طلبك <b>كمسودة</b> لحين البت في الطلب، و<b>لن تتمكن من التعديل عليه بعد الحفظ</b>. تبقى المسودة صالحة '+C.validity.draftDaysWithExemption+' يومًا، وتُقيد الدعوى تلقائيًا عند قبول الطلب.','warn'):'<p class="help-text">يمكنك اختيار طلب واحد فقط: الإعفاء أو التأجيل.</p>')+'</fieldset>'+
 (d.fee.status==='ready'&&!d.feeRequest?paymentMethodView(d):'');
}
// V2.4: auto-generated statement of claim (لائحة الدعوى).
const shortDate=s=>s?new Intl.DateTimeFormat('ar-BH-u-nu-latn',{day:'numeric',month:'long',year:'numeric'}).format(new Date(s)):'—';
// V2.4: one incomplete filing as a card — validity countdown and a «طلب استكمال» action.
function incompleteCard(d){
 const v=D.validity(d),court=d.topic.courts.find(c=>c.id===d.topic.courtId)?.name,pct=v?Math.max(4,Math.round(v.remainingDays/v.days*100)):100;
 const when=new Date(d.updatedAt||d.createdAt||Date.now());
 return '<article class="case-card'+(v&&v.remainingDays<=2?' urgent':'')+'"><header><div class="card-date"><strong>'+when.getDate()+'</strong><span>'+new Intl.DateTimeFormat('ar-BH-u-nu-latn',{month:'long'}).format(when)+'<small>'+when.getFullYear()+'</small></span></div><span class="tag">'+esc(statusLabel(d))+'</span></header>'+
 '<div class="card-body"><h3>'+esc(d.caseType||C.routes[d.route].label)+'</h3><ul class="meta">'+
 '<li>'+icon('file')+'<span>رقم الطلب <bdi>'+esc(D.caseNumber(d))+'</bdi></span></li>'+
 '<li>'+icon('layers')+'<span>'+C.routes[d.route].label+(d.reference?.number&&d.route!=='initial'?' · <bdi>'+esc(d.reference.number)+'</bdi>':'')+'</span></li>'+
 '<li>'+icon('building')+'<span>'+esc(court||'المحكمة لم تحدد بعد')+'</span></li>'+
 (d.preparation&&d.status==='prepared'?'<li>'+icon('card')+'<span>رقم الإعداد <bdi>'+esc(d.preparation.number)+'</bdi> · '+D.money(d.preparation.totalFils)+' د.ب</span></li>':'<li>'+icon('check')+'<span>الخطوة '+(d.step+1)+' من 4: '+esc(C.stepLabels[d.step])+'</span></li>')+
 '</ul>'+(v?'<div class="validity-bar" role="img" aria-label="المدة المتبقية '+v.remainingDays+' من '+v.days+' أيام"><span style="width:'+pct+'%"></span></div><p class="validity-text">'+(v.remainingDays===0?'تُلغى اليوم':'متبقٍ '+v.remainingDays+' '+(v.remainingDays===1?'يوم':v.remainingDays===2?'يومان':v.remainingDays<=10?'أيام':'يومًا'))+' من '+v.days+' · تُلغى تلقائيًا في '+shortDate(v.expiresAt)+'</p>':'')+'</div>'+
 '<footer><button class="icon-button" data-action="view-file" data-id="'+esc(d.id)+'" aria-label="تفاصيل الطلب '+esc(D.caseNumber(d))+'">'+icon('info')+'</button>'+(d.status==='draft'&&!['pending','paid'].includes(d.payment.status)?'<button class="icon-button" data-action="delete-draft" data-id="'+esc(d.id)+'" aria-label="حذف الطلب '+esc(D.caseNumber(d))+'">'+icon('trash')+'</button>':'')+'<span class="spacer"></span>'+btn(D.isLocked(d)?'عرض الطلب':'طلب استكمال',D.isLocked(d)?'view-file':'resume','pill dark small','','data-id="'+esc(d.id)+'"')+'</footer></article>';
}
// V2.4.2: each home tile opens its details.
function statDetailModal(kind,items){
 const V=C.validity;
 if(kind==='validity')return modal('مدد استكمال المعاملات','<p>تحسب المدة من تاريخ إنشاء الطلب أو إصدار رقم الإعداد، وتظهر المدة المتبقية على بطاقة كل طلب.</p><div class="rule-list">'+
  [['clock',V.incompleteDays+' أيام','المعاملة غير المستكملة بعد إصدار رقم الإعداد (بانتظار السداد عبر السداد الموحد أو فواتير بنفت). إذا لم تُسدد خلالها تُلغى تلقائيًا.'],
   ['file',V.draftDays+' أيام','الطلب المحفوظ كمسودة ولم يكتمل بعد. يُلغى تلقائيًا بعد انتهاء المدة.'],
   ['shield',V.draftDaysWithExemption+' يومًا','المسودة التي طُلب فيها الإعفاء من الرسوم، لحين البت في الطلب.']].map(([i,t,d])=>'<div class="rule-row">'+icon(i)+'<div><strong>'+t+'</strong><p>'+d+'</p></div></div>').join('')+'</div>'+notice('الطلب الملغى يظهر في قسم «طلبات أُلغيت تلقائيًا» في الصفحة الرئيسية، ولا يمكن استكماله؛ يلزم تقديم طلب جديد.','warn'),btn('فهمت','close-modal','primary'));
 const incomplete=items.filter(d=>!['registered','cancelled'].includes(d.status));
 const sets={incomplete:['الدعاوى غير المستكملة',incomplete,'لا توجد دعاوى غير مستكملة.'],awaiting:['بانتظار السداد برقم الإعداد',incomplete.filter(d=>d.status==='prepared'),'لا توجد طلبات بانتظار السداد.'],registered:['الدعاوى المسجلة',items.filter(d=>d.status==='registered'),'لا توجد دعاوى مسجلة من هذا المتصفح بعد.']};
 const [title,list,empty]=sets[kind]||sets.incomplete;
 const row=d=>{const v=D.validity(d);return '<li class="detail-row"><div><strong>'+esc(d.caseType||C.routes[d.route].label)+'</strong><small>رقم الطلب <bdi>'+esc(D.caseNumber(d))+'</bdi> · '+C.routes[d.route].label+'</small>'+
  (d.status==='prepared'?'<small>رقم الإعداد <bdi>'+esc(d.preparation.number)+'</bdi> · '+D.money(d.preparation.totalFils)+' د.ب</small>':'')+
  (v?'<small class="'+(v.remainingDays<=2?'danger-text':'')+'">متبقٍ '+v.remainingDays+' من '+v.days+' أيام · تُلغى في '+shortDate(v.expiresAt)+'</small>':d.registration?'<small>تاريخ القيد '+shortDate(d.registration.date)+'</small>':'')+
  '</div><div class="actions">'+(d.status==='registered'?btn('التفاصيل','view-file','secondary small','','data-id="'+esc(d.id)+'"')+btn('لائحة الدعوى','statement','soft small','','data-id="'+esc(d.id)+'"'):btn(d.status==='prepared'?'السداد والاستكمال':'طلب استكمال','resume','pill dark small','','data-id="'+esc(d.id)+'"'))+'</div></li>';};
 return modal(title+' <span class="count">'+list.length+'</span>',list.length?'<ul class="detail-list">'+list.map(row).join('')+'</ul>':'<div class="empty"><p>'+empty+'</p></div>',btn('إغلاق','close-modal','secondary'));
}
function preparationModal(){
 return modal('طلب استكمال برقم الإعداد','<p>أدخل رقم الإعداد الذي صدر عند استكمال الدعوى للسداد عبر السداد الموحد أو فواتير بنفت. تُقيد الدعوى بعد تأكيد السداد.</p>'+notice('رقم الإعداد صالح '+C.validity.incompleteDays+' أيام من تاريخ إصداره، وبعدها تُلغى المعاملة تلقائيًا.','warn')+'<div class="field"><label for="prep-number">رقم الإعداد</label><input id="prep-number" dir="ltr" inputmode="numeric" placeholder="7xxxxxxxxx" autocomplete="off"><small>10 أرقام تبدأ بالرقم 7.</small></div>',btn('إلغاء','close-modal','secondary')+btn('بحث واستكمال','find-preparation','primary','search'));
}
function guide(title,items,tone=''){return '<div class="guide-box '+tone+'">'+icon('info')+'<div><strong>'+title+'</strong><ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul></div></div>';}
function eligibleCases(d){
 const records=C.cases.filter(c=>c.route===d.route);
 return '<div class="eligible-list" id="eligible-cases"><h4>'+(d.route==='appeal'?'دعاوى وقرارات يمكن استئنافها':'أحكام استئنافية يمكن الطعن عليها بالتمييز')+'</h4>'+records.map(c=>{
  const rows=c.judgments.map(j=>{const a=D.appealAvailability({route:c.route,direct:'',reference:{status:'verified',data:c,judgment:j.id},demo:d.demo});
   const chosen=d.reference.status==='verified'&&d.reference.number===c.number&&d.reference.judgment===j.id;
   const tone=!a.allowed?'rose':a.late?'amber':a.status==='open'?'green':'amber';
   const text=!a.allowed?(a.status==='unknown'?'المدة غير متاحة':'غير متاح'):a.late?'بعد انتهاء المدة':a.status==='today'?'آخر يوم':'متبقٍ '+a.remainingDays+' أيام';
   return '<li class="'+(chosen?'chosen':'')+'"><div><strong>'+esc(j.label)+'</strong><small>'+esc(a.reason)+'</small></div><span class="badge '+tone+'">'+text+'</span>'+(a.allowed||a.status==='unknown'?btn(chosen?'مختار':'اختيار','pick-case',chosen?'soft small':'secondary small','', 'data-number="'+esc(c.number)+'" data-judgment="'+j.id+'"'+(chosen?' disabled':'')):'')+'</li>';}).join('');
  return '<article><header><bdi class="ltr">'+esc(c.number)+'</bdi><span>'+esc(c.type)+' · '+esc(c.court)+'</span>'+caseFlags(c)+'</header><ul>'+rows+'</ul></article>';
 }).join('')+'</div>';
}
function referenceBlock(d){
 if(d.route==='initial')return '';
 const isAppeal=d.route==='appeal',directs=C.directFilings.filter(x=>x.route===d.route),mode=d.direct?'direct':(d.mode||'case');
 let html='<section class="form-section"><h3 class="subheading">'+(isAppeal?'محل الاستئناف':'محل الطعن بالتمييز')+'</h3>'+
 radio('مصدر الطعن','mode',mode,[{id:'case',label:'دعوى أو حكم مسجل في المحاكم'},{id:'direct',label:'طعن مباشر دون رقم دعوى سابقة'}],true);
 if(mode==='direct'){
  const df=D.directFiling(d);
  html+='<div class="form-grid" style="margin-top:16px">'+select('نوع الطعن المباشر','direct',d.direct,directs.map(x=>({id:x.id,label:x.label+(x.enabled===false?' (غير مفعّل إلكترونيًا)':'')})),true,true)+'</div>'+
  (df?notice(df.enabled===false?esc(df.note):'المحكمة المختصة: <strong>'+esc(df.court)+'</strong> · رسم ثابت '+D.money(C.directFee.fils)+' د.ب لكل طلب.',df.enabled===false?'warn':'info'):notice('اختر نوع الطعن من القائمة. هذه الطعون تقدم مباشرة دون رقم دعوى سابقة.'));
  return html+'</section>';
 }
 html+=eligibleCases(d)+'<details class="manual-ref"'+(d.reference.status!=='idle'&&d.reference.status!=='verified'?' open':'')+'><summary>أو أدخل رقم الدعوى يدويًا</summary><div class="lookup-row">'+input(isAppeal?'رقم الدعوى أو ملف التنفيذ':'رقم الاستئناف أو حكم الغرفة','reference.number',d.reference.number,{ltr:true,help:'للتجربة: <bdi>'+(isAppeal?'01/2026/01001/1':'02/2026/02001/1')+'</bdi>'})+btn(d.reference.status==='loading'?'جارٍ التحقق…':'التحقق','lookup','secondary','search',d.reference.status==='loading'?'disabled':'')+'</div></details><div id="reference-result">';
 if(d.reference.status==='verified'){
  const r=d.reference.data;
  html+='<div class="court-box">'+caseFlags(r)+listData([['رقم الدعوى',r.number],['نوع القضية',r.type],['المحكمة مصدرة الحكم',r.court],['حالة الدعوى',r.state]])+'<div style="margin-top:18px">'+select(r.pending?'القرار أو الحكم محل الاستئناف':'الحكم محل الطعن','reference.judgment',d.reference.judgment,r.judgments,true)+'</div>'+availabilityPanel(d)+'</div>';
 }else if(d.reference.message)html+=notice(esc(d.reference.message),'error');
 return html+'</div></section>';
}
const identityLabels={personal:'الرقم الشخصي',passport:'رقم الجواز',gcc:'الرقم الخليجي',company:'رقم السجل التجاري',owners:'رقم قيد اتحاد الملاك',institution:'رقم قيد المؤسسة / الجمعية',government:'الهيئة الحكومية'};
const kindLabel={P:'نسبي',F:'ثابت',S:'معادلة خاصة'};
function subBasisText(d,s){
 const f=D.subFee(d,s),def=D.subDef(d,s.name),i=s.inputs||{};
 if(f.kind==='P')return D.money(D.toFils(s.amount)||0)+' د.ب';
 if(f.kind==='F')return 'مجهول القيمة';
 const F=C.feeRules.formulas[def.formula];
 return F.inputs.map(k=>C.feeRules.inputLabels[k].replace(' (د.ب)','')+': '+D.money(D.toFils(i[k])||0)).join('<br>');
}
function subFeeCell(d,s){const f=D.subFee(d,s);return f.kind==='P'?'<span class="badge">ضمن الرسم النسبي</span>':'<bdi>'+D.money(f.fils)+'</bdi>';}
function subInputs(d){
 const s=d.subEditor,def=D.subDef(d,s.name);
 if(!def)return '';
 if(def.kind==='P')return input('المبلغ المطالب به (د.ب)','subEditor.amount',s.amount,{required:true,inputmode:'decimal',ltr:true,placeholder:'0.000'});
 if(def.kind==='F')return '<div class="field"><label>الرسم</label><div class="derived"><span class="badge navy">رسم ثابت '+D.money(def.fils)+' د.ب</span> <small>طلب مجهول القيمة</small></div></div>';
 const F=C.feeRules.formulas[def.formula];
 return F.inputs.map(k=>input(C.feeRules.inputLabels[k],'subEditor.inputs.'+k,s.inputs?.[k]||'',{required:true,inputmode:'decimal',ltr:true,placeholder:'0.000'})).join('')+'<div class="full"><small class="formula-note">'+icon('info')+esc(F.label)+'</small></div>';
}
function subPreview(d){
 const s=d.subEditor;if(!D.subDef(d,s.name))return '';
 const f=D.subFee(d,s);
 return f.kind==='P'?'يدخل المبلغ في مجموع الطلبات النسبية، ويحتسب عليه الرسم النسبي مرة واحدة.':'رسم هذا الطلب: <strong><bdi>'+D.money(f.fils)+'</bdi> د.ب</strong>';
}
function statementDoc(d){
 const s=D.statementData(d),people=(list)=>list.map(p=>'<li><strong>'+esc(p.name)+'</strong> — '+esc(p.type)+': <bdi>'+esc(p.identity)+'</bdi></li>').join('')||'<li>—</li>';
 return '<article class="statement" id="statement-doc"><header><p>مملكة البحرين · وزارة العدل والشؤون الإسلامية والأوقاف</p><h2>'+esc(s.title)+'</h2><p>مقدمة إلى: <strong>'+esc(s.court||'المحكمة المختصة')+'</strong></p></header>'+
 '<dl class="statement-meta"><div><dt>رقم القضية</dt><dd><bdi>'+esc(D.caseNumber(d))+'</bdi></dd></div><div><dt>نوع الدعوى</dt><dd>'+esc(s.caseType)+'</dd></div><div><dt>الموضوع</dt><dd>'+esc(s.topic)+'</dd></div><div><dt>التاريخ</dt><dd>'+esc(s.date)+'</dd></div></dl>'+
 (s.reference?'<p><strong>الحكم المطعون فيه:</strong> '+esc(s.reference.judgment)+' في الدعوى رقم <bdi>'+esc(s.reference.number)+'</bdi> الصادر من '+esc(s.reference.court)+'.</p>':'')+
 '<section><h3>'+esc(s.claimantLabel)+'</h3><ul>'+people(s.claimants)+'</ul>'+(s.representative?'<p>ويمثله: '+esc(s.representative.kind)+' رقم <bdi>'+esc(s.representative.number)+'</bdi>'+(s.representative.lawyer?' — '+esc(s.representative.lawyer):'')+'</p>':'')+'</section>'+
 '<section><h3>'+esc(s.defendantLabel)+'</h3><ul>'+people(s.defendants)+'</ul></section>'+
 '<section><h3>الطلبات وأسبابها</h3><ol>'+s.requests.map(r=>'<li><strong>'+esc(r.name)+'</strong>'+(r.amount?(r.kind==='P'?' بمبلغ ':' — أساس احتساب الرسم ')+'<bdi>'+esc(r.amount)+'</bdi> د.ب':'')+' — موجه ضد: '+esc(r.against)+(r.reason?'<p>'+esc(r.reason)+'</p>':'')+'</li>').join('')+'</ol>'+(s.total!=='0.000'?'<p><strong>مجموع المبالغ المطالب بها:</strong> <bdi>'+esc(s.total)+'</bdi> د.ب</p>':'')+'</section>'+
 '<section><h3>لذلك</h3><p>يلتمس '+esc(s.claimantLabel)+' من عدالة المحكمة الحكم له بالطلبات المبينة أعلاه، مع إلزام '+esc(s.defendantLabel)+' بالرسوم والمصروفات.</p></section>'+
 '<footer><p>مقدم الطلب: '+esc(s.applicant)+'</p><p class="muted">لائحة مُنشأة تلقائيًا من بيانات الطلب — نموذج تجريبي.</p></footer></article>';
}
function statementPage(d){
 return breadcrumb('لائحة الدعوى')+'<div class="page-head"><div><p class="eyebrow">'+esc(D.caseNumber(d))+'</p><h1 id="step-heading" tabindex="-1">لائحة الدعوى</h1><p>أُنشئت تلقائيًا من بيانات الطلب. يمكنك طباعتها أو حفظها.</p></div><div class="actions">'+btn('طباعة','print','secondary','print')+btn('حفظ اللائحة','statement-download','primary','download')+btn('رجوع','statement-back','secondary','right')+'</div></div><section class="panel statement-wrap">'+statementDoc(d)+'</section>';
}
function wizard(d,errorList=[],busy=false){
 errors=errorList;
 const titles=['مقدم الطلب والأطراف','موضوع الدعوى والمحكمة','المرفقات وطريقة الجلسة','راجع طلبك قبل التأكيد'];
 const subtitles=['حدد نوع الدعوى وصفتك، ثم أكمل أطراف الدعوى وصفاتهم.','حدد الموضوع، ثم أضف الطلبات وأسبابها؛ يُحتسب الرسم تلقائيًا.','أرفق المستندات المطلوبة واختر طريقة حضور الجلسة.','تحقق من البيانات والمستندات والرسوم وطريقة السداد قبل إتمام الإجراء.'];
 const icons=['users','file','upload','check'];
 const action=D.finalAction(d.fee,d),finalDisabled=!d.ack||action==='unavailable'||busy||!D.appealAvailability(d).allowed||!D.caseTypeOptions(d).includes(d.caseType);
 const content=[applicant,topic,attachments,review][d.step](d);
 return breadcrumb('رفع دعوى قضائية')+'<div class="page-head"><div><p class="eyebrow">'+C.routes[d.route].label+'</p><h1>رفع دعوى قضائية</h1><p>أكمل بيانات طلبك خطوة بخطوة. يمكنك الحفظ والعودة لاحقًا.</p></div><div class="actions">'+btn('حفظ المسودة','save','secondary','save',busy?'disabled':'')+btn('حفظ والخروج','save-exit','secondary','',busy?'disabled':'')+'</div></div><div class="wizard-layout"><aside class="wizard-side"><div class="panel"><ol class="step-list">'+C.stepLabels.map((l,i)=>'<li><button class="step-link '+(i===d.step?'active':i<d.step?'done':'')+'" data-action="step" data-step="'+i+'" '+(i>d.maxStep?'disabled':'')+' '+(i===d.step?'aria-current="step"':'')+'><span class="step-number">'+(i<d.step?icon('check'):i+1)+'</span><span><strong>'+l+'</strong><small>'+(i===d.step?'الخطوة الحالية':i<d.step?'يمكنك العودة للتعديل':'')+'</small></span></button></li>').join('')+'</ol><div class="draft-info">رقم القضية<strong class="ltr">'+esc(D.caseNumber(d))+'</strong><span id="last-saved">'+date(d.updatedAt)+'</span></div></div><div class="side-help">'+icon('shield')+'<strong>مسودتك تحتفظ بتقدمك</strong>احفظ في أي وقت وعد لاحقًا من «الدعاوى غير المستكملة». '+(D.validity(d)?'صالحة حتى '+shortDate(D.validity(d).expiresAt)+'.':'')+'</div></aside><div><section class="panel form-card"><div class="section-heading"><div class="number-box">'+icon(icons[d.step])+'</div><div><h2 id="step-heading" tabindex="-1">'+titles[d.step]+'</h2><p>'+subtitles[d.step]+'</p></div><span class="required-note"><span class="req">*</span> حقول مطلوبة</span></div>'+errorSummary(errorList)+content+
 '<div class="bottom-actions">'+btn('رجوع','back','secondary','right',busy?'disabled':'')+btn('حفظ المسودة','save','secondary','save',busy?'disabled':'')+'<span class="spacer"></span>'+(d.step===D.LAST_STEP?btn(action==='fee-request'?'حفظ كمسودة وتقديم '+(d.feeRequest==='deferral'?'طلب التأجيل':'طلب الإعفاء'):action==='pay'?'دفع':action==='register'?'تسجيل':action==='prepare'?'استكمال الدعوى وإصدار رقم الإعداد':'بانتظار الرسوم','final','primary',action==='pay'?'card':'check',finalDisabled?'disabled':''):btn('مواصلة','next','primary','left',busy?'disabled':''))+'</div><div class="save-status">آخر حفظ: '+date(d.updatedAt)+'</div></section></div></div>';
}
function modal(title,body,actions=''){return '<div class="modal-head"><h2 id="modal-title">'+title+'</h2><button class="icon-button" data-action="close-modal" aria-label="إغلاق">'+icon('close')+'</button></div><div class="modal-body">'+body+'</div>'+(actions?'<div class="modal-actions">'+actions+'</div>':'');}
function routeModal(){return modal('ما نوع الطلب الذي ترغب بتقديمه؟','<p>اختر المسار المناسب للبدء بإعداد طلبك.</p><div class="route-options">'+Object.entries(C.routes).map(([id,r])=>'<button class="route-card" data-action="choose-route" data-route="'+id+'"><span class="route-icon">'+icon(r.icon)+'</span><span><strong>'+r.label+'</strong><small>'+r.description+'</small></span><span class="arrow">'+icon('chevron')+'</span></button>').join('')+'</div>');}
function demoModal(d,defaults={}){
 const demo={mapping:'configured',asOfDate:C.demoRules.asOfDate,court:'single',fee:'payable',reference:'valid',payment:'success',identity:'valid',cardLimit:'standard',...defaults,...d?.demo};
 return modal('إعدادات التجربة','<p>هذه الخيارات مخصصة لاستعراض الحالات المختلفة. لا تمثل قواعد أو نتائج قضائية فعلية.</p><div class="demo-grid">'+
 input('تاريخ اليوم في المحاكاة','demo.asOfDate',demo.asOfDate,{type:'date',required:true,full:true,help:'غيّر التاريخ لتجربة اقتراب المدة أو انتهائها، دون تغيير الموعد النهائي للحكم.'})+
 select('نتيجة المحكمة','demo.court',demo.court,[{id:'single',label:'محكمة واحدة'},{id:'multiple',label:'عدة محاكم'},{id:'empty',label:'لا توجد محكمة'},{id:'error',label:'تعذر الاتصال'}])+
 select('نتيجة الرسوم','demo.fee',demo.fee,[{id:'payable',label:'رسوم محسوبة وفق قواعد الرسوم'},{id:'zero',label:'بدون رسوم'},{id:'error',label:'تعذر احتساب الرسوم'}])+
 select('التحقق من مرجع الطعن','demo.reference',demo.reference,[{id:'valid',label:'مرجع متاح ومؤهل تجريبيًا'},{id:'missing',label:'السجل غير متاح'},{id:'ineligible',label:'غير مؤهل للطعن'},{id:'error',label:'تعطل خدمة التحقق'}])+
 select('ربط أنواع الاستئناف والتمييز','demo.mapping',demo.mapping,[{id:'configured',label:'ربط تجريبي متاح'},{id:'missing',label:'لا يوجد نوع طعن مرتبط'}])+
 select('استرجاع بيانات الهوية','demo.identity',demo.identity,[{id:'valid',label:'بيانات تجريبية متاحة'},{id:'missing',label:'لا توجد بيانات'},{id:'error',label:'تعذر الاتصال'}])+
 select('نتيجة الدفع والتسجيل','demo.payment',demo.payment,[{id:'success',label:'دفع وتسجيل ناجحان'},{id:'failure',label:'فشل الدفع'},{id:'pending',label:'الدفع معلق'},{id:'registration',label:'نجاح الدفع وتعذر التسجيل'}])+
 select('الحد الائتماني للبطاقة','demo.cardLimit',demo.cardLimit,[{id:'standard',label:'1,000.000 د.ب (افتراضي)'},{id:'low',label:'10.000 د.ب (لتجربة تجاوز الحد)'}])+'</div><div class="demo-rules"><strong>افتراضات النموذج، تحتاج اعتمادًا قبل التنفيذ الفعلي:</strong><ul><li>الملف حتى 10 ميغابايت، و3 ملفات لكل فئة؛ PDF / JPG / PNG.</li><li>المبالغ غير سالبة، وحتى 3 منازل عشرية؛ طلب فرعي مطلوب للدعاوى المدنية والتجارية والصغيرة والفواتير في سياسة العرض؛ اختياري لبقية الأنواع.</li><li>طرف واحد على الأقل لكل صفة في هذا السيناريو.</li><li>الوكالة مطلوبة للدور الخاص بها؛ المبنى والطريق والمجمع مطلوبة للعنوان المحلي.</li><li>الجنسيات والجهات وأنواع الدعاوى أمثلة جزئية. مستندات الطعون أمثلة مقترحة.</li></ul></div>',(d&&d.status!=='registered'&&!['pending','paid'].includes(d.payment.status)?btn('ملء الخطوة ببيانات تجريبية','fill-demo','secondary','plus'):'')+btn('تطبيق الإعدادات','apply-demo','primary'));
}
function guideModal(){return modal('دليل الخدمة','<p>نموذج تفاعلي لرحلة رفع الدعوى. جميع الإجراءات محاكاة؛ الحفظ على هذا المتصفح فقط.</p><details open><summary>كيف أبدأ؟</summary><p>اختر «رفع دعوى جديدة» ثم المسار. أكمل الخطوات الأربع، ويمكنك حفظ طلبك في أي وقت.</p></details><details><summary>كيف أجرب الاستئناف والتمييز؟</summary><p>للاستئناف استخدم 01/2026/01001/1. للتمييز استخدم 02/2026/02001/1. اضغط التحقق ثم اختر الحكم التجريبي، أو ابدأ مباشرة من إشعارات التقديم والقضايا المرتبطة. تظهر المدة بحسب تاريخ المحاكاة الذي يمكن تغييره من إعدادات التجربة.</p></details><details><summary>متى تظهر المحكمة؟</summary><p>بعد إدخال الموضوع الرئيسي والمواضيع الفرعية ثم حفظ الموضوع والمحكمة المختصة. تظهر المحكمة مباشرة إذا كانت واحدة، وتختار من القائمة إذا تعددت. يمكنك استعراض الحالات من إعدادات التجربة.</p></details><details><summary>أين تحفظ البيانات والمستندات؟</summary><p>في مساحة هذا المتصفح على جهازك. لا تنتقل إلى جهاز آخر أو إلى GitHub. مسح بيانات الموقع يحذف المسودات. استخدم مستندات تجريبية فقط.</p></details><details><summary>ما رقم الإعداد؟</summary><p>إذا اخترت السداد الموحد أو فواتير بنفت (أو تجاوزت الرسوم الحد الائتماني للبطاقة)، أو طلبت تأجيل الرسم، يصدر رقم إعداد بعد استكمال الدعوى. استخدمه في «استكمال طلب برقم الإعداد» في ملفاتي لتأكيد السداد أو استكمال طلب التأجيل وقيد الدعوى.</p></details><details><summary>كيف أعدّل الطلبات بعد القيد؟</summary><p>من تفاصيل الدعوى المسجلة اختر «تقديم لائحة تعديل الطلبات»، وعدّل المبالغ؛ يحتسب فرق الرسم تلقائيًا.</p></details><details><summary>هل الدفع أو التسجيل حقيقي؟</summary><p>لا. زر الدفع يفتح محاكاة دون بيانات بطاقة أو خصم مالي. الأرقام والإيصالات تجريبية.</p></details><details><summary>كيف أجرب بسرعة؟</summary><p>من «إعدادات التجربة»، استخدم «ملء الخطوة ببيانات تجريبية» لتجهيز بيانات افتراضية للخطوة الحالية.</p></details>',btn('فهمت','close-modal','primary'));}
function preparedResult(d){
 const p=d.preparation,deferral=p.method==='deferral';
 return breadcrumb('رقم الإعداد')+'<div class="success-page panel"><div class="success-heading"><div class="success-symbol">'+icon(deferral?'clock':'card')+'</div><p class="eyebrow">خدمة رفع دعوى قضائية · محاكاة</p><h1 id="step-heading" tabindex="-1">'+(deferral?'اكتملت الدعوى — استكمل طلب تأجيل الرسم':'اكتملت الدعوى — بانتظار السداد')+'</h1><p>'+(deferral?'استخدم رقم الإعداد لاستكمال إجراءات طلب تأجيل الرسم. تقيد الدعوى بعد البت في الطلب.':(p.method==='benefit'?'ادفع الفاتورة برقم الإعداد عبر بنفت (BenefitPay). تقيد الدعوى بعد تأكيد السداد.':'ادفع برقم الإعداد عبر نظام السداد الموحد. تقيد الدعوى بعد تأكيد السداد.'))+'</p></div><div class="success-content"><div class="receipt-reference"><small>رقم الإعداد</small><strong id="prep-result-number">'+esc(p.number)+'</strong></div>'+listData([['مسار الطلب',C.routes[d.route].label],['نوع الدعوى',d.caseType],['مجموع الرسوم (د.ب)',D.money(p.totalFils)],['طريقة السداد',deferral?'طلب تأجيل الرسم':p.method==='benefit'?'فواتير بنفت':'السداد الموحد'],['تاريخ الإصدار',date(p.issuedAt)]])+'<hr class="divider">'+
 (deferral?'<div class="form-grid">'+select('سبب طلب التأجيل','deferralDraft.reason',d.deferralDraft?.reason||'',C.paymentRules.deferralReasons,true,true)+input('بيان مختصر','deferralDraft.note',d.deferralDraft?.note||'',{full:true})+'</div><div class="actions">'+btn('تقديم طلب التأجيل (محاكاة القبول)','settle-preparation','primary','check')+'</div>':
 '<div class="actions">'+btn('تأكيد السداد وقيد الدعوى (محاكاة)','settle-preparation','primary','check')+'</div>')+
 '<div class="actions" style="margin-top:12px">'+btn('لائحة الدعوى','statement','secondary','file','data-id="'+esc(d.id)+'"')+btn('العودة إلى الرئيسية','home','secondary','right')+'</div>'+notice('ادفع برقم الإعداد خلال '+C.validity.incompleteDays+' أيام (حتى '+shortDate(D.validity(d)?.expiresAt)+')، وإلا تُلغى المعاملة تلقائيًا.','warn')+'<div class="service-note">رقم الإعداد ومحاكاة السداد والتأجيل للتجربة فقط.</div></div></div>';
}
function result(d,pending=false){
 if(d.status==='prepared')return preparedResult(d);
 const paid=d.payment.status==='paid',registered=d.status==='registered';
 const title=registered?'اكتملت التجربة بنجاح':paid?'تم الدفع التجريبي، والتسجيل لم يكتمل':'عملية الدفع التجريبية معلقة';
 return breadcrumb('حالة الطلب')+'<div class="success-page panel"><div class="success-heading"><div class="success-symbol">'+icon(registered?'check':paid?'card':'clock')+'</div><p class="eyebrow">خدمة رفع دعوى قضائية · محاكاة</p><h1>'+title+'</h1><p>'+(registered?'تم إنشاء سجل تجريبي على هذا المتصفح. لم تُسجَّل دعوى فعلية.':paid?'لن يُطلب منك الدفع مجددًا. أعد محاولة التسجيل من العملية نفسها.':'تحقق من حالة العملية القائمة قبل محاولة الدفع مجددًا.')+'</p></div><div class="success-content"><div class="receipt-reference"><small>'+(registered?'رقم القيد التجريبي':'مرجع عملية الدفع التجريبية')+'</small><strong>'+esc(registered?D.caseNumber(d):d.payment.id)+'</strong></div>'+listData([['مسار الطلب',C.routes[d.route].label],['الموضوع الرئيسي',topicLabel(d)],['المحكمة',d.topic.courts.find(c=>c.id===d.topic.courtId)?.name],['حالة الدفع',d.payment.status==='paid'?(d.payment.method==='sadad'?'مدفوع عبر السداد الموحد':d.payment.method==='benefit'?'مدفوع عبر فواتير بنفت':'مدفوع بالبطاقة البنكية'):d.payment.status==='deferred'?'الرسم مؤجل بقرار (محاكاة)':d.payment.status==='exempted'?'معفاة من الرسوم بقرار (محاكاة)':d.payment.status==='pending'?'معلق':'لا توجد رسوم'],...(d.preparation?[['رقم الإعداد',d.preparation.number]]:[]),['رقم القضية',D.caseNumber(d)],['الرسوم (د.ب)',D.money(d.fee.items.reduce((s,x)=>s+x.fils,0))]])+'<hr class="divider"><div class="actions">'+(registered?btn('لائحة الدعوى','statement','primary','file','data-id="'+esc(d.id)+'"')+btn('تنزيل الإيصال التجريبي','receipt','secondary','download')+btn('طباعة','print','secondary','print'):paid?btn('إعادة محاولة التسجيل','retry-registration','primary','refresh'):btn('التحقق من حالة الدفع','check-payment','primary','refresh'))+btn('العودة إلى الرئيسية','home','secondary','right')+'</div><div class="service-note">هذه النتيجة للتجربة فقط، ولا تثبت تقديم دعوى أو سداد رسوم فعلية.</div></div></div>';
}
root.LawsuitUI={partyModal,statDetailModal,incompleteCard,preparationModal,statementPage,statementDoc,eligibleCases,subPreview,subtopicTable,parties,partyTable,amendPage,amendQuoteView,statusLabel,caseTypeSection,icon,btn,input,select,notice,addr,date,listData,errorSummary,dashboard,casePage,draftPage,draftRows,filingNotificationRows,wizard,modal,routeModal,demoModal,guideModal,result,fieldId,topicLabel};
})(window);
