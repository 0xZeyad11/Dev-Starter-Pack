import type { CppChallengeVariant } from '@dp/shared';
import { BEHAVIORAL_CPP_VARIANTS } from './behavioral-cpp.js';
import { CREATIONAL_CPP_VARIANTS } from './creational-cpp.js';
import { STRUCTURAL_CPP_VARIANTS } from './structural-cpp.js';

export const CPP_CHALLENGE_VARIANTS: Record<string, CppChallengeVariant> = {
  ...CREATIONAL_CPP_VARIANTS,
  ...STRUCTURAL_CPP_VARIANTS,
  ...BEHAVIORAL_CPP_VARIANTS,
};
