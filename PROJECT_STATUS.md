# Project Status

**Last Updated**: 2026-12-05
**Current Phase**: Multi-Language Platform (TypeScript + C++20) Verified

## Completed Tasks
- **Phase 0 & 1**: Root npm workspaces (`package.json`, `tsconfig.base.json`), `@dp/shared` Zod schemas (`SupportedLanguageSchema`: `'typescript' | 'cpp'`, `CppChallengeVariantSchema`) & `validateRelativeFilePath` / `validateSubmittedFiles` sanitizer (allowing `.ts`, `.cpp`, `.hpp`, `.h`, `.cc`, `.cxx`, `.json`, `.md`).
- **Phase 2**: `@dp/content` with all 22 GoF patterns (Creational: 5, Structural: 7, Behavioral: 10) + **23 data-driven challenges** covering **100% of all 22 patterns**, each with both TypeScript and **C++20** starter stubs, visible tests, hidden tests, and structural rules (`creational-cpp.ts`, `structural-cpp.ts`, `behavioral-cpp.ts`).
- **Phase 3**: `@dp/web` React 19 + Vite + Tailwind v4 + shadcn/ui + local Monaco Editor (cross-file TS IntelliSense, C++ highlighting via `.hpp`/`.cpp` model inference, **`TypeScript | C++20` language switcher** with per-language drafts, optional `monaco-vim` keybindings + relative line numbers + `:w` save) + SVG UML Class Diagram renderer + Dashboard, Patterns Library, Pattern Detail, Challenges, Playground, and Settings pages.
- **Phase 4**: `docker/runner` (`Dockerfile` with Node 22 + Vitest + `g++`, `dp_test.hpp` C++20 test harness, `entrypoint.mjs` supporting `JOB_LANGUAGE=cpp`, `vitest.config.mjs`) + `ExecutionService` with `DockerExecutionRunner` (default), explicit opt-in `SubprocessExecutionRunner`, temp workspace isolation, and hidden-test sanitization.
- **Phase 5**: Layer 2 TypeScript Compiler API AST validator (`ts-analyzer.ts`) + C++ static architectural analyzer (`cpp-analyzer.ts`) + `architectural-validator.ts` + Layer 3 AI architectural review (`provider.ts`, `prompt-builder.ts`, `review-service.ts`) with Zod validation and score guardrails.
- **Phase 6**: Local SQLite persistence via Node 26 built-in `node:sqlite` (`DatabaseSync`, WAL mode) for attempts (with `language`), per-language drafts (`challenge_drafts`), notes, AI reviews, masked AI settings, and dashboard stats/streaks.
- **Phase 7 & 8**: Full `typecheck`, `build`, 37 automated tests, live API smoke test, **Copy for Chat AI** (TS & C++20 prompts) + manual review import workflow, and **Vim keybindings** verified.

## In-Progress Tasks
- None.

## Pending Tasks (Optional / Host-Dependent)
- Build and test the live `dp-playground-runner:latest` Docker image once Docker Desktop daemon is running on the host (`npm run docker:build`).

## Known Bugs / Environment Notes
- **Docker Daemon Offline (`RUNNER_MODE=docker` default)**: `docker info` failed to connect to `//./pipe/dockerDesktopLinuxEngine` because Docker Desktop is not currently running on the host machine. Meanwhile, MinGW-W64 **`g++ 16.2.0`** is installed on Windows `PATH`, and live C++20 compilation, test binary execution, and diagnostic reporting were verified end-to-end via `SubprocessExecutionRunner` + `docker/runner/entrypoint.mjs`. Containerized execution args (`JOB_LANGUAGE=cpp`, `--network=none`, `--read-only`, `--cap-drop=ALL`) are unit-tested; to run via Docker Desktop, start Docker and run `npm run docker:build`, or set `RUNNER_MODE=subprocess` and `ALLOW_UNSAFE_LOCAL_SUBPROCESS=true` in `.env` for local `g++` dev execution.
- **Windows Non-Admin Symlinks**: In temp job directories on Windows without Developer Mode/elevation, `fs.symlink(..., 'junction')` raises `EPERM`; `docker/runner/entrypoint.mjs` automatically falls back to generating `tsconfig.runner.json` with explicit `vitest` path mapping plus a `resolve.alias` in `vitest.config.mjs`.

## Tests Executed & Results (Verified After Final Edits)
- `npm run typecheck`: **PASS** (0 errors across `@dp/shared`, `@dp/content`, `@dp/server`, `@dp/web`).
- `npm run build`: **PASS** (all 4 packages built; Vite bundled local Monaco workers).
- `npm test`: **PASS (40/40 tests across 8 test files)**:
  - `@dp/shared` (`src/__tests__/chat-export.test.ts` & `src/__tests__/sanitize.test.ts`): **8/8 passed** (includes C++ file extensions and `cpp` Chat AI code fences).
  - `@dp/content` (`src/__tests__/content.test.ts`): **4/4 passed** (validates all 22 patterns and all 23 challenges including C++20 variants and `cpp.hiddenTests` stripping).
  - `@dp/server` (`src/__tests__/cpp-support.test.ts`): **10/10 passed** (all 23 challenges have `.cpp`, Layer 2 C++ validation pass/reject checks, GCC/Clang diagnostic parser, `dp_test.hpp` workspace builder & `JOB_LANGUAGE=cpp` Docker args, per-language draft isolation, `language=cpp` AI review import, plus **3 live `g++ 16.2.0` C++20 E2E execution tests** passing visible/hidden/Layer 2 validation `overallScore: 100`, starter failures, and malformed C++ diagnostics).
  - `@dp/server` (`src/__tests__/architectural-validator.test.ts`): **6/6 passed** (including all 19 extended pattern challenge architectures).
  - `@dp/server` (`src/__tests__/curriculum-e2e.test.ts`): **2/2 passed** (full E2E `submit` verification across all 19 extended pattern challenges + starter failure spot-checks).
  - `@dp/server` (`src/__tests__/execution-and-security.test.ts`): **6/6 passed** (hardened Docker args check, starter-file failure check, initial 4 reference-solution E2E passes, malformed TS handling, infinite-loop timeout, secret & hidden-test redaction).
  - `@dp/server` (`src/__tests__/api-and-ai.test.ts`): **4/4 passed** (in-process Express HTTP lifecycle, hidden-test stripping, path traversal 400 rejection, persistence/streak, masked AI settings, AI JSON + manual Chat AI review import + score guardrails).
- **Live Server Smoke Test**: Started `packages/server/dist/index.js` on port `3199` with temp SQLite DB; verified HTTP `200` on `/api/health`, `/api/patterns`, `/api/challenges`, `/api/dashboard`.

## Important Architectural Decisions
1. **Built-in `node:sqlite` (`DatabaseSync`) instead of `drizzle-orm/node-sqlite`**: `drizzle-orm@0.45.4` does not export `drizzle-orm/node-sqlite`; Node `v26.13.1` includes built-in SQLite `3.54.1` via `node:sqlite` with full `@types/node` types and zero native addon compilation.
2. **Local Bundled Monaco + Vite Workers**: Eliminates external CDN dependency so the IDE works completely offline.
3. **Separated Visible vs. Hidden Test Phases**: Visible and hidden suites never share a workspace directory during execution, and hidden-phase stdout/stderr and test names/traces are redacted before leaving the server.

## Exact Next Steps
1. Start Docker Desktop on your machine and run `npm run docker:build`.
2. Start the platform with `npm run dev` (or for local testing without Docker, set `RUNNER_MODE=subprocess` and `ALLOW_UNSAFE_LOCAL_SUBPROCESS=true` in `.env`).
