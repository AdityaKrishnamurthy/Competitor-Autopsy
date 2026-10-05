import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { PageFetcher } from '../src/core/PageFetcher.js';
import type { EvidenceRecord, ResearchRun } from '../src/types/index.js';

const useGroq = process.argv.includes('--groq');
if (useGroq && !process.env.GROQ_API_KEY) throw new Error('Set GROQ_API_KEY in the process environment.');
if (!useGroq) delete process.env.GROQ_API_KEY;

const cases = [
  ['Note taking', ['Notion', 'https://www.notion.com/pricing'], ['Obsidian', 'https://obsidian.md/pricing'], ['Joplin', 'https://joplinapp.org/plans/']],
  ['CI/CD', ['GitHub Actions', 'https://github.com/features/actions'], ['CircleCI', 'https://circleci.com/pricing/'], ['Buildkite', 'https://buildkite.com/pricing']],
  ['Password managers', ['1Password', 'https://1password.com/pricing'], ['Bitwarden', 'https://bitwarden.com/pricing/'], ['Dashlane', 'https://www.dashlane.com/pricing']],
  ['Project management', ['Linear', 'https://linear.app/pricing'], ['Asana', 'https://asana.com/pricing'], ['Trello', 'https://trello.com/pricing']],
  ['Feature flags', ['LaunchDarkly', 'https://launchdarkly.com/pricing/'], ['Unleash', 'https://www.getunleash.io/pricing'], ['Flagsmith', 'https://www.flagsmith.com/pricing']],
  ['Observability', ['Grafana Cloud', 'https://grafana.com/pricing/'], ['Datadog', 'https://www.datadoghq.com/pricing/'], ['Sentry', 'https://sentry.io/pricing/']],
  ['Infrastructure hosting', ['Render', 'https://render.com/pricing'], ['Fly.io', 'https://fly.io/docs/about/pricing/'], ['Railway', 'https://railway.com/pricing']],
  ['Database hosts', ['Neon', 'https://neon.com/pricing'], ['Turso', 'https://turso.tech/pricing'], ['Supabase', 'https://supabase.com/pricing']],
  ['Product analytics', ['PostHog', 'https://posthog.com/pricing'], ['Plausible', 'https://plausible.io/#pricing'], ['Mixpanel', 'https://mixpanel.com/pricing/']],
  ['Customer support', ['Intercom', 'https://www.intercom.com/pricing'], ['Help Scout', 'https://www.helpscout.com/pricing/'], ['Zendesk', 'https://www.zendesk.com/pricing/']],
] as const;
const app = createApp({ researchLimits: { perIp: cases.length, daily: cases.length } });

async function runCase([category, ...inputs]: typeof cases[number]): Promise<ResearchRun> {
  const setup = await request(app).post('/api/research-runs').send({
    category,
    objective: 'Compare publicly documented plans, features, audiences and integrations.',
    competitors: inputs.map(([name, url]) => ({ name, url })),
    providerPreference: 'live',
  }).expect(201);
  const endpoint = `/api/research-runs/${setup.body.id}`;
  const questions = await request(app).get(`${endpoint}/questions/defaults`).expect(200);
  await request(app).post(`${endpoint}/questions`).send(questions.body).expect(200);
  const report = await request(app).post(`${endpoint}/execute`).send({}).expect(200);
  return report.body;
}

const reports: ResearchRun[] = [];
for (let i = 0; i < cases.length; i += useGroq ? 1 : 3) {
  reports.push(...await Promise.all(cases.slice(i, i + (useGroq ? 1 : 3)).map(runCase)));
}
const rows = reports.map((run) => {
  if (!run.evidenceQuality) throw new Error(`Missing statistics for ${run.category}`);
  return { category: run.category, status: run.status, excerpts: run.evidence.length, ...run.evidenceQuality };
});
const order = (record: EvidenceRecord) =>
  createHash('sha256').update(`evidence-audit-v1:${record.sourceUrl}:${record.excerpt}`).digest('hex');
const accepted = new Map(reports.flatMap((run) => run.evidence.map((record) => [order(record), record] as const)));
const sample = Array.from(accepted.keys()).sort().slice(0, 30).map((key) => accepted.get(key)!);
const fetcher = new PageFetcher();
const refetched = new Map<string, Promise<string>>();
const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();
const spotChecks = await Promise.all(sample.map(async ({ sourceUrl, excerpt }) => {
  try {
    if (!refetched.has(sourceUrl)) {
      refetched.set(sourceUrl, fetcher.fetchPage(sourceUrl).then((page) => normalize(`${page.description}\n${page.text}`)));
    }
    const text = await refetched.get(sourceUrl)!;
    return { sourceUrl, excerpt, result: text.includes(normalize(excerpt)) ? 'matched' : 'missing' };
  } catch {
    return { sourceUrl, excerpt, result: 'unavailable' };
  }
}));
const elapsed = rows.map((row) => row.durationMs).sort((a, b) => a - b);
const sum = (key: 'quotesProposed' | 'quotesRejected' | 'citedCells') => rows.reduce((total, row) => total + row[key], 0);
const cells = rows.reduce((total, row) => total + Object.values(row.matrix).reduce((a, b) => a + b), 0);
const result = {
  mode: useGroq ? 'groq' : 'direct-url',
  rows,
  summary: {
    cases: rows.length,
    quotesProposed: sum('quotesProposed'),
    quotesRejected: sum('quotesRejected'),
    verbatimRejectionRate: sum('quotesProposed') ? sum('quotesRejected') / sum('quotesProposed') : null,
    citedCells: sum('citedCells'),
    cells,
    citationCoverage: cells ? sum('citedCells') / cells : null,
    medianMs: (elapsed[4] + elapsed[5]) / 2,
    spotChecked: spotChecks.length,
    spotMatched: spotChecks.filter((item) => item.result === 'matched').length,
    spotUnavailable: spotChecks.filter((item) => item.result === 'unavailable').length,
  },
  spotChecks,
};
await mkdir('data', { recursive: true });
await writeFile(`data/benchmark-${result.mode}.json`, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ mode: result.mode, ...result.summary, rows }, null, 2));
