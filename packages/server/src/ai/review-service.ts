import {
  AiReviewResponseSchema,
  type AiReviewRecord,
  type AiReviewResponse,
  type ArchitecturalValidationResult,
  type ChallengeDefinition,
  type ChallengeFile,
  type ExecutionResult,
  type SupportedLanguage,
} from '@dp/shared';
import type { PlaygroundRepository } from '../db/repository.js';
import { AI_REVIEW_SYSTEM_PROMPT, buildAiReviewUserPrompt } from './prompt-builder.js';
import type { AiProvider } from './provider.js';

export class AiReviewValidationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'AiReviewValidationError';
    this.statusCode = statusCode;
  }
}

export function extractJsonPayload(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fencedMatch = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed);
  const candidate = fencedMatch?.[1] ? fencedMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}

/**
 * Guardrail ensuring AI feedback never exaggerates architecture scores
 * when deterministic compilation or behavioral tests fail.
 */
export function applyDeterministicGuardrails(
  review: AiReviewResponse,
  executionResult: ExecutionResult | null,
  validationResult: ArchitecturalValidationResult,
): AiReviewResponse {
  if (!executionResult) {
    return {
      ...review,
      architectureScore: Math.min(review.architectureScore, 70),
      issues: [
        ...review.issues,
        {
          title: 'Tests not yet executed',
          severity: 'medium',
          classification: 'definite_problem',
          explanation: 'No deterministic test run was available for this review.',
          whyItMatters: 'Architectural elegance cannot substitute for verified runtime behavior.',
        },
      ],
    };
  }

  if (!executionResult.compilationSuccess) {
    const langLabel = executionResult.language === 'cpp' ? 'C++20' : 'TypeScript';
    return {
      ...review,
      architectureScore: Math.min(review.architectureScore, 40),
      issues: [
        {
          title: `${langLabel} compilation failed`,
          severity: 'high',
          classification: 'definite_problem',
          explanation: `The submitted code has ${langLabel} compiler errors.`,
          whyItMatters: 'Code must compile cleanly before architectural quality can pass.',
        },
        ...review.issues,
      ],
    };
  }

  const visibleFailed = executionResult.visible.failed > 0 || executionResult.visible.total === 0;
  const hiddenFailed = executionResult.hidden ? executionResult.hidden.failed > 0 : false;
  if (visibleFailed || hiddenFailed || executionResult.timedOut || !validationResult.passed) {
    return {
      ...review,
      architectureScore: Math.min(review.architectureScore, 65),
    };
  }

  return review;
}

export class AiReviewService {
  constructor(private readonly repo: PlaygroundRepository) {}

  private validateAndPersist(input: {
    rawResponse: string;
    challengeId: string;
    provider: string;
    model: string;
    executionResult: ExecutionResult | null;
    validationResult: ArchitecturalValidationResult;
    attemptId: string | null;
    invalidStatusCode: number;
  }): AiReviewRecord {
    let parsedJson: unknown;
    try {
      parsedJson = extractJsonPayload(input.rawResponse);
    } catch (err) {
      throw new AiReviewValidationError(
        `Invalid AI review JSON: ${err instanceof Error ? err.message : String(err)}`,
        input.invalidStatusCode,
      );
    }

    const validated = AiReviewResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new AiReviewValidationError(
        `AI response failed schema validation: ${validated.error.issues.map((i) => i.message).join('; ')}`,
        input.invalidStatusCode,
      );
    }

    const safeguarded = applyDeterministicGuardrails(
      validated.data,
      input.executionResult,
      input.validationResult,
    );

    return this.repo.saveAiReview({
      attemptId: input.attemptId,
      challengeId: input.challengeId,
      provider: input.provider,
      model: input.model,
      review: safeguarded,
    });
  }

  async generateAndSaveReview(input: {
    provider: AiProvider;
    challenge: ChallengeDefinition;
    files: readonly ChallengeFile[];
    executionResult: ExecutionResult | null;
    validationResult: ArchitecturalValidationResult;
    attemptId: string | null;
    language?: SupportedLanguage;
  }): Promise<AiReviewRecord> {
    const userPrompt = buildAiReviewUserPrompt({
      challenge: input.challenge,
      files: input.files,
      executionResult: input.executionResult,
      validationResult: input.validationResult,
      language: input.language,
    });

    const raw = await input.provider.generateReview(AI_REVIEW_SYSTEM_PROMPT, userPrompt);

    return this.validateAndPersist({
      rawResponse: raw,
      challengeId: input.challenge.id,
      provider: input.provider.providerName,
      model: input.provider.modelName,
      executionResult: input.executionResult,
      validationResult: input.validationResult,
      attemptId: input.attemptId,
      invalidStatusCode: 502,
    });
  }

  saveImportedReview(input: {
    rawResponse: string;
    sourceLabel?: string;
    challenge: ChallengeDefinition;
    executionResult: ExecutionResult | null;
    validationResult: ArchitecturalValidationResult;
    attemptId: string | null;
  }): AiReviewRecord {
    return this.validateAndPersist({
      rawResponse: input.rawResponse,
      challengeId: input.challenge.id,
      provider: 'manual-chat',
      model: input.sourceLabel?.trim() || 'chat-ai',
      executionResult: input.executionResult,
      validationResult: input.validationResult,
      attemptId: input.attemptId,
      invalidStatusCode: 400,
    });
  }
}
