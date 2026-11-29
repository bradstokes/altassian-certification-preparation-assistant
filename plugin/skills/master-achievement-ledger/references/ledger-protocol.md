# Individual achievement ledger — current community schema

Each learner must designate **their own** private, authorised Google Sheet or secure storage backend. Never reuse an author's or another colleague's workbook. The blank ten-tab schema lives at `templates/ledger/ledger-schema.json` in this repository; the self-service native Google Sheets generator is `templates/ledger/Code.gs`.

Ten tab names: Certification Portfolio; Exam Specifications; Official Objectives; Competency Mastery; Learning History; Question Responses; Assessment Results; Corrections & Audit Log; Official Credentials; Exam Checkpoints. The generated workbook also has Start Here, Dashboard and Credential Catalogue tabs.

Link events by credential ID, version, objective ID, assessment ID, item ID and stable event ID. Preserve append-only original responses and amendments, confidence, evidence and timestamps. Verify every authorised write with read-back and no duplicate event IDs. When a write fails, export an uncommitted versioned ledger delta and key-free checkpoint.

**Security:** No personal workbook URL or OAuth token belongs in the plugin package or GitHub. No unfinished mock answer key belongs in learner-visible Sheets. Exact cross-chat mock recovery requires the original protected question bank and key, not just answer checkpoints.
