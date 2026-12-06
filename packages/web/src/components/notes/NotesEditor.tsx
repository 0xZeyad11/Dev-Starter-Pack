import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../../lib/api';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { MarkdownBlock } from '../ui/markdown';
import { Textarea } from '../ui/textarea';

export function NotesEditor({
  targetType,
  targetId,
  initialContent,
  initialUpdatedAt,
}: {
  targetType: 'pattern' | 'challenge';
  targetId: string;
  initialContent: string;
  initialUpdatedAt: string | null;
}) {
  const [content, setContent] = useState(initialContent);
  const [updatedAt, setUpdatedAt] = useState<string | null>(initialUpdatedAt);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [mode, setMode] = useState<'write' | 'preview'>('write');

  useEffect(() => {
    setContent(initialContent);
    setUpdatedAt(initialUpdatedAt);
  }, [initialContent, initialUpdatedAt, targetId]);

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await api.saveNote(targetType, targetId, content);
      setUpdatedAt(res.note.updatedAt);
      setStatus('Saved locally');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-cc-heading">
            Personal Learning Notes
          </span>
          <div
            role="group"
            aria-label="Note view mode"
            className="inline-flex rounded border border-cc-border-strong bg-cc-well p-0.5 text-[11px]"
          >
            <button
              type="button"
              aria-pressed={mode === 'write'}
              onClick={() => setMode('write')}
              className={cn(
                'rounded px-2 py-0.5 font-medium transition-colors',
                mode === 'write'
                  ? 'bg-cc-elevated text-cc-heading'
                  : 'text-cc-secondary hover:text-cc-heading',
              )}
            >
              Write
            </button>
            <button
              type="button"
              aria-pressed={mode === 'preview'}
              onClick={() => setMode('preview')}
              className={cn(
                'rounded px-2 py-0.5 font-medium transition-colors',
                mode === 'preview'
                  ? 'bg-cc-accent font-semibold text-cc-accent-ink'
                  : 'text-cc-secondary hover:text-cc-heading',
              )}
            >
              Preview
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-cc-muted">
          {updatedAt && <span>Updated {new Date(updatedAt).toLocaleString()}</span>}
          {status && <span className="text-cc-pass">{status}</span>}
        </div>
      </div>

      {mode === 'write' ? (
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write Markdown notes: ## Key Trade-off, `invariants`, **bold**, $T = 1/u$, - bullets..."
          className="min-h-[160px] font-mono text-sm"
        />
      ) : (
        <div className="min-h-[160px] rounded-md border border-cc-border bg-cc-well p-4">
          {content.trim() ? (
            <MarkdownBlock content={content} />
          ) : (
            <p className="text-sm text-cc-muted">Nothing written yet. Switch to Write to draft notes.</p>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button size="sm" variant="secondary" onClick={handleSave} disabled={saving}>
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Note'}
        </Button>
      </div>
    </div>
  );
}
