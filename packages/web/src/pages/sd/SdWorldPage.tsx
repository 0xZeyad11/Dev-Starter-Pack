import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Shield,
} from 'lucide-react';
import { sdApi } from '../../lib/sd-api';
import { ChallengeWorkspace } from '../../components/sd/ChallengeWorkspace';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { MarkdownHeading, MarkdownInline } from '../../components/ui/markdown';

export function SdWorldPage() {
  const { worldId = 'world-1-foundations' } = useParams();
  const queryClient = useQueryClient();

  const worldQuery = useQuery({
    queryKey: ['sd', 'world', worldId],
    queryFn: () => sdApi.getWorld(worldId),
  });

  if (worldQuery.isLoading) {
    return (
      <div className="py-10 text-xs text-cc-secondary" role="status">
        Loading world curriculum...
      </div>
    );
  }

  if (worldQuery.isError || !worldQuery.data) {
    return (
      <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger" role="alert">
        World not found or failed to load.
      </div>
    );
  }

  const { world, lessons, bossChallenge } = worldQuery.data;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5 border-b border-cc-border pb-3">
        <Link
          to="/sd/map"
          className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 font-mono text-[11px] text-cc-secondary hover:text-cc-heading"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Learning Map
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-xs font-semibold text-cc-accent">
            [WORLD 0{world.number}]
          </span>
          <MarkdownHeading level={1} underline={false}>
            {world.title}
          </MarkdownHeading>
          <span className="font-mono text-[11px] text-cc-muted capitalize">
            ({world.targetLevel})
          </span>
        </div>
        <p className="text-[15px] leading-relaxed text-cc-secondary">
          <MarkdownInline text={world.description} />
        </p>
      </div>

      {/* Sequential Lesson Ledger */}
      <section className="space-y-2.5">
        <MarkdownHeading level={2}>{`Tutorials Path (${lessons.length})`}</MarkdownHeading>

        <div className="divide-y divide-cc-border rounded-md border border-cc-border bg-cc-surface">
          {lessons.map((lesson) => (
            <div
              key={lesson.id}
              className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cc-accent">
                    {String(lesson.order).padStart(2, '0')}
                  </span>
                  <span className="font-display text-base font-bold text-cc-heading">
                    {lesson.title}
                  </span>
                  {lesson.status === 'completed' ? (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" /> Completed
                    </Badge>
                  ) : lesson.status === 'in_progress' ? (
                    <Badge variant="info">In Progress</Badge>
                  ) : null}
                </div>

                <p className="text-[15px] leading-relaxed text-cc-secondary">
                  <MarkdownInline text={lesson.summary} />
                </p>

                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-cc-muted">
                  <span className="capitalize">{lesson.difficulty}</span>
                  <span>/</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" /> {lesson.estimatedMinutes} min
                  </span>
                  <span>/</span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3 w-3" aria-hidden="true" /> {lesson.challengesPassed}/
                    {lesson.challengesTotal} challenges passed
                  </span>
                  <span>/</span>
                  <span className="text-cc-accent">+{lesson.xpReward} XP</span>
                </div>
              </div>

              <Button asChild size="sm" variant={lesson.status === 'completed' ? 'secondary' : 'default'}>
                <Link to={`/sd/lessons/${lesson.id}`}>
                  {lesson.status === 'completed' ? 'Review Tutorial' : 'Start Tutorial'}
                </Link>
              </Button>
            </div>
          ))}
        </div>
      </section>

      {bossChallenge && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-cc-warn" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-cc-heading">
              World {world.number} Boss Challenge
            </h2>
          </div>

          <Card className="border-cc-warn/50 bg-cc-well">
            <CardHeader>
              <CardTitle className="text-xs text-cc-warn">
                Synthesize Everything You Learned in World {world.number}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChallengeWorkspace
                challenge={bossChallenge}
                onEvaluated={() => {
                  queryClient.invalidateQueries({ queryKey: ['sd'] });
                }}
              />
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
