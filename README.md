# Clipzen prototype

This local prototype turns a topic into a vertical explainer video. Gemini creates a six scene plan, ElevenLabs supplies narration and timing, and Remotion renders the animated diagrams and captions to MP4.

## Run the sample

Install Node.js 22 or newer, then run `npm install` and `npm run demo`. The offline sample uses the macOS `say` voice Samantha and produces `output/clipzen-first-video.mp4`. Remotion may download its browser on first render. The sample does not use Gemini or ElevenLabs.

## Generate a topic

Copy `.env.example` to `.env.local` and fill in the Gemini and ElevenLabs API keys. The premade Liam voice is configured by default.

```sh
npm run video -- --topic "How solar panels work" --voice test --stream
```

The default output is 540 × 960 for faster previews. `--full` renders at 1080 × 1920. Each run replaces the MP4 and `output/scene-plan.json`. Narration files are stored in `public/generated/`.

The `test` voice is ElevenLabs' premade Liam (`TX3LPaxmHKxFdv7VOQHJ`). Set `ELEVENLABS_TEST_VOICE_ID` to choose another available voice. The dashboard and command-line prototype both default to Liam.

Use `--plan output/generated-plan.json` to reuse an existing script without requesting a new one from Gemini.

On macOS ARM, add `--stream` to encode frames directly when disk space is limited. The renderer uses the installed Chrome automatically, or you can set `REMOTION_BROWSER_EXECUTABLE` to a browser path.

## Project layout

- `src/pipeline.ts` generates the plan, narration and caption timing.
- `src/remotion/` contains the vertical composition and animated diagrams.
- `scripts/render-video.ts` runs the pipeline and renders the MP4.
- `src/sample.ts` contains the offline example.

Run `npm run studio` to open Remotion Studio with the sample composition. The prototype is a command line pipeline; the dashboard and publishing flow remain in the product design documents.

## Dashboard scaffold

The web workspace is separate from the command-line video prototype.

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root redirects to sign-in. The first account created becomes the workspace owner. Later member sign-ups are limited to emails in `CLIPZEN_APPROVED_EMAILS`.

The dashboard uses the API-compatible premade Liam voice by default (`TX3LPaxmHKxFdv7VOQHJ`) for narration and previews. Set `ELEVENLABS_LIAM_VOICE_ID` only if deploying with another API-compatible voice.

Dashboard MP4 renders upload to Cloudflare R2 when all required `CLOUDFLARE_R2_*` settings are present. The endpoint is derived from the account ID and the region defaults to `auto`. Playback streams from R2 through the authenticated app endpoint and supports byte ranges. Instagram uses a one-hour signed R2 URL; set `CLOUDFLARE_R2_PUBLIC_BASE_URL` only if you have explicitly enabled a public bucket/custom domain. Existing local-only videos are uploaded on demand when publishing.

```sh
npm run typecheck
npm run build
npm start
```

See [Project Status](./Project%20Status.md) for implemented features, verification evidence and the remaining roadmap.

## Git workflow

Work on `dev` and merge into `main` when the project is finalized. This checkout uses a Git hook to push the current branch to `origin` after commits and merges. For a new checkout, enable it with `git config --local core.hooksPath scripts/git-hooks`.

If a push fails, the commit remains local. Resolve the reported error and run `git push` again.

## Member accounts and local storage

Auth uses Better Auth email/password sessions. Local auth tables live in `.data/auth.sqlite`; a private `.data/auth.secret` is generated once so sessions survive restarts. Projects, media and member-specific preferences are stored under `.data/` by default. Set `CLIPZEN_DATA_DIR` to change the directory. The file store is intended for a single application process.

The first account is granted the administrator role, and existing unowned projects are assigned to that account on first sign-in. To allow additional accounts, set `CLIPZEN_APPROVED_EMAILS` to a comma-separated list of approved email addresses before sign-up. Each account can access only its own projects. The current Instagram credentials remain shared environment configuration and only the administrator can manage or publish through that connection.

For deployments, set a stable `BETTER_AUTH_SECRET` (at least 32 characters), `BETTER_AUTH_URL`, and `CLIPZEN_APPROVED_EMAILS`. Keep `.data/` persistent and private. Set `CLIPZEN_STORE=mongodb` with `MONGODB_URI` to use MongoDB-backed auth and project storage; the database must support transactions. R2 stores rendered MP4 files; narration audio and active worker files still use local storage.

## Video creation

The creation form saves drafts locally and can request a storyboard from Gemini. Voice previews use the configured Liam voice when explicitly played. Configure the provider variables in `.env.local` for live generation. Source links are passed as text context and are not fetched.

Planning currently runs in the local Next.js process. The storyboard page is a read-only preview. See [Project Status](./Project%20Status.md) for verification and remaining work.

## Local workflow and verification

The dashboard supports draft creation, storyboard review and revision, narration previews, rendering, video export and caption editing. Configure the existing Gemini and ElevenLabs variables in `.env.local` for live generation.

```sh
npm test
npm run typecheck
CLIPZEN_DISABLE_SCHEDULER=1 npm run build
npm run test:api
npm run test:render
```

The API smoke test requires a production build. The render smoke test creates a short offline MP4 in a temporary directory.

## Instagram and local scheduling

The optional local Instagram adapter reads `INSTAGRAM_ACCOUNT_ID`, `INSTAGRAM_ACCOUNT_NAME`, `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_GRAPH_VERSION` and `CLIPZEN_PUBLIC_BASE_URL` from the environment. The public base URL must serve the application over HTTPS and be reachable by Instagram. Publishing is available only after explicit confirmation in the publish form. The scheduler runs while the local application is running.

Instagram currently uses a shared configured account; member-specific interactive OAuth remains outstanding. See [Project Status](./Project%20Status.md) for implementation evidence and remaining work.

## Optional MongoDB storage

Set `CLIPZEN_STORE=mongodb` and `MONGODB_URI` in the application environment to use the MongoDB adapter. `MONGODB_DATABASE` defaults to `clipzen`. The database must support transactions. Media remains on the local filesystem.

`npm run test:mongodb` runs an isolated replica-set smoke test and requires `mongod` on the PATH or a `MONGOD_BINARY` executable path. The default file store remains available for local development.
