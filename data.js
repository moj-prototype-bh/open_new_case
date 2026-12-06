/* All catalogues and service responses below are illustrative, not judicial rules. */
(function (root) {
 'use strict';
 const data = {
  routes: {
   initial: {label:'دعوى ابتدائية',short:'ابتدائي',description:'تقديم دعوى جديدة أمام محاكم الدرجة الأولى.',roles:['المدعي','المدعى عليه'],icon:'file'},
   appeal: {label:'استئناف',short:'استئناف',description:'الطعن على حكم أو قرار متاح للاستئناف.',roles:['المستأنف','المستأنف ضده'],icon:'layers'},
   cassation: {label:'تمييز',short:'تمييز',description:'الطعن على حكم استئنافي أو حكم غرفة البحرين لتسوية المنازعات.',roles:['الطاعن','المطعون ضده'],icon:'scale'}
  },
  caseTypes: ['مدنية','مدنية مستعجلة','دعاوى المطالبات الصغيرة - مدني','دعاوى الفواتير - مدني','تجارية','عمالية - من العامل','شرعية','فرز وتجنيب','تحكيم'],
  // Illustrative mapping only; Courts Administration must approve the production catalogue.
  challengeMappings:[
   {initialType:'تنفيذ',appealType:'استئناف قرارات التنفيذ',cassationTypes:[]},
   {initialType:'منازعة الغرفة',appealType:'حكم غرفة البحرين لتسوية المنازعات',cassationTypes:['تمييز أحكام غرفة البحرين لتسوية المنازعات']},
   {initialType:'مدنية',appealType:'استئناف مدني',cassationTypes:['تمييز مدني']},
   {initialType:'تجارية',appealType:'استئناف تجاري',cassationTypes:['تمييز تجاري']}
  ],
  applicantRoles: [{id:'self',label:'مقدم الطلب لشخصه'},{id:'agency',label:'وكيل بوكالة'},{id:'lawfirm',label:'ممثل قانوني عن مكتب محاماة'},{id:'government',label:'ممثل قانوني لجهة حكومية'}],
  governments:['أمانة العاصمة','وزارة العدل والشؤون الإسلامية والأوقاف','إدارة الإصلاح والتأهيل','إدارة الاستملاك والتعويض'],
  identityTypes:[{id:'personal',label:'الرقم الشخصي'},{id:'company',label:'سجل تجاري'},{id:'government',label:'هيئة حكومية'}],
  governmentEntities:[{id:'GOV-01',label:'أمانة العاصمة'},{id:'GOV-02',label:'وزارة العدل والشؤون الإسلامية والأوقاف'},{id:'GOV-03',label:'إدارة الإصلاح والتأهيل'},{id:'GOV-04',label:'إدارة الاستملاك والتعويض'}],
  // Opaque links returned by the synthetic authority service.
  authorityLinks:{
   personal:{'DEMO-ID-001':'P-01','DEMO-ID-002':'P-02','DEMO-USER-01':'P-03'},
   company:{'DEMO-CR-001':'C-01','DEMO-CR-002':'C-02'},
   government:{'GOV-01':'G-01','GOV-02':'G-02','GOV-03':'G-03','GOV-04':'G-04'}
  },
  firstInstanceParties:{
   '01/2026/01001/1':[['P-01','personal',0],['C-01','company',1]],
   '01/2026/01002/1':[['P-02','personal',0],['C-02','company',1]],
   '04/2026/03001/1':[['C-01','company',0],['P-02','personal',1]]
  },
  // Illustrative rates in fils and basis points. Replace on integration with the fee service.
  tariffs:{
   ordinary:{label:'رسم المطالبة',base:4000,bps:500},
   partition:{label:'رسم الفرز على قيمة الحصة المطلوب فرزها',base:10000,bps:100},
   arbitration:{label:'رسم التحكيم على المبلغ محل الطلب',base:20000,bps:200},
   cassationBond:50000
  },
  paymentMethods:[{id:'card',label:'الدفع بالبطاقة'},{id:'overLimit',label:'السداد لدى قسم الرسوم لتجاوز حد البطاقة'},{id:'cheque',label:'السداد بشيك'},{id:'deferral',label:'طلب تأجيل الرسم'}],
  nationalities:['بحريني','سعودي','إماراتي','كويتي','عماني','قطري','مصري','أردني','هندي','باكستاني','أخرى'],
  topics: [
   {id:'partition',label:'فرز وتجنيب',sub:['قيمة الحصة المطلوب فرزها']},
   {id:'arbitration',label:'طلبات التحكيم',sub:['المبلغ محل طلب التحكيم']},
   {id:'civil',label:'مطالبات أو تعويضات مدنية',sub:['مطالبة مالية','تعويض عن ضرر مادي','تعويض عن ضرر معنوي']},
   {id:'contract',label:'مطالبات عقود المقاولات',sub:['مستحقات عقد','تعويض عن تأخير','تكلفة إصلاح']},
   {id:'interference',label:'منع التعرض',sub:['طلب منع التعرض','تعويض مرتبط بالطلب']},
   {id:'property',label:'وضع اليد على العقار',sub:['طلب متعلق بالعقار','تعويض مرتبط بالعقار']},
   {id:'foreign',label:'وضع صيغة تنفيذية على حكم من دولة أجنبية',sub:['مبلغ محكوم به','مصروفات']},
   {id:'gcc',label:'وضع صيغة تنفيذية على حكم من مجلس التعاون',sub:['مبلغ محكوم به','مصروفات']}
  ],
  // Fixed sample dates use the visible simulation clock, never an asserted legal time limit.
  cases:[
   {route:'appeal',number:'01/2026/01001/1',type:'مدنية',originalType:'مدنية',jurisdiction:'مدني',court:'الصغرى المدنية',state:'محسومة — تجريبية',original:'01/2026/01001/1',topic:'civil',
    requests:[{name:'مطالبة مالية',amount:'1200.000'},{name:'تعويض عن ضرر مادي',amount:'250.000'}],
    judgments:[{id:'J-01',label:'الحكم التجريبي الأول · 01/10/2026',date:'2026-10-01',deadline:'2026-11-20',eligible:true},
     {id:'J-02',label:'الحكم التجريبي الثاني · 15/10/2026',date:'2026-10-15',deadline:'2026-11-14',eligible:true}]},
   {route:'cassation',number:'02/2026/02001/1',type:'استئناف مدني',originalType:'مدنية',jurisdiction:'مدني',court:'محكمة الاستئناف العليا المدنية',state:'محسومة — تجريبية',original:'01/2026/01001/1',topic:'civil',
    requests:[{name:'مطالبة مالية',amount:'1200.000'}],
    judgments:[{id:'J-01',label:'الحكم الاستئنافي التجريبي الأول · 01/10/2026',date:'2026-10-01',deadline:'2026-11-18',eligible:true},
     {id:'J-02',label:'الحكم الاستئنافي التجريبي الثاني · 15/10/2026',date:'2026-10-15',deadline:'2026-11-10',eligible:true},
     {id:'J-03',label:'حكم غير متاح للتمييز — مثال تجريبي',date:'2026-10-20',deadline:'2026-11-20',eligible:false,reason:'حالة الحكم المحدد لا تتيح التمييز في هذا السيناريو.'},
     {id:'J-04',label:'حكم بانتظار بيانات المدة — مثال تجريبي',date:'2026-10-21',deadline:null,eligible:true}]},
   {route:'appeal',number:'01/2026/01002/1',type:'مدنية',originalType:'مدنية',jurisdiction:'مدني',court:'الكبرى المدنية',state:'قيد النظر',original:'01/2026/01002/1',topic:'civil',requests:[{name:'مطالبة مالية',amount:'2200.000'}],
    judgments:[{id:'I-01',label:'قرار أثناء السير في الدعوى متاح للاستئناف في المثال',date:'2026-11-05',deadline:'2026-11-23',eligible:true},{id:'I-02',label:'قرار غير متاح للاستئناف في المثال',date:'2026-11-06',deadline:'2026-11-23',eligible:false}]},
   {route:'appeal',number:'04/2026/03001/1',type:'تنفيذ',originalType:'تنفيذ',jurisdiction:'تنفيذ',court:'محكمة التنفيذ',state:'قيد التنفيذ',original:'04/2026/03001/1',topic:'civil',requests:[{name:'مطالبة مالية',amount:'1600.000'}],
    judgments:[{id:'E-01',label:'قرار قاضي التنفيذ',date:'2026-11-05',deadline:'2026-11-24',eligible:true}]},
   {route:'cassation',number:'05/2026/04001/1',type:'حكم غرفة البحرين لتسوية المنازعات',originalType:'منازعة الغرفة',jurisdiction:'منازعات الغرفة',court:'غرفة البحرين لتسوية المنازعات',state:'صدر الحكم',original:'05/2026/04001/1',topic:'civil',requests:[{name:'مطالبة مالية',amount:'5000.000'}],
    judgments:[{id:'B-01',label:'حكم غرفة البحرين لتسوية المنازعات',date:'2026-11-04',deadline:'2026-11-25',eligible:true}]}
  ],
  attachments:[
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
  requestPolicy:{requiredCaseTypes:['فرز وتجنيب','تحكيم','مدنية','تجارية','دعاوى المطالبات الصغيرة - مدني','دعاوى الفواتير - مدني']},
  demoRules:{asOfDate:'2026-11-12',maxFileBytes:10*1024*1024,maxFilesPerCategory:3,extensions:['pdf','png','jpg','jpeg'],amountDecimals:3},
  stepLabels:['مقدم الطلب والأطراف','موضوع الدعوى والطلبات','المرفقات والجلسة','المراجعة والتأكيد']
 };
 if(typeof module!=='undefined' && module.exports) module.exports=data;
 else root.LawsuitData=data;
})(typeof window==='undefined'?globalThis:window);
