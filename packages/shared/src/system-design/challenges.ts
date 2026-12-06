import { z } from 'zod';
import { SdDifficultySchema, SdSkillDomainSchema } from './curriculum.js';

const SdChallengeBaseSchema = z.object({
  id: z.string().min(1),
  worldId: z.string().min(1),
  lessonId: z.string().min(1),
  title: z.string().min(1),
  difficulty: SdDifficultySchema,
  skills: z.array(SdSkillDomainSchema).min(1),
  learningObjectives: z.array(z.string().min(1)).min(1),
  instructions: z.string().min(1),
  hints: z.array(z.string().min(1)),
  xpReward: z.number().int().positive(),
  passingScore: z.number().min(1).max(100),
  isBoss: z.boolean().default(false),
  contentVersion: z.number().int().positive().default(1),
});

export const SdChoiceOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  explanation: z.string().min(1),
});
export type SdChoiceOption = z.infer<typeof SdChoiceOptionSchema>;

export const SdKnowledgeChallengeSchema = SdChallengeBaseSchema.extend({
  type: z.literal('knowledge'),
  multiSelect: z.boolean(),
  options: z.array(SdChoiceOptionSchema).min(2),
  correctOptionIds: z.array(z.string().min(1)).min(1),
  summaryExplanation: z.string().min(1),
});

export const SdScenarioChallengeSchema = SdChallengeBaseSchema.extend({
  type: z.literal('scenario'),
  scenarioContext: z.string().min(1),
  constraints: z.array(z.string().min(1)).min(1),
  options: z.array(SdChoiceOptionSchema).min(2),
  correctOptionIds: z.array(z.string().min(1)).min(1),
  reasoningPrompt: z.string().min(1),
  rubricKeywords: z.array(z.string().min(1)).min(1),
  summaryExplanation: z.string().min(1),
});

export const SdEstimationQuestionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  unit: z.string().min(1),
  expectedValue: z.number(),
  tolerancePercent: z.number().min(0).max(100),
  hint: z.string().min(1),
  formulaExplanation: z.string().min(1),
});
export type SdEstimationQuestion = z.infer<typeof SdEstimationQuestionSchema>;

export const SdCapacityEstimationChallengeSchema = SdChallengeBaseSchema.extend({
  type: z.literal('capacity-estimation'),
  scenarioContext: z.string().min(1),
  assumptions: z.array(z.string().min(1)).min(1),
  questions: z.array(SdEstimationQuestionSchema).min(1),
  summaryExplanation: z.string().min(1),
});

export const SdTelemetryMetricSchema = z.object({
  metric: z.string().min(1),
  value: z.string().min(1),
  status: z.enum(['normal', 'warning', 'critical']),
});
export type SdTelemetryMetric = z.infer<typeof SdTelemetryMetricSchema>;

export const SdFailureInvestigationChallengeSchema = SdChallengeBaseSchema.extend({
  type: z.literal('failure-investigation'),
  incidentSummary: z.string().min(1),
  telemetry: z.array(SdTelemetryMetricSchema).min(1),
  symptoms: z.array(z.string().min(1)).min(1),
  rootCauseOptions: z.array(SdChoiceOptionSchema).min(2),
  correctRootCauseId: z.string().min(1),
  mitigationOptions: z.array(SdChoiceOptionSchema).min(2),
  correctMitigationId: z.string().min(1),
  summaryExplanation: z.string().min(1),
});

export const SdTradeoffApproachSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  summary: z.string().min(1),
  pros: z.array(z.string().min(1)).min(1),
  cons: z.array(z.string().min(1)).min(1),
});
export type SdTradeoffApproach = z.infer<typeof SdTradeoffApproachSchema>;

export const SdRubricCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  keywords: z.array(z.string().min(1)).min(1),
  explanation: z.string().min(1),
});
export type SdRubricCriterion = z.infer<typeof SdRubricCriterionSchema>;

export const SdTradeoffChallengeSchema = SdChallengeBaseSchema.extend({
  type: z.literal('tradeoff'),
  scenarioContext: z.string().min(1),
  approaches: z.array(SdTradeoffApproachSchema).min(2),
  recommendedApproachIds: z.array(z.string().min(1)).min(1),
  reasoningPrompt: z.string().min(1),
  rubricCriteria: z.array(SdRubricCriterionSchema).min(1),
  summaryExplanation: z.string().min(1),
});

export const SdArchitectureChallengeSchema = SdChallengeBaseSchema.extend({
  type: z.literal('architecture'),
  scenarioContext: z.string().min(1),
  requiredNodeKinds: z.array(z.string().min(1)).min(1),
  constraints: z.array(z.string().min(1)).min(1),
  summaryExplanation: z.string().min(1),
});

export const SdChallengeDefinitionSchema = z.discriminatedUnion('type', [
  SdKnowledgeChallengeSchema,
  SdScenarioChallengeSchema,
  SdCapacityEstimationChallengeSchema,
  SdFailureInvestigationChallengeSchema,
  SdTradeoffChallengeSchema,
  SdArchitectureChallengeSchema,
]);
export type SdChallengeDefinition = z.infer<typeof SdChallengeDefinitionSchema>;

export type SdChallengeType = SdChallengeDefinition['type'];

export interface SdPublicOption {
  id: string;
  label: string;
}

export interface SdPublicEstimationQuestion {
  id: string;
  label: string;
  unit: string;
  hint: string;
}

export interface SdPublicRubricCriterion {
  id: string;
  label: string;
}

type SdPublicBase = Omit<
  z.infer<typeof SdChallengeBaseSchema>,
  never
>;

export type SdPublicChallenge =
  | (SdPublicBase & {
      type: 'knowledge';
      multiSelect: boolean;
      options: SdPublicOption[];
    })
  | (SdPublicBase & {
      type: 'scenario';
      scenarioContext: string;
      constraints: string[];
      options: SdPublicOption[];
      reasoningPrompt: string;
    })
  | (SdPublicBase & {
      type: 'capacity-estimation';
      scenarioContext: string;
      assumptions: string[];
      questions: SdPublicEstimationQuestion[];
    })
  | (SdPublicBase & {
      type: 'failure-investigation';
      incidentSummary: string;
      telemetry: SdTelemetryMetric[];
      symptoms: string[];
      rootCauseOptions: SdPublicOption[];
      mitigationOptions: SdPublicOption[];
    })
  | (SdPublicBase & {
      type: 'tradeoff';
      scenarioContext: string;
      approaches: SdTradeoffApproach[];
      reasoningPrompt: string;
      rubricCriteria: SdPublicRubricCriterion[];
    })
  | (SdPublicBase & {
      type: 'architecture';
      scenarioContext: string;
      requiredNodeKinds: string[];
      constraints: string[];
    });

export function toPublicSdChallenge(challenge: SdChallengeDefinition): SdPublicChallenge {
  const base: SdPublicBase = {
    id: challenge.id,
    worldId: challenge.worldId,
    lessonId: challenge.lessonId,
    title: challenge.title,
    difficulty: challenge.difficulty,
    skills: challenge.skills,
    learningObjectives: challenge.learningObjectives,
    instructions: challenge.instructions,
    hints: challenge.hints,
    xpReward: challenge.xpReward,
    passingScore: challenge.passingScore,
    isBoss: challenge.isBoss,
    contentVersion: challenge.contentVersion,
  };

  switch (challenge.type) {
    case 'knowledge':
      return {
        ...base,
        type: 'knowledge',
        multiSelect: challenge.multiSelect,
        options: challenge.options.map((o) => ({ id: o.id, label: o.label })),
      };
    case 'scenario':
      return {
        ...base,
        type: 'scenario',
        scenarioContext: challenge.scenarioContext,
        constraints: challenge.constraints,
        options: challenge.options.map((o) => ({ id: o.id, label: o.label })),
        reasoningPrompt: challenge.reasoningPrompt,
      };
    case 'capacity-estimation':
      return {
        ...base,
        type: 'capacity-estimation',
        scenarioContext: challenge.scenarioContext,
        assumptions: challenge.assumptions,
        questions: challenge.questions.map((q) => ({
          id: q.id,
          label: q.label,
          unit: q.unit,
          hint: q.hint,
        })),
      };
    case 'failure-investigation':
      return {
        ...base,
        type: 'failure-investigation',
        incidentSummary: challenge.incidentSummary,
        telemetry: challenge.telemetry,
        symptoms: challenge.symptoms,
        rootCauseOptions: challenge.rootCauseOptions.map((o) => ({ id: o.id, label: o.label })),
        mitigationOptions: challenge.mitigationOptions.map((o) => ({ id: o.id, label: o.label })),
      };
    case 'tradeoff':
      return {
        ...base,
        type: 'tradeoff',
        scenarioContext: challenge.scenarioContext,
        approaches: challenge.approaches,
        reasoningPrompt: challenge.reasoningPrompt,
        rubricCriteria: challenge.rubricCriteria.map((c) => ({ id: c.id, label: c.label })),
      };
    case 'architecture':
      return {
        ...base,
        type: 'architecture',
        scenarioContext: challenge.scenarioContext,
        requiredNodeKinds: challenge.requiredNodeKinds,
        constraints: challenge.constraints,
      };
  }
}

export const SdChallengeSubmissionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('knowledge'),
    selectedOptionIds: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    type: z.literal('scenario'),
    selectedOptionIds: z.array(z.string().min(1)).min(1),
    reasoning: z.string().max(4000).optional().default(''),
  }),
  z.object({
    type: z.literal('capacity-estimation'),
    answers: z.array(
      z.object({
        questionId: z.string().min(1),
        value: z.number().finite(),
        unit: z.string().min(1),
      }),
    ).min(1),
  }),
  z.object({
    type: z.literal('failure-investigation'),
    rootCauseId: z.string().min(1),
    mitigationId: z.string().min(1),
  }),
  z.object({
    type: z.literal('tradeoff'),
    selectedApproachId: z.string().min(1),
    justification: z.string().min(1).max(6000),
  }),
]);
export type SdChallengeSubmission = z.infer<typeof SdChallengeSubmissionSchema>;

export const SdItemBreakdownSchema = z.object({
  id: z.string(),
  label: z.string(),
  correct: z.boolean(),
  userAnswer: z.string(),
  expectedSummary: z.string(),
  explanation: z.string(),
});
export type SdItemBreakdown = z.infer<typeof SdItemBreakdownSchema>;

export const SdRubricMatchSchema = z.object({
  id: z.string(),
  label: z.string(),
  matched: z.boolean(),
  explanation: z.string(),
});
export type SdRubricMatch = z.infer<typeof SdRubricMatchSchema>;

export const SdSkillDeltaSchema = z.object({
  skill: SdSkillDomainSchema,
  xpDelta: z.number().int(),
  newMastery: z.number().min(0).max(100),
});
export type SdSkillDelta = z.infer<typeof SdSkillDeltaSchema>;

export const SdUnlockedAchievementBadgeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  xpBonus: z.number().int().nonnegative(),
});
export type SdUnlockedAchievementBadge = z.infer<typeof SdUnlockedAchievementBadgeSchema>;

export const SdEvaluationResultSchema = z.object({
  attemptId: z.string(),
  challengeId: z.string(),
  challengeType: z.enum([
    'knowledge',
    'scenario',
    'capacity-estimation',
    'failure-investigation',
    'tradeoff',
    'architecture',
  ]),
  passed: z.boolean(),
  score: z.number().min(0).max(100),
  maxScore: z.number().positive(),
  summaryExplanation: z.string(),
  itemBreakdown: z.array(SdItemBreakdownSchema),
  rubricMatches: z.array(SdRubricMatchSchema).optional(),
  xpAwarded: z.number().int().nonnegative(),
  xpReason: z.string(),
  newlyUnlockedAchievements: z.array(SdUnlockedAchievementBadgeSchema),
  skillDeltas: z.array(SdSkillDeltaSchema),
  nextReviewAt: z.string(),
  reviewStatus: z.enum(['due-immediately', 'scheduled', 'mastered']),
});
export type SdEvaluationResult = z.infer<typeof SdEvaluationResultSchema>;
