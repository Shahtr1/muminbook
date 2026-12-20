# Frontend visual regression tests

The snapshots were captured from the existing UI on Ubuntu 24.04 with Playwright Chromium. The suite uses a desktop and a phone viewport, in light and dark mode. API responses are fixtures, so the tests run without a backend, a database, or a signed-in account.

The registration and Quran reader tests serve Nunito Sans from a local fixture so screenshot typography is independent of Google Fonts network availability. The browser still loads the app's bundled Quran fonts.

From the repository root on Ubuntu 24.04, run:

```sh
npm ci
npx playwright install --with-deps chromium
npm run test:visual
```

Inspect the expected, actual, and diff images in `test-results/visual` when a screenshot fails. Update snapshots only for reviewed visual changes. Use the same Ubuntu release and the browser bundled with the repo's Playwright version when regenerating them.

The native Document editor, document creation menu, and Admin Config checks assert their layout and behavior directly and attach screenshots to the Playwright report for review. These include large-font gutter bounds, responsive tool grouping, loading and error centering, and extension-free document creation and renaming. CI can run these checks without new operating-system-specific image baselines.

The redesigned Library showcase and expanded Library search use direct layout assertions and attached screenshots for review, alongside the responsive card checks. These replace the earlier book-layout baselines. File and Trash view baselines remain active. Tafsir text assertions allow virtualized sentences to wrap into multiple rendered lines on mobile.

Window transition tests assert the animation sequence, destination geometry, route changes, and reduced-motion behavior directly. The paused minimization frame is attached for review because its intermediate pixels can vary with browser paint timing.
