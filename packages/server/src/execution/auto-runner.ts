import type { DockerExecutionRunner } from './docker-runner.js';
import type {
  ExecutionRunner,
  PhaseRunOutput,
  PhaseRunRequest,
  RunnerHealth,
} from './runner-types.js';
import type { SubprocessExecutionRunner } from './subprocess-runner.js';

/**
 * Selects Docker isolation when a compatible container image is available and
 * falls back seamlessly to SubprocessExecutionRunner for zero-setup local dev.
 */
export class AutoExecutionRunner implements ExecutionRunner {
  readonly mode = 'subprocess' as const;

  constructor(
    private readonly dockerRunner: DockerExecutionRunner,
    private readonly subprocessRunner: SubprocessExecutionRunner,
  ) {}

  async healthCheck(): Promise<RunnerHealth> {
    const dockerHealth = await this.dockerRunner.healthCheck();
    if (dockerHealth.available) {
      return dockerHealth;
    }

    const subHealth = await this.subprocessRunner.healthCheck();
    return {
      mode: 'subprocess',
      available: subHealth.available,
      message: subHealth.available
        ? 'Local isolated subprocess runner active (Docker unavailable; run "npm run docker:build" for container isolation).'
        : subHealth.message,
    };
  }

  async runPhase(request: PhaseRunRequest): Promise<PhaseRunOutput> {
    const dockerHealth = await this.dockerRunner.healthCheck();
    const dockerSupportsRequest =
      dockerHealth.available &&
      (request.language !== 'cpp' || !dockerHealth.message.includes('TypeScript only'));

    if (dockerSupportsRequest) {
      return this.dockerRunner.runPhase(request);
    }

    return this.subprocessRunner.runPhase(request);
  }
}
