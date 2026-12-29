# Muminbook mobile development

The Android app packages the existing React and Vite frontend with Capacitor 8. It uses the same Express API and MongoDB as the website and loads the packaged UI from the device. It uses the Capacitor HTTP transport for account requests so the native cookie jar can handle the API's existing HTTP-only cookies. There is no mobile token endpoint or second server.

Android is the supported native platform. iPhone app development and support are deferred until the Android app is ready to publish.

## Project layout

| Location                                                                          | Responsibility                                                                                 |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `packages/frontend/src/app/platform` and `packages/frontend/src/features/prayers` | Platform checks, mobile appearance, and the Android Prayers UI                                 |
| `packages/frontend/android`                                                       | Android Studio project, local prayer calculation, persistence, exact alarms, and Azan playback |
| `packages/frontend/ios`                                                           | Existing Capacitor scaffold for future iPhone development                                      |
| `.github/workflows/mobile-android.yml`                                            | Android sync, JVM tests, emulator integration tests, lint, and debug APK build                 |

Android-specific Prayers code lives under the `com.muminbook.app.prayers` package. It uses Adhan Kotlin from Java so a receiver can calculate the next reminder while the WebView is closed. The UI reads the same calculations through the Capacitor bridge. `SharedPreferences` holds the small settings and sound index, and app-private files hold audio. Stored data stays with the installation and is lost when app data is cleared.

## Build and run

1. Use the Node version in `.nvmrc` and run `npm ci` at the repository root.
2. Add `packages/frontend/.env.mobile` with the HTTPS API origin. Use a test deployment for account changes or the existing production API for normal use. A shell `VITE_API_URL` also works. The mobile build validates HTTPS and fails if this setting is missing. Vite embeds the URL in the bundle, so keep credentials out of `VITE_` variables.

   ```dotenv
   VITE_API_URL=https://muminbook-backend.onrender.com
   ```

3. Follow the Android steps below. Repeat the sync after frontend or plugin changes. Web builds continue to use the standard `npm run build:frontend` command.

### Android

Install Android Studio, JDK 21 LTS, Android SDK Platform 36 and Build Tools 36.0.0. Select JDK 21 as this project's Gradle JDK in Android Studio. The project uses the Gradle 8.14.8 wrapper and Android Gradle Plugin 8.13.2. For CLI builds, point `JAVA_HOME` at JDK 21 in the build terminal and set `ANDROID_HOME`. The app supports Android 8 and later.

```sh
npm run sync:android --workspace=@muminbook/frontend
```

Open `packages/frontend/android` in Android Studio and select a device. For a CLI debug build, run `./gradlew assembleDebug` from that folder or `gradlew.bat assembleDebug` in Windows. The APK lands in `app/build/outputs/apk/debug/`. The development package ID is `com.muminbook.app`. Confirm the final identifier and configure signing before publishing.

Add `-PpreviewInstall` to `assembleDebug` to install **Muminbook Preview** beside an existing release. Its package is `com.muminbook.app.preview`, and it has its own sign-in, settings, and downloads.

To test against the backend on your computer, complete the normal Android sync first, run the development API on port 4004, and connect the phone with USB debugging. Set `VITE_API_URL=http://127.0.0.1:4004` in the build shell, then run `npm run build:android:local --workspace=@muminbook/frontend`. From the Android project, run `gradlew assembleLocalPreview` and install the APK from `app/build/outputs/apk/localPreview/`. Run `adb reverse tcp:4004 tcp:4004` whenever you reconnect the phone. **Muminbook Local** installs separately, uses its own web assets, and only this build permits HTTP to the phone’s loopback address.

### Android releases

The **Publish Android APK** workflow packages the production app, runs Android checks, signs the APK, and publishes it to [GitHub Releases](https://github.com/Shahtr1/muminbook/releases). The download is named `muminbook-android.apk`. Merge the workflow into `develop`, the repository's default branch, and then into `main`, the release branch.

Set up signing once in GitHub under **Settings → Secrets and variables → Actions**:

| Type     | Name                         | Value                                                                      |
| -------- | ---------------------------- | -------------------------------------------------------------------------- |
| Variable | `ANDROID_PRODUCTION_API_URL` | The live HTTPS API URL, currently `https://muminbook-backend.onrender.com` |
| Secret   | `ANDROID_KEYSTORE_BASE64`    | The release keystore file encoded as Base64                                |
| Secret   | `ANDROID_KEYSTORE_PASSWORD`  | The password for the keystore                                              |
| Secret   | `ANDROID_KEY_ALIAS`          | The alias of the release key                                               |
| Secret   | `ANDROID_KEY_PASSWORD`       | The password for the release key                                           |

Use the existing release key if the app has already been distributed. For a first release, create a keystore in Android Studio's **Generate Signed App Bundle or APK** wizard. Keep the keystore and passwords backed up privately. In PowerShell, copy the encoded file to the clipboard with `[Convert]::ToBase64String([IO.File]::ReadAllBytes('C:\path\to\release.jks')) | Set-Clipboard` and paste it directly into the corresponding GitHub secret.

In GitHub, open **Actions → Publish Android APK → Run workflow**, select `main`, and run it. The workflow uses the Android `versionName` as the tag suffix, for example `android-v1.0`. Increase both `versionCode` and `versionName` in `packages/frontend/android/app/build.gradle` before publishing an update.

The CI Pipeline calls the **Mobile Android** workflow to verify qualifying pushes and pull requests with a debug build. Protected branch pushes, manual runs, and unavailable comparisons select the full Android checks. The workflow can also run independently from the Actions tab. People who can access a published release can download its APK at any time.

## Offline behavior

- Android users can open **Prayer times & Azan** from the sign-in screen, the account loading and error screens, or the **Next Prayer** tile on the Dashboard. A bundled city or a previously saved device location works without network or sign-in. Refresh the saved device location after travelling. Choosing a city uses that city's timezone, while a saved device location uses the current device timezone.
- Account management, online Suhuf workspaces, and Dashboard feeds require connectivity. Downloaded editions remain available in Offline Suhuf.
- The website continues to use its existing prayer display. The mobile Prayers screen uses local calculation, with ISNA as the starting method to match the existing Dashboard method. Users can change the calculation method and Asr convention. Extreme latitudes can produce dates for which the calculation library has no valid times.
- The mobile app follows the device's light or dark theme initially. The header toggle saves a manual choice. **Use device theme** in Prayer settings restores automatic switching.

## Android permissions and reminders

### Next prayer widget

After setting a location in **Prayer times & Azan**, add **Muminbook → Next prayer** from your Android home-screen widget picker. The widget displays the next prayer's name above its local time, both centered in white dot lettering. It defaults to two columns and one row. Android launchers determine the exact dimensions. The widget updates at prayer transitions and when prayer settings, the clock, or the timezone change. Android may delay a background refresh when exact alarms are unavailable.

Tap **Next prayer** to open **Prayer times & Azan**. Add **Muminbook → Qibla** for a resizable dot-matrix compass. Once you set a prayer location, tap its Start icon, hold your phone flat with the screen up, and turn until the Kaaba marker reaches the top. A silent Android notification is active for the 45-second session. Stop it early from the widget or notification. Tap the dial or the Qibla shortcut under **Available offline** to open the same compass dialog as the dashboard.

The compass dialog can use your current location or the saved prayer location for live guidance. **Calibrate compass** shows how to move your phone in a figure eight. The dialog and widget pause live guidance and show a north-up bearing if Android reports poor heading accuracy or the phone is tilted. Both also check for a sustained magnetic disturbance before showing an interference warning. With a usable Android heading, only a large, sustained change in field strength pauses guidance. Remove magnetic cases and move away from metal before checking again. The true-north bearing and the option to open Google Qibla Finder give you a second way to check the direction.

### Sada widget and download progress

- Add **Sada** from the widget picker for playback controls and progress. Resize it horizontally for previous and next controls. Tap the widget card to open Downloads immediately. Sada checks the online connection in the background and offers **Open Sada online** when your session is ready. Long-press the Muminbook launcher icon for the **Sada** shortcut to Downloads.
- The widget remembers the last recitation and its progress after Muminbook closes. Play reopens Muminbook and resumes from the saved position, using a downloaded recording when available. Streaming requires an internet connection and a signed-in session. Previous and next use the saved playback queue.
- Android can show progress for recitations, books, account data, and text exports in the **Downloads** notification channel. Allow notifications in the device settings to see this progress.
- Sada recitations and offline books share a download queue. While one request is running, the next shows **Added to queue** with a clock icon. Progress appears when it starts, and a checkmark shows that it is saved. In Sada, you can cancel a queued request or a download that is waiting for an allowed network. Queued requests are kept for the current app session.

| Permission or capability                        | Purpose                                                                                                               |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Approximate location                            | Optional shortcut for prayer coordinates. The city picker works without location permission.                          |
| Notifications                                   | Show the playing Azan with a stop action and report playback failures.                                                |
| Alarms & reminders                              | Request exact timing when the app is backgrounded. Reminders are inactive if this access is denied.                   |
| Boot and clock broadcasts                       | Recalculate the next reminder after reboot, a package update, time or timezone changes, or an exact-alarm grant.      |
| Media playback foreground service and wake lock | Keep the selected audio playing with the screen locked, then release audio resources on completion, stop, or failure. |

The app schedules one pending exact alarm. Each delivery checks current settings, records the prayer and date to prevent duplicates, and schedules the next enabled prayer. It can restore scheduling after the first unlock following a reboot. Delayed events more than five minutes late are skipped. Android can stop alarms after a force-stop. Reopen the app to restore them. Alarm execution and audibility also depend on device power restrictions, the alarm volume, Do Not Disturb, and notification settings. The app does not request a battery optimization exemption.

Tap **Reminder sound** to switch between the Azan and phone sound selections. Use the arrows to change the current selection and the play button to preview it. Tap the icon beside a prayer to cycle through Azan, Phone sound, Vibrate only, and Off. Enabled reminders vibrate through the Android notification channel, subject to device settings. On upgrade, enabled prayers inherit the previous global sound mode, with Silent becoming Vibrate only. The app validates and copies imported files of up to 20 MB and 10 minutes into private storage. Deleting the selected imported Azan restores the default Azan. Audio plays through a native foreground media service for the length of the supported file, with a stop action in the notification. Some Android devices deny audio focus while locked. Scheduled reminders can still use the system alarm stream when the device is in normal audio mode. A scheduled reminder takes precedence over a preview. The in-app audio preview requires audio focus and stops when the app leaves the foreground.

The app bundles offline Azan recordings with attribution available on the **Sound credits** page in Prayers. The [sound credits catalog](../packages/frontend/src/features/prayers/soundCredits.json) lists each recording, source, license, and format changes.

## Verification

Run the existing workspace checks (`npm run lint`, `npm run format:check`, `npm run test`, `npm run build`, and `npm run test:e2e` with the test MongoDB setup). The new frontend tests cover session refresh and offline page behavior. Native JVM tests verify calculating prayer dates, rolling over the schedule, avoiding repeat delivery after clock changes, and resetting sound assignments. After syncing Android, run `./gradlew :app:testDebugUnitTest :app:lintDebug :app:assembleDebug` from the Android project. With a test device attached, `./gradlew :app:connectedDebugAndroidTest` also exercises native audio validation, storage, and removal.

Record these physical-device checks before release:

- Sign in, expire or refresh the session, restart, open a saved Suhuf, then sign out. Repeat with Render slow or unreachable and confirm that the Prayers shortcut remains available on Android.
- Enable a prayer, deny notifications and exact alarms separately, then enable each in Android settings. Confirm that reminders are active only with both permissions.
- Import and preview a supported sound, try a rejected audio file, and change and remove a selected sound. Turn off network access after importing, lock the screen, and verify the correct file plays once, to completion and with the stop action.
- Verify reminders after terminating the app process, restarting the device and unlocking, changing the system timezone, and crossing midnight. Check Focus or Do Not Disturb and power saving on the release devices.
- Confirm that Vibrate only posts a notification with vibration and no audio, and that Azan and Phone sound each play the corresponding selection with vibration. Verify normal web navigation as a separate regression check.
