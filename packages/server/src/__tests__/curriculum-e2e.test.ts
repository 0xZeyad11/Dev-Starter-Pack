import { describe, expect, it } from 'vitest';
import { ALL_CHALLENGES } from '@dp/content';
import { ExecutionService } from '../execution/execution-service.js';
import { SubprocessExecutionRunner } from '../execution/subprocess-runner.js';
import { EXTENDED_REFERENCE_SOLUTIONS } from './fixtures/extended-solutions.js';

describe('Full 22-Pattern Curriculum E2E Verification', () => {
  it('verifies all 19 extended pattern challenges pass visible, hidden, and AST evaluation', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 15_000);
    const entries = Object.entries(EXTENDED_REFERENCE_SOLUTIONS);
    expect(entries).toHaveLength(19);

    // Run in batches of 4 to avoid saturating worker processes on Windows
    const batchSize = 4;
    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      const outcomes = await Promise.all(
        batch.map(async ([challengeId, files]) => {
          const challenge = ALL_CHALLENGES.find((c) => c.id === challengeId)!;
          const out = await service.evaluate(challenge, files, 'submit');
          return { challengeId, out };
        }),
      );

      for (const { challengeId, out } of outcomes) {
        expect(out.executionResult.compilationSuccess, `${challengeId} compile`).toBe(true);
        expect(out.executionResult.visible.total, `${challengeId} visible total`).toBeGreaterThan(0);
        expect(out.executionResult.visible.passed, `${challengeId} visible pass`).toBe(
          out.executionResult.visible.total,
        );
        expect(out.executionResult.hidden?.total, `${challengeId} hidden total`).toBeGreaterThan(0);
        expect(out.executionResult.hidden?.passed, `${challengeId} hidden pass`).toBe(
          out.executionResult.hidden?.total,
        );
        expect(out.validationResult.passed, `${challengeId} AST`).toBe(true);
        expect(out.overallScore, `${challengeId} score`).toBe(100);
        expect(out.passedAll, `${challengeId} passedAll`).toBe(true);
      }
    }
  }, 120_000);

  it('spot-checks that extended challenge starter stubs fail behavioral tests', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 15_000);
    for (const id of ['abstract-factory-cloud', 'decorator-http-pipeline', 'visitor-ast-expressions']) {
      const challenge = ALL_CHALLENGES.find((c) => c.id === id)!;
      const out = await service.evaluate(challenge, challenge.starterFiles, 'run');
      expect(out.passedAll).toBe(false);
    }
  }, 30_000);
});
