import { describe, expect, it, vi } from 'vitest';
import { getChallengeById } from '@dp/content';
import { AutoExecutionRunner } from '../execution/auto-runner.js';
import type { DockerExecutionRunner } from '../execution/docker-runner.js';
import { ExecutionService } from '../execution/execution-service.js';
import type { PhaseRunOutput, PhaseRunRequest } from '../execution/runner-types.js';
import { SubprocessExecutionRunner } from '../execution/subprocess-runner.js';

describe('AutoExecutionRunner', () => {
  it('delegates to DockerExecutionRunner when Docker image is healthy and falls back to SubprocessExecutionRunner when unavailable', async () => {
    const dockerStub = {
      mode: 'docker',
      healthCheck: vi.fn().mockResolvedValue({
        mode: 'docker',
        available: true,
        message: 'Docker runner ready (dp-playground-runner:latest).',
      }),
      runPhase: vi.fn().mockResolvedValue({
        runnerMode: 'docker',
        timedOut: false,
        compilationSuccess: true,
        compilerDiagnostics: [],
        tests: [{ name: 'docker check', status: 'passed' }],
        total: 1,
        passed: 1,
        failed: 0,
        executionErrors: [],
        stdout: '',
        stderr: '',
        durationMs: 12,
      } satisfies PhaseRunOutput),
    } as unknown as DockerExecutionRunner;

    const subprocessStub = {
      mode: 'subprocess',
      healthCheck: vi.fn().mockResolvedValue({
        mode: 'subprocess',
        available: true,
        message: 'Local isolated subprocess runner active.',
      }),
      runPhase: vi.fn().mockResolvedValue({
        runnerMode: 'subprocess',
        timedOut: false,
        compilationSuccess: true,
        compilerDiagnostics: [],
        tests: [{ name: 'subprocess check', status: 'passed' }],
        total: 1,
        passed: 1,
        failed: 0,
        executionErrors: [],
        stdout: '',
        stderr: '',
        durationMs: 8,
      } satisfies PhaseRunOutput),
    } as unknown as SubprocessExecutionRunner;

    const autoRunner = new AutoExecutionRunner(dockerStub, subprocessStub);
    const req: PhaseRunRequest = {
      jobId: 'job-1',
      jobDir: '/tmp/job-1',
      phase: 'visible',
      language: 'typescript',
      timeoutMs: 5000,
    };

    const dockerHealth = await autoRunner.healthCheck();
    expect(dockerHealth.mode).toBe('docker');
    expect(dockerHealth.available).toBe(true);

    const dockerRes = await autoRunner.runPhase(req);
    expect(dockerRes.runnerMode).toBe('docker');

    vi.mocked(dockerStub.healthCheck).mockResolvedValue({
      mode: 'docker',
      available: false,
      message: 'Docker daemon is not reachable.',
    });

    const fallbackHealth = await autoRunner.healthCheck();
    expect(fallbackHealth.mode).toBe('subprocess');
    expect(fallbackHealth.available).toBe(true);

    const fallbackRes = await autoRunner.runPhase(req);
    expect(fallbackRes.runnerMode).toBe('subprocess');
  });

  it('evaluates Design Patterns visible tests via subprocess fallback when Docker is unavailable', async () => {
    const dockerOffline = {
      mode: 'docker',
      healthCheck: vi.fn().mockResolvedValue({
        mode: 'docker',
        available: false,
        message: 'Docker daemon is not reachable.',
      }),
      runPhase: vi.fn(),
    } as unknown as DockerExecutionRunner;

    const autoRunner = new AutoExecutionRunner(dockerOffline, new SubprocessExecutionRunner());
    const executionService = new ExecutionService(autoRunner, 15_000);
    const challenge = getChallengeById('strategy-payment');
    expect(challenge).toBeDefined();

    const result = await executionService.evaluate(
      challenge!,
      challenge!.starterFiles,
      'run',
      'typescript',
    );

    expect(result.executionResult.runnerMode).toBe('subprocess');
    expect(result.executionResult.runnerError).toBeUndefined();
    expect(result.executionResult.visible.total).toBeGreaterThan(0);
    expect(result.executionResult.visible.failed).toBeGreaterThan(0);
    expect(result.passedAll).toBe(false);
  }, 20_000);
});
