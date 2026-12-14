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
