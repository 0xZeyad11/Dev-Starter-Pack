import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { Check, ClipboardCopy, Keyboard, MessageSquare, MessageSquareCode, Play, RotateCcw, Send } from 'lucide-react';
import {
  formatChallengeForChatAi,
  type AiReviewRecord,
  type ArchitecturalValidationResult,
  type AttemptRecord,
  type ChallengeFile,
  type ExecutionResult,
  type LearnerNote,
  type PatternDocumentation,
  type PublicChallenge,
  type SupportedLanguage,
} from '@dp/shared';
import { api } from '../lib/api';
import { useEditorPrefs } from '../lib/editor-prefs';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '../components/ui/dialog';
import { CodeEditorPane, type EditorJumpTarget } from '../components/playground/CodeEditorPane';
import { CopyForChatDialog } from '../components/playground/CopyForChatDialog';
import { FileExplorer } from '../components/playground/FileExplorer';
import { ProblemPane } from '../components/playground/ProblemPane';
import { ResultsPane } from '../components/playground/ResultsPane';

const LANG_STORAGE_KEY = 'dp-playground-lang';

function readStoredLanguage(): SupportedLanguage {
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'cpp' ? 'cpp' : 'typescript';
  } catch {
    return 'typescript';
  }
}

export function PlaygroundPage() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const [challenge, setChallenge] = useState<PublicChallenge | null>(null);
  const [pattern, setPattern] = useState<PatternDocumentation | null>(null);
  const [note, setNote] = useState<LearnerNote>({
    targetType: 'challenge',
    targetId: challengeId ?? '',
    content: '',
    updatedAt: null,
  });
  const [language, setLanguage] = useState<SupportedLanguage>(readStoredLanguage);
  const [files, setFiles] = useState<ChallengeFile[]>([]);
  const [activeFile, setActiveFile] = useState<string>('');
  const [jumpTarget, setJumpTarget] = useState<EditorJumpTarget | null>(null);

  const filesByLanguageRef = useRef<Record<SupportedLanguage, ChallengeFile[] | null>>({
    typescript: null,
    cpp: null,
  });

  const [running, setRunning] = useState<'run' | 'submit' | null>(null);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [validationResult, setValidationResult] = useState<ArchitecturalValidationResult | null>(
    null,
  );
  const [overallScore, setOverallScore] = useState<number | null>(null);
  const [passedAll, setPassedAll] = useState<boolean | null>(null);
  const [resultsTab, setResultsTab] = useState('tests');

  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [reviews, setReviews] = useState<AiReviewRecord[]>([]);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [draftState, setDraftState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [prefs, updatePrefs] = useEditorPrefs();
  const [resetOpen, setResetOpen] = useState(false);
  const [chatDialogOpen, setChatDialogOpen] = useState(false);
  const [chatDialogTab, setChatDialogTab] = useState<'export' | 'import'>('export');
  const [quickCopied, setQuickCopied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!challengeId) return;
    setLoadError(null);
    setExecutionResult(null);
    setValidationResult(null);
    setOverallScore(null);
    setPassedAll(null);
    filesByLanguageRef.current = { typescript: null, cpp: null };

    Promise.all([
      api.getChallenge(challengeId),
      api.getAttempts(challengeId),
      api.getAiReviews(challengeId),
      api.getHealth(),
    ])
      .then(([detail, attemptData, reviewData, healthData]) => {
        setChallenge(detail.challenge);
        setPattern(detail.pattern);
        setNote(detail.note);

        const tsFiles = detail.draftsByLanguage?.typescript?.files?.length
          ? detail.draftsByLanguage.typescript.files
          : detail.draft?.language === 'typescript' && detail.draft.files.length
            ? detail.draft.files
            : detail.challenge.starterFiles;
        const cppFiles = detail.challenge.cpp
          ? detail.draftsByLanguage?.cpp?.files?.length
            ? detail.draftsByLanguage.cpp.files
            : detail.challenge.cpp.starterFiles
          : null;

        filesByLanguageRef.current = {
          typescript: tsFiles,
          cpp: cppFiles,
        };

        const preferred = readStoredLanguage();
        const initialLang: SupportedLanguage = preferred === 'cpp' && cppFiles ? 'cpp' : 'typescript';
        const initialFiles = initialLang === 'cpp' && cppFiles ? cppFiles : tsFiles;
        setLanguage(initialLang);
        setFiles(initialFiles);
        const firstEditable =
          initialFiles.find((f) => !f.readOnly)?.path ?? initialFiles[0]?.path ?? '';
        setActiveFile(firstEditable);
        setAttempts(attemptData.attempts);
        setReviews(reviewData.reviews);
        setAiConfigured(healthData.ai.configured);

        const latest = attemptData.attempts[0];
        if (latest) {
          setExecutionResult(latest.executionResult);
          setValidationResult(latest.validationResult);
          setOverallScore(latest.overallScore);
          setPassedAll(latest.passedAll);
        }
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Failed to load challenge'));
  }, [challengeId]);

  const starterPaths = useMemo(() => {
    const starter =
      language === 'cpp' && challenge?.cpp
        ? challenge.cpp.starterFiles
        : (challenge?.starterFiles ?? []);
    return new Set(starter.map((f) => f.path));
  }, [challenge, language]);

  const visibleTestFile = useMemo<ChallengeFile | null>(() => {
    if (!challenge) return null;
    if (language === 'cpp' && challenge.cpp) {
      return {
        path: 'tests/visible.test.cpp',
        content: challenge.cpp.visibleTests,
        readOnly: true,
      };
    }
    return {
      path: 'tests/visible.test.ts',
      content: challenge.visibleTests,
      readOnly: true,
    };
  }, [challenge, language]);

  const editorFiles = useMemo(
    () => (visibleTestFile ? [...files, visibleTestFile] : files),
    [files, visibleTestFile],
  );

  const scheduleDraftSave = (
    nextFiles: ChallengeFile[],
    targetLang: SupportedLanguage = language,
  ) => {
    if (!challengeId) return;
    setDraftState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      api
        .saveDraft(challengeId, nextFiles, targetLang)
        .then(() => setDraftState('saved'))
        .catch(() => setDraftState('idle'));
    }, 600);
  };

  const handleSwitchLanguage = (nextLang: SupportedLanguage) => {
    if (!challenge || nextLang === language) return;
    if (nextLang === 'cpp' && !challenge.cpp) return;

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    filesByLanguageRef.current[language] = files;
    api.saveDraft(challenge.id, files, language).catch(() => {});

    const nextFiles =
      filesByLanguageRef.current[nextLang] ??
      (nextLang === 'cpp' ? challenge.cpp!.starterFiles : challenge.starterFiles);
    filesByLanguageRef.current[nextLang] = nextFiles;

    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage failure
    }

    setLanguage(nextLang);
    setFiles(nextFiles);
    setActiveFile(nextFiles.find((f) => !f.readOnly)?.path ?? nextFiles[0]?.path ?? '');
    setDraftState('idle');
  };

  const handleChangeFile = (filePath: string, content: string) => {
    setFiles((prev) => {
      const next = prev.map((f) => (f.path === filePath ? { ...f, content } : f));
      filesByLanguageRef.current[language] = next;
      scheduleDraftSave(next, language);
      return next;
    });
  };

  const handleCreateFile = (filePath: string) => {
    const newFile: ChallengeFile = { path: filePath, content: '' };
    setFiles((prev) => {
      const next = [...prev, newFile];
      filesByLanguageRef.current[language] = next;
      scheduleDraftSave(next, language);
      return next;
    });
    setActiveFile(filePath);
  };

  const handleDeleteFile = (filePath: string) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f.path !== filePath);
      filesByLanguageRef.current[language] = next;
      scheduleDraftSave(next, language);
      if (activeFile === filePath) {
        setActiveFile(next[0]?.path ?? '');
      }
      return next;
    });
  };

  const handleEvaluate = async (mode: 'run' | 'submit') => {
    if (!challengeId) return;
    setRunning(mode);
    setResultsTab('tests');
    try {
      const res =
        mode === 'run'
          ? await api.runChallenge(challengeId, files, language)
          : await api.submitChallenge(challengeId, files, language);

      setExecutionResult(res.executionResult);
      setValidationResult(res.validationResult);
      setOverallScore(res.overallScore);
      setPassedAll(res.passedAll);
      setAttempts((prev) => [res.attempt, ...prev]);
      setDraftState('saved');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Execution failed');
    } finally {
      setRunning(null);
    }
  };

  const handleRequestReview = async () => {
    if (!challengeId) return;
    setReviewing(true);
    setReviewError(null);
    setResultsTab('ai');
    try {
      const res = await api.requestAiReview(challengeId, files, language);
      setReviews((prev) => [res.review, ...prev]);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'AI review failed');
    } finally {
      setReviewing(false);
    }
  };

  const handleReset = async () => {
    if (!challengeId) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const res = await api.resetDraft(challengeId, language);
    filesByLanguageRef.current[language] = res.starterFiles;
    setFiles(res.starterFiles);
    setActiveFile(
      res.starterFiles.find((f) => !f.readOnly)?.path ?? res.starterFiles[0]?.path ?? '',
    );
    setDraftState('idle');
    setResetOpen(false);
  };

  const handleJump = (file: string, line: number, column: number) => {
    if (editorFiles.some((f) => f.path === file)) {
      setActiveFile(file);
      setJumpTarget({ file, line, column, nonce: Date.now() });
    }
  };

  const handleImmediateSaveDraft = () => {
    if (!challengeId) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setDraftState('saving');
    api
      .saveDraft(challengeId, files, language)
      .then(() => setDraftState('saved'))
      .catch(() => setDraftState('idle'));
  };

  const handleLoadAttempt = (attemptFiles: ChallengeFile[], attemptLang: SupportedLanguage) => {
    const targetLang: SupportedLanguage =
      attemptLang === 'cpp' && challenge?.cpp ? 'cpp' : 'typescript';
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (targetLang !== language) {
      filesByLanguageRef.current[language] = files;
      setLanguage(targetLang);
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, targetLang);
      } catch {
        // ignore storage failure
      }
    }
    filesByLanguageRef.current[targetLang] = attemptFiles;
    setFiles(attemptFiles);
    setActiveFile(attemptFiles.find((f) => !f.readOnly)?.path ?? attemptFiles[0]?.path ?? '');
    scheduleDraftSave(attemptFiles, targetLang);
  };

  const handleQuickCopyForChat = async () => {
    if (!challenge) return;
    const text = formatChallengeForChatAi({
      challenge,
      files,
      language,
      executionResult,
      validationResult,
      format: 'markdown',
      includeTestResults: true,
    });
    await navigator.clipboard.writeText(text);
    setQuickCopied(true);
    setTimeout(() => setQuickCopied(false), 1800);
  };

  const handleCopyAttemptForChat = async (attempt: AttemptRecord) => {
    if (!challenge) return;
    const text = formatChallengeForChatAi({
      challenge,
      files: attempt.files,
      language: attempt.language ?? 'typescript',
      executionResult: attempt.executionResult,
      validationResult: attempt.validationResult,
      format: 'markdown',
      includeTestResults: true,
    });
    await navigator.clipboard.writeText(text);
    setQuickCopied(true);
    setTimeout(() => setQuickCopied(false), 1800);
  };

  if (loadError) {
    return (
      <div className="p-6 text-sm text-cc-danger" role="alert">
        {loadError}
      </div>
    );
  }

  if (!challenge) {
    return <div className="p-6 text-sm text-cc-muted" role="status">Loading challenge workspace...</div>;
  }

  return (
    <div className="flex h-full flex-col">
      {/* Top IDE Toolbar */}
      <div className="flex min-h-10 flex-wrap shrink-0 items-center justify-between gap-2 border-b border-cc-border bg-cc-surface px-3 py-1">
        <div className="flex items-center gap-3 text-sm">
          <span className="font-bold text-cc-heading">{challenge.title}</span>
          <span className="font-mono text-xs text-cc-muted">
            {draftState === 'saving' ? (
              'Saving draft...'
            ) : draftState === 'saved' ? (
              <span className="inline-flex items-center gap-1 text-cc-pass">
                <Check className="h-3.5 w-3.5" /> Saved
              </span>
            ) : null}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {challenge.cpp && (
            <div
              className="flex items-center rounded border border-cc-border-strong bg-cc-well p-0.5 text-xs"
              role="group"
              aria-label="Solution Language"
            >
              <button
                type="button"
                onClick={() => handleSwitchLanguage('typescript')}
                className={`rounded px-2.5 py-0.5 font-mono transition-colors cursor-pointer ${
                  language === 'typescript'
                    ? 'bg-cc-accent font-semibold text-cc-accent-ink'
                    : 'text-cc-secondary hover:text-cc-heading'
                }`}
              >
                TypeScript
              </button>
              <button
                type="button"
                onClick={() => handleSwitchLanguage('cpp')}
                className={`rounded px-2.5 py-0.5 font-mono transition-colors cursor-pointer ${
                  language === 'cpp'
                    ? 'bg-cc-accent font-semibold text-cc-accent-ink'
                    : 'text-cc-secondary hover:text-cc-heading'
                }`}
              >
                C++20
              </button>
            </div>
          )}
          <Button
            size="sm"
            variant={prefs.vimMode ? 'default' : 'outline'}
            onClick={() => updatePrefs({ vimMode: !prefs.vimMode })}
            title="Toggle Vim keybindings in the editor"
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span className="font-mono text-[11px]">
              {prefs.vimMode ? 'VIM: ON' : 'VIM'}
            </span>
          </Button>
          <Button size="sm" variant="outline" onClick={() => setResetOpen(true)}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Code
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleEvaluate('run')}
            disabled={running !== null}
          >
            <Play className="h-3.5 w-3.5 text-emerald-400" />
            {running === 'run' ? 'Running...' : 'Run Tests'}
          </Button>
          <Button
            size="sm"
            variant="success"
            onClick={() => handleEvaluate('submit')}
            disabled={running !== null}
          >
            <Send className="h-3.5 w-3.5" />
            {running === 'submit' ? 'Submitting...' : 'Submit'}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleQuickCopyForChat}
            title="Copy challenge prompt, code, and latest test results for any Chat AI"
          >
            {quickCopied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <ClipboardCopy className="h-3.5 w-3.5 text-blue-400" />
            )}
            {quickCopied ? 'Copied!' : 'Copy for Chat AI'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="Open Chat AI export and import dialog"
            onClick={() => {
              setChatDialogTab('export');
              setChatDialogOpen(true);
            }}
            title="Preview prompt format or paste Chat AI JSON review back"
          >
            <MessageSquareCode className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          {aiConfigured && (
            <Button
              size="sm"
              variant="default"
              onClick={handleRequestReview}
              disabled={reviewing}
              title="Run configured API AI Architectural Review"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              {reviewing ? 'Reviewing...' : 'AI Review'}
            </Button>
          )}
        </div>
      </div>

      {/* Resizable IDE Panels */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal">
          <Panel defaultSize={36} minSize={24}>
            <ProblemPane challenge={challenge} pattern={pattern} note={note} language={language} />
          </Panel>

          <PanelResizeHandle className="w-1 bg-cc-border transition-colors hover:bg-cc-accent" />

          <Panel defaultSize={64} minSize={35}>
            <PanelGroup direction="vertical">
              <Panel defaultSize={62} minSize={30}>
                <div className="flex h-full">
                  <FileExplorer
                    files={files}
                    testFiles={visibleTestFile ? [visibleTestFile] : []}
                    activeFile={activeFile}
                    starterPaths={starterPaths}
                    language={language}
                    onSelectFile={setActiveFile}
                    onCreateFile={handleCreateFile}
                    onDeleteFile={handleDeleteFile}
                  />
                  <CodeEditorPane
                    files={editorFiles}
                    activeFile={activeFile}
                    jumpTarget={jumpTarget}
                    vimMode={prefs.vimMode}
                    relativeLineNumbers={prefs.relativeLineNumbers}
                    onSaveDraft={handleImmediateSaveDraft}
                    onSelectFile={setActiveFile}
                    onChangeFile={handleChangeFile}
                  />
                </div>
              </Panel>

              <PanelResizeHandle className="h-1 bg-cc-border transition-colors hover:bg-cc-accent" />

              <Panel defaultSize={38} minSize={20}>
                <ResultsPane
                  activeTab={resultsTab}
                  onTabChange={setResultsTab}
                  executionResult={executionResult}
                  validationResult={validationResult}
                  overallScore={overallScore}
                  passedAll={passedAll}
                  attempts={attempts}
                  reviews={reviews}
                  aiConfigured={aiConfigured}
                  reviewing={reviewing}
                  reviewError={reviewError}
                  visibleTestsCode={visibleTestFile?.content ?? ''}
                  visibleTestPath={visibleTestFile?.path ?? ''}
                  onInspectVisibleTests={() => {
                    if (visibleTestFile) {
                      setActiveFile(visibleTestFile.path);
                    }
                  }}
                  onRequestReview={handleRequestReview}
                  onOpenChatExport={() => {
                    setChatDialogTab('export');
                    setChatDialogOpen(true);
                  }}
                  onOpenChatImport={() => {
                    setChatDialogTab('import');
                    setChatDialogOpen(true);
                  }}
                  onCopyAttemptForChat={handleCopyAttemptForChat}
                  onJumpToLocation={handleJump}
                  onLoadAttempt={handleLoadAttempt}
                />
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>

      {/* Copy for Chat AI / Import Review Dialog */}
      <CopyForChatDialog
        open={chatDialogOpen}
        onOpenChange={setChatDialogOpen}
        challenge={challenge}
        files={files}
        language={language}
        executionResult={executionResult}
        validationResult={validationResult}
        initialTab={chatDialogTab}
        onImportedReview={(record) => {
          setReviews((prev) => [record, ...prev]);
          setResultsTab('ai');
        }}
      />

      {/* Reset Confirmation Dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogTitle>
            Reset {language === 'cpp' ? 'C++20' : 'TypeScript'} Starter Code?
          </DialogTitle>
          <p className="mt-2 text-sm text-cc-secondary">
            This restores the original {language === 'cpp' ? 'C++20' : 'TypeScript'} starter
            files and clears your unsaved {language === 'cpp' ? 'C++20' : 'TypeScript'} draft for
            this challenge. Your other language draft and previous submitted attempts remain
            preserved.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <DialogClose asChild>
              <Button size="sm" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button size="sm" variant="destructive" onClick={handleReset}>
              Reset Starter Files
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
