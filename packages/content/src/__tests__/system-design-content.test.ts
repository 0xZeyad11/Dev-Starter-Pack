import { describe, expect, it } from 'vitest';
import {
  SdAchievementDefinitionSchema,
  SdChallengeDefinitionSchema,
  SdLessonDefinitionSchema,
  SdWorldDefinitionSchema,
  toPublicSdChallenge,
} from '@dp/shared';
import {
  getSdChallengesForLesson,
  getSdLessonsForWorld,
  SD_ACHIEVEMENTS,
  SD_CHALLENGES,
  SD_LESSONS,
  SD_WORLDS,
} from '../system-design/index.js';

describe('System Design curriculum integrity', () => {
  it('defines all 7 progressive worlds with World 1 as the foundation (8 tutorials)', () => {
    expect(SD_WORLDS).toHaveLength(7);
    for (const world of SD_WORLDS) {
      SdWorldDefinitionSchema.parse(world);
    }
    const world1 = SD_WORLDS[0];
    expect(world1?.id).toBe('world-1-foundations');
    expect(world1?.status).toBe('available');
    expect(world1?.lessonIds.length).toBe(8);
  });

  it('validates the World 1 foundation and every lesson across the 7-world course', () => {
    const world1Lessons = getSdLessonsForWorld('world-1-foundations');
    expect(world1Lessons).toHaveLength(8);

    const lessonIds = new Set(SD_LESSONS.map((l) => l.id));
    const challengeIds = new Set(SD_CHALLENGES.map((c) => c.id));

    for (const lesson of SD_LESSONS) {
      SdLessonDefinitionSchema.parse(lesson);
      expect(lesson.sections.length).toBeGreaterThanOrEqual(10);
      expect(lesson.diagrams.length).toBeGreaterThanOrEqual(1);
      expect(lesson.glossary.length).toBeGreaterThanOrEqual(4);
      expect(lesson.analogy.mapping.length).toBeGreaterThanOrEqual(2);
      expect(lesson.assumptionsNote.length).toBeGreaterThan(20);

      const quickChecks = lesson.sections.filter((s) => Boolean(s.quickCheck));
      expect(quickChecks.length).toBeGreaterThanOrEqual(2);
      for (const sec of quickChecks) {
        expect(sec.quickCheck!.answerIndex).toBeLessThan(sec.quickCheck!.options.length);
      }

      expect(lesson.sections.some((s) => Boolean(s.comparisonTable))).toBe(true);
      expect(lesson.sections.some((s) => Boolean(s.stepByStep?.length))).toBe(true);

      for (const prereq of lesson.prerequisites) {
        expect(lessonIds.has(prereq)).toBe(true);
      }
      for (const cid of lesson.challengeIds) {
        expect(challengeIds.has(cid)).toBe(true);
      }
    }
  });

  it('validates all 36 System Design challenges, world boss challenges, and answer-key stripping', () => {
    expect(SD_CHALLENGES).toHaveLength(36);
    const types = new Set(SD_CHALLENGES.map((c) => c.type));
    expect(types.has('knowledge')).toBe(true);
    expect(types.has('scenario')).toBe(true);
    expect(types.has('capacity-estimation')).toBe(true);
    expect(types.has('failure-investigation')).toBe(true);
    expect(types.has('tradeoff')).toBe(true);

    const boss = SD_CHALLENGES.find((c) => c.isBoss);
    expect(boss?.id).toBe('w1-boss-10k-api');

    for (const challenge of SD_CHALLENGES) {
      SdChallengeDefinitionSchema.parse(challenge);
      const lessonChallenges = getSdChallengesForLesson(challenge.lessonId);
      expect(lessonChallenges.some((c) => c.id === challenge.id)).toBe(true);

      const pub = toPublicSdChallenge(challenge);
      const serialized = JSON.stringify(pub);
      expect(serialized).not.toContain('correctOptionIds');
      expect(serialized).not.toContain('expectedValue');
      expect(serialized).not.toContain('correctRootCauseId');
      expect(serialized).not.toContain('recommendedApproachIds');
    }
  });

  it('validates all achievement definitions', () => {
    expect(SD_ACHIEVEMENTS.length).toBe(8);
    for (const ach of SD_ACHIEVEMENTS) {
      SdAchievementDefinitionSchema.parse(ach);
    }
  });
});
