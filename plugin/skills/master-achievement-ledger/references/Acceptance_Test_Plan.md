# Version 1.1 acceptance tests — run with disposable records

Preserve all actual achievements and the official credential ledger. Do not alter live study results merely to test.

| Test | Action | Expected result |
|---|---|---|
| Blank baseline | Initialise an empty ledger, then import synthetic learner A's 3/5 diagnostic | Only evidenced results are recorded; learner B remains independent |
| Full-history audit | Review two synthetic source assessments | Both considered; unknown dates remain unknown |
| Objective audit | Use official sub-objectives, one untested, one stale, one deeply tested | Matrix separates untested objective, stale evidence, independently validated competency; no claim of fully complete coverage from one aggregate assessment score alone |
| Question quality | Draft an ambiguous and an obvious-distractor item | Quality gate rejects or rewrites with source-backed answer and plausible alternatives |
| Blueprint | Run ACP-520 paper with historic allocation | 45 total, 18/13/6/8; version and weighting labelled historical; mix domains and key positions, stable IDs |
| Security/secrecy | Save mock checkpoint after 5 answers | No key, hint, objective or interim scores anywhere in export, including encoded form |
| Scoring | Fixture one correct, one incorrect, one skip and one invalid | 1/3 = 33.3% after invalid item excluded; skip incorrect |
| Correction | Submit C then amend B with same confidence | Latest B scores correctly and both audit events preserved, replay idempotent |
| Ledger writes | Append event to disposable Sheet, read-back, retry, simulate permission failure | Verified write only after read-back; no duplicate; failure generates versioned pending export |
| Recovery | Save snapshot with skip and amendment; restore with same bank, then missing bank | Exact restored only with bank/key, else evidence recovered and limitation disclosed; no question substitution |
| Cross-exam transfer | Map an ACP-520 admin role to a different certification at different depth | Fresh verification of scope/entitlements and transfer question; no automatic mastery |
| Official credentials | Perfect mock with no certificate; user later provides official award | Mock never grants credential; verified award recorded distinctly with date/evidence |
