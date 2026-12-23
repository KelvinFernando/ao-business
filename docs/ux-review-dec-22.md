# Business account opening · December 22, 2026

[Changes in the prototype](https://app.paper.design/file/01M9724140BDZ5H9TCTTHJABCW/Pa4) · [Identity and submission examples](https://app.paper.design/file/01M9724140BDZ5H9TCTTHJABCW/Pa4/a7LE) · [Five implemented updates](https://app.paper.design/file/01M9724140BDZ5H9TCTTHJABCW/Pa4/b8BG) · [Four remaining proposals](https://app.paper.design/file/01M9724140BDZ5H9TCTTHJABCW/Pa5/a7GL) · [Decision notes](https://app.paper.design/file/01M9724140BDZ5H9TCTTHJABCW/Pa5/b7WJ)

## Evidence for the design review

The references show how other products handle similar moments. They provide examples for discussion. We have no completion-rate or usability data for these changes.

| Decision | What the reference shows | How we used it |
| --- | --- | --- |
| Restore the original one-step ownership checklist. | [Wealthsimple on Refero](https://refero.design/pages/03f6b4ad-bd08-4495-b6a6-0373bc2c7f93) gives one condition a clear Yes or No answer. | Applicants can confirm all four statements together because any failed condition goes to an advisor. Ownership and signing authority still have separate questions because their answers lead to different destinations. |
| Make the identity routes visible together. | [Delphi on Refero](https://refero.design/pages/8801d1d0-403c-472c-afea-67df9ba755b7) presents two verification paths. [Square on Refero](https://refero.design/flows/1952) separates identity from business setup. | A person can choose a branch before entering SafeID. The choice itself states the commitment. A separate checkbox would repeat it. |
| Show required consents when editing. | [Coinbase on Mobbin](https://mobbin.com/screens/ad7ff92e-fa8a-45fb-a3bc-5770c85e7472?utm_source=codex&utm_medium=ai-assistant&utm_source_platform=mcp) makes previously completed sections editable. | Editing should show what the applicant agreed to, including required items. |
| Combine submission and pending signatures. | [Mercury on Mobbin](https://mobbin.com/screens/3187cfff-c4dd-4333-acd9-4e56f9caea1d?utm_source=codex&utm_medium=ai-assistant&utm_source_platform=mcp) distinguishes submission, review and readiness. [Zillow on Mobbin](https://mobbin.com/screens/effa7594-3d3a-44ed-bd66-420a48160c40?utm_source=codex&utm_medium=ai-assistant&utm_source_platform=mcp) shows each person's signature status. | A single receipt shows who still needs to act. Placing the reminder on that person's row is our design choice. Both paths use “Your part is done”. When a branch visit remains, the receipt qualifies the online completion and highlights the visit. |

## Constraints for the team

- The writer's business declaration questions and response options are unavailable. Keep the current fields until the writer and analyst can match each response to a backend value. The separate third-party declaration and review row have been removed. The eligibility question remains. Confirm that the backend accepts omission of the field.
- The applicant acknowledges two documents. Confirm the updated wording with Legal before launch. The invited signer still reviews three documents.
- The prototype simulates the advisor call, reminders and identity outcomes. A branch selection leaves identity verification outstanding. Production needs a confirmed handoff to the branch.
- The date control switches the order of numeric dates. The rest of the prototype is in English.
- The fee footnote draws on the bank's [Digital package terms](https://www.nbc.ca/en/business/accounts/digital.html). The receipt downloads local copies of the public [agreement](https://www.nbc.ca/content/dam/shared/pdf/business/31252-agreement-business-banking.pdf), the [fee guide](https://www.nbc.ca/content/dam/shared/pdf/business/25167-fee-guide-banking-services-businesses.pdf) and a December 22, 2026 print copy of the [full privacy policy](https://www.nbc.ca/privacy-policy.html). Refresh these snapshots from the bank before release. Signed personal copies would need a document service.

## Verification

The signing explanation stays visible even when all activities require one approval. If only one signer is on file, it explains why two approvals are unavailable. Both states have regression tests.

The signing explanation already had readable text. Its surface blended into the page. The revised banner uses dark text (#2B2D31) on white and a blue edge (#0E61B3). Text contrast against white is 13.79:1. The edge has 5.68:1 contrast against the page (#EEF6FB) and 6.21:1 against white. See [W3C guidance on text contrast](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html). These measurements cover this banner only.

The build, lint, 136 tests and responsive checks across 69 routes passed. Vite flagged the main bundle size (756 kB minified).

At 390 × 844 and 1440 × 1000, the direct flow checks covered a change to one signer, alternate address lookup, branch selection, review, submission and a reminder. Reloading preserved both the outstanding visit and the reminder state.

### Bombadil smoke test

Signing requirements, 390 × 844, headless shell with sandbox enabled and disposable demo data. The first run stopped during screenshot capture with `previous begin frame still pending`. The last actions included changing Marie and Luc's signing permissions, reloading, opening Help, navigating back and resetting demo data. The cause remains unconfirmed. A 30-second retry without external font requests completed with 711 click, key and scroll actions and no reported violation.

To replay on the original machine while the temporary files remain available, serve the isolated fixture in one terminal. For the first run, restore the external font links from the project HTML in the fixture first.

```sh
python3 -m http.server 5298 --bind 0.0.0.0 --directory /tmp/ao-dec22/build
```

Run the replay from another terminal. Use signing2.trace with the font links removed for the successful retry.

```sh
bombadil browser test 'http://k12.tail7b253f.ts.net:5298/#/05-3-signing?clean=1' --width 390 --height 844 --chrome-variant headless-shell --reproduce /tmp/ao-dec22/qa/signing.trace
```
