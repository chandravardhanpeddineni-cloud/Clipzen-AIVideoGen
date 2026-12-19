# Clipzen Project Status

Last updated 2026-12-19

This is the source of truth for implementation progress. Update it whenever code changes. Status describes the working local implementation and its verification scope.

## Current milestone

The local creation-to-export workflow includes concept-focused, narration-timed animation, a six-scene quality preview across the water cycle, blood circulation and solar power, and a deterministic offline end-to-end workflow check. Member sign-in and project ownership are implemented for the local workspace. Production deployment, interactive member invitations, per-member Instagram OAuth and live publishing remain incomplete.

## Feature ledger

| ID | Feature | Status | Evidence and remaining work |
| --- | --- | --- | --- |
| F01 | Application scaffold and dashboard shell | Complete | Responsive Next.js Cinema shell, navigation and animated hero. |
| F02 | Project drafts and library | Complete locally | Create, edit, rename, delete, paginate and persist drafts with file or MongoDB storage. |
| F03 | Video creation form | Complete locally | Topic validation, optional notes/link, voice selection, on-demand samples, autosave and planning handoff. |
| F04 | Planning jobs and storyboard | Complete locally | Job status, stored versions, scene diagrams, narration text and full-script view. The affected topic replayed successfully against live Gemini; broader provider reliability remains unverified. |
| F05 | Revisions and approval | Complete locally | Revision requests, latest three versions, restore, approval and render handoff. Live revision output unverified. |
| F06 | Narration and captions | Complete locally | Dashboard and CLI narration plus voice previews use the API-compatible premade Liam voice by default, with actionable provider errors. |
| F07 | Rendering | Complete locally | Remotion render worker, progress, cancellation, retry, attempt-isolated render inputs and bundles, and optional upload of finished MP4 files to R2. |
| F08 | Playback and export | Complete locally | Video playback with standard byte ranges, including suffix ranges, from local storage or R2; MP4 download and SRT/VTT exports. |
| F09 | Caption editing | Complete locally | Revisioned text/timing edits and explicit rendering of saved captions. |
| F10 | Account and member access | Complete locally | Better Auth sign-in, approved-email registration, persistent sessions, member-owned projects/preferences, and owner-scoped project APIs/pages. Production multi-instance deployment and an invitation UI remain outstanding. |
| F11 | Instagram connection | Partial | Settings show and enable/disable a locally configured account. Interactive per-member connection flow remains outstanding. |
| F12 | Publishing and scheduling | Partial | Confirmation, scheduled/immediate job records, local scheduler, activity and cancellation, plus configured Instagram adapter. Publish page and API are restricted to the workspace owner. Live publication unverified. |
| F13 | Release readiness | Partial | Local automated tests and production build pass. Shared deployment, durable infrastructure and live end-to-end verification remain outstanding. |
| F14 | Visual scene editor | Complete locally | Edit scene subjects, labels, positions, sizes and animation cues. Save as a new reviewable storyboard version with revision checks. |
| F15 | Offline end-to-end generation check | Complete locally | Exercises planning, visual-version editing, narration handoff, Remotion rendering, MP4 streams and caption export with deterministic provider fixtures. Live provider verification remains outstanding. |
| F16 | Cloudflare R2 video storage | Complete locally | Rendered dashboard videos upload to R2 when configured, playback uses authenticated byte-range streaming, and Instagram gets a signed URL. Local storage remains the fallback. |

## Implementation evidence

- `src/projects/` and `app/api/projects/` implement local project storage, revisions and API routes.
- `src/planning/` and `src/workflow/` implement planning, revision, narration, render and publication jobs. `src/media/` creates timing data and caption exports.
- `src/ui/VisualSceneEditor.tsx` and the visual action in `app/api/projects/[id]/[action]/route.ts` edit a diagram and create a new version through the project store.
- `npm run test:e2e` runs the offline planning-to-MP4 workflow check in `scripts/e2e-workflow.ts`.
- `src/media/r2.ts` uploads rendered MP4s to Cloudflare R2, serves authenticated byte-range responses, generates signed URLs for Instagram and lazily uploads older local-only videos when they are published.
- `src/ui/` and `app/projects/` provide the Cinema creation, review, render, playback, caption and publishing screens. `app/settings/` provides workspace preferences and publishing activity.
- `scripts/render-project.ts` renders a pinned version and caption revision with Remotion. The original command-line prototype remains available.
- `src/projects/mongo-store.ts` adds an opt-in MongoDB transaction adapter. An isolated local replica-set smoke test passed create/read/update/list/delete. Atlas itself remains unverified.
- `npm test` passed 11 tests covering drafts, planning, visual illustration validation, versions, caption revisions, job cancellation and local publication scheduling.
- `npm run typecheck` and `CLIPZEN_DISABLE_SCHEDULER=1 npm run build` passed.
- `npm run test:mongodb` passed against an isolated local MongoDB replica set.
- `npm run test:api` passed an isolated production API and page smoke test with fixture media.
- `CLIPZEN_DISABLE_SCHEDULER=1 npm run test:render` passed an offline three-frame 1080 × 1920 MP4 render through the workflow runner.
- `npm run typecheck` and `CLIPZEN_DISABLE_SCHEDULER=1 npm run build` passed after adding account access and ownership. Automated tests were not run for this feature.

## Operating boundaries

- Data defaults to `.data/projects.json` and `.data/media/`. Set `CLIPZEN_DATA_DIR` to change the location. Set `CLIPZEN_STORE=mongodb` and `MONGODB_URI` to use MongoDB, with optional `MONGODB_DATABASE`. The adapter uses a replica-set transaction and a shared workspace revision document. Rendered MP4s can use R2; narration audio and active worker files remain local.
- Live Gemini, ElevenLabs and Instagram calls have not been verified. Provider configuration and availability can affect generation.
- Instagram uses a manually configured account and requires a publicly reachable video URL. The scheduler runs while the local server is running. Scheduled jobs are stored and can be picked up after restart.
- Set `CLIPZEN_DISABLE_SCHEDULER=1` to disable the background scheduler during verification. Explicitly submitted immediate publications still run.
- The file-backed auth store is intended for one local application process. Connectivity and transaction support succeeded for the configured MongoDB endpoint; full sign-in/project workflow and multi-instance behavior remain unverified. Media files and job workers still use local storage/processes, so shared deployment requires shared media and durable job infrastructure.
- A deletion records a 30-day purge date. Automatic cleanup of retained data remains pending.

## Design references

- [Product requirements](./PRD_V1_Clipzen.md)
- [Dashboard system design](./Dashboard_System_Design_Clipzen_V1.md)
- [API design](./API_Design_Clipzen_V1.md)
- [Database design](./Database_Design_Clipzen_V1.md)
- [Approved Stitch designs](https://stitch.google.com/projects/10534689744450380367?pli=1)
- [Pipeline design](./Pipeline_Technical_Design_V1.md)
- [Meta Instagram publishing reference](https://www.postman.com/meta/instagram/request/5kkpkh6/upload-a-reel-to-an-ig-container)

## Update convention

Record each feature's acceptance criteria, affected files, verification results and remaining limitations. Mark completion only for the scope verified.

## Visual explanations — 2026-12-19

**Acceptance criteria** — Scenes depict their subject, animate changes or relationships alongside narration, retain the Field Notes palette, and show diagrams in storyboard review. Existing videos remain accessible.

**Implemented** — Added validated illustration plans and a vector illustration library with timed reveal, connection, flow, highlight, movement and transformation cues. Gemini planning requests scene-specific art and retries malformed initial plans once. Saved plans have a subject-based fallback. The RAM versus ROM example has dedicated diagrams for active data, power loss, persistent firmware and startup. Storyboard cards preview the artwork.

**Files** — src/visuals/, src/remotion/ConceptIllustration.tsx, src/remotion/MemoryDiagram.tsx, src/remotion/Explainer.tsx, src/planning/gemini.ts, src/types.ts, src/ui/StoryboardArt.tsx, src/ui/WorkflowActions.tsx, app/globals.css, scripts/prepare-visual-demo.ts, scripts/render-memory-preview.ts, tests/visuals.test.ts, package.json.

**Verification** — npm run typecheck, npm test (11 tests), and CLIPZEN_DISABLE_SCHEDULER=1 npm run build passed. An offline solar animation preview passed. The separate output/clipzen-ram-rom-visual-preview.mp4 rendered successfully with saved narration and captions at 540 × 960, 30 fps, 77 seconds. Six frames were visually inspected and the file contains an AAC audio track. The original video remains unchanged.

**Limitations** — Live Gemini illustration generation remains unverified. Newly rendered videos pick up the visual changes. Existing MP4 files retain their original visuals until rendered again. Arbitrary subjects depend on the planner's illustration quality and available shapes.

## Visual Quality V2 — 2026-12-19

**Acceptance criteria** — Show concept changes through moving or changing subjects, time cues to spoken narration, and demonstrate the result across different educational topics.

**Implemented** — Connection and flow cues now follow curved paths with moving particles. Added a six-scene preview across water circulation, blood circulation and solar electricity. The art shows evaporation and rainfall, the heart and lungs, electron movement and current conversion through an inverter.

**Files** — src/remotion/ConceptIllustration.tsx, src/visuals/quality-demo.ts, scripts/prepare-quality-demo.ts, package.json, output/clipzen-visual-quality-v2-prepared.json, output/clipzen-visual-quality-v2.mp4.

**Verification** — npm run typecheck passed. CLIPZEN_DISABLE_SCHEDULER=1 npm run build passed. Rendered and visually reviewed six representative frames from the 38-second, 540 × 960 video. It contains an AAC audio track.

**Limitations** — The review video uses macOS offline narration. Live Gemini art plans remain unverified, and subject detail depends on the illustration plan.

## Visual scene editor — 2026-12-19

**Acceptance criteria** — Edit the diagram shown for any storyboard scene, preview changes, adjust subjects and narration-timed cues, save changes with version history, and reject stale or invalid edits.

**Implemented** — Storyboard review now opens a scene editor for subject symbols, labels, positions, sizes, cue actions, destinations, movement targets and spoken phrase anchors. The live diagram preview updates as edits are made. Save creates a new storyboard version and clears approval. The API validates the scene, illustration bounds, cue references and narration phrase before saving, and checks the project revision to reject stale edits.

**Files** — src/ui/VisualSceneEditor.tsx, src/ui/WorkflowActions.tsx, app/api/projects/[id]/[action]/route.ts, src/projects/store.ts, app/globals.css, Project Status.md.

**Verification** — npm run typecheck and CLIPZEN_DISABLE_SCHEDULER=1 npm run build passed. git diff --check passed.

**Limitations** — Saving a new version requires narration to be generated for that version before rendering. Changes to the diagram structure use the available symbol library and current animation cue types.

## Review fixes — 2026-12-19

**Acceptance criteria** — Stale planning and workflow workers cannot overwrite or share render files with a newer attempt; interrupted jobs return to the queue; memory scene matching tolerates title whitespace; illustrations remain inside the artboard; caption sidecars match the caption revision used by the displayed MP4.

**Changes** — Stale running jobs are requeued after ten minutes with an incremented attempt number. Polling best-effort aborts the prior attempt when its worker is reachable. Every render attempt now gets its own props file and Remotion bundle directory. Controller keys include the attempt, so old cleanup cannot remove a newer worker's cancellation handle. Workers still check the attempt before saving results or failures. Illustration placement clamps object size and vertical position to the artboard. Preview loads the video’s pinned caption revision and SRT/VTT links export that same revision.

**Files** — `src/projects/store.ts`, `src/workflow/dispatch.ts`, `src/workflow/runner.ts`, `scripts/render-project.ts`, `src/remotion/Explainer.tsx`, `src/remotion/ConceptIllustration.tsx`, `app/projects/[id]/preview/page.tsx`, `src/ui/VideoPreview.tsx`.

**Verification** — `npm run typecheck`, `git diff --check`, and `CLIPZEN_DISABLE_SCHEDULER=1 npm run build` passed. Automated tests were not run in this fix pass.

**Limitations** — Stale recovery waits ten minutes from the last job update. Workers in a separate process cannot be signaled by the current server, but their attempt-specific props, bundles and video IDs keep their work isolated. Distributed durable workers and shared deployment remain outside the verified local workflow.

## Offline end-to-end generation — 2026-12-19

**Acceptance criteria** — Run the real local project workflow from storyboard generation through visual edit, narration, video render and caption export, using isolated data and no provider network calls.

**Implemented** — Added `npm run test:e2e`. It supplies a deterministic Gemini response to the real planning client, saves a scene illustration as a new version, provides test narration audio at the narration boundary, executes the queued Remotion render, and checks exported VTT captions plus the MP4's video and audio streams and dimensions. Project and media artifacts use a temporary directory. The test removes its job-specific Remotion bundle directory after completion and asserts that it is absent.

**Files** — scripts/e2e-workflow.ts, src/workflow/runner.ts, package.json, Project Status.md.

**Verification** — `npm run test:e2e` passed, including the assertion that the job-specific bundle directory is removed. `npm test` passed all 11 tests. `npm run typecheck`, `git diff --check`, and `CLIPZEN_DISABLE_SCHEDULER=1 npm run build` passed.

**Limitations** — Gemini output and narration are deterministic fixtures. This verifies local orchestration, caption export and Remotion encoding, but does not test live Gemini or ElevenLabs service availability or voice quality.

## Member accounts and project ownership — 2026-12-19

**Acceptance criteria** — Users can sign in and sign out; only the first workspace owner or explicitly approved email addresses can create accounts; every dashboard page and project API requires an approved session; project and preference reads/writes are scoped to the signed-in member; existing local projects transfer to the initial owner; only the owner can manage the shared Instagram connection.

**Implemented** — Added Better Auth email/password sessions using a persistent SQLite database for local development and the existing MongoDB connection when `CLIPZEN_STORE=mongodb`. A one-time bootstrap claim grants the first account the administrator role. Subsequent accounts require an email in `CLIPZEN_APPROVED_EMAILS`. Project records carry `ownerId`; project pages, APIs, jobs, media, captions and publishing records run under the authenticated member context and return not-found for other members' projects. Member voice preferences are stored per account. The initial administrator claims existing unowned projects. Shared Instagram connection and publishing routes are administrator-only. Added sign-in/create-account UI, sign-out control, environment examples and Node 22 project configuration. The original CLI video prototype remains available.

**Files** — `src/auth/`, `app/api/auth/[...all]/route.ts`, `app/sign-in/page.tsx`, `src/ui/SignInForm.tsx`, `src/ui/MemberControls.tsx`, `src/ui/WorkspaceShell.tsx`, `src/projects/store.ts`, `src/projects/mongo-store.ts`, `src/workflow/publishing-store.ts`, authenticated `app/api/` routes, protected dashboard/project/settings pages, `package.json`, `package-lock.json`, `.nvmrc`, `.env.example`, `README.md`, `app/globals.css`, and `Project Status.md`.

**Verification** — `npm run typecheck` passed. `CLIPZEN_DISABLE_SCHEDULER=1 npm run build` passed. `git diff --check` passed. A read-only MongoDB ping and transaction check against the configured endpoint succeeded; the connection string was not displayed and no records were written by the check. Automated tests were not run for this feature.

**Limitations** — Account approval is configured through `CLIPZEN_APPROVED_EMAILS`; there is no in-product invite or member-management screen. The first account to claim an empty installation becomes administrator. Set a stable `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and approved-email list for deployment. The MongoDB connection and transaction support are verified, but sign-in/project workflows on that backend, shared media storage and durable workers have not been verified. Instagram remains one shared configured account rather than per-member OAuth.

## Publish page role gate — 2026-12-19

**Acceptance criteria** — Non-admin members do not see publish controls that their session cannot use. Admins retain the existing publish form.

**Implemented** — The publish page reads the authenticated member role. Non-admin members see a short explanation that publishing uses the workspace's shared Instagram connection and a link back to the video. Only admins receive the publish form.

**Files** — `app/projects/[id]/publish/page.tsx`, `Project Status.md`.

**Verification** — `npm run typecheck` and `git diff --check` passed. Automated tests were not run for this fix.

**Limitations** — Publishing remains owner-only while the Instagram connection is shared; per-member Instagram connections are still outstanding.

## Narration provider diagnosis — 2026-12-19

**Acceptance criteria** — Explain provider failures with an actionable message, distinguish voice-plan restrictions from exhausted credits, and provide a working voice for the current API plan.

**Implemented** — Checked the configured ElevenLabs narration endpoint and read its detailed response: the free plan cannot use library voices through the API. The previously selected library voices are categorized as Professional. The project now displays this plan restriction instead of incorrectly blaming credits, with distinct messages for invalid keys, denied voice access, rate limiting and other provider HTTP errors. A short narration request using premade Liam returned HTTP 200. The dashboard resolves narration and voice previews through `src/media/voice-config.ts`, which defaults to Liam's API-compatible voice ID (`TX3LPaxmHKxFdv7VOQHJ`) in source configuration, with an optional `ELEVENLABS_LIAM_VOICE_ID` override. The CLI now uses the same premade voice by default.

**Files** — `src/media/narration.ts`, `src/media/voice-config.ts`, `src/workflow/runner.ts`, `app/api/voices/preview/route.ts`, `src/ui/VoicePicker.tsx`, `src/ui/WorkspaceSettings.tsx`, `.env.example`, `README.md`, `Project Status.md`, local `.env.local`.

**Verification** — ElevenLabs lookup returned HTTP 200 for the selected library voices. A library-voice narration request returned HTTP 402 with the provider message “Free users cannot use library voices via the API.” A short request using the premade Liam voice returned HTTP 200 and audio. The account subscription endpoint returned HTTP 401 because this API key lacks `user_read`; this does not indicate an exhausted character balance. Automated tests were not run for this diagnosis.

**Limitations** — The previously selected library voices require a plan that permits Professional voices through the API. Liam is the current app and CLI voice.

## Dashboard Liam voice configuration — 2026-12-19

**Acceptance criteria** — The voice labeled Liam must resolve to Liam for dashboard narration and audio preview in every environment without relying on local legacy voice variables.

**Implemented** — Added a shared app voice resolver with Liam's ID as a source-controlled default and optional `ELEVENLABS_LIAM_VOICE_ID` override. Dashboard narration, voice previews and the command-line prototype all use this resolver/default. Removed the unused legacy voice variables from the environment template.

**Files** — `src/media/voice-config.ts`, `src/media/narration.ts`, `app/api/voices/preview/route.ts`, `.env.example`, `README.md`, `Project Status.md`.

**Verification** — `npm run typecheck` and `git diff --check` passed. Call-site review confirms app and CLI code no longer read legacy voice variables. The default Liam voice ID was previously verified by a successful ElevenLabs narration request.

**Limitations** — An override can select a voice restricted by the deployment's ElevenLabs plan; keep the default Liam ID for free-plan API use.

## Cloudflare R2 video storage — 2026-12-19

**Acceptance criteria** — Upload each completed dashboard MP4 to the configured R2 bucket; serve authenticated video playback with byte-range support from R2 while retaining local fallback; provide Instagram with a public or short-lived signed object URL; accept standard R2 credentials without requiring a public bucket URL.

**Implemented** — Added a Cloudflare R2 S3-compatible adapter. Complete `CLOUDFLARE_R2_*` credentials enable the adapter automatically; endpoint derives from the account ID and region defaults to `auto`. Successful render output uploads under `videos/<videoId>.mp4`. Playback checks R2 and streams requested byte ranges, falling back to the existing local MP4 when an object is absent. Instagram uses an optional public base URL or creates a one-hour signed URL. Older local videos are uploaded on demand before signing. Added environment template and setup notes.

**Files** — `src/media/r2.ts`, `src/workflow/runner.ts`, `src/workflow/instagram.ts`, `src/workflow/publishing-store.ts`, `app/api/videos/[id]/media/route.ts`, `.env.example`, `README.md`, `package.json`, `package-lock.json`, `Project Status.md`.

**Verification** — R2 token successfully wrote and deleted temporary objects. The app adapter uploaded a file stream, served a requested byte range, and returned a signed URL that fetched the object over HTTPS. Temporary object cleanup passed. `npm run typecheck`, `npm test` (11 passed), `npm run test:e2e`, `git diff --check`, and `CLIPZEN_DISABLE_SCHEDULER=1 npm run build` passed.

**Limitations** — R2 stores rendered MP4s. Narration audio and worker inputs remain local, so the full application still needs shared persistent storage and durable workers before multi-instance deployment. Full-length live provider generation and an Instagram publish against a real account remain unverified.

## Gemini planning recovery — 2026-12-19

**Acceptance criteria** — Retry temporary Gemini outages, quota throttles and malformed storyboard replies; show a specific actionable failure instead of hiding the provider reason behind a generic message.

**Implemented** — Planning now makes up to three attempts for retryable Gemini failures and invalid responses. Failed jobs preserve safe provider-specific messages for invalid keys, denied access, unavailable model, rate limiting, service errors and connection failures. Other planning errors use a concise storyboard-format message where appropriate.

**Files** — `src/planning/gemini.ts`, `src/projects/store.ts`, `Project Status.md`.

**Verification** — A short live request with the configured model returned HTTP 200. Replaying the latest failed draft’s exact topic, notes and source context through the application planner returned a six-scene storyboard. `npm run typecheck` and `git diff --check` passed. Automated tests were not run for this diagnosis.

**Limitations** — The original job stored only a generic failure, so its exact provider response cannot be recovered. The replay now succeeds, which is consistent with a transient failure, but does not prove the historical cause.

## Suffix byte ranges — 2026-12-19

**Acceptance criteria** — Accept valid suffix ranges such as `bytes=-500` for both local-file and R2-backed video playback. Continue returning 416 for invalid or unsatisfiable ranges.

**Implemented** — Added a shared byte-range parser that normalizes suffix ranges to the last requested bytes. Both local file streaming and R2 requests use the parsed start/end range; R2 receives an explicit normalized range.

**Files** — `src/media/response.ts`, `src/media/r2.ts`, `Project Status.md`.

**Verification** — `npm run typecheck` and `git diff --check` passed. Automated tests were not run for this fix.

**Limitations** — Multiple ranges in a single request remain unsupported and return 416.

## Partial R2 settings — 2026-12-19

**Acceptance criteria** — Incomplete R2 environment settings must not crash settings-page rendering; incomplete storage operations should still report the missing configuration.

**Implemented** — `isR2Configured()` now reports `false` for incomplete R2 credentials, allowing `connectionConfig()` to return an unavailable connection instead of throwing during `/settings`. Storage operations retain the explicit incomplete-settings error.

**Files** — `src/media/r2.ts`, `Project Status.md`.

**Verification** — `npm run typecheck` and `git diff --check` passed. Automated tests were not run for this fix.

**Limitations** — R2 upload/playback requires the full account ID, access key, secret and bucket settings.

## Preserve invalid Gemini JSON errors — 2026-12-19

**Acceptance criteria** — If Gemini returns malformed JSON after retries, the stored job keeps the specific JSON error instead of replacing it with a generic planner error.

**Implemented** — Planning job error classification now recognizes both repeated invalid storyboard responses and `Gemini returned invalid JSON for the storyboard.`

**Files** — `src/projects/store.ts`, `Project Status.md`.

**Verification** — `npm run typecheck` and `git diff --check` passed. Automated tests were not run for this fix.

**Limitations** — The original failed job’s generic stored error cannot be reconstructed; new jobs retain this specific message.

## Video generation crash check — 2026-12-19

**Acceptance criteria** — Verify the local project creation-to-video path and confirm the configured Liam voice can return narration audio and timestamps.

**Verification** — `npm test` passed all 11 tests. `npm run test:e2e` passed planning, visual editing, fixture narration, captions, Remotion rendering and MP4 export. A short live ElevenLabs request with the configured Liam voice returned HTTP 200 with audio and alignment. `npm run typecheck` and `git diff --check` passed.

**Limitations** — The end-to-end check uses offline fixtures for Gemini and narration; it does not run a full live topic-to-video generation or test the live Gemini account in this pass.
