import { describe, it, expect } from 'vitest';
import { EvidenceNormalizer } from '../src/core/EvidenceNormalizer.js';
import { MockResearchProvider } from '../src/core/MockResearchProvider.js';
import { ResearchSetup } from '../src/core/ResearchSetup.js';

describe('Plan 004: Evidence Normalization and Safe Deduplication', () => {
  const validCompetitors = ['comp_1', 'comp_2', 'comp_3'];

  it('normalizes valid records with required metadata', () => {
    const raw = [
      {
        id: 'ev_custom_1',
        competitorId: 'comp_1',
        sourceTitle: 'PrismReview Overview',
        sourceUrl: 'https://prismreview.fictional.test/overview',
        excerpt: 'PrismReview automates pull request governance for enterprises.',
        sourceType: 'official_site',
        retrievedAt: '2026-10-29T10:00:00.000Z',
        provider: 'mock',
      },
    ];

    const result = EvidenceNormalizer.normalizeCollection(raw, validCompetitors);
    expect(result.records).toHaveLength(1);
    expect(result.records[0].id).toBe('ev_custom_1');
    expect(result.records[0].sourceType).toBe('official_site');
    expect(result.records[0].provider).toBe('mock');
    expect(result.deduplicatedCount).toBe(0);
  });

  it('T05: safely deduplicates duplicate sources and maps aliases without broken references', () => {
    const rawWithDuplicates = [
      {
        id: 'ev_orig',
        competitorId: 'comp_1',
        sourceTitle: 'PrismReview Homepage',
        sourceUrl: 'https://prismreview.fictional.test/',
        excerpt: 'PrismReview empowers mid-market and enterprise engineering teams.',
        sourceType: 'official_site',
        retrievedAt: '2026-10-29T10:00:00.000Z',
        provider: 'mock',
      },
      {
        id: 'ev_dup',
        competitorId: 'comp_1',
        sourceTitle: 'PrismReview Homepage (Duplicate query)',
        sourceUrl: 'https://prismreview.fictional.test',
        excerpt: 'PrismReview empowers mid-market and enterprise engineering teams.',
        sourceType: 'official_site',
        retrievedAt: '2026-10-29T10:00:00.000Z',
        provider: 'mock',
      },
    ];

    const result = EvidenceNormalizer.normalizeCollection(rawWithDuplicates, validCompetitors);
    expect(result.records).toHaveLength(1);
    expect(result.deduplicatedCount).toBe(1);
    // Alias map points duplicate ID to original canonical ID
    expect(result.idAliasMap['ev_dup']).toBe('ev_orig');
    expect(result.idAliasMap['ev_orig']).toBe('ev_orig');
  });

  it('drops records for unknown competitor IDs', () => {
    const raw = [
      {
        id: 'ev_unknown_comp',
        competitorId: 'comp_alien',
        sourceTitle: 'Alien Tech',
        sourceUrl: 'https://alien.example.com',
        excerpt: 'Some text',
      },
    ];

    const result = EvidenceNormalizer.normalizeCollection(raw, validCompetitors);
    expect(result.records).toHaveLength(0);
  });

  it('filters evidence records by competitor, source type, and search query', () => {
    const records = [
      {
        id: 'ev_1',
        competitorId: 'comp_1',
        sourceTitle: 'Pricing Page',
        sourceUrl: 'https://comp1.test/pricing',
        excerpt: 'Pricing starts at $49',
        sourceType: 'pricing_page' as const,
        retrievedAt: '2026-10-29T10:00:00.000Z',
        provider: 'mock' as const,
      },
      {
        id: 'ev_2',
        competitorId: 'comp_2',
        sourceTitle: 'Documentation',
        sourceUrl: 'https://comp2.test/docs',
        excerpt: 'Install via npm install',
        sourceType: 'docs' as const,
        retrievedAt: '2026-10-29T10:00:00.000Z',
        provider: 'mock' as const,
      },
    ];

    // Filter by competitor
    const comp1Only = EvidenceNormalizer.filterEvidence(records, { competitorId: 'comp_1' });
    expect(comp1Only).toHaveLength(1);
    expect(comp1Only[0].id).toBe('ev_1');

    // Filter by sourceType
    const docsOnly = EvidenceNormalizer.filterEvidence(records, { sourceType: 'docs' });
    expect(docsOnly).toHaveLength(1);
    expect(docsOnly[0].id).toBe('ev_2');

    // Filter by search query
    const searchResult = EvidenceNormalizer.filterEvidence(records, { searchQuery: 'npm' });
    expect(searchResult).toHaveLength(1);
    expect(searchResult[0].id).toBe('ev_2');
  });

  it('integrates with MockResearchProvider and normalizes the mock fixture dataset', async () => {
    const run = ResearchSetup.createRun({
      category: 'AI PR Reviewers',
      objective: 'Evaluate pricing and setup',
      competitors: [
        { name: 'PrismReview', url: 'https://prismreview.fictional.test' },
        { name: 'CodeSnip AI', url: 'https://codesnip.fictional.test' },
        { name: 'DevLens', url: 'https://devlens.fictional.test' },
      ],
    });

    const provider = new MockResearchProvider();
    const providerResult = await provider.execute(run);

    const compIds = run.competitors.map((c) => c.id);
    const normalized = EvidenceNormalizer.normalizeCollection(providerResult.evidence, compIds);

    // Mock fixture has 1 duplicate, so total records should be raw minus 1
    expect(providerResult.evidence.length).toBe(11);
    expect(normalized.records.length).toBe(10);
    expect(normalized.deduplicatedCount).toBe(1);
  });
});
