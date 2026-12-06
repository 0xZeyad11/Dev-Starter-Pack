import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SdDashboardResponse, SdEvaluationResult, SdReviewItem } from '@dp/shared';
import { AppShell } from '../components/layout/AppShell';
import { ChallengeWorkspace } from '../components/sd/ChallengeWorkspace';
import { api } from '../lib/api';
import { createAppQueryClient } from '../lib/query-client';
import { sdApi, type SdPublicChallengeWithProgress } from '../lib/sd-api';
import { SdLessonPage } from '../pages/sd/SdLessonPage';
import { SdReviewPage } from '../pages/sd/SdReviewPage';
import { useTrackStore } from '../stores/track-store';

function renderWithProviders(ui: ReactNode, initialPath = '/') {
  const client = createAppQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const mockDashboard: SdDashboardResponse = {
  profile: {
    id: 'local-learner',
    displayName: 'Local Architect',
    targetLevel: 'mid',
    dailyGoalMinutes: 30,
    totalXp: 120,
    createdAt: '2026-12-06T00:00:00.000Z',
    updatedAt: '2026-12-06T00:00:00.000Z',
  },
  rank: {
    currentRank: {
      id: 'beginner-engineer',
      title: 'Beginner Engineer',
      minXp: 0,
      maxXp: 299,
      summary: 'Fundamentals',
    },
    nextRank: {
      id: 'backend-developer',
      title: 'Backend Developer',
      minXp: 300,
      maxXp: 799,
      summary: 'Scalable APIs',
    },
    xpInCurrentTier: 120,
    xpNeededForNextTier: 180,
    progressPercent: 40,
  },
  rankDisclaimer: 'Educational progression rank.',
  curriculumStats: {
    lessonsCompleted: 1,
    lessonsTotal: 5,
    challengesPassed: 1,
    challengesTotal: 11,
    dueReviewsCount: 1,
    achievementsUnlocked: 2,
    achievementsTotal: 8,
  },
  skills: [],
  dueReviews: [],
  recentAttempts: [],
  recommendedNext: {
    kind: 'lesson',
    title: 'Lesson 2',
    subtitle: 'Continue',
    href: '/sd/lessons/w1-http-fundamentals',
  },
};

describe('System Design frontend components', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useTrackStore.setState({ track: 'design-patterns' });
    vi.spyOn(api, 'getHealth').mockResolvedValue({
      status: 'ok',
      database: 'sqlite',
      runner: { mode: 'subprocess', available: true, message: 'ok' },
      ai: {
        provider: 'ollama',
        model: 'qwen',
        baseUrl: '',
        hasApiKey: false,
        configured: false,
      },
    });
    vi.spyOn(sdApi, 'getDashboard').mockResolvedValue(mockDashboard);
  });

  it('toggles AppShell navigation between Design Patterns and System Design tracks', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/" element={<AppShell><div>DP Home</div></AppShell>} />
        <Route path="/sd" element={<AppShell><div>SD Home</div></AppShell>} />
      </Routes>,
      '/',
    );

    expect(screen.getByText('CoreCraft')).toBeInTheDocument();
    expect(screen.getByAltText('CoreCraft logo')).toHaveAttribute('src', '/corecraft-logo.png');
    expect(screen.getByText('Patterns')).toBeInTheDocument();
    expect(screen.getByText('Challenges')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'System Design' }));

    await waitFor(() => {
      expect(screen.getByText('SD Home')).toBeInTheDocument();
    });
    expect(screen.getByText('Learning Map')).toBeInTheDocument();
    expect(screen.getByText('Skills & Badges')).toBeInTheDocument();
    expect(screen.getByText('120 XP')).toBeInTheDocument();
  });

  it('submits a knowledge challenge and displays XP & breakdown feedback', async () => {
    const user = userEvent.setup();
    const knowledgeChallenge: SdPublicChallengeWithProgress = {
      id: 'w1-c1-dns-lifecycle',
      worldId: 'world-1-foundations',
      lessonId: 'w1-client-server',
      type: 'knowledge',
      title: 'Request Lifecycle & DNS Caching',
      difficulty: 'junior',
      skills: ['networking'],
      learningObjectives: ['Understand DNS ordering'],
      instructions: 'Select the accurate statement.',
      hints: ['DNS happens before TCP SYN.'],
      xpReward: 40,
      passingScore: 100,
      isBoss: false,
      contentVersion: 1,
      multiSelect: false,
      options: [
        { id: 'opt-dns-first', label: 'DNS runs before TCP socket connect.' },
        { id: 'opt-wrong', label: 'TLS runs before DNS.' },
      ],
      progress: { attempts: 0, passed: false, bestScore: 0 },
    };

    const evalResult: SdEvaluationResult = {
      attemptId: 'att-1',
      challengeId: 'w1-c1-dns-lifecycle',
      challengeType: 'knowledge',
      passed: true,
      score: 100,
      maxScore: 100,
      summaryExplanation: 'DNS resolves the IP prior to TCP SYN.',
      itemBreakdown: [
        {
          id: 'opt-dns-first',
          label: 'DNS runs before TCP socket connect.',
          correct: true,
          userAnswer: 'Selected',
          expectedSummary: 'Should be selected',
          explanation: 'Correct.',
        },
      ],
      xpAwarded: 40,
      xpReason: 'First pass mastery reward (+40 XP).',
      newlyUnlockedAchievements: [],
      skillDeltas: [{ skill: 'networking', xpDelta: 40, newMastery: 67 }],
      nextReviewAt: '2026-12-07T00:00:00.000Z',
      reviewStatus: 'scheduled',
    };

    const submitSpy = vi
      .spyOn(sdApi, 'submitChallenge')
      .mockResolvedValue({ evaluation: evalResult });

    renderWithProviders(<ChallengeWorkspace challenge={knowledgeChallenge} />);

    await user.click(screen.getByLabelText('DNS runs before TCP socket connect.'));
    await user.click(screen.getByRole('button', { name: /Submit Answer/i }));

    await waitFor(() => {
      expect(screen.getByText(/Challenge Passed: 100%/i)).toBeInTheDocument();
    });
    expect(submitSpy).toHaveBeenCalledWith('w1-c1-dns-lifecycle', {
      type: 'knowledge',
      selectedOptionIds: ['opt-dns-first'],
    });
    expect(screen.getByText(/First pass mastery reward \(\+40 XP\)\./)).toBeInTheDocument();
    expect(screen.getByText(/DNS resolves the IP prior to TCP SYN\./)).toBeInTheDocument();
  });

  it('renders capacity-estimation units and submits numeric answers', async () => {
    const user = userEvent.setup();
    const estChallenge: SdPublicChallengeWithProgress = {
      id: 'w1-c6-qps-bandwidth-estimation',
      worldId: 'world-1-foundations',
      lessonId: 'w1-latency-throughput',
      type: 'capacity-estimation',
      title: 'API Traffic & Bandwidth Sizing',
      difficulty: 'mid',
      skills: ['scalability'],
      learningObjectives: ['Estimate RPS'],
      instructions: 'Estimate average RPS.',
      hints: ['Divide by 86,400'],
      xpReward: 75,
      passingScore: 67,
      isBoss: false,
      contentVersion: 1,
      scenarioContext: '10M requests/day',
      assumptions: ['86,400 sec/day'],
      questions: [
        {
          id: 'q-avg-rps',
          label: 'Average Requests Per Second',
          unit: 'req/s',
          hint: '10M / 86,400',
        },
      ],
      progress: { attempts: 0, passed: false, bestScore: 0 },
    };

    const submitSpy = vi.spyOn(sdApi, 'submitChallenge').mockResolvedValue({
      evaluation: {
        attemptId: 'att-2',
        challengeId: 'w1-c6-qps-bandwidth-estimation',
        challengeType: 'capacity-estimation',
        passed: true,
        score: 100,
        maxScore: 100,
        summaryExplanation: 'Accurate sizing.',
        itemBreakdown: [
          {
            id: 'q-avg-rps',
            label: 'Average Requests Per Second',
            correct: true,
            userAnswer: '115 req/s',
            expectedSummary: '115.7 req/s (±15%)',
            explanation: '10,000,000 / 86,400 = 115.7 req/s',
          },
        ],
        xpAwarded: 75,
        xpReason: 'First pass mastery reward (+75 XP).',
        newlyUnlockedAchievements: [],
        skillDeltas: [],
        nextReviewAt: '2026-12-07T00:00:00.000Z',
        reviewStatus: 'scheduled',
      },
    });

    renderWithProviders(<ChallengeWorkspace challenge={estChallenge} />);

    expect(screen.getByText('req/s')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Average Requests Per Second'), '115');
    await user.click(screen.getByRole('button', { name: /Submit Answer/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith('w1-c6-qps-bandwidth-estimation', {
        type: 'capacity-estimation',
        answers: [{ questionId: 'q-avg-rps', value: 115, unit: 'req/s' }],
      });
    });
    expect(screen.getByText(/10,000,000 \/ 86,400 = 115\.7 req\/s/)).toBeInTheDocument();
  });

  it('displays due spaced-repetition reviews and opens inline review session', async () => {
    const user = userEvent.setup();
    const dueItem: SdReviewItem = {
      challengeId: 'w1-c1-dns-lifecycle',
      challengeTitle: 'Request Lifecycle & DNS Caching',
      challengeType: 'knowledge',
      lessonId: 'w1-client-server',
      lessonTitle: 'Client-Server Architecture & Request Lifecycle',
      worldId: 'world-1-foundations',
      difficulty: 'junior',
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.3,
      attemptsCount: 1,
      accuracyRate: 0,
      masteryEstimate: 0,
      lastReviewedAt: '2026-12-06T10:00:00.000Z',
      nextReviewAt: '2026-12-06T10:00:00.000Z',
      isDue: true,
    };

    vi.spyOn(sdApi, 'getReviews').mockResolvedValue({
      reviews: [dueItem],
      dueCount: 1,
    });
    vi.spyOn(sdApi, 'getChallenge').mockResolvedValue({
      challenge: {
        id: 'w1-c1-dns-lifecycle',
        worldId: 'world-1-foundations',
        lessonId: 'w1-client-server',
        type: 'knowledge',
        title: 'Request Lifecycle & DNS Caching',
        difficulty: 'junior',
        skills: ['networking'],
        learningObjectives: ['Understand DNS'],
        instructions: 'Pick the right answer.',
        hints: [],
        xpReward: 40,
        passingScore: 100,
        isBoss: false,
        contentVersion: 1,
        multiSelect: false,
        options: [{ id: 'a', label: 'Option A' }, { id: 'b', label: 'Option B' }],
      },
      progress: { attempts: 1, passed: false, bestScore: 0 },
      attempts: [],
    });

    renderWithProviders(<SdReviewPage />);

    await waitFor(() => {
      expect(screen.getByText('Due Now (1)')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Review Now' }));

    await waitFor(() => {
      expect(screen.getByText('Active Review Session')).toBeInTheDocument();
    });
    expect(screen.getByText('Option A')).toBeInTheDocument();
  });

  it('renders SdLessonPage zero-knowledge analogy, glossary, step-by-step guide, comparison table, and interactive QuickCheck', async () => {
    const user = userEvent.setup();
    vi.spyOn(sdApi, 'getLesson').mockResolvedValue({
      lesson: {
        id: 'w1-what-is-system-design',
        worldId: 'world-1-foundations',
        moduleId: 'w1-m0-foundations',
        order: 1,
        title: 'What Is System Design?',
        summary: 'Beginner overview.',
        zeroKnowledgeSummary: 'Plain-English summary for complete beginners.',
        analogy: {
          title: 'Neighborhood Bakery',
          story: 'One oven vs many ovens.',
          mapping: [
            { everyday: 'Customer', engineering: 'Client' },
            { everyday: 'Ledger', engineering: 'Database' },
          ],
        },
        glossary: [
          { term: 'Client', plainDefinition: 'User app', example: 'Browser' },
          { term: 'Server', plainDefinition: 'Backend program', example: 'Node API' },
          { term: 'Database', plainDefinition: 'Durable storage', example: 'PostgreSQL' },
          { term: 'Trade-off', plainDefinition: 'Balanced choice', example: 'Cost vs speed' },
        ],
        difficulty: 'junior',
        estimatedMinutes: 20,
        prerequisites: [],
        skills: ['architecture'],
        learningObjectives: ['Learn blocks', 'Read diagrams'],
        contentVersion: 2,
        xpReward: 50,
        sections: [
          {
            id: 'overview',
            heading: '1. Core Concepts',
            kind: 'overview',
            body: 'Introductory explanation.',
            paragraphs: ['Second beginner paragraph.'],
            stepByStep: [{ stepTitle: 'Step One', detail: 'Start with the client.' }],
            comparisonTable: {
              caption: 'Blocks Table',
              columns: ['Part', 'Job'],
              rows: [
                ['Client', 'UI'],
                ['Database', 'Persistence'],
              ],
            },
            quickCheck: {
              id: 'qc-test',
              question: 'Where does durable truth live?',
              options: ['Browser RAM', 'Database'],
              answerIndex: 1,
              explanation: 'Databases persist data on durable disk.',
            },
          },
          ...Array.from({ length: 7 }, (_, i) => ({
            id: `s-${i}`,
            heading: `Section ${i + 2}`,
            kind: 'why-it-exists' as const,
            body: 'Detail',
          })),
        ],
        diagrams: [
          {
            id: 'd1',
            title: 'Starter Diagram',
            caption: 'Client to server',
            width: 400,
            height: 140,
            nodes: [
              { id: 'c', label: 'Client', kind: 'client', x: 10, y: 30 },
              { id: 's', label: 'Server', kind: 'server', x: 200, y: 30 },
            ],
            edges: [{ from: 'c', to: 's' }],
          },
        ],
        practicalExample: {
          title: 'Notes App',
          scenario: '10 to 10k students',
          walkthrough: ['Start simple', 'Add LB + replica'],
          metrics: [{ label: 'Users', value: '10k' }],
        },
        assumptionsNote: 'Assumes starter model.',
        challengeIds: ['w1-c0a-sd-building-blocks'],
      },
      status: 'in_progress',
      completedAt: null,
      challenges: [],
      previousLesson: null,
      nextLesson: { id: 'w1-client-server', title: 'Client-Server Architecture' },
    });

    renderWithProviders(
      <Routes>
        <Route path="/sd/lessons/:lessonId" element={<SdLessonPage />} />
      </Routes>,
      '/sd/lessons/w1-what-is-system-design',
    );

    await waitFor(() => {
      expect(screen.getByText(/Real-World Analogy: Neighborhood Bakery/)).toBeInTheDocument();
    });
    expect(screen.getByText('Plain-English summary for complete beginners.')).toBeInTheDocument();
    expect(screen.getByText('Key Terms Glossary (Plain English)')).toBeInTheDocument();
    expect(screen.getByText('Blocks Table')).toBeInTheDocument();
    expect(screen.getByText('Step One')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /B\.\s*Database/i }));
    expect(screen.getByText(/Databases persist data on durable disk\./)).toBeInTheDocument();
  });

  it('opens and closes accessible mobile navigation menu via Menu button and Escape', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/sd" element={<AppShell><div>SD Content</div></AppShell>} />
      </Routes>,
      '/sd',
    );

    const menuBtn = screen.getByRole('button', { name: /Menu/i });
    expect(menuBtn).toHaveAttribute('aria-expanded', 'false');

    await user.click(menuBtn);
    expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
  });
});
