import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clipboard,
  HelpCircle,
  MessageSquare,
  Send,
  XCircle,
} from 'lucide-react';
import {
  buildSdChatPrompt,
  type SdChallengeSubmission,
  type SdEvaluationResult,
} from '@dp/shared';
import {
  sdApi,
  type SdAiFeedback,
  type SdPublicChallengeWithProgress,
} from '../../lib/sd-api';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { MarkdownBlock, MarkdownInline, MarkdownListItem } from '../ui/markdown';
import { Textarea } from '../ui/textarea';

interface ChallengeWorkspaceProps {
  challenge: SdPublicChallengeWithProgress;
  onEvaluated?: (result: SdEvaluationResult) => void;
}

export function ChallengeWorkspace({ challenge, onEvaluated }: ChallengeWorkspaceProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reasoning, setReasoning] = useState('');
  const [estimationValues, setEstimationValues] = useState<Record<string, string>>({});
  const [rootCauseId, setRootCauseId] = useState('');
  const [mitigationId, setMitigationId] = useState('');
  const [selectedApproachId, setSelectedApproachId] = useState('');
  const [justification, setJustification] = useState('');
  const [showHints, setShowHints] = useState(false);
  const [evaluation, setEvaluation] = useState<SdEvaluationResult | null>(null);
  const [aiFeedback, setAiFeedback] = useState<SdAiFeedback | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [lastSubmission, setLastSubmission] = useState<SdChallengeSubmission | null>(null);

  useEffect(() => {
    setSelectedIds([]);
    setReasoning('');
    setEstimationValues({});
    setRootCauseId('');
    setMitigationId('');
    setSelectedApproachId('');
    setJustification('');
    setShowHints(false);
    setEvaluation(null);
    setAiFeedback(null);
    setAiError(null);
    setCopiedPrompt(false);
    setLastSubmission(null);
  }, [challenge.id]);

  const submitMutation = useMutation({
    mutationFn: (payload: SdChallengeSubmission) => sdApi.submitChallenge(challenge.id, payload),
    onSuccess: (res, payload) => {
      setEvaluation(res.evaluation);
      setLastSubmission(payload);
      setAiFeedback(null);
      setAiError(null);
      onEvaluated?.(res.evaluation);
    },
  });

  const aiMutation = useMutation({
    mutationFn: (payload: SdChallengeSubmission) => sdApi.requestAiFeedback(challenge.id, payload),
    onSuccess: (res) => {
      setAiFeedback(res.feedback);
      setAiError(null);
    },
    onError: (err) => {
      setAiError(err instanceof Error ? err.message : 'AI feedback unavailable');
    },
  });

  const toggleOption = (id: string, multi: boolean) => {
    setSelectedIds((prev) => {
      if (!multi) return [id];
      return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  const buildPayload = (): SdChallengeSubmission | null => {
    switch (challenge.type) {
      case 'knowledge':
        if (selectedIds.length === 0) return null;
        return { type: 'knowledge', selectedOptionIds: selectedIds };
      case 'scenario':
        if (selectedIds.length === 0) return null;
        return { type: 'scenario', selectedOptionIds: selectedIds, reasoning };
      case 'capacity-estimation': {
        const answers = challenge.questions.map((q) => ({
          questionId: q.id,
          value: Number(estimationValues[q.id]),
          unit: q.unit,
        }));
        if (answers.some((a) => !Number.isFinite(a.value) || estimationValues[a.questionId] === '')) {
          return null;
        }
        return { type: 'capacity-estimation', answers };
      }
      case 'failure-investigation':
        if (!rootCauseId || !mitigationId) return null;
        return { type: 'failure-investigation', rootCauseId, mitigationId };
      case 'tradeoff':
        if (!selectedApproachId || justification.trim().length === 0) return null;
        return {
          type: 'tradeoff',
          selectedApproachId,
          justification: justification.trim(),
        };
      case 'architecture':
        return null;
    }
  };

  const payloadReady = buildPayload() !== null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = buildPayload();
    if (!payload) return;
    submitMutation.mutate(payload);
  };

  const handleCopyPrompt = async () => {
    if (!lastSubmission) return;
    const prompt = buildSdChatPrompt(challenge, lastSubmission, evaluation ?? undefined);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopiedPrompt(false);
    }
  };

  return (
    <Card className={cn(challenge.isBoss && 'border-cc-accent/60')}>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base sm:text-lg font-bold">{challenge.title}</CardTitle>
            {challenge.isBoss && <Badge variant="info">Boss Challenge</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-cc-muted">
            <span>{challenge.type}</span>
            <span>/</span>
            <span className="capitalize">{challenge.difficulty}</span>
            <span>/</span>
            <span className="text-cc-accent">+{challenge.xpReward} XP</span>
          </div>
          <p className="text-[15px] leading-relaxed text-cc-secondary">
            <MarkdownInline text={challenge.instructions} />
          </p>
        </div>

        <div className="flex items-center gap-2">
          {challenge.progress.passed ? (
            <Badge variant="success">Passed ({challenge.progress.bestScore}%)</Badge>
          ) : challenge.progress.attempts > 0 ? (
            <Badge variant="warning">Best: {challenge.progress.bestScore}%</Badge>
          ) : (
            <span className="font-mono text-xs text-cc-muted">Not attempted</span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3.5">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {challenge.type === 'knowledge' && (
            <div className="space-y-2">
              <div className="text-sm text-cc-secondary">
                {challenge.multiSelect ? 'Select all that apply:' : 'Select one answer:'}
              </div>
              {challenge.options.map((opt) => {
                const checked = selectedIds.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      'flex min-h-[44px] sm:min-h-0 cursor-pointer items-start gap-2.5 rounded border p-3.5 text-[15px] leading-relaxed transition-colors',
                      checked
                        ? 'border-cc-accent bg-cc-elevated text-cc-heading'
                        : 'border-cc-border-strong bg-cc-well text-cc-primary hover:border-cc-border-control',
                    )}
                  >
                    <input
                      type={challenge.multiSelect ? 'checkbox' : 'radio'}
                      name={`challenge-${challenge.id}`}
                      checked={checked}
                      onChange={() => toggleOption(opt.id, challenge.multiSelect)}
                      className="mt-1 accent-cc-accent"
                    />
                    <span>
                      <MarkdownInline text={opt.label} />
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          {challenge.type === 'scenario' && (
            <div className="space-y-3">
              <blockquote className="md-blockquote text-[15px] text-cc-primary">
                <div className="font-bold text-cc-heading">Scenario Context</div>
                <p className="mt-1 leading-relaxed">
                  <MarkdownInline text={challenge.scenarioContext} />
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-cc-secondary">
                  {challenge.constraints.map((c) => (
                    <li key={c}>
                      <MarkdownListItem text={c} />
                    </li>
                  ))}
                </ul>
              </blockquote>

              <div className="space-y-2">
                {challenge.options.map((opt) => {
                  const checked = selectedIds.includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className={cn(
                        'flex min-h-[44px] sm:min-h-0 cursor-pointer items-start gap-2.5 rounded border p-3.5 text-[15px] leading-relaxed transition-colors',
                        checked
                          ? 'border-cc-accent bg-cc-elevated text-cc-heading'
                          : 'border-cc-border-strong bg-cc-well text-cc-primary hover:border-cc-border-control',
                      )}
                    >
                      <input
                        type="radio"
                        name={`scenario-${challenge.id}`}
                        checked={checked}
                        onChange={() => toggleOption(opt.id, false)}
                        className="mt-1 accent-cc-accent"
                      />
                      <span>
                        <MarkdownInline text={opt.label} />
                      </span>
                    </label>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor={`reasoning-${challenge.id}`}
                  className="mb-1 block text-xs font-medium text-cc-heading"
                >
                  {challenge.reasoningPrompt}
                </label>
                <Textarea
                  id={`reasoning-${challenge.id}`}
                  rows={3}
                  value={reasoning}
                  onChange={(e) => setReasoning(e.target.value)}
                  placeholder="Write your architectural justification..."
                />
              </div>
            </div>
          )}

          {challenge.type === 'capacity-estimation' && (
            <div className="space-y-3">
              <blockquote className="md-blockquote text-[15px] text-cc-primary">
                <div className="font-bold text-cc-heading">Sizing Scenario</div>
                <p className="mt-1 leading-relaxed">
                  <MarkdownInline text={challenge.scenarioContext} />
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-cc-secondary">
                  {challenge.assumptions.map((a) => (
                    <li key={a}>
                      <MarkdownListItem text={a} />
                    </li>
                  ))}
                </ul>
              </blockquote>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {challenge.questions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded border border-cc-border bg-cc-well p-3.5 text-sm"
                  >
                    <label htmlFor={`est-${q.id}`} className="block font-semibold text-cc-heading">
                      {q.label}
                    </label>
                    <p className="mt-1 text-xs text-cc-muted">
                      <MarkdownInline text={q.hint} />
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <Input
                        id={`est-${q.id}`}
                        type="number"
                        step="any"
                        value={estimationValues[q.id] ?? ''}
                        onChange={(e) =>
                          setEstimationValues((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Enter estimate"
                      />
                      <span className="shrink-0 rounded border border-cc-border-strong bg-cc-elevated px-2.5 py-1.5 font-mono text-[11px] text-cc-heading">
                        {q.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {challenge.type === 'failure-investigation' && (
            <div className="space-y-3">
              <blockquote className="md-blockquote-warn text-[15px] text-cc-heading">
                <div className="flex items-center gap-1.5 font-bold text-cc-warn">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Incident Telemetry
                </div>
                <p className="mt-1 text-cc-primary">
                  <MarkdownInline text={challenge.incidentSummary} />
                </p>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {challenge.telemetry.map((t) => (
                    <div
                      key={t.metric}
                      className="flex items-center justify-between gap-2 rounded border border-cc-border bg-cc-well px-3 py-2 text-xs"
                    >
                      <span className="text-cc-secondary">{t.metric}</span>
                      <span
                        className={cn(
                          'font-mono text-xs font-semibold',
                          t.status === 'critical'
                            ? 'text-cc-danger'
                            : t.status === 'warning'
                              ? 'text-cc-warn'
                              : 'text-cc-pass',
                        )}
                      >
                        {t.value}
                      </span>
                    </div>
                  ))}
                </div>
              </blockquote>

              <div className="space-y-2">
                <div className="text-sm font-bold text-cc-heading">1. Identify Root Cause</div>
                {challenge.rootCauseOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className={cn(
                      'flex min-h-[44px] sm:min-h-0 cursor-pointer items-start gap-2.5 rounded border p-3 text-[15px]',
                      rootCauseId === opt.id
                        ? 'border-cc-accent bg-cc-elevated text-cc-heading'
                        : 'border-cc-border-strong bg-cc-well text-cc-primary hover:border-cc-border-control',
                    )}
                  >
                    <input
                      type="radio"
                      name={`rc-${challenge.id}`}
                      checked={rootCauseId === opt.id}
                      onChange={() => setRootCauseId(opt.id)}
                      className="mt-1 accent-cc-accent"
                    />
                    <span>
                      <MarkdownInline text={opt.label} />
                    </span>
                  </label>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-sm font-bold text-cc-heading">2. Select Durable Mitigation</div>
                {challenge.mitigationOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className={cn(
                      'flex min-h-[44px] sm:min-h-0 cursor-pointer items-start gap-2.5 rounded border p-3 text-[15px]',
                      mitigationId === opt.id
                        ? 'border-cc-accent bg-cc-elevated text-cc-heading'
                        : 'border-cc-border-strong bg-cc-well text-cc-primary hover:border-cc-border-control',
                    )}
                  >
                    <input
                      type="radio"
                      name={`mit-${challenge.id}`}
                      checked={mitigationId === opt.id}
                      onChange={() => setMitigationId(opt.id)}
                      className="mt-1 accent-cc-accent"
                    />
                    <span>
                      <MarkdownInline text={opt.label} />
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {challenge.type === 'tradeoff' && (
            <div className="space-y-3">
              <blockquote className="md-blockquote text-[15px] text-cc-primary">
                <span className="font-bold text-cc-heading">Context: </span>
                <MarkdownInline text={challenge.scenarioContext} />
              </blockquote>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {challenge.approaches.map((app) => {
                  const active = selectedApproachId === app.id;
                  return (
                    <button
                      type="button"
                      key={app.id}
                      aria-pressed={active}
                      onClick={() => setSelectedApproachId(app.id)}
                      className={cn(
                        'flex flex-col rounded border p-3.5 text-left text-sm transition-colors',
                        active
                          ? 'border-cc-accent bg-cc-elevated text-cc-heading'
                          : 'border-cc-border-strong bg-cc-well text-cc-primary hover:border-cc-border-control',
                      )}
                    >
                      <div className="font-bold text-cc-heading">{app.name}</div>
                      <p className="mt-1.5 text-sm leading-relaxed text-cc-secondary">
                        <MarkdownInline text={app.summary} />
                      </p>
                      <div className="mt-2.5 space-y-1 text-xs">
                        <div className="text-cc-pass">+ {app.pros.join(' / ')}</div>
                        <div className="text-cc-warn">- {app.cons.join(' / ')}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor={`justify-${challenge.id}`}
                  className="mb-1.5 block text-sm font-bold text-cc-heading"
                >
                  {challenge.reasoningPrompt}
                </label>
                <Textarea
                  id={`justify-${challenge.id}`}
                  rows={4}
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Explain your architectural trade-offs, operational implications, and bottleneck handling..."
                />
                <div className="mt-2 text-[11px] text-cc-muted">
                  Evaluated rubric:{' '}
                  {challenge.rubricCriteria.map((c) => c.label).join(' · ')}
                </div>
              </div>
            </div>
          )}

          {challenge.hints.length > 0 && (
            <div>
              <button
                type="button"
                aria-expanded={showHints}
                onClick={() => setShowHints((prev) => !prev)}
                className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 rounded px-2 py-1 text-[11px] text-cc-secondary hover:bg-cc-elevated hover:text-cc-heading"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {showHints ? 'Hide hints' : `Show hints (${challenge.hints.length})`}
              </button>
              {showHints && (
                <ul className="mt-2 list-disc space-y-1.5 rounded border border-cc-border bg-cc-well p-3.5 pl-6 text-sm text-cc-primary">
                  {challenge.hints.map((h) => (
                    <li key={h}>
                      <MarkdownListItem text={h} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {submitMutation.isError && (
            <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-2.5 text-xs text-cc-danger">
              {submitMutation.error instanceof Error
                ? submitMutation.error.message
                : 'Submission failed'}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-cc-muted">
              Passing threshold: {challenge.passingScore}%
            </span>
            <Button type="submit" disabled={!payloadReady || submitMutation.isPending}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {submitMutation.isPending ? 'Evaluating...' : 'Submit Answer'}
            </Button>
          </div>
        </form>

        {evaluation && (
          <div className="space-y-3 border-t border-cc-border pt-4">
            <div
              className={cn(
                'flex flex-wrap items-center justify-between gap-2 rounded border p-3 text-xs',
                evaluation.passed
                  ? 'border-cc-pass/55 bg-cc-tint-pass text-cc-heading'
                  : 'border-cc-warn/55 bg-cc-tint-warn text-cc-heading',
              )}
            >
              <div className="flex items-center gap-2">
                {evaluation.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-cc-pass" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4 text-cc-warn" aria-hidden="true" />
                )}
                <span className="font-semibold">
                  {evaluation.passed ? 'Challenge Passed' : 'Needs Revision'}: {evaluation.score}%
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-cc-accent">+{evaluation.xpAwarded} XP</span>
                <span className="text-cc-secondary">({evaluation.xpReason})</span>
              </div>
            </div>

            {evaluation.newlyUnlockedAchievements.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded border border-cc-accent/50 bg-cc-tint-info p-2.5 text-xs text-cc-heading">
                <Award className="h-4 w-4 text-cc-accent" aria-hidden="true" />
                <span className="font-semibold">Achievement Unlocked:</span>
                {evaluation.newlyUnlockedAchievements.map((a) => (
                  <Badge key={a.id} variant="info">
                    {a.title} (+{a.xpBonus} XP)
                  </Badge>
                ))}
              </div>
            )}

            <MarkdownBlock content={evaluation.summaryExplanation} className="md-prose-compact" />

            <div className="space-y-2">
              {evaluation.itemBreakdown.map((item) => (
                <div
                  key={item.id}
                  className="rounded border border-cc-border bg-cc-well p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-cc-heading">{item.label}</span>
                    <Badge variant={item.correct ? 'success' : 'danger'}>
                      {item.correct ? 'Correct' : 'Incorrect'}
                    </Badge>
                  </div>
                  <div className="mt-1 text-[11px] text-cc-secondary">
                    Your answer: <span className="text-cc-heading">{item.userAnswer}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-cc-primary">
                    <MarkdownInline text={item.explanation} />
                  </p>
                </div>
              ))}
            </div>

            {evaluation.rubricMatches && evaluation.rubricMatches.length > 0 && (
              <div className="space-y-1.5 rounded border border-cc-border bg-cc-well p-3 text-xs">
                <div className="font-medium text-cc-heading">Rubric Coverage</div>
                {evaluation.rubricMatches.map((m) => (
                  <div key={m.id} className="flex items-start gap-2 text-[11px]">
                    <span className={m.matched ? 'text-cc-pass' : 'text-cc-muted'}>
                      {m.matched ? '✓' : '○'}
                    </span>
                    <div>
                      <span className="font-medium text-cc-heading">{m.label}: </span>
                      <span className="text-cc-secondary">
                        <MarkdownInline text={m.explanation} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(challenge.type === 'tradeoff' || challenge.type === 'scenario') && lastSubmission && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={aiMutation.isPending}
                    onClick={() => aiMutation.mutate(lastSubmission)}
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-cc-accent" aria-hidden="true" />
                    {aiMutation.isPending ? 'Reviewing...' : 'Request AI Critique'}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={handleCopyPrompt}>
                    <Clipboard className="h-3.5 w-3.5" aria-hidden="true" />
                    {copiedPrompt ? 'Copied Chat Prompt!' : 'Copy for Chat AI'}
                  </Button>
                </div>

                {aiError && (
                  <p className="text-[11px] text-cc-secondary">
                    AI provider not configured ({aiError}). Use &ldquo;Copy for Chat AI&rdquo; or
                    configure a provider in Settings.
                  </p>
                )}

                {aiFeedback && (
                  <div className="space-y-2 rounded border border-cc-accent/45 bg-cc-tint-info/50 p-3 text-xs">
                    <div className="font-semibold text-cc-accent">Optional AI Critique</div>
                    <MarkdownBlock content={aiFeedback.summary} className="md-prose-compact text-cc-heading" />
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                      <div>
                        <div className="font-medium text-cc-pass">Strengths</div>
                        <ul className="mt-1 list-disc pl-4 text-xs text-cc-primary">
                          {aiFeedback.strengths.map((s) => (
                            <li key={s}>
                              <MarkdownInline text={s} />
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-medium text-cc-warn">Blind Spots</div>
                        <ul className="mt-1 list-disc pl-4 text-xs text-cc-primary">
                          {aiFeedback.blindSpots.map((b) => (
                            <li key={b}>
                              <MarkdownInline text={b} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <blockquote className="md-blockquote text-xs text-cc-primary">
                      <span className="font-semibold text-cc-accent">Follow-up question: </span>
                      <MarkdownInline text={aiFeedback.followUpQuestion} />
                    </blockquote>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
