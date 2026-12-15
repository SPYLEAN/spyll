import {test,expect} from '@playwright/test';
for(const width of [390,1280]){
 test('radio moves and avoids the study help button at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/dashboard');
  await page.getByRole('button',{name:'Open Study With Me',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Study with me.'});
  await dialog.getByRole('button',{name:'Play music',exact:true}).click();
  await expect(dialog.getByRole('button',{name:'Pause music',exact:true})).toBeVisible();
  await dialog.getByRole('button',{name:'Close Study With Me',exact:true}).click();
  const radio=page.getByRole('region',{name:'Floating music player'});
  await expect(radio).toBeVisible();
  const handle=radio.getByRole('button',{name:'Move floating music player with arrow keys'});
  const before=await radio.boundingBox();
  await handle.focus();await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowUp');
  await expect.poll(async()=> (await radio.boundingBox())?.y).toBeLessThan(before!.y);
  await expect.poll(()=>radio.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})).toBe(true);
  const launcher=page.locator('.spill-desktop-launcher');
  if(await launcher.isVisible()){const a=(await radio.boundingBox())!,b=(await launcher.boundingBox())!;expect(a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y).toBe(false);}
  const start=(await handle.boundingBox())!;
  const initial=(await radio.boundingBox())!;
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
  await page.mouse.down();await page.mouse.move(start.x+start.width/2,start.y+start.height/2-50,{steps:8});await page.mouse.up();
  await expect.poll(async()=> (await radio.boundingBox())?.y).toBeLessThan(initial.y);
 });
}
test('topic watch is optional and never loads external video before consent',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const requests:string[]=[];
 await page.route('https://www.youtube-nocookie.com/**',async r=>{requests.push(r.request().url());await r.fulfill({body:'video placeholder',contentType:'text/html'});});
 await page.goto('/subject/rm-22hss203/module/1?topic=rm-22hss203-m1-t1-research-objectives-eddh&depth=full');
 const section=page.getByRole('region',{name:'Topic video learning'});
 await expect(section).toBeVisible({timeout:30000});
 await expect(section.getByText('Research aims, objectives and questions',{exact:true})).toBeVisible();
 await expect(section.locator('iframe')).toHaveCount(0);
 expect(requests).toHaveLength(0);
 await expect(section.getByRole('link',{name:'Open on YouTube'})).toHaveAttribute('href','https://www.youtube.com/watch?v=9d3JO-mCzfw&t=394s');
 await expect(section.getByRole('link',{name:'Find other topic videos'})).toHaveAttribute('href',/youtube\.com\/results\?search_query=/);
 await section.getByRole('button',{name:'Load video: Research Aims, Objectives & Research Questions'}).click();
 await expect(section.locator('iframe')).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/9d3JO-mCzfw?rel=0&start=394');
 await section.locator('iframe').scrollIntoViewIfNeeded();
 await expect.poll(()=>requests.length).toBeGreaterThan(0);
 await section.getByRole('button',{name:'Close video'}).click();
 await expect(section.locator('iframe')).toHaveCount(0);
});

test('replaced and owner-restricted resources offer direct publisher links without embedding',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const requests:string[]=[];
 await page.route(/https:\/\/(?:www\.youtube(?:-nocookie)?\.com|stattrek\.com)\//,async r=>{requests.push(r.request().url());await r.fulfill({body:'publisher placeholder',contentType:'text/html'});});
 for(const item of [
  {path:'/subject/rm-22hss203/module/3?topic=rm-22hss203-m3-t1-measurement-scales-noir&depth=full',focus:'Nominal, ordinal, interval and ratio; written lesson also available from the publisher.',url:'https://stattrek.com/video/measurement-scales.html'},
  {path:'/subject/rm-22hss203/module/5?topic=rm-22hss203-m5-t5-partial-multiple-correlation&depth=full',focus:'Partial correlation; multiple correlation remains in the notes. Opens on YouTube because embedding is restricted.',url:'https://www.youtube.com/watch?v=UyyWsctkXaw'}
 ]){
  await page.goto(item.path);
  const section=page.getByRole('region',{name:'Topic video learning'});
  await expect(section).toBeVisible({timeout:30000});
  await expect(section.getByText(item.focus,{exact:true})).toBeVisible();
  await expect(section.locator('iframe')).toHaveCount(0);
  await expect(section.getByRole('link',{name:'Open publisher resource'})).toHaveAttribute('href',item.url);
  await expect(section.getByRole('link',{name:'Open publisher resource'})).toHaveAttribute('target','_blank');
  await expect(section.getByRole('link',{name:'Open publisher resource'})).toHaveAttribute('rel','noopener noreferrer');
  await expect(section.getByRole('link',{name:'Find other topic videos'})).toHaveAttribute('href',/youtube\.com\/results\?search_query=/);
  expect(requests).toHaveLength(0);
 }
});
