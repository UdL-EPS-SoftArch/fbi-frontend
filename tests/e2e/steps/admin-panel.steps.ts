import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import { adminApiRequest, createAdminResource, createOfficialDraft } from '../support/admin-api.mjs';

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Administration' });
const counter = 'pending-count';

When('I open Administration from the main navigation', async function () {
  await this.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Administration', exact: true }).click();
});

Then('the administration sidebar should link to:', async function (table: DataTable) {
  const response = await adminApiRequest(this.page.request, '/');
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

async function resolveReport(request: APIRequestContext, uri: string) {
  await adminApiRequest(request, uri, 'PATCH', { status: 'IN_REVIEW' });
  await adminApiRequest(request, uri, 'PATCH', { status: 'RESOLVED', resolutionComment: 'Fixed in the test fixture.' });
}

Given('there are open and closed reports about content and the platform', { timeout: 30_000 }, async function () {
  const request = this.page.request as APIRequestContext;
  const stamp = Date.now();
  const subject = await createAdminResource(request, '/subjects', { name: `Admin E2E ${stamp}` });
  const reportedTest = await createOfficialDraft(request, subject.uri, `Reported test ${stamp}`);
  const questionTest = await createOfficialDraft(request, subject.uri, `Reported question test ${stamp}`);
  for (const test of [reportedTest, questionTest]) {
    await adminApiRequest(request, `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  }

  const createReport = (reason: string, relations = {}) =>
    createAdminResource(request, '/reports', { reason, ...relations });

  const resolved = await createReport('INCORRECT', { test: reportedTest.uri });
  await resolveReport(request, resolved.uri);
  await createReport('INCORRECT', { test: reportedTest.uri });
  const inReview = await createReport('INCORRECT', { question: questionTest.questions[0] });
  const platform = await createReport('BUG');
  const dismissed = await createReport('OTHER');

  await adminApiRequest(request, inReview.uri, 'PATCH', { status: 'IN_REVIEW' });
  await adminApiRequest(request, dismissed.uri, 'PATCH', {
    status: 'DISMISSED', resolutionComment: 'No action required for this test fixture.',
  });
  this.platformReportUri = platform.uri;
});

When('the last open platform problem is resolved', async function () {
  await resolveReport(this.page.request, this.platformReportUri);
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
