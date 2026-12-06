import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import type { DashboardStats } from '@dp/shared';
import { api } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { MarkdownHeading, MarkdownInline } from '../components/ui/markdown';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboard()
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'));
  }, []);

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

  if (!stats) {
    return (
      <div role="status" className="py-10 text-xs text-cc-secondary">
        Loading workspace metrics...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-cc-border pb-3">
        <div className="space-y-1">
          <div className="font-mono text-[11px] text-cc-muted">
            [DP-00] DESIGN PATTERNS STUDIO
          </div>
          <MarkdownHeading level={1} underline={false}>
            Engineering Mastery Dashboard
          </MarkdownHeading>
          <p className="text-[15px] text-cc-secondary">
            <MarkdownInline text="Track pattern fluency, deterministic test submissions, and architectural improvement." />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" asChild>
            <Link to="/patterns">Browse 22 Patterns</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/challenges">Solve Challenges</Link>
          </Button>
        </div>
      </div>

      {/* Compact Metric Ledger Strip */}
      <div className="grid grid-cols-2 divide-y divide-cc-border rounded-md border border-cc-border bg-cc-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[01] Completed</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-pass tabular-nums">
            {stats.completedChallenges} / {stats.totalChallenges}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[02] Mastery</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-accent tabular-nums">
            {stats.overallProgressPercent}%
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-cc-well">
            <div
              className="h-full bg-cc-accent transition-all"
              style={{ width: `${stats.overallProgressPercent}%` }}
            />
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[03] Streak</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-warn tabular-nums">
            {stats.streakDays} {stats.streakDays === 1 ? 'day' : 'days'}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[04] Submissions</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-heading tabular-nums">
            {stats.totalAttempts}
          </div>
        </div>
      </div>

      {/* Category Progress + 30-day Activity */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-bold">
              <Layers className="h-4 w-4 text-cc-accent" aria-hidden="true" /> Progress by
              Pattern Category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.categoryProgress.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium capitalize text-cc-heading">
                    {cat.category}{' '}
                    <span className="text-cc-muted">({cat.totalPatterns} patterns)</span>
                  </span>
                  <span className="font-mono text-cc-primary tabular-nums">
                    {cat.completedChallenges}/{cat.totalChallenges} ({cat.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded bg-cc-well">
                  <div
                    className="h-full bg-cc-accent"
                    style={{ width: `${cat.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs">30-Day Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-10 gap-1.5 pt-1">
              {stats.activityHistory.map((day) => {
                const intensity =
                  day.completions > 0
                    ? 'bg-cc-pass/85 border-cc-pass'
                    : day.attempts > 0
                      ? 'bg-cc-accent/60 border-cc-accent'
                      : 'bg-cc-well border-cc-border';
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.attempts} attempt(s), ${day.completions} completion(s)`}
                    className={`h-5 rounded-sm border ${intensity}`}
                  />
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-cc-muted">
              <span>30d ago</span>
              <span className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-sm border border-cc-border bg-cc-well" />{' '}
                0
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-cc-accent/60" /> run
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-cc-pass/85" /> pass
              </span>
              <span>Today</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recently Attempted & Awaiting Improvement */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs">Recently Attempted</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentlyAttempted.length === 0 ? (
              <p className="text-sm text-cc-secondary">
                No attempts yet. Start with{' '}
                <Link to="/playground/strategy-payment" className="text-cc-accent hover:underline">
                  Strategy Pattern: Payment Processing
                </Link>
                .
              </p>
            ) : (
              <div className="divide-y divide-cc-border">
                {stats.recentlyAttempted.map((item) => (
                  <div
                    key={item.attemptId}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/playground/${item.challengeId}`}
                        className="font-medium text-cc-heading hover:text-cc-accent"
                      >
                        {item.challengeTitle}
                      </Link>
                      <div className="font-mono text-[11px] text-cc-muted">
                        {item.mode.toUpperCase()} / {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <Badge variant={item.passedAll ? 'success' : 'warning'}>
                      {item.overallScore}%
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs">Awaiting Improvement</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.awaitingImprovement.length === 0 ? (
              <p className="text-sm text-cc-secondary">
                No pending improvements right now. Keep solving challenges to test your judgment.
              </p>
            ) : (
              <div className="divide-y divide-cc-border">
                {stats.awaitingImprovement.map((item) => (
                  <div
                    key={item.challengeId}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <Link
                        to={`/playground/${item.challengeId}`}
                        className="font-medium text-cc-heading hover:text-cc-accent"
                      >
                        {item.title}
                      </Link>
                      <div className="font-mono text-[11px] text-cc-muted">
                        Best score: {item.bestScore}% / {item.difficulty}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/playground/${item.challengeId}`}>Resume Challenge</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
