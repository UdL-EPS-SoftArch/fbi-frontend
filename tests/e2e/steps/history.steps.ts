import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import {
  adminApiRequest,
  createAdminResource,
  createCustomTest,
  createOfficialDraft,
  createStudentAttempt,
} from '../support/admin-api.mjs';

type HistoryTest = { uri: string; title: string; questions: string[]; optionsByQuestion: string[][] };

declare module '@cucumber/cucumber' {
  interface World {
    historySubject: string;
    historyTests: Record<'official' | 'practice', HistoryTest>;
  }
}

const attempts = (page: Page) => page.getByRole('list', { name: 'Submitted attempts' }).getByRole('listitem');
const attemptOf = (page: Page, test: HistoryTest) => attempts(page).filter({
  has: page.getByRole('link', { name: test.title, exact: true }),
});

Given('{string} has submitted an official test and then a practice test', { timeout: 30_000 }, async function (username: string) {
  expect(username, 'The fixtures submit as the demo student').toBe('demo');
  const request: APIRequestContext = this.page.request;
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  this.historySubject = `History subject ${stamp}`;
  const subject = await createAdminResource(request, '/subjects', { name: this.historySubject });

  const official = await createOfficialDraft(request, subject.uri, `History official ${stamp}`);
  await adminApiRequest(request, `${official.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  const practice = await createCustomTest(request, subject.uri, `History practice ${stamp}`, { published: true });
  this.historyTests = {
    official: { ...official, title: `History official ${stamp}` },
    practice: { ...practice, title: `History practice ${stamp}` },
  };

  // Official: first option of question 1 is right. Practice: second option is wrong.
  const [officialQuestion] = official.questions;
  await createStudentAttempt(request, official.uri, { question: officialQuestion, selectedOption: official.optionsByQuestion[0][0] });
  const [practiceQuestion] = practice.questions;
  await createStudentAttempt(request, practice.uri, { question: practiceQuestion, selectedOption: practice.optionsByQuestion[0][1] });
});

Given('{string} has started the official test again without submitting it', async function (username: string) {
  expect(username).toBe('demo');
  await createStudentAttempt(this.page.request, this.historyTests.official.uri);
});

Given('an administrator has submitted an attempt of the official test', async function () {
  const request: APIRequestContext = this.page.request;
  const started = await adminApiRequest(request, '/testAttempts', 'POST', { test: this.historyTests.official.uri });
  await adminApiRequest(request, started.headers().location, 'PATCH', { status: 'SUBMITTED' });
});

Given('an administrator withdraws the official test', async function () {
  await adminApiRequest(this.page.request, `${this.historyTests.official.uri}?confirmed=true`, 'PATCH', { status: 'WITHDRAWN' });
});

Then('my latest attempts should be:', async function (table: DataTable) {
  const rows = table.hashes();
  for (const [index, row] of rows.entries()) {
    const item = attempts(this.page).nth(index);
    const test = this.historyTests[row.test as 'official' | 'practice'];
    await expect(item.getByRole('link', { name: test.title, exact: true })).toBeVisible();
    await expect(item).toContainText(row.type);
    await expect(item).toContainText(`Score ${row.score}`);
    await expect(item).toContainText(`Correct ${row.correct}`);
    await expect(item).toContainText(`Incorrect ${row.incorrect}`);
  }
});

Then('each of them should show the subject and today\'s date', async function () {
  const today = new Date().toISOString().slice(0, 10);
  for (const test of [this.historyTests.official, this.historyTests.practice]) {
    const item = attemptOf(this.page, test);
    await expect(item).toContainText(this.historySubject);
    await expect(item.locator('time')).toHaveAttribute('datetime', new RegExp(`^${today}`));
  }
});

Then('the official test should be listed once', async function () {
  await expect(attemptOf(this.page, this.historyTests.practice)).toHaveCount(1);
  await expect(attemptOf(this.page, this.historyTests.official)).toHaveCount(1);
});

When('I open the attempt of the official test', async function () {
  await attemptOf(this.page, this.historyTests.official).getByRole('link', { name: this.historyTests.official.title }).click();
  await expect(this.page).toHaveURL(/\/attempts\/\d+$/);
});

Then(/^the attempt of the (official|practice) test should (not )?say "([^"]*)"$/,
  async function (which: 'official' | 'practice', not: string | undefined, text: string) {
    const item = attemptOf(this.page, this.historyTests[which]);
    await expect(item).toHaveCount(1);
    if (not) await expect(item).not.toContainText(text);
    else await expect(item).toContainText(text);
  });
