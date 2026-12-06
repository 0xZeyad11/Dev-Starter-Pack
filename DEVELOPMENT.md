# Development Guide

## Prerequisites

- **Node.js**: v22+ (tested on Node `v26.13.1`, which includes built-in `node:sqlite`)
- **npm**: v10+ (tested on `11.20.0`)
- **Docker**: Recommended for isolated container execution (`dp-playground-runner:latest`, which bundles Node 22 + Vitest + `g++` for C++20)
- **C++ Compiler (Optional for subprocess mode)**: In `RUNNER_MODE=docker`, `g++` runs inside the container; in `RUNNER_MODE=subprocess`, running C++20 challenges requires `g++` or `clang++` on host `PATH`.

## Workspace Commands

Run from repository root:

```bash
# Typecheck all 4 packages in strict mode
npm run typecheck

# Build all packages (shared -> content -> server -> web)
npm run build

# Run automated test suites across shared, content, and server
npm test

# Build the Docker runner image
npm run docker:build

# Start API server (3001) + Vite frontend (5173) concurrently
npm run dev
```

## Environment Variables

Copy `.env.example` to `.env` if you want to customize ports, runner mode, or AI defaults:

- `PORT=3001` — Express API port
- `DP_DB_PATH=./data/playground.db` — SQLite database file path
- `RUNNER_MODE=docker` — Default container execution (`docker` or `subprocess`)
- `ALLOW_UNSAFE_LOCAL_SUBPROCESS=false` — Must be `true` to enable `RUNNER_MODE=subprocess` when Docker is unavailable
- `RUNNER_DOCKER_IMAGE=dp-playground-runner:latest` — Runner image tag
- `RUNNER_TIMEOUT_MS=15000` — Execution timeout per phase in milliseconds
- `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` — Optional AI review configuration (can also be configured in `/settings`)

## Package Scripts

- `@dp/shared`: `npm run build --workspace=@dp/shared`, `npm run test --workspace=@dp/shared`
- `@dp/content`: `npm run build --workspace=@dp/content`, `npm run test --workspace=@dp/content`
- `@dp/server`: `npm run dev --workspace=@dp/server`, `npm run test --workspace=@dp/server`
- `@dp/web`: `npm run dev --workspace=@dp/web`, `npm run build --workspace=@dp/web`
