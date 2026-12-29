import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';

const APP = 'http://localhost:3000';
import { API } from '../support/admin-api.mjs';

type SeededSubject = { id: string; name: string; description: string };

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

async function createSubject(request: APIRequestContext, label: string): Promise<SeededSubject> {
  const name = `${label} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const description = `About ${name}`;
  const subject = await api(request, 'admin', '/subjects', 'POST', { name, description });
  return { id: String(subject.uri).split('/').pop()!, name, description };
}

/** A test with enough answered questions to be published; left as a draft when `publish` is false. */
async function createTest(request: APIRequestContext, username: string, subject: SeededSubject,
                          title: string, testType: 'OFFICIAL' | 'CUSTOM', publish: boolean) {
  const test = await api(request, username, '/tests', 'POST', {
    title, testType, year: 2026, subject: `/subjects/${subject.id}`,
  });
  for (let number = 1; number <= 5; number++) {
    const question = await api(request, username, '/questions', 'POST', {
      questionText: `Question ${number} of ${title}`, score: 1, test: test.uri,
    });
    await api(request, username, '/answerOptions', 'POST', { optionText: 'Yes', isCorrect: true, orderIndex: 1, question: question.uri });
    await api(request, username, '/answerOptions', 'POST', { optionText: 'No', isCorrect: false, orderIndex: 2, question: question.uri });
  }
  if (publish) await api(request, username, `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
}

const subjectCard = (page: Page, subject: SeededSubject) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: subject.name, exact: true }) });

Given('there is an active subject with a published official test, a published custom test and a draft test',
  async function () {
    const request: APIRequestContext = this.page.request;
    this.withTests = await createSubject(request, 'Subject E2E with tests');
    await createTest(request, 'admin', this.withTests, 'Official test', 'OFFICIAL', true);
    await createTest(request, 'demo', this.withTests, 'Custom test', 'CUSTOM', true);
    await createTest(request, 'admin', this.withTests, 'Draft test', 'OFFICIAL', false);
  });

Given('there is an active subject without published tests', async function () {
  this.empty = await createSubject(this.page.request, 'Subject E2E empty');
});

Given('there is an archived subject', async function () {
  const request: APIRequestContext = this.page.request;
  this.archived = await createSubject(request, 'Subject E2E archived');
  // Archiving is a sensitive action: the backend asks for an explicit confirmation.
  await api(request, 'admin', `/subjects/${this.archived.id}?confirmed=true`, 'PATCH', { active: false });
});

Then(/^I should see the (subject with tests|empty subject) with (\d+) published tests?$/,
  async function (which: string, count: string) {
    const subject: SeededSubject = which === 'empty subject' ? this.empty : this.withTests;
    const card = subjectCard(this.page, subject);
    await expect(card).toBeVisible();
    await expect(card).toContainText(subject.description);
    await expect(card).toContainText(`${count} published test${count === '1' ? '' : 's'}`);
  });

Then('I should not see the archived subject', async function () {
  await expect(this.page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(this.page.locator('body')).not.toContainText(this.archived.name);
});

When('I open the subject with tests from the subjects list', async function () {
  await this.page.goto(`${APP}/subjects`);
  await subjectCard(this.page, this.withTests).getByRole('link').click();
  await expect(this.page).toHaveURL(`${APP}/subjects/${this.withTests.id}`);
});

When(/^I open the page of the (empty|archived) subject$/, async function (which: string) {
  const subject: SeededSubject = which === 'empty' ? this.empty : this.archived;
  await this.page.goto(`${APP}/subjects/${subject.id}`);
});

Then('I should see the subject description', async function () {
  await expect(this.page.getByRole('heading', { level: 1, name: this.withTests.name })).toBeVisible();
  await expect(this.page.getByText(this.withTests.description, { exact: true })).toBeVisible();
});

Then('I should see the published tests with their badges:', async function (table: DataTable) {
  const tests = this.page.getByRole('list', { name: 'Published tests' }).getByRole('listitem');
  await expect(tests).toHaveCount(table.raw().length);
  for (const [title, badge] of table.raw()) {
    const item = tests.filter({ hasText: title });
    await expect(item).toBeVisible();
    await expect(item.locator('[data-slot="badge"]')).toHaveText(badge);
  }
});

Then('I should not see the draft test', async function () {
  await expect(this.page.locator('body')).not.toContainText('Draft test');
});

Then(/^the "([^"]*)" link should lead to the subject leaderboard$/, async function (name: string) {
  await expect(this.page.getByRole('link', { name, exact: true }))
    .toHaveAttribute('href', `/subjects/${this.withTests.id}/leaderboard`);
});
