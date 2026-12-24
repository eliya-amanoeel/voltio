// The contact form: what it says before anything is sent, what it sends and what happens after, with a stand-in that
// answers for the form service, which has tests of its own in form/tests/. What the two share is checked here.
import { expect, test, type Page, type Request } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { limits, patterns } from '../src/lib/form-rules';
import { axeViolations, root } from './helpers';

const ENDPOINT = '**/send.ashx';
const visitor = {
  firstName: 'Anna',
  lastName: 'Öberg',
  email: 'anna@example.com',
  phone: '070-123 45 67',
  message: 'Hej!\n\nVi behöver en laddbox.',
};
const empty = {
  firstName: 'Ange förnamn',
  lastName: 'Ange efternamn',
  email: 'Ange e-postadress',
  message: 'Skriv ett meddelande',
};

const field = (page: Page, name: string) => page.locator(`.contact-form [name=${name}]`);
const problem = (page: Page, name: string) => page.locator(`#${name}-problem`);
const button = (page: Page) => page.locator('.contact-form button');
const failed = (page: Page) => page.locator('.form-failed');

async function fillIn(page: Page) {
  for (const [name, value] of Object.entries(visitor)) await field(page, name).fill(value);
}

/** Answers for the form service, and counts what is sent. */
async function answer(page: Page, answers: { status?: number; body: string } | null) {
  const requests: Request[] = [];
  await page.route(ENDPOINT, (route) => {
    requests.push(route.request());
    return answers ? route.fulfill({ contentType: 'application/json', ...answers }) : route.abort();
  });
  return requests;
}
const yes = { body: '{"ok":true}' };

/** What the form posted. Browsers write line breaks in a form as \r\n when they send it themselves. */
function posted(request: Request): Record<string, string> {
  const fields = Object.fromEntries(new URLSearchParams(request.postData() ?? ''));
  return { ...fields, message: fields.message?.replaceAll('\r\n', '\n') };
}

test('is sent, and leads to the thank-you page', async ({ page }) => {
  const requests = await answer(page, yes);
  await page.goto('/kontakt');
  await fillIn(page);
  await button(page).click();
  await expect(page).toHaveURL('/tack');
  await expect(page.locator('h1')).toHaveText('Tack!');
  expect(requests).toHaveLength(1);
  expect(await requests[0].headerValue('accept')).toBe('application/json');
  expect(posted(requests[0])).toEqual({ ...visitor, website: '' });

  await page.goBack();
  await expect(field(page, 'message')).toHaveValue('');
  await expect(button(page)).toHaveText('Skicka');
  await expect(button(page)).toBeEnabled();
});

for (const [failure, answers] of [
  ['the service says no', { status: 400, body: '{"ok":false}' }],
  ['the service is down', { status: 502, body: 'Bad gateway' }],
  ['there is no connection', null],
] as const) {
  test(`says so when ${failure}, and keeps the text`, async ({ page }) => {
    await answer(page, answers);
    await page.goto('/kontakt');
    await expect(failed(page)).toBeHidden();
    await fillIn(page);
    await button(page).click();
    await expect(failed(page)).toBeVisible();
    await expect(failed(page)).toBeFocused();
    await expect(failed(page).locator('a')).toHaveAttribute('href', 'mailto:info@voltioel.se');
    for (const [name, value] of Object.entries(visitor)) await expect(field(page, name)).toHaveValue(value);
    expect(await axeViolations(page)).toEqual([]);

    await page.unroute(ENDPOINT);
    await answer(page, yes);
    await button(page).click();
    await expect(page).toHaveURL('/tack');
  });
}

test('says under each field what is missing, goes to the first, and is not sent', async ({ page }) => {
  const requests = await answer(page, yes);
  await page.goto('/kontakt');
  await button(page).click();
  for (const [name, text] of Object.entries(empty)) {
    await expect(problem(page, name)).toHaveText(text);
    await expect(field(page, name)).toHaveAttribute('aria-invalid', 'true');
    await expect(field(page, name)).toHaveAccessibleDescription(text);
  }
  await expect(problem(page, 'phone')).toBeHidden(); // optional
  await expect(field(page, 'phone')).not.toHaveAttribute('aria-invalid');
  await expect(field(page, 'firstName')).toBeFocused();
  expect(await axeViolations(page)).toEqual([]);
  expect(requests).toHaveLength(0);
});

test('says what is not right', async ({ page }) => {
  const requests = await answer(page, yes);
  await page.goto('/kontakt');
  for (const [name, value, text] of [
    ['firstName', '   ', empty.firstName],
    ['email', 'anna', 'Ogiltig e-postadress'],
    ['email', 'anna@gmail', 'Ogiltig e-postadress'],
    ['phone', '07020', 'Ogiltigt telefonnummer (7–15 siffror)'],
    ['phone', 'ring mig', 'Ogiltigt telefonnummer (7–15 siffror)'],
    ['message', ' \n ', empty.message],
    ['message', 'a'.repeat(limits.message + 1), /^Meddelandet får vara högst 10\s000 tecken$/],
  ] as const) {
    await fillIn(page);
    await field(page, name).fill(value);
    await button(page).click();
    await expect(problem(page, name)).toHaveText(text);
    await expect(field(page, name)).toBeFocused();
    await expect(field(page, name)).toHaveValue(value);
  }
  expect(requests).toHaveLength(0);
});

test('takes each message away as soon as its field is right, and adds none before it is sent', async ({ page }) => {
  await page.goto('/kontakt');
  await field(page, 'email').fill('anna@');
  await field(page, 'phone').focus();
  await expect(problem(page, 'email')).toBeHidden();
  await button(page).click();
  await expect(problem(page, 'email')).toHaveText('Ogiltig e-postadress');
  await field(page, 'email').fill('anna@example.com');
  await expect(problem(page, 'email')).toBeHidden();
  await expect(field(page, 'email')).not.toHaveAttribute('aria-invalid');
});

test('sends what the form service takes', async ({ page }) => {
  await answer(page, yes);
  for (const [name, value] of [
    ['phone', '+46 (0)73 913 36 13'],
    ['phone', '08.123.45.67'],
    ['phone', ''],
    ['email', 'åsa@example.com'],
    ['message', 'a'.repeat(limits.message)],
  ]) {
    await page.goto('/kontakt');
    await fillIn(page);
    await field(page, name).fill(value);
    await button(page).click();
    await expect(page).toHaveURL('/tack');
  }
});

test('shows that it is sending, is sent once, and stops waiting after 20 seconds', async ({ page }) => {
  await page.clock.install();
  let sent = 0;
  await page.route(ENDPOINT, () => void (sent += 1)); // the form service never answers
  await page.goto('/kontakt');
  await fillIn(page);
  await button(page).click();
  await expect(button(page)).toHaveText('Skickar...');
  await expect(button(page)).toBeDisabled();
  await page.locator('.contact-form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await page.clock.fastForward(19_000);
  await expect(failed(page)).toBeHidden();
  await page.clock.fastForward(1_000);
  await expect(failed(page)).toBeFocused();
  await expect(button(page)).toHaveText('Skicka');
  expect(sent).toBe(1);
});

test('the spam trap is hidden from people', async ({ page }) => {
  await page.goto('/kontakt');
  await expect(field(page, 'website')).toBeHidden();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('is a plain form post', async ({ page }) => {
    await page.route(ENDPOINT, (route) => route.fulfill({ contentType: 'text/html', body: 'Received' }));
    await page.goto('/kontakt');
    await fillIn(page);
    const [request] = await Promise.all([page.waitForRequest(ENDPOINT), button(page).click()]);
    expect(request.method()).toBe('POST');
    expect(request.isNavigationRequest()).toBe(true);
    expect(posted(request)).toEqual({ ...visitor, website: '' });
  });

  test('leaves the checks to the browser', async ({ page }) => {
    const requests = await answer(page, yes);
    await page.goto('/kontakt');
    await fillIn(page);
    await field(page, 'phone').fill('07020');
    await button(page).click();
    expect(await field(page, 'phone').evaluate((input: HTMLInputElement) => input.validity.patternMismatch)).toBe(true);
    expect(requests).toHaveLength(0);
  });
});

test.describe('the form service', () => {
  const settings = JSON.parse(readFileSync(path.join(root, 'form/service/appsettings.json'), 'utf8'));

  test('leads a plain post to the thank-you page, or to the failure message', async ({ page }) => {
    await page.goto(settings.Pages.Sent);
    await expect(page.locator('h1')).toHaveText('Tack!');
    await page.goto(settings.Pages.NotSent);
    await expect(failed(page)).toBeInViewport();
  });

  test('takes what the page checks: the same lengths and the same rules', () => {
    expect(settings.Rules).toEqual({
      Field: limits.field,
      Message: limits.message,
      Email: patterns.email,
      Phone: patterns.phone,
    });
  });

  test('mails the address the site shows', async ({ page }) => {
    await page.goto('/kontakt');
    await expect(page.locator('.contact-card a[href^="mailto:"]')).toHaveText(settings.Smtp.User);
  });

  test('listens where the Caddyfile sends the form', () => {
    const caddyfile = readFileSync(path.join(root, 'deploy/Caddyfile'), 'utf8');
    expect(caddyfile.match(/reverse_proxy (\S+)/)?.[1]).toBe(new URL(settings.Urls).host);
  });
});
