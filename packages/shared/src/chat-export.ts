import type {
  ChallengeFile,
  PublicChallenge,
  SupportedLanguage,
} from './schemas/challenge.js';
import type { ExecutionResult } from './schemas/execution.js';
import type { ArchitecturalValidationResult } from './schemas/validation.js';

export type ChatExportFormat = 'markdown' | 'json-review';

export interface ChatExportOptions {
  challenge: PublicChallenge;
  files: readonly ChallengeFile[];
  language?: SupportedLanguage;
  executionResult?: ExecutionResult | null;
  validationResult?: ArchitecturalValidationResult | null;
  format: ChatExportFormat;
  includeTestResults?: boolean;
}

function chooseCodeFence(content: string): string {
  return content.includes('```') ? '````' : '```';
}

function fenceLangForPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (
    lower.endsWith('.cpp') ||
    lower.endsWith('.hpp') ||
    lower.endsWith('.h') ||
    lower.endsWith('.cc') ||
    lower.endsWith('.cxx')
  ) {
    return 'cpp';
  }
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.md')) return 'md';
  return 'ts';
}

function formatResultsSection(
  executionResult: ExecutionResult | null | undefined,
  validationResult: ArchitecturalValidationResult | null | undefined,
): string {
  if (!executionResult && !validationResult) {
    return '';
  }

  const lines: string[] = ['## Latest Local Evaluation Results'];

  if (executionResult) {
    const langLabel = executionResult.language === 'cpp' ? 'C++20' : 'TypeScript';
    lines.push(
      `- ${langLabel} Compilation: ${executionResult.compilationSuccess ? 'PASSED' : 'FAILED'}`,
    );

    if (executionResult.timedOut) {
      lines.push('- Execution Status: TIMED OUT');
    }

    if (executionResult.compilerDiagnostics.length > 0) {
      lines.push('- Compiler Diagnostics:');
      for (const diag of executionResult.compilerDiagnostics) {
        const codeTag = diag.code > 0 ? ` (TS${diag.code})` : '';
        lines.push(`  - \`${diag.file}:${diag.line}:${diag.column}\`${codeTag}: ${diag.message}`);
      }
    }

    lines.push(
      `- Visible Tests: ${executionResult.visible.passed}/${executionResult.visible.total} passed`,
    );
    const failedVisible = executionResult.visible.tests.filter((t) => t.status === 'failed');
    if (failedVisible.length > 0) {
      lines.push('- Failed Visible Tests:');
      for (const test of failedVisible) {
        const snippet = test.errorMessage
          ? ` — ${test.errorMessage.split('\n')[0]?.trim() ?? ''}`
          : '';
        lines.push(`  - ${test.name}${snippet}`);
      }
    }

    if (executionResult.hidden) {
      lines.push(
        `- Hidden Tests: ${executionResult.hidden.passed}/${executionResult.hidden.total} passed`,
      );
    }
  }

  if (validationResult) {
    lines.push(
      `- Layer 2 Architectural Validation: ${validationResult.score}/100 (${validationResult.passed ? 'PASSED' : 'NEEDS WORK'})`,
    );
    for (const check of validationResult.checks) {
      const status = check.passed ? 'PASS' : check.severity === 'warning' ? 'WARN' : 'FAIL';
      lines.push(`  - [${status}] ${check.label}: ${check.message}`);
    }
  }

  return lines.join('\n');
}

const JSON_REVIEW_INSTRUCTIONS = `## Output Format (For Importing Back Into PatternForge)

Respond ONLY with valid JSON matching this exact schema (no extra prose outside the JSON block):

\`\`\`json
{
  "summary": "concise architectural summary",
  "architectureScore": 85,
  "strengths": ["..."],
  "issues": [
    {
      "title": "short issue title",
      "severity": "high",
      "classification": "definite_problem",
      "explanation": "what is wrong or suboptimal",
      "whyItMatters": "architectural impact",
      "file": "optional/relative/path"
    }
  ],
  "improvements": ["..."],
  "conceptualMistakes": ["..."],
  "suggestedRefactoring": ["..."],
  "learningRecommendations": ["..."]
}
\`\`\`

Rules for JSON fields:
- \`architectureScore\`: number from 0 to 100.
- \`issues[].severity\`: \`"high"\` | \`"medium"\` | \`"low"\`.
- \`issues[].classification\`: \`"definite_problem"\` | \`"recommendation"\`.`;

/**
 * Formats a challenge specification, the learner's multi-file solution,
 * and optional deterministic test/AST results into a self-contained prompt ready
 * to paste into any Chat AI (ChatGPT, Claude, Gemini, etc.) without API keys.
 */
export function formatChallengeForChatAi(options: ChatExportOptions): string {
  const {
    challenge,
    files,
    language = 'typescript',
    executionResult,
    validationResult,
    format,
    includeTestResults = true,
  } = options;

  const languageDisplay = language === 'cpp' ? 'C++ (C++20)' : 'TypeScript';
  const sections: string[] = [];

  sections.push(
    `# Design Pattern Architectural Review Request

Please act as a senior software architect reviewing my ${languageDisplay} implementation of this design pattern challenge.

Review guidelines:
- Evaluate how well I applied the **${challenge.patternId}** pattern, separation of concerns, coupling/cohesion, abstraction boundaries, type safety, and maintainability.
- Clearly distinguish **definite problems** from **subjective engineering recommendations**.
- Explain *why* any architectural issue matters in real-world codebases.
- Respect the deterministic test/compiler results below (do not claim broken code passes).
- Critique and guide my refactoring without rewriting the entire solution unless I ask.`,
  );

  sections.push(
    `## Challenge: ${challenge.title}
- Pattern: \`${challenge.patternId}\` (${challenge.category})
- Difficulty: \`${challenge.difficulty}\` | Mode: \`${challenge.mode}\`

${challenge.description}

### Learning Objectives
${challenge.learningObjectives.map((o) => `- ${o}`).join('\n')}

### Requirements
${challenge.requirements.map((r) => `- ${r}`).join('\n')}

### Constraints
${challenge.constraints.map((c) => `- ${c}`).join('\n')}

### Architectural Focus Areas
${challenge.aiFocusAreas.map((a) => `- ${a}`).join('\n')}`,
  );

  if (includeTestResults) {
    const resultsText = formatResultsSection(executionResult, validationResult);
    if (resultsText) {
      sections.push(resultsText);
    }
  }

  const fileBlocks = files.map((file) => {
    const fence = chooseCodeFence(file.content);
    const fenceLang = fenceLangForPath(file.path);
    const roTag = file.readOnly ? ' *(read-only starter contract)*' : '';
    return `### \`${file.path}\`${roTag}\n${fence}${fenceLang}\n${file.content.trimEnd()}\n${fence}`;
  });

  sections.push(`## My ${languageDisplay} Implementation\n\n${fileBlocks.join('\n\n')}`);

  if (format === 'json-review') {
    sections.push(JSON_REVIEW_INSTRUCTIONS);
  } else {
    sections.push(
      `## Questions for Review
1. Did I apply the **${challenge.patternId}** pattern cleanly without introducing hidden coupling?
2. Which issues are definite architectural bugs vs. optional refinements?
3. What specific refactorings would improve extensibility and type safety?`,
    );
  }

  return sections.join('\n\n');
}
