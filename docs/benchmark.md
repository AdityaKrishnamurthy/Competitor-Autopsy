# Evidence quality benchmark

On 2026-12-06, `npm run bench` ran 10 cases with three named competitors each. It fetched public pages from fixed URLs and applied the same heuristic extraction, citation validation, and comparison code used by the app. The cases are listed in [the benchmark runner](../scripts/benchmark.ts).

| Metric | Direct URL run |
| --- | ---: |
| Cases with complete reports | 9 / 10 |
| Cases with partial results | 1 / 10 |
| Matrix cells citing at least one evidence record | 165 / 210 |
| Citation validation passes | 10 / 10 |
| Median case runtime (ms) | 1161.1805000000002 |
| Groq HTTP requests per case | 0 |
| Model quote rejection rate | Unmeasured |
| Automated quote rechecks against freshly fetched pages | 30 / 30 matched |

The 30-quote sample was selected from unique accepted excerpts by sorting a seeded SHA-256 hash of each source URL and excerpt. The runner fetched those pages again and matched each excerpt after whitespace normalization. This checks whether text appeared in a source, while relevance and interpretation need a human review. The manual review is pending.

Run `npm run bench -- --groq` with `GROQ_API_KEY` set in the process environment to measure model call counts and rejected nonverbatim quotes. The command saves the case data and sampled excerpts to the local `data/` directory for manual review.
