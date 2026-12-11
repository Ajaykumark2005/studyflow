# Current release: Course studio

Studyflow now contains 115 authored lessons across 12 career paths. Each course has 22–34 lessons spanning Beginner, Intermediate, and Advanced. Shared prerequisites are included in each course's visible sequence and count. The previous nonfunctional planned-topic tags have been removed from the learning interface.

Students select a course, choose a stage or search within it, then open a lesson. Each lesson contains a companion video, original notes, a worked example, an applied task, and a server-checked short answer. Applied tasks are saved in notes and are explicitly self-reviewed; they are not automatically quality-graded. Supported coding lessons include a browser Python playground. Video resource selectors offer curated alternatives where available. Source choices are deterministic, not live searches.

The Technology sales path has 25 lessons including one shared technical prerequisite. It covers SaaS, ICPs, prospecting, discovery, qualification, demos, technical fit, business cases, negotiation, procurement, forecasting, retention, and an applied proposal case.

The public interface no longer contains the owner's planner link or deployment guide link. The original protected workspace remains at its existing route, and the deployment guide remains available in project documentation. No student data was migrated or deleted in this update.

The frontend adds a dark navigation panel, purple course overview, stage filters, progress visualization, staggered lesson entrances, subtle gradient motion, hover transitions, and reduced-motion support. The motion is decorative and does not control availability or completion.

This is a guided learning curriculum, not an exhaustive professional qualification. Full video courses may span several lessons and need more time than the 25-minute practice block. Advanced topic coverage does not mean a Kubernetes cluster, cloud account, model-training service, or mobile build environment is provisioned inside the app.

The sections below document earlier releases and the underlying architecture; this current-release section supersedes older lesson counts and curriculum backlog statements.

---

# Studyflow: your first portfolio project

Studyflow is a full-stack, single-owner study planner. It helps a student turn a task list into an achievable schedule, protect focused time, and review real progress.

## What it does

- Creates, edits, completes, reopens, searches, filters, and deletes study tasks.
- Stores task title, subject, due date, estimated time, priority, and notes.
- Interprets simple quick-capture phrases, with a review step before saving.
- Generates and saves a schedule with ranked tasks, work blocks, and breaks.
- Persists running and paused timers, including after a page reload.
- Saves completed or partial sessions of at least one minute.
- Calculates focus time, weekly goals, streaks, and task completion from actual records.
- Exports the workspace as JSON.

The six initial tasks are editable examples, not evidence of work you have completed. Progress begins at zero.

## The stack and why it is here

| Layer | Choice | Purpose |
|---|---|---|
| Interface | React + TypeScript | Typed, interactive components |
| Framework | Vinext with the App Router | Pages and server API routes |
| UI primitives | Shadcn/Radix | Accessible dialogs, menus, checkboxes, and selectors |
| Styling | Tailwind plus product CSS | Responsive layout and visual design |
| Validation | Zod | Reject malformed requests on the server |
| Database | Cloudflare D1 / SQLite | Durable tasks, timers, plans, and sessions |
| Schema changes | Drizzle migrations | Versioned, inspectable SQL changes |
| Hosting | Cloudflare Workers through Sites | Deployed UI and API |
| Tests | Node test runner | Scheduling invariants and parser/date behavior |

This is a TypeScript project. It does not demonstrate Python proficiency merely because you can add Python study tasks.

## How a request works

1. You submit the task form in `components/study-app.tsx`.
2. The browser sends JSON to `/api/tasks`.
3. The route validates the JSON against the schema in `lib/api.ts`.
4. A prepared SQL statement writes it to D1 through `db/raw.ts`.
5. The interface reloads the saved workspace and shows a success message.

For planning, the server reads open tasks, calls the pure scheduling function in `lib/study.ts`, and saves the result in `daily_plans`. The client never provides the authoritative task list for the planner.

## Scheduling algorithm

The score is deadline urgency plus task priority:

| Deadline | Points |
|---|---:|
| Overdue | 100 |
| Today | 80 |
| Tomorrow | 60 |
| In 2–3 days | 40 |
| In 4–7 days | 20 |
| Later | 0 |

High priority adds 30, medium adds 15, and low adds 0. Ties use due date, creation time, and task ID for stable ordering. The scheduler then greedily fits 5–25 minute work blocks and 5-minute breaks into a strict time budget. Breaks never appear without a following work block. Very short final task fragments are avoided by adjusting the preceding block.

Sorting is O(n log n). Building b blocks is O(b), so the core scheduling complexity is O(n log n + b). The plan is a useful heuristic, not a proof of the mathematically optimal schedule. Urgent long tasks may consume the entire window; subject variety is not an optimization objective.

**This is not a trained AI model or an LLM application.** The parser uses explicit patterns and keyword matching. The scheduler uses deterministic rules. Calling it machine learning on your résumé would be false. A later AI version would need a real model, an evaluation dataset, measured quality, cost controls, and safe failure behavior.

## Data model

| Table | What it stores |
|---|---|
| `tasks` | Task details and completion timestamps |
| `focus_timer` | One active or paused timer |
| `focus_sessions` | Saved study sessions with unique IDs |
| `daily_plans` | One saved schedule snapshot per date |
| `workspace_settings` | Initialization marker and weekly goal |

Task deletion deliberately preserves historical session titles. Focus sessions store the title as a snapshot. Saved plans are also snapshots; rebuilding updates them after task changes.

## Reliability decisions

- Durable product data is stored in the database, not browser local storage.
- A timer uses a server deadline instead of relying on a decrementing browser counter.
- A reloaded page gets its active timer from the database.
- Session IDs prevent duplicate completion records when a request repeats.
- Database batches make workspace initialization and session completion atomic.
- Prepared SQL statements keep user input separate from executable SQL.
- Validation checks title length, date validity, time format, task duration, and priority.
- Mutations reject cross-site browser requests.
- Save failures preserve the form for recovery.

## Real limitations to explain in an interview

- This deployment is private and single-owner. All records belong to one workspace. There is no per-user ownership model or public registration. Before a public multi-user release, add authentication, owner IDs and ownership checks to every query, authorization tests, rate limits, and operational monitoring.
- The planner does not learn from your behavior. It does not deduct logged focus time from task estimates. Mark finished tasks complete yourself, and rebuild a plan when needed.
- Running timers continue against wall-clock time when the browser is closed. Their completion is recorded when the page is opened again. They do not prove that you were studying throughout the interval.
- A session belongs to the local date on which it started. Travel between time zones or studying across midnight can affect daily totals.
- There are no background notifications, calendar integrations, offline synchronization, or automatic conflict resolution across multiple devices.
- Quick capture understands today, tomorrow, simple durations, urgency words, and subject keywords. It does not understand every natural-language date.
- JSON export is available; import/restore is not part of this version.

## Run it locally

Use Node 22.13 or newer and the pnpm version recorded in `package.json`. Keep the lockfile. The project uses Cloudflare's local runtime for database bindings; no paid AI key is needed.

```sh
pnpm install --frozen-lockfile
pnpm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_friendly_tomorrow_man.sql
pnpm run dev
```

Apply the migration once to a fresh local database; do not replay it on a database with these tables. Use the address printed by the development server. When using the managed Sites environment, use its preview workflow instead.

```sh
node --experimental-strip-types --test tests/planner.test.mjs
pnpm exec tsc --noEmit
```

## A truthful résumé entry

After you can explain, modify, and demonstrate the code:

**Studyflow — Full-stack Study Planner | React, TypeScript, SQLite, Cloudflare Workers**

- Built a study planning application with persistent task management, focus sessions, progress tracking, and a responsive interface.
- Implemented an explainable deadline-and-priority scheduler that fits study blocks and breaks within a fixed time budget.
- Added server-side validation, prepared SQL queries, persistent timer recovery, and tests for scheduling boundaries.

Do not claim user numbers, efficiency improvements, model accuracy, production scale, or independent authorship you cannot substantiate. This application was created with AI assistance. Explain your own contributions honestly.

## Your ownership checklist

1. Trace one task from form submission to database storage and back.
2. Explain why estimated time and recorded focus time are different values.
3. Run the scheduler tests and explain what each test protects.
4. Change the priority scoring, predict the effect, and confirm the result.
5. Make one improvement yourself, such as adding task recurrence or a Python planning service.
6. Record a 2-minute demonstration with a task you create, a plan you generate, and a session you save.

A generated app is a starting point. Understanding and improving it is what makes it a defensible résumé project.

## Learning platform release

The home page now provides 11 career paths and 24 authored foundation lessons. All available lessons include an original explanation, worked example, verified CS50 companion video, short-answer exercise, notes, and scheduling. Advanced subjects are explicitly planned, not complete. Automatic resource selection is a deterministic curated mapping, not live web search or AI generation.

### Student flow
1. Open the website and choose a career path.
2. Sign in with ChatGPT to save work. Anonymous visitors can browse lessons and run Python.
3. Open My schedule, choose dates and a daily practice budget, then Create my plan.
4. Open a scheduled lesson; its video and practice are already attached.
5. Submit the short answer to record completion; save notes separately.
6. Return later on any device using the same account.

Practice blocks are 25 minutes; full companion lectures require additional viewing time. Completion means the short answer passed; it is not proof of watching a video or professional mastery. The Python playground is standard-library focused, downloads Pyodide from jsDelivr, and stops execution after five seconds. It is a local learning tool, not a secure certification judge. Code is not saved when leaving a lesson. Notes are saved explicitly.

### Deployment, step by step (this existing Sites project)
1. Keep `.openai/hosting.json` pointing to the existing project; do not create a replacement Site.
2. Edit and validate locally with the existing Node/pnpm dependencies.
3. For database changes, update `db/schema.ts`, run `pnpm db:generate`, inspect the new migration, and apply it to the local D1 database. Never edit applied migrations.
4. Set the private runtime secret `LEGACY_OWNER_EMAIL` to the existing owner's authenticated email using Sites environment settings. This protects the old single-owner planner. No secret belongs in Git.
5. Run the Sites build helper and check the learning flow, per-user isolation, and mobile layout.
6. Commit and push the exact source to the registered Site repository using a temporary write credential.
7. Package the matching successful build with the Sites package helper and save a Site version for that commit.
8. Deploy the saved version. Wait for terminal success; migrations and runtime settings are applied by hosting.
9. For the first public release, deploy the protected code while still private, then set Site access to public. Never expose the old unprotected single-owner version.
10. Open the returned live URL in a browser. Share it with students; each signs in using their own ChatGPT account.

An in-app human-readable guide is at `/deployment`. This is a Cloudflare Worker/D1 Sites app, not a static HTML app: uploading only the frontend to a static host will not deploy its APIs, database, or authentication. Porting elsewhere also requires replacing the trusted Sites sign-in boundary.

### Security and architecture
`app/api/learn` reads identity only through Sites' trusted dispatcher headers, never a client-selected user ID. `learner_state` stores independent JSON state per authenticated identity. A revision column implements optimistic concurrency; stale writes return 409. Personal APIs set no-store and reject cross-site mutations. The legacy workspace and all four legacy API groups require the owner-only runtime secret. No public sharing of student work is implemented.

`lib/curriculum.ts` holds learning content and career paths; `lib/lesson-answers.ts` contains the server answer key. `lib/learning-plan.ts` expands prerequisites, skips completed/already scheduled topics, and respects per-day practice capacity. A manually scheduled topic can move to a new date. Notes support 10,000 characters per lesson. The Python worker's restrictive CSP prevents Python's JavaScript bridge from reaching same-origin account APIs; only the runtime CDN is allowed. Execution is killed by terminating the worker, not by trusting learner code.

### Curriculum backlog
This is not an exhaustive education for every IT career. Java/C++/Go, full JavaScript/React, Linux labs, cloud credentials, Kubernetes, Terraform, advanced databases, mathematics, transformers/RAG, MLOps, real security labs, and mobile development are explicitly planned. Add authored lessons, resource verification, and meaningful assessments before marking any of these available. Do not market roadmap tags as implemented labs.
