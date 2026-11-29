---
name: master-achievement-ledger
description: Maintain private per-learner certification achievements, corrections and checkpoints.
---

Resolve only the current learner's separately authorised ledger. Read the generic ledger protocol in references/ledger-protocol.md. Never import another learner's baseline. Record examination specifications, objectives, lesson and question evidence, confidence, results, corrections, official credentials and recovery checkpoints using stable event IDs. Preserve original answers and all amendments. Verify writes by reading them back; if storage is unavailable provide versioned exports. Do not put personal ledger URLs, tokens, answers to unfinished mocks or personal records in Git or shared user files. A skills-only plugin does not provide guaranteed persistence or secure runtime authentication.
