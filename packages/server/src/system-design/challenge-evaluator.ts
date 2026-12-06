import type {
  SdChallengeDefinition,
  SdChallengeSubmission,
  SdItemBreakdown,
  SdRubricMatch,
} from '@dp/shared';

export interface DeterministicChallengeEvaluation {
  passed: boolean;
  score: number;
  maxScore: number;
  summaryExplanation: string;
  itemBreakdown: SdItemBreakdown[];
  rubricMatches?: SdRubricMatch[];
}

function normalizeUnit(unit: string): string {
  return unit.trim().toLowerCase().replaceAll(/\s+/g, '');
}

function setsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  if (setA.size !== b.length) return false;
  return b.every((item) => setA.has(item));
}

function matchesAnyKeyword(text: string, keywords: readonly string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw.toLowerCase()));
}

export class SubmissionChallengeMismatchError extends Error {
  constructor(expectedType: string, actualType: string) {
    super(`Submission type "${actualType}" does not match challenge type "${expectedType}".`);
    this.name = 'SubmissionChallengeMismatchError';
  }
}

export function evaluateSdChallenge(
  challenge: SdChallengeDefinition,
  submission: SdChallengeSubmission,
): DeterministicChallengeEvaluation {
  if (challenge.type !== submission.type) {
    throw new SubmissionChallengeMismatchError(challenge.type, submission.type);
  }

  switch (challenge.type) {
    case 'knowledge': {
      const sub = submission as Extract<SdChallengeSubmission, { type: 'knowledge' }>;
      const selectedSet = new Set(sub.selectedOptionIds);
      const correctSet = new Set(challenge.correctOptionIds);
      const exactMatch = setsEqual(sub.selectedOptionIds, challenge.correctOptionIds);

      let matchedCount = 0;
      const itemBreakdown: SdItemBreakdown[] = challenge.options.map((option) => {
        const isSelected = selectedSet.has(option.id);
        const shouldBeSelected = correctSet.has(option.id);
        const correct = isSelected === shouldBeSelected;
        if (correct) matchedCount += 1;
        return {
          id: option.id,
          label: option.label,
          correct,
          userAnswer: isSelected ? 'Selected' : 'Not selected',
          expectedSummary: shouldBeSelected ? 'Should be selected' : 'Should not be selected',
          explanation: option.explanation,
        };
      });

      const score = exactMatch
        ? 100
        : challenge.multiSelect
          ? Math.round((matchedCount / challenge.options.length) * 100)
          : 0;
      const passed = exactMatch || (challenge.multiSelect && score >= challenge.passingScore);

      return {
        passed,
        score,
        maxScore: 100,
        summaryExplanation: challenge.summaryExplanation,
        itemBreakdown,
      };
    }

    case 'scenario': {
      const sub = submission as Extract<SdChallengeSubmission, { type: 'scenario' }>;
      const selectedId = sub.selectedOptionIds[0] ?? '';
      const optionCorrect = setsEqual(sub.selectedOptionIds, challenge.correctOptionIds);
      const reasoningText = sub.reasoning ?? '';
      const hasKeywordMatch = matchesAnyKeyword(reasoningText, challenge.rubricKeywords);
      const reasoningProvided = reasoningText.trim().length >= 20;

      const score =
        (optionCorrect ? 70 : 0) +
        (reasoningProvided && hasKeywordMatch ? 30 : reasoningProvided ? 15 : 0);

      const selectedOpt = challenge.options.find((o) => o.id === selectedId);
      const expectedOpt = challenge.options.find((o) => o.id === challenge.correctOptionIds[0]);

      const itemBreakdown: SdItemBreakdown[] = [
        {
          id: 'decision',
          label: 'Selected Solution',
          correct: optionCorrect,
          userAnswer: selectedOpt?.label ?? 'None',
          expectedSummary: expectedOpt?.label ?? 'Recommended option',
          explanation: selectedOpt?.explanation ?? challenge.summaryExplanation,
        },
        {
          id: 'reasoning',
          label: 'Architectural Justification',
          correct: reasoningProvided && hasKeywordMatch,
          userAnswer: reasoningProvided ? reasoningText.trim() : 'No reasoning provided',
          expectedSummary: `Mention key concepts (e.g., ${challenge.rubricKeywords.slice(0, 3).join(', ')})`,
          explanation: challenge.summaryExplanation,
        },
      ];

      return {
        passed: optionCorrect && score >= challenge.passingScore,
        score,
        maxScore: 100,
        summaryExplanation: challenge.summaryExplanation,
        itemBreakdown,
      };
    }

    case 'capacity-estimation': {
      const sub = submission as Extract<SdChallengeSubmission, { type: 'capacity-estimation' }>;
      const answerMap = new Map(sub.answers.map((a) => [a.questionId, a]));

      let correctCount = 0;
      const itemBreakdown: SdItemBreakdown[] = challenge.questions.map((q) => {
        const ans = answerMap.get(q.id);
        if (!ans) {
          return {
            id: q.id,
            label: q.label,
            correct: false,
            userAnswer: 'Missing',
            expectedSummary: `${q.expectedValue} ${q.unit} (±${q.tolerancePercent}%)`,
            explanation: q.formulaExplanation,
          };
        }

        const unitOk = normalizeUnit(ans.unit) === normalizeUnit(q.unit);
        const toleranceRatio = q.tolerancePercent / 100;
        const allowedDelta = Math.abs(q.expectedValue) * toleranceRatio;
        const valueOk = Math.abs(ans.value - q.expectedValue) <= allowedDelta + 1e-6;
        const correct = unitOk && valueOk;

        if (correct) correctCount += 1;

        const reasonPrefix = !unitOk
          ? `Unit mismatch (got "${ans.unit}", expected "${q.unit}"). `
          : !valueOk
            ? `Value ${ans.value} ${ans.unit} is outside ±${q.tolerancePercent}% tolerance. `
            : '';

        return {
          id: q.id,
          label: q.label,
          correct,
          userAnswer: `${ans.value} ${ans.unit}`,
          expectedSummary: `${q.expectedValue} ${q.unit} (±${q.tolerancePercent}%)`,
          explanation: `${reasonPrefix}${q.formulaExplanation}`,
        };
      });

      const score = Math.round((correctCount / challenge.questions.length) * 100);
      return {
        passed: score >= challenge.passingScore,
        score,
        maxScore: 100,
        summaryExplanation: challenge.summaryExplanation,
        itemBreakdown,
      };
    }

    case 'failure-investigation': {
      const sub = submission as Extract<SdChallengeSubmission, { type: 'failure-investigation' }>;
      const rcCorrect = sub.rootCauseId === challenge.correctRootCauseId;
      const mitCorrect = sub.mitigationId === challenge.correctMitigationId;

      const userRc = challenge.rootCauseOptions.find((o) => o.id === sub.rootCauseId);
      const expectedRc = challenge.rootCauseOptions.find((o) => o.id === challenge.correctRootCauseId);
      const userMit = challenge.mitigationOptions.find((o) => o.id === sub.mitigationId);
      const expectedMit = challenge.mitigationOptions.find((o) => o.id === challenge.correctMitigationId);

      const score = (rcCorrect ? 50 : 0) + (mitCorrect ? 50 : 0);

      return {
        passed: score >= challenge.passingScore,
        score,
        maxScore: 100,
        summaryExplanation: challenge.summaryExplanation,
        itemBreakdown: [
          {
            id: 'root-cause',
            label: 'Root Cause Diagnosis',
            correct: rcCorrect,
            userAnswer: userRc?.label ?? sub.rootCauseId,
            expectedSummary: expectedRc?.label ?? challenge.correctRootCauseId,
            explanation: userRc?.explanation ?? expectedRc?.explanation ?? '',
          },
          {
            id: 'mitigation',
            label: 'Long-Term Mitigation',
            correct: mitCorrect,
            userAnswer: userMit?.label ?? sub.mitigationId,
            expectedSummary: expectedMit?.label ?? challenge.correctMitigationId,
            explanation: userMit?.explanation ?? expectedMit?.explanation ?? '',
          },
        ],
      };
    }

    case 'tradeoff': {
      const sub = submission as Extract<SdChallengeSubmission, { type: 'tradeoff' }>;
      const approachCorrect = challenge.recommendedApproachIds.includes(sub.selectedApproachId);
      const selectedApproach = challenge.approaches.find((a) => a.id === sub.selectedApproachId);
      const expectedApproach = challenge.approaches.find((a) =>
        challenge.recommendedApproachIds.includes(a.id),
      );

      const rubricMatches: SdRubricMatch[] = challenge.rubricCriteria.map((criterion) => ({
        id: criterion.id,
        label: criterion.label,
        matched: matchesAnyKeyword(sub.justification, criterion.keywords),
        explanation: criterion.explanation,
      }));

      const matchedCriteriaCount = rubricMatches.filter((m) => m.matched).length;
      const approachWeight = 50;
      const rubricWeight = 50;
      const rubricScore =
        challenge.rubricCriteria.length > 0
          ? Math.round((matchedCriteriaCount / challenge.rubricCriteria.length) * rubricWeight)
          : rubricWeight;

      const score = (approachCorrect ? approachWeight : 0) + rubricScore;
      const passed = approachCorrect && score >= challenge.passingScore;

      return {
        passed,
        score,
        maxScore: 100,
        summaryExplanation: challenge.summaryExplanation,
        rubricMatches,
        itemBreakdown: [
          {
            id: 'approach',
            label: 'Chosen Architectural Approach',
            correct: approachCorrect,
            userAnswer: selectedApproach?.name ?? sub.selectedApproachId,
            expectedSummary: expectedApproach?.name ?? 'Recommended approach',
            explanation: selectedApproach?.summary ?? challenge.summaryExplanation,
          },
          {
            id: 'rubric-coverage',
            label: 'Trade-off Reasoning Coverage',
            correct: matchedCriteriaCount >= Math.ceil(challenge.rubricCriteria.length / 2),
            userAnswer: `${matchedCriteriaCount}/${challenge.rubricCriteria.length} rubric dimensions addressed`,
            expectedSummary: `${challenge.rubricCriteria.length} rubric dimensions`,
            explanation: challenge.summaryExplanation,
          },
        ],
      };
    }
  }
}
