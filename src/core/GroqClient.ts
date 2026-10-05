export type GroqTask = 'search' | 'extract' | 'analysis' | 'insights';

export interface GroqClientConfig {
  apiKey?: string;
  /** Overrides the model for every task. */
  model?: string;
  timeoutMs?: number;
  maxRetries?: number;
  customFetch?: typeof fetch;
}

export interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GroqBrowsedPage {
  url: string;
  title: string;
  text: string;
}

export interface GroqSearchResult {
  title: string;
  url: string;
  content: string;
}

export interface GroqBrowseResult {
  content: string;
  searchResults: GroqSearchResult[];
  openedPages: GroqBrowsedPage[];
}

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

// Each task uses a different model so they draw on separate per-model rate limits.
const DEFAULT_MODELS: Record<GroqTask, { env: string; model: string }> = {
  search: { env: 'GROQ_MODEL_SEARCH', model: 'openai/gpt-oss-20b' },
  extract: { env: 'GROQ_MODEL_EXTRACT', model: 'qwen/qwen3.8-27b' },
  analysis: { env: 'GROQ_MODEL_ANALYSIS', model: 'openai/gpt-oss-120b' },
  insights: { env: 'GROQ_MODEL_INSIGHTS', model: 'openai/gpt-oss-20b' },
};

/**
 * Minimal Groq (OpenAI-compatible) chat client with timeouts, retries and
 * support for the built-in `browser_search` tool used for live web research.
 */
export class GroqClient {
  private apiKey?: string;
  private model?: string;
  private timeoutMs: number;
  private maxRetries: number;
  private fetchFn: typeof fetch;
  private attempts = 0;

  get requestCount(): number {
    return this.attempts;
  }

  constructor(config?: GroqClientConfig) {
    this.apiKey = config?.apiKey ?? process.env.GROQ_API_KEY;
    this.model = config?.model;
    this.timeoutMs = config?.timeoutMs || 90000;
    this.maxRetries = config?.maxRetries ?? 4;
    this.fetchFn = config?.customFetch || fetch;
  }

  static isConfigured(): boolean {
    return Boolean(process.env.GROQ_API_KEY);
  }

  get configured(): boolean {
    return Boolean(this.apiKey);
  }

  modelFor(task: GroqTask): string {
    const { env, model } = DEFAULT_MODELS[task];
    return this.model || process.env[env] || model;
  }

  /** Primary model for a task followed by fallbacks used when a model's quota is exhausted. */
  private modelChain(task: GroqTask): string[] {
    const candidates =
      task === 'search'
        ? [this.modelFor('search'), 'openai/gpt-oss-20b', 'openai/gpt-oss-120b'] // browser_search needs gpt-oss
        : [this.modelFor(task), ...Object.keys(DEFAULT_MODELS).map((t) => this.modelFor(t as GroqTask))];
    return Array.from(new Set(candidates));
  }

  private async withFallback(task: GroqTask, body: (model: string) => Record<string, unknown>): Promise<any> {
    let lastError: Error | null = null;
    for (const model of this.modelChain(task)) {
      try {
        return await this.request({ model, ...this.modelOptions(model), ...body(model) });
      } catch (err) {
        lastError = err as Error;
        if (!(err instanceof GroqQuotaError)) throw err;
      }
    }
    throw lastError || new Error('Groq request failed');
  }

  private modelOptions(model: string): Record<string, unknown> {
    // Keep gpt-oss reasoning short to stay within per-minute token budgets
    return model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {};
  }

  /**
   * Requests a JSON object response. Throws if the model output cannot be parsed.
   */
  async completeJson<T = unknown>(
    messages: GroqMessage[],
    options?: { task?: GroqTask; maxTokens?: number }
  ): Promise<T> {
    const data = await this.withFallback(options?.task || 'analysis', () => ({
      messages,
      temperature: 0.2,
      max_completion_tokens: options?.maxTokens || 3000,
      response_format: { type: 'json_object' },
    }));
    const content: string = data?.choices?.[0]?.message?.content || '';
    return parseJsonLoose<T>(content);
  }

  /**
   * Runs a prompt with Groq's browser_search tool enabled and returns the search
   * results and opened page contents captured from the executed tool calls.
   */
  async browse(prompt: string): Promise<GroqBrowseResult> {
    const data = await this.withFallback('search', () => ({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_completion_tokens: 3000,
      tools: [{ type: 'browser_search' }],
      tool_choice: 'required',
    }));

    const message = data?.choices?.[0]?.message || {};
    const searchResults: GroqSearchResult[] = [];
    const openedPages: GroqBrowsedPage[] = [];

    for (const tool of message.executed_tools || []) {
      for (const r of tool?.search_results?.results || []) {
        if (r?.url) {
          searchResults.push({
            title: String(r.title || ''),
            url: String(r.url),
            content: String(r.content || ''),
          });
        }
      }
      if (String(tool?.name || tool?.type || '').includes('open') && typeof tool.output === 'string') {
        const page = parseBrowserOutput(tool.output);
        if (page) openedPages.push(page);
      }
    }

    return { content: String(message.content || ''), searchResults, openedPages };
  }

  private async request(body: Record<string, unknown>): Promise<any> {
    if (!this.apiKey) {
      throw new Error('Groq key is not configured. Add it to your .env file to enable AI analysis.');
    }

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        this.attempts++;
        const response = await this.fetchFn(GROQ_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (response.status === 429 || response.status >= 500) {
          const text = await response.text().catch(() => '');
          const retryAfter = Number(response.headers.get('retry-after')) || 0;
          // Daily quota, or a request larger than the per-minute budget: waiting will not help
          if (/per day|request too large|reduce your message size/i.test(text) || retryAfter > 65) {
            throw new GroqQuotaError(`Groq quota exhausted for ${body.model} (HTTP ${response.status})`);
          }
          if (attempt >= this.maxRetries) {
            throw new Error(`Groq API returned HTTP ${response.status}: ${text.slice(0, 200)}`);
          }
          await sleep(Math.min(Math.max(retryAfter * 1000 + 500, 3000 * (attempt + 1)), 65000));
          continue;
        }

        if (!response.ok) {
          const text = await response.text().catch(() => '');
          throw new Error(`Groq API returned HTTP ${response.status}: ${text.slice(0, 300)}`);
        }

        return await response.json();
      } catch (err: any) {
        lastError = err?.name === 'AbortError'
          ? new Error(`Groq request timed out after ${this.timeoutMs}ms`)
          : err;
        if (attempt < this.maxRetries && !String(lastError?.message).includes('HTTP ')) {
          // Network errors and timeouts are retried; HTTP and quota errors are not
          await sleep(1000 * (attempt + 1));
          continue;
        }
        throw lastError;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    throw lastError || new Error('Groq request failed');
  }
}

export class GroqQuotaError extends Error {}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseJsonLoose<T>(content: string): T {
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '');
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    }
    throw new Error('AI response was not valid JSON');
  }
}

/**
 * Parses the line-numbered text returned by the browser.open tool:
 *   L0:
 *   L1: URL: https://example.com/
 *   L2: Page Title
 *   L3: ...
 */
export function parseBrowserOutput(output: string): GroqBrowsedPage | null {
  const lines = output.split('\n').map((l) => l.replace(/^L\d+:\s?/, ''));
  const urlLine = lines.find((l) => l.startsWith('URL: '));
  if (!urlLine) return null;
  const url = urlLine.slice(5).trim();
  const urlIdx = lines.indexOf(urlLine);
  const title = (lines[urlIdx + 1] || '').trim();
  // The tool wraps text at ~80 columns: rejoin wrapped lines into paragraphs
  const paragraphs: string[] = [];
  let current = '';
  for (const raw of lines.slice(urlIdx + 2)) {
    const line = raw
      .replace(/【\d+†([^†】]*)(?:†[^】]*)?】/g, '$1')
      .replace(/\\+\*/g, '')
      .replace(/^#+\s*|\*\*/g, '')
      .trim();
    if (!line) {
      if (current) paragraphs.push(current);
      current = '';
    } else {
      current = current ? `${current} ${line}` : line;
    }
  }
  if (current) paragraphs.push(current);
  return { url, title, text: paragraphs.join('\n').trim() };
}
