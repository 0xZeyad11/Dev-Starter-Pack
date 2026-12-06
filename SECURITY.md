# Security Architecture & Threat Model

All learner-submitted code (TypeScript and C++20) is treated as untrusted input.

## Defense-in-Depth Controls

### 1. Path & Payload Sanitization (`packages/shared/src/sanitize.ts`)
- `validateRelativeFilePath()` restricts all learner files to `src/*.ts`, `src/*.cpp`, `src/*.hpp`, `src/*.h`, `src/*.cc`, `src/*.cxx`, `src/*.json`, or `src/*.md`.
- Rejects `..`, `.`, empty segments, leading `/`, Windows drive letters (`C:\...`), and null bytes.
- Rejects attempts to overwrite `tests/`, `tsconfig.json`, `package.json`, `vitest.config.*`, `CMakeLists.txt`, `Makefile`, `node_modules/`, or `.git/`.
- Enforces payload caps: max 30 files, max 64 KB per file, max 512 KB total.

### 2. Hidden Test Protection
- `toPublicChallenge()` strips both `hiddenTests` and `cpp.hiddenTests` before serving challenge definitions to the UI.
- Phase separation: visible tests run in their own workspace containing ONLY `tests/visible.test.ts` (or `tests/visible.test.cpp`); hidden tests run only on `POST /api/challenges/:id/submit` in a separate workspace containing ONLY `tests/hidden.test.ts` (or `tests/hidden.test.cpp`).
- `sanitizeHiddenTests()` replaces hidden test names with `Hidden Test #N`, strips stack traces/assertions, and discards all hidden-phase `stdout`/`stderr` so code cannot exfiltrate hidden tests or environment details via `console.log`.
- AI review prompts receive only hidden pass/fail counts—never hidden test source code.

### 3. Isolated Execution (`DockerExecutionRunner`, Default)
Each test phase executes inside a disposable Docker container (`docker/runner/Dockerfile`) built with:
- `--network=none` (zero outbound or inbound network access)
- `--read-only` root filesystem with `--tmpfs=/tmp:rw,nosuid,size=64m`
- `--cap-drop=ALL` and `--security-opt=no-new-privileges:true`
- `--user=10001:10001` (unprivileged non-root `runner` user)
- `--cpus=0.5`, `--memory=256m`, `--memory-swap=256m`, `--pids-limit=64`
- `--mount type=bind,source=<jobDir>,target=/workspace,readonly` (learner workspace mounted read-only; container copies to `/tmp/job` internally)
- No host Docker socket mounted; no host environment secrets passed.
- Hard timeout (`RUNNER_TIMEOUT_MS`) triggers `docker rm -f <containerName>` on expiration.

### 4. Local Subprocess Opt-In (`SubprocessExecutionRunner`)
Intended only for local development without a Docker daemon; requires BOTH `RUNNER_MODE=subprocess` AND `ALLOW_UNSAFE_LOCAL_SUBPROCESS=true`. Strips all host secrets from `env`, sets an isolated `HOME`/`TMPDIR`, and kills the entire process tree on timeout.

### 5. Secret & AI Key Hygiene
- API keys saved via `/api/settings/ai` are stored locally in SQLite and never returned raw by `GET /api/settings/ai` or `GET /api/health` (only `hasApiKey: boolean`).
- AI provider outputs are parsed and validated strictly with `AiReviewResponseSchema` and bounded by deterministic compilation/test guardrails.
