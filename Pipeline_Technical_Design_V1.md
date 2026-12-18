# Clipzen Pipeline — Technical Design & Prototype Plan

**Product:** Clipzen  
**Version:** V1 (Internal MVP)  
**Scope:** Video render pipeline prototype  
**Status:** Draft — ready for implementation

---

## 1. Objective

Build and prove the core render pipeline:

> **Topic text → Gemini script/storyboard → ElevenLabs voice + timestamps → Remotion animation → MP4 output → Download**

No auth, no dashboard, no Instagram in this prototype. Just the pipeline, end-to-end, with a minimal CLI or API trigger.

---

## 2. Pipeline Architecture

```
┌─────────────┐      ┌──────────────┐      ┌──────────────┐
│   Input     │─────▶│   Gemini     │─────▶│  ElevenLabs  │
│  (Topic)    │      │ (Script +    │      │ (Voice +     │
│             │      │  Scene Plan) │      │  Timestamps) │
└─────────────┘      └──────────────┘      └──────────────┘
                                                      │
                                                      ▼
                                              ┌──────────────┐
                                              │ Timestamp    │
                                              │ Mapper       │
                                              │ (Words →     │
                                              │  Captions →  │
                                              │  Animation   │
                                              │  Cues)       │
                                              └──────────────┘
                                                      │
                                                      ▼
                                              ┌──────────────┐
                                              │   Remotion   │
                                              │  (Render)    │
                                              └──────────────┘
                                                      │
                                                      ▼
                                              ┌──────────────┐
                                              │   Output     │
                                              │   MP4        │
                                              └──────────────┘
```

### Stage Descriptions

| Stage | Input | Output | Owner |
|-------|-------|--------|-------|
| 1. Script & Storyboard | Topic text | Script JSON + scene plan | Gemini 3.8 Flash |
| 2. Voiceover | Script text + voice ID | MP3 + word timestamps | ElevenLabs Multilingual v2 |
| 3. Timestamp Mapping | Word timestamps + scene plan | Caption entries + animation cues | Backend logic |
| 4. Render | Scene plan + audio + cues | MP4 (1920×1080, 9:16) | Remotion |
| 5. Export | MP4 file | Download URL | R2 / local |

---

## 3. Data Structures

### 3.1 Script & Scene Plan (Gemini Output)

```typescript
interface ScenePlan {
  sceneId: string;
  sceneIndex: number;
  narrationText: string;
  visualDescription: string;
  animationCue: {
    component: "AnimatedText" | "Diagram" | "Timeline" | "Comparison" | "Label" | "IconRow" | "NumberCounter" | "Illustration";
    props: Record<string, unknown>;
    startAt: number;   // seconds within scene
    endAt: number;     // seconds within scene
  }[];
  estimatedDurationSeconds: number;
}

interface ScriptResponse {
  topic: string;
  totalDurationSeconds: number;  // 60-90
  scenes: ScenePlan[];
}
```

### 3.2 Voiceover (ElevenLabs Output)

```typescript
interface VoiceoverResult {
  audioUrl: string;           // MP3 URL
  durationSeconds: number;
  voiceId: string;
  wordTimestamps: WordTimestamp[];
}

interface WordTimestamp {
  word: string;
  start: number;   // seconds
  end: number;     // seconds
  characterStart: number;
  characterEnd: number;
}
```

### 3.3 Caption & Animation Cue Mapping

```typescript
interface CaptionEntry {
  text: string;
  startTime: number;
  endTime: number;
}

interface AnimationInstruction {
  sceneId: string;
  component: string;
  props: Record<string, unknown>;
  startTime: number;   // absolute seconds from video start
  endTime: number;
}

interface RenderInput {
  script: ScriptResponse;
  audioUrl: string;
  captions: CaptionEntry[];
  animations: AnimationInstruction[];
  voiceId: string;
}
```

### 3.4 Remotion Composition Props

```typescript
interface RemotionProps {
  audioUrl: string;
  captions: CaptionEntry[];
  animations: AnimationInstruction[];
  width: 1920;
  height: 1080;
  fps: 30;
  duration: number;
}
```

---

## 4. Stage-by-Stage Technical Details

### Stage 1 — Gemini Script Generation

**Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent`

**System prompt (draft):**
```
You are an educational explainer video scriptwriter.
Input: A topic from the user.
Output: JSON only. No markdown, no explanations.

Generate a 60-90 second explainer video script.
Each scene must have:
- sceneIndex (0-based)
- narrationText (what is spoken)
- visualDescription (what to show)
- animationCue: component + props + startAt + endAt (within scene duration)
- estimatedDurationSeconds (scene length)

Rules:
- Educational tone, clear and simple
- One main idea per scene
- Total duration 60-90 seconds
- Components: AnimatedText, Diagram, Timeline, Comparison, Label, IconRow, NumberCounter, Illustration
- Short on-screen text only
- Valid JSON, no trailing commas
```

**Prototype approach:** Call Gemini via `fetch` from a Node script. Save response to `script.json`.

---

### Stage 2 — ElevenLabs Voice Generation

**Endpoint:** `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps`

**Request:**
```json
{
  "text": "<full narration text>",
  "model_id": "eleven_multilingual_v2",
  "voice_settings": {
    "stability": 0.5,
    "similarity_boost": 0.75
  }
}
```

**Response:** MP3 audio + `alignment` data with character-level timestamps.

**Prototype approach:** Use `curl` or Node `fetch`. Save MP3 to `audio.mp3`, alignment to `timestamps.json`.

---

### Stage 3 — Timestamp Mapping (Backend Logic)

**Algorithm:**

1. Receive word timestamps from ElevenLabs.
2. Group words into caption phrases:
   - Max 6 words per phrase
   - Max 2 lines on screen
   - Break at punctuation (comma, period)
3. For each phrase, find the overlapping scene(s) from the scene plan.
4. Create `CaptionEntry` with start/end times.
5. Create `AnimationInstruction` for each scene component, mapped to absolute timeline:
   - `absoluteStart = sceneStartOffset + component.startAt`
   - `absoluteEnd = sceneStartOffset + component.endAt`
6. Output `RenderInput` JSON.

**Edge cases:**
- Phrase spans scene boundary → split phrase or extend scene slightly
- Word has no matching scene → assign to nearest scene by time overlap

---

### Stage 4 — Remotion Render

**Composition structure:**

```tsx
// Remotion composition (React)
<Composition width={1920} height={1080} fps={30} durationInFrames={duration * 30}>
  <Audio src={audioUrl} />
  <CaptionsTrack captions={captions} />
  <AnimationsTrack animations={animations} />
</Composition>
```

**Tracks:**

| Track | Responsibility |
|-------|---------------|
| Audio | Play ElevenLabs MP3 throughout |
| CaptionsTrack | Show caption text at startTime, hide at endTime |
| AnimationsTrack | Mount/unmount scene components at their absolute times |

**Component examples (V1 minimal set):**

```tsx
// AnimatedText.tsx
export const AnimatedText = ({ text, startAt, endAt, ... }) => {
  const progress = useSpring(/* ... */);
  return <div style={{ opacity: progress }}>{text}</div>;
};

// Diagram.tsx
export const Diagram = ({ type, from, to, label, ... }) => {
  // Render arrows, boxes, labels
};

// Illustration.tsx
export const Illustration = ({ scene, ... }) => {
  // SVG scene illustration
};
```

**Prototype approach:** Render locally first using `remotion render` CLI. Output to `output.mp4`.

---

### Stage 5 — Export & Storage

**Prototype (V1 local):**
- Save MP4 to `./output/` folder
- Serve via simple file download

**Production path (later):**
- Upload to Cloudflare R2
- Generate signed download URL

---

## 5. Prototype Plan (4 Steps)

### Step 1: Script Generation (Day 1)
- [ ] Set up Node.js project with `dotenv`
- [ ] Get Gemini API key
- [ ] Write `generate-script.ts` — takes topic, calls Gemini, saves `script.json`
- [ ] Test with 3 sample topics (e.g., "How vaccines work", "Compound interest", "How the internet works")
- [ ] Validate: 4-7 scenes, 60-90s total, valid JSON

**Exit criterion:** Can generate a valid script JSON from any topic input.

---

### Step 2: Voice + Timestamps (Day 2)
- [ ] Get ElevenLabs API key
- [ ] Audition Indian English voices (male/female), select 2
- [ ] Write `generate-voice.ts` — takes script text, calls ElevenLabs, saves `audio.mp3` + `timestamps.json`
- [ ] Test: audio plays, timestamps align with words
- [ ] Validate: duration within 60-90s, character-level timestamps present

**Exit criterion:** Can generate MP3 + timestamps from script text.

---

### Step 3: Mapping + Remotion Render (Day 3-4)
- [ ] Write `map-timestamps.ts` — converts word timestamps → captions + animation cues
- [ ] Scaffold minimal Remotion project
- [ ] Build 4-5 components: `AnimatedText`, `Diagram`, `Illustration`, `Label`, `NumberCounter`
- [ ] Write composition that reads `RenderInput` and renders MP4
- [ ] Test render: output plays, captions sync with audio, animations match scenes

**Exit criterion:** Can render a 60-90s MP4 from topic input with synced captions and animations.

---

### Step 4: End-to-End CLI (Day 5)
- [ ] Write `index.ts` — single command: `npx tsx index.ts --topic "How vaccines work" --voice indian-male`
- [ ] Chains all 4 stages automatically
- [ ] Outputs `output.mp4` in `./dist/`
- [ ] Test full pipeline 3x with different topics
- [ ] Document failure modes (API errors, render timeouts, missing assets)

**Exit criterion:** One command produces a downloadable MP4.

---

## 6. Recommended Project Structure

```
clipzen-pipeline/
├── package.json
├── tsconfig.json
├── .env                    # GEMINI_API_KEY, ELEVENLABS_API_KEY
├── src/
│   ├── lib/
│   │   ├── gemini.ts       # Stage 1
│   │   ├── elevenlabs.ts   # Stage 2
│   │   └── mapper.ts       # Stage 3
│   ├── remotion/
│   │   ├── components/
│   │   │   ├── AnimatedText.tsx
│   │   │   ├── Diagram.tsx
│   │   │   ├── Illustration.tsx
│   │   │   ├── Label.tsx
│   │   │   └── NumberCounter.tsx
│   │   ├── composition.tsx # Stage 4
│   │   └── render.ts       # Remotion render entrypoint
│   └── pipeline.ts         # Stage 5 - orchestrator
├── scripts/
│   └── render-video.ts     # CLI entry point
├── output/
│   └── *.mp4
└── README.md
```

---

## 7. Environment Variables

```bash
# .env
GEMINI_API_KEY=your_gemini_key
ELEVENLABS_API_KEY=your_elevenlabs_key
ELEVENLABS_VOICE_MALE=voice_id_here
ELEVENLABS_VOICE_FEMALE=voice_id_here
OUTPUT_DIR=./output
```

---

## 8. Dependencies (package.json)

```json
{
  "dependencies": {
    "remotion": "^4.0",
    "react": "^18",
    "react-dom": "^18",
    "@remotion/cli": "^4.0",
    "dotenv": "^16.0"
  },
  "devDependencies": {
    "typescript": "^5.0",
    "tsx": "^4.0"
  }
}
```

---

## 9. Testing Checklist

| Test | Pass Criteria |
|------|---------------|
| Script generation | Returns valid JSON with 4-7 scenes, 60-90s total |
| Voice generation | MP3 plays, duration matches script estimate, timestamps present |
| Timestamp mapping | Captions don't overlap incorrectly, animations align with scenes |
| Remotion render | MP4 opens in video player, no black frames, audio syncs |
| Full pipeline | One command → MP4, < 10 minutes end-to-end |
| Error handling | Missing API key → clear error, not crash |
| Topic too short | Validation error, no API call |
| Render failure | Error message, partial files cleaned up |

---

## 10. Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Gemini returns malformed JSON | Retry with stricter prompt; lenient JSON parser fallback |
| ElevenLabs audio > 90s | Truncate or request script regeneration with "keep under 90s" |
| Remotion render timeout | Benchmark locally first; increase timeout if needed |
| Voice mispronunciation | Allow phonetic override text input (V1 basic) |
| Caption timing drift | Map from ElevenLabs alignment, not estimated durations |

---

## 11. Success Criteria for Prototype

- [ ] `npx tsx scripts/render-video.ts --topic "X" --voice male` produces `output.mp4`
- [ ] Video is 60-90 seconds
- [ ] Captions appear synced to narration
- [ ] Animations change when narration moves to new concept
- [ ] Video plays in standard player (QuickTime, VLC, browser)
- [ ] Can run 3 times with different topics without manual intervention

---

## 12. After Prototype

Once the walking skeleton works, the next phase is:
1. Wrap pipeline in Next.js API routes
2. Add Better Auth + MongoDB for user/projects
3. Add dashboard UI (idea input → review → render status → download)
4. Add Instagram OAuth + publish
5. Deploy to Vercel + R2

**End of document.**