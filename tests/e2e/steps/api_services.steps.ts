import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

When('I open the API check page', async function () {
  await this.page.goto('http://localhost:3000/dev/api-check');
});

Then(/^the "([^"]*)" check should be OK$/, async function (label: string) {
  const item = this.page.getByTestId('api-check').filter({ hasText: label });
  await expect(item).toContainText('OK');
  await expect(item).not.toContainText('FAILED');
});
