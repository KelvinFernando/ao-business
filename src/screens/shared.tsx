import { reviewDocuments } from '../config/accountDocuments'
import { activitiesOf } from '../flow/activities'
import { useState, type ViewContent } from '../runtime'
import { Button as UiButton } from '@ui-sdk/solid/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/solid/collapsible'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import {
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  ExternalLink,
  FileText,
  Lock,
} from '@lucide/solid'
import {
  ActionBar,
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  EditLink,
  ErrorSummary,
  Field,
  LinkButton,
  YesNo,
} from '../components/ui'
import {
  array,
  boolArray,
  chosenPackage,
  maskedPhone,
  ownershipTotal,
  pronounsOf,
  text,
  useApp,
  type PackageId,
} from '../state/AppState'
import { registrationsOf } from '../flow/registrations'
import { formatDate, formatDateParts } from '../components/dates'
import {
  COMBINED_AGREEMENT_CHECK,
  PACKAGE_NAMES,
  PACKAGE_PRICES,
  PHONE,
  REVIEW_ROWS_COLLAPSED,
  REVIEW_TIME,
  SHORT_SIGNING_STATEMENT,
  SIGNING_BUTTON_LABELS,
} from '../config/placeholders'

/** `eyebrowIcon` is only used by the Application overview: its eyebrow carries the rail link's home icon. */
export function PageHeader(inputProps: {
  eyebrow?: string
  eyebrowIcon?: ViewContent
  title: string
  lead?: ViewContent
  children?: ViewContent
}) {
  return (
    <div class="page-heading">
      {inputProps.eyebrow && (
        <p class="eyebrow">
          {inputProps.eyebrowIcon ? (
            <span class="eyebrow-anchor">
              {inputProps.eyebrowIcon}
              {inputProps.eyebrow}
            </span>
          ) : (
            inputProps.eyebrow
          )}
        </p>
      )}
      <h1 tabindex={-1}>{inputProps.title}</h1>
      {inputProps.lead && <div class="lead">{inputProps.lead}</div>}
      {inputProps.children}
    </div>
  )
}
export function DefinitionGrid(inputProps: { items: [ViewContent, ViewContent, boolean?][] }) {
  return (
    <dl class="definition-grid">
      {inputProps.items.map(([label, value, full], _index) => (
        <div class={`definition ${full ? 'full' : ''}`}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
export function PackageSelector() {
  const _App = useApp()
  const { setStartingPackage } = _App
  const packages = [
    {
      id: 'digital' as const,
      name: PACKAGE_NAMES.digital,
      fee: PACKAGE_PRICES.digital,
      sub: '$0/month with the eligible business credit card¹ · Ideal for your online transactions',
    },
    {
      id: 'hybrid' as const,
      name: PACKAGE_NAMES.hybrid,
      fee: PACKAGE_PRICES.hybrid,
      sub: '10 digital² or assisted⁶ transactions per month · unlimited cheque deposits · 2 Interac e-Transfer® transactions⁵',
    },
    {
      id: 'premium' as const,
      name: PACKAGE_NAMES.premium,
      fee: PACKAGE_PRICES.premium,
      sub: '$0 with a balance of $80,000 or more* · unlimited digital, 100 assisted transactions · unlimited Interac e-Transfer®',
    },
  ]
  return (
    <Card class="package-list" aria-label="Transaction package">
      <RadioGroup
        class="package-choice-group"
        aria-label="Transaction package"
        value={_App.state.startingPackage}
        onValueChange={(next) => next && setStartingPackage(next as PackageId)}
      >
        {packages.map((pkg) => {
          const selected = _App.state.startingPackage === pkg.id
          return (
            <label class={`package-row ${selected ? 'selected' : ''}`}>
              <Radio id={`package-${pkg.id}`} value={pkg.id} class="radio-dot" />
              <div class="package-details">
                <div class="row-between">
                  <div class="row wrap">
                    <span class="package-title">{pkg.name}</span>
                  </div>
                  <span class="package-price">{pkg.fee}/month</span>
                </div>
                <p class="small muted">{pkg.sub}</p>
                {selected && pkg.id === 'digital' && (
                  <ul class="check-list small package-features">
                    <li>
                      <Check size={16} aria-hidden="true" />
                      Unlimited digital transactions²
                    </li>
                    <li>
                      <Check size={16} aria-hidden="true" />
                      Unlimited cheque deposits by ABM, mobile³ and scanner⁴
                    </li>
                    <li>
                      <Check size={16} aria-hidden="true" />
                      12 outgoing Interac e-Transfer® transactions⁵
                    </li>
                    <li>
                      <Check size={16} aria-hidden="true" />
                      Unlimited batch deposits with Clover, processed next business day⁸
                    </li>
                  </ul>
                )}
              </div>
            </label>
          )
        })}
      </RadioGroup>
    </Card>
  )
}

/* 08-2 Your package. The suggested package is the featured card; the other two are compact radio rows.
   All three share one radio group, so choosing never reorders the page. No footnote markers: no footnote text exists. */
const recommendedPackages = {
  digital: {
    name: PACKAGE_NAMES.digital,
    fee: PACKAGE_PRICES.digital,
    line: 'For businesses that bank mostly online.',
    offer: '$0 with the eligible business credit card',
    features: [
      'Unlimited digital transactions',
      'Unlimited cheque deposits by ABM, mobile and scanner',
      '12 outgoing Interac e-Transfer® transactions a month',
      'Clover batch deposits',
    ],
  },
  hybrid: {
    name: PACKAGE_NAMES.hybrid,
    fee: PACKAGE_PRICES.hybrid,
    line: '10 digital or assisted transactions a month. For some in-branch banking.',
    offer: '',
    features: [
      '10 digital or assisted transactions a month',
      'Unlimited cheque deposits',
      '2 Interac e-Transfer® transactions a month',
    ],
  },
  premium: {
    name: PACKAGE_NAMES.premium,
    fee: PACKAGE_PRICES.premium,
    line: 'Payroll, wires and foreign exchange. $0 with a balance of $80,000 or more.',
    offer: '',
    features: [],
  },
} as const
export function PackageRecommendation(inputProps: { suggested?: PackageId }) {
  const _App2 = useApp()
  const { setPackage } = _App2
  const chosen = () => chosenPackage(_App2.state)
  const featured = () => recommendedPackages[inputProps.suggested ?? 'digital']
  const others = () =>
    (['digital', 'hybrid', 'premium'] as const).filter((id) => id !== (inputProps.suggested ?? 'digital'))
  const reasons = () =>
    [
      array(_App2.state.data.international).includes('Pay suppliers abroad')
        ? 'You pay suppliers abroad, and it has lower-cost international payments.'
        : '',
      array(_App2.state.data.projects).includes('Equipment')
        ? 'You’re planning an equipment purchase, and it pairs with a business credit card.'
        : '',
    ].filter(Boolean)
  const fitsAnswers = () => (inputProps.suggested ?? 'digital') === _App2.state.startingPackage
  const showReasons = () => fitsAnswers() && reasons().length > 0
  return (
    <RadioGroup
      class="package-choice-group"
      aria-label="Choose a package"
      value={chosen()}
      onValueChange={(next) => next && setPackage(next as PackageId)}
    >
      <Card class={`package-feature ${chosen() === (inputProps.suggested ?? 'digital') ? 'selected' : ''}`}>
        <label class="package-feature-head">
          <Radio
            id={`package-${inputProps.suggested ?? 'digital'}`}
            value={inputProps.suggested ?? 'digital'}
            class="radio-dot"
          />
          <span class="package-feature-name">
            <span class="package-title">{featured().name}</span>
            <span class="small muted">{featured().line}</span>
          </span>
          <Badge tone={fitsAnswers() ? 'success' : 'primary'} class="package-feature-badge">
            {fitsAnswers() ? (
              <>
                <Check size={14} aria-hidden="true" />
                Fits your answers
              </>
            ) : (
              'Suggested for you'
            )}
          </Badge>
        </label>
        <div class="package-feature-price">
          <span class="package-feature-fee">{featured().fee}/month</span>
          {featured().offer && <span class="small muted">{featured().offer}</span>}
        </div>
        <div class={`package-feature-columns ${showReasons() ? '' : 'single'}`}>
          {showReasons() && (
            <div>
              <h2 class="package-feature-label">Why it fits you</h2>
              <ul class="package-plain-list small">
                {reasons().map((reason) => (
                  <li>{reason}</li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <h2 class="package-feature-label">What you get</h2>
            <ul class="package-plain-list small">
              {featured().features.map((item) => (
                <li>{item}</li>
              ))}
            </ul>
            <LinkButton onClick={() => window.open('about:blank', '_blank', 'noopener')}>
              Full details and fees
            </LinkButton>
          </div>
        </div>
      </Card>
      <Card class="package-others" aria-labelledby="package-others-title">
        <div class="package-others-head">
          <h2 id="package-others-title">Or choose another package</h2>
          <LinkButton onClick={() => window.dispatchEvent(new CustomEvent('dco-compare-packages'))}>
            Compare all packages
          </LinkButton>
        </div>
        <div class="package-others-list">
          {others().map((id) => {
            const pkg = recommendedPackages[id]
            return (
              <label class={`package-option ${chosen() === id ? 'selected' : ''}`}>
                <Radio id={`package-${id}`} value={id} class="radio-dot" />
                <span class="package-option-copy">
                  <strong>{pkg.name}</strong>
                  <span class="small muted">{pkg.line}</span>
                </span>
                <span class="package-option-fee">{pkg.fee}/month</span>
              </label>
            )
          })}
        </div>
      </Card>
    </RadioGroup>
  )
}
export function ConsentForm(inputProps: { signer?: boolean }) {
  const _App3 = useApp()
  const { set, go } = _App3
  const key = () => ((inputProps.signer ?? false) ? 'signerConsents' : 'consents')
  const checks = () => boolArray(_App3.state.data[key()], (inputProps.signer ?? false) ? 3 : 5)
  const [attempted, setAttempted] = useState(false)
  const update = (index: number, value: boolean) =>
    set(
      key(),
      checks().map((check, i) => (i === index ? value : check)),
    )
  type ConsentCard = {
    title: string
    body: string
    legal?: string
    bullets?: string[]
    links?: string[]
    privacy?: string
    check: string
  }
  const applicant: ConsentCard[] = [
    {
      title: 'How we use your information',
      body: 'We collect information about you, your business, and the people who own and run it. We use it to open and manage the account, verify identities, and meet our legal obligations.',
      privacy: 'Read our privacy policy',
      legal:
        '{Full consent text: purposes of collection, sharing with credit bureaus and service providers, retention, how to withdraw consent.}',
      check: 'I agree that National Bank can collect, use and share my information as described.',
    },
    {
      title: 'Verifying your identity',
      body: 'Later in the application, you’ll take a photo of your ID and a selfie. A trusted partner compares them to confirm it’s really you. We may also check your information with a credit bureau. This won’t affect your credit score.',
      legal: '{Biometric consent wording, IDV vendor name, credit-bureau check type (soft/hard), retention of images.}',
      check: 'I agree that National Bank can verify my identity this way.',
    },
    {
      title: 'Receiving documents electronically',
      body: 'We’ll send your agreements, disclosures and account documents by email and online banking instead of by mail.',
      check: 'I agree to receive documents electronically.',
    },
    {
      title: 'Checks we’ll do',
      body: 'To confirm the business and the people behind it, we’ll check:',
      bullets: [
        'the business registry, to confirm the business exists and who runs it',
        'your personal credit file, with a credit bureau',
        'the business’s credit file, with a business credit bureau',
      ],
      legal: '{Bureau names, soft vs. hard inquiry, effect on credit score, retention.}',
      check: 'I authorize National Bank to do these checks.',
    },
    {
      title: 'Agreements that apply',
      body: 'Each link opens in a new tab. You’ll sign the final agreement at the end.',
      links: ['Business Account and Banking Services Agreement', 'Privacy Policy', 'Fee Guide for business services'],
      check: 'I confirm I’ve read these documents and I’m authorized to apply for the business.',
    },
  ]
  const signerCards: ConsentCard[] = [
    {
      title: 'How we use your information',
      body: 'We collect information about you as an owner and signer of the business. We use it to verify your identity, open and manage the account, and meet our legal obligations.',
      legal:
        '{Full consent text: purposes of collection, sharing with credit bureaus and service providers, retention, how to withdraw consent.}',
      check: 'I agree that National Bank can collect, use and share my information as described.',
    },
    {
      title: 'Verifying your identity',
      body: 'In a few steps, you’ll take a photo of your ID and a selfie. A trusted partner compares them to confirm it’s really you. We may also check your information with a credit bureau. This won’t affect your credit score.',
      legal: '{Biometric consent wording, IDV vendor name, credit-bureau check type (soft/hard), retention of images.}',
      check: 'I agree that National Bank can verify my identity this way.',
    },
    {
      title: 'Receiving documents electronically',
      body: 'We’ll send your agreements, disclosures and account documents by email and online banking instead of by mail.',
      check: 'I agree to receive documents electronically.',
    },
  ]
  const cards = () => ((inputProps.signer ?? false) ? signerCards : applicant)
  const missing = () =>
    checks()
      .map((check, index) => (!check ? index : -1))
      .filter((index) => index >= 0)
  const next = () => {
    setAttempted(true)
    if (missing().length) return
    go((inputProps.signer ?? false) ? '11-5-signer-personal-info' : '04-1-business-details')
  }
  return (
    <>
      {attempted() && missing().length > 0 && (
        <ErrorSummary
          title={
            (inputProps.signer ?? false) ? 'Check all three boxes to continue' : 'Check all five boxes to continue'
          }
          items={missing().map((index) => ({
            id: `consent-${index}`,
            label: cards()[index].title,
          }))}
        />
      )}
      <PageHeader
        eyebrow={(inputProps.signer ?? false) ? 'Step 1 of 4' : 'Before you apply · Part 4 of 4'}
        title={
          (inputProps.signer ?? false) ? 'Before you share your information' : 'Before we collect your information'
        }
        lead={
          (inputProps.signer ?? false)
            ? 'As a signer for Boulangerie Laval inc., we need your consent on how we collect, use and verify your personal information.'
            : 'To open an account for your business, we need your consent on how we collect, use and verify your information. Read each section, then check the boxes to continue.'
        }
      />
      <div
        class="stack"
        style={{
          gap: '16px',
        }}
      >
        {cards().map((card, index) => (
          <Card class="compact">
            <div class="row-between">
              <h2>{card.title}</h2>
              {card.legal && <ChevronDown size={18} color="var(--color-primary)" />}
            </div>
            <p>{card.body}</p>
            {card.bullets && (
              <ul
                style={{
                  'padding-left': '24px',
                }}
              >
                {card.bullets.map((item) => (
                  <li>{item}</li>
                ))}
              </ul>
            )}
            {card.legal && (
              <div
                class="panel"
                style={{
                  border: '1px dashed var(--color-grey500)',
                }}
              >
                <strong class="xsmall text-warning">LEGAL-APPROVED COPY REQUIRED</strong>
                <p class="small">{card.legal}</p>
              </div>
            )}
            {card.privacy && (
              <a href="about:blank" target="_blank" rel="noopener">
                {card.privacy}
              </a>
            )}
            {card.links && (
              <div class="consent-documents">
                {(inputProps.signer ?? false) && <span class="small muted">Read before you agree</span>}
                <div class="consent-links">
                  {card.links.map((link) => (
                    <a href="about:blank" target="_blank" rel="noopener">
                      <FileText size={16} />
                      {link}
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div class="consent-check">
              <Checkbox
                id={`consent-${index}`}
                checked={checks()[index]}
                onChange={(value) => update(index, value)}
                label={card.check}
                error={attempted() && !checks()[index] ? 'Check this box to continue.' : undefined}
              />
            </div>
          </Card>
        ))}
      </div>
      <Alert>
        You need to agree to all {(inputProps.signer ?? false) ? 'three' : 'five'} to{' '}
        {(inputProps.signer ?? false) ? 'sign' : 'apply'} online. If you’d rather not, an advisor can{' '}
        {(inputProps.signer ?? false) ? 'help you sign in person' : 'open the account with you'}.{' '}
        <LinkButton onClick={() => go('02-3-assistance')}>
          {(inputProps.signer ?? false) ? 'Contact an advisor' : 'Book a meeting with an advisor'}
        </LinkButton>
      </Alert>
      <div class="action-bar">
        <Button
          variant="secondary"
          onClick={() => go((inputProps.signer ?? false) ? '11-3-signer-overview' : '03-1-prepare')}
        >
          Back
        </Button>
        <div class="action-group">
          <Button
            onClick={next}
            data-agent-confirm={
              (inputProps.signer ?? false)
                ? 'Gives the signer’s consent to the privacy terms and identity checks'
                : 'Gives the applicant’s consent to the privacy terms and identity checks'
            }
          >
            Agree and continue
          </Button>
        </div>
      </div>
    </>
  )
}
export function AgreementForm(inputProps: { signer?: boolean; failed?: boolean; embedded?: boolean }) {
  const _App4 = useApp()
  const { set, go, showToast, setSubmitFailNext, markSubmitted } = _App4
  const key = () => ((inputProps.signer ?? false) ? 'signerAgreementChecks' : 'agreementChecks')
  const checks = () => boolArray(_App4.state.data[key()], 3)
  const signatureKey = () => ((inputProps.signer ?? false) ? 'signerSignature' : 'signature')
  const signature = () => text(_App4.state.data[signatureKey()])
  const expected = () => ((inputProps.signer ?? false) ? 'Luc Gagnon' : 'Marie Tremblay')
  const accountName = () => PACKAGE_NAMES[chosenPackage(_App4.state)]
  const luc = () => _App4.state.people.find((person) => person.id === 'luc')
  const [attempted, setAttempted] = useState(false)
  const [busy, setBusy] = useState(false)
  const docs = [
    ['Account Agreement for business banking', '24'],
    ['Fee Guide for business services', '12'],
    ['Privacy Notice', '6'],
  ]
  const missing = () =>
    checks()
      .map((check, index) => (!check ? index : -1))
      .filter((i) => i >= 0)
  const signatureValid = () => signature().trim().toLowerCase() === expected().toLowerCase()
  const submit = () => {
    setAttempted(true)
    if (missing().length || !signatureValid()) return
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      if (!(inputProps.signer ?? false) && _App4.state.submitFailNext) {
        setSubmitFailNext(false)
        go('09-5-submit-failed', 'failed')
      } else {
        if (inputProps.signer) set('lucSigned', true)
        else markSubmitted()
        go((inputProps.signer ?? false) ? '11-8-signer-done' : '09-4-submitted')
      }
    }, 1200)
  }
  return (
    <>
      {(inputProps.failed ?? false) && (
        <Alert tone="error" title="We couldn’t submit your application">
          Your answers are still here. Check your connection and select {SIGNING_BUTTON_LABELS.applicant} again.
          <br />
          If it still doesn’t work, call us at 1 888 XXX-XXXX and give this code: {'{Error reference}'}.
        </Alert>
      )}
      {attempted() && (missing().length > 0 || !signatureValid()) && (
        <ErrorSummary
          title="There’s information to confirm"
          items={[
            ...missing().map((index) => ({
              id: `agreement-check-${index}`,
              label: `Confirm that you have read the ${docs[index][0]}.`,
            })),
            ...(!signatureValid()
              ? [
                  {
                    id: 'signature',
                    label: `Type your full legal name exactly as shown: ${expected()}.`,
                  },
                ]
              : []),
          ]}
        />
      )}
      {!(inputProps.embedded ?? false) && (
        <PageHeader
          eyebrow={(inputProps.signer ?? false) ? 'Step 4 of 4' : 'Review and sign'}
          title={(inputProps.signer ?? false) ? 'Review and sign' : 'Review and accept the account agreement'}
          lead={
            (inputProps.signer ?? false)
              ? 'Check your details and what you’re agreeing to, then sign.'
              : 'Read the 3 documents, confirm each one, then sign with your full legal name.'
          }
        />
      )}
      {(inputProps.signer ?? false) && (
        <Card title="Your details and package">
          <DefinitionGrid
            items={[
              ['Name', `${text(_App4.state.data.signerFirstName)} ${text(_App4.state.data.signerLastName)}`],
              [
                'Date of birth',
                formatDateParts(
                  text(_App4.state.data.signerDobDay),
                  text(_App4.state.data.signerDobMonth),
                  text(_App4.state.data.signerDobYear),
                  _App4.dateLanguage,
                ),
              ],
              [
                'Home address',
                [text(_App4.state.data.signerHomeUnit), text(_App4.state.data.signerHomeAddress)]
                  .filter(Boolean)
                  .join(', '),
              ],
              [
                'Occupation',
                `${text(_App4.state.data.signerOccupation)} · ${text(_App4.state.data.signerEmployment)} since ${text(_App4.state.data.signerOccupationYear, '2016')}`,
              ],
              ['Business', _App4.state.legalName],
              ['Your role', `Owner (${luc()?.ownership ?? 40}%) and authorized signer`],
              ['Account', accountName()],
            ]}
          />
          {_App4.state.data.signerBranchVerification === true ? (
            <Alert title="Verify your identity at a branch after signing">Bring valid photo ID.</Alert>
          ) : (
            <Badge tone="success">
              <Check size={14} />
              Identity verification step completed
            </Badge>
          )}
          <div class="row">
            <LinkButton onClick={() => go('11-5-signer-personal-info')}>Edit your details</LinkButton>
            <span class="small muted">
              Package chosen by Marie. Ask {pronounsOf(_App4.state.people.find((person) => person.primary)).object} if
              it should change.
            </span>
          </div>
        </Card>
      )}
      <Card
        title="What signing means"
        subtitle={
          (inputProps.signer ?? false)
            ? 'In plain language, when you sign you confirm that:'
            : 'When you sign, you confirm that:'
        }
      >
        <ul class="check-list">
          {((inputProps.signer ?? false)
            ? [
                'The information you gave us is accurate and complete.',
                'National Bank will verify your identity and may share information with fraud-prevention services.',
                'The account terms and fees in these documents apply.',
                'Your electronic signature has the same effect as a handwritten one.',
              ]
            : [
                'The information you gave is accurate and complete, and you’re authorized to open this account for Boulangerie Laval inc.',
                'National Bank will verify your identity and may share information with fraud-prevention services.',
                'The account terms and fees in the documents below apply.',
                'Your typed e-signature has the same legal effect as a handwritten one.',
              ]
          ).map((item) => (
            <li>
              <Check size={16} />
              {item}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Documents to review" subtitle="Open each document to read it. You can download or print a copy.">
        {docs.map(([name, pages], index) => (
          <div class="stack-sm">
            <div class="row">
              <FileText size={32} color="var(--color-primary)" />
              <div class="grow">
                <strong>{name}</strong>
                <p class="helper">PDF · {pages} pages · Opens in a new tab · We’ll email you a copy</p>
              </div>
              <a href="about:blank" target="_blank" rel="noopener">
                <ExternalLink size={14} />
                Open
              </a>
              <LinkButton aria-label={`Download PDF of ${name}`} onClick={() => showToast('PDF download started')}>
                <Download size={14} aria-hidden="true" />
                Download PDF
              </LinkButton>
              <LinkButton aria-label={`Print ${name}`} onClick={() => window.print()}>
                Print
              </LinkButton>
            </div>
            {index < 2 && <hr class="divider" />}
          </div>
        ))}
        <hr class="divider" />
        {docs.map(([name], index) => (
          <Checkbox
            id={`agreement-check-${index}`}
            checked={checks()[index]}
            onChange={(value) =>
              set(
                key(),
                checks().map((check, i) => (i === index ? value : check)),
              )
            }
            label={`I have read and understand the ${name}.`}
            error={attempted() && !checks()[index] ? `Confirm that you have read the ${name}.` : undefined}
          />
        ))}
      </Card>
      <Card title="Electronic signature">
        <div class="form-row">
          <Field label="Full legal name" value={expected()} onChange={() => {}} readonly />
          <Field label="Date" value={formatDate(new Date(), _App4.dateLanguage)} onChange={() => {}} readonly />
        </div>
        <Field
          id="signature"
          label="Signature"
          helper="Type your full legal name exactly as shown above."
          placeholder="Your full legal name"
          value={signature()}
          onChange={(value) => set(signatureKey(), value)}
          error={
            attempted() && !signatureValid() ? `Type your full legal name exactly as shown: ${expected()}.` : undefined
          }
        />
        <Alert>
          Your electronic signature has the same legal value as a handwritten signature. It applies to the 3 documents
          above.
        </Alert>
      </Card>
      {(inputProps.signer ?? false) ? (
        <Alert>
          After you sign, you can’t change your information. We’ll email you a copy of the signed documents.
        </Alert>
      ) : (
        <Card title="Before you submit" class="primary-outline">
          <p>Once you submit, you won’t be able to change your answers online. Here’s what happens next:</p>
          <ol class="number-list">
            <li>
              <span class="number-circle">1</span>We email Luc Gagnon a secure link to verify identity and sign.
            </li>
            <li>
              <span class="number-circle">2</span>We review your application. This usually takes {REVIEW_TIME}.
            </li>
            <li>
              <span class="number-circle">3</span>You can follow every step on your application status page.
            </li>
          </ol>
        </Card>
      )}
      <div class="action-bar">
        <Button
          variant="secondary"
          onClick={() =>
            go(
              (inputProps.signer ?? false)
                ? '11-6-signer-identity'
                : (inputProps.embedded ?? false)
                  ? '01-0-overview'
                  : '09-1-review',
            )
          }
        >
          Back
        </Button>
        <div class="action-group">
          <Button
            onClick={submit}
            disabled={busy()}
            aria-busy={busy() ? 'true' : 'false'}
            data-agent-confirm={
              (inputProps.signer ?? false)
                ? 'Signs the account agreement and submits it to the bank'
                : 'Signs the business account application and submits it to the bank'
            }
          >
            {busy()
              ? 'Saving…'
              : (inputProps.signer ?? false)
                ? SIGNING_BUTTON_LABELS.signer
                : SIGNING_BUTTON_LABELS.applicant}
          </Button>
        </div>
      </div>
    </>
  )
}

// Team review 19.1 (open question): where and how customers change signing authority after opening.
export function SigningAuthorityLater() {
  return (
    <div class="panel legal-placeholder">
      <strong class="xsmall text-warning">PROCESS TO BE CONFIRMED</strong>
      <p class="small">
        <strong>Need to change signing rules later?</strong>{' '}
        {
          '{How to switch between one and two signers, or change who can sign, after the account is open — and where to do it.}'
        }
      </p>
    </div>
  )
}

/* 09-1 Review your answers (board P12). One card per topic with an Edit link that returns here (edit-review).
   Identity is locked: no Edit, and no “verified” wording (rule 6). */
const joinNames = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
const masked = (number: string) => `*** *** ${number.replace(/\D/g, '').slice(-3)}`
const REVIEW_SECTION_IDS = ['business', 'people', 'signing', 'you', 'identity', 'tax'] as const
type ReviewSectionId = (typeof REVIEW_SECTION_IDS)[number]

/* Each review card is a UI SDK Collapsible, open unless REVIEW_ROWS_COLLAPSED. The chevron and title are the trigger;
   Edit sits beside it, outside the trigger, so the disclosure button never holds a second control.
   The summary is a sibling of the heading, so the heading's name is the title alone; the trigger describes itself with it (F17).
   A status glyph (the Identity lock) trails the title, so every title starts on the same edge (CD-04). */
function ReviewCard(inputProps: {
  id: ReviewSectionId
  title: string
  summary?: string
  icon?: ViewContent
  onEdit?: () => void
  open: boolean
  onOpenChange: (open: boolean) => void
  class?: string
  children: ViewContent
}) {
  const summaryId = () => `review-${inputProps.id}-summary`
  return (
    <Card class={`review-card ${inputProps.class ?? ''}`} aria-labelledby={`review-${inputProps.id}`}>
      <Collapsible class="review-card-collapsible" open={inputProps.open} onOpenChange={inputProps.onOpenChange}>
        <div class="review-card-head">
          <div class="review-card-heading">
            <h2 id={`review-${inputProps.id}`} class="card-title review-card-title">
              <CollapsibleTrigger
                class="review-summary"
                aria-describedby={inputProps.summary ? summaryId() : undefined}
              >
                <ChevronDown size={20} class="review-chevron" aria-hidden="true" />
                <span class="review-row-label">
                  {inputProps.title}
                  {inputProps.icon}
                </span>
              </CollapsibleTrigger>
            </h2>
            {inputProps.summary && (
              <p id={summaryId()} class="review-row-summary">
                {inputProps.summary}
              </p>
            )}
          </div>
          {inputProps.onEdit && (
            <EditLink class="review-card-edit" aria-label={`Edit ${inputProps.title}`} onClick={inputProps.onEdit} />
          )}
        </div>
        <CollapsiblePanel class="review-card-body">{inputProps.children}</CollapsiblePanel>
      </Collapsible>
    </Card>
  )
}
export function ReviewCards() {
  const _App5 = useApp()
  const { go } = _App5
  const [openIds, setOpenIds] = useState<Set<ReviewSectionId>>(
    () => new Set(REVIEW_ROWS_COLLAPSED ? [] : REVIEW_SECTION_IDS),
  )
  const allOpen = () => REVIEW_SECTION_IDS.every((id) => openIds().has(id))
  const setCardOpen = (id: ReviewSectionId) => (open: boolean) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })
  }
  const toggleAll = () => setOpenIds(allOpen() ? new Set<ReviewSectionId>() : new Set(REVIEW_SECTION_IDS))
  const edit = (route: string) => () => go(route, 'edit-review')
  const marie = () => _App5.state.people.find((person) => person.primary)
  const branch = () => _App5.state.data.branchVerification === true
  const date = (day = '', month = '', year = '') => formatDateParts(day, month, year, _App5.dateLanguage)
  const language = () => (_App5.state.language === 'fr' ? 'Français' : 'English')
  const isRegistered = () => text(_App5.state.data.isRegistered, 'Yes')
  const registrations = () =>
    isRegistered() === 'Yes'
      ? registrationsOf(_App5.state.data).filter((registration) => registration.jurisdiction)
      : []
  const [primary] = registrations()
  const registeredOn = () =>
    primary ? date(primary.dateDay ?? '14', primary.dateMonth ?? 'March', primary.dateYear ?? '2019') : ''
  const corporation = () => text(_App5.state.data.structure).startsWith('Corporation')
  const isSoleProp = () => text(_App5.state.data.structure) === 'Sole proprietorship'
  const visiblePeople = () =>
    isSoleProp() && marie()
      ? [
          {
            ...marie(),
            ownership: 100,
            owner: true,
            signer: true,
          },
        ]
      : _App5.state.people
  const registrationRows = () =>
    registrations().flatMap((registration, index): [string, string][] => {
      const rows: [string, string][] = []
      if (index === 0) {
        rows.push([
          corporation() ? 'Incorporated in' : 'Registered in',
          registeredOn() ? `${registration.jurisdiction}, on ${registeredOn()}` : registration.jurisdiction,
        ])
      } else {
        rows.push([`Additional registration ${index}`, registration.jurisdiction])
      }
      if (registration.bn) rows.push([`Business number (${registration.jurisdiction})`, masked(registration.bn)])
      if (registration.number) {
        const numberTitle =
          registration.jurisdiction === 'Quebec'
            ? 'Quebec enterprise number (NEQ)'
            : registration.jurisdiction === 'Federally (Canada)'
              ? 'Federal corporation number'
              : `Registration number (${registration.jurisdiction})`
        rows.push([numberTitle, masked(registration.number)])
      }
      return rows
    })
  const ownLease = () => (text(_App5.state.data.ownLease) === 'Lease' ? 'Rent' : text(_App5.state.data.ownLease))
  const businessUnit = () => text(_App5.state.data.unit).trim()
  const businessAddressLine = () =>
    [
      text(_App5.state.data.street),
      businessUnit(),
      `${text(_App5.state.data.city)} ${text(_App5.state.data.province)} ${text(_App5.state.data.postal)}`.trim(),
    ]
      .filter(Boolean)
      .join(', ')
  const businessMoveDate = () =>
    date('', text(_App5.state.data.businessMoveMonth), text(_App5.state.data.businessMoveYear))
  const homeMoveDate = () => date('', text(_App5.state.data.homeMoveMonth), text(_App5.state.data.homeMoveYear))
  const rawRevenue = () => text(_App5.state.data.revenue).trim()
  const formattedRevenue = () =>
    rawRevenue() ? (rawRevenue().startsWith('$') ? rawRevenue() : `$${rawRevenue()}`) : 'Not answered'
  const accountUses = () => array(_App5.state.data.accountUses)
  const fundSources = () =>
    array(_App5.state.data.fundSources).map((source) =>
      source === 'Other' && text(_App5.state.data.otherFunds).trim()
        ? `Other (${text(_App5.state.data.otherFunds).trim()})`
        : source,
    )
  const [main, second] = activitiesOf(_App5.state.data)
  const mainName = () => text(_App5.state.data.industry)
  const taxCountries = () => _App5.state.taxCountries.map((country) => country.country).filter(Boolean)
  const pep = () => text(_App5.state.data.pep)
  const daySigners = () => text(_App5.state.data.daySigners)
  return (
    <>
      {/* Option A (Dec 8, 2026): a toolbar row attached to the list. Count on the left, toggle on the right,
        its right edge on the Edit lane. The toggle is a quiet button, not an underlined link, so it never reads as Edit. */}
      <div class="review-controls">
        <p class="review-count">{REVIEW_SECTION_IDS.length} sections</p>
        <UiButton
          class="review-toggle-all"
          aria-label={allOpen() ? 'Collapse all sections' : 'Expand all sections'}
          onClick={toggleAll}
        >
          {allOpen() ? (
            <ChevronsDownUp size={16} aria-hidden="true" />
          ) : (
            <ChevronsUpDown size={16} aria-hidden="true" />
          )}
          {allOpen() ? 'Collapse all' : 'Expand all'}
        </UiButton>
      </div>
      <ReviewCard
        id="business"
        title="Business details"
        summary={`${_App5.state.legalName} · ${text(_App5.state.data.structure)} · ${text(_App5.state.data.street)}, ${text(_App5.state.data.city)} · ${main.name}, ${_App5.state.employees ?? 0} people`}
        onEdit={edit('04-1-business-details')}
        open={openIds().has('business')}
        onOpenChange={setCardOpen('business')}
      >
        <DefinitionGrid
          items={[
            ['Legal business name', _App5.state.legalName],
            ['Trade name', text(_App5.state.data.operatingName)],
            [
              <span class="review-locked-label">
                <Lock size={14} aria-hidden="true" />
                Business structure
              </span>,
              <>
                {text(_App5.state.data.structure)}
                <span class="review-locked-note small muted">Can’t be changed</span>
              </>,
            ],
            ['Business phone', text(_App5.state.data.businessPhone)],
            ['Website', text(_App5.state.data.website)],
            ['Communication language', language()],
            ['Business registered', isRegistered()],
            ...registrationRows(),
            ['Business address', businessAddressLine()],
            [
              'Mailing address',
              text(_App5.state.data.mailingSame) === 'Yes'
                ? 'Same as business address'
                : text(_App5.state.data.mailingAddress),
            ],
            ['Own or rent the property', ownLease()],
            ...(businessMoveDate() ? [['At this location since', businessMoveDate()] as [string, string]] : []),
            [
              'Operating since',
              date(
                text(_App5.state.data.startDay, '1'),
                text(_App5.state.data.startMonth, 'May'),
                text(_App5.state.data.startYear, '2019'),
              ),
            ],
            [
              'Fiscal year end',
              date(text(_App5.state.data.fiscalDay, '31'), text(_App5.state.data.fiscalMonth, 'December')),
            ],
            ['People working in the business', _App5.state.employees ?? 'Not answered'],
            ['Expected annual revenue', formattedRevenue()],
          ]}
        />
        <div class="review-subsection">
          <div class="review-card-head">
            <h3 id="review-activities">Business activities</h3>
            <EditLink class="review-card-edit" aria-label="Edit Business activities" onClick={edit('04-4-industry')} />
          </div>
          <DefinitionGrid
            items={[
              ['Main activity', main.percent ? `${mainName()} — ${main.percent}%` : mainName()],
              [
                'Second activity',
                !second
                  ? 'No'
                  : second.naicsCode && main.percent
                    ? `${second.name} — ${second.percent}%`
                    : 'Needs confirmation',
              ],
            ]}
          />
        </div>
      </ReviewCard>
      <ReviewCard
        id="people"
        title="Owners and signers"
        summary={`${visiblePeople().length} ${visiblePeople().length === 1 ? 'person' : 'people'} · ownership adds up to ${ownershipTotal(_App5.state)}%`}
        onEdit={edit(ownershipTotal(_App5.state) === 100 ? '05-1-people-exact' : '05-1-people-under')}
        open={openIds().has('people')}
        onOpenChange={setCardOpen('people')}
      >
        <ul class="review-owners">
          {visiblePeople().map((person) => {
            const invited = person.signer && !person.primary
            return (
              <li>
                <span class="review-owner-copy">
                  <strong>
                    {person.firstName} {person.lastName}
                    {person.primary ? ' (you)' : ''}
                  </strong>
                  <span class="small">
                    {[
                      person.title,
                      person.owner && person.ownership > 0 ? `Owns ${person.ownership}%` : '',
                      person.signer ? 'Authorized signer' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {invited && person.email && <span class="small muted">{person.email}</span>}
                </span>
                <Badge tone={invited ? 'tint' : 'success'}>
                  {invited ? 'Will be invited at submission' : 'Details complete'}
                </Badge>
              </li>
            )
          })}
        </ul>
        <p class="review-total small">
          <Check size={16} aria-hidden="true" />
          Total ownership declared: {ownershipTotal(_App5.state)}%
        </p>
      </ReviewCard>
      <ReviewCard
        id="signing"
        title="Signing requirements"
        summary={`Day-to-day: ${daySigners().toLowerCase() || 'not answered'}`}
        onEdit={edit('05-3-signing')}
        open={openIds().has('signing')}
        onOpenChange={setCardOpen('signing')}
      >
        <DefinitionGrid
          items={[
            ['Opening accounts', text(_App5.state.data.openingSigners)],
            ['Day-to-day transactions', daySigners()],
            ['Loans and credit', text(_App5.state.data.loanSigners)],
          ]}
        />
      </ReviewCard>
      <ReviewCard
        id="you"
        title="Your personal details"
        summary={[text(_App5.state.data.email), text(_App5.state.data.occupation)].filter(Boolean).join(' · ')}
        onEdit={edit('06-0-personal-info')}
        open={openIds().has('you')}
        onOpenChange={setCardOpen('you')}
      >
        <DefinitionGrid
          items={[
            ['Email', text(_App5.state.data.email)],
            ['Mobile phone', maskedPhone(marie()?.mobile ?? '')],
            [
              'Home address',
              [text(_App5.state.data.homeUnit), text(_App5.state.data.homeAddress)].filter(Boolean).join(', '),
            ],
            ...(homeMoveDate() ? [['At this location since', homeMoveDate()] as [string, string]] : []),
            [
              'Mailing address',
              text(_App5.state.data.homeMailingSame) === 'Yes'
                ? 'Same as home address'
                : text(_App5.state.data.homeMailing),
            ],
            ['Occupation', text(_App5.state.data.occupation)],
            ['Employment', text(_App5.state.data.employment)],
            [
              'Role in the company',
              `${text(_App5.state.data.marieTitle, marie()?.title ?? 'President')}, owner and authorized signer`,
            ],
            ['Preferred language', language()],
          ]}
        />
      </ReviewCard>
      <ReviewCard
        id="identity"
        title="Identity verification"
        summary={branch() ? 'Branch visit required after submission' : 'Completed · locked'}
        icon={branch() ? undefined : <Lock size={16} aria-hidden="true" />}
        class="review-identity"
        open={openIds().has('identity')}
        onOpenChange={setCardOpen('identity')}
      >
        {branch() ? (
          <p>After you submit, bring valid photo ID to a National Bank branch to verify your identity.</p>
        ) : (
          <>
            <Badge tone="success">
              <Lock size={14} aria-hidden="true" />
              Identity verification step completed
            </Badge>
            <p>These details are now locked in and can’t be changed.</p>
            <div class="review-locked-panel">
              <DefinitionGrid
                items={[
                  ['Legal name', `${text(_App5.state.data.firstName)} ${text(_App5.state.data.lastName)}`],
                  ['Date of birth', `** / ** / ${text(_App5.state.data.dobYear)}`],
                ]}
              />
            </div>
            <p class="small muted">
              If your legal name or date of birth is wrong, call us at <span class="phone">{PHONE}</span>.
            </p>
          </>
        )}
      </ReviewCard>
      <ReviewCard
        id="tax"
        title="Taxes and declarations"
        summary={`Tax resident of ${joinNames(taxCountries())} · ${_App5.state.usPerson ? 'a U.S. person' : 'not a U.S. person'} · ${pep() === 'No' ? 'no politically exposed persons' : 'politically exposed person declared'}`}
        onEdit={edit('07-1-tax-residency')}
        open={openIds().has('tax')}
        onOpenChange={setCardOpen('tax')}
      >
        <p class="small muted">
          Why we ask: Canadian and international tax rules require us to confirm where the business pays tax and who
          owns or controls it.
        </p>
        <DefinitionGrid
          items={[
            ['Business is a tax resident of', joinNames(taxCountries())],
            ['Business is a U.S. person', _App5.state.usPerson ? 'Yes' : 'No'],
            [
              'U.S. taxpayer number',
              _App5.state.usPerson ? text(_App5.state.data.usTinNumber, 'Not answered') : 'Not applicable',
            ],
            ['Intended use of the account', accountUses().length ? accountUses().join(', ') : 'Not answered'],
            ['Source of opening funds', fundSources().length ? fundSources().join(', ') : 'Not answered'],
            [
              'Politically exposed person',
              pep() === 'No' ? 'No one in this application' : text(_App5.state.data.pep, 'Not answered'),
            ],
            ...(text(_App5.state.data.monthlyCash)
              ? [['Cash handled in a typical month', text(_App5.state.data.monthlyCash)] as [string, string]]
              : []),
          ]}
        />
      </ReviewCard>
    </>
  )
}

/* 09-6 Sign and submit (board P13): documents, document language, signature, what happens next, submit.
   Legal-pending wording sits behind flags in placeholders.ts (OQ-87). The signer's agreement (11-7) stays on AgreementForm. */
export function SignAndSubmitForm(inputProps: { failed?: boolean }) {
  const _App6 = useApp()
  const { set, go, setSubmitFailNext, markSubmitted } = _App6
  const marie = () => _App6.state.people.find((person) => person.primary)
  const expected = () => (marie() ? `${marie()!.firstName} ${marie()!.lastName}` : 'Marie Tremblay')
  const hasInvitees = () =>
    text(_App6.state.data.structure) !== 'Sole proprietorship' &&
    _App6.state.people.some((person) => person.signer && !person.primary)
  const checks = () => boolArray(_App6.state.data.agreementChecks, reviewDocuments.length)
  const signature = () => text(_App6.state.data.signature)
  const documentLanguage = () =>
    text(_App6.state.data.documentLanguage) || (_App6.state.language === 'fr' ? 'Français' : 'English')
  const [attempts, setAttempts] = useState(0)
  const [busy, setBusy] = useState(false)
  const attempted = () => attempts() > 0
  const combinedError = 'Confirm that you have read the documents.'
  const missing = () =>
    COMBINED_AGREEMENT_CHECK
      ? checks().every(Boolean)
        ? []
        : [0]
      : checks()
          .map((check, index) => (!check ? index : -1))
          .filter((index) => index >= 0)
  const signatureValid = () => signature().trim().toLowerCase() === expected().toLowerCase()
  const signedOn = new Date()
  const today = () => formatDate(signedOn, _App6.dateLanguage)
  const submit = () => {
    setAttempts((count) => count + 1)
    if (missing().length || !signatureValid()) return
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      if (_App6.state.submitFailNext) {
        setSubmitFailNext(false)
        go('09-5-submit-failed', 'failed')
      } else {
        markSubmitted()
        go('09-4-submitted')
      }
    }, 1200)
  }
  const errorItems = () => [
    ...missing().map((index) => ({
      id: `agreement-check-${index}`,
      label: COMBINED_AGREEMENT_CHECK
        ? combinedError
        : `Confirm that you have read the ${reviewDocuments[index].name}.`,
    })),
    ...(!signatureValid()
      ? [
          {
            id: 'signature',
            label: `Type your full legal name exactly as shown: ${expected()}.`,
          },
        ]
      : []),
  ]
  const statement = () =>
    `By signing, you confirm that your answers are accurate and complete, and that you’re authorized to open this account for ${_App6.state.legalName}${_App6.state.legalName.endsWith('.') ? '' : '.'} National Bank will verify your identity and may share information with fraud-prevention services.`
  const after = () => [
    ...(_App6.state.data.branchVerification
      ? ['Visit a National Bank branch with valid photo ID to verify your identity.']
      : []),
    ...(hasInvitees() ? ['We’ll email anyone you listed as a signer so they can verify their identity.'] : []),
    `We’ll review your application and make a decision. This usually takes ${REVIEW_TIME}.`,
    'If your account is opened, we’ll text your sign-in credentials for online banking for business to the mobile number you provided earlier in the application.',
  ]
  return (
    <>
      {attempted() && errorItems().length > 0 && (
        <ErrorSummary title="There’s information to confirm" items={errorItems()} />
      )}
      <PageHeader
        eyebrow="Review and submit · Part 2 of 2"
        title="Sign and submit your application"
        lead={`You’re signing for ${_App6.state.legalName} as its ${(marie()?.title ?? 'President').toLowerCase()} and an authorized signer. Read both documents, confirm you understand them, then sign with your full legal name.`}
      />
      {(inputProps.failed ?? false) && (
        <Alert tone="error" title="We couldn’t submit your application">
          Your answers are still here. Check your connection and select {SIGNING_BUTTON_LABELS.applicant} again. If it
          still doesn’t work, call us at <span class="phone">{PHONE}</span>.
        </Alert>
      )}
      {!SHORT_SIGNING_STATEMENT && (
        <Card title="What signing means" subtitle="When you sign, you confirm that:">
          <ul class="check-list">
            {[
              `The information you gave is accurate and complete, and you’re authorized to open this account for ${_App6.state.legalName}.`,
              'National Bank will verify your identity and may share information with fraud-prevention services.',
              'The account terms and fees in the documents below apply.',
              'Your typed e-signature has the same legal effect as a handwritten one.',
            ].map((item) => (
              <li>
                <Check size={16} />
                {item}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card
        title="Documents to review"
        subtitle="Open each document to read it. You can download or print a copy if needed."
      >
        <ul class="sign-docs">
          {reviewDocuments.map(({ name, pages, href }) => (
            <li>
              <FileText size={24} class="sign-doc-icon" aria-hidden="true" />
              <strong class="sign-doc-name">{name}</strong>
              <span class="sign-doc-meta small muted">PDF · {pages} pages</span>
              <span class="sign-doc-actions">
                <a
                  class="link"
                  href={href}
                  target="_blank"
                  rel="noopener"
                  aria-label={`Open ${name} (PDF, opens in a new tab)`}
                >
                  Open
                </a>
                <a class="link" href={href} download aria-label={`Download PDF of ${name}`}>
                  Download PDF
                </a>
                <LinkButton aria-label={`Print ${name}`} onClick={() => window.print()}>
                  Print
                </LinkButton>
              </span>
            </li>
          ))}
        </ul>
        {COMBINED_AGREEMENT_CHECK ? (
          <Checkbox
            id="agreement-check-0"
            checked={checks().every(Boolean)}
            onChange={(value) =>
              set(
                'agreementChecks',
                reviewDocuments.map(() => value),
              )
            }
            label={`I have read and understand the ${reviewDocuments.map(({ name }) => name).join(' and the ')}.`}
            error={attempted() && missing().length ? combinedError : undefined}
          />
        ) : (
          reviewDocuments.map(({ name }, index) => (
            <Checkbox
              id={`agreement-check-${index}`}
              checked={checks()[index]}
              onChange={(value) =>
                set(
                  'agreementChecks',
                  checks().map((check, i) => (i === index ? value : check)),
                )
              }
              label={`I have read and understand the ${name}.`}
              error={attempted() && !checks()[index] ? `Confirm that you have read the ${name}.` : undefined}
            />
          ))
        )}
      </Card>
      <Card title="Document language" class="sign-language">
        <div class="stack-sm">
          <p class="field-label">What language do you want to receive your documents in?</p>
          <p class="helper">Statements and messages about the account will also be communicated in this language.</p>
        </div>
        <YesNo
          name="documentLanguage"
          label="What language do you want to receive your documents in?"
          options={['English', 'Français']}
          value={documentLanguage()}
          onChange={(value) => set('documentLanguage', value)}
        />
      </Card>
      <Card title="Electronic signature">
        <div class="form-row sign-fields">
          <Field id="signature-name" label="Full legal name" value={expected()} readonly />
          <Field id="signature-date" label="Date" value={today()} readonly width="w296" />
        </div>
        <Field
          id="signature"
          label="Signature"
          helper="Type your full legal name exactly as shown above to sign."
          autocomplete="name"
          value={signature()}
          onChange={(value) => set('signature', value)}
          error={
            attempted() && !signatureValid() ? `Type your full legal name exactly as shown: ${expected()}.` : undefined
          }
        />
        {SHORT_SIGNING_STATEMENT && <p class="sign-statement small">{statement()}</p>}
        <Alert>Your electronic signature has the same legal value as a handwritten signature.</Alert>
      </Card>
      <Card
        title="What’ll happen after you submit"
        subtitle="You can follow every step by accessing the application status page linked in the email we’ll send."
      >
        <ol class="number-list">
          {after().map((item, index) => (
            <li>
              <span class="number-circle">{index + 1}</span>
              {item}
            </li>
          ))}
        </ol>
      </Card>
      <p class="sign-final-note">Once you submit, you can’t change your answers online.</p>
      <ActionBar
        back="09-1-review"
        backLabel="Back to review"
        continueLabel={SIGNING_BUTTON_LABELS.applicant}
        onContinue={submit}
        busy={busy()}
      />
    </>
  )
}
