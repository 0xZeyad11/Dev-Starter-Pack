import type { AiProviderType, AiSettingsPublic } from '@dp/shared';
import type { PlaygroundRepository, StoredAiSettings } from '../db/repository.js';

export interface AiProvider {
  readonly providerName: string;
  readonly modelName: string;
  generateReview(systemPrompt: string, userPrompt: string): Promise<string>;
}

export class AiConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiConfigurationError';
  }
}

export class OpenAiCompatibleProvider implements AiProvider {
  readonly providerName: string;
  readonly modelName: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly headers: Record<string, string>;

  constructor(opts: {
    baseUrl?: string;
    model: string;
    apiKey: string;
    providerName?: string;
    headers?: Record<string, string>;
  }) {
    this.baseUrl = (opts.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    this.providerName = opts.providerName ?? 'openai-compatible';
    this.modelName = opts.model;
    this.apiKey = opts.apiKey;
    this.headers = opts.headers ?? {};
  }

  async generateReview(systemPrompt: string, userPrompt: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        ...this.headers,
      },
      body: JSON.stringify({
        model: this.modelName,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const providerLabel =
        this.providerName === 'openai-compatible' ? 'OpenAI-compatible' : this.providerName;
      throw new Error(`${providerLabel} API error (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty response from OpenAI-compatible provider.');
    return content;
  }
}

export class AnthropicProvider implements AiProvider {
  readonly providerName = 'anthropic';
  readonly modelName: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(opts: { baseUrl?: string; model: string; apiKey: string }) {
    this.baseUrl = (opts.baseUrl || 'https://api.anthropic.com').replace(/\/+$/, '');
    this.modelName = opts.model;
    this.apiKey = opts.apiKey;
  }

  async generateReview(systemPrompt: string, userPrompt: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.modelName,
        max_tokens: 2048,
        temperature: 0.2,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!res.ok) {
      throw new Error(`Anthropic API error (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === 'text')?.text;
    if (!text) throw new Error('Empty response from Anthropic provider.');
    return text;
  }
}

export class GeminiProvider implements AiProvider {
  readonly providerName = 'gemini';
  readonly modelName: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(opts: { baseUrl?: string; model: string; apiKey: string }) {
    this.baseUrl = (opts.baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(
      /\/+$/,
      '',
    );
    this.modelName = opts.model;
    this.apiKey = opts.apiKey;
  }

  async generateReview(systemPrompt: string, userPrompt: string): Promise<string> {
    const url = `${this.baseUrl}/models/${encodeURIComponent(this.modelName)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini provider.');
    return text;
  }
}

export class OllamaProvider implements AiProvider {
  readonly providerName = 'ollama';
  readonly modelName: string;
  private readonly baseUrl: string;

  constructor(opts: { baseUrl?: string; model: string }) {
    this.baseUrl = (opts.baseUrl || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    this.modelName = opts.model;
  }

  async generateReview(systemPrompt: string, userPrompt: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.modelName,
        stream: false,
        format: 'json',
        options: { temperature: 0.2 },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama API error (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as { message?: { content?: string } };
    const content = data.message?.content;
    if (!content) throw new Error('Empty response from Ollama provider.');
    return content;
  }
}

export function resolveAiSettings(
  repo: PlaygroundRepository,
  env: NodeJS.ProcessEnv = process.env,
): StoredAiSettings | null {
  const stored = repo.getStoredAiSettings();
  if (stored && stored.model) return stored;

  const envProvider = env.AI_PROVIDER?.trim() as AiProviderType | undefined;
  const envModel = env.AI_MODEL?.trim();
  if (!envProvider || !envModel) return null;

  return {
    provider: envProvider,
    baseUrl: env.AI_BASE_URL?.trim() || undefined,
    model: envModel,
    apiKey: env.AI_API_KEY?.trim() || undefined,
  };
}

export function toPublicAiSettings(config: StoredAiSettings | null): AiSettingsPublic {
  if (!config) {
    return {
      configured: false,
      provider: null,
      baseUrl: null,
      model: null,
      hasApiKey: false,
    };
  }
  return {
    configured: config.provider === 'ollama' ? Boolean(config.model) : Boolean(config.apiKey),
    provider: config.provider,
    baseUrl: config.baseUrl ?? null,
    model: config.model,
    hasApiKey: Boolean(config.apiKey),
  };
}

export function createAiProvider(config: StoredAiSettings | null): AiProvider {
  if (!config) {
    throw new AiConfigurationError(
      'AI provider is not configured. Configure an optional provider in Settings or .env to enable AI architectural reviews.',
    );
  }

  switch (config.provider) {
    case 'ollama':
      return new OllamaProvider({ baseUrl: config.baseUrl, model: config.model });
    case 'openai-compatible':
      if (!config.apiKey) throw new AiConfigurationError('API key is required for OpenAI-compatible provider.');
      return new OpenAiCompatibleProvider({
        baseUrl: config.baseUrl,
        model: config.model,
        apiKey: config.apiKey,
      });
    case 'openrouter':
      if (!config.apiKey) throw new AiConfigurationError('API key is required for OpenRouter provider.');
      return new OpenAiCompatibleProvider({
        baseUrl: config.baseUrl || 'https://openrouter.ai/api/v1',
        model: config.model,
        apiKey: config.apiKey,
        providerName: 'OpenRouter',
        headers: { 'X-Title': 'CoreCraft' },
      });
    case 'anthropic':
      if (!config.apiKey) throw new AiConfigurationError('API key is required for Anthropic provider.');
      return new AnthropicProvider({
        baseUrl: config.baseUrl,
        model: config.model,
        apiKey: config.apiKey,
      });
    case 'gemini':
      if (!config.apiKey) throw new AiConfigurationError('API key is required for Gemini provider.');
      return new GeminiProvider({
        baseUrl: config.baseUrl,
        model: config.model,
        apiKey: config.apiKey,
      });
  }
}
