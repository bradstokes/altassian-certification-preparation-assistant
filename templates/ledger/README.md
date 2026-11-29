# Make your own private Google Sheets achievement ledger

**Recommended:** Use this Google Apps Script template to create a fully native Google Sheet in **your own account**. It has 10 tracking tabs, a blank dashboard, setup instructions and a dated 13-credential catalogue. It contains **no user data**.

## Native Google Sheets route (about 5 minutes)
1. Open [Google Apps Script](https://script.google.com/home/projects/create) while signed into the Google account where you want to store progress.
2. Replace the placeholder `Code.gs` with the [reviewable source](Code.gs). Save.
3. Choose `createAcademyLedger` from the function menu and click **Run**.
4. Review Google's permission request for Spreadsheet creation. The code **does not call external services, share your Sheet or transmit data**. It must be authorised to create a Sheet in your account.
5. Open **Execution log** to find the newly created Google Sheets URL, or find **Atlassian Certification Academy - My Private Ledger** in your Drive.
6. In your own Academy plugin conversation, identify this spreadsheet as the authoritative ledger and grant access through **your own** supported Sheets connector. Verify it can read the ten tab names.
7. Test a disposable recorded question, correction and read-back. If unsupported, use a manual export instead.

**Important:** Running the script twice creates **two independent blank workbooks**. Do not run it to 'update' an existing workbook.

## Alternative without Apps Script
Use the [CSV starter files](csv/) (one file per tracking tab) to create a Google Sheet manually, or import the downloadable Excel template if one has been provided by the maintainer. Each learner must use a separately owned copy.

## Required tabs and fields
See [ledger-schema.json](ledger-schema.json). The ten tracking tab names must match the plugin's ledger protocol. 'Start Here', 'Dashboard' and 'Credential Catalogue' are extra convenience tabs.

## Privacy and limits
- The Sheet is private to you by default. Never publish filled-in copies in GitHub.
- This is a ledger, **not** a secure hidden-answer question bank or examination timer.
- A ChatGPT plugin cannot write to the Sheet without a supported authorised tool; Google Workspace policies may block access.
- GitHub Actions Secrets are **not** a runtime way to grant the plugin Google Sheets access.
- The credential catalogue is dated 2026-11-29; check Atlassian's current catalogue each session.
