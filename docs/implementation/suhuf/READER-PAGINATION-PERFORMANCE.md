# Suhuf reader pagination performance

## Current behavior

Suhuf opens near a saved ayah or a selected division and loads more text in both directions by ayah ID. Requests currently use a limit of 40. Context requests can also return up to 12 preceding ayat. The reader virtualizes rows and starts fetching the next page when the bottom of the viewport comes within the larger of 800 pixels or two viewport heights of the loaded end. The API accepts limits up to 100. [Reading pages](../../../packages/platform/web/src/reading/api/readingPagesOptions.ts) · [Virtual reader](../../../packages/platform/web/src/reading/components/reader/VirtualReadingFlow.tsx) · [Request schema](../../../packages/backend/src/features/books/schemas/book-page.schema.ts)

With responses held in Playwright on desktop and mobile, the Arabic Quran and translation both stopped moving forward at the last loaded text. Scrolling back remained possible while the next page was pending. When that response arrived, the scrollable range grew. Holding the workspace config save open separately left the loaded text scrollable.

## Implementation plan

1. Keep the initial, restore, and jump requests at 40 for the first comparison. Try 80 on forward cursor requests. Leave backward paging at 40 until measurements show a reason to change it. Larger batches give the reader more text per request and increase response size, parsing, and reader work. Use the existing API for this comparison.
2. Start forward prefetch based on the estimated time to reach the loaded end. Smooth the measured scroll speed and compare the estimated time remaining with a recent request-to-render duration plus a margin. Keep the existing trigger as a minimum lead distance and cap the maximum lead to limit requests during fast gestures. Use the existing trigger until measurements are available. Keep a single in-flight page request per reading query, and reevaluate the need for another page when it settles.
3. Preserve momentum when pages arrive. Reuse existing line layout where its inputs are unchanged. Appending text should leave the visible passage and scroll offset in place. Prepending text should preserve the visible passage and its offset within the viewport. Keep bookmark saves independent of paging, and retain cursor validation and retry from the failed cursor.
4. If the measurements still point to transfer time or repeated fetching, evaluate cacheable chunks keyed by source, published edition revision, and chunk boundary. Use stable ayah identities for jumps and keep each reading stream on one published edition revision. Adopt chunk delivery only if it materially improves the measured bottleneck.

## Verification

- Compare 40 and 80 for fast downward scrolling in the Arabic Quran and translation on a mid-range phone, with normal and throttled network conditions. Include cold and warm caches, a split workspace, and an open or jump near the end of a batch.
- Measure the number and cumulative duration of loaded-end stalls, request-to-render time, dropped frames around page arrival, bytes transferred, and time to first readable text. Compare opening, jumping, and long sessions alongside forward scrolling.
- In Playwright, hold forward and backward responses open, scroll within loaded text, and verify the viewport stays anchored as pages arrive. Exercise a failed page followed by retry, a saved position restored after reload, and the last page of an edition. [Existing reader coverage](../../../e2e/visual/frontend.spec.ts)

See [Recitation and scroll performance](RECITATION-SCROLL-PERFORMANCE.md) for the separate playback update path that can affect scrolling within loaded text.
