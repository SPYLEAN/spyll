import {test,expect} from '@playwright/test';
for(const width of [320,390,1280]){
 test('education-first subject and module navigation '+width,async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/subjects');
  await page.getByLabel('Find your subject').fill('22HSS203');
  await expect(page.getByRole('link',{name:'Open Subject',exact:true})).toHaveCount(1);
  await page.getByRole('link',{name:'Open Subject',exact:true}).click();
  const actions=page.getByRole('navigation',{name:'Choose how to study'});
  await expect(actions.getByRole('link')).toHaveCount(4,{timeout:30000});
  await expect(page.locator('.education-module-card')).toHaveCount(5);
  await page.getByText('More study tools',{exact:true}).click();
  await expect(page.getByRole('link',{name:'One-page notes',exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Open Module 1',exact:true}).click();
  await expect(page.getByRole('navigation',{name:'Study location'})).toBeVisible();
  await page.getByLabel('Module',{exact:true}).selectOption('2');
  await expect(page).toHaveURL(/\/module\/2/);
  await page.getByRole('group',{name:'Choose learning mode'}).getByRole('button',{name:'Revise',exact:true}).click();
  await expect(page).toHaveURL(/depth=quick/);
  await page.getByText('All study styles & tools',{exact:true}).click();
  await page.getByLabel('Study style',{exact:true}).selectOption('formulas');
  await expect(page).toHaveURL(/depth=formulas/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
 test('question bank filters stay accessible without clutter '+width,async({page})=>{
  await page.setViewportSize({width,height:844});await page.goto('/subject/rm-22hss203/bank');
  const toggle=page.getByRole('button',{name:'More filters',exact:true});
  await expect(toggle).toBeVisible({timeout:30000});
  await expect(page.getByLabel('Filter by provenance origin')).not.toBeVisible();
  await page.getByLabel('Filter by marks').selectOption('5');
  await toggle.click();
  await page.getByLabel('Filter by provenance origin').selectOption('past_paper');
  await expect(page.getByRole('button',{name:/Fewer filters/})).toBeVisible();
  await page.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(page.getByLabel('Filter by marks')).toHaveValue('all');
  await expect(page.getByLabel('Filter by provenance origin')).toHaveValue('all');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}
