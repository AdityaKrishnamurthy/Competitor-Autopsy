import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { ResearchSetup } from '../src/core/ResearchSetup.js';
import { QuestionPlanner } from '../src/core/QuestionPlanner.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { ZodError } from 'zod';

export function createApp() {
  const app = express();
  const store = ResearchRunStore.getInstance();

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

  // Error handling middleware
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
