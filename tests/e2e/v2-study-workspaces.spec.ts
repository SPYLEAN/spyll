import {test,expect} from '@playwright/test';
for(const width of [390,1280]){
 test('Lens creates a saved study plan and restores progress at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/ask');
  const input=page.getByRole('searchbox',{name:'Ask an academic question from your syllabus'});
  await input.fill('I have 30 minutes to revise Research Methodology Module 1');
  await page.getByRole('search').getByRole('button',{name:'Ask',exact:true}).click();
  const popup=page.getByRole('dialog',{name:'Your study plan'});
  await expect(popup).toBeVisible();
  await popup.getByRole('button',{name:'Save & start studying'}).click({timeout:30000});
  await expect(page).toHaveURL(/\/study-spaces\?id=space-/);
  const checkbox=page.getByRole('checkbox').first();await checkbox.check();
  await expect(page.getByText(/1\/\d+ completed/)).toBeVisible();
  await expect(page.locator('.swm-root')).toHaveAttribute('data-space-linked','true');
  await page.getByRole('button',{name:'Focus sounds & timer'}).click();
  const focus=page.getByRole('dialog',{name:'Study with me.'});
  await expect(focus.getByText(/Linked to .*one countdown/)).toBeVisible();
  await expect(focus.getByRole('button',{name:'Reset',exact:true})).toBeDisabled();
  await expect(focus.locator('.swm-clock')).toHaveText('00:30:00');
  await focus.getByRole('button',{name:'Resume study timer',exact:true}).click();
  await expect(focus.locator('.swm-clock')).not.toHaveText('00:30:00',{timeout:5000});
  await focus.getByRole('button',{name:'Close Study With Me'}).click();
  await page.locator('.app-main').getByRole('button',{name:'Pause study timer',exact:true}).click();
  await expect(page.getByText('Progress saved on this device',{exact:true})).toBeVisible();
  const paused=await page.getByRole('timer').textContent();
  await page.reload();await expect(page.getByRole('checkbox').first()).toBeChecked();
  await expect(page.getByRole('timer')).toHaveText(paused!);
  await expect(page.locator('.swm-root')).toHaveAttribute('data-space-linked','true');
  await page.getByRole('button',{name:'Back to My Study Spaces'}).click();
  await expect(page.locator('.swm-root')).toHaveAttribute('data-space-linked','false');
  await expect(page.getByRole('link',{name:'Continue studying'})).toBeVisible();
  const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Export study spaces',exact:true}).click();
  const file=await downloaded;const path=await file.path();
  await page.locator('input[type=file][accept=".json,application/json"]').setInputFiles(path!);
  await expect(page.getByRole('status').filter({hasText:'Restored 1 study space(s)'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Continue studying'})).toHaveCount(2);
 });
}
test('Lens automatically applies mark and module filters',async({page})=>{
 await page.goto('/ask');await page.getByRole('searchbox',{name:'Ask an academic question from your syllabus'}).fill('Give me important five-mark questions from Research Methodology Module 3');
 await page.getByRole('search').getByRole('button',{name:'Ask',exact:true}).click();
 const popup=page.getByRole('dialog',{name:'Your question shortlist'});
 await expect(popup).toBeVisible();
 await expect(popup.getByText('Module 3 · 5 marks · Important only')).toBeVisible();
 await expect(popup.getByText(/\d+ matching questions · Pack/)).toBeVisible({timeout:30000});
 await popup.getByRole('button',{name:'Back to chat'}).click();await expect(popup).not.toBeVisible();
 await page.getByRole('button',{name:'Open study result'}).click();await expect(popup).toBeVisible();
});
test('Lens dock opens the existing verified answer in a dedicated popup',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/dashboard');
 await page.getByRole('button',{name:'Open spyll. study help and feedback panel'}).click();
 const input=page.getByRole('searchbox',{name:'Ask an academic question from your syllabus'});await input.fill('What is CAP theorem in NoSQL?');
 await page.getByRole('search').getByRole('button',{name:'Ask',exact:true}).click();
 const popup=page.getByRole('dialog',{name:'Your academic answer'});await expect(popup).toBeVisible({timeout:30000});
 await expect(popup.getByText('Source Reference & Verification')).toBeVisible();
 await popup.getByRole('button',{name:'Back to chat'}).click();await expect(popup).not.toBeVisible();
});

for(const width of [390,1280]){
 test('edit a saved space and resume its reading position at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/ask');
  await page.getByRole('searchbox',{name:'Ask an academic question from your syllabus'}).fill('I have 30 minutes to revise Research Methodology Module 1');
  await page.getByRole('search').getByRole('button',{name:'Ask',exact:true}).click();
  await page.getByRole('dialog',{name:'Your study plan'}).getByRole('button',{name:'Save & start studying'}).click({timeout:30000});
  await expect(page).toHaveURL(/\/study-spaces\?id=space-/);
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button',{name:'Edit study space',exact:true}).click();
  await page.getByLabel('Space name',{exact:true}).fill('RM focused revision');
  await page.getByLabel('Study objective',{exact:true}).fill('Review definitions with examples');
  await page.getByLabel('Focus duration (minutes)',{exact:true}).fill('15');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await expect(page.getByRole('heading',{name:'RM focused revision',exact:true})).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText('15:00 remaining');
  await expect(page.getByText('Plan budget: 30 min · Focus duration: 15 min')).toBeVisible();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  await expect(page.getByText('Progress saved on this device',{exact:true})).toBeVisible();
  const detail=page.locator('.space-material details[data-reading-key="explanation"]');
  await detail.locator('summary').click();
  await expect(detail).toHaveAttribute('open','');
  await detail.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  // Wait on actual persistence, not a fixed delay.
  await expect.poll(async()=>await page.evaluate(async()=>{
   const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open('spyll-academic-os');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
   try{const rows=await new Promise<any[]>((resolve,reject)=>{const r=db.transaction('clutchPlans').objectStore('clutchPlans').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return rows.some(p=>Object.values(p.studySpace?.readingPositions??{}).some((v:any)=>v.openSections?.includes('explanation')))}finally{db.close()}
  })).toBe(true);
  await page.reload();
  await expect(page.getByRole('heading',{name:'RM focused revision',exact:true})).toBeVisible();
  await expect(detail).toHaveAttribute('open','');
  await expect.poll(async()=>await page.evaluate(async()=>{
   const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open('spyll-academic-os');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
   try{const rows=await new Promise<any[]>((resolve,reject)=>{const r=db.transaction('clutchPlans').objectStore('clutchPlans').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const p=rows.find(p=>p.studySpace?.name==='RM focused revision');const pos=p?.studySpace?.readingPositions?.[p.studySpace.activeTaskId];if(!pos)return Infinity;const material=document.querySelector<HTMLElement>('.space-material');const anchor=Array.from(material?.querySelectorAll<HTMLElement>('[data-reading-anchor]')??[]).find(el=>el.dataset.readingAnchor===pos.anchor);if(!anchor)return Infinity;let top=0;for(let el=material?.parentElement;el&&el!==document.body;el=el.parentElement){if(/auto|scroll/.test(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1){top=el.getBoundingClientRect().top;break;}}return Math.abs(anchor.getBoundingClientRect().top-top-pos.offset)}finally{db.close()}
  })).toBeLessThanOrEqual(8);
  await expect(page.getByRole('timer')).toHaveText('15:00 remaining');
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}
