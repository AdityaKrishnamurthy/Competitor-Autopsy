import {
  EvidenceRecord,
  Observation,
  OpportunityHypothesis,
  ResearchRun,
} from '../types/index.js';
import { matchesDimension } from './ComparisonBuilder.js';

export class OpportunityAnalyst {
  /**
   * Generates cautious, evidence-linked opportunity hypotheses from competitor evidence patterns.
   * Every hypothesis is explicitly branded as an unproven hypothesis and includes
   * supporting evidence IDs, explicit assumptions, confidence rating, and a validation experiment.
   */
  static generateHypotheses(
    run: ResearchRun,
    evidence: EvidenceRecord[],
    observations: Observation[]
  ): OpportunityHypothesis[] {
    if (evidence.length === 0) return [];

    const evidenceIds = evidence.map((e) => e.id);
    const category = run.category;
    const nameOf = (compId: string) =>
      run.competitors.find((c) => c.id === compId)?.name || compId;

    // Evidence IDs supporting a dimension (via the matrix when available, else keywords)
    const idsForDimension = (dimension: string): string[] => {
      const fromMatrix = observations
        .filter((o) => o.dimension === dimension)
        .flatMap((o) => o.evidenceIds);
      if (fromMatrix.length > 0) return Array.from(new Set(fromMatrix));
      return evidence
        .filter((e) =>
          e.dimensions?.length
            ? e.dimensions.includes(dimension)
            : matchesDimension(dimension, `${e.sourceTitle} ${e.excerpt}`)
        )
        .map((e) => e.id);
    };
    const pick = (ids: string[]) => {
      const valid = ids.filter((id) => evidenceIds.includes(id)).slice(0, 3);
      return valid.length > 0 ? valid : evidenceIds.slice(0, 2);
    };

    // Dimension where the fewest competitors publish clear evidence = potential messaging gap
    const coverage = run.selectedDimensions.map((dimension) => {
      const obs = observations.filter((o) => o.dimension === dimension);
      const unknown = obs.filter((o) => o.status === 'not_found').map((o) => nameOf(o.competitorId));
      return { dimension, unknown, known: obs.length - unknown.length };
    });
    const gap = [...coverage].sort((a, b) => b.unknown.length - a.unknown.length)[0];
    const gapDimension = gap && gap.unknown.length > 0 ? gap.dimension : 'differentiators';

    const hypotheses: OpportunityHypothesis[] = [];

    hypotheses.push({
      id: 'hyp_1_transparency_gap',
      title: `Hypothesis: Clearer public ${gapDimension} could differentiate in ${category}`,
      rationale:
        gap && gap.unknown.length > 0
          ? `Reviewed sources did not surface public information on ${gapDimension} for ${gap.unknown.join(', ')}. Buyers comparing ${category} options may value a vendor that states this clearly. This is an absence in reviewed sources, not proof the capability is missing.`
          : `Reviewed competitors communicate ${gapDimension} in broadly similar terms, which may leave room for sharper, evidence-backed positioning in ${category}.`,
      supportingEvidenceIds: pick(idsForDimension(gapDimension)),
      assumptions: [
        `Buyers in ${category} actively compare vendors on ${gapDimension} before purchasing.`,
        'Information missing from reviewed sources is also hard for buyers to find.',
      ],
      confidence: 'low',
      validationExperiment: `Interview 8-10 target buyers about how they evaluated ${gapDimension} during their last ${category} purchase and where information was missing.`,
    });

    hypotheses.push({
      id: 'hyp_2_pricing_packaging',
      title: `Hypothesis: A pricing or packaging gap exists for an underserved ${category} segment`,
      rationale: `Publicly stated pricing signals across reviewed competitors suggest how they segment the market. A tier or packaging model aligned to "${run.objective}" may address buyers that current plans fit poorly.`,
      supportingEvidenceIds: pick(idsForDimension('pricing signals')),
      assumptions: [
        'At least one buyer segment finds current entry tiers too expensive, too limited, or sales-gated.',
        'That segment is large enough to justify a dedicated plan.',
      ],
      confidence: 'medium',
      validationExperiment: 'Run a pricing-page smoke test with two packaging variants and measure click-through to signup; target a >5% conversion difference between variants.',
    });

    const frictionDim = run.selectedDimensions.includes('onboarding') ? 'onboarding' : 'integrations';
    hypotheses.push({
      id: 'hyp_3_time_to_value',
      title: `Hypothesis: Faster time-to-value through ${frictionDim} improvements`,
      rationale: `Reviewed sources describe how competitors handle ${frictionDim}. Reducing setup effort or covering missing ecosystem connections may shorten the path to first value for new ${category} users.`,
      supportingEvidenceIds: pick(idsForDimension(frictionDim)),
      assumptions: [
        `New users abandon ${category} trials because of setup or ${frictionDim} friction.`,
        'A lower-friction alternative would be adopted without major switching costs.',
      ],
      confidence: 'low',
      validationExperiment: `Build a clickable prototype of a streamlined ${frictionDim} flow and test it with 5 target users, measuring time-to-first-value against a competitor baseline.`,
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
