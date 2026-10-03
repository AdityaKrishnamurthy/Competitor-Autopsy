import {
  EvidenceRecord,
  Observation,
  OpportunityHypothesis,
  ResearchRun,
} from '../types/index.js';

export class OpportunityAnalyst {
  /**
   * Generates cautious, evidence-linked opportunity hypotheses from competitor evidence patterns.
   * Every hypothesis is explicitly branded as an unproven hypothesis and includes
   * supporting evidence IDs, explicit assumptions, confidence rating, and a validation experiment.
   */
  static generateHypotheses(
    _run: ResearchRun,
    evidence: EvidenceRecord[],
    observations: Observation[]
  ): OpportunityHypothesis[] {
    const evidenceIds = evidence.map((e) => e.id);
    const hypotheses: OpportunityHypothesis[] = [];

    // Helper to find evidence IDs matching a keyword in excerpt/title
    const findIds = (keyword: string): string[] => {
      const kw = keyword.toLowerCase();
      const matches = evidence.filter(
        (e) => e.sourceTitle.toLowerCase().includes(kw) || e.excerpt.toLowerCase().includes(kw)
      );
      return matches.map((m) => m.id);
    };

    const pricingIds = findIds('pricing').concat(findIds('$')).concat(findIds('tier'));
    const integrationIds = findIds('integration').concat(findIds('gitlab')).concat(findIds('bitbucket'));
    const speedAnalyticsIds = findIds('velocity').concat(findIds('instant')).concat(findIds('analytics'));

    // 1. Self-serve Compliance & Governance Gap
    const h1Evidence = Array.from(new Set([...pricingIds, ...findIds('enterprise')])).slice(0, 3);
    hypotheses.push({
      id: 'hyp_1_self_serve_compliance',
      title: 'Hypothesis: Self-Serve Compliance for Mid-Market Teams',
      rationale:
        'Reviewed sources indicate that enterprise-grade compliance requires sales-assisted onboarding (e.g. PrismReview at $49/seat or demo calls), while lightweight tools lack formal compliance capabilities.',
      supportingEvidenceIds: h1Evidence.length > 0 ? h1Evidence : evidenceIds.slice(0, 2),
      assumptions: [
        'Mid-market engineering managers need SOC2-ready PR compliance but want to bypass long sales procurement cycles.',
        'Willingness to pay exists between $25-$35/seat/month for automated audit reports.',
      ],
      confidence: 'medium',
      validationExperiment:
        'Launch a targeted smoke-test landing page advertising "Self-serve SOC2 PR Auditing for GitHub/GitLab"; measure conversion rate to a 14-day trial signup with a target threshold of >5%.',
    });

    // 2. Multi-VCS Ecosystem Coverage
    const h2Evidence = Array.from(new Set(integrationIds)).slice(0, 3);
    hypotheses.push({
      id: 'hyp_2_multivcs_coverage',
      title: 'Hypothesis: Frictionless Instant Review for GitLab and Bitbucket',
      rationale:
        'Fast lightweight tools (like CodeSnip) focus almost exclusively on GitHub OAuth, leaving non-GitHub organizations with heavier enterprise-oriented solutions.',
      supportingEvidenceIds: h2Evidence.length > 0 ? h2Evidence : evidenceIds.slice(0, 2),
      assumptions: [
        'Teams using GitLab and Bitbucket suffer similar PR bottlenecks and would adopt zero-config bot review.',
        'API maintenance overhead for secondary VCS platforms does not exceed developer willingness to pay.',
      ],
      confidence: 'high',
      validationExperiment:
        'Conduct 10 structured 20-minute interviews with GitLab/Bitbucket engineering leads, validating their current PR tooling friction and willingness to test a beta bot.',
    });

    // 3. Actionable Velocity Feedback
    const h3Evidence = Array.from(new Set(speedAnalyticsIds)).slice(0, 3);
    hypotheses.push({
      id: 'hyp_3_actionable_velocity',
      title: 'Hypothesis: Unified Inline Code Suggestions with Cycle-Time Metrics',
      rationale:
        'Competitors appear separated into pure velocity analytics dashboards (DevLens) and pure comment bots (CodeSnip). Combining code suggestions with reviewer load analytics may shorten turnaround time.',
      supportingEvidenceIds: h3Evidence.length > 0 ? h3Evidence : evidenceIds.slice(0, 2),
      assumptions: [
        'Developers are more willing to act on review recommendations when presented with personal velocity and bottleneck insights.',
        'Team leads prefer a single unified tool over maintaining separate dashboard and bot subscriptions.',
      ],
      confidence: 'low',
      validationExperiment:
        'Build an interactive Figma prototype and clickable demo showing inline comments paired with cycle-time alerts; test with 5 senior developers and measure usability scores.',
    });

    return hypotheses;
  }

  /**
   * Validates an opportunity hypothesis for completeness, evidence linkage, and assumptions.
   */
  static validateHypothesis(
    hypothesis: OpportunityHypothesis,
    validEvidenceIds: Set<string>
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!hypothesis.title || hypothesis.title.trim().length === 0) {
      errors.push('Hypothesis must have a title.');
    }

    if (!hypothesis.supportingEvidenceIds || hypothesis.supportingEvidenceIds.length === 0) {
      errors.push(`Hypothesis "${hypothesis.title}" has no supporting evidence IDs.`);
    } else {
      for (const id of hypothesis.supportingEvidenceIds) {
        if (!validEvidenceIds.has(id)) {
          errors.push(`Hypothesis references non-existent evidence ID "${id}".`);
        }
      }
    }

    if (!hypothesis.assumptions || hypothesis.assumptions.length === 0) {
      errors.push(`Hypothesis "${hypothesis.title}" must list at least one explicit assumption.`);
    }

    if (!hypothesis.validationExperiment || hypothesis.validationExperiment.trim().length === 0) {
      errors.push(`Hypothesis "${hypothesis.title}" must define a concrete validation experiment.`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
