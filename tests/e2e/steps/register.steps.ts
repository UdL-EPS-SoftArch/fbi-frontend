import { When, Then, IWorld } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Request } from 'playwright';

const USERS = (url: URL) => url.port === '8080' && url.pathname === '/users';

/** Remembers what the browser sends to `POST /users`, whatever answers it. */
function watchRegistrations(world: IWorld) {
  if (world.registrations) return;
  world.registrations = [];
  world.page.on('request', (request: Request) => {
    if (request.method() === 'POST' && USERS(new URL(request.url()))) world.registrations.push(request.postDataJSON());
  });
}

const unique = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

async function fill(world: IWorld, { username, email, password, confirmation, terms }: {
  username: string; email: string; password: string; confirmation: string; terms: boolean;
}) {
  watchRegistrations(world);
  const page = world.page;
  await page.getByLabel('Username', { exact: true }).fill(username);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(confirmation);
  if (terms) await page.getByRole('checkbox', { name: /I accept the Terms of Use/ }).check();
}

const newStudent = () => {
  const id = unique();
  return { username: `student${id}`, email: `student${id}@sample.app`, password: 'secret-pass-1', confirmation: 'secret-pass-1', terms: true };
};

When('I fill in the registration as a new student', async function () {
  await fill(this, newStudent());
});

When('I fill in the registration as a new student without accepting the terms', async function () {
  await fill(this, { ...newStudent(), terms: false });
});

When('I fill in the registration with the username {string} and a new email', async function (username: string) {
  await fill(this, { ...newStudent(), username });
});

When('I fill in the registration with a new username and the email {string}', async function (email: string) {
  await fill(this, { ...newStudent(), email });
});

When('I fill in the registration as a new student with the password {string} and the confirmation {string}',
  async function (password: string, confirmation: string) {
    await fill(this, { ...newStudent(), password, confirmation });
  });

When('I submit the registration form', async function () {
  await this.page.getByRole('button', { name: 'Register', exact: true }).click();
});

Then('the registration request should only have carried the username, email, password and terms', async function () {
  await expect.poll(() => this.registrations.length).toBe(1);
  expect(Object.keys(this.registrations[0]).sort()).toEqual(['acceptTerms', 'email', 'password', 'username']);
  expect(this.registrations[0].acceptTerms).toBe(true);
});

Then('no registration request should have been sent', async function () {
  // Let a request that was wrongly sent show up before concluding that none was.
  await this.page.waitForTimeout(500);
  expect(this.registrations).toEqual([]);
});
