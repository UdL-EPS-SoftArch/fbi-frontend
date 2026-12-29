import { After, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const API = 'http://localhost:8080';
const basic = (user: string, password: string) => `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`;
const EDITABLE = ['username', 'fullName', 'bio', 'profilePicture'];

Given('I watch the profile requests', async function () {
  this.profileBodies = [];
  this.page.on('request', (request: { url(): string; method(): string; postDataJSON(): object }) => {
    if (request.method() === 'PATCH' && /\/users\/\d+$/.test(request.url())) this.profileBodies.push(request.postDataJSON());
  });
});

When(/^I save the profile with the full name "([^"]*)" and the bio "([^"]*)"$/, async function (name: string, bio: string) {
  await this.page.getByLabel('Full name').fill(name);
  await this.page.getByLabel('Bio').fill(bio);
  await this.page.getByRole('button', { name: 'Save changes' }).click();
});

When(/^I change the username to "([^"]*)"$/, async function (username: string) {
  await this.page.getByLabel('Username').fill(username);
  await this.page.getByRole('button', { name: 'Save changes' }).click();
});

When(/^I choose the avatar "([^"]*)"$/, async function (file: string) {
  const big = file === 'huge.png';
  await this.page.getByLabel('Avatar').setInputFiles({
    name: file,
    mimeType: big ? 'image/png' : 'image/gif',
    buffer: Buffer.alloc(big ? 2 * 1024 * 1024 + 1 : 16, 1),
  });
});

Then('the profile request only contained editable fields', async function () {
  expect(this.profileBodies.length).toBeGreaterThan(0);
  for (const body of this.profileBodies) {
    for (const field of Object.keys(body)) expect(EDITABLE).toContain(field);
  }
});

Then('no profile request was sent', async function () {
  expect(this.profileBodies).toHaveLength(0);
});

Then(/^the "([^"]*)" field should contain "([^"]*)"$/, async function (label: string, value: string) {
  await expect(this.page.getByLabel(label, { exact: true })).toHaveValue(value);
});

// Other features log in as "demo": its name, full name and bio go back to the original ones.
After({ tags: '@restores-profile' }, async function () {
  for (const username of ['demo-renamed', 'demo']) {
    const headers = { Authorization: basic(username, 'password'), Accept: 'application/hal+json' };
    const identity = await this.page.request.get(`${API}/identity`, { headers }).catch(() => null);
    if (!identity?.ok()) continue;
    const { uri } = await identity.json();
    await this.page.request.patch(`${API}${uri}`, {
      headers: { ...headers, 'Content-Type': 'application/json' },
      data: { username: 'demo', fullName: null, bio: null },
    }).catch(() => undefined);
    return;
  }
});
