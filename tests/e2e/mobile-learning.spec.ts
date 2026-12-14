import {test,expect} from '@playwright/test';
test.describe('Pocket-first learning',()=>{
  for(const width of [320,390,430]){
    test(`reader and study navigation at ${width}px`,async({page})=>{
      await page.setViewportSize({width,height:844});
      await page.goto('/subject/rm-22hss203/module/1');
      await expect(page.locator('.reader-article h1')).toBeVisible({timeout:15000});
      await expect(page.locator('#mobile-study-depth')).toBeVisible();
      await expect(page.getByRole('button',{name:'Open spyll. study help and feedback panel'})).toBeVisible();
      await expect(page.locator('.spill-desktop-launcher')).toBeHidden();
      await page.locator('#mobile-study-depth').selectOption('quick');
      await expect(page.getByText('Quick Revision Summary')).toBeVisible();
      await page.getByRole('button',{name:'Next topic →'}).click();
      await expect(page.locator('.mobile-topic-position')).toContainText('Topic 2 of');
      await expect(page).toHaveURL(/topic=/);
      await expect(page.locator('.mobile-topic-position progress')).toHaveAttribute('value','2');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(2);
      const height=await page.locator('#mobile-study-depth').evaluate(e=>e.getBoundingClientRect().height);
      expect(height).toBeGreaterThanOrEqual(44);
      await page.getByRole('button',{name:'Open spyll. study help and feedback panel'}).click();
      await expect(page.getByRole('dialog',{name:'spyll. study help and feedback panel'})).toBeVisible();
      await page.getByRole('button',{name:'Close spyll. panel'}).click();
    });
  }
  test('compact question filters and full-width answer reveal',async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.goto('/subject/rm-22hss203/bank?mod=1');
    await expect(page.locator('.question-card').first()).toBeVisible({timeout:15000});
    await expect(page.getByRole('combobox',{name:'Filter by module'})).toHaveValue('1');
    await expect(page.getByRole('combobox',{name:'Filter by provenance origin'})).toBeHidden();
    await page.getByRole('button',{name:'More filters'}).click();
    await expect(page.getByRole('combobox',{name:'Filter by provenance origin'})).toBeVisible();
    const reveal=page.getByRole('button',{name:'Reveal answer',exact:true}).first();
    await reveal.click();
    await expect(page.locator('.question-card').first().locator('.answer-block')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(2);
  });
});
