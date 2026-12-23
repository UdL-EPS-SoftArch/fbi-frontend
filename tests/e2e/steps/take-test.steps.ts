import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page, Request, Route } from 'playwright';

const APP = 'http://localhost:3000';
import { API } from '../support/admin-api.mjs';
const FIRST_QUESTION = 'Which planet is closest to the Sun?';
// Field names that would reveal the solution. Quotes may be escaped inside the page's embedded data.
const CORRECTNESS = /isCorrect|is_correct|awardedScore|correctOption|correctAnswer|correctCount|\\?"correct\\?"\s*:/;

async function api(request: APIRequestContext, username: string, path: string, method = 'GET', data?: object) {
  const response = await request.fetch(new URL(path, API).toString(), {
    method,
    headers: {
      authorization: `Basic ${Buffer.from(`${username}:password`).toString('base64')}`,
      accept: 'application/hal+json',
    },
    data,
  });
  expect(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`).toBeTruthy();
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

/** Five questions of 1 point; the first one is "closest to the Sun" with Mercury (correct) and Venus. */
async function createTest(request: APIRequestContext, author: string, testType: 'OFFICIAL' | 'CUSTOM', isPublic = true) {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const subject = await api(request, 'admin', '/subjects', 'POST', { name: `Take subject ${stamp}` });
  const test = await api(request, author, '/tests', 'POST', {
    title: `Take test ${stamp}`, testType, year: 2026, subject: subject.uri,
  });
  for (let number = 1; number <= 5; number++) {
    const question = await api(request, author, '/questions', 'POST', {
      questionText: number === 1 ? FIRST_QUESTION : `Take question ${number}`, score: 1, test: test.uri,
    });
    const [right, wrong] = number === 1 ? ['Mercury', 'Venus'] : [`Yes ${number}`, `No ${number}`];
    await api(request, author, '/answerOptions', 'POST', { optionText: right, isCorrect: true, orderIndex: 1, question: question.uri });
    await api(request, author, '/answerOptions', 'POST', { optionText: wrong, isCorrect: false, orderIndex: 2, question: question.uri });
  }
  await api(request, author, `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic });
  return test.uri as string;
}

/** Keeps every response body the browser receives from now on. */
function record(page: Page) {
  const bodies: Promise<{ url: string; body: string }>[] = [];
  // Only finished requests: the production build leaves some link prefetches open.
  page.on('requestfinished', (request: Request) => {
    // The page can close while Playwright is resolving a finished request's response.
    bodies.push(request.response().catch(() => null).then(async response => ({
      url: request.url(),
      body: response ? await response.text().catch(() => '') : '',
    })));
  });
  return bodies;
}

async function myAttempts(request: APIRequestContext, testUri: string) {
  const result = await api(request, 'demo', `/testAttempts/search/findByTest?test=${encodeURIComponent(testUri)}`);
  return (result._embedded?.testAttempts ?? []) as { uri: string; status: string }[];
}

/** Path of a HAL link, without its `{?projection}` template. */
const linkPath = (href: string) => new URL(href.replace(/\{[^}]*}$/, '')).pathname;

const questionList = (page: Page) => page.getByRole('navigation', { name: 'Questions' });

Given('a published official test with 5 questions', async function () {
  this.takeTest = await createTest(this.page.request, 'admin', 'OFFICIAL');
});

Given(/^a published custom test with 5 questions by "([^"]*)"$/, async function (author: string) {
  this.takeTest = await createTest(this.page.request, author, 'CUSTOM');
});

Given(/^a privately published custom test with 5 questions by "([^"]*)"$/, async function (author: string) {
  this.takeTest = await createTest(this.page.request, author, 'CUSTOM', false);
});

Given('the student has started the test', async function () {
  this.received = record(this.page);
  await this.page.goto(`${APP}${this.takeTest}/take`);
  await this.page.getByRole('button', { name: /^(Start|Retake)$/ }).click();
  // Retaking an official test asks first (FE-EST-49).
  const confirm = this.page.getByRole('dialog').getByRole('button', { name: 'Start retake', exact: true });
  const radio = this.page.getByRole('radio').first();
  await expect(confirm.or(radio)).toBeVisible();
  if (await confirm.isVisible()) await confirm.click();
  await expect(radio).toBeVisible();
  // Kept now: once the test is withdrawn the student can no longer find attempts by test.
  [this.attempt] = (await myAttempts(this.page.request, this.takeTest)).filter(item => item.status === 'IN_PROGRESS');
});

When('the attempt is finished on the server', async function () {
  await api(this.page.request, 'demo', this.attempt.uri, 'PATCH', { status: 'ABANDONED' });
});

Given('an administrator withdraws the test', async function () {
  await api(this.page.request, 'admin', `${this.takeTest}?confirmed=true`, 'PATCH', { status: 'WITHDRAWN' });
});

Then(/^I should see question (\d+) of (\d+) with its options$/, async function (questionNumber: number, totalCount: number) {
  const [number, total] = [String(questionNumber), String(totalCount)];
  await expect(this.page.getByRole('heading', { name: `Question ${number} of ${total}` })).toBeVisible();
  const [right, wrong] = number === '1' ? ['Mercury', 'Venus'] : [`Yes ${number}`, `No ${number}`];
  if (number === '1') await expect(this.page.getByText(FIRST_QUESTION, { exact: true })).toBeVisible();
  await expect(this.page.getByRole('radio', { name: right, exact: true })).toBeVisible();
  await expect(this.page.getByRole('radio', { name: wrong, exact: true })).toBeVisible();
});

Then(/^I should see the progress "([^"]*)"$/, async function (text: string) {
  await expect(this.page.getByRole('progressbar')).toHaveAccessibleName(text);
  await expect(this.page.getByText(text, { exact: true })).toBeVisible();
});

When(/^I choose "([^"]*)"$/, async function (option: string) {
  await this.page.getByRole('radio', { name: option, exact: true }).click();
});

Then(/^I should see the answer status "([^"]*)"$/, async function (text: string) {
  await expect(this.page.getByRole('status').filter({ hasText: text })).toBeVisible();
});

Then(/^I should see the button "([^"]*)"$/, async function (name: string) {
  await expect(this.page.getByRole('button', { name, exact: true })).toBeVisible();
});

When(/^I go to question (\d+) from the question list$/, async function (number: number) {
  await questionList(this.page).getByRole('button', { name: new RegExp(`^Question ${number}\\b`) }).click();
});

Then(/^"([^"]*)" should be selected$/, async function (option: string) {
  await expect(this.page.getByRole('radio', { name: option, exact: true })).toBeChecked();
});

Then(/^the server should have "([^"]*)" as the only answer to question 1$/, async function (option: string) {
  const request: APIRequestContext = this.page.request;
  // Retried briefly: the last change may still be on its way to the server.
  await expect(async () => {
    // Read as an administrator: a withdrawn test hides its questions from the student.
    const result = await api(request, 'admin', `/answerAttempts/search/findByAttempt?attempt=${encodeURIComponent(this.attempt.uri)}`);
    const answers = result._embedded?.answerAttempts ?? [];
    expect(answers).toHaveLength(1);
    const question = await api(request, 'admin', linkPath(answers[0]._links.question.href));
    const selected = await api(request, 'admin', linkPath(answers[0]._links.selectedOption.href));
    expect(question.questionText).toBe(FIRST_QUESTION);
    expect(selected.optionText).toBe(option);
  }).toPass({ timeout: 5000 });
});

Then('nothing the browser received should reveal the correct answers', async function () {
  // Let the last save finish before reading what was received.
  await this.page.waitForTimeout(1000);
  const received: { url: string; body: string }[] = await Promise.all(this.received);
  // Guards against passing vacuously: the page that carries the options must have been inspected.
  expect(received.some(({ body }) => body.includes('Mercury'))).toBe(true);
  const leaks = received.filter(({ body }) => CORRECTNESS.test(body)).map(({ url }) => url);
  expect(leaks).toEqual([]);
  expect(await this.page.content()).not.toMatch(CORRECTNESS);
});

// Submission (FE-EST-02)

Given('the attempt is submitted on the server', async function () {
  await api(this.page.request, 'demo', this.attempt.uri, 'PATCH', { status: 'SUBMITTED' });
});

Given('the submission is slow', async function () {
  // Server actions are POSTs with a `next-action` header; nothing else is posted on this page now.
  this.submissions = 0;
  await this.page.route('**/tests/*/take', async (route: Route) => {
    if (route.request().method() !== 'POST' || !(await route.request().headerValue('next-action'))) return route.continue();
    this.submissions++;
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.continue();
  });
});

Then(/^the attempt should be "([^"]*)" on the server$/, async function (status: string) {
  await expect.poll(async () => (await api(this.page.request, 'demo', this.attempt.uri)).status).toBe(status);
});

Then('I should be on the results page of the attempt', async function () {
  const path = new URL(this.attempt.uri, APP).pathname;
  await expect(this.page).toHaveURL(new RegExp(`${path.replace('/testAttempts/', '/attempts/')}$`));
});

Then(/^the browser should have sent (\d+) submissions?$/, async function (count: number) {
  expect(this.submissions).toBe(count);
});

// Results (FE-EST-03)

Given('a badge for completing official tests is available', async function () {
  this.badgeName = `Finisher ${Date.now()}`;
  // Badges are awarded when a test is submitted, not when they are created.
  await api(this.page.request, 'admin', '/badges', 'POST', {
    name: this.badgeName, description: 'Complete an official test', isActive: true,
    requirementType: 'OFFICIAL_TESTS_COMPLETED', requirementValue: 1,
  });
});

When('I submit the test', async function () {
  await this.page.getByRole('button', { name: 'Submit', exact: true }).click();
  await this.page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
});

Given('the student has already submitted the test once', async function () {
  const attempt = await api(this.page.request, 'demo', '/testAttempts', 'POST', { test: this.takeTest });
  await api(this.page.request, 'demo', attempt.uri, 'PATCH', { status: 'SUBMITTED' });
});

Given('an administrator has submitted an attempt of the test', async function () {
  this.attempt = await api(this.page.request, 'admin', '/testAttempts', 'POST', { test: this.takeTest });
  await api(this.page.request, 'admin', this.attempt.uri, 'PATCH', { status: 'SUBMITTED' });
});

When('I open the results page of that attempt', async function () {
  await this.page.goto(`${APP}${this.attempt.uri.replace('/testAttempts/', '/attempts/')}`);
});

Then(/^I should see the score "([^"]*)"$/, async function (score: string) {
  await expect(this.page.getByText(score, { exact: true })).toBeVisible();
});

Then(/^I should see the counts (\d+) correct, (\d+) incorrect and (\d+) unanswered$/,
  async function (correct: number, incorrect: number, unanswered: number) {
    for (const [label, value] of [['Correct', correct], ['Incorrect', incorrect], ['Unanswered', unanswered]] as const) {
      const term = this.page.locator('dt', { hasText: new RegExp(`^${label}$`) });
      await expect(term.locator('xpath=following-sibling::dd[1]')).toHaveText(String(value));
    }
  });

Then('I should see that I earned the new badge', async function () {
  await expect(this.page.getByText(`You earned a badge: ${this.badgeName}`, { exact: true })).toBeVisible();
});

Then(/^I should see the links "([^"]*)", "([^"]*)" and "([^"]*)"$/, async function (first: string, second: string, third: string) {
  for (const name of [first, second, third]) await expect(this.page.getByRole('link', { name, exact: true })).toBeVisible();
});

// Retake (FE-EST-49)

When('I open the page of the test', async function () {
  await this.page.goto(`${APP}${this.takeTest}`);
});

When('I open the take page of the test', async function () {
  await this.page.goto(`${APP}${this.takeTest}/take`);
});

Then('I should be on the take page of the test', async function () {
  await expect(this.page).toHaveURL(`${APP}${this.takeTest}/take`);
});

When(/^I answer "([^"]*)" and submit the test$/, async function (option: string) {
  await this.page.getByRole('radio', { name: option, exact: true }).click();
  await expect(this.page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  await this.page.getByRole('button', { name: 'Submit', exact: true }).click();
  await this.page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(this.page).toHaveURL(/\/attempts\/\d+$/);
});

// Continue an unfinished attempt (FE-EST-45)

Then(/^the "([^"]*)" link should open the take page of the test$/, async function (name: string) {
  await expect(this.page.getByRole('link', { name, exact: true })).toHaveAttribute('href', `${this.takeTest}/take`);
});

const testTitle = async (page: Page, testUri: string) => (await api(page.request, 'demo', testUri)).title as string;

Then(/^the "In progress" section should list the test with "Continue" opening its take page$/, async function () {
  const item = this.page.getByRole('region', { name: 'In progress' }).getByRole('listitem')
    .filter({ hasText: await testTitle(this.page, this.takeTest) });
  await expect(item).toHaveCount(1);
  await expect(item.getByRole('link', { name: 'Continue', exact: true })).toHaveAttribute('href', `${this.takeTest}/take`);
});

Then('the submitted attempts should not list the test', async function () {
  const submitted = this.page.getByRole('list', { name: 'Submitted attempts' });
  await expect(submitted.getByRole('link', { name: await testTitle(this.page, this.takeTest), exact: true })).toHaveCount(0);
});

When('I continue the test from my history', async function () {
  await this.page.getByRole('region', { name: 'In progress' }).getByRole('listitem')
    .filter({ hasText: await testTitle(this.page, this.takeTest) })
    .getByRole('link', { name: 'Continue', exact: true }).click();
  await expect(this.page).toHaveURL(`${APP}${this.takeTest}/take`);
});

Then('I see {string} as question {int} of {int}', async function (statement: string, position: number, total: number) {
  await expect(this.page.getByRole('heading', { name: `Question ${position} of ${total}`, exact: true })).toBeVisible();
  await expect(this.page.getByText(statement, { exact: true })).toBeVisible();
});

When('I press {string} on the take page', async function (name: string) {
  const page: Page = this.page;
  await expect(page).toHaveURL(`${APP}${this.takeTest}/take`);
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('radio').first()).toBeVisible();
});

When('I open my published private test', async function () {
  const page: Page = this.page;
  const item = page.getByRole('list', { name: 'My custom tests' }).getByRole('listitem').filter({
    has: page.getByRole('heading', { name: await testTitle(page, this.takeTest), exact: true }),
  });
  await expect(item.getByRole('status')).toHaveText('Published · Private');
  await item.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.getByRole('link', { name: 'Cancel', exact: true }).click();
  await expect(page).toHaveURL(`${APP}${this.takeTest}`);
});

Then('my history should list {int} practice attempt(s) of the test', async function (count: number) {
  const page: Page = this.page;
  const items = page.getByRole('list', { name: 'Submitted attempts' }).getByRole('listitem').filter({
    has: page.getByRole('link', { name: await testTitle(page, this.takeTest), exact: true }),
  });
  await expect(items).toHaveCount(count);
  for (const item of await items.all()) {
    await expect(item.getByText('Practice', { exact: true })).toBeVisible();
  }
});
