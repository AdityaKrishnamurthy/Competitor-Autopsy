import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { ResearchSetup, isSafePublicUrl } from '../src/core/ResearchSetup.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { createApp } from '../server/app.js';

describe('Plan 001: Foundation and ResearchSetup Validation', () => {
  const store = ResearchRunStore.getInstance();

  beforeEach(() => {
    store.clear();
  });

  it('T01: accepts valid setup with 2-3 competitors', () => {
    const input = {
      category: 'Developer Tools',
      objective: 'Compare automated PR review bots',
      competitors: [
        { name: 'ReviewBot Alpha', url: 'https://alpha.example.com' },
        { name: 'CodeSleuth Beta', url: 'https://beta.example.com' },
      ],
    };

    const run = ResearchSetup.createRun(input);
    expect(run.id).toBeDefined();
    expect(run.status).toBe('draft');
    expect(run.competitors).toHaveLength(2);
    expect(run.competitors[0].name).toBe('ReviewBot Alpha');
    expect(run.selectedDimensions.length).toBeGreaterThan(0);
  });

  it('T02: rejects empty category or objective', () => {
    expect(() =>
      ResearchSetup.createRun({
        category: '',
        objective: 'Some objective',
        competitors: [{ name: 'A' }, { name: 'B' }],
      })
    ).toThrow();

    expect(() =>
      ResearchSetup.createRun({
        category: 'Valid Cat',
        objective: '',
        competitors: [{ name: 'A' }, { name: 'B' }],
      })
    ).toThrow();
  });

  it('T03: rejects too few or too many competitors', () => {
    // Only 1 competitor
    expect(() =>
      ResearchSetup.createRun({
        category: 'DevTools',
        objective: 'Test single competitor',
        competitors: [{ name: 'LoneStar' }],
      })
    ).toThrow(/At least 2 competitors/);

    // 4 competitors
    expect(() =>
      ResearchSetup.createRun({
        category: 'DevTools',
        objective: 'Test four competitors',
        competitors: [
          { name: 'C1' },
          { name: 'C2' },
          { name: 'C3' },
          { name: 'C4' },
        ],
      })
    ).toThrow(/Maximum of 3 competitors/);
  });

  it('rejects duplicate competitor names', () => {
    expect(() =>
      ResearchSetup.createRun({
        category: 'DevTools',
        objective: 'Test duplicate names',
        competitors: [{ name: 'DuplicateCorp' }, { name: 'duplicatecorp' }],
      })
    ).toThrow(/unique/i);
  });

  it('T12: rejects localhost, loopback, link-local and unsafe protocols', () => {
    expect(isSafePublicUrl('http://localhost:3000')).toBe(false);
    expect(isSafePublicUrl('http://127.0.0.1:8080')).toBe(false);
    expect(isSafePublicUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    expect(isSafePublicUrl('http://192.168.1.1')).toBe(false);
    expect(isSafePublicUrl('http://10.0.0.1')).toBe(false);
    expect(isSafePublicUrl('file:///etc/passwd')).toBe(false);
    expect(isSafePublicUrl('javascript:alert(1)')).toBe(false);
    expect(isSafePublicUrl('https://example.com/pricing')).toBe(true);
  });

  it('creates and retrieves a run via the API server', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/research-runs')
      .send({
        category: 'AI Note Taking',
        objective: 'Identify pricing models and integrations',
        competitors: [
          { name: 'Noter AI', url: 'https://noter.example.com' },
          { name: 'ScribeBot', url: 'https://scribebot.example.com' },
          { name: 'MemoWise', url: 'https://memowise.example.com' },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.status).toBe('draft');
    expect(res.body.competitors).toHaveLength(3);

    // Verify GET endpoint
    const getRes = await request(app).get(`/api/research-runs/${res.body.id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.id).toBe(res.body.id);
  });

  it('returns 400 with detailed issues on invalid API input', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/research-runs')
      .send({
        category: '',
        objective: '',
        competitors: [{ name: 'Single' }],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation Error');
    expect(res.body.issues.length).toBeGreaterThan(0);
  });
});
