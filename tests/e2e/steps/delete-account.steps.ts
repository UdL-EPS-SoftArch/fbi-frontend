import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Route } from 'playwright';

const CORS = {
  'access-control-allow-origin': 'http://localhost:3000',
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'POST, OPTIONS',
};

// Deleting is irreversible and every other feature needs its users, so the successful answer is simulated.
Given('the backend accepts the account deletion', async function () {
  await this.page.route('**/account-deletions', async (route: Route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    await route.fulfill({ status: 201, headers: CORS, contentType: 'application/hal+json', body: '{}' });
  });
});

When('I open the account deletion dialog', async function () {
  await this.page.getByRole('button', { name: 'Delete account', exact: true }).click();
});

Then('the dialog should ask for the password', async function () {
  await expect(this.page.getByRole('dialog').getByLabel('Password')).toBeVisible();
});

When(/^I confirm the deletion with the password "([^"]*)"$/, async function (password: string) {
  const dialog = this.page.getByRole('dialog');
  await dialog.getByLabel('Password').fill(password);
  await dialog.getByRole('button', { name: 'Delete my account' }).click();
});

Then('the stored credentials should be cleared', async function () {
  const cookies = await this.page.context().cookies('http://localhost:3000');
  expect(cookies.find((cookie: { name: string }) => cookie.name === 'MYAPP_AUTH')).toBeUndefined();
  expect(await this.page.evaluate(() => localStorage.getItem('MYAPP_AUTH'))).toBeNull();
});
