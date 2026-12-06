/* All catalogues and service responses below are illustrative, not judicial rules. */
(function (root) {
 'use strict';
 const data = {
  routes: {
   initial: {label:'دعوى ابتدائية',short:'ابتدائي',description:'تقديم دعوى جديدة أمام محاكم الدرجة الأولى.',roles:['المدعي','المدعى عليه'],icon:'file'},
   appeal: {label:'استئناف',short:'استئناف',description:'الطعن على حكم في دعوى محسومة، أو على قرار قابل للاستئناف في دعوى لم تحسم، أو على قرارات التنفيذ.',roles:['المستأنف','المستأنف ضده'],icon:'layers'},
   cassation: {label:'تمييز',short:'تمييز',description:'تقديم طعن بالتمييز على حكم استئنافي أو حكم غرفة البحرين لتسوية المنازعات.',roles:['الطاعن','المطعون ضده'],icon:'scale'}
  },
  caseTypes: ['مدنية','مدنية مستعجلة','دعاوى المطالبات الصغيرة - مدني','دعاوى الفواتير - مدني','تجارية','عمالية - من العامل','شرعية','دعاوى الفرز والتجنيب','دعاوى التحكيم'],
  // Illustrative mapping only; Courts Administration must approve the production catalogue.
  challengeMappings:[
   {initialType:'مدنية',appealType:'استئناف مدني',cassationTypes:['تمييز مدني']},
   {initialType:'تجارية',appealType:'استئناف تجاري',cassationTypes:['تمييز تجاري']},
   // V2: filings that were previously registered internally only.
   {initialType:'تنفيذ',appealType:'استئناف قرارات التنفيذ',cassationTypes:[],internal:true},
   {initialType:'غرفة البحرين لتسوية المنازعات',appealType:'حكم غرفة البحرين لتسوية المنازعات',cassationTypes:['تمييز أحكام غرفة البحرين لتسوية المنازعات'],internal:true}
  ],
  applicantRoles: [{id:'self',label:'مقدم الطلب لشخصه'},{id:'agency',label:'وكيل بوكالة'},{id:'lawfirm',label:'ممثل قانوني عن مكتب محاماة'},{id:'government',label:'ممثل قانوني لجهة حكومية'}],
  governments:['أمانة العاصمة','وزارة العدل والشؤون الإسلامية والأوقاف','إدارة الإصلاح والتأهيل','إدارة الاستملاك والتعويض'],
  identityTypes:[{id:'personal',label:'الرقم الشخصي'},{id:'company',label:'سجل تجاري'},{id:'government',label:'هيئة حكومية'}],
  governmentEntities:[{id:'GOV-01',label:'أمانة العاصمة'},{id:'GOV-02',label:'وزارة العدل والشؤون الإسلامية والأوقاف'},{id:'GOV-03',label:'إدارة الإصلاح والتأهيل'},{id:'GOV-04',label:'إدارة الاستملاك والتعويض'}],
  identityRecords:{
   personal:[{identity:'DEMO-ID-001',name:'طرف تجريبي أول',gender:'ذكر',nationality:'بحريني'},{identity:'DEMO-ID-002',name:'طرف تجريبي ثانٍ',gender:'أنثى',nationality:'بحريني'},{identity:'DEMO-USER-01',name:'مستخدم تجريبي',gender:'ذكر',nationality:'بحريني'}],
   company:[{identity:'DEMO-CR-001',name:'شركة المثال التجريبية'},{identity:'DEMO-CR-002',name:'مؤسسة العرض التجريبية'}]
  },
  nationalities:['بحريني','سعودي','إماراتي','كويتي','عماني','قطري','مصري','أردني','هندي','باكستاني','أخرى'],
  topics: [
   {id:'civil',label:'مطالبات أو تعويضات مدنية',sub:['مطالبة مالية','تعويض عن ضرر مادي','تعويض عن ضرر معنوي']},
   {id:'contract',label:'مطالبات عقود المقاولات',sub:['مستحقات عقد','تعويض عن تأخير','تكلفة إصلاح']},
   {id:'interference',label:'منع التعرض',sub:['طلب منع التعرض','تعويض مرتبط بالطلب']},
   {id:'property',label:'وضع اليد على العقار',sub:['طلب متعلق بالعقار','تعويض مرتبط بالعقار']},
   {id:'foreign',label:'وضع صيغة تنفيذية على حكم من دولة أجنبية',sub:['مبلغ محكوم به','مصروفات']},
   {id:'gcc',label:'وضع صيغة تنفيذية على حكم من مجلس التعاون',sub:['مبلغ محكوم به','مصروفات']},
   {id:'partition',label:'فرز وتجنيب عقار أو مال شائع',sub:['قيمة حصة المدعي في المال الشائع','طلب بيع المال الشائع لتعذر القسمة','مصروفات الخبرة']},
   {id:'arbitration',label:'دعاوى التحكيم',sub:['بطلان حكم تحكيم','وضع صيغة تنفيذية على حكم تحكيم','تعيين محكم أو رده']},
   {id:'execution',label:'التظلم من قرارات قاضي التنفيذ',sub:['إلغاء قرار التنفيذ','وقف إجراءات التنفيذ']},
   {id:'bcdr',label:'الطعن على أحكام غرفة البحرين لتسوية المنازعات',sub:['المبلغ المحكوم به','التعويض المحكوم به']}
  ],
  // Fixed sample dates use the visible simulation clock, never an asserted legal time limit.
  cases:[
   {route:'appeal',number:'01/2026/01001/1',type:'مدنية',originalType:'مدنية',jurisdiction:'مدني',court:'الصغرى المدنية',state:'محسومة — تجريبية',original:'01/2026/01001/1',topic:'civil',
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المدعى عليه',applicant:true},{identityType:'personal',identity:'DEMO-ID-001',originalRole:'المدعي'},{identityType:'company',identity:'DEMO-CR-002',originalRole:'المدعي'}],
    requests:[{name:'مطالبة مالية',amount:'1200.000'},{name:'تعويض عن ضرر مادي',amount:'250.000'}],
    judgments:[{id:'J-01',label:'الحكم التجريبي الأول · 01/10/2026',date:'2026-10-01',deadline:'2026-11-20',eligible:true},
     {id:'J-02',label:'الحكم التجريبي الثاني · 15/10/2026',date:'2026-10-15',deadline:'2026-11-14',eligible:true}]},
   {route:'cassation',number:'02/2026/02001/1',type:'استئناف مدني',originalType:'مدنية',jurisdiction:'مدني',court:'محكمة الاستئناف العليا المدنية',state:'محسومة — تجريبية',original:'01/2026/01001/1',topic:'civil',
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المستأنف',applicant:true},{identityType:'personal',identity:'DEMO-ID-001',originalRole:'المستأنف ضده'}],
    requests:[{name:'مطالبة مالية',amount:'1200.000'}],
    judgments:[{id:'J-01',label:'الحكم الاستئنافي التجريبي الأول · 01/10/2026',date:'2026-10-01',deadline:'2026-11-18',eligible:true},
     {id:'J-02',label:'الحكم الاستئنافي التجريبي الثاني · 15/10/2026',date:'2026-10-15',deadline:'2026-11-10',eligible:true},
     {id:'J-03',label:'حكم غير متاح للتمييز — مثال تجريبي',date:'2026-10-20',deadline:'2026-11-20',eligible:false,reason:'حالة الحكم المحدد لا تتيح التمييز في هذا السيناريو.'},
     {id:'J-04',label:'حكم بانتظار بيانات المدة — مثال تجريبي',date:'2026-10-21',deadline:null,eligible:true}]},
   // V2: first-instance case still pending; only decisions listed in interimAppealPolicy can be appealed now.
   {route:'appeal',number:'01/2026/01077/1',type:'تجارية',originalType:'تجارية',jurisdiction:'تجاري',court:'الكبرى المدنية',state:'منظورة — لم تحسم',pending:true,original:'01/2026/01077/1',topic:'civil',
    parties:[{identityType:'company',identity:'DEMO-CR-001',originalRole:'المدعي',applicant:true},{identityType:'personal',identity:'DEMO-ID-002',originalRole:'المدعى عليه'}],
    requests:[{name:'مطالبة مالية',amount:'5000.000'}],
    judgments:[{id:'D-01',label:'حكم بعدم الاختصاص · 20/10/2026',kind:'jurisdiction',date:'2026-10-20',deadline:'2026-11-19',eligible:true},
     {id:'D-02',label:'حكم وقتي في طلب مستعجل · 01/11/2026',kind:'interim',date:'2026-11-01',deadline:'2026-11-16',eligible:true},
     {id:'D-03',label:'قرار تمهيدي بندب خبير · 05/11/2026',kind:'preparatory',date:'2026-11-05',deadline:'2026-11-20',eligible:true}]},
   // V2: execution decisions (previously registered internally).
   {route:'appeal',number:'05/2026/05001/1',type:'تنفيذ',originalType:'تنفيذ',jurisdiction:'تنفيذ',court:'محكمة التنفيذ',state:'ملف تنفيذ قائم',internal:true,original:'05/2026/05001/1',topic:'execution',
    courts:['المحكمة الكبرى المدنية بصفتها الاستئنافية'],
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المنفذ ضده',applicant:true},{identityType:'company',identity:'DEMO-CR-002',originalRole:'طالب التنفيذ'}],
    requests:[{name:'إلغاء قرار التنفيذ',amount:'0.000'}],
    judgments:[{id:'E-01',label:'قرار قاضي التنفيذ بالحجز · 06/11/2026',kind:'execution',date:'2026-11-06',deadline:'2026-11-17',eligible:true}]},
   // V2: Bahrain Chamber for Dispute Resolution judgment, cassation filed directly (previously internal only).
   {route:'cassation',number:'06/2026/06001/1',type:'حكم غرفة البحرين لتسوية المنازعات',originalType:'غرفة البحرين لتسوية المنازعات',jurisdiction:'غرفة تسوية المنازعات',court:'غرفة البحرين لتسوية المنازعات',state:'محسومة',internal:true,original:'06/2026/06001/1',topic:'bcdr',
    parties:[{identityType:'company',identity:'DEMO-CR-001',originalRole:'المدعي',applicant:true},{identityType:'company',identity:'DEMO-CR-002',originalRole:'المدعى عليه'}],
    requests:[{name:'المبلغ المحكوم به',amount:'20000.000'}],
    judgments:[{id:'B-01',label:'حكم الغرفة النهائي · 25/10/2026',date:'2026-10-25',deadline:'2026-11-24',eligible:true}]}
  ],
  attachments:[
   {id:'foreign-agency',name:'الوكالة الخارجية مصدقة ومترجمة',required:false},
   {id:'identity',name:'نسخة من بطاقة الهوية أو مستخرج السجل التجاري للمدعي',required:true},
   {id:'statement',name:'بيان موضوع الدعوى ووقائعها وطلبات المدعي',required:true},
   {id:'agency',name:'نسخة من التوكيل الصادر للمدعي',required:false},
   {id:'defendant',name:'نسخة من بطاقة الهوية أو مستخرج السجل التجاري للمدعى عليه',required:false},
   {id:'claim',name:'سند المطالبة',required:false},
   {id:'other',name:'مستندات أخرى',required:false},
   {id:'translation',name:'الترجمة المعتمدة للمستندات المقدمة',required:false},
   {id:'expert',name:'تقارير الخبراء - إن وجدت',required:false},
   {id:'criminal',name:'الحكم الجنائي مع ما يفيد إعلانه وعدم استئنافه',required:false}
  ],
  requestPolicy:{requiredCaseTypes:['مدنية','تجارية','دعاوى المطالبات الصغيرة - مدني','دعاوى الفواتير - مدني']},
  demoRules:{asOfDate:'2026-11-12',maxFileBytes:10*1024*1024,maxFilesPerCategory:3,extensions:['pdf','png','jpg','jpeg'],amountDecimals:3},
  // V2: four steps; applicant and parties are merged into one step.
  stepLabels:['مقدم الطلب والأطراف','موضوع الدعوى','المرفقات والجلسة','المراجعة والتأكيد'],
  // V2: parties are linked to the source entity; the applicant never sees the retrieved personal data.
  partySources:{personal:'الإحصاء (هيئة المعلومات والحكومة الإلكترونية)',company:'السجلات التجارية (سجلات)',government:'دليل الجهات الحكومية'},
  // V2: power-of-attorney sources. Foreign POAs are entered manually with a certified copy.
  agencyKinds:[{id:'local',label:'وكالة محلية (موثقة في البحرين)'},{id:'foreign',label:'وكالة خارجية (صادرة خارج البحرين)'}],
  localAgencies:[{number:'DEMO-POA-001',principal:'DEMO-USER-01',status:'سارية'},{number:'DEMO-POA-002',principal:'DEMO-CR-001',status:'سارية'},{number:'DEMO-POA-009',principal:'DEMO-ID-001',status:'منتهية'}],
  // V2: interim decisions in undecided cases that may be appealed separately (illustrative; needs approval).
  interimAppealPolicy:{
   appealable:{jurisdiction:'حكم بعدم الاختصاص',interim:'حكم وقتي أو مستعجل',stay:'قرار بوقف الدعوى',execution:'قرار من قاضي التنفيذ'},
   notAppealable:{preparatory:'القرارات التمهيدية لا تقبل الاستئناف إلا مع الحكم المنهي للخصومة.'}
  },
  // V2: configurable fee rules (PLACEHOLDERS — values are not the official tariff and need approval).
  feeRules:{
   general:{label:'الرسم النسبي على قيمة الطلبات',method:'percent',rate:0.02,minFils:5000,maxFils:2000000},
   byCaseType:{
    'دعاوى الفرز والتجنيب':{label:'رسم دعوى الفرز (نسبة من قيمة حصة المدعي)',method:'percent',rate:0.01,minFils:10000,maxFils:300000,note:'يحتسب على قيمة حصة المدعي في المال الشائع وليس على مجموع قيمة المال.'},
    'دعاوى التحكيم':{label:'رسم دعوى التحكيم (رسم ثابت)',method:'fixed',fils:50000,note:'رسم ثابت لا يرتبط بقيمة النزاع في قاعدة التجربة.'},
    'استئناف قرارات التنفيذ':{label:'رسم استئناف قرار التنفيذ (رسم ثابت)',method:'fixed',fils:20000},
    'تمييز أحكام غرفة البحرين لتسوية المنازعات':{label:'رسم الطعن بالتمييز (نسبة من المبلغ المطعون فيه)',method:'percent',rate:0.01,minFils:20000,maxFils:500000}
   },
   byRoute:{appeal:{factor:0.5,label:'رسم الاستئناف (نصف الرسم النسبي)'},cassation:{factor:0.5,label:'رسم التمييز (نصف الرسم النسبي)'}},
   // V2.2: per-request rules by request type (override the case-type / general rate for that request).
   bySubrequest:{
    'مصروفات':{method:'none',label:'لا رسم'},
    'مصروفات الخبرة':{method:'none',label:'لا رسم'},
    'طلب منع التعرض':{method:'fixed',fils:10000,label:'رسم ثابت'},
    'طلب متعلق بالعقار':{method:'fixed',fils:20000,label:'رسم ثابت'},
    'طلب بيع المال الشائع لتعذر القسمة':{method:'fixed',fils:20000,label:'رسم ثابت'},
    'تعيين محكم أو رده':{method:'fixed',fils:15000,label:'رسم ثابت'},
    'إلغاء قرار التنفيذ':{method:'fixed',fils:10000,label:'رسم ثابت'},
    'وقف إجراءات التنفيذ':{method:'fixed',fils:10000,label:'رسم ثابت'}
   },
   fixed:[{label:'رسوم اللائحة',fils:1000},{label:'رسوم الإحضاريات (لكل طرف خصم)',fils:1000,perOpponent:true}],
   cassationBail:{label:'كفالة الطعن بالتمييز',fils:100000,note:'تودع عند قيد الطعن وترد في حال قبول الطعن — قيمة تجريبية.'},
   amendment:{label:'فرق رسم تعديل الطلبات',filingFils:1000}
  },
  // V2: card ceiling above which online card payment is disabled and a preparation number is issued.
  paymentRules:{cardLimitFils:1000000,deferralReasons:['عدم القدرة على السداد (إعسار)','دعوى عمالية معفاة جزئيًا','أخرى']}
 };
 if(typeof module!=='undefined' && module.exports) module.exports=data;
 else root.LawsuitData=data;
})(typeof window==='undefined'?globalThis:window);
