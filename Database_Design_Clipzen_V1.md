# Clipzen V1 Database Design

## 1. Purpose

This document defines the proposed MongoDB Atlas data model for the internal Clipzen dashboard. It supports the [API design](./API_Design_Clipzen_V1.md), [dashboard system design](./Dashboard_System_Design_Clipzen_V1.md) and [PRD](./PRD_V1_Clipzen.md).

The database stores application state and media references. Audio, video, thumbnails and exported caption files live in media storage. This is a proposed schema for implementation, not a description of an existing deployed database.

## 2. Modeling conventions

- Record IDs are opaque strings at the API boundary. The persistence adapter may use MongoDB ObjectIds internally.
- Store timestamps as BSON dates in UTC. Serialize them as ISO 8601 strings.
- Store durations and timeline offsets as integer milliseconds.
- Every project belongs to one user. Child records reference the project and are resolved through that ownership relationship.
- Embed bounded scene and caption arrays with their parent version. Store large audio, video and generated files externally.
- Use immutable version records for scripts and caption edits. Keep mutable workflow state in project and job records.
- Fields described as optional may be absent. Nullable fields are explicitly null when the relationship does not exist.
- Database writes that advance related state use a transaction where required. Use revision checks to detect concurrent edits.

## 3. Collections

### 3.1 users

Application profile linked to the account identity managed by Better Auth.

~~~ts
type User = {
  id: string;
  authUserId: string;
  email: string;
  displayName: string;
  approved: boolean;
  voicePreference: string | null;
  createdAt: Date;
  updatedAt: Date;
};
~~~

One profile per account. A missing voice preference uses the configured product default. Better Auth owns its account and session records. Their schema follows the selected integration and is maintained separately from project records.

### 3.2 projects

~~~ts
type Project = {
  id: string;
  ownerId: string;
  title: string;
  topic: string;
  notes: string;
  sourceUrl: string | null;
  voiceKey: string;
  status: "draft" | "reviewing" | "rendering"
    | "completed" | "failed" | "cancelled";
  revision: number;
  currentVersionId: string | null;
  approvedVersionId: string | null;
  latestReadyVideoId: string | null;
  activeJobId: string | null;
  thumbnailRef: MediaRef | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  purgeAfter: Date | null;
};
~~~

The initial revision is 1. Increment it on user-visible changes. The current version may change while a previous completed video remains available. Deletion removes a project from normal lists and schedules cleanup after 30 days.

### 3.3 scriptVersions

~~~ts
type ScriptVersion = {
  id: string;
  projectId: string;
  versionNumber: number;
  parentVersionId: string | null;
  scenes: Scene[];
  estimatedMs: number;
  revisionInstruction: string | null;
  approvedAt: Date | null;
  createdAt: Date;
};
~~~

Scene follows the API contract. Store 4–7 scenes for a validated plan. Each scene has an ordered index, narration, visual description, supported kind, elements and cues. The scene data never changes after creation. Approval records the approval time and points the project to the version. Restore creates a new version with the earlier content.

Expose the latest three reviewable versions. Retain versions referenced by videos or jobs until project purge. Unreferenced older versions can be removed during maintenance after checking references.

### 3.4 voiceovers

~~~ts
type Voiceover = {
  id: string;
  projectId: string;
  scriptVersionId: string;
  voiceKey: string;
  providerVoiceId: string;
  model: string;
  settingsHash: string;
  audioRef: MediaRef | null;
  durationMs: number | null;
  alignmentRef: MediaRef | null;
  captionTrackId: string | null;
  status: "pending" | "ready" | "failed";
  createdAt: Date;
  updatedAt: Date;
};
~~~

The alignment artifact contains character start and end offsets and the normalized text. It can be stored as a compact file when large. A ready voiceover has audio, duration and alignment. Reuse requires the same script version, voice, model and generation settings. A change to any input produces a new artifact.

### 3.5 captionTracks

Each record represents one immutable revision of a caption track. The API track ID identifies the logical track and revision identifies the saved snapshot. The persistence adapter can use a separate internal document ID.

~~~ts
type CaptionTrack = {
  id: string;
  projectId: string;
  voiceoverId: string;
  revision: number;
  entries: CaptionEntry[];
  edited: boolean;
  srtRef: MediaRef | null;
  vttRef: MediaRef | null;
  createdAt: Date;
};
~~~

CaptionEntry contains id, startMs, endMs and text. Entries are ordered, non-overlapping and bounded by the voiceover duration. A new edit creates a new revision. A video job references both the logical track ID and the exact revision. Generate sidecars from that snapshot.

### 3.6 jobs

A common job collection supports planning, revision, narration and rendering. This resolves the dashboard system design's generic job lookup and render-specific record into one implementation model.

~~~ts
type Job = {
  id: string;
  projectId: string;
  kind: "plan" | "revision" | "narration" | "render";
  status: "queued" | "running" | "ready" | "failed" | "cancelled";
  phase: string;
  inputRef: string;
  resultId: string | null;
  progress: number | null;
  attempt: number;
  previousJobId: string | null;
  executionRef: string | null;
  cancellationRequestedAt: Date | null;
  error: { code: string; message: string; retryable: boolean } | null;
  createdAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
  updatedAt: Date;
};
~~~

inputRef identifies a persisted, versioned input snapshot. For render work, store the approved version, voiceover, caption revision and composition version in that snapshot. For planning, store the draft revision. For revisions, store the base version and instruction. An input snapshot cannot change after the job is queued.

An automatic retry increments attempt on the same job. A manual retry creates a new job linked through previousJobId. A ready job points to a script version, voiceover or video as appropriate.

### 3.7 videos

~~~ts
type Video = {
  id: string;
  projectId: string;
  jobId: string;
  scriptVersionId: string;
  voiceoverId: string;
  captionTrackId: string;
  captionRevision: number;
  compositionVersion: string;
  outputRef: MediaRef;
  thumbnailRef: MediaRef | null;
  durationMs: number;
  width: number;
  height: number;
  fps: number;
  bytes: number;
  createdAt: Date;
};
~~~

Create a video record only after validating the completed media. Expected output is 1080 × 1920 at 30 fps. A new render creates a new video record and preserves earlier exports.

### 3.8 instagramConnections

~~~ts
type InstagramConnection = {
  id: string;
  ownerId: string;
  providerAccountId: string;
  username: string;
  accountType: "business" | "creator";
  state: "connected" | "reconnect_required" | "disconnected";
  expiresAt: Date | null;
  providerConnectionRef: string;
  connectedAt: Date;
  updatedAt: Date;
};
~~~

The connection reference points to the integration's managed account record. Connection credentials are handled by the integration layer and never returned in dashboard responses. V1 permits one active connection per user. Disconnecting cancels pending schedules associated with that connection.

### 3.9 publishJobs

~~~ts
type PublishJob = {
  id: string;
  projectId: string;
  videoId: string;
  connectionId: string;
  caption: string;
  scheduledAt: Date | null;
  timezone: string | null;
  status: "scheduled" | "queued" | "preparing" | "publishing"
    | "published" | "failed" | "cancelled" | "reconnect_required";
  providerContainerId: string | null;
  providerMediaId: string | null;
  attempt: number;
  error: { code: string; message: string; retryable: boolean } | null;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
};
~~~

The selected video and caption are fixed when the job is created. Store both the UTC instant and the user's timezone for a scheduled post. Record the provider media ID when publication succeeds. A delayed or repeated workflow checks the existing job and provider outcome before attempting publication again.

### 3.10 dispatchRecords

~~~ts
type DispatchRecord = {
  id: string;
  aggregateId: string;
  eventType: string;
  schemaVersion: number;
  payloadRef: string;
  state: "pending" | "delivered";
  attempts: number;
  nextAttemptAt: Date;
  createdAt: Date;
  deliveredAt: Date | null;
};
~~~

Create a dispatch record in the same transaction as the command's state change. A dispatcher delivers the event to Inngest and marks it delivered. A periodic task retries pending records. Duplicate delivery resolves to the existing job.

### 3.11 commandReceipts

~~~ts
type CommandReceipt = {
  id: string;
  ownerId: string;
  operation: string;
  requestKey: string;
  requestHash: string;
  resultRef: string;
  createdAt: Date;
  expiresAt: Date;
};
~~~

Store the result reference for repeatable commands. The same owner, operation and key with the same request hash returns the original result. A different hash returns a conflict. Retain receipts for an agreed retry window, initially 24 hours.

### 3.12 inputSnapshots

~~~ts
type InputSnapshot = {
  id: string;
  projectId: string;
  schemaVersion: number;
  kind: "plan" | "revision" | "narration" | "render";
  data: Record<string, unknown>;
  createdAt: Date;
};
~~~

Validate data against a distinct schema per kind. Render snapshots contain versionId, voiceKey and compositionVersion. When narration already exists, they also pin voiceoverId, captionTrackId and captionRevision. Otherwise the worker records the generated artifacts as job results before rendering. Plan snapshots contain the draft revision and input fields. Store references to immutable artifacts where possible.

### Shared media reference

~~~ts
type MediaRef = {
  provider: "cloudinary" | "r2";
  objectId: string;
  contentType: string;
  bytes: number | null;
};
~~~

Persist stable object references. Generate delivery references when requested. Do not treat a temporary delivery URL as the identity of an asset.

## 4. Relationships

~~~mermaid
erDiagram
  USERS ||--o{ PROJECTS : owns
  USERS ||--o{ INSTAGRAM_CONNECTIONS : connects
  PROJECTS ||--o{ SCRIPT_VERSIONS : contains
  SCRIPT_VERSIONS ||--o{ VOICEOVERS : narrates
  VOICEOVERS ||--o{ CAPTION_TRACKS : produces
  PROJECTS ||--o{ JOBS : runs
  JOBS ||--o| VIDEOS : renders
  VIDEOS ||--o{ PUBLISH_JOBS : publishes
  INSTAGRAM_CONNECTIONS ||--o{ PUBLISH_JOBS : destination
  PROJECTS ||--o{ INPUT_SNAPSHOTS : records
~~~

References are application-managed. Validate related records when creating a command. A version, voiceover, caption track or video must belong to the same project. Publishing also requires a connection belonging to the current user.

## 5. Index plan

| Collection | Index | Purpose |
|---|---|---|
| users | authUserId unique | One profile per account |
| projects | ownerId, deletedAt, updatedAt descending, id descending | Personal dashboard cursor list |
| projects | purgeAfter, deletedAt | Cleanup candidates |
| scriptVersions | projectId, versionNumber unique | Ordered version history |
| voiceovers | projectId, scriptVersionId, voiceKey, model, settingsHash | Find reusable narration |
| captionTracks | id, revision unique | Retrieve an immutable caption snapshot |
| jobs | projectId, createdAt descending | Project job history |
| jobs | status, updatedAt | Find stalled work |
| videos | projectId, createdAt descending | Ready exports |
| instagramConnections | ownerId, state | Current connection lookup |
| publishJobs | status, scheduledAt | Due schedules |
| publishJobs | connectionId, createdAt descending | Destination history |
| dispatchRecords | state, nextAttemptAt | Pending dispatch |
| commandReceipts | ownerId, operation, requestKey unique | Duplicate command handling |
| commandReceipts | expiresAt with expiry policy | Remove old receipts |
| inputSnapshots | projectId, createdAt | Project cleanup and inspection |

Verify query plans with representative data. Ensure pagination uses the same sort fields as the dashboard index. Additional indexes should follow measured query needs.

## 6. Write and consistency flows

### Create and save

Create a draft with revision 1. Save changes only when expectedRevision matches the stored revision. Increment the revision and update the timestamp atomically. Return a conflict if another tab saved first. The client retains its unsaved copy for a user decision.

### Generate and revise

Create an input snapshot, job, command receipt and dispatch record with the project state change. The worker validates generated output before inserting a script version. Allocate the next version number atomically. Update the current version only if the project still matches the expected workflow state. Preserve a newer user edit if the job completed late.

### Approve and render

Approval identifies the current validated script version. Record its approval and update the project in one transaction. Rendering pins the approved version and narration inputs. Create the video record and update latestReadyVideoId only after output validation. A failed render leaves any earlier ready video intact.

### Caption edit

Check the latest track revision against expectedRevision. Insert the next immutable snapshot. Export files may be generated on demand from the chosen revision. Existing videos retain their original caption revision.

### Publish

Create a publish job with a ready video, connected destination and caption snapshot. For a schedule, persist the UTC time and timezone before dispatch. Update state as the provider prepares and publishes media. Reconcile uncertain outcomes using stored provider references before retrying. A completed publication remains part of history.

### Delete and purge

Soft deletion sets deletedAt and purgeAfter, stops pending work and removes the project from normal lists. Workers check deletion before committing results. After 30 days, a cleanup workflow removes associated media and records. Track partial cleanup failures and retry safely. Account deletion follows the approved account-removal policy and includes associated project data.

## 7. State and lifecycle rules

- Project state summarizes the current workflow. A completed video may remain available while a new script is under review.
- Jobs move from queued to running and then ready, failed or cancelled. Terminal jobs require an explicit new job to retry.
- A cancellation request is recorded before stopping running work. Discard late output from cancelled or deleted work.
- Publish jobs may move from scheduled to queued, preparing, publishing and published. Failures can require reconnection.
- A script referenced by a retained video cannot be removed by the three-version review limit.
- Media cleanup must account for shared references. Remove an object only when no retained record needs it.
- Media references and application records may finish at different times. Record cleanup progress and reconcile orphaned artifacts.

## 8. Size and retention

The scene and caption arrays are bounded by the short video format. Keep large alignment files and media outside MongoDB. Measure document size and artifact volume with representative 90-second videos.

Keep deleted projects for 30 days. Keep the latest three versions available for review and preserve older versions needed by retained exports. Retain job history with the project. Receipt retention is separate from project retention.

The PRD excludes a dedicated backup system. Confirm the managed database's available recovery options and the team's retention expectations before rollout. Do not assume a recovery guarantee beyond the selected service plan.

## 9. Operational checks

- Verify dashboard queries use the intended index and return only the current user's projects.
- Check unique version allocation, caption revision conflicts and repeated command outcomes.
- Monitor pending dispatch age, stalled jobs, failed cleanup and orphaned media references.
- Verify that publishing cannot select a video or destination from a different owner.
- Exercise deletion during generation and rendering, including late worker completion.
- Confirm a restored draft, a retained export and a scheduled post resolve to the intended versions.

## 10. Open decisions

- Confirm the managed identity integration's collection naming and ID mapping.
- Confirm whether the application will use one active Instagram connection per user.
- Confirm the command receipt retention window and job history retention.
- Benchmark alignment storage size and decide when to use an external artifact.
- Confirm account deletion timing and whether deleted projects need a recovery UI.
