import { Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

// Next.js has its own empty role="alert" announcer; the notice on the login page is a role="status".
Then(/^I should see the message "([^"]*)"$/, async function (message: string) {
  await expect(this.page.getByRole('status').filter({ hasText: message })).toBeVisible();
});

// The notice is rendered by the client after hydration, so wait for React to take over the form
// before asserting it is absent (the production build keeps prefetching, so "network idle" never comes).
Then('the login form should be shown without the account message', async function () {
  await expect(this.page.locator('#username')).toBeVisible();
  await this.page.waitForFunction(() => {
    const field = document.querySelector('#username');
    return field !== null && Object.keys(field).some(key => key.startsWith('__reactFiber'));
  });
  await this.page.evaluate(() => new Promise(resolve => setTimeout(resolve, 300)));
  await expect(this.page.getByRole('status').filter({ hasText: 'You need an account to continue' })).toHaveCount(0);
});
