# Architecture

## Monorepo Layout (npm Workspaces)

```
packages/
├── shared/    # Zod domain schemas (TS + C++20), API contracts, file-path sanitizer
├── content/   # 22 GoF pattern docs + 23 TypeScript & C++20 challenges (UI/server agnostic)
├── server/    # Express API, node:sqlite persistence, TS/C++ analyzers, execution service, AI layer
└── web/       # React 19 + Vite + Tailwind v4 + shadcn/ui + local Monaco IDE + SVG UML
docker/
└── runner/    # Hardened non-root Node 22 + TypeScript/Vitest + g++ (C++20) & dp_test.hpp runner
```

## Key Architectural Decisions & Trade-offs

### 1. Decoupled Content Package (`@dp/content`)
Challenges and pattern documentation live in `packages/content` and validate strictly against `@dp/shared` Zod schemas. The frontend never imports `ChallengeDefinition.hiddenTests`: the server strips `hiddenTests` via `toPublicChallenge()` before returning challenge payloads over HTTP.

### 2. Local SQLite Persistence via Node's Built-in `node:sqlite`
- **Choice**: `node:sqlite` (`DatabaseSync` in Node `v26.13.1`) with SQLite WAL mode and parameterized prepared statements in `packages/server/src/db/`.
- **Why**: The plan initially considered `drizzle-orm/node-sqlite`, which is not exported in `drizzle-orm@0.45.4`. Using Node's built-in SQLite 3.54.1 engine requires zero native C++ addon builds, zero extra runtime dependencies, and stores attempts (with `language`), per-language drafts (`challenge_drafts` keyed by `(challenge_id, language)`), AI reviews, notes, and masked settings locally in `./data/playground.db`.

### 3. Container-First Isolated Execution (`ExecutionService`)
- Learner TypeScript and C++20 code never executes inside the Express process.
- `buildJobWorkspace()` validates paths (`validateRelativeFilePath`), writes learner files under `src/`, and materializes **only one test phase at a time**—either `tests/visible.test.ts` / `tests/hidden.test.ts` for TypeScript or `tests/dp_test.hpp` + `tests/visible.test.cpp` / `tests/hidden.test.cpp` for C++20.
- `entrypoint.mjs` inspects `JOB_LANGUAGE` (`typescript` or `cpp`). For `cpp`, it compiles with `g++ -std=c++20 -O0 -Wall -Wextra` (or `clang++`) inside the container/sandbox, runs the compiled binary with `DP_REPORT_FILE`, parses GCC/Clang diagnostics into structured `CompilerDiagnostic[]`, and reports results cleanly.
- `DockerExecutionRunner` is the default (`RUNNER_MODE=docker`).
- `SubprocessExecutionRunner` requires explicit opt-in (`RUNNER_MODE=subprocess` AND `ALLOW_UNSAFE_LOCAL_SUBPROCESS=true`) and strips host secrets (`env`) while enforcing hard process-tree timeouts.

### 4. Local Bundled Monaco Editor & Declarative SVG UML
- `monaco-editor` and its Vite workers (`editor.worker`, `ts.worker`, `json.worker`) are bundled locally via `loader.config({ monaco })` so the IDE runs offline with zero CDN calls.
- Multi-file syntax & IntelliSense sync every file under `src/` to `monaco.editor.createModel(..., language, monaco.Uri.parse('file:///...'))`, switching seamlessly between `typescript` and `cpp` models.
- UML diagrams are rendered from typed `UmlDiagramSpec` data into deterministic dark-mode SVGs (`UmlClassDiagram.tsx`).

### 5. Dependency-Injected Express App (`createApp`)
`packages/server/src/app.ts` accepts `{ repo, executionService, aiReviewService, resolveAiProvider }` so tests run deterministically against `:memory:` SQLite and mocked AI providers without modifying production behavior.
