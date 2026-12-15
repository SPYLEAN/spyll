import {test,expect} from '@playwright/test';
test('mobile navigation contains focus and restores it after Escape',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/dashboard');
 const trigger=page.getByRole('button',{name:'Open menu and mode switcher'});
 await trigger.click();
 const dialog=page.getByRole('dialog',{name:'Navigation and mode menu'});
 await expect(dialog.getByRole('button',{name:'Close menu'})).toBeFocused();
 for(let i=0;i<24;i++){await page.keyboard.press('Tab');expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);}
 await page.keyboard.press('Escape');
 await expect(dialog).toHaveCount(0);
 await expect(trigger).toBeFocused();
});
test('study help panel restores focus to mobile dock',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/dashboard');
 const trigger=page.getByRole('button',{name:'Open spyll. study help and feedback panel'});
 await trigger.click();
 const dialog=page.getByRole('dialog',{name:'spyll. study help and feedback panel'});
 await expect(dialog.getByRole('button',{name:'Close spyll. panel'})).toBeFocused();
 await page.keyboard.press('Shift+Tab');
 expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);
 await page.keyboard.press('Escape');
 await expect(dialog).toHaveCount(0);
 await expect(trigger).toBeFocused();
});

for(const width of [390,1280]){
 test('Lens dock retains pasted notes after closing at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/dashboard');
  const trigger=page.getByRole('button',{name:'Open spyll. study help and feedback panel'});
  await trigger.click();
  const dialog=page.getByRole('dialog',{name:'spyll. study help and feedback panel'});
  await expect(dialog.getByRole('heading',{name:'Spyll it to Lens.'})).toBeVisible();
  await dialog.getByText('Spill your own notes',{exact:true}).click();
  await dialog.getByLabel('Your material',{exact:true}).fill('CAP theorem concerns consistency, availability and partition tolerance.');
  await dialog.getByLabel('Ask about your material',{exact:true}).fill('What is partition tolerance?');
  await dialog.getByRole('button',{name:'Find in notes'}).click();
  await expect(dialog.getByText('Relevant passages from your notes')).toBeVisible();
  await dialog.getByRole('button',{name:'Close spyll. panel'}).click();
  await expect(dialog).toHaveCount(0);
  await trigger.click();
  await expect(dialog.getByLabel('Your material',{exact:true})).toHaveValue(/CAP theorem/);
  await expect(dialog.getByText('Relevant passages from your notes')).toBeVisible();
  expect(await dialog.locator('.spill-panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 });
}
