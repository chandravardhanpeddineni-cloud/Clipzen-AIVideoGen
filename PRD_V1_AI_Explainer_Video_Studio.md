# PRD: AI Explainer Video Studio (V1)

**Product:** AI Explainer Video Studio  
**Version:** 1.0 (MVP)  
**Status:** Draft — for engineering and design kickoff  
**Owner:** Product  
**Target Launch:** V1 MVP (no billing, no branding controls)

---

## 1. Document Overview

This PRD defines the first version of an AI-powered explainer video creation platform. The product helps creators, educators, and brands go from a raw idea to a finished 60–90 second educational explainer video in as few steps as possible, with AI handling scriptwriting, storyboarding, motion-graphics animation, voiceover, captioning, and rendering.

The V1 philosophy is **radical simplicity**: the user gives an idea, reviews one AI-generated package (script + storyboard + voiceover plan), optionally revises with plain language, hits render, and downloads a vertical MP4. There is no timeline editor, no manual scene editor, no branding kit, and no usage billing in V1.

---

## 2. Product Vision

**Vision statement:**  
Anyone should be able to create a polished, publication-ready educational explainer video from a single idea in under five minutes, without needing video editing, animation, or voiceover skills.

**Core value proposition:**  
Idea → Review → Render → Publish. Four steps. AI does the rest.

**Primary use cases (V1):**
- A creator turns a concept into a 60–90 second explainer for Instagram Reels / TikTok / YouTube Shorts.
- An educator converts a lesson topic into a visual explainer with synced narration and captions.
- A brand produces a simple product or concept explainer for social distribution.

---

## 3. Goals & Success Metrics (V1)

| Goal | Success Metric (V1) |
|------|---------------------|
| Ship a working end-to-end MVP | One user can create, render, and download a video without human intervention |
| Keep creation flow to 4 steps | Average clicks from "new project" to "download MP4" ≤ 12 |
| Deliver videos within target length | 85% of generated videos fall between 60–90 seconds |
| Reliable rendering | ≥ 90% of render jobs complete successfully on first or retry attempt |
| Caption accuracy | ≥ 95% of caption text matches the generated narration (editable by user) |

---

## 4. Target Audience & Personas

### Persona 1 — The Creator (Priya, 24)
- Makes short-form educational content for Instagram and TikTok
- Not a video editor; uses Canva and CapCut lightly
- Needs: fast ideation, ready-to-post vertical video, captions included
- Pain point: spending 3+ hours scripting, storyboarding, and animating one 60-second video

### Persona 2 — The Educator (Mr. Alvarez, 38)
- High school science teacher making lesson explainers
- Needs: accurate diagrams, clear narration, readable captions, simple export
- Pain point: existing animation tools (PowerPoint, manual video editors) are too slow

### Persona 3 — The Brand Marketer (Jordan, 29)
- Works at a small DTC brand making product explainers
- Needs: consistent look (deferred to V2 branding), fast turnaround, one-click social publish
- Pain point: hiring freelancers for every 60-second explainer is expensive and slow

---

## 5. Scope

### 5.1 In Scope (V1)

1. **Account & dashboard** — email/password sign-up, sign-in, project list, drafts, completed videos
2. **AI idea planning** — text input for topic, optional notes/URL paste, AI brainstorming suggestions
3. **Combined script & storyboard** — AI generates scene-by-scene narration and visual plans; user reviews together on one screen
4. **Conversational revisions** — plain-language change requests (e.g., "make it shorter," "add more detail about photosynthesis") within the 60–90 second range
5. **Motion-graphics generation** — animated text, shapes, icons, illustrations, diagrams rendered via Remotion component library
6. **AI voiceover + synchronization** — ElevenLabs narration with character-level timestamps mapped to animation cues and captions
7. **Automatic captions** — synced captions with inline text correction before export
8. **Video preview & export** — in-app preview and download of vertical 1080p MP4
9. **Instagram connection & publishing** — OAuth connect, publish approved video now, or schedule for later
10. **Reliability** — autosave drafts, generation status indicators, retry failed jobs

### 5.2 Out of Scope (V1 — deferred to V1.5 / V2)

- Branding controls (custom logos, brand colors, fonts)
- Usage metering, credit system, or billing
- Manual timeline editor or scene reordering
- Talking-head / avatar videos
- Horizontal (16:9) or square (1:1) aspect ratios in V1 (vertical 9:16 only)
- Multi-user team workspaces
- Analytics beyond basic render success/failure
- Direct YouTube/TikTok publishing (Instagram only in V1)

---

## 6. User Flows

### Flow A: Onboarding & Account Creation

1. User lands on landing page → clicks "Get Started" or "Sign In"
2. Sign-up: email + password (or OAuth Google). Optional social login later.
3. Email verification (optional in V1, can be soft-launch without it).
4. Post-sign-up redirect: empty dashboard with "Create New Video" CTA.
5. System creates empty user profile and project library.

**Edge cases:**
- User signs up with an email already in use → show login prompt
- OAuth fails → fallback to email/password form
- User closes tab during sign-up → no partial account created; session cookie cleared

---

### Flow B: Create New Video (Core Flow)

**Step 1 — Idea Input**
1. User clicks "Create New Video" on dashboard.
2. Modal/page opens with:
   - Large text area: "What's your video about?" (placeholder: e.g., "How vaccines work" or "Compound interest explained")
   - Optional: "Add notes or paste a link" (small text area)
   - Primary button: "Generate Storyboard"
3. User enters a topic (minimum 3 characters) and clicks Generate.
4. Frontend calls AI service (Gemini) to generate:
   - Script (60–90 seconds, scene-by-scene)
   - Scene plan (visual descriptions, animation cues per scene)
   - Estimated duration

**Edge cases:**
- Empty submission → inline validation: "Please enter a topic"
- Topic too short (< 3 chars) → "Topic is too short. Try something like 'How photosynthesis works'"
- AI returns empty/invalid response → retry once, then show: "We couldn't generate a storyboard. Try rephrasing your topic."
- AI response exceeds token limit → truncate gracefully or ask user to narrow topic
- Network timeout → show retry button with exponential backoff

**Step 2 — Review Storyboard**
1. System renders a review screen showing:
   - Full script text (scrollable)
   - Scene cards: each scene shows narration text + visual description + estimated duration
   - Voice preview (audio player with ElevenLabs sample narration)
   - Caption preview (auto-generated, synced)
2. User can:
   - Approve: click "Looks good → Generate Video"
   - Revise: type in conversational revision box (e.g., "make it shorter," "add more detail about step 3")
   - Cancel: return to dashboard (autosave draft)

**Edge cases:**
- User leaves page mid-review → autosave draft every 30 seconds and on blur; draft appears in dashboard
- Voice preview fails to load → show fallback text caption; don't block review
- Script/storyboard mismatch (scene count doesn't match script paragraphs) → frontend validates and requests regeneration from AI

**Step 3 — Generate Video**
1. User clicks "Generate Video."
2. System:
   - Saves approved script + storyboard as immutable version
   - Calls ElevenLabs to generate full narration audio + character-level timestamps
   - Converts timestamps → word groups → caption phrases + animation cues
   - Dispatches Remotion render job with scene plan + audio file + animation cues
   - Creates video job record with status: `queued`
3. User sees rendering page:
   - Status: "Preparing animation…" → "Rendering scene 1 of 6…" → "Encoding video…"
   - Estimated time remaining (based on scene count and historical data)
   - Cancel render option (stops job if possible)

**Edge cases:**
- ElevenLabs returns audio longer than 90 seconds → system truncates or requests script regeneration with instruction "keep under 90 seconds"
- ElevenLabs returns audio shorter than 60 seconds → system pads with silence or requests expansion
- Remotion render fails (component error, missing asset) → auto-retry up to 2×, then fail with user-facing message
- Render exceeds timeout (e.g., > 10 minutes) → mark job `failed`, notify user, allow retry from storyboard
- User cancels mid-render → stop Remotion process, delete partial output, mark job `cancelled`

**Step 4 — Preview & Export**
1. Render completes → status `ready`
2. Preview screen shows:
   - Video player with the finished MP4
   - Caption overlay (editable inline)
   - "Download MP4 (1080p, vertical)" button
   - "Publish to Instagram" button (if Instagram connected)
   - "Back to storyboard" (to revise)
3. User downloads file or proceeds to publish.

**Edge cases:**
- Video file corrupted or unplayable → offer re-render from last approved storyboard
- Download interrupted → provide resume link or re-download button
- User edits captions → re-render required? In V1: caption text edits update the SRT/VTT sidecar but do not trigger full re-render unless user requests it. Full re-render option available.

---

### Flow C: Conversational Revisions

At any point before final export, user can request changes.

1. User types revision request in plain language (e.g., "make it shorter," "explain step 2 in more detail," "change the voice to sound more energetic")
2. System sends current script + revision instruction to AI (Gemini)
3. AI returns revised script + updated scene plan
4. System re-renders voice preview and captions
5. User reviews again → approve or revise again
6. Revision counter increments; after approved, flows to Step 3 (Generate Video)

**Constraints:**
- Length must remain 60–90 seconds. If user asks "make it 2 minutes," system responds: "V1 videos are 60–90 seconds. I can make it more detailed within that range."
- Revision history kept; user can revert to previous version (V1: last 3 versions only)

**Edge cases:**
- Revision request is nonsensical or unrelated → AI returns: "I'm not sure how to apply that. Try asking me to make it shorter, add detail, or change the tone."
- AI revision breaks scene count or timing → system validates before showing to user; if invalid, auto-retry with stricter prompt
- Rapid successive revisions (spam) → rate limit: max 10 revisions per project per hour

---

### Flow D: Dashboard & Project Management

1. User logs in → lands on dashboard
2. Dashboard shows:
   - "Create New Video" button (prominent)
   - Project cards: title, thumbnail (first frame or placeholder), status (draft / rendering / completed / failed), created date, duration
   - Empty state: "No projects yet. Create your first explainer video."
3. Clicking a project:
   - If draft → opens storyboard review
   - If completed → opens preview/export screen
   - If failed → shows error + "Retry" button
   - If rendering → shows live status page
4. User can delete a project (soft delete; 30-day retention before permanent removal)

**Edge cases:**
- User has 50+ projects → pagination or infinite scroll (V1: simple list, paginated at 20)
- Project thumbnail missing → generic video placeholder
- Concurrent edits on same project from two tabs → last write wins; toast notification: "This project was updated elsewhere"

---

### Flow E: Instagram Connection & Publishing

1. On preview screen, user clicks "Connect Instagram"
2. OAuth redirect to Meta/Instagram login → user grants permissions (`instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_manage_posts`)
3. Redirect back to app with access token → stored encrypted
4. System fetches user's Instagram Business/Creator accounts → user selects one
5. User clicks "Publish Now" or "Schedule":
   - Publish now: upload video + caption to Instagram immediately
   - Schedule: pick date/time → system queues publish job
6. System posts to Instagram Graph API → returns media ID
7. App shows confirmation: "Published to @username" or "Scheduled for [date]"

**Edge cases:**
- User has a personal (non-Business/Creator) Instagram account → error: "Please switch to a Professional or Creator account in Instagram settings to connect."
- Token expired (60-day limit) → publish fails → prompt user to reconnect
- Instagram rate limit hit → queue publish, retry with backoff, notify user if delayed > 1 hour
- Video violates Instagram community guidelines → post rejected by Instagram; app shows: "Instagram rejected this video. Please review their content policies."
- Caption too long (> 2,200 chars) → truncate or warn user before publish
- Scheduled publish fails at scheduled time → retry up to 3×, then notify user: "Scheduled post failed. Please re-publish manually."

---

## 7. Feature Requirements

### Feature 1: Account & Dashboard

| ID | Requirement |
|----|-------------|
| 1.1 | User can sign up with email + password |
| 1.2 | User can sign in and sign out |
| 1.3 | User sees a list of their projects with status and thumbnails |
| 1.4 | User can create a new project from the dashboard |
| 1.5 | Drafts autosave and persist across sessions |
| 1.6 | User can delete a project |

**Acceptance criteria:** A new user can sign up, land on an empty dashboard, and see a "Create New Video" button within 3 clicks.

---

### Feature 2: AI Idea Planning

| ID | Requirement |
|----|-------------|
| 2.1 | User enters a topic in a free-text field |
| 2.2 | User can optionally paste notes or a URL |
| 2.3 | System sends topic to AI (Gemini) to generate script + scene plan |
| 2.4 | AI output targets 60–90 seconds of content |
| 2.5 | System validates minimum input length (3 characters) |

**Acceptance criteria:** Entering "How vaccines work" returns a script with 4–7 scenes and a total estimated duration between 60–90 seconds.

---

### Feature 3: Combined Script & Storyboard

| ID | Requirement |
|----|-------------|
| 3.1 | User sees script text and scene-by-scene visual plans on one screen |
| 3.2 | Each scene shows: narration text, visual description, animation cue, estimated duration |
| 3.3 | User can play a voice preview of the full narration |
| 3.4 | User can approve or request revisions |
| 3.5 | Approved script + storyboard are locked as an immutable version |

**Acceptance criteria:** On the review screen, the user can scroll through all scenes, hear the voiceover, and click one button to proceed to rendering.

---

### Feature 4: Conversational Revisions

| ID | Requirement |
|----|-------------|
| 4.1 | User types a revision request in plain language |
| 4.2 | System revises script + scene plan via AI |
| 4.3 | Revised output remains within 60–90 seconds |
| 4.4 | User sees updated voice preview and captions |
| 4.5 | User can revert to previous version (last 3) |

**Acceptance criteria:** Requesting "make it shorter" on a 90-second script returns a revised script estimated at 60–80 seconds.

---

### Feature 5: Motion-Graphics Generation

| ID | Requirement |
|----|-------------|
| 5.1 | Animation engine is Remotion-based |
| 5.2 | Limited component library at launch: diagrams, arrows, labels, comparisons, timelines, illustrations, animated text |
| 5.3 | AI scene plan maps to specific Remotion components |
| 5.4 | Output is educational explainer style (not photorealistic AI video) |
| 5.5 | Vertical 9:16 aspect ratio, 1080p (1920×1080) |

**Acceptance criteria:** A scene plan describing "show the water cycle with arrows" renders as animated arrows and labeled diagrams, not as a generic AI-generated video clip.

---

### Feature 6: AI Voiceover + Synchronization

| ID | Requirement |
|----|-------------|
| 6.1 | Narration generated via ElevenLabs API |
| 6.2 | Character-level timestamps returned by ElevenLabs |
| 6.3 | Timestamps grouped into words → caption phrases → animation cues |
| 6.4 | Animations and captions sync to narration on the same Remotion timeline |
| 6.5 | System measures final narration length and adjusts pacing to stay within 60–90 seconds |

**Acceptance criteria:** When narration says "evaporates," the corresponding visual element animates at the same second, and the caption "evaporates" appears on screen simultaneously.

---

### Feature 7: Automatic Captions

| ID | Requirement |
|----|-------------|
| 7.1 | Captions auto-generated from ElevenLabs word-level timestamps |
| 7.2 | Captions displayed synced to video in preview |
| 7.3 | User can edit caption text inline before export |
| 7.4 | Caption edits update the sidecar file (SRT/VTT) and on-screen display |
| 7.5 | Full re-render available if user wants caption timing changes baked into video |

**Acceptance criteria:** User can fix a mis-transcribed word in the preview screen, and the corrected word appears at the correct timestamp when played back.

---

### Feature 8: Video Preview & Export

| ID | Requirement |
|----|-------------|
| 8.1 | User previews finished video in-app |
| 8.2 | User downloads vertical 1080p MP4 |
| 8.3 | Download includes captions burned in (or sidecar SRT optional) |
| 8.4 | File naming: `[project-title]_[date].mp4` |

**Acceptance criteria:** Clicking "Download" initiates a browser download of a playable MP4 file, 9:16, 1080p, 60–90 seconds long.

---

### Feature 9: Instagram Connection & Publishing

| ID | Requirement |
|----|-------------|
| 9.1 | User connects Instagram Business/Creator account via OAuth |
| 9.2 | System stores access token securely (encrypted at rest) |
| 9.3 | User can publish an approved video immediately |
| 9.4 | User can schedule a video for a future date/time |
| 9.5 | System shows publish status (posted / scheduled / failed) |

**Acceptance criteria:** A connected user can publish a rendered video to their Instagram account and see confirmation within the app.

---

### Feature 10: Reliability — Autosave, Status, Retries

| ID | Requirement |
|----|-------------|
| 10.1 | Draft autosave every 30 seconds and on page blur |
| 10.2 | Generation status shown: queued → rendering → ready / failed |
| 10.3 | Failed render jobs auto-retry up to 2× |
| 10.4 | User can manually retry a failed job |
| 10.5 | User receives clear error messages when something fails |

**Acceptance criteria:** If a render fails once, the system retries automatically. If it fails twice, the user sees "Render failed. Retry?" with a button.

---

## 8. Technical Architecture (Recommended)

### 8.1 Stack Recommendation

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | React / Next.js | Fast iteration, good video preview handling |
| Backend | Node.js / Python (FastAPI) | Orchestrate AI + render jobs |
| Script/Storyboard AI | Google Gemini | Strong text generation, good free tier for experimentation |
| Voiceover | ElevenLabs | Character-level timestamps, high-quality voices |
| Animation/Render | Remotion | Deterministic code-driven motion graphics |
| Storage | AWS S3 / Cloudflare R2 | Video assets, audio, rendered MP4s |
| Job Queue | BullMQ (Redis) or Celery | Render jobs are long-running; need async processing |
| Database | PostgreSQL | Users, projects, scripts, scenes, jobs |
| Auth | NextAuth / Clerk / Supabase Auth | Email + OAuth |
| Instagram | Instagram Graph API | Publishing and scheduling |

### 8.2 High-Level Data Flow

```
User Input (Topic)
    ↓
Gemini (Script + Scene Plan)
    ↓
User Review & Approval
    ↓
ElevenLabs (Narration + Word Timestamps)
    ↓
Timestamp Mapper (Words → Captions → Animation Cues)
    ↓
Remotion Render (Scene Plan + Audio + Cues → MP4)
    ↓
S3 Storage + CDN
    ↓
User Download / Instagram Publish
```

---

## 9. Animation Engine (Remotion) — Detailed

### 9.1 Philosophy

Remotion is a rendering framework, not an autonomous video AI. We build React components that animate based on data. The AI generates a **scene plan** (structured JSON), and our code turns that plan into a Remotion composition.

### 9.2 Starting Component Library (V1)

| Component | Purpose | Example Use |
|-----------|---------|-------------|
| `AnimatedText` | Text that fades/slides in synced to narration | Key terms appearing as spoken |
| `Diagram` | Boxes and arrows for processes | Water cycle, food chain |
| `Timeline` | Horizontal sequence of events | History explainer, steps |
| `Comparison` | Side-by-side two-column layout | Pros/cons, before/after |
| `Label` | Callout pointing to a diagram element | Labeling parts of a cell |
| `IconRow` | Horizontal icons with staggered animation | List of features, ingredients |
| `NumberCounter` | Counting up to a statistic | "70% of the Earth is water" |
| `Illustration` | SVG-based scene illustration | Placeholder scene background |

### 9.3 Scene Plan → Animation Mapping (Example)

**Narration:** "Water evaporates when it gets hot enough."

**AI Scene Plan (JSON):**
```json
{
  "sceneId": "scene-2",
  "narration": "Water evaporates when it gets hot enough.",
  "durationSeconds": 8,
  "visuals": [
    {
      "component": "Illustration",
      "props": { "scene": "pot-of-water", "heat": "rising" },
      "startAt": 0,
      "endAt": 3
    },
    {
      "component": "AnimatedText",
      "props": { "text": "Water evaporates", "animate": "fadeIn" },
      "startAt": 2,
      "endAt": 5
    },
    {
      "component": "Diagram",
      "props": { "type": "arrows", "from": "pot", "to": "cloud", "label": "vapor" },
      "startAt": 4,
      "endAt": 8
    }
  ],
  "caption": "Water evaporates when it gets hot enough.",
  "captionStart": 0,
  "captionEnd": 8
}
```

**Remotion composition:** A 9:16 canvas. At t=0, show pot illustration. At t=2, fade in "Water evaporates." At t=4, animate arrow from pot to cloud with "vapor" label. Audio plays underneath; captions track the same timeline.

### 9.4 Expansion Path

As we learn which topics creators request, we add components: `Chart`, `Map`, `Character`, `Equation`, `ProcessCycle`, etc.

---

## 10. Synchronization Pipeline (Detailed)

1. **Script generation** — Gemini outputs scene-by-scene narration with estimated durations.
2. **Approval** — User locks the script.
3. **Voice generation** — ElevenLabs generates full MP3 + `alignment` data (character-level start/end offsets).
4. **Timestamp grouping** — Backend groups character offsets into words, then into readable caption phrases (~3–6 words per phrase, max 2 lines).
5. **Animation cue mapping** — Each caption phrase is assigned to the scene/visual that should be active during that time range. If a phrase spans a scene boundary, the system splits it or extends the scene slightly.
6. **Timeline assembly** — Remotion composition receives:
   - Audio file
   - Caption entries with start/end times
   - Animation instructions with start/end times
7. **Render** — Remotion outputs a single MP4 with audio, captions burned in (or sidecar), and animations timed to the voiceover.
8. **Duration check** — If final video is < 60s or > 90s, system flags for script revision or pace adjustment.

---

## 11. Edge Cases & Corner Cases

### 11.1 Input & Ideation Edge Cases

| Case | Handling |
|------|----------|
| Empty topic | Inline validation; no API call |
| Topic < 3 characters | "Please enter a more specific topic" |
| Topic is a single emoji | Treat as invalid; ask for text |
| Topic is 5,000 characters | Truncate to first 1,000 or ask user to summarize |
| Topic contains profanity/hate speech | Block generation; show community guidelines message |
| Topic is a celebrity name or private individual | Avoid generating; educational only (safety) |
| User pastes a URL instead of a topic | AI attempts to summarize the URL content; if fetch fails, ask user to paste text instead |
| User submits same topic 10 times in 1 minute | Rate limit; "You're creating quickly. Please wait." |

### 11.2 AI Generation Edge Cases

| Case | Handling |
|------|----------|
| Gemini returns empty response | Retry once with same prompt; if still empty, show error |
| Gemini response is malformed JSON | Fallback: parse with lenient parser; if fails, request regeneration |
| Script exceeds 90 seconds | Auto-instruct AI: "Keep total narration under 90 seconds" and regenerate |
| Script is under 60 seconds | Auto-instruct AI: "Expand to fill 60–90 seconds" and regenerate |
| AI suggests copyrighted content (song lyrics, movie quotes) | Filter/replace with generic educational language |
| AI hallucinates facts (wrong science) | Include disclaimer in V1: "AI-generated content. Verify facts before sharing." |

### 11.3 Voiceover Edge Cases

| Case | Handling |
|------|----------|
| ElevenLabs returns audio > 90 seconds | Trim audio or request script regeneration |
| ElevenLabs returns audio < 60 seconds | Pad with ambient silence or request expansion |
| Mispronounced technical term (e.g., "photosynthesis") | Allow user to request phonetic spelling override (V1: basic text input for pronunciation hint) |
| Voice preview fails to load | Show captions only; don't block review |
| ElevenLabs API rate limited | Queue request; retry with backoff; show "Generating voiceover…" |

### 11.4 Synchronization Edge Cases

| Case | Handling |
|------|----------|
| Narration word falls between two scene boundaries | Assign word to the scene with most overlap; if split, show caption across both scenes |
| Animation duration < caption duration | Extend animation hold or add idle frame |
| Animation duration > caption duration | Trim animation or add fade-out after caption disappears |
| User edits caption text but not timing | Update text only; keep timing (may cause slight mismatch if word count changes significantly — warn user) |
| User edits caption timing | Mark as "custom timing"; optionally trigger full re-render |

### 11.5 Render Edge Cases

| Case | Handling |
|------|----------|
| Remotion component throws error | Capture error, auto-retry up to 2×, then fail job |
| Missing asset (icon, SVG) | Fail gracefully; show "We're missing an asset. Retrying…" |
| Render exceeds 10 minutes | Kill job, mark failed, notify user |
| Output MP4 is corrupted (0 bytes or unplayable) | Delete file, mark failed, offer retry |
| Concurrent renders for same user | Queue sequentially; max 2 concurrent jobs per user |
| Storage full / S3 error | Fail job; alert admin; user sees "Storage error. Try again later." |

### 11.6 Instagram Edge Cases

| Case | Handling |
|------|----------|
| User has personal Instagram (not Business/Creator) | Block connect; show instructions to switch account type |
| OAuth denied by user | Show "Connection cancelled. Try again." |
| Access token expired | On publish attempt, show "Please reconnect Instagram" |
| Instagram rate limit (API calls) | Queue publish; exponential backoff; notify if delayed > 1 hour |
| Video rejected by Instagram (copyright, guidelines) | Show Instagram's reason; allow user to edit and republish |
| Caption > 2,200 characters | Truncate with warning or block publish until shortened |
| Scheduled publish time is in the past | Publish immediately or ask user to pick future time |
| Scheduled publish fails at scheduled time | Retry 3×; then notify user and offer manual publish |

### 11.7 Export & Download Edge Cases

| Case | Handling |
|------|----------|
| Download interrupted | Provide direct S3 URL; "Download again" button |
| User closes tab during download | Download continues in browser; no server action needed |
| File too large for direct download (> 500MB) | Not expected in V1 (90s 1080p is ~50–100MB); monitor |
| User wants horizontal format | Not in V1; show "Vertical only in V1" message |

### 11.8 Dashboard & Data Edge Cases

| Case | Handling |
|------|----------|
| User deletes project while rendering | Cancel render job; delete associated files; confirm deletion |
| Two tabs editing same project | Last write wins; notify "Project was updated in another tab" |
| User logs in on new device | Drafts and projects sync via account |
| Account deletion | Anonymize user data; delete associated videos per retention policy |
| Browser crash mid-flow | On next login, show "Recover draft?" for autosaved projects |

---

## 12. Data Model (Simplified)

### 12.1 Core Entities

**User**
- id, email, password_hash, provider (email/google), instagram_token_encrypted, instagram_account_id, created_at, updated_at

**Project**
- id, user_id, title, status (draft / reviewing / rendering / completed / failed / cancelled), thumbnail_url, created_at, updated_at, aspect_ratio (fixed 9:16 in V1), target_duration_seconds

**ScriptVersion**
- id, project_id, version_number, script_text, scene_plan_json, estimated_duration_seconds, is_approved, created_at

**Scene**
- id, script_version_id, scene_index, narration_text, visual_description, animation_cue_json, duration_seconds, order_index

**Voiceover**
- id, script_version_id, elevenlabs_audio_url, elevenlabs_voice_id, duration_seconds, word_timestamps_json, created_at

**Caption**
- id, project_id, caption_text, start_time, end_time, is_user_edited, srt_url

**VideoJob**
- id, project_id, script_version_id, voiceover_id, status (queued / rendering / ready / failed / cancelled), remotion_render_id, output_url, error_message, retry_count, started_at, completed_at, duration_seconds

**InstagramConnection**
- id, user_id, instagram_user_id, instagram_account_type, access_token_encrypted, expires_at, connected_at

**PublishJob**
- id, video_job_id, instagram_connection_id, status (pending / published / scheduled / failed), scheduled_at, instagram_media_id, error_message, created_at

---

## 13. API Integration Notes

### 13.1 Gemini (Script & Storyboard)

- **Use case:** Generate script + scene plan JSON from user topic
- **Pricing:** Free tier available for selected models (check current pricing page); free-tier content may be used to improve Google's products — use sample topics during experimentation
- **V1 decision:** Start with free tier for prototyping; budget for paid API as volume grows
- **Prompting:** System instruction should enforce educational tone, 60–90 second length, JSON scene plan format, and no copyrighted content

### 13.2 ElevenLabs (Voiceover + Timestamps)

- **Use case:** Generate narration MP3 and character-level alignment data
- **Pricing:** Free plan is non-commercial (requires attribution). Starter ~$6/month before taxes for commercial use
- **V1 decision:** Use paid plan from launch if videos are commercial; otherwise add attribution disclaimer
- **Key feature:** `alignment` metadata for word-level timestamps → drives captions + animation sync

### 13.3 Remotion (Rendering)

- **Use case:** Compose MP4 from scene plan, audio, and animation cues
- **Pricing:** Free for individuals/teams up to 3. Company automation license: $0.01 per render with $100/month minimum (when applicable). Rendering compute is separate (local or cloud)
- **V1 decision:** Render locally or on modest cloud instances initially; evaluate license as volume grows

### 13.4 Instagram Graph API

- **Use case:** OAuth connect, media upload, publish/schedule
- **Requirements:** Instagram Business or Creator account; Facebook Page linked; access tokens with 60-day expiry (refreshable)
- **Rate limits:** Standard API rate limits apply; implement exponential backoff

---

## 14. UI/UX Requirements

### 14.1 Design Principles
- **One thing at a time:** Each screen has one primary action
- **No empty states without a next step:** Every empty state includes a CTA
- **Progressive disclosure:** Advanced options hidden; V1 shows only essentials
- **Status transparency:** User always knows if something is rendering, failed, or ready

### 14.2 Key Screens
1. Landing / Sign-in
2. Dashboard (project list)
3. New video: Idea input
4. Review: Script + storyboard + voice preview
5. Revision: Conversational edit box
6. Render: Status page with progress
7. Preview: Video player + captions + download + Instagram
8. Instagram connect modal
9. Project settings (minimal: rename, delete)

### 14.3 Responsive
- V1 optimized for desktop (creation flow)
- Mobile view for dashboard and preview (download/publish)
- Vertical 9:16 video is mobile-native

---

## 15. Error Handling & User Messages

| Situation | User-Facing Message |
|-----------|---------------------|
| No topic entered | "Please tell me what your video is about." |
| AI failed twice | "We're having trouble generating your storyboard. Try a different topic." |
| Render failed | "Render didn't complete. [Retry] [Contact support]" |
| Instagram token expired | "Your Instagram connection expired. [Reconnect]" |
| Video too long/short | "Your video is outside the 60–90 second range. Would you like me to adjust it?" |
| Network lost | "You appear to be offline. Your draft is saved. Reconnect to continue." |

---

## 16. Security, Privacy & Compliance

- **Authentication:** Secure password hashing (bcrypt/argon2), rate-limited login
- **Tokens:** Instagram access tokens encrypted at rest
- **Video storage:** Private S3 buckets; signed URLs for download; public only if user chooses to publish
- **AI content:** Disclaimer that videos are AI-generated; users responsible for factual accuracy
- **Age restriction:** 13+ (or per local law); no PII collected from minors
- **Data retention:** Deleted projects retained 30 days then purged; account deletion purges personal data per GDPR/CCPA where applicable

---

## 17. Success Metrics & KPIs (Post-Launch)

- **Activation:** % of sign-ups who complete one video
- **Completion:** % of started renders that reach `ready` status
- **Time-to-video:** Median minutes from "Create New Video" to download
- **Render success rate:** % of jobs successful on first attempt vs. after retries
- **Revision rate:** Average number of conversational revisions per project (indicates storyboard quality)
- **Publish rate:** % of completed videos published to Instagram vs. downloaded only

---

## 18. Open Questions & Risks

1. **Instagram in V1?** Meta OAuth and Business account requirements add significant engineering. If timeline is tight, move Instagram to V1.5 and ship V1 with download-only.
2. **Voice provider:** Listen to the same script across ElevenLabs, Gemini TTS, and OpenAI TTS before locking in. No universal "best voice" for technical terms.
3. **Remotion license cost:** At scale, $0.01/render with $100/month minimum may apply. Monitor render volume.
4. **Caption accuracy:** Word-level timestamps from ElevenLabs are good, but caption phrase segmentation needs tuning for readability.
5. **Educational accuracy:** AI may hallucinate scientific facts. Include disclaimer and allow caption correction.

---

## 19. Appendix: Sample Scene Plan → Animation Mapping

### Example: "How Compound Interest Works"

| Scene | Narration | Animation | Caption |
|-------|-----------|-----------|---------|
| 1 | "Imagine you invest $100 at 10% interest." | AnimatedText: "$100" appears. Illustration: piggy bank. | Imagine you invest $100 at 10% interest. |
| 2 | "After year one, you have $110." | NumberCounter: 100 → 110. Arrow: growth. | After year one, you have $110. |
| 3 | "In year two, you earn 10% on $110, not just $100." | Diagram: two arrows, one from original $100, one from $10 interest. | In year two, you earn 10% on $110, not just $100. |
| 4 | "That's compound interest — interest on interest." | AnimatedText: "Interest on interest" bold label. Comparison: simple vs compound. | That's compound interest — interest on interest. |
| 5 | "Over time, the growth accelerates." | Timeline: curve getting steeper. Illustration: snowball. | Over time, the growth accelerates. |

Total: ~60 seconds.

---

**End of PRD V1**

Next steps: review with engineering, confirm tech stack, build prototype with Gemini + ElevenLabs + Remotion on three sample explainers before locking final architecture.