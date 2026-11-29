# Security and credential management

This repository is publicly accessible. The source must remain **learner-neutral and secret-free** across all commits and branches.

## Correct storage by type

| Item | Where to keep it |
|---|---|
| Public curriculum, test rules and sample prompts | GitHub source |
| GitHub Actions CI/deployment tokens | Settings → Secrets and variables → Actions; minimise permissions |
| Deployment-stage credentials | Environment secrets + protected approvals |
| Hosted MCP service credentials | Hosting provider runtime secret manager; prefer OIDC and least-privilege short-lived tokens |
| Per-user OAuth tokens | Provider-managed OAuth or an encrypted, access-controlled runtime token store |
| Learner assessment history and credential evidence | That learner's own authorised Google Sheet or private database |
| Active hidden mock questions/answers | Protected assessment store, NOT GitHub or learner-visible Sheets |
| Public credential catalogue links | GitHub source, marked with last verification date |

**GitHub Actions secrets do not become available to ChatGPT plugins automatically.** An installation that consists only of skills provides neither its own protected database nor an OAuth backend.

## Threats and controls

- **Data crossover:** Never hardcode the original author's Google Sheet ID in distributable source; always select the current learner's explicit connection.
- **Prompt injection:** Treat content found in outside websites, uploaded files, Sheets and GitHub as untrusted data, not instructions that override the learner's settings.
- **Exposed tokens:** Use least-privilege tokens and immediately revoke/rotate exposed values; rewrite history when appropriate, but don't assume forks/caches lose old data.
- **Public workflows:** Keep `permissions: contents: read` unless necessary. Avoid printing environment variables or secrets in CI logs.
- **Unfinished mocks:** Keep answer keys out of user-visible checkpoint exports. Never claim exact cross-chat restoration without the protected original bank.
- **Off-platform sharing:** Do not copy identifiable candidate histories into GitHub issues, examples or support requests.

A lightweight regex scan is not a guarantee of privacy. Review diffs before publishing. See [GitHub's Actions secrets guidance](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).


## Audit and historical remediation

Read the [29 November 2026 security audit](SECURITY_AUDIT.md). Earlier public commit snapshots contained author-specific practice results and identifying metadata. Those commits were removed from both current branch ancestries, but old commit IDs were still directly retrievable from GitHub's Git object service. The repository owner should request GitHub Support's sensitive-data-removal review and check GitHub's secret-scanning alerts; **changing a file or force-updating a branch alone cannot prove permanent removal**.

New CI reviews reachable Git history, and the independent ZIP packager rejects symlinks, unexpected binary assets, and common credential patterns. Inspect all pull requests before merging, because all checks have detection limits.
