import {
  toPublicSdChallenge,
  type SdAchievementDefinition,
  type SdChallengeDefinition,
  type SdLessonDefinition,
  type SdPublicChallenge,
  type SdWorldDefinition,
} from '@dp/shared';
import { SD_ACHIEVEMENTS } from './achievements.js';
import { WORLD1_CHALLENGES } from './world1-challenges.js';
import { WORLD1_LESSONS } from './world1-lessons.js';
import { WORLD2_7_CHALLENGES, WORLD2_7_LESSONS } from './world2-7-curriculum.js';
import { SD_WORLDS } from './worlds.js';

export { SD_WORLDS, WORLD1_LESSONS, WORLD1_CHALLENGES, SD_ACHIEVEMENTS };

export const SD_LESSONS: readonly SdLessonDefinition[] = [...WORLD1_LESSONS, ...WORLD2_7_LESSONS];
export const SD_CHALLENGES: readonly SdChallengeDefinition[] = [
  ...WORLD1_CHALLENGES,
  ...WORLD2_7_CHALLENGES,
];

export function getSdWorldById(id: string): SdWorldDefinition | undefined {
  return SD_WORLDS.find((w) => w.id === id);
}

export function getSdLessonById(id: string): SdLessonDefinition | undefined {
  return SD_LESSONS.find((l) => l.id === id);
}

export function getSdLessonsForWorld(worldId: string): SdLessonDefinition[] {
  return SD_LESSONS.filter((l) => l.worldId === worldId).sort((a, b) => a.order - b.order);
}

export function getSdChallengeById(id: string): SdChallengeDefinition | undefined {
  return SD_CHALLENGES.find((c) => c.id === id);
}

export function getSdChallengesForLesson(lessonId: string): SdChallengeDefinition[] {
  return SD_CHALLENGES.filter((c) => c.lessonId === lessonId);
}

export function getSdChallengesForWorld(worldId: string): SdChallengeDefinition[] {
  return SD_CHALLENGES.filter((c) => c.worldId === worldId);
}

export function getSdPublicChallengeById(id: string): SdPublicChallenge | undefined {
  const found = getSdChallengeById(id);
  return found ? toPublicSdChallenge(found) : undefined;
}

export function getSdAchievementById(id: string): SdAchievementDefinition | undefined {
  return SD_ACHIEVEMENTS.find((a) => a.id === id);
}
