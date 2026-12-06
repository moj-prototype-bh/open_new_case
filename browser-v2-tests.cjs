'use strict';
// V2 browser journeys. Usage: PROTOTYPE_URL=http://127.0.0.1:4173 BROWSER_CHANNEL=chrome node browser-v2-tests.cjs
const {chromium,expect}=require('playwright/test');
const base=process.env.PROTOTYPE_URL||'http://127.0.0.1:4173';
const qa=process.env.QA_DIR||'';
let passed=0;
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 async function fresh(){
  const context=await browser.newContext({viewport:{width:1440,height:1050}});const page=await context.newPage();page.errors=[];
  page.on('pageerror',e=>page.errors.push(e.message));
  await page.goto(base);await page.getByRole('heading',{name:'ملفاتي القضائية',level:1}).waitFor();return page;
 }
 const act=(p,n)=>p.locator('[data-action="'+n+'"]').first();
 const field=(p,n)=>p.locator('[data-bind="'+n+'"]');
 async function create(p,route='initial'){await act(p,'new').click();await p.locator('[data-route="'+route+'"]').click();}
 async function fill(p){await act(p,'demo').click();await act(p,'fill-demo').click();}
 async function scenario(p,changes){await act(p,'demo').click();for(const [k,v] of Object.entries(changes))await p.locator('#modal [data-bind="demo.'+k+'"]').selectOption(v);await act(p,'apply-demo').click();}
 async function next(p,title){await act(p,'next').click();await expect(p.locator('#step-heading')).toHaveText(title);await expect(p.locator('#main')).not.toHaveAttribute('aria-busy','true');}
 async function toReview(p,caseType){
  await fill(p);if(caseType){await field(p,'caseType').fill(caseType);}
  await next(p,'موضوع الدعوى والمحكمة');await fill(p);await act(p,'save-topic').click();await expect(p.locator('.court-single')).toBeVisible();
  await next(p,'المرفقات وطريقة الجلسة');await fill(p);
  await next(p,'راجع طلبك قبل التأكيد');await expect(p.locator('.fee-total').first()).toBeVisible();
 }
 async function shot(p,name){if(qa)await p.screenshot({path:qa+'/'+name+'.png',fullPage:true});}
 async function run(name,fn){const p=await fresh();await fn(p);expect(p.errors,name).toEqual([]);await p.context().close();passed++;console.log('PASS '+name);}
 try{
  await run('four steps; applicant auto-added with role only; any ID accepted with manual details',async p=>{
   await create(p);await expect(p.locator('.step-link')).toHaveCount(4);
   await expect(p.locator('#field-parties tbody tr')).toHaveCount(1);await expect(p.locator('.applicant-row')).toContainText('مستخدم تجريبي');
   await p.locator('[data-party-role]').selectOption('المدعي');
   await expect(act(p,'lookup-party')).toHaveCount(0);
   await field(p,'partyEditor.identity').fill('112233456');await field(p,'partyEditor.identity').blur();
   await expect(p.locator('#identity-result')).toContainText('أدخل بيانات الطرف يدويًا');
   await field(p,'partyEditor.name').fill('طرف يدوي');await field(p,'partyEditor.gender').selectOption('أنثى');
   await field(p,'partyEditor.nationality').fill('بحريني');await field(p,'partyEditor.role').selectOption('المدعى عليه');
   await act(p,'add-party').click();await expect(p.locator('.error-summary')).toContainText('أحدهما على الأقل');
   await field(p,'partyEditor.email').fill('party@example.com');await act(p,'add-party').click();
   await expect(p.locator('#field-parties tbody tr')).toHaveCount(2);await expect(p.locator('#field-parties')).toContainText('إدخال يدوي');
   await field(p,'partyEditor.identity').fill('DEMO-ID-001');await field(p,'partyEditor.identity').blur();
   await expect(field(p,'partyEditor.name')).toHaveValue('طرف تجريبي أول');await shot(p,'v21-parties');
  });
  await run('card payment under the limit registers; partition fee rule applies',async p=>{
   await create(p);await toReview(p,'دعاوى الفرز والتجنيب');
   await expect(p.locator('.fee-base').first()).toContainText('300.000');
   await p.locator('[data-bind="ack"]').check();await act(p,'final').click();await act(p,'confirm-payment').click();
   await expect(p.getByRole('heading',{name:'اكتملت التجربة بنجاح'})).toBeVisible();
  });
  await run('over the card limit issues a preparation number, then Unified Payment settlement registers',async p=>{
   await scenario(p,{cardLimit:'low'});await create(p);await toReview(p);
   await expect(p.locator('[data-bind="payMethod"][value="card"]')).toBeDisabled();
   await expect(p.locator('[data-bind="payMethod"][value="sadad"]')).toBeChecked();
   await expect(p.locator('[data-bind="payMethod"][value="cheque"]')).toHaveCount(0);await expect(p.locator('[data-bind="payMethod"][value="benefit"]')).toBeVisible();
   await p.locator('[data-bind="ack"]').check();await act(p,'final').click();
   const number=(await p.locator('#prep-result-number').textContent()).trim();expect(number).toMatch(/^7\d{9}$/);await shot(p,'v2-preparation');
   await act(p,'home').click();await p.locator('#prep-number').fill(number);await act(p,'find-preparation').click();
   await act(p,'settle-preparation').click();await expect(p.getByRole('heading',{name:'اكتملت التجربة بنجاح'})).toBeVisible();
   await expect(p.locator('#main')).toContainText('مدفوع عبر السداد الموحد');
  });
  await run('fee deferral through the preparation number',async p=>{
   await create(p);await toReview(p);
   await p.locator('[data-bind="payMethod"][value="deferral"]').check();await p.locator('[data-bind="ack"]').check();
   await expect(act(p,'final')).toContainText('رقم الإعداد');await act(p,'final').click();
   await field(p,'deferralDraft.reason').selectOption({index:1});await act(p,'settle-preparation').click();
   await expect(p.locator('#main')).toContainText('الرسم مؤجل');
  });
  await run('statement of amended requests recalculates the fee',async p=>{
   await create(p);await toReview(p);await p.locator('[data-bind="ack"]').check();await act(p,'final').click();await act(p,'confirm-payment').click();
   await expect(p.getByRole('heading',{name:'اكتملت التجربة بنجاح'})).toBeVisible();
   await act(p,'home').click();await p.locator('[data-action="view-file"]').first().click();await act(p,'amend').click();
   await p.locator('#amend-0').fill('3200');await expect(p.locator('#amend-total')).toHaveText('41.000');await shot(p,'v2-amend');
   await act(p,'amend-submit').click();await act(p,'confirm-action').click();
   await expect(p.locator('#main')).toContainText('لوائح تعديل الطلبات المقدمة');
  });
  await run('foreign power of attorney requires its certified attachment',async p=>{
   await create(p);await field(p,'applicant.role').selectOption('agency');
   await p.locator('[data-bind="applicant.agencyKind"][value="foreign"]').check();await fill(p);
   await next(p,'موضوع الدعوى والمحكمة');await fill(p);await act(p,'save-topic').click();
   await next(p,'المرفقات وطريقة الجلسة');await expect(p.locator('#field-files-foreign-agency')).toContainText('مستند مطلوب');
  });
  await run('appeal parties are imported; execution appeal and undecided-case decisions',async p=>{
   await create(p,'appeal');await field(p,'reference.number').fill('01/2026/01001/1');await act(p,'lookup').click();
   await expect(p.locator('#field-parties tbody tr')).toHaveCount(3);await expect(p.locator('#field-parties')).toContainText('مضاف تلقائيًا');
   await expect(p.locator('[data-party-role]')).toHaveCount(3);for(const s of await p.locator('[data-party-role]').all())await expect(s).toHaveValue('');
   await field(p,'reference.number').fill('05/2026/05001/1');await act(p,'lookup').click();
   await expect(field(p,'caseType').locator('option')).toContainText(['استئناف قرارات التنفيذ']);
   await field(p,'reference.number').fill('01/2026/01077/1');await act(p,'lookup').click();
   await field(p,'reference.judgment').selectOption('D-03');await expect(p.locator('.filing-availability')).toContainText('التمهيدية');
  });
  await run('cassation (BCDR) fees include the bail deposit',async p=>{
   await create(p,'cassation');await field(p,'reference.number').fill('06/2026/06001/1');await act(p,'lookup').click();
   await field(p,'reference.judgment').selectOption('B-01');await field(p,'caseType').selectOption({index:1});
   await fill(p);await field(p,'reference.number').fill('06/2026/06001/1');await act(p,'lookup').click();await field(p,'reference.judgment').selectOption('B-01');await field(p,'caseType').selectOption({index:1});
   await p.locator('[data-party-role]').nth(0).selectOption('الطاعن');await p.locator('[data-party-role]').nth(1).selectOption('المطعون ضده');await p.locator('[data-party-role]').nth(2).selectOption('المطعون ضده');
   await next(p,'موضوع الدعوى والمحكمة');await act(p,'save-topic').click();await next(p,'المرفقات وطريقة الجلسة');await fill(p);
   await next(p,'راجع طلبك قبل التأكيد');await expect(p.locator('.fee-bail')).toContainText('كفالة الطعن بالتمييز');await shot(p,'v2-cassation-review');
  });
  console.log(passed+' V2 browser journeys passed');
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser.close();}
})();
