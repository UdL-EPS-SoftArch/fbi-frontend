import { DataTable, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';

const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

When('I open {string} from the footer', async function (name: string) {
  await this.page.getByRole('contentinfo').getByRole('link', { name, exact: true }).click();
});

Then('the section {string} should say:', async function (name: string, table: DataTable) {
  const region = section(this.page, name);
  for (const [text] of table.raw()) await expect(region).toContainText(text);
});

Then('the subject example should add 75, 90 and 80 to a total of 245', async function () {
  const example = section(this.page, 'How scores add up').getByRole('table');
  for (const score of ['75', '90', '80']) await expect(example).toContainText(score);
  await expect(example.getByRole('row').last()).toContainText('245');
});

Then('the tie-breakers should be, in order:', async function (table: DataTable) {
  const items = section(this.page, 'Tie-breakers').getByRole('listitem');
  const expected = table.raw().map(([text]) => text);
  await expect(items).toHaveCount(expected.length);
  for (const [index, text] of expected.entries()) await expect(items.nth(index)).toContainText(text);
});

Then('I should see the last updated date', async function () {
  await expect(this.page.getByRole('main').locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
  await expect(this.page.getByText(/^Last updated:/)).toBeVisible();
});
