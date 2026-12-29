import { randomUUID } from 'node:crypto';
import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Dialog, Page } from 'playwright';
import { createAdminResource, createCustomTest, createStudentAttempt, studentApiRequest } from '../support/admin-api.mjs';

const APP = 'http://localhost:3000';
const updatedTitle = 'Updated custom test';
const updatedDescription = 'Updated description for this custom test.';

type Fixture = {
  title: string;
  uri: string;
  subjectUri: string;
  newSubject: { name: string; uri: string };
};

type SavedAttempt = { uri: string; score: number };

declare module '@cucumber/cucumber' {
  interface World {
    customTestFixture: Fixture;
    customTestAttempts: SavedAttempt[];
  }
}

async function seedCustomTest(request: APIRequestContext, published = false, studentAuthor = true) {
  const suffix = randomUUID();
  const subject = await createAdminResource(request, '/subjects', { name: `Original subject ${suffix}` });
  const newSubjectName = `New subject ${suffix}`;
  const newSubject = await createAdminResource(request, '/subjects', { name: newSubjectName });
  const title = `Custom test ${suffix}`;
  const test = await createCustomTest(request, subject.uri, title, { published, studentAuthor });
  return { ...test, title, subjectUri: subject.uri, newSubject: { name: newSubjectName, uri: newSubject.uri } };
}

function editor(page: Page) {
  return page.getByRole('form', { name: 'Edit custom test', exact: true });
}

Given('my custom test is a draft', async function () {
  this.customTestFixture = await seedCustomTest(this.page.request);
});

Given('someone else has published a custom test', { timeout: 30_000 }, async function () {
  this.customTestFixture = await seedCustomTest(this.page.request, true, false);
});

Given('my published custom test has {int} submitted attempts and {int} in progress', { timeout: 30_000 },
  async function (submitted: number, inProgress: number) {
    const test = await seedCustomTest(this.page.request, true);
    this.customTestFixture = test;
    this.customTestAttempts = [];
    for (let index = 0; index < submitted; index++) {
      const saved = await createStudentAttempt(this.page.request, test.uri, {
        question: test.questions[0],
        selectedOption: test.optionsByQuestion[0][index % 2],
      });
      expect(typeof saved.score).toBe('number');
      this.customTestAttempts.push({ uri: saved.uri, score: saved.score });
    }
    for (let index = 0; index < inProgress; index++) {
      await createStudentAttempt(this.page.request, test.uri);
    }
  },
);

When("I open the custom test's detail page", async function () {
  await this.page.goto(`${APP}${this.customTestFixture.uri}`);
  await expect(this.page.getByRole('heading', { name: this.customTestFixture.title, exact: true })).toBeVisible();
});

When('I open the custom test from its subject page', async function () {
  const { subjectUri, title } = this.customTestFixture;
  await this.page.goto(`${APP}${subjectUri}`);
  await this.page.getByRole('link', { name: title, exact: true }).click();
  await expect(this.page.getByRole('heading', { name: title, exact: true })).toBeVisible();
});

When('I edit the custom test', async function () {
  await this.page.getByRole('link', { name: 'Edit', exact: true }).click();
  await expect(editor(this.page)).toBeVisible();
});

When('I open the custom test editor directly', async function () {
  await this.page.goto(`${APP}/my-tests/${this.customTestFixture.uri.split('/').at(-1)}/edit`);
});

Then('the custom test editor fits on the screen without an attempts warning', async function () {
  await expect(editor(this.page)).toBeVisible();
  await expect(editor(this.page).getByText(/past scores won't change/)).toHaveCount(0);
  expect(await this.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    this.page.viewportSize()!.width,
  );
});

When("I change the custom test's title, description and subject", async function () {
  const form = editor(this.page);
  await form.getByLabel('Title', { exact: true }).fill(updatedTitle);
  await form.getByLabel('Description', { exact: true }).fill(updatedDescription);
  await form.getByLabel('Subject', { exact: true }).selectOption(this.customTestFixture.newSubject.uri);
});

Then('the custom test detail shows the updated title, description and subject', async function () {
  const main = this.page.getByRole('main');
  await expect(main.getByRole('heading', { name: updatedTitle, exact: true })).toBeVisible();
  await expect(main.getByText(updatedDescription, { exact: true })).toBeVisible();
  await expect(main.getByText(this.customTestFixture.newSubject.name, { exact: true })).toBeVisible();
});

Then('the submitted attempts keep their saved scores', async function () {
  for (const attempt of this.customTestAttempts) {
    const response = await studentApiRequest(this.page.request, attempt.uri);
    expect(await response.json()).toMatchObject({ status: 'SUBMITTED', score: attempt.score });
  }
});

Then('the custom test detail has no edit controls', async function () {
  await expect(this.page.getByRole('link', { name: 'Edit', exact: true })).toHaveCount(0);
  await expect(this.page.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
});

When('I clear the custom test title', async function () {
  const title = editor(this.page).getByLabel('Title', { exact: true });
  await expect(title).toHaveValue(this.customTestFixture.title);
  await title.fill('');
});

Then('the publication checklist shows {string} and links to the Title field', async function (message: string) {
  const checklist = this.page.getByRole('region', { name: 'Publication checklist', exact: true });
  const title = editor(this.page).getByLabel('Title', { exact: true });
  await checklist.getByRole('link', { name: message, exact: true }).click();
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await expect(title).toHaveValue('');
});

Then('the custom test editor shows the original title', async function () {
  await expect(editor(this.page).getByLabel('Title', { exact: true })).toHaveValue(this.customTestFixture.title);
});

When('I enter the draft description {string}', async function (description: string) {
  const field = editor(this.page).getByLabel('Description', { exact: true });
  await field.click();
  await field.fill(description);
});

Then('the draft description is {string}', async function (description: string) {
  await expect(editor(this.page).getByLabel('Description', { exact: true })).toHaveValue(description);
});

Then('I see the draft save confirmation', async function () {
  await expect(editor(this.page).getByRole('status')).toHaveText('Draft saved.');
});

When('I reopen my draft from My tests', async function () {
  const card = this.page.getByRole('listitem').filter({
    has: this.page.getByRole('heading', { name: this.customTestFixture.title, exact: true }),
  });
  await expect(card.getByRole('status')).toHaveText('Draft');
  await card.getByRole('link', { name: 'Edit', exact: true }).click();
  await expect(editor(this.page)).toBeVisible();
});

async function dismissBeforeUnload(page: Page, navigate: () => Promise<unknown>) {
  const dialog = page.waitForEvent('dialog', { timeout: 5_000 }).then(async (event: Dialog) => {
    await event.dismiss();
    expect(event.type()).toBe('beforeunload');
  });
  await Promise.all([dialog, navigate()]);
  await expect(editor(page)).toBeVisible();
}

Then('the browser warns me before reloading the draft', async function () {
  await dismissBeforeUnload(this.page, () => this.page.evaluate(() => {
    window.setTimeout(() => window.location.reload(), 0);
  }));
});

Then('the browser warns me before going back', async function () {
  await dismissBeforeUnload(this.page, () => this.page.evaluate(() => {
    window.setTimeout(() => window.history.back(), 0);
  }));
});

Then('the browser warns me before leaving for My tests', async function () {
  const link = this.page.getByRole('navigation', { name: 'Main', exact: true })
    .getByRole('link', { name: 'My tests', exact: true });
  await dismissBeforeUnload(this.page, () => link.click({ noWaitAfter: true }));
});

When('I sign out of the draft editing session', async function () {
  const menu = this.page.getByRole('button', { name: 'Open menu', exact: true });
  if (await menu.isVisible()) await menu.click();
  await this.page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(this.page).toHaveURL(`${APP}/`);
});

Then('the My tests page opens', async function () {
  await expect(this.page).toHaveURL(`${APP}/my-tests`);
  await expect(this.page.getByRole('heading', { name: 'My tests', exact: true })).toBeVisible();
});

Then('the custom test editor shows the updated title, description and subject', async function () {
  const form = editor(this.page);
  await expect(form.getByLabel('Title', { exact: true })).toHaveValue(updatedTitle);
  await expect(form.getByLabel('Description', { exact: true })).toHaveValue(updatedDescription);
  await expect(form.getByLabel('Subject', { exact: true })).toHaveValue(this.customTestFixture.newSubject.uri);
});

Then('my custom test has the badge {string}', async function (badge: string) {
  const card = this.page.getByRole('list', { name: 'My custom tests', exact: true }).getByRole('listitem').filter({
    has: this.page.getByRole('heading', { name: this.customTestFixture.title, exact: true }),
  });
  await expect(card.getByRole('status')).toHaveText(badge);
});

Then('the custom test detail shows {string} as its author', async function (username: string) {
  const main = this.page.getByRole('main');
  await expect(main.getByText('Published', { exact: true })).toBeVisible();
  const author = main.getByRole('region', { name: 'Test details', exact: true })
    .locator('dt').filter({ hasText: /^Author$/ }).locator('..').locator('dd');
  await expect(author).toHaveText(username);
});

When('I search the catalog for my custom test', async function () {
  const query = new URLSearchParams({ q: this.customTestFixture.title });
  await this.page.goto(`${APP}/tests?${query}`);
  await expect(this.page.getByRole('heading', { name: 'Test catalog', exact: true })).toBeVisible();
});

Then(/^my custom test is (visible|absent) in the catalog$/, async function (visibility: string) {
  const title = this.page.getByRole('list', { name: 'Tests', exact: true })
    .getByRole('heading', { name: this.customTestFixture.title, exact: true });
  if (visibility === 'visible') {
    await expect(title).toBeVisible();
  } else {
    await expect(this.page.getByText('No tests match', { exact: true })).toBeVisible();
    await expect(title).toHaveCount(0);
  }
});

function visibilitySwitch(page: Page, title: string) {
  return page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    .getByRole('switch', { name: 'Test visibility', exact: true });
}

Then('the visibility switch explains private access', async function () {
  const control = visibilitySwitch(this.page, this.customTestFixture.title);
  await expect(control).toHaveAccessibleDescription(/private.*signed-in users.*link/i);
  await expect(control).toBeChecked();
});

When('I change my custom test visibility to {string}', async function (visibility: string) {
  const control = visibilitySwitch(this.page, this.customTestFixture.title);
  await expect(control).toBeEnabled();
  await control.click();
  await expect(control).toBeChecked({ checked: visibility === 'Public' });
  await expect(control).toBeEnabled();
});

Then(/^my custom test is (absent from|visible in) public listings$/, { timeout: 45_000 }, async function (visibility: string) {
  const { title, subjectUri } = this.customTestFixture;
  const subjectId = subjectUri.split('/').at(-1);
  const visitor = await this.browser.newPage();
  try {
    const visible = visibility === 'visible in';
    const listings = [
      { url: `/tests?subject=${subjectId}`, heading: 'Test catalog', role: 'heading' as const },
      { url: `/tests?q=${encodeURIComponent(title)}`, heading: 'Test catalog', role: 'heading' as const },
      { url: subjectUri, heading: 'Published tests', role: 'link' as const },
      { url: '/profiles/demo', heading: 'Published tests', role: 'link' as const },
    ];
    for (const { url, heading, role } of listings) {
      await visitor.goto(`${APP}${url}`);
      await expect(visitor.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      const test = visitor.getByRole(role, { name: title, exact: true });
      if (visible) await expect(test).toBeVisible();
      else await expect(test).toHaveCount(0);
    }
  } finally {
    await visitor.close();
  }
});
