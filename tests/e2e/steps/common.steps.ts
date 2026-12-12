import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';

const APP = 'http://localhost:3000';

Given('I am a visitor', async function () {
  const page: Page = this.page;
  const cookies = await page.context().cookies(APP);
  expect(cookies.find(cookie => cookie.name === 'MYAPP_AUTH')).toBeUndefined();
});

When(/^I (?:go to|visit) "([^"]*)"$/, async function (path: string) {
  await this.page.goto(`${APP}${path}`);
});

Then(/^I should see "([^"]*)"$/, async function (text: string) {
  await expect(this.page.getByText(text, { exact: true })).toBeVisible();
});
