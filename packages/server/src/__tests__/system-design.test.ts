import http from 'node:http';
import { Socket } from 'node:net';
import type { Express } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getSdChallengeById, SD_LESSONS } from '@dp/content';
import type { SdDashboardResponse, SdEvaluationResult } from '@dp/shared';
import { createApp } from '../app.js';
import type { AiProvider } from '../ai/provider.js';
import { AiReviewService } from '../ai/review-service.js';
import { createDatabase, type DatabaseHandle } from '../db/client.js';
import { applyMigrations } from '../db/migrations.js';
import { PlaygroundRepository } from '../db/repository.js';
import { ExecutionService } from '../execution/execution-service.js';
import { SubprocessExecutionRunner } from '../execution/subprocess-runner.js';
import { evaluateSdChallenge } from '../system-design/challenge-evaluator.js';
import { determineChallengeXp } from '../system-design/gamification-service.js';
import { SdRepository } from '../system-design/sd-repository.js';
import { computeNextReviewSchedule } from '../system-design/spaced-repetition.js';

interface TestResponse {
  status: number;
  body: unknown;
}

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

  if (payload) req.push(payload);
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

describe('System Design domain unit tests', () => {
  it('evaluates knowledge, scenario, capacity-estimation, failure-investigation, and tradeoff challenges', () => {
    const knowledge = getSdChallengeById('w1-c1-dns-lifecycle')!;
    const kPass = evaluateSdChallenge(knowledge, {
      type: 'knowledge',
      selectedOptionIds: ['opt-dns-first', 'opt-keepalive'],
    });
    expect(kPass.passed).toBe(true);
    expect(kPass.score).toBe(100);

    const kFail = evaluateSdChallenge(knowledge, {
      type: 'knowledge',
      selectedOptionIds: ['opt-long-ttl'],
    });
    expect(kFail.passed).toBe(false);

    const scenario = getSdChallengeById('w1-c2-client-trust-scenario')!;
    const sPass = evaluateSdChallenge(scenario, {
      type: 'scenario',
      selectedOptionIds: ['opt-server-truth'],
      reasoning:
        'Clients are untrusted, so the server must verify the token and read authoritative prices from the database.',
    });
    expect(sPass.passed).toBe(true);
    expect(sPass.score).toBe(100);

    const est = getSdChallengeById('w1-c6-qps-bandwidth-estimation')!;
    const ePass = evaluateSdChallenge(est, {
      type: 'capacity-estimation',
      answers: [
        { questionId: 'q-avg-rps', value: 110, unit: 'req/s' }, // within 15% of 115.7
        { questionId: 'q-peak-rps', value: 345, unit: 'req/s' },
        { questionId: 'q-egress-mbps', value: 28, unit: 'Mbps' },
      ],
    });
    expect(ePass.passed).toBe(true);
    expect(ePass.score).toBe(100);

    const eWrongUnit = evaluateSdChallenge(est, {
      type: 'capacity-estimation',
      answers: [
        { questionId: 'q-avg-rps', value: 115.7, unit: 'req/min' },
        { questionId: 'q-peak-rps', value: 347.2, unit: 'req/s' },
        { questionId: 'q-egress-mbps', value: 27.8, unit: 'MB/s' },
      ],
    });
    expect(eWrongUnit.passed).toBe(false);
    expect(eWrongUnit.score).toBe(33);

    const failure = getSdChallengeById('w1-c7-stateless-session-failure')!;
    const fPass = evaluateSdChallenge(failure, {
      type: 'failure-investigation',
      rootCauseId: 'rc-inmemory-sessions',
      mitigationId: 'mit-redis-sessions',
    });
    expect(fPass.passed).toBe(true);
    expect(fPass.score).toBe(100);

    const tradeoff = getSdChallengeById('w1-boss-10k-api')!;
    const tPass = evaluateSdChallenge(tradeoff, {
      type: 'tradeoff',
      selectedApproachId: 'boss-modular-ha',
      justification:
        'Terminate HTTPS TLS at the load balancer, run stateless horizontal API replicas with Redis sessions, use Multi-AZ Postgres standby for 99.9% availability, and keep a modular monolith because 50 peak RPS makes microservices overkill.',
    });
    expect(tPass.passed).toBe(true);
    expect(tPass.score).toBe(100);
    expect(tPass.rubricMatches?.every((m) => m.matched)).toBe(true);
  });

  it('computes SM-2 spaced repetition intervals and guards against instant mastery', () => {
    const t0 = new Date('2026-12-01T12:00:00.000Z');
    const failed = computeNextReviewSchedule({
      previous: null,
      score: 25,
      passed: false,
      now: t0,
    });
    expect(failed.reviewStatus).toBe('due-immediately');
    expect(failed.intervalDays).toBe(0);
    expect(failed.nextReviewAt).toBe(t0.toISOString());

    const pass1 = computeNextReviewSchedule({
      previous: null,
      score: 100,
      passed: true,
      now: t0,
    });
    expect(pass1.intervalDays).toBe(1);
    expect(pass1.reviewStatus).toBe('scheduled');
    expect(pass1.masteryEstimate).toBeLessThan(100);

    const pass2 = computeNextReviewSchedule({
      previous: pass1,
      score: 100,
      passed: true,
      now: t0,
    });
    expect(pass2.intervalDays).toBe(3);

    const pass3 = computeNextReviewSchedule({
      previous: pass2,
      score: 100,
      passed: true,
      now: t0,
    });
    expect(pass3.intervalDays).toBeGreaterThanOrEqual(4);
    expect(pass3.reviewStatus).toBe('mastered');
    expect(pass3.masteryEstimate).toBe(100);
  });

  it('prevents XP farming on repeated non-due passes', () => {
    const ch = getSdChallengeById('w1-c1-dns-lifecycle')!;
    const first = determineChallengeXp({
      challenge: ch,
      passed: true,
      alreadyPassedBefore: false,
      wasDueReview: false,
    });
    expect(first.xpAwarded).toBe(ch.xpReward);

    const repeat = determineChallengeXp({
      challenge: ch,
      passed: true,
      alreadyPassedBefore: true,
      wasDueReview: false,
    });
    expect(repeat.xpAwarded).toBe(0);

    const dueReview = determineChallengeXp({
      challenge: ch,
      passed: true,
      alreadyPassedBefore: true,
      wasDueReview: true,
    });
    expect(dueReview.xpAwarded).toBe(15);
  });
});

describe('System Design API & persistence integration', () => {
  let dbHandle: DatabaseHandle;
  let app: Express;
  let sdRepo: SdRepository;

  beforeAll(() => {
    dbHandle = createDatabase(':memory:');
    // Verify migrations are idempotent
    const secondRun = applyMigrations(dbHandle.db);
    expect(secondRun).toEqual([]);

    const repo = new PlaygroundRepository(dbHandle.db);
    sdRepo = new SdRepository(dbHandle.db);
    const executionService = new ExecutionService(new SubprocessExecutionRunner(), 5000);
    const aiReviewService = new AiReviewService(repo);
    const mockProvider: AiProvider = {
      providerName: 'ollama',
      modelName: 'mock-sd',
      generateReview: async () =>
        JSON.stringify({
          summary: 'Solid architecture reasoning.',
          strengths: ['Clearly identified stateless API scaling.'],
          blindSpots: ['Consider database connection pool limits under bursts.'],
          followUpQuestion: 'What happens if Redis briefly restarts during peak load?',
        }),
    };

    app = createApp({
      repo,
      sdRepo,
      executionService,
      aiReviewService,
      resolveAiProvider: () => mockProvider,
    });
  });

  afterAll(() => {
    dbHandle.close();
  });

  it('preserves existing Design Patterns endpoints alongside /api/sd', async () => {
    const patternsRes = await invokeApp(app, 'GET', '/api/patterns');
    expect(patternsRes.status).toBe(200);
    const body = patternsRes.body as { patterns: unknown[] };
    expect(body.patterns).toHaveLength(22);
  });

  it('runs the full World 1 learner loop: profile, lessons, challenges, anti-farming XP, spaced repetition, and achievements', async () => {
    // 1. Update profile
    const profRes = await invokeApp(app, 'PUT', '/api/sd/profile', {
      displayName: 'Zeyad',
      targetLevel: 'senior',
      dailyGoalMinutes: 45,
    });
    expect(profRes.status).toBe(200);
    expect((profRes.body as { profile: { displayName: string } }).profile.displayName).toBe('Zeyad');

    // 2. Fetch worlds and enter World 1
    const worldsRes = await invokeApp(app, 'GET', '/api/sd/worlds');
    expect(worldsRes.status).toBe(200);
    expect((worldsRes.body as { worlds: unknown[] }).worlds).toHaveLength(7);

    const w1Res = await invokeApp(app, 'GET', '/api/sd/worlds/world-1-foundations');
    expect(w1Res.status).toBe(200);
    expect((w1Res.body as { lessons: unknown[] }).lessons).toHaveLength(8);

    // 3. Open lesson and complete it once (awards XP + first-lesson achievement), second complete awards 0 XP
    const lessonRes = await invokeApp(app, 'GET', '/api/sd/lessons/w1-client-server');
    expect(lessonRes.status).toBe(200);
    const lessonBody = lessonRes.body as {
      challenges: Array<Record<string, unknown>>;
      previousLesson: { id: string } | null;
      nextLesson: { id: string } | null;
    };
    expect(lessonBody.previousLesson?.id).toBe('w1-what-is-system-design');
    expect(lessonBody.nextLesson?.id).toBe('w1-dns-fundamentals');
    expect(JSON.stringify(lessonBody.challenges)).not.toContain('correctOptionIds');

    const comp1 = await invokeApp(app, 'POST', '/api/sd/lessons/w1-client-server/complete');
    expect(comp1.status).toBe(200);
    const comp1Body = comp1.body as {
      xpAwarded: number;
      newlyUnlockedAchievements: Array<{ id: string }>;
    };
    expect(comp1Body.xpAwarded).toBe(50);
    expect(comp1Body.newlyUnlockedAchievements.some((a) => a.id === 'first-lesson')).toBe(true);

    const comp2 = await invokeApp(app, 'POST', '/api/sd/lessons/w1-client-server/complete');
    expect((comp2.body as { xpAwarded: number }).xpAwarded).toBe(0);

    // 4. Fail a challenge -> 0 XP and due immediately in spaced repetition
    const failRes = await invokeApp(app, 'POST', '/api/sd/challenges/w1-c1-dns-lifecycle/submit', {
      type: 'knowledge',
      selectedOptionIds: ['opt-long-ttl'],
    });
    expect(failRes.status).toBe(200);
    const failEval = (failRes.body as { evaluation: SdEvaluationResult }).evaluation;
    expect(failEval.passed).toBe(false);
    expect(failEval.xpAwarded).toBe(0);
    expect(failEval.reviewStatus).toBe('due-immediately');

    const reviewsAfterFail = await invokeApp(app, 'GET', '/api/sd/reviews');
    expect((reviewsAfterFail.body as { dueCount: number }).dueCount).toBe(1);

    // 5. Pass the challenge -> awards XP + unlocks first-challenge
    const passRes = await invokeApp(app, 'POST', '/api/sd/challenges/w1-c1-dns-lifecycle/submit', {
      type: 'knowledge',
      selectedOptionIds: ['opt-dns-first', 'opt-keepalive'],
    });
    expect(passRes.status).toBe(200);
    const passEval = (passRes.body as { evaluation: SdEvaluationResult }).evaluation;
    expect(passEval.passed).toBe(true);
    expect(passEval.xpAwarded).toBe(40);
    expect(passEval.newlyUnlockedAchievements.some((a) => a.id === 'first-challenge')).toBe(true);

    // 6. Immediate resubmit awards 0 XP (anti-farming)
    const spamRes = await invokeApp(app, 'POST', '/api/sd/challenges/w1-c1-dns-lifecycle/submit', {
      type: 'knowledge',
      selectedOptionIds: ['opt-dns-first', 'opt-keepalive'],
    });
    expect((spamRes.body as { evaluation: SdEvaluationResult }).evaluation.xpAwarded).toBe(0);

    // 7. Backdate next_review_at to simulate a due review -> passing grants +15 XP & review-disciplined
    dbHandle.db
      .prepare(`UPDATE sd_review_schedule SET next_review_at = '2020-01-01T00:00:00.000Z' WHERE challenge_id = 'w1-c1-dns-lifecycle'`)
      .run();
    const duePassRes = await invokeApp(app, 'POST', '/api/sd/challenges/w1-c1-dns-lifecycle/submit', {
      type: 'knowledge',
      selectedOptionIds: ['opt-dns-first', 'opt-keepalive'],
    });
    const dueEval = (duePassRes.body as { evaluation: SdEvaluationResult }).evaluation;
    expect(dueEval.xpAwarded).toBe(15);
    expect(dueEval.newlyUnlockedAchievements.some((a) => a.id === 'review-disciplined')).toBe(true);

    // 8. Complete remaining World 1 lessons and Boss Challenge -> unlocks world-1-architect
    for (const lesson of SD_LESSONS) {
      await invokeApp(app, 'POST', `/api/sd/lessons/${lesson.id}/complete`);
    }
    const bossRes = await invokeApp(app, 'POST', '/api/sd/challenges/w1-boss-10k-api/submit', {
      type: 'tradeoff',
      selectedApproachId: 'boss-modular-ha',
      justification:
        'HTTPS TLS load balancer, stateless API replicas with Redis sessions, Multi-AZ Postgres standby + connection pool to handle 50 RPS without microservice overkill.',
    });
    const bossEval = (bossRes.body as { evaluation: SdEvaluationResult }).evaluation;
    expect(bossEval.passed).toBe(true);
    expect(bossEval.newlyUnlockedAchievements.some((a) => a.id === 'world-1-architect')).toBe(true);

    // 9. Optional AI feedback endpoint works cleanly
    const aiRes = await invokeApp(app, 'POST', '/api/sd/challenges/w1-boss-10k-api/ai-feedback', {
      type: 'tradeoff',
      selectedApproachId: 'boss-modular-ha',
      justification: 'Stateless multi-AZ monolith behind LB with Redis and Multi-AZ Postgres.',
    });
    expect(aiRes.status).toBe(200);
    expect((aiRes.body as { feedback: { summary: string } }).feedback.summary).toContain('Solid');

    // 10. Dashboard reflects total progress
    const dashRes = await invokeApp(app, 'GET', '/api/sd/dashboard');
    expect(dashRes.status).toBe(200);
    const dash = dashRes.body as SdDashboardResponse;
    expect(dash.curriculumStats.lessonsCompleted).toBe(8);
    expect(dash.curriculumStats.challengesPassed).toBeGreaterThanOrEqual(2);
    expect(dash.profile.totalXp).toBeGreaterThan(300);
    expect(dash.rank.currentRank.title).not.toBe('Beginner Engineer');
  });
});
