# Understand the Studyflow code

## What kind of project is this?

Studyflow is a **TypeScript full-stack web application**. Full-stack means it contains both the user interface and the server code that validates requests and saves data.

TypeScript adds type checking to JavaScript. `.ts` files contain typed logic. `.tsx` files contain React components with markup. `.css` files control appearance and animation. `.sql` files create database tables. `.mjs` files are JavaScript modules used by scripts and tests. JSON/YAML files contain configuration, dependencies and migration metadata.

This is not a Python backend or a Java application. Python appears in teaching examples and the browser practice runner. There is no trained machine-learning model in the current chatbot.

## Read these files first

| Order | File | What to look for |
| --- | --- | --- |
| 1 | `app/page.tsx` | How the homepage renders the landing component. |
| 2 | `components/landing-page.tsx` | The visible homepage, career paths and buttons. |
| 3 | `app/landing.css` | Landing-page layout, transitions and animations. |
| 4 | `components/learning-app.tsx` | Course selection, lessons, exercises, notes and scheduling. |
| 5 | `lib/curriculum.ts` | All 115 lessons, video mappings and 12 career paths. |
| 6 | `app/api/learn/route.ts` | Server validation and saving a student's learning state. |
| 7 | `lib/learning-plan.ts` | Scheduling lessons with prerequisites and time budgets. |
| 8 | `lib/study-helper.ts` | How the no-key helper matches questions to prepared answers. |
| 9 | `app/api/assistant/route.ts` | Private chat requests, saved messages and revision checks. |
| 10 | `lib/studyflow-auth.ts` | How the server verifies the signed-in student. |

## Folders

| Folder/file | Purpose |
| --- | --- |
| `app/` | Routes, page layouts, application styles and server API handlers. |
| `components/` | Interactive React interfaces. |
| `components/ui/` | Reusable dialogs, buttons, tabs, forms and other primitives. |
| `lib/` | Curriculum, scheduling, helper matching, validation, auth and video logic. |
| `db/` | Database access and Drizzle table definitions. |
| `drizzle/` | Five SQL migrations plus schema snapshots. |
| `public/` | Favicon and the landing-page image. |
| `tests/` | Tests and a small sample video fixture. |
| `scripts/` | Build, environment and dependency-management scripts. |
| `build/`, `vendor/` | Bundled integration/style code and its license notices. |
| `docs/` | Setup notes, validation results and historical release documentation. |
| `vite.config.ts` | Vinext, Vite and Cloudflare binding configuration. |
| `.openai/hosting.json` | Logical D1/R2 bindings; original hosted-project identity removed. |
| `wrangler.local.jsonc` | Local-only configuration for applying SQLite migrations. |
| `package.json` | Dependency versions and runnable commands. |
| `pnpm-lock.yaml` | Exact dependency resolution; commit it to GitHub. |

## Frontend

The user interface is React. Pages follow Next.js App Router conventions; Vinext builds them using Vite and adapts the application to Cloudflare Workers. Calling it an unmodified standard Next.js deployment would miss this runtime detail.

Styling uses ordinary CSS and Tailwind. Key screens are in `landing-page.tsx`, `learning-app.tsx`, `video-library.tsx`, `account-form.tsx` and `study-assistant.tsx`. Shared UI components provide controls such as tabs and confirmation dialogs. Lucide supplies the icons.

## Backend and storage

The backend is TypeScript running on Cloudflare Workers. Request handlers such as `app/api/learn/route.ts` receive HTTP requests, verify the account, validate input and read/write records.

Supabase handles authentication. Studyflow's lesson progress and video metadata are stored in Cloudflare D1, which uses SQLite. Uploaded video bytes are stored in Cloudflare R2. Drizzle describes the schema and generates migrations; many application routes use prepared SQL directly through `db/raw.ts`.

Student tables include `learner_state`, `personal_videos`, `auth_identities`, `assistant_threads` and `assistant_usage`. The older planner uses separate task, focus-session, plan and settings tables. That planner remains restricted to `LEGACY_OWNER_EMAIL`.

## Trace one saved note

1. The student writes a note in `components/learning-app.tsx`.
2. The browser sends JSON to `POST /api/learn`.
3. `getStudyflowUser()` verifies the Supabase account on the server.
4. Zod checks the requested action, lesson ID and input.
5. The handler checks the saved revision to avoid overwriting newer work from another tab.
6. A prepared SQL statement updates that student's D1 row.
7. The server returns the saved state; React updates the screen.

## How the helper works

1. `components/study-assistant.tsx` sends the question to `/api/assistant`.
2. The backend verifies login and checks input, request ID, revision and request rate.
3. `generateStudyReply()` normalizes the text and checks help intents, career aliases and topic keywords.
4. It selects content from `lib/curriculum.ts` and returns prepared explanations, examples, video information and links.
5. Follow-up requests use the previous lesson ID, so “Find a video” can refer to the lesson just discussed.
6. The response and question are saved under the student's account. At most 40 messages are retained.

The helper has no OpenAI call, model weights, training pipeline, vector database or AI API key. Its next-step suggestions use the student's saved path and completed lesson IDs. It cannot answer arbitrary general questions, read uploaded video content or debug arbitrary code. Describe it as a **rule-based study helper** on a resume.

## How scheduling works

`lib/learning-plan.ts` orders lessons so prerequisites appear first, excludes completed/already-scheduled lessons, and fills the chosen daily time budget. This is deterministic scheduling. The older planner in `lib/study.ts` ranks tasks by deadline and priority, then fits focus blocks and breaks into a time window.

## Video uploads and Python

`components/video-library.tsx` works with `/api/videos` routes. Metadata and ownership live in D1; uploaded bytes live in R2. Playback supports byte-range requests so users can seek within a video. Saved YouTube links reference external videos instead of copying their media.

`app/api/python-worker/route.ts` serves a browser worker that loads Pyodide from a CDN. Python runs inside that worker, not on the application server. The runtime requires network access to load its files.

## What you should be able to explain in an interview

- Why a client-side login check alone cannot protect database records.
- Why every student-data query needs the verified user's ID.
- How revision numbers prevent accidental stale overwrites.
- Why uploads use object storage while metadata uses a database.
- What a prepared SQL statement does.
- How the scheduler handles prerequisites and limits.
- Why this chatbot is rule-based and what its limitations are.
- Which tests simulate Supabase and which use actual local storage.

Use the project on your resume after you can explain these flows and make changes yourself. Describe AI assistance honestly. Do not claim that you trained an AI model, served users at scale, implemented live payments or activated SMS when those things have not happened.
