# Repository security assessment — 29 November 2026

**Scope:** Public source and all known repository commits/trees from initial publication through the community starter kit and its security hardening. Reviewed both active branches (`main`, `docs/create-your-own-academy`), the original older commit snapshots known to the maintainer, the Actions workflow, the independent plugin packaging script, the Sheets template, and all eight previously available Actions job logs.

## Findings

| Finding | Severity | Current handling |
|---|---|---|
| No live API keys, passwords, SSH/private keys or Google Sheets workbook URLs identified in inspected source/CI logs | Informational | Negative result from content and known-format pattern checks, not an absolute guarantee |
| Previously published source snapshots included an author's personal learning scores and identifying plugin metadata | Privacy risk | Removed from current branch history and distributable source; old detached GitHub objects may still be directly addressable |
| Original CI referenced floating action tags | Supply-chain hardening | Checkout action pinned to a reviewed full commit SHA, GitHub token read-only, checkout credentials not persisted |
| Plugin packager could previously include unreviewed files and symlinks | Supply-chain/privacy hardening | Refuses symlinks, unexpected binary types, large files, common tokens, emails and private workbook URLs |
| Validation previously checked primarily the working tree | Detection gap | New `scripts/audit_history.py` checks *all currently reachable* Git blobs, including deleted secret fixtures, with full checkout history |
| Multi-user learner records could be copied accidentally | Privacy risk | Public-source package is learner-neutral; individual ledger and OAuth access stay outside Git |
| Historical GitHub caches, detached objects, forks and third-party clones | **Residual** | Owner follow-up with GitHub Support; cannot be remotely purged with the available repository connector |

No evidence of a credential compromise was found. **Do not confuse this with proof that no data was ever accessed or copied.** Historical personal results and Git commit authorship may have been public before remediation.

## Branch and history checks

- Active heads: `main` and `docs/create-your-own-academy`.
- Git tags found during the assessment: none.
- Open pull requests found: none.
- Eight existing GitHub Actions job logs reviewed; no recognized token, personal-score pattern, or private Sheet URL detected in their output.
- Earlier commit IDs were still retrievable through GitHub's Git API after branch rewrites, even though neither current branch referenced them.
- GitHub's Security alert state, any external clones/forks, and CDN/cache eviction could not be independently inspected or controlled with the available tools.

## Controls added

1. `.github/workflows/validate.yml`: full-SHA pinned checkout, read-only `GITHUB_TOKEN`, `persist-credentials: false`, `fetch-depth: 0`, bounded job execution.
2. `scripts/validate.py`: manifests, skill frontmatter, learner-neutral source, ledger schema, Apps Script safety, known credential patterns, action pinning.
3. `scripts/audit_history.py`: inspect all **reachable** Git blobs, including content removed in later commits. Alerts report only blob IDs, never credential values.
4. `scripts/package_plugin.py`: reject symlinks, sensitive paths, unexpected file types and credential patterns before ZIP creation.
5. Each learner uses a separately authorised Google Sheet. No credentials or unfinished mock answer keys belong in this repository.

## Owner actions still required

1. **GitHub Support:** Ask whether the previously detached commits and their cached views can be purged under GitHub's sensitive-data-removal policy. Supply affected commit IDs in the **private support case**, not a public issue or commit. GitHub may decline requests that do not qualify as sensitive data.
2. **GitHub Security:** In repository Settings / Security & quality, review secret-scanning and Dependabot alerts and enable repository push protection as available. Custom scanners are supplementary.
3. **Branch rules:** Require pull-request review and a passing security workflow before changes to `main`. Review forks and collaborator privileges.
4. **Git commit email privacy:** Configure GitHub noreply author email for future local commits if desired. Historical author metadata may still be public.
5. **If a real credential is ever discovered:** revoke/rotate it immediately before history cleanup. Do not rely on deleting a commit alone.

Reference: [GitHub — Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).

This is a best-effort security review, not a guarantee that every earlier copy or provider cache is inaccessible.
