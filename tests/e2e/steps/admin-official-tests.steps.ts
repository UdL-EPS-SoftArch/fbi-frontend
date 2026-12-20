import { randomUUID } from 'node:crypto';
import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { APIRequestContext, Page, Route } from 'playwright';
import { API, adminApiRequest, createAdminResource, createOfficialDraft, createStudentAttempt, studentApiRequest } from '../support/admin-api.mjs';

type OfficialTestFixture = {
  subject: string;
  title: string;
  uri: string;
};

type EditableQuestion = {
  uri: string;
  options: { label: string; uri: string }[];
};

declare module '@cucumber/cucumber' {
  interface World {
    officialTestFixture: OfficialTestFixture & { questions: string[] };
    editableQuestion: EditableQuestion;
    officialTestAttempts: { uri: string; score: number }[];
  }
}

async function seedOfficialTest(request: APIRequestContext, incomplete = false) {
  const suffix = randomUUID();
  const subjectName = `Official test subject ${suffix}`;
  const title = `Official test ${suffix}`;
  const subject = await createAdminResource(request, '/subjects', { name: subjectName });
  const test = await createOfficialDraft(request, subject.uri, title, incomplete);
  return { ...test, subject: subjectName, title };
}

Given(
  /^an? (complete|incomplete) official draft (with|without) a recorded review$/,
  { timeout: 30_000 },
  async function (content: string, review: string) {
    const request = this.page.request as APIRequestContext;
    const test = await seedOfficialTest(request, content === 'incomplete');
    if (review === 'with') await createAdminResource(request, '/test-validations', { test: test.uri });
    this.officialTestFixture = test;
  },
);

function officialTest(page: Page, fixture: OfficialTestFixture) {
  return page.getByRole('article', { name: fixture.title, exact: true });
}

function publicationWarning(page: Page) {
  return page.getByRole('dialog', { name: 'Publish an unreviewed test?' });
}

When(/^I open the official (?:draft|test)'s subject$/, async function () {
  await this.page.getByRole('link', { name: this.officialTestFixture.subject, exact: true }).click();
  await expect(officialTest(this.page, this.officialTestFixture)).toBeVisible();
});

When('I publish the official test', async function () {
  await officialTest(this.page, this.officialTestFixture).getByRole('button', { name: 'Publish', exact: true }).click();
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
  await expect(officialTest(this.page, this.officialTestFixture).getByRole('button', { name: 'Publish', exact: true })).toBeFocused();
});

Then('there should be no private publication option', async function () {
  const scope = publicationWarning(this.page).or(officialTest(this.page, this.officialTestFixture));
  await expect(scope.getByText('Private', { exact: true })).toHaveCount(0);
  await expect(scope.getByRole('combobox')).toHaveCount(0);
});

Then('the official test should be {string}', async function (status: string) {
  const card = officialTest(this.page, this.officialTestFixture);
  await expect(card.getByText(status, { exact: true })).toBeVisible();
  if (status === 'Published') {
    await expect(card.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0);
  }
});

Then('the official publication checklist should show:', async function (rules: DataTable) {
  const checklist = officialTest(this.page, this.officialTestFixture)
    .getByRole('region', { name: 'Publication checklist' });
  await expect(checklist).toBeVisible();
  await expect(checklist.getByRole('listitem')).toHaveText(rules.raw().flat());
});

Then(/^the official test should be (in|absent from) the public catalog$/, async function (visibility: string) {
  const { title, uri } = this.officialTestFixture;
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

Given(
  'a published official test with {int} submitted attempts and {int} in progress',
  { timeout: 30_000 },
  async function (submitted: number, inProgress: number) {
    const request = this.page.request as APIRequestContext;
    const test = await seedOfficialTest(request);
    await adminApiRequest(request, `${test.uri}?confirmed=true`, 'PATCH', { status: 'PUBLISHED', isPublic: true });
    const [question] = test.questions;
    const [[firstOption, secondOption]] = test.optionsByQuestion;
    this.officialTestAttempts = [];
    for (let attempt = 0; attempt < submitted; attempt++) {
      const saved = await createStudentAttempt(request, test.uri, { question, selectedOption: firstOption });
      this.officialTestAttempts.push({ uri: saved.uri, score: saved.score });
    }
    for (let attempt = 0; attempt < inProgress; attempt++) {
      await createStudentAttempt(request, test.uri);
    }

    this.officialTestFixture = test;
    this.editableQuestion = {
      uri: question,
      options: [
        { label: 'First option', uri: firstOption },
        { label: 'Second option', uri: secondOption },
      ],
    };
  },
);

Given('I use a desktop screen', async function () {
  await this.page.setViewportSize({ width: 1280, height: 800 });
});

function officialTestEditor(page: Page) {
  return page.getByRole('form', { name: 'Edit official test', exact: true });
}

function firstQuestion(page: Page) {
  return officialTestEditor(page).getByRole('group', { name: 'Publication question 1', exact: true });
}

function officialEditConfirmation(page: Page) {
  return page.getByRole('dialog', { name: 'Save changes to this official test?', exact: true });
}

function submittedAttemptsWarning(count: number) {
  return `${count} submitted attempts: their scores won't change. For changes to answers or scoring, withdraw this test and publish a new one`;
}

When('I edit the official test', async function () {
  const edit = officialTest(this.page, this.officialTestFixture).getByRole('link', { name: 'Edit', exact: true });
  await expect(edit).toBeVisible();
  await edit.click();
  await expect(officialTestEditor(this.page)).toBeVisible();
});

When('I open the official test editor directly', async function () {
  const id = this.officialTestFixture.uri.split('/').at(-1);
  await this.page.goto(`http://localhost:3000/admin/official-tests/${id}/edit`);
});

Then('the submitted official attempts keep their saved scores', async function () {
  expect(this.officialTestAttempts.length).toBeGreaterThan(0);
  for (const { uri, score } of this.officialTestAttempts) {
    const response = await studentApiRequest(this.page.request, uri);
    expect(await response.json()).toMatchObject({ status: 'SUBMITTED', score });
  }
});

Then('the editor should warn about {int} submitted attempts', async function (count: number) {
  await expect(officialTestEditor(this.page).getByText(submittedAttemptsWarning(count), { exact: true })).toBeVisible();
});

Then('I should see no submitted attempts warning', async function () {
  await expect(officialTestEditor(this.page).getByText(/^\d+ submitted attempts?:/)).toHaveCount(0);
});

When('I change the official test title to {string}', async function (title: string) {
  await officialTestEditor(this.page).getByRole('textbox', { name: 'Title', exact: true }).fill(title);
});

Then('the editor should show the official test title {string}', async function (title: string) {
  await expect(officialTestEditor(this.page).getByRole('textbox', { name: 'Title', exact: true })).toHaveValue(title);
});

type GradingField = 'score' | 'correct answer';

When(/^I change the first question's "(score|correct answer)" to "([^"]+)"$/,
  async function (field: GradingField, value: string) {
    const question = firstQuestion(this.page);
    if (field === 'score') {
      const score = question.getByRole('spinbutton', { name: 'Score', exact: true });
      await score.fill('');
      await score.fill(value);
      await expect(score).toHaveValue(value);
    } else {
      await question.getByRole('radio', { name: value, exact: true }).click();
    }
  },
);

When('I save the official test edits', async function () {
  await officialTestEditor(this.page).getByRole('button', { name: 'Save changes', exact: true }).click();
});

Then('the official edit confirmation should warn about {int} submitted attempts', async function (count: number) {
  const dialog = officialEditConfirmation(this.page);
  await expect(dialog.getByText(submittedAttemptsWarning(count), { exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeInViewport();
  await expect(dialog.getByRole('button', { name: 'Save changes', exact: true })).toBeInViewport();
});

When('I cancel the official test edits', async function () {
  await officialEditConfirmation(this.page).getByRole('button', { name: 'Cancel', exact: true }).click();
});

When('I confirm the official test edits', async function () {
  await officialEditConfirmation(this.page).getByRole('button', { name: 'Save changes', exact: true }).click();
});

Then('I should see no official edit confirmation', async function () {
  await expect(this.page.getByRole('dialog')).toHaveCount(0);
});

Then(/^the first question's saved "(score|correct answer)" should be "([^"]+)"$/,
  async function (field: GradingField, value: string) {
    const request = this.page.request as APIRequestContext;
    const { uri, options }: EditableQuestion = this.editableQuestion;
    if (field === 'score') {
      await expect.poll(async () => {
        const response = await adminApiRequest(request, uri);
        return (await response.json()).score;
      }).toBe(Number(value));
    } else {
      await expect.poll(async () => {
        const correctness = await Promise.all(options.map(async (option) => {
          const response = await adminApiRequest(request, `${option.uri}?projection=answerKey`);
          return (await response.json()).isCorrect;
        }));
        return options.filter((_, index) => correctness[index]).map(option => option.label);
      }).toEqual([value]);
    }
  },
);

Then(/^the first question's "(score|correct answer)" should be "([^"]+)" in the editor$/,
  async function (field: GradingField, value: string) {
    const question = firstQuestion(this.page);
    if (field === 'score') {
      await expect(question.getByRole('spinbutton', { name: 'Score', exact: true })).toHaveValue(value);
    } else {
      await expect(question.getByRole('radio', { name: value, exact: true })).toBeChecked();
    }
  },
);

Given("another edit sets the first question's score to {int} while my save receives {int}", async function (score: number, status: number) {
  const { uri } = this.editableQuestion;
  const questionUrl = new URL(uri, API);
  await this.page.route(
    (url: URL) => url.port === questionUrl.port && url.pathname === questionUrl.pathname,
    async (route: Route) => {
      const method = route.request().method();
      const headers = {
        'access-control-allow-origin': 'http://localhost:3000',
        'access-control-allow-credentials': 'true',
        'access-control-allow-headers': 'authorization, content-type, accept, if-match',
        'access-control-allow-methods': 'GET, PATCH, OPTIONS',
      };
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
      if (method !== 'PATCH') return route.continue();
      await adminApiRequest(this.page.request, uri, 'PATCH', { score });
      if (status === 409) {
        return route.fulfill({ status, headers, json: { status, message: 'Conflict' } });
      }
      const response = await route.fetch();
      expect(response.status(), await response.text()).toBe(status);
      return route.fulfill({ response });
    },
  );
});
