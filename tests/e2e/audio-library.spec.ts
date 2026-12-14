import {test,expect} from '@playwright/test';
test('self-hosted audio files are valid and mixer loads them after a gesture',async({page,request})=>{
 const lib=await (await request.get('/audio/library.json')).json();
 for(const name of ['lofi-1.mp3','lofi-2.mp3','lofi-3.mp3','rain.mp3','wind.mp3']){
  const response=await request.get('/audio/'+name);expect(response.status()).toBe(200);expect(response.headers()['content-type']).toMatch(/audio/);expect((await response.body()).length).toBeGreaterThan(10000);
  expect((await request.get(lib[name].path)).status()).toBe(200);
 }
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:844});
 await page.goto('/dashboard');await page.getByRole('button',{name:'Open Study With Me',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Study with me.'});
 const loads=Object.values(lib).filter((e:any)=>['Chapter By Lamplight','Soft Rain','Soft Wind'].includes(e.title)).map((e:any)=>page.waitForResponse(r=>r.url().endsWith(e.path)&&r.status()===200));
 await dialog.getByRole('button',{name:'Enable ambience',exact:true}).click();
 await Promise.all(loads);
 await expect(dialog.locator('.swm-audio-status')).toContainText('self-hosted audio ready',{timeout:30000});
 expect(errors).toEqual([]);
});
