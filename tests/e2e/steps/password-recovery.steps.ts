import { Given, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Route } from 'playwright';

const CORS = {
  'access-control-allow-origin': 'http://localhost:3000',
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'POST, OPTIONS',
};

// A real token only exists in an email, so the successful answer is simulated.
Given('the reset link is accepted when the password is sent', async function () {
  await this.page.route('**/password-reset-confirmations', async (route: Route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    await route.fulfill({ status: 201, headers: CORS, contentType: 'application/hal+json', body: '{}' });
  });
});

When('I ask for a reset link for {string}', async function (email: string) {
  await expect(this.page).toHaveURL('http://localhost:3000/forgot-password');
  await this.page.getByLabel('Email', { exact: true }).fill(email);
  await this.page.getByRole('button', { name: 'Send reset link' }).click();
});

When('I set the new password {string} confirmed as {string}', async function (password: string, confirmation: string) {
  await this.page.getByLabel('New password', { exact: true }).fill(password);
  await this.page.getByLabel('Confirm new password').fill(confirmation);
  await this.page.getByRole('button', { name: 'Change password' }).click();
});
