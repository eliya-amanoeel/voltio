// What every page keeps to.
import { expect, test } from '@playwright/test';
import { axeViolations, builtPages } from './helpers';

for (const url of builtPages()) {
  test(`${url}: axe finds no WCAG 2.2 AA violations`, async ({ page }) => {
    await page.goto(url);
    expect(await axeViolations(page)).toEqual([]);
  });
}

test('the phone menu and the "Läs mer" popup have no WCAG 2.2 AA violations when open', async ({ page, isMobile, viewport }) => {
  await page.goto('/tjanster');
  if (isMobile || viewport!.width < 768) {
    await page.locator('.nav-toggle summary').click();
    expect(await axeViolations(page)).toEqual([]);
    await page.locator('.nav-toggle summary').click();
  }
  await page.locator('.service-read-more').first().click();
  await expect(page.getByRole('dialog', { name: 'Akut El Jour' })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});
