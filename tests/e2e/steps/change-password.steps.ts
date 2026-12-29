import { After, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const API = 'http://localhost:8080';
const basic = (user: string, password: string) => `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`;

When(/^I change my password from "([^"]*)" to "([^"]*)"$/, async function (current: string, next: string) {
  await this.page.getByLabel('Current password').fill(current);
  await this.page.getByLabel('New password', { exact: true }).fill(next);
  await this.page.getByLabel('Confirm new password').fill(next);
  await this.page.getByRole('button', { name: 'Change password' }).click();
});

Then(/^the password "([^"]*)" should work for "([^"]*)"$/, async function (password: string, username: string) {
  const response = await this.page.request.get(`${API}/identity`, {
    headers: { Authorization: basic(username, password), Accept: 'application/hal+json' },
  });
  expect(response.status()).toBe(200);
});

Given('I watch the password change requests', async function () {
  this.passwordChanges = 0;
  this.page.on('request', (request: { url(): string; method(): string }) => {
    if (request.method() === 'POST' && request.url().endsWith('/password-changes')) this.passwordChanges += 1;
  });
});

Then('no password change request was sent', async function () {
  expect(this.passwordChanges).toBe(0);
});

// Other features log in as "demo", so its password goes back to the original one.
After({ tags: '@restores-password' }, async function () {
  await this.page.request.post(`${API}/password-changes`, {
    headers: { Authorization: basic('demo', 'new-secret-1'), 'Content-Type': 'application/json' },
    data: { currentPassword: 'new-secret-1', newPassword: 'password' },
  }).catch(() => undefined);
});
