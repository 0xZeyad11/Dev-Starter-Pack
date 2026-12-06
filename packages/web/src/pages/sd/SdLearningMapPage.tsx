import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, Lock, Shield } from 'lucide-react';
import { sdApi } from '../../lib/sd-api';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { MarkdownHeading, MarkdownInline } from '../../components/ui/markdown';

export function SdLearningMapPage() {
  const worldsQuery = useQuery({
    queryKey: ['sd', 'worlds'],
    queryFn: sdApi.getWorlds,
  });

  if (worldsQuery.isLoading) {
    return (
      <div className="py-6 text-xs text-cc-secondary" role="status">
        Loading 7-World Learning Map...
      </div>
    );
  }

  if (worldsQuery.isError || !worldsQuery.data) {
    return (
      <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger" role="alert">
        Failed to load curriculum map.
      </div>
    );
  }

  const availableWorlds = worldsQuery.data.worlds.filter((w) => w.status === 'available');
  const plannedWorlds = worldsQuery.data.worlds.filter((w) => w.status !== 'available');

  return (
    <div className="space-y-4">
      <div className="border-b border-cc-border pb-3 space-y-1">
        <div className="font-mono text-[11px] text-cc-muted">[SD-MAP] CURRICULUM PATH</div>
        <MarkdownHeading level={1} underline={false}>
          System Design Learning Map
        </MarkdownHeading>
        <p className="text-[15px] text-cc-secondary">
          <MarkdownInline text="Progress from request lifecycles and capacity math through database design, caching, distributed systems, reliability, production case studies, and interview practice." />
        </p>
      </div>

      {/* Active World Spotlight */}
      {availableWorlds.map((world) => {
        const pct =
          world.progress.lessonsTotal > 0
            ? Math.round((world.progress.lessonsCompleted / world.progress.lessonsTotal) * 100)
            : 0;
        return (
          <Card key={world.id} className="border-cc-accent/60 bg-cc-elevated">
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-cc-accent">
                    [WORLD 0{world.number}]
                  </span>
                  <CardTitle className="text-lg font-bold">{world.title}</CardTitle>
                  <Badge variant="success">Active</Badge>
                </div>
                <p className="text-[15px] leading-relaxed text-cc-primary">
                  <MarkdownInline text={world.description} />
                </p>
              </div>
              <Button asChild>
                <Link to={`/sd/worlds/${world.id}`}>Open World {world.number}</Link>
              </Button>
            </CardHeader>

            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-1.5">
                {world.topics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded border border-cc-border-strong bg-cc-well px-2.5 py-1 text-xs text-cc-primary"
                  >
                    {topic}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cc-border-strong pt-3 text-xs">
                <div className="flex items-center gap-1.5 text-cc-heading">
                  <Shield className="h-3.5 w-3.5 text-cc-warn" aria-hidden="true" />
                  <span>Boss Challenge: {world.bossChallengeTitle}</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-cc-primary tabular-nums">
                  <span>
                    {world.progress.lessonsCompleted}/{world.progress.lessonsTotal} tutorials
                  </span>
                  <span className="text-cc-muted">/</span>
                  <span>
                    {world.progress.challengesPassed}/{world.progress.challengesTotal} challenges
                  </span>
                  <span className="font-semibold text-cc-accent">({pct}%)</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Keep a roadmap section only while some worlds remain planned. */}
      {plannedWorlds.length > 0 && (
        <section className="space-y-3">
          <MarkdownHeading level={2}>{`Upcoming Worlds Roadmap (${plannedWorlds.length})`}</MarkdownHeading>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {plannedWorlds.map((world) => (
              <div
                key={world.id}
                className="flex flex-col justify-between gap-3 rounded-md border border-cc-border bg-cc-surface p-4 text-sm"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-cc-muted">[0{world.number}]</span>
                      <span className="font-display text-base font-bold text-cc-heading">
                        {world.title}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded border border-cc-border-strong bg-cc-well px-2 py-0.5 font-mono text-[11px] text-cc-secondary">
                      <Lock className="h-3 w-3 text-cc-muted" aria-hidden="true" />{' '}
                      {world.milestoneLabel}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-cc-accent capitalize">
                    {world.targetLevel} track
                  </div>
                  <p className="text-sm leading-relaxed text-cc-secondary">
                    <MarkdownInline text={world.description} />
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cc-border pt-2.5 text-xs text-cc-muted">
                  <div className="flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-cc-warn" aria-hidden="true" />
                    <span className="text-cc-primary">Boss: {world.bossChallengeTitle}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="h-3 w-3" aria-hidden="true" /> ~{world.estimatedHours}h planned
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
