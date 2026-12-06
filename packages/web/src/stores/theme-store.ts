import { create } from 'zustand';

export type AppThemeId = 'gruvbox-black' | 'tokyo-night';

export interface AppThemeDefinition {
  id: AppThemeId;
  name: string;
  shortLabel: string;
  description: string;
  monacoTheme: 'dp-gruvbox-black' | 'dp-dark';
  swatches: readonly [string, string, string, string, string];
}

export const THEME_STORAGE_KEY = 'corecraft-theme';
export const DEFAULT_THEME: AppThemeId = 'gruvbox-black';

export const APP_THEMES: readonly AppThemeDefinition[] = [
  {
    id: 'gruvbox-black',
    name: 'Gruvbox',
    shortLabel: 'Gruvbox',
    description:
      'A warm, low-glare dark theme with charcoal surfaces, creamy text, and Gruvbox gold, green, orange, and red accents.',
    monacoTheme: 'dp-gruvbox-black',
    swatches: ['#282828', '#3c3836', '#fabd2f', '#b8bb26', '#fe8019'],
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    shortLabel: 'Tokyo Night',
    description:
      'Cool midnight indigo studio surfaces with cobalt #7aa2f7, cyan #7dcfff, and emerald #9ece6a syntax accents.',
    monacoTheme: 'dp-dark',
    swatches: ['#16161e', '#1f2335', '#7aa2f7', '#9ece6a', '#e0af68'],
  },
];

export function isValidThemeId(raw: string | null | undefined): raw is AppThemeId {
  return raw === 'gruvbox-black' || raw === 'tokyo-night';
}

export function readStoredTheme(): AppThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidThemeId(raw) ? raw : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyThemeToDocument(theme: AppThemeId): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
  }
}

export function getMonacoThemeForAppTheme(theme: AppThemeId): 'dp-gruvbox-black' | 'dp-dark' {
  return theme === 'gruvbox-black' ? 'dp-gruvbox-black' : 'dp-dark';
}

interface ThemeState {
  theme: AppThemeId;
  setTheme: (theme: AppThemeId) => void;
  cycleTheme: () => void;
}

const initialTheme = readStoredTheme();
applyThemeToDocument(initialTheme);

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialTheme,
  setTheme: (theme) => {
    applyThemeToDocument(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
    set({ theme });
  },
  cycleTheme: () => {
    const current = get().theme;
    const next: AppThemeId = current === 'gruvbox-black' ? 'tokyo-night' : 'gruvbox-black';
    get().setTheme(next);
  },
}));
