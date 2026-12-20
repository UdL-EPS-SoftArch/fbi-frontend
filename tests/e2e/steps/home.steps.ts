import { randomUUID } from 'node:crypto';
import { Given, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import { adminApiRequest, createAdminResource, createOfficialDraft, createStudentAttempt } from '../support/admin-api.mjs';

type HomeTest = { uri: string; title: string; subject: string };

declare module '@cucumber/cucumber' {
  interface World {
    homeTest: HomeTest;
  }
}

// Links are looked up in the page content only: the navigation bar has its own "Log in" link.
const main = (page: Page) => page.getByRole('main');
const featured = (page: Page) => page.getByRole('region', { name: 'Featured tests' });
const topFive = (page: Page) => page.getByRole('list', { name: 'Top 5 of the global leaderboard' });

/*
 * A submitted attempt on a public official test puts "demo" in the global leaderboard. The test is also
 * chosen as featured, so it shows on the home page whatever attempts other scenarios have left.
 */
Given(/^"demo" has submitted a featured official test$/, { timeout: 30_000 }, async function () {
  const request = this.page.request as APIRequestContext;
  const suffix = randomUUID();
  const subject = `Home subject ${suffix}`;
  const title = `Home test ${suffix}`;
  const subjectResource = await createAdminResource(request, '/subjects', { name: subject });
  const test = await createOfficialDraft(request, subjectResource.uri, title);
  await adminApiRequest(request, `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  await createStudentAttempt(request, test.uri, {
    question: test.questions[0], selectedOption: test.optionsByQuestion[0][0],
  });
  const id = Number(new URL(test.uri, 'http://localhost').pathname.split('/').pop());
  await createAdminResource(request, '/featured-test-selections', { testIds: [id] });
  this.homeTest = { uri: test.uri, title, subject };
});

Then(/^I should see the featured test with its subject and the type "([^"]*)"$/, async function (type: string) {
  const card = featured(this.page).getByRole('listitem').filter({ hasText: this.homeTest.title });
  await expect(card).toContainText(this.homeTest.subject);
  await expect(card).toContainText(type);
});

Then('the featured test should link to its detail page', async function () {
  const link = featured(this.page).getByRole('link', { name: new RegExp(this.homeTest.title) });
  await expect(link).toHaveAttribute('href', new URL(this.homeTest.uri, 'http://localhost').pathname);
});

Then(/^the leaderboard summary should show "([^"]*)" with a position and a score$/, async function (username: string) {
  const entry = topFive(this.page).getByRole('listitem').filter({ hasText: username });
  await expect(entry).toHaveCount(1);
  await expect(entry).toContainText(/#\d+/);
  await expect(entry).toContainText(/\d+ pts/);
});

Then(/^the leaderboard summary should show at most (\d+) entries$/, async function (max: string) {
  expect(await topFive(this.page).getByRole('listitem').count()).toBeLessThanOrEqual(Number(max));
});

Then(/^the link "([^"]*)" should lead to "([^"]*)"$/, async function (name: string, href: string) {
  await expect(main(this.page).getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
});

Then(/^I should not see the link "([^"]*)"$/, async function (name: string) {
  await expect(main(this.page).getByRole('link', { name, exact: true })).toHaveCount(0);
});
