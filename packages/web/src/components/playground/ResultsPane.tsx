import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AiReviewPanel } from './AiReviewPanel';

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
  onRequestReview: () => void;
  onOpenChatExport: () => void;
  onOpenChatImport: () => void;
  onCopyAttemptForChat: (attempt: AttemptRecord) => void;
  onJumpToLocation: (file: string, line: number, column: number) => void;
  onLoadAttempt: (files: ChallengeFile[], language: SupportedLanguage) => void;
}) {
  return (
    <Tabs value={activeTab} onValueChange={onTabChange} className="flex h-full flex-col bg-[#111113]">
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
              <span className="flex items-center gap-1 font-mono text-zinc-500">
                <Clock className="h-3 w-3" /> {executionResult.durationMs}ms
              </span>
            )}
            <Badge variant={passedAll ? 'success' : 'warning'}>
              Score: {overallScore}%
            </Badge>
          </div>
        )}
      </TabsList>

      <TabsContent value="tests" className="p-3 text-xs">
        {!executionResult ? (
          <div className="py-4 text-zinc-500">
            Click <span className="font-medium text-zinc-300">Run Tests</span> to execute visible
            tests and AST validation, or <span className="font-medium text-zinc-300">Submit</span>{' '}
            to evaluate against hidden tests too.
          </div>
        ) : (
          <div className="space-y-3">
            {executionResult.runnerError && (
              <div className="rounded border border-amber-800/60 bg-amber-950/30 p-2.5 text-amber-200">
                <div className="font-medium">Runner Notice ({executionResult.runnerMode})</div>
                <div className="mt-1 text-zinc-300">{executionResult.runnerError}</div>
              </div>
            )}

            {executionResult.timedOut && (
              <div className="rounded border border-red-800/60 bg-red-950/40 p-2.5 text-red-200">
                Execution timed out. Check for infinite loops or blocking recursion.
              </div>
            )}

            {!executionResult.compilationSuccess && (
              <div className="space-y-1.5">
                <div className="font-medium text-red-400">
                  {executionResult.language === 'cpp' ? 'C++20' : 'TypeScript'} Compilation Errors (
                  {executionResult.compilerDiagnostics.length})
                </div>
                {executionResult.compilerDiagnostics.map((diag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onJumpToLocation(diag.file, diag.line, diag.column)}
                    className="block w-full rounded border border-red-900/50 bg-[#09090b] p-2 text-left hover:border-red-700 cursor-pointer"
                  >
                    <div className="font-mono text-[11px] text-red-300">
                      {diag.file}:{diag.line}:{diag.column}
                      {diag.code > 0 ? ` (TS${diag.code})` : ''}
                    </div>
                    <div className="mt-0.5 text-zinc-300">{diag.message}</div>
                  </button>
                ))}
                {executionResult.executionErrors.map((err, i) => (
                  <pre
                    key={i}
                    className="overflow-x-auto rounded border border-red-900/50 bg-[#09090b] p-2 font-mono text-[11px] text-red-300"
                  >
                    {err}
                  </pre>
                ))}
              </div>
            )}

            {executionResult.visible.tests.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-medium text-zinc-300">
                  Visible Tests ({executionResult.visible.passed}/{executionResult.visible.total} passed)
                </div>
                {executionResult.visible.tests.map((test, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-[#27272a] bg-[#09090b] p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      {test.status === 'passed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                      )}
                      <span className="font-medium text-zinc-200">{test.name}</span>
                    </div>
                    {test.errorMessage && (
                      <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap rounded bg-[#111113] p-2 font-mono text-[11px] text-red-300">
                        {test.errorMessage}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}

            {executionResult.hidden && (
              <div className="space-y-1.5 border-t border-[#27272a] pt-3">
                <div className="font-medium text-zinc-300">
                  Hidden Evaluation Tests ({executionResult.hidden.passed}/
                  {executionResult.hidden.total} passed)
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {executionResult.hidden.tests.map((test, idx) => (
                    <div
                      key={idx}
                      className="rounded border border-[#27272a] bg-[#09090b] p-2"
                    >
                      <div className="flex items-center gap-2">
                        {test.status === 'passed' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-red-400" />
                        )}
                        <span className="text-zinc-200">{test.name}</span>
                      </div>
                      {test.errorMessage && (
                        <p className="mt-1 text-[11px] text-zinc-400">{test.errorMessage}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </TabsContent>

      <TabsContent value="architecture" className="p-3 text-xs">
        {!validationResult ? (
          <div className="py-4 text-zinc-500">
            Run Tests or Submit to inspect TypeScript AST & architectural checks.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
              <span className="flex items-center gap-1.5 font-medium text-zinc-200">
                <ShieldCheck className="h-4 w-4 text-blue-400" />
                Architectural Validation Score
              </span>
              <Badge variant={validationResult.passed ? 'success' : 'warning'}>
                {validationResult.score}/100
              </Badge>
            </div>
            {validationResult.checks.map((check) => (
              <div
                key={check.id}
                className="rounded border border-[#27272a] bg-[#09090b] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {check.passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : check.severity === 'warning' ? (
                      <AlertCircle className="h-3.5 w-3.5 text-amber-400" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-red-400" />
                    )}
                    <span className="font-medium text-zinc-100">{check.label}</span>
                  </div>
                  {check.evidenceFile && (
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToLocation(check.evidenceFile!, check.evidenceLine ?? 1, 1)
                      }
                      className="font-mono text-[11px] text-blue-400 hover:underline cursor-pointer"
                    >
                      {check.evidenceFile}
                      {check.evidenceLine ? `:${check.evidenceLine}` : ''}
                    </button>
                  )}
                </div>
                <p className="mt-1 text-zinc-400">{check.message}</p>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="output" className="p-3 font-mono text-[11px]">
        {!executionResult ? (
          <div className="py-4 text-zinc-500">No execution output yet.</div>
        ) : (
          <div className="space-y-3">
            <div>
              <div className="mb-1 text-zinc-400">STDOUT (visible test phase)</div>
              <pre className="whitespace-pre-wrap rounded border border-[#27272a] bg-[#09090b] p-2.5 text-zinc-300">
                {executionResult.stdout || '(empty)'}
              </pre>
            </div>
            {executionResult.stderr && (
              <div>
                <div className="mb-1 text-red-400">STDERR</div>
                <pre className="whitespace-pre-wrap rounded border border-red-900/50 bg-[#09090b] p-2.5 text-red-300">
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
          <div className="py-4 text-zinc-500">No runs or submissions recorded yet.</div>
        ) : (
          <div className="space-y-2">
            {attempts.map((attempt) => (
              <div
                key={attempt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#27272a] bg-[#09090b] p-2.5"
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
                    <span className="font-mono text-[11px] text-zinc-400">
                      Visible {attempt.visiblePassed}/{attempt.visibleTotal}
                      {attempt.hiddenTotal > 0
                        ? ` · Hidden ${attempt.hiddenPassed}/${attempt.hiddenTotal}`
                        : ''}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-500">
                    {new Date(attempt.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onCopyAttemptForChat(attempt)}
                  >
                    <Copy className="h-3 w-3" /> Copy for AI
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onLoadAttempt(attempt.files, attempt.language ?? 'typescript')}
                  >
                    <RotateCcw className="h-3 w-3" /> Load Code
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
