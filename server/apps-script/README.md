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
Owner identity only; no learner-facing HTTP/MCP transport, separate roles or connector isolation. Direct workbook editors can inspect/change data. Spreadsheet writes are not transactions; partial-write recovery, durable idempotency across crashes, full amendment/recovery validation, ledger synchronisation, scheduled expiry, result-size limits, formal source/semantic review and deployed end-to-end tests remain outstanding. Hash detects changes but is not a signature against malicious editors. Do not claim official exam alignment from metadata alone. Use synthetic banks for testing. Do not publish real keys or learner data to GitHub.

## Automated acceptance tests

Install the current Code.gs and Tests.gs in the same Apps Script project. Run runAcceptanceTests as the configured owner from the editor. The suite creates a new synthetic workbook and uses execution-local database and clock overrides; it never changes EXAM_DB_ID. Inspect the execution log for per-test results and the test workbook URL. Trash the synthetic workbook manually when finished. Do not use real questions or mark fixtures as official evidence. Run again after any engine change. An owner-only configuration check is not proof of acceptance. The source now includes append-first response reconciliation, amendments and compact final summaries. Remaining limitations include nontransactional timing/audit writes, direct-editor access, no authenticated learner endpoint, no ledger sync and no automatic background trigger. Tests have been authored but not executed in Apps Script by the repository maintainer in this session.
