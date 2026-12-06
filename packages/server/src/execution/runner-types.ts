import type {
  CompilerDiagnostic,
  RunnerMode,
  SupportedLanguage,
  TestCaseResult,
} from '@dp/shared';

export type JobPhase = 'visible' | 'hidden';

export interface PhaseRunRequest {
  jobId: string;
  jobDir: string;
  phase: JobPhase;
  language: SupportedLanguage;
  timeoutMs: number;
}

export interface PhaseRunOutput {
  runnerMode: RunnerMode;
  runnerError?: string;
  timedOut: boolean;
  compilationSuccess: boolean;
  compilerDiagnostics: CompilerDiagnostic[];
  tests: TestCaseResult[];
  total: number;
  passed: number;
  failed: number;
  executionErrors: string[];
  stdout: string;
  stderr: string;
  durationMs: number;
}

export interface RunnerHealth {
  mode: RunnerMode;
  available: boolean;
  message: string;
}

export interface ExecutionRunner {
  readonly mode: RunnerMode;
  healthCheck(): Promise<RunnerHealth>;
  runPhase(request: PhaseRunRequest): Promise<PhaseRunOutput>;
}
