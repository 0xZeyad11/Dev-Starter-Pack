# Three-Layer Evaluation System

## Overview

Every submission is evaluated independently across three deterministic/AI layers:

### Layer 1: Behavioral Correctness (`ExecutionService`)
- Runs `tsc --noEmit` under strict mode (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`).
- On **Run Tests**: executes `visibleTests` via Vitest in isolation.
- On **Submit**: executes `visibleTests` in Phase A and `hiddenTests` in Phase B.
- Produces structured `ExecutionResult` with compiler diagnostics, per-test pass/fail, execution errors, timeout status, duration, and sanitized hidden summaries.

### Layer 2: Architectural Validation (`ts-analyzer.ts` & `architectural-validator.ts`)
- Uses the TypeScript Compiler API (`ts.createProgram`) in-memory without executing untrusted code.
- Checks general TypeScript hygiene (strict compilation, zero explicit `any` or `@ts-ignore` suppressions).
- Evaluates challenge-specific `StructuralRuleSpec` assertions while accepting valid structural TypeScript implementations (not requiring exact match to a single reference class layout).

### Overall Deterministic Score (`score-calculator.ts`)
- Combines behavioral pass rate (70%) and architectural validation score (30%).
- Caps score at `0` on compilation failure or timeout, and caps at `<= 65` if any behavioral test fails.
- Marks a challenge `completed` only on `submit` when compilation, visible tests, hidden tests, and structural rules all pass.

### Layer 3: AI Architectural Review (`AiReviewService`)
- Receives challenge requirements, learner source files, sanitized deterministic test summary, and Layer 2 structural findings.
- Enforces strict JSON output validated by `AiReviewResponseSchema` (8 required fields: `summary`, `architectureScore`, `strengths`, `issues`, `improvements`, `conceptualMistakes`, `suggestedRefactoring`, `learningRecommendations`).
- Enforces deterministic guardrails: if compilation failed, caps AI `architectureScore <= 40` and prepends a definite issue; if tests failed or have not run, caps `architectureScore <= 65`–`70`.
