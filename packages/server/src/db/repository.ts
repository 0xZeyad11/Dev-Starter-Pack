import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { ALL_CHALLENGES, ALL_PATTERNS } from '@dp/content';
import type {
  ActivityDay,
  AiReviewRecord,
  AiReviewResponse,
  AiSettingsInput,
  AiSettingsPublic,
  ArchitecturalValidationResult,
  AttemptRecord,
  CategoryProgress,
  ChallengeFile,
  ChallengeProgress,
  DashboardStats,
  EditorDraft,
  ExecutionResult,
  LearnerNote,
  PatternCategory,
  RecentAttemptSummary,
  SupportedLanguage,
} from '@dp/shared';

export interface StoredAiSettings extends AiSettingsInput {
  apiKey?: string;
}

interface AttemptRow {
  id: string;
  challenge_id: string;
  mode: 'run' | 'submit';
  files_json: string;
  compilation_success: number;
  visible_passed: number;
  visible_total: number;
  hidden_passed: number;
  hidden_total: number;
  structural_score: number;
  overall_score: number;
  passed_all: number;
  execution_result_json: string;
  validation_result_json: string;
  language?: string;
  created_at: string;
}

interface AiReviewRow {
  id: string;
  attempt_id: string | null;
  challenge_id: string;
  provider: string;
  model: string;
  review_json: string;
  architecture_score: number;
  created_at: string;
}

interface DraftRow {
  challenge_id: string;
  language?: string;
  files_json: string;
  updated_at: string;
}

interface NoteRow {
  id: string;
  target_type: 'pattern' | 'challenge';
  target_id: string;
  content: string;
  updated_at: string;
}

interface SettingRow {
  key: string;
  value_json: string;
  updated_at: string;
}

const AI_SETTINGS_KEY = 'ai_provider_config';

export class PlaygroundRepository {
  constructor(private readonly db: DatabaseSync) {}

  getDatabase(): DatabaseSync {
    return this.db;
  }

  saveAttempt(input: {
    challengeId: string;
    mode: 'run' | 'submit';
    language?: SupportedLanguage;
    files: ChallengeFile[];
    executionResult: ExecutionResult;
    validationResult: ArchitecturalValidationResult;
    overallScore: number;
    passedAll: boolean;
    createdAt?: string;
  }): AttemptRecord {
    const id = crypto.randomUUID();
    const createdAt = input.createdAt ?? new Date().toISOString();
    const language: SupportedLanguage = input.language ?? input.executionResult.language ?? 'typescript';
    const hiddenPassed = input.executionResult.hidden?.passed ?? 0;
    const hiddenTotal = input.executionResult.hidden?.total ?? 0;

    this.db
      .prepare(
        `INSERT INTO attempts (
          id, challenge_id, mode, language, files_json, compilation_success,
          visible_passed, visible_total, hidden_passed, hidden_total,
          structural_score, overall_score, passed_all,
          execution_result_json, validation_result_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.challengeId,
        input.mode,
        language,
        JSON.stringify(input.files),
        input.executionResult.compilationSuccess ? 1 : 0,
        input.executionResult.visible.passed,
        input.executionResult.visible.total,
        hiddenPassed,
        hiddenTotal,
        input.validationResult.score,
        input.overallScore,
        input.passedAll ? 1 : 0,
        JSON.stringify(input.executionResult),
        JSON.stringify(input.validationResult),
        createdAt,
      );

    return {
      id,
      challengeId: input.challengeId,
      mode: input.mode,
      language,
      files: input.files,
      compilationSuccess: input.executionResult.compilationSuccess,
      visiblePassed: input.executionResult.visible.passed,
      visibleTotal: input.executionResult.visible.total,
      hiddenPassed,
      hiddenTotal,
      structuralScore: input.validationResult.score,
      overallScore: input.overallScore,
      passedAll: input.passedAll,
      executionResult: input.executionResult,
      validationResult: input.validationResult,
      createdAt,
    };
  }

  getAttemptsForChallenge(challengeId: string, limit = 25): AttemptRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM attempts WHERE challenge_id = ? ORDER BY created_at DESC LIMIT ?`,
      )
      .all(challengeId, limit) as unknown as AttemptRow[];

    return rows.map((row) => ({
      id: row.id,
      challengeId: row.challenge_id,
      mode: row.mode,
      language: row.language === 'cpp' ? 'cpp' : 'typescript',
      files: JSON.parse(row.files_json) as ChallengeFile[],
      compilationSuccess: row.compilation_success === 1,
      visiblePassed: row.visible_passed,
      visibleTotal: row.visible_total,
      hiddenPassed: row.hidden_passed,
      hiddenTotal: row.hidden_total,
      structuralScore: row.structural_score,
      overallScore: row.overall_score,
      passedAll: row.passed_all === 1,
      executionResult: JSON.parse(row.execution_result_json) as ExecutionResult,
      validationResult: JSON.parse(row.validation_result_json) as ArchitecturalValidationResult,
      createdAt: row.created_at,
    }));
  }

  getLatestAttemptForChallenge(challengeId: string): AttemptRecord | null {
    return this.getAttemptsForChallenge(challengeId, 1)[0] ?? null;
  }

  getChallengeProgressMap(): Map<string, ChallengeProgress> {
    const allRows = this.db
      .prepare(`SELECT * FROM attempts ORDER BY created_at DESC`)
      .all() as unknown as AttemptRow[];

    const map = new Map<string, ChallengeProgress>();
    for (const challenge of ALL_CHALLENGES) {
      map.set(challenge.id, {
        challengeId: challenge.id,
        status: 'not_started',
        bestScore: 0,
        attemptCount: 0,
        lastAttemptAt: null,
      });
    }

    for (const row of allRows) {
      const current = map.get(row.challenge_id) ?? {
        challengeId: row.challenge_id,
        status: 'not_started' as const,
        bestScore: 0,
        attemptCount: 0,
        lastAttemptAt: null,
      };
      current.attemptCount += 1;
      if (row.overall_score > current.bestScore) {
        current.bestScore = row.overall_score;
      }
      if (!current.lastAttemptAt || row.created_at > current.lastAttemptAt) {
        current.lastAttemptAt = row.created_at;
      }
      if (row.mode === 'submit' && row.passed_all === 1) {
        current.status = 'completed';
      } else if (current.status !== 'completed') {
        current.status = 'in_progress';
      }
      map.set(row.challenge_id, current);
    }

    return map;
  }

  getDashboardStats(now = new Date()): DashboardStats {
    const allRows = this.db
      .prepare(`SELECT * FROM attempts ORDER BY created_at DESC`)
      .all() as unknown as AttemptRow[];

    const progressMap = this.getChallengeProgressMap();
    const challengeLookup = new Map(ALL_CHALLENGES.map((c) => [c.id, c]));

    const completedChallenges = Array.from(progressMap.values()).filter(
      (p) => p.status === 'completed',
    ).length;
    const totalChallenges = ALL_CHALLENGES.length;
    const overallProgressPercent =
      totalChallenges > 0 ? Math.round((completedChallenges / totalChallenges) * 100) : 0;

    const categories: PatternCategory[] = ['creational', 'structural', 'behavioral'];
    const categoryProgress: CategoryProgress[] = categories.map((category) => {
      const catChallenges = ALL_CHALLENGES.filter((c) => c.category === category);
      const catPatterns = ALL_PATTERNS.filter((p) => p.category === category);
      const completed = catChallenges.filter(
        (c) => progressMap.get(c.id)?.status === 'completed',
      ).length;
      const total = catChallenges.length;
      return {
        category,
        completedChallenges: completed,
        totalChallenges: total,
        totalPatterns: catPatterns.length,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    });

    const recentlyAttempted: RecentAttemptSummary[] = allRows.slice(0, 8).flatMap((row) => {
      const ch = challengeLookup.get(row.challenge_id);
      if (!ch) return [];
      return [
        {
          attemptId: row.id,
          challengeId: row.challenge_id,
          challengeTitle: ch.title,
          patternId: ch.patternId,
          difficulty: ch.difficulty,
          mode: row.mode,
          language: row.language === 'cpp' ? 'cpp' : 'typescript',
          overallScore: row.overall_score,
          passedAll: row.passed_all === 1,
          createdAt: row.created_at,
        },
      ];
    });

    const awaitingImprovement = ALL_CHALLENGES.flatMap((ch) => {
      const progress = progressMap.get(ch.id);
      if (!progress || progress.attemptCount === 0) return [];
      if (progress.status === 'completed' && progress.bestScore >= 85) return [];
      return [
        {
          challengeId: ch.id,
          title: ch.title,
          patternId: ch.patternId,
          difficulty: ch.difficulty,
          bestScore: progress.bestScore,
          lastAttemptAt: progress.lastAttemptAt ?? '',
        },
      ];
    });

    const dailyMap = new Map<string, { attempts: number; completions: number }>();
    for (const row of allRows) {
      const day = row.created_at.slice(0, 10);
      const existing = dailyMap.get(day) ?? { attempts: 0, completions: 0 };
      existing.attempts += 1;
      if (row.mode === 'submit' && row.passed_all === 1) existing.completions += 1;
      dailyMap.set(day, existing);
    }

    const activityHistory: ActivityDay[] = [];
    for (let offset = 29; offset >= 0; offset -= 1) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - offset);
      const dateStr = d.toISOString().slice(0, 10);
      const stats = dailyMap.get(dateStr) ?? { attempts: 0, completions: 0 };
      activityHistory.push({
        date: dateStr,
        attempts: stats.attempts,
        completions: stats.completions,
      });
    }

    let streakDays = 0;
    const todayStr = now.toISOString().slice(0, 10);
    const yesterday = new Date(now);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    let cursor = dailyMap.has(todayStr)
      ? new Date(now)
      : dailyMap.has(yesterdayStr)
        ? yesterday
        : null;

    while (cursor) {
      const key = cursor.toISOString().slice(0, 10);
      if (!dailyMap.has(key)) break;
      streakDays += 1;
      cursor = new Date(cursor);
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    return {
      completedChallenges,
      totalChallenges,
      totalAttempts: allRows.length,
      overallProgressPercent,
      streakDays,
      categoryProgress,
      recentlyAttempted,
      awaitingImprovement,
      activityHistory,
    };
  }

  getDraft(challengeId: string, language: SupportedLanguage = 'typescript'): EditorDraft | null {
    const row = this.db
      .prepare(`SELECT * FROM challenge_drafts WHERE challenge_id = ? AND language = ?`)
      .get(challengeId, language) as unknown as DraftRow | undefined;
    if (row) {
      return {
        challengeId: row.challenge_id,
        language,
        files: JSON.parse(row.files_json) as ChallengeFile[],
        updatedAt: row.updated_at,
      };
    }

    if (language === 'typescript') {
      const legacyRow = this.db
        .prepare(`SELECT * FROM drafts WHERE challenge_id = ?`)
        .get(challengeId) as unknown as DraftRow | undefined;
      if (legacyRow) {
        return {
          challengeId: legacyRow.challenge_id,
          language: 'typescript',
          files: JSON.parse(legacyRow.files_json) as ChallengeFile[],
          updatedAt: legacyRow.updated_at,
        };
      }
    }

    return null;
  }

  saveDraft(
    challengeId: string,
    files: ChallengeFile[],
    language: SupportedLanguage = 'typescript',
  ): EditorDraft {
    const updatedAt = new Date().toISOString();
    const filesJson = JSON.stringify(files);
    this.db
      .prepare(
        `INSERT INTO challenge_drafts (challenge_id, language, files_json, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(challenge_id, language) DO UPDATE SET
           files_json = excluded.files_json,
           updated_at = excluded.updated_at`,
      )
      .run(challengeId, language, filesJson, updatedAt);

    return { challengeId, language, files, updatedAt };
  }

  deleteDraft(challengeId: string, language: SupportedLanguage = 'typescript'): void {
    this.db
      .prepare(`DELETE FROM challenge_drafts WHERE challenge_id = ? AND language = ?`)
      .run(challengeId, language);
    if (language === 'typescript') {
      this.db.prepare(`DELETE FROM drafts WHERE challenge_id = ?`).run(challengeId);
    }
  }

  getNote(targetType: 'pattern' | 'challenge', targetId: string): LearnerNote {
    const row = this.db
      .prepare(`SELECT * FROM notes WHERE target_type = ? AND target_id = ?`)
      .get(targetType, targetId) as unknown as NoteRow | undefined;

    return {
      targetType,
      targetId,
      content: row?.content ?? '',
      updatedAt: row?.updated_at ?? null,
    };
  }

  saveNote(targetType: 'pattern' | 'challenge', targetId: string, content: string): LearnerNote {
    const updatedAt = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO notes (id, target_type, target_id, content, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(target_type, target_id) DO UPDATE SET
           content = excluded.content,
           updated_at = excluded.updated_at`,
      )
      .run(crypto.randomUUID(), targetType, targetId, content, updatedAt);

    return { targetType, targetId, content, updatedAt };
  }

  saveAiReview(input: {
    attemptId: string | null;
    challengeId: string;
    provider: string;
    model: string;
    review: AiReviewResponse;
  }): AiReviewRecord {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO ai_reviews (
          id, attempt_id, challenge_id, provider, model, review_json, architecture_score, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.attemptId,
        input.challengeId,
        input.provider,
        input.model,
        JSON.stringify(input.review),
        input.review.architectureScore,
        createdAt,
      );

    return {
      id,
      attemptId: input.attemptId,
      challengeId: input.challengeId,
      provider: input.provider,
      model: input.model,
      review: input.review,
      createdAt,
    };
  }

  getAiReviewsForChallenge(challengeId: string, limit = 15): AiReviewRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM ai_reviews WHERE challenge_id = ? ORDER BY created_at DESC LIMIT ?`,
      )
      .all(challengeId, limit) as unknown as AiReviewRow[];

    return rows.map((row) => ({
      id: row.id,
      attemptId: row.attempt_id,
      challengeId: row.challenge_id,
      provider: row.provider,
      model: row.model,
      review: JSON.parse(row.review_json) as AiReviewResponse,
      createdAt: row.created_at,
    }));
  }

  getStoredAiSettings(): StoredAiSettings | null {
    const row = this.db
      .prepare(`SELECT * FROM settings WHERE key = ?`)
      .get(AI_SETTINGS_KEY) as unknown as SettingRow | undefined;
    if (!row) return null;
    return JSON.parse(row.value_json) as StoredAiSettings;
  }

  saveAiSettings(input: AiSettingsInput): AiSettingsPublic {
    const existing = this.getStoredAiSettings();
    const merged: StoredAiSettings = {
      provider: input.provider,
      baseUrl: input.baseUrl?.trim() || undefined,
      model: input.model.trim(),
      apiKey:
        input.apiKey !== undefined
          ? input.apiKey.trim() || undefined
          : existing?.provider === input.provider
            ? existing.apiKey
            : undefined,
    };

    const updatedAt = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO settings (key, value_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET
           value_json = excluded.value_json,
           updated_at = excluded.updated_at`,
      )
      .run(AI_SETTINGS_KEY, JSON.stringify(merged), updatedAt);

    return {
      configured: true,
      provider: merged.provider,
      baseUrl: merged.baseUrl ?? null,
      model: merged.model,
      hasApiKey: Boolean(merged.apiKey),
    };
  }
}
