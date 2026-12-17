import { Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';
import { adminApiRequest, studentApiRequest } from '../support/admin-api.mjs';

const APP = 'http://localhost:3000';

const earnedCard = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Earned badges' }).getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });

const visibilitySwitch = (page: Page, name: string) =>
  earnedCard(page, name).getByRole('switch', { name: `Show ${name} on my profile` });

async function setVisibility(page: Page, name: string, visible: boolean) {
  const toggle = visibilitySwitch(page, name);
  await expect(toggle).toHaveAttribute('aria-checked', String(!visible));
  await toggle.click();
  // Enabled again once the server answered.
  await expect(toggle).toBeEnabled();
}

When('I hide the new badge from my profile', async function () {
  await setVisibility(this.page, this.earnedBadge.name, false);
});

When('I show the new badge on my profile', async function () {
  await setVisibility(this.page, this.earnedBadge.name, true);
});

Then('the new badge should be shown on my profile', async function () {
  const name = this.earnedBadge.name;
  await expect(visibilitySwitch(this.page, name)).toHaveAttribute('aria-checked', 'true');
  await expect(visibilitySwitch(this.page, name)).toBeEnabled();
  await expect(earnedCard(this.page, name).getByText('Hidden', { exact: true })).toHaveCount(0);
});

Then(/^visitors should (not )?see the new badge on the public profile of "([^"]*)"$/,
  async function (not: string | undefined, username: string) {
    // A visitor has no session: a fresh browser context.
    const context = await this.page.context().browser()!.newContext();
    try {
      const visitor = await context.newPage();
      await visitor.goto(`${APP}/profiles/${username}`);
      await expect(visitor.getByRole('heading', { name: username, level: 1 })).toBeVisible();
      await expect(visitor.getByText(this.earnedBadge.name, { exact: true })).toHaveCount(not ? 0 : 1);
    } finally {
      await context.close();
    }
  });

When('an administrator removes the new badge from the student', async function () {
  const response = await studentApiRequest(this.page.request, '/userBadges/search/findMine?projection=myBadge&size=200');
  const mine = (await response.json())._embedded?.userBadges ?? [];
  const earned = mine.find((badge: { name: string }) => badge.name === this.earnedBadge.name);
  expect(earned, 'the student has the new badge').toBeTruthy();
  const uri = new URL(earned._links.self.href.replace(/\{[^}]*}$/, '')).pathname;
  const removed = await adminApiRequest(this.page.request, uri, 'DELETE');
  expect(removed.ok(), `DELETE ${uri}: ${removed.status()}`).toBeTruthy();
});

Then('I should see an error for the new badge', async function () {
  await expect(earnedCard(this.page, this.earnedBadge.name).getByRole('alert')).toContainText('no longer yours');
});
