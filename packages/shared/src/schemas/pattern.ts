import { z } from 'zod';

export const PatternCategorySchema = z.enum(['creational', 'structural', 'behavioral']);
export type PatternCategory = z.infer<typeof PatternCategorySchema>;

export const UmlStereotypeSchema = z.enum(['interface', 'abstract', 'class']);
export type UmlStereotype = z.infer<typeof UmlStereotypeSchema>;

export const UmlClassNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  stereotype: UmlStereotypeSchema.optional(),
  attributes: z.array(z.string()),
  methods: z.array(z.string()),
  col: z.number().int().min(0).max(5),
  row: z.number().int().min(0).max(5),
});
export type UmlClassNode = z.infer<typeof UmlClassNodeSchema>;

export const UmlRelationshipTypeSchema = z.enum([
  'implements',
  'extends',
  'associates',
  'aggregates',
  'composes',
  'depends',
]);
export type UmlRelationshipType = z.infer<typeof UmlRelationshipTypeSchema>;

export const UmlRelationshipSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  type: UmlRelationshipTypeSchema,
  label: z.string().optional(),
  multiplicityFrom: z.string().optional(),
  multiplicityTo: z.string().optional(),
});
export type UmlRelationship = z.infer<typeof UmlRelationshipSchema>;

export const UmlDiagramSpecSchema = z.object({
  title: z.string().min(1),
  nodes: z.array(UmlClassNodeSchema).min(2),
  relationships: z.array(UmlRelationshipSchema).min(1),
});
export type UmlDiagramSpec = z.infer<typeof UmlDiagramSpecSchema>;

export const PatternParticipantSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
});
export type PatternParticipant = z.infer<typeof PatternParticipantSchema>;

export const PatternReferenceSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  note: z.string().min(1),
});
export type PatternReference = z.infer<typeof PatternReferenceSchema>;

export const PatternTutorialSchema = z.object({
  scenario: z.string().min(30),
  mentalModel: z.string().min(20),
  modernNote: z.string().min(30),
  distinction: z.string().min(30),
  walkthrough: z
    .array(z.object({ title: z.string().min(3), explanation: z.string().min(20) }))
    .min(3),
  exercises: z.array(z.string().min(20)).min(2),
  checks: z.array(z.object({ question: z.string().min(10), answer: z.string().min(20) })).min(3),
});
export type PatternTutorial = z.infer<typeof PatternTutorialSchema>;

export const PatternDocumentationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: PatternCategorySchema,
  intent: z.string().min(10),
  authoritativeIntentSource: z.string().min(1),
  problem: z.string().min(20),
  whenToUse: z.array(z.string().min(5)).min(2),
  whenNotToUse: z.array(z.string().min(5)).min(2),
  structure: z.string().min(20),
  participants: z.array(PatternParticipantSchema).min(2),
  umlDiagram: UmlDiagramSpecSchema,
  typescriptExample: z.object({
    title: z.string().min(1),
    explanation: z.string().min(10),
    code: z.string().min(30),
  }),
  realWorldUseCases: z.array(z.string().min(5)).min(2),
  advantages: z.array(z.string().min(5)).min(2),
  disadvantages: z.array(z.string().min(5)).min(2),
  commonMistakes: z.array(z.string().min(5)).min(2),
  relatedPatterns: z.array(z.string().min(1)).min(1),
  references: z.array(PatternReferenceSchema).min(1),
  tutorial: PatternTutorialSchema.optional(),
});
export type PatternDocumentation = z.infer<typeof PatternDocumentationSchema>;
