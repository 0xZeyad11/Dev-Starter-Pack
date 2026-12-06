import type { TestCaseResult } from '@dp/shared';

const MAX_OUTPUT_CHARS = 12_000;

export function stripSandboxPaths(text: string, jobDir?: string): string {
  let cleaned = text;
  if (jobDir) {
    const escaped = jobDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(escaped, 'gi'), '<workspace>');
    const forward = jobDir.replace(/\\/g, '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(forward, 'gi'), '<workspace>');
  }
  cleaned = cleaned.replace(/\/tmp\/job\//g, '<workspace>/');
  cleaned = cleaned.replace(/\/workspace\//g, '<workspace>/');
  if (cleaned.length > MAX_OUTPUT_CHARS) {
    cleaned = `${cleaned.slice(0, MAX_OUTPUT_CHARS)}\n... [output truncated]`;
  }
  return cleaned;
}

/**
 * Sanitizes hidden test results so learners NEVER see:
 * - hidden test source code or assertions
 * - stack traces pointing into hidden test lines
 * - hidden-phase stdout/stderr (which could exfiltrate hidden test behavior or env)
 */
export function sanitizeHiddenTests(tests: readonly TestCaseResult[]): TestCaseResult[] {
  return tests.map((test, idx) => ({
    name: `Hidden Test #${idx + 1}`,
    status: test.status,
    durationMs: test.durationMs,
    errorMessage:
      test.status === 'failed'
        ? 'Failed hidden behavioral assertion. Review edge cases, validation rules, and extensibility requirements.'
        : undefined,
  }));
}
