# Explorer testing and CI plan

[Explorer implementation plan](README.md) · [Current testing guide](../../TESTING.md)

## Baseline

Playwright discovery listed 117 entries in the standard suite and 112 when filtered to `e2e/explorer`. Those are discovery counts, with no runtime measurements yet. The standard Playwright config uses one worker, starts the frontend and backend, and loads a shared authenticated admin state. CI runs the full suite on PRs targeting `main` or `develop` and pushes to those branches. The feature-branch job looks for changed spec files after dependency and browser setup, so source-only changes can miss the Explorer suite. Visual checks use a separate config. [Playwright config](../../../playwright.config.ts) · [CI workflow](../../../.github/workflows/ci.yml) · [Explorer specs](../../../e2e/explorer) · [Visual config](../../../playwright.visual.config.ts)

## Commands and CI selection

The first PR should expose a focused Explorer command, such as `npm run test:e2e:explorer`, and a small `npm run test:e2e:smoke` command. Keep `npm run test:e2e` as the full browser run. Start the browser and MongoDB only for jobs selected to run them.

| Change or event                                                                                     | Run                                                                                                                                            |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| PR to `main` or `develop`                                                                           | Smoke tests covering sign-in or dashboard, a basic Explorer file lifecycle, and opening a book in Suhuf.                                       |
| Explorer frontend or backend, Explorer tests, or the Suhuf and Reading paths that Explorer uses     | Run the Explorer suite alongside the smoke tests on the PR. Use the same selection on standalone feature-branch pushes where those checks run. |
| Shared API, auth, test fixtures, dependency lockfile, or other common runtime or test configuration | Run all E2E suites that the change may affect. Use the full suite if the scope is unclear.                                                     |
| Push to `main` or `develop`, or an on-demand full run                                               | Run the full browser suite.                                                                                                                    |

Compare changes against the PR base for PRs and the previous commit range for branch pushes. Include deleted and renamed files in the selection. Keep required PR checks reporting a conclusion when the Explorer suite is outside the change scope. Log the suites selected and why. Verify the selection with an Explorer-only code change, an Explorer spec change, a shared auth or API change, and an unrelated change.

## Which tests belong where

| Level                          | Examples                                                                                                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Backend service or API**     | Name validation and normalization, duplicate names, copy suffixes, move conflicts, resource ownership, nested restore, and Lost+Found rules. Use database-backed API coverage for behavior that depends on stored state. |
| **Frontend component or hook** | Toolbar actions, validation or error messages, query invalidation, and the payload for an open-item request.                                                                                                             |
| **Browser smoke**              | Sign in, create and open a file, or trash and restore it through the UI. Open a book or file in Suhuf through the real route.                                                                                            |
| **Browser regression**         | Representative copy and move flows, bulk Trash interactions, nested restore, and cross-screen state that needs the real browser and API.                                                                                 |

Review existing coverage before moving an E2E case. Show that the lower-level test catches the same rule, then remove the redundant browser path or keep one UI case that exercises the integration. Some material already lives in the [Explorer backend tests](../../../packages/backend/src/features/explorer/services/__tests__) and [Explorer hook tests](../../../packages/frontend/src/features/explorer/hooks/__tests__).

## Isolation and performance checks

Some tests call bulk operations such as emptying Trash, and some suites use serial groups. Unique resource names help with collisions, but operations across an account can still affect another test. Give concurrent workers separate test accounts and authentication state. Use separate CI jobs or shards with independent Mongo databases when a test needs broader isolation. Preserve ordering within genuinely dependent flows. [Auth setup](../../../e2e/auth/auth.setup.ts) · [Bulk Trash tests](../../../e2e/explorer/lifecycle/trash-bulk-lifecycle.spec.ts) · [Restore tests](../../../e2e/explorer/lifecycle/restore-lifecycle.spec.ts)

Measure browser setup, app startup, and suite execution separately. Compare typical PR duration, full Explorer runtime, and failures or retries before and after each rollout. Enable parallel execution only after repeated full runs show that fixtures are isolated. Keep visual coverage on its existing run path while changing Explorer's functional tests.
