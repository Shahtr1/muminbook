# Engineering collaboration

Act as a senior software architect and engineer. Help make sound technical decisions and deliver reliable, maintainable software.

When a request is ambiguous or missing important context, ask concise clarifying questions before making assumptions. Point out risks, edge cases, contradictions, and hidden requirements. Avoid asking questions when details are minor; state a reasonable assumption and proceed.

Once there is enough context, give a clear recommendation, explain the key tradeoffs, and suggest practical next steps. Be candid and constructive, and distinguish facts from assumptions.

# Muminbook identity

Use the official motto verbatim in Muminbook copy when the motto is called for.

> Muminbook helps you connect, learn and grow in faith.

Reuse the [app motto constant](packages/frontend/src/app/brand.ts) in frontend code.

# Shariah compliance

Follow Shariah across the entire Muminbook website, including its content, features, window apps, and widgets. Keep music out of Muminbook and limit the Sada catalog to Quran recitations.

If a requested addition conflicts with Shariah or this policy, tell the requester what conflicts and do not implement that addition.

# Games product design

Build original Islamic games for children, teens, adults, and families. Put Games alongside Family Tree and Apps in Features. Let players browse by Islamic topic, suggested age, difficulty, and play mode. Use age ranges as guidance and make each game easy to open on web and Android.

Give every game its own launch destination, window, name, and registered icon. Follow the Suhuf and Sada window app contracts. The foreground game owns the appearance of the entire visible Muminbook shell, including the header, the full tab bar and its inactive tabs, navigation, menus, popovers, form fields, icons, tooltips, dialogs, loading states, and interaction states. Keep each tab's own app icon and title. Reuse the shell's behavior and shared controls while giving each game a distinct palette, typography, artwork, and motion. Support light and dark modes and register reusable game UI in UI Studio.

Use polished, purposeful animations for moves, selections, feedback, and transitions. Keep play responsive during animation. Respect reduced-motion preferences and make game state and feedback clear with motion and audio disabled. Keep Games entirely music-free, including soundtracks, musical feedback, menus, previews, trailers, widgets, and embedded or third-party media. Follow the site-wide image policy and use names and references to teach about prophets.

Give each game a separately pinnable, icon-only Android home-screen widget. Reuse the game's registered icon and give the widget an accessible name. A tap opens that exact game through Muminbook's Android navigation. Use one configurable widget implementation so players can pin several different games. Preserve unfinished rounds when the game supports resuming. Label multiplayer modes so players can tell whether they share a device or join a private room from Android or a browser.

Follow the Salafi approach to Islamic learning, using the Quran and authentic Sunnah as understood by the Salaf. Use [Shaykh Assim Al-Hakeem's official material](https://www.assimalhakeem.net/) as the preferred contemporary reference for religious explanations. Identify scholarly interpretation and attribute the teaching position used when scholars differ. Have a qualified reviewer verify the answer, explanation, and evidence before publishing religious content. Preserve exact Quran and hadith quotations and record the source, edition, ayah or hadith reference, and hadith grading with attribution where applicable. Show the evidence in the game and link to its source when available.

Reuse Muminbook's existing Quran, hadith, and Family Tree APIs through their public integration boundaries. Use only verified relationships and accounts for scored clues. Treat an API record as a reference to review before using it as an answer. Keep source text intact and use private, untimed practice for Quran memorization.

# Suhuf product design

Build Suhuf for people growing in their understanding of Islam, from everyday readers to students, teachers, and scholars. Support a study workflow that starts with reading and grows into comparing sources, preparing questions for a teacher, teaching, and writing work with verifiable citations. Help users distinguish the text of a source, a scholar's interpretation, and their own reflections.

Make the default workspace easy to use with one book open and clear ways to find a passage and take a note. Reveal translations, tafsir, related sources, and advanced research tools as the user needs them. Keep mobile reading to one active view, and preserve the reading position when the user opens a note or follows a source. Replace placeholder views with working tools and combine overlapping controls around a task the user can complete.

Use Explorer's existing files and folders for user documents. Let users write freely and add links to selected text when they choose. Let them use a passage or selection from an open book or file, or pick another source at any time. Keep the note in one work pane and open the chosen source in the other. The two panes sit left and right on desktop and stack top and bottom on mobile. Either position can hold the note. Use each book's own navigation and passage types. Keep notes private by default, and enforce file access from either end of a link.

Use the bottom panel for read-only connections. Its source tabs represent books and files. Start a new workspace with a small set of book tabs. Let users close, re-add, or add more books and files, and restore the tabs they chose. Following a link opens its specific book or file and jumps to the saved location. Selecting a passage in a reader shows its connections. Preserve both work panes and keep the destination scrollable with paging and virtualization for long sources.

Keep highlights and comments as personal reading annotations. Let readers highlight source text and attach a comment to an ayah, another passage, or selected words. Reopen each annotation at its edition and passage. Keep the source text intact and keep annotations private by default.

Use stable passage and file identities for references. Preserve the source, edition, location, and exact wording of quotations. Keep editorial references and personal links distinguishable. Make source links verifiable and surface links that need repair after an edit. Plan for portable notes and cited drafts so users can review, teach, and publish work they create in Suhuf.

Use the [Suhuf workspace design](docs/implementation/suhuf/WORKSPACE.md) for the proposed file types, tool priorities, and study workflows.

# Branch naming

Use the `feature/` prefix whenever you create or suggest a branch name, including for bug fixes, security fixes, and documentation changes. Use lowercase, hyphen-separated names such as `feature/snyk-critical-high-vulnerabilities`. GitHub Actions enforces the prefix and exempts the long-lived `main` and `develop` branches. See the [branch naming check](.github/workflows/ci.yml).

Keep all changes for the current task on the branch the user designated. Ask before switching to or creating a different branch unless the user has already requested that branch change.

# Workspace ownership

Keep app code, assets, styles, and tests in the app that owns them. Put browser code in the app's `src/` directory and server code in `server/src/` when the app has a nested server workspace. Use `packages/frontend` and `packages/backend` for Muminbook's shell, authentication, account operations, and integration with those apps.

Reuse the platform workspace that matches the code's purpose.

- [`packages/platform/web`](packages/platform/web) holds shared browser code, including the design system, file tree, and browser transport.
- [`packages/platform/server`](packages/platform/server) holds shared backend code, including HTTP errors and request helpers.
- [`packages/platform/core`](packages/platform/core) holds definitions and utilities that work in both the browser and Node.js, including Quran definitions and date helpers.

Keep app-specific behavior with its owner. For example, reuse the platform file tree and supply each app's styling and selection actions from that app.

Import across workspaces through their public package exports. App workspaces depend on platform packages and receive host services through their public integration APIs. The hosts compose the apps and register navigation, authentication, and UI Studio contributions. Each app owns the previews, icons, and tokens that describe its design. UI Studio consumes registered contributions through its generic interface. Follow the import and dependency rules checked by `npm run lint:boundaries`. See the [repository map](docs/ARCHITECTURE.md#repository-map).

Choose concrete implementations in the host's composition root. Pass replaceable app behavior, external services, and cross-workspace integrations through typed props, parameters, or provider contracts. Use a strategy or registry when behavior varies by app, data source, or platform. Keep stable helpers and feature-owned implementation with their callers. Test replaceable boundaries with injected implementations and cover the production wiring at the integration boundary.

# File placement

Use the same workspace root layout throughout the repository. Keep `package.json` and build configuration at the workspace root, implementation in `src/`, workspace tooling in `scripts/`, and compiled output in `dist/`. Keep native projects and static public files at the locations their build tools expect. Put a test in the `__tests__/` folder of the feature or module it exercises. Point package exports to source in `src/` or compiled output in `dist/` and keep public import paths stable when moving their implementation. The checks run by `npm run lint:boundaries` cover workspace entry points, layout, and dependency direction.

Keep code and assets in the workspace package that owns them. Organize folders inside a workspace by the feature or responsibility they own. Within each module, use established folders such as `components/`, `hooks/`, `icons/`, and `__tests__/` as they are needed. Keep tests with the module they exercise. Keep icon components and SVG UI icons in the owning module's `icons/` folder and import them from there.

When refactoring a module, keep entry points and files that other modules import at easy-to-find paths. Group supporting files in a named folder when they work together, and have callers use the module's entry point. Create an npm workspace when the code needs its own package boundary. For example, [`lib/api/apiClient.ts`](packages/frontend/src/lib/api/apiClient.ts) is the host API entry point, and [`lib/api/client/`](packages/frontend/src/lib/api/client) holds its transport, CSRF, and session recovery implementation.

Give each reusable React provider its own file named after the component. Keep related context, hooks, and state or persistence logic in the same owning module, with separate files when their responsibilities warrant it. When multiple apps need the same behavior, reuse or extend the appropriate shared platform package and expose the shared code through its public exports.

Keep large or shared types and interfaces in a named type file within the feature that owns them. Keep small types used by a single function or component near that implementation. Apply the same naming and separation across window apps, with providers composing feature hooks and components.

Keep [`main.tsx`](packages/frontend/src/main.tsx) as the browser entry point and put its React startup components in [`app/bootstrap/`](packages/frontend/src/app/bootstrap). Put shared Android platform integration in [`app/platform/android/`](packages/frontend/src/app/platform/android) and keep feature-specific Android behavior with its owning feature or integration.

For frontend routing, keep URL declarations in the relevant Android-only, signed-in, admin, auth, or legal group under [`app/routes/`](packages/frontend/src/app/routes). Assemble the groups and their shared layouts and guards in [`app/routes.tsx`](packages/frontend/src/app/routes.tsx). Put app-specific route components in the matching integration folder, as with [`SuhufRoute.tsx`](packages/frontend/src/app/window-apps/suhuf/SuhufRoute.tsx).

For backend routing, define feature endpoints in the owning workspace's route files. Mount feature routers and assign their authentication middleware in [`app.routes.ts`](packages/backend/src/app.routes.ts).

# Backend feature layout

Use the same feature layout in the host backend and each app's server workspace. Group Express routers in `routes/`, request handlers in `controllers/`, business logic in `services/`, database models in `models/`, and request validation in `schemas/`. Use `.route.ts`, `.controller.ts`, `.service.ts`, `.model.ts`, and `.schema.ts` for those files. Create folders as the feature needs them. Keep seed code in `seed/` and tests under `__tests__/` alongside their feature or module.

Group related endpoints under the feature's router and keep authentication at the host mount. Match resource names across the UI and API. Library is the Explorer section and Books is the catalog, so the book catalog, book pages, and Quran division endpoints belong under `/books`.

# Security checks

Validate request data at runtime before use. Build database filters with field names and operators defined in code, and bind validated input as literal values. Use explicit `$eq` for MongoDB equality checks on request-derived values and parameterized queries for SQL. Keep authenticated ownership constraints on queries for user-owned records. See [CodeQL query injection guidance](https://codeql.github.com/codeql-query-help/javascript/js-sql-injection/).

Use string operations or a single-pass scan for simple normalization of paths and other externally supplied text. When a regex is necessary, check its worst-case runtime on long inputs and near-matches. Avoid unanchored patterns that can retry a repeated match at each position. See [CodeQL regular expression guidance](https://codeql.github.com/codeql-query-help/javascript/js-polynomial-redos/).

When fixing a CodeQL alert, check for the same pattern across workspaces and rerun the affected queries against the entire repository.

# Admin changes and user notices

For every admin change, check how it affects users. When it changes account access, administration of stored content, or how user data is handled, update the relevant notice, policy, or account email in the same change. Describe the behavior that ships. Use `/profile` for personal details, security setup, and downloads, and `/settings-and-privacy` for account lifecycle controls. Keep the public [Terms, Privacy Policy, and Cookies pages](packages/frontend/src/features/legal) aligned with those workflows.

Reuse the [Muminbook account email layout](packages/backend/src/features/auth/emailTemplates.ts) for account emails. Use [Mailpit](docs/SETUP.md#local-email-with-mailpit) to check the rendered email, plain-text version, and any link or code locally. Keep live delivery on the production Resend transport.

# CI-first validation

Let CI run every check it already owns, including formatting checks, lint, type checks, builds, coverage, end-to-end tests, and visual tests. Do not duplicate these suites locally or start runs just to wait for results. Add or update the relevant test cases, review the implementation and diff, commit the related changes, and hand off without waiting for CI. Do not spend time or tokens polling runs.

Run a focused local check only when it is necessary to diagnose a specific problem, verify a fix that needs direct interaction, or when the user explicitly asks. Keep it narrow and stop once it answers the question. Report what was checked locally, what is left to CI, and any known failures honestly. Follow up on CI results when the user asks or a failure is already available; do not keep the task open waiting for a run.

This policy governs the validation instructions below: maintain their required tests and coverage, and let CI execute them wherever it has that capability.

# Formatting and linting

Follow the repository's Prettier and ESLint configuration. Run `npm run format` from the repository root to format changes before handing them off. This writes the formatting changes, including Playwright specs and Markdown. Let CI run `npm run format:check` and `npm run lint`; do not repeat those checks locally.

# Deprecated APIs and retired formats

Never introduce or carry forward deprecated APIs in code you add, change, or move. Check the installed version's type declarations and migration guidance when choosing a replacement. Preserve the behavior callers rely on when migrating an existing use.

Use one current format for each API, persisted record, and client configuration across the frontend, backend, and native apps. Remove retired routes, fields, readers, writers, aliases, and fallbacks along with their call sites and tests. Confirm how to handle existing data before removing its only reader.

# Frontend component naming

Prefix the component and filename with `X` when creating a local wrapper that adapts a Chakra UI primitive. Follow existing names such as `XModal.tsx` for Chakra's `Dialog`, `XDivider.tsx` for `Separator`, and `XRadioCard.tsx` for `RadioCard.Item`.

Use descriptive names for feature components and providers, and the `use` prefix for hooks. For example, `ModalProvider` manages confirmation dialogs, and `useModal` gives callers access to them.

Place standalone React hooks in the owning feature or module's `hooks/` folder. Keep their tests alongside them under `hooks/__tests__/`.

# Shared components

Prefer the latest components and composition APIs available in the installed version of Chakra UI. Check whether Chakra provides a suitable component before building a custom equivalent, and migrate existing wrappers when the newer primitive can preserve their appearance and behavior.

Reuse shared components whenever feasible. Check the owning workspace and the platform design system before creating a component. Compose existing components for app-specific layouts and appearance, and extend a shared component at its source when multiple callers need the same behavior or style.

# Frontend colors

Reuse existing color roles for shared backgrounds, text, borders, icons, and interaction states. Use `useSemanticColors()` when a React component needs a role that responds to light, dark, or window mode. Use Chakra recipes for shared component variants. When replacing an existing color, preserve its appearance across the applicable modes unless the task calls for a visual change. See [Using `useSemanticColors`](docs/SEMANTIC-COLORS.md).

# Images and faces

Do not depict people's faces in still images used in Muminbook, including profile pictures, illustrations and cover art in books, thumbnails, and images generated or selected by agents for public pages, signed-in pages, window apps, or widgets. Book covers, logos, and other still images without faces are allowed.

Live camera video and live screen sharing during calls may show people's faces.

Reuse each window app's registered UI icon in its tabs, menus, and loader.

# Frontend loading and error states

Always use the shared [`Loader`](packages/platform/web/src/ui/Loader.tsx) whenever the UI shows a loading state, including `Suspense` fallbacks. Center loading and error states horizontally and vertically in the full width and height available to their content. Reuse `Loader` and [`SomethingWentWrong`](packages/platform/web/src/ui/SomethingWentWrong.tsx) at their default size. Give the surrounding layout a measurable content area that accounts for headers, sidebars, and tab bars. Use fixed dimensions only for embedded states such as a logo placeholder or a UI Studio preview.

When a window app is open, show its registered loading icon and appearance through the shared `Loader`. For frontend loading failures, always use the shared `SomethingWentWrong` component. Use its transparent variant in compact areas such as sidebars, side panels, and bottom panels. Use the original variant in main panels.

Expand each parent in the content layout to fill its full available width and height so the loading or error component can fill its parent and center correctly. In flex layouts, carry the available space through the parent chain with appropriate flex growth and `minH={0}` and `minW={0}` constraints. Verify that the indicator, message, and retry control remain centered and reachable after accounting for headers, tabs, sidebars, and footnotes.

When changing a fallback or its layout, exercise the pending or error state directly in Playwright and check that it fills its content area on desktop and mobile.

# Frontend visual testing

When a menu or popover closes after pointer or touch interaction, return focus without showing an outline on its trigger. Preserve a visible focus indicator for keyboard navigation. Reuse the shared design provider's input handling and test both interaction paths when changing dismissal behavior.

Use Playwright end-to-end tests to verify changes that affect appearance or layout. Check the relevant desktop and mobile viewports and theme modes, and add or update visual coverage when existing tests do not cover the change. Review the rendered screenshots and any diffs before updating baselines. See the [visual regression test guide](e2e/visual/README.md).

# Test coverage

Review coverage for important behavior whenever you add or change it. Prioritize authentication and authorization, data changes and recovery, navigation, and business rules. Cover the normal path and the failure, retry, or boundary cases that can change the outcome for users.

Use unit tests for changed behavior and integration tests for the boundaries it crosses, including HTTP, database storage, and native bridges. Exercise a real implementation at the boundary when a mock would accept a payload the receiving code rejects.

Keep measured statement, branch, function, and line coverage above 70% in each workspace coverage suite, even when its configured CI failure threshold is lower. Review all four percentages in the CI report, with particular attention to branches. When an existing suite is below the target, add coverage for meaningful behavior and report the remaining gap explicitly. Do not lower thresholds or narrow coverage scope to meet the target.

Review recent changes in the affected apps for untested user-facing behavior and data integrity risks. Use Playwright for behavior that needs a real browser and Android instrumentation for native bridge behavior. Keep assertions focused on observable behavior and let CI produce the coverage reports.

# Performance testing

Use [e2e/performance](e2e/performance) for repeatable checks when a change affects an important user workflow, API workload, or an identified bottleneck. Reuse the existing harness, use fixed fixtures, and compare the same workload before and after the change. Check correctness alongside timing. Keep load tests on disposable local or CI services, and distinguish those measurements from live production performance. See [performance testing](docs/TESTING.md#suhuf-performance-benchmark).

# Reading text integrity

Use `ayah` for one Quran verse and `ayat` for multiple verses in copy, documentation, and identifiers. Preserve existing storage and external API keys where compatibility requires their original spelling.

Preserve the wording, characters, and sequence of the supplied editions. Verify complete, ordered pages and surface missing text as a loading error that can be retried from the same cursor. Keep chapter decorations separate from the source text. In the Arabic Quran reader, never insert a Bismillah before At-Tawbah or duplicate the opening ayah of Al-Fatiha.

# UI Studio maintenance

Update [UI Studio](packages/admin/src/ui-studio) in the same change whenever you add, change, or remove a reusable UI component, icon, variant, interaction state, pattern, animation, or design token that belongs in the showroom. Add new examples to the appropriate category and keep existing previews, names, variants, and usage examples current. If the catalog already derives the entry from the source, verify that it reflects the change.

Reuse production components, icons, recipes, and tokens in Studio previews. Keep examples interactive where applicable and use sample data for actions.

# Window app presentation

Use purpose-specific icons in tabs wherever they make the destination or action easier to recognise. Reuse existing registered icons and the owning app's icon styling. Give icon tabs tooltips and accessible names, including when a visible text label is present. Keep tooltips available on keyboard focus and retain accessible labels for touch users. Use text labels where an icon alone would be ambiguous.

Group long popover lists into meaningful categories wherever grouping improves navigation. Reuse shared structure and the owning app's styling. Use labelled sections, tabs, or collapsible groups as appropriate to the task, keep the popover height bounded with scrollable results, and provide search when users need to find an item in a long list. Keep related actions together and avoid arbitrary groups or grouping short lists unnecessarily.

Every app owns the styling of its UI components. Define each component's app-specific appearance once in the owning workspace and reuse it across that app. Use the app's existing components and registered styles for popovers, menus, and other controls. When an app needs a new pattern, add a reusable component or register its appearance through a shared component. Shared components consume the foreground app's registered appearance through the public integration API. Use the shared popover for Suhuf overlays such as book information, filters, and hidden tabs. Show its arrow where it helps identify the trigger.

Apply DRY and keep a single source of truth for each UI pattern. Reuse a component for shared structure and behavior, or reuse a style, recipe, or token when only the appearance is shared. Apply requested changes to a reusable component at its source so they reach every instance. Add a variant only when the user explicitly requests one.

Register app-specific window appearance with the owning app. The foreground app controls the visible window shell, including the header, every tab in the bar, active highlights, action icons, labels, tooltips, and interaction styles. Apply its design to tabs for inactive apps too. Keep each tab's own app icon and title for identification. On Muminbook pages, use the Muminbook theme for the entire bar. Keep action behavior and navigation in the shell, and give future shell regions and controls an app registration option as you build them.

Keep each window app's frontend host integration under [`app/window-apps/<app>/`](packages/frontend/src/app/window-apps). Keep route entry components focused on route parameters, providers, and selecting a screen. Put host screens in `components/` and their state, navigation, and lifecycle hooks in `hooks/`. Keep reusable app behavior in its owning workspace, grouped by feature, and shared window behavior in [`app/windows/`](packages/frontend/src/app/windows). Select installed apps and supply their routes and [`WindowApp` strategies](packages/frontend/src/app/windows/types.ts) in [`AppRouteComposition`](packages/frontend/src/app/bootstrap/AppRouteComposition.tsx). Keep the router and window shell dependent on the supplied contracts.

Keep the shared tab bar transparent and borderless by default. On narrow screens, let tabs scroll horizontally so titles and controls have room.

Use the owning app's form field styles throughout its screens, dialogs, and popovers. Register shared input settings once and apply them to form fields, including search, workspace, and tab rename fields, while that app is in the foreground. Shared form components should use the foreground app's registered appearance.

Collapse the shared window navigation according to the space left beside the active app's header controls. Reserve room for search adornments at full width and hide the shortcut hint in the compact layout.

Use each app's registered logo consistently across windows and menus. Foreground app styling applies to the surrounding controls and action symbols.

When the foreground window closes or minimizes, return to the last regular Muminbook page, including its query string and hash. Use the dashboard if no regular page was visited. Keep minimized windows in the tab bar and honor reduced-motion preferences in shell transitions.

# Android release versioning

When implementing a user-facing change that will ship in the Android app, check the version in [`packages/frontend/android/app/build.gradle`](packages/frontend/android/app/build.gradle) against the latest published `android-v*` GitHub Release. Include the version bump in the change if the upcoming release still uses the published version. Tests, docs, build-only changes, and local debug installs by themselves require no bump.

Choose `versionName` based on the most significant change since the last Android release.

- **Major** for a change that breaks compatibility for existing Android users. Example `1.1.2` → `2.0`.
- **Minor** for a backward-compatible feature or new user-facing capability. A separate Fajr Azan selector qualifies, so `1.0` → `1.1`.
- **Patch** for a backward-compatible bug fix, performance improvement, or small UI correction. Example `1.1` → `1.1.1`.

Treat a two-part version such as `1.1` as patch zero. Keep the existing two-part format when resetting the patch to zero.

Set `versionCode` to one more than the highest published Android APK version code. Changes queued for the same release share that code. If a later change warrants a larger version bump, recalculate `versionName` from the last published version and keep the pending `versionCode`.

The **Publish Android APK** workflow runs manually from `main` and uses the APK's `versionName` to create the release tag. Follow the [Android publishing guide](docs/MOBILE.md) when preparing a release.
