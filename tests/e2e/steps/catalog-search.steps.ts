import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import {
  adminApiRequest, createAdminResource, createCustomTest, createOfficialDraft, createStudentAttempt,
} from '../support/admin-api.mjs';

const APP = 'http://localhost:3000';

type Label = 'official A' | 'official B' | 'custom A';
type SearchWorld = { keyword: string; subjects: Record<'A' | 'B', string>; titles: Record<Label, string> };

/** The titles of the catalog cards, in the order shown. */
const catalogTitles = (page: Page) =>
  page.getByRole('list', { name: 'Tests' }).getByRole('listitem').getByRole('heading');

/** Submits one regular attempt by the student, answering the first question. */
async function completeAttempt(request: APIRequestContext, test: { uri: string; questions: string[]; optionsByQuestion: string[][] }) {
  await createStudentAttempt(request, test.uri, { question: test.questions[0], selectedOption: test.optionsByQuestion[0][0] });
}

Given('there are searchable tests in two subjects', { timeout: 90_000 }, async function () {
  const request: APIRequestContext = this.page.request;
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const keyword = `Algebra ${stamp}`;
  const subjects = { A: `Search subject A ${stamp}`, B: `Search subject B ${stamp}` };
  const subjectA = await createAdminResource(request, '/subjects', { name: subjects.A });
  const subjectB = await createAdminResource(request, '/subjects', { name: subjects.B });
  const titles: Record<Label, string> = {
    'official A': `Álgebra ${stamp} official A`,
    'official B': `${keyword} official B`,
    'custom A': `${keyword} custom A`,
  };

  // Published oldest to newest: B, A, custom. Popularity gives the opposite order of attempts: B 2, A 1, custom 0.
  const officialB = await createOfficialDraft(request, subjectB.uri, titles['official B']);
  await adminApiRequest(request, `${officialB.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  const officialA = await createOfficialDraft(request, subjectA.uri, titles['official A']);
  await adminApiRequest(request, `${officialA.uri}?confirmed=true`, 'PATCH', {
    status: 'PUBLISHED', isPublic: true, difficulty: 'EASY', tags: ['matrices'],
  });
  await createCustomTest(request, subjectA.uri, titles['custom A'], { published: true });

  await completeAttempt(request, officialB);
  await completeAttempt(request, officialB);
  await completeAttempt(request, officialA);

  const world: SearchWorld = { keyword, subjects, titles };
  this.search = world;
});

async function search(page: Page, world: SearchWorld, choose?: (form: ReturnType<Page['getByRole']>) => Promise<void>) {
  const form = page.getByRole('search', { name: 'Search tests' });
  await form.getByLabel('Keyword').fill(world.keyword.toUpperCase());
  if (choose) await choose(form);
  await form.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/[?&]q=/);
}

When('I search the catalog for the keyword in capitals and without accents', async function () {
  await search(this.page, this.search);
});

When(/^I search the catalog for the keyword in subject "(A|B)" with type "([^"]*)"$/,
  async function (subject: 'A' | 'B', type: string) {
    const world: SearchWorld = this.search;
    await search(this.page, world, async form => {
      await form.getByLabel('Subject').selectOption({ label: world.subjects[subject] });
      await form.getByLabel('Type').selectOption({ label: type });
    });
  });

When(/^I search the catalog for the keyword sorted by "([^"]*)"$/, async function (sort: string) {
  await search(this.page, this.search, form => form.getByLabel('Sort by').selectOption({ label: sort }).then(() => undefined));
});

When(/^I open the catalog filtered by the keyword, difficulty "([^"]*)" and tag "([^"]*)"$/,
  async function (difficulty: string, tag: string) {
    const query = new URLSearchParams({ q: this.search.keyword, difficulty, tags: tag });
    await this.page.goto(`${APP}/tests?${query}`);
  });

Then('the URL should keep the keyword', async function () {
  const url = new URL(this.page.url());
  expect(url.pathname).toBe('/tests');
  expect(url.searchParams.get('q')).toBe(this.search.keyword.toUpperCase());
});

Then(/^the catalog should list "([^"]*)"$/, async function (labels: string) {
  const world: SearchWorld = this.search;
  const expected = labels.split(', ').map(label => world.titles[label as Label]).sort();
  await expect.poll(async () => (await catalogTitles(this.page).allTextContents()).sort()).toEqual(expected);
});

Then(/^the catalog should list in this order "([^"]*)"$/, async function (labels: string) {
  const world: SearchWorld = this.search;
  await expect(catalogTitles(this.page)).toHaveText(labels.split(', ').map(label => world.titles[label as Label]));
});

Then(/^the filters should show the keyword, difficulty "([^"]*)" and tag "([^"]*)"$/,
  async function (difficulty: string, tag: string) {
    const form = this.page.getByRole('search', { name: 'Search tests' });
    await expect(form.getByLabel('Keyword')).toHaveValue(this.search.keyword);
    await expect(form.getByLabel('Difficulty').locator('option:checked')).toHaveText(difficulty);
    await expect(form.getByLabel('Tags')).toHaveValue(tag);
  });
