import type { PatternDocumentation } from '@dp/shared';
import { CREATIONAL_PATTERNS } from './creational.js';
import { STRUCTURAL_PATTERNS } from './structural.js';
import { BEHAVIORAL_PATTERNS } from './behavioral.js';
import { createPatternTutorial } from './tutorial.js';

export const ALL_PATTERNS: PatternDocumentation[] = [
  ...CREATIONAL_PATTERNS,
  ...STRUCTURAL_PATTERNS,
  ...BEHAVIORAL_PATTERNS,
].map((pattern) => ({ ...pattern, tutorial: createPatternTutorial(pattern) }));

export const PATTERN_MAP: ReadonlyMap<string, PatternDocumentation> = new Map(
  ALL_PATTERNS.map((pattern) => [pattern.id, pattern]),
);

export function getPatternById(id: string): PatternDocumentation | undefined {
  return PATTERN_MAP.get(id);
}
