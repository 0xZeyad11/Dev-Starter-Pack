import { z } from 'zod';
import { SupportedLanguageSchema } from './challenge.js';

export const CompilerDiagnosticSchema = z.object({
  file: z.string(),
  line: z.number().int().min(0),
  column: z.number().int().min(0),
  code: z.number().int(),
  message: z.string(),
  severity: z.enum(['error', 'warning']),
});
export type CompilerDiagnostic = z.infer<typeof CompilerDiagnosticSchema>;

export const TestCaseResultSchema = z.object({
  name: z.string(),
  status: z.enum(['passed', 'failed', 'skipped']),
  durationMs: z.number().optional(),
  errorMessage: z.string().optional(),
});
export type TestCaseResult = z.infer<typeof TestCaseResultSchema>;

export const RunnerModeSchema = z.enum(['docker', 'subprocess']);
export type RunnerMode = z.infer<typeof RunnerModeSchema>;

export const ExecutionPhaseSummarySchema = z.object({
  total: z.number().int().min(0),
  passed: z.number().int().min(0),
  failed: z.number().int().min(0),
  tests: z.array(TestCaseResultSchema),
});
export type ExecutionPhaseSummary = z.infer<typeof ExecutionPhaseSummarySchema>;

export const ExecutionResultSchema = z.object({
  language: SupportedLanguageSchema.optional(),
  runnerMode: RunnerModeSchema,
  runnerError: z.string().optional(),
  compilationSuccess: z.boolean(),
  compilerDiagnostics: z.array(CompilerDiagnosticSchema),
  visible: ExecutionPhaseSummarySchema,
  hidden: ExecutionPhaseSummarySchema.optional(),
  timedOut: z.boolean(),
  executionErrors: z.array(z.string()),
  stdout: z.string(),
  stderr: z.string(),
  durationMs: z.number().min(0),
});
export type ExecutionResult = z.infer<typeof ExecutionResultSchema>;
