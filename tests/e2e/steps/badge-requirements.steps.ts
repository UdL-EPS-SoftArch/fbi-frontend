import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';
import { createAdminResource } from '../support/admin-api.mjs';

/** The card of one badge in the "All badges" list. */
const badgeCard = (page: Page, name: string) =>
  page.getByRole('list', { name: 'All badges' }).getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });

Given(/^an active badge that requires (\d+) of "([^"]*)"$/, async function (value: string, type: string) {
  const name = `Goal ${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  await createAdminResource(this.page.request, '/badges', {
    name, description: 'A badge to aim for', iconUrl: '/globe.svg', isActive: true,
    requirementType: type, requirementValue: Number(value),
  });
  this.goalBadge = name;
});

When(/^I open the badges tab "([^"]*)"$/, async function (name: string) {
  await this.page.getByRole('navigation', { name: 'Badge views' }).getByRole('link', { name, exact: true }).click();
});

Then(/^that badge should show "([^"]*)" and my progress out of (\d+)$/, async function (requirement: string, value: string) {
  const card = badgeCard(this.page, this.goalBadge);
  await expect(card.getByText(requirement, { exact: true })).toBeVisible();
  await expect(card.getByText(new RegExp(`^Progress: \\d+ / ${value}$`))).toBeVisible();
  await expect(card.getByText('Earned', { exact: true })).toHaveCount(0);
});

Then(/^that badge should show "([^"]*)" without progress$/, async function (requirement: string) {
  const card = badgeCard(this.page, this.goalBadge);
  await expect(card.getByText(requirement, { exact: true })).toBeVisible();
  await expect(card.getByText(/^Progress:/)).toHaveCount(0);
});

/** Shared by the My badges and All badges lists ("Hidden", "Earned"). */
Then(/^the new badge should be marked "([^"]*)"$/, async function (label: string) {
  const card = this.page.getByRole('listitem')
    .filter({ has: this.page.getByRole('heading', { name: this.earnedBadge.name, exact: true }) });
  await expect(card.getByText(label, { exact: true })).toBeVisible();
  await expect(card.getByText(/^Progress:/)).toHaveCount(0);
});
