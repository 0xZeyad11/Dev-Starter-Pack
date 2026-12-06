import type {
  AiReviewRecord,
  AiSettingsInput,
  AiSettingsPublic,
  ArchitecturalValidationResult,
  AttemptRecord,
  ChallengeFile,
  ChallengeProgress,
  ChallengeSummary,
  DashboardStats,
  EditorDraft,
  ExecutionResult,
  LearnerNote,
  PatternDocumentation,
  PublicChallenge,
  RunnerMode,
  SupportedLanguage,
} from '@dp/shared';

export interface HealthResponse {
  status: string;
  database: string;
  runner: {
    mode: RunnerMode;
    available: boolean;
    message: string;
  };
  ai: AiSettingsPublic;
}

export interface ChallengeWithProgress extends ChallengeSummary {
  progress?: ChallengeProgress;
}

export interface PatternWithChallenges extends PatternDocumentation {
  challenges: ChallengeWithProgress[];
}

export interface ChallengeDetailResponse {
  challenge: PublicChallenge;
  pattern: PatternDocumentation | null;
  progress: ChallengeProgress | null;
  draft: EditorDraft | null;
  draftsByLanguage?: Partial<Record<SupportedLanguage, EditorDraft | null>>;
  note: LearnerNote;
}

export interface EvaluationResponse {
  attempt: AttemptRecord;
  executionResult: ExecutionResult;
  validationResult: ArchitecturalValidationResult;
  overallScore: number;
  passedAll: boolean;
  progress: ChallengeProgress | null;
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

export const api = {
  getHealth: () => requestJson<HealthResponse>('/api/health'),
  getDashboard: () => requestJson<DashboardStats>('/api/dashboard'),
  getPatterns: () => requestJson<{ patterns: PatternWithChallenges[] }>('/api/patterns'),
  getPattern: (id: string) =>
    requestJson<{
      pattern: PatternDocumentation;
      challenges: ChallengeWithProgress[];
      note: LearnerNote;
    }>(`/api/patterns/${encodeURIComponent(id)}`),
  getChallenges: () => requestJson<{ challenges: ChallengeWithProgress[] }>('/api/challenges'),
  getChallenge: (id: string, language: SupportedLanguage = 'typescript') =>
    requestJson<ChallengeDetailResponse>(
      `/api/challenges/${encodeURIComponent(id)}?language=${language}`,
    ),
  runChallenge: (
    id: string,
    files: ChallengeFile[],
    language: SupportedLanguage = 'typescript',
  ) =>
    requestJson<EvaluationResponse>(`/api/challenges/${encodeURIComponent(id)}/run`, {
      method: 'POST',
      body: JSON.stringify({ files, language }),
    }),
  submitChallenge: (
    id: string,
    files: ChallengeFile[],
    language: SupportedLanguage = 'typescript',
  ) =>
    requestJson<EvaluationResponse>(`/api/challenges/${encodeURIComponent(id)}/submit`, {
      method: 'POST',
      body: JSON.stringify({ files, language }),
    }),
  getAttempts: (id: string) =>
    requestJson<{ attempts: AttemptRecord[] }>(`/api/challenges/${encodeURIComponent(id)}/attempts`),
  saveDraft: (
    id: string,
    files: ChallengeFile[],
    language: SupportedLanguage = 'typescript',
  ) =>
    requestJson<{ draft: EditorDraft }>(`/api/challenges/${encodeURIComponent(id)}/draft`, {
      method: 'PUT',
      body: JSON.stringify({ files, language }),
    }),
  resetDraft: (id: string, language: SupportedLanguage = 'typescript') =>
    requestJson<{ reset: boolean; language?: SupportedLanguage; starterFiles: ChallengeFile[] }>(
      `/api/challenges/${encodeURIComponent(id)}/draft?language=${language}`,
      { method: 'DELETE' },
    ),
  requestAiReview: (
    id: string,
    files?: ChallengeFile[],
    language: SupportedLanguage = 'typescript',
  ) =>
    requestJson<{ review: AiReviewRecord }>(`/api/challenges/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      body: JSON.stringify(files ? { files, language } : { language }),
    }),
  importAiReview: (
    id: string,
    input: {
      rawResponse: string;
      sourceLabel?: string;
      files?: ChallengeFile[];
      language?: SupportedLanguage;
    },
  ) =>
    requestJson<{ review: AiReviewRecord }>(
      `/api/challenges/${encodeURIComponent(id)}/review/import`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    ),
  getAiReviews: (id: string) =>
    requestJson<{ reviews: AiReviewRecord[] }>(`/api/challenges/${encodeURIComponent(id)}/reviews`),
  saveNote: (targetType: 'pattern' | 'challenge', targetId: string, content: string) =>
    requestJson<{ note: LearnerNote }>(
      `/api/notes/${targetType}/${encodeURIComponent(targetId)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ content }),
      },
    ),
  getAiSettings: () => requestJson<AiSettingsPublic>('/api/settings/ai'),
  saveAiSettings: (input: AiSettingsInput) =>
    requestJson<AiSettingsPublic>('/api/settings/ai', {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
};
