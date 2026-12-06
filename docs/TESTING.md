# Testing Strategy & Verified Results

## Verified Test Run (2026-12-06, branch `system-design`)

- **`npm run typecheck`**: **PASS** (`0` TypeScript strict-mode errors across `@dp/shared`, `@dp/content`, `@dp/server`, `@dp/web`).
- **`npm run build`**: **PASS** (all 4 packages compiled cleanly; `@dp/web` Vite production bundle built in `25.40s`).
- **`npm test`**: **PASS — 62/62 tests across 12 test files** (verified `@dp/web` 6/6 after Tokyo Night UI refresh; `@dp/shared` 13/13, `@dp/content` 9/9, `@dp/server` 34/34 unchanged):
  - **`@dp/shared`** (`13/13` across 3 files):
    - `chat-export.test.ts`: 4 passed
    - `sanitize.test.ts`: 4 passed
    - `system-design-schemas.test.ts`: 5 passed
  - **`@dp/content`** (`9/9` across 2 files):
    - `content.test.ts`: 5 passed
    - `system-design-content.test.ts`: 4 passed (validates all 7 worlds, 8 zero-knowledge tutorials, glossaries, analogies, quick checks, and 17 challenges)
  - **`@dp/server`** (`34/34` across 6 files, `--no-file-parallelism`):
    - `curriculum-e2e.test.ts`: 2 passed
    - `execution-and-security.test.ts`: 6 passed
    - `cpp-support.test.ts`: 11 passed (including live `g++` C++20 E2E execution)
    - `api-and-ai.test.ts`: 4 passed
    - `architectural-validator.test.ts`: 6 passed
    - `system-design.test.ts`: 5 passed (unit tests for all 5 challenge types, SM-2 spaced repetition, anti-farming XP, idempotent migrations, and full 8-lesson World 1 HTTP + `:memory:` SQLite lifecycle)
  - **`@dp/web`** (`6/6` across 1 file, Vitest + React Testing Library + jsdom):
    - `system-design.test.tsx`: 6 passed (`AppShell` dual-track toggle, mobile `Menu` drawer + `Escape` close, `ChallengeWorkspace` knowledge & capacity-estimation submissions, `SdReviewPage` due review workflow, `SdLessonPage` zero-knowledge analogy/glossary/table/QuickCheck tutorial UI)

## Live Server Smoke Test (2026-12-06)

Executed compiled `node packages/server/dist/index.js` on port `3198` against a temporary SQLite database:
- `GET /api/health` -> `status: "ok"`
- `GET /api/patterns` -> `22` patterns intact
- `GET /api/sd/worlds` -> `7` worlds
- `GET /api/sd/lessons/w1-client-server` -> `"Client-Server Architecture & Request Lifecycle"`
- `POST /api/sd/lessons/w1-client-server/complete` -> `+50 XP`
- `POST /api/sd/challenges/w1-c1-dns-lifecycle/submit` -> `passed: true`, `+40 XP`
- `GET /api/sd/dashboard` -> `totalXp: 145` (50 lesson + 40 challenge + 25 `first-lesson` + 30 `first-challenge`), `lessonsCompleted: 1`, `challengesPassed: 1`, `achievementsUnlocked: 2`
