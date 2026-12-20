import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import { adminApiRequest, createAdminResource, createOfficialDraft } from '../support/admin-api.mjs';

const APP = 'http://localhost:3000';

type SeededSubject = { uri: string; name: string };

const unique = (label: string) => `${label} ${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const subjectRow = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Subjects' }).getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });

async function publishTest(request: APIRequestContext, subjectUri: string) {
  const test = await createOfficialDraft(request, subjectUri, unique('Subjects admin test'));
  await adminApiRequest(request, `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
}

Given('there is an active subject with a published test and an archived subject', { timeout: 30_000 }, async function () {
  const request: APIRequestContext = this.page.request;
  const active: SeededSubject = { name: unique('Active subject'), uri: '' };
  active.uri = (await createAdminResource(request, '/subjects', { name: active.name, description: 'Before editing' })).uri;
  await publishTest(request, active.uri);

  const archived: SeededSubject = { name: unique('Archived subject'), uri: '' };
  archived.uri = (await createAdminResource(request, '/subjects', { name: archived.name })).uri;
  // Archiving is a sensitive action: the backend asks for confirmation.
  await adminApiRequest(request, `${archived.uri}?confirmed=true`, 'PATCH', { active: false });
  this.subjects = { active, archived };
});

Then(/^the (active|archived) subject should be listed as "([^"]*)" with "([^"]*)"$/,
  async function (which: 'active' | 'archived', status: string, tests: string) {
    const row = subjectRow(this.page, this.subjects[which].name);
    await expect(row.getByText(status, { exact: true })).toBeVisible();
    await expect(row.getByText(tests, { exact: true })).toBeVisible();
  });

When(/^I fill in the subject form with a new name and the description "([^"]*)"$/, async function (description: string) {
  this.newSubjectName = unique('New subject');
  await this.page.getByLabel('Name', { exact: true }).fill(this.newSubjectName);
  await this.page.getByLabel('Description', { exact: true }).fill(description);
});

When('I fill in the subject form with the name of the active subject', async function () {
  await this.page.getByLabel('Name', { exact: true }).fill(this.subjects.active.name);
});

When('I edit the active subject', async function () {
  await subjectRow(this.page, this.subjects.active.name).getByRole('link', { name: /^Edit/ }).click();
  await expect(this.page.getByLabel('Name', { exact: true })).toHaveValue(this.subjects.active.name);
});

Then('I should see the new subject in the list', async function () {
  await expect(subjectRow(this.page, this.newSubjectName)).toBeVisible();
});

Then('I should see the new subject', async function () {
  await expect(this.page.getByRole('heading', { name: this.newSubjectName, exact: true })).toBeVisible();
});

When('I open the public page of the active subject', async function () {
  await this.page.goto(`${APP}${this.subjects.active.uri}`);
});

Then('I should see the heading of the new subject', async function () {
  await expect(this.page.getByRole('heading', { name: this.newSubjectName, level: 1 })).toBeVisible();
});

When(/^I follow the link "([^"]*)"$/, async function (name: string) {
  await this.page.getByRole('link', { name, exact: true }).click();
});
