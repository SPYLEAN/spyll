import {test,expect} from '@playwright/test';
for(const width of [320,390,768,1280]){
 test('subject key points drawer fits '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/subject/rm-22hss203/module/1');
  await page.getByRole('button',{name:'Key points',exact:true}).click({timeout:30000});
  const drawer=page.getByRole('dialog',{name:'Headers only'});
  await expect(drawer).toBeVisible();
  await expect(drawer.locator('.revision-module')).toHaveCount(5);
  await expect(drawer.locator('.revision-topic').first()).toBeVisible();
  expect(await drawer.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await drawer.getByRole('button',{name:'Close key points'}).click();
  await expect(drawer).not.toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 });
}
test('ASK returns a grounded answer from published subjects without a format prompt',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/ask');
 await page.getByRole('searchbox',{name:'Ask an academic question from your syllabus'}).fill('What is CAP theorem in NoSQL?');
 await page.getByRole('button',{name:'Ask',exact:true}).click();
 await expect(page.getByText(/Searched .*published subject/)).toBeVisible({timeout:30000});
 await expect(page.getByRole('heading',{name:/CAP theorem/i}).first()).toBeVisible();
 await expect(page.getByText('How would you like your answer?')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
