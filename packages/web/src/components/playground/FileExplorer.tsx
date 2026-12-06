import { useState } from 'react';
import { FileCode2, FilePlus2, Lock, Trash2 } from 'lucide-react';
import type { ChallengeFile, SupportedLanguage } from '@dp/shared';
import { cn } from '../../lib/utils';

export function FileExplorer({
  files,
  activeFile,
  starterPaths,
  language = 'typescript',
  onSelectFile,
  onCreateFile,
  onDeleteFile,
}: {
  files: ChallengeFile[];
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
      setError(language === 'cpp' ? 'Path must be src/<name>.hpp or .cpp' : 'Path must be src/<name>.ts');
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
    <div className="flex h-full w-52 shrink-0 flex-col border-r border-[#27272a] bg-[#0e0e11]">
      <div className="flex h-8 items-center justify-between border-b border-[#27272a] px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
        <span>Explorer</span>
        <button
          type="button"
          onClick={() => {
            setCreating((v) => !v);
            setError(null);
          }}
          title={language === 'cpp' ? 'New C++ file' : 'New TypeScript file'}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="border-b border-[#27272a] p-2">
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={language === 'cpp' ? 'src/helper.hpp' : 'src/helper.ts'}
            className="w-full rounded border border-[#27272a] bg-[#09090b] px-2 py-1 font-mono text-[11px] text-zinc-100 focus:border-blue-500 focus:outline-none"
          />
          {error && <div className="mt-1 text-[10px] text-red-400">{error}</div>}
        </form>
      )}

      <div className="flex-1 overflow-y-auto py-1">
        {files.map((file) => {
          const isActive = file.path === activeFile;
          const canDelete = !file.readOnly && !starterPaths.has(file.path);
          return (
            <div
              key={file.path}
              className={cn(
                'group flex items-center justify-between px-2.5 py-1 text-xs cursor-pointer',
                isActive
                  ? 'bg-[#18181b] text-zinc-100'
                  : 'text-zinc-400 hover:bg-zinc-900/70 hover:text-zinc-200',
              )}
              onClick={() => onSelectFile(file.path)}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <FileCode2 className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                <span className="truncate font-mono text-[11px]">{file.path}</span>
              </div>
              <div className="flex items-center gap-1">
                {file.readOnly && <Lock className="h-3 w-3 text-zinc-500" />}
                {canDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFile(file.path);
                    }}
                    title="Delete file"
                    className="hidden rounded p-0.5 text-zinc-500 hover:text-red-400 group-hover:block cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
