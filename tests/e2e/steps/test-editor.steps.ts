import { randomUUID } from 'node:crypto';
import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page, Route } from 'playwright';
import { API, adminApiRequest, createAdminResource, createCustomTest, studentApiRequest } from '../support/admin-api.mjs';

declare module '@cucumber/cucumber' {
  interface World { firstEditorQuestion: string; answerKeyEditorPath: string }
}

const list = (page: Page) => page.getByRole('region', { name: 'Questions', exact: true });
const row = (page: Page, position: number) => list(page).getByRole('listitem').nth(position - 1);
const form = (page: Page) => page.getByRole('form', { name: 'Question statement' });

Given(/^I open the (custom|official) test editor with two questions$/, async function (kind: string) {
  const request = this.page.request;
  const title = `Question editor ${randomUUID()}`;
  const subject = await createAdminResource(request, '/subjects', { name: title });
  const official = kind === 'official';
  const test = official
    ? await createAdminResource(request, '/tests', { title, subject: subject.uri, testType: 'OFFICIAL', year: 2026 })
    : await createCustomTest(request, subject.uri, title);
  const api = official ? adminApiRequest : studentApiRequest;
  for (const questionText of ['First question', 'Second question']) {
    const response = await api(request, '/questions', 'POST', { test: test.uri, questionText });
    const question = await response.json();
    if (questionText === 'First question') this.firstEditorQuestion = question.uri;
  }
  const editor = official ? '/admin/official-tests' : '/my-tests';
  await this.page.goto(`http://localhost:3000${editor}/${test.uri.split('/').at(-1)}/edit`);
});

When(/^I (edit|delete) question (\d+)$/, async function (action: 'edit' | 'delete', position: string) {
  const name = action === 'edit' ? 'Edit' : 'Delete';
  await row(this.page, Number(position)).getByRole('button', { name, exact: true }).click();
});

When('I save the question statement {string}', async function (statement: string) {
  await form(this.page).getByLabel('Statement', { exact: true }).fill(statement);
  await form(this.page).getByRole('button', { name: 'Save question' }).click();
});

When('I cancel the question form', async function () {
  await form(this.page).getByRole('button', { name: 'Cancel', exact: true }).click();
});

Then('the question statement field shows {string}', async function (message: string) {
  const field = form(this.page).getByLabel('Statement', { exact: true });
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription(message);
});

Then('question {int} is {string} and scores {int}', async function (position: number, statement: string, score: number) {
  const question = row(this.page, position);
  await expect(question.getByText(`Question ${position}`, { exact: true })).toBeVisible();
  await expect(question.getByText(statement, { exact: true })).toBeVisible();
  await expect(question.getByText(`Score: ${score}`, { exact: true })).toBeVisible();
});

Then('the editor has {int} questions', async function (count: number) {
  await expect(list(this.page).getByRole('listitem')).toHaveCount(count);
});

Then('the question list fits on the screen', async function () {
  await expect(list(this.page)).toBeVisible();
  expect(await this.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(this.page.viewportSize().width);
});

When('another editor saves {string} before my save receives {int}', async function (questionText: string, status: number) {
  const uri = this.firstEditorQuestion;
  const target = new URL(uri, API);
  await this.page.route((url: URL) => url.port === target.port && url.pathname === target.pathname, async (route: Route) => {
    const headers = {
      'access-control-allow-origin': 'http://localhost:3000',
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'authorization, content-type, accept, if-match',
      'access-control-allow-methods': 'PATCH, OPTIONS',
    };
    const method = route.request().method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (method !== 'PATCH') return route.continue();
    expect(route.request().headers()['if-match']).toBeTruthy();
    await adminApiRequest(this.page.request, uri, 'PATCH', { questionText });
    if (status === 409) return route.fulfill({ status, headers, json: { status, message: 'Conflict' } });
    const response = await route.fetch();
    expect(response.status(), await response.text()).toBe(status);
    await route.fulfill({ response });
  });
});

const answerKey = (page: Page) => page.getByRole('tabpanel', { name: /^(Answer key|Validate)$/ });

Given(/^an? (custom|official) test has a saved answer key$/, { timeout: 30_000 }, async function (kind: string) {
  const request = this.page.request;
  const title = `Answer key ${randomUUID()}`;
  const subject = await createAdminResource(request, '/subjects', { name: title });
  const official = kind === 'official';
  const test = official
    ? await createAdminResource(request, '/tests', { title, subject: subject.uri, testType: 'OFFICIAL', year: 2026 })
    : await createCustomTest(request, subject.uri, title);
  const api = official ? adminApiRequest : studentApiRequest;
  const statements = ['First question', 'Second question', 'Third question', 'Fourth question', 'Fifth question'];
  if (official) statements[0] = 'Publication question 1';
  let secondQuestionUri = '';
  for (const [index, questionText] of statements.slice(0, official ? 5 : 2).entries()) {
    const score = [3, 2, 0, 0, 0][index];
    const question = await (await api(request, '/questions', 'POST', { test: test.uri, questionText, score })).json();
    await api(request, '/answerOptions', 'POST', { question: question.uri, optionText: 'Wrong choice', isCorrect: false });
    await api(request, '/answerOptions', 'POST', {
      question: question.uri, optionText: 'Correct choice', isCorrect: official || index === 0,
    });
    if (index === 1) secondQuestionUri = question.uri;
  }
  if (official) {
    await api(request, test.uri, 'PATCH', { status: 'PUBLISHED', isPublic: true });
    const periods = await (await api(request, '/leaderboardPeriods')).json();
    const active = periods._embedded.leaderboardPeriods.find((period: { endsAt: string | null }) => !period.endsAt);
    const idOf = (uri: string) => Number(uri.split('/').at(-1));
    const correction = await (await api(request, '/leaderboard-corrections', 'POST', {
      testId: idOf(test.uri), questionId: idOf(secondQuestionUri),
      periodId: idOf(active._links.self.href), mode: 'ANNUL',
    })).json();
    await api(request, '/leaderboard-correction-applications', 'POST', {
      correctionId: correction.id, reason: 'Ambiguous question',
    });
  }
  const editor = official ? '/admin/official-tests' : '/my-tests';
  this.answerKeyEditorPath = `${editor}/${test.uri.split('/').at(-1)}/edit`;
});

When('I open the answer key test editor', async function () {
  await this.page.goto(`http://localhost:3000${this.answerKeyEditorPath}`);
});

When('I select the editor tab {string}', async function (name: string) {
  await this.page.getByRole('tab', { name, exact: true }).click();
});

Then('the answer key shows {string} with {string} and {int} points', async function (statement: string, answer: string, score: number) {
  const question = answerKey(this.page).getByRole('listitem').filter({ hasText: statement });
  await expect(question.getByText(answer, { exact: true })).toBeVisible();
  await expect(question.getByText(`Score: ${score}`, { exact: true })).toBeVisible();
});

Then('the answer key shows a maximum of {int} points', async function (score: number) {
  await expect(answerKey(this.page).getByText(`Maximum score: ${score}`, { exact: true })).toBeVisible();
  expect(await this.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(this.page.viewportSize().width);
});

Then('the answer key tab is unavailable', async function () {
  await expect(this.page.getByRole('tab', { name: 'Answer key', exact: true })).toHaveCount(0);
  await expect(this.page.getByText('Correct choice', { exact: true })).toHaveCount(0);
});

Then('the login is shown for the answer key editor', async function () {
  await expect(this.page).toHaveURL(url =>
    url.pathname === '/login' && url.searchParams.get('returnTo') === this.answerKeyEditorPath);
  await expect(this.page.getByLabel('Username', { exact: true })).toBeVisible();
});

Then('question {int} is highlighted as incomplete', async function (position: number) {
  await expect(row(this.page, position).getByText('Incomplete question', { exact: true })).toBeVisible();
});
