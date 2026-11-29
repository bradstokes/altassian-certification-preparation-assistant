# Authenticated integration — single-learner development preview

Cloudflare Worker is a proposed low-cost stateless adapter. Verify current hosting limits and ChatGPT API-key transport compatibility before deploying. No new database. This is not a multi-user deployment or independent proctoring system.

## Critical access boundary
Use a dedicated owner Google identity for the exam database and bound script. Remove or disconnect any learner-facing Drive connection that can read the exam workbook, including owner-wide Drive access. Sharing a workbook with the learner, hiding tabs or simply restricting editing does not protect keys. The ledger must be separate and may be connected to ChatGPT. The current owner account may need to move the exam database to a separate identity or create a private copy and update EXAM_DB_ID. Do not seed real banks until direct-access tests pass.

## Install and test Apps Script
Replace Code.gs, add Auth.gs, Api.gs, ApiTests.gs, retain Ledger.gs and both previous test suites. Run all three suites as owner. Keep API_ENABLED unset during tests. Tests use synthetic workbooks; manually trash them when no longer needed. Set API_LEARNER_ID to a stable random identifier (not an email). The remote learner principal is separate from the owner; existing owner attempts are not automatically migrated.

Generate two independent 32-byte random secrets locally (for example openssl rand -hex 32 twice). Store the backend secret only as GATEWAY_HMAC_KEY in Apps Script properties and Worker secrets. Never paste secrets into chat, commits, URLs or logs. Set API_ENABLED=TRUE only for controlled deployment. Deploy Apps Script as a web app executing as owner, accessible to anyone if permitted by Workspace policy. The public URL is not an authentication boundary: signed POST authentication is mandatory. If anonymous deployment is prohibited, stop; do not weaken policy. Use versioned deployment, not /dev.

## Worker
From server/mcp-server, run node --test worker.test.mjs using Node 22+. Authenticate Wrangler with your own Cloudflare account, then deploy using npx wrangler deploy. Set secrets with npx wrangler secret put APPS_SCRIPT_URL, GATEWAY_HMAC_KEY and MCP_ACCESS_TOKEN. Use the /exec URL, backend secret and independent client secret respectively. Disable observability/request body logging; use platform rate limiting if available. Requests are bounded, timestamped and signed; Apps Script stores short-lived nonce claims in Script Properties. Quotas and denial-of-service are remaining risks. Rotate keys and disable API_ENABLED immediately if compromised.

## Live acceptance gate
Use synthetic banks only. Verify unsigned direct POST and GET fail, wrong token fails, signed replay is rejected, stale requests fail, no admin tools exist, actor overrides fail, cross-principal attempts fail, active results fail, deadline enforcement works, and ledger sync succeeds. Test from a different identity that neither workbook nor Apps Script source is readable via Drive. Verify the gateway does not expose logs, secrets or upstream error details. Test full 45-question workflow and timeouts; no blind mutation retries. Attempt status is the recovery source. Run MCP Inspector or compatible client before installing the plugin. A static API-key transport must actually be supported by the target host; otherwise implement supported OAuth, not a public unauthenticated workaround.

## Plugin
mcp.example.json is a template, not a live connection. Replace the example URL locally with the verified HTTPS endpoint, install in a private plugin and configure bearer credential through the host's secure connection UI. Never put credentials in the manifest. Keep bank administration separate. Require explicit learner confirmation before finish_exam. Do not claim production readiness until live tests pass.

## Limitations
Single learner per deployment. The gateway is trusted to sign requests and possesses a backend secret. A compromised gateway can exercise learner operations, including finalisation; no role separation for multiple learners is implemented. Results intentionally reveal keys after finalisation, so reuse of reviewed banks must be prohibited for fresh mocks by administrator policy. No background expiry trigger; expiry is enforced on access. No transactional cross-workbook writes. The supplied security tests cover signature verification and dispatch, not deployed replay, network authentication or connector isolation.
