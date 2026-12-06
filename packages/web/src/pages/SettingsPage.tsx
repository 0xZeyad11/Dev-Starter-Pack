import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Keyboard,
  Palette,
  Save,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import type { AiProviderType, SdDifficulty } from '@dp/shared';
import { api, type HealthResponse } from '../lib/api';
import { sdApi } from '../lib/sd-api';
import { useEditorPrefs } from '../lib/editor-prefs';
import { cn } from '../lib/utils';
import { APP_THEMES, useThemeStore } from '../stores/theme-store';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { MarkdownHeading, MarkdownInline } from '../components/ui/markdown';

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [prefs, updatePrefs] = useEditorPrefs();
  const { theme, setTheme } = useThemeStore();
  const [provider, setProvider] = useState<AiProviderType>('ollama');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('qwen2.5-coder:7b');
  const [apiKey, setApiKey] = useState('');
  const [hasExistingKey, setHasExistingKey] = useState(false);
  const [savedProvider, setSavedProvider] = useState<AiProviderType | null>(null);
  const [savedHasApiKey, setSavedHasApiKey] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('Local Architect');
  const [targetLevel, setTargetLevel] = useState<SdDifficulty>('mid');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(30);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);

  useEffect(() => {
    api.getHealth().then((res) => {
      setHealth(res);
      if (res.ai.provider) setProvider(res.ai.provider);
      setSavedProvider(res.ai.provider);
      if (res.ai.baseUrl) setBaseUrl(res.ai.baseUrl);
      if (res.ai.model) setModel(res.ai.model);
      setHasExistingKey(res.ai.hasApiKey);
      setSavedHasApiKey(res.ai.hasApiKey);
    });
    sdApi
      .getProfile()
      .then((res) => {
        setDisplayName(res.profile.displayName);
        setTargetLevel(res.profile.targetLevel);
        setDailyGoalMinutes(res.profile.dailyGoalMinutes);
      })
      .catch(() => {
        // Ignore if server offline
      });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatus(null);
    try {
      await sdApi.updateProfile({
        displayName: displayName.trim() || 'Local Architect',
        targetLevel,
        dailyGoalMinutes: Number(dailyGoalMinutes) || 30,
      });
      await queryClient.invalidateQueries({ queryKey: ['sd'] });
      setProfileStatus('Learner profile saved.');
    } catch (err) {
      setProfileStatus(err instanceof Error ? err.message : 'Failed to save profile');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const saved = await api.saveAiSettings({
        provider,
        baseUrl: baseUrl.trim() || undefined,
        model: model.trim(),
        apiKey: apiKey.trim() || undefined,
      });
      setHasExistingKey(saved.hasApiKey);
      setSavedProvider(saved.provider);
      setSavedHasApiKey(saved.hasApiKey);
      setApiKey('');
      setStatusMsg('AI settings saved locally.');
      const refreshed = await api.getHealth();
      setHealth(refreshed);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  const handleProviderChange = (nextProvider: AiProviderType) => {
    if (nextProvider === 'openrouter' && model === 'qwen2.5-coder:7b') {
      setModel('openrouter/auto');
    } else if (nextProvider === 'ollama' && model === 'openrouter/auto') {
      setModel('qwen2.5-coder:7b');
    }
    if (nextProvider !== provider) {
      setApiKey('');
      setHasExistingKey(nextProvider === savedProvider && savedHasApiKey);
    }
    setProvider(nextProvider);
  };

  return (
    <div className="space-y-4">
      <div className="border-b border-cc-border pb-3 space-y-1">
        <div className="font-mono text-[11px] text-cc-muted">[CFG] STUDIO PREFERENCES</div>
        <MarkdownHeading level={1} underline={false}>
          Platform Settings &amp; Diagnostics
        </MarkdownHeading>
        <p className="text-[15px] text-cc-secondary">
          <MarkdownInline text="Deterministic testing, System Design grading, and architectural validation work completely offline without any AI key." />
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-cc-accent" aria-hidden="true" /> Appearance &amp; Color
            Theme
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {APP_THEMES.map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(item.id)}
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
                  active
                    ? 'border-cc-accent bg-cc-elevated text-cc-heading'
                    : 'border-cc-border bg-cc-well text-cc-primary hover:border-cc-border-control',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-cc-heading">{item.name}</div>
                    <p className="text-xs leading-relaxed text-cc-secondary">{item.description}</p>
                  </div>
                  {active && <Badge variant="info">Active</Badge>}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="font-mono text-[11px] text-cc-muted">Palette:</span>
                  <div className="flex items-center gap-1.5">
                    {item.swatches.map((swatch) => (
                      <span
                        key={swatch}
                        className="h-4 w-4 rounded-sm border border-cc-border-strong"
                        style={{ backgroundColor: swatch }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {health?.runner.available ? (
                <ShieldCheck className="h-4 w-4 text-cc-pass" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-cc-warn" aria-hidden="true" />
              )}
              Isolated Execution Environment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-cc-primary">
            <div className="flex items-center justify-between rounded border border-cc-border bg-cc-well p-3">
              <span>Active Runner Mode</span>
              <Badge variant={health?.runner.available ? 'success' : 'warning'}>
                {health?.runner.mode ?? 'unknown'}
              </Badge>
            </div>
            <p className="text-cc-secondary">{health?.runner.message}</p>
            <div className="rounded border border-cc-border bg-cc-well p-3 font-mono text-xs text-cc-primary">
              <div># Build the hardened non-root Docker runner image:</div>
              <div className="mt-1 text-cc-accent">npm run docker:build</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-cc-accent" aria-hidden="true" /> Optional
              AI Reviewer Provider
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-3 text-sm">
              <div>
                <label htmlFor="ai-provider" className="mb-1 block text-cc-secondary">
                  Provider
                </label>
                <select
                  id="ai-provider"
                  value={provider}
                  onChange={(e) => handleProviderChange(e.target.value as AiProviderType)}
                  className="min-h-[44px] sm:min-h-0 sm:h-9 w-full rounded border border-cc-border-control bg-cc-well px-2.5 text-xs text-cc-heading"
                >
                  <option value="ollama">Ollama (Local, no API key required)</option>
                  <option value="openrouter">OpenRouter (multiple models, one API key)</option>
                  <option value="openai-compatible">OpenAI-Compatible API</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="gemini">Google Gemini</option>
                </select>
              </div>

              <div>
                <label htmlFor="ai-model" className="mb-1 block text-cc-secondary">
                  Model ID
                </label>
                <Input
                  id="ai-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={provider === 'openrouter' ? 'openrouter/auto' : 'e.g. qwen2.5-coder:7b, gpt-4o-mini'}
                  required
                />
                {provider === 'openrouter' && (
                  <p className="mt-1 text-xs text-cc-secondary">
                    Enter an OpenRouter model slug, or use <code className="md-inline-code">openrouter/auto</code> to let OpenRouter route the request.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="ai-base-url" className="mb-1 block text-cc-secondary">
                  Base URL (optional)
                </label>
                <Input
                  id="ai-base-url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={
                    provider === 'ollama'
                      ? 'http://127.0.0.1:11434'
                      : provider === 'openrouter'
                        ? 'https://openrouter.ai/api/v1 (default)'
                        : 'Leave blank for default provider endpoint'
                  }
                />
              </div>

              {provider !== 'ollama' && (
                <div>
                  <label htmlFor="ai-api-key" className="mb-1 block text-cc-secondary">
                    API Key {hasExistingKey && <span className="text-cc-pass">(configured)</span>}
                  </label>
                  <Input
                    id="ai-api-key"
                    type="password"
                    value={apiKey}
                    required={!hasExistingKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={hasExistingKey ? 'Leave blank to keep stored key' : 'Enter API key'}
                  />
                  {provider === 'openrouter' && (
                    <p className="mt-1 text-xs text-cc-secondary">
                      <a
                        href="https://openrouter.ai/settings/keys"
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-cc-accent hover:underline"
                      >
                        Get an OpenRouter API key
                      </a>
                      . The key is stored with this CoreCraft instance; challenge code and review prompts are sent to OpenRouter when you request a review.
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-cc-secondary">{statusMsg}</span>
                <Button type="submit">
                  <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save AI Config
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-cc-accent" aria-hidden="true" /> Editor Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <label
              htmlFor="pref-vim"
              className="flex min-h-[44px] items-center justify-between gap-3 rounded border border-cc-border bg-cc-well p-3"
            >
              <div>
                <div className="font-semibold text-cc-heading">Vim Keybindings</div>
                <div className="text-xs text-cc-secondary">
                  Enable Normal, Insert, and Visual modes, motions, and :w draft saving in Monaco Editor.
                </div>
              </div>
              <input
                id="pref-vim"
                type="checkbox"
                checked={prefs.vimMode}
                onChange={(e) => updatePrefs({ vimMode: e.target.checked })}
                className="h-4 w-4 accent-cc-accent"
              />
            </label>

            <label
              htmlFor="pref-rel-lines"
              className="flex min-h-[44px] items-center justify-between gap-3 rounded border border-cc-border bg-cc-well p-3"
            >
              <div>
                <div className="font-semibold text-cc-heading">Relative Line Numbers (in Vim mode)</div>
                <div className="text-xs text-cc-secondary">
                  Display relative line offsets alongside the active cursor line when Vim mode is enabled.
                </div>
              </div>
              <input
                id="pref-rel-lines"
                type="checkbox"
                checked={prefs.relativeLineNumbers}
                onChange={(e) => updatePrefs({ relativeLineNumbers: e.target.checked })}
                className="h-4 w-4 accent-cc-accent"
              />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-cc-accent" aria-hidden="true" /> System Design Learner
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="sd-display-name" className="mb-1 block text-cc-secondary">
                  Display Name
                </label>
                <Input
                  id="sd-display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Local Architect"
                  required
                />
              </div>

              <div>
                <label htmlFor="sd-target-level" className="mb-1 block text-cc-secondary">
                  Target Interview Level
                </label>
                <select
                  id="sd-target-level"
                  value={targetLevel}
                  onChange={(e) => setTargetLevel(e.target.value as SdDifficulty)}
                  className="min-h-[44px] sm:min-h-0 sm:h-9 w-full rounded border border-cc-border-control bg-cc-well px-2.5 text-xs text-cc-heading"
                >
                  <option value="junior">Junior Backend Engineer</option>
                  <option value="mid">Mid-Level Backend Engineer</option>
                  <option value="senior">Senior System Design</option>
                </select>
              </div>

              <div>
                <label htmlFor="sd-daily-goal" className="mb-1 block text-cc-secondary">
                  Daily Goal (minutes)
                </label>
                <Input
                  id="sd-daily-goal"
                  type="number"
                  min={5}
                  max={240}
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                  required
                />
              </div>

              <div className="flex items-center justify-between pt-1 sm:col-span-2">
                <span className="text-[11px] text-cc-secondary">{profileStatus}</span>
                <Button type="submit">
                  <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save Learner Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
