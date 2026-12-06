# Project Audit — PatternForge + System Design Expansion

**Audit Date**: 2026-12-06
**Branch**: `system-design` (branched from `main` at `4c50f61`)
**Repository Status**: Active, functional monorepo (NOT empty)

---

## 1. Current Project Structure

The repository is an npm-workspaces TypeScript monorepo (`design-patterns-playground`, brand name **PatternForge**):

```text
.
├── package.json                 # Root workspace scripts (dev, build, typecheck, test, docker:build)
├── tsconfig.base.json           # Strict TS config (strict, noUncheckedIndexedAccess, noImplicitOverride)
├── .env.example                 # PORT, DP_DB_PATH, RUNNER_MODE, AI_* variables
├── docker/runner/               # Hardened Node 22 + Vitest + g++ C++20 execution container
├── docs/                        # Existing challenge-authoring.md & evaluation-system.md
└── packages/
    ├── shared/                  # @dp/shared — Zod domain schemas, file sanitizer, Chat AI prompt export
    ├── content/                 # @dp/content — 22 GoF patterns + 23 TS & C++20 coding challenges
    ├── server/                  # @dp/server — Express 4 API, node:sqlite persistence, execution & AI layer
    └── web/                     # @dp/web — React 19 + Vite 6 + Tailwind CSS v4 + shadcn/ui + Monaco IDE
```

---

## 2. Existing Technologies & Versions Verified

| Layer | Technology | Observed Version / Details |
|---|---|---|
| Runtime | Node.js / npm | `v26.13.1` / `11.20.0` |
| Language | TypeScript | `5.8.2` (`strict: true`, ESM `"type": "module"`) |
| Backend HTTP | Express + Zod + CORS | `express@4.21.2`, `zod@3.24.2` |
| Persistence | Node built-in `node:sqlite` | `DatabaseSync` (SQLite 3.54.1, WAL mode, `PRAGMA foreign_keys = ON`) |
| Frontend | React + Vite + Tailwind | `react@19.0.0`, `vite@6.2.2`, `tailwindcss@4.0.14`, `@tailwindcss/vite` |
| UI Primitives | Radix UI + Lucide + shadcn-style | `@radix-ui/react-{dialog,select,slot,tabs}`, `lucide-react` |
| Routing | React Router | `react-router-dom@7.4.0` |
| Code Editor | Monaco Editor + Vim | `@monaco-editor/react`, `monaco-editor`, `monaco-vim` |
| Testing | Vitest | `vitest@3.0.8` across `@dp/shared`, `@dp/content`, `@dp/server` |
| Containerization | Docker CLI | Installed; Docker Desktop engine currently offline on host |

---

## 3. Existing Implementation Status

- **40/40 automated tests passing** across 8 test files (`@dp/shared` 8, `@dp/content` 4, `@dp/server` 28) prior to `system-design` branch additions.
- Full Design Patterns learning flow implemented: Dashboard, 22 GoF patterns with declarative dark-mode SVG UML diagrams, 23 TS + C++20 coding challenges, isolated test runner, AST/static architectural validator, optional multi-provider AI review (Ollama, OpenAI-compatible, Anthropic, Gemini), Copy-for-Chat offline workflow, local notes, and SQLite persistence (`./data/playground.db`).

---

## 4. Architectural Observations & Reusable Assets

### Strengths to Reuse
1. **Strict TypeScript + Zod Contracts (`@dp/shared`)**: Single source of truth for schemas, sanitized public projections, and Chat AI export formatting.
2. **UI-Agnostic Content Package (`@dp/content`)**: Data-driven curriculum validated by tests at build/test time.
3. **Dark-First IDE Design System (`@dp/web`)**: Consistent `#09090b` / `#111113` / `#18181b` / `#27272a` palette with reusable `Badge`, `Button`, `Card`, `Dialog`, `Input`, `Tabs`, `Textarea`, and `AppShell`.
4. **Multi-Provider AI Layer + Offline Chat Export (`@dp/server` & `@dp/shared`)**: Provider-agnostic LLM client + guardrails + offline Copy-for-Chat prompt workflow.

### Technical Debt & Gaps Identified
1. **No Versioned Database Migrations**: `packages/server/src/db/client.ts` currently runs one `CREATE TABLE IF NOT EXISTS` script plus an inline `ALTER TABLE` check. System Design requires a formal `schema_migrations` table and ordered transactional migrations.
2. **No Frontend Testing Harness**: `@dp/web` had `typecheck` and `build` scripts, but no `vitest` + React Testing Library setup.
3. **No TanStack Query, Zustand, or React Flow**: `@dp/web` previously used manual `useEffect`/`fetch` calls; System Design benefits from TanStack Query caching/invalidation, Zustand UI state, and `@xyflow/react` for the Architecture Playground.
4. **No App-Level Docker Compose**: Only `docker/runner` existed for code sandboxing; no `docker-compose.yml` existed for running the platform itself.

---

## 5. Missing Infrastructure vs. Section 3 Stack

- **Section 3 vs. Existing Monorepo**: The prompt's Section 3 lists NestJS + TypeORM + PostgreSQL + Redis + BullMQ unless the repository already has a justified alternative. Because PatternForge already has a working Express + `node:sqlite` + Zod modular monolith with 40 passing tests and zero external daemon dependencies (and Docker Desktop is currently offline on the host), introducing a second backend framework and PostgreSQL/Redis daemons now would fragment the platform and block offline local-first execution.
- **Recommended Strategy**:
  1. **Extend `@dp/server`** with clean, dependency-injected System Design domain modules (`packages/server/src/system-design/`), formal versioned SQLite migrations (`schema_migrations`), strict foreign keys/unique constraints/indexes, and `/api/sd/*` routes while preserving every Design Patterns endpoint.
  2. **Upgrade `@dp/web`** with `@tanstack/react-query`, `zustand`, `@xyflow/react`, and Vitest + React Testing Library, plus a top-bar **Dual-Track Switcher (`Design Patterns | System Design`)** in `AppShell`.
  3. **Use a single local learner profile (`sd_user_profiles`)** editable in Settings (per `/grill-me` confirmation), matching PatternForge's frictionless offline UX while keeping the schema relational and ready for multi-user expansion later.
  4. **Provide `docker/app/Dockerfile` + `docker-compose.yml`** for reproducible containerized local development.
