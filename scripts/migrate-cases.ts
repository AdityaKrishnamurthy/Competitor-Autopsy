import fs from 'node:fs/promises';
import path from 'node:path';
import { CaseArchive } from '../src/core/CaseArchive.js';
import type { ResearchRun } from '../src/types/index.js';

const source = process.argv[2] || process.env.CASES_DIR || path.resolve('data', 'cases');
const archive = new CaseArchive(source);
let imported = 0;
let skipped = 0;
let failed = 0;
try {
  for (const entry of await fs.readdir(source, { withFileTypes: true })) {
    if (!entry.isFile() || !/^run_[a-z0-9_]{1,64}\.json$/i.test(entry.name)) continue;
    const id = path.basename(entry.name, '.json');
    try {
      const run = JSON.parse(await fs.readFile(path.join(source, entry.name), 'utf8')) as ResearchRun;
      if (run.id !== id || typeof run.updatedAt !== 'string' || !Array.isArray(run.evidence) ||
          !Array.isArray(run.hypotheses) || !Array.isArray(run.competitors)) {
        throw new Error('Case data is invalid or does not match its filename');
      }
      if (await archive.get(id)) {
        skipped++;
      } else {
        await archive.save(run);
        imported++;
      }
    } catch (error) {
      failed++;
      console.error(`${entry.name}: ${(error as Error).message}`);
    }
  }
} finally {
  archive.close();
}
console.log(JSON.stringify({ imported, skipped, failed }));
if (failed > 0) process.exitCode = 1;
