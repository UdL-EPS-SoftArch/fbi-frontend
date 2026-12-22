import { DataTable, Given, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';

const APP = 'http://localhost:3000';
import { API } from '../support/admin-api.mjs';
const QUESTION = 'Which join keeps every row of the left table?';
// Field names that would reveal the solution. Quotes may be escaped inside the page's embedded data.
const CORRECTNESS = /isCorrect|is_correct|correctOption|correctAnswer|\\?"correct\\?"\s*:/;

async function api(request: APIRequestContext, username: string, path: string, method = 'POST', data?: object) {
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

/** A custom test with 5 questions of 2 points each (max score 10), left as a draft unless `publish`. */
async function createCustomTest(request: APIRequestContext, author: string, publish: boolean, extra: object = {}) {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const subjectName = `Detail subject ${stamp}`;
  const subject = await api(request, 'admin', '/subjects', 'POST', { name: subjectName });
  const title = `Detail test ${stamp}`;
  const test = await api(request, author, '/tests', 'POST', {
    title, testType: 'CUSTOM', year: 2026, subject: subject.uri, ...extra,
  });
  for (let number = 1; number <= 5; number++) {
    const question = await api(request, author, '/questions', 'POST', {
      questionText: number === 1 ? QUESTION : `Detail question ${number}`, score: 2, test: test.uri,
    });
    await api(request, author, '/answerOptions', 'POST', { optionText: 'Left join', isCorrect: true, orderIndex: 1, question: question.uri });
    await api(request, author, '/answerOptions', 'POST', { optionText: 'Inner join', isCorrect: false, orderIndex: 2, question: question.uri });
  }
  if (publish) await api(request, author, test.uri, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  return { uri: test.uri as string, title, subjectName, author };
}

const detail = (page: Page) => page.getByRole('region', { name: 'Test details' });

Given(/^a published custom test by "([^"]*)" with difficulty "([^"]*)" and tags "([^"]*)"$/,
  async function (author: string, difficulty: string, tags: string) {
    this.detailTest = await createCustomTest(this.page.request, author, true, {
      difficulty, tags: tags.split(',').map(tag => tag.trim()),
    });
  });

Given(/^a draft custom test by "([^"]*)"$/, async function (author: string) {
  this.detailTest = await createCustomTest(this.page.request, author, false);
});

Given('the test is made private', async function () {
  await api(this.page.request, this.detailTest.author, this.detailTest.uri, 'PATCH', { isPublic: false });
});

Given(/^"([^"]*)" has an attempt in progress on the test$/, async function (username: string) {
  this.attempt = await api(this.page.request, username, '/testAttempts', 'POST', { test: this.detailTest.uri });
});

Given(/^"([^"]*)" submits that attempt$/, async function (username: string) {
  await api(this.page.request, username, this.attempt.uri, 'PATCH', { status: 'SUBMITTED' });
});

Given('I open the test detail page', async function () {
  await this.page.goto(`${APP}${this.detailTest.uri}`);
});

Then('I should see the test details:', async function (table: DataTable) {
  await expect(this.page.getByRole('heading', { level: 1, name: this.detailTest.title })).toBeVisible();
  for (const [label, raw] of table.raw()) {
    const value = raw === 'the test subject' ? this.detailTest.subjectName : raw;
    const term = detail(this.page).getByRole('term').filter({ hasText: new RegExp(`^${label}$`) });
    await expect(term).toHaveCount(1);
    await expect(term.locator('xpath=following-sibling::dd[1]')).toHaveText(value);
  }
});

Then('the page should not contain the questions or their answers', async function () {
  const html = await this.page.content();
  expect(html).not.toContain(QUESTION);
  expect(html).not.toContain('Left join');
  expect(html).not.toMatch(CORRECTNESS);
});

Then(/^the dialog should offer "([^"]*)" back to the test and "([^"]*)"$/, async function (login: string, register: string) {
  const dialog = this.page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: login, exact: true }))
    .toHaveAttribute('href', `/login?returnTo=${encodeURIComponent(this.detailTest.uri)}`);
  await expect(dialog.getByRole('link', { name: register, exact: true })).toHaveAttribute('href', `/users/register?returnTo=${encodeURIComponent(this.detailTest.uri)}`);
});

Then(/^the "([^"]*)" link should open the take page$/, async function (name: string) {
  await expect(this.page.getByRole('link', { name, exact: true })).toHaveAttribute('href', `${this.detailTest.uri}/take`);
});
