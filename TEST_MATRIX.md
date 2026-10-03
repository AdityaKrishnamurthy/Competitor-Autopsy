# Test Matrix
| ID | Scenario | Expected result |
|---|---|---|
| T01 | Valid setup with 3 competitors | Accepted |
| T02 | Empty category/objective | Validation error |
| T03 | Too many competitors | Validation error |
| T04 | Mock results returned | Stable evidence IDs and normalized records |
| T05 | Duplicate source | Deduplicated without broken references |
| T06 | One provider timeout | Partial results preserved; failure shown |
| T07 | Valid evidence reference | Citation check passes |
| T08 | Invalid evidence ID | Citation check fails |
| T09 | Feature not found in reviewed sources | Mark `not_found`, do not infer absence |
| T10 | Opportunity lacks evidence | Warning or rejection |
| T11 | Retrieved text contains prompt injection | Treated as untrusted content |
| T12 | Localhost/private URL passed to fetcher | Rejected |
| T13 | Markdown export | Includes evidence, limitations, hypotheses |
| T14 | Live provider has no key | Clear error; mock still works |
| T15 | Repeated fixture runs | Deterministic output |
| T16 | Malformed source URL | Controlled validation error |
