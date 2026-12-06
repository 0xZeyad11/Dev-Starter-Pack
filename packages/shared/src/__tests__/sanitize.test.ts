import { describe, expect, it } from 'vitest';
import {
  FileValidationError,
  validateRelativeFilePath,
  validateSubmittedFiles,
} from '../sanitize.js';

describe('validateRelativeFilePath', () => {
  it('accepts valid src/ TypeScript and C++ paths', () => {
    expect(validateRelativeFilePath('src/index.ts')).toBe('src/index.ts');
    expect(validateRelativeFilePath('src\\strategies\\credit-card.ts')).toBe(
      'src/strategies/credit-card.ts',
    );
    expect(validateRelativeFilePath('src/payment_strategy.hpp')).toBe('src/payment_strategy.hpp');
    expect(validateRelativeFilePath('src/payment_processor.cpp')).toBe('src/payment_processor.cpp');
  });

  it('rejects directory traversal and absolute paths', () => {
    expect(() => validateRelativeFilePath('../evil.ts')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('src/../../evil.ts')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('/etc/passwd')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('C:\\Windows\\system32\\evil.ts')).toThrow(
      FileValidationError,
    );
  });

  it('rejects protected harness files and non-src paths', () => {
    expect(() => validateRelativeFilePath('tests/hidden.test.ts')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('tests/hidden.test.cpp')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('tsconfig.json')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('CMakeLists.txt')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('Makefile')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('package.json')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('evil.ts')).toThrow(FileValidationError);
    expect(() => validateRelativeFilePath('src/script.sh')).toThrow(FileValidationError);
  });

  it('rejects duplicate files and oversized payloads', () => {
    expect(() =>
      validateSubmittedFiles([
        { path: 'src/a.ts', content: 'export const a = 1;' },
        { path: 'src/a.ts', content: 'export const a = 2;' },
      ]),
    ).toThrow(FileValidationError);

    expect(() =>
      validateSubmittedFiles([{ path: 'src/huge.ts', content: 'a'.repeat(70_000) }]),
    ).toThrow(FileValidationError);
  });
});
