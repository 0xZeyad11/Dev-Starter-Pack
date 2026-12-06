import { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import type { SdInlineQuickCheck } from '@dp/shared';
import { cn } from '../../lib/utils';
import { MarkdownInline } from '../ui/markdown';

export function InlineQuickCheck({ check }: { check: SdInlineQuickCheck }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const answered = selectedIndex !== null;
  const isCorrect = selectedIndex === check.answerIndex;

  return (
    <div className="space-y-3 rounded-md border border-cc-border-strong bg-cc-well p-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-cc-accent">
          <HelpCircle className="h-4 w-4" aria-hidden="true" /> Check Your Understanding
        </span>
        {answered && (
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 rounded px-2 py-1 text-xs text-cc-secondary hover:bg-cc-elevated hover:text-cc-heading"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
          </button>
        )}
      </div>

      <p className="text-[15px] font-bold leading-relaxed text-cc-heading">
        <MarkdownInline text={check.question} />
      </p>

      <div className="space-y-2">
        {check.options.map((opt, idx) => {
          const picked = selectedIndex === idx;
          const correctOption = idx === check.answerIndex;

          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={cn(
                'flex min-h-[44px] sm:min-h-0 w-full items-start gap-2.5 rounded border px-3.5 py-2.5 text-left text-[15px] leading-relaxed transition-colors',
                !answered &&
                  'border-cc-border-strong bg-cc-surface text-cc-primary hover:border-cc-accent hover:text-cc-heading',
                answered &&
                  correctOption &&
                  'border-cc-pass/70 bg-cc-tint-pass text-cc-heading',
                answered &&
                  picked &&
                  !correctOption &&
                  'border-cc-danger/70 bg-cc-tint-danger text-cc-danger',
                answered && !picked && !correctOption && 'border-cc-border bg-cc-canvas text-cc-muted',
              )}
            >
              <span className="mt-0.5 font-mono text-xs text-cc-muted">
                {String.fromCharCode(65 + idx)}.
              </span>
              <span className="flex-1">
                <MarkdownInline text={opt} />
              </span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={cn(
            'flex items-start gap-2 rounded border p-3 text-sm leading-relaxed',
            isCorrect
              ? 'border-cc-pass/50 bg-cc-tint-pass text-cc-heading'
              : 'border-cc-warn/50 bg-cc-tint-warn text-cc-heading',
          )}
        >
          {isCorrect ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cc-pass" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-cc-warn" aria-hidden="true" />
          )}
          <div>
            <span className="font-bold">
              {isCorrect ? 'Correct! ' : 'Not quite: '}
            </span>
            <span className="text-cc-primary">
              <MarkdownInline text={check.explanation} />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
