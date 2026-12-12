import { expect } from '@playwright/test';

export const API = 'http://127.0.0.1:8080';
const adminAuth = `Basic ${Buffer.from('admin:password').toString('base64')}`;

/**
 * @param {import('playwright').APIRequestContext} request
 * @param {string} path
 * @param {string} [method]
 * @param {object} [data]
 */
export async function adminApiRequest(request, path, method = 'GET', data) {
  const response = await request.fetch(new URL(path, API).toString(), {
    method,
    headers: { authorization: adminAuth, accept: 'application/hal+json' },
    data,
  });
  expect(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`).toBeTruthy();
  return response;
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

  for (let number = 1; number <= 5; number++) {
    const question = await createAdminResource(request, '/questions', {
      test: test.uri, questionText: `Publication question ${number}`, score: 1,
    });
    questions.push(question.uri);
    const invalid = incomplete && number === 1;
    await createAdminResource(request, '/answerOptions', {
      question: question.uri, optionText: 'First option', isCorrect: !invalid,
    });
    if (!invalid) {
      await createAdminResource(request, '/answerOptions', {
        question: question.uri, optionText: 'Second option', isCorrect: false,
      });
    }
  }

  return { uri: test.uri, questions };
}
