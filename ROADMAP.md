# Roadmap

## Initial MVP (Completed)

- [x] **Phase 0: Repository & Toolchain Inspection** — Inspected Node `v26.13.1`, npm `11.20.0`, Docker CLI `29.9.3`, built-in `node:sqlite`.
- [x] **Phase 1: Foundation** — Configured npm workspaces (`@dp/shared`, `@dp/content`, `@dp/server`, `@dp/web`), strict TypeScript, Tailwind CSS v4, shadcn/ui primitives, and Zod contracts.
- [x] **Phase 2: Learning Content** — Authored all 22 GoF patterns (5 Creational, 7 Structural, 10 Behavioral) with authoritative GoF intents, UML specs, TypeScript examples, trade-offs, and pitfalls.
- [x] **Phase 3: Playground UI** — Integrated locally bundled Monaco Editor (`@monaco-editor/react` + Vite workers), multi-file TypeScript models, file explorer, resizable panels, SVG UML renderer, Dashboard, Pattern Library, Challenges list, and Settings.
- [x] **Phase 4: Execution Engine** — Built hardened `docker/runner` image definition (`Dockerfile`, `entrypoint.mjs`, `vitest.config.mjs`), `DockerExecutionRunner` (default), explicit opt-in `SubprocessExecutionRunner`, workspace builder, and hidden-test output sanitizer.
- [x] **Phase 5: Evaluation** — Implemented TypeScript Compiler API Layer 2 AST/structural validator (`ts-analyzer.ts`, `architectural-validator.ts`), deterministic scoring, and Layer 3 provider-independent AI review (`OpenAiCompatible`, `Anthropic`, `Gemini`, `Ollama`) with Zod & score guardrails.
- [x] **Phase 6: Persistence** — Implemented local SQLite persistence via `node:sqlite` (`DatabaseSync` in WAL mode) for attempts, drafts, AI reviews, personal notes, settings, and dashboard streak tracking.
- [x] **Phase 7: Initial Curriculum** — Implemented and verified 4 complete challenges (`strategy-payment`, `observer-market-feed`, `factory-method-exporter`, `strategy-shipping-refactor`).
- [x] **Phase 8: Quality Assurance** — Verified typecheck, production build, automated unit/integration/security/E2E tests, and live API smoke test.
- [x] **Full 22-Pattern Curriculum Expansion** — Authored and verified 19 additional challenges (23 total) so every Creational, Structural, and Behavioral pattern has an interactive challenge.

## Future Enhancements (Post-MVP)

- [ ] Add multi-pattern Expert-level architectural capstone challenges (`mode: 'multi-pattern'`).
- [ ] Run `npm run docker:build` and live container execution tests when Docker Desktop daemon is started.
