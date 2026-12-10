import { Given, When, Then, DataTable, IWorld } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Route } from 'playwright';

const dialog = (world: IWorld) => world.page.getByRole('dialog');
const dialogButton = (world: IWorld, name: string) => dialog(world).getByRole('button', { name, exact: true });

Given('I open the components page', async function () {
  await this.page.goto('http://localhost:3000/dev/components');
  // The components are interactive only once React has taken over the page.
  await this.page.waitForFunction(() => {
    const button = document.querySelector('button');
    return button !== null && Object.keys(button).some(key => key.startsWith('__reactFiber'));
  });
});

// Delays the browser's calls to the backend (port 8080) for one path, then lets them through.
Given(/^the backend is slow to answer "([^"]*)"$/, async function (path: string) {
  await this.page.route((url: URL) => url.port === '8080' && url.pathname === path, async (route: Route) => {
    await new Promise(resolve => setTimeout(resolve, 2000));
    await route.continue();
  });
});

When(/^I press the button "([^"]*)" with the keyboard$/, async function (name: string) {
  await this.page.getByRole('button', { name, exact: true }).focus();
  await this.page.keyboard.press('Enter');
});

When(/^I focus the button "([^"]*)"$/, async function (name: string) {
  await this.page.getByRole('button', { name, exact: true }).focus();
});

Then(/^the button "([^"]*)" should have the focus$/, async function (name: string) {
  await expect(this.page.getByRole('button', { name, exact: true })).toBeFocused();
});

Then(/^I should see the dialog "([^"]*)"$/, async function (title: string) {
  await expect(this.page.getByRole('dialog', { name: title })).toBeVisible();
});

Then(/^the dialog should mention "([^"]*)"$/, async function (text: string) {
  await expect(dialog(this)).toContainText(text);
});

Then('the dialog should be closed', async function () {
  await expect(dialog(this)).toHaveCount(0);
});

When(/^I double-click "([^"]*)" in the dialog$/, async function (name: string) {
  await dialogButton(this, name).dblclick();
});

When(/^I click "([^"]*)" in the dialog$/, async function (name: string) {
  await dialogButton(this, name).click();
});

When(/^I type "([^"]*)" in the dialog$/, async function (text: string) {
  await dialog(this).getByRole('textbox').fill(text);
});

Then(/^"([^"]*)" in the dialog should be (disabled|enabled)$/, async function (name: string, state: string) {
  const button = dialogButton(this, name);
  if (state === 'disabled') await expect(button).toBeDisabled();
  else await expect(button).toBeEnabled();
});

// Cucumber passes a regex group like (\d+) as a number, hence the String(...) below.
Then(/^the confirmations should be (\d+)$/, async function (count: number) {
  // The demo confirmation takes a moment; this also waits for any (wrong) second call.
  await expect(this.page.getByTestId('confirm-count')).toHaveText(String(count));
  await this.page.waitForTimeout(600);
  await expect(this.page.getByTestId('confirm-count')).toHaveText(String(count));
});

Then(/^I should see the empty state "([^"]*)"$/, async function (title: string) {
  await expect(this.page.getByRole('region', { name: title })).toBeVisible();
});

Then(/^the current page should be (\d+)$/, async function (page: number) {
  await expect(this.page.getByTestId('current-page')).toHaveText(String(page));
});

Then(/^"([^"]*)" should be unavailable$/, async function (label: string) {
  await expect(this.page.getByRole('navigation', { name: 'Pagination' }).getByText(label)).toHaveAttribute('aria-disabled', 'true');
});

When(/^I activate the link "([^"]*)" with the keyboard$/, async function (name: string) {
  await this.page.getByRole('link', { name, exact: true }).focus();
  await this.page.keyboard.press('Enter');
});

Then(/^the link "([^"]*)" should be the current page$/, async function (name: string) {
  await expect(this.page.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
});

Then('I should see the status badges:', async function (table: DataTable) {
  for (const label of table.raw().flat()) {
    await expect(this.page.getByText(label, { exact: true }).first()).toBeVisible();
  }
});

Then(/^the loading placeholder "([^"]*)" should be announced$/, async function (label: string) {
  const status = this.page.getByRole('status').filter({ hasText: label });
  await expect(status).toHaveAttribute('aria-busy', 'true');
});

When(/^I choose "([^"]*)" in the "([^"]*)" select with the keyboard$/, async function (option: string, label: string) {
  await this.page.getByLabel(label).focus();
  await this.page.keyboard.press('Enter');
  await this.page.getByRole('option', { name: option }).focus();
  await this.page.keyboard.press('Enter');
});

When(/^I check "([^"]*)" with the keyboard$/, async function (label: string) {
  await this.page.getByRole('checkbox', { name: label }).focus();
  await this.page.keyboard.press('Space');
});

// Arrow keys move between the options; Space selects the focused one.
When(/^I select the previous radio option from "([^"]*)"$/, async function (label: string) {
  await this.page.getByRole('radio', { name: label }).focus();
  await this.page.keyboard.press('ArrowUp');
  // The focus moves asynchronously; Space has to go to the new option.
  await expect(this.page.getByRole('radio', { name: label })).not.toBeFocused();
  await this.page.keyboard.press('Space');
});

Then(/^the selection should be "([^"]*)"$/, async function (text: string) {
  await expect(this.page.getByTestId('selection')).toHaveText(text);
});

When(/^I move to the next tab from "([^"]*)"$/, async function (label: string) {
  await this.page.getByRole('tab', { name: label }).focus();
  await this.page.keyboard.press('ArrowRight');
});

Then(/^I should see "([^"]*)"$/, async function (text: string) {
  await expect(this.page.getByText(text, { exact: true })).toBeVisible();
});

Then(/^I should see the tooltip "([^"]*)"$/, async function (text: string) {
  await expect(this.page.getByRole('tooltip').filter({ hasText: text })).toBeVisible();
});

When(/^I choose "([^"]*)" in the "([^"]*)" menu with the keyboard$/, async function (item: string, menu: string) {
  await this.page.getByRole('button', { name: menu, exact: true }).focus();
  await this.page.keyboard.press('Enter');
  await this.page.getByRole('menuitem', { name: item }).focus();
  await this.page.keyboard.press('Enter');
});

Then(/^I should see the toast "([^"]*)"$/, async function (text: string) {
  await expect(this.page.locator('[data-sonner-toast]').filter({ hasText: text })).toBeVisible();
});
