# Frontend User Stories — Test Platform (UdL)

Frontend backlog for the **fbi-frontend** client ([UdL-EPS-SoftArch/fbi-frontend](https://github.com/UdL-EPS-SoftArch/fbi-frontend)): **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + `react-hook-form`**, consuming the **Spring Data REST (HAL+JSON)** backend, with **Cucumber + Playwright** E2E BDD tests.

## How to read this backlog

- **IDs.** Each story is `FE-<area>-<nn>`. Where possible the number matches the backend story it consumes (`FE-COM-06` → `US-COM-06`). The **Backend** line in each story's Context names the backend stories it depends on. A frontend story should not start until those backend endpoints exist and are merged.
- **Template conventions apply to every story** (`AGENTS.md`, `CONVENTIONS.md`, `skills/`):
  - Types go in `src/types/<entity>.ts` as `<Entity> = <Entity>Entity & Resource`.
  - Services go in `src/api/<entity>Api.ts` as `<Entity>Service(authProvider)`.
  - All calls go through `src/api/halClient.ts`; never call `fetch` directly in pages.
  - Use Server Components for read-only pages (`serverAuthProvider`) and `"use client"` components with `useForm` + `@/components/ui/*` for forms (`clientAuthProvider()`).
  - Follow the SDD order: `.feature` → failing steps → types/services → pages → `npm run test:e2e:ci` + `npm run build`.
- **Endpoints.** Paths in the Technical Notes follow Spring Data REST defaults and the backend docs (for example `Rate-Limiting.md`). Confirm them against the backend's HAL `_links` before coding, and prefer following `_links` over hardcoding URLs.
- **The server is the authority.** The UI never computes scores, eligibility, rankings or validation results that the server owns. It shows what the API returns. Hiding a button is a convenience, not security (Context §2.4.10, US-SEC-01).

## Alignment decisions (Context-FBI §2.4 is the source of truth)

Some backend user stories disagree with `Context-FBI.md` §2.4. These frontend stories follow §2.4. The backend team should confirm each point:

| Topic | Backend user story says | Context §2.4 (followed here) |
|---|---|---|
| Which attempt counts | First attempt only (US-EST-05, US-EST-49) | **Decided: first attempt only** (UdL-EPS-SoftArch/fbi-API#211). Retakes are practice and never change the leaderboard; this overrides the personal best of §2.4.2 |
| Tie-breakers | "Who reached the score first" (US-COM-06, US-COM-10) | Fewer counted (first) attempts, then less cumulative time on them, then shared rank; ordered by `username` for display (as the backend calculates them, fbi-API#211) |
| Leaderboard periods | Period filter and closing periods (US-COM-07, US-ADM-18, US-EST-06) | Lifetime rankings; periods and resets are **future scope** (§2.4.2) |
| Private custom test | Link-only for logged-in users (US-EST-38, US-COM-05) | **Decided: link-only for authenticated users** (US-EST-38). Private published tests are hidden from public listings (§2.4.4) |
| Test versioning | Each attempt keeps the version taken (US-ADM-31, US-EST-44) | Only stored **scores** are preserved; old question text is not reconstructable (§2.4.5) |
| Notifications, moderation reason | Delivered in-app and by email (US-EST-34, US-EST-47, US-ADM-32) | No notification or reason storage in the model yet. The UI must **not** claim a notification was sent (§2.4.9) |
| Profile privacy settings | Opt-in full name/email, private profile, anonymous (US-EST-42, US-EST-46) | No persistent settings yet. Keep full name and email private, and don't show toggles that save nothing (§2.4.7) |

Stories that depend on a design that doesn't exist yet carry the label `blocked` and a **Dependency** line in their Context.

## Backend-only stories (no frontend task)

These have no UI of their own. Their effects show up in the frontend stories listed:

| Backend story | Visible through |
|---|---|
| US-EST-04 Calculate and store scores automatically | FE-EST-03, FE-EST-44 |
| US-EST-05 / US-EST-06 Subject and global leaderboard participation | FE-COM-06, FE-COM-07, FE-EST-36 |
| US-EST-26 Earn badges (awarding logic) | FE-EST-27, FE-EST-03 (badge earned notice) |
| US-EST-31 Protect users' private data | FE-COM-08, FE-SEC-01 |
| US-ADM-02 Restrict administrative access | FE-BASE-04 |
| US-ADM-30 Recalculate rankings after publication changes | FE-ADM-13 |
| US-SEC-01 Enforce permissions on the server | FE-BASE-04, FE-SEC-01 |
| US-SEC-02 Rate limit public requests | FE-BASE-02 (429 handling) |

## Not included (future scope)

- Leaderboard periods, closing periods and resets (US-COM-07 period filter, US-ADM-18).
- Appeals against moderation, data export, two-factor authentication, social login.



# 0. Frontend Foundation

## \[User Story\] FE-BASE-01 \- Domain HAL types and API services

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-BASE-01 - Domain HAL types and API services"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a frontend developer,  
I want typed HAL entities and service classes for every domain resource,  
so that pages can consume the backend consistently without calling fetch directly.

#### Context

- Backend: Class diagram entities exposed by Spring Data REST (subjects, tests, questions, options, test attempts, answer attempts, leaderboard entries, badges, user badges, reports)  
- Problem: The template only has `User` and `Record`, and `halClient.ts` only supports GET and POST.  
- Expected behavior: One type file and one service per entity, plus PATCH, PUT and DELETE helpers in the HAL client.

#### Acceptance Criteria

- [ ] Given the HAL client, then it exposes `patchHal`, `putHal` and `deleteHal` alongside `getHal` and `postHal`, all sending the auth header from the `AuthProvider`.  
- [ ] Given each domain entity, then `src/types/<entity>.ts` defines `<Entity>Entity` and `<Entity> = <Entity>Entity & Resource`, with field names matching the backend JSON.  
- [ ] Given each entity, then `src/api/<entity>Api.ts` provides a `<Entity>Service(authProvider)` with the list, get, create, update and delete operations the backend allows, plus helpers to follow HAL `_links` (for example `test.subject`).  
- [ ] Given paginated collections, then services return `{ items, page }` using the Spring Data REST `page` metadata.  
- [ ] Edge case: Enumerations (`status`, `test_type`, `attempt_type`, report status, leaderboard type) are TypeScript union types, using only the values approved in Context §2.4.

#### Technical Notes

- Files: `src/api/halClient.ts`, `src/types/*.ts`, `src/api/*Api.ts`.  
- Remove `Record` from the template once it is no longer needed.  
- Follow `skills/nextjs-hal-api/SKILL.md`.

#### Scope

- In scope: Types, services and HTTP helpers.  
- Out of scope: Pages and forms (other FE stories).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 5



## \[User Story\] FE-BASE-02 \- Handle API errors, sessions and rate limits consistently

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-BASE-02 - Handle API errors, sessions and rate limits consistently"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user,  
I want clear messages when a request fails, is unauthorized or is rate limited,  
so that I always know what happened and what I can do next.

#### Context

- Backend: US-AUT-04, US-SEC-02 (`429` + `Retry-After` + `{status, code, message}` body), LoginFailureEntryPoint error shape  
- Problem: `halClient.ts` throws a generic `Error("HTTP 4xx ...")` and discards the JSON error body.  
- Expected behavior: A typed `ApiError` and a shared UI response for 400, 401, 403, 404, 409, 429 and 5xx.

#### Acceptance Criteria

- [ ] Given any failed request, then the HAL client throws an `ApiError` with `status`, `code`, `message`, any field errors and `retryAfter` (seconds, from `Retry-After`).  
- [ ] Given a `401` on a protected page, then I am sent to `/login?returnTo=<current path>` (FE-AUT-05); given a `403`, then I see a "Not authorized" page, not a login prompt.  
- [ ] Given a `429`, then the form or page shows "Too many requests, please try again in N seconds", the submit button stays disabled until the countdown ends, and the request is not retried automatically.  
- [ ] Given a `400` with field errors, then they are shown next to the matching form fields.  
- [ ] Edge case: A `5xx` or a network failure shows a generic error with a "Try again" action and never shows raw stack traces.

#### Technical Notes

- Files: `src/api/apiError.ts`, `src/api/halClient.ts`, `src/app/not-found.tsx`, `src/app/forbidden/page.tsx`, `src/app/error.tsx`, `src/components/ui/form-error.tsx`.  
- Read the `Retry-After` header; the 429 body has the same shape as login errors.

#### Scope

- In scope: Error model, error pages, 429 countdown.  
- Out of scope: Retries with backoff.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 3



## \[User Story\] FE-BASE-03 \- Application shell, navigation and session restore

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-BASE-03 - Application shell, navigation and session restore"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user,  
I want a consistent layout with navigation that matches my role, and a session that survives a page reload,  
so that I can move around the platform and stay logged in.

#### Context

- Backend: US-COM-01..US-COM-09, US-ADM-01, `/identity`  
- Problem: The template navbar says "Template", only links to Users, and `useAuth()` state is lost on reload because `/identity` is only called at login.  
- Expected behavior: A branded shell with header, footer and role-based links; the current user is restored from the auth cookie on load.

#### Acceptance Criteria

- [ ] Given any page, then the header shows the platform name and links to Home, Subjects, Catalog and Leaderboards; logged-in students also see My tests, History and Profile; administrators also see Administration.  
- [ ] Given I reload any page while logged in, then my session is restored by calling `/identity` with the stored credentials, and I stay logged in.  
- [ ] Given the stored credentials are rejected (`401`), then they are cleared and I am shown as a visitor.  
- [ ] Given any page, then the footer links to How It Works, Ranking criteria, Terms of Use, Privacy Policy and Report a Problem (FE-COM-09).  
- [ ] Edge case: On mobile widths the navigation collapses into a menu that is reachable by keyboard.

#### Technical Notes

- Files: `src/app/layout.tsx`, `src/app/components/navbar.tsx`, `src/app/components/footer.tsx`, `src/app/components/authentication.tsx`.  
- Derive roles from `user.authorities` (`ROLE_USER`, `ROLE_ADMIN`, as defined by the backend).

#### Scope

- In scope: Layout, navigation, session restore.  
- Out of scope: Page content.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 3



## \[User Story\] FE-BASE-04 \- Protect routes by authentication and role

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-BASE-04 - Protect routes by authentication and role"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user,  
I want restricted pages to redirect or block me before loading private data,  
so that I'm guided correctly and private data never reaches an unauthorized browser.

#### Context

- Backend: US-AUT-04, US-AUT-05, US-ADM-02, US-SEC-01  
- Problem: The template has no route protection; any URL renders and fails later.  
- Expected behavior: A `middleware.ts` plus server-side guards: visitors are redirected to login, non-admins get 403 on `/admin/*`.

#### Acceptance Criteria

- [ ] Given I am a visitor, when I open a student-only route (`/tests/[id]/take`, `/me/*`, `/my-tests/*`, `/reports/new`), then I am redirected to `/login?returnTo=...` with the message "You need an account to continue".  
- [ ] Given I am a student, when I open any `/admin/*` route, then I see the "Not authorized" page (403).  
- [ ] Given an admin page, then its Server Component checks the role through `/identity` before fetching data, not only in the client.  
- [ ] Edge case: `returnTo` only accepts relative paths on this site; external URLs are ignored (no open redirect).

#### Technical Notes

- Files: `src/middleware.ts`, `src/lib/guards.ts` (`requireUser`, `requireAdmin`).  
- The backend still enforces everything; this only improves the user experience.

#### Scope

- In scope: Route guards and redirects.  
- Out of scope: Backend authorization (US-SEC-01).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 3



## \[User Story\] FE-BASE-05 \- Shared UI components

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-BASE-05 - Shared UI components"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a frontend developer,  
I want a shared set of reusable components,  
so that every page looks and behaves the same and stories stay small.

#### Context

- Backend: US-ADM-03 (confirmations), US-COM-* (empty states, pagination)  
- Problem: The template only includes button, input, card, label, textarea and avatar.  
- Expected behavior: Add the shadcn components the backlog needs, plus project-level composites.

#### Acceptance Criteria

- [ ] Given the component library, then it includes dialog, select, checkbox, radio-group, badge, table, tabs, tooltip, dropdown-menu, toast and skeleton from shadcn/ui.  
- [ ] Given `ConfirmDialog`, then it shows the affected item and its impact, supports an optional "type the name to confirm" mode, and its confirm button can't be clicked twice.  
- [ ] Given `EmptyState`, `Pagination`, `StatusBadge` (draft/published/withdrawn, public/private, report status) and `LoadingSkeleton`, then they are used consistently across pages.  
- [ ] Edge case: Every component can be operated with the keyboard and has accessible names.

#### Technical Notes

- Files: `src/components/ui/*` (shadcn), `src/components/common/*`.  
- `npx shadcn@latest add dialog select ...`.

#### Scope

- In scope: Reusable components.  
- Out of scope: Page-specific components.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-BASE-06 \- E2E test infrastructure for the FBI backend

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-BASE-06 - E2E test infrastructure for the FBI backend"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a frontend developer,  
I want the E2E suite and CI to run against the FBI backend with known seed data,  
so that BDD scenarios are reproducible locally and in CI.

#### Context

- Backend: Backend seed data (student, admin, subjects, tests); `application-test.yml` rate limits  
- Problem: CI starts the `spring-template` image, and the only shared steps are the `demo` user login steps.  
- Expected behavior: CI starts the FBI backend image with seed users, and shared steps exist for each role.

#### Acceptance Criteria

- [ ] Given CI, then the workflow starts the FBI backend image (not `spring-template`) and waits until it responds.  
- [ ] Given the step library, then reusable steps exist: "Given I am logged in as a student", "Given I am logged in as an administrator", "Given I am a visitor", "When I go to \"<path>\"", "Then I should see \"<text>\"".  
- [ ] Given the seed data, then the usernames and passwords used by E2E tests are documented in `tests/e2e/README.md`.  
- [ ] Edge case: The E2E backend profile raises rate limits out of reach (as in backend `application-test.yml`) so tests don't receive 429.

#### Technical Notes

- Files: `.github/workflows/ci-cd.yml`, `tests/e2e/steps/common.steps.ts`, `tests/e2e/support/playwright_world.ts`.  
- Don't redeclare Before/After hooks in step files (CONVENTIONS.md §5).

#### Scope

- In scope: CI backend, shared steps, seed documentation.  
- Out of scope: Backend seed implementation.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



# 0.1. Cross-cutting Frontend Quality

## \[User Story\] FE-SEC-01 \- Never expose secrets or private data in the browser

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-SEC-01 - Never expose secrets or private data in the browser"
labels: ["user-story", "frontend", "enhancement", "security"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want the client to never receive or keep data I shouldn't see,  
so that nobody can cheat by inspecting the page or the network tab.

#### Context

- Backend: US-SEC-01, US-EST-31, US-EST-01 (no correct answers before submission), Context §2.4.3  
- Problem: Server Components can accidentally serialize full HAL objects (for example with correct options) into client props.  
- Expected behavior: Explicit DTO mapping before data crosses to client components, plus E2E checks on network responses.

#### Acceptance Criteria

- [ ] Given a test being taken, then no client component prop, page HTML or network response contains correct options or per-option scores before submission.  
- [ ] Given public pages (profiles, leaderboards, catalog), then only the fields listed in the matching FE story are passed to the client.  
- [ ] Given logout, then the auth cookie and any `localStorage` copy are removed.  
- [ ] Edge case: An E2E scenario inspects the network responses on the take-test page and fails if a correctness field appears.

#### Technical Notes

- Map HAL resources to view models in `src/lib/mappers/*` before passing them to `"use client"` components.  
- Template note: the `MYAPP_AUTH` cookie is not `httpOnly` (Basic auth). Document the risk and keep it `secure` + `sameSite=strict`.

#### Scope

- In scope: Client-side data minimisation, logout cleanup, leak tests.  
- Out of scope: Server authorization (US-SEC-01).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 3



## \[User Story\] FE-UX-01 \- Accessibility and responsive baseline

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-UX-01 - Accessibility and responsive baseline"
labels: ["user-story", "frontend", "enhancement", "accessibility"]
assignees: []
```

&nbsp;

#### Story

As a platform user using a keyboard, a screen reader or a phone,  
I want every page to be usable without a mouse and on small screens,  
so that the platform is usable by every student.

#### Context

- Backend: US-COM-09 (mobile), US-EST-20 (keyboard reordering)  
- Problem: No accessibility baseline is defined.  
- Expected behavior: WCAG 2.1 AA as the target for every page, checked automatically in E2E.

#### Acceptance Criteria

- [ ] Given any page, then all interactive elements are reachable with Tab and show a visible focus ring.  
- [ ] Given forms, then every input has a label, and errors are linked with `aria-describedby`.  
- [ ] Given text and controls, then colour contrast meets WCAG AA.  
- [ ] Edge case: Pages work at 360 px width without horizontal scrolling.

#### Technical Notes

- Add `@axe-core/playwright` checks in a shared step: "Then the page has no accessibility violations".

#### Scope

- In scope: Accessibility and responsive rules for all pages.  
- Out of scope: Full manual audit.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



# 1. Common Pages (Visitor, Student and Administrator)

## \[User Story\] FE-COM-01 \- Subjects list and subject page

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-01 - Subjects list and subject page"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to browse the subjects and open a subject page,  
so that I can find its tests and its leaderboard.

#### Context

- Backend: US-COM-01  
- Problem: No subject pages exist.  
- Expected behavior: `/subjects` lists active subjects; `/subjects/[id]` shows the description, public published tests and a link to the leaderboard.

#### Acceptance Criteria

- [ ] Given I open `/subjects`, then I see each active subject with name, short description and number of published tests.  
- [ ] Given I open a subject, then I see its public published tests with an Official/Custom badge, and a "View leaderboard" link to FE-COM-06.  
- [ ] Given a subject with no published tests, then its page shows an empty state.  
- [ ] Edge case: Archived subjects are not listed, and opening their URL shows "Subject not available".

#### Technical Notes

- Routes: `src/app/subjects/page.tsx`, `src/app/subjects/[id]/page.tsx` (Server Components, `serverAuthProvider`).  
- Service: `SubjectService.getSubjects()`, `TestService.getPublicTestsBySubject(id)`.  
- E2E: `tests/e2e/subjects.feature`.

#### Scope

- In scope: Subjects list and subject page.  
- Out of scope: Subject administration (FE-ADM-04).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-COM-02 \- Home page

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-02 - Home page"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want a home page with featured tests and a leaderboard summary,  
so that I quickly see what the platform offers.

#### Context

- Backend: US-COM-02, US-ADM-36  
- Problem: The template home page is the default Next.js page.  
- Expected behavior: Featured tests, top 5 of the global leaderboard, and calls to action for visitors.

#### Acceptance Criteria

- [ ] Given I open `/`, then I see featured tests (title, subject, type), each linking to its detail page.  
- [ ] Given the global leaderboard has entries, then I see the top 5 with position, username and score, and a link to the full leaderboard.  
- [ ] Given I am a visitor, then I see "Register" and "Log in" buttons; given I am logged in, then I see "Continue practising" linking to my history.  
- [ ] Edge case: With no featured tests, the block shows the fallback list the backend returns; with an empty leaderboard, an empty state.

#### Technical Notes

- Route: `src/app/page.tsx` (Server Component).  
- Featured tests depend on how US-ADM-36 is stored; until then, show the latest published official tests.  
- E2E: `tests/e2e/home.feature`.

#### Scope

- In scope: Home page blocks.  
- Out of scope: Choosing featured tests (FE-ADM-36).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-COM-03 \- Public test catalog

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-03 - Public test catalog"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to browse every publicly visible published test,  
so that I can discover the content.

#### Context

- Backend: US-COM-03  
- Problem: No catalog exists.  
- Expected behavior: A paginated catalog at `/tests` of `published` + `is_public=true` tests.

#### Acceptance Criteria

- [ ] Given I open `/tests`, then I see a paginated list with title, subject, type (Official/Custom), number of questions and year.  
- [ ] Given the catalog, then draft, withdrawn and private tests never appear (the UI relies on the backend's public query, not client filtering).  
- [ ] Given I click a test, then I open its detail page (FE-COM-05).  
- [ ] Edge case: An empty catalog shows an empty state; the page number is kept in the URL (`?page=`).

#### Technical Notes

- Route: `src/app/tests/page.tsx`.  
- Service: `TestService.getCatalog({page, size})` with Spring `page` metadata.  
- E2E: `tests/e2e/catalog.feature`.

#### Scope

- In scope: Catalog list and pagination.  
- Out of scope: Search and filters (FE-COM-04).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-COM-04 \- Search and filter tests

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-04 - Search and filter tests"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to search tests by keyword and filter them,  
so that I quickly find the tests I'm interested in.

#### Context

- Backend: US-COM-04  
- Problem: The catalog has no search.  
- Expected behavior: A search box and combinable filters kept in the URL query string.  
- Dependency: Difficulty and tags must exist in the backend model before their filters are shown.

#### Acceptance Criteria

- [ ] Given the catalog, when I type a keyword and submit, then the list shows matching titles (matching is case- and accent-insensitive, done by the backend).  
- [ ] Given the catalog, when I combine subject and type filters, then only tests matching all filters are shown.  
- [ ] Given I sort by popularity, then tests are ordered by completed attempts, descending.  
- [ ] Given I reload or share the URL, then the same filters remain applied.  
- [ ] Edge case: With no results, I see "No tests match" and a "Clear filters" button.

#### Technical Notes

- Route: `src/app/tests/page.tsx` reading `searchParams`; filter bar is a small client component that updates the URL.  
- Difficulty and tag filters only if the backend exposes those fields (US-EST-07, US-ADM-08).  
- E2E: `tests/e2e/catalog-search.feature`.

#### Scope

- In scope: Search box, filters, popularity sort.  
- Out of scope: Search inside question text.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-COM-05 \- Test detail page

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-05 - Test detail page"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to see a test's public details before taking it,  
so that I can decide whether to take it.

#### Context

- Backend: US-COM-05, Context §2.4.4  
- Problem: There is no test page, and answer secrecy must hold in the UI too.  
- Expected behavior: `/tests/[id]` shows public fields and a "Take test" action, never questions or answers.

#### Acceptance Criteria

- [ ] Given a published public test, then I see title, subject, year, type, number of questions and, for custom tests, the author's username (plus difficulty and tags if available).  
- [ ] Given I am a visitor, when I click "Take test", then I see the "account required" message with Log in and Register (FE-AUT-04).  
- [ ] Given I am logged in, then I see "Start" or, if I have an attempt in progress, "Continue" (FE-EST-45), plus my personal best if I have one (FE-EST-35).  
- [ ] Edge case: A draft or withdrawn test that I cannot access, or a private published test opened by a visitor, shows "Test not available". A logged-in user can open a private published test using its direct link.

#### Technical Notes

- Route: `src/app/tests/[id]/page.tsx` (Server Component; `await props.params`).  
- Do not pass question or option data to the page (FE-SEC-01).  
- E2E: `tests/e2e/test-detail.feature`.

#### Scope

- In scope: Public detail page.  
- Out of scope: Taking the test (FE-EST-01).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-COM-06 \- Subject leaderboard

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-06 - Subject leaderboard"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to view a subject's leaderboard,  
so that I see participants' positions in that subject.

#### Context

- Backend: US-COM-06, US-EST-05, Context §2.4.2  
- Problem: No leaderboard page exists.  
- Expected behavior: `/subjects/[id]/leaderboard` shows ranked `subject` entries exactly as the backend calculates them.

#### Acceptance Criteria

- [ ] Given a subject with entries, then I see position, username and subject score, highest first, with pagination.  
- [ ] Given I am a student in the leaderboard, then my own row is highlighted, and a "My position" shortcut jumps to it even if it's on another page.  
- [ ] Given tied students, then they show the same position (rank comes from the backend; the UI never recalculates it).  
- [ ] Given the page, then a "How rankings work" link opens FE-COM-10.  
- [ ] Edge case: A subject with no entries shows an empty state; administrator accounts never appear.

#### Technical Notes

- Route: `src/app/subjects/[id]/leaderboard/page.tsx`.  
- Service: `LeaderboardService.getSubjectLeaderboard(subjectId, page)`.  
- E2E: `tests/e2e/leaderboard.feature`.

#### Scope

- In scope: Subject leaderboard page.  
- Out of scope: Score calculation (backend, US-EST-05).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-COM-07 \- Global leaderboard

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-07 - Global leaderboard"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to view the global leaderboard,  
so that I see the highest-ranked students on the platform.

#### Context

- Backend: US-COM-07, US-EST-06, Context §2.4.2  
- Problem: No global ranking page exists.  
- Expected behavior: `/leaderboard` shows `global` entries (sum of subject totals), lifetime only.

#### Acceptance Criteria

- [ ] Given global entries, then I see position, username and global score, highest first, with pagination.  
- [ ] Given I am a student in the leaderboard, then my row is highlighted and reachable with "My position".  
- [ ] Given the page, then it links to each subject leaderboard and to the ranking criteria page.  
- [ ] Edge case: No period filter is shown; periods are future scope (Context §2.4.2).

#### Technical Notes

- Route: `src/app/leaderboard/page.tsx`.  
- Service: `LeaderboardService.getGlobalLeaderboard(page)`.  
- E2E: `tests/e2e/leaderboard.feature`.

#### Scope

- In scope: Global leaderboard page.  
- Out of scope: Period filter and anonymous display (future scope / FE-EST-46).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-COM-08 \- Public profile page

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-08 - Public profile page"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to view a student's public profile,  
so that I see their public information, badges and published content.

#### Context

- Backend: US-COM-08, US-EST-31, Context §2.4.7  
- Problem: No public profile page exists.  
- Expected behavior: `/profiles/[username]` shows only public fields.

#### Acceptance Criteria

- [ ] Given a student, then I see username, avatar (if supported), badges marked visible, current subject and global positions, and their public published custom tests.  
- [ ] Given the page, then full name and email are never shown until the privacy settings exist (FE-EST-42).  
- [ ] Given an administrator's username, then the page shows "Profile not found".  
- [ ] Edge case: Attempt history and detailed results never appear, even to logged-in users.

#### Technical Notes

- Route: `src/app/profiles/[username]/page.tsx`. Replaces the template `users/[id]` page for public viewing.  
- Map to a public view model before rendering (FE-SEC-01).  
- E2E: `tests/e2e/public-profile.feature`.

#### Scope

- In scope: Public profile page.  
- Out of scope: Editing my profile (FE-EST-30).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-COM-09 \- Platform information pages

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-09 - Platform information pages"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to read How It Works, Terms of Use, Privacy Policy and Report a Problem,  
so that I understand how the platform works and how my data is handled.

#### Context

- Backend: US-COM-09  
- Problem: No information pages exist.  
- Expected behavior: Static pages linked from the footer; Report a Problem explains the process and asks visitors to log in.

#### Acceptance Criteria

- [ ] Given the footer, then it links to `/how-it-works`, `/terms`, `/privacy` and `/report-a-problem`.  
- [ ] Given How It Works, then it explains official and custom tests, scoring, leaderboards and badges, and links to the ranking criteria.  
- [ ] Given I am a visitor on Report a Problem, then I see the explanation and a "Log in to report" button; given I am logged in, then I see a link to the form (FE-EST-33).  
- [ ] Edge case: All pages are readable at mobile widths.

#### Technical Notes

- Routes: static Server Components under `src/app/(info)/*`; content in MDX or TSX.  
- E2E: `tests/e2e/info-pages.feature`.

#### Scope

- In scope: Static pages and footer links.  
- Out of scope: Report forms (FE-EST-32, FE-EST-33).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 2



## \[User Story\] FE-COM-10 \- Ranking criteria page

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-10 - Ranking criteria page"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want to see how scores are calculated and how ties are broken,  
so that I can read leaderboard positions correctly.

#### Context

- Backend: US-COM-10, Context §2.4.2  
- Problem: The rules are not shown to users.  
- Expected behavior: `/ranking-criteria` explains the rules of Context §2.4.2 in plain language.

#### Acceptance Criteria

- [ ] Given the page, then it explains eligibility: only currently published official tests count, and custom tests, previews, validation runs and administrator attempts never count.  
- [ ] Given the page, then it explains personal best per test, the subject total (sum of bests) and the global total (sum of subject totals, without normalisation), with the worked example 75 + 90 + 80 = 245.  
- [ ] Given the page, then it states the tie-breakers: fewer attempts to reach the best, then less cumulative time, then a shared position.  
- [ ] Edge case: The page shows a "Last updated" date.

#### Technical Notes

- Route: `src/app/ranking-criteria/page.tsx` (static).  
- Linked from FE-COM-06, FE-COM-07 and FE-COM-09.

#### Scope

- In scope: Explanatory page.  
- Out of scope: The calculation itself (backend).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 1



## \[User Story\] FE-COM-11 \- Show only eligible results in rankings and history

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-COM-11 - Show only eligible results in rankings and history"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a platform user (visitor, student or administrator),  
I want rankings and labels to make clear which results currently count,  
so that a withdrawn test doesn't confuse me.

#### Context

- Backend: US-COM-11, US-ADM-30  
- Problem: Withdrawal changes rankings without any visible explanation.  
- Expected behavior: Leaderboards always reflect the backend's recalculated values; affected results are labelled.

#### Acceptance Criteria

- [ ] Given an official test is withdrawn, when I reload a leaderboard, then the values shown are the backend's recalculated ones (no client caching of rankings; `cache: "no-store"`).  
- [ ] Given my history or score breakdown, then attempts on withdrawn tests show "Test withdrawn – not counting".  
- [ ] Given the test is republished, then the label disappears.  
- [ ] Edge case: Custom-test and administrator results are never shown in any ranking view.

#### Technical Notes

- No new route: this applies to FE-COM-06, FE-COM-07, FE-EST-24 and FE-EST-36.  
- E2E: one scenario in `leaderboard.feature` that withdraws a test as admin and checks the subject total.

#### Scope

- In scope: Eligibility labels and fresh data.  
- Out of scope: Recalculation (backend, US-ADM-30).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



# 2. Authentication and Access

## \[User Story\] FE-AUT-01 \- Registration form

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-01 - Registration form"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a visitor,  
I want to create an account from the public area,  
so that I can use the student features.

#### Context

- Backend: US-AUT-01, US-AUT-07, `POST /users` (rate limit `registration`: 5 per hour per IP)  
- Problem: The template form has bugs: the label `htmlFor="name"` doesn't match `id="username"`, `minLength` is 6 while the message says 8, and there is no terms checkbox and no error handling.  
- Expected behavior: A registration form that shows the backend's validation errors and then tells the user to verify their email.

#### Acceptance Criteria

- [ ] Given `/register`, when I submit valid username, email and password and accept the Terms and Privacy Policy, then I see "Check your email to verify your account" (FE-AUT-07).  
- [ ] Given the email or username is taken, then the field shows the backend error and the page offers "Log in" or "Recover password".  
- [ ] Given a password that breaks the policy, then the form shows which rule fails (the same minimum as the backend, 8 characters).  
- [ ] Given the request body, then it never includes a role or authority field.  
- [ ] Edge case: A 429 shows the countdown from FE-BASE-02.

#### Technical Notes

- Route: move `src/app/users/register/page.tsx` to `src/app/register/page.tsx`; keep a redirect from the old path.  
- Fields: username (public name), email, password, confirm password, terms checkbox.  
- E2E: `tests/e2e/register.feature`.

#### Scope

- In scope: Registration form and errors.  
- Out of scope: Email verification page (FE-AUT-07).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 3



## \[User Story\] FE-AUT-02 \- Login form

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-02 - Login form"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a visitor with an account,  
I want to log in,  
so that I can use my features and see my data.

#### Context

- Backend: US-AUT-02, LoginFailureEntryPoint, LoginThrottlingService (locks after 5 failures for 15 minutes)  
- Problem: The template login says "Login failed" for every error and always redirects to `/users/{username}`.  
- Expected behavior: Login with specific messages for each error code, and a redirect to `returnTo` (FE-AUT-05).

#### Acceptance Criteria

- [ ] Given valid credentials, when I log in, then the session is stored, `useAuth()` holds my user, and I go to `returnTo` or the home page.  
- [ ] Given invalid credentials, then I see the generic "Incorrect username or password" (no hint about which one).  
- [ ] Given the account is locked or throttled, then I see the backend's message (for example "Try again in 15 minutes").  
- [ ] Given an unverified account, then I see "Verify your email" with a "Resend link" button (FE-AUT-07).  
- [ ] Edge case: A suspended account (FE-ADM-33) sees "Your account is suspended".

#### Technical Notes

- Route: `src/app/login/page.tsx`.  
- Map the backend `code` field to messages in `src/lib/authMessages.ts`.  
- Use the credential the backend accepts (username or email, as US-AUT-02 defines it).  
- E2E: extend `tests/e2e/login.feature`.

#### Scope

- In scope: Login form, error messages, redirect.  
- Out of scope: Two-factor authentication.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 2



## \[User Story\] FE-AUT-03 \- Password recovery pages

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-03 - Password recovery pages"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a registered user who forgot their password,  
I want to request a reset link and set a new password,  
so that I can get back into my account.

#### Context

- Backend: US-AUT-03, `POST /password-reset-*` (rate limit `recovery`: 10 per 15 minutes per IP, plus 5 per 15 minutes per email)  
- Problem: No recovery pages exist.  
- Expected behavior: `/forgot-password` requests the link; `/reset-password?token=` sets the new password.

#### Acceptance Criteria

- [ ] Given `/forgot-password`, when I submit an email, then I always see the same confirmation, whether or not the account exists.  
- [ ] Given a valid link, when I set a new password that meets the policy (with a confirmation field), then I see "Password changed" and a link to log in.  
- [ ] Given an expired or used link, then I see "This link has expired" and a button to request a new one.  
- [ ] Edge case: A 429 shows the countdown and keeps the button disabled (FE-BASE-02).

#### Technical Notes

- Routes: `src/app/forgot-password/page.tsx`, `src/app/reset-password/page.tsx` (`"use client"`, reads `searchParams.token`).  
- Service: `PasswordResetService`.  
- E2E: `tests/e2e/password-recovery.feature` (request page and expired link).

#### Scope

- In scope: Recovery request and reset pages.  
- Out of scope: Changing the password while logged in (FE-AUT-08).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-AUT-04 \- "Account required" prompt for restricted actions

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-04 - "Account required" prompt for restricted actions"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a visitor,  
I want a clear explanation when I try an action that needs an account,  
so that I know what to do next.

#### Context

- Backend: US-AUT-04  
- Problem: Visitors hit dead ends or raw errors.  
- Expected behavior: A reusable dialog and a redirect message, both with Log in and Register.

#### Acceptance Criteria

- [ ] Given I am a visitor, when I click "Take test", "Create test" or "Report", then a dialog explains that an account is required and offers "Log in" and "Register".  
- [ ] Given I open a restricted URL directly, then I land on the login page with the same message (FE-BASE-04).  
- [ ] Given the dialog buttons, then they carry `returnTo` so I come back afterwards (FE-AUT-05).  
- [ ] Edge case: A logged-in student who opens an admin page sees "Not authorized", not this prompt.

#### Technical Notes

- Component: `src/components/common/AuthRequiredDialog.tsx`.  
- E2E: `tests/e2e/restricted-actions.feature`.

#### Scope

- In scope: Account-required prompt.  
- Out of scope: Route guards (FE-BASE-04).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-AUT-05 \- Return to the original page after login or registration

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-05 - Return to the original page after login or registration"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a visitor who has just logged in,  
I want to return to where I started,  
so that I can continue without searching again.

#### Context

- Backend: US-AUT-05  
- Problem: The template always redirects to the user page.  
- Expected behavior: A `returnTo` parameter is kept through login, registration and email verification.

#### Acceptance Criteria

- [ ] Given I clicked "Take test" as a visitor, when I log in, then I return to that test's detail page.  
- [ ] Given I registered from a restricted action, when I verify my email and log in, then I return to the original page.  
- [ ] Given `returnTo` is an absolute or external URL, then it is ignored and I go to the home page.  
- [ ] Edge case: If the original page no longer exists, I land on the home page with a notice.

#### Technical Notes

- Helper: `src/lib/returnTo.ts` (`sanitizeReturnTo`).  
- E2E: scenario in `login.feature`.

#### Scope

- In scope: Return-URL handling.  
- Out of scope: Restoring unsaved form data.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-AUT-06 \- Log out

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-06 - Log out"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user,  
I want to log out,  
so that my information is safe on shared devices.

#### Context

- Backend: US-AUT-06  
- Problem: The template login bar has no complete logout that clears every copy of the credentials.  
- Expected behavior: Logout clears the cookie, `localStorage` and `useAuth()`, then goes to the home page.

#### Acceptance Criteria

- [ ] Given I am logged in, when I click "Log out", then the `MYAPP_AUTH` cookie and any `localStorage` copy are deleted, my user is cleared, and I see the home page as a visitor.  
- [ ] Given I logged out, when I press Back, then private pages are not shown from cache (they are rendered dynamically with `no-store`).  
- [ ] Edge case: Logging out during a test keeps the attempt in progress on the server (FE-EST-45).

#### Technical Notes

- File: `src/app/components/loginbar.tsx`.  
- E2E: `tests/e2e/logout.feature`.

#### Scope

- In scope: Logout.  
- Out of scope: "Log out of all devices".

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 1



## \[User Story\] FE-AUT-07 \- Email verification pages

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-07 - Email verification pages"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a newly registered student,  
I want to confirm my email through a link and resend it if needed,  
so that I can activate my account.

#### Context

- Backend: US-AUT-07, `POST /email-verifications`, `POST /email-verification-requests` (rate limits `verification` and `verification-email`)  
- Problem: No verification pages exist.  
- Expected behavior: `/verify-email?token=` confirms the address; `/verify-email/resend` sends a new link.

#### Acceptance Criteria

- [ ] Given I open a valid verification link, then I see "Email verified" and a "Log in" button that keeps `returnTo`.  
- [ ] Given an expired link (24 hours), then I see "This link has expired" and can request a new one.  
- [ ] Given the resend form, when I submit my email, then I always see the same confirmation message.  
- [ ] Edge case: A 429 on resend shows the countdown (FE-BASE-02).

#### Technical Notes

- Routes: `src/app/verify-email/page.tsx`, `src/app/verify-email/resend/page.tsx`.  
- E2E: `tests/e2e/email-verification.feature` (expired link and resend).

#### Scope

- In scope: Verification and resend pages.  
- Out of scope: Restricting to @udl.cat (open question in US-AUT-07).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-AUT-08 \- Change my password

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-AUT-08 - Change my password"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user,  
I want to change my password from my account settings,  
so that I can keep my account secure.

#### Context

- Backend: US-AUT-08  
- Problem: Not available.  
- Expected behavior: A form at `/me/security` with the current password, the new password and a confirmation.

#### Acceptance Criteria

- [ ] Given I enter my current password and a valid new one, then I see "Password updated", and the stored Basic credentials are replaced with the new ones so I stay logged in.  
- [ ] Given a wrong current password, then the form shows "Current password is incorrect".  
- [ ] Given the new password equals the current one, then the form shows an error without calling the server.  
- [ ] Edge case: Other sessions are closed by the backend; this browser stays logged in.

#### Technical Notes

- Route: `src/app/me/security/page.tsx`.  
- E2E: `tests/e2e/change-password.feature`.

#### Scope

- In scope: Change-password form.  
- Out of scope: Recovery flow (FE-AUT-03).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



# 3. Taking Tests and Results

## \[User Story\] FE-EST-01 \- Take a test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-01 - Take a test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to start a published test, answer its questions and have my answers saved as I go,  
so that I can assess my knowledge.

#### Context

- Backend: US-EST-01, US-EST-12, Context §2.4.3 (attempt status `in_progress`, server-side grading)  
- Problem: The core feature of the platform has no UI.  
- Expected behavior: `/tests/[id]/take` creates or continues an attempt, shows the questions, and saves each answer on the server.

#### Acceptance Criteria

- [ ] Given a published test, when I click "Start", then an attempt is created on the server and I see the questions with their options in the author's order, without any indication of the correct answers.  
- [ ] Given an attempt in progress, when I select or change an answer, then it is saved on the server automatically, and a "Saved" indicator confirms it (or "Not saved – retry" on failure).  
- [ ] Given the take page, then I can move between questions, and a progress bar shows answered and unanswered questions.  
- [ ] Given the test type, then the header clearly says "Official test" or "Practice (custom test)".  
- [ ] Edge case: If the test is withdrawn while I take it, I can still submit (US-EST-01), and the page explains that the result won't count unless the test is republished.

#### Technical Notes

- Route: `src/app/tests/[id]/take/page.tsx` (`"use client"` for answering; initial data from the server).  
- Services: `TestAttemptService.start(testId)`, `AnswerAttemptService.save(attemptId, questionId, optionId)`.  
- E2E: `tests/e2e/take-test.feature`, including a network check that correct answers are absent (FE-SEC-01).

#### Scope

- In scope: Starting, answering, autosave, navigation.  
- Out of scope: Time limits; resuming (FE-EST-45).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 8



## \[User Story\] FE-EST-02 \- Confirm submission

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-02 - Confirm submission"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a user taking a test (student or administrator),  
I want to confirm before my answers are graded,  
so that I avoid submitting by accident.

#### Context

- Backend: US-EST-02  
- Problem: One click could end an official attempt.  
- Expected behavior: A confirmation dialog with a summary, and a submit request that can't be sent twice.

#### Acceptance Criteria

- [ ] Given I click "Submit", then a dialog shows how many questions are answered and unanswered, and warns that unanswered questions score zero.  
- [ ] Given the dialog, when I cancel, then I return to the test with my answers intact.  
- [ ] Given I confirm, then the button shows "Submitting…" and is disabled, and I am taken to the results page (FE-EST-03).  
- [ ] Edge case: Double-clicking Confirm sends a single request; if the backend replies that the attempt is already submitted, I'm taken to its results.

#### Technical Notes

- Uses `ConfirmDialog` (FE-BASE-05).  
- Service: `TestAttemptService.submit(attemptId)`.  
- E2E: in `take-test.feature`.

#### Scope

- In scope: Confirmation dialog and submission.  
- Out of scope: Results page (FE-EST-03).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-EST-03 \- Results summary

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-03 - Results summary"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a user who has submitted a test,  
I want to see my score and counts right after submitting,  
so that I understand how I did.

#### Context

- Backend: US-EST-03, US-EST-04, US-EST-26  
- Problem: No results page exists.  
- Expected behavior: `/attempts/[id]` shows the stored score, the maximum score and the counts returned by the backend.

#### Acceptance Criteria

- [ ] Given a submitted attempt, then I see score / maximum score and the correct, incorrect and unanswered counts, all as stored by the server.  
- [ ] Given an official attempt by a student, then I see whether it improved my personal best for this test (FE-EST-35) and a link to the subject leaderboard.  
- [ ] Given a badge was awarded by this submission, then the page shows "You earned a badge: <name>" (based on the user badges returned after submission).  
- [ ] Given the page, then "Review answers" opens FE-EST-44 and "Retake" starts a new attempt (FE-EST-49).  
- [ ] Edge case: Opening another user's attempt shows "Not authorized" (backend returns 403).

#### Technical Notes

- Route: `src/app/attempts/[id]/page.tsx` (Server Component).  
- Administrator attempts show "Validation – not competitive" (FE-ADM-15).  
- E2E: in `take-test.feature`.

#### Scope

- In scope: Results summary.  
- Out of scope: Question-by-question review (FE-EST-44).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-EST-44 \- Question-by-question review

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-44 - Question-by-question review"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a user who has submitted a test,  
I want to see which questions I got right, wrong or left blank,  
so that I understand my result, including zero-point questions.

#### Context

- Backend: US-EST-44, Context §2.4.3, §2.4.5  
- Problem: The total score alone doesn't show which questions were missed.  
- Expected behavior: `/attempts/[id]/review` lists each question with my answer, the correct answer and the points awarded.  
- Dependency: Showing the exact version taken requires question versioning (Context §4, "Historical question versions").

#### Acceptance Criteria

- [ ] Given my submitted attempt, then each question shows my selected option (or "Unanswered"), the correct option, and the `awarded_score` as stored.  
- [ ] Given a question worth zero points, then it shows "0 points – not scored" and still marks whether I was right.  
- [ ] Given the filter, when I choose Correct, Incorrect or Unanswered, then only those questions are shown.  
- [ ] Edge case: If the test was edited after my attempt, a notice says "This test was edited after your attempt; scores are as recorded" (old question text can't be reconstructed, Context §2.4.5).

#### Technical Notes

- Route: `src/app/attempts/[id]/review/page.tsx`.  
- E2E: `tests/e2e/attempt-review.feature`.

#### Scope

- In scope: Review page and filter.  
- Out of scope: Explanations per question.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-EST-45 \- Continue an unfinished attempt

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-45 - Continue an unfinished attempt"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to continue a test I started but didn't submit,  
so that I don't lose my answers if I close the page.

#### Context

- Backend: US-EST-45, Context §2.4.3 (`in_progress`, `abandoned`)  
- Problem: Nothing tells me I have an attempt in progress.  
- Expected behavior: Detail pages and my history show "Continue" for attempts in progress; saved answers are restored.

#### Acceptance Criteria

- [ ] Given I have an attempt in progress, when I open the test detail page, then I see "Continue" instead of "Start".  
- [ ] Given I click "Continue", then the take page opens with my saved answers selected.  
- [ ] Given my history, then attempts in progress appear in an "In progress" section, separate from submitted ones.  
- [ ] Edge case: An `abandoned` attempt is shown as "Abandoned – not graded" and can't be continued.

#### Technical Notes

- Reuses the FE-EST-01 page; `TestAttemptService.getInProgress(testId)`.  
- Automatic submission after 7 days (US-EST-45) is backend behaviour; the UI shows whatever status is returned.  
- E2E: `tests/e2e/resume-attempt.feature`.

#### Scope

- In scope: Continue action and restoring answers.  
- Out of scope: Time limits.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-EST-49 \- Retake a test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-49 - Retake a test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to retake a test I already completed,  
so that I can keep practising.

#### Context

- Backend: US-EST-49, Context §2.4.2 (personal best)  
- Problem: Users don't know whether a retake affects the ranking.  
- Expected behavior: Retakes are allowed; for official tests, the UI explains that only a strictly higher score improves the ranking.  
- Dependency: US-EST-49 says only the first attempt counts; Context §2.4.2 (followed here) says personal best. Confirm with the backend team.

#### Acceptance Criteria

- [ ] Given an official test I completed, when I click "Retake", then a dialog says "Your leaderboard score only changes if you beat your best (<best>)" before the attempt starts.  
- [ ] Given a custom test, then "Retake" starts a new practice attempt without that dialog.  
- [ ] Given the retake is graded, then the results page says whether the personal best improved.  
- [ ] Edge case: An equal score is shown as "Same as your best – ranking unchanged".

#### Technical Notes

- Reuses FE-EST-01 and FE-EST-03.  
- E2E: scenario in `take-test.feature`.

#### Scope

- In scope: Retake action and messaging.  
- Out of scope: Changing the counting rule.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



# 4. Custom Tests

## \[User Story\] FE-EST-07 \- Create a custom test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-07 - Create a custom test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to create a custom test for a subject,  
so that I can practise with my own content.

#### Context

- Backend: US-EST-07, Context §2.4.4 (`test_type=custom`, `status=draft`, `is_public=false`)  
- Problem: No editor exists.  
- Expected behavior: `/my-tests/new` creates a draft and opens the editor.

#### Acceptance Criteria

- [ ] Given I'm logged in, when I submit a title and an active subject (and an optional description), then a custom test is created as Draft and I'm taken to its editor (FE-EST-14).  
- [ ] Given the subject selector, then it only lists active subjects.  
- [ ] Given the request body, then the client never sends `test_type=official` or `status=published`.  
- [ ] Edge case: Difficulty and tags fields are shown only if the backend supports them.

#### Technical Notes

- Route: `src/app/my-tests/new/page.tsx`.  
- Service: `TestService.createCustomTest()`.  
- E2E: `tests/e2e/custom-test.feature`.

#### Scope

- In scope: Creation form.  
- Out of scope: Questions (FE-EST-14).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-EST-08 \- Edit my custom test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-08 - Edit my custom test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a custom test,  
I want to edit my test's details,  
so that I can correct or improve it.

#### Context

- Backend: US-EST-08, Context §2.4.5  
- Problem: Edits to a test with attempts must be handled with care.  
- Expected behavior: The editor saves title, description and subject; tests with attempts show a warning.

#### Acceptance Criteria

- [ ] Given I'm the author, when I edit title, description or subject and save, then the changes are stored and shown.  
- [ ] Given the test has submitted attempts, then the editor shows "N attempts exist; past scores won't change" before saving.  
- [ ] Given I'm not the author, then the editor shows "Not authorized" (backend 403) and no edit controls appear on the detail page.  
- [ ] Edge case: If my changes to a published test would break the publication rules, the backend errors are shown in the checklist (FE-EST-39).

#### Technical Notes

- Route: `src/app/my-tests/[id]/edit/page.tsx`.  
- Service: `TestService.update()` (PATCH).  
- E2E: `tests/e2e/custom-test.feature`.

#### Scope

- In scope: Editing test details.  
- Out of scope: Moderation (FE-ADM-21).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-09 \- Delete my custom test or make it private

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-09 - Delete my custom test or make it private"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a custom test,  
I want to delete a test nobody has attempted, or make it private if it has attempts,  
so that I manage my content without destroying results.

#### Context

- Backend: US-EST-09, US-EST-40, Context §2.4.5  
- Problem: Deleting a test with attempts would destroy other users' results.  
- Expected behavior: "Delete" is offered only when the backend allows it; otherwise the UI offers "Make private".

#### Acceptance Criteria

- [ ] Given my test has no attempts, when I click "Delete" and confirm, then it is deleted and disappears from My tests.  
- [ ] Given it has attempts, then "Delete" is replaced by "Make private", with a message saying how many attempts exist.  
- [ ] Given the backend still rejects a delete (for example because of a race), then the error is shown and the test stays.  
- [ ] Edge case: Previews don't count as attempts; attempts in progress do.

#### Technical Notes

- Uses `ConfirmDialog` (FE-BASE-05).  
- Service: `TestService.delete()`, `TestService.setVisibility()`.  
- E2E: in `custom-test.feature`.

#### Scope

- In scope: Deletion and the private alternative.  
- Out of scope: Account deletion (FE-EST-48).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-10 \- Save a draft

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-10 - Save a draft"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test,  
I want to save my test as a draft and continue later,  
so that I can build it over several sessions.

#### Context

- Backend: US-EST-10  
- Problem: Authors need to work in several sessions.  
- Expected behavior: Drafts save without publication checks and can be reopened from My tests.

#### Acceptance Criteria

- [ ] Given I'm editing, when I click "Save draft", then my changes are saved without checking publication rules.  
- [ ] Given I leave with unsaved changes, then the browser warns me before navigating away.  
- [ ] Given a draft, when I reopen it later from My tests, then I continue where I left off.  
- [ ] Edge case: Incomplete questions are saved and highlighted in the editor.

#### Technical Notes

- Editor state: `react-hook-form` with `useFieldArray` for questions.  
- E2E: in `custom-test.feature`.

#### Scope

- In scope: Saving and reopening drafts.  
- Out of scope: Publishing (FE-EST-13).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-11 \- "My tests" list with status

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-11 - "My tests" list with status"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a custom test,  
I want to see each of my tests' status,  
so that I can manage their availability.

#### Context

- Backend: US-EST-11, Context §2.4.4  
- Problem: There's no list of my own tests.  
- Expected behavior: `/my-tests` lists my tests with Draft / Published·Public / Published·Private / Withdrawn badges.

#### Acceptance Criteria

- [ ] Given I open My tests, then each test shows title, subject, status badge, number of attempts and last modified date.  
- [ ] Given the status filter, when I choose a status, then only those tests are shown.  
- [ ] Given a test withdrawn by moderation, then it shows "Withdrawn" and no edit, publish or visibility actions.  
- [ ] Edge case: The UI never claims that I was notified about a withdrawal (Context §2.4.9).

#### Technical Notes

- Route: `src/app/my-tests/page.tsx`.  
- Service: `TestService.getMyTests()`.  
- E2E: `tests/e2e/my-tests.feature`.

#### Scope

- In scope: Status list and filter.  
- Out of scope: Official tests status (FE-ADM-14).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-12 \- Practise with custom tests

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-12 - Practise with custom tests"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to take custom tests,  
so that I can practise without affecting the leaderboards.

#### Context

- Backend: US-EST-12, Context §2.4.3  
- Problem: Custom attempts must look clearly non-competitive.  
- Expected behavior: Custom tests use the same take and results pages, labelled "Practice".

#### Acceptance Criteria

- [ ] Given a public custom test, when I take and submit it, then I see my results with a "Practice – doesn't count for rankings" label.  
- [ ] Given my history, then the attempt appears with type "Practice".  
- [ ] Given one of my own private published tests, then I can take it as its author.  
- [ ] Edge case: Custom tests can be retaken any number of times.

#### Technical Notes

- Reuses FE-EST-01, FE-EST-03.  
- E2E: scenario in `take-test.feature`.

#### Scope

- In scope: Practice labelling.  
- Out of scope: Competitive scoring.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 1



## \[User Story\] FE-EST-13 \- Publish my custom test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-13 - Publish my custom test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a custom test,  
I want to publish my test when it meets the requirements,  
so that I can share it.

#### Context

- Backend: US-EST-13, US-EST-23, Context §2.4.4  
- Problem: Publishing must explain failures clearly.  
- Expected behavior: "Publish" runs the backend validation; on success the status changes, on failure the checklist (FE-EST-39) opens.

#### Acceptance Criteria

- [ ] Given my draft passes validation, when I click "Publish" and choose Public or Private, then the status becomes Published and, if Public, it appears in the catalog.  
- [ ] Given it fails, then the test stays Draft and the checklist shows every failing rule returned by the server.  
- [ ] Given a published custom test, then its detail page shows my username as author.  
- [ ] Edge case: A test withdrawn by moderation has no Publish button.

#### Technical Notes

- Service: `TestService.publish(id, isPublic)`.  
- E2E: in `custom-test.feature`.

#### Scope

- In scope: Publishing.  
- Out of scope: Validation rules (backend, US-EST-23).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-EST-38 \- Set the visibility of my published test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-38 - Set the visibility of my published test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a custom test,  
I want to switch my published test between public and private,  
so that I control who can find and take it.

#### Context

- Backend: US-EST-38, Context §2.4.4  
- Problem: There's no visibility control.  
- Expected behavior: A Public/Private switch on published custom tests.  
- Dependency: Private means link-only for authenticated users (US-EST-38). FE-COM-05 follows this access rule.

#### Acceptance Criteria

- [ ] Given a public test, when I switch it to Private, then it disappears from the catalog, search, subject pages and my public profile.  
- [ ] Given a private test, when I switch it to Public, then it appears in those places again.  
- [ ] Given the switch, then it explains what Private means (hidden from public listings; signed-in users with the direct link can take it, per Context §2.4.4).
- [ ] Edge case: Withdrawn tests have no visibility switch; changing visibility never affects stored attempts.

#### Technical Notes

- Service: `TestService.setVisibility(id, isPublic)` (PATCH `isPublic`).
- E2E: in `custom-test.feature`.

#### Scope

- In scope: Visibility switch.  
- Out of scope: Official tests (always public when published).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 1



# 5. Test Editor (Questions and Answers)

## \[User Story\] FE-EST-14 \- Add, edit and delete questions

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-14 - Add, edit and delete questions"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test (student for custom tests, administrator for official tests),  
I want to manage the questions of my test,  
so that I can build and correct its content.

#### Context

- Backend: US-EST-14, US-EST-15, US-EST-16  
- Problem: The editor has no question management.  
- Expected behavior: A question list in the editor with add, edit and delete.

#### Acceptance Criteria

- [ ] Given the editor, when I click "Add question" and enter a statement, then the question is added at the end with a default score of 1.  
- [ ] Given a question, when I edit its statement and save, then the change is stored.  
- [ ] Given a question, when I delete it and confirm, then it is removed and the remaining questions are renumbered.  
- [ ] Given an empty statement, then the field shows a validation error.  
- [ ] Edge case: If the backend reports an edit conflict (409, for example two administrators editing), I see "This test was changed by someone else – reload" instead of my changes silently overwriting theirs.

#### Technical Notes

- Component: `src/app/my-tests/[id]/edit/QuestionList.tsx` (reused by the admin editor).  
- Service: `QuestionService`.  
- E2E: `tests/e2e/test-editor.feature`.

#### Scope

- In scope: Question CRUD in the editor.  
- Out of scope: Images, multiple correct answers, open questions.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-EST-17 \- Define answer options and the correct answer

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-17 - Define answer options and the correct answer"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test (student for custom tests, administrator for official tests),  
I want to add options to a question and mark exactly one as correct,  
so that the test can be graded automatically.

#### Context

- Backend: US-EST-17, US-EST-18, Context §2.4.3 (single choice)  
- Problem: Questions need options and an answer key.  
- Expected behavior: Each question has a list of options and a radio button to choose the correct one.

#### Acceptance Criteria

- [ ] Given a question, when I add, edit or remove options, then the changes are saved in the order I defined.  
- [ ] Given the options, when I mark one as correct, then any previously marked option is unmarked (radio behaviour).  
- [ ] Given two identical options, then the editor flags them.  
- [ ] Edge case: A draft can have questions with no correct option; they are highlighted, and publishing fails (FE-EST-39).

#### Technical Notes

- Use radio inputs for "correct" so only one can be selected.  
- E2E: in `test-editor.feature`.

#### Scope

- In scope: Options and answer key.  
- Out of scope: Shuffling options.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-EST-19 \- Set question scores

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-19 - Set question scores"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test (student for custom tests, administrator for official tests),  
I want to assign a score to each question and see the test total,  
so that the final result is calculated as I intend.

#### Context

- Backend: US-EST-19, Context §2.4.3 (non-negative integers)  
- Problem: Question weights aren't editable.  
- Expected behavior: A score input per question and a live "Maximum score" total.

#### Acceptance Criteria

- [ ] Given a question, then its score accepts whole numbers of 0 or more (default 1).  
- [ ] Given I change scores, then the editor shows the updated maximum score (the backend recalculates `max_score` on save).  
- [ ] Given a zero score, then the question is labelled "Not scored".  
- [ ] Edge case: On a test with submitted attempts, a notice explains that past scores won't change (Context §2.4.5).

#### Technical Notes

- Input `type=number`, `min=0`, `step=1`.  
- E2E: in `test-editor.feature`.

#### Scope

- In scope: Score inputs and total.  
- Out of scope: Negative marking (open question in US-EST-19).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 1



## \[User Story\] FE-EST-20 \- Reorder questions

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-20 - Reorder questions"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test (student for custom tests, administrator for official tests),  
I want to change the order of the questions,  
so that they follow the order I want.

#### Context

- Backend: US-EST-20  
- Problem: Order can't be changed.  
- Expected behavior: Up/down buttons (keyboard accessible) and optional drag and drop.

#### Acceptance Criteria

- [ ] Given the editor, when I use the up/down controls, then the question moves one position.  
- [ ] Given I save, then the new order is stored and shown when the test is taken.  
- [ ] Given keyboard-only use, then reordering works without a mouse.  
- [ ] Edge case: Drag and drop is optional; the buttons are required.

#### Technical Notes

- E2E: in `test-editor.feature`.

#### Scope

- In scope: Reordering.  
- Out of scope: Random order.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 2



## \[User Story\] FE-EST-21 \- Preview my test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-21 - Preview my test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test (student or administrator),  
I want to preview my test as a taker would see it,  
so that I can check it before publishing.

#### Context

- Backend: US-EST-21, Context §2.4.3 (`attempt_type=validation` for admin runs)  
- Problem: Authors can't see the test from a taker's point of view.  
- Expected behavior: A clearly labelled preview mode that stores nothing in history or rankings.

#### Acceptance Criteria

- [ ] Given my test, when I open "Preview", then I see it exactly as on the take page, with a "Preview" banner.  
- [ ] Given I submit the preview, then I see the graded result and nothing appears in my history.  
- [ ] Given a draft with incomplete questions, then they are shown highlighted in the preview.  
- [ ] Edge case: Leaving the preview returns me to the editor.

#### Technical Notes

- Route: `src/app/my-tests/[id]/preview/page.tsx`.  
- Depends on how the backend grades previews (endpoint or `validation` attempt type).  
- E2E: `tests/e2e/preview.feature`.

#### Scope

- In scope: Preview mode.  
- Out of scope: Answer-key view (FE-EST-22).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-EST-22 \- Answer-key view

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-22 - Answer-key view"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test (student or administrator),  
I want to review all correct answers and scores in one view,  
so that I can check that grading is right.

#### Context

- Backend: US-EST-22  
- Problem: Wrong keys produce wrong scores.  
- Expected behavior: An answer-key tab in the editor listing each question, its correct option and score.

#### Acceptance Criteria

- [ ] Given the answer-key tab, then I see each question with its correct option and score.  
- [ ] Given the tab, then the maximum score shown equals the sum of the question scores returned by the backend.  
- [ ] Given a question without a correct option, then it is highlighted as an error.  
- [ ] Edge case: This tab is available only to the author (and administrators for official tests).

#### Technical Notes

- Tab inside the editor.  
- E2E: in `test-editor.feature`.

#### Scope

- In scope: Answer-key view.  
- Out of scope: Validation by other admins (FE-ADM-16).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 1



## \[User Story\] FE-EST-39 \- Publication checklist

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-39 - Publication checklist"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As the author of a test (student or administrator),  
I want to see exactly what prevents my test from being published,  
so that I can fix it.

#### Context

- Backend: US-EST-23, US-EST-39, Context §2.4.4  
- Problem: A generic "can't publish" message forces authors to hunt for the problem.  
- Expected behavior: A checklist built from the backend validation response, each item linking to its question or field.

#### Acceptance Criteria

- [ ] Given I open "Publication check" or click "Publish", then I see each rule as passed or failed, as returned by the server.  
- [ ] Given a failed rule, then the message names the question or field (for example "Question 4 has no correct answer").  
- [ ] Given I click a failed item, then the editor scrolls to and focuses that question or field.  
- [ ] Edge case: The UI doesn't hardcode thresholds (minimum questions, options per question); it shows what the backend reports.

#### Technical Notes

- Component: `PublicationChecklist.tsx`, reused by the admin editor.  
- Depends on the backend returning structured validation errors (US-EST-23).  
- E2E: in `custom-test.feature`.

#### Scope

- In scope: Checklist display.  
- Out of scope: The rules (backend).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



# 6. History and Progress

## \[User Story\] FE-EST-24 \- My test history

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-24 - My test history"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to see my submitted attempts,  
so that I can follow my progress.

#### Context

- Backend: US-EST-24  
- Problem: There's no history page.  
- Expected behavior: `/me/history` lists my submitted attempts, newest first.

#### Acceptance Criteria

- [ ] Given I open my history, then I see each attempt with date, subject, test, type (Official/Practice), score / max, correct and incorrect counts.  
- [ ] Given an attempt, when I click it, then its results open (FE-EST-03).  
- [ ] Given an attempt on a withdrawn test, then it shows "Test withdrawn – not counting" (FE-COM-11).  
- [ ] Edge case: Only my own attempts are listed; opening `/me/history` while logged out redirects to login.

#### Technical Notes

- Route: `src/app/me/history/page.tsx`.  
- Service: `TestAttemptService.getMyAttempts(page)`.  
- E2E: `tests/e2e/history.feature`.

#### Scope

- In scope: History list.  
- Out of scope: Filters (FE-EST-25).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-EST-25 \- Filter my history

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-25 - Filter my history"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to filter my history by subject, date range and type,  
so that I can find a result quickly.

#### Context

- Backend: US-EST-25  
- Problem: Long histories are hard to scan.  
- Expected behavior: Combinable filters kept in the URL.

#### Acceptance Criteria

- [ ] Given my history, when I choose a subject, then only that subject's attempts are shown.  
- [ ] Given a date range, then only attempts submitted in it are shown.  
- [ ] Given combined filters, then only matching attempts are shown, and "Clear filters" resets them.  
- [ ] Edge case: With no matches, I see an empty state.

#### Technical Notes

- Filters in `searchParams`.  
- E2E: in `history.feature`.

#### Scope

- In scope: History filters.  
- Out of scope: Export.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-35 \- Personal best and attempt count

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-35 - Personal best and attempt count"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to see my best score and number of attempts for each test,  
so that I understand my progress.

#### Context

- Backend: US-EST-35, Context §2.4.2  
- Problem: With retakes, the best score and the last score get confused.  
- Expected behavior: Test detail pages and my progress view show the number of submitted attempts and the personal best.

#### Acceptance Criteria

- [ ] Given I have submitted attempts, then the test detail page shows "Attempts: N · Best: X / max".  
- [ ] Given an official test, then the best is labelled "Counts for the leaderboard" (if the test is currently published).  
- [ ] Given attempts in progress or previews, then they aren't counted.  
- [ ] Edge case: For administrators, the label says "Validation – not competitive".

#### Technical Notes

- Values come from the backend; the UI doesn't recompute the best.  
- E2E: in `take-test.feature`.

#### Scope

- In scope: Personal best display.  
- Out of scope: Subject breakdown (FE-EST-36).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-36 \- My subject and global score breakdown

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-36 - My subject and global score breakdown"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to see which official tests make up my subject and global totals,  
so that I can check my ranking and see where to improve.

#### Context

- Backend: US-EST-36, Context §2.4.2  
- Problem: Students can't see how their totals are built.  
- Expected behavior: `/me/scores` lists, per subject, each eligible official test with its counted best score and the subject total.

#### Acceptance Criteria

- [ ] Given my scores page, when I open a subject, then I see each eligible official test with my counted score (0 if never completed) and the subject total.  
- [ ] Given the totals, then the subject total matches my subject leaderboard entry and the global total matches my global entry.  
- [ ] Given a withdrawn test I attempted, then it is listed as "Not counting" with no contribution.  
- [ ] Edge case: Only I can see my breakdown.

#### Technical Notes

- Route: `src/app/me/scores/page.tsx`.  
- Prefer a backend endpoint that returns the breakdown; don't recalculate rankings in the client.  
- E2E: `tests/e2e/score-breakdown.feature`.

#### Scope

- In scope: Private breakdown.  
- Out of scope: Breakdowns for past periods.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-EST-37 \- Results after a test is withdrawn

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-37 - Results after a test is withdrawn"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want my attempts to stay visible after a test is withdrawn,  
so that I keep the evidence of my work.

#### Context

- Backend: US-EST-37, Context §2.4.2  
- Problem: Withdrawal could look like lost data.  
- Expected behavior: Attempts stay in history with a label; the withdrawn test itself can't be opened or retaken.

#### Acceptance Criteria

- [ ] Given a test I attempted is withdrawn, then the attempt still appears in my history with date and score.  
- [ ] Given I open the attempt, then I see its results and the label "Test withdrawn – doesn't count".  
- [ ] Given the test is republished, then the label disappears.  
- [ ] Edge case: From history, "Retake" isn't offered for a withdrawn test.

#### Technical Notes

- Covered by FE-EST-24 and FE-EST-03 rendering rules.  
- E2E: scenario in `history.feature`.

#### Scope

- In scope: Labels and availability.  
- Out of scope: Recalculation (backend).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 1



# 7. Badges and Profile

## \[User Story\] FE-EST-27 \- My badges

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-27 - My badges"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to see the badges I've earned,  
so that I can track my achievements.

#### Context

- Backend: US-EST-27, US-EST-26, Context §2.4.6  
- Problem: There's no badges page.  
- Expected behavior: `/me/badges` lists earned badges with name, icon and date earned.

#### Acceptance Criteria

- [ ] Given I've earned badges, then I see each one with name, icon, description and `earned_at` date.  
- [ ] Given I have none, then an empty state links to the requirements (FE-EST-28).  
- [ ] Given a badge that has since been deactivated, then I still see it.  
- [ ] Edge case: Administrator accounts don't have this page in their navigation.

#### Technical Notes

- Route: `src/app/me/badges/page.tsx`.  
- Service: `UserBadgeService.getMine()`.  
- E2E: `tests/e2e/badges.feature`.

#### Scope

- In scope: Earned badges list.  
- Out of scope: Requirements (FE-EST-28).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 2



## \[User Story\] FE-EST-28 \- Badge requirements and progress

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-28 - Badge requirements and progress"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to see what each badge requires and how close I am,  
so that I know what to aim for.

#### Context

- Backend: US-EST-28, Context §2.4.6  
- Problem: Students don't know how to earn badges.  
- Expected behavior: A "All badges" tab listing active badges with requirements and, where the backend provides it, my progress.

#### Acceptance Criteria

- [ ] Given the tab, then each active badge shows name, icon and a human-readable requirement built from `requirement_type` and `requirement_value` (for example "Complete 5 official tests").  
- [ ] Given a badge I haven't earned, then I see my progress (for example 3 / 5) if the backend returns it.  
- [ ] Given a badge I've earned, then it is marked "Earned".  
- [ ] Edge case: Unknown requirement types show the raw description, never a code expression.

#### Technical Notes

- Map `requirement_type` to labels in `src/lib/badgeRequirements.ts`.  
- E2E: in `badges.feature`.

#### Scope

- In scope: Requirement and progress display.  
- Out of scope: Awarding (backend).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 2



## \[User Story\] FE-EST-41 \- Show or hide my badges on my public profile

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-41 - Show or hide my badges on my public profile"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to choose which earned badges appear on my public profile,  
so that I control which achievements others see.

#### Context

- Backend: US-EST-41, Context §2.4.6 (`USER_BADGE.is_visible` exists)  
- Problem: No visibility control.  
- Expected behavior: A show/hide switch per earned badge that updates `is_visible`.

#### Acceptance Criteria

- [ ] Given an earned badge, when I hide it, then it no longer appears on my public profile (FE-COM-08).  
- [ ] Given a hidden badge, then I still see it in My badges, marked "Hidden".  
- [ ] Given newly earned badges, then they're visible by default (as the backend sets them).  
- [ ] Edge case: If the update fails, the switch reverts and shows an error.

#### Technical Notes

- Service: `UserBadgeService.setVisible(id, visible)` (PATCH).  
- E2E: in `badges.feature`.

#### Scope

- In scope: Per-badge visibility.  
- Out of scope: Whole-profile privacy (FE-EST-46).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 1



## \[User Story\] FE-EST-29 \- My private profile page

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-29 - My private profile page"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to see my account details and an activity summary,  
so that I have one place for my data.

#### Context

- Backend: US-EST-29  
- Problem: The template `users/[id]` page only shows the username and email.  
- Expected behavior: `/me` shows account details and, for students, an activity summary.

#### Acceptance Criteria

- [ ] Given I open `/me`, then I see my username, email and registration date.  
- [ ] Given I'm a student, then I also see completed tests, my subject and global positions, and my number of badges.  
- [ ] Given the page, then it links to Edit profile (FE-EST-30), Security (FE-AUT-08), My badges and History.  
- [ ] Edge case: Administrators don't see positions or badges.

#### Technical Notes

- Route: `src/app/me/page.tsx`.  
- E2E: `tests/e2e/my-profile.feature`.

#### Scope

- In scope: Private profile page.  
- Out of scope: Public profile (FE-COM-08).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-30 \- Edit my profile

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-30 - Edit my profile"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to edit the profile fields I'm allowed to change,  
so that my information stays up to date.

#### Context

- Backend: US-EST-30  
- Problem: Editable fields aren't defined in the UI.  
- Expected behavior: An edit form with only the fields the backend allows.  
- Dependency: Avatar and bio exist only if the backend model adds them.

#### Acceptance Criteria

- [ ] Given `/me/edit`, when I change the allowed fields (as defined by US-EST-30 and the backend model) and save, then the changes are shown.  
- [ ] Given a username already in use, then the field shows the backend error.  
- [ ] Given the form, then it never sends role, scores, history or badges.  
- [ ] Edge case: If avatars are supported, files over 2 MB or not JPG/PNG/WebP are rejected before uploading.

#### Technical Notes

- Route: `src/app/me/edit/page.tsx`.  
- If the username changes, update the stored Basic credentials or ask the user to log in again (the backend decides).  
- E2E: in `my-profile.feature`.

#### Scope

- In scope: Profile edit form.  
- Out of scope: Changing email.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-42 \- Optional public profile details (full name, email)

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-42 - Optional public profile details (full name, email)"
labels: ["user-story", "frontend", "enhancement", "blocked"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to choose whether my full name and email appear publicly,  
so that I control my personal data.

#### Context

- Backend: US-EST-42, Context §2.4.7  
- Problem: There's no persistent privacy setting in the model.  
- Expected behavior: Until the backend stores the preference, the UI shows no toggles and keeps both private.  
- Dependency: Persistent profile visibility settings (Context §4, "Profile privacy preferences").

#### Acceptance Criteria

- [ ] Given the backend has no privacy preference fields, then no "Show full name / email" toggles are displayed, and the public profile never shows them.  
- [ ] Given the backend adds the fields, then two opt-in toggles appear, both off by default, and the email toggle shows a warning that it becomes visible to others.  
- [ ] Given both are off, then neither the page nor the client props include full name or email.  
- [ ] Edge case: A toggle is only shown as saved after the server confirms it.

#### Technical Notes

- Feature flag: `NEXT_PUBLIC_FEATURE_PROFILE_PRIVACY`.

#### Scope

- In scope: Opt-in toggles once supported.  
- Out of scope: Profile visibility (FE-EST-46).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 2



## \[User Story\] FE-EST-46 \- Privacy settings (private profile, anonymous in leaderboards)

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-46 - Privacy settings (private profile, anonymous in leaderboards)"
labels: ["user-story", "frontend", "enhancement", "blocked"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to make my profile private and appear anonymously in leaderboards,  
so that I control what others see.

#### Context

- Backend: US-EST-46, Context §2.4.7  
- Problem: No settings exist in the model.  
- Expected behavior: Settings page section, enabled only when the backend supports it.  
- Dependency: Persistent privacy settings in USER (Context §4).

#### Acceptance Criteria

- [ ] Given the backend supports the settings, when I make my profile private, then others only see my username and "This profile is private".  
- [ ] Given I choose anonymous, then leaderboards show "Anonymous student" in my position, and I still see my own row highlighted with my name.  
- [ ] Given a change, then it applies on the next page load everywhere.  
- [ ] Edge case: Until supported, the settings section isn't shown.

#### Technical Notes

- Feature flag: `NEXT_PUBLIC_FEATURE_PROFILE_PRIVACY`.

#### Scope

- In scope: Privacy settings UI.  
- Out of scope: Badge visibility (FE-EST-41).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-EST-48 \- Delete my account

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-48 - Delete my account"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a student,  
I want to delete my account and personal data,  
so that I can exercise my right to erasure (GDPR).

#### Context

- Backend: US-EST-48  
- Problem: No self-service deletion.  
- Expected behavior: A "Delete account" section in `/me/security` with password confirmation.

#### Acceptance Criteria

- [ ] Given I click "Delete account", then a dialog explains what happens (personal data deleted, tests with attempts kept as private) and asks me to type my password.  
- [ ] Given I confirm, then my account is deleted, the credentials are cleared and I see the home page with "Your account has been deleted".  
- [ ] Given a wrong password, then the deletion is rejected.  
- [ ] Edge case: If I'm the last administrator, the backend error is shown.

#### Technical Notes

- Uses `ConfirmDialog` with a password field.  
- E2E: `tests/e2e/delete-account.feature`.

#### Scope

- In scope: Account deletion UI.  
- Out of scope: Data export.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



# 8. Reports and Issues

## \[User Story\] FE-EST-32 \- Report a test or a question

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-32 - Report a test or a question"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to report a test or a specific question,  
so that administrators can review it.

#### Context

- Backend: US-EST-32, Context §2.4.1, `POST /reports` (rate limit `reports`: 10 per hour per user)  
- Problem: There's no way to flag content.  
- Expected behavior: A "Report" action on the test detail page and on each question in the review, opening a form with reason and description.

#### Acceptance Criteria

- [ ] Given a published test, when I click "Report test", then a form lets me choose a reason (incorrect, duplicated, inappropriate, other) and add a description; submitting creates a report with `test_id` set and `question_id` empty.  
- [ ] Given the review page (FE-EST-44), when I click "Report question", then the report is sent with both `test_id` and `question_id`.  
- [ ] Given I already have an open report for the same target, then I see "You've already reported this".  
- [ ] Edge case: The Report action isn't shown on my own tests; a 429 shows the countdown.

#### Technical Notes

- Component: `ReportDialog.tsx`.  
- Service: `ReportService.create()`.  
- E2E: `tests/e2e/report-content.feature`.

#### Scope

- In scope: Test and question reports.  
- Out of scope: Platform problems (FE-EST-33).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-EST-33 \- Report a platform problem

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-33 - Report a platform problem"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to report a problem with the platform,  
so that it can be fixed.

#### Context

- Backend: US-EST-33, Context §2.4.1 (`test_id` and `question_id` both empty)  
- Problem: There's no bug-report channel.  
- Expected behavior: A form at `/report-a-problem/new` with reason, description and the page URL pre-filled.

#### Acceptance Criteria

- [ ] Given the form, when I submit a reason and a description, then the report is created and I see its reference number.  
- [ ] Given I opened the form from a page's "Report a problem" link, then the page URL is pre-filled.  
- [ ] Given the form, then visitors are sent to log in first (FE-AUT-04).  
- [ ] Edge case: The screenshot upload is shown only if the backend supports attachments.

#### Technical Notes

- Route: `src/app/report-a-problem/new/page.tsx`.  
- E2E: `tests/e2e/report-problem.feature`.

#### Scope

- In scope: Platform problem form.  
- Out of scope: Content reports (FE-EST-32).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-EST-43 \- Track my reports

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-43 - Track my reports"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As a user who submitted a report,  
I want to see the status of my reports,  
so that I know whether they were addressed.

#### Context

- Backend: US-EST-43, Context §2.4.1 (`pending`, `in_review`, `resolved`, `dismissed`)  
- Problem: Reporters get no feedback.  
- Expected behavior: `/me/reports` lists my reports with their status.

#### Acceptance Criteria

- [ ] Given I open My reports, then I see each report with date, target (test, question or platform), reason and status badge.  
- [ ] Given a closed report, then I see when it was closed.  
- [ ] Given the list, then it only contains my own reports.  
- [ ] Edge case: The UI doesn't promise a notification on closure until notifications exist (FE-EST-47).

#### Technical Notes

- Route: `src/app/me/reports/page.tsx`.  
- E2E: `tests/e2e/my-reports.feature`.

#### Scope

- In scope: Report tracking.  
- Out of scope: Discussion threads.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 2



# 9. Notifications (blocked)

## \[User Story\] FE-EST-47 \- Notification centre

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-47 - Notification centre"
labels: ["user-story", "frontend", "enhancement", "blocked"]
assignees: []
```

&nbsp;

#### Story

As an authenticated user (student or administrator),  
I want to see my notifications in one place,  
so that I don't miss events that affect me.

#### Context

- Backend: US-EST-47, US-EST-34, US-ADM-32, Context §2.4.9  
- Problem: No notification model exists.  
- Expected behavior: A bell icon with an unread counter and a list, once the backend design exists.  
- Dependency: Notification persistence and delivery design (Context §2.4.9, §4).

#### Acceptance Criteria

- [ ] Given unread notifications, then the bell shows the count.  
- [ ] Given I open the list, then I see notifications newest first, each linking to its content.  
- [ ] Given I open or mark one as read, then the counter updates.  
- [ ] Edge case: Until the backend supports notifications, the bell isn't shown.

#### Technical Notes

- Feature flag: `NEXT_PUBLIC_FEATURE_NOTIFICATIONS`. Polling or SSE decided with the backend design.

#### Scope

- In scope: Notification UI.  
- Out of scope: Email preferences.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-EST-34 \- See that my custom test was withdrawn by moderation

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-EST-34 - See that my custom test was withdrawn by moderation"
labels: ["user-story", "frontend", "enhancement", "blocked"]
assignees: []
```

&nbsp;

#### Story

As a student author,  
I want to know when and why my test was withdrawn,  
so that I understand what happened.

#### Context

- Backend: US-EST-34, US-ADM-32, Context §2.4.9  
- Problem: Authors only see the status change.  
- Expected behavior: Today: the Withdrawn status in My tests. Later: a notification with reason and date.  
- Dependency: Moderation reason field and notifications (Context §2.4.9).

#### Acceptance Criteria

- [ ] Given my test was withdrawn, then My tests and the test page show "Withdrawn" (works today with `TEST.status`).  
- [ ] Given the backend stores a moderation reason, then it is shown next to the status.  
- [ ] Given notifications exist, then I receive one with title, reason and date (FE-EST-47).  
- [ ] Edge case: Until then, no text says "You were notified".

#### Technical Notes

- Reuses FE-EST-11.

#### Scope

- In scope: Withdrawal display and notification.  
- Out of scope: Appeals.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



# 10. Administration Panel

## \[User Story\] FE-ADM-01 \- Administration panel

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-01 - Administration panel"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want a central administration panel,  
so that I can reach every admin feature from one place.

#### Context

- Backend: US-ADM-01, US-ADM-02  
- Problem: No admin area exists.  
- Expected behavior: `/admin` with a sidebar and counters for pending work.

#### Acceptance Criteria

- [ ] Given I'm an administrator, then the navbar shows "Administration", linking to `/admin`.  
- [ ] Given the panel, then the sidebar lists Subjects, Official tests, Moderation, Content reports, Platform problems, Badges, Users, Statistics and (when available) Audit log.  
- [ ] Given pending items, then counters show open reports and unresolved problems; sections with nothing pending show no counter.  
- [ ] Edge case: Students and visitors never see the link, and the route returns "Not authorized" (FE-BASE-04).

#### Technical Notes

- Routes: `src/app/admin/layout.tsx` (role check with `requireAdmin`), `src/app/admin/page.tsx`.  
- E2E: `tests/e2e/admin-panel.feature`.

#### Scope

- In scope: Panel layout and navigation.  
- Out of scope: Each section (other FE-ADM stories).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



# 11. Subject Management

## \[User Story\] FE-ADM-04 \- Create and edit subjects

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-04 - Create and edit subjects"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to create subjects and edit their details,  
so that the platform reflects the curriculum.

#### Context

- Backend: US-ADM-04, US-ADM-05  
- Problem: No subject administration.  
- Expected behavior: `/admin/subjects` lists subjects with create and edit forms.

#### Acceptance Criteria

- [ ] Given the subjects admin page, then I see every subject with name, code, status (active/archived) and number of tests.  
- [ ] Given the create form, when I submit name, code and description, then the subject is created and appears in the public list.  
- [ ] Given a name or code already in use, then the form shows the backend error.  
- [ ] Given I edit a subject and save, then the changes are shown everywhere.

#### Technical Notes

- Routes: `src/app/admin/subjects/page.tsx`, `.../new/page.tsx`, `.../[id]/edit/page.tsx`.  
- E2E: `tests/e2e/admin-subjects.feature`.

#### Scope

- In scope: Subject create and edit.  
- Out of scope: Importing subjects.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-ADM-06 \- Delete or archive a subject

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-06 - Delete or archive a subject"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to delete an unused subject or archive one with content,  
so that I tidy up subjects without losing results.

#### Context

- Backend: US-ADM-06, Context §2.4.5  
- Problem: Deleting a subject with tests would break results.  
- Expected behavior: "Delete" for subjects without tests; "Archive" / "Restore" otherwise.  
- Dependency: Archived state must exist in the backend subject model.

#### Acceptance Criteria

- [ ] Given a subject with no tests, when I delete it with typed confirmation, then it's removed.  
- [ ] Given a subject with tests, then "Delete" is replaced by "Archive", and the dialog explains its effect.  
- [ ] Given an archived subject, then "Restore" makes it active again.  
- [ ] Edge case: Archived subjects can't be chosen when creating tests.

#### Technical Notes

- Uses `ConfirmDialog` typed mode.  
- E2E: in `admin-subjects.feature`.

#### Scope

- In scope: Delete and archive.  
- Out of scope: Deleting tests.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-ADM-07 \- A subject's tests

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-07 - A subject's tests"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to see every test of a subject,  
so that I can review and manage its content.

#### Context

- Backend: US-ADM-07  
- Problem: No per-subject admin view.  
- Expected behavior: A tests tab in the subject admin page with filters and quick actions.

#### Acceptance Criteria

- [ ] Given a subject, then I see official and custom tests with status, visibility, author and number of attempts.  
- [ ] Given the filters, when I filter by type or status, then only matching tests are shown.  
- [ ] Given a test row, then quick actions open edit, withdraw or moderation withdraw.  
- [ ] Edge case: Custom drafts aren't listed (they're private to their author).

#### Technical Notes

- Route: `src/app/admin/subjects/[id]/tests/page.tsx`.  
- E2E: in `admin-subjects.feature`.

#### Scope

- In scope: Per-subject list.  
- Out of scope: The actions themselves.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



# 12. Official Test Management

## \[User Story\] FE-ADM-08 \- Create an official test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-08 - Create an official test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to create an official test linked to a subject,  
so that students get validated exam content.

#### Context

- Backend: US-ADM-08, US-ADM-09  
- Problem: No official test creation.  
- Expected behavior: `/admin/tests/new` creates an official draft and opens the shared editor.

#### Acceptance Criteria

- [ ] Given the form, when I submit title, subject and year, then an official test is created as Draft and the editor opens (shared with FE-EST-14 to FE-EST-39).  
- [ ] Given the subject selector, then archived subjects aren't offered.  
- [ ] Given a test with recorded results, then the subject field is read-only with an explanation.  
- [ ] Edge case: Source, difficulty and tags fields appear only if the backend supports them.

#### Technical Notes

- Routes: `src/app/admin/tests/new/page.tsx`, `src/app/admin/tests/[id]/edit/page.tsx` (reuses editor components).  
- E2E: `tests/e2e/admin-official-tests.feature`.

#### Scope

- In scope: Official test creation.  
- Out of scope: Questions (shared editor).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Critical  
- Story Points: 3



## \[User Story\] FE-ADM-10 \- Edit an official test safely

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-10 - Edit an official test safely"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to edit an official test and be warned when it already has results,  
so that I don't create silent inconsistencies.

#### Context

- Backend: US-ADM-10, US-ADM-31, Context §2.4.5  
- Problem: Edits to an active competition can be unfair.  
- Expected behavior: The editor shows the number of attempts and recommends withdrawing and creating a new test for material changes.

#### Acceptance Criteria

- [ ] Given an official test without attempts, then edits save directly.  
- [ ] Given it has submitted attempts, then a banner says "N submitted attempts: their scores won't change. For changes to answers or scoring, withdraw this test and publish a new one".  
- [ ] Given I change a question's score or correct answer on a test with attempts, then a confirmation dialog repeats the warning before saving.  
- [ ] Edge case: A conflict (409) shows "Changed by another administrator – reload".

#### Technical Notes

- Reuses the editor; counts come from the backend.  
- E2E: in `admin-official-tests.feature`.

#### Scope

- In scope: Warnings and confirmation.  
- Out of scope: Regrading (FE-ADM-17).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-ADM-11 \- Delete an official test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-11 - Delete an official test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to delete an official test nobody has attempted,  
so that I remove mistakes without losing results.

#### Context

- Backend: US-ADM-11, Context §2.4.5  
- Problem: Tests with attempts must never be deleted.  
- Expected behavior: "Delete" only for unattempted tests; otherwise "Withdraw".

#### Acceptance Criteria

- [ ] Given no attempts, when I delete with confirmation, then the test is removed.  
- [ ] Given attempts exist, then "Delete" is replaced by "Withdraw" (FE-ADM-13).  
- [ ] Given the backend rejects the delete, then its error is shown.  
- [ ] Edge case: The confirmation names the test and its subject.

#### Technical Notes

- E2E: in `admin-official-tests.feature`.

#### Scope

- In scope: Deletion.  
- Out of scope: Leaderboard corrections.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 1



## \[User Story\] FE-ADM-12 \- Publish an official test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-12 - Publish an official test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to publish a validated official test,  
so that students can take it and it counts for rankings.

#### Context

- Backend: US-ADM-12, US-EST-23, Context §2.4.4  
- Problem: Publishing must only happen with complete content.  
- Expected behavior: "Publish" runs the backend validation and sets `published` + `is_public=true`.

#### Acceptance Criteria

- [ ] Given a draft that passes validation, when I publish, then it becomes Published and appears in the catalog.  
- [ ] Given it hasn't been validated (FE-ADM-16), then a warning asks me to confirm.  
- [ ] Given it fails validation, then the checklist shows the failing rules (FE-EST-39).  
- [ ] Edge case: There's no Private option for official tests.

#### Technical Notes

- E2E: in `admin-official-tests.feature`.

#### Scope

- In scope: Publishing.  
- Out of scope: Validation (FE-ADM-16).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-ADM-13 \- Withdraw and republish an official test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-13 - Withdraw and republish an official test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to withdraw a published official test and republish it later,  
so that I can stop attempts while fixing it.

#### Context

- Backend: US-ADM-13, US-ADM-30, Context §2.4.2  
- Problem: Errors in a live test must stop new attempts quickly.  
- Expected behavior: "Withdraw" and "Republish" with a dialog explaining the leaderboard effect.

#### Acceptance Criteria

- [ ] Given a published official test, when I withdraw it with confirmation, then it leaves the catalog and the dialog explained that its contributions are removed from the subject and global leaderboards.  
- [ ] Given a withdrawn test, when I republish it, then it's available again and the dialog explained that eligible attempts count again.  
- [ ] Given the action succeeds, then leaderboards are reloaded from the backend (no stale cache).  
- [ ] Edge case: Attempts in progress can still be submitted (US-EST-01).

#### Technical Notes

- E2E: in `admin-official-tests.feature` plus a leaderboard check (FE-COM-11).

#### Scope

- In scope: Withdraw and republish.  
- Out of scope: Recalculation (backend).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-ADM-14 \- Official tests list and status

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-14 - Official tests list and status"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to see every official test with its status,  
so that I can control availability.

#### Context

- Backend: US-ADM-14  
- Problem: No admin list.  
- Expected behavior: `/admin/tests` with status filter and sorting by last change.

#### Acceptance Criteria

- [ ] Given the list, then each official test shows title, subject, year, status, validation state and number of attempts.  
- [ ] Given the filter, then only tests in the chosen status are shown.  
- [ ] Given sorting, then I can sort by last change.  
- [ ] Edge case: Status history appears only when the audit log exists (FE-ADM-35).

#### Technical Notes

- Route: `src/app/admin/tests/page.tsx`.  
- E2E: in `admin-official-tests.feature`.

#### Scope

- In scope: List and filter.  
- Out of scope: Custom test status (FE-EST-11).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-ADM-15 \- Administrator attempts are clearly non-competitive

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-15 - Administrator attempts are clearly non-competitive"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want my own attempts to be labelled as validation,  
so that it's obvious they never affect students.

#### Context

- Backend: US-ADM-15, Context §2.4.2, §2.4.3  
- Problem: Admins could think their results count.  
- Expected behavior: Every admin attempt view shows "Validation – not competitive".

#### Acceptance Criteria

- [ ] Given I'm an administrator taking an official test, then the take page and results show "Validation – not competitive".  
- [ ] Given leaderboards, then administrator accounts never appear.  
- [ ] Given my profile, then no badges or positions are shown.  
- [ ] Edge case: Labels rely on the attempt data from the backend (`attempt_type` / `counts_for_leaderboard`).

#### Technical Notes

- No new route.

#### Scope

- In scope: Labels.  
- Out of scope: Validation workflow (FE-ADM-16).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 1



## \[User Story\] FE-ADM-16 \- Validate an official test

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-16 - Validate an official test"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to preview any official draft, check its answer key and mark it as validated,  
so that only reviewed content reaches students.

#### Context

- Backend: US-ADM-16  
- Problem: There's no validation step in the UI.  
- Expected behavior: A Validate tab with preview, answer key and "Mark as validated".  
- Dependency: Validation state (who/when) must be stored by the backend.

#### Acceptance Criteria

- [ ] Given an official draft, then I can preview it and see its answer key (FE-EST-21, FE-EST-22).  
- [ ] Given I click "Mark as validated", then the test shows "Validated by <admin> on <date>".  
- [ ] Given the test is edited afterwards, then the validation badge disappears (as returned by the backend).  
- [ ] Edge case: Validation runs never appear in leaderboards or student statistics.

#### Technical Notes

- E2E: `tests/e2e/admin-validation.feature`.

#### Scope

- In scope: Validation UI.  
- Out of scope: Mandatory two-person review.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



# 13. Leaderboard Management

## \[User Story\] FE-ADM-17 \- Correct results after an error

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-17 - Correct results after an error"
labels: ["user-story", "frontend", "enhancement", "blocked"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want a controlled way to fix results affected by a wrong answer key,  
so that rankings stay trustworthy.

#### Context

- Backend: US-ADM-17, Context §2.4.5  
- Problem: US-ADM-17 proposes regrading, but Context §2.4.5 says old scores are not recalculated and material changes should lead to a new test.  
- Expected behavior: Until the team decides, the UI offers the Context §2.4.5 path: withdraw the faulty test and create a new one.  
- Dependency: Team decision between regrading (US-ADM-17) and replacement (Context §2.4.5).

#### Acceptance Criteria

- [ ] Given an official test with attempts, then the editor offers "Replace with a corrected copy": withdraw this test and create a new draft prefilled with its content.  
- [ ] Given the copy is published, then the old attempts stay in history as withdrawn (FE-EST-37).  
- [ ] Given the team approves regrading later, then a preview-impact screen (affected students, score changes) and a mandatory reason are added before applying.  
- [ ] Edge case: The UI never edits leaderboard values directly (Context §2.4.10).

#### Technical Notes

- Needs a backend "duplicate test" operation or a client-side copy using the existing services.

#### Scope

- In scope: Replace-with-copy flow.  
- Out of scope: Manual editing of individual scores.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 5



# 14. Content Moderation

## \[User Story\] FE-ADM-19 \- Custom tests moderation list

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-19 - Custom tests moderation list"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to see the custom tests shared by students,  
so that I can monitor shared content.

#### Context

- Backend: US-ADM-19, Context §2.4.9  
- Problem: No moderation view.  
- Expected behavior: `/admin/moderation` lists published and withdrawn custom tests.

#### Acceptance Criteria

- [ ] Given the list, then I see title, author, subject, visibility, publication date and number of open reports.  
- [ ] Given sorting by reports, then the most reported come first.  
- [ ] Given a test, when I open it, then I see all its questions and answers (admins only).  
- [ ] Edge case: Drafts aren't listed.

#### Technical Notes

- Route: `src/app/admin/moderation/page.tsx`.  
- E2E: `tests/e2e/admin-moderation.feature`.

#### Scope

- In scope: Moderation list.  
- Out of scope: Withdrawing (FE-ADM-21).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-ADM-20 \- Content reports queue

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-20 - Content reports queue"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to review the content reports,  
so that I can decide what to correct or withdraw.

#### Context

- Backend: US-ADM-20, Context §2.4.1  
- Problem: No report queue.  
- Expected behavior: `/admin/reports` lists reports with a test or question target, grouped by test.

#### Acceptance Criteria

- [ ] Given the queue, then each report shows the test (and question, if any), reason, reporter username, date and status.  
- [ ] Given several reports on the same test, then they're grouped under it.  
- [ ] Given the filters, then I can filter by reason and status.  
- [ ] Edge case: Opening a pending report offers "Start review" (moves it to In review, FE-ADM-28).

#### Technical Notes

- Route: `src/app/admin/reports/page.tsx`.  
- E2E: `tests/e2e/admin-reports.feature`.

#### Scope

- In scope: Report queue.  
- Out of scope: Platform problems (FE-ADM-29).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 3



## \[User Story\] FE-ADM-21 \- Withdraw a custom test for moderation

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-21 - Withdraw a custom test for moderation"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to withdraw inappropriate student content,  
so that the platform stays reliable.

#### Context

- Backend: US-ADM-21, US-ADM-32, Context §2.4.9  
- Problem: Withdrawal must be traceable and must not claim notifications that don't exist.  
- Expected behavior: "Withdraw for moderation" with confirmation; sets `status=withdrawn`.  
- Dependency: Moderation reason and author notification (Context §2.4.9).

#### Acceptance Criteria

- [ ] Given a custom test, when I withdraw it and confirm, then it becomes Withdrawn, disappears from every public listing and can't be taken.  
- [ ] Given open reports on that test, then the dialog offers to resolve them in the same step (FE-ADM-28).  
- [ ] Given a reason field, then it's shown only once the backend stores the reason; until then the UI says nothing about notifying the author.  
- [ ] Edge case: Existing attempts remain in users' histories.

#### Technical Notes

- E2E: in `admin-moderation.feature`.

#### Scope

- In scope: Moderation withdrawal.  
- Out of scope: Suspending the author (FE-ADM-33).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-ADM-28 \- Move reports through their states

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-28 - Move reports through their states"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to change a report's status and close it,  
so that every report has a traceable outcome.

#### Context

- Backend: US-ADM-28, Context §2.4.1  
- Problem: No report lifecycle UI.  
- Expected behavior: Actions on each report: Start review, Resolve, Dismiss (with comment).

#### Acceptance Criteria

- [ ] Given a Pending report, when I click "Start review", then it becomes In review.  
- [ ] Given an In review report, when I Resolve or Dismiss it with a comment, then it shows the closing administrator and date (`resolved_by`, `resolved_at`).  
- [ ] Given a Pending report, then "Dismiss" is also available directly.  
- [ ] Edge case: Only the transitions the backend allows are shown; a rejected transition shows the backend error.

#### Technical Notes

- Allowed transitions from Context §2.4.1: pending → in_review → resolved | dismissed; pending → dismissed.  
- E2E: in `admin-reports.feature`.

#### Scope

- In scope: Report state actions.  
- Out of scope: Withdrawing content (FE-ADM-21).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: High  
- Story Points: 2



## \[User Story\] FE-ADM-29 \- Platform problems queue

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-29 - Platform problems queue"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to review reports that aren't about a test,  
so that technical incidents get handled.

#### Context

- Backend: US-ADM-29, Context §2.4.1  
- Problem: Platform reports get mixed with content reports.  
- Expected behavior: `/admin/problems` lists reports with no test and no question.

#### Acceptance Criteria

- [ ] Given the queue, then I see reason, description, page URL, reporter and date.  
- [ ] Given the filters, then I can filter by reason and status.  
- [ ] Given a problem, then the actions from FE-ADM-28 apply.  
- [ ] Edge case: Problems from the same page URL are grouped.

#### Technical Notes

- Route: `src/app/admin/problems/page.tsx`.  
- E2E: in `admin-reports.feature`.

#### Scope

- In scope: Problems queue.  
- Out of scope: Content reports.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



# 15. Statistics

## \[User Story\] FE-ADM-22 \- General statistics dashboard

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-22 - General statistics dashboard"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want general platform indicators,  
so that I can monitor usage.

#### Context

- Backend: US-ADM-22, US-ADM-23, Context §2.4.8  
- Problem: No statistics UI.  
- Expected behavior: `/admin/statistics` with KPI tiles, a date range and participation tables.

#### Acceptance Criteria

- [ ] Given the dashboard, then I see totals of users, subjects, official and custom published tests, drafts, withdrawn tests, submitted attempts and unique participating students.  
- [ ] Given a date range, then every indicator updates.  
- [ ] Given the participation table, then tests are sortable by attempts and unique students, and published tests with no attempts are listed.  
- [ ] Edge case: With no data, tiles show 0, not errors; administrator activity is excluded (by the backend).

#### Technical Notes

- Route: `src/app/admin/statistics/page.tsx`.  
- Values come from aggregate endpoints; the client doesn't compute them from raw attempts.  
- E2E: `tests/e2e/admin-statistics.feature`.

#### Scope

- In scope: General dashboard and participation.  
- Out of scope: Export.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 5



## \[User Story\] FE-ADM-24 \- Subject and test statistics

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-24 - Subject and test statistics"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want statistics for one subject or one test,  
so that I can spot weak content.

#### Context

- Backend: US-ADM-24, US-ADM-25, Context §2.4.8  
- Problem: No detailed statistics.  
- Expected behavior: Detail views per subject and per test, including per-question correct, incorrect and unanswered counts.

#### Acceptance Criteria

- [ ] Given a subject, then I see its tests, attempts, participating students and average score.  
- [ ] Given a test, then I see attempts, unique students and average, highest and lowest score.  
- [ ] Given a test, then each question shows correct, incorrect and unanswered counts, and questions with an unusually low correct rate are highlighted.  
- [ ] Edge case: Subjects or tests with no attempts show an empty state.

#### Technical Notes

- Routes: `src/app/admin/statistics/subjects/[id]/page.tsx`, `src/app/admin/statistics/tests/[id]/page.tsx`.

#### Scope

- In scope: Subject and test detail.  
- Out of scope: Comparing subjects.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 3



# 16. Badge Management

## \[User Story\] FE-ADM-26 \- Create and edit badges

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-26 - Create and edit badges"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to create and edit badges,  
so that achievements are recognised automatically.

#### Context

- Backend: US-ADM-26, Context §2.4.6  
- Problem: No badge editor.  
- Expected behavior: `/admin/badges` with a form: name, description, icon, requirement type (from a fixed list) and value.

#### Acceptance Criteria

- [ ] Given the form, when I fill name, description, icon, requirement type and value, then the badge is created.  
- [ ] Given the requirement type field, then it's a select with only the types the backend supports, never free text.  
- [ ] Given an invalid value (negative, or above 100 for percentages), then the field shows an error.  
- [ ] Edge case: Editing a requirement shows "Students who already earned it keep it".

#### Technical Notes

- Route: `src/app/admin/badges/page.tsx`.  
- E2E: `tests/e2e/admin-badges.feature`.

#### Scope

- In scope: Badge editor.  
- Out of scope: Manual awarding (not allowed).

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-ADM-27 \- Activate or deactivate badges

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-27 - Activate or deactivate badges"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to switch a badge on or off,  
so that I can retire it without erasing achievements.

#### Context

- Backend: US-ADM-27  
- Problem: No activation control.  
- Expected behavior: An Active switch per badge.

#### Acceptance Criteria

- [ ] Given an active badge, when I deactivate it, then the list shows it as inactive and it isn't offered to students who haven't earned it.  
- [ ] Given a deactivated badge, then the confirmation says that students who earned it keep it.  
- [ ] Given I reactivate it, then it shows as active again.  
- [ ] Edge case: A failed update reverts the switch.

#### Technical Notes

- E2E: in `admin-badges.feature`.

#### Scope

- In scope: Activation switch.  
- Out of scope: Deleting badges.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 1



# 17. Users and Platform

## \[User Story\] FE-ADM-33 \- Suspend and reactivate accounts

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-33 - Suspend and reactivate accounts"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to suspend a student and reactivate them later,  
so that I can stop abuse without deleting data.

#### Context

- Backend: US-ADM-33  
- Problem: No user administration.  
- Expected behavior: `/admin/users` with search and Suspend / Reactivate actions.  
- Dependency: A suspended state must exist in the backend user model.

#### Acceptance Criteria

- [ ] Given the users list, then I can search by username or email and see role and status.  
- [ ] Given a student, when I suspend them with confirmation, then their status shows Suspended.  
- [ ] Given a suspended user, when I reactivate them, then their status shows Active.  
- [ ] Edge case: The Suspend action isn't shown on my own account.

#### Technical Notes

- Route: `src/app/admin/users/page.tsx`.  
- E2E: `tests/e2e/admin-users.feature`.

#### Scope

- In scope: Suspension UI.  
- Out of scope: Permanent bans.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 3



## \[User Story\] FE-ADM-34 \- Grant or revoke the administrator role

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-34 - Grant or revoke the administrator role"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to promote students and demote administrators,  
so that the team can change over time.

#### Context

- Backend: US-ADM-34  
- Problem: No role management.  
- Expected behavior: A role action in the users list with confirmation.

#### Acceptance Criteria

- [ ] Given a student, when I grant the administrator role and confirm, then their role shows Administrator.  
- [ ] Given an administrator, when I revoke the role, then their role shows Student.  
- [ ] Given the last administrator, then the backend error is shown and nothing changes.  
- [ ] Edge case: The confirmation warns that promotion removes the user from current leaderboards.

#### Technical Notes

- E2E: in `admin-users.feature`.

#### Scope

- In scope: Role actions.  
- Out of scope: Fine-grained permissions.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-ADM-35 \- Audit log viewer

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-35 - Audit log viewer"
labels: ["user-story", "frontend", "enhancement", "blocked"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to view a log of administrative actions,  
so that changes are traceable.

#### Context

- Backend: US-ADM-35  
- Problem: No audit data exists in the class diagram.  
- Expected behavior: A read-only, filterable table once the backend provides the log.  
- Dependency: Audit log entity and endpoint (not in the class diagram).

#### Acceptance Criteria

- [ ] Given the audit log, then I see administrator, action, target, date and reason.  
- [ ] Given filters, then I can filter by administrator, action and date.  
- [ ] Given the viewer, then it has no edit or delete actions.  
- [ ] Edge case: Until the backend exposes the log, the sidebar entry isn't shown.

#### Technical Notes

- Route: `src/app/admin/audit/page.tsx`.

#### Scope

- In scope: Viewer.  
- Out of scope: External log shipping.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Medium  
- Story Points: 2



## \[User Story\] FE-ADM-36 \- Featured tests on the home page

```yaml
name: User Story
about: Capture a user story with acceptance criteria and planning details
title: "[User Story] FE-ADM-36 - Featured tests on the home page"
labels: ["user-story", "frontend", "enhancement"]
assignees: []
```

&nbsp;

#### Story

As an administrator,  
I want to choose and order the featured tests,  
so that I can highlight relevant content.

#### Context

- Backend: US-ADM-36, US-COM-02  
- Problem: Nobody chooses featured tests.  
- Expected behavior: A "Featured" section in the admin panel with add, remove and reorder (max 6).  
- Dependency: Storage for featured flag and order in the backend model.

#### Acceptance Criteria

- [ ] Given a published public test, when I mark it as featured, then it appears on the home page.  
- [ ] Given the featured list, when I reorder it, then the home page follows that order.  
- [ ] Given 6 featured tests, then "Add" is disabled with an explanation.  
- [ ] Edge case: Withdrawn or private tests disappear from the home page automatically (backend rule).

#### Technical Notes

- Route: `src/app/admin/featured/page.tsx`.

#### Scope

- In scope: Featuring UI.  
- Out of scope: Automatic recommendations.

#### Definition of Done

- [ ] Acceptance criteria met
- [ ] E2E scenario(s) added in `tests/e2e/*.feature` with step definitions in `tests/e2e/steps/`
- [ ] `npm run lint`, `npm run build` and `npm run test:e2e:ci` pass
- [ ] Usable on mobile and desktop widths; every `<Label htmlFor>` matches its `<Input id>`
- [ ] Reviewed and approved

#### Estimation & Planning

- Priority: Low  
- Story Points: 2
