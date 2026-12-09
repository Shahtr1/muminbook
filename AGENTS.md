# File placement

Put new files in the workspace package that owns the responsibility, alongside the feature or module they serve. For frontend routing, keep URL declarations in [`app/routes.tsx`](packages/frontend/src/app/routes.tsx). Put app-specific route components in the matching integration folder, as with [`app/suhuf/SuhufRoute.tsx`](packages/frontend/src/app/suhuf/SuhufRoute.tsx).

# Frontend component naming

Prefix the component and filename with `X` when creating a local wrapper that adapts a Chakra UI primitive. Follow existing names such as `XModal.tsx` for Chakra's `Dialog`, `XDivider.tsx` for `Separator`, and `XRadio.tsx` for `RadioGroup.Item`.

Use descriptive names for feature components and providers, and the `use` prefix for hooks. For example, `ModalProvider` manages confirmation dialogs, and `useModal` gives callers access to them.

Place standalone React hooks in the owning feature or module's `hooks/` folder. Keep their tests alongside them under `hooks/__tests__/`.

# Frontend colors

Reuse existing color roles for shared backgrounds, text, borders, icons, and interaction states. Use `useSemanticColors()` when a React component needs a role that responds to light, dark, or window mode. Use Chakra recipes for shared component variants. When replacing an existing color, preserve its appearance across the applicable modes unless the task calls for a visual change. See [Using `useSemanticColors`](docs/SEMANTIC-COLORS.md).

# Android release versioning

When implementing a user-facing change that will ship in the Android app, check the version in [`packages/frontend/android/app/build.gradle`](packages/frontend/android/app/build.gradle) against the latest published `android-v*` GitHub Release. Include the version bump in the change if the upcoming release still uses the published version. Tests, docs, build-only changes, and local debug installs by themselves require no bump.

Choose `versionName` based on the most significant change since the last Android release.

- **Major** for a change that breaks compatibility for existing Android users. Example `1.1.2` → `2.0`.
- **Minor** for a backward-compatible feature or new user-facing capability. A separate Fajr Azan selector qualifies, so `1.0` → `1.1`.
- **Patch** for a backward-compatible bug fix, performance improvement, or small UI correction. Example `1.1` → `1.1.1`.

Treat a two-part version such as `1.1` as patch zero. Keep the existing two-part format when resetting the patch to zero.

Set `versionCode` to one more than the highest published Android APK version code. Changes queued for the same release share that code. If a later change warrants a larger version bump, recalculate `versionName` from the last published version and keep the pending `versionCode`.

The **Publish Android APK** workflow runs manually from `main` and uses the APK's `versionName` to create the release tag. Follow the [Android publishing guide](docs/MOBILE.md) when preparing a release.
