import { randomUUID } from 'node:crypto';
import { Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page, Request } from 'playwright';
import { API, adminApiRequest, studentApiRequest } from '../support/admin-api.mjs';

const optionalDetails = {
  description: 'Practice writing SQL joins.',
  difficulty: 'MEDIUM',
  tags: ['sql', 'joins'],
};

declare module '@cucumber/cucumber' {
  interface World {
    newCustomTestTitle: string;
    newCustomTestDetails?: typeof optionalDetails;
    customTestCreateRequests: Request[];
    newCustomTestUri: string;
  }
}

function creationForm(page: Page) {
  return page.getByRole('form', { name: 'New custom test', exact: true });
}

Then('the custom test creation form fits on the screen', async function () {
  await expect(creationForm(this.page)).toBeVisible();
  const { scrollWidth, clientWidth } = await this.page.locator('html').evaluate((html: Element) => ({
    scrollWidth: html.scrollWidth,
    clientWidth: html.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

Then('the custom test subject selector only offers active subjects', async function () {
  const subject = creationForm(this.page).getByLabel('Subject', { exact: true });
  await expect(subject.locator('option', { hasText: this.activeSubject.name })).toHaveCount(1);
  await expect(subject.locator('option', { hasText: this.archivedSubject.name })).toHaveCount(0);
});

When('I enter a custom test title and select the active subject', async function () {
  this.newCustomTestTitle = `SQL practice ${randomUUID()}`;
  this.customTestCreateRequests = [];
  const endpoint = new URL('/tests', API);
  this.page.on('request', (request: Request) => {
    const url = new URL(request.url());
    if (request.method() === 'POST' && url.port === endpoint.port && url.pathname === endpoint.pathname) {
      this.customTestCreateRequests.push(request);
    }
  });

  const form = creationForm(this.page);
  await expect(form).toBeVisible();
  await form.getByLabel('Title', { exact: true }).fill(this.newCustomTestTitle);
  await form.getByLabel('Subject', { exact: true }).selectOption({ label: this.activeSubject.name });
});

When('I enter a description, difficulty and tags for the custom test', async function () {
  this.newCustomTestDetails = optionalDetails;
  const form = creationForm(this.page);
  await form.getByLabel('Description', { exact: true }).fill(optionalDetails.description);
  await form.getByLabel('Difficulty', { exact: true }).selectOption({ label: 'Medium' });
  await form.getByLabel('Tags', { exact: true }).fill(optionalDetails.tags.join(', '));
});

When('I leave the custom test title blank', async function () {
  await creationForm(this.page).getByLabel('Title', { exact: true }).fill('   ');
});

When('I enter a title and leave the custom test subject unselected', async function () {
  const form = creationForm(this.page);
  await form.getByLabel('Title', { exact: true }).fill(this.newCustomTestTitle);
  await form.getByLabel('Subject', { exact: true }).selectOption('');
});

Then('the custom test form shows {string} for {string}', async function (message: string, field: string) {
  const form = creationForm(this.page);
  await expect(form.getByText(message, { exact: true })).toBeVisible();
  await expect(form.getByLabel(field, { exact: true })).toHaveAccessibleDescription(message);
});

Then('no custom test creation request was sent', async function () {
  await expect(this.page).toHaveURL(/\/my-tests\/new$/);
  expect(this.customTestCreateRequests).toHaveLength(0);
});

Then('the custom test is saved as a private draft by {string}', async function (username: string) {
  await expect.poll(() => this.customTestCreateRequests.length).toBe(1);
  const [request] = this.customTestCreateRequests;
  const draft = { title: this.newCustomTestTitle, testType: 'CUSTOM', status: 'DRAFT', isPublic: false };
  const payload = request.postDataJSON();
  expect(payload).toMatchObject({ ...draft, subject: this.activeSubject.uri, ...this.newCustomTestDetails });
  expect(Object.keys(payload).filter(key =>
    !['title', 'testType', 'status', 'isPublic', 'subject', 'description', 'difficulty', 'tags'].includes(key),
  )).toEqual([]);

  const response = await request.response();
  expect(response?.status()).toBe(201);
  const location = await response?.headerValue('location');
  expect(location).toBeTruthy();
  const uri = new URL(location!, API).pathname;
  expect(uri).toMatch(/^\/tests\/\d+$/);
  this.newCustomTestUri = uri;

  const requestAsAuthor = username === 'admin' ? adminApiRequest : studentApiRequest;
  const saved = await (await requestAsAuthor(this.page.request, uri)).json();
  expect(saved).toMatchObject(draft);
  expect(saved.description ?? '').toBe(this.newCustomTestDetails?.description ?? '');
  expect(saved.difficulty).toBe(this.newCustomTestDetails?.difficulty ?? null);
  expect([...saved.tags].sort()).toEqual([...(this.newCustomTestDetails?.tags ?? [])].sort());
  const subject = await (await requestAsAuthor(this.page.request, saved._links.subject.href)).json();
  const author = await (await requestAsAuthor(this.page.request, saved._links.author.href)).json();
  expect(subject.uri).toBe(this.activeSubject.uri);
  expect(author.username).toBe(username);
});

Then('the custom test editor opens with its saved details', async function () {
  const id = this.newCustomTestUri.split('/').at(-1);
  await expect(this.page).toHaveURL(new RegExp(`/my-tests/${id}/edit$`));
  const editor = this.page.getByRole('form', { name: 'Edit custom test', exact: true });
  await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(this.newCustomTestTitle);
  await expect(editor.getByLabel('Subject', { exact: true }).locator('option:checked'))
    .toHaveText(this.activeSubject.name);
  await expect(editor.getByLabel('Description', { exact: true })).toHaveValue(this.newCustomTestDetails?.description ?? '');
});
