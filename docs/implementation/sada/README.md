# Sada design brief

Design for a dedicated Muminbook window app for finding and listening to Quran recitations. The launch behavior and delivery order below form the implementation handoff.

## Agreed direction

- The Sada catalog is for Quran recitations only. Follow the site-wide Shariah and image-free rules. [Repository instructions](../../../AGENTS.md)
- Stream recitations directly from publicly available audio URLs. Muminbook can store catalog metadata and source URLs. Audio files stay with their providers.
- Launch with all five reciters listed in the catalog section. Save each user’s Suhuf reciter choice across their workspaces. Keep repeat settings in the active playback session.
- Use black and charcoal glass surfaces in the Sada window. Give each track and playlist its own text or CSS logo placeholder. Center the active item’s placeholder in Now Playing.
- Give desktop and mobile distinct layouts. Keep playback running as someone moves between Muminbook windows.
- Support lock-screen playback in the Android app in the first release. Android home-screen playback widgets can come later.
- Allow each window app to embed the Sada widget wherever it fits and choose a supported variant. Suhuf’s placement is below Search in its own rail. Placement on regular Muminbook pages is open.
- Build the Sada interface with sample recitation metadata and simulated playback states first. Connect Suhuf’s Quran attachments after their playback behavior is specified.

## Desktop layout

**Browse** is for finding a recitation. Open on Surahs and offer Reciters as another entry point. Show Search and a compact list of recordings. Put the Surah title first, the reciter name below it, and the duration at the trailing edge when available. Mark the active row with its playback state as well as a surface change. Preserve the list position and filters when returning from Now Playing.

**Now Playing** gives the active recitation most of the window. Center its logo placeholder on a near-black surface with a soft charcoal glow. Set the Surah title and reciter beneath it. Keep the text and controls readable over a stable surface.

**Playback dock** sits along the bottom of both views. Use smoked glass and restrained highlights. Give play and pause a strong visual anchor, keep elapsed time and the seek control together, and group secondary actions such as volume and the queue away from the main control. Let the dock wrap or simplify its content as the window narrows.

**Queue** opens above the dock from its own button. Keep the current recitation and what plays next visible in order. Dismissing the queue returns focus to its trigger and preserves the playback position.

## Mobile layout

Use a dedicated phone layout so listening controls are easy to reach and Browse retains its space. Keep the app’s controls inside the window content and respect the device’s safe areas.

**Browse** is a single scrolling view with Search near the top. While a recitation is active, a compact mini controls sits above the bottom safe area. Show the Surah, reciter, and an independent play/pause button. Tapping the title area opens Now Playing. Reserve space in the scroll area so the mini controls never covers the last row.

**Now Playing** takes over the window’s content area. Put a labeled collapse control near the top, the current item’s placeholder and metadata in the center, and the scrubber and primary playback controls in the lower half. Keep play/pause and Queue within thumb reach. Move secondary controls into an overflow menu. The collapse control returns to Browse and restores its position. A swipe can supplement the control once the interaction is tested.

**Queue** opens as a tall sheet with a clear close control. It uses full-width track rows and keeps the current recitation visible near the top. Closing the sheet returns to the same Now Playing view. Back navigation dismisses the topmost view first.

```text
Browse                       Now Playing
┌──────────────────────┐     ┌──────────────────────┐
│ Search recitations   │     │ ˅   Now Playing   ⋯  │
│ Surahs    Reciters   │     │                      │
│                      │     │  [ Logo placeholder ]│
│ Surah name           │     │                      │
│ Reciter         4:32 │     │     Surah name       │
│                      │     │       Reciter        │
│ Surah name           │     │                      │
│ Reciter         6:50 │     │  ━━━━━━●──────────   │
│                      │     │  1:18           4:32 │
│ ┌──────────────────┐ │     │     ⏮     ⏸     ⏭   │
│ │ Surah · Reciter ⏸│ │     │         Queue        │
│ └──────────────────┘ │     │                      │
└──────────────────────┘     └──────────────────────┘
```

## Playback and widget ownership

| Owner                  | Responsibility                                                                                                                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared web components  | Render reusable controls with accessible names, keyboard interaction, and visible focus. Support vertical, horizontal, and card layouts using the same playback state and commands.                              |
| Sada app               | Own Browse, Now Playing, catalog and queue behavior, the black-glass window appearance, and the embeddable playback widget.                                                                                      |
| Muminbook host         | Keep one active playback session available across in-app navigation. Compose the widget into other apps through their public integration APIs and preserve the window shell’s existing navigation.               |
| Embedding app          | Decide where the widget appears and which variant fits. The widget can render in the app’s content, a rail, a pane, or another region that app owns.                                                             |
| Suhuf file integration | Decide which file in either pane can contribute a control. An audio-capable Quran file can request the playback widget. Other file types can provide their own controls through the same file-level integration. |

Suhuf’s rail widget fills the sidebar rail width and uses Suhuf’s appearance. A short separator sits between Search and the widget while controls are visible. The widget shows the recitation from an eligible open file in the current window and stays visible on pause or when focus moves to the other pane. It hides when the session finishes or its source file closes.

Sada and each Suhuf window have independent playback sessions. Starting playback in any session pauses the previous one and preserves its queue and position. Switching windows leaves the current audio playing until the listener starts another session. Opening Sada through the Muminbook window menu uses Sada’s session. An embedding app can include the widget’s **Open Sada** action. Suhuf omits it.

Hover over a window tab with a recitation, or activate its arrow with touch or keyboard, to use the tab’s playback controls. The tab lifts in place and the controls use the foreground window’s appearance.

## Playback states

- Save the last recording, position, queue order, volume, mute, shuffle, and repeat on the current device. Key playback by account and session so Sada and each Suhuf window restore independently. Restore the controls paused and fetch the current stream URL when playback resumes.
- Offer **Repeat off**, **Repeat current**, and **Repeat all** in Now Playing and Queue. With repeat off, a single Surah ends on its own and a playlist or queue plays once in order. Repeat current loops the active track. Repeat all loops the active playlist or queue after its last track. The mode starts at Repeat off for each new playback selection. Show the active mode in every full Sada view.
- Show a compact loading state for a URL that is buffering. Keep the title and reciter visible so the listener knows what is loading.
- If playback fails, name the recitation and offer Retry. Keep the current item, queue, and last known position. Offer seeking only when the source can seek and the duration is known.
- Make play, pause, buffering, and failure distinguishable without color. Give icon-only controls accessible names, keep focus visible for keyboard input, and honor reduced motion.
- Preserve the provider’s source metadata and the Surah or ayah range the recording covers. Offer passage-level actions only when the source supplies reliable passage mapping.

## Recitation catalog

The current Quran import fetches text and one ayah-by-ayah recording set from Quran Foundation. It tracks `quran_core:1;recitations:7` and stores Alafasy’s URL and timing segments alongside synced ayat. Move recitation selection and audio metadata into the catalog. Preserve existing page responses during the transition for clients that still read the current audio fields. [Quran sync client](../../../packages/backend/src/features/books/services/quran-foundation.client.ts) · [Quran page service](../../../packages/backend/src/features/books/services/get-book-page.service.ts)

| MongoDB collection | What it stores                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reciters`         | A stable Muminbook ID and display names for a person.                                                                                                                           |
| `recitationSets`   | A reciter reference, the recording style and reading tradition where supplied, and the provider’s recording-set identity. One reciter can have several distinct sets.           |
| `recitationTracks` | A stable Muminbook track ID, its recording set, the Quran Surah or ayah range it covers, the public playback URL, the provider’s file ID, and optional duration and timestamps. |

Link tracks to the Quran through existing Surah and ayah identifiers. The Sada can browse tracks by reciter or passage. A supported Quran book or edition in Suhuf supplies a passage identity, and the playback request resolves audio by passage and an explicit Muminbook recording-set ID. Keep the recording identity and the reader’s text edition independently so multiple compatible editions can use the same track without copying its URL. Playlists reference stable track IDs in order.

### Catalog import

1. Use a separate recitation-catalog sync and reuse the backend’s Quran Foundation authentication. Keep a curated list of recording sets to import so changing the catalog does not republish the Quran text.
2. Resolve the selected sets through `/resources/chapter_reciters`. Fetch whole-Surah file metadata for each selected set from `/chapter_recitations/{reciter_id}`. Use the chapter-reciter IDs returned for those sets. Quran Foundation assigns ayah-by-ayah recitations their own IDs. [Chapter reciter list](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/chapter-reciters/) · [Chapter audio files](https://api-docs.quran.com/docs/content_apis_versioned/4.0.0/chapter-reciter-audio-files/)
3. Validate the provider IDs, expected passage coverage, and playable public HTTPS URLs. Upsert metadata by stable provider resource identity so reruns can refresh URLs while preserving playlist references. Keep the last usable catalog if an import fails. Report incomplete sets before publishing them as complete collections.
4. Add Suhuf’s ayah-level playback later using verified timestamps for the exact chapter recording, or separately supplied ayah clips when available. Use the provider’s track-specific mapping so changes to a recording cannot reuse stale timestamps. [Chapter audio and timestamps](https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/chapter-reciter-audio-file/)

**Launch reciters.** Start with one whole-Surah recording set for each of the five approved reciters. These are source catalog pages for reviewing the recordings. The sync would fetch the actual stream URLs for the selected sets. [Mishary Rashid Alafasy](https://quranicaudio.com/quran/5) · [Abdul Basit Abdus Samad, Murattal](https://quranicaudio.com/quran/37) · [Mahmoud Khalil Al-Husary](https://quranicaudio.com/quran/122) · [Muhammad Siddiq Al-Minshawi](https://quranicaudio.com/quran/6) · [Maher Al-Muaiqly](https://quranicaudio.com/quran/159)

## Suhuf reciter preference

Suhuf's searchable picker includes every recording set in the current Quran Foundation chapter-reciter catalog, including alternate styles and sets marked beta. The app uses a verified catalog snapshot. When refreshing it from the provider, keep the existing Muminbook IDs so saved preferences continue to select the same recording. [Suhuf recording sets](../../../packages/platform/core/src/quranRecitations.ts)

Add a **Recitation** section to the existing Quran reading settings alongside **Division colors**. Show reciter names in the picker and store the stable Muminbook recording-set ID so the preference identifies an exact recording when a reciter gains more than one. Keep the choice in the existing user-owned Quran reading preferences record so it applies across that user’s Suhuf workspaces and devices. [Settings popover](../../../packages/suhuf/src/components/workspace/QuranReadingSettings.tsx) · [Preferences model](../../../packages/suhuf/server/models/quran-reading-preferences.model.ts)

Extend the existing Quran reading preferences GET and PATCH with an optional recording-set ID and keep the current color fields compatible. Reuse the shared preference query across panes and workspaces. Load the reciter options with the catalog and reuse cached results. Write preferences when the reader saves a change. Repeat mode uses the playback session without a preference request. Validate the saved ID against the published catalog and keep the preference in the user’s account export. [Preferences hook](../../../packages/suhuf/src/hooks/useQuranReadingPreferences.ts) · [Preferences API](../../../packages/suhuf/server/routes/suhuf.route.ts)

Use Alafasy as the default for accounts with no saved choice. Apply a preference change the next time the listener starts playback. Let an active recitation continue with the original reciter. If the selected recording is unavailable for a passage, show that state with a way to choose another reciter. Sada Browse can start any recording the listener selects. Fetch audio metadata for the requested recording and passage on demand.

## Launch behavior

- Start with one track per Surah per launch recording set, using the provider’s verified coverage. Offer curated playlists and a listening queue at launch. Personal playlist creation can follow later.
- Keep the desktop queue closed until requested. Keep the mobile queue in its own sheet. Both read from the active playback session.
- Show the Suhuf sidebar player when an audio-capable edition is open. The ayah marker cues a recording with a verified timestamp. The listener starts audio with Play. Show the recitation’s surah and ayah numbers, its text from the open edition, and a jump action. Save Follow recitation per workspace. While it is on and the recording is playing, the reader follows the ayah and manual scrolling is locked. Pausing or turning it off restores the saved reading position.
- Use the existing backend Quran Foundation credentials for the sync. During integration, confirm the exact provider recording-set IDs and passage coverage for all five reciters. Check playback and seeking on web and Android. Show an explicit availability state for missing recordings.
- Verify lock-screen playback in the Android app for the first release. Android home-screen widgets and playback widget placement on regular Muminbook pages are future work.

## Handoff and verification

1. Build the window, desktop and mobile views, and reusable widget previews with sample recitation metadata and simulated playback. Register previews in UI Studio and review desktop and mobile layouts with Playwright before connecting live audio.
2. Connect the agreed public URL catalog and coordinate playback across independent sessions. Verify that switching windows preserves the current item and position, and that starting a different session pauses the previous one. Exercise buffering, unavailable sources, retry, and the end of a track.
3. Add the per-user reciter preference and connect Quran playback to Suhuf. Verify that playback controls are available while reading and taking notes in separate panes, that the rail adapts when files open or close, and that opening Sada preserves the Suhuf reading position.
4. Verify Android lock-screen playback on a device. Use Playwright to review desktop and mobile layouts, theme modes, keyboard focus, and touch targets. Check that the dock, mini controls, and queue leave the content they accompany usable.
