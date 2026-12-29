import { Given, When, Then, DataTable, IWorld } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const APP = 'http://localhost:3000';
const COOKIE = 'MYAPP_AUTH';

const mainNavigation = (world: IWorld) => world.page.getByRole('navigation', { name: 'Main' });
const footer = (world: IWorld) => world.page.getByRole('contentinfo');
const menuButton = (world: IWorld) => world.page.getByRole('button', { name: /^(Open|Close) menu$/ });
const labels = (table: DataTable): string[] => table.raw().flat();

Then('the main navigation should show:', async function (table: DataTable) {
  for (const label of labels(table)) {
    await expect(mainNavigation(this).getByRole('link', { name: label, exact: true })).toBeVisible();
  }
});

// Waits for the session to be restored first, so that a link which is merely not there yet does not pass.
Then('the main navigation should not show:', async function (table: DataTable) {
  await expect(this.page.getByRole('link', { name: 'Login', exact: true })
    .or(this.page.getByRole('button', { name: 'Log out' }))).toBeVisible();
  for (const label of labels(table)) {
    await expect(mainNavigation(this).getByRole('link', { name: label, exact: true })).toHaveCount(0);
  }
});

Then('the footer should show:', async function (table: DataTable) {
  for (const label of labels(table)) {
    await expect(footer(this).getByRole('link', { name: label, exact: true })).toBeVisible();
  }
});

When('I reload the page', async function () {
  await this.page.reload();
});

Then(/^I should be logged in as "([^"]*)"$/, async function (username: string) {
  await expect(this.page.getByRole('banner').getByRole('link', { name: username, exact: true })).toBeVisible();
  await expect(this.page.getByRole('button', { name: 'Log out' })).toBeVisible();
});

Given(/^I have stored the credentials "([^"]*)" and "([^"]*)"$/, async function (username: string, password: string) {
  const value = encodeURIComponent(`Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`);
  await this.page.context().addCookies([{ name: COOKIE, value, url: APP }]);
});

Then('I should be shown as a visitor', async function () {
  await expect(this.page.getByRole('link', { name: 'Login', exact: true })).toBeVisible();
  await expect(this.page.getByRole('button', { name: 'Log out' })).toHaveCount(0);
});

Then('the stored credentials should be cleared', async function () {
  const cookies = await this.page.context().cookies(APP);
  expect(cookies.find((cookie: { name: string }) => cookie.name === COOKIE)).toBeUndefined();
});

Given('I use a phone screen', async function () {
  await this.page.setViewportSize({ width: 375, height: 812 });
});

Then('the main navigation should be collapsed', async function () {
  await expect(mainNavigation(this)).toBeHidden();
  await expect(menuButton(this)).toHaveAttribute('aria-expanded', 'false');
});

When('I open the menu with the keyboard', async function () {
  await menuButton(this).focus();
  await this.page.keyboard.press('Enter');
});

When('I press Escape', async function () {
  await this.page.keyboard.press('Escape');
});

Then('the menu button should have the focus', async function () {
  await expect(menuButton(this)).toBeFocused();
});
