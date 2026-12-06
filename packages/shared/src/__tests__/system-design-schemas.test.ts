import { describe, expect, it } from 'vitest';
import {
  buildSdChatPrompt,
  computeRankForXp,
  SdChallengeDefinitionSchema,
  SdChallengeSubmissionSchema,
  SdLessonDefinitionSchema,
  toPublicSdChallenge,
  type SdChallengeDefinition,
} from '../system-design/index.js';

const sampleKnowledge: SdChallengeDefinition = {
  id: 'test-knowledge-1',
  worldId: 'world-1-foundations',
  lessonId: 'w1-client-server',
  type: 'knowledge',
  title: 'Test Knowledge',
  difficulty: 'junior',
  skills: ['networking'],
  learningObjectives: ['Understand DNS resolution'],
  instructions: 'Select all true statements about DNS.',
  hints: ['Think about caching TTLs'],
  xpReward: 40,
  passingScore: 100,
  isBoss: false,
  contentVersion: 1,
  multiSelect: true,
  options: [
    { id: 'a', label: 'DNS maps hostnames to IP addresses', explanation: 'Correct.' },
    { id: 'b', label: 'DNS runs only over HTTP', explanation: 'Incorrect, typically UDP/53 or TCP/53.' },
  ],
  correctOptionIds: ['a'],
  summaryExplanation: 'DNS resolves human-readable hostnames into IP addresses.',
};

const sampleEstimation: SdChallengeDefinition = {
  id: 'test-est-1',
  worldId: 'world-1-foundations',
  lessonId: 'w1-latency-throughput',
  type: 'capacity-estimation',
  title: 'Test Estimation',
  difficulty: 'mid',
  skills: ['scalability'],
  learningObjectives: ['Estimate RPS'],
  instructions: 'Calculate average and peak RPS.',
  hints: ['Divide daily requests by 86,400 seconds'],
  xpReward: 60,
  passingScore: 70,
  isBoss: false,
  contentVersion: 1,
  scenarioContext: '10M daily requests.',
  assumptions: ['1 day = 86,400 seconds (~100,000 for rough math)'],
  questions: [
    {
      id: 'avg-rps',
      label: 'Average RPS',
      unit: 'req/s',
      expectedValue: 116,
      tolerancePercent: 15,
      hint: '10,000,000 / 86,400',
      formulaExplanation: '10,000,000 / 86,400 = 115.7 req/s',
    },
  ],
  summaryExplanation: 'Back-of-the-envelope QPS estimation.',
};

describe('System Design shared schemas', () => {
  it('validates discriminated union challenge definitions and strips answer keys', () => {
    const parsedKnowledge = SdChallengeDefinitionSchema.parse(sampleKnowledge);
    const parsedEst = SdChallengeDefinitionSchema.parse(sampleEstimation);

    const publicKnowledge = toPublicSdChallenge(parsedKnowledge);
    expect(publicKnowledge.type).toBe('knowledge');
    expect('correctOptionIds' in publicKnowledge).toBe(false);
    expect('summaryExplanation' in publicKnowledge).toBe(false);
    if (publicKnowledge.type === 'knowledge') {
      expect(publicKnowledge.options[0]).toEqual({
        id: 'a',
        label: 'DNS maps hostnames to IP addresses',
      });
    }

    const publicEst = toPublicSdChallenge(parsedEst);
    expect(publicEst.type).toBe('capacity-estimation');
    if (publicEst.type === 'capacity-estimation') {
      expect('expectedValue' in publicEst.questions[0]!).toBe(false);
      expect(publicEst.questions[0]?.unit).toBe('req/s');
    }
  });

  it('validates challenge submissions via discriminated union', () => {
    const valid = SdChallengeSubmissionSchema.parse({
      type: 'capacity-estimation',
      answers: [{ questionId: 'avg-rps', value: 115, unit: 'req/s' }],
    });
    expect(valid.type).toBe('capacity-estimation');

    expect(() =>
      SdChallengeSubmissionSchema.parse({
        type: 'knowledge',
        selectedOptionIds: [],
      }),
    ).toThrow();
  });

  it('computes progressive ranks and progress percent accurately', () => {
    const start = computeRankForXp(0);
    expect(start.currentRank.title).toBe('Beginner Engineer');
    expect(start.nextRank?.title).toBe('Backend Developer');
    expect(start.xpNeededForNextTier).toBe(300);

    const mid = computeRankForXp(900);
    expect(mid.currentRank.title).toBe('Systems Engineer');
    expect(mid.nextRank?.title).toBe('Distributed Systems Engineer');

    const top = computeRankForXp(4000);
    expect(top.currentRank.title).toBe('Software Architect');
    expect(top.nextRank).toBeNull();
    expect(top.progressPercent).toBe(100);
  });

  it('builds Copy-for-Chat offline critique prompts', () => {
    const prompt = buildSdChatPrompt(
      sampleKnowledge,
      { type: 'knowledge', selectedOptionIds: ['a'] },
      { score: 100, passed: true, summaryExplanation: 'Great job' },
    );
    expect(prompt).toContain('Test Knowledge');
    expect(prompt).toContain('100/100');
    expect(prompt).toContain('PASSED');
  });

  it('validates zero-knowledge lesson tutorial primitives (analogy, glossary, comparisonTable, quickCheck)', () => {
    const lesson = SdLessonDefinitionSchema.parse({
      id: 'w1-test',
      worldId: 'world-1-foundations',
      moduleId: 'm1',
      order: 1,
      title: 'Test Tutorial',
      summary: 'Summary',
      zeroKnowledgeSummary: 'Plain English starter summary.',
      analogy: {
        title: 'Restaurant',
        story: 'Waiters relay orders.',
        mapping: [
          { everyday: 'Customer', engineering: 'Client' },
          { everyday: 'Kitchen', engineering: 'Server' },
        ],
      },
      glossary: [
        { term: 'Client', plainDefinition: 'App making requests', example: 'Chrome browser' },
        { term: 'Server', plainDefinition: 'Program answering requests', example: 'Node API' },
        { term: 'IP', plainDefinition: 'Network address', example: '93.184.216.34' },
        { term: 'Port', plainDefinition: 'Doorway on a server', example: '443 for HTTPS' },
      ],
      difficulty: 'junior',
      estimatedMinutes: 15,
      prerequisites: [],
      skills: ['networking'],
      learningObjectives: ['Understand basics', 'Trace a request'],
      contentVersion: 1,
      xpReward: 50,
      sections: Array.from({ length: 8 }, (_, idx) => ({
        id: `sec-${idx}`,
        heading: `Section ${idx + 1}`,
        kind: 'overview',
        body: 'Clear beginner explanation.',
        paragraphs: ['Paragraph 1', 'Paragraph 2'],
        stepByStep: idx === 0 ? [{ stepTitle: 'Step 1', detail: 'Start here' }] : undefined,
        comparisonTable:
          idx === 1
            ? { caption: 'Compare', columns: ['A', 'B'], rows: [['1', '2'], ['3', '4']] }
            : undefined,
        quickCheck:
          idx === 2
            ? {
                id: 'qc-1',
                question: 'Which runs on the user device?',
                options: ['Client', 'Database'],
                answerIndex: 0,
                explanation: 'The client runs on the user device.',
              }
            : undefined,
      })),
      diagrams: [
        {
          id: 'd1',
          title: 'Simple Flow',
          caption: 'Client to server',
          width: 400,
          height: 150,
          nodes: [
            { id: 'c', label: 'Client', kind: 'client', x: 10, y: 40 },
            { id: 's', label: 'Server', kind: 'server', x: 200, y: 40 },
          ],
          edges: [{ from: 'c', to: 's', label: 'HTTPS' }],
        },
      ],
      practicalExample: {
        title: 'Worked trace',
        scenario: 'User clicks login',
        walkthrough: ['Client sends credentials', 'Server verifies hash'],
        metrics: [{ label: 'Time', value: '20 ms' }],
      },
      assumptionsNote: 'Assumes warm connection.',
      challengeIds: ['c1'],
    });
    expect(lesson.glossary).toHaveLength(4);
    expect(lesson.sections[2]?.quickCheck?.answerIndex).toBe(0);
  });
});
