import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, Code2, Copy, ExternalLink, Play } from 'lucide-react';
import type { LearnerNote, PatternDocumentation } from '@dp/shared';
import { api, type ChallengeWithProgress } from '../lib/api';
import { NotesEditor } from '../components/notes/NotesEditor';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { MarkdownBlock, MarkdownHeading, MarkdownInline, MarkdownListItem } from '../components/ui/markdown';
import { UmlClassDiagram } from '../components/uml/UmlClassDiagram';
import {
  readRefactoringGuruReadState,
  refactoringGuruUrl,
  writeRefactoringGuruReadState,
} from '../lib/refactoring-guru-reading';

export function PatternDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{
    pattern: PatternDocumentation;
    challenges: ChallengeWithProgress[];
    note: LearnerNote;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [refactoringGuruReadState, setRefactoringGuruReadState] = useState(readRefactoringGuruReadState);

  useEffect(() => {
    if (!id) return;
    setError(null);
    api
      .getPattern(id)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Pattern not found'));
  }, [id]);

  if (error) {
    return (
      <div
        role="alert"
        className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger"
      >
        {error}
      </div>
    );
  }
  if (!data) {
    return (
      <div className="py-6 text-xs text-cc-muted" role="status">
        Loading pattern documentation...
      </div>
    );
  }

  const { pattern, challenges, note } = data;
  const tutorial = pattern.tutorial;

  const copyExample = async () => {
    await navigator.clipboard.writeText(pattern.typescriptExample.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cc-border pb-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Link
            to="/patterns"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-cc-muted hover:text-cc-heading"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All Patterns
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <MarkdownHeading level={1} underline={false}>
              {pattern.name}
            </MarkdownHeading>
            <Badge variant="info" className="capitalize">
              {pattern.category}
            </Badge>
          </div>
          <p className="text-base leading-relaxed text-cc-primary">
            <MarkdownInline text={pattern.intent} />
          </p>
          <p className="font-mono text-xs text-cc-muted">
            Authoritative definition: {pattern.authoritativeIntentSource}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm">
            <a
              href={refactoringGuruUrl(pattern.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-cc-accent underline-offset-4 hover:underline"
            >
              Read {pattern.name} on Refactoring.Guru
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-cc-secondary">
              <input
                type="checkbox"
                checked={refactoringGuruReadState[pattern.id] === true}
                onChange={(event) => {
                  const next = { ...refactoringGuruReadState, [pattern.id]: event.currentTarget.checked };
                  setRefactoringGuruReadState(next);
                  writeRefactoringGuruReadState(next);
                }}
                className="h-4 w-4 accent-cc-accent"
              />
              I’ve read this pattern on Refactoring.Guru
            </label>
          </div>
        </div>

        {challenges[0] && (
          <Button asChild size="sm">
            <Link to={`/playground/${challenges[0].id}`}>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Solve {pattern.name} Challenge
            </Link>
          </Button>
        )}
      </div>

      {/* Guided tutorial: move from the design problem to applying and evaluating the pattern. */}
      {tutorial && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 border-b border-cc-border pb-2">
            <BookOpen className="h-4 w-4 text-cc-accent" aria-hidden="true" />
            <MarkdownHeading level={2} underline={false}>
              Guided Tutorial: Learn, Trace, Apply
            </MarkdownHeading>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-cc-accent">A concrete situation</CardTitle>
            </CardHeader>
            <CardContent className="text-[15px] leading-relaxed text-cc-primary">
              <MarkdownBlock content={tutorial.scenario} className="md-prose-compact" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-cc-accent">A mental model to keep</CardTitle>
            </CardHeader>
            <CardContent className="text-[15px] leading-relaxed text-cc-primary">
              <MarkdownBlock content={tutorial.mentalModel} className="md-prose-compact" />
            </CardContent>
          </Card>
          <ol className="space-y-3">
            {tutorial.walkthrough.map((step, index) => (
              <li key={step.title}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base font-bold text-cc-heading">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cc-accent font-mono text-xs text-cc-well">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {step.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-[15px] leading-relaxed text-cc-primary">
                    <MarkdownBlock content={step.explanation} className="md-prose-compact" />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-cc-accent">Distinguish it from nearby patterns</CardTitle>
            </CardHeader>
            <CardContent className="text-[15px] leading-relaxed text-cc-primary">
              <MarkdownBlock content={tutorial.distinction} className="md-prose-compact" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-cc-accent">Modern TypeScript guidance</CardTitle>
            </CardHeader>
            <CardContent className="text-[15px] leading-relaxed text-cc-primary">
              <MarkdownBlock content={tutorial.modernNote} className="md-prose-compact" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-cc-pass">Apply it and check your understanding</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2 border-b border-cc-border pb-3">
                <h3 className="text-sm font-semibold text-cc-heading">Recall before you reveal</h3>
                {tutorial.checks.map((check, index) => (
                  <details key={index} className="rounded border border-cc-border bg-cc-well p-3">
                    <summary className="cursor-pointer text-sm font-medium text-cc-primary">
                      {check.question}
                    </summary>
                    <div className="mt-2 border-t border-cc-border pt-2 text-sm leading-relaxed text-cc-secondary">
                      <MarkdownBlock content={check.answer} className="md-prose-compact" />
                    </div>
                  </details>
                ))}
              </div>
              <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-cc-primary">
                {tutorial.exercises.map((exercise, index) => (
                  <li key={index}><MarkdownListItem text={exercise} /></li>
                ))}
              </ol>
              <p className="border-t border-cc-border pt-3 text-sm leading-relaxed text-cc-secondary">
                You are ready to move on when you can explain the problem this pattern solves, trace its collaboration in the example, identify when it is a poor fit, and complete a challenge without copying a solution.
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Problem & Structure */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-accent">The Problem It Solves</CardTitle>
          </CardHeader>
          <CardContent className="text-[15px] leading-relaxed text-cc-primary">
            <MarkdownBlock content={pattern.problem} className="md-prose-compact" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-accent">Structure &amp; Participants</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[15px] leading-relaxed text-cc-primary">
            <MarkdownBlock content={pattern.structure} className="md-prose-compact" />
            <ul className="space-y-1.5 border-t border-cc-border pt-2.5 text-sm">
              {pattern.participants.map((part) => (
                <li key={part.name}>
                  <code className="md-inline-code">{part.name}</code>{' '}
                  <span className="text-cc-secondary">
                    <MarkdownInline text={part.role} />
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* When to Use / When NOT to Use */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-pass">When to Use</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-cc-primary">
              {pattern.whenToUse.map((item, i) => (
                <li key={i}>
                  <MarkdownListItem text={item} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-warn">When NOT to Use</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-cc-primary">
              {pattern.whenNotToUse.map((item, i) => (
                <li key={i}>
                  <MarkdownListItem text={item} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* UML Class Diagram */}
      <section className="space-y-2">
        <MarkdownHeading level={2}>UML Class Diagram</MarkdownHeading>
        <UmlClassDiagram diagram={pattern.umlDiagram} />
      </section>

      {/* TypeScript Implementation Example */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <MarkdownHeading level={2} underline={false}>
              {pattern.typescriptExample.title}
            </MarkdownHeading>
            <p className="mt-1 text-[15px] leading-relaxed text-cc-secondary">
              <MarkdownInline text={pattern.typescriptExample.explanation} />
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={copyExample}>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-cc-pass" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy Code'}
          </Button>
        </div>
        <div className="md-code-block">
          <div className="border-b border-cc-border bg-cc-surface px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-cc-muted">
            typescript
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-cc-primary">
            <code>{pattern.typescriptExample.code}</code>
          </pre>
        </div>
      </section>

      {/* Trade-offs, Use Cases, Common Mistakes */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-accent">Real-World Use Cases</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-cc-primary">
              {pattern.realWorldUseCases.map((u, i) => (
                <li key={i}>
                  <MarkdownListItem text={u} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-accent">Advantages &amp; Disadvantages</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[15px] leading-relaxed">
            <div>
              <div className="mb-1 font-bold text-cc-pass">Pros</div>
              <ul className="list-disc space-y-1.5 pl-5 text-cc-primary">
                {pattern.advantages.map((a, i) => (
                  <li key={i}>
                    <MarkdownListItem text={a} />
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-cc-border pt-2">
              <div className="mb-1 font-bold text-cc-danger">Cons</div>
              <ul className="list-disc space-y-1.5 pl-5 text-cc-primary">
                {pattern.disadvantages.map((d, i) => (
                  <li key={i}>
                    <MarkdownListItem text={d} />
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-warn">Common Mistakes</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-cc-primary">
              {pattern.commonMistakes.map((m, i) => (
                <li key={i}>
                  <MarkdownListItem text={m} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Challenges, Related Patterns & References */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-bold text-cc-accent">
              <Code2 className="h-4 w-4 text-cc-accent" aria-hidden="true" /> Available Challenges
            </CardTitle>
          </CardHeader>
          <CardContent>
            {challenges.length === 0 ? (
              <p className="text-sm text-cc-muted">
                No interactive challenges authored for this pattern yet.
              </p>
            ) : (
              <div className="space-y-2">
                {challenges.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between gap-2 rounded border border-cc-border bg-cc-well p-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-cc-heading">{ch.title}</div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge variant="secondary" className="capitalize">
                          {ch.difficulty}
                        </Badge>
                        <Badge variant="secondary" className="capitalize">
                          {ch.mode}
                        </Badge>
                        {ch.progress?.status === 'completed' && (
                          <Badge variant="success">Solved ({ch.progress.bestScore}%)</Badge>
                        )}
                      </div>
                    </div>
                    <Button size="sm" asChild>
                      <Link to={`/playground/${ch.id}`}>Open</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-cc-accent">
              Related Patterns &amp; Authoritative References
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-1.5">
              {pattern.relatedPatterns.map((relId) => (
                <Link
                  key={relId}
                  to={`/patterns/${relId}`}
                  className="rounded border border-cc-border bg-cc-well px-2.5 py-1 font-mono text-[11px] text-cc-accent hover:border-cc-accent"
                >
                  {relId}
                </Link>
              ))}
            </div>
            <ul className="space-y-1.5 border-t border-cc-border pt-3 text-cc-secondary">
              {pattern.references.map((ref, idx) => (
                <li key={idx}>
                  <span className="font-medium text-cc-heading">{ref.title}</span> by {ref.author}.{' '}
                  <span className="text-cc-muted">{ref.note}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Personal Notes */}
      <Card>
        <CardContent className="p-3.5">
          <NotesEditor
            targetType="pattern"
            targetId={pattern.id}
            initialContent={note.content}
            initialUpdatedAt={note.updatedAt}
          />
        </CardContent>
      </Card>
    </div>
  );
}
