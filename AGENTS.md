# Branch naming

Use the `feature/` prefix whenever you create or suggest a branch name, including for bug fixes, security fixes, and documentation changes. Use lowercase, hyphen-separated names such as `feature/snyk-critical-high-vulnerabilities`. GitHub Actions enforces the prefix and exempts the long-lived `main` and `develop` branches. See the [branch naming check](.github/workflows/ci.yml).

# File placement

Keep code and assets in the workspace package that owns them. Place files alongside the feature or module they serve, using dedicated folders for each kind of file. Keep icon components and all SVG assets in an `icons/` folder within their owning package, feature, or module. Import icons from that folder wherever they are used.

For frontend routing, keep URL declarations in [`app/routes.tsx`](packages/frontend/src/app/routes.tsx). Put app-specific route components in the matching integration folder, as with [`app/suhuf/SuhufRoute.tsx`](packages/frontend/src/app/suhuf/SuhufRoute.tsx).

# Formatting and linting

Follow the repository's Prettier and ESLint configuration. Always run `npm run format` from the repository root before handing off changes. This runs Prettier with `--write` on all files covered by the repository's formatting scripts, including Playwright specs and Markdown. Then run `npm run format:check` and `npm run lint` to match CI.

# Frontend component naming

Prefix the component and filename with `X` when creating a local wrapper that adapts a Chakra UI primitive. Follow existing names such as `XModal.tsx` for Chakra's `Dialog`, `XDivider.tsx` for `Separator`, and `XRadio.tsx` for `RadioGroup.Item`.

Use descriptive names for feature components and providers, and the `use` prefix for hooks. For example, `ModalProvider` manages confirmation dialogs, and `useModal` gives callers access to them.

Place standalone React hooks in the owning feature or module's `hooks/` folder. Keep their tests alongside them under `hooks/__tests__/`.

# Frontend colors

Reuse existing color roles for shared backgrounds, text, borders, icons, and interaction states. Use `useSemanticColors()` when a React component needs a role that responds to light, dark, or window mode. Use Chakra recipes for shared component variants. When replacing an existing color, preserve its appearance across the applicable modes unless the task calls for a visual change. See [Using `useSemanticColors`](docs/SEMANTIC-COLORS.md).

# Frontend visual testing

Use Playwright end-to-end tests to verify changes that affect appearance or layout. Check the relevant desktop and mobile viewports and theme modes, and add or update visual coverage when existing tests do not cover the change. Review the rendered screenshots and any diffs before updating baselines. See the [visual regression test guide](e2e/visual/README.md).

# UI Studio maintenance

Update [UI Studio](packages/frontend/src/features/admin/ui-studio) in the same change whenever you add, change, or remove a reusable UI component, icon, variant, interaction state, pattern, animation, or design token that belongs in the showroom. Add new examples to the appropriate category and keep existing previews, names, variants, and usage examples current. If the catalog already derives the entry from the source, verify that it reflects the change.

Reuse production components, icons, recipes, and tokens in Studio previews. Keep examples interactive where applicable and use sample data for actions.

# Window app presentation

Register app-specific window appearance with the owning app. The foreground app controls the visible window shell, including the header, every tab in the bar, active highlights, action icons, labels, tooltips, and interaction styles. Apply its design to tabs for inactive apps too. Keep each tab's own app icon and title for identification. On Muminbook pages, use the Muminbook theme for the entire bar. Keep action behavior and navigation in the shell, and give future shell regions and controls an app registration option as you build them.

Keep the shared tab bar transparent and borderless by default. On narrow screens, let tabs scroll horizontally so titles and controls have room. Register the app's shared input settings once and reuse them for search, workspace, and tab rename fields while that app is in the foreground.

Collapse the shared window navigation according to the space left beside the active app's header controls. Reserve room for search adornments at full width and hide the shortcut hint in the compact layout.

Render each app logo with its original colors and transparent background across windows and menus. Foreground app styling applies to the surrounding controls and action symbols.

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
