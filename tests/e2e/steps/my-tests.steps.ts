import { randomUUID } from 'node:crypto';
import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Locator, Page } from 'playwright';
import {
  adminApiRequest, createAdminResource, createCustomTest, createOfficialDraft,
  createStudentAttempt, studentApiRequest,
} from '../support/admin-api.mjs';

type TestRow = { title: string; badge: string; attempts: number; updatedAt: string };
type MyTestsFixture = { rows: TestRow[]; subject: string; excludedTitles: string[] };

declare module '@cucumber/cucumber' {
  interface World {
    myTestsFixture: MyTestsFixture;
  }
}

function list(page: Page): Locator {
  return page.getByRole('list', { name: 'My custom tests', exact: true });
}

function row(page: Page, title: string): Locator {
  return list(page).getByRole('listitem').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

function filters(page: Page): Locator {
  return page.getByRole('navigation', { name: 'Filter by status' });
}

Given('I have custom tests in each My tests status', { timeout: 45_000 }, async function () {
  const request = this.page.request;
  const suffix = randomUUID().slice(0, 8);
  const subject = `My tests subject ${suffix}`;
  const { uri } = await createAdminResource(request, '/subjects', { name: subject });
  const draftTitle = `Draft practice ${suffix}`;
  const publicTitle = `Public practice ${suffix}`;
  const privateTitle = `Private practice ${suffix}`;
  const withdrawnTitle = `Withdrawn practice ${suffix}`;
  const otherTitle = `Another author's practice ${suffix}`;
  const officialTitle = `Official practice ${suffix}`;

  const draft = await createCustomTest(request, uri, draftTitle);
  const shared = await createCustomTest(request, uri, publicTitle, { published: true });
  const privateTest = await createCustomTest(request, uri, privateTitle, { published: true });
  const withdrawn = await createCustomTest(request, uri, withdrawnTitle, { published: true });
  await createCustomTest(request, uri, otherTitle, { published: true, studentAuthor: false });
  await createOfficialDraft(request, uri, officialTitle);
  await studentApiRequest(request, privateTest.uri, 'PATCH', { isPublic: false });

  await createStudentAttempt(request, shared.uri, {
    question: shared.questions[0], selectedOption: shared.optionsByQuestion[0][0],
  });
  await createStudentAttempt(request, shared.uri);
  await createStudentAttempt(request, withdrawn.uri, {
    question: withdrawn.questions[0], selectedOption: withdrawn.optionsByQuestion[0][0],
  });
  await adminApiRequest(request, `${withdrawn.uri}?confirmed=true`, 'PATCH', {
    status: 'WITHDRAWN', moderationReason: 'Removed during moderation review',
  });

  const rows = await Promise.all([
    { uri: draft.uri, title: draftTitle, badge: 'Draft', attempts: 0 },
    { uri: shared.uri, title: publicTitle, badge: 'Published · Public', attempts: 1 },
    { uri: privateTest.uri, title: privateTitle, badge: 'Published · Private', attempts: 0 },
    { uri: withdrawn.uri, title: withdrawnTitle, badge: 'Withdrawn', attempts: 1 },
  ].map(async ({ uri, ...expected }) => {
    const saved = await (await studentApiRequest(request, uri)).json();
    expect(typeof saved.updatedAt).toBe('string');
    return { ...expected, updatedAt: saved.updatedAt };
  }));
  this.myTestsFixture = { rows, subject, excludedTitles: [otherTitle, officialTitle] };
});

Then('My tests shows my custom tests with their subjects, badges, attempts and last modified dates', async function () {
  const page: Page = this.page;
  const { rows, subject, excludedTitles } = this.myTestsFixture;
  await expect(page.getByRole('heading', { name: 'My tests', exact: true })).toBeVisible();
  for (const test of rows) {
    const item = row(page, test.title);
    await expect(item.getByText(subject, { exact: true })).toBeVisible();
    await expect(item.getByRole('status')).toHaveText(test.badge);
    await expect(item.getByText(`Attempts: ${test.attempts}`, { exact: true })).toBeVisible();
    await expect(item.locator('time')).toBeVisible();
    await expect(item.locator('time')).toHaveAttribute('datetime', test.updatedAt);
    const displayedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
      .format(new Date(test.updatedAt));
    await expect(item.locator('time')).toHaveText(displayedDate);
  }
  for (const title of excludedTitles) await expect(row(page, title)).toHaveCount(0);
});

Then('the My tests list fits on the screen', async function () {
  await expect(list(this.page)).toBeVisible();
  expect(await this.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

When('I select the My tests status {string}', async function (status: string) {
  const filter = filters(this.page).getByRole('link', { name: status, exact: true });
  await filter.click();
  await expect(filter).toHaveAttribute('aria-current', 'page');
});

Then('My tests shows only {string} tests', async function (status: string) {
  const page: Page = this.page;
  for (const test of this.myTestsFixture.rows) {
    if (test.badge.startsWith(status)) await expect(row(page, test.title)).toBeVisible();
    else await expect(row(page, test.title)).toHaveCount(0);
  }
  const badges = await list(page).getByRole('status').allTextContents();
  const allowedBadges = status === 'Published' ? ['Published · Public', 'Published · Private'] : [status];
  expect(badges.every(badge => allowedBadges.includes(badge.trim()))).toBe(true);
});

Then('my withdrawn test shows {string} and keeps its submitted attempt count', async function (status: string) {
  const withdrawn = this.myTestsFixture.rows.find((test: TestRow) => test.badge === 'Withdrawn')!;
  const item = row(this.page, withdrawn.title);
  await expect(item.getByRole('status')).toHaveText(status);
  await expect(item.getByText(`Attempts: ${withdrawn.attempts}`, { exact: true })).toBeVisible();
});

Then('my withdrawn test offers no edit, publish or visibility action', async function () {
  const withdrawn = this.myTestsFixture.rows.find((test: TestRow) => test.badge === 'Withdrawn')!;
  const item = row(this.page, withdrawn.title);
  await expect(item).toBeVisible();
  await expect(item.getByRole('switch')).toHaveCount(0);
  const action = /edit|publish|visibility|make (public|private)/i;
  for (const role of ['button', 'link', 'combobox', 'menuitem', 'switch'] as const) {
    await expect(item.getByRole(role, { name: action })).toHaveCount(0);
  }
});

Then('My tests does not say I was notified about the withdrawal', async function () {
  await expect(this.page.getByRole('main')).not.toContainText(/notif(?:ied|ication)|\b(?:email|message)\b.*\bsent\b/i);
});
