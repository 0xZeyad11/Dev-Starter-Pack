import { useEffect, useState } from 'react';
import { Keyboard, Save, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import type { AiProviderType } from '@dp/shared';
import { api, type HealthResponse } from '../lib/api';
import { useEditorPrefs } from '../lib/editor-prefs';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';

export function SettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [prefs, updatePrefs] = useEditorPrefs();
  const [provider, setProvider] = useState<AiProviderType>('ollama');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('qwen2.5-coder:7b');
  const [apiKey, setApiKey] = useState('');
  const [hasExistingKey, setHasExistingKey] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    api.getHealth().then((res) => {
      setHealth(res);
      if (res.ai.provider) setProvider(res.ai.provider);
      if (res.ai.baseUrl) setBaseUrl(res.ai.baseUrl);
      if (res.ai.model) setModel(res.ai.model);
      setHasExistingKey(res.ai.hasApiKey);
    });
  }, []);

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
      setApiKey('');
      setStatusMsg('AI settings saved locally.');
      const refreshed = await api.getHealth();
      setHealth(refreshed);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#27272a] pb-4">
        <h1 className="text-base font-semibold text-zinc-100">Platform Settings & Diagnostics</h1>
        <p className="text-xs text-zinc-400">
          Deterministic testing and architectural validation work completely offline without any AI key.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {health?.runner.available ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-400" />
              )}
              Isolated Execution Environment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-zinc-300">
            <div className="flex items-center justify-between rounded border border-[#27272a] bg-[#09090b] p-2.5">
              <span>Active Runner Mode</span>
              <Badge variant={health?.runner.available ? 'success' : 'warning'}>
                {health?.runner.mode ?? 'unknown'}
              </Badge>
            </div>
            <p className="text-zinc-400">{health?.runner.message}</p>
            <div className="rounded border border-[#27272a] bg-[#0c0c0f] p-3 font-mono text-[11px] text-zinc-300">
              <div># Build the hardened non-root Docker runner image:</div>
              <div className="mt-1 text-blue-300">npm run docker:build</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-400" /> Optional AI Architectural Reviewer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-zinc-400">Provider</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as AiProviderType)}
                  className="h-8 w-full rounded border border-[#27272a] bg-[#09090b] px-2.5 text-xs text-zinc-100"
                >
                  <option value="ollama">Ollama (Local, no API key required)</option>
                  <option value="openai-compatible">OpenAI-Compatible API</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="gemini">Google Gemini</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-zinc-400">Model ID</label>
                <Input
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. qwen2.5-coder:7b, gpt-4o-mini, claude-3-5-sonnet-latest"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-zinc-400">Base URL (optional)</label>
                <Input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={
                    provider === 'ollama'
                      ? 'http://127.0.0.1:11434'
                      : 'Leave blank for default provider endpoint'
                  }
                />
              </div>

              {provider !== 'ollama' && (
                <div>
                  <label className="mb-1 block text-zinc-400">
                    API Key {hasExistingKey && <span className="text-emerald-400">(configured)</span>}
                  </label>
                  <Input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={hasExistingKey ? 'Leave blank to keep stored key' : 'Enter API key'}
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-zinc-400">{statusMsg}</span>
                <Button type="submit">
                  <Save className="h-3.5 w-3.5" /> Save AI Config
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-blue-400" /> Editor Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <label className="flex items-center justify-between rounded border border-[#27272a] bg-[#09090b] p-3 cursor-pointer">
            <div>
              <div className="font-medium text-zinc-100">Vim Keybindings</div>
              <div className="text-[11px] text-zinc-400">
                Enable Normal, Insert, and Visual modes, motions, and `:w` draft saving in Monaco Editor.
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.vimMode}
              onChange={(e) => updatePrefs({ vimMode: e.target.checked })}
              className="h-4 w-4 accent-blue-500"
            />
          </label>

          <label className="flex items-center justify-between rounded border border-[#27272a] bg-[#09090b] p-3 cursor-pointer">
            <div>
              <div className="font-medium text-zinc-100">Relative Line Numbers (in Vim mode)</div>
              <div className="text-[11px] text-zinc-400">
                Display relative line offsets alongside the active cursor line when Vim mode is enabled.
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.relativeLineNumbers}
              onChange={(e) => updatePrefs({ relativeLineNumbers: e.target.checked })}
              className="h-4 w-4 accent-blue-500"
            />
          </label>
        </CardContent>
      </Card>
    </div>
  );
}
