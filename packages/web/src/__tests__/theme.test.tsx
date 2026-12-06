import '@testing-library/jest-dom/vitest';
import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../components/layout/AppShell';
import { api } from '../lib/api';
import { createAppQueryClient } from '../lib/query-client';
import { sdApi } from '../lib/sd-api';
import { SettingsPage } from '../pages/SettingsPage';
import { DEFAULT_THEME, THEME_STORAGE_KEY, useThemeStore } from '../stores/theme-store';

function installMemoryStorage(): Storage {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: mockStorage,
  });
  return mockStorage;
}

function renderWithProviders(ui: ReactNode, initialPath = '/') {
  const client = createAppQueryClient();
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('CoreCraft Multi-Theme Switcher', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    if (typeof window.localStorage?.clear !== 'function') {
      installMemoryStorage();
    } else {
      window.localStorage.clear();
    }
    useThemeStore.getState().setTheme(DEFAULT_THEME);
    vi.spyOn(api, 'getHealth').mockResolvedValue({
      status: 'ok',
      database: 'sqlite',
      runner: { mode: 'subprocess', available: true, message: 'ok' },
      ai: {
        provider: 'ollama',
        model: 'qwen',
        baseUrl: '',
        hasApiKey: false,
        configured: false,
      },
    });
    vi.spyOn(sdApi, 'getProfile').mockResolvedValue({
      profile: {
        id: 'local-learner',
        displayName: 'Local Architect',
        targetLevel: 'mid',
        dailyGoalMinutes: 30,
        totalXp: 0,
        createdAt: '2026-12-06T00:00:00.000Z',
        updatedAt: '2026-12-06T00:00:00.000Z',
      },
    });
  });

  it('defaults to CoreCraft Light and toggles themes via AppShell header switcher', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/" element={<AppShell><div>Home</div></AppShell>} />
      </Routes>,
      '/',
    );

    expect(document.documentElement.dataset.theme).toBe('gruvbox-black');
    const switchBtn = screen.getByRole('button', { name: 'Switch color theme' });
    expect(switchBtn).toHaveTextContent('CoreCraft Light');

    await user.click(switchBtn);

    expect(document.documentElement.dataset.theme).toBe('tokyo-night');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('tokyo-night');
    expect(switchBtn).toHaveTextContent('Tokyo Night');

    await user.click(switchBtn);
    expect(document.documentElement.dataset.theme).toBe('gruvbox-black');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('gruvbox-black');
  });

  it('switches themes with aria-pressed state from SettingsPage theme selector', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>,
      '/settings',
    );

    const gruvboxCard = screen.getByRole('button', { name: /CoreCraft Light/i });
    const tokyoCard = screen.getByRole('button', { name: /Tokyo Night/i });

    expect(gruvboxCard).toHaveAttribute('aria-pressed', 'true');
    expect(tokyoCard).toHaveAttribute('aria-pressed', 'false');

    await user.click(tokyoCard);

    expect(document.documentElement.dataset.theme).toBe('tokyo-night');
    expect(tokyoCard).toHaveAttribute('aria-pressed', 'true');
    expect(gruvboxCard).toHaveAttribute('aria-pressed', 'false');
  });
});
