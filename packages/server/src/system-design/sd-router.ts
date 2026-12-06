import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  getSdChallengeById,
  getSdChallengesForLesson,
  getSdLessonsForWorld,
  getSdLessonById,
  getSdWorldById,
  SD_CHALLENGES,
  SD_WORLDS,
} from '@dp/content';
import {
  SdChallengeSubmissionSchema,
  SdUserProfileUpdateSchema,
  toPublicSdChallenge,
} from '@dp/shared';
import { AiConfigurationError, type AiProvider } from '../ai/provider.js';
import {
  evaluateSdChallenge,
  SubmissionChallengeMismatchError,
} from './challenge-evaluator.js';
import type { SdRepository } from './sd-repository.js';

export interface SdRouterDependencies {
  sdRepo: SdRepository;
  getAiProvider: () => AiProvider;
}

const SdAiFeedbackResponseSchema = z.object({
  summary: z.string().min(1),
  strengths: z.array(z.string().min(1)),
  blindSpots: z.array(z.string().min(1)),
  followUpQuestion: z.string().min(1),
});

export function createSdRouter(deps: SdRouterDependencies): Router {
  const router = Router();

  router.get('/profile', (_req: Request, res: Response) => {
    res.json({ profile: deps.sdRepo.getProfile() });
  });

  router.put('/profile', (req: Request, res: Response) => {
    const input = SdUserProfileUpdateSchema.parse(req.body);
    const profile = deps.sdRepo.updateProfile(input);
    res.json({ profile });
  });

  router.get('/dashboard', (_req: Request, res: Response) => {
    res.json(deps.sdRepo.getDashboard());
  });

  router.get('/worlds', (_req: Request, res: Response) => {
    const lessonProgress = deps.sdRepo.getLessonProgressMap();
    const challengeProgress = deps.sdRepo.getChallengeProgressMap();

    const worlds = SD_WORLDS.map((world) => {
      const worldLessons = getSdLessonsForWorld(world.id);
      const completedLessons = worldLessons.filter(
        (l) => lessonProgress.get(l.id)?.status === 'completed',
      ).length;
      const worldChallenges = SD_CHALLENGES.filter((c) => c.worldId === world.id);
      const passedChallenges = worldChallenges.filter(
        (c) => challengeProgress.get(c.id)?.passed,
      ).length;

      return {
        ...world,
        progress: {
          lessonsCompleted: completedLessons,
          lessonsTotal: worldLessons.length,
          challengesPassed: passedChallenges,
          challengesTotal: worldChallenges.length,
        },
      };
    });

    res.json({ worlds });
  });

  router.get('/worlds/:worldId', (req: Request, res: Response) => {
    const world = getSdWorldById(String(req.params.worldId));
    if (!world) {
      res.status(404).json({ error: 'World not found' });
      return;
    }

    const lessonProgress = deps.sdRepo.getLessonProgressMap();
    const challengeProgress = deps.sdRepo.getChallengeProgressMap();

    const lessons = getSdLessonsForWorld(world.id).map((lesson) => {
      const lessonChallenges = getSdChallengesForLesson(lesson.id);
      const passedCount = lessonChallenges.filter(
        (c) => challengeProgress.get(c.id)?.passed,
      ).length;
      const prog = lessonProgress.get(lesson.id);

      return {
        id: lesson.id,
        worldId: lesson.worldId,
        moduleId: lesson.moduleId,
        order: lesson.order,
        title: lesson.title,
        summary: lesson.summary,
        difficulty: lesson.difficulty,
        estimatedMinutes: lesson.estimatedMinutes,
        prerequisites: lesson.prerequisites,
        skills: lesson.skills,
        xpReward: lesson.xpReward,
        status: prog?.status ?? 'not_started',
        completedAt: prog?.completed_at ?? null,
        challengesPassed: passedCount,
        challengesTotal: lessonChallenges.length,
      };
    });

    const bossChallenge = world.bossChallengeId
      ? getSdChallengeById(world.bossChallengeId)
      : undefined;

    res.json({
      world,
      lessons,
      bossChallenge: bossChallenge
        ? {
            ...toPublicSdChallenge(bossChallenge),
            progress: challengeProgress.get(bossChallenge.id) ?? {
              attempts: 0,
              passed: false,
              bestScore: 0,
            },
          }
        : null,
    });
  });

  router.get('/lessons/:lessonId', (req: Request, res: Response) => {
    const lesson = getSdLessonById(String(req.params.lessonId));
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }

    deps.sdRepo.markLessonVisited(lesson);
    const lessonProgress = deps.sdRepo.getLessonProgressMap();
    const challengeProgress = deps.sdRepo.getChallengeProgressMap();
    const worldLessons = getSdLessonsForWorld(lesson.worldId);
    const currentIndex = worldLessons.findIndex((l) => l.id === lesson.id);
    const previousLesson =
      currentIndex > 0 ? worldLessons[currentIndex - 1] ?? null : null;
    const nextLesson =
      currentIndex >= 0 && currentIndex + 1 < worldLessons.length
        ? worldLessons[currentIndex + 1] ?? null
        : null;

    const challenges = getSdChallengesForLesson(lesson.id).map((ch) => ({
      ...toPublicSdChallenge(ch),
      progress: challengeProgress.get(ch.id) ?? {
        attempts: 0,
        passed: false,
        bestScore: 0,
      },
      recentAttempts: deps.sdRepo.getAttemptsForChallenge(ch.id, 5),
    }));

    const prog = lessonProgress.get(lesson.id);
    res.json({
      lesson,
      status: prog?.status ?? 'in_progress',
      completedAt: prog?.completed_at ?? null,
      challenges,
      previousLesson: previousLesson ? { id: previousLesson.id, title: previousLesson.title } : null,
      nextLesson: nextLesson ? { id: nextLesson.id, title: nextLesson.title } : null,
    });
  });

  router.post('/lessons/:lessonId/complete', (req: Request, res: Response) => {
    const lesson = getSdLessonById(String(req.params.lessonId));
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }

    const result = deps.sdRepo.completeLesson(lesson);
    res.json(result);
  });

  router.get('/challenges/:challengeId', (req: Request, res: Response) => {
    const challenge = getSdChallengeById(String(req.params.challengeId));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }

    const challengeProgress = deps.sdRepo.getChallengeProgressMap();
    res.json({
      challenge: toPublicSdChallenge(challenge),
      progress: challengeProgress.get(challenge.id) ?? {
        attempts: 0,
        passed: false,
        bestScore: 0,
      },
      attempts: deps.sdRepo.getAttemptsForChallenge(challenge.id, 10),
    });
  });

  router.post('/challenges/:challengeId/submit', (req: Request, res: Response, next: NextFunction) => {
    try {
      const challenge = getSdChallengeById(String(req.params.challengeId));
      if (!challenge) {
        res.status(404).json({ error: 'Challenge not found' });
        return;
      }

      const submission = SdChallengeSubmissionSchema.parse(req.body);
      const evaluation = evaluateSdChallenge(challenge, submission);
      const result = deps.sdRepo.submitChallengeAttempt({
        challenge,
        submission,
        evaluation,
      });

      res.json({ evaluation: result });
    } catch (err) {
      if (err instanceof SubmissionChallengeMismatchError) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  });

  router.get('/challenges/:challengeId/attempts', (req: Request, res: Response) => {
    const challenge = getSdChallengeById(String(req.params.challengeId));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    res.json({ attempts: deps.sdRepo.getAttemptsForChallenge(challenge.id, 20) });
  });

  router.post(
    '/challenges/:challengeId/ai-feedback',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const challenge = getSdChallengeById(String(req.params.challengeId));
        if (!challenge) {
          res.status(404).json({ error: 'Challenge not found' });
          return;
        }
        const submission = SdChallengeSubmissionSchema.parse(req.body);
        const evaluation = evaluateSdChallenge(challenge, submission);
        const provider = deps.getAiProvider();

        const systemPrompt =
          'You are a senior staff software architect giving concise, constructive System Design feedback. Respond ONLY with valid JSON matching {"summary": string, "strengths": string[], "blindSpots": string[], "followUpQuestion": string}. Never override deterministic rubric scores.';
        const userPrompt = [
          `Challenge: ${challenge.title}`,
          `Instructions: ${challenge.instructions}`,
          `Learner submission: ${JSON.stringify(submission)}`,
          `Deterministic score: ${evaluation.score}/100 (${evaluation.passed ? 'passed' : 'needs work'})`,
          `Provide 2-3 strengths, 2-3 blind spots or trade-offs to deepen, and 1 interview follow-up question.`,
        ].join('\n\n');

        const raw = await provider.generateReview(systemPrompt, userPrompt);

        const parsed = SdAiFeedbackResponseSchema.parse(JSON.parse(raw));
        res.json({ feedback: parsed, deterministicScore: evaluation.score });
      } catch (err) {
        if (err instanceof AiConfigurationError) {
          res.status(400).json({ error: err.message, code: 'AI_NOT_CONFIGURED' });
          return;
        }
        next(err);
      }
    },
  );

  router.get('/reviews', (_req: Request, res: Response) => {
    const reviews = deps.sdRepo.getReviews();
    res.json({
      reviews,
      dueCount: reviews.filter((r) => r.isDue).length,
    });
  });

  router.get('/skills', (_req: Request, res: Response) => {
    res.json({ skills: deps.sdRepo.getSkills() });
  });

  router.get('/achievements', (_req: Request, res: Response) => {
    res.json({ achievements: deps.sdRepo.getAchievements() });
  });

  return router;
}
