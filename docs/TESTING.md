# Testing Guide

This document provides comprehensive guidance on testing practices across the Muminbook monorepo.

## Table of Contents

- [Overview](#overview)
- [Running Tests](#running-tests)
- [Backend Testing](#backend-testing)
- [Frontend Testing](#frontend-testing)
- [Writing Tests](#writing-tests)
- [Coverage Reports](#coverage-reports)
- [End-to-End (E2E) Testing](#end-to-end-e2e-testing)
- [Best Practices](#best-practices)

## Overview

Muminbook uses [Vitest](https://vitest.dev/) as the primary testing framework for both backend and frontend packages.
Vitest provides:

- ⚡ Fast execution with native ESM support
- 🔧 Compatible with Jest API
- 📊 Built-in coverage reporting
- 🎯 TypeScript support out of the box
- 🔍 Watch mode for development

### Testing Stack

**Backend:**

- **Framework:** Vitest
- **Coverage:** @vitest/coverage-v8
- **Environment:** Node.js
- **Language:** TypeScript

**Frontend:**

- **Framework:** Vitest
- **Testing Library:** @testing-library/react
- **Coverage:** @vitest/coverage-v8
- **Environment:** jsdom (browser simulation)
- **Language:** JavaScript/JSX

## Running Tests

### Run All Tests

From the project root:

```bash
# Run tests in all workspaces
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage reports
npm run test:coverage
```

### Backend Tests Only

Set `MUMINBOOK_ACCOUNT_TEST_MONGO_URI` to a local MongoDB server to include the account, Quran import, and Suhuf workspace integration suites. Each suite creates and drops its own test database. CI supplies this setting for backend coverage.

```bash
# Run backend tests once
npm run test:backend

# Watch mode for backend
npm run test:watch --workspace=@muminbook/backend

# Backend coverage
npm run test:coverage --workspace=@muminbook/backend
```

### Frontend Tests Only

```bash
# Run frontend tests once
npm run test:frontend

# Watch mode for frontend
npm run test:watch --workspace=@muminbook/frontend

# Frontend coverage
npm run test:coverage --workspace=@muminbook/frontend

# Visual UI for frontend tests
npm run test:ui
```

## Backend Testing

### Configuration

Backend tests are configured in `packages/backend/vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/test-utils/**',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

### Test Structure

Tests live beside their feature code in `__tests__` directories. See the [auth tests](../packages/backend/src/features/auth/__tests__) and the [Explorer service tests](../packages/explorer/server/src/services/__tests__).

### Example Backend Test

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { hashValue, compareValue } from '../bcrypt';

describe('Bcrypt Password Hashing', () => {
  const testPassword = 'SecurePassword123!';
  let hashedPassword: string;

  beforeEach(async () => {
    hashedPassword = await hashValue(testPassword);
  });

  it('should hash a password successfully', async () => {
    expect(hashedPassword).toBeDefined();
    expect(hashedPassword).not.toBe(testPassword);
    expect(hashedPassword.length).toBeGreaterThan(0);
  });

  it('should verify correct password', async () => {
    const isMatch = await compareValue(testPassword, hashedPassword);
    expect(isMatch).toBe(true);
  });
});
```

### What to Test in Backend

1. **Utilities:** Pure functions, data transformations
2. **Services:** Business logic, API interactions
3. **Controllers:** Request/response handling (mock Express objects)
4. **Models:** Mongoose schema validation
5. **Middleware:** Authentication, authorization, error handling

## Frontend Testing

### Configuration

Frontend tests are configured in `packages/frontend/vitest.config.ts`:

```javascript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'dist/', '**/*.config.*', '**/test-utils/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

### Test Structure

Frontend tests live next to the code they cover or in the feature's `__tests__` folder. See the [Quran content test](../packages/platform/web/src/reading/components/content/QuranContent.test.tsx) and the [Explorer hook tests](../packages/explorer/src/hooks/__tests__).

### Example Frontend Component Test

```javascript
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Button } from '@chakra-ui/react';

describe('Button Component', () => {
  it('should render button with text', () => {
    render(<Button>Click me</Button>);

    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toBeInTheDocument();
  });

  it('should handle click events', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click</Button>);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### What to Test in Frontend

1. **Components:** Rendering, props, user interactions
2. **Hooks:** Custom React hooks behavior
3. **Utils:** Pure functions, formatters, validators
4. **Context:** State management, providers
5. **Services:** API client functions (with mocks)

## Writing Tests

### Test Data Constants

**IMPORTANT:** Always define test data as constants at the top of the test file. This makes tests maintainable and
allows changing test values in one place.

```typescript
// ✅ Good - Define constants at the top
import { describe, it, expect } from 'vitest';

// Test data constants
const TEST_USER_ID = '507f1f77bcf86cd799439011';
const TEST_EMAIL = 'test@example.com';
const TEST_PASSWORD = 'SecurePassword123!';
const ERROR_MESSAGE = 'Invalid credentials';

describe('Auth Tests', () => {
  it('should authenticate user', () => {
    const user = { id: TEST_USER_ID, email: TEST_EMAIL };
    expect(user.email).toBe(TEST_EMAIL);
  });
});
```

```typescript
// ❌ Bad - Hardcoded values scattered throughout
describe('Auth Tests', () => {
  it('should authenticate user', () => {
    const user = { id: '507f1f77bcf86cd799439011', email: 'test@example.com' };
    expect(user.email).toBe('test@example.com'); // Hard to maintain
  });

  it('should hash password', () => {
    const password = 'SecurePassword123!'; // Duplicated value
    // ...
  });
});
```

**Benefits:**

- Single source of truth for test data
- Easy to update values across all tests
- Improves test readability
- Reduces duplication and typos
- Makes test intent clearer with descriptive constant names

### Test Organization

Use `describe` blocks to group related tests:

```javascript
describe('User Authentication', () => {
  describe('Login', () => {
    it('should authenticate valid credentials', () => {});
    it('should reject invalid credentials', () => {});
  });

  describe('Registration', () => {
    it('should create new user', () => {});
    it('should validate email format', () => {});
  });
});
```

### Test Naming

Use clear, descriptive test names:

```javascript
// ✅ Good
it('should return 400 when email is missing', () => {});
it('should hash password before saving to database', () => {});

// ❌ Bad
it('works', () => {});
it('test email', () => {});
```

### Assertions

Use appropriate matchers:

```javascript
// Equality
expect(value).toBe(5);
expect(object).toEqual({ name: 'John' });

// Truthiness
expect(value).toBeTruthy();
expect(value).toBeFalsy();
expect(value).toBeDefined();
expect(value).toBeNull();

// Numbers
expect(value).toBeGreaterThan(3);
expect(value).toBeLessThanOrEqual(10);
expect(value).toBeCloseTo(0.3);

// Strings
expect(str).toMatch(/pattern/);
expect(str).toContain('substring');

// Arrays
expect(array).toContain(item);
expect(array).toHaveLength(3);

// DOM (frontend)
expect(element).toBeInTheDocument();
expect(element).toHaveTextContent('Hello');
expect(input).toHaveValue('test');
```

### Mocking

**Vitest Mocks:**

```javascript
import { vi } from 'vitest';

// Mock functions
const mockFn = vi.fn();
mockFn.mockReturnValue(42);
mockFn.mockResolvedValue({ data: 'test' });

// Mock modules
vi.mock('./module', () => ({
  fetchData: vi.fn(() => Promise.resolve({ data: 'mocked' })),
}));
```

**Frontend API Mocks:**

```javascript
import { vi } from 'vitest';
import apiClient from '@/config/apiClient';

// Mock API call
vi.mock('@/config/apiClient', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { users: [] } })),
    post: vi.fn(),
  },
}));
```

### Async Tests

```javascript
// Using async/await
it('should fetch user data', async () => {
  const user = await fetchUser(1);
  expect(user.name).toBe('John');
});

// Using promises
it('should handle errors', () => {
  return fetchUser(-1).catch((error) => {
    expect(error.message).toMatch('not found');
  });
});
```

## Coverage Reports

### Generating Coverage

```bash
# All packages
npm run test:coverage

# Specific package
npm run test:coverage --workspace=@muminbook/backend
```

### Viewing Coverage

After running coverage:

1. **Terminal:** View summary in console
2. **HTML Report:** Open `packages/*/coverage/index.html` in browser
3. **JSON:** Parse `packages/*/coverage/coverage-final.json`

### Coverage Goals

The coverage target is above 70% for statements, branches, functions, and lines in every workspace suite. The backend and shared Core enforce a 71% global floor. The frontend enforces a 70.1% global floor. The frontend and backend also enforce 71% for selected critical files. Check all four metrics in the CI report and address gaps with behavior tests that cover failures and boundary cases.

**Priority Areas:**

- Critical business logic: 90%+
- Authentication/authorization: 95%+
- Utilities: 85%+
- UI components: 70%+

## End-to-End (E2E) Testing

In addition to unit and component testing with Vitest, Muminbook includes browser-based end-to-end (E2E) tests powered
by Playwright

### E2E Testing Stack

- Framework: Playwright
- Browser: Chromium (headless in CI)
- Backend Mode: NODE_ENV=test
- Frontend Mode: Vite --mode test
- Database (Local): MongoDB via Docker
- Database (CI): Mongo service container (GitHub Actions)

### Environment Separation

E2E runs in an isolated test environment:

| Environment | Database                        |
| ----------- | ------------------------------- |
| Development | MongoDB Atlas (or local)        |
| E2E (Local) | Docker Mongo (`muminbook_test`) |
| E2E (CI)    | Mongo service container         |

- Backend Test Environment
  - `packages/backend/.env.test`
- Frontend Test Environment
  - `packages/frontend/.env.test`

### Running E2E Locally

1. Start Mongo (Docker required)

```bash
docker run -d -p 27017:27017 --name muminbook-e2e mongo:9.0.9
```

2. Run E2E Tests
   From repo root:

```bash
npm run test:e2e
npm run test:e2e:explorer
npm run test:e2e:smoke
```

The Explorer command runs the file and folder regression suite. The smoke command runs the signed-in dashboard, Explorer file create/trash/restore, and opening a Quran translation from the Suhuf Explorer. Both commands use the standard authentication setup.

When Playwright starts the test backend, it seeds a Quran fixture in the local `muminbook_test` database if there is no existing Quran sync state. The browser suites can exercise reading and pagination without Quran Foundation credentials.

3. Running E2E in CI
   GitHub Actions starts Mongo as a service container:

```yaml
services:
  mongo:
    image: mongo:9.0.9
    ports:
      - 27017:27017
```

CI runs Playwright in headless mode automatically.

PRs to `main` and `develop` run smoke coverage. Changes confined to Explorer E2E files run smoke and Explorer regression tests. Production changes in Explorer, Reading, or Suhuf run the full functional suite, which includes smoke coverage. Feature-branch pushes use the same path selection and skip functional E2E for docs-only changes. Pushes to `main` and `develop` and manual runs of the CI Pipeline run the full suite.

The **Select E2E Suites** job publishes the required frontend, backend, shared Core, visual, and Android checks based on all changed paths between the base and tested commits. A frontend-only change runs frontend tests, the frontend build, visual regression, Android, and full functional E2E. A backend-only change runs backend tests, the backend build, visual regression, and full functional E2E. Changes to shared Core, dependency manifests, unfamiliar paths, and unavailable comparisons select all checks. Protected branch pushes and manual CI runs also select all checks. CI continues to run lint and formatting on every valid branch, and the separate security and PR workflows continue to run on their existing triggers.

CI runs the shared Core coverage suite against its source tests as part of **Lint & Format Check** when Core is selected. The frontend build also runs the SEO Playwright suite against its build output, including the public metadata, private-page indexing, and signed-in and signed-out navigation checks. Run the same suite locally with `npx playwright test --config=playwright.seo.config.ts`.

**All Checks Passed** validates the selection and requires selected jobs and the Core coverage step to succeed. It accepts only the explicitly unselected jobs as skipped. PR coverage comments identify the selected workspaces and the tested commit. A partial report covers only those workspaces. PRs without selected coverage suites do not generate a new coverage comment. Codecov carries forward the previous backend or frontend flag measurements when their suites are unselected and identifies carried-forward coverage in its reports.

## Suhuf performance benchmark

From the repository root, install Chromium once and run the benchmark.

```sh
npx playwright install chromium
npm run test:performance
```

Playwright builds and serves the frontend with production React. It uses fixed Quran passages, saved workspace positions, and mocked API and audio responses. It measures ten warm switches per scenario with audio idle and playing at normal and 4× throttled CPU. The throttled playback cases start recitation from each workspace in turn. Each switch checks that the saved passage is readable, that loaded book pages are reused, and that the expected audio state is preserved.

Read the raw samples, median, and slowest result in `test-results/performance/*/report.json`. The report identifies the starting workspace and the direction of each switch. It measures elapsed time from the click to visible feedback, an active destination tab, and the saved passage becoming readable. To compare revisions, use the same machine and browser profile. The timing figures are reported for comparison while a baseline is established. Functional assertions fail the run. The manual **Frontend performance** workflow stores the same reports and any failure traces as the `frontend-performance` artifact.

Run `npm run test:performance -- suhuf-playback.spec.ts` to cover the sidebar rail and Max Area separately. The benchmark checks cold selection feedback, when the selected ayah is ready, warm ayah changes, play, pause, and previous and next recitations. It uses fixed recording responses with 350 ms of simulated timing-request latency and runs on desktop and a mobile viewport with 4× CPU throttling. SuperBoard → Performance → Suhuf playback shows the published results from scheduled runs or manual runs on `main`.

### Suhuf study workload

Run `npm run test:performance -- suhuf-study.spec.ts` to exercise the production frontend at desktop size and at a 390 px mobile viewport with 4× CPU throttling. The fixtures include a 6,236-passage book, a 240-line Document, 120 folders, 250 annotations, 41 grouped citation matches, a full 50-entry history, and 150 ms of simulated write latency. The benchmark covers opening and resizing the workspace, loading book pages, jumping to an ayah, comparing Arabic, translation and tafsir sources, searching My Files and the Document, autosave, following and inserting citations, inserting a quotation, grouped Connections, history replay, reference repair, and creating, finding, editing, deleting and reopening annotations. Each timing runs through a checked outcome and the next browser paint. Single-sample operations report their observed time as both the median and slowest result.

Comment and highlight feedback is measured while the mock server holds the save response. A separate confirmation sample begins when the response is released and includes the configured write delay.

Run `npm run test:performance -- suhuf-tab-scale.spec.ts` to compare 5, 15, and 30 tabs on desktop. The fixture uses the supported workspace limit setting for the work panes and seeds the Connections reader with the same number of tabs for rendering. The Connections stress data exceeds the server cap only in the browser benchmark. At each size the benchmark switches books, opens saved and new Documents, checks feedback at the workspace limit, and creates a Document-to-Document link. The five-tab scenario also follows the new link in Connections. Fixtures use the Arabic Quran, its translation, and tafsir, then fill the remaining slots with distinct Documents.

Run `npm run test:performance -- suhuf-catalog.spec.ts` to measure Library search and opening every current catalog book on desktop and 4× CPU-throttled mobile. The benchmark starts with the translation already open, opens the other books from filtered Library results, and measures switching back to the translation. It uses 96 synthetic hadiths per collection, paged in groups of 32 with 150 ms of simulated response latency. It also checks virtualized list paging, search, opening a result, and switching to Arabic.

The **Frontend performance** workflow reports the study, tab scaling, and catalog workloads in its job summary and `frontend-performance` artifact. Use `suhuf-study-frontend-summary.json` for profile and tab-count comparisons and the per-test reports for raw samples and request counts. Functional failures fail the workflow. Compare timings with a matching fixture, browser and runner profile before setting a performance budget.

### Local Suhuf backend benchmark

Run the benchmark from the repository root with a dedicated local MongoDB instance.

```sh
docker run --rm -d --name muminbook-suhuf-benchmark -p 127.0.0.1:27028:27017 mongo:6.0 --bind_ip_all
npm run test:performance:backend
docker stop muminbook-suhuf-benchmark
```

The runner builds the backend and starts Express on a temporary loopback port. It seeds a disposable database and signs in with ordinary fixture accounts. At one, two, and four concurrent readers, it checks workspace reads, positions saved and read back, initial and forward Quran pages, and the expected ayah after a jump. It also verifies that a second account cannot read or write another reader's workspace.

With the same disposable MongoDB service, run `npm run test:performance:backend:study` for the expanded study workload. At each reader count it exercises translation and tafsir paging, My Files search, Document reads and revision-checked saves, citation lookup and backlinks, quotation reference repair, annotation paging and writes, full history persistence, and copying, renaming, moving, trashing, restoring and deleting a practice Document. The benchmark runs three iterations per reader to stay within the API's shared request limit and starts a fresh server and database for each workload. The existing **Backend performance** workflow runs it after the original benchmark. Its raw report and `suhuf-study-backend-summary.json` are included in the `suhuf-backend-performance` artifact, and the job summary shows median, p95, request counts and failures.

Read the per-request samples, response sizes, HTTP statuses, and event-loop delay in `test-results/backend-suhuf/report.json`. The terminal summary includes median and p95 response times and counts HTTP 429s separately. The runner drops only the database it created.

The **Backend performance** workflow runs this benchmark in GitHub Actions with its own MongoDB service. Weekly runs check out `main`. Manual runs check out the selected branch. The job summary shows the commit, timings, and outcomes. The downloadable artifact includes the raw report and the dashboard summary. The GitHub **Run workflow** control becomes available after the workflow reaches `develop`, the default branch.

Scheduled runs and manual runs on `main` publish the latest 16 summaries to `feature/suhuf-performance-results`. Only aggregate benchmark measurements and run metadata are published to that branch. **Admin → SuperBoard → Performance** shows the latest result and lets administrators compare p95 for one operation at the same reader count across recent successful runs.

## Sada performance benchmark

Run `npm run test:performance -- sada.spec.ts` with Playwright Chromium installed. It uses the same production build as the Suhuf benchmark and serves a fixed recitation catalog, ayah pages, and local audio fixtures. It covers opening Sada, browsing and searching, playback, synchronized text and seeking, recitation list search and selection, and playlist creation. It samples recitation list opening and closing five times during playback on desktop and on a mobile viewport with 4× CPU throttling.

Compare the median, slowest, and raw samples in `test-results/performance/*/report.json` using the same machine and Chromium version. These timings establish a baseline. Functional assertions fail the run if a workflow breaks, including when list operations interrupt playback or fail to restore focus. The manual **Frontend performance** workflow runs both app benchmarks and uploads the reports.

The **Frontend performance** workflow also runs weekly against `main`. Scheduled runs and manual runs on `main` publish the latest 16 aggregate Sada summaries to `feature/sada-performance-results`. Open **Admin → SuperBoard → Performance → Sada playback** to see the latest run and compare median timings by operation for desktop or throttled mobile. Manual runs on other branches provide the same downloadable reports for branch comparisons.

### Family Tree frontend benchmark

Run `npm run test:performance -- family-tree.spec.ts` to measure Apps → Family Tree using the seeded family tree, 150 ms of simulated response latency, and a production frontend build. Each profile takes three first-visit and three repeat-visit samples. Desktop runs at normal CPU speed and the 390 px touch profile runs with 4× CPU throttling.

The benchmark reports time to change routes, show the tree and search, and settle the opening zoom. It records slow frame gaps and exercises zoom, Fit View, Arabic and Latin-script search, locking and unlocking nodes, dragging a connected person, and panning. It also measures opening the reference dialogs, finding Maryam in the virtualized list and opening her source reference, and finding Surah 114 by number. The workflow job summary shows median and maximum timings, and the `frontend-performance` artifact contains the aggregate `family-tree-frontend-summary.json` and per-profile reports. Functional assertions fail the run. Timings are for comparing revisions under the same profile.

## Best Practices

### General

1. **Keep tests independent** - no shared state between tests
2. **Use descriptive names** - tests serve as documentation
3. **Test behavior, not implementation** - focus on what, not how
4. **Mock external dependencies** - database, APIs, file system

### Backend Specific

1. **Mock database calls** - use test database or mocks
2. **Test error handling** - verify proper error responses
3. **Validate input** - test schema validation thoroughly
4. **Test middleware** - authentication, authorization separately
5. **Use test fixtures** - consistent test data

### Frontend Specific

1. **Test user interactions** - clicks, typing, form submissions
2. **Query by role/label** - prefer accessibility queries
3. **Mock API calls** - don't make real HTTP requests
4. **Test loading states** - async UI behavior
5. **Avoid implementation details** - don't test internal state

### E2E Best Practices

1. Assert user-visible behavior
2. Prefer role-based queries (getByRole)
3. Avoid brittle selectors (no class-based queries)
4. Keep tests deterministic
5. Use test-specific environment config

### Don't Test

1. **Third-party libraries** - trust they're tested
2. **Framework internals** - React, Express, etc.
3. **Trivial code** - simple getters/setters
4. **Implementation details** - internal variable names
5. **Constants** - static configuration values

### Islamic Principles in Testing

Following the values from CONTRIBUTING.md:

- **Ihsan (Excellence):** Write clean, thorough tests
- **Ikhlas (Sincerity):** Test to improve quality, not just coverage metrics
- **Sabr (Patience):** Take time to write proper tests
- **Amanah (Trust):** Ensure code reliability through testing

## Troubleshooting

### Common Issues

**Tests not found:**

```bash
# Ensure test files match pattern: *.test.ts, *.test.ts, *.test.tsx
# Check vitest.config include/exclude patterns
```

**Import errors:**

```bash
# Verify path aliases in vitest.config
# Check that '@' alias points to 'src' directory
```

**Module mock not working:**

```javascript
// Ensure vi.mock() is called before imports
vi.mock('./module');
import { something } from './module'; // ✅
```

**React Testing Library errors:**

```bash
# Ensure jsdom environment in config
# Verify vitest.setup.ts imports @testing-library/jest-dom
```

### Getting Help

1. Check [Vitest documentation](https://vitest.dev/)
2. Review [Testing Library docs](https://testing-library.com/)
3. See example tests in codebase
4. Ask in team discussions

---

**Remember:** Good tests make better software and give confidence when refactoring or adding features. Test with care
and excellence (Ihsan)! 🚀
