import {
  PublicChallengeSchema,
  type ChallengeDefinition,
  type ChallengeSummary,
  type PublicChallenge,
  type SupportedLanguage,
} from '@dp/shared';
import { STRATEGY_PAYMENT_CHALLENGE } from './strategy-payment.js';
import { OBSERVER_MARKET_FEED_CHALLENGE } from './observer-market-feed.js';
import { FACTORY_METHOD_EXPORTER_CHALLENGE } from './factory-method-exporter.js';
import { STRATEGY_SHIPPING_REFACTOR_CHALLENGE } from './strategy-shipping-refactor.js';
import { CREATIONAL_CHALLENGES } from './creational-challenges.js';
import { STRUCTURAL_CHALLENGES } from './structural-challenges.js';
import { BEHAVIORAL_CHALLENGES } from './behavioral-challenges.js';
import { CPP_CHALLENGE_VARIANTS } from './cpp/index.js';

const BASE_CHALLENGES: ChallengeDefinition[] = [
  STRATEGY_PAYMENT_CHALLENGE,
  OBSERVER_MARKET_FEED_CHALLENGE,
  FACTORY_METHOD_EXPORTER_CHALLENGE,
  STRATEGY_SHIPPING_REFACTOR_CHALLENGE,
  ...CREATIONAL_CHALLENGES,
  ...STRUCTURAL_CHALLENGES,
  ...BEHAVIORAL_CHALLENGES,
];

export const ALL_CHALLENGES: ChallengeDefinition[] = BASE_CHALLENGES.map((challenge) => ({
  ...challenge,
  cpp: challenge.cpp ?? CPP_CHALLENGE_VARIANTS[challenge.id],
}));

export const CHALLENGE_MAP: ReadonlyMap<string, ChallengeDefinition> = new Map(
  ALL_CHALLENGES.map((c) => [c.id, c]),
);

export function getChallengeById(id: string): ChallengeDefinition | undefined {
  return CHALLENGE_MAP.get(id);
}

/**
 * Strips hidden tests (both TypeScript and C++) and any private grading artifacts
 * before sending challenge data to the frontend or AI prompts.
 */
export function toPublicChallenge(challenge: ChallengeDefinition): PublicChallenge {
  const { hiddenTests: _hidden, cpp, ...publicPart } = challenge;
  const publicCpp = cpp
    ? (() => {
        const { hiddenTests: _cppHidden, ...cppPublic } = cpp;
        return cppPublic;
      })()
    : undefined;

  return PublicChallengeSchema.parse({
    ...publicPart,
    cpp: publicCpp,
  });
}

export function toChallengeSummary(challenge: ChallengeDefinition): ChallengeSummary {
  const supportedLanguages: SupportedLanguage[] = challenge.cpp
    ? ['typescript', 'cpp']
    : ['typescript'];

  return {
    id: challenge.id,
    title: challenge.title,
    patternId: challenge.patternId,
    category: challenge.category,
    difficulty: challenge.difficulty,
    mode: challenge.mode,
    summary: challenge.summary,
    supportedLanguages,
  };
}
