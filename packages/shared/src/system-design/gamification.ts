import { z } from 'zod';
import {
  SdChallengeSubmissionSchema,
  type SdChallengeDefinition,
  type SdChallengeSubmission,
  type SdEvaluationResult,
} from './challenges.js';
import { SdDifficultySchema, SdSkillDomainSchema, type SdSkillDomain } from './curriculum.js';

export interface SdRankTier {
  id: string;
  title: string;
  minXp: number;
  maxXp: number | null;
  summary: string;
}

export const SD_RANKS: readonly SdRankTier[] = [
  {
    id: 'beginner-engineer',
    title: 'Beginner Engineer',
    minXp: 0,
    maxXp: 299,
    summary: 'Building core client-server, protocol, and latency fundamentals.',
  },
  {
    id: 'backend-developer',
    title: 'Backend Developer',
    minXp: 300,
    maxXp: 799,
    summary: 'Designing scalable stateless APIs, capacity estimates, and data flows.',
  },
  {
    id: 'systems-engineer',
    title: 'Systems Engineer',
    minXp: 800,
    maxXp: 1599,
    summary: 'Diagnosing bottlenecks, failure modes, and multi-tier trade-offs.',
  },
  {
    id: 'distributed-systems-engineer',
    title: 'Distributed Systems Engineer',
    minXp: 1600,
    maxXp: 2799,
    summary: 'Reasoning about consistency, partitioning, async pipelines, and resilience.',
  },
  {
    id: 'software-architect',
    title: 'Software Architect',
    minXp: 2800,
    maxXp: null,
    summary: 'Leading end-to-end architecture, trade-offs, and interview-ready synthesis.',
  },
] as const;

export interface SdRankProgress {
  currentRank: SdRankTier;
  nextRank: SdRankTier | null;
  xpInCurrentTier: number;
  xpNeededForNextTier: number;
  progressPercent: number;
}

export function computeRankForXp(totalXp: number): SdRankProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let currentIndex = 0;
  for (let i = 0; i < SD_RANKS.length; i += 1) {
    const tier = SD_RANKS[i];
    if (tier && safeXp >= tier.minXp) {
      currentIndex = i;
    }
  }

  const currentRank = SD_RANKS[currentIndex] ?? SD_RANKS[0]!;
  const nextRank = SD_RANKS[currentIndex + 1] ?? null;

  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      xpInCurrentTier: safeXp - currentRank.minXp,
      xpNeededForNextTier: 0,
      progressPercent: 100,
    };
  }

  const span = Math.max(1, nextRank.minXp - currentRank.minXp);
  const xpInCurrentTier = safeXp - currentRank.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((xpInCurrentTier / span) * 100)));

  return {
    currentRank,
    nextRank,
    xpInCurrentTier,
    xpNeededForNextTier: Math.max(0, nextRank.minXp - safeXp),
    progressPercent,
  };
}

export interface SdSkillMeta {
  id: SdSkillDomain;
  label: string;
  description: string;
}

export const SD_SKILL_METADATA: readonly SdSkillMeta[] = [
  {
    id: 'networking',
    label: 'Networking & Protocols',
    description: 'DNS, TCP/UDP, TLS, HTTP/1.1–HTTP/3, REST, and RPC transport semantics.',
  },
  {
    id: 'database-design',
    label: 'Database Design',
    description: 'Relational vs. NoSQL modeling, indexing, replication, sharding, and consistency.',
  },
  {
    id: 'caching',
    label: 'Caching & Edge Delivery',
    description: 'Cache-aside, write policies, invalidation, stampede prevention, and CDNs.',
  },
  {
    id: 'scalability',
    label: 'Scalability & Capacity',
    description: 'Capacity math, horizontal scale-out, stateless design, and load balancing.',
  },
  {
    id: 'distributed-systems',
    label: 'Distributed Systems',
    description: 'Queues, event streams, idempotency, sagas, partitioning, and consensus.',
  },
  {
    id: 'reliability',
    label: 'Reliability Engineering',
    description: 'Availability math, SPOF elimination, circuit breakers, retries, and observability.',
  },
  {
    id: 'architecture',
    label: 'Architecture Synthesis',
    description: 'Decomposing requirements into cohesive components and defensible trade-offs.',
  },
  {
    id: 'interview-communication',
    label: 'Interview Communication',
    description: 'Structured justification of assumptions, constraints, and alternatives.',
  },
] as const;

export const SdAchievementDefinitionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  criteriaText: z.string().min(1),
  category: z.enum(['milestone', 'mastery', 'precision', 'resilience']),
  xpBonus: z.number().int().nonnegative(),
});
export type SdAchievementDefinition = z.infer<typeof SdAchievementDefinitionSchema>;

export const SdUserAchievementSchema = SdAchievementDefinitionSchema.extend({
  unlocked: z.boolean(),
  unlockedAt: z.string().nullable(),
});
export type SdUserAchievement = z.infer<typeof SdUserAchievementSchema>;

export const SdSkillProgressSchema = z.object({
  skillId: SdSkillDomainSchema,
  label: z.string(),
  description: z.string(),
  xp: z.number().int().nonnegative(),
  attemptsCount: z.number().int().nonnegative(),
  passedCount: z.number().int().nonnegative(),
  masteryScore: z.number().min(0).max(100),
  updatedAt: z.string().nullable(),
});
export type SdSkillProgress = z.infer<typeof SdSkillProgressSchema>;

export const SdReviewItemSchema = z.object({
  challengeId: z.string(),
  challengeTitle: z.string(),
  challengeType: z.string(),
  lessonId: z.string(),
  lessonTitle: z.string(),
  worldId: z.string(),
  difficulty: SdDifficultySchema,
  repetitions: z.number().int().nonnegative(),
  intervalDays: z.number().nonnegative(),
  easeFactor: z.number(),
  attemptsCount: z.number().int().nonnegative(),
  accuracyRate: z.number().min(0).max(100),
  masteryEstimate: z.number().min(0).max(100),
  lastReviewedAt: z.string().nullable(),
  nextReviewAt: z.string(),
  isDue: z.boolean(),
});
export type SdReviewItem = z.infer<typeof SdReviewItemSchema>;

export const SdUserProfileSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1).max(60),
  targetLevel: SdDifficultySchema,
  dailyGoalMinutes: z.number().int().min(5).max(240),
  totalXp: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SdUserProfile = z.infer<typeof SdUserProfileSchema>;

export const SdUserProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  targetLevel: SdDifficultySchema,
  dailyGoalMinutes: z.number().int().min(5).max(240),
});
export type SdUserProfileUpdate = z.infer<typeof SdUserProfileUpdateSchema>;

export const SdAttemptRecordSchema = z.object({
  id: z.string(),
  userId: z.string(),
  challengeId: z.string(),
  challengeTitle: z.string(),
  challengeType: z.string(),
  score: z.number(),
  maxScore: z.number(),
  passed: z.boolean(),
  xpAwarded: z.number().int().nonnegative(),
  submission: SdChallengeSubmissionSchema,
  createdAt: z.string(),
});
export type SdAttemptRecord = z.infer<typeof SdAttemptRecordSchema>;

export interface SdDashboardResponse {
  profile: SdUserProfile;
  rank: SdRankProgress;
  rankDisclaimer: string;
  curriculumStats: {
    lessonsCompleted: number;
    lessonsTotal: number;
    challengesPassed: number;
    challengesTotal: number;
    dueReviewsCount: number;
    achievementsUnlocked: number;
    achievementsTotal: number;
  };
  skills: SdSkillProgress[];
  dueReviews: SdReviewItem[];
  recentAttempts: SdAttemptRecord[];
  recommendedNext: {
    kind: 'review' | 'lesson' | 'challenge' | 'complete';
    title: string;
    subtitle: string;
    href: string;
  };
}

export function buildSdChatPrompt(
  challenge: Pick<SdChallengeDefinition, 'id' | 'title' | 'type' | 'difficulty' | 'instructions'>,
  submission: SdChallengeSubmission,
  evaluation?: Pick<SdEvaluationResult, 'score' | 'passed' | 'summaryExplanation'>,
): string {
  const lines: string[] = [
    `You are a senior staff backend architect reviewing my System Design challenge solution.`,
    ``,
    `Challenge: ${challenge.title} (${challenge.id})`,
    `Type: ${challenge.type} | Target Level: ${challenge.difficulty}`,
    ``,
    `Prompt:`,
    challenge.instructions,
    ``,
    `My Submitted Answer:`,
    JSON.stringify(submission, null, 2),
  ];

  if (evaluation) {
    lines.push(
      ``,
      `Deterministic Evaluation Result: ${evaluation.score}/100 (${evaluation.passed ? 'PASSED' : 'NEEDS WORK'})`,
      `Summary: ${evaluation.summaryExplanation}`,
    );
  }

  lines.push(
    ``,
    `Please critique my reasoning concisely:`,
    `1. Are my trade-offs and assumptions realistic?`,
    `2. What bottlenecks or failure modes did I miss?`,
    `3. How would you improve my answer for a real backend interview?`,
  );

  return lines.join('\n');
}
