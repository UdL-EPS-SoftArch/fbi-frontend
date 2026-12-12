import { randomUUID } from 'node:crypto';
import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import { adminApiRequest, createAdminResource } from '../support/admin-api.mjs';

type NamedSubject = { uri: string; name: string };

declare module '@cucumber/cucumber' {
  interface World {
    activeSubject: NamedSubject;
    archivedSubject: NamedSubject;
    newOfficialTitle: string;
  }
}

const DETAILS = { year: '2025', source: 'Final exam, June 2025', difficulty: 'Medium', tags: 'joins, sql' };

const newTestForm = (page: Page) => page.getByRole('form', { name: 'New official test', exact: true });
const editor = (page: Page) => page.getByRole('form', { name: 'Edit official test', exact: true });

Given('an active subject and an archived subject', async function () {
  const request = this.page.request as APIRequestContext;
  const suffix = randomUUID();
  const active = await createAdminResource(request, '/subjects', { name: `Official create ${suffix}` });
  const archived = await createAdminResource(request, '/subjects', { name: `Official archived ${suffix}` });
  await adminApiRequest(request, `${archived.uri}?confirmed=true`, 'PATCH', { active: false });
  this.activeSubject = { uri: active.uri, name: `Official create ${suffix}` };
  this.archivedSubject = { uri: archived.uri, name: `Official archived ${suffix}` };
});

When("I open the active subject's official tests", async function () {
  await this.page.getByRole('link', { name: this.activeSubject.name, exact: true }).click();
  await expect(this.page.getByRole('heading', { name: this.activeSubject.name, exact: true })).toBeVisible();
});

When('I start a new official test', async function () {
  await this.page.getByRole('main').getByRole('link', { name: 'New official test', exact: true }).click();
  await expect(newTestForm(this.page)).toBeVisible();
});

Then('the active subject should be chosen', async function () {
  const subject = newTestForm(this.page).getByRole('combobox', { name: 'Subject', exact: true });
  await expect(subject.locator('option:checked')).toHaveText(this.activeSubject.name);
});

Then('the archived subject should not be offered', async function () {
  const subject = newTestForm(this.page).getByRole('combobox', { name: 'Subject', exact: true });
  await expect(subject.getByRole('option', { name: this.archivedSubject.name })).toHaveCount(0);
});

When('I fill in the official test details', async function () {
  this.newOfficialTitle = `New official test ${randomUUID()}`;
  const form = newTestForm(this.page);
  await form.getByRole('textbox', { name: 'Title', exact: true }).fill(this.newOfficialTitle);
  await form.getByRole('spinbutton', { name: 'Year', exact: true }).fill(DETAILS.year);
  await form.getByRole('textbox', { name: 'Source', exact: true }).fill(DETAILS.source);
  await form.getByRole('combobox', { name: 'Difficulty', exact: true }).selectOption({ label: DETAILS.difficulty });
  await form.getByRole('textbox', { name: 'Tags', exact: true }).fill(DETAILS.tags);
});

Then('the editor should show the official test details', async function () {
  const form = editor(this.page);
  await expect(form.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(this.newOfficialTitle);
  await expect(form.getByRole('combobox', { name: 'Subject', exact: true }).locator('option:checked'))
    .toHaveText(this.activeSubject.name);
  await expect(form.getByRole('spinbutton', { name: 'Year', exact: true })).toHaveValue(DETAILS.year);
  await expect(form.getByRole('textbox', { name: 'Source', exact: true })).toHaveValue(DETAILS.source);
  await expect(form.getByRole('combobox', { name: 'Difficulty', exact: true }).locator('option:checked'))
    .toHaveText(DETAILS.difficulty);
  // Tags are stored as a set: their order may change.
  const tags = form.getByRole('textbox', { name: 'Tags', exact: true });
  await expect.poll(async () => (await tags.inputValue()).split(', ').sort()).toEqual(DETAILS.tags.split(', ').sort());
});

Then('the new official test should be a draft', async function () {
  const id = this.page.url().match(/\/admin\/official-tests\/(\d+)\/edit$/)?.[1];
  expect(id, 'The editor of the new test should be open').toBeTruthy();
  const test = await (await adminApiRequest(this.page.request, `/tests/${id}`)).json();
  expect(test).toMatchObject({ title: this.newOfficialTitle, testType: 'OFFICIAL', status: 'DRAFT', year: 2025 });
});

Then('the subject should be read-only with an explanation', async function () {
  const subject = editor(this.page).getByRole('textbox', { name: 'Subject', exact: true });
  await expect(subject).toHaveValue(this.officialTestFixture.subject);
  await expect(subject).not.toBeEditable();
  await expect(subject).toHaveAccessibleDescription(/can't change: this test has recorded results/);
});
