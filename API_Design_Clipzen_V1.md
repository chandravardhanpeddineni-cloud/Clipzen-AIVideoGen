# Clipzen V1 API Design

## 1. Overview

This is the proposed HTTP contract for the internal Clipzen dashboard. It is based on the [PRD](./PRD_V1_Clipzen.md) and [dashboard system design](./Dashboard_System_Design_Clipzen_V1.md). The [database design](./Database_Design_Clipzen_V1.md) defines persistence and relationships.

The API serves the dashboard, review, rendering, export and Instagram flows. The contracts below are a design specification. They do not indicate that the endpoints have been implemented.

## 2. Conventions

- Base path is /api. Examples use JSON and opaque string IDs.
- Dates are ISO 8601 UTC strings. Durations and caption offsets are integer milliseconds.
- Requests with no fields use an empty body. Successful commands return the resulting resource or a background job reference.
- Project operations are limited to the current approved member's projects. An unavailable project returns the same 404 response as a missing project.
- List endpoints use cursor pagination. The default page size is 20 and the maximum is 50.
- A command that creates background work accepts a requestKey. Repeating the same key and payload returns the original result. A different payload with the same key returns 409.
- Patch requests include expectedRevision. A stale revision returns 409 and the current revision. The UI keeps the unsaved copy and offers a choice to reload or explicitly overwrite.
- IDs in examples are illustrative. Fields marked nullable can be null.

## 3. Shared response types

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

type Project = ProjectCard & {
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

type JobRef = {
  jobId: string;
  status: "queued" | "running" | "ready" | "failed" | "cancelled";
  pollUrl: string;
};

type Job = JobRef & {
  kind: "plan" | "revision" | "narration" | "render";
  phase: string;
  progress: number | null;
  attempt: number;
  resultId: string | null;
  error: { code: string; message: string; retryable: boolean } | null;
};

type Scene = {
  id: string;
  index: number;
  narration: string;
  visualDescription: string;
  kind: "diagram" | "sequence" | "comparison" | "timeline" | "text";
  estimatedMs: number;
  elements: Array<{ id: string; label: string; iconKey?: string }>;
  cues: Array<{
    elementId: string;
    action: "reveal" | "connect" | "highlight" | "move";
    anchorText?: string;
  }>;
};

type ScriptVersion = {
  id: string;
  projectId: string;
  versionNumber: number;
  parentVersionId: string | null;
  scenes: Scene[];
  estimatedMs: number;
  approvedAt: string | null;
  createdAt: string;
};

type CaptionEntry = {
  id: string;
  startMs: number;
  endMs: number;
  text: string;
};

type CaptionTrack = {
  id: string;
  projectId: string;
  voiceoverId: string;
  revision: number;
  entries: CaptionEntry[];
  edited: boolean;
};

type ApiError = {
  code: string;
  message: string;
  details?: Record<string, unknown>;
};
~~~

A job's progress is between 0 and 1 when available, otherwise null. The client polls pollUrl until a terminal state, initially every 3 seconds and then at a slower interval. A ready job's resultId identifies the resulting version, narration or video.

## 4. Projects

### GET /api/projects

Query parameters are cursor and limit. Returns 200.

~~~json
{
  "items": [
    {
      "id": "prj_123",
      "title": "The water cycle",
      "status": "reviewing",
      "thumbnailUrl": null,
      "durationMs": null,
      "createdAt": "2026-12-18T10:00:00Z",
      "updatedAt": "2026-12-18T10:02:00Z"
    }
  ],
  "nextCursor": null
}
~~~

### POST /api/projects

Creates a draft. Returns 201 with Project. Topic is required and must contain at least three text characters after trimming. Notes and sourceUrl are optional. The default voice comes from the user's preference.

~~~json
{
  "topic": "How the water cycle works",
  "notes": "Explain evaporation and condensation.",
  "sourceUrl": null,
  "voiceKey": "indian-female",
  "requestKey": "create-001"
}
~~~

### GET /api/projects/:id

Returns 200 with Project. Includes the current workflow references for resuming a session.

### PATCH /api/projects/:id

Saves draft fields or renames a project. Returns 200 with the updated Project. Once a version is approved, editing the topic or voice creates a new review workflow before a new render.

~~~json
{
  "expectedRevision": 7,
  "changes": {
    "title": "The water cycle",
    "notes": "Include condensation."
  }
}
~~~

### DELETE /api/projects/:id

Soft-deletes the project and requests cancellation of pending work. Returns 200 with the deletion time and scheduled purge time. The project is removed from normal lists. Retention is 30 days.

~~~json
{
  "deletedAt": "2026-12-18T10:10:00Z",
  "purgeAfter": "2027-01-17T10:10:00Z"
}
~~~

## 5. Planning and review

### POST /api/ideas

Returns 200 with suggested topics. This operation does not create a project. A temporary planner failure returns 503 and leaves manual topic entry available.

~~~json
{
  "topic": "Water cycle",
  "notes": "For a beginner audience"
}
~~~

~~~json
{
  "items": [
    {
      "title": "How clouds form",
      "description": "Explain condensation through a simple visual sequence."
    }
  ]
}
~~~

### POST /api/projects/:id/generate

Queues the first plan from the saved draft. Returns 202 with JobRef. A duplicate active request returns the existing job when the request key matches.

~~~json
{
  "expectedRevision": 7,
  "requestKey": "plan-001"
}
~~~

### GET /api/projects/:id/versions

Returns 200 with `items: ScriptVersion[]`, newest first. Up to three reviewable versions are exposed. Versions referenced by a completed render remain available to that render.

### POST /api/projects/:id/revise

Queues a revision of the specified version. Returns 202 with JobRef. The instruction must be nonempty. Limit revision requests to ten per project per hour.

~~~json
{
  "baseVersionId": "ver_1",
  "instruction": "Make the condensation explanation clearer.",
  "expectedRevision": 8,
  "requestKey": "revise-001"
}
~~~

### POST /api/projects/:id/restore

Copies a retained version into a new current draft version. Returns 201 with ScriptVersion. Existing approved versions are unchanged.

~~~json
{
  "versionId": "ver_1",
  "expectedRevision": 9,
  "requestKey": "restore-001"
}
~~~

### POST /api/projects/:id/approve

Locks the specified current version. Returns 200 with the updated Project. Narration can then be generated or reused for the chosen voice.

~~~json
{
  "versionId": "ver_2",
  "expectedRevision": 10,
  "requestKey": "approve-001"
}
~~~

### POST /api/projects/:id/narration

Generates or reuses narration and alignment for a version and voice. Returns 202 with JobRef. This supports review previews before approval and final generation after approval. The result identifies a voiceover and its caption track.

~~~json
{
  "versionId": "ver_2",
  "voiceKey": "indian-female",
  "requestKey": "narration-001"
}
~~~

### GET /api/voiceovers/:id

Returns 200 with voiceover metadata, a playable audio reference and captionTrackId. Metadata includes scriptVersionId, voiceKey, durationMs and status. Audio delivery references may expire and can be refreshed by reading this resource again.

### GET /api/voices

Returns 200 with available choices and sample references. The product keys map to provider-specific voice IDs on the server.

~~~json
{
  "items": [
    {
      "key": "indian-female",
      "label": "Indian English — Female",
      "sampleUrl": "/api/voices/indian-female/sample"
    },
    {
      "key": "indian-male",
      "label": "Indian English — Male",
      "sampleUrl": "/api/voices/indian-male/sample"
    }
  ]
}
~~~

### GET /api/voices/:key/sample

Returns the sample audio or a redirect to its delivery reference. Returns 404 if the voice is unavailable.

### PATCH /api/preferences

Saves the current user's voice preference. Returns 200 with the saved preference.

~~~json
{ "voiceKey": "indian-female" }
~~~

## 6. Rendering and jobs

### POST /api/projects/:id/render

Queues a render from an approved version and its narration. The caption revision is pinned to the render. If narration is not yet ready, the workflow generates it before rendering. Returns 202 with JobRef.

~~~json
{
  "versionId": "ver_2",
  "voiceoverId": "vox_2",
  "captionTrackId": "cap_2",
  "captionRevision": 1,
  "requestKey": "render-001"
}
~~~

voiceoverId, captionTrackId and captionRevision may be omitted together when no narration exists yet. The worker then creates the initial narration and captions for the approved version. A provided voiceover and caption track must belong to that version.

### GET /api/jobs/:id

Returns 200 with Job.

~~~json
{
  "jobId": "job_123",
  "status": "running",
  "pollUrl": "/api/jobs/job_123",
  "kind": "render",
  "phase": "rendering",
  "progress": 0.42,
  "attempt": 1,
  "resultId": null,
  "error": null
}
~~~

### POST /api/jobs/:id/cancel

Requests cancellation of eligible work. Returns 200 with the current Job. Running work may take time to stop. A finished job returns 409. Late results are discarded when cancellation or deletion has been recorded.

### POST /api/jobs/:id/retry

Retries a failed, eligible job. Returns 202 with a new JobRef linked to the previous job. The original remains in history. The automatic render budget is two retries after the first attempt.

### GET /api/videos/:id

Returns 200 with id, projectId, versionId, captionRevision, durationMs, width, height, fps, playbackUrl and thumbnailUrl. Only ready videos are returned.

### GET /api/videos/:id/download

Returns 200 with downloadUrl, filename and expiresAt. The filename follows the project-title and date convention. The client can request a new reference after expiry.

~~~json
{
  "downloadUrl": "https://media.example/temporary-video-reference",
  "filename": "the-water-cycle_2026-12-18.mp4",
  "expiresAt": "2026-12-18T11:00:00Z"
}
~~~

## 7. Captions

### GET /api/projects/:id/captions

Optional query parameters are voiceoverId and revision. Returns 200 with CaptionTrack. With no parameters, returns the current track for the active narration.

### PUT /api/projects/:id/captions

Creates a new caption revision. Returns 200 with CaptionTrack. Entries must be ordered, non-overlapping, nonempty and within the narration duration. Text-only changes preserve timing. A timing change can be included in a subsequent render.

~~~json
{
  "trackId": "cap_2",
  "expectedRevision": 1,
  "entries": [
    { "id": "c1", "startMs": 0, "endMs": 1300, "text": "The water cycle" }
  ]
}
~~~

### GET /api/captions/:id/export

Query parameters are format with srt or vtt, and revision. Returns a downloadable caption file for that revision. An omitted revision selects the latest. An existing MP4 remains unchanged until the user requests another render.

## 8. Instagram

### GET /api/instagram/connection

Returns 200 with connection or null. The response includes id, username, accountType, state and reconnectRequired. Provider tokens are never included in the dashboard response.

### POST /api/instagram/connect

Starts the provider connection flow. Returns 200 with authorizationUrl. The browser navigates to that URL.

### GET /api/instagram/callback

Completes the provider flow and redirects to settings or the originating preview. A denied connection returns the user to the app with a readable cancellation message. The integration uses the provider's supported Instagram Login flow.

### DELETE /api/instagram/connection

Disconnects the current account and cancels its pending schedules. Returns 200 with disconnected and cancelledScheduleCount.

### POST /api/publish-jobs

Creates an immediate or scheduled publish job. Returns 202 with a publish job view. For immediate publication, scheduledAt and timezone are null. For a schedule, supply a future UTC instant and the selected IANA timezone.

~~~json
{
  "videoId": "vid_2",
  "connectionId": "ig_1",
  "caption": "A quick guide to the water cycle.",
  "scheduledAt": "2026-12-20T09:30:00Z",
  "timezone": "Asia/Kolkata",
  "requestKey": "publish-001"
}
~~~

~~~json
{
  "id": "pub_1",
  "status": "scheduled",
  "scheduledAt": "2026-12-20T09:30:00Z",
  "timezone": "Asia/Kolkata",
  "username": "example_creator",
  "mediaId": null,
  "error": null
}
~~~

### GET /api/publish-jobs/:id

Returns 200 with the publish job view. Status is scheduled, queued, preparing, publishing, published, failed, cancelled or reconnect_required. The error field has code, message and retryable when applicable.

### POST /api/publish-jobs/:id/cancel

Cancels a scheduled or queued job before publication starts. Returns 200 with the updated view. If publication has started, return 409 and show the current status.

## 9. Errors and conflicts

| HTTP | Code | Meaning |
|---|---|---|
| 400 | VALIDATION_ERROR | Invalid or missing input |
| 401 | SIGN_IN_REQUIRED | Session is unavailable |
| 403 | MEMBER_NOT_APPROVED | Member access is not approved |
| 404 | NOT_FOUND | Resource is unavailable to the caller |
| 409 | REVISION_CONFLICT | A newer saved revision exists |
| 409 | STATE_CONFLICT | The action is invalid in the current state |
| 409 | REQUEST_KEY_CONFLICT | A request key was reused with different input |
| 429 | LIMIT_REACHED | Revision or other product usage limit reached |
| 503 | DEPENDENCY_UNAVAILABLE | A temporary dependency prevents the action |

~~~json
{
  "code": "REVISION_CONFLICT",
  "message": "This project was updated in another tab.",
  "details": { "currentRevision": 8 }
}
~~~

A background failure is represented on the job resource after acceptance. Preserve the prior usable version and return a user-facing next action. Do not expose raw provider responses in the UI.

## 10. End-to-end examples

1. Create a project, save any draft changes and call generate.
2. Poll the generation job, then read versions.
3. Optionally request narration and play the result. Revise or restore as needed.
4. Approve the current version, then request rendering. Poll until ready.
5. Read the video and caption track. Save caption edits or render again when burned-in captions must change.
6. Download the video or confirm an Instagram destination and create a publish job.
7. Read publish status until published, failed, cancelled or reconnect_required.

## 11. Contract decisions to confirm

- Confirm the proposed conflict-resolution flow against the PRD's last-write-wins rule.
- Confirm the supported source URL types and retrieval service.
- Confirm available Indian English voices and provider licensing before enabling production generation.
- Confirm the desired number of ideas and whether brainstorming should remain synchronous after measuring planner latency.
