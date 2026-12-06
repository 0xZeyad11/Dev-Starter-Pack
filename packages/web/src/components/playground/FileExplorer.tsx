import { useState } from 'react';
import { FileCode2, FilePlus2, FlaskConical, Lock, Trash2 } from 'lucide-react';
import type { ChallengeFile, SupportedLanguage } from '@dp/shared';
import { cn } from '../../lib/utils';

export function FileExplorer({
  files,
  testFiles = [],
  activeFile,
  starterPaths,
  language = 'typescript',
  onSelectFile,
  onCreateFile,
  onDeleteFile,
}: {
  files: ChallengeFile[];
  testFiles?: ChallengeFile[];
  activeFile: string;
  starterPaths: Set<string>;
  language?: SupportedLanguage;
  onSelectFile: (path: string) => void;
  onCreateFile: (path: string) => void;
  onDeleteFile: (path: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('src/');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim().replace(/\\/g, '/');
    const validCppExt = ['.hpp', '.cpp', '.h', '.cc', '.cxx'].some((ext) => cleaned.endsWith(ext));
    if (
      !cleaned.startsWith('src/') ||
      cleaned.includes('..') ||
      (language === 'cpp' ? !validCppExt : !cleaned.endsWith('.ts'))
    ) {
      setError(
        language === 'cpp' ? 'Path must be src/<name>.hpp or .cpp' : 'Path must be src/<name>.ts',
      );
      return;
    }
    if (files.some((f) => f.path === cleaned)) {
      setError('File already exists');
      return;
    }
    setError(null);
    onCreateFile(cleaned);
    setCreating(false);
    setNewName('src/');
  };

  return (
    <div className="flex h-full w-52 shrink-0 flex-col border-r border-cc-border bg-cc-well">
      <div className="flex h-9 items-center justify-between border-b border-cc-border px-2.5 text-[11px] font-medium text-cc-secondary">
        <span>Explorer</span>
        <button
          type="button"
          aria-label={language === 'cpp' ? 'Create new C++ file' : 'Create new TypeScript file'}
          onClick={() => {
            setCreating((v) => !v);
            setError(null);
          }}
          title={language === 'cpp' ? 'New C++ file' : 'New TypeScript file'}
          className="rounded p-1 text-cc-secondary hover:bg-cc-elevated hover:text-cc-heading"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="border-b border-cc-border p-2">
          <label htmlFor="new-file-path" className="sr-only">
            New file path
          </label>
          <input
            id="new-file-path"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={language === 'cpp' ? 'src/helper.hpp' : 'src/helper.ts'}
            className="w-full rounded border border-cc-border-control bg-cc-canvas px-2 py-1 font-mono text-[11px] text-cc-heading focus:border-cc-accent"
          />
          {error && <div className="mt-1 text-[10px] text-cc-danger">{error}</div>}
        </form>
      )}

      <div className="flex-1 overflow-y-auto py-1" role="list">
        {files.map((file) => {
          const isActive = file.path === activeFile;
          const canDelete = !file.readOnly && !starterPaths.has(file.path);
          return (
            <div
              key={file.path}
              role="listitem"
              className={cn(
                'group flex items-center justify-between px-1.5 py-0.5 text-xs',
                isActive
                  ? 'bg-cc-elevated text-cc-heading'
                  : 'text-cc-secondary hover:bg-cc-surface hover:text-cc-heading',
              )}
            >
              <button
                type="button"
                onClick={() => onSelectFile(file.path)}
                aria-current={isActive ? 'true' : undefined}
                className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-1 text-left"
              >
                <FileCode2 className="h-3.5 w-3.5 shrink-0 text-cc-accent" aria-hidden="true" />
                <span className="truncate font-mono text-[11px]">{file.path}</span>
              </button>
              <div className="flex shrink-0 items-center gap-1 pr-1">
                {file.readOnly && (
                  <Lock
                    className="h-3 w-3 text-cc-muted"
                    aria-label="Read-only file"
                  />
                )}
                {canDelete && (
                  <button
                    type="button"
                    aria-label={`Delete ${file.path}`}
                    onClick={() => onDeleteFile(file.path)}
                    title={`Delete ${file.path}`}
                    className="rounded p-1 text-cc-muted opacity-80 hover:text-cc-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {testFiles.length > 0 && (
          <div className="mt-2 border-t border-cc-border pt-2">
            <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-cc-muted">
              Tests (Read-Only)
            </div>
            {testFiles.map((file) => {
              const isActive = file.path === activeFile;
              return (
                <div
                  key={file.path}
                  role="listitem"
                  className={cn(
                    'flex items-center justify-between px-1.5 py-0.5 text-xs',
                    isActive
                      ? 'bg-cc-elevated text-cc-heading'
                      : 'text-cc-secondary hover:bg-cc-surface hover:text-cc-heading',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectFile(file.path)}
                    aria-current={isActive ? 'true' : undefined}
                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-1 text-left"
                  >
                    <FlaskConical className="h-3.5 w-3.5 shrink-0 text-cc-pass" aria-hidden="true" />
                    <span className="truncate font-mono text-[11px]">{file.path}</span>
                  </button>
                  <div className="flex shrink-0 items-center pr-1">
                    <Lock className="h-3 w-3 text-cc-muted" aria-label="Read-only test file" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
