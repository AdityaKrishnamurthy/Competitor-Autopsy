import { describe, it, expect } from 'vitest';
import { ResearchSetup } from '../src/core/ResearchSetup.js';
import { MockResearchProvider } from '../src/core/MockResearchProvider.js';

describe('Plan 003: Mock Research Provider', () => {
  const provider = new MockResearchProvider();

  const create3CompRun = () =>
    ResearchSetup.createRun({
      category: 'AI Code Review',
      objective: 'Compare pricing, setup, and integrations',
      competitors: [
        { name: 'PrismReview', url: 'https://prismreview.fictional.test' },
        { name: 'CodeSnip AI', url: 'https://codesnip.fictional.test' },
        { name: 'DevLens', url: 'https://devlens.fictional.test' },
      ],
    });

  it('T04 & T15: returns repeatable, deterministic offline mock results with stable IDs', async () => {
    const run = create3CompRun();
    const result1 = await provider.execute(run);
    const result2 = await provider.execute(run);

    expect(result1.provider).toBe('mock');
    expect(result1.evidence.length).toBeGreaterThanOrEqual(6);
    expect(result1.failures).toHaveLength(0);

    // Verify determinism across multiple executions
    expect(result1.evidence).toEqual(result2.evidence);

    // Verify mock labeling
    for (const record of result1.evidence) {
      expect(record.provider).toBe('mock');
      expect(record.sourceUrl).toContain('.fictional.test');
      expect(record.excerpt.length).toBeGreaterThan(15);
      expect(record.id).toMatch(/^ev_mock_\d+$/);
    }
  });

  it('T05: fixture contains duplicate source for normalization testing', async () => {
    const run = create3CompRun();
    const result = await provider.execute(run);

    const comp1Records = result.evidence.filter((r) => r.competitorId === run.competitors[0].id);
    const homepageRecords = comp1Records.filter(
      (r) => r.sourceUrl === 'https://prismreview.fictional.test'
    );

    // Confirm that the raw provider returns a duplicate source
    expect(homepageRecords.length).toBe(2);
    expect(homepageRecords[0].excerpt).toBe(homepageRecords[1].excerpt);
  });

  it('T06: handles simulated source timeout and preserves partial results', async () => {
    const run = create3CompRun();
    const result = await provider.execute(run, { simulateFailure: true });

    expect(result.failures.length).toBe(1);
    expect(result.failures[0].reason).toContain('HTTP 504 Gateway Timeout');
    expect(result.failures[0].competitorId).toBe(run.competitors[2].id);

    // Other evidence is preserved
    expect(result.evidence.length).toBeGreaterThan(0);
    const comp3Records = result.evidence.filter((r) => r.competitorId === run.competitors[2].id);
    expect(comp3Records.length).toBeGreaterThan(0);
  });

  it('T09: fixture intentionally omits pricing signals for Competitor 3 to model unknown information', async () => {
    const run = create3CompRun();
    const result = await provider.execute(run);

    const comp3Pricing = result.evidence.filter(
      (r) => r.competitorId === run.competitors[2].id && r.sourceType === 'pricing_page'
    );
    expect(comp3Pricing).toHaveLength(0);
  });
});
