# Muminbook performance and SuperBoard implementation plan

**Status** — Proposed for review. This document defines the sequence, the initial architecture, and the checks that determine whether each phase is ready.

## 1. Decisions and scope

1. Make a warm Suhuf workspace switch fast and predictable under CPU pressure. Use this workflow to establish how the team measures and fixes frontend regressions.
2. Add a production-build browser performance suite and a separate API load suite. Give each suite a reproducible workload, its own results, and an explicit definition of success.
3. Turn the Admin SuperBoard placeholder into a read-only performance and reliability view. Begin with one Suhuf workflow, the backend routes it uses, and the synthetic results that explain changes by release. Extend it to Sada and Explorer once the first slice works.
4. Use the current Cloudflare Pages frontend, one Render Free Express service, and the existing MongoDB Atlas deployment for the initial rollout. Keep the dashboard, shared instrumentation, and hosting boundaries independent.

Initial success means an admin can answer “Did Suhuf get slower after this release?” and determine whether the evidence points to browser work, warm API latency, a cold start, or too little data to tell. Product analytics, general log search, incident management, and billing can be evaluated separately once this workflow is useful.

## 2. What a separate telemetry deployment means

Telemetry is data about how the app runs, such as operation duration, request volume, and failure counts. A separately deployed collector is another running process with its own address, configuration, resource limits, and restart lifecycle. For example, Express could export to an OpenTelemetry Collector that receives, processes, and forwards measurements to a metrics store. The collector itself does not provide the historical store or the dashboard. An npm workspace is a code ownership boundary and can still ship inside the existing application. [OpenTelemetry Collector overview](https://opentelemetry.io/docs/collector/)

The checked-in deployment defines one Free Render web service in Singapore. Render documents a 15-minute idle spin-down, about a minute to start again, an ephemeral local filesystem, and 750 Free instance hours shared per Render workspace per calendar month. A second running Free service would draw from the same pool and would also sleep. The repository deploys the frontend separately on Cloudflare Pages and uses MongoDB Atlas for application data. [Render configuration](../../render.yaml) · [Deployment guide](../DEPLOYMENT.md) · [Render Free limits](https://render.com/docs/free)

| Option                                      | Operational tradeoff                                                                                                                                                 | Decision                                                                    |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Existing Express service plus CI artifacts  | Low setup cost. Synthetic reports survive app restarts in GitHub Actions. App-local measurements disappear on restart unless exported or flushed to durable storage. | Use first.                                                                  |
| Existing service plus bounded Atlas rollups | Durable trends with the current deployment. Telemetry shares application database capacity and must have a budget, retention limit, and a kill switch.               | Add after measuring the previous option and checking actual Atlas headroom. |
| Managed telemetry backend                   | Independent storage and querying, with provider quotas, data policy, export reliability, and cost to evaluate.                                                       | Compare if Atlas cannot support the desired volume or retention.            |
| Separately hosted collector                 | Isolates ingestion and export from Express. Introduces hosting, monitoring, credentials, and operational ownership. Durable history still needs a store.             | Revisit when isolation or delivery guarantees solve a measured problem.     |

Start with no new Render service, worker, or database. Treat telemetry as best-effort. Cap queues, drop samples on overload, and avoid waking Render solely to submit telemetry. A sleeping or unavailable backend creates a gap in live telemetry. The UI should make that gap visible. Use Render’s existing hosting tools for infrastructure context. Its Hobby logs have seven days of retention, and the HTTP request logs feature requires Pro or higher. The design does not depend on either long-term Render log retention or paid request logs. [Render Free limits](https://render.com/docs/free) · [Render logs](https://render.com/docs/logging)

## 3. Baseline and diagnosis

The initial experiment ran six warm switches per condition using production React and mocked API responses. The measured interval started at the tab click and ended when the destination tab was active and ready and its reader showed the expected passage.

| Browser workload                                           | Median | Slowest |
| ---------------------------------------------------------- | -----: | ------: |
| Normal CPU, audio idle                                     | 288 ms |  323 ms |
| Normal CPU, recitation playing                             | 225 ms |  278 ms |
| 4× CPU slowdown, audio idle                                | 1.99 s |  2.43 s |
| 4× CPU slowdown, recitation playing, without CPU profiling | 6.52 s |  6.97 s |

This is a local baseline from a small sample. The normal-CPU comparison does not establish that playback improves speed. The throttled comparison establishes a repeatable client-side slowdown with playback in this environment. Chromium throttling is a controlled test profile. Confirm user impact on a physical mid-range Android device and the desktop reference machine before treating it as a device forecast. The mocked run does not measure Render capacity or an Atlas query. An earlier development build was excluded from the production baseline.

The original test trace showed that the URL changed quickly while the old workspace stayed visible and the destination tab showed a spinner. The sampled production CPU profile contained substantial React rendering and Chakra/Emotion style work, plus reader size measurement. Switching workspaces remounts the keyed Suhuf provider. These are starting points for controlled experiments. The current profile does not identify which component or update is responsible for all of the extra time while audio plays. [Window navigation](../../packages/frontend/src/app/windows/hooks/useWindowNavigation.ts) · [Suhuf provider mount](../../packages/suhuf/src/Suhuf.tsx) · [Virtual reader](../../packages/platform/web/src/reading/components/reader/VirtualReadingFlow.tsx)

Track browser responsiveness separately from time to usable content. INP describes browser interaction responsiveness, with a good field target of at most 200 ms at the 75th percentile. Our workspace-ready metric includes additional asynchronous and rendering work after initial feedback. A small, local comparison with Wikipedia returned a roughly 570 ms median for switching between its Quran article and talk page. The destination content and hosting differ, so use it as context and set our budget from our own workflow. [Google’s INP guidance](https://web.dev/articles/inp)

## 4. Phase 1 — Make Suhuf measurable and fast

### Measurement contract

| Milestone        | What to observe                                                                                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Input            | Capture the tab activation event once with a monotonic browser clock. Record input method in lab tests.                                                                       |
| Feedback         | Observe the first frame with the clicked tab pending or active. A URL change alone does not count as visible feedback.                                                        |
| Activation       | The requested tab has committed as the active window. Capture any time spent preparing data separately.                                                                       |
| Reader ready     | The expected anchored passage or restored reading position is visible in the intended pane and navigation is usable.                                                          |
| Playback ready   | When the destination supports playback, the controls reflect its session and selected recitation. Measure time to first audio as a distinct Sada or Suhuf playback operation. |
| Terminal outcome | Record success, error, or cancellation once. A second click, closed tab, or superseding navigation must not report the canceled operation as ready.                           |

Keep Playwright scenarios under `e2e/performance` or the existing `e2e` tree with a dedicated config. Build with production React and test API settings. Prewarm caches explicitly and use mock request counters to confirm that warm cases really are warm. Keep cold browser cache, cold API process, and slow network as independent scenarios. Save build identifier, machine and browser profile, fixture revision, sample counts, outcomes, and timing distributions in a versioned JSON report.

Start with warm switches between two Quran workspaces with distinct saved anchors. Include idle and playing audio, an inactive session playing, split Quran and translation panes, a heavy note beside the reader, touch and keyboard activation, rapid consecutive switches, and unavailable data. Add a specific check for the current surah and ayah after activation so a stale view cannot satisfy a timing check.

### Ordered optimization experiments

1. **Find unnecessary renders.** Profile the shell, workspace, both work panes, the text rows, the playback widget, and the tab indicator. Compare equal switch sequences while audio is paused and playing. Count commits and record browser style, layout, long tasks, and storage writes. Run a deliberate coarse or silenced playback-progress control as a diagnostic, with playback otherwise identical.
2. **Narrow subscriptions.** Use the existing playback store and selectors. Observe pause or play state in shell controls, elapsed time in the slider, and the current ayah or word only where that changes the displayed highlight. Confirm that elapsed time changing within one word does not rerender an unrelated translation pane or the workspace shell.
3. **Reduce activation work.** Profile style recalculation, font readiness, and measurement invalidation on warm returns. If the same edition, page data, width, font, and scale produce repeated layout work, try reusing only that derived layout. Bound reuse by memory and invalidate it when any layout input changes. Keep a full keep-mounted workspace strategy as a later experiment if traces show remounting still dominates. Hidden workspaces can retain editors, observers, and memory, so measure both activation time and memory growth before adopting it.
4. **Compare results after each change.** Use the same build mode, fixtures, sample size, and throttling. Revert an optimization that adds complexity without a stable win. Verify exact source text, reading positions, pane isolation, word highlights, rapid cancellation, tab focus, and uninterrupted audio. The existing ayah-jump and reader pagination tests remain correctness checks.

For the first report, record at least 30 measured switches per primary condition after warm-up over several process runs and keep the raw measurements in CI artifacts. Repeat on the same runner class, record results against the same fixture revision, and publish percentiles together with failure counts. A provisional target is p95 below 500 ms on reference desktop and below 1.5 s on the agreed 4× profile. Validate feasibility against the reference devices and repeated runs. Begin with reporting and add blocking budgets after measuring variance. Keep functional failures independently blocking. Profile samples and browser polls are diagnostic overhead and should be excluded from the gate runs.

### Playback progress experiment

Run `npm run test:performance -- --repeat-each=3` to measure 30 warm switches per condition. This comparison used production builds on the same Windows machine with Chromium 159, fixed Quran fixtures, and mocked API and audio responses. The baseline at `99e2528` and the initial patch each passed all 120 switches. After correcting immediate seeks in preview playback, the final patch passed 30 more switches in the throttled playing case. Each switch verified the saved passage, cached book pages, and playback continuity.

| Browser workload                    | Before median | Patch median | Before p95 | Patch p95 |
| ----------------------------------- | ------------: | -----------: | ---------: | --------: |
| Normal CPU, audio idle              |        154 ms |       229 ms |     274 ms |    375 ms |
| Normal CPU, recitation playing      |        175 ms |       188 ms |     414 ms |    408 ms |
| 4× CPU slowdown, audio idle         |        1.85 s |       2.09 s |     3.02 s |    2.53 s |
| 4× CPU slowdown, recitation playing |        6.36 s |       2.63 s |     6.70 s |    6.50 s |

In a six-switch diagnostic, suppressing browser progress events while the same audio kept playing brought the median to 1.88 s at 4× CPU slowdown. Isolating the tab popover seek control alone left the median at 6.13 s in a ten-switch trial. The change keeps progress in the playback store and coalesces display updates when the browser supports idle callbacks. Seeks and recording changes still update immediately. The tab popover subscribes to position only while its content is mounted.

The final 4× playing median improved by 59%, while p95 remained above six seconds. Median click-to-feedback rose from 395 ms to 422 ms. The idle median also rose between runs, so use these figures as a local comparison and check the result on the reference desktop and a physical Android device before setting a gate.

### Remaining reader performance checks

The follow-up alternated which of the two workspaces started recitation while keeping the two saved passages and 4× CPU setting fixed. All 60 measured switches passed, with 15 in each direction for each playback origin.

| Recitation started in | A → B median | B → A median |
| --------------------- | -----------: | -----------: |
| Workspace A           |       6.47 s |       2.08 s |
| Workspace B           |       2.17 s |       6.35 s |

The slower direction followed the workspace playing recitation. Tab activation and passage readiness occurred in the same observed frame in all 60 switches.

### Concurrent playback subscriptions

The production browser traces captured four switches in each direction across both starting workspaces. Each slow switch spent about 2.24–2.45 s dispatching audio progress events, compared with 7–10 ms on return switches. CPU samples within those events showed synchronous React rendering, mostly Chakra and Emotion style work. The traced switches issued no reading-position saves. Delaying only playback display callbacks in a separate browser experiment preserved audio progress and storage writes, and the slow direction remained around seven seconds.

The regression test holds the destination render open while the playing session receives a position update. The previous selector shared its cached value between the visible workspace and the destination being prepared. An update that changed only the position could then schedule a render for a component subscribed only to playback status. Sada now uses React’s external-store selector helper, which keeps those reads independent and preserves shallow comparison of selected values. [React selector API](https://legacy.reactjs.org/docs/hooks-reference.html#usesyncexternalstore)

The same 60-switch benchmark after the selector change reproduced the improvement in both directions.

| Recitation started in | A → B before | A → B after | B → A before | B → A after |
| --------------------- | -----------: | ----------: | -----------: | ----------: |
| Workspace A           |       6.47 s |      2.30 s |       2.08 s |      2.30 s |
| Workspace B           |       2.17 s |      2.31 s |       6.35 s |      2.30 s |

The combined time to readable text improved from 6.77 s to 3.15 s at p95. The median time to visible tab feedback moved from 465 ms to 496 ms. All switches restored the expected ayah, reused the cached book pages, and kept recitation playing. In a follow-up trace, audio progress dispatch took 9–11 ms on the two switches away from the playing workspace. The 4× CPU profile still exceeds the provisional 1.5 s p95 target. Verify the result on a physical Android device before setting a release budget.

### Device and reader checks

A physical Nothing A063 running Android 15 and Chrome 159.0.8154.58 passed 30 warm workspace switches on the production frontend from commit `869bce3`. The browser ran at its normal CPU speed, with a 411 × 734 CSS-pixel viewport and the same Quran and audio fixtures served locally over ADB. A touch started each run, and the page triggered the tab clicks. Every switch restored the expected ayah, preserved the audio state, and reused the two cached book pages.

| Phone browser workload  | Median to readable text | Slowest switch |
| ----------------------- | ----------------------: | -------------: |
| Audio idle              |                  256 ms |         357 ms |
| Recitation started in A |                  280 ms |         386 ms |
| Recitation started in B |                  270 ms |         327 ms |

The installed Muminbook 2.1 debug build also passed 30 warm switches on the same phone. The test loaded the installed frontend assets in the app’s WebView 158 and intercepted fixture requests in the test process. It used an isolated origin for test state and triggered tab clicks from the page.

| Installed app workload  | Median to readable text | Slowest switch |
| ----------------------- | ----------------------: | -------------: |
| Audio idle              |                  603 ms |         738 ms |
| Recitation started in A |                  713 ms |         852 ms |
| Recitation started in B |                  579 ms |         733 ms |

Both browser runs restored the saved ayah and reused the cached book pages. Recitation continued on every playing switch. These are single-device warm results. Live network conditions and paging while scrolling still need separate measurements.

- Compare the existing 40-item initial and backward requests and 80-item forward requests on a physical mid-range phone, with cold and warm caches, a split workspace, and normal and throttled network conditions. Measure loaded-end stall count and duration, response-to-render time, transferred bytes, and dropped frames near page arrival. If transfer or repeated fetching still dominates, evaluate revision-keyed chunks without mixing published editions. [Reading page options](../../packages/platform/web/src/reading/api/readingPagesOptions.ts)
- During playback, check scrolling within already loaded text in Quran-plus-translation and Quran-plus-note panes. Run with the tab playback popover closed and open. Where a trace shows measurable cost, examine playback persistence and indicator painting. Verify that crossing ayah boundaries starts no book-page requests and that an explicit jump to an unloaded ayah does. [Reader tests](../../e2e/reading/virtual-reading.spec.ts) · [Ayah jump tests](../../e2e/visual/suhuf-ayah-jump.spec.ts)

**Exit criteria** — Reproducible before/after report, a measured improvement with recitation active under CPU pressure, and the desktop and mobile correctness cases passing. If the agreed target remains out of reach, document the remaining cost with a new trace before expanding scope.

## 5. Phase 2 — Establish backend capacity separately

Run a scriptable load tool such as k6 against a local production-like setup or an approved staging environment with a dedicated seeded database. Put authentication and CSRF setup in the test harness, use ordinary ownership-scoped accounts, and keep test data and credentials separate from live users. Dry-run all scenarios at one virtual user before raising traffic. The backend has a shared request rate limiter. Report HTTP 429s explicitly so client throttling is distinguishable from host or database saturation. [Express app and rate limiter](../../packages/backend/src/app.ts)

| Workload                             | Representative calls                                                                | Correctness and performance checks                                                                                                              |
| ------------------------------------ | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Quran book reads                     | `GET /books/:source` with initial division, anchored ayah and next/previous cursors | Successful responses, complete ordered pages, valid anchors, payload bytes, p50 and p95 by read type                                            |
| Workspace opens                      | `GET /suhuf/:id` plus representative book reads                                     | Ownership, request count, end-to-end group duration, and cold versus warm breakdown                                                             |
| Workspace saves                      | `PATCH /suhuf/:id/config` using realistic patches                                   | Read back the expected result with ownership intact. Run independent-workspace load and same-workspace bursts as distinct scenarios.            |
| Explorer listing and writes          | `GET /resources` and fixture-only rename or move                                    | Correct folder scope, realistic folder sizes, p95, and expected write result                                                                    |
| Sada session and recitation metadata | `GET /windows/sada`, `PATCH /windows/sada`, and chapter metadata                    | Saved state, metadata success, and dependency time where available. Mock external audio for load tests and validate public playback separately. |

Calibrate a low, expected, and peak request rate from available traffic or an agreed launch assumption. Begin with one virtual user, then add a steady ramp, short spike, and recovery period. Run a soak only after the steady test is stable. Report successful throughput, latency histograms, failures by outcome, event-loop delay, memory, and database service time if measured. Record fixture sizes, connection settings, hosting profile, and the observed saturation point. Avoid conclusions about production capacity from a laptop run.

The first local Suhuf run passed 336 timed requests across one, two, and four concurrent readers, with zero errors or HTTP 429s. It also passed separate cross-account read and write checks. Express and MongoDB ran locally in test mode. The Quran fixture has a full set of passage IDs and short synthetic text, so it provides a functional concurrency baseline with smaller payloads than the published edition. [How to rerun the backend benchmark](../TESTING.md#local-suhuf-backend-benchmark)

| Operation             | 1 reader p95 | 2 readers p95 | 4 readers p95 |
| --------------------- | -----------: | ------------: | ------------: |
| Workspace open        |      11.6 ms |       16.1 ms |       20.2 ms |
| Initial Quran page    |       9.0 ms |       16.2 ms |       18.9 ms |
| Forward Quran page    |      10.4 ms |       16.6 ms |       18.9 ms |
| Anchored ayah jump    |      10.1 ms |       14.0 ms |       20.2 ms |
| Reading position save |      15.5 ms |       14.6 ms |       21.1 ms |
| Workspace readback    |      12.3 ms |       13.7 ms |       21.4 ms |

Separate cold-start diagnostics from steady tests. A cold-start check measures a first real user request after an idle interval and records time until the app is usable, including any existing retries. A warm run begins after readiness and measures normal API response. The existing Render endpoint at `/` reports the service is responding. It does not establish that a representative authenticated database workflow succeeds. Use a test request through an actual app route for that check. [Health endpoint](../../packages/backend/src/app.routes.ts) · [Render health checks](https://render.com/docs/health-checks)

**Exit criteria** — A reproducible warm baseline for book reads and workspace saves, a documented concurrency profile, functional assertions on successful responses, and enough metrics to tell contention from throttling. Synthetic tests on GitHub Actions should use a self-contained target by default. Increased external staging traffic requires agreement on the environment, test rate, and run window.

## 6. Phase 3 — Deliver the first SuperBoard slice

### Ownership and data flow

| Responsibility                                                                    | Proposed location                                                     |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| SuperBoard navigation, accessible charts, filters, metric cards, and error states | `packages/admin/src`                                                  |
| Read-only reports and aggregates behind existing admin authorization              | `packages/admin/server`                                               |
| Workflow names and readiness signals                                              | The app that owns each workflow, including Suhuf, Sada, and Explorer  |
| Shared metric types and identifiers                                               | `packages/platform/core` when needed by browser and server            |
| Browser timing and bounded batching                                               | `packages/platform/web`                                               |
| HTTP timing and aggregate helpers                                                 | `packages/platform/server`                                            |
| Express registration, authentication, CSRF, and release metadata                  | `packages/backend` and the existing frontend host integrations        |
| Synthetic reports and CI history                                                  | GitHub Actions artifacts with configured retention, linked from Admin |

```mermaid
flowchart LR
  Actions[GitHub Actions] --> Reports[Versioned synthetic reports]
  Apps[App workflow timing] --> Express[Existing Render Express service]
  Express --> Metrics[Bounded aggregate writer]
  Metrics --> Atlas[Existing MongoDB Atlas]
  Atlas --> API[Admin summary API]
  API --> Board[Admin SuperBoard on Cloudflare Pages]
  Board --> Reports
```

Start with the first Suhuf synthetic report and its commit and CI link. Present that result as **Lab**, even if the test used a staging service. Add **Live** only after the aggregation design has a verified budget and the data policy is reviewed. Keep latest available data, timestamp, sample coverage, and release visible. Put the admin read endpoints inside the existing private, no-store admin mount. [SuperBoard placeholder](../../packages/admin/src/SuperBoard.tsx) · [Admin router registration](../../packages/backend/src/app.routes.ts) · [Workspace ownership](../ARCHITECTURE.md#repository-map)

For the first lab view, publish a reviewed, sanitized summary with the Admin server release. The CI job retains the full JSON and diagnostic traces as artifacts. SuperBoard can link to the relevant job using its existing access controls. It can display an imported lab result even when the artifact has expired. Later, automate summary publication if the manual step becomes a bottleneck. Keep artifact access credentials server-side if an integration is needed.

Start with a summary endpoint such as `GET /admin/superboard/summary` and add a series endpoint once there is real history to chart. Return the data source, environment, release, metric unit, reporting window, sample count, and freshness with the value. Validate the requested operation and time range on the server. Treat source and release as part of a comparison key so a synthetic run or an older release cannot silently replace current live measurements.

### SuperBoard navigation

Give **Performance** its own tab inside **Admin → SuperBoard**. Open that tab from the SuperBoard entry point while it is the only available view. Give it a route such as `/admin/superboard/performance` so an admin can bookmark the view and use browser navigation. Add future tabs as their dashboards become available.

| SuperBoard tab     | Purpose                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Performance**    | App responsiveness, API health, synthetic performance checks, and regressions by release                                                               |
| **Users** (future) | Aggregate account totals, signups, and counts by account state. The existing **Admin → Users** page continues to handle individual account operations. |
| **Usage** (future) | Aggregate visits to app areas and completion of product workflows, subject to a separate review of event definitions and what data may be collected    |

Share tab navigation and reusable display components. Each dashboard should own its data definitions, queries, permissions, and retention. The Performance telemetry contract covers operational measurements. Usage tracking requires its own purpose and policy review before any events are collected.

### Performance tab

1. **Overview** — One row per instrumented app with operation, p95, failure or cancellation rate, sample count, and last update. Show environment and source beside each result. Use states for healthy, degraded, unavailable, stale, and insufficient data. Display “insufficient data” before any metric has enough samples for a meaningful percentile.
2. **Workflow detail** — Trend by time range and deployment, comparison with the preceding release, and links to the corresponding CI report or existing host dashboard. Use small, predefined filters and a maximum query window. Give keyboard and screen-reader users the same labels and values available in charts.
3. **Infrastructure context** — Start with request volume, latency, errors, and event-loop or memory pressure where measured. Show warm request timing and observed cold starts separately. Include database timing only where instrumentation actually measures it. Label manual or historical observations with a source and timestamp. [Google SRE monitoring guidance](https://sre.google/sre-book/monitoring-distributed-systems/)

Implement loading, partial data, unavailable API, stale or expired report, unauthorized, and zero-traffic states. Refresh on demand or when navigating. Any automatic refresh should be bounded to the active visible page. Apply the repository’s image-free design, semantic colors, shared loading and error states, and UI Studio registration where a reusable component belongs there.

### Live metric contract and storage

Start with a versioned, allowlisted event shape. A browser measurement supplies an operation enum, duration in milliseconds, terminal outcome, and coarse runtime or device class. The server derives environment from deployment and validates release against bounded build metadata. Use low-cardinality dimensions. Backend request timing uses a canonical operation or route template instead of raw URLs. Measure response completion and canceled requests with separate outcomes.

Accept only the fields needed for the approved graph. Exclude user identifiers, workspace or file IDs, Quran reading location, note or file content, query strings, credentials, and raw error messages. Keep existing auth and CSRF constraints for an authenticated browser pilot. Apply a small payload cap before expensive parsing, a bounded batch size, and endpoint rate limits. Drop invalid or excess samples and keep application operations independent of telemetry completion. Telemetry submission must bypass the frontend’s automatic Render wake-up flow and must not retry indefinitely or write a persistent queue on the device.

Use a dedicated aggregate collection only once Atlas capacity is verified. Store coarse time buckets keyed by environment, app, operation, release, and the approved dimensions. Store counts, failures, cancellations, and fixed histogram buckets. Merge bucket counts across a time range to estimate a percentile. Averaging precomputed p95 values produces a misleading result. Index for the bounded dashboard query and use expiry with an initial short retention, such as seven days. Begin with in-memory aggregation, batched writes, and a bounded number of bucket keys. Record dropped samples as a coarse signal where feasible. Compare application latency, CPU, and Atlas growth with the pilot enabled and disabled. Longer retention and smaller buckets require a measured benefit.

Use one in-flight flush at a time. A database error must leave the application path healthy. If telemetry retries are introduced, give each flush a bounded idempotency strategy before retrying additive writes. For the first best-effort pilot, dropping an ambiguous or failed flush is preferable to double-counting it. Process restarts can lose the current in-memory bucket. The board must expose coverage gaps instead of interpolating them into normal traffic.

**Exit criteria** — Admins can see the first Suhuf baseline and release, understand gaps and stale data, and distinguish synthetic from live observations. Non-admins cannot read the reports API. The dashboard works with the telemetry sink disabled, and collection overhead fits the measured budget.

## 7. Verification, rollout, and recovery

| Level              | Required evidence                                                                                                                                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit               | Timing state machine handles success, error, cancellation, double completion, and missing milestones. Validate histogram boundaries, merge behavior, retention settings, and low-sample output.                                                                     |
| Server integration | Auth and roles, CSRF, malformed and oversized batches, route normalization, rate limiting, duplicate handling if retries exist, and bounded summary queries. Simulate Atlas failure and confirm app requests still work.                                            |
| Browser            | Warm and cold switch correctness, resume position and playback isolation, keyboard and touch, desktop and mobile, and visibility changes. Cover SuperBoard zero, stale, partial, and failed data in applicable themes.                                              |
| Load and resource  | Baseline and candidate use the same workload and fixtures. Run collector disabled and enabled, then test slowdown and recovery, capped buffers, restarts, and a stale report after release.                                                                         |
| Release            | Include build identifier, environment, sample counts, and CI artifact link. Check that switching a flag off stops telemetry submission or writes without rolling back a user feature. Review notices and policy before enabling any new handling of live user data. |

Deploy in this order. First land local and CI measurement with no live collection. Next land the verified Suhuf improvement. Then release the read-only lab view to Admin. Pilot live summaries after reviewing what data leaves accounts, confirming available storage and write budgets, and testing failure behavior. Expand to Sada playback startup and failures, then Explorer list and save workflows. Add alerts only when there is enough traffic and history to set a meaningful threshold with a minimum sample count.

Revisit separate collection if the pilot shows recurring measurement loss that affects decisions, measurable application or Atlas contention, a need for cross-service traces or independent uptime, or a retention requirement beyond the approved budget. Compare managed storage and a separate collector using cost, retention, operational ownership, and failure isolation. Keep the dashboard’s query contract usable when the underlying metrics store changes.

## 8. Decisions to confirm before each phase

- **Start now** — The first implementation slice is the production-build Suhuf benchmark and render investigation. It can run locally and in CI with fixtures.
- **Before a release gate** — Agree on the reference machine or device, workload mix, and candidate budgets after the repeatable baseline.
- **Before external load** — Confirm the staging target, test data, permitted traffic ceiling, and run window. Use local seeded environments until these are known.
- **Before live telemetry** — Confirm data policy, initial sample rate, Atlas headroom and retention, admin access, and who will review regressions. Keep the live path disabled until that review.
