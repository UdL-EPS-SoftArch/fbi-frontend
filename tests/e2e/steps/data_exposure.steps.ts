import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Request } from 'playwright';

const APP = 'http://localhost:3000';
import { API } from '../support/admin-api.mjs';

// Field names that would reveal the solution. Quotes may be escaped inside the page's embedded data.
const CORRECTNESS = /isCorrect|is_correct|awardedScore|correctOption|correctAnswer|correctCount|\\?"correct\\?"\s*:/;

async function create(path: string, body: object, method = 'POST'): Promise<string> {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Basic ${Buffer.from('admin:password').toString('base64')}`,
      'content-type': 'application/json',
      accept: 'application/hal+json',
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${text}`);
  return text ? (JSON.parse(text).uri as string) : path;
}

Given('a published official test with a correct and a wrong option', async function () {
  const stamp = Date.now();
  const subject = await create('/subjects', { name: `Leak check ${stamp}` });
  const test = await create('/tests', { title: `Leak check test ${stamp}`, testType: 'OFFICIAL', year: 2026, subject });
  const question = await create('/questions', { questionText: 'Which planet is closest to the Sun?', score: 3, test });
  await create('/answerOptions', { optionText: 'Mercury', isCorrect: true, orderIndex: 1, question });
  await create('/answerOptions', { optionText: 'Venus', isCorrect: false, orderIndex: 2, question });
  // The backend may require a minimum of questions to publish a test.
  for (let number = 2; number <= 5; number++) {
    const filler = await create('/questions', { questionText: `Filler question ${number}`, score: 1, test });
    await create('/answerOptions', { optionText: `Yes ${number}`, isCorrect: true, orderIndex: 1, question: filler });
    await create('/answerOptions', { optionText: `No ${number}`, isCorrect: false, orderIndex: 2, question: filler });
  }
  await create(`${test}?confirmed=true`, { status: 'PUBLISHED', isPublic: true }, 'PATCH');
  this.takePath = `${test}/take`;
});

When('I open its take page, recording what the browser receives', async function () {
  const bodies: Promise<{ url: string; body: string }>[] = [];
  // Only finished requests: the production build leaves some link prefetches open, and reading
  // their body would never return.
  this.page.on('requestfinished', (request: Request) => {
    bodies.push(request.response().then(async response => ({
      url: request.url(),
      // Redirects and preflights have no body to read.
      body: response ? await response.text().catch(() => '') : '',
    })));
  });
  await this.page.goto(`${APP}${this.takePath}`);
  // Opening the page never creates an attempt: the questions appear once it is started.
  await this.page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(this.page.getByRole('radio').first()).toBeVisible();
  // Give the requests started by the page itself (such as /identity) time to finish.
  await this.page.waitForTimeout(1500);
  this.received = bodies;
});

Then('I should see the question and both options', async function () {
  await expect(this.page.getByText(/closest to the Sun/)).toBeVisible();
  await expect(this.page.getByRole('radio', { name: 'Mercury' })).toBeVisible();
  await expect(this.page.getByRole('radio', { name: 'Venus' })).toBeVisible();
});

Then('nothing the browser received should contain a correctness field', async function () {
  const received: { url: string; body: string }[] = await Promise.all(this.received);
  // Guards against passing vacuously: the page that carries the options must have been inspected.
  expect(received.some(({ body }) => body.includes('Mercury'))).toBe(true);

  const leaks = received.filter(({ body }) => CORRECTNESS.test(body)).map(({ url }) => url);
  expect(leaks).toEqual([]);
  expect(await this.page.content()).not.toMatch(CORRECTNESS);
});

Then('the credentials cookie should be secure and same-site strict', async function () {
  const cookies = await this.page.context().cookies();
  const credentials = cookies.find((cookie: { name: string }) => cookie.name === 'MYAPP_AUTH');
  expect(credentials?.secure).toBe(true);
  expect(credentials?.sameSite).toBe('Strict');
});

Given('a copy of the credentials is kept in local storage', async function () {
  await this.page.evaluate(() => localStorage.setItem('MYAPP_AUTH', 'Basic ZGVtbzpwYXNzd29yZA=='));
});

Then('no copy of the credentials should be left in local storage', async function () {
  expect(await this.page.evaluate(() => localStorage.getItem('MYAPP_AUTH'))).toBeNull();
});
