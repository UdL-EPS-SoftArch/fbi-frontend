import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext } from 'playwright';
import { adminApiRequest, studentApiRequest } from '../support/admin-api.mjs';

async function reviewMetrics(request: APIRequestContext, subject: string) {
  const subjectParam = encodeURIComponent(subject);
  const responses = await Promise.all([
    adminApiRequest(request, '/leaderboards/search/findByLeaderboardTypeOrderByRankAsc?type=GLOBAL&size=100'),
    adminApiRequest(request, `/leaderboards/search/findBySubjectOrderByRankAsc?subject=${subjectParam}&size=100`),
    adminApiRequest(request, `/testAttempts/search/studentParticipation?subject=${subjectParam}`),
    studentApiRequest(request, '/testAttempts/search/myHistory'),
  ]);
  return Promise.all(responses.map(response => response.json()));
}

declare module '@cucumber/cucumber' {
  interface World {
    reviewMetrics: Awaited<ReturnType<typeof reviewMetrics>>;
  }
}

Given('I remember the review metrics', async function () {
  this.reviewMetrics = await reviewMetrics(this.page.request, this.previewDraft.subject);
});

When('I open Preview from Validate', async function () {
  const panel = this.page.getByRole('tabpanel', { name: 'Validate', exact: true });
  await panel.getByRole('link', { name: 'Preview', exact: true }).click();
  await expect(this.page).toHaveURL(new RegExp(`/my-tests/${this.previewDraft.test.split('/').at(-1)}/preview$`));
});

Then('the editor shows the recorded validation by {string}', async function (reviewer: string) {
  const header = this.page.getByRole('heading', { name: 'Edit official test' }).locator('..');
  await expect(header.getByText(`Validated by ${reviewer} on`, { exact: false })).toBeVisible();

  const test = await (await adminApiRequest(this.page.request, this.previewDraft.test)).json();
  expect(test.validatedBy).toBe(reviewer);
  const date = new Date(test.validatedAt);
  expect(Number.isNaN(date.getTime())).toBe(false);
  await expect(header.locator('time')).toHaveAttribute('datetime', test.validatedAt);
  await expect(header.locator('time')).toHaveText(new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC',
  }).format(date));
});

Then('the review metrics have not changed', async function () {
  expect(await reviewMetrics(this.page.request, this.previewDraft.subject)).toEqual(this.reviewMetrics);
});

Then('the validation badge is cleared after saving', async function () {
  await expect(this.page.getByText('Changes saved.', { exact: true })).toBeVisible();
  await expect(this.page.getByText(/^Validated by /)).toHaveCount(0);
  const test = await (await adminApiRequest(this.page.request, this.previewDraft.test)).json();
  expect(test.validatedBy).toBeNull();
  expect(test.validatedAt).toBeNull();
});

Then('the editor has no validation badge', async function () {
  await expect(this.page.getByRole('heading', { name: 'Edit official test' })).toBeVisible();
  await expect(this.page.getByText(/^Validated by /)).toHaveCount(0);
});
