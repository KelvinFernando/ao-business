import { accountDownloads } from '../config/accountDocuments'
import { AdditionalAddress, addressErrors, addressOptions } from '../components/AdditionalAddress'
import { createMemo } from 'solid-js'
import { useEffect, useId, useState } from '../runtime'
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/solid/accordion'
import { Button as UiButton } from '@ui-sdk/solid/button'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  FileText,
  Info,
  Landmark,
  LockKeyhole,
  Mail,
  Phone,
  X,
} from '../icons'
import {
  ActionBar,
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  EditLink,
  ErrorSummary,
  focusControl,
  Field,
  LinkButton,
  YesNo,
} from '../components/ui'
import {
  DateField,
  MonthYearField,
  SelectField,
  StructuredAddressFields,
  type AddressSuggestion,
} from '../components/fields'
import { FileRow } from '../components/uploads'
import { StatusTracker } from '../components/StatusTracker'
import { addDays, formatDate, formatTime, submittedAt } from '../components/dates'
import { bool, boolArray, chosenPackage, pronounsOf, text, useApp } from '../state/AppState'
import {
  ADVISOR_HOURS,
  APPLICANT_CAN_CORRECT_SIGNER_CONTACT,
  APPLICATION_KEPT_DAYS,
  DOCUMENT_DUE_DAYS,
  INVITEE_CAN_EDIT_ENTERED_DETAILS,
  PACKAGE_NAMES,
  PACKAGE_PRICES,
  PHONE,
  REVIEW_TIME,
  SIGNER_INVITE_SENT,
  SIGNER_LINK_DAYS,
  UPLOAD_LIMIT,
} from '../config/placeholders'
import { DefinitionGrid, PageHeader, SigningAuthorityLater } from './shared'
import {
  EMAIL_ERROR,
  isEmail,
  isMobile,
  isMonthYear,
  isPostalCode,
  MOBILE_ERROR,
  POSTAL_CODE_ERROR,
} from '../flow/validation'
import logo from '../assets/nbc-logo.svg'

/* Board S: the sub line carries the business, reference and last update. Sample times stand in until real ones exist. */
const updatedToday = (hours: number, minutes: number) => {
  const at = new Date()
  at.setHours(hours, minutes, 0, 0)
  return `Updated today at ${formatTime(at)}`
}
function StatusHeading(inputProps: { title: string; meta: string }) {
  const _App = useApp()
  return (
    <PageHeader
      eyebrow="Application status"
      title={inputProps.title}
      lead={
        <span class="muted" aria-live="polite">
          {_App.state.legalName} · Reference {_App.state.reference} · {inputProps.meta}
        </span>
      }
    />
  )
}
function StatusFoot(inputProps: { showInfo?: boolean }) {
  return (
    <div class="status-foot">
      {(inputProps.showInfo ?? true) && (
        <p class="small muted">
          You can no longer change your answers online. If something is wrong, call us at{' '}
          <span class="phone">{PHONE}</span> and give your reference number.
        </p>
      )}
      <Card title="Download your account documents" subtitle="Save a copy of each document for your records.">
        <div class="account-downloads">
          {accountDownloads.map(({ label, href }) => (
            <a href={href} download>
              <span>{label}</span>
              <span>
                <Download size={18} aria-hidden="true" />
                Download PDF
              </span>
            </a>
          ))}
        </div>
      </Card>
    </div>
  )
}
function Questions(inputProps: { type?: 'review' | 'document' | 'declined' }) {
  const items = () =>
    (inputProps.type ?? 'review') === 'document'
      ? [
          [
            'Why do you need this document?',
            'We’re required to confirm some information before we can open a business account. The message from our team above explains what this document confirms.',
          ],
          ['What if I miss the deadline?', 'Contact us before the deadline and we’ll explain your options.'],
          ['Can someone else send it for me?', 'The person we asked must send the document.'],
        ]
      : (inputProps.type ?? 'review') === 'declined'
        ? [
            [
              'Why wasn’t my application approved?',
              '{What reasons we can share, and how — copy pending Compliance}. An advisor can go over your options with you.',
            ],
            ['When can I apply again?', '{Answer pending}'],
            ['What happens to my information?', 'We keep it according to our privacy policy.'],
          ]
        : [
            [
              'How long does the review take?',
              `Usually ${REVIEW_TIME} after everyone has signed. It can take longer if we need more information — if so, we’ll email you and show what’s needed here.`,
            ],
            ['Will you contact me?', 'We’ll email you at each stage and if we need more information.'],
            ['Can I change my application?', 'Call us and give your reference number.'],
          ]
  return (
    <Card title="Common questions">
      <Accordion multiple defaultValue={[items()[0][0]]} aria-label="Common questions" class="disclosure-list">
        {items().map(([q, a]) => (
          <AccordionItem value={q} class="disclosure">
            <AccordionHeader>
              <AccordionTrigger class="disclosure-trigger">
                {q}
                <ChevronDown size={16} aria-hidden="true" />
              </AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel class="disclosure-body">{a}</AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
      <div class="panel">
        <strong>Still need help?</strong>
        <p class="small">
          Call us at <span class="phone">{PHONE}</span> or send a secure message in online banking.
        </p>
      </div>
    </Card>
  )
}
export function SubmittedScreen(inputProps: { reminder?: boolean }) {
  const _App3 = useApp()
  const { set } = _App3
  const [editing, setEditing] = useState(false)
  const [resent, setResent] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const lucEmail = () => text(_App3.state.data.lucEmail)
  const lucMobile = () => text(_App3.state.data.lucMobile)
  const branch = () => _App3.state.data.branchVerification === true
  const pendingLuc = () =>
    _App3.state.data.structure !== 'Sole proprietorship' &&
    _App3.state.people.some((person) => person.id === 'luc' && person.signer) &&
    !_App3.state.data.lucSigned
  const firstName = () => text(_App3.state.data.firstName, 'Marie')
  const [emailDraft, setEmailDraft] = useState(lucEmail())
  const [mobileDraft, setMobileDraft] = useState(lucMobile())
  const emailError = () => (!isEmail(emailDraft()) ? EMAIL_ERROR : undefined)
  const mobileError = () => (!isMobile(mobileDraft()) ? MOBILE_ERROR : undefined)
  const saveContact = () => {
    setAttempted(true)
    if (emailError() || mobileError()) return
    set('lucEmail', emailDraft())
    set('lucMobile', mobileDraft())
    setEditing(false)
    setResent(true)
    setAttempted(false)
    focusControl('edit-signer-contact')
  }
  const cancelEdit = () => {
    setEditing(false)
    setEmailDraft(lucEmail())
    setMobileDraft(lucMobile())
    setAttempted(false)
    focusControl('edit-signer-contact')
  }
  const sent = () => submittedAt(_App3.state.submitted)
  const expires = () => addDays(SIGNER_LINK_DAYS, sent())
  return (
    <>
      <span class="icon-circle success large">
        <Check size={32} aria-hidden="true" />
      </span>
      <PageHeader
        eyebrow={branch() ? 'Online application submitted' : undefined}
        title={`Your part is done, ${firstName()}`}
        lead={
          branch()
            ? `We received your application for ${_App3.state.legalName}${_App3.state.legalName.endsWith('.') ? '' : '.'} One in-person step remains.`
            : `We received the application for ${_App3.state.legalName} and sent a confirmation to ${text(_App3.state.data.email)}.`
        }
      />
      {branch() && (
        <Alert title="Visit a branch to verify your identity">
          Bring valid photo ID and your reference number.{' '}
          <a href="https://locator.nbc.ca/?lang=en" target="_blank" rel="noopener">
            Find a branch
          </a>
        </Alert>
      )}
      <Card class="application-summary">
        <DefinitionGrid
          items={[
            ['Reference', _App3.state.reference],
            ['Submitted on', `${formatDate(sent(), _App3.dateLanguage)}, ${formatTime(sent())}`],
            ['Product', PACKAGE_NAMES[chosenPackage(_App3.state)]],
          ]}
        />
      </Card>
      <StatusTracker mode="submitted" reminder={inputProps.reminder} />
      {pendingLuc() && (
        <Card title="Signer invitation">
          <p>
            We emailed {lucEmail()}. The link expires on {formatDate(expires(), _App3.dateLanguage)}.
          </p>
          {resent() && <p role="status">We sent a new invitation. The first link no longer works.</p>}
          {editing() ? (
            <div class="signer-contact-edit">
              <p class="conditional-label">Pending fraud and security approval</p>
              <strong>Update Luc’s contact details</strong>
              <p class="small muted">We’ll send Luc a new invitation. The link in the first email will stop working.</p>
              <Field
                id="lucEmailFix"
                label="Luc’s email"
                type="email"
                value={emailDraft()}
                onChange={setEmailDraft}
                width="full"
                error={attempted() ? emailError() : undefined}
              />
              <Field
                id="lucMobileFix"
                label="Luc’s mobile phone"
                type="tel"
                prefix="+1"
                inputmode="tel"
                value={mobileDraft()}
                onChange={setMobileDraft}
                width="w320"
                helper="Luc will get a code here to open the secure link."
                helperPosition="after"
                error={attempted() ? mobileError() : undefined}
              />
              <div class="row">
                <Button onClick={saveContact}>Save and send a new invitation</Button>
                <LinkButton onClick={cancelEdit}>Cancel</LinkButton>
              </div>
            </div>
          ) : (
            <div class="waiting-actions">
              {APPLICANT_CAN_CORRECT_SIGNER_CONTACT ? (
                <p class="small muted">
                  Wrong email or mobile number?{' '}
                  <LinkButton
                    id="edit-signer-contact"
                    onClick={() => {
                      setEditing(true)
                      focusControl('lucEmailFix')
                    }}
                  >
                    Update Luc’s contact details
                  </LinkButton>
                </p>
              ) : (
                <p class="small muted">Wrong email address? Call us at {PHONE}</p>
              )}
            </div>
          )}
        </Card>
      )}
      <StatusFoot />
    </>
  )
}
export function ActionStatusScreen(inputProps: { variant?: 'default' | 'uploading' | 'failed' }) {
  const _App4 = useApp()
  const { go, showToast } = _App4
  useEffect(
    () => {
      if ((inputProps.variant ?? 'default') !== 'uploading') return
      const timer = window.setTimeout(() => go('10-3-under-review'), 1500)
      return () => window.clearTimeout(timer)
    },
    () => [go, inputProps.variant ?? 'default'],
  )
  return (
    <>
      <StatusHeading title="We need one more document" meta={updatedToday(9, 30)} />
      <Card class="status-card action">
        <Badge tone="warning">! Action required from you</Badge>
        <h2>Send us {'{document requested}'}</h2>
        <p>
          Why we need it: our team needs this document to finish reviewing your application. Review is paused until we
          receive it.
        </p>
        <div class="panel">
          <strong>Message from our team</strong>
          <p>{'{Reviewer’s explanation of what’s needed and why.}'}</p>
        </div>
        {(inputProps.variant ?? 'default') === 'failed' && (
          <>
            <Alert tone="error" title="We couldn’t accept {file name}.pdf">
              {
                '{Reason, e.g. part of the document is cut off or the image is blurry}. Nothing was sent. Please try again with a clearer copy.'
              }
            </Alert>
            <strong>What we need to see</strong>
            <div class="form-row">
              <div class="panel error">
                <X color="var(--color-error)" />
                Cut off, blurry or dark
              </div>
              <div class="panel success">
                <Check color="var(--color-success)" />
                Whole page, flat and in focus
              </div>
            </div>
          </>
        )}
        <div>
          <strong>Documents we accept</strong>
          <p>
            <FileText size={16} /> {'{Accepted document 1}'} · {'{Accepted document 2}'} · {'{Accepted document 3}'}
          </p>
        </div>
        <div class="summary-row">
          <CalendarDays />
          <span>
            <strong>Send it by {formatDate(addDays(DOCUMENT_DUE_DAYS), _App4.dateLanguage)}</strong>
            <br />
            <span class="small muted">If we don’t receive it by then, {'{what happens}'}.</span>
          </span>
        </div>
        <strong>
          {(inputProps.variant ?? 'default') === 'failed'
            ? 'Before you upload again, check that:'
            : 'Before you upload, check that:'}
        </strong>
        <ul class="check-list small">
          {[
            'All four corners are visible',
            'It’s clear, not blurry, and nothing is covered',
            'It’s current and not expired',
            `It’s a PDF, JPG or PNG, up to ${UPLOAD_LIMIT}`,
          ].map((x) => (
            <li>
              <Check size={16} />
              {x}
            </li>
          ))}
        </ul>
        {(inputProps.variant ?? 'default') === 'uploading' ? (
          <>
            <FileRow
              name="{file name}.pdf"
              state="uploading"
              progress={60}
              onRemove={() => go('10-2-action-required')}
            />
            <p class="small muted">Keep this page open until the upload finishes.</p>
          </>
        ) : (
          <div class="row">
            <Button onClick={() => go('10-2b-uploading', 'uploading')}>
              {(inputProps.variant ?? 'default') === 'failed' ? 'Try again' : 'Upload document'}
            </Button>
            <Button variant="secondary" onClick={() => go('10-3-under-review')}>
              Upload later
            </Button>
          </div>
        )}
        <p class="small muted">
          Not ready? Choose Upload later to go back to your status page. We’ll keep this request here until{' '}
          {formatDate(addDays(DOCUMENT_DUE_DAYS), _App4.dateLanguage)}. Questions? Call us at 1 888 XXX-XXXX or send a
          secure message in online banking.
        </p>
      </Card>
      <StatusTracker mode="action" />
      <Questions type="document" />
      <StatusFoot />
      <UiButton
        class="sr-only"
        data-agent-hidden
        tabindex={-1}
        aria-hidden="true"
        onClick={() => showToast('Upload document')}
      >
        Upload
      </UiButton>
    </>
  )
}
export function ReviewStatusScreen() {
  const _App5 = useApp()
  return (
    <>
      <StatusHeading title="We’re reviewing your application" meta={updatedToday(16, 10)} />
      <Card class="status-card">
        <Badge tone="tint">In progress with us</Badge>
        <h2>Our team is reviewing your application</h2>
        <p>Everyone has signed. Review usually takes {REVIEW_TIME}.</p>
        <div class="summary-row">
          <Mail />
          <span>
            <strong>How we’ll keep in touch</strong>
            <br />
            <span class="small">
              We’ve emailed a confirmation to {text(_App5.state.data.email, 'marie@boulangerielaval.ca')}. We’ll email
              you and update this page at each stage. We’ll only contact you if we need more information.
            </span>
          </span>
        </div>
        <div class="panel">There’s nothing you need to do right now.</div>
      </Card>
      <StatusTracker mode="review" />
      <Questions />
      <StatusFoot />
    </>
  )
}
export function ApprovedStatusScreen() {
  const _App6 = useApp()
  const { showToast } = _App6
  const [opened] = useState(() => new Date()) // demo: the account opens on the day this page is shown
  const applicant = () => _App6.state.people.find((person) => person.primary)
  const applicantFirst = () => applicant()?.firstName || text(_App6.state.data.firstName, 'Marie')
  return (
    <>
      <StatusHeading title="Your business account is open" meta="Approved today" />
      <Card class="status-card success">
        <Badge tone="success">
          <Check size={14} />
          Approved
        </Badge>
        <DefinitionGrid
          items={[
            ['Account', 'Transit XXXXX · Account •••• {last 4}'],
            ['Package', `${PACKAGE_NAMES.digital} · ${PACKAGE_PRICES.digital} a month`],
            ['Opened', formatDate(opened(), _App6.dateLanguage)],
          ]}
        />
        <h2>Start using your account</h2>
        <p>
          <strong>Set up business online banking</strong>
          <br />
          <span class="small muted">
            We emailed {applicantFirst()} a link to create {pronounsOf(applicant()).possessive} sign-in.
          </span>
        </p>
        <SigningAuthorityLater />
        <div class="row">
          <Button onClick={() => showToast('Online banking enrolment opened')}>Set up online banking</Button>
          <a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a>
        </div>
      </Card>
      <StatusTracker mode="approved" compact />
      <Alert>
        We also emailed these details to {text(_App6.state.data.email, 'marie@boulangerielaval.ca')}. Luc Gagnon was
        told the account is open, without any account numbers.
      </Alert>
      <StatusFoot showInfo={false} />
    </>
  )
}
export function DeclinedStatusScreen() {
  const _App7 = useApp()
  return (
    <>
      <StatusHeading title="We weren’t able to approve your application" meta={updatedToday(14, 5)} />
      <Card class="status-card neutral">
        <Badge>Decision made</Badge>
        <h2>What this means</h2>
        <p>
          We reviewed your application for {_App7.state.legalName} and we’re not able to open a business account at this
          time. We also sent this decision to {text(_App7.state.data.email, 'marie@boulangerielaval.ca')}.
        </p>
        <p class="small muted">{'{What reasons we can share, and how — copy pending Compliance}'}</p>
        <div class="panel">
          <strong>What you can do next</strong>
          <p>
            <Phone size={16} /> <strong>Talk to an advisor</strong>
            <br />
            Call us at 1 888 XXX-XXXX and give your reference number. An advisor can talk with you about your options.
          </p>
          <p>
            <Landmark size={16} /> <strong>Meet with us at a branch</strong>
            <br />
            <a href="about:blank" target="_blank" rel="noopener">
              Book a meeting
            </a>
          </p>
          <p>
            <strong>Explore other NBC business products</strong>
            <br />
            <a href="https://www.nbc.ca/en/business.html">See other ways we can help your business</a>
          </p>
        </div>
        <p class="small muted">
          <Info size={14} /> We’ve let Luc Gagnon know we couldn’t open the account, without sharing any details.{' '}
          {'{Wording pending Compliance}'}
        </p>
      </Card>
      <StatusTracker mode="declined" />
      <Questions type="declined" />
      <StatusFoot showInfo={false} />
    </>
  )
}
export function InvitationEmailScreen() {
  const _App8 = useApp()
  const { go } = _App8
  const steps = [
    ['Consent', 'Allow us to collect, use and verify your information.'],
    ['Confirm your details', 'Check what Marie entered and add the details only you can give.'],
    ['Verify your identity', 'Use valid government-issued photo ID, like a driver’s licence or passport.'],
    ['Review and sign', 'Accept the account agreement electronically.'],
  ]
  return (
    <div class="email-canvas">
      <div class="email-meta">
        <span>From: National Bank &lt;no-reply@nbc.ca&gt;</span>
        <span>Subject: Complete your part of the business account application for Boulangerie Laval inc.</span>
      </div>
      <article class="email-card">
        <header class="site-header bordered">
          <img
            src={logo}
            alt="National Bank"
            style={{
              width: '126px',
            }}
          />
        </header>
        <div class="email-content">
          <p class="eyebrow">BUSINESS ACCOUNT APPLICATION</p>
          <h1 tabindex={-1}>You’re invited to complete your part of the application</h1>
          <p>Hi Luc,</p>
          <p>
            Marie Tremblay identified you as an authorized signer for Boulangerie Laval inc. To finish opening the
            account, we need you to complete your part. It takes about 9 minutes.
          </p>
          <Button
            style={{
              'align-self': 'flex-start',
            }}
            onClick={() => go('11-2-verify-code')}
          >
            Continue my application
            <ArrowRight size={16} />
          </Button>
          <p class="small muted">
            This secure link takes you to your personalized application. It expires on{' '}
            {formatDate(addDays(SIGNER_LINK_DAYS, new Date(SIGNER_INVITE_SENT)), _App8.dateLanguage)}.
          </p>
          <p class="small">
            Not expecting this?{' '}
            <LinkButton onClick={() => go('11-1b-not-expecting')}>I don’t recognize this request</LinkButton>
          </p>
          <Card class="bordered compact" title="Application details">
            <DefinitionGrid
              items={[
                ['Business name', 'Boulangerie Laval inc.'],
                ['Reference', _App8.state.reference],
                ['Your role', 'Authorized signer'],
                ['Invite sent on', formatDate(new Date(SIGNER_INVITE_SENT), _App8.dateLanguage)],
              ]}
            />
          </Card>
          <div>
            <h2>What you’ll need to do</h2>
            <ol
              class="number-list"
              style={{
                'margin-top': '16px',
              }}
            >
              {steps.map(([title, body], index) => (
                <li>
                  <span class="number-circle">{index + 1}</span>
                  <span>
                    <strong>{title}</strong>
                    <br />
                    <span class="small muted">{body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <p class="small muted">
            Your personal information stays private. Marie will only see that you completed your part.
          </p>
        </div>
        <footer class="email-footer">
          <span>National Bank of Canada</span>
          <span>Do not reply to this email. Call 1 888 XXX-XXXX if you need help.</span>
        </footer>
      </article>
    </div>
  )
}
export function NotExpectingScreen() {
  const _App9 = useApp()
  const { set, go } = _App9
  const [done, setDone] = useState(false)
  const she = () => pronounsOf(_App9.state.people.find((person) => person.primary))
  return (
    <>
      {done() ? (
        <>
          <span class="icon-circle success large">
            <Check />
          </span>
          <PageHeader title="We’ve let Marie Tremblay know" lead="You can close this page." />
          <Alert tone="success">
            If you also reported it, our fraud team may contact you. Questions? Call 1 888 XXX-XXXX.
          </Alert>
        </>
      ) : (
        <>
          <PageHeader
            eyebrow="Not expecting this?"
            title="Let Marie know you don’t recognize it"
            lead={`Marie Tremblay invited you to sign for Boulangerie Laval inc. If you don’t know Marie or this business, you don’t need to sign anything. We’ll tell ${she().object} you didn’t recognize the request.`}
          />
          <Card>
            <Checkbox
              checked={bool(_App9.state.data.fraudReport)}
              onChange={(v) => set('fraudReport', v)}
              label="Also report this to National Bank’s fraud team (optional)"
              helper="Choose this if you think someone is using your name without permission. Our team may contact you at l••@boulangerielaval.ca."
            />
            <Button onClick={() => setDone(true)}>Let Marie know you don’t recognize it</Button>
            <LinkButton onClick={() => go('11-1-invitation-email')}>Go back</LinkButton>
          </Card>
        </>
      )}
    </>
  )
}
export function ExpiredLinkScreen() {
  const _App0 = useApp()
  const { showToast } = _App0
  const [sent, setSent] = useState(false)
  return (
    <>
      <PageHeader
        eyebrow="Invited by Marie Tremblay for Boulangerie Laval inc."
        title="This link has expired"
        lead={`For your security, signing links expire after ${SIGNER_LINK_DAYS} days. Marie can send you a new one.`}
      />
      {sent() ? (
        <Alert tone="success" title="We’ve asked Marie to send a new link">
          You’ll get an email when it’s ready. You can close this page.
        </Alert>
      ) : (
        <>
          <Button
            style={{
              'align-self': 'flex-start',
            }}
            onClick={() => {
              setSent(true)
              showToast('Resend request sent to Marie')
            }}
          >
            Ask Marie to resend
          </Button>
          <p class="small muted">We’ll ask Marie to send a new link to l••@boulangerielaval.ca.</p>
        </>
      )}
      <Card>
        <span class="icon-circle">
          <Phone />
        </span>
        <h2>Can’t reach Marie?</h2>
        <p>Call a business advisor at 1 888 XXX‑XXXX. We can resend the link after we confirm who you are.</p>
      </Card>
    </>
  )
}
const opener = (subject: string) =>
  `${subject.charAt(0).toUpperCase()}${subject.slice(1)}${subject === 'they' ? '’re' : '’s'}`
export function SignerOverviewScreen() {
  const _App1 = useApp()
  const { go, showToast } = _App1
  const luc = () => _App1.state.people.find((person) => person.id === 'luc')
  const applicant = () => _App1.state.people.find((person) => person.primary)
  const applicantName = () => (applicant() ? `${applicant()!.firstName} ${applicant()!.lastName}` : 'Marie Tremblay')
  const applicantFirst = () => applicant()?.firstName ?? 'Marie'
  const steps = () => [
    ['Consent', 'How we use your information and check your identity. About 1 min.'],
    [
      'Confirm your details',
      `Check what ${applicantFirst()} entered, then add your date of birth, home address and occupation. About 3 min.`,
    ],
    ['Verify your identity', 'Take photos of your ID and yourself by phone, or verify at a branch after signing.'],
    ['Review and sign', 'Check your details, then sign the account agreement. About 2 min.'],
  ]
  return (
    <>
      <PageHeader
        title={`${applicantName()} asked you to sign for ${_App1.state.legalName}`}
        lead={`${opener(pronounsOf(applicant()).subject)} opening a business account and listed you as an owner and authorized signer. Your part takes about 9 minutes.`}
      />
      <Card title={`What ${applicantFirst()} entered about you`} class="signer-entered-card">
        <DefinitionGrid
          items={[
            ['Role', luc()?.title ?? text(_App1.state.data.lucTitle)],
            ['Ownership', `${luc()?.ownership ?? 0}%`],
            ['Can sign for the business', luc()?.signer ? 'Yes' : 'No'],
          ]}
        />
        <LinkButton
          onClick={() =>
            showToast(
              INVITEE_CAN_EDIT_ENTERED_DETAILS
                ? `Contact ${applicantFirst()} before you start. You can also correct these details in step 2.`
                : `Contact ${applicantFirst()} before you start.`,
            )
          }
        >
          Something’s wrong? Tell {applicantFirst()} before you start
        </LinkButton>
      </Card>
      <Card title="What you’ll do" class="signer-steps">
        <ol class="number-list">
          {steps().map(([title, body], index) => (
            <li>
              <span class="number-circle">{index + 1}</span>
              <div>
                <strong>{title}</strong>
                <p class="small muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
      <p class="small muted signer-privacy-line">
        <LockKeyhole size={16} aria-hidden="true" />
        <span>
          Your personal information stays private. {applicantFirst()} won’t see your date of birth, address or ID — only
          that you’ve completed your part.
        </span>
      </p>
      <div class="row signer-start-row">
        <Button onClick={() => go('11-4-signer-consent')}>Start</Button>
        <LinkButton onClick={() => go('11-1b-not-expecting')}>I don’t recognize this request</LinkButton>
      </div>
    </>
  )
}
export function SignerPersonalInfoScreen() {
  const _App10 = useApp()
  const { set, go } = _App10
  const [attempted, setAttempted] = useState(false)
  const [editing, setEditing] = useState(false)
  const [postalTouched, setPostalTouched] = useState(false)
  const luc = () => _App10.state.people.find((person) => person.id === 'luc')
  const street = () => text(_App10.state.data.signerHomeStreet)
  const city = () => text(_App10.state.data.signerHomeCity)
  const province = () => text(_App10.state.data.signerHomeProvince)
  const postal = () => text(_App10.state.data.signerHomePostal)
  const moveMonth = () => text(_App10.state.data.signerHomeMoveMonth)
  const moveYear = () => text(_App10.state.data.signerHomeMoveYear)
  const syncSignerHome = (s: string, c: string, p: string, pc: string) =>
    set('signerHomeAddress', [s, c, p, pc].filter(Boolean).join(', '))
  const updateSignerPart = (
    part: 'signerHomeStreet' | 'signerHomeCity' | 'signerHomeProvince' | 'signerHomePostal',
    value: string,
  ) => {
    set(part, value)
    syncSignerHome(
      part === 'signerHomeStreet' ? value : street(),
      part === 'signerHomeCity' ? value : city(),
      part === 'signerHomeProvince' ? value : province(),
      part === 'signerHomePostal' ? value : postal(),
    )
  }
  const chooseSignerHome = (option: AddressSuggestion) => {
    set('signerHomeStreet', option.street)
    set('signerHomeCity', option.city)
    set('signerHomeProvince', option.province)
    set('signerHomePostal', option.postal)
    syncSignerHome(option.street, option.city, option.province, option.postal)
  }
  const badPostal = () => !isPostalCode(postal())
  const validation = createMemo(() => {
    const errors: Record<string, string> = {}
    if (!text(_App10.state.data.signerDobDay).trim()) errors.signerDobDay = 'Enter your date of birth.'
    if (_App10.state.data.signerHomeMailingSame === 'No')
      Object.assign(errors, addressErrors(_App10.state.data, 'signerMailingAddress'))
    if (!street().trim()) errors['signer-home-street'] = 'Enter your street address.'
    if (!city().trim()) errors['signer-home-city'] = 'Enter your city.'
    if (!province().trim()) errors['signer-home-province'] = 'Choose a province or territory.'
    if (badPostal()) errors['signer-home-postal'] = POSTAL_CODE_ERROR
    if (!isMonthYear(moveMonth(), moveYear()))
      errors.signerHomeMoveDate = 'Enter the month and year you moved to this location.'
    if (!text(_App10.state.data.signerOccupation).trim()) errors.signerOccupation = 'Enter your occupation.'
    if (!text(_App10.state.data.signerEmployment).trim()) errors.signerEmployment = 'Choose your employment status.'
    if (!bool(_App10.state.data.signerConfirm))
      errors.signerConfirm = 'Confirm that the information on this page is accurate and complete.'
    return { errors }
  })
  const postalError = () => ((postalTouched() || attempted()) && badPostal() ? POSTAL_CODE_ERROR : undefined)
  const next = () => {
    setAttempted(true)
    if (Object.keys(validation().errors).length) return
    go('11-6-signer-identity')
  }
  return (
    <>
      {attempted() && Object.keys(validation().errors).length > 0 && (
        <ErrorSummary
          title="There’s information to fix"
          items={Object.entries(validation().errors).map(([id, label]) => ({
            id,
            label,
          }))}
        />
      )}
      <PageHeader
        eyebrow="Step 2 of 4"
        title="Confirm your details, Luc"
        lead="Marie Tremblay entered these for you. Correct anything that doesn’t match your ID."
      />
      <Card>
        <div class="row-between">
          <div>
            <h2>Entered by Marie</h2>
            <p class="small muted">Check these match your ID.</p>
          </div>
          {INVITEE_CAN_EDIT_ENTERED_DETAILS &&
            (editing() ? (
              <LinkButton
                onClick={() => {
                  setEditing(false)
                  focusControl('edit-entered-details')
                }}
              >
                Done
              </LinkButton>
            ) : (
              <EditLink
                id="edit-entered-details"
                aria-label="Edit entered details"
                onClick={() => {
                  setEditing(true)
                  focusControl('signerFirstName')
                }}
              />
            ))}
        </div>
        {editing() ? (
          <div class="stack-sm">
            <div class="form-row">
              <Field
                id="signerFirstName"
                label="First name"
                value={text(_App10.state.data.signerFirstName)}
                onChange={(value) => set('signerFirstName', value)}
              />
              <Field
                label="Last name"
                value={text(_App10.state.data.signerLastName)}
                onChange={(value) => set('signerLastName', value)}
              />
            </div>
            <Field label="Role" value={text(_App10.state.data.lucTitle)} onChange={(value) => set('lucTitle', value)} />
            <Field
              label="Email"
              type="email"
              value={text(_App10.state.data.lucEmail)}
              onChange={(value) => set('lucEmail', value)}
            />
            <Field
              label="Mobile"
              type="tel"
              prefix="+1"
              value={luc()?.mobile ?? ''}
              readonly
              trailing={
                <Badge tone="success">
                  <Check size={14} />
                  Verified by code
                </Badge>
              }
            />
          </div>
        ) : (
          <DefinitionGrid
            items={[
              ['Name', `${text(_App10.state.data.signerFirstName)} ${text(_App10.state.data.signerLastName)}`],
              ['Role', `${text(_App10.state.data.lucTitle)} · Owner ${luc()?.ownership ?? 40}% · Authorized signer`],
              [
                'Email',
                <>
                  {text(_App10.state.data.lucEmail)}{' '}
                  <Badge tone="success">
                    <Check size={14} />
                    Verified
                  </Badge>
                </>,
              ],
              [
                'Mobile',
                <>
                  {luc()?.mobile}{' '}
                  <Badge tone="success">
                    <Check size={14} />
                    Verified by code
                  </Badge>
                </>,
              ],
            ]}
          />
        )}
        <p class="helper">
          Email and mobile are read-only because you confirmed them with a code. To change them, contact Marie or call
          us.
        </p>
      </Card>
      <div class="consent-intro">
        <h2>Only you can add these</h2>
        <p>Marie won’t see your date of birth, home address or occupation.</p>
      </div>
      <Card title="Date of birth">
        <div id="signerDobDay" tabindex={-1}>
          <DateField
            label="Date of birth"
            day={text(_App10.state.data.signerDobDay)}
            month={text(_App10.state.data.signerDobMonth, 'March')}
            year={text(_App10.state.data.signerDobYear)}
            onDay={(value) => set('signerDobDay', value)}
            onMonth={(value) => set('signerDobMonth', value)}
            onYear={(value) => set('signerDobYear', value)}
          />
        </div>
      </Card>
      <Card title="Home address" subtitle="Fill in the address where you live.">
        <StructuredAddressFields
          idPrefix="signer-home"
          street={street()}
          unit={text(_App10.state.data.signerHomeUnit)}
          city={city()}
          province={province()}
          postal={postal()}
          onStreetChange={(value) => updateSignerPart('signerHomeStreet', value)}
          onUnitChange={(value) => set('signerHomeUnit', value)}
          onCityChange={(value) => updateSignerPart('signerHomeCity', value)}
          onProvinceChange={(value) => updateSignerPart('signerHomeProvince', value)}
          onPostalChange={(value) => updateSignerPart('signerHomePostal', value)}
          onSelectSuggestion={chooseSignerHome}
          suggestions={addressOptions}
          guidance={
            <p class="helper">
              Make sure this matches the address on your ID exactly. Unfortunately, PO boxes aren’t accepted for this
              step.
            </p>
          }
          errors={{
            street: attempted() ? validation().errors['signer-home-street'] : undefined,
            city: attempted() ? validation().errors['signer-home-city'] : undefined,
            province: attempted() ? validation().errors['signer-home-province'] : undefined,
            postal: postalError(),
          }}
          onPostalBlur={() => setPostalTouched(true)}
        />
        <div id="signerHomeMoveDate" tabindex={-1} class="date-question">
          <MonthYearField
            label="When did you move to this location?"
            month={moveMonth()}
            year={moveYear()}
            onMonth={(value) => set('signerHomeMoveMonth', value)}
            onYear={(value) => set('signerHomeMoveYear', value)}
            error={attempted() ? validation().errors.signerHomeMoveDate : undefined}
          />
        </div>
        <hr class="divider" />
        <div class="address-choice">
          <p class="field-label">Is your mailing address the same as your home address?</p>
          <YesNo
            label="Is your mailing address the same as your home address?"
            name="signerHomeMailingSame"
            value={text(_App10.state.data.signerHomeMailingSame, 'Yes')}
            onChange={(value) => set('signerHomeMailingSame', value)}
          />
          {text(_App10.state.data.signerHomeMailingSame) === 'No' && (
            <AdditionalAddress name="signerMailingAddress" attempted={attempted()} />
          )}
        </div>
      </Card>
      <Card title="Your occupation" subtitle="We’re required by law to ask about your occupation.">
        <SelectField
          id="signerOccupation"
          label="Occupation"
          value={text(_App10.state.data.signerOccupation)}
          onChange={(value) => set('signerOccupation', value)}
          options={['Business owner', 'Operations manager', 'Manager', 'Professional', 'Employee', 'Other']}
          placeholder="Select an occupation"
          error={attempted() ? validation().errors.signerOccupation : undefined}
        />
        <div id="signerEmployment" class="stack-sm">
          <p class="field-label">Employment status</p>
          <YesNo
            label="Employment status"
            name="signerEmployment"
            value={text(_App10.state.data.signerEmployment)}
            onChange={(value) => set('signerEmployment', value)}
            options={['Employed', 'Self-employed']}
            error={attempted() ? validation().errors.signerEmployment : undefined}
          />
        </div>
        <MonthYearField
          label="When did you start this occupation?"
          month={text(_App10.state.data.signerOccupationMonth, 'June')}
          year={text(_App10.state.data.signerOccupationYear, '2016')}
          onMonth={(value) => set('signerOccupationMonth', value)}
          onYear={(value) => set('signerOccupationYear', value)}
        />
      </Card>
      <Card title="Preferred language" subtitle="Which language do you prefer for communications?">
        <YesNo
          name="signerPreferredLanguage"
          label="Preferred language"
          options={['English', 'Français']}
          value={text(_App10.state.data.signerPreferredLanguage, 'English')}
          onChange={(value) => set('signerPreferredLanguage', value)}
        />
      </Card>
      <Card title="Confirm your information">
        <Alert>
          We’ll use the information on this page to process the application. Once you continue, changing it may require
          help from an advisor.
        </Alert>
        <Checkbox
          id="signerConfirm"
          checked={bool(_App10.state.data.signerConfirm)}
          onChange={(value) => set('signerConfirm', value)}
          label="I confirm that the information on this page is accurate and complete."
          error={attempted() ? validation().errors.signerConfirm : undefined}
        />
      </Card>
      <ActionBar back="11-4-signer-consent" continueLabel="Continue to identity check" onContinue={next} />
    </>
  )
}
export function SignerDoneScreen() {
  const _App11 = useApp()
  const { showToast, go } = _App11
  const sent = () => submittedAt(_App11.state.submitted)
  const branch = () => _App11.state.data.signerBranchVerification === true
  const checksPending = () => branch() || _App11.state.data.branchVerification === true
  const [signedAt] = useState(() => new Date()) // Luc signs on this visit, so the signed date is today
  return (
    <>
      <span class="icon-circle success large">
        <Check size={32} />
      </span>
      <PageHeader
        title={branch() ? 'You’ve signed, Luc' : 'You’re all set, Luc'}
        lead="Thanks for signing for Boulangerie Laval inc. We’ve emailed you a copy of the signed documents."
      />
      {branch() ? (
        <Alert title="Verify your identity at a branch">Bring valid photo ID and your application reference.</Alert>
      ) : checksPending() ? (
        <Alert title="Your part is done">We’ll start the review once all identity checks are complete.</Alert>
      ) : (
        <Alert tone="success" title="There’s nothing else you need to do.">
          We’ll email you if National Bank needs anything.{' '}
          <LinkButton onClick={() => go('10-3-under-review')}>View application status</LinkButton>
        </Alert>
      )}
      <Card class="application-summary">
        <span class="muted">Business account application</span>
        <div class="row-between">
          <h2>Boulangerie Laval inc.</h2>
          <Badge tone="tint">
            {branch() ? 'Branch visit required' : checksPending() ? 'Identity check pending' : 'In progress with us'}
          </Badge>
        </div>
        {!checksPending() && <p>Everyone has completed their part. We’ve started reviewing the application.</p>}
        <DefinitionGrid
          items={[
            ['Reference', _App11.state.reference],
            ['You signed on', `${formatDate(signedAt(), _App11.dateLanguage)}, ${formatTime(signedAt())}`],
            ['Product', PACKAGE_NAMES.digital],
          ]}
        />
      </Card>
      {!checksPending() && <StatusTracker mode="review" title="What happens next" viewer="signer" />}
      {!checksPending() && (
        <Card title="Owners and signers" subtitle="Everyone who needed to complete their part of the application.">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Marie Tremblay</td>
                <td>Owner and signer (primary applicant)</td>
                <td>
                  <span class="signer-status-complete">
                    <Check size={16} />
                    Completed
                  </span>
                </td>
                <td>Completed on {formatDate(sent(), _App11.dateLanguage)}</td>
              </tr>
              <tr>
                <td>Luc Gagnon (you)</td>
                <td>Owner and signer</td>
                <td>
                  <span class="signer-status-complete">
                    <Check size={16} />
                    Completed
                  </span>
                </td>
                <td>Completed on {formatDate(signedAt(), _App11.dateLanguage)}</td>
              </tr>
            </tbody>
          </table>
          <p class="small muted">You can see who has completed their part, but not their personal information.</p>
        </Card>
      )}
      <Card title="We’ll be in touch">
        Marie Tremblay will get updates by email. If we need something from you, we’ll email luc@boulangerielaval.ca.
        <div class="panel">
          <strong>Need help?</strong>
          <p>
            Call us at {PHONE}, Monday to Friday, {ADVISOR_HOURS} (Eastern time).
          </p>
        </div>
      </Card>
      <Alert>
        Your personal information stays private. Marie can see that you’ve signed, but not your date of birth, home
        address or ID.
      </Alert>
      <div class="row">
        <Button variant="secondary" onClick={() => showToast('Signed documents download started')}>
          Download signed documents
        </Button>
      </div>
    </>
  )
}
export function SavedScreen() {
  const _App12 = useApp()
  const { go } = _App12
  const last4 = () => text(_App12.state.data.mobile, '5550142').replace(/\D/g, '').slice(-4) || '0142'
  return (
    <>
      <span class="icon-circle success large">
        <Check size={32} />
      </span>
      <PageHeader
        title="Your application is saved"
        lead={`You can come back and finish it any time before ${formatDate(addDays(APPLICATION_KEPT_DAYS), _App12.dateLanguage)}. Nothing has been submitted to the bank yet.`}
      />
      <Card title="How to pick up where you left off">
        <ol class="number-list">
          {[
            [
              'Check your email',
              `We sent a link to ${text(_App12.state.data.email, 'marie@boulangerielaval.ca')}. It may take a few minutes to arrive.`,
            ],
            ['Confirm it’s you', `We’ll send a one-time code to the mobile number ending in ${last4()}.`],
            ['Continue your application', 'Your saved answers are here.'],
          ].map(([a, b], i) => (
            <li>
              <span class="number-circle">{i + 1}</span>
              <span>
                <strong>{a}</strong>
                <br />
                <span class="small muted">{b}</span>
              </span>
            </li>
          ))}
        </ol>
      </Card>
      <ProgressCard />
      <NotContactedYet />
      <div class="row">
        <Button onClick={() => go('12-9-resume-welcome-back')}>Continue my application</Button>
        <a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a>
      </div>
    </>
  )
}
function NotContactedYet() {
  const _App13 = useApp()
  return (
    <Alert>
      We haven’t contacted Luc Gagnon yet. We’ll only email{' '}
      {pronounsOf(_App13.state.people.find((person) => person.id === 'luc')).object} after you submit the application.
    </Alert>
  )
}
function ProgressCard() {
  const id = useId()
  const _App14 = useApp()
  return (
    <Card>
      <span id={`${id}-kind`} class="muted">
        Business account application
      </span>
      <div class="row-between">
        <h2 id={`${id}-name`}>{_App14.state.legalName}</h2>
        <Badge tone="warning">Application in progress</Badge>
      </div>
      <div
        class="file-progress"
        role="progressbar"
        aria-labelledby={`${id}-kind ${id}-name`}
        aria-valuenow={29}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          style={
            {
              '--progress': 0.29,
            } as import('@solidjs/web').JSX.CSSProperties
          }
        />
      </div>
      <p class="small muted">
        Last saved today at 10:47 · Kept until {formatDate(addDays(APPLICATION_KEPT_DAYS), _App14.dateLanguage)}
      </p>
    </Card>
  )
}
export function ConsentForm() {
  const _App3 = useApp()
  const { set, go } = _App3
  const checks = () => boolArray(_App3.state.data.signerConsents, 3)
  const [attempted, setAttempted] = useState(false)
  const update = (index: number, value: boolean) =>
    set(
      'signerConsents',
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
  const cards: ConsentCard[] = [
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
  const missing = () =>
    checks()
      .map((check, index) => (!check ? index : -1))
      .filter((index) => index >= 0)
  const next = () => {
    setAttempted(true)
    if (missing().length) return
    go('11-5-signer-personal-info')
  }
  return (
    <>
      {attempted() && missing().length > 0 && (
        <ErrorSummary
          title="Check all three boxes to continue"
          items={missing().map((index) => ({
            id: `consent-${index}`,
            label: cards[index].title,
          }))}
        />
      )}
      <PageHeader
        eyebrow="Step 1 of 4"
        title="Before you share your information"
        lead="As a signer for Boulangerie Laval inc., we need your consent on how we collect, use and verify your personal information."
      />
      <div
        class="stack"
        style={{
          gap: '16px',
        }}
      >
        {cards.map((card, index) => (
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
                <span class="small muted">Read before you agree</span>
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
        You need to agree to all three to sign online. If you’d rather not, an advisor can help you sign in person.{' '}
        <LinkButton onClick={() => go('02-3-assistance')}>Contact an advisor</LinkButton>
      </Alert>
      <div class="action-bar">
        <Button variant="secondary" onClick={() => go('11-3-signer-overview')}>
          Back
        </Button>
        <div class="action-group">
          <Button
            onClick={next}
            data-agent-confirm="Gives the signer’s consent to the privacy terms and identity checks"
          >
            Agree and continue
          </Button>
        </div>
      </div>
    </>
  )
}
