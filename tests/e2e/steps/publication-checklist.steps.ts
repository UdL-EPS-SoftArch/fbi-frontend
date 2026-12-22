import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page, Response, Route } from 'playwright';
import { API, addStudentPublicationQuestions, studentApiRequest } from '../support/admin-api.mjs';

type Requirement = {
  code: string;
  message: string;
  passed: boolean;
  target: { number?: number };
};

declare module '@cucumber/cucumber' {
  interface World {
    publicationResponses: Response[];
    draftRequests: string[];
  }
}

const checklist = (page: Page) => page.getByRole('region', { name: 'Publication checklist', exact: true });

Given('my draft has publication questions', { timeout: 30_000 }, async function () {
  await addStudentPublicationQuestions(this.page.request, this.customTestFixture.uri);
});

function trackResults(page: Page, uri: string, method: string) {
  const path = new URL(uri, API).pathname;
  const responses: Response[] = [];
  page.on('response', (response: Response) => {
    const url = new URL(response.url());
    if (response.request().method() === method && url.pathname === path) responses.push(response);
  });
  return responses;
}

When('I track the publication response', function () {
  this.publicationResponses = trackResults(this.page, this.officialTestFixture.uri, 'PATCH');
});

When('I request the publication results with {string}', async function (action: string) {
  const uri = (this.customTestFixture ?? this.officialTestFixture).uri;
  this.publicationResponses = action === 'Publication check'
    ? trackResults(this.page, uri + '/publicationCheck', 'GET')
    : trackResults(this.page, uri, 'PATCH');
  const button = this.page.getByRole('button', { name: action, exact: true });
  await expect(button).toBeVisible();
  await button.click();
});

Then('the checklist matches every rule returned by the server', { timeout: 30_000 }, async function () {
  const region = checklist(this.page);
  await expect(region).toBeVisible();
  const response = this.publicationResponses.at(-1);
  if (!response) throw new Error('Expected a publication response for this test');
  const { requirements }: { requirements: Requirement[] } = await response.json();
  expect(requirements.some(rule => rule.passed)).toBe(true);
  const items = region.getByRole('listitem');
  await expect(items).toHaveCount(requirements.length);
  for (const [index, rule] of requirements.entries()) {
    const item = items.nth(index);
    await expect(item).toContainText(rule.message);
    const status = rule.passed ? 'Passed' : 'Failed';
    const indicator = item.getByText(status, { exact: true }).or(item.getByLabel(status, { exact: true }));
    await expect(indicator.first()).toBeVisible();
    if (!rule.passed) await expect(item.getByRole('link', { name: rule.message, exact: true })).toBeVisible();
  }
  expect(await this.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

Then('every publication rule passed', async function () {
  const response = this.publicationResponses.at(-1);
  if (!response) throw new Error('Missing publication check');
  const result = await response.json();
  expect(result.publishable).toBe(true);
  expect(result.requirements.every((rule: Requirement) => rule.passed)).toBe(true);
});

When('I follow the failure {string}', async function (message: string) {
  await checklist(this.page).getByRole('link', { name: message, exact: true }).click();
});

Then('question {int} is in view and focused', async function (position: number) {
  const question = this.page.getByRole('region', { name: 'Questions', exact: true })
    .getByRole('listitem').nth(position - 1);
  await expect(question).toBeInViewport();
  await expect.poll(() => question.evaluate((row: HTMLElement) => row.contains(document.activeElement))).toBe(true);
});

Then(/^my test is (still a draft|published)$/, async function (state: string) {
  await expect.poll(async () => {
    const result = await studentApiRequest(this.page.request, this.customTestFixture.uri);
    return (await result.json()).status;
  }).toBe(state === 'published' ? 'PUBLISHED' : 'DRAFT');
});

When('the server requires {int} questions and {int} options per question', async function (count: number, options: number) {
  const path = new URL(this.customTestFixture.uri + '/publicationCheck', API).pathname;
  await this.page.route((url: URL) => url.pathname === path, async (route: Route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const response = await route.fetch();
    const body = await response.json();
    for (const rule of body.requirements as Requirement[]) {
      if (rule.code === 'HAS_QUESTIONS') {
        rule.passed = false;
        rule.message = `A test needs at least ${count} questions to be published`;
      }
      if (rule.code === 'MIN_OPTIONS') {
        rule.passed = false;
        rule.message = `Question ${rule.target.number} needs at least ${options} answer options`;
      }
    }
    await route.fulfill({ response, json: { ...body, publishable: false } });
  });
});

When('the draft save will fail', async function () {
  const path = new URL(this.customTestFixture.uri, API).pathname;
  this.draftRequests = [];
  await this.page.route((url: URL) => url.pathname === path || url.pathname === path + '/publicationCheck',
    async (route: Route) => {
      const request = route.request();
      if (request.method() === 'OPTIONS') return route.continue();
      const save = request.method() === 'PATCH' && !request.postDataJSON().status;
      this.draftRequests.push(save ? 'save' : request.method());
      await route.fulfill({
        status: 400,
        headers: { 'access-control-allow-origin': 'http://localhost:3000', 'access-control-allow-credentials': 'true' },
        json: { message: 'Draft could not be saved.' },
      });
    });
});

Then('the save error stops validation and publication', async function () {
  await expect(this.page.getByText('Draft could not be saved.', { exact: true })).toBeVisible();
  expect(this.draftRequests).toEqual(['save']);
  await expect(checklist(this.page)).toHaveCount(0);
});
