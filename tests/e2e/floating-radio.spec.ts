import {test,expect} from '@playwright/test';
for(const width of [320,390,1280]){
 test('floating radio remains usable across study pages at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/dashboard');
  await page.getByRole('button',{name:'Open Study With Me',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Study with me.'});
  await dialog.getByRole('button',{name:'Play music',exact:true}).click();
  await expect(dialog.getByRole('button',{name:'Pause music',exact:true})).toBeVisible();
  await dialog.getByRole('button',{name:'Close Study With Me',exact:true}).click();
  const radio=page.getByRole('region',{name:'Floating music player'});
  await expect(radio).toBeVisible();
  await radio.getByRole('button',{name:'Next song'}).click();
  await expect(radio.locator('.swm-float-title')).toHaveText('2 AM Debug Loop');
  await radio.getByRole('button',{name:'Expand floating music player'}).click();
  await radio.getByRole('slider',{name:'Volume',exact:true}).fill('35');
  await expect(radio.locator('#swm-float-master-value')).toHaveText('35%');
  await radio.getByRole('button',{name:'Collapse floating music player'}).click();
  await radio.getByRole('button',{name:'Hide floating music player'}).click();
  await expect(radio).not.toBeVisible();
  await page.getByRole('button',{name:'Show floating music player'}).click();
  await expect(radio.getByRole('button',{name:'Pause music',exact:true})).toBeVisible();
  expect(await radio.evaluate(el=>el.getBoundingClientRect().right<=window.innerWidth+1)).toBe(true);
  await radio.getByRole('button',{name:'Pause music',exact:true}).click();
  await expect(radio.getByRole('button',{name:'Play music',exact:true})).toBeVisible();
 });
}
