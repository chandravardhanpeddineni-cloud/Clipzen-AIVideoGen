# PRD: Clipzen (V1)

**Product:** Clipzen  
**Version:** 1.0 (Internal MVP)  
**Status:** Draft — for engineering kickoff  
**Owner:** Product  
**Target Users:** Internal team members only (approved team members)  
**Target Launch:** V1 Internal MVP (no public launch, no billing, no dedicated backup system)

---

## 1. Document Overview

This PRD defines the first version of **Clipzen**, an internal AI-powered explainer video creation tool. Clipzen helps team members go from a raw idea to a finished 60–90 second educational explainer video in as few steps as possible, with AI handling scriptwriting, storyboarding, motion-graphics animation, voiceover, captioning, and rendering.

The V1 philosophy is **radical simplicity**: the user gives an idea, reviews one AI-generated package (script + storyboard + voiceover plan), optionally revises with plain language, hits render, and downloads a vertical MP4. There is no timeline editor, no manual scene editor, no branding kit, and no usage billing in V1.

This is an **internal tool**, not a public SaaS. Public-launch requirements, billing concerns, and a dedicated backup system are out of scope. Autosave, stored projects, and retry/regenerate actions are retained so testing remains practical.

---

## 2. Product Vision

**Vision statement:**  
Any team member should be able to create a polished, publication-ready educational explainer video from a single idea in under five minutes, without needing video editing, animation, or voiceover skills.

**Core value proposition:**  
Idea → Review → Render → Publish. Four steps. AI does the rest.

**Primary use cases (V1):**
- A team member turns a concept into a 60–90 second explainer for Instagram Reels / TikTok / YouTube Shorts.
- An educator on the team converts a lesson topic into a visual explainer with synced narration and captions.
- A brand marketer on the team produces a simple product or concept explainer for social distribution.

---

## 3. Goals & Success Metrics (V1)

| Goal | Success Metric (V1) |
|------|---------------------|
| Ship a working internal MVP | One team member can create, render, and download a video without human intervention |
| Keep creation flow to 4 steps | Average clicks from "new project" to "download MP4" ≤ 12 |
| Deliver videos within target length | 85% of generated videos fall between 60–90 seconds |
| Reliable rendering | ≥ 90% of render jobs complete successfully on first or retry attempt |
| Caption accuracy | ≥ 95% of caption text matches the generated narration (editable by user) |

---

## 4. Target Audience & Personas

### Persona 1 — The Creator (Priya, 24)
- Internal team member making short-form educational content for Instagram and TikTok
- Not a video editor
- Needs: fast ideation, ready-to-post vertical video, captions included
- Pain point: spending 3+ hours scripting, storyboarding, and animating one 60-second video

### Persona 2 — The Educator (Mr. Alvarez, 38)
- Internal team member making lesson explainers
- Needs: accurate diagrams, clear narration, readable captions, simple export
- Pain point: existing animation tools are too slow

### Persona 3 — The Brand Marketer (Jordan, 29)
- Internal team member making product explainers
- Needs: fast turnaround, one-click social publish to their own Instagram
- Pain point: hiring freelancers for every 60-second explainer is expensive and slow

---

## 5. Scope

### 5.1 In Scope (V1 — Internal)

1. **Account & dashboard** — sign-in via Better Auth (restricted to approved team members), private project list, drafts, completed videos
2. **AI idea planning** — text input for topic, optional notes/URL paste, AI brainstorming suggestions
3. **Combined script & storyboard** — AI generates scene-by-scene narration and visual plans; user reviews together on one screen
4. **Conversational revisions** — plain-language change requests (e.g., "make it shorter," "add more detail") within the 60–90 second range
5. **Motion-graphics generation** — animated text, shapes, icons, illustrations, diagrams rendered via Remotion component library
6. **AI voiceover + synchronization** — ElevenLabs narration with character-level timestamps mapped to animation cues and captions
7. **Automatic captions** — synced captions with inline text correction before export
8. **Video preview & export** — in-app preview and download of vertical 1080p MP4
9. **Instagram connection & publishing** — each team member connects their own Instagram professional account via Meta OAuth; publish or schedule approved video
10. **Reliability** — autosave drafts, generation status indicators, retry failed jobs

### 5.2 Out of Scope (V1)

- Public sign-up / public launch
- Billing, credits, or usage metering
- Dedicated backup system (beyond normal database persistence)
- Branding controls (custom logos, brand colors, fonts)
- Manual timeline editor or scene reordering
- Talking-head / avatar videos
- Horizontal (16:9) or square (1:1) aspect ratios (vertical 9:16 only)
- Multi-user shared project libraries or complex permissions
- Analytics beyond basic render success/failure
- Direct YouTube/TikTok publishing (Instagram only in V1)
- Shared Instagram account publishing

---

## 6. User Flows

### Flow A: Onboarding & Account Creation (Internal)

1. Team member lands on Clipzen login page.
2. Sign-in via Better Auth (email/password or OAuth). Access is restricted to approved team members only.
3. Post-sign-in redirect: personal dashboard with "Create New Video" CTA.
4. System creates user profile and private project library.

**Edge cases:**
- Unapproved email attempts sign-in → show "Access not granted. Contact an admin."
- Sign-in fails → show error, allow retry
- User closes tab during sign-in → no partial session; auth cookie cleared

---

### Flow B: Create New Video (Core Flow)

**Step 1 — Idea Input**
1. User clicks "Create New Video" on dashboard.
2. Modal/page opens with:
   - Large text area: "What's your video about?" (placeholder: e.g., "How vaccines work" or "Compound interest explained")
   - Optional: "Add notes or paste a link" (small text area)
   - Primary button: "Generate Storyboard"
3. User enters a topic (minimum 3 characters) and clicks Generate.
4. Frontend calls AI service (Gemini 3.8 Flash) to generate:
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
   - Voice preview (audio player with ElevenLabs sample narration in the user's saved voice preference)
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
   - Calls ElevenLabs (Eleven Multilingual v2) to generate full narration audio + character-level timestamps
   - Converts timestamps → word groups → caption phrases + animation cues
   - Dispatches Remotion render job (via Inngest) with scene plan + audio file + animation cues
   - Creates video job record with status: `queued`
3. User sees rendering page:
   - Status: "Preparing animation…" → "Rendering scene 1 of 6…" → "Encoding video…"
   - Estimated time remaining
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
- Download interrupted → provide direct link; "Download again" button
- User edits captions → caption text edits update the SRT/VTT sidecar but do not trigger full re-render unless user requests it. Full re-render option available.

---

### Flow C: Conversational Revisions

At any point before final export, user can request changes.

1. User types revision request in plain language (e.g., "make it shorter," "explain step 2 in more detail," "change the voice to sound more energetic")
2. System sends current script + revision instruction to AI (Gemini 3.8 Flash)
3. AI returns revised script + updated scene plan
4. System re-renders voice preview and captions
5. User reviews again → approve or revise again
6. Revision counter increments; after approved, flows to Step 3 (Generate Video)

**Constraints:**
- Length must remain 60–90 seconds. If user asks "make it 2 minutes," system responds: "Clipzen videos are 60–90 seconds. I can make it more detailed within that range."
- Revision history kept; user can revert to previous version (V1: last 3 versions only)

**Edge cases:**
- Revision request is nonsensical or unrelated → AI returns: "I'm not sure how to apply that. Try asking me to make it shorter, add detail, or change the tone."
- AI revision breaks scene count or timing → system validates before showing to user; if invalid, auto-retry with stricter prompt
- Rapid successive revisions → rate limit: max 10 revisions per project per hour

---

### Flow D: Dashboard & Private Projects

1. User logs in → lands on **personal** dashboard
2. Dashboard shows:
   - "Create New Video" button (prominent)
   - **Private** project cards: title, thumbnail, status (draft / rendering / completed / failed), created date, duration
   - Empty state: "No projects yet. Create your first explainer video."
3. Clicking a project:
   - If draft → opens storyboard review
   - If completed → opens preview/export screen
   - If failed → shows error + "Retry" button
   - If rendering → shows live status page
4. User can delete their own project (soft delete; 30-day retention before permanent removal)

**Key rule:** Each person sees and edits only their own projects. No shared project library, no cross-user editing, no complex permissions system.

**Edge cases:**
- User has 50+ projects → pagination (20 per page)
- Project thumbnail missing → generic video placeholder
- Concurrent edits on same project from two tabs → last write wins; toast notification: "This project was updated elsewhere"
- User tries to access another user's project via URL → 404 / access denied

---

### Flow E: Instagram Connection & Publishing (Per-User Account)

1. On preview screen, user clicks "Connect Instagram"
2. Meta opens authorization screen (Instagram Login route)
3. User authorizes **their own** eligible Instagram professional account
4. Redirect back to Clipzen with access token → stored encrypted
5. System displays the connected destination account (@username)
6. User clicks "Publish Now" or "Schedule":
   - Publish now: upload video + caption to their Instagram immediately
   - Schedule: pick date/time → system queues publish job via Inngest
7. System posts to Instagram Graph API → returns media ID
8. App shows confirmation: "Published to @username" or "Scheduled for [date]"

**Key rule:** Each person connects their own Instagram account. No shared team account.

**Edge cases:**
- User has a personal (non-Business/Creator) Instagram account → error: "Please switch to a Professional or Creator account in Instagram settings to connect."
- Token expired (60-day limit) → publish fails → prompt user to reconnect
- Instagram rate limit hit → queue publish, retry with backoff, notify user if delayed > 1 hour
- Video violates Instagram community guidelines → post rejected by Instagram; app shows: "Instagram rejected this video. Please review their content policies."
- Caption too long (> 2,200 chars) → truncate or warn user before publish
- Scheduled publish fails at scheduled time → retry up to 3×, then notify user: "Scheduled post failed. Please re-publish manually."
- User revokes Instagram access on Meta's side → app detects token error on next publish attempt and prompts reconnect

---

## 7. Feature Requirements

### Feature 1: Account & Dashboard (Internal)

| ID | Requirement |
|----|-------------|
| 1.1 | Team member signs in via Better Auth (approved members only) |
| 1.2 | User sees a list of **their own** projects with status and thumbnails |
| 1.3 | User can create a new project from the dashboard |
| 1.4 | Drafts autosave and persist across sessions |
| 1.5 | User can delete their own project |

**Acceptance criteria:** An approved team member can sign in, land on a private dashboard, and see a "Create New Video" button within 3 clicks. Another team member's projects are not visible.

---

### Feature 2: AI Idea Planning

| ID | Requirement |
|----|-------------|
| 2.1 | User enters a topic in a free-text field |
| 2.2 | User can optionally paste notes or a URL |
| 2.3 | System sends topic to AI (Gemini 3.8 Flash) to generate script + scene plan |
| 2.4 | AI output targets 60–90 seconds of content |
| 2.5 | System validates minimum input length (3 characters) |

**Acceptance criteria:** Entering "How vaccines work" returns a script with 4–7 scenes and a total estimated duration between 60–90 seconds.

---

### Feature 3: Combined Script & Storyboard

| ID | Requirement |
|----|-------------|
| 3.1 | User sees script text and scene-by-scene visual plans on one screen |
| 3.2 | Each scene shows: narration text, visual description, animation cue, estimated duration |
| 3.3 | User can play a voice preview of the full narration in their saved voice |
| 3.4 | User can approve or request revisions |
| 3.5 | Approved script + storyboard are locked as an immutable version |

**Acceptance criteria:** On the review screen, the user can scroll through all scenes, hear the voiceover, and click one button to proceed to rendering.

---

### Feature 4: Voice Selection & Preferences

| ID | Requirement |
|----|-------------|
| 4.1 | On the idea screen, user chooses between two voices: Indian English — Male, Indian English — Female |
| 4.2 | Each voice option has a short audio preview |
| 4.3 | System remembers the user's last selection and defaults to it on future projects |
| 4.4 | Voice selection is applied to the ElevenLabs narration generation |

**Acceptance criteria:** User selects "Indian English — Female," hears a preview, and all subsequent videos default to that voice unless changed.

---

### Feature 5: Conversational Revisions

| ID | Requirement |
|----|-------------|
| 5.1 | User types a revision request in plain language |
| 5.2 | System revises script + scene plan via AI |
| 5.3 | Revised output remains within 60–90 seconds |
| 5.4 | User sees updated voice preview and captions |
| 5.5 | User can revert to previous version (last 3) |

**Acceptance criteria:** Requesting "make it shorter" on a 90-second script returns a revised script estimated at 60–80 seconds.

---

### Feature 6: Motion-Graphics Generation

| ID | Requirement |
|----|-------------|
| 6.1 | Animation engine is Remotion-based |
| 6.2 | Minimal editorial component library at launch: diagrams, arrows, labels, comparisons, timelines, illustrations, animated text |
| 6.3 | AI scene plan maps to specific Remotion components |
| 6.4 | Output is educational explainer style: light background, dark readable text, restrained accent colors, consistent icons, simple vector illustrations |
| 6.5 | One main idea per scene; short on-screen text with separate caption area |
| 6.6 | Vertical 9:16 aspect ratio, 1080p (1920×1080) |

**Acceptance criteria:** A scene plan describing "show the water cycle with arrows" renders as animated arrows and labeled diagrams, not as a generic AI-generated video clip.

---

### Feature 7: AI Voiceover + Synchronization

| ID | Requirement |
|----|-------------|
| 7.1 | Narration generated via ElevenLabs (Eleven Multilingual v2) |
| 7.2 | Character-level timestamps returned by ElevenLabs |
| 7.3 | Timestamps grouped into words → caption phrases → animation cues |
| 7.4 | Animations and captions sync to narration on the same Remotion timeline |
| 7.5 | System measures final narration length and adjusts pacing to stay within 60–90 seconds |
| 7.6 | Indian-accented English narration via selected voice |

**Acceptance criteria:** When narration says "evaporates," the corresponding visual element animates at the same second, and the caption "evaporates" appears on screen simultaneously.

---

### Feature 8: Automatic Captions

| ID | Requirement |
|----|-------------|
| 8.1 | Captions auto-generated from ElevenLabs word-level timestamps |
| 8.2 | Captions displayed synced to video in preview |
| 8.3 | User can edit caption text inline before export |
| 8.4 | Caption edits update the sidecar file (SRT/VTT) and on-screen display |
| 8.5 | Full re-render available if user wants caption timing changes baked into video |

**Acceptance criteria:** User can fix a mis-transcribed word in the preview screen, and the corrected word appears at the correct timestamp when played back.

---

### Feature 9: Video Preview & Export

| ID | Requirement |
|----|-------------|
| 9.1 | User previews finished video in-app |
| 9.2 | User downloads vertical 1080p MP4 |
| 9.3 | Download includes captions burned in (or sidecar SRT optional) |
| 9.4 | File naming: `[project-title]_[date].mp4` |

**Acceptance criteria:** Clicking "Download" initiates a browser download of a playable MP4 file, 9:16, 1080p, 60–90 seconds long.

---

### Feature 10: Instagram Connection & Publishing (Per-User)

| ID | Requirement |
|----|-------------|
| 10.1 | User connects their own Instagram professional account via Meta OAuth |
| 10.2 | System stores access token securely (encrypted at rest) |
| 10.3 | User can publish an approved video immediately to their own account |
| 10.4 | User can schedule a video for a future date/time to their own account |
| 10.5 | System shows publish status (posted / scheduled / failed) |

**Acceptance criteria:** A connected user can publish a rendered video to their own Instagram account and see confirmation within the app.

---

### Feature 11: Reliability — Autosave, Status, Retries

| ID | Requirement |
|----|-------------|
| 11.1 | Draft autosave every 30 seconds and on page blur |
| 11.2 | Generation status shown: queued → rendering → ready / failed |
| 11.3 | Failed render jobs auto-retry up to 2× |
| 11.4 | User can manually retry a failed job |
| 11.5 | User receives clear error messages when something fails |

**Acceptance criteria:** If a render fails once, the system retries automatically. If it fails twice, the user sees "Render failed. Retry?" with a button.

---

## 8. Technical Architecture (V1 Internal)

### 8.1 Stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Web app & backend | Next.js, TypeScript, Node.js runtime | Unified full-stack framework |
| Authentication | Better Auth | Next.js + MongoDB integration; restricted to approved team members |
| Database | MongoDB Atlas | Flexible schema for scripts, scenes, jobs, and media metadata |
| Video, audio, asset storage | Cloudinary | Media storage and delivery |
| Rendered MP4 storage | Cloudflare R2 | Output video storage from Remotion renders |
| Web hosting | Vercel | Frontend + backend hosting |
| Background workflows | Inngest | Durable background workflows for Next.js, including retryable steps |
| Animation & rendering | Remotion | Deterministic code-driven motion graphics |
| Hosted rendering | Vercel Sandbox | Remotion rendering inside sandboxed environments |

### 8.2 Hosting vs. Rendering Separation

Hosting the website and rendering videos are separate workloads. Remotion supports rendering inside Vercel Sandbox. Completed output is uploaded to R2. Benchmark rendering time and cost before committing to this permanently.

### 8.3 High-Level Data Flow

```
User Input (Topic)
    ↓
Gemini 3.8 Flash (Script + Scene Plan)
    ↓
User Review & Approval (private project)
    ↓
ElevenLabs Eleven Multilingual v2 (Narration + Word Timestamps)
    ↓
Timestamp Mapper (Words → Captions → Animation Cues)
    ↓
Remotion Render (via Inngest + Vercel Sandbox)
    ↓
R2 Storage (rendered MP4)
    ↓
Cloudinary (audio/assets)
    ↓
User Download / Instagram Publish (per-user account)
```

---

## 9. Animation Engine (Remotion) — Detailed

### 9.1 Philosophy

Remotion is a rendering framework, not an autonomous video AI. We build React components that animate based on data. The AI generates a **scene plan** (structured JSON), and our code turns that plan into a Remotion composition.

### 9.2 Visual Direction — Minimal Editorial Motion Graphics

- Light background, dark readable text, restrained accent colors
- Consistent icons and simple vector illustrations
- Diagrams, arrows, labels, and step-by-step reveals
- One main idea per scene
- Short on-screen text, with a separate area for captions
- Motion that directs attention to what the narration is explaining

**Example:** An explanation of how the internet works could progressively connect a phone, router, and server, with packets moving along the connections. Built using reusable Remotion components.

### 9.3 Starting Component Library (V1)

| Component | Purpose | Example Use |
|-----------|---------|-------------|
| `AnimatedText` | Text that fades/slides in synced to narration | Key terms appearing as spoken |
| `Diagram` | Boxes and arrows for processes | Water cycle, food chain, internet connections |
| `Timeline` | Horizontal sequence of events | History explainer, steps |
| `Comparison` | Side-by-side two-column layout | Pros/cons, before/after |
| `Label` | Callout pointing to a diagram element | Labeling parts of a cell |
| `IconRow` | Horizontal icons with staggered animation | List of features, ingredients |
| `NumberCounter` | Counting up to a statistic | "70% of the Earth is water" |
| `Illustration` | SVG-based scene illustration | Placeholder scene background |

### 9.4 Scene Plan → Animation Mapping (Example)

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

### 9.5 Expansion Path

As we learn which topics team members request, we add components: `Chart`, `Map`, `Character`, `Equation`, `ProcessCycle`, etc.

---

## 10. Synchronization Pipeline (Detailed)

1. **Script generation** — Gemini 3.8 Flash outputs scene-by-scene narration with estimated durations.
2. **Approval** — User locks the script.
3. **Voice generation** — ElevenLabs (Eleven Multilingual v2) generates full MP3 + `alignment` data (character-level start/end offsets) using the user's selected Indian English voice.
4. **Timestamp grouping** — Backend groups character offsets into words, then into readable caption phrases (~3–6 words per phrase, max 2 lines).
5. **Animation cue mapping** — Each caption phrase is assigned to the scene/visual that should be active during that time range. If a phrase spans a scene boundary, the system splits it or extends the scene slightly.
6. **Timeline assembly** — Remotion composition receives:
   - Audio file
   - Caption entries with start/end times
   - Animation instructions with start/end times
7. **Render** — Remotion outputs a single MP4 with audio, captions burned in (or sidecar), and animations timed to the voiceover.
8. **Duration check** — If final video is < 60s or > 90s, system flags for script revision or pace adjustment.

### Model Notes

| Purpose | Recommendation | Reason |
|---------|---------------|--------|
| Ideas, narration, storyboard, revisions | Gemini 3.8 Flash | Stable, recommended by Google for new projects; starting candidate subject to testing |
| Narration | Eleven Multilingual v2 | ElevenLabs' most stable option for longer generations; good fit for consistent educational narration |
| Voice comparison during testing | Eleven v3 | Worth auditioning for delivery quality, but expressiveness alone should not determine choice |

The Indian accent comes primarily from the selected voice, so the voice and model need to be evaluated together.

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
| Selected voice not available | Fall back to the other Indian English voice; notify user |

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
| Storage full / R2 or Cloudinary error | Fail job; alert admin; user sees "Storage error. Try again later." |

### 11.6 Instagram Edge Cases (Per-User Account)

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
| User revokes access on Meta side | Detect token error on next publish; prompt reconnect |

### 11.7 Export & Download Edge Cases

| Case | Handling |
|------|----------|
| Download interrupted | Provide direct R2 URL; "Download again" button |
| User closes tab during download | Download continues in browser; no server action needed |
| File too large for direct download (> 500MB) | Not expected in V1 (90s 1080p is ~50–100MB); monitor |

### 11.8 Dashboard & Data Edge Cases (Private Projects)

| Case | Handling |
|------|----------|
| User deletes project while rendering | Cancel render job; delete associated files; confirm deletion |
| Two tabs editing same project | Last write wins; notify "Project was updated in another tab" |
| User logs in on new device | Drafts and projects sync via account |
| Account deletion | Anonymize user data; delete associated videos per retention policy |
| Browser crash mid-flow | On next login, show "Recover draft?" for autosaved projects |
| User accesses another user's project ID | Return 404 / access denied; projects are private |

---

## 12. Data Model (MongoDB Atlas)

### 12.1 Core Collections

**users**
- `_id`, `email`, `passwordHash`, `provider`, `name`, `voicePreference` ("indian-male" / "indian-female"), `instagramConnectionId`, `createdAt`, `updatedAt`, `isApproved` (boolean)

**projects**
- `_id`, `userId` (owner, private), `title`, `status` (draft / reviewing / rendering / completed / failed / cancelled), `thumbnailUrl`, `createdAt`, `updatedAt`, `aspectRatio` ("9:16"), `targetDurationSeconds`

**scriptVersions**
- `_id`, `projectId`, `versionNumber`, `scriptText`, `scenePlanJson`, `estimatedDurationSeconds`, `isApproved`, `createdAt`

**scenes**
- `_id`, `scriptVersionId`, `sceneIndex`, `narrationText`, `visualDescription`, `animationCueJson`, `durationSeconds`, `orderIndex`

**voiceovers**
- `_id`, `scriptVersionId`, `elevenlabsAudioUrl`, `elevenlabsVoiceId`, `durationSeconds`, `wordTimestampsJson`, `createdAt`

**captions**
- `_id`, `projectId`, `captionText`, `startTime`, `endTime`, `isUserEdited`, `srtUrl`

**videoJobs**
- `_id`, `projectId`, `scriptVersionId`, `voiceoverId`, `status` (queued / rendering / ready / failed / cancelled), `remotionRenderId`, `outputUrl` (R2), `errorMessage`, `retryCount`, `startedAt`, `completedAt`, `durationSeconds`

**instagramConnections**
- `_id`, `userId`, `instagramUserId`, `instagramUsername`, `instagramAccountType`, `accessTokenEncrypted`, `expiresAt`, `connectedAt`

**publishJobs**
- `_id`, `videoJobId`, `instagramConnectionId`, `status` (pending / published / scheduled / failed), `scheduledAt`, `instagramMediaId`, `errorMessage`, `createdAt`

### 12.2 Privacy Rule

Projects are scoped by `userId`. Queries always filter by the authenticated user's ID. No cross-user project visibility in V1.

---

## 13. API Integration Notes

### 13.1 Gemini 3.8 Flash (Script & Storyboard)

- **Use case:** Generate script + scene plan JSON from user topic
- **Pricing:** Google lists it as stable with free access for selected models; free-tier content may be used to improve Google's products — use sample topics during experimentation
- **V1 decision:** Start with free tier for prototyping; budget for paid API as volume grows
- **Prompting:** System instruction enforces educational tone, 60–90 second length, JSON scene plan format, no copyrighted content

### 13.2 ElevenLabs (Voiceover + Timestamps)

- **Use case:** Generate narration MP3 and character-level alignment data
- **Models:** Eleven Multilingual v2 (primary), Eleven v3 (audition during testing)
- **Pricing:** Free plan is non-commercial (requires attribution). Paid plans required for commercial/internal distribution
- **Key feature:** `alignment` metadata for word-level timestamps → drives captions + animation sync
- **Voice selection:** Indian English Male / Indian English Female, auditioned via ElevenLabs voice library before locking voice IDs

### 13.3 Remotion (Rendering)

- **Use case:** Compose MP4 from scene plan, audio, and animation cues
- **Pricing:** Free for individuals/teams up to 3. Company automation license: $0.01 per render with $100/month minimum (when applicable). Rendering compute is separate (Vercel Sandbox initially)
- **V1 decision:** Render via Vercel Sandbox; evaluate license as volume grows

### 13.4 Instagram Graph API

- **Use case:** OAuth connect per-user, media upload, publish/schedule
- **Requirements:** Instagram Business or Creator account; Facebook Page not strictly required for professional accounts via Instagram Login route
- **Access tokens:** 60-day expiry, refreshable; stored encrypted in MongoDB
- **Rate limits:** Standard API rate limits; implement exponential backoff

### 13.5 Cloudinary & R2

- Cloudinary: video/audio/source asset storage and delivery
- R2: rendered MP4 output storage

---

## 14. UI/UX Requirements

### 14.1 Design Principles
- **One thing at a time:** Each screen has one primary action
- **No empty states without a next step:** Every empty state includes a CTA
- **Progressive disclosure:** Advanced options hidden; V1 shows only essentials
- **Status transparency:** User always knows if something is rendering, failed, or ready
- **Private by default:** Dashboard shows only the user's own projects

### 14.2 Visual Direction
- Light background, dark readable text, restrained accent colors
- Consistent icons and simple vector illustrations
- One main idea per scene
- Short on-screen text; separate caption area
- Motion directs attention to what narration explains

### 14.3 Key Screens
1. Login (Better Auth, team members only)
2. Dashboard (private project list)
3. New video: Idea input + voice selection (Indian English Male/Female with previews)
4. Review: Script + storyboard + voice preview
5. Revision: Conversational edit box
6. Render: Status page with progress
7. Preview: Video player + captions + download + Instagram publish
8. Instagram connect modal (Meta OAuth, per-user account)
9. Project settings (minimal: rename, delete)

### 14.4 Responsive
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
| Unapproved access | "Access not granted. Contact an admin to be added to Clipzen." |
| Another user's project | "Project not found." |

---

## 16. Security, Privacy & Compliance

- **Authentication:** Better Auth; secure password hashing; rate-limited login; restricted to approved team members
- **Tokens:** Instagram access tokens encrypted at rest in MongoDB
- **Project privacy:** Each user sees only their own projects; `userId` enforced on all queries
- **Video storage:** Private buckets; signed URLs for download
- **AI content:** Disclaimer that videos are AI-generated; users responsible for factual accuracy
- **Data retention:** Deleted projects retained 30 days then purged; account deletion purges personal data
- **No credentials needed for this PRD discussion** (Meta developer app config is a setup task, not documented here)

---

## 17. Success Metrics & KPIs (Post-Launch, Internal)

- **Activation:** % of team members who complete one video
- **Completion:** % of started renders that reach `ready` status
- **Time-to-video:** Median minutes from "Create New Video" to download
- **Render success rate:** % of jobs successful on first attempt vs. after retries
- **Revision rate:** Average number of conversational revisions per project (indicates storyboard quality)
- **Publish rate:** % of completed videos published to Instagram vs. downloaded only
- **Voice preference adoption:** % of users who change the default voice

---

## 18. Open Questions & Risks

1. **Voice IDs:** Audition actual ElevenLabs Indian English voices before locking `elevenlabsVoiceId` values in code.
2. **Remotion on Vercel Sandbox:** Benchmark rendering time and cost before committing permanently.
3. **Caption accuracy:** Word-level timestamps from ElevenLabs are good, but caption phrase segmentation needs tuning for readability.
4. **Educational accuracy:** AI may hallucinate scientific facts. Include disclaimer and allow caption correction.
5. **Instagram access requirements:** Check access requirements for internal test accounts during Meta developer app setup.

---

## 19. Appendix: Sample Scene Plan → Animation Mapping

### Example: "How the Internet Works"

| Scene | Narration | Animation | Caption |
|-------|-----------|-----------|---------|
| 1 | "Your phone sends a request." | AnimatedText: phone icon appears. Illustration: smartphone. | Your phone sends a request. |
| 2 | "It travels to your router." | Arrow: phone → router. Packet animation along line. | It travels to your router. |
| 3 | "Then to a server far away." | Diagram: router → server with moving packets. | Then to a server far away. |
| 4 | "The server sends data back." | Reverse arrow animation. | The server sends data back. |
| 5 | "And your screen loads the page." | Illustration: webpage appearing on phone. | And your screen loads the page. |

Total: ~60 seconds.

---

**End of PRD V1 — Clipzen**

Next steps: confirm voice audition results, set up Better Auth with approved team members, configure Meta developer app for Instagram OAuth, and build the first Remotion component prototype.