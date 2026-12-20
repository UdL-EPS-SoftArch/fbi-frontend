# FBI Frontend

[![Open Issues](https://img.shields.io/github/issues-raw/UdL-EPS-SoftArch/fbi-frontend?logo=github)](https://github.com/UdL-EPS-SoftArch/fbi-frontend/issues)
[![CI/CD](https://github.com/UdL-EPS-SoftArch/fbi-frontend/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/UdL-EPS-SoftArch/fbi-frontend/actions/workflows/ci-cd.yml)
[![Cucumber Reports](https://img.shields.io/badge/cucumber-reports-brightgreen)](https://udl-eps-softarch.github.io/fbi-frontend/reports/results.html)
[![Deployments](https://img.shields.io/badge/github-deployments-blue?logo=github)](https://github.com/UdL-EPS-SoftArch/fbi-frontend/deployments)

The FBI Frontend is the web application being developed for FBI, a platform that helps students, primarily at the University of Lleida, prepare for their subjects through tests. It provides the user interface for practice and self-assessment, progress tracking, and friendly competition through reliable scores and leaderboards.

The application is built with Next.js and integrates with the [FBI API](https://github.com/UdL-EPS-SoftArch/fbi-API), which handles the platform's domain logic, data and access control.

The capabilities below describe the intended platform, including features still under development. For detailed requirements, see [Platform Roles and Features](docs/Context-FBI.md) and [Frontend User Stories](docs/Frontend-User-Stories-FBI.md).

## Vision

FBI aims to make studying more accessible and engaging by giving students a single place to explore subjects, take official and custom practice tests, review their results and track their progress. The frontend brings these activities together through a responsive, role-aware interface using the project's [Retro Arcade design system](docs/Design-System-FBI.md).

The platform promotes fair competition through subject and global leaderboards based on each student's personal best per eligible official test. Custom tests are intended for non-competitive practice, and previously recorded scores remain fixed when scoring criteria change.

## Features per Stakeholder

The roles are hierarchical. Students can access public visitor features, and administrators can also access student features, subject to competitive restrictions. Administrator attempts do not count toward leaderboards, and administrators cannot earn student badges.

| Visitor | Student | Administrator |
| --- | --- | --- |
| Explore subjects, featured tests and the public test catalog, with search, filters and public test details | Take official and custom tests, resume attempts and review scores, correct answers, mistakes and test history | Manage subjects and create, edit, validate, publish and withdraw official tests, questions and answer options |
| View public profiles and subject and global leaderboards | Participate in leaderboards through eligible official test attempts | Validate official tests and review grading without affecting competitive rankings |
| Register, log in and recover a forgotten password | Create, publish and manage custom practice tests | Moderate student-created content and review and resolve reports |
| | Earn badges, manage profile information and report content or platform problems | Monitor platform statistics and manage leaderboards for justified administrative reasons |

## Technology Stack

- **Frontend:** Next.js (App Router), React and TypeScript.
- **UI:** Tailwind CSS, shadcn/ui and React Hook Form.
- **Backend integration:** Spring Data REST (HAL+JSON), consumed through typed services and the `halfred` hypermedia client.
- **End-to-end testing:** Cucumber and Playwright, integrated into GitHub Actions CI/CD.

## Getting Started

Requirements include Node.js 24 and npm for the frontend, and Java 21 and Maven for the backend.

1. Clone the [FBI API](https://github.com/UdL-EPS-SoftArch/fbi-API) repository and start the backend from its root directory:

   ```bash
   mvn spring-boot:run
   ```

   The frontend uses `http://127.0.0.1:8080` as its default API URL. Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` if the backend is running at a different address.

2. From the frontend repository, install dependencies and start the development server:

   ```bash
   npm ci
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Running E2E BDD Tests

Install the Chromium browser used by Playwright:

```bash
npx playwright install --with-deps chromium
```

Run the FBI backend with the E2E profile and the configuration in [`tests/e2e/config/application-e2e.yml`](tests/e2e/config/application-e2e.yml). This configuration raises the API rate limits for the test suite. For sibling `fbi-API` and `fbi-frontend` checkouts, run the following from the backend repository:

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=e2e \
  -Dspring-boot.run.arguments=--spring.config.additional-location=file:../fbi-frontend/tests/e2e/config/
```

With the backend (`http://127.0.0.1:8080`) and frontend (`http://localhost:3000`) running, execute the tests from the frontend repository:

```bash
npm run test:e2e
# or concise CI output:
npm run test:e2e:ci
```

Reports are generated in `playwright-report/results.html` and `playwright-report/results.json`. The [CI/CD workflow](.github/workflows/ci-cd.yml) builds the FBI API from its `dev` branch and runs the frontend tests against it.

## AI-Assisted Spec-Driven Development (SDD)

The frontend is developed using **AI-Assisted Spec-Driven Development (SDD)** with **Next.js (App Router)**, **Spring Data REST (HAL)**, and **Cucumber + Playwright BDD**.

It is pre-configured with agent skills (`skills/`), repository instructions ([AGENTS.md](AGENTS.md), [CONVENTIONS.md](CONVENTIONS.md)), and Aider configuration (`.aider.conf.yml`) to support both:

1. **Full-Capability AI Agents** (OpenCode, Claude Code, Cursor, GitHub Copilot, Windsurf).
2. **Token-Constrained APIs** (Aider paired with Groq free tier - 8K token limits).

For complete stage-by-stage instructions and command workflows, see **[AI_DEVELOPMENT_GUIDE.md](AI_DEVELOPMENT_GUIDE.md)**.

### SDD Agent Skills (`skills/`)

- **`skills/sdd-feature-designer/SKILL.md`**: Draft concise Cucumber E2E `.feature` specs in `tests/e2e/`.
- **`skills/sdd-cucumber-steps/SKILL.md`**: Implement Cucumber + Playwright step definitions in `tests/e2e/steps/*.steps.ts`.
- **`skills/nextjs-hal-api/SKILL.md`**: Create TypeScript HAL entity types (`src/types/`) and Spring Data REST API service classes (`src/api/`).
- **`skills/nextjs-ui-pages/SKILL.md`**: Create Next.js App Router Server/Client pages and `react-hook-form` + shadcn/ui forms (`src/app/`).
- **`skills/sdd-bdd-verifier/SKILL.md`**: Run `npm run test:e2e:ci` and `npm run build` and diagnose test failures.
