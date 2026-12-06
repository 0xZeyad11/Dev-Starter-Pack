# CoreCraft — Design Patterns & System Design Studio

A local-first, LeetCode-style interactive software engineering learning platform for mastering software design patterns in **TypeScript** and **C++20** through deterministic automated tests, static/AST architectural validation, and optional AI architectural critique.

## Core Philosophy

- **Learner writes the code; platform evaluates it.** Starter files never include solutions.
- **Three independent evaluation layers:**
  1. **Behavioral Correctness**: Deterministic visible and hidden Vitest suites (TypeScript) and `dp_test.hpp` / `g++ -std=c++20` suites (C++20) executed in an isolated environment.
  2. **Architectural Validation**: TypeScript Compiler API (`ts.createProgram`) AST analysis and C++ header/class static analysis (`cpp-analyzer.ts`) verifying abstraction boundaries, virtual destructors, decoupling, and pattern structure—without rejecting valid alternative implementations.
  3. **Optional AI Architectural Review**: Provider-independent structured JSON critique (Ollama local, OpenAI-compatible, OpenRouter, Anthropic, Gemini) constrained by deterministic test guardrails.
- **100% Local-First**: Runs offline without any AI API key. Uses Node's built-in `node:sqlite` (`DatabaseSync`), local Monaco Editor + TypeScript workers, and local Docker container isolation.

## Implemented Curriculum & Features

- **Dashboard**: Total completions, overall progress, category mastery, learning streak, 30-day activity grid, recently attempted challenges, and challenges awaiting improvement.
- **22 Design Patterns Library**: All 5 Creational, 7 Structural, and 10 Behavioral Gang of Four patterns with authoritative GoF intents, when-to-use / when-not-to-use guides, declarative SVG UML class diagrams, original TypeScript examples, pitfalls, and related pattern links.
- **23 Interactive Challenges (100% Coverage of All 22 GoF Patterns)**:
  - **Creational (5)**: Factory Method (`factory-method-exporter`), Abstract Factory (`abstract-factory-cloud`), Builder (`builder-http-request`), Singleton (`singleton-config-registry`), Prototype (`prototype-workflow-template`).
  - **Structural (7)**: Adapter (`adapter-telemetry`), Bridge (`bridge-alert-channels`), Composite (`composite-permission-tree`), Decorator (`decorator-http-pipeline`), Facade (`facade-order-checkout`), Flyweight (`flyweight-token-styles`), Proxy (`proxy-secret-vault`).
  - **Behavioral (11)**: Strategy (`strategy-payment`, `strategy-shipping-refactor`), Observer (`observer-market-feed`), Chain of Responsibility (`chain-request-pipeline`), Command (`command-text-editor`), Iterator (`iterator-paged-feed`), Mediator (`mediator-checkout-form`), Memento (`memento-document-snapshots`), State (`state-order-lifecycle`), Template Method (`template-method-data-pipeline`), Visitor (`visitor-ast-expressions`).
- **Multi-File IDE Playground**: Resizable panels, file explorer (`.ts` and C++ `.hpp`/`.cpp`/`.h`), **TypeScript | C++20 language switcher** per challenge with isolated per-language drafts, local Monaco Editor with cross-file TypeScript IntelliSense and C++ highlighting, optional **Vim keybindings** (`monaco-vim` with status bar, relative line numbers, and `:w` draft saving), auto-saved drafts, progressive hints, pattern comparison prompts, clickable compiler errors, attempt history reloading, one-click **Copy for Chat AI** (plus optional JSON reply import for ChatGPT/Claude/Gemini without API keys), and personal learning notes.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Build all workspace packages
npm run build

# 3. Build the isolated Docker execution runner image (recommended for full container isolation)
npm run docker:build

# 4. Start backend API (port 3001) + Vite frontend (port 5173)
npm run dev
```

For local development without Docker running, see [DEVELOPMENT.md](./DEVELOPMENT.md) for explicit subprocess runner opt-in configuration.

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Monorepo packages, data flow, and persistence design
- [DEVELOPMENT.md](./DEVELOPMENT.md) — Commands, scripts, testing, and local dev workflow
- [SECURITY.md](./SECURITY.md) — Untrusted code execution threat model and sandbox controls
- [ROADMAP.md](./ROADMAP.md) — Implementation phases and future expansions
- [docs/challenge-authoring.md](./docs/challenge-authoring.md) — Authoring data-driven challenges with Zod
- [docs/evaluation-system.md](./docs/evaluation-system.md) — Three-layer evaluation architecture
- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — Current verified state, test results, and next steps
