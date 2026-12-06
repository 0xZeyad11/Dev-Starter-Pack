const STORAGE_KEY = 'corecraft-refactoring-guru-reading-v1';

export type RefactoringGuruReadState = Record<string, boolean>;

export function readRefactoringGuruReadState(): RefactoringGuruReadState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean'),
    );
  } catch {
    return {};
  }
}

export function writeRefactoringGuruReadState(state: RefactoringGuruReadState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Reading progress remains usable for this session when storage is unavailable.
  }
}

export function refactoringGuruUrl(patternId: string): string {
  return `https://refactoring.guru/design-patterns/${encodeURIComponent(patternId)}`;
}
