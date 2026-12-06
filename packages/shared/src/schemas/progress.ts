import { z } from 'zod';
import { PatternCategorySchema } from './pattern.js';
import {
  ChallengeDifficultySchema,
  ChallengeFileSchema,
  SupportedLanguageSchema,
} from './challenge.js';
import { ExecutionResultSchema } from './execution.js';
import { ArchitecturalValidationResultSchema } from './validation.js';

export const AttemptRecordSchema = z.object({
  id: z.string(),
  challengeId: z.string(),
  language: SupportedLanguageSchema.optional(),
  mode: z.enum(['run', 'submit']),
  files: z.array(ChallengeFileSchema),
  compilationSuccess: z.boolean(),
  visiblePassed: z.number().int(),
  visibleTotal: z.number().int(),
  hiddenPassed: z.number().int(),
  hiddenTotal: z.number().int(),
  structuralScore: z.number(),
  overallScore: z.number(),
  passedAll: z.boolean(),
  executionResult: ExecutionResultSchema,
  validationResult: ArchitecturalValidationResultSchema,
  createdAt: z.string(),
});
export type AttemptRecord = z.infer<typeof AttemptRecordSchema>;

export const ChallengeProgressSchema = z.object({
  challengeId: z.string(),
  status: z.enum(['not_started', 'in_progress', 'completed']),
  bestScore: z.number(),
  attemptCount: z.number().int(),
  lastAttemptAt: z.string().nullable(),
});
export type ChallengeProgress = z.infer<typeof ChallengeProgressSchema>;

export const CategoryProgressSchema = z.object({
  category: PatternCategorySchema,
  completedChallenges: z.number().int(),
  totalChallenges: z.number().int(),
  totalPatterns: z.number().int(),
  percentage: z.number(),
});
export type CategoryProgress = z.infer<typeof CategoryProgressSchema>;

export const RecentAttemptSummarySchema = z.object({
  attemptId: z.string(),
  challengeId: z.string(),
  challengeTitle: z.string(),
  patternId: z.string(),
  difficulty: ChallengeDifficultySchema,
  language: SupportedLanguageSchema.optional(),
  mode: z.enum(['run', 'submit']),
  overallScore: z.number(),
  passedAll: z.boolean(),
  createdAt: z.string(),
});
export type RecentAttemptSummary = z.infer<typeof RecentAttemptSummarySchema>;

export const ActivityDaySchema = z.object({
  date: z.string(),
  attempts: z.number().int(),
  completions: z.number().int(),
});
export type ActivityDay = z.infer<typeof ActivityDaySchema>;

export const DashboardStatsSchema = z.object({
  completedChallenges: z.number().int(),
  totalChallenges: z.number().int(),
  totalAttempts: z.number().int(),
  overallProgressPercent: z.number(),
  streakDays: z.number().int(),
  categoryProgress: z.array(CategoryProgressSchema),
  recentlyAttempted: z.array(RecentAttemptSummarySchema),
  awaitingImprovement: z.array(
    z.object({
      challengeId: z.string(),
      title: z.string(),
      patternId: z.string(),
      difficulty: ChallengeDifficultySchema,
      bestScore: z.number(),
      lastAttemptAt: z.string(),
    }),
  ),
  activityHistory: z.array(ActivityDaySchema),
});
export type DashboardStats = z.infer<typeof DashboardStatsSchema>;

export const LearnerNoteSchema = z.object({
  targetType: z.enum(['pattern', 'challenge']),
  targetId: z.string(),
  content: z.string(),
  updatedAt: z.string().nullable(),
});
export type LearnerNote = z.infer<typeof LearnerNoteSchema>;

export const EditorDraftSchema = z.object({
  challengeId: z.string(),
  language: SupportedLanguageSchema.optional(),
  files: z.array(ChallengeFileSchema),
  updatedAt: z.string().nullable(),
});
export type EditorDraft = z.infer<typeof EditorDraftSchema>;
