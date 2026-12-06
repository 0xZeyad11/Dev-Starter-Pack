import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, RotateCcw } from 'lucide-react';
import { sdApi } from '../../lib/sd-api';
import { ChallengeWorkspace } from '../../components/sd/ChallengeWorkspace';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { MarkdownHeading, MarkdownInline } from '../../components/ui/markdown';

export function SdReviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialChallengeId = searchParams.get('challengeId') ?? '';
  const [activeChallengeId, setActiveChallengeId] = useState(initialChallengeId);
  const queryClient = useQueryClient();

  useEffect(() => {
    const param = searchParams.get('challengeId');
    if (param) {
      setActiveChallengeId(param);
    }
  }, [searchParams]);

  const reviewsQuery = useQuery({
    queryKey: ['sd', 'reviews'],
    queryFn: sdApi.getReviews,
  });

  const activeChallengeQuery = useQuery({
    queryKey: ['sd', 'challenge', activeChallengeId],
    queryFn: () => sdApi.getChallenge(activeChallengeId),
    enabled: Boolean(activeChallengeId),
  });

  const selectChallenge = (challengeId: string) => {
    setActiveChallengeId(challengeId);
    setSearchParams({ challengeId });
  };

  if (reviewsQuery.isLoading) {
    return (
      <div className="py-10 text-xs text-cc-secondary" role="status">
        Loading spaced repetition queue...
      </div>
    );
  }

  if (reviewsQuery.isError || !reviewsQuery.data) {
    return (
      <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger" role="alert">
        Failed to load review queue.
      </div>
    );
  }

  const dueItems = reviewsQuery.data.reviews.filter((r) => r.isDue);
  const upcomingItems = reviewsQuery.data.reviews.filter((r) => !r.isDue);

  return (
    <div className="space-y-4">
      <div className="border-b border-cc-border pb-3 space-y-1">
        <div className="font-mono text-[11px] text-cc-muted">[SD-REV] SPACED REPETITION</div>
        <MarkdownHeading level={1} underline={false}>
          Spaced Repetition Review Queue
        </MarkdownHeading>
        <p className="text-[15px] text-cc-secondary">
          <MarkdownInline text="Missed concepts become due immediately; passing due reviews builds long-term mastery and earns +15 review XP." />
        </p>
      </div>

      {activeChallengeId && activeChallengeQuery.isError && (
        <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-3 text-xs text-cc-danger" role="alert">
          Failed to load selected review challenge.
        </div>
      )}

      {activeChallengeId && activeChallengeQuery.data && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-cc-accent">Active Review Session</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setActiveChallengeId('');
                setSearchParams({});
              }}
            >
              Close Session
            </Button>
          </div>
          <ChallengeWorkspace
            challenge={{
              ...activeChallengeQuery.data.challenge,
              progress: activeChallengeQuery.data.progress,
              recentAttempts: activeChallengeQuery.data.attempts,
            }}
            onEvaluated={() => {
              queryClient.invalidateQueries({ queryKey: ['sd'] });
            }}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <RotateCcw className="h-4 w-4 text-cc-warn" aria-hidden="true" /> Due Now (
              {dueItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {dueItems.length === 0 ? (
              <div className="space-y-2.5 text-cc-secondary">
                <p>No reviews due right now.</p>
                <Button asChild size="sm" variant="outline">
                  <Link to="/sd/worlds/world-1-foundations">Explore World 1 Challenges</Link>
                </Button>
              </div>
            ) : (
              dueItems.map((item) => (
                <div
                  key={item.challengeId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-cc-warn/45 bg-cc-well p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-cc-heading">{item.challengeTitle}</div>
                    <div className="mt-0.5 font-mono text-xs text-cc-muted">
                      {item.lessonTitle} / Accuracy {item.accuracyRate}% / Mastery{' '}
                      {item.masteryEstimate}%
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => selectChallenge(item.challengeId)}
                  >
                    Review Now
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <Clock className="h-4 w-4 text-cc-accent" aria-hidden="true" /> Scheduled Upcoming (
              {upcomingItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {upcomingItems.length === 0 ? (
              <p className="text-cc-secondary">
                Completed challenges will appear here with growing SM-2 review intervals.
              </p>
            ) : (
              upcomingItems.map((item) => (
                <div
                  key={item.challengeId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-cc-border bg-cc-well p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-cc-heading">{item.challengeTitle}</div>
                    <div className="mt-0.5 font-mono text-xs text-cc-muted">
                      Interval: {item.intervalDays}d / Mastery {item.masteryEstimate}% / Next:{' '}
                      {new Date(item.nextReviewAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Badge variant={item.masteryEstimate >= 80 ? 'success' : 'secondary'}>
                    {item.repetitions} reps
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
