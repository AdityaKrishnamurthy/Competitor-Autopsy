import {
  CompetitorInput,
  EvidenceRecord,
  Observation,
  ObservationStatus,
} from '../types/index.js';

export class ComparisonBuilder {
  /**
   * Builds consistent observations across all competitors and dimensions.
   * If reviewed sources have relevant excerpts, maps them to 'supported' or 'partial'.
   * If no evidence exists in reviewed sources, explicitly creates 'not_found' observations.
   */
  static buildMatrix(
    competitors: CompetitorInput[],
    dimensions: string[],
    evidence: EvidenceRecord[]
  ): Observation[] {
    const observations: Observation[] = [];
    let obsCounter = 1;

    for (const comp of competitors) {
      const compEvidence = evidence.filter((e) => e.competitorId === comp.id);

      for (const dim of dimensions) {
        const obsId = `obs_${obsCounter++}_${comp.id}_${dim.replace(/[^a-z0-9]/gi, '_')}`;

        // Find relevant evidence matching the dimension
        const matchingRecords = this.findMatchingEvidence(dim, compEvidence);

        if (matchingRecords.length === 0) {
          // Explicit unknown - never assume absence of capability
          observations.push({
            id: obsId,
            competitorId: comp.id,
            dimension: dim,
            statement: `Not found in reviewed sources: no public evidence for ${dim} was retrieved in this run.`,
            evidenceIds: [],
            status: 'not_found',
          });
        } else {
          // Determine status and synthesize evidence-backed statement
          const evidenceIds = matchingRecords.map((m) => m.id);
          const { statement, status } = this.synthesizeStatement(comp.name, matchingRecords);

          observations.push({
            id: obsId,
            competitorId: comp.id,
            dimension: dim,
            statement,
            evidenceIds,
            status,
          });
        }
      }
    }

    return observations;
  }

  private static findMatchingEvidence(
    dimension: string,
    records: EvidenceRecord[]
  ): EvidenceRecord[] {
    const dimLower = dimension.toLowerCase();

    return records.filter((r) => {
      // Evidence explicitly extracted for a dimension is matched by its tag only
      if (r.dimensions && r.dimensions.length > 0) {
        return r.dimensions.some((d) => d.toLowerCase() === dimLower);
      }

      const text = `${r.sourceTitle} ${r.excerpt} ${r.sourceType}`.toLowerCase();
      switch (dimLower) {
        case 'pricing signals':
        case 'pricing':
          return r.sourceType === 'pricing_page' || matchesDimension(dimLower, text);
        case 'positioning':
          return r.sourceType === 'official_site' || matchesDimension(dimLower, text);
        case 'features':
          return r.sourceType === 'docs' || r.sourceType === 'review' || matchesDimension(dimLower, text);
        default:
          return matchesDimension(dimLower, text);
      }
    });
  }

  private static synthesizeStatement(
    competitorName: string,
    matchedRecords: EvidenceRecord[]
  ): { statement: string; status: ObservationStatus } {
    const primary = matchedRecords[0];

    // Hedged wording in the primary excerpt indicates only partial coverage
    const isPartial = primary.excerpt.includes('currently lacks') || primary.excerpt.includes('approximately');

    let statement = primary.excerpt;
    if (statement.length > 220) {
      statement = statement.substring(0, 217) + '...';
    }

    return {
      statement: `${competitorName}: ${statement}`,
      status: isPartial ? 'partial' : 'supported',
    };
  }
}

const DIMENSION_KEYWORDS: Record<string, string[]> = {
  'pricing signals': ['pricing', '$', '€', '£', 'free trial', 'tier', 'freemium', 'per month', '/mo', 'per user', 'per seat', 'billed', 'free plan', 'enterprise plan'],
  onboarding: ['quickstart', 'install', 'getting started', 'get started', 'setup', 'set up', 'oauth', 'minutes', 'sign up', 'onboarding', 'no credit card'],
  integrations: ['integration', 'integrates', 'connects', 'github', 'gitlab', 'jira', 'slack', 'bitbucket', 'zapier', 'api', 'salesforce', 'hubspot', 'webhook'],
  audience: ['target', 'enterprise', 'startups', 'developers', 'managers', 'teams', 'businesses', 'for companies', 'smb', 'agencies', 'trusted by'],
  positioning: ['empowers', 'built for', 'designed for', 'positions', 'the platform', 'the only', 'leading', 'helps you', 'all-in-one'],
  differentiators: ['unique', 'sub-second', 'soc2', 'soc 2', 'analytics', 'compliance', 'bottlenecks', 'only ', 'unlike', 'faster', 'first ', 'ai-powered', 'patented'],
  features: ['features', 'scan', 'comments', 'velocity', 'automat', 'dashboard', 'workflow', 'collaborat', 'reporting', 'real-time'],
};

/**
 * Keyword heuristic used when evidence carries no explicit dimension tag.
 */
export function matchesDimension(dimension: string, text: string): boolean {
  const dim = dimension.toLowerCase();
  const keywords =
    DIMENSION_KEYWORDS[dim] ||
    (dim === 'pricing' ? DIMENSION_KEYWORDS['pricing signals'] : undefined) ||
    dim.split(/\s+/).filter((w) => w.length > 3);
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}
