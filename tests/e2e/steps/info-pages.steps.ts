import { Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

Then('the page title should be {string}', async function (title: string) {
  await expect(this.page.getByRole('main').getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
});
