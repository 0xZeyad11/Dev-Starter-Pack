# Architecture Decision Records (ADRs)

## ADR-001: Extend `@dp/server` (Express + `node:sqlite`) Instead of Adding a Parallel NestJS + PostgreSQL Stack
- **Status**: Accepted (confirmed via `/grill-me`)
- **Context**: Section 3 suggests NestJS + TypeORM + PostgreSQL + Redis + BullMQ unless the repository already has a justified alternative. This repository already runs a verified PatternForge monorepo (`@dp/shared`, `@dp/content`, `@dp/server`, `@dp/web`) using Express 4 + Node 26 built-in `node:sqlite`, with 40 passing tests and Docker Desktop currently offline on the host.
- **Decision**: Extend `@dp/server` with modular System Design domain services (`packages/server/src/system-design/`) and versioned SQLite migrations (`schema_migrations` + `sd_*` tables).
- **Consequences**: Zero external database daemons required for local dev or CI tests; full transactional relational integrity; existing Design Patterns features remain unbroken. Should multi-tenant cloud scaling later require PostgreSQL, the repository boundary (`SdRepository`) isolates SQL queries from pure domain services.

## ADR-002: Single Local Learner Profile (No Login Gate)
- **Status**: Accepted (confirmed via `/grill-me`)
- **Context**: PatternForge operates as a local-first offline tool without authentication screens.
- **Decision**: Model `sd_user_profiles` relationally with a seeded `'local-learner'` profile editable in Settings (display name, target interview level, daily study goal), without gating pages behind login/registration.
- **Consequences**: Zero friction switching between Design Patterns and System Design while retaining relational foreign keys (`user_id`) so multi-account auth can be layered cleanly if ever needed.

## ADR-003: Dual-Track Header Switcher in `AppShell`
- **Status**: Accepted (confirmed via `/grill-me`)
- **Context**: Users need to navigate both the 22 GoF Design Patterns curriculum and the new System Design curriculum from one cohesive IDE interface.
- **Decision**: Add a compact `Design Patterns | System Design` track switcher in the `AppShell` header backed by a Zustand store and route synchronization (`/sd*` routes vs. PatternForge routes), sharing `Settings` and health status badges.
- **Consequences**: Preserves the dense, dark-first IDE layout (`#09090b`, `#111113`, `#27272a`) without cluttering the header with 10+ simultaneous tabs.

## ADR-004: Anti-Farming XP & Spaced-Repetition Mastery Separation
- **Status**: Accepted
- **Context**: Gamification must reward demonstrated competency, not repeated clicking or guessing.
- **Decision**:
  1. Lesson completion XP and challenge first-pass XP are enforced as one-time grants via a SQLite `UNIQUE(user_id, event_type, source_id)` index (`xp_events_unique_once_idx` / unique key).
  2. Re-attempting a challenge awards XP (`+15`) **only** when a spaced-repetition review is actually due (`next_review_at <= now`) and passed.
  3. Mastery (`0–100`) increases gradually with consecutive accurate reviews; completing a lesson alone grants completion status, not skill mastery.
- **Consequences**: Progress dashboards and ranks reflect real engineering retention and accuracy.

## ADR-005: Deterministic-First Evaluation + Shared Settings AI Fallback
- **Status**: Accepted (confirmed via `/grill-me`)
- **Context**: Architecture, estimation, and trade-off learning must work reliably offline without API keys.
- **Decision**: Grade every Milestone 2–3 challenge deterministically (option matching, numeric tolerance + unit check, incident root-cause/mitigation matching, and rubric criteria evaluation). Reuse the existing `Settings` AI provider (`Ollama`, `OpenAI-compatible`, `OpenRouter`, `Anthropic`, `Gemini`) for optional deeper trade-off critique, and provide `Copy for Chat AI` prompt export offline.
- **Consequences**: Platform is 100% functional offline and deterministic in tests, while offering rich AI feedback when configured.
