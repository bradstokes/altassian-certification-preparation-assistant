# Create Your Own Atlassian Certification Academy

Welcome! This branch is the **colleague-friendly, self-service version** of the [Atlassian Academy starter kit](https://github.com/bradstokes/altassian-certification-preparation-assistant).

## Do this first

1. **Fork or download** the repo; keep your version independent.
2. **Package the plugin:** `python scripts/package_plugin.py --slug my-cert-academy --display-name "My Certification Academy"`.
3. **Install the ZIP** through your available ChatGPT Plugin Creator workflow, if your account supports it.
4. **Create a private Google Sheet:** follow [the ledger template guide](templates/ledger/README.md) and run [Code.gs](templates/ledger/Code.gs) in your own Google Apps Script account.
5. **Connect your own Sheets account**, tell the plugin which workbook is yours, and verify a test write and read-back.
6. **Start studying**: pick a current Atlassian credential and verify its published exam objectives before any mock.

## Essential resources

- [Full setup walkthrough](docs/SETUP_QUICKSTART.md)
- [Native Google Sheets ledger template](templates/ledger/README.md)
- [Current credential snapshot and official links](docs/CREDENTIALS.md)
- [Limits: what the plugin cannot do](docs/LIMITATIONS.md)
- [Security and credential storage](docs/SECURITY.md)
- [Privacy and separate learner data](docs/PRIVACY.md)
- [Copy-and-paste study prompts](docs/USER_PROMPTS.md)
- [Troubleshooting and FAQs](docs/FAQ.md)

**Privacy:** This is a public source repository. Never commit private learner results, credential proof, Google Sheet URLs or tokens. Everyone must have **their own ledger**. Shared generic skills are not a shared exam-history database.

**Unfinished mocks:** A key-free checkpoint records answers/progress only; exact recovery into another chat requires securely retained original question-bank state.

**Atlassian:** This is an unofficial practice tool, not an Atlassian exam provider. All generated questions must be original; official exams and real certifications come from Atlassian.

If your account cannot create a ChatGPT plugin, the curriculum and ledger templates can still support a manual study workflow in a ChatGPT Project or another supported assistant.
