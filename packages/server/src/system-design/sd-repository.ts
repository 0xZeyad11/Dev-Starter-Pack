import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  getSdChallengeById,
  getSdLessonById,
  getSdLessonsForWorld,
  SD_ACHIEVEMENTS,
  SD_CHALLENGES,
  SD_LESSONS,
} from '@dp/content';
import {
  computeRankForXp,
  SD_SKILL_METADATA,
  type SdAttemptRecord,
  type SdChallengeDefinition,
  type SdChallengeSubmission,
  type SdDashboardResponse,
  type SdEvaluationResult,
  type SdLessonDefinition,
  type SdReviewItem,
  type SdSkillDelta,
  type SdSkillDomain,
  type SdSkillProgress,
  type SdUnlockedAchievementBadge,
  type SdUserAchievement,
  type SdUserProfile,
  type SdUserProfileUpdate,
} from '@dp/shared';
import type { DeterministicChallengeEvaluation } from './challenge-evaluator.js';
import {
  determineChallengeXp,
  evaluateNewlyUnlockedAchievements,
} from './gamification-service.js';
import { computeNextReviewSchedule } from './spaced-repetition.js';

export const DEFAULT_SD_USER_ID = 'local-learner';

interface ProfileRow {
  id: string;
  display_name: string;
  target_level: 'junior' | 'mid' | 'senior';
  daily_goal_minutes: number;
  total_xp: number;
  created_at: string;
  updated_at: string;
}

interface LessonProgressRow {
  lesson_id: string;
  world_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  content_version: number;
  completed_at: string | null;
  updated_at: string;
}

interface ReviewScheduleRow {
  challenge_id: string;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  attempts_count: number;
  passed_count: number;
  accuracy_rate: number;
  mastery_estimate: number;
  last_reviewed_at: string | null;
  next_review_at: string;
}

interface UserSkillRow {
  skill_id: SdSkillDomain;
  xp: number;
  attempts_count: number;
  passed_count: number;
  mastery_score: number;
  updated_at: string;
}

interface AttemptRow {
  id: string;
  user_id: string;
  challenge_id: string;
  challenge_type: string;
  score: number;
  max_score: number;
  passed: number;
  xp_awarded: number;
  submission_json: string;
  created_at: string;
}

export interface LessonCompletionResult {
  lessonId: string;
  status: 'completed';
  xpAwarded: number;
  totalXp: number;
  newlyUnlockedAchievements: SdUnlockedAchievementBadge[];
}

export class SdRepository {
  constructor(private readonly db: DatabaseSync) {}

  private ensureProfile(userId: string = DEFAULT_SD_USER_ID): ProfileRow {
    const existing = this.db
      .prepare(`SELECT * FROM sd_user_profiles WHERE id = ?`)
      .get(userId) as ProfileRow | undefined;
    if (existing) return existing;

    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO sd_user_profiles (
          id, display_name, target_level, daily_goal_minutes, total_xp, created_at, updated_at
        ) VALUES (?, ?, 'mid', 30, 0, ?, ?)`,
      )
      .run(userId, 'Local Architect', now, now);

    return this.db
      .prepare(`SELECT * FROM sd_user_profiles WHERE id = ?`)
      .get(userId) as unknown as ProfileRow;
  }

  private mapProfile(row: ProfileRow): SdUserProfile {
    return {
      id: row.id,
      displayName: row.display_name,
      targetLevel: row.target_level,
      dailyGoalMinutes: row.daily_goal_minutes,
      totalXp: row.total_xp,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  getProfile(userId: string = DEFAULT_SD_USER_ID): SdUserProfile {
    return this.mapProfile(this.ensureProfile(userId));
  }

  updateProfile(
    input: SdUserProfileUpdate,
    userId: string = DEFAULT_SD_USER_ID,
  ): SdUserProfile {
    this.ensureProfile(userId);
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE sd_user_profiles
         SET display_name = ?, target_level = ?, daily_goal_minutes = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(input.displayName, input.targetLevel, input.dailyGoalMinutes, now, userId);

    return this.getProfile(userId);
  }

  getLessonProgressMap(
    userId: string = DEFAULT_SD_USER_ID,
  ): Map<string, LessonProgressRow> {
    this.ensureProfile(userId);
    const rows = this.db
      .prepare(`SELECT * FROM sd_lesson_progress WHERE user_id = ?`)
      .all(userId) as unknown as LessonProgressRow[];
    return new Map(rows.map((r) => [r.lesson_id, r]));
  }

  markLessonVisited(
    lesson: SdLessonDefinition,
    userId: string = DEFAULT_SD_USER_ID,
  ): void {
    this.ensureProfile(userId);
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO sd_lesson_progress (
          user_id, lesson_id, world_id, status, content_version, completed_at, updated_at
        ) VALUES (?, ?, ?, 'in_progress', ?, NULL, ?)
        ON CONFLICT(user_id, lesson_id) DO NOTHING`,
      )
      .run(userId, lesson.id, lesson.worldId, lesson.contentVersion, now);
  }

  private runInTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      this.db.exec('COMMIT;');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }
  }

  private getCompletedLessonIds(userId: string): Set<string> {
    const rows = this.db
      .prepare(
        `SELECT lesson_id FROM sd_lesson_progress WHERE user_id = ? AND status = 'completed'`,
      )
      .all(userId) as Array<{ lesson_id: string }>;
    return new Set(rows.map((r) => r.lesson_id));
  }

  private getPassedChallengeIds(userId: string): Set<string> {
    const rows = this.db
      .prepare(
        `SELECT DISTINCT challenge_id FROM sd_challenge_attempts WHERE user_id = ? AND passed = 1`,
      )
      .all(userId) as Array<{ challenge_id: string }>;
    return new Set(rows.map((r) => r.challenge_id));
  }

  private getPassedReviewCount(userId: string): number {
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM sd_xp_events WHERE user_id = ? AND event_type = 'review_pass'`,
      )
      .get(userId) as { cnt: number };
    return row.cnt;
  }

  private getUnlockedAchievementIds(userId: string): Set<string> {
    const rows = this.db
      .prepare(`SELECT achievement_id FROM sd_user_achievements WHERE user_id = ?`)
      .all(userId) as Array<{ achievement_id: string }>;
    return new Set(rows.map((r) => r.achievement_id));
  }

  private grantAchievements(
    userId: string,
    nowIso: string,
  ): { unlocked: SdUnlockedAchievementBadge[]; bonusXp: number } {
    const newlyUnlocked = evaluateNewlyUnlockedAchievements({
      completedLessonIds: this.getCompletedLessonIds(userId),
      passedChallengeIds: this.getPassedChallengeIds(userId),
      passedReviewCount: this.getPassedReviewCount(userId),
      alreadyUnlockedIds: this.getUnlockedAchievementIds(userId),
    });

    let bonusXp = 0;
    for (const badge of newlyUnlocked) {
      this.db
        .prepare(
          `INSERT OR IGNORE INTO sd_user_achievements (user_id, achievement_id, unlocked_at)
           VALUES (?, ?, ?)`,
        )
        .run(userId, badge.id, nowIso);

      if (badge.xpBonus > 0) {
        const res = this.db
          .prepare(
            `INSERT OR IGNORE INTO sd_xp_events (id, user_id, event_type, source_id, xp_amount, created_at)
             VALUES (?, ?, 'achievement_bonus', ?, ?, ?)`,
          )
          .run(crypto.randomUUID(), userId, badge.id, badge.xpBonus, nowIso);
        if (Number(res.changes) > 0) {
          bonusXp += badge.xpBonus;
        }
      }
    }

    return { unlocked: newlyUnlocked, bonusXp };
  }

  private recomputeAndStoreTotalXp(userId: string, nowIso: string): number {
    const row = this.db
      .prepare(`SELECT COALESCE(SUM(xp_amount), 0) AS total FROM sd_xp_events WHERE user_id = ?`)
      .get(userId) as { total: number };
    const totalXp = Number(row.total);
    this.db
      .prepare(`UPDATE sd_user_profiles SET total_xp = ?, updated_at = ? WHERE id = ?`)
      .run(totalXp, nowIso, userId);
    return totalXp;
  }

  completeLesson(
    lesson: SdLessonDefinition,
    userId: string = DEFAULT_SD_USER_ID,
  ): LessonCompletionResult {
    this.ensureProfile(userId);
    const nowIso = new Date().toISOString();

    return this.runInTransaction(() => {
      this.db
        .prepare(
          `INSERT INTO sd_lesson_progress (
            user_id, lesson_id, world_id, status, content_version, completed_at, updated_at
          ) VALUES (?, ?, ?, 'completed', ?, ?, ?)
          ON CONFLICT(user_id, lesson_id) DO UPDATE SET
            status = 'completed',
            content_version = excluded.content_version,
            completed_at = COALESCE(sd_lesson_progress.completed_at, excluded.completed_at),
            updated_at = excluded.updated_at`,
        )
        .run(userId, lesson.id, lesson.worldId, lesson.contentVersion, nowIso, nowIso);

      const xpRes = this.db
        .prepare(
          `INSERT OR IGNORE INTO sd_xp_events (
            id, user_id, event_type, source_id, xp_amount, created_at
          ) VALUES (?, ?, 'lesson_complete', ?, ?, ?)`,
        )
        .run(crypto.randomUUID(), userId, lesson.id, lesson.xpReward, nowIso);

      const lessonXpAwarded = Number(xpRes.changes) > 0 ? lesson.xpReward : 0;

      if (lessonXpAwarded > 0) {
        const skillXp = Math.max(5, Math.round(lessonXpAwarded / lesson.skills.length));
        for (const skillId of lesson.skills) {
          this.db
            .prepare(
              `INSERT INTO sd_user_skills (
                user_id, skill_id, xp, attempts_count, passed_count, mastery_score, updated_at
              ) VALUES (?, ?, ?, 0, 0, 0, ?)
              ON CONFLICT(user_id, skill_id) DO UPDATE SET
                xp = sd_user_skills.xp + excluded.xp,
                updated_at = excluded.updated_at`,
            )
            .run(userId, skillId, skillXp, nowIso);
        }
      }

      const { unlocked } = this.grantAchievements(userId, nowIso);
      const totalXp = this.recomputeAndStoreTotalXp(userId, nowIso);

      return {
        lessonId: lesson.id,
        status: 'completed',
        xpAwarded: lessonXpAwarded,
        totalXp,
        newlyUnlockedAchievements: unlocked,
      };
    });
  }

  submitChallengeAttempt(input: {
    userId?: string;
    challenge: SdChallengeDefinition;
    submission: SdChallengeSubmission;
    evaluation: DeterministicChallengeEvaluation;
    now?: Date;
  }): SdEvaluationResult {
    const userId = input.userId ?? DEFAULT_SD_USER_ID;
    this.ensureProfile(userId);
    const now = input.now ?? new Date();
    const nowIso = now.toISOString();

    return this.runInTransaction(() => {
      const priorPass = this.db
        .prepare(
          `SELECT 1 AS found FROM sd_challenge_attempts
           WHERE user_id = ? AND challenge_id = ? AND passed = 1 LIMIT 1`,
        )
        .get(userId, input.challenge.id) as { found: number } | undefined;
      const alreadyPassedBefore = Boolean(priorPass);

      const prevReviewRow = this.db
        .prepare(`SELECT * FROM sd_review_schedule WHERE user_id = ? AND challenge_id = ?`)
        .get(userId, input.challenge.id) as ReviewScheduleRow | undefined;

      const wasDueReview = Boolean(
        prevReviewRow && Date.parse(prevReviewRow.next_review_at) <= now.getTime(),
      );

      const xpDecision = determineChallengeXp({
        challenge: input.challenge,
        passed: input.evaluation.passed,
        alreadyPassedBefore,
        wasDueReview,
      });

      const attemptId = crypto.randomUUID();
      this.db
        .prepare(
          `INSERT INTO sd_challenge_attempts (
            id, user_id, challenge_id, challenge_type, score, max_score, passed,
            xp_awarded, submission_json, evaluation_json, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          attemptId,
          userId,
          input.challenge.id,
          input.challenge.type,
          input.evaluation.score,
          input.evaluation.maxScore,
          input.evaluation.passed ? 1 : 0,
          xpDecision.xpAwarded,
          JSON.stringify(input.submission),
          JSON.stringify(input.evaluation),
          nowIso,
        );

      if (xpDecision.eventType && xpDecision.xpAwarded > 0) {
        this.db
          .prepare(
            `INSERT OR IGNORE INTO sd_xp_events (
              id, user_id, event_type, source_id, xp_amount, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(
            crypto.randomUUID(),
            userId,
            xpDecision.eventType,
            input.challenge.id,
            xpDecision.xpAwarded,
            nowIso,
          );
      }

      const nextReview = computeNextReviewSchedule({
        previous: prevReviewRow
          ? {
              repetitions: prevReviewRow.repetitions,
              intervalDays: prevReviewRow.interval_days,
              easeFactor: prevReviewRow.ease_factor,
              attemptsCount: prevReviewRow.attempts_count,
              passedCount: prevReviewRow.passed_count,
            }
          : null,
        score: input.evaluation.score,
        passed: input.evaluation.passed,
        now,
      });

      this.db
        .prepare(
          `INSERT INTO sd_review_schedule (
            user_id, challenge_id, repetitions, interval_days, ease_factor,
            attempts_count, passed_count, accuracy_rate, mastery_estimate,
            last_reviewed_at, next_review_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, challenge_id) DO UPDATE SET
            repetitions = excluded.repetitions,
            interval_days = excluded.interval_days,
            ease_factor = excluded.ease_factor,
            attempts_count = excluded.attempts_count,
            passed_count = excluded.passed_count,
            accuracy_rate = excluded.accuracy_rate,
            mastery_estimate = excluded.mastery_estimate,
            last_reviewed_at = excluded.last_reviewed_at,
            next_review_at = excluded.next_review_at`,
        )
        .run(
          userId,
          input.challenge.id,
          nextReview.repetitions,
          nextReview.intervalDays,
          nextReview.easeFactor,
          nextReview.attemptsCount,
          nextReview.passedCount,
          nextReview.accuracyRate,
          nextReview.masteryEstimate,
          nextReview.lastReviewedAt,
          nextReview.nextReviewAt,
        );

      const skillDeltas: SdSkillDelta[] = [];
      const perSkillXp =
        xpDecision.xpAwarded > 0
          ? Math.max(5, Math.round(xpDecision.xpAwarded / input.challenge.skills.length))
          : 0;

      for (const skillId of input.challenge.skills) {
        const existingSkill = this.db
          .prepare(`SELECT * FROM sd_user_skills WHERE user_id = ? AND skill_id = ?`)
          .get(userId, skillId) as UserSkillRow | undefined;

        const prevAttempts = existingSkill?.attempts_count ?? 0;
        const prevPassed = existingSkill?.passed_count ?? 0;
        const prevXp = existingSkill?.xp ?? 0;

        const nextAttempts = prevAttempts + 1;
        const nextPassed = prevPassed + (input.evaluation.passed ? 1 : 0);
        const nextXp = prevXp + perSkillXp;

        const accuracy = nextPassed / nextAttempts;
        // Require at least 3 skill attempts before mastery can reach 100%
        const confidenceFactor = Math.min(1, nextAttempts / 3);
        const newMastery = Math.min(
          100,
          Math.round(accuracy * 100 * (0.5 + 0.5 * confidenceFactor)),
        );

        this.db
          .prepare(
            `INSERT INTO sd_user_skills (
              user_id, skill_id, xp, attempts_count, passed_count, mastery_score, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, skill_id) DO UPDATE SET
              xp = excluded.xp,
              attempts_count = excluded.attempts_count,
              passed_count = excluded.passed_count,
              mastery_score = excluded.mastery_score,
              updated_at = excluded.updated_at`,
          )
          .run(userId, skillId, nextXp, nextAttempts, nextPassed, newMastery, nowIso);

        skillDeltas.push({
          skill: skillId,
          xpDelta: perSkillXp,
          newMastery,
        });
      }

      const { unlocked } = this.grantAchievements(userId, nowIso);
      this.recomputeAndStoreTotalXp(userId, nowIso);

      return {
        attemptId,
        challengeId: input.challenge.id,
        challengeType: input.challenge.type,
        passed: input.evaluation.passed,
        score: input.evaluation.score,
        maxScore: input.evaluation.maxScore,
        summaryExplanation: input.evaluation.summaryExplanation,
        itemBreakdown: input.evaluation.itemBreakdown,
        rubricMatches: input.evaluation.rubricMatches,
        xpAwarded: xpDecision.xpAwarded,
        xpReason: xpDecision.reason,
        newlyUnlockedAchievements: unlocked,
        skillDeltas,
        nextReviewAt: nextReview.nextReviewAt,
        reviewStatus: nextReview.reviewStatus,
      };
    });
  }

  getChallengeProgressMap(
    userId: string = DEFAULT_SD_USER_ID,
  ): Map<string, { attempts: number; passed: boolean; bestScore: number }> {
    this.ensureProfile(userId);
    const rows = this.db
      .prepare(
        `SELECT challenge_id, COUNT(*) AS attempts, MAX(passed) AS passed, MAX(score) AS best_score
         FROM sd_challenge_attempts
         WHERE user_id = ?
         GROUP BY challenge_id`,
      )
      .all(userId) as Array<{
      challenge_id: string;
      attempts: number;
      passed: number;
      best_score: number;
    }>;

    return new Map(
      rows.map((r) => [
        r.challenge_id,
        {
          attempts: Number(r.attempts),
          passed: Number(r.passed) === 1,
          bestScore: Number(r.best_score),
        },
      ]),
    );
  }

  getAttemptsForChallenge(
    challengeId: string,
    limit: number = 20,
    userId: string = DEFAULT_SD_USER_ID,
  ): SdAttemptRecord[] {
    this.ensureProfile(userId);
    const rows = this.db
      .prepare(
        `SELECT * FROM sd_challenge_attempts
         WHERE user_id = ? AND challenge_id = ?
         ORDER BY created_at DESC
         LIMIT ?`,
      )
      .all(userId, challengeId, limit) as unknown as AttemptRow[];

    const ch = getSdChallengeById(challengeId);
    return rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      challengeId: row.challenge_id,
      challengeTitle: ch?.title ?? row.challenge_id,
      challengeType: row.challenge_type,
      score: row.score,
      maxScore: row.max_score,
      passed: row.passed === 1,
      xpAwarded: row.xp_awarded,
      submission: JSON.parse(row.submission_json) as SdChallengeSubmission,
      createdAt: row.created_at,
    }));
  }

  getRecentAttempts(
    limit: number = 8,
    userId: string = DEFAULT_SD_USER_ID,
  ): SdAttemptRecord[] {
    this.ensureProfile(userId);
    const rows = this.db
      .prepare(
        `SELECT * FROM sd_challenge_attempts
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?`,
      )
      .all(userId, limit) as unknown as AttemptRow[];

    return rows.map((row) => {
      const ch = getSdChallengeById(row.challenge_id);
      return {
        id: row.id,
        userId: row.user_id,
        challengeId: row.challenge_id,
        challengeTitle: ch?.title ?? row.challenge_id,
        challengeType: row.challenge_type,
        score: row.score,
        maxScore: row.max_score,
        passed: row.passed === 1,
        xpAwarded: row.xp_awarded,
        submission: JSON.parse(row.submission_json) as SdChallengeSubmission,
        createdAt: row.created_at,
      };
    });
  }

  getReviews(
    userId: string = DEFAULT_SD_USER_ID,
    now: Date = new Date(),
  ): SdReviewItem[] {
    this.ensureProfile(userId);
    const rows = this.db
      .prepare(
        `SELECT * FROM sd_review_schedule
         WHERE user_id = ?
         ORDER BY next_review_at ASC`,
      )
      .all(userId) as unknown as ReviewScheduleRow[];

    const nowMs = now.getTime();
    const items: SdReviewItem[] = [];

    for (const row of rows) {
      const challenge = getSdChallengeById(row.challenge_id);
      if (!challenge) continue;
      const lesson = getSdLessonById(challenge.lessonId);
      const isDue = Date.parse(row.next_review_at) <= nowMs;
      items.push({
        challengeId: challenge.id,
        challengeTitle: challenge.title,
        challengeType: challenge.type,
        lessonId: challenge.lessonId,
        lessonTitle: lesson?.title ?? challenge.lessonId,
        worldId: challenge.worldId,
        difficulty: challenge.difficulty,
        repetitions: row.repetitions,
        intervalDays: row.interval_days,
        easeFactor: row.ease_factor,
        attemptsCount: row.attempts_count,
        accuracyRate: row.accuracy_rate,
        masteryEstimate: row.mastery_estimate,
        lastReviewedAt: row.last_reviewed_at,
        nextReviewAt: row.next_review_at,
        isDue,
      });
    }

    return items.sort((a, b) => {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      return Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt);
    });
  }

  getSkills(userId: string = DEFAULT_SD_USER_ID): SdSkillProgress[] {
    this.ensureProfile(userId);
    const rows = this.db
      .prepare(`SELECT * FROM sd_user_skills WHERE user_id = ?`)
      .all(userId) as unknown as UserSkillRow[];
    const bySkill = new Map(rows.map((r) => [r.skill_id, r]));

    return SD_SKILL_METADATA.map((meta) => {
      const row = bySkill.get(meta.id);
      return {
        skillId: meta.id,
        label: meta.label,
        description: meta.description,
        xp: row?.xp ?? 0,
        attemptsCount: row?.attempts_count ?? 0,
        passedCount: row?.passed_count ?? 0,
        masteryScore: row?.mastery_score ?? 0,
        updatedAt: row?.updated_at ?? null,
      };
    });
  }

  getAchievements(userId: string = DEFAULT_SD_USER_ID): SdUserAchievement[] {
    this.ensureProfile(userId);
    const rows = this.db
      .prepare(`SELECT achievement_id, unlocked_at FROM sd_user_achievements WHERE user_id = ?`)
      .all(userId) as Array<{ achievement_id: string; unlocked_at: string }>;
    const unlockedMap = new Map(rows.map((r) => [r.achievement_id, r.unlocked_at]));

    return SD_ACHIEVEMENTS.map((ach) => {
      const unlockedAt = unlockedMap.get(ach.id) ?? null;
      return {
        ...ach,
        unlocked: unlockedAt !== null,
        unlockedAt,
      };
    });
  }

  getDashboard(
    userId: string = DEFAULT_SD_USER_ID,
    now: Date = new Date(),
  ): SdDashboardResponse {
    const profile = this.getProfile(userId);
    const rank = computeRankForXp(profile.totalXp);
    const lessonProgress = this.getLessonProgressMap(userId);
    const challengeProgress = this.getChallengeProgressMap(userId);
    const reviews = this.getReviews(userId, now);
    const dueReviews = reviews.filter((r) => r.isDue);
    const skills = this.getSkills(userId);
    const achievements = this.getAchievements(userId);
    const recentAttempts = this.getRecentAttempts(8, userId);

    const lessonsCompleted = Array.from(lessonProgress.values()).filter(
      (p) => p.status === 'completed',
    ).length;
    const challengesPassed = Array.from(challengeProgress.values()).filter(
      (p) => p.passed,
    ).length;
    const achievementsUnlocked = achievements.filter((a) => a.unlocked).length;

    let recommendedNext: SdDashboardResponse['recommendedNext'];
    const firstDue = dueReviews[0];
    if (firstDue) {
      recommendedNext = {
        kind: 'review',
        title: `Review: ${firstDue.challengeTitle}`,
        subtitle: `Due for spaced repetition (${firstDue.accuracyRate}% accuracy so far)`,
        href: `/sd/review?challengeId=${encodeURIComponent(firstDue.challengeId)}`,
      };
    } else {
      const world1Lessons = getSdLessonsForWorld('world-1-foundations');
      const nextLesson = world1Lessons.find(
        (l) => lessonProgress.get(l.id)?.status !== 'completed',
      );
      if (nextLesson) {
        recommendedNext = {
          kind: 'lesson',
          title: `Lesson ${nextLesson.order}: ${nextLesson.title}`,
          subtitle: nextLesson.summary,
          href: `/sd/lessons/${encodeURIComponent(nextLesson.id)}`,
        };
      } else {
        const nextChallenge = SD_CHALLENGES.find(
          (c) => !challengeProgress.get(c.id)?.passed,
        );
        if (nextChallenge) {
          recommendedNext = {
            kind: 'challenge',
            title: nextChallenge.title,
            subtitle: `Complete remaining World 1 challenge (+${nextChallenge.xpReward} XP)`,
            href: `/sd/lessons/${encodeURIComponent(nextChallenge.lessonId)}`,
          };
        } else {
          recommendedNext = {
            kind: 'complete',
            title: 'World 1 Mastery Achieved',
            subtitle:
              'You completed all World 1 lessons and challenges. Revisit spaced repetition or inspect your skill tree.',
            href: '/sd/skills',
          };
        }
      }
    }

    return {
      profile,
      rank,
      rankDisclaimer:
        'Engineering ranks and mastery scores measure in-platform educational progression, not formal industry certifications or guaranteed interview outcomes.',
      curriculumStats: {
        lessonsCompleted,
        lessonsTotal: SD_LESSONS.length,
        challengesPassed,
        challengesTotal: SD_CHALLENGES.length,
        dueReviewsCount: dueReviews.length,
        achievementsUnlocked,
        achievementsTotal: SD_ACHIEVEMENTS.length,
      },
      skills,
      dueReviews,
      recentAttempts,
      recommendedNext,
    };
  }
}
