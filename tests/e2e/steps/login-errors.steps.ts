import { Given, When } from '@cucumber/cucumber';
import type { Route } from 'playwright';

const APP = 'http://localhost:3000';
const API = 'http://127.0.0.1:8080';

const CORS = {
  'access-control-allow-origin': APP,
  'access-control-allow-credentials': 'true',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'access-control-expose-headers': 'Retry-After',
};

// What `LoginFailureEntryPoint` of the backend answers for each reason a login can be refused.
const FAILURES: Record<string, { status: number; message: string; headers?: Record<string, string> }> = {
  TOO_MANY_LOGIN_ATTEMPTS: {
    status: 429,
    message: 'Too many failed login attempts, please try again in a few minutes',
    headers: { 'retry-after': '3' },
  },
  ACCOUNT_SUSPENDED: {
    status: 403,
    message: 'Your account is suspended, contact the administrators for more information',
  },
};

// A locked or suspended account cannot be made on demand, so the answer of the backend is simulated.
Given('the backend rejects the login with the code {string}', async function (code: string) {
  const { status, message, headers = {} } = FAILURES[code];
  await this.page.route((url: URL) => url.port === '8080' && url.pathname === '/identity', async (route: Route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    await route.fulfill({
      status,
      headers: { ...CORS, ...headers },
      contentType: 'application/json',
      body: JSON.stringify({ status, code, message }),
    });
  });
});

// New accounts start unverified, so a real registration gives a real account that cannot log in yet.
Given('a registered account whose email is not verified', async function () {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  this.unverified = { username: `unverified${id}`, email: `unverified${id}@sample.app`, password: 'secret-pass-1' };
  const response = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/hal+json' },
    body: JSON.stringify({ ...this.unverified, acceptTerms: true }),
  });
  if (response.status !== 201) throw new Error(`Could not register the account: ${response.status}`);
});

When('I log in with that account', async function () {
  await this.page.fill('#username', this.unverified.username);
  await this.page.fill('#password', this.unverified.password);
  await this.page.click('button[type="submit"]');
});

When('I ask for a new verification link', async function () {
  await this.page.getByLabel('Email for the new link').fill(this.unverified.email);
  await this.page.getByRole('button', { name: 'Resend link' }).click();
});

// The backend counts failed logins per identifier, even unknown ones (5 in 15 minutes lock it),
// so a fixed name would end up locked after a few runs.
When('I enter an unknown username and a wrong password', async function () {
  await this.page.fill('#username', `nobody${Date.now().toString(36)}`);
  await this.page.fill('#password', 'wrong-password');
  await this.page.click('button[type="submit"]');
});
