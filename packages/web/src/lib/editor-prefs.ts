import { useCallback, useEffect, useState } from 'react';

export interface EditorPreferences {
  vimMode: boolean;
  relativeLineNumbers: boolean;
}

const STORAGE_KEY = 'dp_editor_prefs_v1';
const SYNC_EVENT = 'dp:editor-prefs-changed';

const DEFAULT_PREFS: EditorPreferences = {
  vimMode: false,
  relativeLineNumbers: true,
};

function readPrefs(): EditorPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<EditorPreferences>;
    return {
      vimMode: typeof parsed.vimMode === 'boolean' ? parsed.vimMode : DEFAULT_PREFS.vimMode,
      relativeLineNumbers:
        typeof parsed.relativeLineNumbers === 'boolean'
          ? parsed.relativeLineNumbers
          : DEFAULT_PREFS.relativeLineNumbers,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function writePrefs(prefs: EditorPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: prefs }));
  } catch {
    // Ignore storage quota errors
  }
}

export function useEditorPrefs(): [
  EditorPreferences,
  (patch: Partial<EditorPreferences>) => void,
] {
  const [prefs, setPrefs] = useState<EditorPreferences>(() => readPrefs());

  useEffect(() => {
    const onSync = (event: Event) => {
      const custom = event as CustomEvent<EditorPreferences>;
      if (custom.detail) setPrefs(custom.detail);
      else setPrefs(readPrefs());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setPrefs(readPrefs());
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<EditorPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      writePrefs(next);
      return next;
    });
  }, []);

  return [prefs, updatePrefs];
}
