import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../../lib/api';
import { Button } from '../ui/button';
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
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-300">Personal Learning Notes</span>
        <div className="flex items-center gap-2 text-[11px] text-zinc-500">
          {updatedAt && <span>Updated {new Date(updatedAt).toLocaleString()}</span>}
          {status && <span className="text-emerald-400">{status}</span>}
        </div>
      </div>
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Capture trade-offs, invariants, and architectural takeaways..."
        className="min-h-[140px] font-mono text-xs"
      />
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" onClick={handleSave} disabled={saving}>
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Note'}
        </Button>
      </div>
    </div>
  );
}
