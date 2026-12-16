import { Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const APP = 'http://localhost:3000';

const attemptNote = (page: import('playwright').Page) => page.getByRole('note', { name: 'Attempt type' });

When('I start the test', async function () {
  await this.page.goto(`${APP}${this.takeTest}/take`);
  await this.page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(this.page.getByRole('radio').first()).toBeVisible();
});

Then(/^the attempt should be labelled "([^"]*)"$/, async function (label: string) {
  await expect(attemptNote(this.page)).toHaveText(label);
});

Then('the attempt should not be labelled as validation', async function () {
  await expect(attemptNote(this.page)).toHaveCount(0);
  await expect(this.page.getByText('Validation – not competitive')).toHaveCount(0);
});

Then('I should be on the results page of my attempt', async function () {
  await expect(this.page).toHaveURL(/\/attempts\/\d+$/);
  await expect(this.page.getByRole('heading', { name: 'Results', level: 1 })).toBeVisible();
});
