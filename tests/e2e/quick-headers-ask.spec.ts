import {test,expect} from '@playwright/test';
for(const width of [320,390,768,1280]){
 test('subject key points drawer fits '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/subject/rm-22hss203/module/1');
  await page.getByRole('button',{name:'Headers only',exact:true}).click({timeout:30000});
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

test('headers only is discoverable from desktop sidebar and mobile menu',async({page})=>{
 await page.setViewportSize({width:1280,height:844});await page.goto('/dashboard');
 await page.getByRole('complementary',{name:'Main navigation'}).getByRole('link',{name:'Headers Only',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Headers only.'})).toBeVisible();
 await page.getByRole('navigation',{name:'Choose subject for headers only'}).getByRole('link',{name:/RM Research Methodology/}).click();
 await expect(page.locator('.header-library-module')).toHaveCount(5,{timeout:30000});
 await page.setViewportSize({width:390,height:844});await page.goto('/dashboard');await page.getByRole('button',{name:'Open menu and mode switcher'}).click();
 await page.getByRole('dialog',{name:'Navigation and mode menu'}).getByRole('link',{name:'Headers Only',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Headers only.'})).toBeVisible();
});

test('desktop revision entry stays visible on a short laptop and in all display modes',async({page})=>{
 await page.setViewportSize({width:1280,height:600});
 await page.goto('/dashboard');
 const sidebar=page.getByRole('complementary',{name:'Main navigation'});
 const entry=sidebar.getByRole('link',{name:'Headers Only',exact:true});
 const modes=page.getByRole('group',{name:'Product display mode'});
 for(const name of ['Light','Dark','Reading Mode','Stress Mode']){
  await modes.getByRole('button',{name,exact:true}).click();
  await expect(entry).toBeVisible();
  const r=await entry.boundingBox();
  expect(r!.y).toBeGreaterThanOrEqual(0);
  expect(r!.y+r!.height).toBeLessThanOrEqual(600);
 }
 await entry.click();
 await expect(page.getByRole('heading',{name:'Headers only.'})).toBeVisible();
});
