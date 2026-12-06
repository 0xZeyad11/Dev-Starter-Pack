import http from 'node:http';
import { Socket } from 'node:net';
import type { Express } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import type { AiProvider } from '../ai/provider.js';
import { AiReviewService } from '../ai/review-service.js';
import { createDatabase, type DatabaseHandle } from '../db/client.js';
import { PlaygroundRepository } from '../db/repository.js';
import { ExecutionService } from '../execution/execution-service.js';
import { SubprocessExecutionRunner } from '../execution/subprocess-runner.js';
import { STRATEGY_PAYMENT_SOLUTION } from './fixtures/reference-solutions.js';

interface TestResponse {
  status: number;
  body: unknown;
}

/**
 * In-process Express request dispatcher using real Node IncomingMessage/ServerResponse
 * so API integration tests run deterministically without loopback TCP sockets.
 */
async function invokeApp(
  app: Express,
  method: string,
  url: string,
  jsonBody?: unknown,
): Promise<TestResponse> {
  const payload = jsonBody !== undefined ? Buffer.from(JSON.stringify(jsonBody), 'utf8') : null;
  const socket = new Socket();
  const req = new http.IncomingMessage(socket);
  req.method = method.toUpperCase();
  req.url = url;
  req.headers = payload
    ? {
        'content-type': 'application/json',
        'content-length': String(payload.byteLength),
      }
    : {};

  if (payload) {
    req.push(payload);
  }
  req.push(null);

  return new Promise((resolve, reject) => {
    const res = new http.ServerResponse(req);
    const chunks: Buffer[] = [];

    const origWrite = res.write.bind(res);
    res.write = ((chunk: Buffer | string, ...rest: unknown[]) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return (origWrite as (...a: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof res.write;

    const origEnd = res.end.bind(res);
    res.end = ((chunk?: Buffer | string, ...rest: unknown[]) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed: unknown = raw;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        // Keep raw string if not JSON
      }
      resolve({ status: res.statusCode, body: parsed });
      return (origEnd as (...a: unknown[]) => typeof res)(chunk, ...rest);
    }) as typeof res.end;

    (app as unknown as (req: unknown, res: unknown, next: (err?: unknown) => void) => void)(
      req,
      res,
      (err?: unknown) => {
        if (err) reject(err);
      },
    );
  });
}

describe('API, Persistence & AI Review Integration', () => {
  let dbHandle: DatabaseHandle;
  let app: Express;
  let mockProviderBehavior: () => Promise<string>;

  beforeAll(() => {
    dbHandle = createDatabase(':memory:');
    const repo = new PlaygroundRepository(dbHandle.db);
    const executionService = new ExecutionService(new SubprocessExecutionRunner(), 15_000);
    const aiReviewService = new AiReviewService(repo);

    mockProviderBehavior = async () =>
      JSON.stringify({
        summary: 'Clean Strategy Pattern separation.',
        architectureScore: 92,
        strengths: ['PaymentProcessor depends only on PaymentStrategy'],
        issues: [],
        improvements: ['Consider adding currency precision rounding'],
        conceptualMistakes: [],
        suggestedRefactoring: [],
        learningRecommendations: ['Compare Strategy with State pattern'],
      });

    const mockProvider: AiProvider = {
      providerName: 'mock-provider',
      modelName: 'mock-model',
      generateReview: async () => mockProviderBehavior(),
    };

    app = createApp({
      repo,
      executionService,
      aiReviewService,
      resolveAiProvider: () => mockProvider,
    });
  });

  afterAll(() => {
    dbHandle.close();
  });

  it('serves health, patterns, dashboard, and strips hiddenTests from public challenge endpoint', async () => {
    const healthRes = await invokeApp(app, 'GET', '/api/health');
    expect(healthRes.status).toBe(200);
    const health = healthRes.body as { status: string; runner: { mode: string } };
    expect(health.status).toBe('ok');
    expect(health.runner.mode).toBe('subprocess');

    const patternRes = await invokeApp(app, 'GET', '/api/patterns/strategy');
    expect(patternRes.status).toBe(200);
    const patternJson = patternRes.body as { pattern: { id: string } };
    expect(patternJson.pattern.id).toBe('strategy');

    const chRes = await invokeApp(app, 'GET', '/api/challenges/strategy-payment');
    expect(chRes.status).toBe(200);
    const chJson = chRes.body as { challenge: Record<string, unknown> };
    expect('hiddenTests' in chJson.challenge).toBe(false);
    expect(JSON.stringify(chJson)).not.toContain('tx-crypto-1');
  });

  it('rejects path traversal and protected harness file overwrite attempts with 400', async () => {
    const res = await invokeApp(app, 'POST', '/api/challenges/strategy-payment/run', {
      files: [{ path: 'tests/hidden.test.ts', content: 'export const x = 1;' }],
    });
    expect(res.status).toBe(400);

    const traversal = await invokeApp(app, 'PUT', '/api/challenges/strategy-payment/draft', {
      files: [{ path: '../secret.ts', content: 'export const x = 1;' }],
    });
    expect(traversal.status).toBe(400);
  });

  it('persists drafts, notes, run/submit attempts, dashboard stats, and masked AI settings', async () => {
    const notePut = await invokeApp(app, 'PUT', '/api/notes/pattern/strategy', {
      content: 'Prefer composition over inheritance',
    });
    expect(notePut.status).toBe(200);

    const noteGet = await invokeApp(app, 'GET', '/api/notes/pattern/strategy');
    const noteBody = noteGet.body as { note: { content: string } };
    expect(noteBody.note.content).toBe('Prefer composition over inheritance');

    const submitRes = await invokeApp(app, 'POST', '/api/challenges/strategy-payment/submit', {
      files: STRATEGY_PAYMENT_SOLUTION,
    });
    expect(submitRes.status).toBe(200);
    const submitData = submitRes.body as {
      passedAll: boolean;
      overallScore: number;
    };
    expect(submitData.passedAll).toBe(true);
    expect(submitData.overallScore).toBe(100);

    const dashRes = await invokeApp(app, 'GET', '/api/dashboard');
    const dash = dashRes.body as {
      completedChallenges: number;
      streakDays: number;
      totalAttempts: number;
    };
    expect(dash.completedChallenges).toBe(1);
    expect(dash.streakDays).toBe(1);
    expect(dash.totalAttempts).toBe(1);

    const attemptsRes = await invokeApp(app, 'GET', '/api/challenges/strategy-payment/attempts');
    const attemptsJson = attemptsRes.body as { attempts: Array<{ id: string }> };
    expect(attemptsJson.attempts).toHaveLength(1);

    const settingsPut = await invokeApp(app, 'PUT', '/api/settings/ai', {
      provider: 'openai-compatible',
      model: 'gpt-4o-mini',
      apiKey: 'sk-super-secret-value',
    });
    expect(settingsPut.status).toBe(200);
    expect(JSON.stringify(settingsPut.body)).not.toContain('sk-super-secret-value');
    expect((settingsPut.body as { hasApiKey: boolean }).hasApiKey).toBe(true);
  }, 30_000);

  it('validates AI review JSON, handles markdown fences, rejects invalid JSON, and enforces score guardrails', async () => {
    mockProviderBehavior = async () =>
      '```json\n' +
      JSON.stringify({
        summary: 'Well-structured Strategy design.',
        architectureScore: 95,
        strengths: ['Clean interface boundary'],
        issues: [
          {
            title: 'Optional transaction ID collision check',
            severity: 'low',
            classification: 'recommendation',
            explanation: 'Transaction IDs use amount suffix only.',
            whyItMatters: 'Production gateways need unique UUIDs for idempotency.',
          },
        ],
        improvements: ['Use crypto.randomUUID() for transaction IDs'],
        conceptualMistakes: [],
        suggestedRefactoring: [],
        learningRecommendations: ['Try the Strategy Shipping Refactor challenge'],
      }) +
      '\n```';

    const reviewRes = await invokeApp(app, 'POST', '/api/challenges/strategy-payment/review', {});
    expect(reviewRes.status).toBe(200);
    const reviewJson = reviewRes.body as {
      review: { review: { architectureScore: number } };
    };
    expect(reviewJson.review.review.architectureScore).toBe(95);

    mockProviderBehavior = async () =>
      JSON.stringify({
        summary: 'Looks great!',
        architectureScore: 99,
        strengths: [],
        issues: [],
        improvements: [],
        conceptualMistakes: [],
        suggestedRefactoring: [],
        learningRecommendations: [],
      });

    const brokenFiles = STRATEGY_PAYMENT_SOLUTION.map((f) =>
      f.path === 'src/payment-processor.ts'
        ? { path: f.path, content: 'export const broken = ;' }
        : f,
    );
    await invokeApp(app, 'POST', '/api/challenges/strategy-payment/run', {
      files: brokenFiles,
    });

    const cappedRes = await invokeApp(app, 'POST', '/api/challenges/strategy-payment/review', {});
    expect(cappedRes.status).toBe(200);
    const cappedJson = cappedRes.body as {
      review: { review: { architectureScore: number } };
    };
    expect(cappedJson.review.review.architectureScore).toBeLessThanOrEqual(40);

    mockProviderBehavior = async () => 'Not JSON at all';
    const badRes = await invokeApp(app, 'POST', '/api/challenges/strategy-payment/review', {});
    expect(badRes.status).toBe(502);

    // Manual Chat AI review import (no API provider needed) respects guardrails and validates schema
    const importRes = await invokeApp(app, 'POST', '/api/challenges/strategy-payment/review/import', {
      sourceLabel: 'Claude Web Chat',
      rawResponse:
        '```json\n' +
        JSON.stringify({
          summary: 'Imported chat feedback.',
          architectureScore: 95,
          strengths: ['Clean Strategy interface'],
          issues: [],
          improvements: ['Add currency rounding check'],
          conceptualMistakes: [],
          suggestedRefactoring: [],
          learningRecommendations: ['Try Strategy Shipping Refactor'],
        }) +
        '\n```',
    });
    expect(importRes.status).toBe(200);
    const importBody = importRes.body as {
      review: { provider: string; model: string; review: { architectureScore: number } };
    };
    expect(importBody.review.provider).toBe('manual-chat');
    expect(importBody.review.model).toBe('Claude Web Chat');
    expect(importBody.review.review.architectureScore).toBeLessThanOrEqual(40);

    const badImportRes = await invokeApp(app, 'POST', '/api/challenges/strategy-payment/review/import', {
      rawResponse: 'not valid json',
    });
    expect(badImportRes.status).toBe(400);
  }, 30_000);
});
