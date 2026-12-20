/* All catalogues and service responses below are illustrative, not judicial rules. */
(function (root) {
 'use strict';
 const data = {
  routes: {
   initial: {label:'دعوى ابتدائية',short:'ابتدائي',description:'تقديم دعوى جديدة أمام محاكم الدرجة الأولى.',roles:['المدعي','المدعى عليه'],icon:'file'},
   appeal: {label:'استئناف',short:'استئناف',description:'الطعن على حكم في دعوى محسومة، أو على قرار قابل للاستئناف في دعوى لم تحسم، أو على قرارات التنفيذ.',roles:['المستأنف','المستأنف ضده'],icon:'layers'},
   cassation: {label:'تمييز',short:'تمييز',description:'تقديم طعن بالتمييز على حكم استئنافي أو حكم غرفة البحرين لتسوية المنازعات.',roles:['الطاعن','المطعون ضده'],icon:'scale'}
  },
  // V2.4: first-instance filing shows only the sub-type; the main classification is derived.
  caseTypeTree:[
   {main:'مدني',subs:['مدنية','مدنية مستعجلة','دعاوى المطالبات الصغيرة - مدني','دعاوى الفواتير - مدني','دعاوى الفرز والتجنيب','إثبات ملكية عقار','دعاوى الإيجارات']},
   {main:'تجاري',subs:['تجارية','دعاوى التحكيم','الصيغة التنفيذية لحكم BCDR']},
   {main:'تنفيذ أحكام أجنبية',subs:['وضع الصيغة التنفيذية على حكم أجنبي']},
   {main:'عمالي',subs:['عمالية - من العامل']},
   {main:'شرعي',subs:['شرعية']}
  ],
  caseTypes:[],
  // Illustrative mapping only; Courts Administration must approve the production catalogue.
  challengeMappings:[
   {initialType:'مدنية',appealType:'استئناف مدني',cassationTypes:['تمييز مدني']},
   {initialType:'تجارية',appealType:'استئناف تجاري',cassationTypes:['تمييز تجاري']},
   {initialType:'عمالية - من العامل',appealType:'استئناف عمالي',cassationTypes:['تمييز عمالي']},
   {initialType:'جنائية',appealType:'استئناف جنائي',cassationTypes:['تمييز جنائي']},
   {initialType:'تنفيذ',appealType:'استئناف قرارات التنفيذ',cassationTypes:[],internal:true},
   {initialType:'غرفة البحرين لتسوية المنازعات',appealType:'حكم غرفة البحرين لتسوية المنازعات',cassationTypes:['تمييز أحكام غرفة البحرين لتسوية المنازعات'],internal:true}
  ],
  // V2.4: appeals/challenges filed directly, with no earlier case number.
  directFilings:[
   {id:'lawyer-reg',route:'appeal',label:'استئناف قرار رفض قيد محامٍ',court:'محكمة الاستئناف العليا المدنية'},
   {id:'discipline',route:'appeal',label:'الطعن على قرار حفظ الشكوى التأديبية',court:'محكمة الاستئناف العليا المدنية'},
   {id:'pdp',route:'appeal',label:'الطعن على قرار هيئة حماية البيانات الشخصية',court:'المحكمة الكبرى المدنية',requests:['إلغاء أو نقض الحكم والإحالة']},
   {id:'expropriation',route:'appeal',label:'استئناف شرعي لدعاوى استملاك عقار',court:'محكمة الاستئناف العليا الشرعية'},
   {id:'candidates',route:'appeal',label:'قيد / تعديل / إضافة / إلغاء في جدول المرشحين (بلدي / نيابي)',court:'المحكمة الكبرى المدنية'},
   {id:'voters',route:'appeal',label:'قيد / تعديل / إضافة / إلغاء في جدول الناخبين',court:'المحكمة الكبرى المدنية'},
   {id:'elections',route:'appeal',label:'الطعن في نتيجة الانتخابات (بلدي / نيابي)',court:'محكمة الاستئناف العليا المدنية',requests:['طلب الطعن في الانتخابات']},
   {id:'bcdr-direct',route:'cassation',label:'تمييز غرفة البحرين لتسوية المنازعات التجارية',court:'محكمة التمييز',enabled:false,note:'غير مفعّل إلكترونيًا — يُقيد عبر رقم حكم الغرفة أو لدى المحكمة.'}
  ],
  directFee:{kind:'fixed',fils:20000},
  // V2.4: the appeal court follows the court that issued the judgment.
  appealCourtMap:{'الصغرى المدنية':'المحكمة الكبرى المدنية بصفتها الاستئنافية','الكبرى المدنية':'محكمة الاستئناف العليا المدنية','محكمة التنفيذ':'المحكمة الكبرى المدنية بصفتها الاستئنافية'},
  // V2.4: request options in challenges are restricted.
  challengeRequests:{appeal:['إلغاء الحكم','تعديل الحكم'],cassation:['نقض الحكم والإحالة','إلغاء الحكم','إلغاء أو نقض الحكم والإحالة','إلغاء أو نقض الحكم والإحالة – وقف التنفيذ']},
  // V2.4.9: cassation requests that depend on the case jurisdiction (others use challengeRequests.cassation).
  cassationRequestsByJurisdiction:{
   'جنائي':['إلغاء أو نقض الحكم والإحالة – عقوبة سالبة للحرية','إلغاء أو نقض الحكم والإحالة – الغرامة'],
   'عمالي':['إلغاء أو نقض الحكم والإحالة – من العامل','إلغاء أو نقض الحكم والإحالة – من رب العمل']
  },
  // V2.4.9: a new agent (with a POA) who is not a party in the earlier case can be added as a party.
  newAgentRole:'وكيل جديد بوكالة (غير مدرج في الدعوى)',
  applicantRoles: [{id:'self',label:'مقدم الطلب لشخصه'},{id:'agency',label:'وكيل بوكالة'},{id:'lawfirm',label:'ممثل قانوني عن مكتب محاماة'},{id:'government',label:'ممثل قانوني لجهة حكومية'}],
  governments:['أمانة العاصمة','وزارة العدل والشؤون الإسلامية والأوقاف','إدارة الإصلاح والتأهيل','إدارة الاستملاك والتعويض'],
  // V2.4: identity types aligned with the court system.
  identityTypes:[{id:'personal',label:'الرقم الشخصي (بطاقة الهوية)'},{id:'passport',label:'رقم الجواز'},{id:'gcc',label:'الرقم الخليجي'},{id:'company',label:'سجل تجاري'},{id:'owners',label:'اتحاد ملاك'},{id:'institution',label:'مؤسسة / جمعية'},{id:'government',label:'هيئة حكومية'}],
  individualTypes:['personal','passport','gcc'],
  governmentEntities:[{id:'GOV-01',label:'أمانة العاصمة'},{id:'GOV-02',label:'وزارة العدل والشؤون الإسلامية والأوقاف'},{id:'GOV-03',label:'إدارة الإصلاح والتأهيل'},{id:'GOV-04',label:'إدارة الاستملاك والتعويض'},{id:'GOV-05',label:'وزارة الإسكان والتخطيط العمراني'},{id:'GOV-06',label:'وزارة الأشغال'},{id:'GOV-07',label:'هيئة الكهرباء والماء'},{id:'GOV-08',label:'بلدية المحرق'}],
  // V2.4.5: owners' associations, institutions/societies and government bodies are picked from a searchable
  // list (ID + name); no free text. Demo records only.
  ownersAssociations:[{id:'OWN-1001',label:'اتحاد ملاك برج الياسمين'},{id:'OWN-1002',label:'اتحاد ملاك مجمع اللؤلؤة السكني'},{id:'OWN-1003',label:'اتحاد ملاك أبراج السيف التجريبية'},{id:'OWN-1004',label:'اتحاد ملاك عمارة النخيل'},{id:'OWN-1005',label:'اتحاد ملاك مجمع الواحة'}],
  institutions:[{id:'INS-2001',label:'جمعية البحرين الخيرية التجريبية'},{id:'INS-2002',label:'مؤسسة النور التجريبية'},{id:'INS-2003',label:'جمعية المحامين التجريبية'},{id:'INS-2004',label:'مؤسسة الخليج للتعليم التجريبية'},{id:'INS-2005',label:'جمعية الرفاع الثقافية التجريبية'}],
  listedIdentityTypes:{owners:'ownersAssociations',institution:'institutions',government:'governmentEntities'},
  identityRecords:{
   personal:[{identity:'DEMO-ID-001',name:'أحمد خليل إبراهيم الحسن',gender:'ذكر',nationality:'بحريني'},{identity:'DEMO-ID-002',name:'مريم يوسف علي السعيد',gender:'أنثى',nationality:'بحريني'},{identity:'DEMO-ID-003',name:'راجيش كومار نائر',gender:'ذكر',nationality:'هندي'},{identity:'DEMO-USER-01',name:'مستخدم تجريبي محمد الأحمد',gender:'ذكر',nationality:'بحريني'}],
   company:[{identity:'DEMO-CR-001',name:'شركة المثال التجريبية'},{identity:'DEMO-CR-002',name:'مؤسسة العرض التجريبية'}]
  },
  nationalities:['بحريني','سعودي','إماراتي','كويتي','عماني','قطري','يمني','عراقي','سوري','لبناني','فلسطيني','مصري','سوداني','أردني','مغربي','تونسي','جزائري','إيراني','تركي','هندي','باكستاني','بنغلاديشي','سريلانكي','نيبالي','فلبيني','إندونيسي','بريطاني','أمريكي','أخرى'],
  // V2.4: each sub-request has a fee category.
  //  P = proportional (amounts are summed, one fee on the total)
  //  F = unknown value (own fixed fee, not summed)
  //  S = special formula (needs its own inputs)
  topics: [
   {id:'civil',label:'مطالبات أو تعويضات مدنية',claims:true,sub:[{name:'مطالبة مالية',kind:'P'},{name:'تعويض عن ضرر مادي',kind:'P'},{name:'تعويض عن ضرر معنوي',kind:'P'},{name:'ندب خبير',kind:'F',fils:10000},{name:'طلب الادعاء بالحق المدني أمام النيابة',kind:'P',requiresDoc:'prosecution-approval'}]},
   {id:'contract',label:'مطالبات عقود المقاولات',claims:true,sub:[{name:'مستحقات عقد المقاولة',kind:'P'},{name:'تعويض عن التأخير في تنفيذ المقاولة',kind:'P'},{name:'تكلفة إصلاح أعمال المقاولة',kind:'P'}]},
   {id:'interference',label:'منع التعرض',sub:[{name:'منع التعرض للحيازة',kind:'F',fils:10000},{name:'تعويض عن التعرض',kind:'P'}]},
   {id:'property',label:'وضع اليد على العقار',sub:[{name:'استرداد حيازة العقار',kind:'F',fils:20000},{name:'تعويض عن وضع اليد على العقار',kind:'P'}]},
   {id:'partition',label:'فرز وتجنيب عقار أو مال شائع',sub:[{name:'فرز وتجنيب العقار الشائع',kind:'S',formula:'partition'},{name:'بيع المال الشائع لتعذر القسمة',kind:'S',formula:'partition'}]},
   {id:'ownership',label:'إثبات ملكية عقار',sub:[{name:'إثبات ملكية العقار',kind:'S',formula:'ownership'}]},
   {id:'eviction',label:'إخلاء المأجور أو فسخ عقد الإيجار',sub:[{name:'إخلاء المأجور',kind:'S',formula:'rent12'},{name:'فسخ عقد الإيجار',kind:'S',formula:'rent12'},{name:'الأجرة المتأخرة',kind:'P'}]},
   {id:'foreign',label:'وضع الصيغة التنفيذية على حكم صادر من دولة أجنبية',sub:[{name:'وضع الصيغة التنفيذية على الحكم الأجنبي',kind:'S',formula:'percent1'}]},
   {id:'gcc',label:'وضع الصيغة التنفيذية على حكم من دول مجلس التعاون',sub:[{name:'وضع الصيغة التنفيذية على حكم مجلس التعاون',kind:'S',formula:'percent1'}]},
   {id:'arbitration',label:'تنفيذ حكم المحكمين',sub:[{name:'وضع الصيغة التنفيذية على حكم المحكمين',kind:'S',formula:'percent1'},{name:'بطلان حكم التحكيم',kind:'F',fils:50000},{name:'تعيين محكم أو رده',kind:'F',fils:15000}]},
   {id:'bcdr-exec',label:'الصيغة التنفيذية لحكم تحكيم صادر من غرفة البحرين لتسوية المنازعات (BCDR)',sub:[{name:'وضع الصيغة التنفيذية على حكم BCDR',kind:'S',formula:'percent1'}]},
   {id:'execution',label:'استئناف أحكام وقرارات التنفيذ',sub:[{name:'استئناف قرار قاضي التنفيذ',kind:'F',fils:22000},{name:'استئناف حكم إيقاع الغرامة التهديدية',kind:'F',fils:30000},{name:'استئناف قرار رسوم التنفيذ',kind:'F',fils:15000},{name:'استئناف قرار إتاحة العقار للبيع',kind:'F',fils:40000}]},
   {id:'bcdr',label:'الطعن على أحكام غرفة البحرين لتسوية المنازعات',sub:[]}
  ],
  // Which topics fit which first-instance sub-type (others fall back to the general list).
  topicsByCaseType:{'دعاوى الفرز والتجنيب':['partition'],'إثبات ملكية عقار':['ownership'],'دعاوى الإيجارات':['eviction'],'دعاوى التحكيم':['arbitration'],'الصيغة التنفيذية لحكم BCDR':['bcdr-exec'],'وضع الصيغة التنفيذية على حكم أجنبي':['foreign','gcc']},
  generalTopics:['civil','contract','interference','property'],
  // Fixed sample dates use the visible simulation clock, never an asserted legal time limit.
  cases:[
   {route:'appeal',number:'01/2026/01001/1',type:'مدنية',originalType:'مدنية',jurisdiction:'مدني',court:'الصغرى المدنية',state:'محسومة — تجريبية',original:'01/2026/01001/1',topic:'civil',
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المدعى عليه',applicant:true},{identityType:'personal',identity:'DEMO-ID-001',originalRole:'المدعي'},{identityType:'company',identity:'DEMO-CR-002',originalRole:'المدعي'}],
    requests:[{name:'مطالبة مالية',amount:'1200.000'},{name:'تعويض عن ضرر مادي',amount:'250.000'}],
    judgments:[{id:'J-01',label:'الحكم التجريبي الأول · 01/10/2026',date:'2026-10-01',deadline:'2026-11-20',eligible:true,amount:'1450.000'},
     {id:'J-02',label:'الحكم التجريبي الثاني · 15/10/2026',date:'2026-10-15',deadline:'2026-11-14',eligible:true,amount:'1200.000'}]},
   {route:'cassation',number:'02/2026/02001/1',type:'استئناف مدني',originalType:'مدنية',jurisdiction:'مدني',court:'محكمة الاستئناف العليا المدنية',state:'محسومة — تجريبية',original:'01/2026/01001/1',topic:'civil',
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المستأنف',applicant:true},{identityType:'personal',identity:'DEMO-ID-001',originalRole:'المستأنف ضده'}],
    requests:[{name:'مطالبة مالية',amount:'1200.000'}],
    judgments:[{id:'J-01',label:'الحكم الاستئنافي التجريبي الأول · 01/10/2026',date:'2026-10-01',deadline:'2026-11-18',eligible:true,amount:'1200.000'},
     {id:'J-02',label:'الحكم الاستئنافي التجريبي الثاني · 15/10/2026',date:'2026-10-15',deadline:'2026-11-10',eligible:true},
     {id:'J-03',label:'حكم غير متاح للتمييز — مثال تجريبي',date:'2026-10-20',deadline:'2026-11-20',eligible:false,reason:'حالة الحكم المحدد لا تتيح التمييز في هذا السيناريو.'},
     {id:'J-04',label:'حكم بانتظار بيانات المدة — مثال تجريبي',date:'2026-10-21',deadline:null,eligible:true}]},
   // V2.4.9: labour and criminal appeal judgments, to show the jurisdiction-specific cassation requests.
   {route:'cassation',number:'02/2026/02002/1',type:'استئناف عمالي',originalType:'عمالية - من العامل',jurisdiction:'عمالي',court:'محكمة الاستئناف العليا المدنية',state:'محسومة — تجريبية',original:'01/2026/01055/1',topic:'civil',
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المستأنف',applicant:true},{identityType:'company',identity:'DEMO-CR-001',originalRole:'المستأنف ضده'}],
    requests:[{name:'مستحقات عمالية',amount:'3000.000'}],
    judgments:[{id:'L-01',label:'الحكم الاستئنافي العمالي · 05/10/2026',date:'2026-10-05',deadline:'2026-11-25',eligible:true,amount:'3000.000'}]},
   {route:'cassation',number:'02/2026/02003/1',type:'استئناف جنائي',originalType:'جنائية',jurisdiction:'جنائي',court:'محكمة الاستئناف العليا الجنائية',state:'محسومة — تجريبية',original:'01/2026/01066/1',topic:'civil',
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المستأنف',applicant:true},{identityType:'personal',identity:'DEMO-ID-002',originalRole:'المستأنف ضده'}],
    requests:[{name:'الحكم الجنائي',amount:'500.000'}],
    judgments:[{id:'C-01',label:'الحكم الاستئنافي الجنائي · 07/10/2026',date:'2026-10-07',deadline:'2026-11-25',eligible:true,amount:'500.000'}]},
   // V2: first-instance case still pending; only decisions listed in interimAppealPolicy can be appealed now.
   {route:'appeal',number:'01/2026/01077/1',type:'تجارية',originalType:'تجارية',jurisdiction:'تجاري',court:'الكبرى المدنية',state:'منظورة — لم تحسم',pending:true,original:'01/2026/01077/1',topic:'civil',
    parties:[{identityType:'company',identity:'DEMO-CR-001',originalRole:'المدعي',applicant:true},{identityType:'personal',identity:'DEMO-ID-002',originalRole:'المدعى عليه'}],
    requests:[{name:'مطالبة مالية',amount:'5000.000'}],
    judgments:[{id:'D-01',label:'حكم بعدم الاختصاص · 20/10/2026',kind:'jurisdiction',date:'2026-10-20',deadline:'2026-11-19',eligible:true},
     {id:'D-02',label:'حكم وقتي في طلب مستعجل · 01/11/2026',kind:'interim',date:'2026-11-01',deadline:'2026-11-16',eligible:true},
     {id:'D-03',label:'قرار تمهيدي بندب خبير · 05/11/2026',kind:'preparatory',date:'2026-11-05',deadline:'2026-11-20',eligible:true}]},
   // V2: execution decisions (previously registered internally).
   {route:'appeal',number:'05/2026/05001/1',type:'تنفيذ',originalType:'تنفيذ',jurisdiction:'تنفيذ',court:'محكمة التنفيذ',state:'ملف تنفيذ قائم',internal:true,original:'05/2026/05001/1',topic:'execution',
    parties:[{identityType:'personal',identity:'DEMO-USER-01',originalRole:'المنفذ ضده',applicant:true},{identityType:'company',identity:'DEMO-CR-002',originalRole:'طالب التنفيذ'}],
    requests:[{name:'استئناف قرار قاضي التنفيذ',amount:'0.000'}],
    judgments:[{id:'E-01',label:'قرار قاضي التنفيذ بالحجز · 06/11/2026',kind:'execution',date:'2026-11-06',deadline:'2026-11-17',eligible:true}]},
   // V2: Bahrain Chamber for Dispute Resolution judgment, cassation filed directly (previously internal only).
   {route:'cassation',number:'06/2026/06001/1',type:'حكم غرفة البحرين لتسوية المنازعات',originalType:'غرفة البحرين لتسوية المنازعات',jurisdiction:'غرفة تسوية المنازعات',court:'غرفة البحرين لتسوية المنازعات',state:'محسومة',internal:true,original:'06/2026/06001/1',topic:'bcdr',
    parties:[{identityType:'company',identity:'DEMO-CR-001',originalRole:'المدعي',applicant:true},{identityType:'company',identity:'DEMO-CR-002',originalRole:'المدعى عليه'}],
    requests:[{name:'المبلغ المحكوم به',amount:'20000.000'}],
    judgments:[{id:'B-01',label:'حكم الغرفة النهائي · 25/10/2026',date:'2026-10-25',deadline:'2026-11-24',eligible:true,amount:'20000.000'}]}
  ],
  attachments:[
   {id:'foreign-agency',name:'سند الوكالة الأخرى (وكالة خارجية مصدقة ومترجمة / قرار المعونة القضائية / قرار الانتداب)',required:false},
   {id:'valuation1',name:'التثمين الأول للعقار',required:false},
   {id:'valuation2',name:'التثمين الثاني للعقار',required:false},
   {id:'identity',name:'نسخة من بطاقة الهوية أو مستخرج السجل التجاري للمدعي',required:true},
   {id:'statement',name:'بيان موضوع الدعوى ووقائعها وطلبات المدعي',required:true},
   {id:'agency',name:'نسخة من التوكيل الصادر للمدعي',required:false},
   {id:'defendant',name:'نسخة من بطاقة الهوية أو مستخرج السجل التجاري للمدعى عليه',required:false},
   {id:'claim',name:'سند المطالبة',required:false},
   {id:'other',name:'مستندات أخرى',required:false},
   {id:'translation',name:'الترجمة المعتمدة للمستندات المقدمة',required:false},
   {id:'expert',name:'تقارير الخبراء - إن وجدت',required:false},
   {id:'criminal',name:'الحكم الجنائي مع ما يفيد إعلانه وعدم استئنافه',required:false},
   {id:'prosecution-approval',name:'موافقة النيابة العامة على الادعاء بالحق المدني',required:false}
  ],
  requestPolicy:{requiredCaseTypes:['مدنية','تجارية','دعاوى المطالبات الصغيرة - مدني','دعاوى الفواتير - مدني']},
  demoRules:{asOfDate:'2026-11-12',maxFileBytes:10*1024*1024,maxFilesPerCategory:3,extensions:['pdf','png','jpg','jpeg'],amountDecimals:3},
  stepLabels:['مقدم الطلب والأطراف','موضوع الدعوى','المرفقات والجلسة','المراجعة والتأكيد'],
  partySources:{personal:'الإحصاء (هيئة المعلومات والحكومة الإلكترونية)',company:'السجلات التجارية (سجلات)',government:'دليل الجهات الحكومية'},
  // V2.4: «وكالات أخرى» replaces «الوكالات الخارجية» and covers legal aid and court delegations.
  agencyKinds:[{id:'local',label:'وكالة محلية موثقة'},{id:'foreign',label:'وكالات أخرى (خارجية / معونة قضائية / انتداب)'}],
  otherAgencyTypes:[{id:'external',label:'وكالة خارجية'},{id:'legal-aid',label:'معونة قضائية'},{id:'delegation',label:'انتداب'}],
  // V2.4: POA registry with lawyer status, cancellation and principals (illustrative).
  localAgencies:[
   {number:'DEMO-POA-001',status:'سارية',lawyer:{name:'المحامي التجريبي',status:'نشط',cassation:true},principals:[{identityType:'personal',identity:'DEMO-ID-001'},{identityType:'company',identity:'DEMO-CR-001'}]},
   {number:'DEMO-POA-002',status:'سارية',lawyer:{name:'محامٍ غير مجاز أمام التمييز',status:'نشط',cassation:false},principals:[{identityType:'personal',identity:'DEMO-ID-002'}]},
   {number:'DEMO-POA-008',status:'سارية',lawyer:{name:'محامٍ موقوف',status:'موقوف',cassation:true},principals:[{identityType:'personal',identity:'DEMO-ID-001'}]},
   {number:'DEMO-POA-009',status:'ملغاة',lawyer:{name:'المحامي التجريبي',status:'نشط',cassation:true},principals:[{identityType:'personal',identity:'DEMO-ID-001'}]}
  ],
  interimAppealPolicy:{
   appealable:{jurisdiction:'حكم بعدم الاختصاص',interim:'حكم وقتي أو مستعجل',stay:'قرار بوقف الدعوى',execution:'قرار من قاضي التنفيذ'},
   notAppealable:{preparatory:'القرارات التمهيدية لا تقبل الاستئناف إلا مع الحكم المنهي للخصومة.'}
  },
  // V2.4 fee rules. PLACEHOLDERS except the formulas given by the service owner.
  feeRules:{
   proportional:{label:'الرسم النسبي على مجموع الطلبات',rate:0.02,minFils:5000,maxFils:2000000},
   byRoute:{appeal:{factor:0.5,label:'رسم الاستئناف (نصف الرسم النسبي)'},cassation:{factor:0.5,label:'رسم التمييز (نصف الرسم النسبي)'}},
   formulas:{
    partition:{label:'الفرز: الرسم النسبي على متوسط التثمينين ÷ 4',inputs:['val1','val2'],divisor:4},
    ownership:{label:'إثبات الملكية: متوسط التثمينين × 1.5% (بحد أقصى 1500 د.ب)',inputs:['val1','val2'],rate:0.015,maxFils:1500000},
    percent1:{label:'1% من المبلغ المحكوم به',inputs:['amount'],rate:0.01},
    rent12:{label:'الرسم النسبي على الأجرة الشهرية × 12',inputs:['rent'],months:12}
   },
   inputLabels:{val1:'قيمة التثمين الأول (د.ب)',val2:'قيمة التثمين الثاني (د.ب)',amount:'المبلغ المحكوم به (د.ب)',rent:'الأجرة الشهرية (د.ب)'},
   fixed:[{label:'رسوم اللائحة',fils:1000},{label:'رسوم الإحضاريات (لكل طرف خصم)',fils:1000,perOpponent:true}],
   cassationBail:{label:'كفالة الطعن بالتمييز',fils:100000,note:'تُسدد مع رسم الطعن في عملية واحدة، ويفصل النظام بينهما آليًا. ترد الكفالة عند قبول الطعن.'},
   // BCDR cassation: fixed fee + bail of 1% of the judged amount.
   bcdr:{feeLabel:'رسم الطعن بالتمييز على حكم الغرفة (رسم ثابت)',fils:50000,bailRate:0.01,bailLabel:'كفالة الطعن (1% من المبلغ المحكوم به)'},
   amendment:{label:'فرق رسم تعديل الطلبات',filingFils:1000},
   // V2.4.4: remote hearing fee.
   remoteSession:{label:'رسم الجلسة عن بعد',fils:6000}
  },
  paymentRules:{cardLimitFils:1000000,deferralReasons:['عدم القدرة على السداد (إعسار)','دعوى عمالية معفاة جزئيًا','أخرى'],showDeferral:false},
  // V2.4: validity of drafts and incomplete transactions.
  validity:{draftDays:7,draftDaysWithExemption:15,incompleteDays:10},
  // V2.4.4: one fee request at most — exemption OR deferral.
  feeRequests:[{id:'',label:'لا أرغب'},{id:'exemption',label:'طلب إعفاء من الرسوم'},{id:'deferral',label:'طلب تأجيل الرسوم'}],
  links:{inquiry:''}
 };
 data.caseTypes=data.caseTypeTree.flatMap(g=>g.subs);
 if(typeof module!=='undefined' && module.exports) module.exports=data;
 else root.LawsuitData=data;
})(typeof window==='undefined'?globalThis:window);
