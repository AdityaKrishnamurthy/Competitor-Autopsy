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
import { AiAnalyst } from '../src/core/AiAnalyst.js';
import { GroqClient } from '../src/core/GroqClient.js';
import { CaseArchive } from '../src/core/CaseArchive.js';
import { ZodError } from 'zod';

export interface AppOptions {
  /** Persists completed cases to disk. Omitted in tests so runs stay in memory. */
  archive?: CaseArchive;
  researchLimits?: { perIp: number; daily: number };
}

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function createApp(options: AppOptions = {}) {
  const { archive } = options;
  const app = express();
  const store = ResearchRunStore.getInstance();
  const mockProvider = new MockResearchProvider();
  const limits = options.researchLimits ?? {
    perIp: positiveInt(process.env.RESEARCH_PER_IP_HOUR, 5),
    daily: positiveInt(process.env.RESEARCH_DAILY_CAP, 75),
  };
  let hour = -1;
  let day = -1;
  let dailyCount = 0;
  const ipCounts = new Map<string, number>();
  if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1);

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'competitor-autopsy' });
  });

  // GET /api/config - Report which live capabilities are configured (never exposes keys)
  app.get('/api/config', (_req: Request, res: Response) => {
    res.json({ aiConfigured: GroqClient.isConfigured(), defaultProvider: 'live' });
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

    if (run.status === 'researching') {
      res.status(409).json({ error: 'Research is already running for this case.' });
      return;
    }
    const now = Date.now();
    const currentHour = Math.floor(now / 3_600_000);
    const currentDay = Math.floor(now / 86_400_000);
    if (currentHour !== hour) {
      hour = currentHour;
      ipCounts.clear();
    }
    if (currentDay !== day) {
      day = currentDay;
      dailyCount = 0;
    }
    const ip = req.ip || 'unknown';
    const count = ipCounts.get(ip) ?? 0;
    const dailyCapReached = dailyCount >= limits.daily;
    if (dailyCapReached || count >= limits.perIp) {
      const retryAt = dailyCapReached ? (day + 1) * 86_400_000 : (hour + 1) * 3_600_000;
      res.set('Retry-After', String(Math.ceil((retryAt - now) / 1000)));
      res.status(429).json({
        error: dailyCapReached
          ? 'The daily research limit has been reached. Try again after midnight UTC.'
          : 'You have reached the hourly research limit. Try again next hour.',
      });
      return;
    }
    dailyCount++;
    ipCounts.set(ip, count + 1);

    const started = performance.now();
    const groq = new GroqClient();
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
        const liveProvider = new LiveResearchProvider({
          groq,
          onLog: (message) => run.rawLogs?.push(message),
        });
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
      let summary: string | undefined;
      let aiAnalysis = false;

      // 4b. AI synthesis for live research (validated against the evidence catalog)
      const analyst = new AiAnalyst(groq);
      if (run.provider === 'live' && analyst.configured && normalizationResult.records.length > 0) {
        try {
          observations = await analyst.buildMatrix(run, normalizationResult.records, observations);
          const insights = await analyst.generateInsights(run, normalizationResult.records, observations);
          if (insights.hypotheses.length > 0) {
            hypotheses = insights.hypotheses;
          } else {
            hypotheses = OpportunityAnalyst.generateHypotheses(run, normalizationResult.records, observations);
          }
          summary = insights.summary;
          aiAnalysis = true;
          run.rawLogs?.push('AI analyst synthesized the matrix and hypotheses from verified evidence.');
        } catch (err) {
          run.rawLogs?.push(
            `AI analysis unavailable (${(err as Error).message}); used deterministic analysis instead.`
          );
        }
      }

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
        normalizationResult.records.length === 0
          ? 'failed'
          : providerResult.failures.length > 0
          ? 'partial_results'
          : 'report_ready';

      run.status = finalStatus;
      run.evidence = normalizationResult.records;
      run.sourceFailures = providerResult.failures;
      run.observations = observations;
      run.hypotheses = hypotheses;
      run.citationValidation = citationValidation;
      const evidenceIds = new Set(run.evidence.map((record) => record.id));
      const matrix = { supported: 0, partial: 0, not_found: 0 };
      let citedCells = 0;
      for (const observation of observations) {
        matrix[observation.status]++;
        if (observation.evidenceIds.some((id) => evidenceIds.has(id))) citedCells++;
      }
      run.evidenceQuality = {
        ...(providerResult.quality ?? { pagesFetched: 0, fetchFailures: 0, quotesProposed: 0, quotesRejected: 0 }),
        matrix,
        citedCells,
        citationsValid: citationValidation.isValid,
        llmCalls: groq.requestCount,
        durationMs: performance.now() - started,
      };
      run.summary = summary;
      run.aiAnalysis = aiAnalysis;
      run.updatedAt = new Date().toISOString();
      run.rawLogs?.push(
        `Research complete. Normalized ${normalizationResult.records.length} records (${normalizationResult.deduplicatedCount} deduplicated). Built ${observations.length} matrix cells. Validated citations: ${citationValidation.isValid ? 'CLEAN' : 'ISSUES DETECTED'}. Status: ${finalStatus}.`
      );

      store.save(run);
      if (archive && run.evidence.length > 0) {
        try {
          await archive.save(store.get(run.id) || run);
        } catch (err) {
          console.error('Failed to archive case:', err);
        }
      }
      res.json(run);
    } catch (err) {
      run.status = 'failed';
      run.rawLogs?.push(`Research execution failed: ${(err as Error).message}`);
      store.save(run);
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // GET /api/cases - List previously completed cases (newest first)
  app.get('/api/cases', async (_req: Request, res: Response) => {
    res.json({ cases: archive ? await archive.list() : [] });
  });

  // GET /api/cases/:id - Reopen a saved case (also loads it so it can be re-run)
  app.get('/api/cases/:id', async (req: Request, res: Response) => {
    const run = store.get(req.params.id) || (await archive?.get(req.params.id));
    if (!run) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    if (!store.get(run.id)) store.save(run);
    res.json(run);
  });

  // DELETE /api/cases/:id - Remove a saved case
  app.delete('/api/cases/:id', async (req: Request, res: Response) => {
    const deleted = (await archive?.delete(req.params.id)) ?? false;
    store.delete(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    res.status(204).end();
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

