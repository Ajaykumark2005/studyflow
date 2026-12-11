# Source export details

Prepared 3 October 2026 from Studyflow saved version 11.

Source commit: `ac1b681dd9332cf99d8bc4cb593f362d0580bedc`.

## Included

Every tracked application source file, component, stylesheet, migration, required public asset, dependency declaration/lockfile, test and build helper from that version is included. The deployment's original Git history is not included; initialize a new repository using `GITHUB_GUIDE.md`.

## Export adjustments

- Removed the original hosting project ID from `.openai/hosting.json`, preserving the `DB` and `BUCKET` logical bindings needed by the build configuration.
- Replaced the original public site URL and Supabase project reference in documentation with placeholders.
- Supplied `.env.example` values for local development and an optional owner setting. No real keys are included.
- Added explicit `http://localhost:5173` and `http://127.0.0.1:5173` development origins to `lib/auth-config.ts`. Other public HTTP origins remain rejected. This adjustment is only in the download; it has not been applied to the hosted website.
- Added a local-only Wrangler migration configuration and Git ignore entries for local credential files.
- Added current README, code map, local setup and GitHub upload instructions. The previous README is retained as `docs/README_HISTORY.md`.
- Omitted eight historical QA screenshots. They are not application source or required public assets.

Private environment files, credentials, local runtime state, database records, user-uploaded videos, `node_modules`, build output and Git metadata were not copied. The ZIP includes a small generated video fixture used by the upload tests; it contains no student video.

## Verification

The export is compared against the tracked source snapshot so missing code can be detected. Common credential patterns and excluded file types are checked before packaging. TypeScript, the course-helper test and the existing authentication tests are run using the already installed pinned dependencies. Local-origin allow/reject behavior is checked separately. These checks passed.

The local Wrangler migration command could not start in this restricted export environment because loopback listening was blocked. The authentication test successfully applied the SQL migrations to SQLite. The full local server and fresh-install workflow have not been run here.

A fresh dependency download and a complete login journey on your Mac have not been performed by this export process. Your own Supabase settings and local environment still need configuration.

## Licensing and ownership

Third-party library/style notices remain in `build/` and `vendor/`. No new project-wide license is selected automatically. Source code was developed with AI assistance; learning-video links reference third-party creators. Do not represent linked video media or third-party packages as your original work.
