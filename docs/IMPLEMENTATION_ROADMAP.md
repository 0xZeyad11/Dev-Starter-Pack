# Implementation Roadmap — Gamified System Design Platform

This roadmap breaks the System Design expansion on the `system-design` branch into independently verifiable milestones. Each milestone advances only after implementation and automated tests are verified.

---

## Milestone 0 — Repository Audit & Foundation Planning (Current Scope)
- Inspect existing PatternForge monorepo, toolchain, and test coverage.
- Document audit, architecture, database schema, ADRs, testing strategy, and roadmap (`docs/*`).
- Add Vitest + React Testing Library to `@dp/web` and `docker-compose.yml` for local dev.
- **Verification**: All documentation files complete; workspace scripts and test runner configured.

## Milestone 1 — Dual-Track Foundation & Versioned Database Migrations (Current Scope)
- Implement `schema_migrations` and `001_system_design_foundation` in `@dp/server` (`sd_user_profiles`, `sd_lesson_progress`, `sd_challenge_attempts`, `sd_xp_events`, `sd_user_skills`, `sd_user_achievements`, `sd_review_schedule`).
- Add `GET/PUT /api/sd/profile` and learner profile settings in `@dp/web` `SettingsPage`.
- Wire TanStack Query (`QueryClientProvider`), Zustand track store, and the top-bar `Design Patterns | System Design` switcher in `AppShell`.
- **Verification**: Existing 40 Design Patterns tests stay green; migrations apply idempotently on fresh and existing SQLite databases; profile updates persist.

## Milestone 2 — Learning Engine & World 1 Content (Current Scope)
- Define strongly-typed System Design curriculum, 6-type challenge discriminated union, and stripped public challenge contracts in `@dp/shared`.
- Define the seven-world curriculum metadata and author **8 World 1 lessons** + **17 interactive challenges** (Knowledge, Scenario, Capacity Estimation, Failure Investigation, Trade-off), including the **World 1 Boss Challenge** (*Design a Backend API Serving 10,000 Users*). Worlds 2–7 were added in Milestone 7.
- Implement deterministic `challenge-evaluator.ts` (including numeric tolerance + unit validation and rubric keyword matching) and reusable `LessonReader`, `ArchitectureDiagram` SVG renderer, and `ChallengeWorkspace` UI.
- **Verification**: Content integrity tests, evaluator unit tests across all 5 active challenge types, and UI submission tests pass.

## Milestone 3 — Gamification Engine & Spaced Repetition (Current Scope)
- Implement XP policy with anti-farming rules (one-time lesson/first-clear XP, due-review bonus XP only), 5 engineering progression ranks (explicitly labeled as game progression), 8 competency-based achievements, and 8-domain skill mastery calculation.
- Implement SM-2-inspired `spaced-repetition.ts` scheduler (failed concepts immediately due; mastery requires sustained accuracy across repetitions).
- Build `SdDashboardPage`, `SdLearningMapPage`, `SdWorldPage`, `SdLessonPage`, `SdReviewPage`, and `SdSkillsPage`.
- **Verification**: Anti-farming XP tests, spaced-repetition scheduling tests, full World 1 E2E API lifecycle test, live server smoke test, and RTL component tests pass.

---

## Milestone 4 — Interactive Architecture Playground (Next Milestone)
- Implement interactive React Flow (`@xyflow/react`) architecture editor with drag-and-drop 14-component palette, edge connections, node property inspector, save/load snapshots (`sd_architecture_submissions` migration), and deterministic graph validation rules (connectivity, persistence presence, async queue checks, SPOF/bottleneck detection).
- Deliver the complete **URL Shortener** architecture challenge + optional AI architectural critique.
- **Verification**: Graph validation unit tests, persistence integration tests, and React Flow UI interaction tests.

## Milestone 5 — Distributed System Simulator
- Build deterministic failure-injection & load simulation engine on top of saved architecture graphs (10x traffic spike, DB latency spike, Redis outage, consumer stall, server crash, network latency).
- Render component state transitions, request paths, error propagation, bottlenecks, and recovery behavior in `Simulation Lab`, explicitly distinguishing simplified educational assumptions from production behavior.
- **Verification**: Deterministic simulator tests across all 7 scenarios + Simulation Lab UI tests.

## Milestone 6 — AI Interview Arena
- Implement multi-turn structured interview sessions (requirements -> estimation -> API -> architecture -> data -> scaling -> reliability -> trade-offs) with adaptive follow-up questions, rubric-backed evaluation distinguishing valid alternatives from errors, and offline Copy-for-Chat fallback.
- Persist `sd_interview_sessions` and `sd_interview_evaluations`.
- **Verification**: Session state machine tests, structured Zod guardrail tests, and Interview Arena UI tests.

## Milestone 7 — Interview Readiness Assessment & Course Expansion
- [x] Populate Worlds 2–7 with 19 additional lessons and 19 scenario challenges; activate the full seven-world course with a boss challenge per world.
- Aggregate multi-attempt competency evidence across all 8 readiness dimensions (Requirements, Estimation, Architecture, Data, Scalability, Reliability, Trade-offs, Communication) into a dedicated Readiness Dashboard with explicit disclaimer that estimates are educational.
- **Verification pending**: Run curriculum integrity checks, then competency aggregation checks and end-to-end Playwright flows.
