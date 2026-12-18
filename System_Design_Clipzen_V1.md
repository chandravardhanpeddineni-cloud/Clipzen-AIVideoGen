# System Design: Clipzen V1 (Internal MVP)

**Product:** Clipzen  
**Version:** 1.0  
**Status:** Draft — for engineering kickoff  
**Scope:** Internal team only, private projects, no billing, no public launch

---

## 1. Goals

- One end-to-end render pipeline: topic → script → voice → animation → MP4 → download/publish
- Private projects per team member (no cross-user visibility)
- Retryable background jobs for rendering and publishing
- Minimal operational complexity — internal tool, small team

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Client (Next.js, TypeScript)               │
│  • Dashboard / private project list                             │
│  • Idea input + voice selection                                 │
│  • Storyboard review + conversational revisions                 │
│  • Render status page                                           │
│  • Video preview + download + Instagram publish                 │
└─────────────────────────────────────────────────────────────────┘
                            │ HTTPS / API
┌─────────────────────────────────────────────────────────────────┐
│                    API Layer (Next.js Route Handlers)           │
│  • Auth: Better Auth (approved team members only)               │
│  • Project CRUD (scoped by userId)                              │
│  • Script/storyboard generation (Gemini)                        │
│  • Voice generation (ElevenLabs)                                │
│  • Job dispatch (Inngest)                                       │
│  • Instagram OAuth + publish                                    │
└─────────────────────────────────────────────────────────────────┘
                            │ Async / Webhook
┌─────────────────────────────────────────────────────────────────┐
│                  Background Jobs (Inngest)                      │
│  • Render job: Remotion → Vercel Sandbox → R2                   │
│  • Publish job: Instagram Graph API                             │
│  • Retry logic: auto-retry failed steps up to N times           │
└─────────────────────────────────────────────────────────────────┘
                            │ Read/Write
┌─────────────────────────────────────────────────────────────────┐
│                      Storage                                    │
│  • MongoDB Atlas: users, projects, scripts, scenes, jobs        │
│  • Cloudinary: audio files, source assets                       │
│  • Cloudflare R2: rendered MP4 output                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Data Flow: Create Video

### 3.1 Step-by-Step

1. **User submits idea** (topic text + optional notes)
2. **API calls Gemini 3.8 Flash** → returns script + scene plan JSON (60–90s target)
3. **User reviews storyboard** on one screen; optionally requests conversational revisions (back to step 2 with revision prompt)
4. **User approves** → system locks script version as immutable
5. **API calls ElevenLabs** (Eleven Multilingual v2, user's saved voice) → returns MP3 + character-level timestamps
6. **Backend maps timestamps** → word groups → caption phrases + animation cues
7. **Inngest dispatches render job** with scene plan + audio URL + animation cues
8. **Remotion renders** inside Vercel Sandbox → outputs MP4 → uploads to R2
9. **VideoJob status** transitions: `queued` → `rendering` → `ready` / `failed`
10. **User downloads** MP4 or publishes to their Instagram account

### 3.2 State Transitions

| Entity | States | Transitions |
|--------|--------|-------------|
| Project | draft → reviewing → rendering → completed / failed / cancelled | User action or job result |
| VideoJob | queued → rendering → ready / failed / cancelled | Inngest step completion |
| PublishJob | pending → published / scheduled / failed | Instagram API response |

---

## 4. Service Boundaries & Responsibilities

| Service | Responsibility | Notes |
|---------|---------------|-------|
| **Next.js (Vercel)** | Frontend + API routes + auth | Single repo, TypeScript |
| **Better Auth** | Session management, approved-member restriction | MongoDB-backed |
| **MongoDB Atlas** | Primary data store: users, projects, scripts, jobs | Flexible schema |
| **Cloudinary** | Audio files, source assets, thumbnails | Signed URLs for private access |
| **Cloudflare R2** | Rendered MP4 output storage | S3-compatible, no egress fees |
| **Inngest** | Durable background workflows, retries, scheduling | Next.js-native |
| **Remotion + Vercel Sandbox** | Video composition and rendering | Isolated sandbox per render |
| **Gemini 3.8 Flash** | Script + storyboard generation | Text + JSON output |
| **ElevenLabs** | Narration + word-level timestamps | Indian English voices |
| **Instagram Graph API** | Per-user connect, publish, schedule | OAuth 2.0 |

---

## 5. Authentication & Project Privacy

- **Auth provider:** Better Auth
- **Access control:** Only approved team members can sign in (email allowlist or admin flag in `users` collection)
- **Project scoping:** Every project document has `userId`. All API queries filter by the authenticated user's `userId`.
- **No cross-user visibility:** User A cannot view, edit, or delete User B's projects. Attempting to access another user's project ID returns 404.
- **Instagram tokens:** Stored encrypted in `instagramConnections`, scoped to the owning user.

---

## 6. Render Pipeline (Detailed)

### 6.1 Components

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   API        │────▶│  Inngest     │────▶│ Remotion     │
│  (Next.js)   │     │  (workflow)  │     │  (Sandbox)   │
└──────────────┘     └──────────────┘     └──────────────┘
        │                  │                  │
        ▼                  ▼                  ▼
   Gemini             MongoDB            R2 (MP4)
   (script)           (job status)      (output)
```

### 6.2 Inngest Steps

1. `generateScript` — call Gemini, store script version
2. `generateVoice` — call ElevenLabs, store audio + timestamps
3. `renderVideo` — spawn Remotion in Vercel Sandbox, upload MP4 to R2
4. `notifyComplete` — update project status, send in-app notification (optional)

Each step is retryable independently. If step 3 fails, Inngest retries from step 3 (not from step 1).

### 6.3 Remotion Composition

- Input: scene plan JSON + audio URL + animation cues
- Canvas: 1920×1080 (9:16 vertical)
- Output: MP4, H.264, AAC audio, ~30fps
- Captions: burned into video OR sidecar SRT (V1: burned in for simplicity)

### 6.4 Benchmarking

Before committing to Vercel Sandbox long-term, measure:
- Render time per 60–90 second video
- Concurrent render limit
- Cost per render at expected volume

Alternative: self-hosted Remotion worker if Sandbox is too slow or expensive.

---

## 7. Instagram Publish Flow

1. User clicks "Connect Instagram" → redirect to Meta OAuth (Instagram Login route)
2. User authorizes their own Instagram professional account
3. Callback: exchange code for access token → store encrypted in MongoDB
4. On publish: upload video to Instagram Graph API media endpoint → publish container
5. On schedule: Inngest delays the publish job until scheduled time
6. Status: `pending` → `published` / `failed`

**Per-user rule:** Each team member connects their own account. No shared team Instagram.

---

## 8. Data Model (Collections)

### users
- `_id`, `email`, `passwordHash`, `name`, `voicePreference`, `isApproved`, `createdAt`, `updatedAt`

### projects
- `_id`, `userId`, `title`, `status`, `thumbnailUrl`, `createdAt`, `updatedAt`, `aspectRatio`, `targetDurationSeconds`

### scriptVersions
- `_id`, `projectId`, `versionNumber`, `scriptText`, `scenePlanJson`, `estimatedDurationSeconds`, `isApproved`, `createdAt`

### scenes
- `_id`, `scriptVersionId`, `sceneIndex`, `narrationText`, `visualDescription`, `animationCueJson`, `durationSeconds`, `orderIndex`

### voiceovers
- `_id`, `scriptVersionId`, `audioUrl`, `voiceId`, `durationSeconds`, `wordTimestampsJson`, `createdAt`

### captions
- `_id`, `projectId`, `captionText`, `startTime`, `endTime`, `isUserEdited`, `srtUrl`

### videoJobs
- `_id`, `projectId`, `scriptVersionId`, `voiceoverId`, `status`, `outputUrl` (R2), `errorMessage`, `retryCount`, `startedAt`, `completedAt`, `durationSeconds`

### instagramConnections
- `_id`, `userId`, `instagramUserId`, `instagramUsername`, `accessTokenEncrypted`, `expiresAt`, `connectedAt`

### publishJobs
- `_id`, `videoJobId`, `instagramConnectionId`, `status`, `scheduledAt`, `instagramMediaId`, `errorMessage`, `createdAt`

---

## 9. Error Handling Strategy

| Layer | Strategy |
|-------|----------|
| Gemini | Retry once on empty/malformed response; then user-facing error |
| ElevenLabs | Queue + exponential backoff; fallback to other Indian English voice |
| Remotion render | Auto-retry up to 2× via Inngest; then mark job `failed` with "Retry" button |
| Instagram publish | Retry 3× with backoff; notify user on final failure |
| Storage (R2/Cloudinary) | Fail job; alert via logs; user sees "Storage error. Try again later." |

---

## 10. Open Questions for Engineering

1. **Remotion sandbox benchmark:** How long does a 90-second render take? What's the concurrent limit?
2. **Voice IDs:** Which specific ElevenLabs Indian English voices to use (male/female)?
3. **Caption strategy:** Burned-in vs. sidecar SRT for V1?
4. **Instagram app setup:** Meta developer app configuration and test account access requirements.

---

**Next step after this doc:** Build the walking skeleton — one end-to-end video (topic → script → voice → Remotion → MP4 → download) before building the full UI.