import {test,expect} from '@playwright/test';
test('Ask spyll. is neutral until opened and resets when closed',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/dashboard');
 const button=page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Open spyll. study help and feedback panel'});
 await expect(button).toHaveAttribute('aria-expanded','false');
 await expect(button).not.toHaveClass(/\bactive\b/);
 await button.click();await expect(button).toHaveAttribute('aria-expanded','true');
 await expect(button).toHaveClass(/\bactive\b/);
 await page.getByRole('button',{name:'Close spyll. panel'}).click();
 await expect(button).toHaveAttribute('aria-expanded','false');
 await expect(button).not.toHaveClass(/\bactive\b/);
});
