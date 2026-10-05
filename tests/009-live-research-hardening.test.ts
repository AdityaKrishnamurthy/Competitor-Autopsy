import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { ResearchSetup } from '../src/core/ResearchSetup.js';
import { LiveResearchProvider, findVerbatim } from '../src/core/LiveResearchProvider.js';
import { GroqClient, parseBrowserOutput } from '../src/core/GroqClient.js';
import { PageFetcher, extractReadableText, isPrivateAddress } from '../src/core/PageFetcher.js';

const PRICING_HTML = `<!doctype html><html><head><title>VelocityCo Pricing</title>
<meta name="description" content="VelocityCo plans for engineering teams.">
<script>window.track = 'IGNORE ME';</script></head>
<body><nav>Home</nav>
<h1>Simple pricing for engineering teams</h1>
<p>The Team plan starts at $30 per user per month, billed annually.</p>
<p>VelocityCo integrates with GitHub, GitLab and Jira in a few clicks.</p>
<p>Get started in minutes with a 14-day free trial, no credit card required.</p>
</body></html>`;

const htmlResponse = (html: string) =>
  new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

describe('Plan 009: Live Research Hardening and Safety', () => {
  const store = ResearchRunStore.getInstance();
  const app = createApp();
  const noAi = new GroqClient({ apiKey: '' });

  beforeEach(() => {
    store.clear();
  });

  const createRun = (withUrls = true) =>
    ResearchSetup.createRun({
      category: 'Developer Analytics',
      objective: 'Evaluate team velocity tools',
      competitors: [
        { name: 'VelocityCo', url: withUrls ? 'https://velocityco.example.com' : undefined },
        { name: 'MetricFlow', url: withUrls ? 'https://metricflow.example.com' : undefined },
      ],
      providerPreference: 'live',
    });

  it('T14: rejects live execution without an AI key or competitor URLs, with clear instructions', async () => {
    const liveProvider = new LiveResearchProvider({ groq: noAi });
    await expect(liveProvider.execute(createRun(false))).rejects.toThrow(/Groq key/);

    // Mock provider still works fine offline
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

  it('fetches competitor pages and extracts verbatim, dimension-tagged live evidence', async () => {
    const fetched: string[] = [];
    const fetcher = new PageFetcher({
      customFetch: (async (url: string) => {
        fetched.push(url);
        return htmlResponse(PRICING_HTML.replace(/VelocityCo/g, url.includes('metricflow') ? 'MetricFlow' : 'VelocityCo'));
      }) as any,
    });

    const run = createRun();
    const result = await new LiveResearchProvider({ groq: noAi, pageFetcher: fetcher }).execute(run);

    expect(result.provider).toBe('live');
    expect(result.evidence.length).toBeGreaterThan(0);
    expect(fetched).toContain('https://velocityco.example.com');
    for (const record of result.evidence) {
      expect(record.provider).toBe('live');
      expect(record.excerpt).not.toContain('IGNORE ME'); // scripts are stripped
      expect(record.dimensions?.length).toBeGreaterThan(0);
    }
    const pricing = result.evidence.find((e) => e.dimensions?.includes('pricing signals'));
    expect(pricing?.excerpt).toContain('$30 per user per month');
  });

  it('blocks redirects to private / metadata addresses (SSRF)', async () => {
    const fetcher = new PageFetcher({
      customFetch: (async () =>
        new Response(null, { status: 302, headers: { Location: 'http://169.254.169.254/latest/meta-data/' } })) as any,
    });
    await expect(fetcher.fetchPage('https://velocityco.example.com')).rejects.toThrow(/Blocked/);

    expect(isPrivateAddress('10.1.2.3')).toBe(true);
    expect(isPrivateAddress('::ffff:127.0.0.1')).toBe(true);
    expect(isPrivateAddress('8.8.8.8')).toBe(false);
  });

  it('handles page timeouts via AbortController and records failures safely', async () => {
    const hangingFetch = async (_url: any, options: any) =>
      new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => {
          const err = new Error('The operation was aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });

    const fetcher = new PageFetcher({ timeoutMs: 50, customFetch: hangingFetch as any });
    const run = createRun();
    const result = await new LiveResearchProvider({ groq: noAi, pageFetcher: fetcher }).execute(run);

    expect(result.evidence).toHaveLength(0);
    expect(result.failures.some((f) => f.reason.includes('timed out'))).toBe(true);
  });

  it('discards AI-extracted quotes that do not appear verbatim in the source page', async () => {
    const groqFetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  quotes: [
                    { page: 0, dimension: 'pricing signals', quote: 'The Team plan starts at $30 per user per month, billed annually.' },
                    { page: 0, dimension: 'pricing signals', quote: 'VelocityCo is free forever for all teams of any size.' },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );

    const groq = new GroqClient({ apiKey: 'test_key', customFetch: groqFetch as any });
    // Skip web discovery: browse() is not needed when competitor URLs are given
    groq.browse = async () => ({ content: '', searchResults: [], openedPages: [] });
    const fetcher = new PageFetcher({ customFetch: (async () => htmlResponse(PRICING_HTML)) as any });

    const result = await new LiveResearchProvider({ groq, pageFetcher: fetcher }).execute(createRun());
    const excerpts = result.evidence.map((e) => e.excerpt);

    expect(excerpts).toContain('The Team plan starts at $30 per user per month, billed annually.');
    expect(excerpts.some((e) => e.includes('free forever'))).toBe(false);
    expect(result.quality).toMatchObject({ quotesProposed: 4, quotesRejected: 2, fetchFailures: 0 });
    expect(groq.requestCount).toBe(2);
  });

  it('parses page text and browser tool output', () => {
    const { title, text } = extractReadableText(PRICING_HTML);
    expect(title).toBe('VelocityCo Pricing');
    expect(text).toContain('$30 per user per month');
    expect(text).not.toContain('window.track');

    const page = parseBrowserOutput('L0: \nL1: URL: https://linear.app/pricing\nL2: Pricing – Linear\nL3: Free for small teams.');
    expect(page).toEqual({ url: 'https://linear.app/pricing', title: 'Pricing – Linear', text: 'Free for small teams.' });

    expect(findVerbatim('Hello   world, this is a  test sentence.', 'hello world, this is a test')).toBe('Hello world, this is a test');
    expect(findVerbatim('Hello world', 'Something invented entirely')).toBeNull();
  });
});
