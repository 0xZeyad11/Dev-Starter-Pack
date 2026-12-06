import { z } from 'zod';

export const AiIssueClassificationSchema = z.enum(['definite_problem', 'recommendation']);
export type AiIssueClassification = z.infer<typeof AiIssueClassificationSchema>;

export const AiReviewIssueSchema = z.object({
  title: z.string().min(1),
  severity: z.enum(['high', 'medium', 'low']),
  classification: AiIssueClassificationSchema,
  explanation: z.string().min(10),
  whyItMatters: z.string().min(10),
  file: z.string().optional(),
});
export type AiReviewIssue = z.infer<typeof AiReviewIssueSchema>;

export const AiReviewResponseSchema = z.object({
  summary: z.string().min(10),
  architectureScore: z.number().min(0).max(100),
  strengths: z.array(z.string().min(1)),
  issues: z.array(z.union([AiReviewIssueSchema, z.string()])),
  improvements: z.array(z.string().min(1)),
  conceptualMistakes: z.array(z.string().min(1)),
  suggestedRefactoring: z.array(z.string().min(1)),
  learningRecommendations: z.array(z.string().min(1)),
});
export type AiReviewResponse = z.infer<typeof AiReviewResponseSchema>;

export const AiProviderTypeSchema = z.enum([
  'openai-compatible',
  'openrouter',
  'anthropic',
  'gemini',
  'ollama',
]);
export type AiProviderType = z.infer<typeof AiProviderTypeSchema>;

export const AiSettingsInputSchema = z.object({
  provider: AiProviderTypeSchema,
  baseUrl: z.string().optional(),
  model: z.string().min(1),
  apiKey: z.string().optional(),
});
export type AiSettingsInput = z.infer<typeof AiSettingsInputSchema>;

export const AiSettingsPublicSchema = z.object({
  configured: z.boolean(),
  provider: AiProviderTypeSchema.nullable(),
  baseUrl: z.string().nullable(),
  model: z.string().nullable(),
  hasApiKey: z.boolean(),
});
export type AiSettingsPublic = z.infer<typeof AiSettingsPublicSchema>;

export const AiReviewRecordSchema = z.object({
  id: z.string(),
  attemptId: z.string().nullable(),
  challengeId: z.string(),
  provider: z.string(),
  model: z.string(),
  review: AiReviewResponseSchema,
  createdAt: z.string(),
});
export type AiReviewRecord = z.infer<typeof AiReviewRecordSchema>;
