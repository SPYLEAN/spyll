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
   await expect(page.getByRole('region',{name:'Getting started with spyll'})).toBeVisible();
  });
 }
 test('reduced motion and keyboard dismissal',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  const dialog=page.getByRole('dialog',{name:/Welcome to.*spyll.*V2/});
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 });
});
