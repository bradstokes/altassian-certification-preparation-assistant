# Independent installation guide

This branch is aimed at colleagues and open-source users. The repository's canonical documentation lives in:

- [Quick start](../SETUP_QUICKSTART.md)
- [Ledger template](../../templates/ledger/README.md)
- [Credential catalogue](../CREDENTIALS.md)
- [Limitations](../LIMITATIONS.md)
- [Security](../SECURITY.md)
- [FAQ](../FAQ.md)

## Personal plugin setup

- Fork or download this repo and review the source.
- Run `python scripts/package_plugin.py --slug your-unique-academy --display-name "Your Academy"`.
- Upload the generated ZIP to an eligible ChatGPT Plugin Creator. Availability and installation rights vary by account/workspace. Do **not** use the original author's plugin identifier.
- Ask the plugin to verify the available certification catalogue and official objectives before a diagnostic.

## Personal achievement ledger

- Open [Code.gs](../../templates/ledger/Code.gs), copy into your own [Apps Script](https://script.google.com/home/projects/create), select `createAcademyLedger`, click Run, and review Google's authorisation prompt.
- The script creates **a new private Google Sheet** with 10 tracking tabs, a dashboard, instructions and a credential index. It does not share the file or call third-party services.
- Link only your own authorised Sheet via a supported Google Drive/Sheets connector and confirm the actual tab names.
- Verify a small disposable write and read-back. If this is not supported, use manual versioned exports rather than assuming persistence.
- Import only your own previously evidenced qualifications/results.

## How to study

Use [starter prompts](../USER_PROMPTS.md) to audit your own baseline, run one original question at a time, track confidence, undertake gap closure and start an original mock following the **credential's verified** exam format. Ask for a checkpoint every five questions and keep the active mock answer key hidden until it is finalised.

## Sharing and updates

Review upstream changes before you update your own private plugin. A GitHub commit doesn't propagate automatically. If you share an installation within a ChatGPT Business/Enterprise workspace, use separate per-user ledgers and verify access boundaries first.

**Never store runtime secrets or unfinished exam answer keys in GitHub.** GitHub Actions Secrets are for CI/deployment, not automatically for ChatGPT runtime. [Read the security policy](../SECURITY.md).
