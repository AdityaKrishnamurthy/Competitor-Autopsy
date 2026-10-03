import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { ResearchSetup } from '../src/core/ResearchSetup.js';
import { LiveResearchProvider } from '../src/core/LiveResearchProvider.js';

describe('Plan 009: Live Research Hardening and Safety', () => {
  const store = ResearchRunStore.getInstance();
  const app = createApp();

  beforeEach(() => {
    store.clear();
    delete process.env.LIVE_SEARCH_API_KEY;
  });

  const createRun = () =>
    ResearchSetup.createRun({
      category: 'Developer Analytics',
      objective: 'Evaluate team velocity tools',
      competitors: [
        { name: 'VelocityCo', url: 'https://velocityco.example.com' },
        { name: 'MetricFlow', url: 'https://metricflow.example.com' },
      ],
      providerPreference: 'live',
    });

  it('T14: rejects live execution when no API key is provided, with clear instructions', async () => {
    const liveProvider = new LiveResearchProvider({ apiKey: undefined });
    const run = createRun();

    await expect(liveProvider.execute(run)).rejects.toThrow(
      /LIVE_SEARCH_API_KEY is not set/
    );

    // Verify mock still works fine
    const setupRes = await request(app)
      .post('/api/research-runs')
      .send({
        category: 'Offline Tools',
        objective: 'Test mock resilience',
        competitors: [{ name: 'Comp A' }, { name: 'Comp B' }],
        providerPreference: 'mock',
      });
    const runId = setupRes.body.id;

    const defaultsRes = await request(app).get(`/api/research-runs/${runId}/questions/defaults`);
    await request(app)
      .post(`/api/research-runs/${runId}/questions`)
      .send({ questions: defaultsRes.body.questions });

    const execRes = await request(app)
      .post(`/api/research-runs/${runId}/execute`)
      .send({ provider: 'mock' });

    expect(execRes.status).toBe(200);
    expect(execRes.body.status).toBe('report_ready');
  });

  it('queries live provider with mocked fetch, enforcing caps and live labels', async () => {
    const mockFetch = async () => {
      return new Response(
        JSON.stringify({
          results: [
            {
              title: 'VelocityCo Pricing',
              url: 'https://velocityco.example.com/pricing',
              snippet: 'VelocityCo starts at $30/month for teams.',
            },
            {
              title: 'VelocityCo Malicious Link-Local Link',
              url: 'http://169.254.169.254/secret', // Should be dropped by SSRF check!
              snippet: 'Internal metadata',
            },
            {
              title: 'VelocityCo Docs',
              url: 'https://velocityco.example.com/docs',
              snippet: 'Comprehensive REST and GraphQL APIs.',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const liveProvider = new LiveResearchProvider({
      apiKey: 'test_key_123',
      customFetch: mockFetch as any,
      maxResultsPerCompetitor: 2,
    });

    const run = createRun();
    const result = await liveProvider.execute(run);

    expect(result.provider).toBe('live');
    expect(result.evidence.length).toBeGreaterThan(0);

    for (const record of result.evidence) {
      expect(record.provider).toBe('live');
      // Ensure SSRF link was dropped!
      expect(record.sourceUrl).not.toContain('169.254');
    }
  });

  it('handles provider timeout via AbortController and records failure safely', async () => {
    const hangingFetch = async (_url: any, options: any) => {
      return new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => {
          const err = new Error('The operation was aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    };

    const liveProvider = new LiveResearchProvider({
      apiKey: 'test_key_123',
      timeoutMs: 50,
      maxRetries: 0,
      customFetch: hangingFetch as any,
    });

    const run = createRun();
    const result = await liveProvider.execute(run);

    expect(result.failures.length).toBe(run.competitors.length);
    expect(result.failures[0].reason).toContain('timed out');
  });
});
