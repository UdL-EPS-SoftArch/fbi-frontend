import { API } from '../support/admin-api.mjs';
import { Given, When, Then, IWorld } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Route } from 'playwright';

const APP = 'http://localhost:3000';

const CORS = {
  'access-control-allow-origin': APP,
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'access-control-expose-headers': 'Retry-After',
};

/** Replaces the browser's calls to the backend (port 8080) for one method and path. */
async function stubBackend(world: IWorld, method: string, path: string, answer: (route: Route) => Promise<void>) {
  world.backendCalls = 0;
  await world.page.route((url: URL) => url.port === new URL(API).port && url.pathname === path, async (route: Route) => {
    const requested = route.request().method();
    if (requested === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (requested !== method) return route.continue();
    world.backendCalls++;
    await answer(route);
  });
}

function reply(status: number, body: object, headers: Record<string, string> = {}) {
  return (route: Route) => route.fulfill({
    status, headers: { ...CORS, ...headers }, contentType: 'application/json', body: JSON.stringify(body),
  });
}

Given(/^the backend answers "([^"]*)" "([^"]*)" with status (\d+)$/, async function (method: string, path: string, status: string) {
  await stubBackend(this, method, path, reply(Number(status), { message: 'java.lang.IllegalStateException' }));
});

Given('the backend answers registration with conflict message {string}', async function (message: string) {
  await stubBackend(this, 'POST', '/users', reply(409, message ? { message } : {}));
});

Given(/^the backend rate limits "([^"]*)" "([^"]*)" for (\d+) seconds$/, async function (method: string, path: string, seconds: string) {
  await stubBackend(this, method, path, reply(429,
    { status: 429, code: 'RATE_LIMITED', message: 'Too many requests' }, { 'retry-after': seconds }));
});

Given(/^the backend rejects "([^"]*)" "([^"]*)" with the field error "([^"]*)" "([^"]*)"$/,
  async function (method: string, path: string, property: string, message: string) {
    await stubBackend(this, method, path, reply(400, { errors: [{ property, message }] }));
  });

Given(/^the backend is unreachable for "([^"]*)" "([^"]*)"$/, async function (method: string, path: string) {
  await stubBackend(this, method, path, route => route.abort('connectionrefused'));
});

When('the backend recovers', async function () {
  await this.page.unrouteAll();
});

When('I submit a registration', async function () {
  await this.page.fill('#username', 'someone');
  await this.page.fill('#email', 'someone@sample.app');
  await this.page.fill('#password', 'password123');
  await this.page.fill('#confirmation', 'password123');
  await this.page.getByRole('checkbox', { name: 'I accept the Terms of Use and Privacy Policy' }).check();
  await this.page.click('button[type="submit"]');
});

Then(/^I should be on "([^"]*)"$/, async function (path: string) {
  await expect(this.page).toHaveURL(`${APP}${path}`);
});

Then(/^I should see the heading "([^"]*)"$/, async function (title: string) {
  await expect(this.page.getByRole('heading', { name: title })).toBeVisible();
});

// Next.js has its own empty role="alert" route announcer, hence the text filter.
Then(/^I should see the alert "([^"]*)"$/, async function (message: string) {
  await expect(this.page.getByRole('alert').filter({ hasText: message })).toBeVisible();
});

Then(/^I should not see "([^"]*)"$/, async function (text: string) {
  await expect(this.page.locator('body')).not.toContainText(text);
});

Then(/^the "([^"]*)" button should be disabled$/, async function (name: string) {
  await expect(this.page.getByRole('button', { name, exact: true })).toBeDisabled();
});

Then(/^the "([^"]*)" button should become enabled$/, async function (name: string) {
  await expect(this.page.getByRole('button', { name, exact: true })).toBeEnabled({ timeout: 8000 });
});

Then(/^the backend should have received (\d+) requests?$/, async function (count: string) {
  expect(this.backendCalls).toBe(Number(count));
});

Then(/^I should see "([^"]*)" next to the "([^"]*)" field$/, async function (message: string, field: string) {
  await expect(this.page.locator(`div:has(> #${field})`)).toContainText(message);
});
