import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Lightbulb,
  Target,
} from 'lucide-react';
import { sdApi, type SdLessonCompleteResponse } from '../../lib/sd-api';
import { cn } from '../../lib/utils';
import { ArchitectureDiagram } from '../../components/sd/ArchitectureDiagram';
import { ChallengeWorkspace } from '../../components/sd/ChallengeWorkspace';
import { InlineQuickCheck } from '../../components/sd/InlineQuickCheck';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import {
  MarkdownBlock,
  MarkdownHeading,
  MarkdownInline,
  MarkdownListItem,
} from '../../components/ui/markdown';

export function SdLessonPage() {
  const { lessonId = 'w1-what-is-system-design' } = useParams();
  const queryClient = useQueryClient();
  const [completionNotice, setCompletionNotice] = useState<SdLessonCompleteResponse | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(true);

  const lessonQuery = useQuery({
    queryKey: ['sd', 'lesson', lessonId],
    queryFn: () => sdApi.getLesson(lessonId),
  });

  const completeMutation = useMutation({
    mutationFn: () => sdApi.completeLesson(lessonId),
    onSuccess: (res) => {
      setCompletionNotice(res);
      queryClient.invalidateQueries({ queryKey: ['sd'] });
    },
  });

  if (lessonQuery.isLoading) {
    return (
      <div className="py-6 text-sm text-cc-secondary" role="status">
        Loading tutorial...
      </div>
    );
  }

  if (lessonQuery.isError || !lessonQuery.data) {
    return (
      <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-sm text-cc-danger" role="alert">
        Lesson not found or failed to load.
      </div>
    );
  }

  const { lesson, status, challenges, previousLesson, nextLesson } = lessonQuery.data;

  return (
    <div className="space-y-4">
      {/* Header & Breadcrumb */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cc-border pb-3.5">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-2 font-mono text-xs text-cc-muted">
            <Link
              to={`/sd/worlds/${lesson.worldId}`}
              className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 hover:text-cc-heading"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> World 1
            </Link>
            <span>/</span>
            <span>Tutorial {String(lesson.order).padStart(2, '0')}</span>
          </div>
          <MarkdownHeading level={1} underline={false}>
            {lesson.title}
          </MarkdownHeading>
          <p className="text-base leading-relaxed text-cc-secondary">
            <MarkdownInline text={lesson.summary} />
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5 font-mono text-xs sm:text-[13px] text-cc-muted">
            <Badge variant={status === 'completed' ? 'success' : 'info'}>
              {status === 'completed' ? 'Completed' : 'In Progress'}
            </Badge>
            <span className="capitalize">{lesson.difficulty}</span>
            <span>/</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" /> {lesson.estimatedMinutes} min
            </span>
            <span>/</span>
            <span className="text-cc-accent">+{lesson.xpReward} XP</span>
            <span>/</span>
            <span>{lesson.skills.join(', ')}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={status === 'completed' ? 'secondary' : 'success'}
            size="sm"
            disabled={completeMutation.isPending}
            onClick={() => completeMutation.mutate()}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {status === 'completed'
              ? 'Lesson Completed'
              : completeMutation.isPending
                ? 'Saving...'
                : `Mark Complete (+${lesson.xpReward} XP)`}
          </Button>
          {nextLesson && (
            <Button asChild size="sm" variant="outline">
              <Link to={`/sd/lessons/${nextLesson.id}`}>
                Next Tutorial <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      {completionNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded border border-cc-pass/55 bg-cc-tint-pass p-3 text-xs text-cc-heading"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-cc-pass" aria-hidden="true" />
            <span>
              Lesson marked complete!{' '}
              {completionNotice.xpAwarded > 0
                ? `+${completionNotice.xpAwarded} XP awarded.`
                : 'Already credited previously (0 duplicate XP).'}
            </span>
          </div>
          {completionNotice.newlyUnlockedAchievements.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-cc-accent" aria-hidden="true" />
              {completionNotice.newlyUnlockedAchievements.map((a) => (
                <Badge key={a.id} variant="info">
                  {a.title} (+{a.xpBonus} XP)
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Content + Compact Outline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-3">
          <Card className="lg:sticky lg:top-16">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-cc-accent">Tutorial Outline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <a
                href="#sec-analogy"
                className="block rounded px-2 py-1.5 text-cc-accent hover:bg-cc-elevated"
              >
                Start Here: Analogy
              </a>
              <a
                href="#sec-glossary"
                className="block rounded px-2 py-1.5 text-cc-accent hover:bg-cc-elevated"
              >
                Key Terms Glossary ({lesson.glossary.length})
              </a>
              {lesson.sections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#sec-${sec.id}`}
                  className="block rounded px-2 py-1.5 text-cc-secondary hover:bg-cc-elevated hover:text-cc-heading"
                >
                  {sec.heading}
                </a>
              ))}
              <a
                href="#sec-worked-example"
                className="block rounded px-2 py-1.5 text-cc-secondary hover:bg-cc-elevated hover:text-cc-heading"
              >
                Worked Scenario
              </a>
              <a
                href="#lesson-challenges"
                className="mt-2 block rounded border border-cc-border-strong bg-cc-well px-2.5 py-2 font-medium text-cc-accent hover:border-cc-accent"
              >
                Graded Challenges ({challenges.length})
              </a>
            </CardContent>
          </Card>
        </aside>

        <div className="min-w-0 space-y-4">
          {/* Unified Markdown Document Sheet */}
          <article className="md-prose space-y-7 rounded-md border border-cc-border bg-cc-surface px-5 py-5 sm:px-7 sm:py-6">
            {/* TL;DR Blockquote */}
            <blockquote className="md-blockquote">
              <div className="font-mono text-xs font-bold uppercase tracking-wide text-cc-accent">
                Zero-Prior-Knowledge TL;DR
              </div>
              <p className="mt-1.5 text-base leading-relaxed text-cc-heading">
                <MarkdownInline text={lesson.zeroKnowledgeSummary} />
              </p>
            </blockquote>

            {/* Real-World Analogy */}
            <section id="sec-analogy" className="space-y-3 border-t border-cc-border pt-5">
              <MarkdownHeading
                level={2}
                icon={<Compass className="h-4 w-4 text-cc-accent" aria-hidden="true" />}
              >
                {`Real-World Analogy: ${lesson.analogy.title}`}
              </MarkdownHeading>
              <MarkdownBlock content={lesson.analogy.story} />
              <div className="overflow-x-auto rounded border border-cc-border">
                <table className="md-table">
                  <thead>
                    <tr>
                      <th>Everyday Idea</th>
                      <th>System Design Concept</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lesson.analogy.mapping.map((row) => (
                      <tr key={row.everyday}>
                        <td className="text-cc-primary">
                          <MarkdownInline text={row.everyday} />
                        </td>
                        <td className="font-medium text-cc-accent">
                          <MarkdownInline text={row.engineering} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Key Terms Glossary */}
            <section id="sec-glossary" className="space-y-3 border-t border-cc-border pt-5">
              <div className="flex items-center justify-between gap-2 border-b border-cc-border pb-1.5">
                <MarkdownHeading
                  level={2}
                  underline={false}
                  icon={<BookOpen className="h-4 w-4 text-cc-pass" aria-hidden="true" />}
                >
                  Key Terms Glossary (Plain English)
                </MarkdownHeading>
                <button
                  type="button"
                  aria-expanded={glossaryOpen}
                  onClick={() => setGlossaryOpen((prev) => !prev)}
                  className="min-h-[36px] sm:min-h-0 rounded px-2.5 py-1 font-mono text-[11px] text-cc-secondary hover:bg-cc-elevated hover:text-cc-heading"
                >
                  {glossaryOpen ? 'Collapse' : 'Expand'}
                </button>
              </div>
              {glossaryOpen && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 text-sm">
                  {lesson.glossary.map((item) => (
                    <div
                      key={item.term}
                      className="space-y-1.5 rounded border border-cc-border bg-cc-well p-3.5"
                    >
                      <div className="text-[15px] font-bold text-cc-heading">
                        <MarkdownInline text={item.term} />
                      </div>
                      <p className="text-sm leading-relaxed text-cc-primary">
                        <MarkdownInline text={item.plainDefinition} />
                      </p>
                      <p className="text-[13px] leading-relaxed text-cc-muted">
                        <span className="font-semibold text-cc-secondary">Example:</span>{' '}
                        <MarkdownInline text={item.example} />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Learning Objectives */}
            <section className="space-y-2.5 border-t border-cc-border pt-5">
              <MarkdownHeading
                level={2}
                icon={<Target className="h-4 w-4 text-cc-accent" aria-hidden="true" />}
              >
                Learning Objectives
              </MarkdownHeading>
              <ul className="list-disc space-y-1.5 pl-6 text-base text-cc-primary">
                {lesson.learningObjectives.map((obj) => (
                  <li key={obj} className="leading-relaxed">
                    <MarkdownListItem text={obj} />
                  </li>
                ))}
              </ul>
            </section>

            {/* Architecture Diagrams */}
            {lesson.diagrams.length > 0 && (
              <section className="space-y-3 border-t border-cc-border pt-5">
                {lesson.diagrams.map((diagram) => (
                  <ArchitectureDiagram key={diagram.id} diagram={diagram} />
                ))}
              </section>
            )}

            {/* Tutorial Sections */}
            {lesson.sections.map((sec) => (
              <section
                key={sec.id}
                id={`sec-${sec.id}`}
                className="space-y-3 border-t border-cc-border pt-5"
              >
                <MarkdownHeading level={2}>{sec.heading}</MarkdownHeading>
                <MarkdownBlock content={sec.body} />

                {sec.paragraphs &&
                  sec.paragraphs.map((para, idx) => (
                    <MarkdownBlock key={`${sec.id}-p-${idx}`} content={para} />
                  ))}

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="list-disc space-y-2 pl-6 text-base text-cc-primary">
                    {sec.bullets.map((b) => (
                      <li key={b} className="leading-relaxed">
                        <MarkdownListItem text={b} />
                      </li>
                    ))}
                  </ul>
                )}

                {sec.stepByStep && sec.stepByStep.length > 0 && (
                  <div className="space-y-2.5">
                    {sec.stepByStep.map((step, idx) => (
                      <div
                        key={step.stepTitle}
                        className="flex items-start gap-3 rounded border border-cc-border bg-cc-well p-3.5 text-sm"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cc-elevated font-mono text-xs font-bold text-cc-accent">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[15px] font-bold text-cc-heading">{step.stepTitle}</div>
                          <p className="mt-1 text-[15px] leading-relaxed text-cc-primary">
                            <MarkdownInline text={step.detail} />
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {sec.comparisonTable && (
                  <div className="overflow-x-auto rounded border border-cc-border">
                    <div className="border-b border-cc-border bg-cc-well px-3.5 py-2 text-sm font-bold text-cc-heading">
                      {sec.comparisonTable.caption}
                    </div>
                    <table className="md-table">
                      <thead>
                        <tr>
                          {sec.comparisonTable.columns.map((col) => (
                            <th key={col}>{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sec.comparisonTable.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={`${rIdx}-${cIdx}`}
                                className={cn(
                                  cIdx === 0 ? 'font-semibold text-cc-heading' : 'text-cc-primary',
                                )}
                              >
                                <MarkdownInline text={cell} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {sec.codeExample && (
                  <div className="md-code-block">
                    <div className="border-b border-cc-border bg-cc-elevated px-3.5 py-1.5 font-mono text-xs font-semibold uppercase text-cc-muted">
                      {sec.codeExample.title}
                    </div>
                    <pre className="overflow-x-auto p-3.5 font-mono text-sm leading-relaxed text-cc-cyan">
                      <code>{sec.codeExample.code}</code>
                    </pre>
                  </div>
                )}

                {sec.callout && (
                  <blockquote
                    className={cn(
                      sec.callout.variant === 'warning' ? 'md-blockquote-warn' : 'md-blockquote',
                      'text-[15px]',
                    )}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      <Lightbulb
                        className={cn(
                          'h-4 w-4',
                          sec.callout.variant === 'warning' ? 'text-cc-warn' : 'text-cc-accent',
                        )}
                        aria-hidden="true"
                      />{' '}
                      <span>{sec.callout.title}</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-cc-primary">
                      <MarkdownInline text={sec.callout.body} />
                    </p>
                  </blockquote>
                )}

                {sec.quickCheck && <InlineQuickCheck check={sec.quickCheck} />}
              </section>
            ))}

            {/* Worked Scenario */}
            <section id="sec-worked-example" className="space-y-3 border-t border-cc-border pt-5">
              <MarkdownHeading level={2}>
                {`Concrete Scenario: ${lesson.practicalExample.title}`}
              </MarkdownHeading>
              <MarkdownBlock content={lesson.practicalExample.scenario} />
              <ol className="list-decimal space-y-2 pl-6 text-base text-cc-primary">
                {lesson.practicalExample.walkthrough.map((step) => (
                  <li key={step} className="leading-relaxed">
                    <MarkdownListItem text={step} />
                  </li>
                ))}
              </ol>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {lesson.practicalExample.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded border border-cc-border bg-cc-well p-3"
                  >
                    <div className="text-xs text-cc-muted">{m.label}</div>
                    <div className="mt-1 font-mono text-sm font-bold text-cc-heading">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
              <blockquote className="md-blockquote text-sm text-cc-secondary">
                <span className="font-bold text-cc-heading">
                  Simplifications &amp; Assumptions:{' '}
                </span>
                <MarkdownInline text={lesson.assumptionsNote} />
              </blockquote>
            </section>
          </article>

          {/* Interactive Challenges */}
          <div id="lesson-challenges" className="space-y-3.5 pt-1">
            <MarkdownHeading level={2}>
              {`Graded Practice Challenges (${challenges.length})`}
            </MarkdownHeading>

            {challenges.map((ch) => (
              <ChallengeWorkspace
                key={ch.id}
                challenge={ch}
                onEvaluated={() => {
                  queryClient.invalidateQueries({ queryKey: ['sd'] });
                }}
              />
            ))}
          </div>

          {/* Previous / Next Tutorial Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cc-border pt-4">
            {previousLesson ? (
              <Button asChild size="sm" variant="outline">
                <Link to={`/sd/lessons/${previousLesson.id}`}>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous:{' '}
                  {previousLesson.title}
                </Link>
              </Button>
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link to={`/sd/worlds/${lesson.worldId}`}>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to World 1
                </Link>
              </Button>
            )}

            {nextLesson && (
              <Button asChild size="sm">
                <Link to={`/sd/lessons/${nextLesson.id}`}>
                  Next: {nextLesson.title}{' '}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
