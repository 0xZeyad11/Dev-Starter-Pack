import { SD_ACHIEVEMENTS, SD_CHALLENGES, getSdLessonsForWorld } from '@dp/content';
import type {
  SdChallengeDefinition,
  SdUnlockedAchievementBadge,
} from '@dp/shared';

export const DUE_REVIEW_BONUS_XP = 15;

export interface ChallengeXpDecision {
  xpAwarded: number;
  eventType: 'challenge_first_pass' | 'review_pass' | null;
  reason: string;
}

export function determineChallengeXp(input: {
  challenge: Pick<SdChallengeDefinition, 'xpReward'>;
  passed: boolean;
  alreadyPassedBefore: boolean;
  wasDueReview: boolean;
}): ChallengeXpDecision {
  if (!input.passed) {
    return {
      xpAwarded: 0,
      eventType: null,
      reason: 'No XP awarded on failed attempt — review the feedback and try again.',
    };
  }

  if (!input.alreadyPassedBefore) {
    return {
      xpAwarded: input.challenge.xpReward,
      eventType: 'challenge_first_pass',
      reason: `First pass mastery reward (+${input.challenge.xpReward} XP).`,
    };
  }

  if (input.wasDueReview) {
    return {
      xpAwarded: DUE_REVIEW_BONUS_XP,
      eventType: 'review_pass',
      reason: `Due spaced-repetition review completed (+${DUE_REVIEW_BONUS_XP} XP).`,
    };
  }

  return {
    xpAwarded: 0,
    eventType: null,
    reason: 'Already passed and not currently due for review (0 XP anti-farming guard).',
  };
}

export interface AchievementEvaluationContext {
  completedLessonIds: ReadonlySet<string>;
  passedChallengeIds: ReadonlySet<string>;
  passedReviewCount: number;
  alreadyUnlockedIds: ReadonlySet<string>;
}

export function evaluateNewlyUnlockedAchievements(
  ctx: AchievementEvaluationContext,
): SdUnlockedAchievementBadge[] {
  const passedByType = new Map<string, number>();
  for (const challengeId of ctx.passedChallengeIds) {
    const ch = SD_CHALLENGES.find((item) => item.id === challengeId);
    if (ch) {
      passedByType.set(ch.type, (passedByType.get(ch.type) ?? 0) + 1);
    }
  }

  const world1Lessons = getSdLessonsForWorld('world-1-foundations');
  const allWorld1LessonsDone = world1Lessons.every((l) => ctx.completedLessonIds.has(l.id));

  const unlocked: SdUnlockedAchievementBadge[] = [];

  for (const achievement of SD_ACHIEVEMENTS) {
    if (ctx.alreadyUnlockedIds.has(achievement.id)) {
      continue;
    }

    let eligible = false;
    switch (achievement.id) {
      case 'first-lesson':
        eligible = ctx.completedLessonIds.size >= 1;
        break;
      case 'first-challenge':
        eligible = ctx.passedChallengeIds.size >= 1;
        break;
      case 'estimation-ace':
        eligible = (passedByType.get('capacity-estimation') ?? 0) >= 2;
        break;
      case 'fault-hunter':
        eligible = (passedByType.get('failure-investigation') ?? 0) >= 2;
        break;
      case 'tradeoff-thinker':
        eligible =
          (passedByType.get('tradeoff') ?? 0) + (passedByType.get('scenario') ?? 0) >= 2;
        break;
      case 'review-disciplined':
        eligible = ctx.passedReviewCount >= 1;
        break;
      case 'precision-streak':
        eligible = ctx.passedChallengeIds.size >= 5;
        break;
      case 'world-1-architect':
        eligible = allWorld1LessonsDone && ctx.passedChallengeIds.has('w1-boss-10k-api');
        break;
    }

    if (eligible) {
      unlocked.push({
        id: achievement.id,
        title: achievement.title,
        description: achievement.description,
        xpBonus: achievement.xpBonus,
      });
    }
  }

  return unlocked;
}
