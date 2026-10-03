import {
  CitationValidationIssue,
  CitationValidationResult,
  EvidenceRecord,
  Observation,
  OpportunityHypothesis,
} from '../types/index.js';

export class CitationValidator {
  /**
   * Validates citations across observations and hypotheses against the evidence records catalog.
   */
  static validate(
    evidence: EvidenceRecord[],
    observations: Observation[],
    hypotheses: OpportunityHypothesis[] = []
  ): CitationValidationResult {
    const validEvidenceIds = new Set(evidence.map((e) => e.id));
    const issues: CitationValidationIssue[] = [];
    let totalClaimsCount = 0;
    let verifiedClaimsCount = 0;

    // Validate observations
    for (const obs of observations) {
      if (obs.status === 'supported' || obs.status === 'partial') {
        totalClaimsCount++;

        if (!obs.evidenceIds || obs.evidenceIds.length === 0) {
          issues.push({
            type: 'empty_evidence',
            targetType: 'observation',
            targetId: obs.id,
            targetDescription: `Observation [${obs.competitorId} - ${obs.dimension}]`,
            message: `Observation "${obs.statement}" is marked ${obs.status} but provides no evidence IDs.`,
          });
          continue;
        }

        let allValid = true;
        for (const evId of obs.evidenceIds) {
          if (!validEvidenceIds.has(evId)) {
            allValid = false;
            issues.push({
              type: 'invalid_id',
              targetType: 'observation',
              targetId: obs.id,
              targetDescription: `Observation [${obs.competitorId} - ${obs.dimension}]`,
              invalidEvidenceId: evId,
              message: `Observation references non-existent evidence ID "${evId}".`,
            });
          }
        }

        if (allValid) {
          verifiedClaimsCount++;
        }
      } else if (obs.status === 'not_found') {
        // Unknowns should not carry positive claims
        // It is valid and expected that evidenceIds is empty
      }
    }

    // Validate hypotheses
    for (const hyp of hypotheses) {
      totalClaimsCount++;

      if (!hyp.supportingEvidenceIds || hyp.supportingEvidenceIds.length === 0) {
        issues.push({
          type: 'empty_evidence',
          targetType: 'hypothesis',
          targetId: hyp.id,
          targetDescription: `Hypothesis "${hyp.title}"`,
          message: `Hypothesis provides no supporting evidence citations.`,
        });
        continue;
      }

      let allValid = true;
      for (const evId of hyp.supportingEvidenceIds) {
        if (!validEvidenceIds.has(evId)) {
          allValid = false;
          issues.push({
            type: 'invalid_id',
            targetType: 'hypothesis',
            targetId: hyp.id,
            targetDescription: `Hypothesis "${hyp.title}"`,
            invalidEvidenceId: evId,
            message: `Hypothesis references non-existent evidence ID "${evId}".`,
          });
        }
      }

      if (allValid) {
        verifiedClaimsCount++;
      }
    }

    return {
      isValid: issues.length === 0,
      issues,
      totalEvidenceCount: evidence.length,
      totalClaimsCount,
      verifiedClaimsCount,
    };
  }
}
