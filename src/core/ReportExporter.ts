import { EvidenceQuality, ResearchRun } from '../types/index.js';

export function evidenceQualityRows(quality: EvidenceQuality): [string, string | number][] {
  const { supported, partial, not_found } = quality.matrix;
  return [
    ['Pages reviewed', quality.pagesFetched],
    ['Fetch failures', quality.fetchFailures],
    ['Model quotes proposed', quality.quotesProposed],
    ['Nonverbatim quotes rejected', quality.quotesRejected],
    ['Matrix cells', `${supported} supported · ${partial} partial · ${not_found} unknown`],
    ['Cells with citations', `${quality.citedCells} / ${supported + partial + not_found}`],
    ['Citation validation', quality.citationsValid ? 'Passed' : 'Issues found'],
    ['Model requests', quality.llmCalls],
  ];
}

export class ReportExporter {
  /**
   * Generates a comprehensive, evidence-linked Markdown report from a ResearchRun.
   */
  static exportToMarkdown(run: ResearchRun): string {
    const lines: string[] = [];

    // Header
    lines.push(`# Competitor Autopsy: ${run.category}`);
    lines.push('');
    lines.push(`> **Objective**: ${run.objective}`);
    lines.push('');
    lines.push(
      `- **Generated**: ${new Date().toISOString()}`
    );
    lines.push(`- **Run ID**: \`${run.id}\``);
    lines.push(`- **Provider Mode**: \`${run.provider.toUpperCase()}\` ${run.provider === 'mock' ? '(Deterministic Fictional Fixture — Not Live Web Research)' : '(Live Research)'}`);
    lines.push(
      `- **Run Status**: \`${run.status.toUpperCase()}\``
    );

    const citationStatus = run.citationValidation?.isValid
      ? 'VERIFIED CLEAN (100% of claims cite valid evidence)'
      : run.citationValidation
      ? `ATTENTION REQUIRED (${run.citationValidation.issues.length} citation issues detected)`
      : 'NOT VALIDATED';
    lines.push(`- **Citation Validation**: \`${citationStatus}\``);
    lines.push('');

    if (run.evidenceQuality) {
      lines.push('## Evidence quality', '');
      for (const [label, value] of evidenceQualityRows(run.evidenceQuality)) {
        lines.push(`- **${label}**: ${value}`);
      }
      lines.push('');
    }

    if (run.summary) {
      lines.push('---');
      lines.push('## Executive Summary');
      lines.push('');
      lines.push(`> *AI-synthesized from the cited evidence below; verify against sources before acting.*`);
      lines.push('');
      lines.push(run.summary);
      lines.push('');
    }

    // Methodological Limitations
    lines.push('---');
    lines.push('## Methodological Limitations & Integrity Principles');
    lines.push('');
    for (const lim of run.limitations) {
      lines.push(`- ${lim}`);
    }
    lines.push('- **Unknown is not absence**: "Not found in reviewed sources" indicates that reviewed pages did not contain the assertion, NOT that the competitor lacks the feature.');
    lines.push('- **Hypotheses are not market truths**: Product opportunities are speculative starting points requiring empirical user testing.');
    lines.push('');

    // Competitors
    lines.push('---');
    lines.push('## Competitors Reviewed');
    lines.push('');
    lines.push('| Competitor | Public URL | Status |');
    lines.push('|---|---|---|');
    for (const comp of run.competitors) {
      const urlText = comp.url ? `[${comp.url}](${comp.url})` : '*Not provided*';
      lines.push(`| **${comp.name}** | ${urlText} | Active |`);
    }
    lines.push('');

    // Comparison Matrix
    lines.push('---');
    lines.push('## Sourced Comparison Matrix');
    lines.push('');
    lines.push('| Dimension | ' + run.competitors.map((c) => c.name).join(' | ') + ' |');
    lines.push('|---|' + run.competitors.map(() => '---').join('|') + '|');

    for (const dim of run.selectedDimensions) {
      const rowCells: string[] = [`**${dim}**`];

      for (const comp of run.competitors) {
        const obs = run.observations.find(
          (o) => o.competitorId === comp.id && o.dimension === dim
        );

        if (!obs) {
          rowCells.push('*No observation recorded*');
        } else if (obs.status === 'not_found') {
          rowCells.push('*Not found in reviewed sources*');
        } else {
          const cites = obs.evidenceIds.map((id) => `[\`${id}\`](#${id})`).join(' ');
          rowCells.push(`${obs.statement} ${cites}`);
        }
      }

      lines.push('| ' + rowCells.join(' | ') + ' |');
    }
    lines.push('');

    // Opportunity Hypotheses
    lines.push('---');
    lines.push('## Evidence-Linked Opportunity Hypotheses');
    lines.push('');
    if (run.hypotheses.length === 0) {
      lines.push('*No hypotheses generated.*');
    } else {
      run.hypotheses.forEach((hyp, idx) => {
        lines.push(`### ${idx + 1}. ${hyp.title}`);
        lines.push(`- **Confidence Level**: \`${hyp.confidence.toUpperCase()}\``);
        lines.push(`- **Rationale**: ${hyp.rationale}`);
        lines.push(
          `- **Supporting Citations**: ${hyp.supportingEvidenceIds
            .map((id) => `[\`${id}\`](#${id})`)
            .join(', ')}`
        );
        lines.push('- **Explicit Assumptions**:');
        for (const assump of hyp.assumptions) {
          lines.push(`  - ${assump}`);
        }
        lines.push(`- **Proposed Validation Experiment**: ${hyp.validationExperiment}`);
        lines.push('');
      });
    }

    // Source Failures
    if (run.sourceFailures && run.sourceFailures.length > 0) {
      lines.push('---');
      lines.push('## Source Retrieval Warnings & Failures');
      lines.push('');
      lines.push('| Competitor ID | Source URL | Reason | Timestamp |');
      lines.push('|---|---|---|---|');
      for (const f of run.sourceFailures) {
        lines.push(`| ${f.competitorId} | ${f.sourceUrl} | ${f.reason} | ${f.timestamp} |`);
      }
      lines.push('');
    }

    // Evidence Index
    lines.push('---');
    lines.push('## Evidence Index (Traceable Citations)');
    lines.push('');
    if (run.evidence.length === 0) {
      lines.push('*No evidence recorded.*');
    } else {
      for (const ev of run.evidence) {
        lines.push(`### <a id="${ev.id}"></a>Evidence \`${ev.id}\``);
        lines.push(`- **Competitor**: ${ev.competitorId}`);
        lines.push(`- **Source Title**: ${ev.sourceTitle}`);
        lines.push(`- **Source URL**: [${ev.sourceUrl}](${ev.sourceUrl})`);
        lines.push(`- **Type**: \`${ev.sourceType}\` | **Provider**: \`${ev.provider}\``);
        lines.push(`- **Retrieved At**: ${ev.retrievedAt}`);
        lines.push(`> "${ev.excerpt}"`);
        lines.push('');
      }
    }

    return lines.join('\n');
  }
}
