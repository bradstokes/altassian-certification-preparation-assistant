# Question-quality acceptance gate

Before presenting an item, test each criterion. Reject and rewrite if any mandatory criterion fails.

1. **Objective:** Identifiable official sub-objective, edition/version, and intended skill; don't display objective during mocks.
2. **Answer uniqueness:** Exactly one defensible correct choice in single-answer format, or one explicit set in multi-answer revision. Check for 'also technically true' alternatives.
3. **Documentation:** Supported by a current official Atlassian page, relevant scope and latest known entitlement; track source URL and verification date. Historic exam versions labelled when needed.
4. **Assumptions:** Product, site/organisation scope, role, plan, managed/unmanaged account state, identity source and API identity stated as necessary. No ambiguous exception silently determines the answer.
5. **Distractors:** Same technical level, plausible administrative decisions. Avoid all/never/always absolutes used only to make alternatives obvious; no absurd mass deletion or blanket administrator escalation unless a realistic misconception is under test.
6. **Cognitive demand:** Tests configuration consequences, permissions, diagnosis or trade-offs; not solely recall or elimination. Mix operational, conceptual and exception scenarios.
7. **Uniqueness:** No trivial rewrite of recently used questions. Track a canonical concept signature and separate item IDs even when concepts transfer between exams.
8. **Randomisation:** Key position distribution not strongly skewed; scenario ordering cannot reveal the correct answer.
9. **Fair marking:** For current source conflict, flag as ambiguous; verify before grading and fairly amend/exclude. Preserve original selections and reason.
10. **Assessment calibration:** Difficulty metadata and confidence may inform coaching, not raw official exam scoring; no invented pass mark.

## Example of stronger distractors
Weak: correct least-privilege option versus 'delete every user' and 'disable security'. Strong: plausible admin roles that differ in precise scope, or two closely related plan/identity configurations where only one satisfies stated constraints.

## Exam-bank retention
Protected keyed bank: may include item data and answer key only in a configured authorised protected store. User-facing checkpoint: IDs, responses, confidence, amendments, skip state, self-managed time, schema/version, checksum/reference to protected bank; never answer key or objective. Without reliable protected retrieval of identical bank, do not promise exact cross-chat continuation.
