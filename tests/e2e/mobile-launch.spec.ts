import {test,expect} from '@playwright/test';
for(const width of [320,390,430]){
 test('three-chapter mobile landing at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/');
  await expect(page.getByRole('heading',{name:'Study smart. Spyll it.'})).toBeVisible();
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
