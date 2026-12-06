# Challenge Authoring Guide

Challenges are data-driven definitions stored in `packages/content/src/challenges/` and validated against `ChallengeDefinitionSchema` (`@dp/shared`). You can add new challenges without modifying the execution engine or frontend React components.

## Step-by-Step

1. **Create a Challenge File**: Add `packages/content/src/challenges/<your-challenge>.ts` exporting a `ChallengeDefinition`.
2. **Choose Metadata**:
   - `id`: unique kebab-case slug (e.g., `decorator-http-client`)
   - `patternId`: must match an ID in `PATTERN_MAP`
   - `difficulty`: `'beginner' | 'intermediate' | 'advanced' | 'expert'`
   - `mode`: `'implement' | 'refactor' | 'multi-pattern'`
3. **Author Starter Files**:
   - All files must live under `src/`.
   - Mark shared contract type files with `readOnly: true` if learners shouldn't break test imports.
   - Never include solution code in starter files (verified by `@dp/content` tests).
4. **Author Visible & Hidden Tests**:
   - Write standard Vitest suites importing from `../src/index.js`.
   - `visibleTests`: core happy-path and basic validation tests shown in detail to the learner.
   - `hiddenTests`: edge cases, immutability checks, and third-party extensibility tests (e.g. injecting a custom strategy/observer/subclass).
5. **Define Structural Rules (`structuralRules`)**:
   Use declarative rules evaluated by Layer 2 AST analysis:
   - `abstraction-exists`: checks for an interface/type alias/abstract class with `requiredMethods` and `minImplementors`
   - `no-concrete-coupling`: forbids importing, instantiating, or referencing concrete classes from a context/creator file
   - `no-type-switching`: limits `switch` statements and string-literal branching in a file
   - `runtime-setter-or-collection`: checks required methods on a target class
   - `abstract-creator-factory-method`: verifies abstract creator + abstract factory method + concrete creator subclasses
6. **Register & Verify**:
   - Export the challenge from `packages/content/src/challenges/index.ts` and `ALL_CHALLENGES`.
   - Add a reference solution fixture under `packages/server/src/__tests__/fixtures/` and verify `npm test` passes 100%.
