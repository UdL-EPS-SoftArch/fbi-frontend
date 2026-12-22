import { expect } from '@playwright/test';

export const API = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8080';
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
  return { ...test, ...await addPublicationQuestions(request, adminAuth, test.uri, incomplete) };
}

/** @param {import('playwright').APIRequestContext} request */
export async function createCustomTest(request, subject, title, { published = false, studentAuthor = true } = {}) {
  const auth = studentAuthor ? studentAuth : adminAuth;
  const test = await (await apiRequest(request, auth, '/tests', 'POST', { title, subject, testType: 'CUSTOM' })).json();
  if (!published) return test;

  const content = await addPublicationQuestions(request, auth, test.uri);
  await apiRequest(request, auth, test.uri, 'PATCH', { status: 'PUBLISHED', isPublic: true });
  return { ...test, ...content };
}

export function addStudentPublicationQuestions(request, test) {
  return addPublicationQuestions(request, studentAuth, test);
}

async function addPublicationQuestions(request, auth, test, incomplete = false) {
  const questions = [];
  const optionsByQuestion = [];
  const create = async (path, data) => (await apiRequest(request, auth, path, 'POST', data)).json();

  for (let number = 1; number <= 5; number++) {
    const question = await create('/questions', { test, questionText: `Publication question ${number}`, score: 1 });
    questions.push(question.uri);
    const invalid = incomplete && number === 1;
    const firstOption = await create('/answerOptions', {
      question: question.uri, optionText: 'First option', isCorrect: !invalid,
    });
    const options = [firstOption.uri];
    if (!invalid) {
      const secondOption = await create('/answerOptions', {
        question: question.uri, optionText: 'Second option', isCorrect: false,
      });
      options.push(secondOption.uri);
    }
    optionsByQuestion.push(options);
  }

  return { questions, optionsByQuestion };
}

export function studentApiRequest(request, path, method = 'GET', data) {
  return apiRequest(request, studentAuth, path, method, data);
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
  const saved = await submission.json();
  expect(saved.status).toBe('SUBMITTED');
  return saved;
}
