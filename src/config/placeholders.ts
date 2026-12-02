export const PACKAGE_PRICES = {
  digital: '$7', // PLACEHOLDER
  hybrid: '$10', // PLACEHOLDER
  premium: '$100', // PLACEHOLDER
} as const

export const PHONE = '1 888 XXX-XXXX' // PLACEHOLDER
export const REFERENCE = 'DCO-XXXXXX' // PLACEHOLDER
export const UPLOAD_LIMIT = '10 MB' // PLACEHOLDER
export const ADVISOR_CALLBACK = 'one business day' // PLACEHOLDER
export const REVIEW_TIME = '2 to 3 business days' // PLACEHOLDER
export const SAMPLE_SUBMITTED_AT = '2026-11-28T11:20:00' // PLACEHOLDER: sample submit time for status screens opened without submitting
export const SIGNER_LINK_DAYS = 14 // PLACEHOLDER: signer link lifetime is not specified yet

// PLACEHOLDER: pending Legal (OQ-87). 09-6 Sign and submit. Each flag false restores the drawn behaviour.
export const SIGN_AND_SUBMIT_LABEL = true // applicant button reads “Sign and submit application” instead of “Accept and submit”
export const COMBINED_AGREEMENT_CHECK = true // one “I’ve read and agree to…” checkbox instead of three “I have read and understand…”
export const SHORT_SIGNING_STATEMENT = true // one attestation paragraph in the signature card instead of the “What signing means” card
export const OPEN_ONLY_DOCUMENTS = true // documents offer Open only (copies are emailed); false brings back Download PDF and Print

// Drawn signing wording pending Legal review (OQ-87).
export const SIGNING_BUTTON_LABELS = {
  applicant: SIGN_AND_SUBMIT_LABEL ? 'Sign and submit application' : 'Accept and submit', // PLACEHOLDER
  signer: 'Sign and submit', // PLACEHOLDER
} as const

export const RETURN_LINK_LIFETIME = null // PLACEHOLDER — not specified, never shown in UI
export const REVERIFY_ON_RETURN = true
export const SIGNER_REQUIRES_SIN = false // OQ-78: drawn answer is no
export const INVITEE_CAN_EDIT_ENTERED_DETAILS = true // OQ-115: drawn answer includes Edit

// Team review, prototype change list (Nov 2026). Flip a flag to compare the alternative.
export const CHANGE_MOBILE_INLINE = true // 4.1 open question: correct the number on the verify screen instead of going back
export const COMBINED_CONSENT = true // 5.4 pending Legal/Compliance: one checkbox instead of four
export const APPLICANT_CAN_CORRECT_SIGNER_CONTACT = true // 20.4 pending NBC fraud/security approval
// PLACEHOLDER: pending Legal (OQ-87). 08-2 folds “Included with every business account” into one closing sentence (3 of 7 items). false restores the full card.
export const SHORT_INCLUDED_LIST = true
// PLACEHOLDER: pending Legal (OQ-87). 09-1 Check your answers: false opens all five section rows so the customer sees what they confirm; true restores the closed rows.
export const REVIEW_ROWS_COLLAPSED = false

// Dec 2026 iteration: one overall duration instead of per-section minute estimates.
export const APPLICATION_TIME = 'about 20 minutes' // PLACEHOLDER
export const MAX_OWNERS = 4
export const MAX_SIGNERS = 4 // Every signer must be an owner, so this is implied by MAX_OWNERS.
