import { expect } from '@playwright/test';

export const API = 'http://127.0.0.1:8080';
const adminAuth = `Basic ${Buffer.from('admin:password').toString('base64')}`;
const studentAuth = `Basic ${Buffer.from('demo:password').toString('base64')}`;

/**
 * @param {import('playwright').APIRequestContext} request
 * @param {string} authorization
 * @param {string} path
 * @param {string} method
 * @param {object} [data]
 */
async function apiRequest(request, authorization, path, method, data) {
  const response = await request.fetch(new URL(path, API).toString(), {
    method,
    headers: { authorization, accept: 'application/hal+json' },
    data,
  });
  expect(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`).toBeTruthy();
  return response;
}

/**
 * @param {import('playwright').APIRequestContext} request
 * @param {string} path
 * @param {string} [method]
 * @param {object} [data]
 */
export function adminApiRequest(request, path, method = 'GET', data) {
  return apiRequest(request, adminAuth, path, method, data);
}

/**
 * @param {import('playwright').APIRequestContext} request
 * @param {string} path
 * @param {object} data
 * @returns {Promise<{ uri: string }>}
 */
export async function createAdminResource(request, path, data) {
  return (await adminApiRequest(request, path, 'POST', data)).json();
}

/**
 * @param {import('playwright').APIRequestContext} request
 * @param {string} subject
 * @param {string} title
 */
export async function createOfficialDraft(request, subject, title, incomplete = false) {
  const test = await createAdminResource(request, '/tests', { title, subject, testType: 'OFFICIAL', year: 2026 });
  const questions = [];
  const optionsByQuestion = [];

  for (let number = 1; number <= 5; number++) {
    const question = await createAdminResource(request, '/questions', {
      test: test.uri, questionText: `Publication question ${number}`, score: 1,
    });
    questions.push(question.uri);
    const invalid = incomplete && number === 1;
    const firstOption = await createAdminResource(request, '/answerOptions', {
      question: question.uri, optionText: 'First option', isCorrect: !invalid,
    });
    const options = [firstOption.uri];
    if (!invalid) {
      const secondOption = await createAdminResource(request, '/answerOptions', {
        question: question.uri, optionText: 'Second option', isCorrect: false,
      });
      options.push(secondOption.uri);
    }
    optionsByQuestion.push(options);
  }

  return { uri: test.uri, questions, optionsByQuestion };
}

/**
 * @param {import('playwright').APIRequestContext} request
 * @param {string} test
 * @param {{ question: string, selectedOption: string }} [answer]
 */
export async function createStudentAttempt(request, test, answer) {
  const started = await apiRequest(request, studentAuth, '/testAttempts', 'POST', { test });
  if (!answer) return;

  const attempt = started.headers().location;
  expect(attempt, 'The test attempt should have a Location header').toBeTruthy();
  await apiRequest(request, studentAuth, '/answerAttempts', 'POST', { attempt, ...answer });
  const submission = await apiRequest(request, studentAuth, attempt, 'PATCH', { status: 'SUBMITTED' });
  expect((await submission.json()).status).toBe('SUBMITTED');
}
