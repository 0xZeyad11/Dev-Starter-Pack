import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ChevronRight, ExternalLink, Lightbulb } from 'lucide-react';
import type {
  LearnerNote,
  PatternDocumentation,
  PublicChallenge,
  SupportedLanguage,
} from '@dp/shared';
import { NotesEditor } from '../notes/NotesEditor';
import { Badge } from '../ui/badge';
import { MarkdownBlock, MarkdownHeading, MarkdownInline, MarkdownListItem } from '../ui/markdown';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { UmlClassDiagram } from '../uml/UmlClassDiagram';

export function ProblemPane({
  challenge,
  pattern,
  note,
  language = 'typescript',
}: {
  challenge: PublicChallenge;
  pattern: PatternDocumentation | null;
  note: LearnerNote;
  language?: SupportedLanguage;
}) {
  const [revealedHints, setRevealedHints] = useState(0);
  const [showTakeaway, setShowTakeaway] = useState(false);

  const expectedFiles =
    language === 'cpp' && challenge.cpp
      ? challenge.cpp.expectedStructure
      : challenge.expectedStructure;

  return (
    <Tabs defaultValue="problem" className="flex h-full flex-col bg-cc-canvas">
      <TabsList>
        <TabsTrigger value="problem">Problem</TabsTrigger>
        <TabsTrigger value="pattern">Pattern Ref</TabsTrigger>
        <TabsTrigger value="notes">Notes</TabsTrigger>
      </TabsList>

      <TabsContent value="problem" className="space-y-4 p-4 text-[15px] leading-relaxed">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <MarkdownHeading level={3} underline={false}>
              {challenge.title}
            </MarkdownHeading>
            <Badge variant="info" className="capitalize">
              {challenge.difficulty}
            </Badge>
            <Badge variant="secondary" className="capitalize">
              {challenge.mode}
            </Badge>
          </div>
          <div className="mt-2">
            <MarkdownBlock content={challenge.description} className="md-prose-compact" />
          </div>
        </div>

        <div className="space-y-1.5 border-t border-cc-border pt-3">
          <h2 className="font-display text-sm font-bold text-cc-accent">Learning Objectives</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-cc-primary">
            {challenge.learningObjectives.map((obj, idx) => (
              <li key={idx}>
                <MarkdownListItem text={obj} />
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5 border-t border-cc-border pt-3">
          <h2 className="font-display text-sm font-bold text-cc-accent">Requirements</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-cc-heading">
            {challenge.requirements.map((req, idx) => (
              <li key={idx}>
                <MarkdownListItem text={req} />
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5 border-t border-cc-border pt-3">
          <h2 className="font-display text-sm font-bold text-cc-muted">Constraints</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-cc-secondary">
            {challenge.constraints.map((c, idx) => (
              <li key={idx}>
                <MarkdownListItem text={c} />
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5 border-t border-cc-border pt-3">
          <h2 className="font-display text-sm font-bold text-cc-muted">
            Workspace Files ({language === 'cpp' ? 'C++20' : 'TypeScript'})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {expectedFiles.map((filePath) => (
              <code key={filePath} className="md-inline-code">
                {filePath}
              </code>
            ))}
          </div>
          <p className="text-xs text-cc-muted">
            Follow the exact file paths and method signatures defined in the starter files for your
            selected language.
          </p>
        </div>

        {/* Progressive Hints */}
        <div className="rounded border border-cc-border bg-cc-surface p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-bold text-cc-warn">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              Progressive Hints ({revealedHints}/{challenge.hints.length})
            </span>
            {revealedHints < challenge.hints.length && (
              <button
                type="button"
                onClick={() => setRevealedHints((n) => Math.min(n + 1, challenge.hints.length))}
                className="text-xs font-medium text-cc-accent hover:underline"
              >
                Reveal next hint
              </button>
            )}
          </div>
          {revealedHints > 0 && (
            <div className="mt-2.5 space-y-2 border-t border-cc-border pt-2.5">
              {challenge.hints.slice(0, revealedHints).map((hint) => (
                <div key={hint.level} className="rounded border border-cc-border bg-cc-well p-3">
                  <div className="text-sm font-bold text-cc-heading">
                    Hint {hint.level}: {hint.title}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-cc-secondary">
                    <MarkdownInline text={hint.content} />
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pattern Comparison Exercise */}
        <blockquote className="md-blockquote text-sm">
          <div className="font-bold text-cc-heading">{challenge.patternComparison.title}</div>
          <p className="mt-1 text-cc-secondary">
            <MarkdownInline text={challenge.patternComparison.prompt} />
          </p>
          <button
            type="button"
            onClick={() => setShowTakeaway((v) => !v)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-cc-accent hover:underline"
          >
            {showTakeaway ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {showTakeaway ? 'Hide engineering takeaway' : 'Reveal engineering takeaway'}
          </button>
          {showTakeaway && (
            <p className="mt-1.5 rounded border border-cc-border bg-cc-surface p-2.5 text-cc-primary">
              <MarkdownInline text={challenge.patternComparison.takeaway} />
            </p>
          )}
        </blockquote>
      </TabsContent>

      <TabsContent value="pattern" className="space-y-4 p-4 text-[15px] leading-relaxed">
        {pattern ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-cc-accent" aria-hidden="true" />
                <span className="font-display text-base font-bold text-cc-heading">
                  {pattern.name}
                </span>
              </div>
              <Link
                to={`/patterns/${pattern.id}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-cc-accent hover:underline"
              >
                Full guide <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
            <MarkdownBlock content={pattern.intent} className="md-prose-compact" />
            <UmlClassDiagram diagram={pattern.umlDiagram} />
            <div>
              <h3 className="mb-1.5 font-display text-sm font-bold text-cc-accent">
                Participants
              </h3>
              <ul className="space-y-1.5 text-sm text-cc-primary">
                {pattern.participants.map((p) => (
                  <li key={p.name}>
                    <code className="md-inline-code">{p.name}</code>{' '}
                    <MarkdownInline text={p.role} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-1.5 font-display text-sm font-bold text-cc-warn">
                Common Mistakes to Avoid
              </h3>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-cc-secondary">
                {pattern.commonMistakes.map((m, i) => (
                  <li key={i}>
                    <MarkdownListItem text={m} />
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="text-cc-muted">Pattern reference unavailable.</div>
        )}
      </TabsContent>

      <TabsContent value="notes" className="p-3.5">
        <NotesEditor
          targetType="challenge"
          targetId={challenge.id}
          initialContent={note.content}
          initialUpdatedAt={note.updatedAt}
        />
      </TabsContent>
    </Tabs>
  );
}
