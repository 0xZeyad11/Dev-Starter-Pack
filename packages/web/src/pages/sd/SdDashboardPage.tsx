import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Clock,
  Info,
  Map as MapIcon,
  Target,
} from 'lucide-react';
import { sdApi } from '../../lib/sd-api';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { MarkdownHeading, MarkdownInline } from '../../components/ui/markdown';

function getRecommendedCtaLabel(kind: 'review' | 'lesson' | 'challenge' | 'complete'): string {
  switch (kind) {
    case 'review':
      return 'Start Due Review';
    case 'lesson':
      return 'Open Next Tutorial';
    case 'challenge':
      return 'Solve Challenge';
    case 'complete':
      return 'Inspect Skill Tree';
  }
}

export function SdDashboardPage() {
  const dashQuery = useQuery({
    queryKey: ['sd', 'dashboard'],
    queryFn: sdApi.getDashboard,
  });

  if (dashQuery.isLoading) {
    return (
      <div className="py-10 text-xs text-cc-secondary" role="status">
        Loading System Design dashboard...
      </div>
    );
  }

  if (dashQuery.isError || !dashQuery.data) {
    return (
      <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger" role="alert">
        Failed to load System Design dashboard:{' '}
        {dashQuery.error instanceof Error ? dashQuery.error.message : 'Unknown error'}
      </div>
    );
  }

  const data = dashQuery.data;
  const sortedSkills = [...data.skills].sort((a, b) => b.masteryScore - a.masteryScore);

  return (
    <div className="space-y-4">
      {/* Editorial Studio Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-cc-border pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-[11px] text-cc-muted">
            <span>[SD-00]</span>
            <span>SYSTEM DESIGN STUDIO</span>
            <span>/</span>
            <span className="capitalize text-cc-accent">{data.profile.targetLevel} target</span>
          </div>
          <MarkdownHeading level={1} underline={false}>
            {`Welcome back, ${data.profile.displayName}`}
          </MarkdownHeading>
          <p className="text-[15px] text-cc-secondary">
            <MarkdownInline text="Structured backend tutorials, deterministic capacity and failure drills, and spaced repetition." />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/sd/map">
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" /> Learning Map
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/sd/worlds/world-1-foundations">Enter World 1</Link>
          </Button>
        </div>
      </div>

      {/* Asymmetric Focal Band: Primary Next Action + Rank Progress */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-5">
        <Card className="lg:col-span-3 border-cc-accent/50 bg-cc-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xs text-cc-accent">
              <Target className="h-4 w-4" aria-hidden="true" /> Recommended Next Step
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-cc-heading">
                {data.recommendedNext.title}
              </h2>
              <p className="text-[15px] leading-relaxed text-cc-primary">
                <MarkdownInline text={data.recommendedNext.subtitle} />
              </p>
            </div>
            <Button asChild className="shrink-0">
              <Link to={data.recommendedNext.href}>
                {getRecommendedCtaLabel(data.recommendedNext.kind)}
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-sm font-bold">
              <span>Progression Rank</span>
              <span className="font-mono text-cc-accent tabular-nums">
                {data.profile.totalXp} XP
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="info">{data.rank.currentRank.title}</Badge>
              <span className="text-xs text-cc-secondary">
                {data.rank.nextRank
                  ? `${data.rank.xpNeededForNextTier} XP to ${data.rank.nextRank.title}`
                  : 'Top progression rank reached'}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={data.rank.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Rank XP progress"
              className="h-2 w-full overflow-hidden rounded bg-cc-well"
            >
              <div
                className="h-full bg-cc-accent transition-all"
                style={{ width: `${data.rank.progressPercent}%` }}
              />
            </div>

            <div className="flex items-start gap-1.5 text-xs text-cc-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{data.rankDisclaimer}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Compact Architectural Ledger Strip (replaces uniform 4-card row) */}
      <div className="grid grid-cols-2 divide-y divide-cc-border rounded-md border border-cc-border bg-cc-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[01] Tutorials</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-heading tabular-nums">
            {data.curriculumStats.lessonsCompleted}/{data.curriculumStats.lessonsTotal}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[02] Challenges Passed</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-pass tabular-nums">
            {data.curriculumStats.challengesPassed}/{data.curriculumStats.challengesTotal}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[03] Due Reviews</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-warn tabular-nums">
            {data.curriculumStats.dueReviewsCount}
          </div>
        </div>
        <div className="p-4">
          <div className="font-mono text-xs text-cc-muted">[04] Achievements</div>
          <div className="mt-1 font-mono text-xl font-bold text-cc-heading tabular-nums">
            {data.curriculumStats.achievementsUnlocked}/{data.curriculumStats.achievementsTotal}
          </div>
        </div>
      </div>

      {/* Lower Asymmetric Grid: Competency Snapshot + Spaced Repetition & Attempts */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold">Competency Snapshot</CardTitle>
            <Link to="/sd/skills" className="text-xs font-medium text-cc-accent hover:underline">
              Full Skill Tree
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {sortedSkills.slice(0, 5).map((skill) => (
              <div key={skill.skillId} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-cc-heading">{skill.label}</span>
                  <span className="font-mono text-xs text-cc-muted tabular-nums">
                    {skill.masteryScore}% ({skill.xp} XP)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded bg-cc-well">
                  <div
                    className="h-full bg-cc-pass"
                    style={{ width: `${skill.masteryScore}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <Clock className="h-4 w-4 text-cc-warn" aria-hidden="true" /> Spaced Repetition Queue
              </CardTitle>
              <Link to="/sd/review" className="text-xs font-medium text-cc-accent hover:underline">
                Open Queue
              </Link>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {data.dueReviews.length === 0 ? (
                <p className="text-cc-secondary">
                  No reviews due right now. Failed or completed challenges automatically enter your review schedule.
                </p>
              ) : (
                <div className="space-y-2">
                  {data.dueReviews.slice(0, 3).map((item) => (
                    <Link
                      key={item.challengeId}
                      to={`/sd/review?challengeId=${encodeURIComponent(item.challengeId)}`}
                      className="flex min-h-[44px] items-center justify-between gap-2 rounded border border-cc-border-strong bg-cc-well px-3 py-2 hover:border-cc-warn"
                    >
                      <span className="truncate text-cc-heading">{item.challengeTitle}</span>
                      <Badge variant="warning">{item.accuracyRate}% acc</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Recent Challenge Attempts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {data.recentAttempts.length === 0 ? (
                <p className="text-cc-secondary">
                  No attempts recorded yet. Start Tutorial 1 in World 1 to solve your first challenge.
                </p>
              ) : (
                <div className="divide-y divide-cc-border rounded border border-cc-border bg-cc-well">
                  {data.recentAttempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-cc-heading">
                          {attempt.challengeTitle}
                        </div>
                        <div className="font-mono text-[11px] text-cc-muted">
                          {attempt.challengeType} / +{attempt.xpAwarded} XP
                        </div>
                      </div>
                      <Badge variant={attempt.passed ? 'success' : 'warning'}>
                        {attempt.score}%
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
