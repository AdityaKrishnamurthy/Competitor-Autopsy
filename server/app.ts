import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { ResearchSetup } from '../src/core/ResearchSetup.js';
import { QuestionPlanner } from '../src/core/QuestionPlanner.js';
import { MockResearchProvider } from '../src/core/MockResearchProvider.js';
import { LiveResearchProvider } from '../src/core/LiveResearchProvider.js';
import { EvidenceNormalizer } from '../src/core/EvidenceNormalizer.js';
import { ComparisonBuilder } from '../src/core/ComparisonBuilder.js';
import { OpportunityAnalyst } from '../src/core/OpportunityAnalyst.js';
import { CitationValidator } from '../src/core/CitationValidator.js';
import { ReportExporter } from '../src/core/ReportExporter.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { ZodError } from 'zod';

export function createApp() {
  const app = express();
  const store = ResearchRunStore.getInstance();
  const mockProvider = new MockResearchProvider();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'competitor-autopsy' });
  });

  // POST /api/research-runs - Create new run from setup form
  app.post('/api/research-runs', (req: Request, res: Response) => {
    try {
      const run = ResearchSetup.createRun(req.body);
      store.save(run);
      res.status(201).json(run);
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: 'Validation Error',
          issues: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
        });
        return;
      }
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // GET /api/research-runs/:id - Get run details
  app.get('/api/research-runs/:id', (req: Request, res: Response) => {
    const run = store.get(req.params.id);
    if (!run) {
      res.status(404).json({ error: `Research run ${req.params.id} not found` });
      return;
    }
    res.json(run);
  });

  // GET /api/research-runs/:id/questions/defaults - Propose atomic questions
  app.get('/api/research-runs/:id/questions/defaults', (req: Request, res: Response) => {
    const run = store.get(req.params.id);
    if (!run) {
      res.status(404).json({ error: `Research run ${req.params.id} not found` });
      return;
    }
    const defaultQuestions = QuestionPlanner.generateDefaultQuestions(run);
    res.json({ questions: defaultQuestions });
  });

  // POST /api/research-runs/:id/questions - Validate & approve questions
  app.post('/api/research-runs/:id/questions', (req: Request, res: Response) => {
    const run = store.get(req.params.id);
    if (!run) {
      res.status(404).json({ error: `Research run ${req.params.id} not found` });
      return;
    }

    try {
      const { questions } = req.body;
      const updatedRun = QuestionPlanner.approveQuestions(run, questions);
      store.save(updatedRun);
      res.json(updatedRun);
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          error: 'Validation Error',
          issues: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
        });
        return;
      }
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // POST /api/research-runs/:id/execute - Run research workflow
  app.post('/api/research-runs/:id/execute', async (req: Request, res: Response) => {
    const run = store.get(req.params.id);
    if (!run) {
      res.status(404).json({ error: `Research run ${req.params.id} not found` });
      return;
    }

    try {
      const simulateFailure = Boolean(req.body.simulateFailure);
      const injectUncitedClaim = Boolean(req.body.injectUncitedClaim); // For demo test of citation failure

      // Transition to researching
      run.status = 'researching';
      if (req.body.provider === 'live' || req.body.provider === 'mock') {
        run.provider = req.body.provider;
      }
      run.rawLogs?.push(`Starting research retrieval step (provider: ${run.provider})...`);

      // 1. Retrieve evidence
      let providerResult;
      if (run.provider === 'live') {
        const liveProvider = new LiveResearchProvider();
        providerResult = await liveProvider.execute(run, { simulateFailure });
      } else {
        providerResult = await mockProvider.execute(run, { simulateFailure });
      }

      // 2. Normalize and safely deduplicate evidence
      const compIds = run.competitors.map((c) => c.id);
      const normalizationResult = EvidenceNormalizer.normalizeCollection(
        providerResult.evidence,
        compIds
      );

      // 3. Build comparison matrix
      let observations = ComparisonBuilder.buildMatrix(
        run.competitors,
        run.selectedDimensions,
        normalizationResult.records
      );

      // 4. Generate opportunity hypotheses
      let hypotheses = OpportunityAnalyst.generateHypotheses(
        run,
        normalizationResult.records,
        observations
      );

      // Seed an uncited claim if specifically requested (for Loom demo / acceptance test)
      if (injectUncitedClaim && observations.length > 0) {
        observations[0] = {
          ...observations[0],
          evidenceIds: ['ev_non_existent_seeded_error'],
          statement: `${observations[0].statement} [SEEDED UNCITED CLAIM]`,
        };
      }

      // 5. Validate citations
      const citationValidation = CitationValidator.validate(
        normalizationResult.records,
        observations,
        hypotheses
      );

      // 6. Update run state
      const finalStatus =
        providerResult.failures.length > 0
          ? 'partial_results'
          : 'report_ready';

      run.status = finalStatus;
      run.evidence = normalizationResult.records;
      run.sourceFailures = providerResult.failures;
      run.observations = observations;
      run.hypotheses = hypotheses;
      run.citationValidation = citationValidation;
      run.updatedAt = new Date().toISOString();
      run.rawLogs?.push(
        `Research complete. Normalized ${normalizationResult.records.length} records (${normalizationResult.deduplicatedCount} deduplicated). Built ${observations.length} matrix cells. Validated citations: ${citationValidation.isValid ? 'CLEAN' : 'ISSUES DETECTED'}. Status: ${finalStatus}.`
      );

      store.save(run);
      res.json(run);
    } catch (err) {
      run.status = 'failed';
      run.rawLogs?.push(`Research execution failed: ${(err as Error).message}`);
      store.save(run);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // GET /api/research-runs/:id/report.md - Export Markdown report
  app.get('/api/research-runs/:id/report.md', (req: Request, res: Response) => {
    const run = store.get(req.params.id);
    if (!run) {
      res.status(404).send('Research run not found');
      return;
    }

    const markdown = ReportExporter.exportToMarkdown(run);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="competitor-autopsy-${run.id}.md"`
    );
    res.send(markdown);
  });

  // Error handling middleware
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

