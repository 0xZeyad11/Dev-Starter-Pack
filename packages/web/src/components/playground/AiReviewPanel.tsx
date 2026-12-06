import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  FileInput,
  Info,
  MessageSquare,
} from 'lucide-react';
import type { AiReviewRecord } from '@dp/shared';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { MarkdownBlock, MarkdownInline, MarkdownListItem } from '../ui/markdown';

export function AiReviewPanel({
  reviews,
  aiConfigured,
  reviewing,
  reviewError,
  onRequestReview,
  onOpenChatExport,
  onOpenChatImport,
}: {
  reviews: AiReviewRecord[];
  aiConfigured: boolean;
  reviewing: boolean;
  reviewError: string | null;
  onRequestReview: () => void;
  onOpenChatExport: () => void;
  onOpenChatImport: () => void;
}) {
  const latest = reviews[0];

  return (
    <div className="space-y-3 p-3.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cc-border pb-2.5">
        <div className="text-cc-secondary">
          Copy your solution prompt for any Chat AI without an API key, or run a configured API reviewer.
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={onOpenChatExport}>
            <ClipboardCopy className="h-3.5 w-3.5 text-cc-accent" aria-hidden="true" />
            Copy for Chat AI
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenChatImport}>
            <FileInput className="h-3.5 w-3.5" aria-hidden="true" />
            Import Chat Reply
          </Button>
          {aiConfigured ? (
            <Button size="sm" onClick={onRequestReview} disabled={reviewing}>
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              {reviewing ? 'Reviewing...' : 'Run API Review'}
            </Button>
          ) : (
            <Button size="sm" variant="ghost" asChild>
              <Link to="/settings">API Settings</Link>
            </Button>
          )}
        </div>
      </div>

      {reviewError && (
        <div
          role="alert"
          className="rounded border border-cc-danger/50 bg-cc-tint-danger p-2.5 text-cc-danger"
        >
          {reviewError}
        </div>
      )}

      {!latest ? (
        <div className="py-3 text-cc-muted">
          Use <span className="font-medium text-cc-heading">Copy for Chat AI</span> to paste your
          challenge, code, and test results into ChatGPT, Claude, or Gemini, or import a structured
          JSON reply back here.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-cc-border bg-cc-well p-3">
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[11px] text-cc-muted">
                {latest.provider} / {latest.model} · {new Date(latest.createdAt).toLocaleString()}
              </div>
              <div className="mt-1">
                <MarkdownBlock content={latest.review.summary} className="md-prose-compact" />
              </div>
            </div>
            <Badge
              variant={
                latest.review.architectureScore >= 85
                  ? 'success'
                  : latest.review.architectureScore >= 60
                    ? 'warning'
                    : 'danger'
              }
              className="font-mono text-xs"
            >
              Score: {latest.review.architectureScore}/100
            </Badge>
          </div>

          {latest.review.strengths.length > 0 && (
            <div>
              <h4 className="mb-1.5 font-display text-sm font-bold text-cc-pass">
                Strengths
              </h4>
              <ul className="space-y-1.5 text-cc-primary">
                {latest.review.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cc-pass" aria-hidden="true" />
                    <span>
                      <MarkdownInline text={s} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {latest.review.issues.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-display text-sm font-bold text-cc-heading">
                Architectural Issues &amp; Notes
              </h4>
              {latest.review.issues.map((issue, idx) =>
                typeof issue === 'string' ? (
                  <div
                    key={idx}
                    className="rounded border border-cc-border bg-cc-well p-3 text-cc-primary"
                  >
                    <MarkdownInline text={issue} />
                  </div>
                ) : (
                  <div
                    key={idx}
                    className="space-y-1.5 rounded border border-cc-border bg-cc-well p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-bold text-cc-heading">
                        {issue.classification === 'definite_problem' ? (
                          <AlertTriangle className="h-4 w-4 text-cc-danger" aria-hidden="true" />
                        ) : (
                          <Info className="h-4 w-4 text-cc-accent" aria-hidden="true" />
                        )}
                        {issue.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            issue.classification === 'definite_problem' ? 'danger' : 'info'
                          }
                        >
                          {issue.classification === 'definite_problem'
                            ? 'Definite Problem'
                            : 'Recommendation'}
                        </Badge>
                        <Badge variant="secondary">{issue.severity}</Badge>
                      </div>
                    </div>
                    <p className="text-cc-primary">
                      <MarkdownInline text={issue.explanation} />
                    </p>
                    <p className="text-xs text-cc-muted">
                      Why it matters: <MarkdownInline text={issue.whyItMatters} />
                    </p>
                  </div>
                ),
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {latest.review.improvements.length > 0 && (
              <div className="rounded border border-cc-border bg-cc-well p-3">
                <h4 className="mb-1.5 font-display text-sm font-bold text-cc-accent">
                  Improvements
                </h4>
                <ul className="list-disc space-y-1 pl-5 text-cc-primary">
                  {latest.review.improvements.map((item, i) => (
                    <li key={i}>
                      <MarkdownListItem text={item} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {latest.review.conceptualMistakes.length > 0 && (
              <div className="rounded border border-cc-border bg-cc-well p-3">
                <h4 className="mb-1.5 font-display text-sm font-bold text-cc-warn">
                  Conceptual Mistakes
                </h4>
                <ul className="list-disc space-y-1 pl-5 text-cc-primary">
                  {latest.review.conceptualMistakes.map((item, i) => (
                    <li key={i}>
                      <MarkdownListItem text={item} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {latest.review.suggestedRefactoring.length > 0 && (
              <div className="rounded border border-cc-border bg-cc-well p-3">
                <h4 className="mb-1.5 font-display text-sm font-bold text-cc-heading">
                  Suggested Refactoring
                </h4>
                <ul className="list-disc space-y-1 pl-5 text-cc-primary">
                  {latest.review.suggestedRefactoring.map((item, i) => (
                    <li key={i}>
                      <MarkdownListItem text={item} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {latest.review.learningRecommendations.length > 0 && (
              <div className="rounded border border-cc-border bg-cc-well p-3">
                <h4 className="mb-1.5 font-display text-sm font-bold text-cc-heading">
                  Learning Recommendations
                </h4>
                <ul className="list-disc space-y-1 pl-5 text-cc-primary">
                  {latest.review.learningRecommendations.map((item, i) => (
                    <li key={i}>
                      <MarkdownListItem text={item} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
