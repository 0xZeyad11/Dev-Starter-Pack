import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, Lock, TrendingUp } from 'lucide-react';
import { sdApi } from '../../lib/sd-api';
import { cn } from '../../lib/utils';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { MarkdownHeading, MarkdownInline } from '../../components/ui/markdown';

export function SdSkillsPage() {
  const skillsQuery = useQuery({
    queryKey: ['sd', 'skills'],
    queryFn: sdApi.getSkills,
  });

  const achievementsQuery = useQuery({
    queryKey: ['sd', 'achievements'],
    queryFn: sdApi.getAchievements,
  });

  if (skillsQuery.isLoading || achievementsQuery.isLoading) {
    return (
      <div className="py-10 text-xs text-cc-secondary" role="status">
        Loading skill tree &amp; achievements...
      </div>
    );
  }

  if (skillsQuery.isError || achievementsQuery.isError) {
    return (
      <div className="rounded border border-cc-danger/50 bg-cc-tint-danger p-4 text-xs text-cc-danger" role="alert">
        Failed to load skills or achievements data. Please verify the API server is running.
      </div>
    );
  }

  const skills = skillsQuery.data?.skills ?? [];
  const achievements = achievementsQuery.data?.achievements ?? [];

  return (
    <div className="space-y-4">
      <div className="border-b border-cc-border pb-3 space-y-1">
        <div className="font-mono text-[11px] text-cc-muted">[SD-SKILLS] COMPETENCY LEDGER</div>
        <MarkdownHeading level={1} underline={false}>
          Skill Tree &amp; Achievements
        </MarkdownHeading>
        <p className="text-[15px] text-cc-secondary">
          <MarkdownInline text="Mastery scores reflect challenge accuracy and repetition volume across all 8 System Design competency domains." />
        </p>
      </div>

      {/* Competency Ledger Table-Style Grid */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-cc-heading">
          <TrendingUp className="h-4 w-4 text-cc-accent" aria-hidden="true" />
          <h2 className="font-display text-base">Competency Domains ({skills.length})</h2>
        </div>

        <div className="divide-y divide-cc-border rounded-md border border-cc-border bg-cc-surface">
          {skills.map((skill, idx) => {
            const accuracy =
              skill.attemptsCount > 0
                ? Math.round((skill.passedCount / skill.attemptsCount) * 100)
                : 0;
            return (
              <div
                key={skill.skillId}
                className="grid grid-cols-1 gap-3 p-4 text-sm md:grid-cols-12 md:items-center"
              >
                <div className="md:col-span-5 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-cc-muted">
                      [{String(idx + 1).padStart(2, '0')}]
                    </span>
                    <span className="font-bold text-cc-heading">{skill.label}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-cc-secondary">{skill.description}</p>
                </div>

                <div className="md:col-span-4 space-y-1">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-cc-muted">Mastery</span>
                    <span className="font-bold text-cc-accent tabular-nums">
                      {skill.masteryScore}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded bg-cc-well">
                    <div
                      className="h-full bg-cc-accent transition-all"
                      style={{ width: `${skill.masteryScore}%` }}
                    />
                  </div>
                </div>

                <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3 font-mono text-xs text-cc-secondary tabular-nums">
                  <span>{skill.xp} XP</span>
                  <span>
                    {skill.passedCount}/{skill.attemptsCount} ({accuracy}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <MarkdownHeading
          level={2}
          icon={<Award className="h-4 w-4 text-cc-warn" aria-hidden="true" />}
        >
          {`Achievements (${achievements.filter((a) => a.unlocked).length}/${achievements.length})`}
        </MarkdownHeading>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {achievements.map((ach) => (
            <Card
              key={ach.id}
              className={cn(
                ach.unlocked ? 'border-cc-pass/55 bg-cc-tint-pass/40' : 'border-cc-border',
              )}
            >
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <div className="flex items-center gap-2">
                  {ach.unlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-cc-pass" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4 text-cc-muted" aria-hidden="true" />
                  )}
                  <CardTitle className="text-sm font-bold">{ach.title}</CardTitle>
                </div>
                <Badge variant={ach.unlocked ? 'success' : 'secondary'}>
                  +{ach.xpBonus} XP
                </Badge>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm">
                <p className="text-cc-primary">{ach.description}</p>
                <p className="text-xs text-cc-muted">Criteria: {ach.criteriaText}</p>
                {ach.unlocked && ach.unlockedAt && (
                  <p className="font-mono text-[10px] text-cc-pass">
                    Unlocked {new Date(ach.unlockedAt).toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
