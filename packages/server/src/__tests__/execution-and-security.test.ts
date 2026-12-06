import { describe, expect, it } from 'vitest';
import {
  FACTORY_METHOD_EXPORTER_CHALLENGE,
  OBSERVER_MARKET_FEED_CHALLENGE,
  STRATEGY_PAYMENT_CHALLENGE,
  STRATEGY_SHIPPING_REFACTOR_CHALLENGE,
} from '@dp/content';
import { buildDockerRunArgs } from '../execution/docker-runner.js';
import { ExecutionService } from '../execution/execution-service.js';
import { SubprocessExecutionRunner } from '../execution/subprocess-runner.js';
import {
  FACTORY_METHOD_EXPORTER_SOLUTION,
  OBSERVER_MARKET_FEED_SOLUTION,
  STRATEGY_PAYMENT_SOLUTION,
  STRATEGY_SHIPPING_REFACTOR_SOLUTION,
} from './fixtures/reference-solutions.js';

describe('Layer 1: Execution Isolation & Security', () => {
  it('constructs hardened Docker run arguments with zero network, non-root, read-only rootfs, and resource caps', () => {
    const { containerName, args } = buildDockerRunArgs(
      {
        jobId: '1234567890abcdef',
        jobDir: '/tmp/dp-job-test',
        phase: 'hidden',
        language: 'typescript',
        timeoutMs: 15000,
      },
      { imageName: 'dp-playground-runner:latest' },
    );

    expect(containerName).toContain('dp-job-1234567890ab-hidden');
    expect(args).toContain('--network=none');
    expect(args).toContain('--read-only');
    expect(args).toContain('--cap-drop=ALL');
    expect(args).toContain('--security-opt=no-new-privileges:true');
    expect(args).toContain('--user=10001:10001');
    expect(args).toContain('--cpus=0.5');
    expect(args).toContain('--memory=256m');
    expect(args).toContain('--pids-limit=64');
    expect(args).toContain('--tmpfs=/tmp:rw,nosuid,nodev,noexec,size=64m');
    expect(args.join(' ')).toContain('target=/workspace,readonly');
    expect(args.join(' ')).not.toContain('docker.sock');

    const cppRun = buildDockerRunArgs(
      {
        jobId: '1234567890abcdef',
        jobDir: '/tmp/dp-job-cpp',
        phase: 'visible',
        language: 'cpp',
        timeoutMs: 15000,
      },
      { imageName: 'dp-playground-runner:latest' },
    );
    expect(cppRun.args).toContain('--tmpfs=/tmp:rw,nosuid,nodev,exec,size=64m');
  });

  it('fails behavioral tests on unedited starter files', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 15_000);
    const out = await service.evaluate(
      STRATEGY_PAYMENT_CHALLENGE,
      STRATEGY_PAYMENT_CHALLENGE.starterFiles,
      'run',
    );
    expect(out.passedAll).toBe(false);
    expect(out.executionResult.visible.failed).toBeGreaterThan(0);
  }, 15_000);

  it('passes visible, hidden, and architectural validation deterministically for all 4 challenges', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 15_000);

    const cases = [
      { challenge: STRATEGY_PAYMENT_CHALLENGE, files: STRATEGY_PAYMENT_SOLUTION },
      { challenge: OBSERVER_MARKET_FEED_CHALLENGE, files: OBSERVER_MARKET_FEED_SOLUTION },
      { challenge: FACTORY_METHOD_EXPORTER_CHALLENGE, files: FACTORY_METHOD_EXPORTER_SOLUTION },
      { challenge: STRATEGY_SHIPPING_REFACTOR_CHALLENGE, files: STRATEGY_SHIPPING_REFACTOR_SOLUTION },
    ];

    for (const item of cases) {
      const result = await service.evaluate(item.challenge, item.files, 'submit');
      expect(result.executionResult.compilationSuccess).toBe(true);
      expect(result.executionResult.visible.total).toBeGreaterThan(0);
      expect(result.executionResult.visible.passed).toBe(result.executionResult.visible.total);
      expect(result.executionResult.hidden?.total).toBeGreaterThan(0);
      expect(result.executionResult.hidden?.passed).toBe(result.executionResult.hidden?.total);
      expect(result.validationResult.passed).toBe(true);
      expect(result.overallScore).toBe(100);
      expect(result.passedAll).toBe(true);
    }
  }, 60_000);

  it('handles malformed TypeScript submissions cleanly without crashing', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 15_000);
    const brokenFiles = STRATEGY_PAYMENT_SOLUTION.map((f) =>
      f.path === 'src/payment-processor.ts'
        ? { path: f.path, content: 'export class PaymentProcessor { broken syntax :::' }
        : f,
    );

    const out = await service.evaluate(STRATEGY_PAYMENT_CHALLENGE, brokenFiles, 'run');
    expect(out.executionResult.compilationSuccess).toBe(false);
    expect(out.executionResult.compilerDiagnostics.length).toBeGreaterThan(0);
    expect(out.overallScore).toBe(0);
    expect(out.passedAll).toBe(false);
  }, 15_000);

  it('terminates infinite loops via strict timeout', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 3_500);
    const infiniteLoopFiles = STRATEGY_PAYMENT_SOLUTION.map((f) =>
      f.path === 'src/payment-processor.ts'
        ? {
            path: f.path,
            content: `import type { PaymentStrategy } from './payment-strategy.js';
import type { PaymentRequest, PaymentResult } from './types.js';
export class PaymentProcessor {
  constructor(private strategy: PaymentStrategy) {}
  setStrategy(s: PaymentStrategy) { this.strategy = s; }
  process(req: PaymentRequest): PaymentResult {
    while (true) {}
  }
}
`,
          }
        : f,
    );

    const out = await service.evaluate(STRATEGY_PAYMENT_CHALLENGE, infiniteLoopFiles, 'run');
    expect(out.executionResult.timedOut).toBe(true);
    expect(out.passedAll).toBe(false);
  }, 15_000);

  it('strips host secrets and never leaks hidden test source code or hidden-phase stdout', async () => {
    process.env.SUPER_SECRET_API_KEY = 'do-not-leak-me-12345';
    try {
      const service = new ExecutionService(new SubprocessExecutionRunner(), 15_000);
      const noisyFiles = STRATEGY_PAYMENT_SOLUTION.map((f) =>
        f.path === 'src/payment-processor.ts'
          ? {
              path: f.path,
              content: f.content.replace(
                'return this.strategy.pay({',
                'console.log("ENV_CHECK:" + JSON.stringify(globalThis));\n    return this.strategy.pay({',
              ),
            }
          : f,
      );

      const out = await service.evaluate(STRATEGY_PAYMENT_CHALLENGE, noisyFiles, 'submit');
      const serialized = JSON.stringify(out.executionResult);

      expect(serialized).not.toContain('do-not-leak-me-12345');
      expect(serialized).not.toContain('tx-crypto-1');
      expect(serialized).not.toContain('Settled on-chain');
      for (const hiddenTest of out.executionResult.hidden?.tests ?? []) {
        expect(hiddenTest.name).toMatch(/^Hidden Test #\d+$/);
      }
    } finally {
      delete process.env.SUPER_SECRET_API_KEY;
    }
  }, 20_000);
});
