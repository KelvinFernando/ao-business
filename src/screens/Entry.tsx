import { useEffect, useState } from 'react'
import { Button as UiButton } from '@ui-sdk/react/button'
import { CalendarDays, ChevronRight, Copy, CreditCard, FileText, Info, ListChecks, LockKeyhole, MapPin, Mail, Pencil, Phone, UserRound } from 'lucide-react'
import { ActionBar, Alert, Badge, Button, Card, Checkbox, ErrorSummary, Field, LinkButton, OtpInput, YesNo } from '../components/ui'
import { chosenPackage, personMaskedPhone, text, useApp } from '../state/AppState'
import { PageHeader } from './shared'
import { ADVISOR_HOURS, APPLICATION_TIME, CHANGE_MOBILE_INLINE, CODE_EXPIRY_MINUTES, MAX_OWNERS, PACKAGE_PRICES, PHONE_WAIT_MINUTES } from '../config/placeholders'

const packageLabel = (id: ReturnType<typeof chosenPackage>) => id === 'hybrid' ? 'Hybrid Package' : id === 'premium' ? 'Premium Package' : 'Digital Package'

/* SCREEN 1 — Awareness. Answers “What am I about to do, and am I ready to start?”
   Shows the package the applicant came in with (no separate confirmation screen).
   No section breakdown and no per-section times: the Application Overview covers those. */
export function StartScreen() {
  const { go, state } = useApp()
  const pkg = chosenPackage(state)
  const ready: [React.ReactNode, string, string][] = [
    [<UserRound size={24}/>, 'You need to be an owner of the business', 'You’ll also need to be able to sign for it. You can add the other owners in the application.'],
    [<ListChecks size={24}/>, 'First, we’ll check that you can apply online', 'Starting doesn’t mean your business qualifies. If online isn’t the right fit, an advisor can open the account with you.'],
    [<FileText size={24}/>, 'You may need business documents', 'Depending on your business, we may ask for documents like your registration. We’ll tell you which ones in the application.'],
  ]
  return <>
    <PageHeader eyebrow="Business banking" title="Open a business account online" lead={`It takes ${APPLICATION_TIME}, and you can save and come back.`}/>
    <Card className="start-ready">
      <div className="selected-product"><p className="selected-product-label">You’re applying for</p><div className="selected-product-row"><span className="selected-product-icon"><CreditCard size={24} strokeWidth={1.8}/></span><div className="selected-product-copy"><p>Business chequing account</p><h2>{packageLabel(pkg)}</h2><p>{PACKAGE_PRICES[pkg]}/month{pkg === 'digital' ? ' · $0 with the eligible business credit card¹' : ''}</p></div><a className="link selected-product-change" href="https://www.nbc.ca/en/business/accounts.html"><Pencil size={16}/>Change</a></div></div>
      <h2>Before you start</h2>
      <ul className="ready-items">{ready.map(([icon, title, body]) => <li key={title}><span className="ready-icon" aria-hidden="true">{icon}</span><div><strong>{title}</strong><p className="small muted">{body}</p></div></li>)}</ul>
      <div className="start-actions"><Button onClick={() => go('02-1-prequal')}>Start my application</Button></div>
    </Card>
    <Card><div className="start-application-copy"><h2>Already started?</h2><p>Pick up where you left off. We’ll send a code to the mobile phone you used on your application.</p></div><Button variant="secondary" style={{ alignSelf: 'flex-start' }} onClick={() => go('12-9-resume-welcome-back')}>Continue my application</Button></Card>
    <div className="signer-invitation"><Alert icon={<Mail size={24}/>} title="Were you asked to sign for a business?">You don’t need to start a new application. Use the link in the email we sent you.</Alert></div>
  </>
}

/* SCREEN 3 — Pre-qualification. Answers one question: “Can you continue with this digital application?”
   Only eligibility gates. MVP assumption: answers are not retained, so nothing here pre-fills the application. */
type Gate = { key: string; question: string; help?: string; pass: 'Yes' | 'No' }
const prequalGroups: { title: string; gates: Gate[] }[] = [
  { title: 'Your business', gates: [
    { key: 'supportedStructure', question: 'Is the business a sole proprietorship, a partnership or a corporation?', help: 'Select “No” for a non-profit, trust, co-operative or another structure.', pass: 'Yes' },
    { key: 'registeredInCanada', question: 'Is the business registered and operating in Canada?', pass: 'Yes' },
  ] },
  { title: 'Owners and signers', gates: [
    { key: 'applicantIsOwnerSigner', question: 'Are you an owner of the business, with authority to sign for it?', pass: 'Yes' },
    { key: 'ownersMax4', question: `Does the business have ${MAX_OWNERS} owners or fewer, including you?`, pass: 'Yes' },
    { key: 'signersAllOwners', question: 'Is everyone who will sign for the account also an owner?', help: 'Not every owner has to sign.', pass: 'Yes' },
    { key: 'ownersAllIndividuals', question: 'Are all the owners people, rather than another business or a trust?', pass: 'Yes' },
    { key: 'all18', question: 'Are all the owners at least 18 years old?', pass: 'Yes' },
    { key: 'allInCanada', question: 'Do all the owners live in Canada?', pass: 'Yes' },
  ] },
  { title: 'How the account will be used', gates: [
    { key: 'onBehalf', question: 'Will the account be used on behalf of another person or business?', help: 'Select “Yes” if the transactions are mainly for someone other than your business.', pass: 'No' },
  ] },
]
const allGates = prequalGroups.flatMap((group) => group.gates)

export function PrequalScreen() {
  const { state, set, go } = useApp()
  const [attempted, setAttempted] = useState(false)
  const unanswered = allGates.filter(({ key }) => !text(state.data[key]))
  const next = () => {
    setAttempted(true)
    if (unanswered.length) return
    if (text(state.data.applicantIsOwnerSigner) !== 'Yes') return go('02-4-not-supported')
    if (allGates.some((gate) => text(state.data[gate.key]) !== gate.pass)) return go('02-3-assistance')
    go('02-5-about-you')
  }
  return <>
    {attempted && unanswered.length > 0 && <ErrorSummary title="Answer all the questions to continue." items={unanswered.map(({ key, question }) => ({ id: key, label: question }))}/>}
    <PageHeader eyebrow="Check you can apply" title="Can you apply online?" lead="Answer these questions to check that your business can open an account online. We don’t keep your answers. You’ll give your business details in the application."/>
    <div className="question-cards">
      {prequalGroups.map((group) => <Card key={group.title} className="question-card" title={group.title}>{group.gates.map(({ key, question, help }) => <div className="question-row" key={key} id={key}><div className="question-copy"><p className="question">{question}</p>{help && <p className="helper">{help}</p>}</div><div className="answer-slot"><YesNo compact name={key} label={question} value={text(state.data[key])} onChange={(value) => set(key, value)} error={attempted && !text(state.data[key]) ? 'Select an answer.' : undefined}/></div></div>)}</Card>)}
      <ActionBar back="02-0-start" onContinue={next}/>
    </div>
  </>
}

/* SCREEN 4 — Not eligible. Stops the digital route and points to an advisor.
   No “Change my answers”: it would make the eligibility rules easy to game. */
export function AssistanceScreen() {
  const { showToast } = useApp()
  return <>
    <PageHeader title="Let’s open your account with an advisor" lead="Based on your answers, you can’t open this account online. An advisor can open it with you, by phone, by video or in a branch."/>
    <div className="stack-sm">{([[<CalendarDays/>, 'Book a meeting with an advisor', 'Pick a time that works for you.', 'Recommended'], [<Phone/>, 'Call us at 1 888 XXX-XXXX', `Monday to Friday, ${ADVISOR_HOURS} (Eastern time). Average wait ${PHONE_WAIT_MINUTES} minutes.`, ''], [<MapPin/>, 'Find a branch near you', 'Walk in or call ahead to meet a business advisor.', '']] as const).map(([icon, title, body, badge]) => <UiButton key={title} className={`card compact advisor-option ${badge ? 'recommended' : ''}`} onClick={() => showToast(`Opens ${title.toLowerCase()}`)}><span className="icon-circle">{icon}</span><div className="grow"><div className="row"><strong>{title}</strong>{badge && <Badge tone="tint">{badge}</Badge>}</div><p className="small muted">{body}</p></div><ChevronRight color="var(--color-primary)"/></UiButton>)}</div>
    <Card className="bordered assistance-prepare"><strong>To make your meeting faster, have these ready</strong><p>• Your business registration documents</p><p>• Names of the owners and the people who will sign</p><p>• Valid photo ID for each person who will sign</p></Card>
    <a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a>
  </>
}

export function NotSupportedScreen() {
  const { showToast } = useApp(); const [copied, setCopied] = useState(false)
  return <>
    <PageHeader title="An owner with signing authority needs to apply" lead="To protect the business, only an owner who can sign for it can open an account online."/>
    <Badge><Info size={14}/>Based on your answer: you’re not an owner with signing authority</Badge>
    <Card title="Send this page to someone who can apply" className="send-page-card"><div className="application-link-row"><Field label="Application link" value="nbc.ca/business/open-account" readOnly onChange={() => {}} width="full"/><Button variant="secondary" className="fixed" onClick={() => { navigator.clipboard?.writeText('https://nbc.ca/business/open-account'); setCopied(true); showToast('Link copied') }}><Copy size={20}/>{copied ? 'Copied' : 'Copy link'}</Button></div></Card>
    <UiButton className="card compact advisor-option" onClick={() => showToast('Opens advisor booking')}><span className="icon-circle grey"><Phone/></span><div className="grow"><strong>Not sure who has signing authority?</strong><p className="small muted">An advisor can help you figure it out. Call 1 888 XXX-XXXX or book a meeting.</p></div><ChevronRight/></UiButton>
    <a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a>
  </>
}

/* SCREENS 5–7 — The standalone “Good news” screen is gone. Its message opens Tell us about you,
   and the consent items live on the same page: two required, marketing clearly optional. */
export function AboutYouScreen() {
  const { state, set, go } = useApp(); const [attempted, setAttempted] = useState(false)
  const errors: Record<string, string> = {}
  if (!text(state.data.firstName).trim()) errors.firstName = 'Enter your first name.'
  if (!text(state.data.lastName).trim()) errors.lastName = 'Enter your last name.'
  if (!/^\S+@\S+\.\S+$/.test(text(state.data.email))) errors.email = 'Enter an email address like name@example.com.'
  if (text(state.data.mobile).replace(/\D/g, '').length !== 10) errors.mobile = 'Enter a 10-digit mobile phone number.'
  if (state.data.privacyConsent !== true) errors.privacyConsent = 'Check this box to continue.'
  if (state.data.verificationConsent !== true) errors.verificationConsent = 'Check this box to continue.'
  const summaryLabels: Record<string, string> = { privacyConsent: 'Agree to the privacy policy', verificationConsent: 'Agree to verification with third parties' }
  return <>
    {attempted && Object.keys(errors).length > 0 && <ErrorSummary title="There’s information to fix" items={Object.entries(errors).map(([id, label]) => ({ id, label: summaryLabels[id] ?? label }))}/>}
    <div className="qualified-banner" role="status"><Alert tone="success" title="Good news, you can apply online">Let’s start your application.</Alert></div>
    <PageHeader title="Tell us about you" lead="We’ll use this to start your application and keep it secure."/>
    <Card className="about-you-fields">
      <div className="name-group"><div className="form-row"><Field id="firstName" label="First name" autoComplete="given-name" value={text(state.data.firstName)} onChange={(v) => set('firstName', v)} error={attempted ? errors.firstName : undefined}/><Field id="lastName" label="Last name" autoComplete="family-name" value={text(state.data.lastName)} onChange={(v) => set('lastName', v)} error={attempted ? errors.lastName : undefined}/></div><p className="helper">Enter your name as it appears on your government-issued ID.</p></div>
      <Field id="email" label="Email" type="email" autoComplete="email" value={text(state.data.email)} onChange={(v) => set('email', v)} helper="We’ll send updates about your application here." helperPosition="after" width="full" error={attempted ? errors.email : undefined}/>
      <Field id="mobile" label="Mobile phone number" type="tel" prefix="+1" inputMode="tel" autoComplete="tel-national" value={text(state.data.mobile)} onChange={(v) => set('mobile', v)} helper="It must be able to receive text messages. Next, we’ll text you a code to verify it." helperPosition="after" width="full" error={attempted ? errors.mobile : undefined}/>
    </Card>
    <section className="consent-section" aria-labelledby="consent-heading">
      <div className="consent-intro"><h2 id="consent-heading">Your consent</h2><p className="small muted">You’ll read and sign the account agreement at the end.</p></div>
      <Card className="compact consent-item">
        <h3>How we use your information</h3>
        <p className="small">We collect information about you, your business and the people who own it. We use it to open and manage the account and to meet our legal obligations.</p>
        <a className="small" href="about:blank" target="_blank" rel="noopener">Read the privacy policy (opens in a new tab)</a>
        <div className="panel legal-placeholder"><strong className="xsmall text-warning">LEGAL-APPROVED COPY REQUIRED</strong><p className="small">{'{Full privacy consent text: purposes, sharing with service providers, retention, how to withdraw consent.}'}</p></div>
        <Checkbox id="privacyConsent" checked={state.data.privacyConsent === true} onChange={(v) => set('privacyConsent', v)} label="I’ve read the privacy policy and I agree that National Bank can collect and use my information as described." error={attempted ? errors.privacyConsent : undefined}/>
      </Card>
      <Card className="compact consent-item">
        <h3>Verifying your information</h3>
        <p className="small">To confirm who you are and that your business exists, we check your information with trusted third parties, like identity verification providers, credit bureaus and business registries. This won’t affect your credit score.</p>
        <div className="panel legal-placeholder"><strong className="xsmall text-warning">LEGAL-APPROVED COPY REQUIRED</strong><p className="small">{'{Third-party verification wording: provider names, soft vs. hard inquiry, biometric consent, retention.}'}</p></div>
        <Checkbox id="verificationConsent" checked={state.data.verificationConsent === true} onChange={(v) => set('verificationConsent', v)} label="I authorize National Bank to verify my information with these third parties." error={attempted ? errors.verificationConsent : undefined}/>
      </Card>
      <Card className="compact consent-item optional">
        <h3>Offers and news <span className="optional-label">(optional)</span></h3>
        <Checkbox id="marketingConsent" checked={state.data.marketingConsent === true} onChange={(v) => set('marketingConsent', v)} label="Send me offers and news about National Bank products by email." helper="This doesn’t affect your application. You can change it at any time."/>
      </Card>
    </section>
    <ActionBar back="02-1-prequal" onContinue={() => { setAttempted(true); if (!Object.keys(errors).length) go('02-6-verify-phone') }}/>
  </>
}

/* SCREEN 8 — Mobile verification. A thin DAO shell around the Okta component.
   Okta dependency: whether the number can be edited here, and where editing sends the applicant, is unconfirmed. */
export function PhoneScreen({ wrong = false, signer = false }: { wrong?: boolean; signer?: boolean }) {
  const { state, set, go, showToast, setSection } = useApp(); const [attempted, setAttempted] = useState(false); const [seconds, setSeconds] = useState(wrong || signer ? 0 : 30); const [editingMobile, setEditingMobile] = useState(false); const [mobileDraft, setMobileDraft] = useState(text(state.data.mobile)); const [mobileError, setMobileError] = useState<string>()
  const maskedMobile = `(•••) •••-${text(state.data.mobile).replace(/\D/g, '').slice(-4)}`
  const key = signer ? 'signerCode' : 'phoneCode'; const value = text(state.data[key], wrong && !signer ? '381904' : '123456')
  const sendToNewMobile = () => { if (mobileDraft.replace(/\D/g, '').length !== 10) return setMobileError('Enter a 10-digit mobile phone number.'); setMobileError(undefined); set('mobile', mobileDraft); set(key, ''); setSeconds(30); setEditingMobile(false); showToast('A new code was sent') }
  useEffect(() => { set(key, wrong && !signer ? '381904' : '123456') }, [key, set, signer, wrong])
  useEffect(() => { if (seconds <= 0) return; const timer = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(timer) }, [seconds])
  const error = (wrong || attempted) && value !== '123456' ? value.length !== 6 && !wrong ? 'Enter the 6-digit code.' : 'That code doesn’t match. Check the text message and try again.' : undefined
  const confirm = () => {
    setAttempted(true)
    if (value.length !== 6) return
    if (value === '381904' && !signer) return go('02-7-verify-phone-wrong-code', 'wrong')
    if (value !== '123456') return
    if (signer) return go('11-3-signer-overview')
    setSection('before', { status: 'complete' })
    go('01-0-overview')
  }
  const resend = <>{seconds > 0 ? <span className="muted" aria-live="polite">Send a new code in 0:{String(seconds).padStart(2, '0')}</span> : <LinkButton onClick={() => { setSeconds(30); set(key, ''); if (wrong) go(signer ? '11-2-verify-code' : '02-6-verify-phone'); showToast('A new code was sent') }}>Didn’t get it? Send a new code</LinkButton>}</>

  if (signer) return <><PageHeader eyebrow="Invited by Marie Tremblay for Boulangerie Laval inc." title="Confirm it’s you" lead={`We texted a 6-digit code to your mobile number ending in ${personMaskedPhone(state, 'luc')}, the number Marie Tremblay gave us for you.`}/><Field label="Your email" value="l••@boulangerielaval.ca" readOnly onChange={() => {}} helper="This is the email Marie used to invite you. It can’t be changed here." helperPosition="after" width="full" trailing={<LockKeyhole size={18}/>}/><Card><div className="otp-group"><OtpInput value={value} onChange={(v) => set(key, v)} error={error}/><p className="helper">The code expires in {CODE_EXPIRY_MINUTES} minutes.</p></div><div className="row"><Button onClick={confirm}>Confirm</Button>{resend}</div></Card><Alert title="Not your mobile number?">For your security, it can’t be changed here. Ask Marie Tremblay to update it in the application, or call us at 1 888 XXX-XXXX.</Alert><Card title="How we protect your personal information" className="signer-privacy">We collect and use your personal information to confirm your identity, process this application and meet our legal obligations, such as anti-money laundering rules. We may check it with identity verification providers. We keep it confidential and don’t share it with the other people on this application.<a href="about:blank" target="_blank" rel="noopener">Read our privacy policy</a></Card></>

  return <>
    <PageHeader title="Verify your mobile number" lead={<>We sent a 6-digit verification code to {maskedMobile}.</>}/>
    <section className="okta-slot" aria-label="Verification code">
      <p className="conditional-label">Okta verification component · placeholder</p>
      {CHANGE_MOBILE_INLINE && editingMobile
        ? <div className="change-mobile"><Field id="changeMobile" label="Mobile phone number" type="tel" prefix="+1" inputMode="tel" autoComplete="tel-national" value={mobileDraft} onChange={setMobileDraft} helper="It must be able to receive text messages." helperPosition="after" width="w320" error={mobileError}/><div className="row"><Button variant="secondary" onClick={sendToNewMobile}>Send a new code</Button><LinkButton onClick={() => { setEditingMobile(false); setMobileDraft(text(state.data.mobile)); setMobileError(undefined) }}>Cancel</LinkButton></div></div>
        : <><div className="otp-group"><OtpInput value={value} onChange={(v) => set(key, v)} error={error}/><p className="helper">The code expires in {CODE_EXPIRY_MINUTES} minutes.</p></div><div className="row"><Button onClick={confirm}>Verify</Button>{resend}</div><p className="small">Wrong number? <LinkButton onClick={() => CHANGE_MOBILE_INLINE ? setEditingMobile(true) : go('02-5-about-you')}>Change it</LinkButton></p></>}
    </section>
    {wrong && <div className="support-path"><Phone size={20}/><div><strong>Still not working?</strong><p>An advisor can confirm it’s you and help you continue. Call 1 888 XXX-XXXX, Monday to Friday, {ADVISOR_HOURS} (Eastern time).</p></div></div>}
  </>
}
