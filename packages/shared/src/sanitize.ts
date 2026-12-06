import { z } from 'zod';
import type { ChallengeFile } from './schemas/challenge.js';

export const MAX_FILES_PER_SUBMISSION = 30;
export const MAX_FILE_BYTES = 64 * 1024; // 64 KB
export const MAX_TOTAL_BYTES = 512 * 1024; // 512 KB

const ALLOWED_EXTENSIONS = new Set([
  '.ts',
  '.cpp',
  '.hpp',
  '.h',
  '.cc',
  '.cxx',
  '.json',
  '.md',
]);
const FORBIDDEN_PREFIXES = ['tests/', 'node_modules/', '.git/', 'dist/'];
const FORBIDDEN_EXACT = new Set([
  'tsconfig.json',
  'package.json',
  'package-lock.json',
  'vitest.config.ts',
  'vitest.config.mjs',
  'cmakelists.txt',
  'makefile',
]);

export class FileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileValidationError';
  }
}

/**
 * Validates and normalizes a learner-submitted relative file path.
 * Rejects path traversal, absolute paths, Windows drive letters, null bytes,
 * forbidden harness paths, and unsupported extensions.
 */
export function validateRelativeFilePath(rawPath: string): string {
  if (typeof rawPath !== 'string' || rawPath.length === 0) {
    throw new FileValidationError('File path must be a non-empty string.');
  }
  if (rawPath.includes('\0')) {
    throw new FileValidationError('File path contains null bytes.');
  }

  const normalized = rawPath.replace(/\\/g, '/').trim();

  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    throw new FileValidationError(`Absolute paths are not allowed: ${rawPath}`);
  }

  const segments = normalized.split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) {
    throw new FileValidationError(`Invalid path segment in: ${rawPath}`);
  }

  const lower = normalized.toLowerCase();
  if (FORBIDDEN_EXACT.has(lower)) {
    throw new FileValidationError(`Cannot overwrite protected harness file: ${normalized}`);
  }
  if (FORBIDDEN_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    throw new FileValidationError(`Cannot write inside protected directory: ${normalized}`);
  }

  const dotIdx = lower.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lower.slice(dotIdx) : '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new FileValidationError(`Unsupported file extension (${ext || 'none'}) for ${normalized}`);
  }

  if (!normalized.startsWith('src/')) {
    throw new FileValidationError(`All learner source files must live under src/: ${normalized}`);
  }

  return normalized;
}

export const SubmittedFilesSchema = z
  .array(
    z.object({
      path: z.string(),
      content: z.string(),
    }),
  )
  .min(1, 'At least one file is required.')
  .max(MAX_FILES_PER_SUBMISSION, `Maximum ${MAX_FILES_PER_SUBMISSION} files allowed.`);

/**
 * Validates an entire array of submitted learner files for path safety,
 * duplicate paths, per-file byte limits, and aggregate payload limits.
 */
export function validateSubmittedFiles(files: readonly ChallengeFile[]): ChallengeFile[] {
  const parsed = SubmittedFilesSchema.parse(files);
  const seen = new Set<string>();
  let totalBytes = 0;
  const result: ChallengeFile[] = [];

  for (const file of parsed) {
    const safePath = validateRelativeFilePath(file.path);
    if (seen.has(safePath)) {
      throw new FileValidationError(`Duplicate file path: ${safePath}`);
    }
    seen.add(safePath);

    const bytes = new TextEncoder().encode(file.content).byteLength;
    if (bytes > MAX_FILE_BYTES) {
      throw new FileValidationError(
        `File ${safePath} exceeds ${MAX_FILE_BYTES} bytes limit (${bytes} bytes).`,
      );
    }
    totalBytes += bytes;
    if (totalBytes > MAX_TOTAL_BYTES) {
      throw new FileValidationError(`Total submission size exceeds ${MAX_TOTAL_BYTES} bytes.`);
    }

    result.push({
      path: safePath,
      content: file.content,
    });
  }

  return result;
}
