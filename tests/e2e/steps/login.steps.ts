import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Page } from 'playwright';

async function openLoginPage(page: Page) {
  await page.goto('http://localhost:3000/login');
}

async function submitLogin(page: Page, username: string, password: string) {
  await page.fill('#username', username);
  await page.fill('#password', password);
  await page.click('button[type="submit"]');
}

async function expectUserPage(page: Page, username: string) {
  await expect(page.locator('h1')).toContainText(username);
}

// After a login the visitor lands on the home page. The header is not checked: on a phone it is collapsed.
async function expectLoggedIn(page: Page) {
  await expect(page).toHaveURL('http://localhost:3000/');
}

async function loginAs(page: Page, username: string, password: string) {
  await openLoginPage(page);
  await submitLogin(page, username, password);
  await expectLoggedIn(page);
}

Given('I am logged in as a student', async function () {
  await loginAs(this.page, 'demo', 'password');
});

Given('I am logged in as an administrator', async function () {
  await loginAs(this.page, 'admin', 'password');
});

Given('I open the main page', async function () {
  await this.page.goto('http://localhost:3000');
});

When(/^I click the button "([^"]*)"$/, async function (buttonText: string) {
  await this.page.click(`text="${buttonText}"`);
});

Given('I open the login page', async function () {
  await openLoginPage(this.page);
});

When(/^I enter "([^"]*)" and "([^"]*)"$/, async function (username: string, password: string) {
  await submitLogin(this.page, username, password);
});

Then(/^I should see the user page for "([^"]*)"$/, async function (username: string) {
  await expectUserPage(this.page, username);
});
