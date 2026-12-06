import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { SupportedLanguage } from '@dp/shared';
import type {
  ExecutionRunner,
  PhaseRunOutput,
  PhaseRunRequest,
  RunnerHealth,
} from './runner-types.js';

const execFileAsync = promisify(execFile);

const RESULT_START = '__DP_RESULT_START__';
const RESULT_END = '__DP_RESULT_END__';

export interface DockerRunnerOptions {
  imageName: string;
  cpus?: string;
  memory?: string;
  pidsLimit?: number;
}

export function buildDockerRunArgs(
  request: PhaseRunRequest,
  options: DockerRunnerOptions,
): { containerName: string; args: string[] } {
  const containerName = `dp-job-${request.jobId.slice(0, 12)}-${request.phase}`;
  const tmpfsSpec =
    request.language === 'cpp'
      ? '--tmpfs=/tmp:rw,nosuid,nodev,exec,size=64m'
      : '--tmpfs=/tmp:rw,nosuid,nodev,noexec,size=64m';
  const args = [
    'run',
    '--rm',
    '--name',
    containerName,
    '--network=none',
    '--read-only',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges:true',
    '--user=10001:10001',
    `--cpus=${options.cpus ?? '0.5'}`,
    `--memory=${options.memory ?? '256m'}`,
    `--memory-swap=${options.memory ?? '256m'}`,
    `--pids-limit=${options.pidsLimit ?? 64}`,
    tmpfsSpec,
    '--mount',
    `type=bind,source=${request.jobDir},target=/workspace,readonly`,
    '-e',
    `JOB_PHASE=${request.phase}`,
    '-e',
    `JOB_LANGUAGE=${request.language}`,
    '-e',
    'NODE_ENV=test',
    options.imageName,
  ];
  return { containerName, args };
}

export function parseRunnerJsonOutput(rawStdout: string): Omit<PhaseRunOutput, 'runnerMode' | 'timedOut'> | null {
  const startIdx = rawStdout.indexOf(RESULT_START);
  const endIdx = rawStdout.indexOf(RESULT_END);
  if (startIdx < 0 || endIdx <= startIdx) {
    return null;
  }
  const jsonSlice = rawStdout.slice(startIdx + RESULT_START.length, endIdx).trim();
  const parsed = JSON.parse(jsonSlice) as Omit<PhaseRunOutput, 'runnerMode' | 'timedOut'>;
  return parsed;
}

export function detectOutdatedCppRunnerError(
  language: SupportedLanguage,
  parsed: Omit<PhaseRunOutput, 'runnerMode' | 'timedOut'>,
): string | undefined {
  if (language !== 'cpp' || parsed.compilationSuccess) {
    return undefined;
  }
  const combined = [...parsed.executionErrors, parsed.stdout, parsed.stderr].join('\n');
  if (combined.includes('TS5058') || combined.includes('tsconfig.json')) {
    return 'Your Docker runner image (dp-playground-runner:latest) is outdated and does not include C++20 support yet. Rebuild it with "npm run docker:build" (or switch to RUNNER_MODE=subprocess + ALLOW_UNSAFE_LOCAL_SUBPROCESS=true in .env to use local g++).';
  }
  return undefined;
}

export class DockerExecutionRunner implements ExecutionRunner {
  readonly mode = 'docker' as const;

  constructor(private readonly options: DockerRunnerOptions) {}

  async healthCheck(): Promise<RunnerHealth> {
    try {
      await execFileAsync('docker', ['info', '--format', '{{.ServerVersion}}'], { timeout: 3000 });
    } catch (err) {
      return {
        mode: 'docker',
        available: false,
        message: `Docker daemon is not reachable (${err instanceof Error ? err.message : String(err)}). Start Docker Desktop or configure local dev runner.`,
      };
    }

    try {
      const { stdout } = await execFileAsync(
        'docker',
        [
          'image',
          'inspect',
          '--format',
          '{{index .Config.Labels "dp.runner.languages"}}',
          this.options.imageName,
        ],
        { timeout: 3000 },
      );
      const langs = stdout.trim();
      if (!langs.split(',').includes('cpp')) {
        return {
          mode: 'docker',
          available: true,
          message: `Docker runner ready (${this.options.imageName}) — TypeScript only; run "npm run docker:build" to enable C++20.`,
        };
      }
      return {
        mode: 'docker',
        available: true,
        message: `Docker runner ready (${this.options.imageName}).`,
      };
    } catch {
      return {
        mode: 'docker',
        available: false,
        message: `Runner image "${this.options.imageName}" not built yet. Run "npm run docker:build".`,
      };
    }
  }

  async runPhase(request: PhaseRunRequest): Promise<PhaseRunOutput> {
    const startedAt = Date.now();
    const { containerName, args } = buildDockerRunArgs(request, this.options);

    return new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const child = execFile(
        'docker',
        args,
        { maxBuffer: 2 * 1024 * 1024 },
        async (error) => {
          clearTimeout(timer);
          if (timedOut) {
            resolve({
              runnerMode: 'docker',
              timedOut: true,
              compilationSuccess: true,
              compilerDiagnostics: [],
              tests: [],
              total: 0,
              passed: 0,
              failed: 0,
              executionErrors: [`Execution timed out after ${request.timeoutMs}ms.`],
              stdout,
              stderr,
              durationMs: Date.now() - startedAt,
            });
            return;
          }

          const parsed = parseRunnerJsonOutput(stdout);
          if (parsed) {
            const staleMsg = detectOutdatedCppRunnerError(request.language, parsed);
            resolve({
              ...parsed,
              ...(staleMsg && !parsed.runnerError ? { runnerError: staleMsg } : {}),
              runnerMode: 'docker',
              timedOut: false,
            });
            return;
          }

          const errMsg = error ? error.message : 'Docker runner exited without structured output.';
          resolve({
            runnerMode: 'docker',
            runnerError: errMsg,
            timedOut: false,
            compilationSuccess: false,
            compilerDiagnostics: [],
            tests: [],
            total: 0,
            passed: 0,
            failed: 0,
            executionErrors: [stderr.trim() || errMsg],
            stdout,
            stderr,
            durationMs: Date.now() - startedAt,
          });
        },
      );

      child.stdout?.on('data', (chunk: Buffer | string) => {
        stdout += chunk.toString();
      });
      child.stderr?.on('data', (chunk: Buffer | string) => {
        stderr += chunk.toString();
      });

      const timer = setTimeout(() => {
        timedOut = true;
        execFile('docker', ['rm', '-f', containerName], () => {
          child.kill();
        });
      }, request.timeoutMs);
    });
  }
}
