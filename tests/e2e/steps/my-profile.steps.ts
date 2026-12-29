import { Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

function detail(page: import('playwright').Page, label: string) {
  return page.getByRole('term').filter({ hasText: new RegExp(`^${label}$`) });
}

Then(/^I should see the account detail "([^"]*)" with "([^"]*)"$/, async function (label: string, value: string) {
  const term = detail(this.page, label);
  await expect(term).toHaveCount(1);
  await expect(term.locator('xpath=following-sibling::dd[1]')).toHaveText(value);
});

Then(/^I should see the account detail "([^"]*)" with a date$/, async function (label: string) {
  const term = detail(this.page, label);
  await expect(term.locator('xpath=following-sibling::dd[1]')).toHaveText(/^\d{1,2} [A-Z][a-z]+ \d{4}$/);
});
