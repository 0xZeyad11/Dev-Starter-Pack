# System Architecture — Dual-Track PatternForge & System Design

## 1. High-Level Monorepo Architecture

The platform runs as a unified, local-first modular monolith across four npm workspaces:

```text
packages/
├── shared/    # @dp/shared  — Zod schemas, discriminated unions, rank/skill metadata, sanitizers
├── content/   # @dp/content — Static data-driven curricula (22 GoF patterns + SD Worlds & Lessons)
├── server/    # @dp/server  — Express 4 modular API + node:sqlite + isolated code runner + AI layer
└── web/       # @dp/web     — React 19 + Vite + TanStack Query + Zustand + Tailwind v4 + Monaco + React Flow
```

## 2. Backend Module Boundaries (`packages/server/src/`)

Design Patterns modules (`db/`, `execution/`, `evaluation/`, `ai/`) remain intact. System Design lives in a clean modular domain under `packages/server/src/system-design/`:

- `challenge-evaluator.ts`: Pure deterministic evaluation functions for `knowledge`, `scenario`, `capacity-estimation`, `failure-investigation`, and `tradeoff` challenges. No database or HTTP dependencies.
- `spaced-repetition.ts`: Pure SM-2-inspired interval, ease factor, due-timestamp, and mastery-estimate calculator.
- `gamification-service.ts`: Pure XP award policy (anti-farming), rank lookup, skill delta aggregation, and achievement unlock detector.
- `sd-repository.ts`: Transactional SQLite repository (`node:sqlite` `DatabaseSync`) enforcing `BEGIN` / `COMMIT` / `ROLLBACK` across attempt logging, XP grants, skill updates, achievement unlocks, and spaced-repetition updates.
- `sd-router.ts`: Thin Express router mounted at `/api/sd`. Validates all inputs with Zod schemas, delegates business logic to services/repository, strips answer keys via `toPublicSdChallenge()`, and delegates optional AI trade-off feedback to the shared `AiProvider` infrastructure.

## 3. Frontend Architecture (`packages/web/src/`)

- **Server State**: Managed via `@tanstack/react-query` (`QueryClientProvider` in `main.tsx`) with query invalidation on challenge submit, lesson completion, and profile updates.
- **Client UI State**: Managed via `zustand` (`stores/track-store.ts`) for active track (`design-patterns` | `system-design`) synchronized with route prefixes (`/sd*` vs. PatternForge routes).
- **Dual-Track Navigation**: `AppShell.tsx` renders a compact header track switcher (`Design Patterns | System Design`) and swaps navigation tabs seamlessly while keeping `Settings` and system status badges shared.
- **Reusable Learning Engine**:
  - `SdLessonPage` + `ArchitectureDiagram` render any data-driven `SdLessonDefinition` without per-lesson custom React pages.
  - `ChallengeWorkspace` renders and grades any `SdPublicChallenge` via discriminated switching on `challenge.type`.

## 4. Offline-First & AI Design

- **100% Functional Offline**: Every lesson, SVG diagram, challenge evaluation, XP/rank calculation, skill tree, achievement, and spaced-repetition queue operates deterministically with zero external network calls or API keys.
- **Optional AI Enhancement**: Reuses the existing `Settings` AI provider (`Ollama`, `OpenAI-compatible`, `OpenRouter`, `Anthropic`, `Gemini`) for optional architectural/trade-off feedback (`POST /api/sd/challenges/:challengeId/ai-feedback`), plus Copy-for-Chat prompt generation (`buildSdChatPrompt`) for offline external LLM critique.
