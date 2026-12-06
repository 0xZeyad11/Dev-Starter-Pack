import type {
  ArchitecturalValidationResult,
  ExecutionResult,
} from '@dp/shared';

export function computeOverallScore(
  execution: ExecutionResult,
  validation: ArchitecturalValidationResult,
  mode: 'run' | 'submit',
): { overallScore: number; passedAll: boolean } {
  if (!execution.compilationSuccess || execution.timedOut || execution.runnerError) {
    return { overallScore: 0, passedAll: false };
  }

  const visibleRate =
    execution.visible.total > 0 ? execution.visible.passed / execution.visible.total : 0;

  const hiddenTotal = execution.hidden?.total ?? 0;
  const hiddenPassed = execution.hidden?.passed ?? 0;
  const hiddenRate = hiddenTotal > 0 ? hiddenPassed / hiddenTotal : visibleRate;

  const behavioralRate = mode === 'submit' ? visibleRate * 0.5 + hiddenRate * 0.5 : visibleRate;
  const behavioralScore = behavioralRate * 100;

  const rawScore = Math.round(behavioralScore * 0.7 + validation.score * 0.3);

  const visiblePassedAll =
    execution.visible.total > 0 && execution.visible.passed === execution.visible.total;
  const hiddenPassedAll =
    mode === 'run' || (hiddenTotal > 0 && hiddenPassed === hiddenTotal);

  const passedAll =
    execution.compilationSuccess &&
    !execution.timedOut &&
    visiblePassedAll &&
    hiddenPassedAll &&
    validation.passed;

  // Cap score if behavioral tests did not all pass
  const cappedScore = visiblePassedAll && hiddenPassedAll ? rawScore : Math.min(rawScore, 65);

  return { overallScore: cappedScore, passedAll };
}
