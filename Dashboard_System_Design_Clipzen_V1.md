# Clipzen V1 Dashboard System Design

## Companion specifications

- [API design](./API_Design_Clipzen_V1.md) defines the proposed HTTP contracts.
- [Database design](./Database_Design_Clipzen_V1.md) defines the proposed collections and persistence flows.

These companion documents refine the initial contracts below. Use their shared types and collection names for implementation.

## 1. Purpose and scope

This document specifies the internal Clipzen dashboard and the services behind its video creation workflow. It is an implementation design for the product described in [PRD V1](./PRD_V1_Clipzen.md). The [existing system design](./System_Design_Clipzen_V1.md) and [pipeline design](./Pipeline_Technical_Design_V1.md) provide background. The local video prototype is a visual and pipeline reference. The dashboard described here is planned work.

The dashboard supports an approved team member creating a private project, reviewing and revising its script and storyboard, approving it, generating a video, and downloading or publishing it to their own Instagram professional account.

### Scope boundaries

- V1 is an internal, single-owner product. Projects are private to their creator.
- The primary output is a 60–90 second vertical MP4 at 1080 × 1920 and 30 fps.
- Script and storyboard review share a screen. There is no manual timeline editor, scene reordering, custom branding, shared project library, billing, or public signup in V1.
- Text caption corrections update the preview and downloadable sidecar. A new render is needed to change burned-in captions in an existing MP4.
- Desktop is the primary creation surface. Mobile supports responsive browsing, review, playback and status, with creation controls usable where space permits.
- The Field Notes video direction is retained, including warm cream, forest green, terracotta, serif headings, readable body text and restrained motion. Open with the topic and learning goal before the explanation, then use slightly brisker pacing and a concise recap.

### Design decisions and assumptions

The PRD is the product baseline. Its 9:16 dimensions are interpreted as 1080 × 1920, correcting the reversed dimensions in feature 6.6. The implementation uses a configurable Gemini model and verified available ElevenLabs voices, since model names, account access and licensing can change. The intended choices remain Indian English male and female voices. The Field Notes prototype informs the renderer and does not require the dashboard chrome to reproduce every video element.

The PRD specifies last-write-wins for simultaneous edits. This design uses revision checks to detect stale saves and offers the latest saved copy or an explicit overwrite, with a notification in the other tab. This prevents silent loss while keeping the single-owner workflow. This is a proposed refinement for product review.

## 2. Product targets

| Measure | V1 target | Measurement |
|---|---|---|
| Creation effort | At most 12 clicks from idea to export | Observe representative creation sessions |
| Time to video | Under 5 minutes as a goal | Measure approval-to-ready and full workflow separately |
| Duration | At least 85% of videos within 60–90 seconds | Inspect final media duration |
| Render reliability | At least 90% success including retries | Count terminal jobs and successful jobs |
| Caption accuracy | At least 95% | Review a representative sample against narration |
| Privacy | No cross-user project visibility | Verify owner-scoped product behavior |

These are product targets. Establish baseline latency and cost with representative videos before setting operational alerts.

## 3. User journey and screens

| Screen | Main content | Actions |
|---|---|---|
| Sign in | Approved-member entry | Sign in, return to dashboard |
| Dashboard | Private project cards, status, thumbnail, date, duration | Create, open, rename, delete, paginate |
| New video | Topic, optional notes or URL, voice choices and previews | Save draft, generate plan |
| Review | Script and 4–7 scene cards, visual description, cue, duration, narration preview | Revise in plain language, revert to a recent version, approve |
| Render status | Current phase, progress when available, clear failure state | Cancel, retry failed job, leave and return |
| Preview and export | Video player, timed captions, destination and publish status | Edit captions, download MP4 or SRT/VTT, render caption changes |
| Instagram | Connected professional account and publish form | Connect, disconnect, publish now, schedule, cancel a pending schedule |

The dashboard starts with a prominent **Create New Video** action. Show the PRD empty state when there are no projects. Use a generic thumbnail until a generated thumbnail is available. Load 20 cards per page. Opening a card routes to the latest useful screen for its state. A failed render retains the approved script so retry does not require regeneration.

### Interaction details

1. Validate a trimmed topic of at least three characters. Reject an empty or emoji-only topic. Limit long inputs with an inline explanation.
2. Save drafts after changes every 30 seconds and on page blur. Show saving, saved, offline and save-failed states. Keep unsaved changes locally during a transient connection loss and reconcile on reconnect.
3. Generate a structured plan. Show an in-progress state and allow the user to return to the dashboard.
4. Show narration and visual plan together. Voice previews do not block reading or approving the plan. A missing full preview can be regenerated.
5. Retain the last three reviewable versions. A revision creates a new version and refreshes its preview and captions. Limit revisions to ten per project per hour.
6. Approval locks the version and starts or reuses its narration generation. Rendering uses that exact version and its measured alignment.
7. On completion, play the video in place. Caption text edits update sidecar playback immediately after saving. Clearly label the separate action to bake edits into a new MP4.
8. Publishing requires explicit confirmation of destination, video and caption. Scheduling displays the selected local time and timezone.

## 4. Architecture

~~~mermaid
flowchart TD
  B[Browser dashboard] --> W[Next.js web application]
  W --> A[Better Auth]
  W --> D[(MongoDB Atlas)]
  W --> O[Workflow dispatch]
  O --> I[Inngest]
  I --> G[Gemini script planning]
  I --> E[ElevenLabs narration and alignment]
  I --> C[Cloudinary audio and visual assets]
  I --> R[Remotion render worker]
  R --> S[(Cloudflare R2 MP4 and sidecars)]
  I --> D
  W --> S
  I --> M[Instagram publishing]
  S --> M
~~~

### Component responsibilities

| Component | Responsibility |
|---|---|
| Next.js and TypeScript on Vercel | Pages, route handlers, form validation, project commands and status queries |
| Better Auth | Approved-member sessions and user identity |
| MongoDB Atlas | Project metadata, versions, caption revisions, jobs, publishing state and durable dispatch records |
| Inngest | Durable multi-step work, delayed scheduling, retries and recovery |
| Gemini | Structured script, scene plan and conversational revisions |
| ElevenLabs | Narration audio and character timing alignment |
| Cloudinary | Audio, source assets and thumbnails |
| Remotion worker | Deterministic scene composition and MP4 rendering |
| Vercel Sandbox | Initial render execution candidate, benchmarked before adoption |
| R2 | Completed MP4 files and exported caption sidecars |
| Instagram integration | Per-user connection, media publishing and publish status |

The web request returns a job reference quickly. Long-running generation and rendering continue outside the request. Start with Vercel Sandbox for rendering and benchmark representative 60, 75 and 90 second videos. A managed Remotion deployment or dedicated render worker is the fallback if time, cost or concurrency misses the target. The web application does not render video inside its request lifecycle.

### Deployment units

- Web application and route handlers deploy together.
- Workflow handlers deploy with the application or as a separately deployed worker as load warrants.
- The render bundle has its own version and is referenced by each render job.
- Data and media services persist independently of web deployments.
- Use separate development and production environments. Provider availability, licensing and cost are checked before enabling real publishing or paid generation.

## 5. Application structure

Suggested modules for implementation

~~~text
app/
  (auth)/sign-in/
  dashboard/
  projects/new/
  projects/[projectId]/review/
  projects/[projectId]/render/
  projects/[projectId]/preview/
  settings/
  api/projects/
  api/jobs/
  api/instagram/
src/
  domain/         project states, types and validation
  services/       project, version, caption and publish operations
  providers/      Gemini, ElevenLabs, storage and Instagram adapters
  workflows/      generation, rendering and publishing
  remotion/       reusable scene components and composition
  ui/             cards, forms, player and status components
~~~

Use server-rendered pages for initial project data and client components for editing, playback, polling and dialogs. Keep provider response formats behind adapters. Reuse the prototype composition components where compatible with the typed scene contract.

## 6. Data model

All timestamps are UTC instants. IDs are opaque strings in API responses. Every project-owned record carries its project ID, and project access is resolved against the current user. Store media object references alongside metadata so delivery URLs can be regenerated.

| Collection | Principal fields |
|---|---|
| users | id, name, email, approved, voicePreference, createdAt, updatedAt |
| projects | id, ownerId, title, topic, notes, sourceUrl, voiceKey, status, revision, currentVersionId, approvedVersionId, latestVideoJobId, thumbnailRef, createdAt, updatedAt, deletedAt |
| scriptVersions | id, projectId, versionNumber, parentVersionId, narration, scenes, estimatedSeconds, revisionInstruction, approvedAt, createdAt |
| voiceovers | id, projectId, scriptVersionId, voiceKey, providerVoiceId, model, audioRef, durationMs, alignment, status, createdAt |
| captionTracks | id, projectId, voiceoverId, revision, entries, edited, srtRef, vttRef, updatedAt |
| videoJobs | id, projectId, scriptVersionId, voiceoverId, captionTrackId, captionRevision, compositionVersion, status, phase, attempt, progress, outputRef, durationMs, errorCode, timestamps |
| instagramConnections | id, ownerId, providerAccountId, username, accountType, connectionState, expiry metadata, connectedAt |
| publishJobs | id, projectId, videoJobId, connectionId, caption, scheduledAt, timezone, status, providerContainerId, providerMediaId, attempt, errorCode, timestamps |
| dispatchRecords | id, aggregateId, eventType, payloadRef, state, attempts, nextAttemptAt, createdAt |
| commandReceipts | ownerId, operation, requestKey, requestHash, resultRef, expiresAt |

Keep scene data embedded in a version for atomic review and approval. The PRD lists a scenes collection, which can be introduced later if scene-level querying becomes necessary. An approved version is immutable. Caption revisions are separate from script versions and each render records the caption revision it used.

### Scene contract

~~~ts
type SceneKind = "diagram" | "sequence" | "comparison" | "timeline" | "text";
type Scene = {
  id: string;
  index: number;
  narration: string;
  visualDescription: string;
  kind: SceneKind;
  estimatedMs: number;
  elements: Array<{ id: string; label: string; iconKey?: string }>;
  cues: Array<{
    elementId: string;
    action: "reveal" | "connect" | "highlight" | "move";
    anchorText?: string;
  }>;
};
type CaptionEntry = {
  id: string;
  startMs: number;
  endMs: number;
  text: string;
};
~~~

The renderer accepts known scene kinds, icon keys and cue actions. Validate generated output before saving it. Each scene must contain narration and a visual plan. Scene indexes must be contiguous. Cue references must resolve to elements in that scene. The final timeline uses measured audio timing.

### Query and consistency needs

- Index projects by ownerId, deletedAt and updatedAt for dashboard pagination.
- Enforce unique projectId and versionNumber for script versions.
- Index videoJobs by projectId and createdAt, and by status and next execution time where applicable.
- Index publishJobs by connectionId and scheduledAt, and by status for due work.
- Enforce unique command receipt keys per owner and operation.
- Update project revision and active version together. Use atomic conditional updates for concurrent edits.
- Commit state changes and dispatch records together where supported. A dispatcher retries unacknowledged records so a process interruption does not strand a job.

## 7. State models

### Project state

~~~text
draft -> reviewing -> rendering -> completed
                  \-> failed -> rendering
                  \-> cancelled -> reviewing or rendering
completed -> reviewing (new script version)
~~~

The project state summarizes the active workflow. A completed video remains available when a new revision is started. A project may have multiple historical jobs, so the dashboard derives status from the current workflow and keeps the latest successful export separately.

### Job states

- Generation work progresses through queued, generating, validating and ready, or failed and cancelled.
- Rendering progresses through queued, rendering, uploading and ready, or failed and cancelled.
- Publishing progresses through scheduled or queued, preparing, publishing and published, or failed and cancelled. A reconnect-required state indicates that the destination needs user action.

A transition checks the previous state. Terminal jobs do not restart themselves. A manual retry creates a new attempt or job linked to the previous one. Cancellation is best effort for work already running. A worker checks cancellation before storing a result or publishing. Completed external posts cannot be undone by cancelling a local job.

## 8. API contracts

All project operations act on the authenticated user's own projects. Return the same not-found response for a missing project and a project owned by someone else. Responses use JSON except for media delivery. Use cursor pagination for lists.

| Method and path | Purpose |
|---|---|
| GET /api/projects?cursor=&limit=20 | List personal projects |
| POST /api/projects | Create a draft |
| GET /api/projects/:id | Read project and current workflow summary |
| PATCH /api/projects/:id | Save draft fields or rename with expected revision |
| DELETE /api/projects/:id | Soft-delete project and stop pending work |
| POST /api/projects/:id/generate | Queue initial script and storyboard |
| GET /api/projects/:id/versions | List reviewable versions |
| POST /api/projects/:id/revise | Queue a plain-language revision |
| POST /api/projects/:id/restore | Restore a prior version as a new draft version |
| POST /api/projects/:id/approve | Lock a specified version |
| POST /api/projects/:id/render | Queue render for an approved version |
| GET /api/jobs/:id | Read job phase, progress and user-facing failure |
| POST /api/jobs/:id/cancel | Request cancellation |
| POST /api/jobs/:id/retry | Retry an eligible failed job |
| GET /api/voices | List available voice choices and preview references |
| PATCH /api/preferences | Save default voice choice |
| GET /api/projects/:id/captions | Read current caption track |
| PUT /api/projects/:id/captions | Save a new caption revision |
| GET /api/videos/:id/download | Return a download reference for a ready video |
| GET /api/captions/:id/export?format=srt | Export a caption revision as SRT or VTT |
| GET /api/instagram/connection | Read current connection state |
| POST /api/instagram/connect | Start the provider connection flow |
| GET /api/instagram/callback | Complete the provider connection flow |
| DELETE /api/instagram/connection | Disconnect and cancel pending schedules |
| POST /api/publish-jobs | Publish now or schedule a ready video |
| GET /api/publish-jobs/:id | Read publish status |
| POST /api/publish-jobs/:id/cancel | Cancel a pending scheduled publish |

Voice preview references may point to pre-generated samples. The review narration preview is generated for the selected script version and voice. API job responses include a polling URL and the current state.

### Examples

~~~json
{
  "topic": "How the water cycle works",
  "notes": "Explain evaporation and condensation",
  "voiceKey": "indian-female"
}
~~~

~~~json
{
  "jobId": "job_123",
  "status": "queued",
  "pollUrl": "/api/jobs/job_123"
}
~~~

~~~json
{
  "code": "REVISION_CONFLICT",
  "message": "This project was updated in another tab.",
  "currentRevision": 8
}
~~~

Use HTTP 201 for draft creation, 202 for accepted background work, 400 for invalid input, 404 for unavailable resources, 409 for state or revision conflicts, 429 for usage limits and 503 for a temporary dependency failure. Give clients stable error codes and readable messages. Mutating generation, render and publish requests accept a request key. Repeating the same key and payload returns the existing result. Reusing it with different input returns a conflict.

## 9. Generation and review workflow

1. Persist the draft and enqueue planning. Treat pasted notes as supplied context. For a URL, attempt to obtain its readable content through a source-content service, as described in the PRD. If retrieval is unavailable or fails, ask the user to paste the relevant text. The retrieval provider and supported source types remain to be selected.
2. Request structured output containing narration, scene kinds, elements and cues. Require a brief topic introduction and learning goal before detailed explanation.
3. Validate scene count, timing estimate, supported components and content completeness. Retry malformed or out-of-range output with corrective feedback within a bounded attempt budget.
4. Save a version and expose the review screen. Display the PRD fact-check reminder for AI-generated content.
5. For revision, pass the current version and user instruction to the planner. Validate the new version before making it current. If the request is unclear, show a helpful message and preserve the current version.
6. Generate or reuse narration for the chosen version and voice. A voice change invalidates the prior preview for that selection. Preserve completed previews associated with older versions while retained.
7. On approval, lock the exact version. If its measured audio is outside the duration target, offer a revised script or a supported modest pace adjustment and regenerate alignment. Never cut off spoken words to meet the target.

The preferred video pace is slightly faster than the earlier prototype. Start with the prototype's roughly 8% increase and calibrate using actual narration duration and listening review. The voice provider and chosen voice determine the available adjustment method.

## 10. Timing and rendering

Convert provider character offsets into word intervals, then readable caption phrases of approximately 3–6 words and at most two lines. Preserve punctuation and normalized text alignment. Map scene boundaries and cue anchors to the measured narration. If a cue cannot be anchored, use the scene interval and flag it for review in development.

The composition uses a common 30 fps clock. Convert milliseconds to frames consistently, bound all cues to the composition duration and ensure adjacent intervals do not leave accidental gaps. The same timeline drives captions, diagrams and audio.

The Field Notes palette starts with cream #F4EFE3, forest #204638 and terracotta #C46240. Use serif headings, legible body typography, consistent icons and a dedicated caption area. Animate small explanatory elements as their ideas are spoken. Keep each scene focused on one idea and respect readable holds.

### Render workflow

1. Resolve the approved version, audio, caption revision and composition version.
2. Build a deterministic composition input and store its reference with the job.
3. Start the render worker and record the external execution reference.
4. Report available phase and progress information. Poll execution if the worker is detached.
5. Validate the output's playable media properties, dimensions and duration.
6. Store the MP4 and thumbnail, export captions, then mark the job ready.
7. Keep earlier successful exports when a subsequent render fails.

A new caption text revision updates preview and sidecar files. The player can overlay the latest caption track. If an existing MP4 contains burned-in captions, identify it as using its original revision. The user can request a new render with the edited track.

### Scheduling and retries

Render jobs may retry automatically twice after the initial attempt. Set a ten-minute render execution limit as the initial PRD guardrail, then calibrate against the benchmark. Enforce at most two concurrent renders per user and queue additional work. Apply a separate global capacity limit based on measured worker capacity.

Persist execution references before polling. Resume an existing execution when possible after a worker interruption. Only start another attempt when the prior execution has failed or been confirmed stopped. Use bounded backoff for temporary provider failures. Surface actionable terminal failures and preserve completed intermediate results.

## 11. Instagram publishing

Each user connects their own eligible Instagram professional account. Display the destination username before publication. The provider integration handles the current Instagram Login flow and uses the account connection associated with the current user.

For immediate publication, create a publish job referencing a ready video and caption. For scheduling, store the selected timezone and the corresponding UTC instant. Reject past times unless the user explicitly chooses immediate publication. Inngest wakes the job at the scheduled time.

The worker prepares the media, waits for the provider's ready state and requests publication. Save provider references as each stage completes. If a response is ambiguous, reconcile the existing provider state before attempting another publish. Record the resulting media ID and show the published destination.

Retry transient failures up to three times with backoff. Prompt reconnection for expired or revoked connections. Warn when a scheduled post is delayed over an hour. Block captions exceeding the provider limit and let the user edit them. Disconnecting an account cancels its pending schedules. Publishing restrictions and provider limits must be confirmed during integration.

## 12. Client behavior and accessibility

- Poll active jobs every 3 seconds initially, then back off to 10–15 seconds for long waits. Pause polling in hidden tabs and refresh on return. Stop at terminal states.
- Use a status label and phase text alongside any progress indicator. Avoid fabricated percentages when the worker cannot provide progress.
- Use keyboard-operable controls, visible focus, descriptive icon labels and accessible dialogs. Announce save and job status changes without repeatedly interrupting the user.
- Provide captions and playback controls. Respect reduced-motion preferences in dashboard transitions.
- Present errors beside the relevant action and retain user-entered content. Confirm deletion and explain the retention period.
- Use optimistic UI only for reversible local edits. Publishing, deletion and approval show confirmed server state.

## 13. Data lifecycle

Projects remain private to their owner. Soft deletion removes a project from normal lists and stops pending work. Keep recoverable data for 30 days, then purge project records and associated media through a scheduled cleanup workflow. Cleanup is repeatable and records partial failures for retry. Account deletion follows the product's account-removal process and removes associated projects and media according to the retention policy.

A deleted project must not be resurrected by an in-flight job. Check deletion state before committing outputs. Remove orphaned temporary artifacts after failed or cancelled jobs. Keep only the metadata needed for operational reporting after purge, without retaining project content.

## 14. Reliability and operations

### Observability

Record job IDs, project IDs, phase, attempt, duration, provider outcome and normalized error codes. Avoid recording narration, connection details or user content in routine logs. Link workflow and render events through a correlation ID.

Track generation latency, narration latency, queue wait, render duration, render success, publication outcomes, storage failures and cost per completed video. Alert on sustained failure rates, growing queues, repeated scheduled-post failures and cleanup backlog. Set thresholds after measuring a representative baseline.

### Failure handling

| Failure | Behavior |
|---|---|
| Planner returns invalid output | Retry with validation feedback, then show a retry action |
| Voice unavailable | Offer another available voice and require the user to choose it |
| Audio preview fails | Keep review available and offer preview regeneration |
| Worker stops | Resume recorded execution or retry after confirming failure |
| Media upload fails | Retry upload where possible without rerendering |
| Output is unplayable | Discard the invalid output and retry within the render budget |
| User closes the tab | Continue durable work and restore status on return |
| Project deleted during work | Cancel pending work and suppress late results |
| Concurrent draft edits | Show conflict and offer latest copy or explicit overwrite |
| Instagram rejects media | Show actionable provider outcome and preserve the video |
| Publish response is uncertain | Reconcile provider state before another publication attempt |
| Scheduled publish fails | Retry within budget, then show failure and manual republish |

### Capacity and cost

Benchmark the approved Field Notes composition using representative scene types and durations. Measure cold start, render wall time, peak memory, output size, concurrent throughput and cost per successful video. Track planner and voice usage separately. Confirm provider plans and Remotion licensing with the team before rollout. Limit concurrent work and use queueing when capacity is reached.

The five-minute goal includes queueing, narration, rendering and upload. Measure the review time separately because it depends on the user. If the initial renderer misses the target, compare a managed Remotion deployment and a dedicated worker using the same benchmark.

## 15. Delivery plan

1. **Foundation** — Build the Next.js shell, approved-member entry, project persistence, dashboard cards, pagination and draft autosave.
2. **Planning** — Add structured Gemini output, review cards, version history, revisions and voice selection.
3. **Narration** — Integrate audio and alignment, caption grouping, preview playback and duration checks.
4. **Rendering** — Adapt the Field Notes composition, add durable render jobs, status, cancellation, retries, storage and download.
5. **Publishing** — Connect individual Instagram accounts, publish and schedule, reconcile uncertain outcomes and expose status.
6. **Hardening** — Measure latency, cost and accuracy, verify lifecycle behavior and resolve release blockers.

### Acceptance mapping

| PRD features | Delivery evidence |
|---|---|
| 1 | Approved member lands on private dashboard and can create or delete a project |
| 2–3 | Valid topic produces a reviewable 4–7 scene plan with preview and immutable approval |
| 4–5 | Voice preference persists, revisions retain the last three versions and respect duration |
| 6–7 | Render uses typed animated diagrams and narration-aligned cues at 1080 × 1920 |
| 8–9 | Caption edits appear in playback and sidecars, and a playable MP4 downloads |
| 10 | Connected user can publish or schedule to their own professional account |
| 11 | Autosave, status, cancellation and bounded retries survive page closure |

## 16. Decisions to confirm before implementation

- Which two available Indian English voices meet the team's quality and licensing needs?
- Which Gemini model is approved for the deployment environment?
- Which source-content service and supported URL types should we use for the PRD’s retrieval and paste-text fallback?
- Does the rendering benchmark support Vercel Sandbox at the desired volume and cost?
- Should the proposed revision-conflict handling replace the PRD's last-write-wins behavior?
- What team approval process and retention expectations apply to account deletion?

These decisions do not block the initial dashboard shell. Real provider integration and production publishing depend on the corresponding account eligibility, available models and licensing.

## 17. Implementation contracts

### Project and list responses

~~~ts
type ProjectStatus =
  | "draft" | "reviewing" | "rendering"
  | "completed" | "failed" | "cancelled";

type ProjectCard = {
  id: string;
  title: string;
  status: ProjectStatus;
  thumbnailUrl: string | null;
  durationMs: number | null;
  createdAt: string;
  updatedAt: string;
};

type ProjectDetail = ProjectCard & {
  revision: number;
  topic: string;
  notes: string;
  sourceUrl: string | null;
  voiceKey: string;
  currentVersionId: string | null;
  approvedVersionId: string | null;
  latestReadyVideoId: string | null;
  activeJobId: string | null;
};

type ProjectPage = {
  items: ProjectCard[];
  nextCursor: string | null;
};
~~~

Sort by updatedAt descending and ID descending to break ties. The cursor carries the last sort position. Bound page size to 20 by default and return null when there is no next page. Refresh the first page after a mutation. A card may show the current workflow state while retaining a link to the last completed export.

A draft save sends the changed fields and the revision last read by the client. The server returns the new revision. Serialize saves in the client so a slow response cannot overwrite a later edit. On a conflict, keep the local changes visible until the user selects a resolution. A successful overwrite uses the latest revision.

~~~json
{
  "expectedRevision": 7,
  "changes": {
    "title": "The water cycle",
    "notes": "Include condensation"
  }
}
~~~

### Background commands

Generation accepts the saved project revision. Revision requests include the current version ID and instruction. Approval includes the version ID and expected project revision. Render requests identify the approved version and caption revision, if applicable. Publishing identifies a ready video, connection, caption and optional scheduled time with timezone. Each command returns its resource ID and state.

~~~ts
type JobView = {
  id: string;
  status: "queued" | "running" | "ready" | "failed" | "cancelled";
  phase: string;
  progress: number | null;
  attempt: number;
  error: { code: string; message: string; retryable: boolean } | null;
  resultId: string | null;
};
~~~

The job view normalizes generation and render states for the UI. Publishing uses its own states because scheduled and reconnect-required are meaningful to the user. Progress is a value from 0 to 1 only when the worker reports a reliable fraction. Error messages shown to users should describe the next available action.

### Workflow events

| Event | Input reference | Result |
|---|---|---|
| project.plan.requested | Project and generation job | Validated script version |
| project.revision.requested | Base version and instruction | New validated version |
| narration.requested | Version and voice choice | Audio and alignment |
| video.render.requested | Video job and composition input | Validated MP4 and thumbnail |
| publish.requested | Publish job | Provider media ID or actionable failure |
| project.cleanup.due | Deleted project | Removed project media and records |

Events carry identifiers and schema versions. Workers load the authoritative records at execution time. Dispatch records are committed with the state change, then delivered to the workflow system. Duplicate delivery resolves to the same job. A periodic reconciliation task finds undispatched records and jobs that have stopped advancing.

### Version and media invariants

- A script version is created only after validation. Approval points to one immutable version.
- A narration artifact is associated with the exact version, selected voice and generation settings. Changed input requires a new artifact.
- Caption tracks reference their narration. Each saved edit creates a new revision with ordered, non-overlapping intervals within the audio duration.
- A render records all input versions and its composition bundle version. A ready video points to an immutable output object.
- A publish job references the exact ready video and caption snapshot selected by the user. Later edits do not change a scheduled post.
- A project deletion prevents new commands. Existing work checks the project state before committing results.

### Timeline construction

For a frame rate of 30, convert a start time in milliseconds to floor(ms × 30 / 1000) and an end time to ceil(ms × 30 / 1000). Clamp to the composition bounds. Resolve adjacent frame boundaries consistently so captions do not overlap accidentally. The full duration is derived from measured audio plus any deliberate opening or closing hold.

Normalize the spoken text and provider alignment before matching cue anchors. Match repeated phrases within the relevant scene. When matching fails, use a scene-level reveal and record the fallback for review. Renderers receive explicit frame intervals and known component parameters.

The opening scene introduces the subject and learning goal. Each following scene reveals its diagram elements in narration order. The final scene summarizes the key point. Keep the caption area clear of diagrams and use short holds to preserve readability.

## 18. Release verification

Before internal rollout, verify representative end-to-end journeys with sample projects.

- Create, leave and resume a draft on another device. Exercise a simultaneous edit and recover the unsaved copy.
- Generate and revise a plan, restore a previous version, approve it and confirm the render uses the approved snapshot.
- Listen to both voice choices and inspect narration alignment, captions, visual cue timing and the topic introduction.
- Render short, middle and long target durations. Inspect dimensions, playback, audio, duration and downloaded filename.
- Interrupt a worker and confirm recovery does not create duplicate outputs. Exercise cancellation, automatic retry and manual retry.
- Edit captions and verify preview and sidecar behavior. Render again and verify the new MP4 contains the selected caption revision.
- Connect an eligible Instagram account, publish and schedule a sample, cancel a pending schedule and exercise an expired connection.
- Delete a project during work and verify it stays absent. Verify the scheduled purge handles partial media cleanup failures.

Release depends on the measured PRD targets, provider eligibility and a documented decision on the rendering benchmark. Record any accepted exceptions with an owner and follow-up date.

## 19. Reference material

- [Clipzen PRD V1](./PRD_V1_Clipzen.md)
- [Pipeline technical design](./Pipeline_Technical_Design_V1.md)
- [Remotion server-side rendering options](https://www.remotion.dev/docs/compare-ssr)
- [Inngest documentation](https://www.inngest.com/docs)
- [ElevenLabs documentation](https://elevenlabs.io/docs)
- [Instagram platform documentation](https://developers.facebook.com/docs/instagram-platform/)
