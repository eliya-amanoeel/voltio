// The tiles on Hem lead to their own service on Tjänster.
import { expect, test } from '@playwright/test';

test('each tile leads to its own service, in view below the header', async ({ page }) => {
  await page.goto('/');
  const tiles = page.locator('.service-tile[href^="/"]');
  const titles = await tiles.locator('h3').allTextContents();
  expect(titles).toHaveLength(6);
  for (const [i, title] of titles.entries()) {
    await page.goto('/');
    await tiles.nth(i).click();
    await expect(page).toHaveURL(/\/tjanster#./);
    const card = page.locator('.service-card:target');
    await expect(card.locator('h2')).toHaveText(title);
    await expect(card.locator('h2')).toBeInViewport({ ratio: 1 });
    const header = (await page.locator('.site-header').boundingBox())!;
    await expect.poll(async () => (await card.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
  }
});

test('the service is outlined for 3 seconds, and then the outline fades', async ({ page }) => {
  await page.goto('/tjanster#smart-hem');
  const colors = await page.locator('.service-card:target').evaluate((card) => {
    const [outline] = card.getAnimations();
    outline.pause();
    return [0, 3000, 4000].map((time) => {
      outline.currentTime = time;
      return getComputedStyle(card).outlineColor;
    });
  });
  expect(colors).toEqual(['rgb(17, 90, 174)', 'rgb(17, 90, 174)', 'rgba(0, 0, 0, 0)']);
});
