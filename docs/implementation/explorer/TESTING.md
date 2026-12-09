# Explorer testing and CI plan

[Explorer implementation plan](README.md) · [Current testing guide](../../TESTING.md)

## Baseline

Before the CI change, Playwright discovered 117 entries in the full suite and 112 in the Explorer suite. The CI runtime comparison is still pending.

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
