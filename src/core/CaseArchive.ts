import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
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
 * Persists completed research runs in SQLite so past cases can be reopened
 * after a server restart.
 */
export class CaseArchive {
  private readonly db: Database.Database;

  constructor(
    dir = process.env.CASES_DIR || path.resolve(process.cwd(), 'data', 'cases'),
    databasePath = process.env.CASES_DB || path.join(dir, 'cases.sqlite3'),
  ) {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    this.db = new Database(databasePath);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(`CREATE TABLE IF NOT EXISTS cases (
      id TEXT PRIMARY KEY,
      updated_at TEXT NOT NULL,
      payload TEXT NOT NULL
    )`);
  }

  async save(run: ResearchRun): Promise<void> {
    if (!SAFE_ID.test(run.id)) throw new Error('Invalid case ID');
    this.db.prepare(`INSERT INTO cases (id, updated_at, payload) VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at, payload = excluded.payload`)
      .run(run.id, run.updatedAt, JSON.stringify(run));
  }

  async get(id: string): Promise<ResearchRun | undefined> {
    if (!SAFE_ID.test(id)) return undefined;
    const row = this.db.prepare('SELECT payload FROM cases WHERE id = ?').get(id) as { payload: string } | undefined;
    return row && JSON.parse(row.payload) as ResearchRun;
  }

  async delete(id: string): Promise<boolean> {
    return SAFE_ID.test(id) && this.db.prepare('DELETE FROM cases WHERE id = ?').run(id).changes > 0;
  }

  async list(): Promise<CaseSummary[]> {
    const rows = this.db.prepare('SELECT payload FROM cases ORDER BY updated_at DESC, id DESC').all() as { payload: string }[];
    return rows.map(({ payload }) => {
      const run: ResearchRun = JSON.parse(payload);
      return {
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
      };
    });
  }

  close(): void {
    this.db.close();
  }
}
