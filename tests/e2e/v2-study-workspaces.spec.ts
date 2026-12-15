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
  await page.reload();await expect(page.getByRole('checkbox').first()).toBeChecked();
  await page.getByRole('link',{name:'Back to My Study Spaces'}).click();
  await expect(page.getByRole('link',{name:'Continue studying'})).toBeVisible();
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
