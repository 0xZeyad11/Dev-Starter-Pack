# Database Schema & Migration Design

## 1. Storage Engine & Guarantees

- **Engine**: Node.js built-in `node:sqlite` (`DatabaseSync`, SQLite `3.54.1` on Node `v26.13.1`).
- **Concurrency & Integrity**:
  - `PRAGMA journal_mode = WAL;` for file-backed databases.
  - `PRAGMA foreign_keys = ON;` enforced on every connection.
  - Multi-table writes (e.g., challenge submission -> attempt row + XP ledger + skill progress + review schedule + achievement unlocks) execute inside explicit `BEGIN IMMEDIATE ... COMMIT / ROLLBACK` transactions.
- **Migrations**: Versioned via `schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)` in `packages/server/src/db/migrations.ts`.

## 2. Existing Design Patterns Tables (Preserved Unchanged)

- `attempts` (with `language` column)
- `ai_reviews`
- `drafts`
- `challenge_drafts`
- `notes`
- `settings`

## 3. System Design Tables (Migration `001_system_design_foundation`)

| Table | Purpose | Key Constraints & Indexes |
|---|---|---|
| `sd_user_profiles` | Local learner profile (single-profile mode, multi-user-ready UUID/text PK) | `id TEXT PRIMARY KEY` (`'local-learner'` seeded), `target_level CHECK IN ('junior','mid','senior')`, `daily_goal_minutes`, timestamps |
| `sd_lesson_progress` | Tracks lesson visits & completions per learner | `PRIMARY KEY (user_id, lesson_id)`, FK `user_id -> sd_user_profiles(id) ON DELETE CASCADE`, `status CHECK IN ('not_started','in_progress','completed')` |
| `sd_challenge_attempts` | Immutable log of every submitted attempt | `id TEXT PRIMARY KEY` (UUID), FK `user_id`, `challenge_type`, `score`, `max_score`, `passed`, `xp_awarded`, `submission_json`, `evaluation_json`, index `(user_id, challenge_id, created_at DESC)` |
| `sd_xp_events` | Auditable XP ledger preventing duplicate farming | `id TEXT PRIMARY KEY` (UUID), FK `user_id`, `event_type`, `source_id`, `xp_amount`, `UNIQUE(user_id, event_type, source_id)` for one-time events (`lesson_complete`, `challenge_first_pass`), index `(user_id, created_at DESC)` |
| `sd_user_skills` | Aggregated competency mastery across the 8 skill domains | `PRIMARY KEY (user_id, skill_id)`, FK `user_id`, `xp`, `attempts_count`, `passed_count`, `mastery_score` (0–100) |
| `sd_user_achievements` | Unlocked achievements per learner | `PRIMARY KEY (user_id, achievement_id)`, FK `user_id`, `unlocked_at` |
| `sd_review_schedule` | Spaced-repetition queue (SM-2-inspired) per `(user_id, challenge_id)` | `PRIMARY KEY (user_id, challenge_id)`, FK `user_id`, `repetitions`, `interval_days`, `ease_factor`, `accuracy_rate`, `mastery_estimate`, `next_review_at`, index `(user_id, next_review_at)` |

## 4. Relational vs. JSON Storage Rationale

- Normalized relational tables and constraints govern profiles, lesson completion, XP deduplication, skill scores, achievements, and spaced-repetition scheduling so queries, aggregations, and anti-farming uniqueness constraints are enforced directly by SQLite.
- `submission_json` and `evaluation_json` store variant-specific payloads across the 6 challenge types (and future architecture graph definitions in Milestone 4), avoiding sparse EAV tables while keeping every payload Zod-validated at the application boundary.
