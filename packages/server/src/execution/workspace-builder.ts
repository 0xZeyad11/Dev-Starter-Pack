import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateSubmittedFiles,
  type ChallengeDefinition,
  type ChallengeFile,
  type SupportedLanguage,
} from '@dp/shared';
import type { JobPhase } from './runner-types.js';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, '../../../../');
const CPP_HARNESS_PATH = path.join(REPO_ROOT, 'docker', 'runner', 'dp_test.hpp');

export interface BuiltWorkspace {
  jobId: string;
  jobDir: string;
  cleanup: () => Promise<void>;
}

const JOB_TSCONFIG = {
  compilerOptions: {
    target: 'ES2022',
    module: 'NodeNext',
    moduleResolution: 'NodeNext',
    lib: ['ES2022'],
    strict: true,
    noUncheckedIndexedAccess: true,
    noImplicitOverride: true,
    noFallthroughCasesInSwitch: true,
    esModuleInterop: true,
    skipLibCheck: true,
    noEmit: true,
  },
  include: ['src/**/*.ts', 'tests/**/*.ts'],
};

const JOB_PACKAGE_JSON = {
  name: 'dp-sandbox-job',
  private: true,
  type: 'module',
};

export async function buildJobWorkspace(
  challenge: ChallengeDefinition,
  rawFiles: readonly ChallengeFile[],
  phase: JobPhase,
  language: SupportedLanguage = 'typescript',
): Promise<BuiltWorkspace> {
  const safeFiles = validateSubmittedFiles(rawFiles);
  const jobId = crypto.randomUUID();
  const jobDir = path.join(os.tmpdir(), `dp-job-${jobId}`);

  await fs.mkdir(path.join(jobDir, 'src'), { recursive: true });
  await fs.mkdir(path.join(jobDir, 'tests'), { recursive: true });

  for (const file of safeFiles) {
    const dest = path.resolve(jobDir, file.path);
    const resolvedRoot = path.resolve(jobDir);
    if (!dest.startsWith(resolvedRoot + path.sep)) {
      throw new Error(`Resolved path escaped sandbox workspace: ${file.path}`);
    }
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, file.content, 'utf8');
  }

  if (language === 'cpp') {
    if (!challenge.cpp) {
      throw new Error(`Challenge "${challenge.id}" does not define a C++ variant.`);
    }
    const harness = await fs.readFile(CPP_HARNESS_PATH, 'utf8');
    await fs.writeFile(path.join(jobDir, 'tests', 'dp_test.hpp'), harness, 'utf8');
    const testCode = phase === 'visible' ? challenge.cpp.visibleTests : challenge.cpp.hiddenTests;
    await fs.writeFile(path.join(jobDir, 'tests', `${phase}.test.cpp`), testCode, 'utf8');
  } else {
    await fs.writeFile(
      path.join(jobDir, 'package.json'),
      JSON.stringify(JOB_PACKAGE_JSON, null, 2),
      'utf8',
    );
    await fs.writeFile(
      path.join(jobDir, 'tsconfig.json'),
      JSON.stringify(JOB_TSCONFIG, null, 2),
      'utf8',
    );
    // Only materialize the requested phase test file so visible phase never sees hidden tests
    const testCode = phase === 'visible' ? challenge.visibleTests : challenge.hiddenTests;
    await fs.writeFile(path.join(jobDir, 'tests', `${phase}.test.ts`), testCode, 'utf8');
  }

  return {
    jobId,
    jobDir,
    cleanup: async () => {
      await fs.rm(jobDir, { recursive: true, force: true });
    },
  };
}
