import { randomUUID } from 'node:crypto';
import { Given, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import {
  adminApiRequest, createAdminResource, createCustomTest, createOfficialDraft, createStudentAttempt, studentApiRequest,
} from '../support/admin-api.mjs';

type ProfileFixture = { badge: string; subject: string; customTitle: string; customTest: string };

declare module '@cucumber/cucumber' {
  interface World {
    profileFixture: ProfileFixture;
  }
}

const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

/*
 * A submitted official test gives "demo" a global and a subject position and, through a badge for
 * completing one official test, a visible badge. The custom test is published and public.
 */
Given('"demo" has a public profile with a badge, a ranking position and a published custom test',
  { timeout: 60_000 }, async function () {
    const request = this.page.request as APIRequestContext;
    const suffix = randomUUID();
    const badge = `Profile badge ${suffix}`;
    await createAdminResource(request, '/badges', {
      name: badge, description: 'Complete an official test', isActive: true,
      requirementType: 'OFFICIAL_TESTS_COMPLETED', requirementValue: 1,
    });
    const subject = `Profile subject ${suffix}`;
    const subjectResource = await createAdminResource(request, '/subjects', { name: subject });
    const official = await createOfficialDraft(request, subjectResource.uri, `Profile official ${suffix}`);
    await adminApiRequest(request, `${official.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
    await createStudentAttempt(request, official.uri, {
      question: official.questions[0], selectedOption: official.optionsByQuestion[0][0],
    });
    const customTitle = `Profile custom ${suffix}`;
    const custom = await createCustomTest(request, subjectResource.uri, customTitle, { published: true });
    this.profileFixture = { badge, subject, customTitle, customTest: new URL(custom.uri, 'http://localhost').pathname };
  });

Then('the profile should show the badge', async function () {
  await expect(section(this.page, 'Badges').getByText(this.profileFixture.badge, { exact: true })).toBeVisible();
});

Then('the profile should show the global and subject positions', async function () {
  const positions = section(this.page, 'Leaderboard positions');
  await expect(positions.getByRole('listitem').filter({ hasText: /^#\d+\s*Global$/ })).toHaveCount(1);
  await expect(positions.getByRole('listitem').filter({ hasText: this.profileFixture.subject })).toContainText(/#\d+/);
});

Then('the profile should link to the published custom test', async function () {
  const link = section(this.page, 'Published tests').getByRole('link', { name: this.profileFixture.customTitle, exact: true });
  await expect(link).toHaveAttribute('href', this.profileFixture.customTest);
});

Then('the profile should not show the email, attempts or results', async function () {
  const demo = await (await studentApiRequest(this.page.request, '/identity')).json();
  const main = this.page.getByRole('main');
  await expect(main).toBeVisible();
  if (demo.email) await expect(main).not.toContainText(demo.email);
  await expect(main).not.toContainText(/attempt|score|result/i);
  expect(await this.page.content()).not.toContain('/testAttempts/');
});
