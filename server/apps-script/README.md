# Apps Script examination engine (development MVP)

Owner-only, spreadsheet-backed engine. Not a deployed web app or MCP server. Do not expose this project via anonymous web deployment. No live keys should be stored in a workbook readable by a learner-facing connector.

## Install
1. Open your private examination workbook (12 tabs with schema 2.0.0).
2. Extensions > Apps Script. Replace Code.gs with the repository Code.gs. Enable manifest display in Project Settings and copy appsscript.json.
3. In Project Settings > Script properties set EXAM_DB_ID to the private workbook ID and OWNER_EMAIL to your Google account email. Do not commit these values.
4. Save; run checkConfiguration as the owner and authorise Google permissions. If identity is unavailable, stop. Refresh spreadsheet for Academy menu.
5. Do not deploy a web app until authenticated transport, role separation, and isolation tests are complete.

## Bank data contract
Use ISO UTC timestamps (plain text); format SINGLE or MULTI; zero-based integer indices in answer JSON. Question options are JSON arrays of strings. Weights JSON maps domain IDs to {"min":number,"max":number} in percentage points; exact published weights have equal bounds and must be feasible for the question count. Record real official source URL, verified date and VERIFIED status only following current review. Objectives must be exhaustive and mark required TRUE. Bank starts DRAFT. Each question has APPROVED review, distinct concept signature, and SUBSTANTIVE / APPROVED coverage row. Key review fields must be APPROVED. Do not fabricate official weights. validateBank then lockBank; changes after lock invalidate the digest.

## Runtime
STRICT prohibits pauses; FLEXIBLE permits pauses. Deadline calculated from server time; expiry checked on interaction, not a running background process. Revision checking and script lock serialise normal requests. Responses are zero-based option arrays; [] with Skipped records skip. Supply unique event ID for each submission. finishExam explicitly completes and grades. No interim key or score in getQuestion. Results only after finalisation.

## Known limitations / release blockers
Owner identity only; no learner-facing HTTP/MCP transport, separate roles or connector isolation. Direct workbook editors can inspect/change data. Spreadsheet writes are not transactions; partial-write recovery, durable idempotency across crashes, full amendment/recovery validation, live ledger acceptance, scheduled expiry, result-size limits, formal source/semantic review and deployed end-to-end tests remain outstanding. Hash detects changes but is not a signature against malicious editors. Do not claim official exam alignment from metadata alone. Use synthetic banks for testing. Do not publish real keys or learner data to GitHub.

## Automated acceptance tests

Install the current Code.gs and Tests.gs in the same Apps Script project. Run runAcceptanceTests as the configured owner from the editor. The suite creates a new synthetic workbook and uses execution-local database and clock overrides; it never changes EXAM_DB_ID. Inspect the execution log for per-test results and the test workbook URL. Trash the synthetic workbook manually when finished. Do not use real questions or mark fixtures as official evidence. Run again after any engine change. An owner-only configuration check is not proof of acceptance. The source now includes append-first response reconciliation, amendments and compact final summaries. Remaining limitations include nontransactional timing/audit writes, direct-editor access, no authenticated learner endpoint, ledger integration awaiting acceptance and no automatic background trigger. An operator reported 29/29 passing core tests on 2026-11-30; see test-evidence/2026-11-30-core-acceptance.json. This predates the ledger hooks and must be rerun after installation.


## Achievement ledger integration

Install Ledger.gs and LedgerTests.gs alongside the updated Code.gs and existing Tests.gs. Run runAcceptanceTests, then runLedgerAcceptanceTests. The latter creates two synthetic workbooks; manually trash them when no longer needed. Both runners must pass before enabling live synchronisation.

Configure LEDGER_DB_ID in Script properties with the ID of your separate, private achievement ledger (never publish IDs or credentials). Run validateLedgerConnection; the five exact header schemas in Ledger.gs must match. Set LEDGER_AUTO_SYNC to TRUE only after successful tests and connection validation. No new OAuth scope is required.

Automatic checkpoints are attempted at start, every fifth first disposition, pause/resume, amendment, and terminal state. Final projections append responses, amendments, objective evidence and assessment results; stable IDs prevent duplicates. No keys, rationale, stems or email are exported. Active checkpoints necessarily contain the learner's own selections, not correctness. The existing portfolio is not rewritten or automatically promoted. Timing is recorded as events, not proctoring evidence. If a sync fails, use retryFailedSync(attemptId) for terminal attempts, syncExamCheckpoint(attemptId) for active attempts, or reconcileLedger() for terminal attempts. Review conflicting rows manually; do not erase historical data. A script lock serialises this project's operations, not other spreadsheet editors. Cross-workbook writes are nontransactional; an interrupted sync can leave partial records until retry. The final result row is appended last. Checkpoints are revision-specific. Direct workbook editing, changed bank digests, missing timing events and Sheets cell-size limits remain operational risks. There is no scheduled retry or live learner endpoint. Do not enable production sync until the tests are run in Apps Script.

## Ledger integration (development)

Install current Code.gs, Ledger.gs, Tests.gs and LedgerTests.gs. Run runAcceptanceTests and runLedgerAcceptanceTests before enabling live sync. Set LEDGER_DB_ID to your own separate achievement ledger ID in Script properties; never commit it. Run validateLedgerConnection. Set LEDGER_AUTO_SYNC to TRUE only after both suites pass. Automatic hooks export key-free checkpoints and terminal results; use retryFailedSync(attemptId) for interrupted exports and reconcileLedger() for terminal attempts. The five required tables must match LEDGER_HEADERS_. No question stems or keys are exported, no mastery promotion or credential issuance occurs. Existing records are append-only; conflicts stop rather than overwrite. Mock Item Register remains untouched. No new OAuth scopes are needed. The ledger tests create two synthetic workbooks; inspect logs and manually trash them afterwards. Do not publish their URLs. Automatic sync runs during engine interactions, not via a background trigger. Ledger test execution remains pending.

Core suite: 29 passed, zero failed in a user-reported Google Apps Script run on 2026-11-30, before ledger integration. Re-run against current source. This is not independent security certification.
