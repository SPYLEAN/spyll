import {test,expect} from '@playwright/test';
for(const width of [320,390,430]){
 test('three-chapter mobile landing at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/');
  await expect(page.getByRole('heading',{name:'Your syllabus. Less serious.'})).toBeVisible();
  await expect(page.locator('.launch-tools')).toBeVisible();
  await expect(page.locator('.launch-mobile-finale')).toBeVisible();
  await expect(page.locator('#timetable')).toBeHidden();
  await expect(page.locator('#availability')).toBeHidden();
  await expect(page.locator('.spill-landing-launcher')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.getByRole('link',{name:'Enter study desk'}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('.app-mobile-nav')).toBeVisible();
 });
}

test('mobile stress mode hides nonessential navigation and restores it on exit',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/dashboard');
 await page.getByRole('button',{name:'Open menu and mode switcher'}).click();const menu=page.getByRole('dialog',{name:'Navigation and mode menu'});
 await menu.getByRole('button',{name:'Stress',exact:true}).click();
 for(const name of ['Mistake Vault','Flashcards','Score & Mastery','Offline Downloads','Settings & Backup'])await expect(menu.getByRole('link',{name,exact:true})).toHaveCount(0);
 await expect(menu.getByRole('link',{name:'Headers Only',exact:true})).toBeVisible();
 await menu.getByRole('button',{name:'Close menu'}).click();
 const nav=page.getByRole('navigation',{name:'Mobile navigation'});await expect(nav.locator('.mobile-nav-item')).toHaveCount(4);await expect(nav.getByRole('link',{name:'Headers',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Open menu and mode switcher'}).click();await menu.getByRole('button',{name:'Light',exact:true}).click();await expect(menu.getByRole('link',{name:'Flashcards',exact:true})).toBeVisible();await menu.getByRole('button',{name:'Close menu'}).click();await expect(nav.locator('.mobile-nav-item')).toHaveCount(5);
});

for(const width of [768,1280,1920]){
 test('campus edition and illustrated learning moves at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Your syllabus. Less serious.'})).toBeVisible();
  await expect(page.locator('.move-art')).toHaveCount(4);
  await expect(page.getByRole('heading',{name:'Your campus. Your comeback.'})).toBeVisible();
  await expect(page.locator('.campus-subject-list a')).toHaveCount(4,{timeout:30000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const images=page.locator('.move-art img');
  for(let i=0;i<4;i++){
    await images.nth(i).scrollIntoViewIfNeeded();
    await expect.poll(()=>images.nth(i).evaluate(i=>(i as HTMLImageElement).complete&&(i as HTMLImageElement).naturalWidth>0)).toBe(true);
  }
  const sources=await images.evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src')));
  expect(new Set(sources).size).toBe(4);
  await expect(page.locator('.campus-ticket-art img')).toHaveAttribute('src',/spyll-campus-v2/);
 });
}
test('learning personality is visible in light mode but not Reading or Stress mode',async({page})=>{
 await page.setViewportSize({width:1280,height:900});
 await page.goto('/subject/rm-22hss203/module/1?depth=full');
 await expect(page.locator('.study-moment')).toBeVisible({timeout:30000});
 const modes=page.getByRole('group',{name:'Product display mode'});
 await modes.getByRole('button',{name:'Reading Mode',exact:true}).click();
 await expect(page.locator('.study-moment')).toHaveCount(0);
 await modes.getByRole('button',{name:'Stress Mode',exact:true}).click();
 await expect(page.locator('.study-moment')).toHaveCount(0);
 await modes.getByRole('button',{name:'Light',exact:true}).click();
 await expect(page.locator('.study-moment')).toBeVisible();
});

test('touch-enabled phone context can enter the study workspace and select Headers',async({browser,baseURL})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true,baseURL});
 try{
  const page=await context.newPage();await page.goto('/');
  await expect(page.locator('.launch-mobile-finale')).toBeVisible();
  await page.getByRole('link',{name:'Enter study desk'}).tap();
  await page.getByRole('button',{name:'Open menu and mode switcher'}).tap();
  await page.getByRole('dialog',{name:'Navigation and mode menu'}).getByRole('link',{name:'Headers Only',exact:true}).tap();
  await expect(page.getByRole('heading',{name:'Headers only.'})).toBeVisible();
 }finally{await context.close();}
});

test('cloud motion is decorative, optional and does not intercept navigation',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.locator('.cloud-scroll-companion')).toHaveAttribute('aria-hidden','true');
 expect(await page.locator('.cloud-scroll-companion').evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('.cloud-scroll-companion')).toBeHidden();
 await page.getByRole('link',{name:'Enter study desk'}).click();
 await expect(page).toHaveURL(/\/dashboard$/);
});

test('mobile landing links to roadmap and study guide is dismissible',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await page.getByRole('link',{name:'See what’s coming soon ↗'}).click();
 await expect(page).toHaveURL(/\/roadmap$/);
 await expect(page.getByRole('heading',{name:/Here’s what.*we’re cooking/})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.getByRole('link',{name:'Study now'}).click();
 const guide=page.getByRole('region',{name:'Getting started with spyll'});
 await expect(guide).toBeVisible();await guide.getByRole('button',{name:'Next',exact:true}).click();
 await expect(guide.getByRole('heading',{name:'Revise in minutes.'})).toBeVisible();
 await guide.getByRole('button',{name:'Skip guide'}).click();
 await expect(guide).toHaveCount(0);
 await expect(page.getByRole('navigation',{name:'Essential study tools'})).toBeVisible();
 await page.getByRole('button',{name:'More study tools & progress'}).click();
 await expect(page.getByRole('heading',{name:'Your Upcoming Examinations'})).toBeVisible();
 await page.reload();await expect(guide).toHaveCount(0);
 await page.getByRole('button',{name:'How to use spyll.'}).click();await expect(guide).toBeVisible();
});

for(const width of [320,390,430]){
 test('mobile wordmark returns to public landing at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/dashboard');
  await page.locator('.app-mobile-header').getByRole('link',{name:'spyll. home',exact:true}).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading',{name:'Your syllabus. Less serious.'})).toBeVisible();
 });
}
