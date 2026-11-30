# Personal Plus standalone deployment

No Worker, OAuth provider, additional subscription or external hosting required. Use Google Apps Script HTML service with Google account authentication. This is an owner-only personal practice app, not a proctored or multi-user exam.

## Install
Replace Code.gs, Api.gs and WebApp.gs with current repository versions. Add ExamApp as an HTML file (not a script) and WebAppTests as a script. Retain Auth.gs, Tests.gs, Ledger.gs, LedgerTests.gs, ApiTests.gs and appsscript.json. Run runAcceptanceTests, runLedgerAcceptanceTests, runApiSecurityTests and runWebAppAcceptanceTests separately; expect 29,22,21,23 respectively. Synthetic files may be trashed manually. No real bank is seeded.

## Deploy
Keep API_ENABLED FALSE or unset. Set WEB_APP_ENABLED TRUE only after passing tests. Confirm EXAM_DB_ID, OWNER_EMAIL, LEDGER_DB_ID and LEDGER_AUTO_SYNC (TRUE after validateLedgerConnection). Deploy > New deployment > Web app. Execute as Me; Who has access: Only myself. If that choice is unavailable, stop rather than broadening access. Authorise, open the /exec URL while signed in as owner. Do not publish the URL or secrets. For later changes create a new version in Manage deployments. Disable WEB_APP_ENABLED to suspend access; archive obsolete deployments.

## Browser acceptance (synthetic bank only)
Verify a signed-out or different Google identity cannot enter. Open owner URL, check dashboard, start a synthetic mock, answer with confidence, skip, amend, refresh, reopen, test strict and flexible timing, expiry, final confirmation and terminal review. Confirm no answer key in active RPC responses; inspect final ledger and retry sync. Test small screen and keyboard use. Use a separate synthetic deployment/workbook or a clearly marked synthetic bank with live ledger sync disabled; never mix synthetic evidence into real achievement records. Do not assume a controller test is a browser test.

## Boundary
Apps Script google.script.run exposes public top-level functions. Owner-only deployment is mandatory; existing public administrative and test functions are intended for the owner, not untrusted learners. Owner can inspect underlying workbook/source. A connected Drive account with access can also inspect keys; for independent ChatGPT isolation move the exam workbook/script to a separate unconnected Google identity and share only the achievement ledger as needed. Keep external API disabled. Do not reuse disclosed banks. Real banks require official verification and independent review; the app does not create them. Timers enforce on access, not background triggers. Browser countdown is approximate; server deadline authoritative. No official certification or official passing threshold is inferred. No live deployment or browser test has been performed by the repository author.
