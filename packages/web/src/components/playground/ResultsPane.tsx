import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  AiReviewRecord,
  ArchitecturalValidationResult,
  AttemptRecord,
  ChallengeFile,
  ExecutionResult,
  SupportedLanguage,
} from '@dp/shared';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { MarkdownInline } from '../ui/markdown';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AiReviewPanel } from './AiReviewPanel';

export function extractVisibleTestNames(code: string): string[] {
  if (!code) return [];
  const names: string[] = [];
  const seen = new Set<string>();

  const tsRegex = /(?:^|\s)(?:it|test)\(\s*(['"`])((?:\\.|(?!\1).)+)\1/gm;
  let tsMatch: RegExpExecArray | null;
  while ((tsMatch = tsRegex.exec(code)) !== null) {
    const label = (tsMatch[2] ?? '').trim();
    if (label && !seen.has(label)) {
      seen.add(label);
      names.push(label);
    }
  }

  const cppRegex = /DP_TEST\(\s*"((?:\\.|[^"])+)"/g;
  let cppMatch: RegExpExecArray | null;
  while ((cppMatch = cppRegex.exec(code)) !== null) {
    const label = (cppMatch[1] ?? '').trim();
    if (label && !seen.has(label)) {
      seen.add(label);
      names.push(label);
    }
  }

  return names;
}

export function ResultsPane({
  activeTab,
  onTabChange,
  executionResult,
  validationResult,
  overallScore,
  passedAll,
  attempts,
  reviews,
  aiConfigured,
  reviewing,
  reviewError,
  visibleTestsCode = '',
  visibleTestPath = '',
  onInspectVisibleTests,
  onRequestReview,
  onOpenChatExport,
  onOpenChatImport,
  onCopyAttemptForChat,
  onJumpToLocation,
  onLoadAttempt,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
  executionResult: ExecutionResult | null;
  validationResult: ArchitecturalValidationResult | null;
  overallScore: number | null;
  passedAll: boolean | null;
  attempts: AttemptRecord[];
  reviews: AiReviewRecord[];
  aiConfigured: boolean;
  reviewing: boolean;
  reviewError: string | null;
  visibleTestsCode?: string;
  visibleTestPath?: string;
  onInspectVisibleTests?: () => void;
  onRequestReview: () => void;
  onOpenChatExport: () => void;
  onOpenChatImport: () => void;
  onCopyAttemptForChat: (attempt: AttemptRecord) => void;
  onJumpToLocation: (file: string, line: number, column: number) => void;
  onLoadAttempt: (files: ChallengeFile[], language: SupportedLanguage) => void;
}) {
  const visibleTestNames = extractVisibleTestNames(visibleTestsCode);
  return (
    <Tabs value={activeTab} onValueChange={onTabChange} className="flex h-full flex-col bg-cc-canvas">
      <TabsList className="justify-between">
        <div className="flex items-center">
          <TabsTrigger value="tests">
            Tests
            {executionResult && (
              <Badge
                variant={
                  executionResult.compilationSuccess && executionResult.visible.failed === 0
                    ? 'success'
                    : 'danger'
                }
                className="ml-1"
              >
                {executionResult.visible.passed}/{executionResult.visible.total}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="architecture">
            Architecture
            {validationResult && (
              <Badge variant={validationResult.passed ? 'success' : 'warning'} className="ml-1">
                {validationResult.score}%
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="output">Output</TabsTrigger>
          <TabsTrigger value="ai">AI Review</TabsTrigger>
          <TabsTrigger value="history">History ({attempts.length})</TabsTrigger>
        </div>

        {overallScore !== null && (
          <div className="flex items-center gap-2 pr-2 text-[11px]">
            {executionResult && (
              <span className="flex items-center gap-1 font-mono text-cc-muted">
                <Clock className="h-3 w-3" aria-hidden="true" /> {executionResult.durationMs}ms
              </span>
            )}
            <Badge variant={passedAll ? 'success' : 'warning'}>
              Score: {overallScore}%
            </Badge>
          </div>
        )}
      </TabsList>

      <TabsContent value="tests" className="p-3.5 text-sm">
        {visibleTestPath && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-cc-border bg-cc-surface px-3 py-2 text-xs">
            <div className="flex items-center gap-2 text-cc-primary">
              <FlaskConical className="h-3.5 w-3.5 text-cc-pass" aria-hidden="true" />
              <span>
                Judging Suite: <strong className="text-cc-heading">{visibleTestNames.length}</strong>{' '}
                visible test(s) + hidden edge-case tests + AST pattern validation
              </span>
            </div>
            {onInspectVisibleTests && (
              <Button type="button" size="sm" variant="outline" onClick={onInspectVisibleTests}>
                Inspect {visibleTestPath}
              </Button>
            )}
          </div>
        )}

        {!executionResult ? (
          <div className="space-y-3">
            <p className="text-sm text-cc-muted">
              Click <span className="font-semibold text-cc-heading">Run Tests</span> to execute these
              visible tests and AST validation, or{' '}
              <span className="font-semibold text-cc-primary">Submit</span> to run hidden grading
              tests as well.
            </p>
            {visibleTestNames.length > 0 && (
              <div className="space-y-1.5">
                {visibleTestNames.map((name) => (
                  <div
                    key={name}
                    className="flex items-center gap-2 rounded border border-cc-border bg-cc-well px-3 py-2 text-sm text-cc-primary"
                  >
                    <span className="font-mono text-xs text-cc-muted" aria-hidden="true">
                      ○
                    </span>
                    <span>{name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {executionResult.runnerError && (
              <div className="rounded border border-cc-warn/50 bg-cc-tint-warn p-2.5 text-cc-warn">
                <div className="font-medium">Runner Notice ({executionResult.runnerMode})</div>
                <div className="mt-1 text-cc-primary">{executionResult.runnerError}</div>
              </div>
            )}

            {executionResult.timedOut && (
              <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-2.5 text-cc-danger">
                Execution timed out. Check for infinite loops or blocking recursion.
              </div>
            )}

            {!executionResult.compilationSuccess && (
              <div className="space-y-1.5">
                <div className="font-medium text-cc-danger">
                  {executionResult.language === 'cpp' ? 'C++20' : 'TypeScript'} Compilation Errors (
                  {executionResult.compilerDiagnostics.length})
                </div>
                {executionResult.compilerDiagnostics.map((diag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onJumpToLocation(diag.file, diag.line, diag.column)}
                    className="block w-full rounded border border-cc-danger/45 bg-cc-well p-2 text-left hover:border-cc-danger"
                  >
                    <div className="font-mono text-[11px] text-cc-danger">
                      {diag.file}:{diag.line}:{diag.column}
                      {diag.code > 0 ? ` (TS${diag.code})` : ''}
                    </div>
                    <div className="mt-0.5 text-cc-primary">{diag.message}</div>
                  </button>
                ))}
              </div>
            )}

            {executionResult.executionErrors.length > 0 && (
              <div className="space-y-1.5" role="alert">
                <div className="font-medium text-cc-danger">
                  Execution Errors ({executionResult.executionErrors.length})
                </div>
                {executionResult.executionErrors.map((err, i) => (
                  <pre
                    key={i}
                    className="overflow-x-auto whitespace-pre-wrap rounded border border-cc-danger/45 bg-cc-tint-danger p-2.5 font-mono text-xs text-cc-danger"
                  >
                    {err}
                  </pre>
                ))}
              </div>
            )}

            {executionResult.visible.tests.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-medium text-cc-heading">
                  Visible Tests ({executionResult.visible.passed}/{executionResult.visible.total} passed)
                </div>
                {executionResult.visible.tests.map((test, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-cc-border bg-cc-well p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      {test.status === 'passed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cc-pass" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-cc-danger" aria-hidden="true" />
                      )}
                      <span className="font-medium text-cc-heading">{test.name}</span>
                    </div>
                    {test.errorMessage && (
                      <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap rounded bg-cc-surface p-2 font-mono text-[11px] text-cc-danger">
                        {test.errorMessage}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}

            {executionResult.hidden && (
              <div className="space-y-1.5 border-t border-cc-border pt-3">
                <div className="font-medium text-cc-heading">
                  Hidden Evaluation Tests ({executionResult.hidden.passed}/
                  {executionResult.hidden.total} passed)
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {executionResult.hidden.tests.map((test, idx) => (
                    <div
                      key={idx}
                      className="rounded border border-cc-border bg-cc-well p-2"
                    >
                      <div className="flex items-center gap-2">
                        {test.status === 'passed' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-cc-pass" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-cc-danger" aria-hidden="true" />
                        )}
                        <span className="text-cc-heading">{test.name}</span>
                      </div>
                      {test.errorMessage && (
                        <p className="mt-1 text-[11px] text-cc-secondary">{test.errorMessage}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </TabsContent>

      <TabsContent value="architecture" className="p-3.5 text-sm">
        {!validationResult ? (
          <div className="py-3 text-cc-muted">
            Run Tests or Submit to inspect TypeScript AST &amp; architectural checks.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-cc-border pb-2">
              <span className="flex items-center gap-1.5 font-medium text-cc-heading">
                <ShieldCheck className="h-4 w-4 text-cc-accent" aria-hidden="true" />
                Architectural Validation Score
              </span>
              <Badge variant={validationResult.passed ? 'success' : 'warning'}>
                {validationResult.score}/100
              </Badge>
            </div>
            {validationResult.checks.map((check) => (
              <div
                key={check.id}
                className="rounded border border-cc-border bg-cc-well p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {check.passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-cc-pass" aria-hidden="true" />
                    ) : check.severity === 'warning' ? (
                      <AlertCircle className="h-3.5 w-3.5 text-cc-warn" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-cc-danger" aria-hidden="true" />
                    )}
                    <span className="font-medium text-cc-heading">{check.label}</span>
                  </div>
                  {check.evidenceFile && (
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToLocation(check.evidenceFile!, check.evidenceLine ?? 1, 1)
                      }
                      className="font-mono text-[11px] text-cc-accent hover:underline"
                    >
                      {check.evidenceFile}
                      {check.evidenceLine ? `:${check.evidenceLine}` : ''}
                    </button>
                  )}
                </div>
                <p className="mt-1 text-cc-secondary">
                  <MarkdownInline text={check.message} />
                </p>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="output" className="p-3.5 font-mono text-xs">
        {!executionResult ? (
          <div className="py-3 text-cc-muted">No execution output yet.</div>
        ) : (
          <div className="space-y-3">
            <div>
              <div className="mb-1 text-cc-muted">STDOUT (visible test phase)</div>
              <pre className="whitespace-pre-wrap rounded border border-cc-border bg-cc-well p-2.5 text-cc-primary">
                {executionResult.stdout || '(empty)'}
              </pre>
            </div>
            {executionResult.stderr && (
              <div>
                <div className="mb-1 text-cc-danger">STDERR</div>
                <pre className="whitespace-pre-wrap rounded border border-cc-danger/45 bg-cc-well p-2.5 text-cc-danger">
                  {executionResult.stderr}
                </pre>
              </div>
            )}
          </div>
        )}
      </TabsContent>

      <TabsContent value="ai">
        <AiReviewPanel
          reviews={reviews}
          aiConfigured={aiConfigured}
          reviewing={reviewing}
          reviewError={reviewError}
          onRequestReview={onRequestReview}
          onOpenChatExport={onOpenChatExport}
          onOpenChatImport={onOpenChatImport}
        />
      </TabsContent>

      <TabsContent value="history" className="p-3 text-xs">
        {attempts.length === 0 ? (
          <div className="py-3 text-cc-muted">No runs or submissions recorded yet.</div>
        ) : (
          <div className="space-y-2">
            {attempts.map((attempt) => (
              <div
                key={attempt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-cc-border bg-cc-well p-2.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={attempt.passedAll ? 'success' : 'secondary'}>
                      {attempt.mode.toUpperCase()} · {attempt.overallScore}%
                    </Badge>
                    <Badge
                      variant={attempt.language === 'cpp' ? 'info' : 'secondary'}
                      className="font-mono text-[10px]"
                    >
                      {attempt.language === 'cpp' ? 'C++20' : 'TS'}
                    </Badge>
                    <span className="font-mono text-[11px] text-cc-secondary">
                      Visible {attempt.visiblePassed}/{attempt.visibleTotal}
                      {attempt.hiddenTotal > 0
                        ? ` · Hidden ${attempt.hiddenPassed}/${attempt.hiddenTotal}`
                        : ''}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-cc-muted">
                    {new Date(attempt.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onCopyAttemptForChat(attempt)}
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" /> Copy for AI
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onLoadAttempt(attempt.files, attempt.language ?? 'typescript')}
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" /> Load Code
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
