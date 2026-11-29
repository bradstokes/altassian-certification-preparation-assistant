# Quick start — create your own Atlassian Academy

Designed for a colleague who wants certification preparation **without** copying someone else's learning history.

## A. Get the plugin (3–5 minutes)
1. Open the [GitHub repository](https://github.com/bradstokes/altassian-certification-preparation-assistant). Choose **Fork** if you want to maintain your own source and versions, or download ZIP if you only want a personal installation.
2. Confirm your ChatGPT account/workspace supports installing or creating private plugins. Availability, permissions and Plugin Creator UI vary; a public repository link does **not** itself install the plugin.
3. If you have Python 3, use `python scripts/package_plugin.py --slug my-atlassian-academy --display-name "My Atlassian Academy"`. This creates a private-plugin ZIP from the sanitised `plugin/` folder. Alternatively package the `plugin/` **contents** manually so `plugin.json` is at the ZIP root.
4. Open Plugin Creator in ChatGPT and submit the ZIP using its available installation workflow. Name and author metadata in your copy should identify **you**, not the original author.
5. Test: “Show the credentials you support and your source verification date.”

## B. Create your own ledger (about 5 minutes)
1. Follow [Create my Google Sheet](../templates/ledger/README.md). The native Google Apps Script [Code.gs](../templates/ledger/Code.gs) builds **13 tabs** in your own Google account, with a blank tracker and dated credential index.
2. Connect Google Drive / Sheets **using your own account**. Keep the Sheet private.
3. Send: “Use this spreadsheet as my authoritative achievement ledger: [your private sheet URL]. Read the tabs and confirm access. Do not import another learner's baseline.”
4. Record only your own verifiable existing credentials/results. Ask for a disposable write and independent read-back.

## C. Start learning
Use these starter prompts:
- “Review the latest official Atlassian credential catalogue and recommend my next credential based on my existing achievements.”
- “Assess only gaps against the current official objectives; one question at a time with confidence.”
- “Start a new mock following the verified format for [credential], with no feedback until the end.”
- “Create a key-free checkpoint before I close this chat.”
- “I finished the mock. Show results, readiness and official Atlassian practice-test links.”

## D. Know the limits
Read [Limitations](LIMITATIONS.md), [Privacy](PRIVACY.md) and [Security](SECURITY.md) before putting important personal data into connected tools. This is an **unofficial study assistant**, not an Atlassian exam service. The repository does not provide official exam access, payment, certified results, durable exam-bank storage or a guaranteed timer.
