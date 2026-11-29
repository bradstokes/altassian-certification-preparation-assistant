# Contributing to the Academy

Contributions are welcome: correcting official links, updating credential objectives, strengthening original study scenarios, fixing ledger templates and improving accessibility.

1. Fork the repository and create a descriptive branch.
2. Make small changes with source URLs and verification dates where product/exam facts are involved.
3. Keep questions **original**; don't submit actual or remembered confidential exam items.
4. Do not include personal learning records, private Google Sheet IDs, customer data, tokens, credentials or hidden exam keys.
5. Run `python scripts/validate.py`. If you modify packaging, run `python scripts/package_plugin.py --slug demo-academy --display-name "Demo Academy"` and inspect the ZIP.
6. Open a pull request describing the change, source, affected credentials, testing and any known limitations.

Do not report security incidents by creating a public issue with secrets or private data; use GitHub private security reporting where available.
