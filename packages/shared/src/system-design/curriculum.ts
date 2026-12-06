import { z } from 'zod';

export const SdDifficultySchema = z.enum(['junior', 'mid', 'senior']);
export type SdDifficulty = z.infer<typeof SdDifficultySchema>;

export const SdSkillDomainSchema = z.enum([
  'networking',
  'database-design',
  'caching',
  'scalability',
  'distributed-systems',
  'reliability',
  'architecture',
  'interview-communication',
]);
export type SdSkillDomain = z.infer<typeof SdSkillDomainSchema>;

export const SdDiagramNodeKindSchema = z.enum([
  'client',
  'dns',
  'cdn',
  'load-balancer',
  'api-gateway',
  'server',
  'cache',
  'database',
  'queue',
  'storage',
  'monitor',
]);
export type SdDiagramNodeKind = z.infer<typeof SdDiagramNodeKindSchema>;

export const SdDiagramNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  sublabel: z.string().optional(),
  kind: SdDiagramNodeKindSchema,
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
});
export type SdDiagramNode = z.infer<typeof SdDiagramNodeSchema>;

export const SdDiagramEdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().optional(),
  dashed: z.boolean().optional(),
  bidirectional: z.boolean().optional(),
});
export type SdDiagramEdge = z.infer<typeof SdDiagramEdgeSchema>;

export const SdDiagramSpecSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  caption: z.string().min(1),
  width: z.number().positive(),
  height: z.number().positive(),
  nodes: z.array(SdDiagramNodeSchema).min(2),
  edges: z.array(SdDiagramEdgeSchema).min(1),
});
export type SdDiagramSpec = z.infer<typeof SdDiagramSpecSchema>;

export const SdLessonSectionKindSchema = z.enum([
  'overview',
  'why-it-exists',
  'problem-solved',
  'mechanics',
  'when-to-use',
  'when-not-to-use',
  'trade-offs',
  'operations',
  'mistakes',
  'interview-signals',
]);
export type SdLessonSectionKind = z.infer<typeof SdLessonSectionKindSchema>;

export const SdLessonAnalogySchema = z.object({
  title: z.string().min(1),
  story: z.string().min(1),
  mapping: z
    .array(
      z.object({
        everyday: z.string().min(1),
        engineering: z.string().min(1),
      }),
    )
    .min(2),
});
export type SdLessonAnalogy = z.infer<typeof SdLessonAnalogySchema>;

export const SdGlossaryItemSchema = z.object({
  term: z.string().min(1),
  plainDefinition: z.string().min(1),
  example: z.string().min(1),
});
export type SdGlossaryItem = z.infer<typeof SdGlossaryItemSchema>;

export const SdComparisonTableSchema = z.object({
  caption: z.string().min(1),
  columns: z.array(z.string().min(1)).min(2),
  rows: z.array(z.array(z.string().min(1)).min(2)).min(2),
});
export type SdComparisonTable = z.infer<typeof SdComparisonTableSchema>;

export const SdStepByStepItemSchema = z.object({
  stepTitle: z.string().min(1),
  detail: z.string().min(1),
});
export type SdStepByStepItem = z.infer<typeof SdStepByStepItemSchema>;

export const SdInlineQuickCheckSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  answerIndex: z.number().int().nonnegative(),
  explanation: z.string().min(1),
});
export type SdInlineQuickCheck = z.infer<typeof SdInlineQuickCheckSchema>;

export const SdLessonSectionSchema = z.object({
  id: z.string().min(1),
  heading: z.string().min(1),
  kind: SdLessonSectionKindSchema,
  body: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).optional(),
  bullets: z.array(z.string()).optional(),
  stepByStep: z.array(SdStepByStepItemSchema).optional(),
  comparisonTable: SdComparisonTableSchema.optional(),
  quickCheck: SdInlineQuickCheckSchema.optional(),
  codeExample: z
    .object({
      language: z.string().min(1),
      title: z.string().min(1),
      code: z.string().min(1),
    })
    .optional(),
  callout: z
    .object({
      variant: z.enum(['note', 'warning', 'tip']),
      title: z.string().min(1),
      body: z.string().min(1),
    })
    .optional(),
});
export type SdLessonSection = z.infer<typeof SdLessonSectionSchema>;

export const SdPracticalExampleSchema = z.object({
  title: z.string().min(1),
  scenario: z.string().min(1),
  walkthrough: z.array(z.string().min(1)).min(2),
  metrics: z.array(
    z.object({
      label: z.string().min(1),
      value: z.string().min(1),
    }),
  ),
});
export type SdPracticalExample = z.infer<typeof SdPracticalExampleSchema>;

export const SdLessonDefinitionSchema = z.object({
  id: z.string().min(1),
  worldId: z.string().min(1),
  moduleId: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string().min(1),
  zeroKnowledgeSummary: z.string().min(1),
  analogy: SdLessonAnalogySchema,
  glossary: z.array(SdGlossaryItemSchema).min(4),
  difficulty: SdDifficultySchema,
  estimatedMinutes: z.number().int().positive(),
  prerequisites: z.array(z.string()),
  skills: z.array(SdSkillDomainSchema).min(1),
  learningObjectives: z.array(z.string().min(1)).min(2),
  contentVersion: z.number().int().positive(),
  xpReward: z.number().int().positive(),
  sections: z.array(SdLessonSectionSchema).min(8),
  diagrams: z.array(SdDiagramSpecSchema).min(1),
  practicalExample: SdPracticalExampleSchema,
  assumptionsNote: z.string().min(1),
  challengeIds: z.array(z.string().min(1)).min(1),
});
export type SdLessonDefinition = z.infer<typeof SdLessonDefinitionSchema>;

export const SdWorldStatusSchema = z.enum(['available', 'coming-soon']);
export type SdWorldStatus = z.infer<typeof SdWorldStatusSchema>;

export const SdWorldDefinitionSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  description: z.string().min(1),
  targetLevel: SdDifficultySchema,
  status: SdWorldStatusSchema,
  milestoneLabel: z.string().min(1),
  estimatedHours: z.number().positive(),
  topics: z.array(z.string().min(1)).min(1),
  bossChallengeTitle: z.string().min(1),
  bossChallengeId: z.string().optional(),
  lessonIds: z.array(z.string()),
});
export type SdWorldDefinition = z.infer<typeof SdWorldDefinitionSchema>;
