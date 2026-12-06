import type { SdLessonDefinition } from '@dp/shared';
import { WORLD1_LESSONS_PART1 } from './world1-lessons-part1.js';
import { WORLD1_LESSONS_PART2 } from './world1-lessons-part2.js';

export const WORLD1_LESSONS: readonly SdLessonDefinition[] = [
  ...WORLD1_LESSONS_PART1,
  ...WORLD1_LESSONS_PART2,
];
