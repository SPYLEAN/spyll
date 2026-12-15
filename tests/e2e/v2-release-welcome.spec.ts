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
   await guide.getByRole('button',{name:'Pause guide'}).click();await expect(guide).toHaveCount(0);
   await page.reload();await expect(guide).toHaveCount(0);
   await page.getByRole('button',{name:'Show me how',exact:true}).click();
   await expect(guide).toBeVisible();await expect(guide.getByRole('heading',{name:'Your study desk'})).toBeVisible();
   await guide.getByRole('button',{name:'Skip this guide'}).click();await expect(guide).toHaveCount(0);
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
 test('reduced motion and keyboard dismissal',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  const dialog=page.getByRole('dialog',{name:/Welcome to.*spyll.*V2/});
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 });
});
