import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Flame, Layers, Target, Terminal } from 'lucide-react';
import type { DashboardStats } from '@dp/shared';
import { api } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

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
    return <div className="rounded border border-red-900 bg-red-950/40 p-4 text-xs text-red-300">{error}</div>;
  }

  if (!stats) {
    return <div className="text-xs text-zinc-400">Loading workspace metrics...</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272a] pb-4">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-zinc-100">
            Engineering Mastery Dashboard
          </h1>
          <p className="text-xs text-zinc-400">
            Track pattern fluency, deterministic test submissions, and architectural improvement.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" asChild>
            <Link to="/patterns">Browse 22 Patterns</Link>
          </Button>
          <Button asChild>
            <Link to="/challenges">
              Open Challenges
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card>
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Completed Challenges</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="mt-1.5 font-mono text-xl font-semibold text-zinc-100">
              {stats.completedChallenges} / {stats.totalChallenges}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Overall Progress</span>
              <Target className="h-3.5 w-3.5 text-blue-400" />
            </div>
            <div className="mt-1.5 font-mono text-xl font-semibold text-zinc-100">
              {stats.overallProgressPercent}%
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-[#18181b]">
              <div
                className="h-full bg-blue-500 transition-all"
                style={{ width: `${stats.overallProgressPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Learning Streak</span>
              <Flame className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="mt-1.5 font-mono text-xl font-semibold text-zinc-100">
              {stats.streakDays} {stats.streakDays === 1 ? 'day' : 'days'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Total Runs & Submits</span>
              <Terminal className="h-3.5 w-3.5 text-zinc-400" />
            </div>
            <div className="mt-1.5 font-mono text-xl font-semibold text-zinc-100">
              {stats.totalAttempts}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Progress + 30-day Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-400">
              <Layers className="h-3.5 w-3.5" /> Progress by Pattern Category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.categoryProgress.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="capitalize font-medium text-zinc-200">
                    {cat.category}{' '}
                    <span className="text-zinc-500">({cat.totalPatterns} patterns)</span>
                  </span>
                  <span className="font-mono text-zinc-300">
                    {cat.completedChallenges}/{cat.totalChallenges} challenges ({cat.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded bg-[#18181b]">
                  <div
                    className="h-full bg-blue-500"
                    style={{ width: `${cat.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-400">
              30-Day Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-10 gap-1.5 pt-1">
              {stats.activityHistory.map((day) => {
                const intensity =
                  day.completions > 0
                    ? 'bg-emerald-500/80 border-emerald-400/50'
                    : day.attempts > 0
                      ? 'bg-blue-500/50 border-blue-400/40'
                      : 'bg-[#18181b] border-[#27272a]';
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.attempts} attempt(s), ${day.completions} completion(s)`}
                    className={`h-5 rounded-sm border ${intensity}`}
                  />
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500">
              <span>30d ago</span>
              <span className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#18181b] border border-[#27272a]" /> 0
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500/50" /> run
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500/80" /> pass
              </span>
              <span>Today</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recently Attempted & Awaiting Improvement */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-400">
              Recently Attempted
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentlyAttempted.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No attempts yet. Start with{' '}
                <Link to="/playground/strategy-payment" className="text-blue-400 hover:underline">
                  Strategy Pattern: Payment Processing
                </Link>
                .
              </p>
            ) : (
              <div className="divide-y divide-[#27272a]">
                {stats.recentlyAttempted.map((item) => (
                  <div
                    key={item.attemptId}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/playground/${item.challengeId}`}
                        className="font-medium text-zinc-200 hover:text-blue-400"
                      >
                        {item.challengeTitle}
                      </Link>
                      <div className="text-[11px] text-zinc-500">
                        {item.mode.toUpperCase()} · {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.passedAll ? 'success' : 'warning'}>
                        {item.overallScore}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xs uppercase tracking-wider text-zinc-400">
              Awaiting Improvement
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.awaitingImprovement.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No pending improvements right now. Keep solving challenges to test your judgment.
              </p>
            ) : (
              <div className="divide-y divide-[#27272a]">
                {stats.awaitingImprovement.map((item) => (
                  <div
                    key={item.challengeId}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <div>
                      <Link
                        to={`/playground/${item.challengeId}`}
                        className="font-medium text-zinc-200 hover:text-blue-400"
                      >
                        {item.title}
                      </Link>
                      <div className="text-[11px] text-zinc-500">
                        Best score: {item.bestScore}% · {item.difficulty}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/playground/${item.challengeId}`}>Resume</Link>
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
