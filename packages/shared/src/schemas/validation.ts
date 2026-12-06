import { z } from 'zod';
import { CompilerDiagnosticSchema } from './execution.js';

export const StructuralCheckResultSchema = z.object({
  id: z.string(),
  label: z.string(),
  passed: z.boolean(),
  severity: z.enum(['error', 'warning', 'info']),
  message: z.string(),
  evidenceFile: z.string().optional(),
  evidenceLine: z.number().int().optional(),
});
export type StructuralCheckResult = z.infer<typeof StructuralCheckResultSchema>;

export const ArchitecturalValidationResultSchema = z.object({
  passed: z.boolean(),
  score: z.number().min(0).max(100),
  checks: z.array(StructuralCheckResultSchema),
  compilerDiagnostics: z.array(CompilerDiagnosticSchema),
});
export type ArchitecturalValidationResult = z.infer<typeof ArchitecturalValidationResultSchema>;
