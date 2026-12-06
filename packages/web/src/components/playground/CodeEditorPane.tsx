import { useEffect, useRef, useState } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type * as monacoNs from 'monaco-editor';
import { initVimMode, VimMode, type VimAdapterInstance } from 'monaco-vim';
import type { ChallengeFile } from '@dp/shared';
import { ensureMonacoConfigured, getModelUri } from '../../lib/monaco';
import { cn } from '../../lib/utils';
import { getMonacoThemeForAppTheme, useThemeStore } from '../../stores/theme-store';

ensureMonacoConfigured();

export interface EditorJumpTarget {
  file: string;
  line: number;
  column: number;
  nonce: number;
}

export function inferMonacoLanguage(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (
    lower.endsWith('.cpp') ||
    lower.endsWith('.hpp') ||
    lower.endsWith('.h') ||
    lower.endsWith('.cc') ||
    lower.endsWith('.cxx') ||
    lower.endsWith('.hh') ||
    lower.endsWith('.hxx')
  ) {
    return 'cpp';
  }
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.md')) return 'markdown';
  return 'typescript';
}

interface VimStaticApi {
  Vim?: {
    defineEx: (name: string, shortName: string, callback: () => void) => void;
  };
}

export function CodeEditorPane({
  files,
  activeFile,
  jumpTarget,
  vimMode = false,
  relativeLineNumbers = true,
  onSaveDraft,
  onSelectFile,
  onChangeFile,
}: {
  files: ChallengeFile[];
  activeFile: string;
  jumpTarget: EditorJumpTarget | null;
  vimMode?: boolean;
  relativeLineNumbers?: boolean;
  onSaveDraft?: () => void;
  onSelectFile: (path: string) => void;
  onChangeFile: (path: string, content: string) => void;
}) {
  const editorRef = useRef<monacoNs.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof monacoNs | null>(null);
  const statusBarRef = useRef<HTMLDivElement | null>(null);
  const vimAdapterRef = useRef<VimAdapterInstance | null>(null);
  const [editorReady, setEditorReady] = useState(false);

  const appTheme = useThemeStore((s) => s.theme);
  const monacoTheme = getMonacoThemeForAppTheme(appTheme);

  const filesRef = useRef(files);
  filesRef.current = files;
  const onSaveDraftRef = useRef(onSaveDraft);
  onSaveDraftRef.current = onSaveDraft;

  const activeFileObj = files.find((f) => f.path === activeFile) ?? files[0];
  const activeFileObjRef = useRef(activeFileObj);
  activeFileObjRef.current = activeFileObj;
  const activeLanguage = inferMonacoLanguage(activeFileObj?.path ?? '');

  // Keep Monaco models synchronized for cross-file TypeScript IntelliSense and C++ syntax highlighting
  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor) return;

    const desiredUris = new Set<string>();
    for (const file of files) {
      const uri = getModelUri(file.path);
      const lang = inferMonacoLanguage(file.path);
      desiredUris.add(uri.toString());
      let model = monaco.editor.getModel(uri);
      if (!model) {
        model = monaco.editor.createModel(file.content, lang, uri);
      } else {
        if (model.getLanguageId() !== lang) {
          monaco.editor.setModelLanguage(model, lang);
        }
        if (model.getValue() !== file.content) {
          model.setValue(file.content);
        }
      }
    }

    if (activeFileObj) {
      const targetModel = monaco.editor.getModel(getModelUri(activeFileObj.path));
      if (targetModel && editor.getModel() !== targetModel) {
        editor.setModel(targetModel);
      }
      editor.updateOptions({ readOnly: Boolean(activeFileObj.readOnly) });
    }

    // Dispose models removed or switched out by language toggle after attaching targetModel
    for (const model of monaco.editor.getModels()) {
      if (!desiredUris.has(model.uri.toString())) {
        model.dispose();
      }
    }
  }, [files, activeFileObj, editorReady]);

  useEffect(() => {
    if (!monacoRef.current || !editorReady) return;
    monacoRef.current.editor.setTheme(monacoTheme);
  }, [monacoTheme, editorReady]);

  // Update cursor & line-number options when Vim preferences change
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.updateOptions({
      lineNumbers: vimMode && relativeLineNumbers ? 'relative' : 'on',
      cursorStyle: vimMode ? 'block' : 'line',
    });
  }, [vimMode, relativeLineNumbers, editorReady]);

  // Attach/dispose monaco-vim adapter when Vim mode toggles
  useEffect(() => {
    if (vimAdapterRef.current) {
      vimAdapterRef.current.dispose();
      vimAdapterRef.current = null;
    }
    if (statusBarRef.current) {
      statusBarRef.current.innerHTML = '';
    }

    if (!vimMode || !editorReady || !editorRef.current) {
      return;
    }

    const vimStatic = (VimMode as unknown as VimStaticApi).Vim;
    vimStatic?.defineEx('write', 'w', () => {
      onSaveDraftRef.current?.();
    });

    const adapter = initVimMode(editorRef.current, statusBarRef.current);
    vimAdapterRef.current = adapter;

    return () => {
      adapter.dispose();
      if (vimAdapterRef.current === adapter) {
        vimAdapterRef.current = null;
      }
    };
  }, [vimMode, editorReady]);

  useEffect(() => {
    if (!jumpTarget || !editorRef.current || !monacoRef.current) return;
    const model = monacoRef.current.editor.getModel(getModelUri(jumpTarget.file));
    if (model) {
      editorRef.current.setModel(model);
      editorRef.current.revealPositionInCenter({
        lineNumber: Math.max(1, jumpTarget.line),
        column: Math.max(1, jumpTarget.column),
      });
      editorRef.current.setPosition({
        lineNumber: Math.max(1, jumpTarget.line),
        column: Math.max(1, jumpTarget.column),
      });
      editorRef.current.focus();
    }
  }, [jumpTarget]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    monaco.editor.setTheme(monacoTheme);

    for (const file of filesRef.current) {
      const uri = getModelUri(file.path);
      const lang = inferMonacoLanguage(file.path);
      let model = monaco.editor.getModel(uri);
      if (!model) {
        model = monaco.editor.createModel(file.content, lang, uri);
      } else if (model.getLanguageId() !== lang) {
        monaco.editor.setModelLanguage(model, lang);
      }
    }

    const currentActive = activeFileObjRef.current;
    if (currentActive) {
      const model = monaco.editor.getModel(getModelUri(currentActive.path));
      if (model) editor.setModel(model);
      editor.updateOptions({ readOnly: Boolean(currentActive.readOnly) });
    }

    setEditorReady(true);
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-cc-well">
      {/* Open File Tabs */}
      <div className="flex h-9 shrink-0 items-center overflow-x-auto border-b border-cc-border bg-cc-surface">
        {files.map((file) => {
          const isActive = file.path === activeFileObj?.path;
          return (
            <button
              key={file.path}
              type="button"
              onClick={() => onSelectFile(file.path)}
              className={cn(
                'flex h-full items-center gap-1.5 border-r border-cc-border px-3 font-mono text-xs whitespace-nowrap',
                isActive
                  ? 'bg-cc-well text-cc-heading border-t-2 border-t-cc-accent'
                  : 'text-cc-secondary hover:bg-cc-elevated hover:text-cc-heading',
              )}
            >
              <span>{file.path.replace(/^src\//, '')}</span>
              {file.readOnly && <span className="text-[10px] text-cc-muted">(ro)</span>}
            </button>
          );
        })}
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          theme={monacoTheme}
          defaultLanguage={activeLanguage}
          language={activeLanguage}
          onMount={handleMount}
          onChange={(val) => {
            if (activeFileObj && !activeFileObj.readOnly && val !== undefined) {
              onChangeFile(activeFileObj.path, val);
            }
          }}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineHeight: 22,
            tabSize: 2,
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 10 },
            readOnly: Boolean(activeFileObj?.readOnly),
            lineNumbers: vimMode && relativeLineNumbers ? 'relative' : 'on',
            cursorStyle: vimMode ? 'block' : 'line',
          }}
        />
      </div>

      {/* Vim Status Bar */}
      {vimMode && (
        <div className="flex h-6 shrink-0 items-center justify-between border-t border-cc-border bg-cc-surface px-3 font-mono text-[11px]">
          <div
            ref={statusBarRef}
            className="flex items-center gap-2 text-cc-heading [&>input]:bg-transparent [&>input]:text-cc-heading"
          />
          <span className="text-[10px] text-cc-muted">VIM / :w save draft</span>
        </div>
      )}
    </div>
  );
}
