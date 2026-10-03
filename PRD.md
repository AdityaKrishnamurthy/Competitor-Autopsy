# Product Requirements Document

## Problem
Competitor research is scattered across marketing pages, pricing pages, docs, and public reviews. Manual comparison is slow and easy to contaminate with assumptions.

## Users
Founders, product builders, students, and generalists who need a quick, defensible competitor overview.

## Journey
1. Enter category, research objective, and 2–3 competitor names/public URLs.
2. Agent proposes comparable research questions and dimensions.
3. User edits and approves scope.
4. Provider retrieves evidence.
5. Evidence is normalized and mapped to observations.
6. App displays a competitor matrix with citations and explicit unknowns.
7. Agent proposes hypotheses, assumptions, confidence, and validation experiments.
8. User exports a Markdown brief.

## MVP
- Setup form and editable research questions.
- Deterministic mock provider with fictional data.
- Evidence cards: source title, URL, excerpt, retrieval time, source type, provider.
- Comparison dimensions: audience, positioning, features, pricing signals, onboarding, integrations, differentiators.
- Citation coverage validation.
- Evidence-linked opportunity hypotheses.
- Markdown export, source-failure handling, and clear mock/live mode labels.

## Non-goals
No exhaustive market claims, scraping at scale, access-control bypass, automated outreach or publishing, purchases, or high-stakes recommendations.

## Quality bar
Every material factual assertion is sourced. Unknown information stays unknown. Hypotheses are visibly labeled. Partial retrieval failure does not crash the report. Demo works offline.

## Demo acceptance
Three fictional competitors; at least six evidence cards; a comparison matrix with an unknown; three evidence-linked hypotheses; citation validation; Markdown export; one test showing uncited claims are flagged.
