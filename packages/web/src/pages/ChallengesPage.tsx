import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import type { ChallengeDifficulty, PatternCategory } from '@dp/shared';
import { api, type ChallengeWithProgress } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { MarkdownHeading, MarkdownInline } from '../components/ui/markdown';

export function ChallengesPage() {
  const [challenges, setChallenges] = useState<ChallengeWithProgress[]>([]);
  const [category, setCategory] = useState<'all' | PatternCategory>('all');
  const [difficulty, setDifficulty] = useState<'all' | ChallengeDifficulty>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getChallenges()
      .then((res) => setChallenges(res.challenges))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load challenges'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return challenges.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (difficulty !== 'all' && c.difficulty !== difficulty) return false;
      return true;
    });
  }, [challenges, category, difficulty]);

  const difficultyVariant = (d: ChallengeDifficulty) => {
    switch (d) {
      case 'beginner':
        return 'success';
      case 'intermediate':
        return 'info';
      case 'advanced':
        return 'warning';
      case 'expert':
        return 'danger';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-cc-border pb-3">
        <div className="space-y-1">
          <div className="font-mono text-[11px] text-cc-muted">
            [DP-IDE] TYPESCRIPT &amp; C++20 SANDBOX
          </div>
          <MarkdownHeading level={1} underline={false}>
            Implementation Challenges
          </MarkdownHeading>
          <p className="text-[15px] text-cc-secondary">
            <MarkdownInline text="Solve real-world software engineering challenges evaluated for behavior, AST architecture, and optional AI critique." />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label htmlFor="filter-category" className="sr-only">
            Filter by category
          </label>
          <select
            id="filter-category"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | PatternCategory)}
            className="min-h-[44px] sm:min-h-0 sm:h-9 rounded border border-cc-border-control bg-cc-well px-2.5 text-xs text-cc-heading"
          >
            <option value="all">All Categories</option>
            <option value="creational">Creational</option>
            <option value="structural">Structural</option>
            <option value="behavioral">Behavioral</option>
          </select>

          <label htmlFor="filter-difficulty" className="sr-only">
            Filter by difficulty
          </label>
          <select
            id="filter-difficulty"
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'all' | ChallengeDifficulty)}
            className="min-h-[44px] sm:min-h-0 sm:h-9 rounded border border-cc-border-control bg-cc-well px-2.5 text-xs text-cc-heading"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div role="status" className="py-6 text-xs text-cc-secondary">
          Loading challenges...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger"
        >
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded border border-cc-border bg-cc-surface p-6 text-xs text-cc-secondary">
          No challenges match the selected filters.
        </div>
      ) : (
        <>
          {/* Mobile Reflow Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((ch) => {
              const status = ch.progress?.status ?? 'not_started';
              return (
                <div
                  key={ch.id}
                  className="space-y-2.5 rounded-md border border-cc-border bg-cc-surface p-4 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/playground/${ch.id}`}
                      className="font-bold text-cc-heading hover:text-cc-accent"
                    >
                      {ch.title}
                    </Link>
                    <Badge variant={difficultyVariant(ch.difficulty)} className="capitalize">
                      {ch.difficulty}
                    </Badge>
                  </div>
                  <p className="text-sm leading-relaxed text-cc-secondary">
                    <MarkdownInline text={ch.summary} />
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cc-border pt-2.5">
                    <span className="font-mono text-[11px] text-cc-muted">
                      {status === 'completed'
                        ? `Completed (${ch.progress?.bestScore}%)`
                        : status === 'in_progress'
                          ? `In Progress (${ch.progress?.bestScore}%)`
                          : 'Not started'}
                    </span>
                    <Button size="sm" asChild>
                      <Link to={`/playground/${ch.id}`}>
                        <Play className="h-3 w-3" aria-hidden="true" /> Solve
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-md border border-cc-border bg-cc-surface md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-cc-border bg-cc-elevated text-xs text-cc-secondary">
                <tr>
                  <th className="px-4 py-3 font-semibold">Challenge</th>
                  <th className="px-4 py-3 font-semibold">Pattern</th>
                  <th className="px-4 py-3 font-semibold">Difficulty</th>
                  <th className="px-4 py-3 font-semibold">Languages</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cc-border">
                {filtered.map((ch) => {
                  const status = ch.progress?.status ?? 'not_started';
                  return (
                    <tr key={ch.id} className="hover:bg-cc-elevated/60">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/playground/${ch.id}`}
                          className="font-bold text-cc-heading hover:text-cc-accent"
                        >
                          {ch.title}
                        </Link>
                        <div className="mt-1 text-sm text-cc-secondary">
                          <MarkdownInline text={ch.summary} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/patterns/${ch.patternId}`}
                          className="font-mono text-xs text-cc-accent hover:underline"
                        >
                          {ch.patternId}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={difficultyVariant(ch.difficulty)} className="capitalize">
                          {ch.difficulty}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-cc-muted">
                        {(ch.supportedLanguages ?? ['typescript'])
                          .map((l) => (l === 'cpp' ? 'C++20' : 'TS'))
                          .join(' / ')}
                      </td>
                      <td className="px-4 py-3">
                        {status === 'completed' ? (
                          <Badge variant="success">Completed ({ch.progress?.bestScore}%)</Badge>
                        ) : status === 'in_progress' ? (
                          <Badge variant="warning">In Progress ({ch.progress?.bestScore}%)</Badge>
                        ) : (
                          <span className="text-cc-muted">Not started</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" asChild>
                          <Link to={`/playground/${ch.id}`}>
                            <Play className="h-3 w-3" aria-hidden="true" /> Solve
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
