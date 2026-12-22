import { Given, When } from '@cucumber/cucumber';
import type { Route } from 'playwright';

const CORS = {
  'access-control-allow-origin': 'http://localhost:3000',
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'POST, OPTIONS',
};

// A real token only exists in an email, so the successful answer is simulated.
Given('the verification link is accepted', async function () {
  await this.page.route('**/email-verifications', async (route: Route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    await route.fulfill({ status: 201, headers: CORS, contentType: 'application/hal+json', body: '{}' });
  });
});

When('I ask for a new verification link for {string}', async function (email: string) {
  await this.page.getByLabel('Email').fill(email);
  await this.page.getByRole('button', { name: 'Send new link' }).click();
});
