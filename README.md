# Competitor Autopsy

[![CI](https://github.com/AdityaKrishnamurthy/Competitor-Autopsy/actions/workflows/ci.yml/badge.svg)](https://github.com/AdityaKrishnamurthy/Competitor-Autopsy/actions/workflows/ci.yml)

Competitor Autopsy is an evidence-first competitor research assistant. Give it a market category, a research goal and two or three competitors. It searches the web, reads their public pages, and builds a comparison matrix where every claim links back to the exact sentence it came from. It then proposes opportunity hypotheses, each with explicit assumptions and an experiment to test them.

[Quick start](#quick-start) · [Research workflow](#how-it-works) · [Deploy on Render](#deploy-on-render)

The [10-case direct-URL benchmark](docs/benchmark.md) produced citations for 165 of 210 matrix cells. A fresh fetch matched all 30 sampled excerpts.

<!-- Add the hosted demo link and a walkthrough GIF after deployment. Show scope, approved questions, matrix citations, and Markdown export. -->

## Principles

- **Verbatim or nothing.** Every excerpt is copied word for word from a retrieved page. AI-extracted quotes that don't literally appear in the source are discarded.
- **Unknown is not absent.** If reviewed sources say nothing about a dimension, the cell reads *Not found in reviewed sources*. Silence is never reported as a missing feature.
- **Hypotheses, not verdicts.** Opportunities are unproven. Each one lists what must be true and a concrete validation experiment.
- **Every claim is cited.** A citation validator checks that every matrix cell and hypothesis references real evidence IDs before the report is exported.

## Features

- **Live web research** using Groq's `browser_search` tool to find official, pricing, docs and review pages.
- **SSRF-safe page fetching**: public hosts only, DNS checked on every redirect hop, plus timeouts and size caps.
- **AI evidence extraction** per research dimension, with verbatim verification against the page text.
- **Sourced comparison matrix** with supported / partial / not-found states and clickable citations.
- **Executive summary and opportunity hypotheses**, synthesized only from cited evidence.
- **Markdown report export** with the matrix, hypotheses and a full evidence appendix.
- **Case history**: every completed case is saved and can be reopened from the History panel.
- **Editorial UI** with light ("paper") and dark ("graphite") themes, responsive down to phone width.

## Quick start

Use Node.js 24. A [Groq API key](https://console.groq.com/keys) enables web discovery and model-assisted extraction.

```bash
npm ci
cp .env.example .env        # then set GROQ_API_KEY in .env
npm run dev                 # API + UI with hot reload on http://localhost:3001
```

Production build:

```bash
npm run build
npm start                   # serves the built UI and API on http://localhost:3001
```

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Express API plus Vite middleware (hot reload) on one port |
| `npm run build` | Builds the UI (`dist/`) and compiles the server (`dist/server`) |
| `npm start` | Runs the compiled server and serves the built UI |
| `npm test` | Runs the Vitest suite |
| `npm run typecheck` | Type-checks the UI and server |

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `GROQ_API_KEY` | — | Enables web search, AI extraction and synthesis |
| `PORT` | `3001` | HTTP port |
| `CASES_DB` | `data/cases/cases.sqlite3` | SQLite archive |
| `CASES_DIR` | `data/cases` | Legacy JSON directory and default database directory |
| `RESEARCH_PER_IP_HOUR` | `5` | Research runs per IP per UTC hour |
| `RESEARCH_DAILY_CAP` | `75` | Research runs per process per UTC day |
| `TRUST_PROXY_HOPS` | `0` | Set to `1` only when exactly one trusted proxy supplies the client IP |
| `GROQ_MODEL_SEARCH` | `openai/gpt-oss-20b` | Model for web discovery |
| `GROQ_MODEL_EXTRACT` | `qwen/qwen3.8-27b` | Model for quote extraction |
| `GROQ_MODEL_ANALYSIS` | `openai/gpt-oss-120b` | Model for the comparison matrix |
| `GROQ_MODEL_INSIGHTS` | `openai/gpt-oss-20b` | Model for the summary and hypotheses |

Each task uses a different model so they draw on separate per-model rate limits. If a model's daily quota runs out, the client falls back to another model. If AI is unavailable, the pipeline falls back to deterministic keyword extraction and analysis.

Without `GROQ_API_KEY`, live research reads only the competitor URLs you provide.

## Deploy on Render

Create a Free Docker web service from `main` with the repository root as the Docker context, `./Dockerfile` as its Dockerfile, and `/api/health` as its health check. Leave the Docker command field empty. Set `PORT=3001`, `CASES_DB=/app/data/cases/cases.sqlite3`, `RESEARCH_PER_IP_HOUR=5`, `RESEARCH_DAILY_CAP=75`, and your `GROQ_API_KEY`. Use `TRUST_PROXY_HOPS=1` only after confirming a single trusted ingress hop.

Free instances can lose SQLite history when they spin down, restart, or redeploy. Export reports you need to keep. The demo history is visible to other visitors, so use public research inputs. See [Docker on Render](https://render.com/docs/docker) and [Free service limitations](https://render.com/docs/free).

To import local JSON cases, run `npm run migrate:cases`. An optional directory argument selects the source and `CASES_DB` selects the destination. Reruns skip IDs already imported and leave the source files intact.

## How it works

1. **Scope**: category, objective, competitors (website optional) and comparison dimensions.
2. **Questions**: atomic research questions, editable and approved before anything runs.
3. **Discover**: one web-search call finds candidate sources for every competitor.
4. **Retrieve**: pages are fetched server-side with SSRF protection.
5. **Extract**: quotes are extracted per dimension and verified verbatim against the page text.
6. **Normalize**: evidence is schema-validated and deduplicated.
7. **Synthesize**: the matrix, summary and hypotheses are built from evidence IDs only. Anything uncited is dropped or marked unknown.
8. **Validate and export**: citations are validated, and the Markdown report is ready to download.

## Project structure

```
server/
  app.ts                 REST API (runs, questions, execution, cases, report export)
  index.ts               HTTP server; Vite middleware in dev, static UI in production
src/
  core/
    LiveResearchProvider.ts  discovery, fetching, verbatim extraction
    GroqClient.ts            Groq client with retries, rate-limit waits, model fallback
    PageFetcher.ts           SSRF-safe fetcher and HTML-to-text
    AiAnalyst.ts             AI matrix, summary and hypotheses, validated against evidence
    ComparisonBuilder.ts     deterministic matrix fallback
    OpportunityAnalyst.ts    deterministic hypotheses and hypothesis validation
    CitationValidator.ts     verifies every claim cites real evidence
    CaseArchive.ts           file-based case history
    ReportExporter.ts        Markdown report
    MockResearchProvider.ts  deterministic fixtures used by tests
  components/            React UI (setup, questions, matrix, evidence, hypotheses, report, history)
tests/                   Vitest suites, one per plan
plans/                   Implementation plans
```

## API

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/config` | Whether AI is configured |
| `POST` | `/api/research-runs` | Create a case |
| `GET` | `/api/research-runs/:id/questions/defaults` | Proposed research questions |
| `POST` | `/api/research-runs/:id/questions` | Approve questions |
| `POST` | `/api/research-runs/:id/execute` | Run research |
| `GET` | `/api/research-runs/:id/report.md` | Download the Markdown report |
| `GET` | `/api/cases` | List saved cases |
| `GET` | `/api/cases/:id` | Reopen a saved case |
| `DELETE` | `/api/cases/:id` | Delete a saved case |

## Limitations

- Results reflect only the pages that were retrieved. Sites that block automated access (for example some review sites) may be missing.
- Groq's free tier has per-minute and per-day token limits. A run typically takes one to three minutes.
- Hypotheses are starting points for discovery. They are not verified market gaps.
- The app performs no outreach, publishing, purchases or account creation.

## Documentation

See [PRD.md](PRD.md), [DESIGN.md](DESIGN.md), [DECISIONS.md](DECISIONS.md), [TEST_MATRIX.md](TEST_MATRIX.md) and the [plans](plans/) directory.
