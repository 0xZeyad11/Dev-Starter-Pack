import { describe, expect, it } from 'vitest';
import { formatChallengeForChatAi } from '../chat-export.js';
import type { PublicChallenge } from '../schemas/challenge.js';
import type { ExecutionResult } from '../schemas/execution.js';
import type { ArchitecturalValidationResult } from '../schemas/validation.js';

const SAMPLE_CHALLENGE: PublicChallenge = {
  id: 'strategy-payment',
  title: 'Extensible Payment Processing Engine',
  patternId: 'strategy',
  category: 'behavioral',
  difficulty: 'beginner',
  mode: 'implement',
  summary: 'Implement Strategy Pattern for payments.',
  description: 'Design an extensible payment processor using interchangeable strategies.',
  learningObjectives: ['Define a clean Strategy interface', 'Decouple context from concrete strategies'],
  requirements: ['Define PaymentStrategy', 'Implement CreditCardPayment', 'Implement PayPalPayment'],
  constraints: ['No any types'],
  expectedStructure: ['src/index.ts'],
  starterFiles: [{ path: 'src/index.ts', content: '' }],
  visibleTests: 'describe("test", () => {})',
  structuralRules: [
    {
      kind: 'abstraction-exists',
      id: 'rule-1',
      label: 'Abstraction exists',
      requiredMethods: ['pay'],
      minImplementors: 2,
      description: 'Abstraction needed',
    },
  ],
  rubric: [
    { id: 'r1', label: 'Clarity', description: 'Clear strategy contract', weight: 50 },
    { id: 'r2', label: 'Safety', description: 'Input validation', weight: 50 },
  ],
  hints: [
    { level: 1, title: 'Hint 1', content: 'Define PaymentStrategy first.' },
    { level: 2, title: 'Hint 2', content: 'Inject strategy via constructor.' },
  ],
  completionCriteria: ['Visible tests pass', 'Hidden tests pass'],
  aiFocusAreas: ['Decoupling between processor and concrete strategies', 'Validation boundaries'],
  patternComparison: {
    title: 'Strategy vs switch',
    prompt: 'Compare Strategy with a switch statement for two static gateways.',
    takeaway: 'Use Strategy when variants grow or change at runtime.',
  },
};

const SAMPLE_FILES = [
  { path: 'src/types.ts', content: 'export interface PaymentRequest { amount: number; }', readOnly: true },
  { path: 'src/payment-processor.ts', content: 'export class PaymentProcessor {}' },
];

const SAMPLE_EXECUTION: ExecutionResult = {
  runnerMode: 'docker',
  compilationSuccess: true,
  compilerDiagnostics: [],
  visible: {
    total: 3,
    passed: 2,
    failed: 1,
    tests: [
      { name: 'processes credit card', status: 'passed' },
      { name: 'switches strategy', status: 'passed' },
      { name: 'rejects negative amount', status: 'failed', errorMessage: 'Expected throw' },
    ],
  },
  hidden: {
    total: 4,
    passed: 3,
    failed: 1,
    tests: [{ name: 'Hidden Test #1', status: 'failed', errorMessage: 'secret-never-shown' }],
  },
  timedOut: false,
  executionErrors: [],
  stdout: '',
  stderr: '',
  durationMs: 120,
};

const SAMPLE_VALIDATION: ArchitecturalValidationResult = {
  passed: true,
  score: 100,
  checks: [
    {
      id: 'decoupled',
      label: 'Processor decoupled',
      passed: true,
      severity: 'info',
      message: 'No concrete imports found.',
    },
  ],
  compilerDiagnostics: [],
};

describe('formatChallengeForChatAi', () => {
  it('formats markdown prompt with challenge info, learner files, and sanitized test summary', () => {
    const output = formatChallengeForChatAi({
      challenge: SAMPLE_CHALLENGE,
      files: SAMPLE_FILES,
      executionResult: SAMPLE_EXECUTION,
      validationResult: SAMPLE_VALIDATION,
      format: 'markdown',
      includeTestResults: true,
    });

    expect(output).toContain('Extensible Payment Processing Engine');
    expect(output).toContain('src/types.ts');
    expect(output).toContain('*(read-only starter contract)*');
    expect(output).toContain('export class PaymentProcessor {}');
    expect(output).toContain('Visible Tests: 2/3 passed');
    expect(output).toContain('rejects negative amount');
    expect(output).toContain('Hidden Tests: 3/4 passed');
    expect(output).not.toContain('secret-never-shown');
    expect(output).toContain('Layer 2 Architectural Validation: 100/100');
  });

  it('omits test and AST results when includeTestResults is false', () => {
    const output = formatChallengeForChatAi({
      challenge: SAMPLE_CHALLENGE,
      files: SAMPLE_FILES,
      executionResult: SAMPLE_EXECUTION,
      validationResult: SAMPLE_VALIDATION,
      format: 'markdown',
      includeTestResults: false,
    });

    expect(output).not.toContain('Latest Local Evaluation Results');
    expect(output).not.toContain('Visible Tests:');
  });

  it('includes strict JSON schema instructions when format is json-review', () => {
    const output = formatChallengeForChatAi({
      challenge: SAMPLE_CHALLENGE,
      files: SAMPLE_FILES,
      format: 'json-review',
    });

    expect(output).toContain('"architectureScore"');
    expect(output).toContain('"conceptualMistakes"');
    expect(output).toContain('"suggestedRefactoring"');
    expect(output).toContain('"learningRecommendations"');
  });

  it('formats C++20 solutions with cpp code fences', () => {
    const output = formatChallengeForChatAi({
      challenge: SAMPLE_CHALLENGE,
      language: 'cpp',
      files: [
        { path: 'src/payment_strategy.hpp', content: '#pragma once\nclass PaymentStrategy {};' },
        { path: 'src/payment_processor.cpp', content: '#include "payment_strategy.hpp"' },
      ],
      format: 'markdown',
    });

    expect(output).toContain('C++ (C++20)');
    expect(output).toContain('```cpp\n#pragma once');
    expect(output).toContain('```cpp\n#include');
  });
});
