import { expect, test } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';

async function createRun(app: ReturnType<typeof createApp>) {
  const setup = await request(app).post('/api/research-runs').send({
    category: 'Scheduling tools',
    objective: 'Compare pricing',
    competitors: [{ name: 'Comp A' }, { name: 'Comp B' }],
    providerPreference: 'mock',
  });
  expect(setup.status).toBe(201);
  return `/api/research-runs/${setup.body.id}/execute`;
}

test('rejects research beyond the IP allowance with a retry time', async () => {
  const app = createApp({ researchLimits: { perIp: 1, daily: 3 } });
  const endpoint = await createRun(app);
  expect((await request(app).post(endpoint).send({})).status).toBe(200);
  const response = await request(app).post(endpoint).send({});
  expect(response.status).toBe(429);
  expect(response.body.error).toMatch(/hourly research limit/);
  expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
});

test('rejects research beyond the shared daily allowance', async () => {
  const app = createApp({ researchLimits: { perIp: 3, daily: 1 } });
  const endpoint = await createRun(app);
  expect((await request(app).post(endpoint).send({})).status).toBe(200);
  const response = await request(app).post(endpoint).send({});
  expect(response.status).toBe(429);
  expect(response.body.error).toMatch(/daily research limit/);
});
