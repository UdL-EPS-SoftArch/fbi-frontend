import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

When(/^I click the link "([^"]*)" in the dialog$/, async function (name: string) {
  await this.page.getByRole('dialog').getByRole('link', { name, exact: true }).click();
});

Then(/^the dialog should link "([^"]*)" to "([^"]*)"$/, async function (name: string, href: string) {
  await expect(this.page.getByRole('dialog').getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
});
