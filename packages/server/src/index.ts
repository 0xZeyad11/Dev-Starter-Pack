import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { AiReviewService } from './ai/review-service.js';
import { createDatabase } from './db/client.js';
import { PlaygroundRepository } from './db/repository.js';
import { AutoExecutionRunner } from './execution/auto-runner.js';
import { DockerExecutionRunner } from './execution/docker-runner.js';
import { ExecutionService } from './execution/execution-service.js';
import type { ExecutionRunner } from './execution/runner-types.js';
import { SubprocessExecutionRunner } from './execution/subprocess-runner.js';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, '../../../');

try {
  const loader = (process as { loadEnvFile?: (filePath?: string) => void }).loadEnvFile;
  loader?.(path.join(REPO_ROOT, '.env'));
} catch {
  // .env is optional
}

function selectExecutionRunner(): ExecutionRunner {
  const mode = (process.env.RUNNER_MODE ?? 'auto').toLowerCase();
  const imageName = process.env.RUNNER_DOCKER_IMAGE || 'dp-playground-runner:latest';

  if (mode === 'docker') {
    return new DockerExecutionRunner({ imageName });
  }

  if (mode === 'subprocess') {
    if (process.env.ALLOW_UNSAFE_LOCAL_SUBPROCESS === 'true') {
      console.warn(
        '[runner] Using SubprocessExecutionRunner (explicit opt-in dev mode). Use Docker mode for full isolation.',
      );
      return new SubprocessExecutionRunner();
    }
    console.warn(
      '[runner] RUNNER_MODE=subprocess requested without ALLOW_UNSAFE_LOCAL_SUBPROCESS=true; using auto mode.',
    );
  }

  return new AutoExecutionRunner(
    new DockerExecutionRunner({ imageName }),
    new SubprocessExecutionRunner(),
  );
}

const port = Number(process.env.PORT ?? 3001);
const dbPath = process.env.DP_DB_PATH
  ? path.resolve(REPO_ROOT, process.env.DP_DB_PATH)
  : path.join(REPO_ROOT, 'data', 'playground.db');
const timeoutMs = Number(process.env.RUNNER_TIMEOUT_MS ?? 15_000);

const dbHandle = createDatabase(dbPath);
const repo = new PlaygroundRepository(dbHandle.db);
const runner = selectExecutionRunner();
const executionService = new ExecutionService(runner, timeoutMs);
const aiReviewService = new AiReviewService(repo);

const app = createApp({
  repo,
  executionService,
  aiReviewService,
});

const server = app.listen(port, () => {
  console.log(`Design Patterns Playground API listening on http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    dbHandle.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
