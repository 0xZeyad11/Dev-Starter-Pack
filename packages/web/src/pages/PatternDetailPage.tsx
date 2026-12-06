import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Code2, Copy, Play } from 'lucide-react';
import type { LearnerNote, PatternDocumentation } from '@dp/shared';
import { api, type ChallengeWithProgress } from '../lib/api';
import { NotesEditor } from '../components/notes/NotesEditor';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { UmlClassDiagram } from '../components/uml/UmlClassDiagram';

export function PatternDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{
    pattern: PatternDocumentation;
    challenges: ChallengeWithProgress[];
    note: LearnerNote;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    setError(null);
    api
      .getPattern(id)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Pattern not found'));
  }, [id]);

  if (error) {
    return <div className="text-xs text-red-400">{error}</div>;
  }
  if (!data) {
    return <div className="text-xs text-zinc-500">Loading pattern documentation...</div>;
  }

  const { pattern, challenges, note } = data;

  const copyExample = async () => {
    await navigator.clipboard.writeText(pattern.typescriptExample.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#27272a] pb-4">
        <div className="space-y-1.5">
          <Link
            to="/patterns"
            className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Patterns
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">{pattern.name}</h1>
            <Badge variant="info" className="capitalize">
              {pattern.category}
            </Badge>
          </div>
          <p className="max-w-3xl text-sm text-zinc-200">{pattern.intent}</p>
          <p className="text-[11px] text-zinc-500">
            Authoritative definition: {pattern.authoritativeIntentSource}
          </p>
        </div>

        {challenges[0] && (
          <Button asChild>
            <Link to={`/playground/${challenges[0].id}`}>
              <Play className="h-3.5 w-3.5" />
              Solve {pattern.name} Challenge
            </Link>
          </Button>
        )}
      </div>

      {/* Problem & Structure */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>The Problem It Solves</CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-zinc-300">
            {pattern.problem}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Structure & Participants</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-zinc-300">
            <p>{pattern.structure}</p>
            <ul className="space-y-1.5 border-t border-[#27272a] pt-2">
              {pattern.participants.map((part) => (
                <li key={part.name}>
                  <span className="font-mono font-semibold text-blue-300">{part.name}</span>:{' '}
                  <span className="text-zinc-400">{part.role}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* When to Use / When NOT to Use */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-emerald-300">When to Use</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-zinc-300">
              {pattern.whenToUse.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-amber-300">When NOT to Use</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-zinc-300">
              {pattern.whenNotToUse.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* UML Class Diagram */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-zinc-100">UML Class Diagram</h2>
        <UmlClassDiagram diagram={pattern.umlDiagram} />
      </section>

      {/* TypeScript Implementation Example */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              {pattern.typescriptExample.title}
            </h2>
            <p className="text-xs text-zinc-400">{pattern.typescriptExample.explanation}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={copyExample}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </Button>
        </div>
        <pre className="overflow-x-auto rounded-md border border-[#27272a] bg-[#0c0c0f] p-4 font-mono text-xs leading-relaxed text-zinc-200">
          <code>{pattern.typescriptExample.code}</code>
        </pre>
      </section>

      {/* Trade-offs, Use Cases, Common Mistakes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Real-World Use Cases</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-zinc-300">
              {pattern.realWorldUseCases.map((u, i) => (
                <li key={i}>{u}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Advantages & Disadvantages</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div>
              <div className="mb-1 font-medium text-emerald-300">Pros</div>
              <ul className="list-disc space-y-1 pl-4 text-zinc-300">
                {pattern.advantages.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="border-t border-[#27272a] pt-2">
              <div className="mb-1 font-medium text-red-300">Cons</div>
              <ul className="list-disc space-y-1 pl-4 text-zinc-300">
                {pattern.disadvantages.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Common Implementation Mistakes</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-zinc-300">
              {pattern.commonMistakes.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Challenges, Related Patterns & References */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-blue-400" /> Available Challenges
            </CardTitle>
          </CardHeader>
          <CardContent>
            {challenges.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No interactive challenges authored for this pattern yet.
              </p>
            ) : (
              <div className="space-y-2">
                {challenges.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between rounded border border-[#27272a] bg-[#09090b] p-3"
                  >
                    <div>
                      <div className="text-xs font-medium text-zinc-100">{ch.title}</div>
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
            <CardTitle>Related Patterns & Authoritative References</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {pattern.relatedPatterns.map((relId) => (
                <Link
                  key={relId}
                  to={`/patterns/${relId}`}
                  className="rounded border border-[#27272a] bg-[#09090b] px-2 py-1 font-mono text-[11px] text-blue-300 hover:border-blue-500/60"
                >
                  {relId}
                </Link>
              ))}
            </div>
            <ul className="space-y-1.5 border-t border-[#27272a] pt-3 text-zinc-400">
              {pattern.references.map((ref, idx) => (
                <li key={idx}>
                  <span className="font-medium text-zinc-200">{ref.title}</span> — {ref.author}.{' '}
                  <span className="text-zinc-500">{ref.note}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Personal Notes */}
      <Card>
        <CardContent className="p-4">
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
