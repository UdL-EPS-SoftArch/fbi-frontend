import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';

const API = 'http://127.0.0.1:8080';
const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Administration' });
const counter = 'pending-count';

async function apiRequest(
  request: APIRequestContext,
  path: string,
  method = 'GET',
  data?: object,
) {
  const response = await request.fetch(new URL(path, API).toString(), {
    method,
    headers: {
      authorization: `Basic ${Buffer.from('admin:password').toString('base64')}`,
      accept: 'application/hal+json',
    },
    data,
  });
  expect(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`).toBeTruthy();
  return response;
}

When('I open Administration from the main navigation', async function () {
  await this.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Administration', exact: true }).click();
});

Then('the administration sidebar should link to:', async function (table: DataTable) {
  const response = await apiRequest(this.page.request, '/');
  const root = await response.json();
  const hasAuditLog = Boolean(root._links?.auditEntries);
  if (process.env.E2E_EXPECT_AUDIT_LOG === '1') expect(hasAuditLog).toBe(true);

  const links = table.raw();
  if (hasAuditLog) links.push(['Audit log', '/admin/audit-log']);

  const sidebarLinks = sidebar(this.page).getByRole('link');
  await expect(sidebarLinks).toHaveCount(links.length);
  for (const [index, [name, path]] of links.entries()) {
    await expect(sidebarLinks.nth(index)).toBeVisible();
    await expect(sidebarLinks.nth(index)).toHaveAccessibleName(name);
    await expect(sidebarLinks.nth(index)).toHaveAttribute('href', path);
  }
});

When('I open {string} from the administration sidebar', async function (name: string) {
  await sidebar(this.page).getByRole('link', { name, exact: true }).click();
});

Then('the administration sidebar should fit on the screen', async function () {
  await expect(sidebar(this.page)).toBeVisible();
  expect(await this.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

Given('there are open and closed reports about content and the platform', async function () {
  const request = this.page.request as APIRequestContext;
  const stamp = Date.now();
  const subject = await (await apiRequest(request, '/subjects', 'POST', { name: `Admin E2E ${stamp}` })).json();
  const test = await (await apiRequest(request, '/tests', 'POST', {
    title: `Admin E2E test ${stamp}`, testType: 'OFFICIAL', year: 2026, subject: subject.uri,
  })).json();
  const question = await (await apiRequest(request, '/questions', 'POST', {
    questionText: 'Which planet is closest to the Sun?', score: 1, test: test.uri,
  })).json();

  const createReport = async (reason: string, relations = {}) => (
    await apiRequest(request, '/reports', 'POST', { reason, ...relations })
  ).json();

  await createReport('Test needs a correction', { test: test.uri });
  const inReview = await createReport('Question needs a correction', { test: test.uri, question: question.uri });
  const platform = await createReport('The platform is slow');
  const resolved = await createReport('Old content issue', { test: test.uri });
  const dismissed = await createReport('Old platform issue');

  await apiRequest(request, inReview.uri, 'PATCH', { status: 'IN_REVIEW' });
  await apiRequest(request, resolved.uri, 'PATCH', { status: 'RESOLVED' });
  await apiRequest(request, dismissed.uri, 'PATCH', { status: 'DISMISSED' });
  this.platformReportUri = platform.uri;
});

When('the last open platform problem is resolved', async function () {
  await apiRequest(this.page.request, this.platformReportUri, 'PATCH', { status: 'RESOLVED' });
});

Then('the administration sidebar should show no pending counters', async function () {
  await expect(sidebar(this.page)).toBeVisible();
  await expect(sidebar(this.page).getByTestId(counter)).toHaveCount(0);
});

Then('the administration sidebar should show only these pending counters:', async function (table: DataTable) {
  const navigation = sidebar(this.page);
  await expect(navigation.getByTestId(counter)).toHaveCount(table.raw().length);
  for (const [name, count] of table.raw()) {
    await expect(navigation.getByRole('link', { name }).getByTestId(counter)).toHaveText(count);
  }
});
