import fs from 'node:fs/promises';
import path from 'node:path';
import { ResearchRun, RunStatus } from '../types/index.js';

export interface CaseSummary {
  id: string;
  category: string;
  objective: string;
  competitors: string[];
  status: RunStatus;
  createdAt: string;
  updatedAt: string;
  evidenceCount: number;
  hypothesesCount: number;
  citationsValid: boolean;
}

// Run IDs are generated server-side as run_<timestamp>_<random>; anything else is rejected
const SAFE_ID = /^run_[a-z0-9_]{1,64}$/i;

/**
 * Persists completed research runs as JSON files so past cases can be reopened
 * after a server restart.
 */
export class CaseArchive {
  constructor(private dir: string = process.env.CASES_DIR || path.resolve(process.cwd(), 'data', 'cases')) {}

  private fileFor(id: string): string {
    if (!SAFE_ID.test(id)) throw new Error('Invalid case ID');
    return path.join(this.dir, `${id}.json`);
  }

  async save(run: ResearchRun): Promise<void> {
    await fs.mkdir(this.dir, { recursive: true });
    const file = this.fileFor(run.id);
    const tmp = `${file}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(run), 'utf8');
    await fs.rename(tmp, file);
  }

  async get(id: string): Promise<ResearchRun | undefined> {
    try {
      return JSON.parse(await fs.readFile(this.fileFor(id), 'utf8')) as ResearchRun;
    } catch {
      return undefined;
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      await fs.unlink(this.fileFor(id));
      return true;
    } catch {
      return false;
    }
  }

  async list(): Promise<CaseSummary[]> {
    let files: string[];
    try {
      files = (await fs.readdir(this.dir)).filter((f) => f.endsWith('.json'));
    } catch {
      return [];
    }

    const summaries: CaseSummary[] = [];
    for (const file of files) {
      const run = await this.get(file.replace(/\.json$/, ''));
      if (!run) continue;
      summaries.push({
        id: run.id,
        category: run.category,
        objective: run.objective,
        competitors: run.competitors.map((c) => c.name),
        status: run.status,
        createdAt: run.createdAt,
        updatedAt: run.updatedAt,
        evidenceCount: run.evidence.length,
        hypothesesCount: run.hypotheses.length,
        citationsValid: Boolean(run.citationValidation?.isValid),
      });
    }
    return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
}
