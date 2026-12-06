export interface ReviewScheduleState {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  attemptsCount: number;
  passedCount: number;
  accuracyRate: number;
  masteryEstimate: number;
  lastReviewedAt: string;
  nextReviewAt: string;
  reviewStatus: 'due-immediately' | 'scheduled' | 'mastered';
}

const MS_PER_DAY = 86_400_000;

export function computeNextReviewSchedule(input: {
  previous: {
    repetitions: number;
    intervalDays: number;
    easeFactor: number;
    attemptsCount: number;
    passedCount: number;
  } | null;
  score: number;
  passed: boolean;
  now?: Date;
}): ReviewScheduleState {
  const now = input.now ?? new Date();
  const prev = input.previous ?? {
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    attemptsCount: 0,
    passedCount: 0,
  };

  const attemptsCount = prev.attemptsCount + 1;
  const passedCount = prev.passedCount + (input.passed ? 1 : 0);
  const accuracyRate = Math.round((passedCount / attemptsCount) * 100);

  // Quality score on 0-5 SM-2 scale derived from 0-100 score
  const quality = !input.passed
    ? Math.min(2, Math.floor(input.score / 35))
    : input.score >= 95
      ? 5
      : input.score >= 80
        ? 4
        : 3;

  let repetitions = prev.repetitions;
  let intervalDays = prev.intervalDays;
  let easeFactor =
    prev.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  easeFactor = Math.max(1.3, Number(easeFactor.toFixed(2)));

  let nextReviewAt: string;
  let reviewStatus: ReviewScheduleState['reviewStatus'];

  if (!input.passed) {
    // Failed concepts become immediately due so learners revisit them
    repetitions = 0;
    intervalDays = 0;
    nextReviewAt = now.toISOString();
    reviewStatus = 'due-immediately';
  } else {
    repetitions = prev.repetitions + 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(4, Math.round(prev.intervalDays * easeFactor));
    }
    nextReviewAt = new Date(now.getTime() + intervalDays * MS_PER_DAY).toISOString();
    reviewStatus = repetitions >= 3 && accuracyRate >= 80 ? 'mastered' : 'scheduled';
  }

  // Mastery requires sustained accuracy across repetitions (single pass caps below 100)
  const repetitionFactor = Math.min(1, repetitions / 3);
  const masteryEstimate = input.passed
    ? Math.min(100, Math.round(accuracyRate * (0.45 + 0.55 * repetitionFactor)))
    : Math.max(0, Math.round(accuracyRate * 0.35));

  return {
    repetitions,
    intervalDays,
    easeFactor,
    attemptsCount,
    passedCount,
    accuracyRate,
    masteryEstimate,
    lastReviewedAt: now.toISOString(),
    nextReviewAt,
    reviewStatus,
  };
}
