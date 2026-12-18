import {test,expect} from '@playwright/test';
// Intercepted synthetic fixtures must not be bypassed by the installed service worker on reload.
test.use({serviceWorkers:'block'});
const fixture={id:'rm-dec-2026',subjectId:'rm-22hss203',title:'Synthetic review fixture',examDate:'15 December 2026',releaseAt:'2026-12-15T12:00:00+05:30',maxMarks:100,groups:Array.from({length:10},(_,i)=>({id:'Fixture '+(i+1),part:'C',options:['a','b'].map(letter=>({id:'fixture-'+i+letter,label:'Fixture '+(i+1)+letter,question:'Synthetic question for UI testing only',marks:10,answer:'Synthetic model answer, not an exam question.',points:[{id:'p',text:'Synthetic marking point',marks:10}]}))}))};
test('review remains closed before the scheduled examination ends',async({page})=>{
 await page.clock.install({time:new Date('2026-12-15T11:59:00+05:30')});
 let requested=false;await page.route('**/content/reviews/rm-dec-2026.json',async route=>{requested=true;await route.fulfill({json:fixture})});
 await page.goto('/review/rm-dec-2026');await expect(page.getByRole('heading',{name:'Review opens after the exam'})).toBeVisible();expect(requested).toBe(false);
});
test('post-exam review supports OR selection, partial marks and persistence',async({page})=>{
 await page.clock.install({time:new Date('2026-12-15T12:01:00+05:30')});
 await page.route('**/content/reviews/rm-dec-2026.json',route=>route.fulfill({json:fixture}));
 await page.goto('/review/rm-dec-2026');
 const score=page.locator('.paper-review-score strong');await expect(score).toHaveText('0 / 100');
 await page.getByRole('radio',{name:'Fixture 1a',exact:true}).check();
 await page.getByText('Fixture 1a. Synthetic question for UI testing only',{exact:true}).click();
 const a=page.getByRole('combobox',{name:'Fixture 1a Synthetic marking point awarded marks'});await a.selectOption('6.5');await expect(score).toHaveText('6.5 / 100');
 await page.getByRole('radio',{name:'Fixture 1b',exact:true}).check();await expect(score).toHaveText('0 / 100');await expect(a).toBeDisabled();
 await page.getByText('Fixture 1b. Synthetic question for UI testing only',{exact:true}).click();
 await page.getByRole('combobox',{name:'Fixture 1b Synthetic marking point awarded marks'}).selectOption('4');await expect(score).toHaveText('4 / 100');
 await page.reload();await expect(score).toHaveText('4 / 100');
});

for(const width of [320,390,1280]){
 test('published RM paper, diagrams and section scoring '+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:844});
  await page.clock.install({time:new Date('2026-12-15T12:01:00+05:30')});
  await page.goto('/review/rm-dec-2026');
  const score=page.locator('.paper-review-score strong');
  await expect(score).toHaveText('0 / 100');
  await expect(page.locator('.paper-review article')).toHaveCount(17);
  await expect(page.locator('.paper-review details')).toHaveCount(29);
  await page.locator('summary').filter({hasText:'1c. List the four types of measurement scales.'}).click();
  await expect(page.getByRole('figure',{name:'NOIR measurement scales'})).toBeVisible();
  await page.getByRole('combobox',{name:'1c Nominal awarded marks',exact:true}).selectOption('0.5');
  await expect(score).toHaveText('0.5 / 100');
  await page.getByRole('radio',{name:'8a',exact:true}).check();
  await page.locator('summary').filter({hasText:'8a. Draw a flowchart'}).click();
  await expect(page.getByRole('figure',{name:'Research process at a glance'}).locator('li')).toHaveCount(9);
  await page.getByRole('combobox',{name:'8a Logical flowchart awarded marks',exact:true}).selectOption('2');
  await expect(score).toHaveText('2.5 / 100');
  await page.getByRole('radio',{name:'8b',exact:true}).check();await expect(score).toHaveText('0.5 / 100');
  await page.getByRole('radio',{name:'8a',exact:true}).check();await expect(score).toHaveText('2.5 / 100');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.getByRole('figure',{name:'Research process at a glance'}).scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('rm-visual.png'),animations:'disabled'});
  await page.reload();await expect(score).toHaveText('2.5 / 100');
 });
}

for(const width of [320,390,1280]){
 test('illustrated numerical answers and optional learning resources '+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:844});
  await page.clock.install({time:new Date('2026-12-15T12:01:00+05:30')});
  await page.goto('/review/rm-dec-2026');
  await expect(page.locator('.paper-review-score strong')).toHaveText('0 / 100');
  const expected=[['1e','8'],['6a','47.14%'],['7a','1.80'],['7b','3.2 hours'],['13b','11.67 min'],['13a','3']] as const;
  for(const [label,result] of expected){
   const summary=page.locator('.paper-review summary').filter({hasText:new RegExp('^'+label+'\\.')});
   await summary.click();
   const solution=page.getByRole('region',{name:'Illustrated solution '+label,exact:true});
   await expect(solution).toBeVisible();
   await expect(solution.locator('.rm-result strong').filter({hasText:new RegExp('^'+result.replace('.','\\.')+'$')}).first()).toBeVisible();
   await expect(solution.getByRole('link').first()).toHaveAttribute('href',/^https:\/\//);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   if(label==='7b'){
    await expect(solution.getByRole('img',{name:/screen time and sleep scatterplot/i})).toBeVisible();
    await expect(solution.getByRole('table')).toBeVisible();
    await solution.getByRole('img').scrollIntoViewIfNeeded();
    await page.screenshot({path:testInfo.outputPath('rm-regression.png'),animations:'disabled'});
   }
   if(label==='13b'){
    await expect(solution.getByRole('img',{name:'Grouped test time frequency histogram'})).toBeVisible();
    await expect(solution.getByRole('table')).toBeVisible();
    await expect(solution.locator('.rm-result strong')).toHaveText(['27.8 min','28.57 min','31.25 min','11.67 min']);
   }
   await summary.click();
  }
 });
}

test('NoSQL review does not request answers before the scheduled exam ends',async({page})=>{
 await page.clock.install({time:new Date('2026-12-18T11:59:00+05:30')});
 let requested=false;await page.route('**/content/reviews/nosql-dec-2026.json',route=>{requested=true;return route.fulfill({status:404})});
 await page.goto('/review/nosql-dec-2026');await expect(page.getByRole('heading',{name:'Review opens after the exam'})).toBeVisible();expect(requested).toBe(false);
});

test('NoSQL review has independent self-marking and no RM-specific diagrams',async({page})=>{
 await page.clock.install({time:new Date('2026-12-18T12:01:00+05:30')});
 const data={...fixture,id:'nosql-dec-2026',subjectId:'dmnd-23csede21',title:'Synthetic NoSQL fixture',examDate:'18 December 2026',releaseAt:'2026-12-18T12:00:00+05:30',groups:fixture.groups.map((g,i)=>({...g,options:g.options.map((q,j)=>({...q,label:i===0?(j===0?'1e':'7b'):q.label,id:'nosql-'+q.id,visual:{title:'Example diagram',description:'A sample',kind:'compare',items:['Node A','Node B']}}))}))};
 await page.route('**/content/reviews/nosql-dec-2026.json',route=>route.fulfill({json:data}));
 await page.goto('/review/nosql-dec-2026');
 await expect(page.locator('.paper-review-score strong')).toHaveText('0 / 100');
 await page.getByRole('radio',{name:'1e',exact:true}).check();
 await page.locator('summary').filter({hasText:'1e. Synthetic question'}).click();
 await expect(page.getByRole('figure',{name:'Example diagram'}).first()).toBeVisible();
 await expect(page.getByRole('region',{name:'Illustrated solution 1e'})).toHaveCount(0);
 await page.getByRole('combobox',{name:'1e Synthetic marking point awarded marks'}).selectOption('2');
 await page.reload();await expect(page.locator('.paper-review-score strong')).toHaveText('2 / 100');
 await page.goto('/review/rm-dec-2026');await expect(page.locator('.paper-review-score strong')).toHaveText('0 / 100');
});
