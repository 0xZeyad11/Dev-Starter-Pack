import { z } from 'zod';
import { PatternCategorySchema } from './pattern.js';

export const SupportedLanguageSchema = z.enum(['typescript', 'cpp']);
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export const ChallengeDifficultySchema = z.enum([
  'beginner',
  'intermediate',
  'advanced',
  'expert',
]);
export type ChallengeDifficulty = z.infer<typeof ChallengeDifficultySchema>;

export const ChallengeModeSchema = z.enum(['implement', 'refactor', 'multi-pattern']);
export type ChallengeMode = z.infer<typeof ChallengeModeSchema>;

export const ChallengeFileSchema = z.object({
  path: z.string().min(1),
  content: z.string(),
  readOnly: z.boolean().optional(),
});
export type ChallengeFile = z.infer<typeof ChallengeFileSchema>;

export const ProgressiveHintSchema = z.object({
  level: z.number().int().min(1).max(5),
  title: z.string().min(1),
  content: z.string().min(10),
});
export type ProgressiveHint = z.infer<typeof ProgressiveHintSchema>;

export const RubricCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(5),
  weight: z.number().min(1).max(100),
});
export type RubricCriterion = z.infer<typeof RubricCriterionSchema>;

export const PatternComparisonPromptSchema = z.object({
  title: z.string().min(1),
  prompt: z.string().min(20),
  takeaway: z.string().min(20),
});
export type PatternComparisonPrompt = z.infer<typeof PatternComparisonPromptSchema>;

export const StructuralRuleSpecSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('abstraction-exists'),
    id: z.string().min(1),
    label: z.string().min(1),
    fileHint: z.string().optional(),
    requiredMethods: z.array(z.string()).default([]),
    minImplementors: z.number().int().min(0).default(1),
    description: z.string().min(5),
  }),
  z.object({
    kind: z.literal('no-concrete-coupling'),
    id: z.string().min(1),
    label: z.string().min(1),
    sourceFile: z.string().min(1),
    forbiddenConcreteIdentifiers: z.array(z.string().min(1)).min(1),
    description: z.string().min(5),
  }),
  z.object({
    kind: z.literal('no-type-switching'),
    id: z.string().min(1),
    label: z.string().min(1),
    sourceFile: z.string().min(1),
    maxSwitchOrStringBranching: z.number().int().min(0).default(0),
    description: z.string().min(5),
  }),
  z.object({
    kind: z.literal('runtime-setter-or-collection'),
    id: z.string().min(1),
    label: z.string().min(1),
    targetFile: z.string().min(1),
    targetClassName: z.string().min(1),
    methodNames: z.array(z.string().min(1)).min(1),
    description: z.string().min(5),
  }),
  z.object({
    kind: z.literal('abstract-creator-factory-method'),
    id: z.string().min(1),
    label: z.string().min(1),
    creatorFile: z.string().min(1),
    creatorClassName: z.string().min(1),
    factoryMethodName: z.string().min(1),
    minConcreteCreators: z.number().int().min(1).default(2),
    description: z.string().min(5),
  }),
]);
export type StructuralRuleSpec = z.infer<typeof StructuralRuleSpecSchema>;

export const CppChallengeVariantSchema = z.object({
  starterFiles: z.array(ChallengeFileSchema).min(1),
  expectedStructure: z.array(z.string().min(1)).min(1),
  visibleTests: z.string().min(20),
  hiddenTests: z.string().min(20),
  structuralRules: z.array(StructuralRuleSpecSchema).min(1),
});
export type CppChallengeVariant = z.infer<typeof CppChallengeVariantSchema>;

export const PublicCppChallengeVariantSchema = CppChallengeVariantSchema.omit({
  hiddenTests: true,
});
export type PublicCppChallengeVariant = z.infer<typeof PublicCppChallengeVariantSchema>;

export const ChallengeDefinitionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  patternId: z.string().min(1),
  category: PatternCategorySchema,
  difficulty: ChallengeDifficultySchema,
  mode: ChallengeModeSchema,
  summary: z.string().min(10),
  description: z.string().min(30),
  learningObjectives: z.array(z.string().min(5)).min(2),
  requirements: z.array(z.string().min(5)).min(3),
  constraints: z.array(z.string().min(5)).min(1),
  expectedStructure: z.array(z.string().min(1)).min(1),
  starterFiles: z.array(ChallengeFileSchema).min(1),
  visibleTests: z.string().min(20),
  hiddenTests: z.string().min(20),
  structuralRules: z.array(StructuralRuleSpecSchema).min(1),
  cpp: CppChallengeVariantSchema.optional(),
  rubric: z.array(RubricCriterionSchema).min(2),
  hints: z.array(ProgressiveHintSchema).min(2),
  completionCriteria: z.array(z.string().min(5)).min(2),
  aiFocusAreas: z.array(z.string().min(5)).min(2),
  patternComparison: PatternComparisonPromptSchema,
});
export type ChallengeDefinition = z.infer<typeof ChallengeDefinitionSchema>;

export const PublicChallengeSchema = ChallengeDefinitionSchema.omit({
  hiddenTests: true,
}).extend({
  cpp: PublicCppChallengeVariantSchema.optional(),
});
export type PublicChallenge = z.infer<typeof PublicChallengeSchema>;

export const ChallengeSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  patternId: z.string(),
  category: PatternCategorySchema,
  difficulty: ChallengeDifficultySchema,
  mode: ChallengeModeSchema,
  summary: z.string(),
  supportedLanguages: z.array(SupportedLanguageSchema).optional(),
});
export type ChallengeSummary = z.infer<typeof ChallengeSummarySchema>;
