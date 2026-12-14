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
