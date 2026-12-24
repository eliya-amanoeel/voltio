// The phone's menu and the "Läs mer" popup on Tjänster: by keyboard, for screen readers and without JavaScript.
import { expect, test, type Page } from '@playwright/test';
import { axeViolations } from './helpers';

const isPhone = (page: Page) => page.viewportSize()!.width < 768;
const toggle = (page: Page) => page.locator('.nav-toggle summary');
const menu = (page: Page) => page.locator('.mobile-menu');
const readMore = (page: Page) => page.locator('.service-read-more');
const popup = (page: Page) => page.getByRole('dialog');

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'with JavaScript' : 'without JavaScript', () => {
    test.use({ javaScriptEnabled });

    test('the menu opens, closes and leads to a page, which it marks', async ({ page }) => {
      await page.goto('/');
      if (!isPhone(page)) {
        await expect(toggle(page)).toBeHidden();
        await page.locator('.nav-links').getByText('Om oss').click();
        await expect(page).toHaveURL('/om-oss');
        await expect(page.locator('.nav-links [aria-current=page]')).toHaveText('Om oss');
        return;
      }
      await expect(menu(page)).toBeHidden();
      await toggle(page).focus();
      await page.keyboard.press('Enter');
      await expect(menu(page)).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(menu(page)).toBeHidden();
      await toggle(page).click();
      await menu(page).getByText('Om oss').click();
      await expect(page).toHaveURL('/om-oss');
      await toggle(page).click();
      await expect(menu(page).locator('[aria-current=page]')).toHaveText('Om oss');
    });
  });
}

test('the open menu has no WCAG 2.2 AA violations', async ({ page }) => {
  test.skip(!isPhone(page), 'the menu is always open on a wide screen');
  await page.goto('/');
  await toggle(page).click();
  expect(await axeViolations(page)).toEqual([]);
});

test('the popup shows the card, and closes with Escape, the cross and a press beside it', async ({ page }) => {
  await page.goto('/tjanster');
  const cards = page.locator('.service-card');
  for (const [i, close] of [
    () => page.keyboard.press('Escape'),
    () => page.getByRole('button', { name: 'Stäng' }).click(),
    () => page.mouse.click(5, 5),
  ].entries()) {
    const card = cards.nth(i);
    const title = (await card.locator('h2').textContent())!;
    await card.locator('.service-read-more').focus();
    await page.keyboard.press('Enter');
    await expect(popup(page)).toHaveAccessibleName(title);
    await expect(popup(page).locator('.modal-desc')).toHaveText((await card.locator('.service-card-desc').textContent())!);
    await expect(popup(page).locator('.modal-details')).not.toBeEmpty();
    await close();
    await expect(popup(page)).toBeHidden();
    // The visitor is back where they were.
    await expect(card.locator('.service-read-more')).toBeFocused();
  }
});

test('the open popup keeps the keyboard inside, and has no WCAG 2.2 AA violations', async ({ page }) => {
  await page.goto('/tjanster');
  await readMore(page).first().click();
  await expect(popup(page)).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  for (let press = 0; press < 5; press++) {
    await page.keyboard.press('Tab');
    // The browser's own buttons may come in between (nothing on the page has focus then), but nothing behind the popup.
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement!.closest('.modal')))
      .toBe(true);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('"Läs mer" opens the text in the card', async ({ page }) => {
    await page.goto('/tjanster');
    const text = page.locator('.service-card .modal-details').first();
    await expect(text).toBeHidden();
    await readMore(page).first().click();
    await expect(text).toBeVisible();
  });
});
