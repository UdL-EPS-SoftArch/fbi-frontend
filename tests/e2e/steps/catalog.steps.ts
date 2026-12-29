import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';

const APP = 'http://localhost:3000';
import { API } from '../support/admin-api.mjs';
/** Tests per catalog page (src/app/tests/page.tsx). */
const PAGE_SIZE = 12;

type Seeded = { uri: string; title: string };
type CatalogTests = Record<'official' | 'custom' | 'draft' | 'withdrawn' | 'private', Seeded> & { subject: string };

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

/** A test with 5 answered questions (enough to be published); published only when `visibility` says so. */
async function createTest(request: APIRequestContext, username: string, subjectUri: string, title: string,
                          testType: 'OFFICIAL' | 'CUSTOM', visibility: 'public' | 'private' | 'draft'): Promise<Seeded> {
  const test = await api(request, username, '/tests', 'POST', { title, testType, year: 2026, subject: subjectUri });
  for (let number = 1; number <= 5; number++) {
    const question = await api(request, username, '/questions', 'POST', {
      questionText: `Question ${number} of ${title}`, score: 1, test: test.uri,
    });
    await api(request, username, '/answerOptions', 'POST', { optionText: 'Yes', isCorrect: true, orderIndex: 1, question: question.uri });
    await api(request, username, '/answerOptions', 'POST', { optionText: 'No', isCorrect: false, orderIndex: 2, question: question.uri });
  }
  if (visibility !== 'draft') {
    await api(request, username, `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: visibility === 'public' });
  }
  return { uri: test.uri, title };
}

const card = (page: Page, title: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title, exact: true }) });

Given('there are published, draft, withdrawn and private tests in a subject', { timeout: 60_000 }, async function () {
  const request: APIRequestContext = this.page.request;
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const subject = await api(request, 'admin', '/subjects', 'POST', { name: `Catalog subject ${stamp}` });
  const make = (label: string, user: string, type: 'OFFICIAL' | 'CUSTOM', visibility: 'public' | 'private' | 'draft') =>
    createTest(request, user, subject.uri, `Catalog ${label} ${stamp}`, type, visibility);

  const withdrawn = await make('withdrawn', 'admin', 'OFFICIAL', 'public');
  await api(request, 'admin', `${withdrawn.uri}?confirmed=true`, 'PATCH', { status: 'WITHDRAWN' });
  const tests: CatalogTests = {
    subject: subject.name,
    withdrawn,
    draft: await make('draft', 'admin', 'OFFICIAL', 'draft'),
    private: await make('private', 'demo', 'CUSTOM', 'private'),
    // Published last, so they are the newest ones on the first page.
    custom: await make('custom', 'demo', 'CUSTOM', 'public'),
    official: await make('official', 'admin', 'OFFICIAL', 'public'),
  };
  this.catalog = tests;
});

Given('the catalog has more than one page', { timeout: 120_000 }, async function () {
  const request: APIRequestContext = this.page.request;
  const { page } = await api(request, 'demo', `/tests/search/catalog?size=1`);
  const missing = PAGE_SIZE + 1 - page.totalElements;
  if (missing <= 0) return;
  const subject = await api(request, 'admin', '/subjects', 'POST', { name: `Catalog filler ${Date.now()}` });
  for (let index = 0; index < missing; index++) {
    await createTest(request, 'admin', subject.uri, `Catalog filler ${index} ${Date.now()}`, 'OFFICIAL', 'public');
  }
});

When(/^I open "([^"]*)" from the main navigation$/, async function (name: string) {
  await this.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
});

When(/^I click the link "([^"]*)"$/, async function (name: string) {
  await this.page.getByRole('link', { name, exact: true }).click();
});

Then(/^the catalog should show the published (official|custom) test with its details$/, async function (kind: 'official' | 'custom') {
  const tests: CatalogTests = this.catalog;
  const item = card(this.page, tests[kind].title);
  await expect(item).toBeVisible();
  for (const text of [tests.subject, kind === 'official' ? 'Official' : 'Custom', '5 questions', '2026']) {
    await expect(item.getByText(text, { exact: true })).toBeVisible();
  }
});

Then('the catalog should not show the draft, withdrawn and private tests', async function () {
  const tests: CatalogTests = this.catalog;
  for (const kind of ['draft', 'withdrawn', 'private'] as const) {
    await expect(this.page.getByText(tests[kind].title)).toHaveCount(0);
  }
});

When('I open the published official test from the catalog', async function () {
  await card(this.page, this.catalog.official.title).getByRole('link').first().click();
});

Then('I should be on the page of the published official test', async function () {
  await expect(this.page).toHaveURL(`${APP}${this.catalog.official.uri}`);
  await expect(this.page.getByRole('heading', { name: this.catalog.official.title, level: 1 })).toBeVisible();
});

Then(/^the catalog should show page (\d+) as the current page$/, async function (number: number) {
  const pagination = this.page.getByRole('navigation', { name: 'Pagination' });
  await expect(pagination.getByRole('link', { name: `Page ${number}`, exact: true })).toHaveAttribute('aria-current', 'page');
});
