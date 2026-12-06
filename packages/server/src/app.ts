import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  ALL_CHALLENGES,
  ALL_PATTERNS,
  getChallengeById,
  getPatternById,
  toChallengeSummary,
  toPublicChallenge,
} from '@dp/content';
import {
  AiSettingsInputSchema,
  FileValidationError,
  SupportedLanguageSchema,
  validateSubmittedFiles,
  type ChallengeFile,
  type SupportedLanguage,
} from '@dp/shared';
import type { PlaygroundRepository } from './db/repository.js';
import type { ExecutionService } from './execution/execution-service.js';
import { validateArchitecture } from './evaluation/architectural-validator.js';
import {
  AiConfigurationError,
  createAiProvider,
  resolveAiSettings,
  toPublicAiSettings,
  type AiProvider,
} from './ai/provider.js';
import { AiReviewService, AiReviewValidationError } from './ai/review-service.js';
import { SdRepository } from './system-design/sd-repository.js';
import { createSdRouter } from './system-design/sd-router.js';

export interface AppDependencies {
  repo: PlaygroundRepository;
  sdRepo?: SdRepository;
  executionService: ExecutionService;
  aiReviewService: AiReviewService;
  resolveAiProvider?: () => AiProvider;
  getAiPublicSettings?: () => ReturnType<typeof toPublicAiSettings>;
}

const FilesBodySchema = z.object({
  files: z.array(
    z.object({
      path: z.string(),
      content: z.string(),
    }),
  ),
  language: SupportedLanguageSchema.optional().default('typescript'),
});

const ReviewBodySchema = z.object({
  files: z
    .array(
      z.object({
        path: z.string(),
        content: z.string(),
      }),
    )
    .optional(),
  attemptId: z.string().optional(),
  language: SupportedLanguageSchema.optional().default('typescript'),
});

const ImportReviewBodySchema = z.object({
  rawResponse: z.string().min(1, 'AI review JSON response is required.'),
  sourceLabel: z.string().max(80).optional(),
  files: z
    .array(
      z.object({
        path: z.string(),
        content: z.string(),
      }),
    )
    .optional(),
  language: SupportedLanguageSchema.optional().default('typescript'),
});

function parseQueryLanguage(raw: unknown): SupportedLanguage {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return 'typescript';
  }
  return SupportedLanguageSchema.parse(raw);
}

const NoteBodySchema = z.object({
  content: z.string().max(50_000),
});

export function createApp(deps: AppDependencies) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  const getAiPublic =
    deps.getAiPublicSettings ??
    (() => toPublicAiSettings(resolveAiSettings(deps.repo, process.env)));

  const getAiProvider =
    deps.resolveAiProvider ??
    (() => createAiProvider(resolveAiSettings(deps.repo, process.env)));

  app.get('/api/health', async (_req: Request, res: Response) => {
    const runner = await deps.executionService.getHealth();
    res.json({
      status: 'ok',
      database: 'sqlite',
      runner,
      ai: getAiPublic(),
    });
  });

  app.get('/api/dashboard', (_req: Request, res: Response) => {
    res.json(deps.repo.getDashboardStats());
  });

  app.get('/api/patterns', (_req: Request, res: Response) => {
    const progressMap = deps.repo.getChallengeProgressMap();
    const patterns = ALL_PATTERNS.map((pattern) => {
      const challenges = ALL_CHALLENGES.filter((c) => c.patternId === pattern.id).map((c) => ({
        ...toChallengeSummary(c),
        progress: progressMap.get(c.id),
      }));
      return {
        ...pattern,
        challenges,
      };
    });
    res.json({ patterns });
  });

  app.get('/api/patterns/:id', (req: Request, res: Response) => {
    const pattern = getPatternById(String(req.params.id));
    if (!pattern) {
      res.status(404).json({ error: 'Pattern not found' });
      return;
    }
    const progressMap = deps.repo.getChallengeProgressMap();
    const challenges = ALL_CHALLENGES.filter((c) => c.patternId === pattern.id).map((c) => ({
      ...toChallengeSummary(c),
      progress: progressMap.get(c.id),
    }));
    const note = deps.repo.getNote('pattern', pattern.id);
    res.json({ pattern, challenges, note });
  });

  app.get('/api/challenges', (_req: Request, res: Response) => {
    const progressMap = deps.repo.getChallengeProgressMap();
    const challenges = ALL_CHALLENGES.map((c) => ({
      ...toChallengeSummary(c),
      progress: progressMap.get(c.id),
    }));
    res.json({ challenges });
  });

  app.get('/api/challenges/:id', (req: Request, res: Response) => {
    const challenge = getChallengeById(String(req.params.id));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    const language = parseQueryLanguage(req.query.language);
    const progressMap = deps.repo.getChallengeProgressMap();
    const draft = deps.repo.getDraft(challenge.id, language);
    const draftsByLanguage = {
      typescript: deps.repo.getDraft(challenge.id, 'typescript'),
      cpp: deps.repo.getDraft(challenge.id, 'cpp'),
    };
    const note = deps.repo.getNote('challenge', challenge.id);
    const pattern = getPatternById(challenge.patternId);

    res.json({
      challenge: toPublicChallenge(challenge),
      pattern: pattern ?? null,
      progress: progressMap.get(challenge.id) ?? null,
      draft,
      draftsByLanguage,
      note,
    });
  });

  const handleEvaluate = async (
    req: Request,
    res: Response,
    mode: 'run' | 'submit',
  ): Promise<void> => {
    const challenge = getChallengeById(String(req.params.id));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }

    const bodyParsed = FilesBodySchema.parse(req.body);
    const language = bodyParsed.language;
    if (language === 'cpp' && !challenge.cpp) {
      res.status(400).json({ error: 'C++ is not supported for this challenge.' });
      return;
    }
    const safeFiles = validateSubmittedFiles(bodyParsed.files);

    deps.repo.saveDraft(challenge.id, safeFiles, language);

    const outcome = await deps.executionService.evaluate(challenge, safeFiles, mode, language);
    const attempt = deps.repo.saveAttempt({
      challengeId: challenge.id,
      mode,
      language,
      files: safeFiles,
      executionResult: outcome.executionResult,
      validationResult: outcome.validationResult,
      overallScore: outcome.overallScore,
      passedAll: outcome.passedAll,
    });

    const progressMap = deps.repo.getChallengeProgressMap();
    res.json({
      attempt,
      executionResult: outcome.executionResult,
      validationResult: outcome.validationResult,
      overallScore: outcome.overallScore,
      passedAll: outcome.passedAll,
      progress: progressMap.get(challenge.id) ?? null,
    });
  };

  app.post('/api/challenges/:id/run', (req, res, next) => {
    handleEvaluate(req, res, 'run').catch(next);
  });

  app.post('/api/challenges/:id/submit', (req, res, next) => {
    handleEvaluate(req, res, 'submit').catch(next);
  });

  app.get('/api/challenges/:id/attempts', (req: Request, res: Response) => {
    const challenge = getChallengeById(String(req.params.id));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    res.json({ attempts: deps.repo.getAttemptsForChallenge(challenge.id) });
  });

  app.get('/api/challenges/:id/draft', (req: Request, res: Response) => {
    const challenge = getChallengeById(String(req.params.id));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    const language = parseQueryLanguage(req.query.language);
    res.json({ draft: deps.repo.getDraft(challenge.id, language) });
  });

  app.put('/api/challenges/:id/draft', (req: Request, res: Response) => {
    const challenge = getChallengeById(String(req.params.id));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    const body = FilesBodySchema.parse(req.body);
    const safeFiles = validateSubmittedFiles(body.files);
    const draft = deps.repo.saveDraft(challenge.id, safeFiles, body.language);
    res.json({ draft });
  });

  app.delete('/api/challenges/:id/draft', (req: Request, res: Response) => {
    const challenge = getChallengeById(String(req.params.id));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    const language = parseQueryLanguage(req.query.language);
    deps.repo.deleteDraft(challenge.id, language);
    const starterFiles =
      language === 'cpp' && challenge.cpp ? challenge.cpp.starterFiles : challenge.starterFiles;
    res.json({ reset: true, language, starterFiles });
  });

  const resolveReviewContext = (
    challengeId: string,
    submittedFiles?: ChallengeFile[],
    language: SupportedLanguage = 'typescript',
  ) => {
    const challenge = getChallengeById(challengeId);
    if (!challenge) return null;

    const latestAttempt =
      deps.repo
        .getAttemptsForChallenge(challenge.id, 25)
        .find((a) => (a.language ?? 'typescript') === language) ?? null;

    let filesToReview: ChallengeFile[];
    if (submittedFiles && submittedFiles.length > 0) {
      filesToReview = validateSubmittedFiles(submittedFiles);
    } else if (latestAttempt) {
      filesToReview = latestAttempt.files;
    } else {
      filesToReview =
        language === 'cpp' && challenge.cpp ? challenge.cpp.starterFiles : challenge.starterFiles;
    }

    const validationResult =
      latestAttempt && !submittedFiles
        ? latestAttempt.validationResult
        : validateArchitecture(challenge, filesToReview, language);

    const executionResult =
      latestAttempt &&
      JSON.stringify(latestAttempt.files) === JSON.stringify(filesToReview)
        ? latestAttempt.executionResult
        : null;

    return {
      challenge,
      language,
      filesToReview,
      validationResult,
      executionResult,
      attemptId: executionResult && latestAttempt ? latestAttempt.id : null,
    };
  };

  app.post('/api/challenges/:id/review', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = ReviewBodySchema.parse(req.body ?? {});
      const ctx = resolveReviewContext(String(req.params.id), body.files, body.language);
      if (!ctx) {
        res.status(404).json({ error: 'Challenge not found' });
        return;
      }

      const provider = getAiProvider();
      const record = await deps.aiReviewService.generateAndSaveReview({
        provider,
        challenge: ctx.challenge,
        files: ctx.filesToReview,
        executionResult: ctx.executionResult,
        validationResult: ctx.validationResult,
        attemptId: ctx.attemptId,
        language: ctx.language,
      });

      res.json({ review: record });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/challenges/:id/review/import', (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = ImportReviewBodySchema.parse(req.body ?? {});
      const ctx = resolveReviewContext(String(req.params.id), body.files, body.language);
      if (!ctx) {
        res.status(404).json({ error: 'Challenge not found' });
        return;
      }

      const record = deps.aiReviewService.saveImportedReview({
        rawResponse: body.rawResponse,
        sourceLabel: body.sourceLabel,
        challenge: ctx.challenge,
        executionResult: ctx.executionResult,
        validationResult: ctx.validationResult,
        attemptId: ctx.attemptId,
      });

      res.json({ review: record });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/challenges/:id/reviews', (req: Request, res: Response) => {
    const challenge = getChallengeById(String(req.params.id));
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    res.json({ reviews: deps.repo.getAiReviewsForChallenge(challenge.id) });
  });

  app.get('/api/notes/:targetType/:targetId', (req: Request, res: Response) => {
    const targetType = String(req.params.targetType);
    if (targetType !== 'pattern' && targetType !== 'challenge') {
      res.status(400).json({ error: 'Invalid note targetType' });
      return;
    }
    res.json({ note: deps.repo.getNote(targetType, String(req.params.targetId)) });
  });

  app.put('/api/notes/:targetType/:targetId', (req: Request, res: Response) => {
    const targetType = String(req.params.targetType);
    if (targetType !== 'pattern' && targetType !== 'challenge') {
      res.status(400).json({ error: 'Invalid note targetType' });
      return;
    }
    const body = NoteBodySchema.parse(req.body);
    const note = deps.repo.saveNote(targetType, String(req.params.targetId), body.content);
    res.json({ note });
  });

  app.get('/api/settings/ai', (_req: Request, res: Response) => {
    res.json(getAiPublic());
  });

  app.put('/api/settings/ai', (req: Request, res: Response) => {
    const input = AiSettingsInputSchema.parse(req.body);
    const saved = deps.repo.saveAiSettings(input);
    res.json(saved);
  });

  const sdRepo = deps.sdRepo ?? new SdRepository(deps.repo.getDatabase());
  app.use(
    '/api/sd',
    createSdRouter({
      sdRepo,
      getAiProvider,
    }),
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof FileValidationError) {
      res.status(400).json({ error: err.message, code: 'FILE_VALIDATION_ERROR' });
      return;
    }
    if (err instanceof z.ZodError) {
      res.status(400).json({
        error: 'Validation failed',
        issues: err.issues,
      });
      return;
    }
    if (err instanceof AiConfigurationError) {
      res.status(400).json({ error: err.message, code: 'AI_NOT_CONFIGURED' });
      return;
    }
    if (err instanceof AiReviewValidationError) {
      res.status(err.statusCode).json({ error: err.message, code: 'AI_INVALID_RESPONSE' });
      return;
    }
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  });

  return app;
}
