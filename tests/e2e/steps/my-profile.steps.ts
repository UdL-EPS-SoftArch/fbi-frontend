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

// Other features leave attempts, badges and rankings behind for the same user, so only the shape is checked.
Then('I should see the account detail {string} with a number', async function (label: string) {
  await expect(detail(this.page, label).locator('xpath=following-sibling::dd[1]')).toHaveText(/^\d+$/);
});

Then(/^I should see the account detail "([^"]*)" with a position or "Not ranked yet"$/, async function (label: string) {
  await expect(detail(this.page, label).locator('xpath=following-sibling::dd[1]'))
    .toHaveText(/^(Not ranked yet|(.+: )?#\d+(\s*[^\n]+: #\d+)*)$/);
});
