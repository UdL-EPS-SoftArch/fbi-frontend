import { randomUUID } from 'node:crypto';
import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import { API, createAdminResource, createOfficialDraft } from '../support/admin-api.mjs';

type DraftFixture = {
  subject: string;
  title: string;
  uri: string;
};

declare module '@cucumber/cucumber' {
  interface World {
    officialDraft: DraftFixture;
  }
}

Given(
  /^an? (complete|incomplete) official draft (with|without) a recorded review$/,
  { timeout: 30_000 },
  async function (content: string, review: string) {
    const request = this.page.request as APIRequestContext;
    const suffix = randomUUID();
    const subjectName = `Publication subject ${suffix}`;
    const title = `Official publication ${suffix}`;
    const subject = await createAdminResource(request, '/subjects', { name: subjectName });
    const test = await createOfficialDraft(request, subject.uri, title, content === 'incomplete');
    if (review === 'with') await createAdminResource(request, '/test-validations', { test: test.uri });
    this.officialDraft = { subject: subjectName, title, uri: test.uri };
  },
);

function officialTest(page: Page, draft: DraftFixture) {
  return page.getByRole('article', { name: draft.title, exact: true });
}

function publicationWarning(page: Page) {
  return page.getByRole('dialog', { name: 'Publish an unreviewed test?' });
}

When("I open the official draft's subject", async function () {
  await this.page.getByRole('link', { name: this.officialDraft.subject, exact: true }).click();
  await expect(officialTest(this.page, this.officialDraft)).toBeVisible();
});

When('I publish the official test', async function () {
  await officialTest(this.page, this.officialDraft).getByRole('button', { name: 'Publish', exact: true }).click();
});

Then('I should see the unreviewed publication warning', async function () {
  const warning = publicationWarning(this.page);
  await expect(warning).toBeVisible();
  await expect(warning.getByText('This test has no recorded review.', { exact: false })).toBeVisible();
  const bounds = await warning.boundingBox();
  const viewport = this.page.viewportSize()!;
  expect(bounds?.x).toBeGreaterThanOrEqual(0);
  expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(viewport.width);
});

When('I cancel official publication', async function () {
  await publicationWarning(this.page).getByRole('button', { name: 'Cancel', exact: true }).click();
});

When('I confirm official publication', async function () {
  await publicationWarning(this.page).getByRole('button', { name: 'Publish', exact: true }).press('Enter');
});

Then('the unreviewed publication warning should be closed', async function () {
  await expect(publicationWarning(this.page)).toHaveCount(0);
});

Then('the publish button should have focus', async function () {
  await expect(officialTest(this.page, this.officialDraft).getByRole('button', { name: 'Publish', exact: true })).toBeFocused();
});

Then('there should be no private publication option', async function () {
  const scope = publicationWarning(this.page).or(officialTest(this.page, this.officialDraft));
  await expect(scope.getByText('Private', { exact: true })).toHaveCount(0);
  await expect(scope.getByRole('combobox')).toHaveCount(0);
});

Then('the official test should be {string}', async function (status: string) {
  const card = officialTest(this.page, this.officialDraft);
  await expect(card.getByText(status, { exact: true })).toBeVisible();
  if (status === 'Published') {
    await expect(card.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0);
  }
});

Then('the official publication checklist should show:', async function (rules: DataTable) {
  const checklist = officialTest(this.page, this.officialDraft)
    .getByRole('region', { name: 'Publication checklist' });
  await expect(checklist).toBeVisible();
  await expect(checklist.getByRole('listitem')).toHaveText(rules.raw().flat());
});

Then(/^the official test should be (in|absent from) the public catalog$/, async function (visibility: string) {
  const { title, uri } = this.officialDraft;
  const response = await this.page.request.get(`${API}/tests/search/catalog`, { params: { text: title } });
  expect(response.status(), await response.text()).toBe(200);
  const catalog = await response.json();
  const tests: { uri: string; status: string; isPublic: boolean }[] = catalog._embedded?.tests ?? [];
  if (visibility === 'in') {
    expect(tests).toContainEqual(expect.objectContaining({ uri, status: 'PUBLISHED', isPublic: true }));
  } else {
    expect(tests).not.toContainEqual(expect.objectContaining({ uri }));
  }
});
