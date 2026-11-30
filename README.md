# Atlassian Certification Preparation Assistant

**A free, forkable, unofficial Atlassian certification study starter kit.** Create your own AI tutor, prepare for Atlassian credentials, practise with original scenario questions and preserve **your own** learning evidence without copying anyone else's results.

> **Not affiliated with or endorsed by Atlassian.** It does not contain real Atlassian exam questions, award certifications, guarantee a pass, or provide an exam-proctoring service.

## Get started

| Want to… | Start here |
|---|---|
| Create my own plugin | [5-minute setup](docs/SETUP_QUICKSTART.md) |
| Create my own **Google Sheet** | [Blank learner ledger generator](templates/ledger/README.md) |
| Find an Atlassian credential | [Credential catalogue and official links](docs/CREDENTIALS.md) |
| Know exactly what's automated | [Limitations](docs/LIMITATIONS.md) |
| Protect progress and credentials | [Security](docs/SECURITY.md) · [Privacy](docs/PRIVACY.md) |
| Study immediately | [Copy-and-paste prompts](docs/USER_PROMPTS.md) |
| Troubleshoot setup | [FAQ](docs/FAQ.md) |
| Fork and contribute | [Contributing](docs/CONTRIBUTING.md) |

## Quick-start essentials

1. **Fork or download** this repo. Create your independent Academy ZIP with:
   ```bash
   python scripts/package_plugin.py --slug my-atlassian-academy --display-name "My Atlassian Academy"
   ```
2. Install through Plugin Creator in an eligible ChatGPT account/workspace. Installation and availability vary by account.
3. Create a fresh private Google Sheets ledger via [Code.gs](templates/ledger/Code.gs) following [these instructions](templates/ledger/README.md). There are 10 tracking tabs plus Start Here, Dashboard and a credential snapshot.
4. Connect your OWN Sheets account and **verify** a trial write and read-back. If a connector is unavailable, export results manually rather than assuming automatic storage.
5. Ask the plugin to verify the **current** official objectives, assess your baseline and build a targeted learning plan.

## What's included

- `plugin/` — public-safe skills and curriculum library for **13 credentials in the 2026-11-29 snapshot** (ACP, ACA and Certificate Holder), with historical retirement notes.
- `templates/ledger/` — **versioned blank Google Sheets template generator**, schema, and one CSV header per tracking tab. No learner data.
- `scripts/package_plugin.py` — personalised private plugin ZIP builder, no external dependencies.
- `docs/` — setup, source links, limitations, privacy, security, contribution and FAQ.
- `releases/` — historical version register for the private original Academy, not the author's private records.

## Official training and practice exams

Consult [Atlassian Learning](https://learning.atlassian.com/learning/certifications) and [official preparation](https://learning.atlassian.com/learning/hub/prepare-for-a-certification) for current details. The [ACP-520 preparation page](https://learning.atlassian.com/learning/collection/certification-prep/atlassian-cloud-organization-admin-prep) has offered a full free Certiverse practice exam; **other credentials may have only sample questions**, and availability can change. The Academy links to available official resources as a **final validation step** after its own internal mock.

## What this is NOT

A GitHub repository isn't a private results database; GitHub Actions Secrets aren't a ChatGPT runtime vault; skills-only plugins don't automatically write Sheets, enforce a timer or provide durable hidden question banks. See [all limitations](docs/LIMITATIONS.md).

## Contribute and customise

Fork, adapt skills and keep your own ledger. Contributions to the common curriculum and documentation are welcome. This source is published under the [MIT licence](LICENSE). Atlassian is a trademark of its respective owner; third-party terms and official learning material remain separate.

**Release note:** This GitHub source mirrors the sanitised original plugin **v2.0.0**, not an automatically deployed version. Older original releases are listed as historical metadata in [releases](docs/RELEASES.md).


## Security audit and source safeguards

The source has been reviewed across its published Git history and Actions logs. Automatic CI now scans **reachable historical blobs**, pins checkout to an immutable commit, restricts GitHub token permissions and refuses suspicious packaging inputs. See [security audit and remaining GitHub cache follow-up](docs/SECURITY_AUDIT.md). Neither GitHub nor this project can promise that previously public detached commits or external copies are inaccessible.

## v1.4.0 — mandatory mock preflight

Full mocks require verified current official exam objectives, format and published weightings, a complete reviewed locked question bank, objective coverage and realistic source-verified distractors. Missing specifications block an aligned mock; supplementary practice is labelled separately. Timestamped pause/resume and key-free checkpoints are instruction-level protocols, not a background timer or protected state service. See [mandatory acceptance contract](plugin/skills/exam-quality-and-blueprint/references/question-quality-contract.md). Behavioural validation remains dependent on the host and available official sources.

## v2.0.0 — standalone Personal Edition

Use the optional owner-only [Google Apps Script examination app](server/apps-script/STANDALONE.md). See the [personal trust security boundaries](server/apps-script/PERSONAL-TRUST.md) and [verified synthetic acceptance evidence](server/apps-script/test-evidence/2026-11-30-browser-final.json). The skills-only plugin hands off to the browser; no direct MCP or paid hosting is required. The separate application provides durable examination state and interaction-based server deadline enforcement, not independent proctoring or continuous background expiry. The connected account may access keys; this release explicitly prohibits connector key retrieval during live attempts.

## Standalone engine v2.0.1 — accepted 30 November 2026

98 automated regression passes reported by operator; 19/19 benchmark requests succeeded; synthetic TEST-004 completed 10/10 with checkpoint and final ledger readback verified. Ordinary answer median 5.66 seconds, checkpoint median 7.23 seconds; targets not met but operator reported noticeable improvement. No instrumented prior baseline. Benchmark ran in strict mode, so pause/resume latency not measured. Retain v2.0.1 for personal use; revisit performance only if necessary. See [benchmark evidence](server/apps-script/test-evidence/2026-11-30-performance-browser.json). At the performance release the private skills plugin was v2.0.0; engine version is independent. Production configuration restoration requires owner action.

## Academy v2.1.0 — item quality assurance (30 November 2026)

Adds the mandatory [QA and remediation protocol](plugin/skills/exam-quality-and-blueprint/references/qa-remediation.md) for every credential. Private skill release published and read back. Five ACP-520 draft papers received 225 author revisions with original records preserved. The aggregate audit is recorded in [QA evidence](server/apps-script/test-evidence/2026-11-30-acp520-qa-remediation.json). No bank is released: independent blind/adversarial checks, semantic overlap, difficulty distribution and item-level source checks remain open. Historical weights are provisional and do not bypass current official alignment or engine validation. Standalone engine stays v2.0.1. No private bank content is published.

## Academy v2.2.0 — consolidated operational release (30 November 2026)

Private skills release published and verified by source readback. Consolidates the independently versioned standalone engine v2.0.1, measured performance evidence and limitations, owner-only handoff and recovery, ledger schema preflight and terminal-revision reconciliation, current-credential five-paper production targets, and mandatory v2.1.0 item QA. See [standalone operations](plugin/skills/mock-examination-engine/references/standalone-operations.md). The private dated learner/bank snapshot is deliberately excluded from the public mirror; current connected records supersede all dated snapshots. Historical ACP-520 weights remain provisional; all five revised banks remain QA-blocked pending documented source, independent and semantic review. No new Apps Script code, deployment, database migration, question keys, credentials or private learner records in this release. No public marketplace approval or fresh runtime regression claimed.
