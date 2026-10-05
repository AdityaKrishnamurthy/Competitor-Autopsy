import {
  EvidenceRecord,
  ProviderType,
  ResearchRun,
  SourceFailure,
  SourceQuality,
} from '../types/index.js';

export interface ProviderExecutionResult {
  evidence: EvidenceRecord[];
  failures: SourceFailure[];
  provider: ProviderType;
  quality?: SourceQuality;
}

export interface IResearchProvider {
  execute(
    run: ResearchRun,
    options?: { simulateFailure?: boolean }
  ): Promise<ProviderExecutionResult>;
}

export const MOCK_FIXTURE_EVIDENCE: Omit<EvidenceRecord, 'id' | 'retrievedAt'>[] = [
  // Competitor 1: PrismReview
  {
    competitorId: 'comp_1',
    sourceTitle: 'PrismReview Homepage — Enterprise Code Intelligence',
    sourceUrl: 'https://prismreview.fictional.test',
    excerpt:
      'PrismReview empowers mid-market and enterprise engineering teams with autonomous code review, ensuring compliance and security standards are met before merge.',
    sourceType: 'official_site',
    provider: 'mock',
  },
  {
    competitorId: 'comp_1',
    sourceTitle: 'PrismReview Pricing & Plans',
    sourceUrl: 'https://prismreview.fictional.test/pricing',
    excerpt:
      'Team tier starts at $49/seat/month billed annually. Custom Enterprise plan available with dedicated support and SLA. Includes a 14-day free trial with business email.',
    sourceType: 'pricing_page',
    provider: 'mock',
  },
  {
    competitorId: 'comp_1',
    sourceTitle: 'PrismReview Quickstart & GitHub App Setup',
    sourceUrl: 'https://prismreview.fictional.test/docs/quickstart',
    excerpt:
      'Install the PrismReview GitHub App from the marketplace. Initial repository indexing takes approximately 10 to 15 minutes for large mono-repos.',
    sourceType: 'docs',
    provider: 'mock',
  },
  {
    competitorId: 'comp_1',
    sourceTitle: 'PrismReview Supported Ecosystem Integrations',
    sourceUrl: 'https://prismreview.fictional.test/docs/integrations',
    excerpt:
      'PrismReview natively connects to GitHub, GitLab, Jira Software, and Slack for PR notifications and branch gating.',
    sourceType: 'docs',
    provider: 'mock',
  },
  // Intentional duplicate of PrismReview Homepage to test deduplication
  {
    competitorId: 'comp_1',
    sourceTitle: 'PrismReview Homepage — Enterprise Code Intelligence',
    sourceUrl: 'https://prismreview.fictional.test',
    excerpt:
      'PrismReview empowers mid-market and enterprise engineering teams with autonomous code review, ensuring compliance and security standards are met before merge.',
    sourceType: 'official_site',
    provider: 'mock',
  },

  // Competitor 2: CodeSnip AI
  {
    competitorId: 'comp_2',
    sourceTitle: 'CodeSnip AI — Zero-Config Instant Code Review',
    sourceUrl: 'https://codesnip.fictional.test',
    excerpt:
      'Built for fast-moving startups and indie developers: instant AI inline comments for pull requests with zero configuration or complex rule setup.',
    sourceType: 'official_site',
    provider: 'mock',
  },
  {
    competitorId: 'comp_2',
    sourceTitle: 'CodeSnip Pricing: Simple, Transparent Tiers',
    sourceUrl: 'https://codesnip.fictional.test/pricing',
    excerpt:
      'Free for public open-source repositories (up to 3 repos). Pro tier is $15/developer/month for unlimited private repositories.',
    sourceType: 'pricing_page',
    provider: 'mock',
  },
  {
    competitorId: 'comp_2',
    sourceTitle: 'CodeSnip Getting Started in 60 Seconds',
    sourceUrl: 'https://codesnip.fictional.test/docs/getting-started',
    excerpt:
      'Authorize via 1-click GitHub OAuth. No credit card required. Bot begins analyzing opened PRs immediately.',
    sourceType: 'docs',
    provider: 'mock',
  },
  {
    competitorId: 'comp_2',
    sourceTitle: 'CodeSnip Community Review on DevTools Digest',
    sourceUrl: 'https://devtoolsdigest.fictional.test/reviews/codesnip',
    excerpt:
      'Developers praise CodeSnip for sub-second responses and automated test snippet suggestions, though it currently lacks Bitbucket or Jira integration.',
    sourceType: 'review',
    provider: 'mock',
  },

  // Competitor 3: DevLens
  {
    competitorId: 'comp_3',
    sourceTitle: 'DevLens Platform Overview — Engineering Velocity Analytics',
    sourceUrl: 'https://devlens.fictional.test',
    excerpt:
      'Designed for engineering managers and CTOs to analyze code review cycle times, eliminate PR bottlenecks, and quantify review depth across departments.',
    sourceType: 'official_site',
    provider: 'mock',
  },
  {
    competitorId: 'comp_3',
    sourceTitle: 'DevLens Integrations Guide',
    sourceUrl: 'https://devlens.fictional.test/docs/integrations',
    excerpt:
      'DevLens aggregates review data from GitHub, GitLab, Bitbucket, and Azure DevOps into executive dashboards.',
    sourceType: 'docs',
    provider: 'mock',
  },
  // Note: DevLens has NO pricing page excerpt here! Pricing will be unknown (not_found).
];

export class MockResearchProvider implements IResearchProvider {
  private static FIXED_TIMESTAMP = '2026-10-29T10:00:00.000Z';

  async execute(
    run: ResearchRun,
    options?: { simulateFailure?: boolean }
  ): Promise<ProviderExecutionResult> {
    const shouldFail = options?.simulateFailure || false;
    const failures: SourceFailure[] = [];
    const rawEvidence: EvidenceRecord[] = [];

    // Map the run's actual competitor IDs to the mock fixtures
    const compMap = new Map<string, string>();
    run.competitors.forEach((c, index) => {
      // comp_1, comp_2, comp_3
      compMap.set(`comp_${index + 1}`, c.id);
    });

    let evidenceCounter = 1;

    for (const fixture of MOCK_FIXTURE_EVIDENCE) {
      const realCompId = compMap.get(fixture.competitorId);
      if (!realCompId) continue;

      // Check if simulated failure applies to a specific fixture (e.g. competitor 3 docs)
      if (shouldFail && fixture.competitorId === 'comp_3' && fixture.sourceType === 'docs') {
        failures.push({
          competitorId: realCompId,
          sourceUrl: fixture.sourceUrl,
          reason: 'HTTP 504 Gateway Timeout: documentation server unresponsive',
          timestamp: MockResearchProvider.FIXED_TIMESTAMP,
        });
        continue;
      }

      rawEvidence.push({
        id: `ev_mock_${evidenceCounter++}`,
        competitorId: realCompId,
        sourceTitle: fixture.sourceTitle,
        sourceUrl: fixture.sourceUrl,
        excerpt: fixture.excerpt,
        sourceType: fixture.sourceType,
        retrievedAt: MockResearchProvider.FIXED_TIMESTAMP,
        provider: 'mock',
      });
    }

    return {
      evidence: rawEvidence,
      failures,
      provider: 'mock',
    };
  }
}
