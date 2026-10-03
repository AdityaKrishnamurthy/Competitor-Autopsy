import {
  CompetitorInput,
  EvidenceRecord,
  Observation,
  ObservationStatus,
  ResearchRun,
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
          const { statement, status } = this.synthesizeStatement(dim, comp.name, matchingRecords);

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
      const text = `${r.sourceTitle} ${r.excerpt} ${r.sourceType}`.toLowerCase();

      switch (dimLower) {
        case 'pricing signals':
        case 'pricing':
          return (
            r.sourceType === 'pricing_page' ||
            text.includes('pricing') ||
            text.includes('$') ||
            text.includes('free trial') ||
            text.includes('tier') ||
            text.includes('freemium')
          );
        case 'onboarding':
          return (
            text.includes('quickstart') ||
            text.includes('install') ||
            text.includes('getting started') ||
            text.includes('setup') ||
            text.includes('oauth') ||
            text.includes('minutes')
          );
        case 'integrations':
          return (
            text.includes('integration') ||
            text.includes('connects') ||
            text.includes('github') ||
            text.includes('gitlab') ||
            text.includes('jira') ||
            text.includes('slack') ||
            text.includes('bitbucket')
          );
        case 'audience':
          return (
            text.includes('target') ||
            text.includes('enterprise') ||
            text.includes('startups') ||
            text.includes('developers') ||
            text.includes('managers') ||
            text.includes('teams')
          );
        case 'positioning':
          return (
            r.sourceType === 'official_site' ||
            text.includes('empowers') ||
            text.includes('built for') ||
            text.includes('designed for') ||
            text.includes('positions')
          );
        case 'differentiators':
          return (
            text.includes('unique') ||
            text.includes('sub-second') ||
            text.includes('soc2') ||
            text.includes('analytics') ||
            text.includes('compliance') ||
            text.includes('bottlenecks')
          );
        case 'features':
        default:
          return (
            r.sourceType === 'docs' ||
            r.sourceType === 'review' ||
            text.includes('features') ||
            text.includes('scan') ||
            text.includes('comments') ||
            text.includes('velocity')
          );
      }
    });
  }

  private static synthesizeStatement(
    dimension: string,
    competitorName: string,
    matchedRecords: EvidenceRecord[]
  ): { statement: string; status: ObservationStatus } {
    const primary = matchedRecords[0];

    // Check if review or official docs indicate partial coverage
    const hasReview = matchedRecords.some((r) => r.sourceType === 'review');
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
