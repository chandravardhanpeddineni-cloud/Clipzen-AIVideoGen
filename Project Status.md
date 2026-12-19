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
| F04 | Planning jobs and storyboard | Complete locally | Job status, stored versions, scene diagrams, narration text and full-script view. Live Gemini output unverified. |
| F05 | Revisions and approval | Complete locally | Revision requests, latest three versions, restore, approval and render handoff. Live revision output unverified. |
| F06 | Narration and captions | Complete locally | ElevenLabs timestamp integration, scene audio playback and synchronized caption preview. Live narration unverified. |
| F07 | Rendering | Complete locally | Remotion render worker, progress, cancellation, retry, and attempt-isolated render inputs and bundles. Offline three-frame render passed. Full-length live render unverified. |
| F08 | Playback and export | Complete locally | Video playback with byte ranges, MP4 download and SRT/VTT exports. |
| F09 | Caption editing | Complete locally | Revisioned text/timing edits and explicit rendering of saved captions. |
| F10 | Account and member access | Complete locally | Better Auth sign-in, approved-email registration, persistent sessions, member-owned projects/preferences, and owner-scoped project APIs/pages. Production multi-instance deployment and an invitation UI remain outstanding. |
| F11 | Instagram connection | Partial | Settings show and enable/disable a locally configured account. Interactive per-member connection flow remains outstanding. |
| F12 | Publishing and scheduling | Partial | Confirmation, scheduled/immediate job records, local scheduler, activity and cancellation, plus configured Instagram adapter. Publish page and API are restricted to the workspace owner. Live publication unverified. |
| F13 | Release readiness | Partial | Local automated tests and production build pass. Shared deployment, durable infrastructure and live end-to-end verification remain outstanding. |
| F14 | Visual scene editor | Complete locally | Edit scene subjects, labels, positions, sizes and animation cues. Save as a new reviewable storyboard version with revision checks. |
| F15 | Offline end-to-end generation check | Complete locally | Exercises planning, visual-version editing, narration handoff, Remotion rendering, MP4 streams and caption export with deterministic provider fixtures. Live provider verification remains outstanding. |

## Implementation evidence

- `src/projects/` and `app/api/projects/` implement local project storage, revisions and API routes.
- `src/planning/` and `src/workflow/` implement planning, revision, narration, render and publication jobs. `src/media/` creates timing data and caption exports.
- `src/ui/VisualSceneEditor.tsx` and the visual action in `app/api/projects/[id]/[action]/route.ts` edit a diagram and create a new version through the project store.
- `npm run test:e2e` runs the offline planning-to-MP4 workflow check in `scripts/e2e-workflow.ts`.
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

- Data defaults to `.data/projects.json` and `.data/media/`. Set `CLIPZEN_DATA_DIR` to change the location. Set `CLIPZEN_STORE=mongodb` and `MONGODB_URI` to use MongoDB, with optional `MONGODB_DATABASE`. The adapter uses a replica-set transaction and a shared workspace revision document. Media files and the job runner remain local.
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
