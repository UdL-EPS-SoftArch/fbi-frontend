import { randomUUID } from 'node:crypto';
import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext } from 'playwright';
import { adminApiRequest, createAdminResource, createCustomTest, studentApiRequest } from '../support/admin-api.mjs';

const APP = 'http://localhost:3000';

async function attemptCounts(request: APIRequestContext, official: boolean, test: string) {
  const authorApi = official ? adminApiRequest : studentApiRequest;
  const [history, attempts] = await Promise.all([
    authorApi(request, '/testAttempts/search/myHistory'),
    adminApiRequest(request, `/testAttempts/search/findByTest?test=${encodeURIComponent(test)}`),
  ]);
  return { history: (await history.json()).page.totalElements, attempts: (await attempts.json()).page.totalElements };
}

declare module '@cucumber/cucumber' {
  interface World {
    previewDraft: { test: string; subject: string; official: boolean; editor: string; counts: Awaited<ReturnType<typeof attemptCounts>> };
  }
}

Given(/^I open the (custom|official) editor for an? (gradable|incomplete) preview draft$/, { timeout: 30_000 }, async function (kind: string, quality: string) {
  const request = this.page.request;
  const official = kind === 'official';
  const incomplete = quality === 'incomplete';
  const subject = await createAdminResource(request, '/subjects', { name: `Preview ${randomUUID()}` });
  const title = 'Astronomy practice';
  const test = official
    ? await createAdminResource(request, '/tests', { title, subject: subject.uri, testType: 'OFFICIAL', year: 2026 })
    : await createCustomTest(request, subject.uri, title);
  const api = official ? adminApiRequest : studentApiRequest;
  const fixtures = [
    { questionText: 'Which planet is closest to the Sun?', right: 'Mercury', wrong: 'Venus', score: 2 },
    { questionText: 'Does Mars have two moons?', right: incomplete ? 'Yes' : 'Yes 2', wrong: incomplete ? 'No' : 'No 2', score: 3 },
    { questionText: 'Does Saturn have rings?', right: 'Yes', wrong: 'No', score: 5 },
  ];
  for (const [index, fixture] of fixtures.entries()) {
    const { questionText, score, right, wrong } = fixture;
    const question = await (await api(request, '/questions', 'POST', { test: test.uri, questionText, score })).json();
    await api(request, '/answerOptions', 'POST', { question: question.uri, optionText: right, isCorrect: !incomplete || index !== 2 });
    if (!incomplete || index !== 1) {
      await api(request, '/answerOptions', 'POST', { question: question.uri, optionText: wrong, isCorrect: false });
    }
  }
  const id = test.uri.split('/').at(-1);
  const editor = `${APP}${official ? '/admin/official-tests' : '/my-tests'}/${id}/edit`;
  this.previewDraft = { test: test.uri, subject: subject.uri, official, editor, counts: await attemptCounts(request, official, test.uri) };
  expect(this.previewDraft.counts.attempts).toBe(0);
  await this.page.goto(editor);
});

When('I open Preview from the editor', async function () {
  await this.page.getByRole('link', { name: 'Preview', exact: true }).click();
  await expect(this.page).toHaveURL(new RegExp(`/my-tests/${this.previewDraft.test.split('/').at(-1)}/preview$`));
});

Then('I see the Preview banner', async function () {
  await expect(this.page.getByRole('region', { name: 'Preview', exact: true })).toBeVisible();
});

Then('the preview result shows {int} points', async function (points: number) {
  await expect(this.page.getByRole('heading', { name: 'Preview result' })).toBeVisible();
  await expect(this.page.getByText(`${points} points`, { exact: true })).toBeVisible();
  await expect(this.page.getByRole('region', { name: 'Preview', exact: true })).toBeVisible();
});

Then('the preview leaves history and test attempts unchanged', async function () {
  const { test, official, counts } = this.previewDraft;
  expect(await attemptCounts(this.page.request, official, test)).toEqual(counts);
});

Then('only questions 2 and 3 are marked incomplete in the question list', async function () {
  const questions = this.page.getByRole('navigation', { name: 'Questions', exact: true });
  await expect(questions.getByRole('button', { name: /incomplete/i })).toHaveCount(2);
  for (const number of [2, 3]) {
    await expect(questions.getByRole('button', { name: new RegExp(`^Question ${number},.*incomplete`, 'i') })).toBeVisible();
  }
});

Then('the current question is marked incomplete', async function () {
  await expect(this.page.getByRole('region', { name: /^Question \d+ of \d+$/ }).getByText('Incomplete question', { exact: true })).toBeVisible();
});

When('I leave the preview', async function () {
  await this.page.getByRole('link', { name: 'Back to editor', exact: true }).click();
});

Then('I am back in the same editor', async function () {
  await expect(this.page).toHaveURL(this.previewDraft.editor);
  await expect(this.page.getByRole('link', { name: 'Preview', exact: true })).toBeVisible();
});
