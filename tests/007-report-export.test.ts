import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { ReportExporter } from '../src/core/ReportExporter.js';

describe('Plan 007: Markdown Report Export and Full Pipeline Execution', () => {
  const store = ResearchRunStore.getInstance();
  const app = createApp();

  beforeEach(() => {
    store.clear();
  });

  const setupAndApproveRun = async () => {
    // 1. Setup run with 3 fictional competitors (PRD demo acceptance)
    const setupRes = await request(app)
      .post('/api/research-runs')
      .send({
        category: 'AI Code Review Agents',
        objective: 'Analyze enterprise vs startup pricing, onboarding, and integrations',
        competitors: [
          { name: 'PrismReview', url: 'https://prismreview.fictional.test' },
          { name: 'CodeSnip AI', url: 'https://codesnip.fictional.test' },
          { name: 'DevLens', url: 'https://devlens.fictional.test' },
        ],
      });
    const runId = setupRes.body.id;

    // 2. Propose & approve questions
    const defaultsRes = await request(app).get(`/api/research-runs/${runId}/questions/defaults`);
    await request(app)
      .post(`/api/research-runs/${runId}/questions`)
      .send({ questions: defaultsRes.body.questions });

    return runId;
  };

  it('T13 & Demo Acceptance: executes complete pipeline and exports comprehensive Markdown report', async () => {
    const runId = await setupAndApproveRun();

    // 3. Execute research workflow
    const execRes = await request(app)
      .post(`/api/research-runs/${runId}/execute`)
      .send({ simulateFailure: false });

    expect(execRes.status).toBe(200);
    expect(execRes.body.status).toBe('report_ready');

    // Verify 3 fictional competitors
    expect(execRes.body.competitors).toHaveLength(3);

    // Verify at least 6 evidence cards
    expect(execRes.body.evidence.length).toBeGreaterThanOrEqual(6);

    // Verify comparison matrix with an unknown dimension (DevLens pricing)
    const observations = execRes.body.observations;
    expect(observations.length).toBeGreaterThan(0);
    const unknownObs = observations.find((o: { status: string }) => o.status === 'not_found');
    expect(unknownObs).toBeDefined();
    expect(unknownObs.statement).toContain('Not found in reviewed sources');

    // Verify 3 evidence-linked hypotheses
    expect(execRes.body.hypotheses).toHaveLength(3);
    for (const h of execRes.body.hypotheses) {
      expect(h.supportingEvidenceIds.length).toBeGreaterThan(0);
      expect(h.assumptions.length).toBeGreaterThan(0);
      expect(h.validationExperiment.length).toBeGreaterThan(0);
    }

    // Verify citation validation is clean
    expect(execRes.body.citationValidation.isValid).toBe(true);

    // 4. Test report export via API
    const reportRes = await request(app).get(`/api/research-runs/${runId}/report.md`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.headers['content-type']).toContain('text/markdown');

    const md = reportRes.text;

    // Verify Markdown contents
    expect(md).toContain('# Competitor Autopsy: AI Code Review Agents');
    expect(md).toContain('## Methodological Limitations & Integrity Principles');
    expect(md).toContain('## Competitors Reviewed');
    expect(md).toContain('PrismReview');
    expect(md).toContain('CodeSnip AI');
    expect(md).toContain('DevLens');
    expect(md).toContain('## Sourced Comparison Matrix');
    expect(md).toContain('## Evidence-Linked Opportunity Hypotheses');
    expect(md).toContain('## Evidence Index (Traceable Citations)');
    expect(md).toContain('Deterministic Fictional Fixture');
    expect(md).toContain('VERIFIED CLEAN');
  });

  it('Demo Acceptance: flags uncited claim in execution and reflects in report', async () => {
    const runId = await setupAndApproveRun();

    // Trigger execution with injected uncited claim
    const execRes = await request(app)
      .post(`/api/research-runs/${runId}/execute`)
      .send({ injectUncitedClaim: true });

    expect(execRes.status).toBe(200);
    expect(execRes.body.citationValidation.isValid).toBe(false);
    expect(execRes.body.citationValidation.issues.length).toBeGreaterThan(0);

    // Verify report highlights the issue
    const reportRes = await request(app).get(`/api/research-runs/${runId}/report.md`);
    expect(reportRes.text).toContain('ATTENTION REQUIRED');
  });

  it('T06: records source failures without crashing and reflects in report', async () => {
    const runId = await setupAndApproveRun();

    // Trigger execution with simulated failure
    const execRes = await request(app)
      .post(`/api/research-runs/${runId}/execute`)
      .send({ simulateFailure: true });

    expect(execRes.status).toBe(200);
    expect(execRes.body.status).toBe('partial_results');
    expect(execRes.body.sourceFailures.length).toBeGreaterThan(0);

    // Verify report includes Source Retrieval Warnings & Failures section
    const reportRes = await request(app).get(`/api/research-runs/${runId}/report.md`);
    expect(reportRes.text).toContain('## Source Retrieval Warnings & Failures');
    expect(reportRes.text).toContain('HTTP 504 Gateway Timeout');
  });
});
