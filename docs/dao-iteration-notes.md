# DAO prototype: December 2026 iteration

Source: screen-by-screen meeting recap. Goal: cut screens, repeated content and clicks, then test.

## Flow now

```
02.0 Awareness (shows the package)  →  02.1 Can you apply online?
                                               ├─ not eligible → 02.3 Advisor path (or 02.4 if not an owner with signing authority)
                                               └─ eligible → 02.5 Tell us about you (success message + details + consent)
→ 02.6 Verify your mobile number (Okta)  →  C1 Application overview (About you = Complete)
→ Business information → Package and services → Owners and signers → You and your ID → Tax and declarations → Review and sign
```

Removed: `02.0b Confirm package` (the package card is back on the entry page), `02.2 Eligible` (“Good news”) and `03.1/03.2 Before you start`. Old links redirect.

## What changed, by screen

| Screen | Change |
| --- | --- |
| 1 Awareness | Owner requirement, eligibility check first (“starting doesn’t mean you qualify”), documents kept high-level, one overall time. No section list, no advisor link on this page. |
| 2 Package | No separate screen. The entry page shows “You’re applying for” with the package and a Change link to compare packages on nbc.ca. |
| 3 Pre-qualification | Nine yes/no gates and nothing else. No structure tiles, no owner or signer counts. The copy says the answers aren’t kept. |
| 4 Not eligible | No “Change my answers”. Advisor options only. The page doesn’t say which answer failed. |
| 5–7 Tell us about you | The success message sits at the top. Legal business name moved out (it’s asked in Business details). Consent order: privacy (required), third-party verification (required), marketing (labelled optional, outside validation). |
| 8 Mobile | A thin shell around a dashed Okta placeholder. “Change it” stays, flagged as Okta-dependent. |
| 9–11 Overview | One ordered list with About you marked Complete. Only the next section gets a primary action. “Who needs to act” and per-section minutes are removed. |
| Shell | Left nav from pre-qualification on. It collapses to an icon rail that remembers its state. On narrow screens or high zoom it becomes a compact, expandable progress control. “Last saved” is removed. “Finish later” always confirms “Your progress has been saved”. |
| 12 Business details | Structure and legal name are asked again (not carried over from pre-qualification). The operating name is now “Trade name”. |
| 14–18 Registrations | Primary registration, then a required “Registered anywhere else?” question, then repeatable blocks. Jurisdiction and number sit in one block. Choosing Quebec switches the number to NEQ inside the same block. |
| 16 Alt pattern | `04.1b` asks how many registrations first and generates that many blocks. It’s in the screen jumper for comparison. |
| 20 Owners & signers | Copy and validation enforce “every signer is an owner”. Sophie is now a non-signing owner. Max 4 owners is stated. The rest is still pending a follow-up. |

## User story: collapsible navigation (capture explicitly)

> As an applicant using browser zoom or a small window, I can hide the application menu so the form gets more horizontal space, and still see where I am.

- A “Hide menu” / “Show menu” toggle sits at the top of the left navigation. It’s a real `<button>` with `aria-expanded` and `aria-controls`.
- Expanded: icons, section names and status.
- Collapsed: an 88px rail with one icon per section. The current section is highlighted, and completed sections get a check badge. Each icon has an accessible name like “Business information, complete”.
- The choice persists for the session (and across visits on the same device).
- Below 960px CSS width (which includes about 150–200% zoom on a laptop), the side navigation is replaced by a compact progress summary that expands on tap.
- Save state doesn’t depend on the navigation being expanded.

## Parking lot (unresolved, don’t over-design)

1. **Okta (P2):** Can the number be edited inside the Okta component? Does editing keep the applicant on this screen or send them back? Follow Okta’s pattern if it differs. Flag: `CHANGE_MOBILE_INLINE`.
2. **Pre-qualification retention (P2):** The MVP assumes answers are *not* retained, so the application asks structure and registration again. Revisit if retention becomes possible.
3. **Third-party / trust compliance:** If an applicant passes the pre-qualification gate (“owners are people, not a business or trust” and “not on behalf of another person”), does Compliance still need the same declaration later (07 Tax and declarations)?
4. **Registration date (P2):** Is it required? Is there one date per business or one per registration? Does the primary registration play a different role? For now it shows only in the first registration block, marked as an open question.
5. **Registration pattern:** Compare primary + “anywhere else?” against count-first in testing.
6. **Mobile navigation (P2):** The compact progress control is a placeholder, not a final decision.
7. **Owners & signers (P2):** A dedicated session is needed: non-signing owners, more than 4 owners (alternate path), signer selection UI.
8. **E-documents consent:** It was on the old Before you start page and isn’t part of the new three consents. Confirm whether it belongs in the account agreement.
9. **Account language and text-message credentials:** These preferences were removed from Tell us about you. Confirm where they live (personal details or the agreement).
10. **Legal copy:** Both required consents still have `LEGAL-APPROVED COPY REQUIRED` placeholders.

## Validation

`CHROME_PATH=<chrome> node scripts/validate.mjs` now covers the new path. It checks the explicit package selection, the skipped “Good news” screen, that the required consents block, that marketing doesn’t block, that the overview shows About you complete with no “who acts” and no minutes, and that ineligible answers get no “change answers”.

One check was already stale before this iteration: the industry browser checks after `04-4-industry` predate the Nov 24 industry browser change and need their selectors updated.
