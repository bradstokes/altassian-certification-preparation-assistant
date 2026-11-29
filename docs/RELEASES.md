# Releases and versioning

This public repository carries a sanitised `plugin/` source mirror of the original private Academy at **v1.3.0**. The earlier privately installed plugin released versions 1.0.0, 1.0.1, 1.0.2, 1.0.3, 1.1.0 and 1.2.0. Their complete verified sources are **not all present** in this GitHub history; see `releases/versions.json`. Do not misrepresent a current mirror as an identical original historic release.

The reusable **community starter kit** has independent docs/template versions. Ledger schema is currently **1.0.0**. A schema change must update `templates/ledger/ledger-schema.json`, `Code.gs`, CSVs and protocol documentation together.

For plugin changes: verify official sources, update curricula, run validation, audit secrets, update CHANGELOG, review diff, then explicitly publish a new version using Plugin Creator or its supported deployment workflow. A GitHub commit alone does not update installations.
