import { describe, it, expect } from 'vitest';
import { OpportunityAnalyst } from '../src/core/OpportunityAnalyst.js';
import { ResearchSetup } from '../src/core/ResearchSetup.js';
import { EvidenceRecord, OpportunityHypothesis } from '../src/types/index.js';

describe('Plan 006: Opportunity Hypotheses Generation and Validation', () => {
  const sampleEvidence: EvidenceRecord[] = [
    {
      id: 'ev_1',
      competitorId: 'comp_1',
      sourceTitle: 'PrismReview Pricing',
      sourceUrl: 'https://prismreview.fictional.test/pricing',
      excerpt: '$49/seat/month billed annually. Custom enterprise plan with SLA.',
      sourceType: 'pricing_page',
      retrievedAt: '2026-10-29T10:00:00.000Z',
      provider: 'mock',
    },
    {
      id: 'ev_2',
      competitorId: 'comp_2',
      sourceTitle: 'CodeSnip Docs',
      sourceUrl: 'https://codesnip.fictional.test/docs',
      excerpt: 'Zero-config instant comments for GitHub PRs.',
      sourceType: 'docs',
      retrievedAt: '2026-10-29T10:00:00.000Z',
      provider: 'mock',
    },
    {
      id: 'ev_3',
      competitorId: 'comp_3',
      sourceTitle: 'DevLens Platform',
      sourceUrl: 'https://devlens.fictional.test',
      excerpt: 'Velocity analytics dashboards for engineering leaders.',
      sourceType: 'official_site',
      retrievedAt: '2026-10-29T10:00:00.000Z',
      provider: 'mock',
    },
  ];

  const run = ResearchSetup.createRun({
    category: 'AI PR Tools',
    objective: 'Explore opportunities',
    competitors: [{ name: 'PrismReview' }, { name: 'CodeSnip AI' }],
  });

  it('generates three evidence-linked opportunity hypotheses', () => {
    const hypotheses = OpportunityAnalyst.generateHypotheses(run, sampleEvidence, []);

    expect(hypotheses).toHaveLength(3);

    for (const hyp of hypotheses) {
      expect(hyp.title).toMatch(/hypothesis/i);
      expect(hyp.rationale.length).toBeGreaterThan(20);
      expect(hyp.supportingEvidenceIds.length).toBeGreaterThan(0);
      expect(hyp.assumptions.length).toBeGreaterThan(0);
      expect(['low', 'medium', 'high']).toContain(hyp.confidence);
      expect(hyp.validationExperiment.length).toBeGreaterThan(20);
    }
  });

  it('T10: flags/rejects hypotheses lacking evidence, assumptions, or experiments', () => {
    const validIds = new Set(sampleEvidence.map((e) => e.id));

    // Missing evidence IDs
    const hypNoEvidence: OpportunityHypothesis = {
      id: 'h_bad_1',
      title: 'Hypothesis: Huge market demand',
      rationale: 'I believe there is demand.',
      supportingEvidenceIds: [],
      assumptions: ['Customers want this'],
      confidence: 'high',
      validationExperiment: 'Run ads',
    };
    const res1 = OpportunityAnalyst.validateHypothesis(hypNoEvidence, validIds);
    expect(res1.isValid).toBe(false);
    expect(res1.errors.some((e) => e.includes('no supporting evidence'))).toBe(true);

    // Invalid evidence ID
    const hypInvalidEvidence: OpportunityHypothesis = {
      id: 'h_bad_2',
      title: 'Hypothesis: Invalid evidence link',
      rationale: 'Sourced from nowhere.',
      supportingEvidenceIds: ['ev_non_existent'],
      assumptions: ['Customers want this'],
      confidence: 'medium',
      validationExperiment: 'Run survey',
    };
    const res2 = OpportunityAnalyst.validateHypothesis(hypInvalidEvidence, validIds);
    expect(res2.isValid).toBe(false);
    expect(res2.errors.some((e) => e.includes('non-existent evidence ID'))).toBe(true);

    // Missing assumptions
    const hypNoAssumptions: OpportunityHypothesis = {
      id: 'h_bad_3',
      title: 'Hypothesis: Unproven assumptions omitted',
      rationale: 'Some rationale',
      supportingEvidenceIds: ['ev_1'],
      assumptions: [],
      confidence: 'low',
      validationExperiment: 'Test smoke',
    };
    const res3 = OpportunityAnalyst.validateHypothesis(hypNoAssumptions, validIds);
    expect(res3.isValid).toBe(false);
    expect(res3.errors.some((e) => e.includes('explicit assumption'))).toBe(true);

    // Missing validation experiment
    const hypNoExperiment: OpportunityHypothesis = {
      id: 'h_bad_4',
      title: 'Hypothesis: No experiment planned',
      rationale: 'Some rationale',
      supportingEvidenceIds: ['ev_1'],
      assumptions: ['Assumption 1'],
      confidence: 'low',
      validationExperiment: '',
    };
    const res4 = OpportunityAnalyst.validateHypothesis(hypNoExperiment, validIds);
    expect(res4.isValid).toBe(false);
    expect(res4.errors.some((e) => e.includes('validation experiment'))).toBe(true);
  });
});
