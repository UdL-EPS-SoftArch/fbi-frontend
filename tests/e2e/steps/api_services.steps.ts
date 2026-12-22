import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext } from 'playwright';

import { API } from '../support/admin-api.mjs';
const SUBJECT_NAME = 'E2E HAL subject';
const TEST_TITLE = 'E2E HAL test';

const headers = (username: string) => ({
  accept: 'application/hal+json',
  authorization: `Basic ${Buffer.from(`${username}:password`).toString('base64')}`,
});

Given('the student has a test linked to a subject', async function () {
  const request: APIRequestContext = this.page.request;
  const subjects = await request.get(`${API}/subjects/search/findByName`, {
    headers: headers('admin'),
    params: { name: SUBJECT_NAME },
  });
  await expect(subjects).toBeOK();
  let subject = (await subjects.json())._embedded?.subjects?.[0]?.uri;

  if (!subject) {
    const created = await request.post(`${API}/subjects`, {
      headers: headers('admin'),
      data: { name: SUBJECT_NAME },
    });
    await expect(created).toBeOK();
    subject = (await created.json()).uri;
  }
  expect(subject, 'HAL subject URI').toBeTruthy();

  const tests = await request.get(`${API}/tests/search/findBySubject`, {
    headers: headers('demo'),
    params: { subject },
  });
  await expect(tests).toBeOK();
  const existing = (await tests.json())._embedded?.tests ?? [];
  if (existing.some((test: { title: string }) => test.title === TEST_TITLE)) return;

  const created = await request.post(`${API}/tests`, {
    headers: headers('demo'),
    data: { title: TEST_TITLE, testType: 'CUSTOM', subject },
  });
  await expect(created).toBeOK();
});

When('I open the API check page', async function () {
  await this.page.goto('http://localhost:3000/dev/api-check');
});

Then(/^the "([^"]*)" check should be OK$/, async function (label: string) {
  const item = this.page.getByTestId('api-check').filter({ hasText: label });
  await expect(item).toContainText('OK');
  await expect(item).not.toContainText('FAILED');
});

Then('the HAL checks should show a subject and a linked test', async function () {
  const checks = this.page.getByTestId('api-check');
  await expect(checks.filter({ hasText: 'Subjects service' })).toContainText(/\([1-9]\d* items on page /);
  await expect(checks.filter({ hasText: 'Tests service' })).toContainText(/\([1-9]\d* items\)/);
  await expect(checks.filter({ hasText: 'Test subject link' }))
    .toContainText(/\(subject (?!undefined\)|null\))\S[^\n]*\)/);
});
