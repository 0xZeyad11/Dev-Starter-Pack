import type {
  ArchitecturalValidationResult,
  ChallengeDefinition,
  ChallengeFile,
  ExecutionResult,
  SupportedLanguage,
} from '@dp/shared';
import { validateArchitecture } from '../evaluation/architectural-validator.js';
import { computeOverallScore } from '../evaluation/score-calculator.js';
import { sanitizeHiddenTests, stripSandboxPaths } from './output-sanitizer.js';
import type { ExecutionRunner, PhaseRunOutput } from './runner-types.js';
import { buildJobWorkspace } from './workspace-builder.js';

export interface EvaluationRunOutput {
  executionResult: ExecutionResult;
  validationResult: ArchitecturalValidationResult;
  overallScore: number;
  passedAll: boolean;
}

export class ExecutionService {
  constructor(
    private readonly runner: ExecutionRunner,
    private readonly timeoutMs = 15_000,
  ) {}

  async getHealth() {
    return this.runner.healthCheck();
  }

  private async runIsolatedPhase(
    challenge: ChallengeDefinition,
    files: readonly ChallengeFile[],
    phase: 'visible' | 'hidden',
    language: SupportedLanguage,
  ): Promise<{ output: PhaseRunOutput; jobDir: string }> {
    const workspace = await buildJobWorkspace(challenge, files, phase, language);
    try {
      const output = await this.runner.runPhase({
        jobId: workspace.jobId,
        jobDir: workspace.jobDir,
        phase,
        language,
        timeoutMs: this.timeoutMs,
      });
      return { output, jobDir: workspace.jobDir };
    } finally {
      await workspace.cleanup();
    }
  }

  async evaluate(
    challenge: ChallengeDefinition,
    files: readonly ChallengeFile[],
    mode: 'run' | 'submit',
    language: SupportedLanguage = 'typescript',
  ): Promise<EvaluationRunOutput> {
    const validationResult = validateArchitecture(challenge, files, language);
    const { output: visibleOut, jobDir: visibleJobDir } = await this.runIsolatedPhase(
      challenge,
      files,
      'visible',
      language,
    );

    let hiddenSummary: ExecutionResult['hidden'] = undefined;
    let totalDurationMs = visibleOut.durationMs;
    let combinedTimedOut = visibleOut.timedOut;
    const executionErrors = [...visibleOut.executionErrors.map((e) => stripSandboxPaths(e, visibleJobDir))];

    // Run hidden tests ONLY on submit and when visible compilation succeeded without timeout/runnerError
    if (
      mode === 'submit' &&
      visibleOut.compilationSuccess &&
      !visibleOut.timedOut &&
      !visibleOut.runnerError
    ) {
      const { output: hiddenOut } = await this.runIsolatedPhase(
        challenge,
        files,
        'hidden',
        language,
      );
      totalDurationMs += hiddenOut.durationMs;
      combinedTimedOut = combinedTimedOut || hiddenOut.timedOut;
      if (hiddenOut.timedOut) {
        executionErrors.push('Hidden test execution timed out.');
      }
      if (hiddenOut.runnerError) {
        executionErrors.push('Hidden test runner encountered an internal error.');
      }
      // Completely discard hidden stdout/stderr and sanitize failure messages
      hiddenSummary = {
        total: hiddenOut.total,
        passed: hiddenOut.passed,
        failed: hiddenOut.failed,
        tests: sanitizeHiddenTests(hiddenOut.tests),
      };
    }

    const executionResult: ExecutionResult = {
      language,
      runnerMode: visibleOut.runnerMode,
      runnerError: visibleOut.runnerError,
      compilationSuccess: visibleOut.compilationSuccess,
      compilerDiagnostics: visibleOut.compilerDiagnostics,
      visible: {
        total: visibleOut.total,
        passed: visibleOut.passed,
        failed: visibleOut.failed,
        tests: visibleOut.tests.map((t) => ({
          ...t,
          errorMessage: t.errorMessage
            ? stripSandboxPaths(t.errorMessage, visibleJobDir)
            : undefined,
        })),
      },
      hidden: hiddenSummary,
      timedOut: combinedTimedOut,
      executionErrors,
      stdout: stripSandboxPaths(visibleOut.stdout, visibleJobDir),
      stderr: stripSandboxPaths(visibleOut.stderr, visibleJobDir),
      durationMs: totalDurationMs,
    };

    const { overallScore, passedAll } = computeOverallScore(
      executionResult,
      validationResult,
      mode,
    );

    return {
      executionResult,
      validationResult,
      overallScore,
      passedAll,
    };
  }
}
