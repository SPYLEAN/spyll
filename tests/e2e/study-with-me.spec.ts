import {test,expect} from '@playwright/test';
const key='spyll.studyWithMe.timer.v1';
test('focus timer survives navigation, reload and pause at mobile width',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/dashboard');
 await expect(page.locator('.swm-bar')).toBeHidden();
 await page.getByRole('button',{name:'Open Study With Me',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Study with me.'});
 await expect(dialog).toBeVisible();
 await dialog.getByRole('button',{name:'2 Hours',exact:true}).click();
 await dialog.getByRole('button',{name:'Start study timer',exact:true}).click();
 const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key);
 expect(before.isRunning).toBe(true);expect(before.duration).toBe(7200000);
 await dialog.getByRole('button',{name:'Close Study With Me'}).click();
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'Subjects'}).click();
 await page.reload();
 await expect(page.locator('.swm-mini-clock')).toBeVisible();
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).endTime,key)).toBe(before.endTime);
 await page.locator('.swm-bar').getByRole('button',{name:'Pause study timer'}).click();
 const paused=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key);
 expect(paused.isRunning).toBe(false);expect(paused.remaining).toBeLessThanOrEqual(7200000);
 await page.reload();await expect(page.locator('.swm-bar').getByRole('button',{name:'Resume study timer'})).toBeVisible();
});
test('completion uses stored deadline and links to mistakes',async({page})=>{
 await page.goto('/dashboard');await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({duration:60000,remaining:60000,endTime:Date.now()+4000,isRunning:true,selectedPreset:'custom',sessionId:'test',completedAt:null,finalNotice:false})),key);
 await page.reload();await expect(page.locator('.swm-clock')).toHaveText('00:00:00',{timeout:10000});
 const dialog=page.getByRole('dialog',{name:'Study with me.'});
 if(!await dialog.isVisible())await page.getByRole('button',{name:'Open Study With Me',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Session Complete!',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Retry Mistakes →'}).click();await expect(page).toHaveURL(/\/loop$/);
});
test('compact landing fits a short mobile scroll',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.locator('.pocket-landing h1')).toBeVisible();
 await expect(page.getByRole('heading',{name:'From blank mind to exam-ready.'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'JAIN · Semester 5'})).toBeVisible();
 await expect(page.locator('.desktop-landing-section').first()).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBeLessThan(844*3);
});
