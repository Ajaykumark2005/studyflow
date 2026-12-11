# Studyflow

A full-stack learning website with career paths, topic videos, practice exercises, saved notes, study schedules, private video uploads, and a built-in study helper.

## Start here

- **Upload this project to GitHub:** [GITHUB_GUIDE.md](GITHUB_GUIDE.md)
- **Understand the code:** [CODE_GUIDE.md](CODE_GUIDE.md)
- **Run it on your computer:** [LOCAL_SETUP.md](LOCAL_SETUP.md)
- **Understand this source export:** [EXPORT_NOTES.md](EXPORT_NOTES.md)

## Features

- Animated, responsive landing page with reduced-motion controls.
- Twelve career paths and 115 shared lessons spanning beginner, intermediate and advanced topics.
- Videos from several providers, lesson explanations, examples and checked short-answer exercises.
- Python practice in a browser Web Worker using Pyodide.
- Per-account schedules, progress and lesson notes.
- Supabase email/password accounts and confirmation/recovery flows.
- Private MP4/WebM uploads and saved YouTube links, with playback, notes and study dates.
- A rule-based study helper with course explanations, video suggestions, practice prompts and private conversation history.
- An older task planner and focus timer restricted to the configured owner.

## Technology

| Part | Implementation |
| --- | --- |
| Main language | TypeScript; TSX for React components |
| Interface | React 19, Next.js-compatible App Router through Vinext |
| Build tools | Vite, Vinext, pnpm |
| Styling and components | CSS, Tailwind CSS 4, shadcn-style components, Base UI / Radix, Lucide icons |
| Backend | TypeScript request handlers on Cloudflare Workers |
| Data | Cloudflare D1 (SQLite), prepared SQL, Drizzle schema and migrations |
| Authentication | Supabase Auth and its SSR client |
| Uploaded files | Cloudflare R2 |
| Python exercises | Pyodide / WebAssembly in a browser worker |
| Study helper | Deterministic matching against local curriculum content; no LLM or AI key |
| Validation and checks | Zod, TypeScript, Node assertions, SQLite and Miniflare integration tests |

Exact dependency versions are in `package.json` and `pnpm-lock.yaml`.

## What is included

Application source, UI components, styles, required images, dependency manifest and lockfile, SQL migrations, build scripts, third-party license notices, and automated tests are included. Private environment values, student records, uploaded student videos, installed dependencies, build output and Git history are excluded.

## Current limits

The helper answers prepared curriculum questions; it does not reason like a general AI model. Topic resources are curated, not live video searches. Passing a short exercise is not proof of professional mastery. Paid subscriptions are not implemented. Real SMS login requires a configured provider and remains disabled by default. Email delivery and confirmation depend on the Supabase project configuration.

The source uses Cloudflare runtime bindings and is not a static HTML website. Putting this repository on GitHub does not deploy the application. GitHub Pages cannot run its backend, authentication, database or upload routes.

## Checks

After installing the pinned dependencies:

```sh
pnpm exec tsc --noEmit
node tests/helper.test.mjs
node tests/auth.test.mjs
node tests/learning.test.mjs
node tests/videos.test.mjs
node --test tests/planner.test.mjs
```

The Worker integration suite needs a production build first:

```sh
pnpm run build
node tests/runtime.test.mjs
```

Tests use isolated local storage and simulated Supabase responses. They do not prove live email/SMS delivery.

## Documentation history

`PROJECT_GUIDE.md` and some documents under `docs/` include earlier release notes. Their older single-owner descriptions apply to the legacy planner, not the current student learning platform. This README and `CODE_GUIDE.md` describe the current export.

## Credits

Built with AI assistance and open-source dependencies. Retain the license notices under `build/` and `vendor/`. Linked learning videos belong to their respective creators; their media files are not bundled. A project-wide open-source license has not been selected.
