# Learner privacy and data separation

This repository contains generic source, not a shared student database. Each user must independently own or authorise a private achievement ledger. **Do not upload real assessment responses, credential proof, personal email addresses, access tokens, private document links or hidden exam banks to public GitHub.**

The Google Apps Script template creates a Sheet in the account that runs it; it contains no network requests, does not share files and has no central collection endpoint. Review the script before authorising Google permissions. Once created, the Sheet is governed by the learner's Google sharing settings and any connector they choose to authorise.

**Data minimisation:** Record only credential, exam version, item/question IDs, response/confidence, timestamps, outcomes and evidence necessary for learning. Do not record unrelated private workplace administration secrets or customer data.

**Deletion and export:** Learners control their Google copies and can export or delete them according to provider policies. Removing a plugin does not necessarily delete connected Google Sheets data. Deleting a GitHub file does not remove it from historical commits.

**Multi-person warning:** A shared spreadsheet is not appropriate as a default because it can expose other learners' performance and credential information. A team-wide leaderboard would need separate explicit consent and a well-designed privacy policy.
