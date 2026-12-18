# Clipzen Project Status

Last updated 2026-12-19

This is the source of truth for implementation progress. Update it whenever code changes. Status describes the working local implementation and its verification scope.

## Current milestone

The local creation-to-export workflow and an optional MongoDB transaction adapter are implemented. Account access and production deployment remain incomplete. Instagram publishing has a configured-account adapter and local scheduling, with live publishing unverified.

## Feature ledger

| ID | Feature | Status | Evidence and remaining work |
| --- | --- | --- | --- |
| F01 | Application scaffold and dashboard shell | Complete | Responsive Next.js Cinema shell, navigation and animated hero. |
| F02 | Project drafts and library | Complete locally | Create, edit, rename, delete, paginate and persist drafts with file or MongoDB storage. |
| F03 | Video creation form | Complete locally | Topic validation, optional notes/link, voice selection, on-demand samples, autosave and planning handoff. |
| F04 | Planning jobs and storyboard | Complete locally | Job status, stored versions, scene diagrams, narration text and full-script view. Live Gemini output unverified. |
| F05 | Revisions and approval | Complete locally | Revision requests, latest three versions, restore, approval and render handoff. Live revision output unverified. |
| F06 | Narration and captions | Complete locally | ElevenLabs timestamp integration, scene audio playback and synchronized caption preview. Live narration unverified. |
| F07 | Rendering | Complete locally | Remotion render worker, progress, cancellation and retry. Offline three-frame render passed. Full-length live render unverified. |
| F08 | Playback and export | Complete locally | Video playback with byte ranges, MP4 download and SRT/VTT exports. |
| F09 | Caption editing | Complete locally | Revisioned text/timing edits and explicit rendering of saved captions. |
| F10 | Account and member access | Not implemented | Local workspace preferences exist. Member sign-in and per-member project ownership remain outstanding. |
| F11 | Instagram connection | Partial | Settings show and enable/disable a locally configured account. Interactive per-member connection flow remains outstanding. |
| F12 | Publishing and scheduling | Partial | Confirmation, scheduled/immediate job records, local scheduler, activity and cancellation, plus configured Instagram adapter. Live publication unverified. |
| F13 | Release readiness | Partial | Local automated tests and production build pass. Shared deployment, durable infrastructure and live end-to-end verification remain outstanding. |

## Implementation evidence

- `src/projects/` and `app/api/projects/` implement local project storage, revisions and API routes.
- `src/planning/` and `src/workflow/` implement planning, revision, narration, render and publication jobs. `src/media/` creates timing data and caption exports.
- `src/ui/` and `app/projects/` provide the Cinema creation, review, render, playback, caption and publishing screens. `app/settings/` provides workspace preferences and publishing activity.
- `scripts/render-project.ts` renders a pinned version and caption revision with Remotion. The original command-line prototype remains available.
- `src/projects/mongo-store.ts` adds an opt-in MongoDB transaction adapter. An isolated local replica-set smoke test passed create/read/update/list/delete. Atlas itself remains unverified.
- `npm test` passed 8 tests covering drafts, planning, versions, caption revisions, job cancellation and local publication scheduling.
- `npm run typecheck` and `CLIPZEN_DISABLE_SCHEDULER=1 npm run build` passed.
- `npm run test:mongodb` passed against an isolated local MongoDB replica set.
- `npm run test:api` passed an isolated production API and page smoke test with fixture media.
- `CLIPZEN_DISABLE_SCHEDULER=1 npm run test:render` passed an offline three-frame 1080 × 1920 MP4 render through the workflow runner.

## Operating boundaries

- Data defaults to `.data/projects.json` and `.data/media/`. Set `CLIPZEN_DATA_DIR` to change the location. Set `CLIPZEN_STORE=mongodb` and `MONGODB_URI` to use MongoDB, with optional `MONGODB_DATABASE`. The adapter uses a replica-set transaction and a shared workspace revision document. Media files and the job runner remain local.
- Live Gemini, ElevenLabs and Instagram calls have not been verified. Provider configuration and availability can affect generation.
- Instagram uses a manually configured account and requires a publicly reachable video URL. The scheduler runs while the local server is running. Scheduled jobs are stored and can be picked up after restart.
- Set `CLIPZEN_DISABLE_SCHEDULER=1` to disable the background scheduler during verification. Explicitly submitted immediate publications still run.
- Shared deployment requires member ownership, shared media storage and durable job infrastructure. The current MongoDB adapter loads workspace records into memory and is intended for a small internal workspace. The current local workspace is not ready for shared deployment.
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
