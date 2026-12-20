import { Given, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext } from 'playwright';
import {
  adminApiRequest, createAdminResource, createOfficialDraft, createStudentAttempt,
} from '../support/admin-api.mjs';

const ICON = '/globe.svg';
const DESCRIPTION = 'Complete an official test';

type EarnedBadge = { uri: string; name: string; earnedOn: string };

/** As src/app/me/badges/page.tsx shows the date the badge was earned. */
const earnedOn = (date: Date) =>
  new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);

Given('the student has earned a new badge', { timeout: 30_000 }, async function () {
  const request: APIRequestContext = this.page.request;
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const name = `Badge page ${suffix}`;
  const badge = await createAdminResource(request, '/badges', {
    name, description: DESCRIPTION, iconUrl: ICON, isActive: true,
    requirementType: 'OFFICIAL_TESTS_COMPLETED', requirementValue: 1,
  });
  // Badges are awarded when a test is submitted, so the student submits an official test after it exists.
  const subject = await createAdminResource(request, '/subjects', { name: `Badge subject ${suffix}` });
  const official = await createOfficialDraft(request, subject.uri, `Badge test ${suffix}`);
  await adminApiRequest(request, `${official.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  await createStudentAttempt(request, official.uri, {
    question: official.questions[0], selectedOption: official.optionsByQuestion[0][0],
  });
  const earned: EarnedBadge = { uri: badge.uri, name, earnedOn: earnedOn(new Date()) };
  this.earnedBadge = earned;
});

Given('an administrator has deactivated that badge', async function () {
  const badge: EarnedBadge = this.earnedBadge;
  await adminApiRequest(this.page.request, badge.uri, 'PATCH', { isActive: false });
});

Then('the new badge should be listed with its icon, description and the date it was earned', async function () {
  const badge: EarnedBadge = this.earnedBadge;
  const item = this.page.getByRole('list', { name: 'Earned badges' }).getByRole('listitem')
    .filter({ has: this.page.getByRole('heading', { name: badge.name, exact: true }) });
  await expect(item).toBeVisible();
  await expect(item.locator('img')).toHaveAttribute('src', ICON);
  await expect(item.getByText(DESCRIPTION, { exact: true })).toBeVisible();
  await expect(item.getByText(`Earned on ${badge.earnedOn}`, { exact: true })).toBeVisible();
});

Then(/^the empty state should link to "([^"]*)" at "([^"]*)"$/, async function (name: string, href: string) {
  const emptyState = this.page.getByRole('region', { name: 'No badges yet' });
  await expect(emptyState.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
});
