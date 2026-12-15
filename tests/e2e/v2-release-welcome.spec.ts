import {test,expect} from '@playwright/test';
test.describe('V2 release welcome (release flag enabled)',()=>{
 test.skip(process.env.VITE_V2_WELCOME!=='true','Enable the V2 welcome flag for the test build and test runner.');
 for(const width of [320,390,1280]){
  test('one-time welcome, dismiss and replay at '+width+'px',async({page})=>{
   await page.setViewportSize({width,height:844});await page.goto('/');
   const dialog=page.getByRole('dialog',{name:/Welcome to.*spyll.*V2/});
   await expect(dialog).toBeVisible();
   expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
   await dialog.getByRole('button',{name:'Skip intro'}).click();await expect(dialog).toHaveCount(0);
   await page.reload();await expect(page.getByRole('heading',{name:'Your syllabus. Less serious.'})).toBeVisible();
   await expect(dialog).toHaveCount(0);
   await page.goto('/roadmap');await page.getByRole('button',{name:'Replay V2 welcome'}).click();
   await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'Show me around'}).click();
   await expect(page).toHaveURL(/\/dashboard$/);
   const guide=page.getByRole('region',{name:'Lens interactive guide'});await expect(guide).toBeVisible();
   await expect(page.locator('.v2-guide-spot')).toBeVisible();
   await expect(guide.getByRole('heading',{name:'Your study desk'})).toBeVisible();
   await guide.getByRole('button',{name:'Next',exact:true}).click();
   await expect(guide.getByRole('heading',{name:'Pick up where you stopped'})).toBeVisible();
   await expect(guide.locator('.v2-guide-eyebrow')).toContainText('2/3');
   await guide.getByRole('button',{name:'Pause guide'}).click();await expect(guide).toHaveCount(0);
   await page.reload();await expect(guide).toHaveCount(0);
   await page.getByRole('button',{name:'Show me how',exact:true}).click();
   await expect(guide).toBeVisible();await expect(guide.getByRole('heading',{name:'Your study desk'})).toBeVisible();
   await guide.getByRole('button',{name:'Skip this guide'}).click();await expect(guide).toHaveCount(0);
   // A dismissed guide is still explicitly replayable, without re-enabling automatic tips.
   await page.getByRole('button',{name:'Show me how',exact:true}).click();
   await expect(guide.getByRole('heading',{name:'Your study desk'})).toBeVisible();
   await guide.getByRole('button',{name:'Pause guide'}).click();await expect(guide).toHaveCount(0);
  });
 }
 test('route-specific guide, modal safety and viewport positioning',async({page})=>{
   await page.setViewportSize({width:390,height:700});
   await page.addInitScript(()=>{localStorage.setItem('spyll.release.v2.seen','1');localStorage.setItem('spyll.guide.v2',JSON.stringify({enabled:true,seen:[],positions:{}}))});
   await page.goto('/subjects');const guide=page.getByRole('region',{name:'Lens interactive guide'});
   await expect(guide.getByRole('heading',{name:'Find your subject'})).toBeVisible();
   await expect(page.locator('.v2-guide-spot')).toBeVisible();
   const box=await guide.boundingBox();expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(391);
   await guide.getByRole('button',{name:'Next',exact:true}).click();await expect(guide.getByRole('heading',{name:'Open a subject'})).toBeVisible();
   await guide.getByRole('button',{name:'Next feature'}).click();await expect(page).toHaveURL(/\/subject\/[^/]+$/);await expect(guide.getByRole('heading',{name:'Four ways to study'})).toBeVisible();
   await page.goto('/studio');await expect(guide).toHaveCount(0);
 });
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900],[844,390]] as const){
  test('visual layout and screenshot '+width+'x'+height,async({page},testInfo)=>{
   await page.setViewportSize({width,height});await page.goto('/');
   const dialog=page.getByRole('dialog',{name:/Welcome to.*spyll.*V2/});
   await expect(dialog).toBeVisible();
   const box=await dialog.boundingBox();expect(box).not.toBeNull();
   expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width+1);expect(box!.y+box!.height).toBeLessThanOrEqual(height+1);
   for(const name of ['Skip intro','Show me around','Start studying']){
    const button=dialog.getByRole('button',{name,exact:true});await expect(button).toBeInViewport({ratio:1});
   }
   const scroll=dialog.locator('.v2-welcome-scroll');await expect(scroll).toBeVisible();
   expect(await scroll.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
   await testInfo.attach('welcome-'+width+'x'+height,{body:await page.screenshot({animations:'disabled',path:testInfo.outputPath('welcome.png')}),contentType:'image/png'});
   await dialog.getByRole('button',{name:'Show me around'}).click();
   const guide=page.getByRole('region',{name:'Lens interactive guide'});await expect(guide).toBeVisible();
   await expect(page.locator('.v2-guide-spot')).toBeVisible();
   const panel=await guide.boundingBox();expect(panel).not.toBeNull();expect(panel!.x).toBeGreaterThanOrEqual(0);expect(panel!.y).toBeGreaterThanOrEqual(0);expect(panel!.x+panel!.width).toBeLessThanOrEqual(width+1);expect(panel!.y+panel!.height).toBeLessThanOrEqual(height+1);
   // Bounding the panel is insufficient: its scrollport may clip the guide controls.
   for(const name of ['Pause guide','Focus control','Next','Skip this guide','Turn off guides']){
    await expect(guide.getByRole('button',{name,exact:true})).toBeInViewport({ratio:1});
   }
   if(width===844&&height===390){
    await expect.poll(async()=>{
     const spot=await page.locator('.v2-guide-spot').boundingBox(),card=await guide.boundingBox();
     if(!spot||!card)return false;
     return spot.x+spot.width<=card.x||card.x+card.width<=spot.x||spot.y+spot.height<=card.y||card.y+card.height<=spot.y;
    }).toBe(true);
   }
   const connector=page.locator('.v2-guide-connector');
   if(await connector.count()){await expect(connector).toHaveAttribute('aria-hidden','true');expect(await connector.evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');}
   await testInfo.attach('guide-'+width+'x'+height,{body:await page.screenshot({animations:'disabled',path:testInfo.outputPath('guide.png')}),contentType:'image/png'});
  });
 }
 test('reduced motion and keyboard dismissal',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  const dialog=page.getByRole('dialog',{name:/Welcome to.*spyll.*V2/});
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await dialog.getByRole('button',{name:'Show me around'}).click();await expect(dialog).toHaveCount(0);
  const guide=page.getByRole('region',{name:'Lens interactive guide'});await expect(guide).toBeVisible();
  expect(await guide.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  expect(await page.locator('.v2-guide-spot').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await page.keyboard.press('Escape');await expect(guide).toHaveCount(0);
 });
});
