import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRunnerJsonOutput } from './docker-runner.js';
import type {
  ExecutionRunner,
  PhaseRunOutput,
  PhaseRunRequest,
  RunnerHealth,
} from './runner-types.js';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, '../../../../');
const RUNNER_ENTRYPOINT = path.join(REPO_ROOT, 'docker', 'runner', 'entrypoint.mjs');
const RUNNER_VITEST_CONFIG = path.join(REPO_ROOT, 'docker', 'runner', 'vitest.config.mjs');
const ROOT_NODE_MODULES = path.join(REPO_ROOT, 'node_modules');

function killProcessTree(pid: number | undefined): void {
  if (!pid) return;
  if (process.platform === 'win32') {
    execFile('taskkill', ['/PID', String(pid), '/T', '/F'], () => {});
  } else {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {
      try {
        process.kill(pid, 'SIGKILL');
      } catch {
        // Already exited
      }
    }
  }
}

/**
 * Local subprocess fallback runner for environments where Docker daemon is unavailable.
 * Requires explicit opt-in via RUNNER_MODE=subprocess and ALLOW_UNSAFE_LOCAL_SUBPROCESS=true.
 * Strips all host environment secrets and enforces strict process-tree timeouts.
 */
export class SubprocessExecutionRunner implements ExecutionRunner {
  readonly mode = 'subprocess' as const;

  async healthCheck(): Promise<RunnerHealth> {
    const ready = fs.existsSync(RUNNER_ENTRYPOINT) && fs.existsSync(ROOT_NODE_MODULES);
    return {
      mode: 'subprocess',
      available: ready,
      message: ready
        ? 'Local isolated subprocess runner active (explicit opt-in dev mode).'
        : 'Runner entrypoint or node_modules missing.',
    };
  }

  async runPhase(request: PhaseRunRequest): Promise<PhaseRunOutput> {
    const startedAt = Date.now();
    const reportFile = path.join(os.tmpdir(), `dp-vitest-${request.jobId}-${request.phase}.json`);

    // Strip all host secrets from child process environment
    const minimalEnv: NodeJS.ProcessEnv = {
      PATH: process.env.PATH ?? '',
      SystemRoot: process.env.SystemRoot ?? '',
      COMSPEC: process.env.COMSPEC ?? '',
      TMP: os.tmpdir(),
      TEMP: os.tmpdir(),
      TMPDIR: os.tmpdir(),
      HOME: os.tmpdir(),
      NODE_ENV: 'test',
      JOB_PHASE: request.phase,
      JOB_LANGUAGE: request.language,
      DP_WORKSPACE_DIR: request.jobDir,
      DP_JOB_DIR: request.jobDir,
      DP_RUNNER_NODE_MODULES: ROOT_NODE_MODULES,
      DP_VITEST_CONFIG: RUNNER_VITEST_CONFIG,
      DP_REPORT_FILE: reportFile,
    };

    return new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const child = execFile(
        process.execPath,
        [RUNNER_ENTRYPOINT],
        {
          cwd: request.jobDir,
          env: minimalEnv,
          maxBuffer: 2 * 1024 * 1024,
        },
        (error) => {
          clearTimeout(timer);
          fs.promises.rm(reportFile, { force: true }).catch(() => {});

          if (timedOut) {
            resolve({
              runnerMode: 'subprocess',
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
            resolve({
              ...parsed,
              runnerMode: 'subprocess',
              timedOut: false,
            });
            return;
          }

          const errMsg = error ? error.message : 'Subprocess runner exited without output.';
          resolve({
            runnerMode: 'subprocess',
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
        killProcessTree(child.pid);
      }, request.timeoutMs);
    });
  }
}
