# Sada follow-up

- [ ] Verify screen-lock playback on a physical Android device. Check that audio continues, the system media controls update through track changes, and play and pause work after unlocking. Cover backgrounding, resuming the app, and interrupted playback.
- [ ] Consider Android home-screen playback widgets and placement of the embeddable widget on regular Muminbook pages when those surfaces have a defined use case.

When refreshing the catalog, preserve existing recording IDs so personal and curated playlists still resolve. Keep Suhuf recording-set IDs stable across provider snapshot updates and use timing data for the exact recording. Keep the catalog limited to Quran recitations. [Sada catalog](../../../packages/sada/src/catalog.ts) ? [Suhuf recording sets](../../../packages/platform/core/src/quranRecitations.ts)
