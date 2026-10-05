import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { CaseArchive } from '../src/core/CaseArchive.js';

describe('Plan 010: Case History', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ca-cases-'));
  const archive = new CaseArchive(dir);
  const app = createApp({ archive });
  const store = ResearchRunStore.getInstance();

  beforeEach(() => store.clear());
  afterAll(() => {
    archive.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const runCase = async (category: string) => {
    const setup = await request(app)
      .post('/api/research-runs')
      .send({
        category,
        objective: 'Compare pricing',
        competitors: [{ name: 'Comp A' }, { name: 'Comp B' }],
        providerPreference: 'mock',
      });
    const id = setup.body.id;
    const defaults = await request(app).get(`/api/research-runs/${id}/questions/defaults`);
    await request(app).post(`/api/research-runs/${id}/questions`).send({ questions: defaults.body.questions });
    await request(app).post(`/api/research-runs/${id}/execute`).send({});
    return id as string;
  };

  it('archives completed cases and lists them newest first', async () => {
    const first = await runCase('First category');
    await new Promise((r) => setTimeout(r, 10));
    const second = await runCase('Second category');

    const res = await request(app).get('/api/cases');
    expect(res.status).toBe(200);
    const ids = res.body.cases.map((c: { id: string }) => c.id);
    expect(ids.slice(0, 2)).toEqual([second, first]);
    expect(res.body.cases[0]).toMatchObject({ category: 'Second category', competitors: ['Comp A', 'Comp B'] });
    expect(res.body.cases[0].evidenceCount).toBeGreaterThan(0);
  });

  it('reopens a saved case after the in-memory store is cleared (server restart)', async () => {
    const id = await runCase('Restart category');
    store.clear();
    const reopened = new CaseArchive(dir);
    try {
      expect(await reopened.get(id)).toMatchObject({
        id, evidenceQuality: { citationsValid: true, llmCalls: 0 },
      });
    } finally {
      reopened.close();
    }

    const res = await request(app).get(`/api/cases/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.observations.length).toBeGreaterThan(0);
    expect(res.body.hypotheses.length).toBeGreaterThan(0);

    // Reopened case is loaded back so it can be re-run
    expect(store.get(id)).toBeDefined();
  });

  it('deletes a case and rejects path-traversal IDs', async () => {
    const id = await runCase('Delete category');
    expect((await request(app).delete(`/api/cases/${id}`)).status).toBe(204);
    expect((await request(app).get(`/api/cases/${id}`)).status).toBe(404);

    expect((await request(app).get('/api/cases/..%2F..%2Fpackage')).status).toBe(404);
    await expect(archive.get('../../package')).resolves.toBeUndefined();
  });
});
