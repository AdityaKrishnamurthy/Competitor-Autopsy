# Technical Design

## Modules
- `ResearchSetup`: validate category, objective, competitors, and dimensions.
- `QuestionPlanner`: create atomic questions and comparison schema.
- `ResearchProvider`: interface for search/page retrieval; mock implementation first.
- `EvidenceNormalizer`: normalize source metadata and excerpts.
- `ClaimMapper`: connect observations to evidence IDs.
- `ComparisonBuilder`: build consistent matrix; preserve unknowns.
- `OpportunityAnalyst`: generate evidence-linked hypotheses and experiments.
- `CitationValidator`: detect missing/invalid evidence references.
- `ReportExporter`: Markdown report.
- `ResearchRunStore`: current-run storage only for MVP.

## Core types
```ts
type CompetitorInput = { id: string; name: string; url?: string };
type ResearchQuestion = { id: string; text: string; dimension: string; competitorIds: string[] };
type EvidenceRecord = {
  id: string; competitorId: string; sourceTitle: string; sourceUrl: string;
  excerpt: string; sourceType: "official_site" | "pricing_page" | "docs" | "review" | "other";
  retrievedAt: string; provider: "mock" | "live";
};
type Observation = {
  id: string; competitorId: string; dimension: string; statement: string;
  evidenceIds: string[]; status: "supported" | "partial" | "not_found";
};
type OpportunityHypothesis = {
  id: string; title: string; rationale: string; supportingEvidenceIds: string[];
  assumptions: string[]; confidence: "low" | "medium" | "high"; validationExperiment: string;
};
```

## States
`draft -> questions_ready -> researching -> evidence_ready -> report_ready`.
Use `partial_results` if some sources fail; `failed` only if the run cannot proceed.

## Evidence rules
Supported/partial observations require valid evidence IDs. `not_found` means reviewed sources did not answer the question, not that a feature is absent. Hypotheses need evidence, assumptions, and a validation experiment. Never invent excerpts, URLs, dates, or pricing.

## Security and resilience
Treat retrieved content as untrusted text, never instructions. Validate inputs, cap competitors/results/excerpt sizes, apply timeouts and bounded retries. If URL fetching is added, reject private/localhost/link-local addresses, unsafe protocols, and unsafe redirects. Do not execute downloaded files or bypass authentication/paywalls. Render retrieved content as text. Keep keys server-side.

## Suggested endpoints
`POST /api/research-runs`, `POST /api/research-runs/:id/questions`, `POST /api/research-runs/:id/execute`, `GET /api/research-runs/:id`, `GET /api/research-runs/:id/report.md`.
Adapt to the chosen scaffold without losing these boundaries.
