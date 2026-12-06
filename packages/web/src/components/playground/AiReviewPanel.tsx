import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  FileInput,
  Info,
  Sparkles,
} from 'lucide-react';
import type { AiReviewRecord } from '@dp/shared';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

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
    <div className="space-y-3 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-2.5">
        <div className="text-zinc-400">
          Copy your solution prompt for any Chat AI without an API key, or run a configured API reviewer.
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={onOpenChatExport}>
            <ClipboardCopy className="h-3.5 w-3.5 text-blue-400" />
            Copy for Chat AI
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenChatImport}>
            <FileInput className="h-3.5 w-3.5" />
            Import Chat Reply
          </Button>
          {aiConfigured ? (
            <Button size="sm" onClick={onRequestReview} disabled={reviewing}>
              <Sparkles className="h-3.5 w-3.5" />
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
        <div className="rounded border border-red-900 bg-red-950/40 p-2.5 text-red-300">
          {reviewError}
        </div>
      )}

      {!latest ? (
        <div className="py-4 text-zinc-500">
          Use <span className="font-medium text-zinc-300">Copy for Chat AI</span> to paste your challenge, code, and test results into ChatGPT, Claude, or Gemini — or import a structured JSON reply back here.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#27272a] bg-[#09090b] p-3">
            <div>
              <div className="text-[11px] text-zinc-500">
                {latest.provider} / {latest.model} · {new Date(latest.createdAt).toLocaleString()}
              </div>
              <p className="mt-1 text-zinc-200">{latest.review.summary}</p>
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
              <h4 className="mb-1 font-medium text-emerald-300">Strengths</h4>
              <ul className="space-y-1 text-zinc-300">
                {latest.review.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {latest.review.issues.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="font-medium text-zinc-200">Architectural Issues & Notes</h4>
              {latest.review.issues.map((issue, idx) =>
                typeof issue === 'string' ? (
                  <div key={idx} className="rounded border border-[#27272a] bg-[#09090b] p-2 text-zinc-300">
                    {issue}
                  </div>
                ) : (
                  <div
                    key={idx}
                    className="rounded border border-[#27272a] bg-[#09090b] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-medium text-zinc-100">
                        {issue.classification === 'definite_problem' ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
                        ) : (
                          <Info className="h-3.5 w-3.5 text-blue-400" />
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
                    <p className="text-zinc-300">{issue.explanation}</p>
                    <p className="text-[11px] text-zinc-500">Why it matters: {issue.whyItMatters}</p>
                  </div>
                ),
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {latest.review.improvements.length > 0 && (
              <div className="rounded border border-[#27272a] bg-[#09090b] p-2.5">
                <h4 className="mb-1 font-medium text-blue-300">Improvements</h4>
                <ul className="list-disc space-y-1 pl-4 text-zinc-300">
                  {latest.review.improvements.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {latest.review.conceptualMistakes.length > 0 && (
              <div className="rounded border border-[#27272a] bg-[#09090b] p-2.5">
                <h4 className="mb-1 font-medium text-amber-300">Conceptual Mistakes</h4>
                <ul className="list-disc space-y-1 pl-4 text-zinc-300">
                  {latest.review.conceptualMistakes.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {latest.review.suggestedRefactoring.length > 0 && (
              <div className="rounded border border-[#27272a] bg-[#09090b] p-2.5">
                <h4 className="mb-1 font-medium text-zinc-200">Suggested Refactoring</h4>
                <ul className="list-disc space-y-1 pl-4 text-zinc-300">
                  {latest.review.suggestedRefactoring.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {latest.review.learningRecommendations.length > 0 && (
              <div className="rounded border border-[#27272a] bg-[#09090b] p-2.5">
                <h4 className="mb-1 font-medium text-zinc-200">Learning Recommendations</h4>
                <ul className="list-disc space-y-1 pl-4 text-zinc-300">
                  {latest.review.learningRecommendations.map((item, i) => (
                    <li key={i}>{item}</li>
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
