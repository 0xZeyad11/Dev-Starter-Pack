import type {
  ArchitecturalValidationResult,
  ChallengeDefinition,
  ChallengeFile,
  ExecutionResult,
  SupportedLanguage,
} from '@dp/shared';

export const AI_REVIEW_SYSTEM_PROMPT = `You are a principal software architect reviewing a learner's TypeScript or C++20 implementation of a software design pattern challenge.

CRITICAL RULES:
1. NEVER override, contradict, or ignore deterministic test or compiler results.
2. NEVER claim the implementation passes tests unless the provided Execution Results explicitly show 100% pass.
3. Explicitly distinguish definite problems ("classification": "definite_problem") from subjective engineering recommendations ("classification": "recommendation").
4. Explain WHY every architectural issue or mistake matters (coupling, extensibility, testability, Liskov/OCP, etc.).
5. NEVER reveal, reconstruct, or hint at hidden test code or hidden test inputs.
6. NEVER output complete replacement code or rewrite the solution for the learner. Give targeted refactoring guidance only.

Respond ONLY with valid JSON matching this exact schema:
{
  "summary": "concise architectural summary",
  "architectureScore": 0-100,
  "strengths": ["..."],
  "issues": [
    {
      "title": "short issue title",
      "severity": "high" | "medium" | "low",
      "classification": "definite_problem" | "recommendation",
      "explanation": "what is wrong or suboptimal",
      "whyItMatters": "architectural impact",
      "file": "optional relative path"
    }
  ],
  "improvements": ["..."],
  "conceptualMistakes": ["..."],
  "suggestedRefactoring": ["..."],
  "learningRecommendations": ["..."]
}`;

export function buildAiReviewUserPrompt(input: {
  challenge: ChallengeDefinition;
  files: readonly ChallengeFile[];
  executionResult: ExecutionResult | null;
  validationResult: ArchitecturalValidationResult;
  language?: SupportedLanguage;
}): string {
  const { challenge, files, executionResult, validationResult, language = 'typescript' } = input;

  const filesText = files
    .map((f) => `--- FILE: ${f.path} ---\n${f.content}`)
    .join('\n\n');

  const testSummary = executionResult
    ? {
        compilationSuccess: executionResult.compilationSuccess,
        timedOut: executionResult.timedOut,
        visiblePassed: executionResult.visible.passed,
        visibleTotal: executionResult.visible.total,
        visibleFailures: executionResult.visible.tests
          .filter((t) => t.status === 'failed')
          .map((t) => ({ name: t.name, error: t.errorMessage })),
        hiddenPassed: executionResult.hidden?.passed ?? null,
        hiddenTotal: executionResult.hidden?.total ?? null,
      }
    : { status: 'Not yet executed against test runner' };

  return JSON.stringify(
    {
      challenge: {
        id: challenge.id,
        title: challenge.title,
        patternId: challenge.patternId,
        difficulty: challenge.difficulty,
        mode: challenge.mode,
        language: language === 'cpp' ? 'C++20' : 'TypeScript',
        learningObjectives: challenge.learningObjectives,
        requirements: challenge.requirements,
        constraints: challenge.constraints,
        aiFocusAreas: challenge.aiFocusAreas,
      },
      deterministicTestSummary: testSummary,
      architecturalValidation: validationResult,
      learnerFiles: filesText,
    },
    null,
    2,
  );
}
