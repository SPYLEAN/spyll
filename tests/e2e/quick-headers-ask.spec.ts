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

for(const width of [390,1280]){
 test('continuous recall sheet restores complete key points at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/headers?subject=rm-22hss203');
  await expect(page.locator('.recall-topic-grid .header-library-topic')).toHaveCount(56,{timeout:30000});
  await expect(page.locator('.header-library-module')).toHaveCount(5);
  await expect(page.locator('.header-library-module details')).toHaveCount(0);
  await expect(page.getByText(/replication undermine causal claims/)).toBeVisible();
  await expect(page.getByText(/estimate uncertainty/)).toBeVisible();
  expect(await page.locator('.recall-topic-grid li').evaluateAll(items=>items.every(el=>el.scrollWidth<=el.clientWidth+1&&!/(?:…|\.{3})$/.test(el.textContent||'')))).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}
test('mock exams sidebar opens five papers and selected paper seed is retained',async({page})=>{
 await page.setViewportSize({width:1280,height:844});await page.goto('/dashboard');
 await page.getByRole('complementary',{name:'Main navigation'}).getByRole('link',{name:'Mock Exams',exact:true}).click();
 await page.getByRole('navigation',{name:'Choose mock exam subject'}).getByRole('link',{name:/RM Research Methodology/}).click();
 await expect(page.locator('.mock-paper-row')).toHaveCount(5,{timeout:30000});
 await page.locator('.mock-paper-row').nth(1).getByRole('link',{name:'Open paper'}).click();
 await expect(page.locator('#paper-seed')).toHaveValue('2417',{timeout:30000});
 await expect(page.getByRole('heading',{name:/Paper Summary.*100 Marks/})).toBeVisible();
});

test('Lens remembers source-backed questions across reload and handles main-input follow-ups',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/ask');
 await expect(page.getByRole('img',{name:'Lens, a blue optical study companion'})).toBeVisible();
 const input=page.getByRole('searchbox',{name:'Ask an academic question from your syllabus'});
 const submit=page.getByRole('search').getByRole('button',{name:'Ask',exact:true});
 await input.fill('What is CAP theorem in NoSQL?');await submit.click();
 await expect(page.getByRole('heading',{name:/CAP theorem/i}).first()).toBeVisible({timeout:30000});
 await input.fill('Explain simply');await submit.click();
 await expect(page.getByText(/Conversation memory · 2 saved questions/)).toBeVisible();
 await page.reload();
 await expect(page.getByText(/Conversation memory · 2 saved questions/)).toBeVisible();
 await page.getByText(/Conversation memory · 2 saved questions/).click();
 await expect(page.getByRole('button',{name:/What is CAP theorem in NoSQL/})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
