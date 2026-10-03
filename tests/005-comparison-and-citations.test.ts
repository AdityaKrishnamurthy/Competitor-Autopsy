import { describe, it, expect } from 'vitest';
import { ComparisonBuilder } from '../src/core/ComparisonBuilder.js';
import { CitationValidator } from '../src/core/CitationValidator.js';
import { EvidenceRecord, Observation } from '../src/types/index.js';

describe('Plan 005: Comparison Matrix and Citation Validation', () => {
  const sampleEvidence: EvidenceRecord[] = [
    {
      id: 'ev_101',
      competitorId: 'comp_alpha',
      sourceTitle: 'Alpha Pricing',
      sourceUrl: 'https://alpha.test/pricing',
      excerpt: 'Tier 1 is $20/month. Free trial available for 7 days.',
      sourceType: 'pricing_page',
      retrievedAt: '2026-10-29T10:00:00.000Z',
      provider: 'mock',
    },
    {
      id: 'ev_102',
      competitorId: 'comp_alpha',
      sourceTitle: 'Alpha Integrations',
      sourceUrl: 'https://alpha.test/docs/integrations',
      excerpt: 'Alpha connects to GitHub and Slack.',
      sourceType: 'docs',
      retrievedAt: '2026-10-29T10:00:00.000Z',
      provider: 'mock',
    },
    {
      id: 'ev_201',
      competitorId: 'comp_beta',
      sourceTitle: 'Beta Overview',
      sourceUrl: 'https://beta.test',
      excerpt: 'Beta connects with GitLab and Jira.',
      sourceType: 'official_site',
      retrievedAt: '2026-10-29T10:00:00.000Z',
      provider: 'mock',
    },
  ];

  const competitors = [
    { id: 'comp_alpha', name: 'Alpha Corp' },
    { id: 'comp_beta', name: 'Beta Ltd' },
  ];

  const dimensions = ['pricing signals', 'integrations'];

  it('builds observations for every competitor and dimension', () => {
    const observations = ComparisonBuilder.buildMatrix(competitors, dimensions, sampleEvidence);

    // 2 competitors * 2 dimensions = 4 observations
    expect(observations).toHaveLength(4);

    // Verify comp_alpha has evidence for pricing
    const alphaPricing = observations.find(
      (o) => o.competitorId === 'comp_alpha' && o.dimension === 'pricing signals'
    );
    expect(alphaPricing).toBeDefined();
    expect(alphaPricing?.status).toBe('supported');
    expect(alphaPricing?.evidenceIds).toContain('ev_101');
  });

  it('T09: marks absent dimensions as not_found without inferring absence of capability', () => {
    const observations = ComparisonBuilder.buildMatrix(competitors, dimensions, sampleEvidence);

    // Beta Ltd has no pricing evidence in sampleEvidence
    const betaPricing = observations.find(
      (o) => o.competitorId === 'comp_beta' && o.dimension === 'pricing signals'
    );
    expect(betaPricing).toBeDefined();
    expect(betaPricing?.status).toBe('not_found');
    expect(betaPricing?.statement).toContain('Not found in reviewed sources');
    expect(betaPricing?.evidenceIds).toEqual([]);
  });

  it('T07: passes citation validation when all observations reference valid evidence', () => {
    const observations = ComparisonBuilder.buildMatrix(competitors, dimensions, sampleEvidence);
    const result = CitationValidator.validate(sampleEvidence, observations);

    expect(result.isValid).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.verifiedClaimsCount).toBeGreaterThan(0);
  });

  it('T08: detects and flags invalid evidence references', () => {
    const corruptObservations: Observation[] = [
      {
        id: 'obs_corrupt_1',
        competitorId: 'comp_alpha',
        dimension: 'pricing signals',
        statement: 'Fabricated statement claiming 50% discount',
        evidenceIds: ['ev_non_existent_999'],
        status: 'supported',
      },
    ];

    const result = CitationValidator.validate(sampleEvidence, corruptObservations);

    expect(result.isValid).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].type).toBe('invalid_id');
    expect(result.issues[0].invalidEvidenceId).toBe('ev_non_existent_999');
  });

  it('detects and flags supported claims that provide empty evidence IDs', () => {
    const uncitedObservations: Observation[] = [
      {
        id: 'obs_uncited',
        competitorId: 'comp_beta',
        dimension: 'integrations',
        statement: 'Beta integrates with Salesforce (uncited claim)',
        evidenceIds: [],
        status: 'supported',
      },
    ];

    const result = CitationValidator.validate(sampleEvidence, uncitedObservations);

    expect(result.isValid).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].type).toBe('empty_evidence');
  });
});
