import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from 'playwright';
import { createCustomTest, createStudentAttempt } from '../support/admin-api.mjs';

const APP = 'http://localhost:3000';
import { API } from '../support/admin-api.mjs';
const QUESTIONS = 5;

type OfficialTest = { uri: string; questions: { uri: string; right: string; wrong: string }[] };
type Fixture = { subject: string; tests: OfficialTest[]; attempts: string[] };

async function api(request: APIRequestContext, username: string, path: string, method = 'GET', data?: object) {
  const response = await request.fetch(new URL(path, API).toString(), {
    method,
    headers: {
      authorization: `Basic ${Buffer.from(`${username}:password`).toString('base64')}`,
      accept: 'application/hal+json',
    },
    data,
  });
  expect(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`).toBeTruthy();
  const text = await response.text();
  return { body: text ? JSON.parse(text) : {}, location: response.headers().location };
}

/** A published official test of five 1-point questions, each with a right and a wrong option. */
async function createOfficialTest(request: APIRequestContext, subject: string, title: string): Promise<OfficialTest> {
  const { body: test } = await api(request, 'admin', '/tests', 'POST', { title, testType: 'OFFICIAL', year: 2026, subject });
  const questions = [];
  for (let number = 1; number <= QUESTIONS; number++) {
    const { body: question } = await api(request, 'admin', '/questions', 'POST', {
      questionText: `${title} question ${number}`, score: 1, test: test.uri,
    });
    const option = async (optionText: string, isCorrect: boolean, orderIndex: number) =>
      (await api(request, 'admin', '/answerOptions', 'POST', { optionText, isCorrect, orderIndex, question: question.uri })).body.uri as string;
    questions.push({ uri: question.uri, right: await option('Right', true, 1), wrong: await option('Wrong', false, 2) });
  }
  // Not validated: publishing it needs the confirmation.
  await api(request, 'admin', `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  return { uri: test.uri, questions };
}

/** Submits an attempt that answers the first `correct` questions right and leaves the rest blank. */
async function submitAttempt(request: APIRequestContext, username: string, test: OfficialTest, correct: number) {
  const { location: attempt } = await api(request, username, '/testAttempts', 'POST', { test: test.uri });
  expect(attempt, 'The test attempt should have a Location header').toBeTruthy();
  for (const question of test.questions.slice(0, correct)) {
    await api(request, username, '/answerAttempts', 'POST', { attempt, question: question.uri, selectedOption: question.right });
  }
  const { body: saved } = await api(request, username, attempt!, 'PATCH', { status: 'SUBMITTED' });
  expect(saved.status).toBe('SUBMITTED');
  return new URL(attempt!).pathname;
}

// Cucumber's World carries the scenario's fixture.
const fixture = (world: object) => (world as { leaderboard: Fixture }).leaderboard;
// The test the student scored 2 on.
const second = (world: object) => fixture(world).tests[1].uri;

Given('the student has submitted two official tests of a new subject, scoring 1 and 2', { timeout: 60_000 }, async function () {
  const request: APIRequestContext = this.page.request;
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const { body: subject } = await api(request, 'admin', '/subjects', 'POST', { name: `Ranking subject ${stamp}` });
  const tests = [
    await createOfficialTest(request, subject.uri, `Ranking test A ${stamp}`),
    await createOfficialTest(request, subject.uri, `Ranking test B ${stamp}`),
  ];
  const attempts = [await submitAttempt(request, 'demo', tests[0], 1), await submitAttempt(request, 'demo', tests[1], 2)];
  this.leaderboard = { subject: subject.uri, tests, attempts } satisfies Fixture;
});

Given('an administrator has submitted one of those tests', async function () {
  await submitAttempt(this.page.request, 'admin', fixture(this).tests[0], QUESTIONS);
});

Given('the student has submitted a custom test of that subject', { timeout: 60_000 }, async function () {
  const request: APIRequestContext = this.page.request;
  const custom = await createCustomTest(request, fixture(this).subject, `Ranking practice ${Date.now()}`, { published: true });
  await createStudentAttempt(request, custom.uri, { question: custom.questions[0], selectedOption: custom.optionsByQuestion[0][0] });
});

When('an administrator withdraws the test where the student scored 2', async function () {
  await api(this.page.request, 'admin', `${second(this)}?confirmed=true`, 'PATCH', { status: 'WITHDRAWN' });
});

When('an administrator publishes that test again', async function () {
  await api(this.page.request, 'admin', `${second(this)}?confirmed=true`, 'PATCH', { status: 'PUBLISHED' });
});

When('I open the leaderboard of that subject', async function () {
  await this.page.goto(`${APP}${fixture(this).subject}/leaderboard`);
});

When("I open the result of the student's attempt on that test", async function () {
  await this.page.goto(`${APP}${fixture(this).attempts[1].replace('/testAttempts/', '/attempts/')}`);
});

const rows = (page: Page) => page.getByRole('table').getByRole('row').filter({ has: page.getByRole('rowheader') });

Then(/^"([^"]*)" should have a subject score of (\d+)$/, async function (username: string, points: number) {
  const score = String(points);
  const page: Page = this.page;
  const row = rows(page).filter({ has: page.getByRole('rowheader', { name: username, exact: true }) });
  await expect(row.getByRole('cell').last()).toHaveText(score);
});

Then(/^the leaderboard should only list "([^"]*)" with a subject score of (\d+)$/, async function (username: string, points: number) {
  const score = String(points);
  const page: Page = this.page;
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).getByRole('rowheader')).toHaveText(username);
  await expect(rows(page).getByRole('cell').last()).toHaveText(score);
});
