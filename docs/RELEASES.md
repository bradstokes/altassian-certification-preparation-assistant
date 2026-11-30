# Releases and versioning

This public repository carries a sanitised `plugin/` source mirror of the private Academy at **v2.2.0**. The earlier privately installed plugin released versions 1.0.0, 1.0.1, 1.0.2, 1.0.3, 1.1.0 and 1.2.0. Their complete verified sources are **not all present** in this GitHub history; see `releases/versions.json`. Do not misrepresent a current mirror as an identical original historic release.

The reusable **community starter kit** has independent docs/template versions. Ledger schema is currently **1.0.0**. A schema change must update `templates/ledger/ledger-schema.json`, `Code.gs`, CSVs and protocol documentation together.

For plugin changes: verify official sources, update curricula, run validation, audit secrets, update CHANGELOG, review diff, then explicitly publish a new version using Plugin Creator or its supported deployment workflow. A GitHub commit alone does not update installations.


## Security hardening note — November 2026

Public source and packaging were reviewed after the community starter-kit release. The CI workflow is now SHA-pinned and read-only, with full-depth checkout and reachable-history credential scanning. The ZIP packager refuses symlinks and suspicious files. See [security audit](SECURITY_AUDIT.md) for residual provider-cache removal steps. No new version of the original privately installed Academy was published by these repository-only changes.

## v2.0.0 — 30 November 2026

Private Personal Edition published and read back successfully. Optional standalone owner-only Apps Script app, browser handoff, personal trust restrictions and terminal ledger reconciliation. See [security boundaries](../server/apps-script/PERSONAL-TRUST.md) and [test evidence](../server/apps-script/test-evidence/2026-11-30-browser-final.json). 95 operator-reported automated passes across successive revisions; three synthetic browser scenarios independently reconciled. No public marketplace approval or independent key isolation claimed.

## Standalone engine v2.0.1 — accepted 30 November 2026

98 automated regression passes reported by operator; 19/19 benchmark requests succeeded; synthetic TEST-004 completed 10/10 with checkpoint and final ledger readback verified. Ordinary answer median 5.66 seconds, checkpoint median 7.23 seconds; targets not met but operator reported noticeable improvement. No instrumented prior baseline. Benchmark ran in strict mode, so pause/resume latency not measured. Retain v2.0.1 for personal use; revisit performance only if necessary. See [benchmark evidence](../server/apps-script/test-evidence/2026-11-30-performance-browser.json). At the performance release the private skills plugin was v2.0.0; engine version is independent. Production configuration restoration requires owner action.

## Academy v2.1.0 — item quality assurance (30 November 2026)

Adds the mandatory [QA and remediation protocol](../plugin/skills/exam-quality-and-blueprint/references/qa-remediation.md) for every credential. Private skill release published and read back. Five ACP-520 draft papers received 225 author revisions with original records preserved. The aggregate audit is recorded in [QA evidence](../server/apps-script/test-evidence/2026-11-30-acp520-qa-remediation.json). No bank is released: independent blind/adversarial checks, semantic overlap, difficulty distribution and item-level source checks remain open. Historical weights are provisional and do not bypass current official alignment or engine validation. Standalone engine stays v2.0.1. No private bank content is published.

## Academy v2.2.0 — consolidated operational release (30 November 2026)

Private skills release published and verified by source readback. Consolidates the independently versioned standalone engine v2.0.1, measured performance evidence and limitations, owner-only handoff and recovery, ledger schema preflight and terminal-revision reconciliation, current-credential five-paper production targets, and mandatory v2.1.0 item QA. See [standalone operations](../plugin/skills/mock-examination-engine/references/standalone-operations.md). The private dated learner/bank snapshot is deliberately excluded from the public mirror; current connected records supersede all dated snapshots. Historical ACP-520 weights remain provisional; all five revised banks remain QA-blocked pending documented source, independent and semantic review. No new Apps Script code, deployment, database migration, question keys, credentials or private learner records in this release. No public marketplace approval or fresh runtime regression claimed.
