'use strict';
// V2.4 browser journeys. Usage: PROTOTYPE_URL=file:///path/index.html node browser-v24-tests.cjs  (QA_DIR=dir for screenshots)
const {chromium,expect}=require('playwright/test');
const base=process.env.PROTOTYPE_URL||'file://'+__dirname+'/index.html';
const qa=process.env.QA_DIR||'';
let passed=0;
(async()=>{
 const browser=await chromium.launch(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
 async function fresh(viewport={width:1440,height:1000}){
  const context=await browser.newContext({viewport});const page=await context.newPage();page.errors=[];
  page.on('pageerror',e=>page.errors.push(e.message));
  await page.goto(base);await page.getByRole('heading',{name:'رفع الدعاوى القضائية',level:1}).waitFor();return page;
 }
 const act=(p,n)=>p.locator('[data-action="'+n+'"]').first();
 const field=(p,n)=>p.locator('[data-bind="'+n+'"]');
 async function create(p,route='initial'){await act(p,'new').click();await p.locator('[data-route="'+route+'"]').click();}
 async function fill(p){await act(p,'demo').click();await act(p,'fill-demo').click();}
 async function scenario(p,changes){await act(p,'demo').click();for(const [k,v] of Object.entries(changes)){const el=p.locator('#modal [data-bind="demo.'+k+'"]');if(await el.evaluate(e=>e.tagName)==='SELECT')await el.selectOption(v);else await el.fill(v);}await act(p,'apply-demo').click();}
 async function next(p,title){await act(p,'next').click();await expect(p.locator('#step-heading')).toHaveText(title);await expect(p.locator('#main')).not.toHaveAttribute('aria-busy','true');}
 async function toReview(p){
  await fill(p);await next(p,'موضوع الدعوى والمحكمة');await fill(p);await act(p,'save-topic').click();await expect(p.locator('.court-single')).toBeVisible();
  await next(p,'المرفقات وطريقة الجلسة');await fill(p);await next(p,'راجع طلبك قبل التأكيد');await expect(p.locator('.fee-total').first()).toBeVisible();
 }
 async function shot(p,name){if(qa)await p.screenshot({path:qa+'/'+name+'.png',fullPage:true});}
 async function run(name,fn,viewport){const p=await fresh(viewport);await fn(p);expect(p.errors,name).toEqual([]);await p.context().close();passed++;console.log('PASS '+name);}
 try{
  await run('home: incomplete list, 10-day note, inquiry link, saved draft resumes with «طلب استكمال»',async p=>{
   await expect(p.locator('.guide-card.warn')).toContainText('10 أيام');await expect(p.locator('.guide-card.warn')).toContainText('تُلغى تلقائيًا');
   await act(p,'inquiry-link').click();await expect(p.locator('#toast')).toContainText('لم يُزوَّد بعد');
   await expect(p.locator('.empty-state')).toBeVisible();await shot(p,'v24-home-empty');
   await create(p);await fill(p);await act(p,'save-exit').click();
   await expect(p.locator('.case-card')).toHaveCount(1);await expect(p.locator('.case-card')).toContainText('متبقٍ 7');
   await expect(p.locator('.hero-stats')).toContainText('1');await shot(p,'v24-home');
   await p.locator('[data-action="stat-detail"][data-kind="validity"]').click();await expect(p.locator('#modal')).toContainText('15 يومًا');await act(p,'close-modal').click();
   await p.locator('[data-action="stat-detail"][data-kind="registered"]').click();await expect(p.locator('#modal')).toContainText('لا توجد دعاوى مسجلة');await act(p,'close-modal').click();
   await p.locator('[data-action="stat-detail"][data-kind="incomplete"]').click();await expect(p.locator('#modal .detail-row')).toHaveCount(1);await shot(p,'v24-stat-detail');
   await p.locator('#modal [data-action="resume"]').click();await expect(p.locator('#step-heading')).toHaveText('مقدم الطلب والأطراف');await act(p,'home').click();
   await p.locator('.case-card [data-action="resume"]').click();await expect(p.locator('#step-heading')).toHaveText('مقدم الطلب والأطراف');
  });
  await run('initial: derived main type, masked linked names, gender hidden for Bahrainis, requests with reasons, statement',async p=>{
   await create(p);
   await field(p,'caseType').selectOption('دعاوى الإيجارات');await expect(p.locator('#case-main')).toContainText('مدني');
   await field(p,'applicant.mobile').fill('33334444');
   await expect(p.locator('.applicant-row .role-fixed')).toHaveText('المدعي');
   await expect(field(p,'partyEditor.identity')).toHaveCount(0);await act(p,'open-party').click();await expect(p.locator('#modal #party-form')).toBeVisible();
   await field(p,'partyEditor.identity').fill('DEMO-ID-001');await field(p,'partyEditor.identity').blur();
   await expect(field(p,'partyEditor.name')).toHaveValue('أحمد خليل **** ****');await expect(p.locator('#gn-gender')).toBeHidden();
   await field(p,'partyEditor.role').selectOption('المدعى عليه');await field(p,'partyEditor.mobile').fill('36000000');await act(p,'add-party').click();
   await expect(p.locator('#field-parties')).toContainText('أحمد خليل **** ****');
   await expect(p.locator('#modal')).not.toBeVisible();await act(p,'open-party').click();
   await field(p,'partyEditor.role').selectOption('المدعى عليه');await act(p,'add-party').click();await expect(p.locator('#modal .error-summary')).toContainText('أدخل رقم هوية');await shot(p,'v24-party-popup');
   await field(p,'partyEditor.identityType').selectOption('company');await expect(p.locator('#modal [data-bind="partyEditor.identityType"]')).toHaveValue('company');
   await field(p,'partyEditor.identityType').selectOption('personal');
   await field(p,'partyEditor.identity').fill('DEMO-ID-003');await field(p,'partyEditor.identity').blur();
   await expect(p.locator('#gn-gender')).toBeVisible();await act(p,'cancel-party').click();
   await next(p,'موضوع الدعوى والمحكمة');
   await field(p,'topic.main').selectOption('eviction');
   await field(p,'subEditor.name').selectOption('إخلاء المأجور');await field(p,'subEditor.inputs.rent').fill('300');
   await expect(p.locator('#sub-preview')).toContainText('72.000');
   await act(p,'add-subtopic').click();await expect(p.locator('.error-summary')).toContainText('سبب');
   await field(p,'subEditor.reason').fill('تأخر المستأجر عن السداد');await act(p,'add-subtopic').click();
   await field(p,'subEditor.name').selectOption('الأجرة المتأخرة');await field(p,'subEditor.amount').fill('900');await field(p,'subEditor.reason').fill('أجرة 3 أشهر');await act(p,'add-subtopic').click();
   await expect(p.locator('.subs-table tbody tr')).toHaveCount(2);await expect(p.locator('#sub-fee-total')).toContainText('90.000');await shot(p,'v24-requests');
   await act(p,'save-topic').click();await expect(p.locator('.court-single')).toBeVisible();
   await next(p,'المرفقات وطريقة الجلسة');await fill(p);await next(p,'راجع طلبك قبل التأكيد');
   await expect(p.locator('.topic-continue')).toHaveCount(0);
   const ackBox=p.locator('.ack-box'),pay=p.locator('.pay-methods');await expect(pay).toBeVisible();
   expect(await ackBox.evaluate((a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING),await pay.elementHandle())).toBe(true);
   await expect(p.locator('[data-bind="payMethod"][value="deferral"]')).toHaveCount(0);await shot(p,'v24-review');
   await expect(p.locator('[data-bind="feeRequest"][value="exemption"]')).toBeDisabled();
   await p.locator('[data-bind="ack"]').check();await expect(p.locator('[data-bind="feeRequest"][value="exemption"]')).toBeEnabled();
   await p.locator('[data-bind="feeRequest"][value="deferral"]').check();await expect(p.locator('.fee-request')).toContainText('لن تتمكن من التعديل عليه');
   await expect(p.locator('.pay-methods')).toHaveCount(0);await expect(act(p,'final')).toContainText('طلب التأجيل');await shot(p,'v24-fee-request');
   await p.locator('[data-bind="feeRequest"][value=""]').check();await expect(p.locator('.pay-methods')).toBeVisible();
   await act(p,'final').click();await act(p,'confirm-payment').click();
   await expect(p.getByRole('heading',{name:'اكتملت التجربة بنجاح'})).toBeVisible();
   await act(p,'statement').click();await expect(p.locator('#statement-doc')).toContainText('لائحة دعوى');await expect(p.locator('#statement-doc')).toContainText('تأخر المستأجر عن السداد');
   const [dl]=await Promise.all([p.waitForEvent('download'),act(p,'statement-download').click()]);expect(dl.suggestedFilename()).toMatch(/^statement-.*\.html$/);await shot(p,'v24-statement');
  });
  await run('V2.4.5: owners/institution/government picked from a searchable list only; nationality is searchable',async p=>{
   await create(p);await act(p,'open-party').click();
   const search=p.locator('#field-partyEditor-identity'),list=p.locator('#field-partyEditor-identity-list');
   await field(p,'partyEditor.identityType').selectOption('owners');
   await expect(search).toHaveAttribute('role','combobox');await expect(list).toBeHidden();
   await search.click();await expect(list).toBeVisible();await expect(list.locator('[data-combo-value]:visible')).toHaveCount(5);
   await search.fill('الياسمين');await expect(list.locator('[data-combo-value]:visible')).toHaveCount(1);await shot(p,'v245-combo-search');
   await list.locator('[data-combo-value="OWN-1001"]').click();
   await expect(field(p,'partyEditor.name')).toHaveValue('اتحاد ملاك برج الياسمين');await expect(field(p,'partyEditor.name')).toHaveJSProperty('readOnly',true);
   await expect(field(p,'partyEditor.identity')).toHaveValue('OWN-1001');
   await p.locator('#field-partyEditor-identity').fill('نص حر غير موجود');await expect(list.locator('.combo-empty')).toBeVisible();
   await p.locator('#field-partyEditor-mobile').click();await expect(p.locator('#field-partyEditor-identity')).toHaveValue(/الياسمين/);
   await expect(field(p,'partyEditor.identity')).toHaveValue('OWN-1001');
   await field(p,'partyEditor.identityType').selectOption('government');
   await p.locator('#field-partyEditor-identity').fill('العدل');await p.locator('#field-partyEditor-identity').press('Enter');
   await expect(field(p,'partyEditor.name')).toHaveValue('وزارة العدل والشؤون الإسلامية والأوقاف');
   await field(p,'partyEditor.identityType').selectOption('institution');
   await p.locator('#field-partyEditor-identity').fill('مؤسسه النور');await p.locator('#field-partyEditor-identity').press('ArrowDown');await p.locator('#field-partyEditor-identity').press('Enter');
   await expect(field(p,'partyEditor.identity')).toHaveValue('INS-2002');
   await field(p,'partyEditor.role').selectOption('المدعى عليه');await field(p,'partyEditor.mobile').fill('36000000');await act(p,'add-party').click();
   await expect(p.locator('#field-parties')).toContainText('مؤسسة النور التجريبية');await expect(p.locator('#field-parties')).toContainText('من القائمة المعتمدة');
   await act(p,'open-party').click();await field(p,'partyEditor.identityType').selectOption('passport');
   await field(p,'partyEditor.identity').fill('P1234567');await field(p,'partyEditor.identity').blur();
   await field(p,'partyEditor.name').fill('خوسيه سانتوس');await field(p,'partyEditor.gender').selectOption('ذكر');
   const nat=p.locator('#field-partyEditor-nationality');await nat.fill('فلب');await expect(p.locator('#field-partyEditor-nationality-list [data-combo-value]:visible')).toHaveCount(1);
   await nat.press('Enter');await expect(field(p,'partyEditor.nationality')).toHaveValue('فلبيني');await expect(nat).toHaveValue('فلبيني');await shot(p,'v245-nationality');
   await field(p,'partyEditor.role').selectOption('المدعى عليه');await field(p,'partyEditor.mobile').fill('36000001');await act(p,'add-party').click();
   await expect(p.locator('#modal')).not.toBeVisible();await expect(p.locator('#field-parties')).toContainText('فلبيني');
  });
  await run('appeal: pick an eligible case from the list, roles entered manually, default request and automatic court, late warning',async p=>{
   await create(p,'appeal');await expect(p.locator('#eligible-cases article')).toHaveCount(3);
   await p.locator('[data-action="pick-case"][data-number="01/2026/01001/1"][data-judgment="J-01"]').click();
   await expect(p.locator('.filing-availability')).toContainText('8 أيام');
   await expect(p.locator('[data-party-role]')).toHaveCount(2);await expect(p.locator('.applicant-row .role-fixed')).toHaveText('المستأنف');
   await fill(p);await next(p,'موضوع الدعوى والمحكمة');
   await expect(p.locator('.subs-table')).toContainText('إلغاء الحكم');await expect(p.locator('.subs-table')).toContainText('1,450.000');await act(p,'save-topic').click();await expect(p.locator('.error-summary')).toContainText('الطلب رقم 1');await expect(p.locator('tr.incomplete-row .row-missing')).toContainText('سبب');await fill(p);
   await act(p,'save-topic').click();await expect(p.locator('.court-single')).toContainText('بصفتها الاستئنافية');
   await scenario(p,{asOfDate:'2026-11-25'});await act(p,'step').click();
   await expect(p.locator('.filing-availability')).toContainText('بعد انتهاء المدة');await shot(p,'v24-appeal');
  });
  await run('V2.4.9: labour cassation requests, new agent party with POA, civil claim needs the prosecution approval',async p=>{
   await create(p,'cassation');
   await p.locator('[data-action="pick-case"][data-number="02/2026/02002/1"][data-judgment="L-01"]').click();
   await expect(p.locator('.filing-availability')).toBeVisible();await expect(p.locator('[data-party-role]')).toHaveCount(1);
   await fill(p);
   await act(p,'open-party').click();
   await field(p,'partyEditor.identity').fill('DEMO-ID-003');await field(p,'partyEditor.identity').blur();
   await field(p,'partyEditor.role').selectOption('وكيل جديد بوكالة (غير مدرج في الدعوى)');
   await expect(field(p,'partyEditor.agencyNumber')).toBeVisible();
   await field(p,'partyEditor.agencyNumber').fill('POA-7788');
   await field(p,'partyEditor.principalId').selectOption({index:1});
   await field(p,'partyEditor.mobile').fill('36000002');await shot(p,'v249-agent');await act(p,'add-party').click();
   await expect(p.locator('#modal')).not.toBeVisible();
   await expect(p.locator('#field-parties')).toContainText('وكيل بوكالة');await expect(p.locator('#field-parties')).toContainText('POA-7788');
   await next(p,'موضوع الدعوى والمحكمة');
   await expect(p.locator('.subs-table')).toContainText('إلغاء أو نقض الحكم والإحالة – من العامل');await shot(p,'v249-labour');
  });
  await run('V2.4.9: civil claim before the prosecution makes its approval a required attachment',async p=>{
   await create(p);await fill(p);await next(p,'موضوع الدعوى والمحكمة');
   await field(p,'topic.main').selectOption('civil');
   await field(p,'subEditor.name').selectOption('طلب الادعاء بالحق المدني أمام النيابة');await field(p,'subEditor.amount').fill('500');await field(p,'subEditor.reason').fill('تعويض عن ضرر الجريمة');await act(p,'add-subtopic').click();
   await act(p,'save-topic').click();await expect(p.locator('.court-single')).toBeVisible();
   await next(p,'المرفقات وطريقة الجلسة');
   const row=p.locator('#field-files-prosecution-approval');await expect(row).toContainText('موافقة النيابة العامة');await expect(row).toContainText('مطلوب');
   await act(p,'next').click();await expect(p.locator('.error-summary')).toContainText('موافقة النيابة');await shot(p,'v249-prosecution');
  });
  await run('direct appeal without a case number uses the fixed fee',async p=>{
   await create(p,'appeal');await p.locator('[data-bind="mode"][value="direct"]').check();
   await field(p,'direct').selectOption('pdp');await expect(p.locator('#main')).toContainText('المحكمة الكبرى المدنية');
   await fill(p);await next(p,'موضوع الدعوى والمحكمة');await fill(p);
   await expect(p.locator('#sub-fee-total')).toContainText('20.000');
   await act(p,'save-topic').click();await expect(p.locator('.court-single')).toBeVisible();await expect(p.locator('.topic-continue')).toHaveCount(0);
   await next(p,'المرفقات وطريقة الجلسة');await fill(p);await p.locator('[data-bind="session"][value="remote"]').check();await expect(p.locator('#main')).toContainText('يُضاف رسم الجلسة عن بعد');
   await next(p,'راجع طلبك قبل التأكيد');await expect(p.locator('.fee-fixed').filter({hasText:'رسم الجلسة عن بعد'})).toContainText('6.000');
   await p.locator('[data-bind="ack"]').check();await p.locator('[data-bind="feeRequest"][value="exemption"]').check();await act(p,'final').click();
   await expect(p.locator('#main')).toContainText('بانتظار البت في طلب الإعفاء');await act(p,'approve-fee-request').click();
   await expect(p.locator('#main')).toContainText('معفاة من الرسوم');
  });
  await run('agency: suspended lawyer refused; verified POA lists principals who become parties',async p=>{
   await create(p);await field(p,'applicant.role').selectOption('agency');await expect(p.locator('.applicant-row')).toHaveCount(0);
   await field(p,'applicant.agency').fill('DEMO-POA-008');await act(p,'verify-agency').click();await expect(p.locator('#agency-result')).toContainText('غير نشط');
   await field(p,'applicant.agency').fill('DEMO-POA-001');await act(p,'verify-agency').click();
   await p.locator('[data-principal="DEMO-ID-001"]').check();await expect(p.locator('#field-parties')).toContainText('موكل من الوكالة');
   await p.locator('[data-bind="applicant.agencyKind"][value="foreign"]').check();await expect(field(p,'applicant.otherAgency.type')).toBeVisible();await shot(p,'v24-agency');
  });
  await run('over the card limit: preparation number, «طلب استكمال» from home, settlement registers',async p=>{
   await scenario(p,{cardLimit:'low'});await create(p);await toReview(p);
   await expect(p.locator('[data-bind="payMethod"][value="card"]')).toBeDisabled();
   await p.locator('[data-bind="ack"]').check();await act(p,'final').click();
   const number=(await p.locator('#prep-result-number').textContent()).trim();expect(number).toMatch(/^7\d{9}$/);
   await act(p,'home').click();await expect(p.locator('.case-card')).toContainText(number);await expect(p.locator('.case-card')).toContainText('متبقٍ 10');
   await act(p,'complete-request').click();await p.locator('#prep-number').fill(number);await act(p,'find-preparation').click();
   await act(p,'settle-preparation').click();await expect(p.getByRole('heading',{name:'اكتملت التجربة بنجاح'})).toBeVisible();
  });
  await run('expired drafts are cancelled automatically on the home screen',async p=>{
   await create(p);await fill(p);await act(p,'save-exit').click();await expect(p.locator('.case-card')).toHaveCount(1);
   await p.evaluate(async()=>{const [d]=await LawsuitStore.list();d.createdAt=new Date(Date.now()-8*86400000).toISOString();await LawsuitStore.save(d);});
   await p.reload();await p.getByRole('heading',{name:'رفع الدعاوى القضائية',level:1}).waitFor();
   await expect(p.locator('.case-card')).toHaveCount(0);await expect(p.locator('#cancelled-list')).toContainText('1');
   await expect(p.locator('#toast')).toContainText('أُلغي 1 طلب');
  });
  await run('phone layout: home and parties stay readable',async p=>{
   await shot(p,'v24-mobile-home');await create(p,'appeal');
   await p.locator('[data-action="pick-case"]').first().click();await expect(p.locator('[data-party-role]').first()).toBeVisible();
   const w=await p.locator('[data-party-role]').first().evaluate(e=>e.getBoundingClientRect().width);expect(w).toBeGreaterThan(150);
   await shot(p,'v24-mobile-parties');
  },{width:390,height:844});
 }catch(e){console.error(e);process.exitCode=1;}
 finally{await browser.close();console.log(passed+' journeys passed');}
})();
