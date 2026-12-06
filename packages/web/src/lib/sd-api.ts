import type {
  SdAttemptRecord,
  SdChallengeSubmission,
  SdDashboardResponse,
  SdEvaluationResult,
  SdLessonDefinition,
  SdPublicChallenge,
  SdReviewItem,
  SdSkillProgress,
  SdUnlockedAchievementBadge,
  SdUserAchievement,
  SdUserProfile,
  SdUserProfileUpdate,
  SdWorldDefinition,
} from '@dp/shared';

export interface SdWorldWithProgress extends SdWorldDefinition {
  progress: {
    lessonsCompleted: number;
    lessonsTotal: number;
    challengesPassed: number;
    challengesTotal: number;
  };
}

export interface SdWorldLessonSummary {
  id: string;
  worldId: string;
  moduleId: string;
  order: number;
  title: string;
  summary: string;
  difficulty: 'junior' | 'mid' | 'senior';
  estimatedMinutes: number;
  prerequisites: string[];
  skills: string[];
  xpReward: number;
  status: 'not_started' | 'in_progress' | 'completed';
  completedAt: string | null;
  challengesPassed: number;
  challengesTotal: number;
}

export type SdPublicChallengeWithProgress = SdPublicChallenge & {
  progress: {
    attempts: number;
    passed: boolean;
    bestScore: number;
  };
  recentAttempts?: SdAttemptRecord[];
};

export interface SdWorldDetailResponse {
  world: SdWorldDefinition;
  lessons: SdWorldLessonSummary[];
  bossChallenge: SdPublicChallengeWithProgress | null;
}

export interface SdLessonDetailResponse {
  lesson: SdLessonDefinition;
  status: 'not_started' | 'in_progress' | 'completed';
  completedAt: string | null;
  challenges: SdPublicChallengeWithProgress[];
  previousLesson?: { id: string; title: string } | null;
  nextLesson: { id: string; title: string } | null;
}

export interface SdLessonCompleteResponse {
  lessonId: string;
  status: 'completed';
  xpAwarded: number;
  totalXp: number;
  newlyUnlockedAchievements: SdUnlockedAchievementBadge[];
}

export interface SdAiFeedback {
  summary: string;
  strengths: string[];
  blindSpots: string[];
  followUpQuestion: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const sdApi = {
  getProfile: () => requestJson<{ profile: SdUserProfile }>('/api/sd/profile'),
  updateProfile: (input: SdUserProfileUpdate) =>
    requestJson<{ profile: SdUserProfile }>('/api/sd/profile', {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  getDashboard: () => requestJson<SdDashboardResponse>('/api/sd/dashboard'),
  getWorlds: () => requestJson<{ worlds: SdWorldWithProgress[] }>('/api/sd/worlds'),
  getWorld: (worldId: string) =>
    requestJson<SdWorldDetailResponse>(`/api/sd/worlds/${encodeURIComponent(worldId)}`),
  getLesson: (lessonId: string) =>
    requestJson<SdLessonDetailResponse>(`/api/sd/lessons/${encodeURIComponent(lessonId)}`),
  completeLesson: (lessonId: string) =>
    requestJson<SdLessonCompleteResponse>(`/api/sd/lessons/${encodeURIComponent(lessonId)}/complete`, {
      method: 'POST',
    }),
  getChallenge: (challengeId: string) =>
    requestJson<{
      challenge: SdPublicChallenge;
      progress: { attempts: number; passed: boolean; bestScore: number };
      attempts: SdAttemptRecord[];
    }>(`/api/sd/challenges/${encodeURIComponent(challengeId)}`),
  submitChallenge: (challengeId: string, submission: SdChallengeSubmission) =>
    requestJson<{ evaluation: SdEvaluationResult }>(
      `/api/sd/challenges/${encodeURIComponent(challengeId)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify(submission),
      },
    ),
  requestAiFeedback: (challengeId: string, submission: SdChallengeSubmission) =>
    requestJson<{ feedback: SdAiFeedback; deterministicScore: number }>(
      `/api/sd/challenges/${encodeURIComponent(challengeId)}/ai-feedback`,
      {
        method: 'POST',
        body: JSON.stringify(submission),
      },
    ),
  getReviews: () =>
    requestJson<{ reviews: SdReviewItem[]; dueCount: number }>('/api/sd/reviews'),
  getSkills: () => requestJson<{ skills: SdSkillProgress[] }>('/api/sd/skills'),
  getAchievements: () =>
    requestJson<{ achievements: SdUserAchievement[] }>('/api/sd/achievements'),
};
