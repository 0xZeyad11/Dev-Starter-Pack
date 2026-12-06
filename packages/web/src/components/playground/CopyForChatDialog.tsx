import { useMemo, useState } from 'react';
import { Check, Copy, FileJson, MessageSquareCode } from 'lucide-react';
import {
  formatChallengeForChatAi,
  type AiReviewRecord,
  type ArchitecturalValidationResult,
  type ChallengeFile,
  type ChatExportFormat,
  type ExecutionResult,
  type PublicChallenge,
  type SupportedLanguage,
} from '@dp/shared';
import { api } from '../../lib/api';
import { Button } from '../ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Textarea } from '../ui/textarea';

export function CopyForChatDialog({
  open,
  onOpenChange,
  challenge,
  files,
  language = 'typescript',
  executionResult,
  validationResult,
  initialTab = 'export',
  onImportedReview,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  challenge: PublicChallenge;
  files: ChallengeFile[];
  language?: SupportedLanguage;
  executionResult: ExecutionResult | null;
  validationResult: ArchitecturalValidationResult | null;
  initialTab?: 'export' | 'import';
  onImportedReview: (record: AiReviewRecord) => void;
}) {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>(initialTab);
  const [format, setFormat] = useState<ChatExportFormat>('markdown');
  const [includeTestResults, setIncludeTestResults] = useState(true);
  const [copied, setCopied] = useState(false);

  const [sourceLabel, setSourceLabel] = useState('ChatGPT / Claude / Gemini');
  const [rawReply, setRawReply] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const promptText = useMemo(
    () =>
      formatChallengeForChatAi({
        challenge,
        files,
        language,
        executionResult,
        validationResult,
        format,
        includeTestResults,
      }),
    [challenge, files, language, executionResult, validationResult, format, includeTestResults],
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(promptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawReply.trim()) return;
    setImporting(true);
    setImportError(null);
    try {
      const res = await api.importAiReview(challenge.id, {
        rawResponse: rawReply,
        sourceLabel: sourceLabel.trim() || undefined,
        files,
        language,
      });
      onImportedReview(res.review);
      setRawReply('');
      onOpenChange(false);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import review JSON');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setActiveTab(initialTab);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogTitle className="flex items-center gap-2">
          <MessageSquareCode className="h-4 w-4 text-blue-400" />
          Review with Any Chat AI (No API Key Needed)
        </DialogTitle>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'export' | 'import')}
          className="mt-3"
        >
          <TabsList>
            <TabsTrigger value="export">1. Copy Prompt &amp; Code</TabsTrigger>
            <TabsTrigger value="import">2. Paste Chat AI Reply (Optional)</TabsTrigger>
          </TabsList>

          <TabsContent value="export" className="mt-3 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFormat('markdown')}
                  className={`rounded border px-2.5 py-1 text-xs cursor-pointer ${
                    format === 'markdown'
                      ? 'border-blue-500/60 bg-blue-950/40 text-blue-200'
                      : 'border-[#27272a] bg-[#09090b] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Conversational Markdown
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('json-review')}
                  className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs cursor-pointer ${
                    format === 'json-review'
                      ? 'border-blue-500/60 bg-blue-950/40 text-blue-200'
                      : 'border-[#27272a] bg-[#09090b] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <FileJson className="h-3 w-3" />
                  Structured JSON (for Import)
                </button>
              </div>

              <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTestResults}
                  onChange={(e) => setIncludeTestResults(e.target.checked)}
                  className="accent-blue-500"
                />
                Include test &amp; AST results
              </label>
            </div>

            <Textarea
              readOnly
              value={promptText}
              className="min-h-[260px] font-mono text-[11px] leading-relaxed text-zinc-300"
            />

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-500">
                Includes {files.length} file(s), challenge requirements, and sanitized local evaluation.
              </span>
              <div className="flex items-center gap-2">
                <DialogClose asChild>
                  <Button size="sm" variant="secondary">
                    Close
                  </Button>
                </DialogClose>
                <Button size="sm" onClick={handleCopy}>
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied to Clipboard' : 'Copy Prompt'}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="import" className="mt-3 text-xs">
            <form onSubmit={handleImport} className="space-y-3">
              <p className="text-zinc-400">
                Use the <span className="font-medium text-zinc-200">Structured JSON</span> format in Step 1, paste your Chat AI&apos;s JSON reply below, and save it into your local review history.
              </p>

              <div>
                <label className="mb-1 block text-zinc-400">Chat AI Label (optional)</label>
                <Input
                  value={sourceLabel}
                  onChange={(e) => setSourceLabel(e.target.value)}
                  placeholder="e.g. ChatGPT, Claude, Gemini"
                />
              </div>

              <div>
                <label className="mb-1 block text-zinc-400">Chat AI JSON Response</label>
                <Textarea
                  value={rawReply}
                  onChange={(e) => setRawReply(e.target.value)}
                  placeholder='Paste the ```json ... ``` response from your Chat AI here...'
                  className="min-h-[200px] font-mono text-[11px]"
                  required
                />
              </div>

              {importError && (
                <div className="rounded border border-red-900 bg-red-950/40 p-2 text-red-300">
                  {importError}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button type="button" size="sm" variant="secondary">
                    Cancel
                  </Button>
                </DialogClose>
                <Button type="submit" size="sm" disabled={importing || !rawReply.trim()}>
                  {importing ? 'Saving...' : 'Save Review Locally'}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
