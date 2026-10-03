import {
  EvidenceRecord,
  ProviderType,
  ResearchRun,
  SourceFailure,
} from '../types/index.js';
import { IResearchProvider, ProviderExecutionResult } from './MockResearchProvider.js';
import { isSafePublicUrl } from './ResearchSetup.js';

export interface LiveProviderConfig {
  apiKey?: string;
  maxResultsPerCompetitor?: number;
  timeoutMs?: number;
  maxRetries?: number;
  customFetch?: typeof fetch;
}

export class LiveResearchProvider implements IResearchProvider {
  private apiKey?: string;
  private maxResultsPerCompetitor: number;
  private timeoutMs: number;
  private maxRetries: number;
  private fetchFn: typeof fetch;

  constructor(config?: LiveProviderConfig) {
    this.apiKey = config?.apiKey || process.env.LIVE_SEARCH_API_KEY;
    this.maxResultsPerCompetitor = config?.maxResultsPerCompetitor || 3;
    this.timeoutMs = config?.timeoutMs || 5000;
    this.maxRetries = config?.maxRetries || 2;
    this.fetchFn = config?.customFetch || fetch;
  }

  async execute(
    run: ResearchRun,
    options?: { simulateFailure?: boolean }
  ): Promise<ProviderExecutionResult> {
    // T14: If no key is configured, reject with clear instructions
    if (!this.apiKey) {
      throw new Error(
        'Live search provider is unconfigured: LIVE_SEARCH_API_KEY is not set. Switch to Mock mode or provide a valid API key in environment variables.'
      );
    }

    const evidence: EvidenceRecord[] = [];
    const failures: SourceFailure[] = [];
    let recordCounter = 1;

    for (const comp of run.competitors) {
      if (options?.simulateFailure) {
        failures.push({
          competitorId: comp.id,
          sourceUrl: comp.url || `https://${comp.name.toLowerCase()}.com`,
          reason: 'Simulated live provider rate-limit (HTTP 429 Too Many Requests)',
          timestamp: new Date().toISOString(),
        });
        continue;
      }

      try {
        const query = `${comp.name} ${run.category} pricing features integrations`;
        const items = await this.queryWithRetry(query);

        // Cap results per competitor
        const cappedItems = items.slice(0, this.maxResultsPerCompetitor);

        for (const item of cappedItems) {
          // SSRF / Safe URL validation
          if (!isSafePublicUrl(item.url)) {
            continue;
          }

          evidence.push({
            id: `ev_live_${recordCounter++}`,
            competitorId: comp.id,
            sourceTitle: item.title || `${comp.name} Public Source`,
            sourceUrl: item.url,
            excerpt: item.snippet || item.title || '',
            sourceType: this.inferSourceType(item.url, item.snippet),
            retrievedAt: new Date().toISOString(),
            provider: 'live',
          });
        }
      } catch (err) {
        failures.push({
          competitorId: comp.id,
          sourceUrl: comp.url || `https://${comp.name.toLowerCase()}.com`,
          reason: (err as Error).message,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return {
      evidence,
      failures,
      provider: 'live',
    };
  }

  private inferSourceType(url: string, snippet?: string): EvidenceRecord['sourceType'] {
    const text = `${url} ${snippet || ''}`.toLowerCase();
    if (text.includes('pricing') || text.includes('/plans') || text.includes('$/mo')) {
      return 'pricing_page';
    }
    if (text.includes('/docs') || text.includes('/documentation') || text.includes('/api')) {
      return 'docs';
    }
    if (text.includes('review') || text.includes('g2.com') || text.includes('capterra.com')) {
      return 'review';
    }
    return 'official_site';
  }

  private async queryWithRetry(
    query: string
  ): Promise<Array<{ title: string; url: string; snippet: string }>> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

        // Standard JSON search payload (Tavily/Serp-like format)
        const response = await this.fetchFn('https://api.searchprovider.test/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({ query, limit: this.maxResultsPerCompetitor }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status === 429) {
          throw new Error('Rate limit exceeded (HTTP 429). Please wait before querying again.');
        }

        if (!response.ok) {
          throw new Error(`Search provider returned HTTP error: ${response.status}`);
        }

        const data = await response.json();
        return (data.results || []).map((r: any) => ({
          title: String(r.title || ''),
          url: String(r.url || ''),
          snippet: String(r.content || r.snippet || ''),
        }));
      } catch (err: any) {
        lastError = err;
        if (err.name === 'AbortError') {
          lastError = new Error(`Search request timed out after ${this.timeoutMs}ms`);
        }
        // Small backoff before next attempt
        if (attempt < this.maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
        }
      }
    }

    throw lastError || new Error('Search failed after retries');
  }
}
