import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button as UiButton } from '@ui-sdk/react/button'
import { CalendarDays, Check, ChevronRight, Copy, CreditCard, FileText, IdCard, Info, LockKeyhole, MapPin, Mail, Pencil, Phone, UserRound, UsersRound } from 'lucide-react'
import { ActionBar, Alert, Badge, Button, Card, Checkbox, ErrorSummary, Field, LinkButton, OtpInput, YesNo } from '../components/ui'
import { chosenPackage, isIdentityLocked, personMaskedPhone, text, useApp } from '../state/AppState'
import { BEFORE_LABEL } from '../flow/sections'
import { PackageSelector, PageHeader } from './shared'
import { ADVISOR_HOURS, APPLICATION_TIME, CHANGE_MOBILE_INLINE, CODE_EXPIRY_MINUTES, MAX_OWNERS, PACKAGE_NAMES, PACKAGE_PRICES, PHONE_WAIT_MINUTES } from '../config/placeholders'

/* SCREEN 1 — Awareness. Answers “What am I about to do, and am I ready to start?”
   Shows the package the applicant came in with (no separate confirmation screen).
   No section breakdown and no per-section times: the Application Overview covers those. */
export function StartScreen() {
  const { go, state } = useApp()
  const pkg = chosenPackage(state)
  const needs: [React.ReactNode, string, string][] = [
    [<UserRound key="owner" size={24} strokeWidth={1.8}/>, 'Be an owner of the business', 'You’ll also need to be able to sign for it. You can add the other owners in the application.'],
    [<IdCard key="photo-id" size={24} strokeWidth={1.8}/>, 'Canadian photo ID', 'A piece of unexpired Canadian photo ID, like your driver’s licence or passport.'],
    [<FileText key="registration" size={24} strokeWidth={1.8}/>, 'Business number and registration documents', 'Your business number (BN) and the documents that show your business is registered.'],
    [<MapPin key="neq" size={24} strokeWidth={1.8}/>, 'Quebec Enterprise Number (NEQ)', 'Only if your business is registered in Quebec.'],
    [<UsersRound key="contacts" size={24} strokeWidth={1.8}/>, 'Contact details for other owners and signers', 'The names, email addresses, and mobile numbers of all other owners and signers.'],
  ]
  return <>
    <PageHeader title="Open a business account" lead={<>It’ll take {APPLICATION_TIME}. You can save your application and finish it anytime.</>}/>
    <Card className="start-card">
      <div className="selected-product"><h2 className="selected-product-label">You’re applying for</h2><div className="selected-product-row"><span className="selected-product-icon" aria-hidden="true"><CreditCard size={24} strokeWidth={1.8}/></span><div className="selected-product-copy"><p>Business chequing account</p><h3>{PACKAGE_NAMES[pkg]}</h3><p>{PACKAGE_PRICES[pkg]}/month{pkg === 'digital' ? ' · $0 with the eligible business credit card¹' : ''}</p></div><a className="link selected-product-change" href="https://www.nbc.ca/en/business/accounts.html"><Pencil size={16} aria-hidden="true"/>Change</a></div></div>
      <div className="start-block"><h2>What you’ll need</h2><ul className="ready-items">{needs.map(([icon, title, body]) => <li key={title}><span className="ready-icon" aria-hidden="true">{icon}</span><div><strong>{title}</strong><p className="small muted">{body}</p></div></li>)}</ul></div>
      <div className="start-actions"><Button onClick={() => go('02-1-prequal')}>Start application</Button></div>
    </Card>
    <Card className="start-card"><div className="start-block"><h2>Need to finish an application?</h2><p>We’ll text a code to the mobile number you applied with, and you’ll enter it to verify your identity and continue your application.</p></div><div className="start-actions"><Button variant="secondary" onClick={() => go('12-9-resume-welcome-back')}>Continue application</Button></div></Card>
    <div className="signer-invitation"><Alert icon={<Mail size={24}/>} title="Were you asked to sign for a business?">You don’t need to start a new application. Use the link in the email we sent you.</Alert></div>
  </>
}

export function PackageScreen() {
  const { go, state } = useApp()
  const name = PACKAGE_NAMES[state.startingPackage]
  return <>
    <PageHeader eyebrow="Business banking" title="Choose your package" lead="Every package includes a business chequing account. You can change your package before you submit your application."/>
    <div className="package-choice">
      <div className="package-choice-main"><h2>Transaction package</h2><PackageSelector/></div>
      <p className="xsmall muted">Conditions apply to features marked with a number or asterisk. See full package details and footnotes on nbc.ca. Fees are monthly and subject to change.</p>
      <ActionBar back="02-0-start" continueLabel={`Continue with ${name}`} onContinue={() => go('02-0-start')}/>
    </div>
  </>
}

/* SCREEN 3 — Pre-qualification. Answers one question: “Can you continue with this digital application?”
   Only eligibility gates. MVP assumption: answers are not retained, so nothing here pre-fills the application. */
type Gate = { key: string; question: string; help?: string; pass: 'Yes' | 'No' }
const ownershipStatements = [
  'The business is a sole proprietorship, partnership or corporation (not a non-profit, trust or co-operative)',
  'The business’s head office is in Canada',
  `All owners are individuals (not another business, trust or organization), with ${MAX_OWNERS} owners or fewer including you`,
  'All owners are residents of Canada and at least 18 years old',
]
const OWNERSHIP_KEY = 'businessOwnershipConfirmed'
const OWNERSHIP_LABEL = 'Confirm all of these apply to your business'
const prequalGroups: { title: string; gates: Gate[] }[] = [
  { title: 'Who can manage the bank account', gates: [
    { key: 'applicantIsOwnerSigner', question: 'Are you an owner of the business, with authority to sign for it?', pass: 'Yes' },
    { key: 'signersAllOwners', question: 'Are all signers also owners?', help: 'A signer is a person authorized to carry out banking tasks for the business. Not every owner has to sign.', pass: 'Yes' },
  ] },
  { title: 'How the account will be used', gates: [
    { key: 'onBehalf', question: 'Will the account be used for a third party?', help: 'Select “Yes” if the account will be used on behalf of a person or business other than the business applying for the account.', pass: 'No' },
    { key: 'usedForTrust', question: 'Will the account be used for a trust?', help: 'Select “Yes” if the account will hold money in trust for someone else, even if your business itself isn’t a trust.', pass: 'No' },
  ] },
]
const allGates = prequalGroups.flatMap((group) => group.gates)

export function PrequalScreen() {
  const { state, set, go } = useApp()
  const [attempted, setAttempted] = useState(false)
  const ownershipValue = text(state.data[OWNERSHIP_KEY])
  const unanswered = [
    ...(!ownershipValue ? [{ id: OWNERSHIP_KEY, label: OWNERSHIP_LABEL }] : []),
    ...allGates.filter(({ key }) => !text(state.data[key])).map(({ key, question }) => ({ id: key, label: question })),
  ]
  const next = () => {
    setAttempted(true)
    if (unanswered.length) return
    if (text(state.data.applicantIsOwnerSigner) !== 'Yes') return go('02-4-not-supported')
    if (ownershipValue !== 'Yes' || allGates.some((gate) => text(state.data[gate.key]) !== gate.pass)) return go('02-3-assistance')
    go('02-5-about-you')
  }
  return <>
    {attempted && unanswered.length > 0 && <ErrorSummary title="Answer all the questions to continue." items={unanswered}/>}
    <PageHeader eyebrow="Eligibility check · Step 1 of 3" title="Tell us about your business" lead="We’ll use your answers to make sure you can apply for an account online. We don’t keep your answers. You’ll give your business details in the application."/>
    <div className="question-cards">
      <Card id={OWNERSHIP_KEY} className="question-card prequal-confirm-card" title="How the business is owned and operated">
        <div className="question-copy prequal-confirm-copy">
          <p className="question">{OWNERSHIP_LABEL}</p>
          <ul className="entry-list prequal-confirm-list">
            {ownershipStatements.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
        <YesNo
          name={OWNERSHIP_KEY}
          label={OWNERSHIP_LABEL}
          value={ownershipValue}
          onChange={(value) => set(OWNERSHIP_KEY, value)}
          options={[
            { value: 'Yes', label: 'Yes, all of these apply' },
            { value: 'No', label: 'No, one or more doesn’t apply' },
          ]}
          className="prequal-confirm-choices"
          error={attempted && !ownershipValue ? 'Select an answer.' : undefined}
        />
      </Card>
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
    <PageHeader title="Let’s open your account together" lead="Based on your answers, you can’t open this account online. An advisor can open it with you, by phone, by video or in a branch."/>
    <div className="stack-sm">{([[<CalendarDays key="meeting"/>, 'Book a meeting with an advisor', 'By phone, video or in a branch — pick a time that works for you.', 'Recommended'], [<Phone key="call"/>, 'Call us at 1 888 XXX-XXXX', `Monday to Friday, ${ADVISOR_HOURS} (Eastern time). Average wait ${PHONE_WAIT_MINUTES} minutes.`, ''], [<MapPin key="branch"/>, 'Find a branch near you', 'Walk in or call ahead to meet a business advisor.', '']] as const).map(([icon, title, body, badge]) => <UiButton key={title} className={`card compact advisor-option ${badge ? 'recommended' : ''}`} onClick={() => showToast(`Opens ${title.toLowerCase()}`)}><span className="icon-circle">{icon}</span><div className="grow"><div className="row"><strong>{title}</strong>{badge && <Badge tone="tint">{badge}</Badge>}</div><p className="small muted">{body}</p></div><ChevronRight color="var(--color-primary)"/></UiButton>)}</div>
    <Card className="bordered assistance-prepare"><h2>What you’ll need to open your account</h2><ul className="entry-list"><li>A piece of unexpired Canadian photo ID, like your driver’s licence or passport</li><li>Your business number (BN) and incorporation documents</li><li>If your business is registered in Quebec: your Quebec Enterprise Number (NEQ) is also needed</li><li>The names, email addresses, and mobile numbers of all other owners and signers</li></ul></Card>
    <a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a>
  </>
}

export function NotSupportedScreen() {
  const { showToast } = useApp(); const [copied, setCopied] = useState(false)
  /* The check stands in for the copy icon for 2s, then the button returns to rest. */
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])
  return <>
    <PageHeader title="An authorized signer needs to apply" lead="To protect the business, only an owner who can sign for it can open an account online."/>
    <Badge><Info size={14}/>Based on your answer: you’re not an owner with signing authority</Badge>
    <Card title="Send this page to someone who can sign" subtitle="They can start the application and add you later if needed." className="send-page-card"><div className="application-link-row"><Field label="Application link" value="nbc.ca/business/open-account" readOnly onChange={() => {}} width="full"/><Button variant="secondary" className="fixed" onClick={() => { navigator.clipboard?.writeText('https://nbc.ca/business/open-account'); setCopied(true); showToast('Link copied') }}><span className="copy-icon-swap" data-copied={copied || undefined} aria-hidden="true"><Copy size={20}/><Check size={20}/></span>{copied ? 'Copied' : 'Copy link'}</Button></div></Card>
    <UiButton className="card compact advisor-option" onClick={() => showToast('Opens advisor booking')}><span className="icon-circle grey"><Phone/></span><div className="grow"><strong>Not sure who has signing authority?</strong><p className="small muted">An advisor can help you figure it out. Call 1 888 XXX-XXXX or book a meeting.</p></div><ChevronRight/></UiButton>
    <a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a>
  </>
}

/* SCREENS 5–7 — The standalone “Good news” screen is gone. Its message opens Tell us about you,
   and the consent items live on the same page: two required, marketing clearly optional. */
export function AboutYouScreen() {
  const { state, set, go, setOverlay } = useApp(); const [attempted, setAttempted] = useState(false)
  const location = useLocation()
  const editing = new URLSearchParams(location.search).get('v') === 'edit'
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo ?? '01-0-overview'
  const idLocked = editing && isIdentityLocked(state)
  const errors: Record<string, string> = {}
  if (!idLocked && !text(state.data.firstName).trim()) errors.firstName = 'Enter your first name.'
  if (!idLocked && !text(state.data.lastName).trim()) errors.lastName = 'Enter your last name.'
  if (!/^\S+@\S+\.\S+$/.test(text(state.data.email))) errors.email = 'Enter a valid email address.'
  if (!editing && text(state.data.mobile).replace(/\D/g, '').length !== 10) errors.mobile = 'Enter a valid 10-digit mobile phone number.'
  if (!editing && state.data.privacyConsent !== true) errors.privacyPolicyAgreed = 'Check the box to continue.'
  if (!editing && state.data.verificationConsent !== true) errors.verificationConsent = 'Check the box to continue.'
  const summaryLabels: Record<string, string> = { privacyPolicyAgreed: 'Agree to National Bank’s Privacy Policy', verificationConsent: 'Agree to third-party information verification' }
  const submit = () => {
    setAttempted(true)
    if (Object.keys(errors).length) return
    go(editing ? returnTo : '02-6-verify-phone')
  }
  return <>
    {attempted && Object.keys(errors).length > 0 && <ErrorSummary title="There’s information to fix" items={Object.entries(errors).map(([id, label]) => ({ id, label: summaryLabels[id] ?? label }))}/>}
    {!editing && <div className="qualified-banner" role="status"><Alert tone="success" title="Good news, you can apply online">Let’s start your application.</Alert></div>}
    <PageHeader
      eyebrow={editing ? BEFORE_LABEL : 'About you · Step 2 of 3'}
      title={editing ? 'Your details' : 'Tell us about you'}
      lead={editing
        ? (idLocked ? 'Your legal name is locked after identity verification. You can still update your email or marketing preference.' : 'Update your name or email address. Your changes update everywhere in this application.')
        : 'We’ll use this to start your application and keep it secure.'}
    />
    <Card className="about-you-fields" title="Your name and contact details">
      <div className="name-group">
        <div className="form-row">
          <Field id="firstName" label="First name" autoComplete="given-name" value={text(state.data.firstName)} onChange={(v) => set('firstName', v)} readOnly={idLocked} trailing={idLocked ? <LockKeyhole size={16} aria-hidden="true"/> : undefined} error={attempted ? errors.firstName : undefined}/>
          <Field id="lastName" label="Last name" autoComplete="family-name" value={text(state.data.lastName)} onChange={(v) => set('lastName', v)} readOnly={idLocked} trailing={idLocked ? <LockKeyhole size={16} aria-hidden="true"/> : undefined} error={attempted ? errors.lastName : undefined}/>
        </div>
        <p className="helper">{idLocked
          ? <>Locked after identity verification. To change your legal name, <LinkButton onClick={() => setOverlay('help')}>contact customer service</LinkButton>.</>
          : 'Enter your name exactly as it appears on your government-issued ID.'}</p>
      </div>
      <Field id="email" label="Email address" type="email" autoComplete="email" value={text(state.data.email)} onChange={(v) => set('email', v)} helper="We’ll use this to keep you informed about your application." helperPosition="after" width="full" error={attempted ? errors.email : undefined}/>
      <Field id="mobile" label="Personal mobile number" type="tel" prefix="+1" inputMode="tel" autoComplete="tel-national" value={text(state.data.mobile)} onChange={(v) => set('mobile', v)} readOnly={editing} trailing={editing ? <Badge tone="success"><Check size={14} aria-hidden="true"/>Verified</Badge> : undefined} helper={editing
        ? 'You confirmed this number with a code. To change it, contact us.'
        : <span className="helper-lines"><span>This number must be able to receive text messages. We’ll send you a code now to confirm the number is yours.</span><span>If you leave before finishing your application, we’ll use it to verify your identity when you return.</span></span>} helperPosition="after" width="full" error={attempted ? errors.mobile : undefined}/>
    </Card>
    {!editing && <Card className="consent-card" title="Your consent" subtitle="You’ll read and sign the account agreement at the end.">
      <div className="consent-item">
        <h3>National Bank’s Privacy Policy</h3>
        <p className="small">Protecting your information is important to us. Learn how National Bank collects, uses and protects your personal information, and about your privacy rights, by <a href="about:blank" target="_blank" rel="noopener">reading our Privacy Policy<span className="sr-only"> (opens in a new tab)</span></a>.</p>
        <div className="panel legal-placeholder"><strong className="xsmall text-warning">LEGAL-APPROVED COPY REQUIRED</strong><p className="small">{'{Full privacy consent text: purposes, sharing with service providers, retention, how to withdraw consent.}'}</p></div>
        {/* Avoid id="privacyConsent": EasyList Cookie / Fanboy's Annoyance List hides #privacyConsent with display:none!important. */}
        <Checkbox id="privacyPolicyAgreed" checked={state.data.privacyConsent === true} onChange={(v) => set('privacyConsent', v)} label="I agree to National Bank’s Privacy Policy." error={attempted ? errors.privacyPolicyAgreed : undefined}/>
      </div>
      <div className="consent-item">
        <h3>Third-party information verification</h3>
        <p className="small">To process your application, National Bank will verify the information you’ve provided about yourself and your business by checking business registries and credit bureaus.</p>
        <div className="panel legal-placeholder"><strong className="xsmall text-warning">LEGAL-APPROVED COPY REQUIRED</strong><p className="small">{'{Bureau names, soft vs. hard inquiry, effect on credit score, retention.}'}</p></div>
        <Checkbox id="verificationConsent" checked={state.data.verificationConsent === true} onChange={(v) => set('verificationConsent', v)} label="I agree to National Bank obtaining and using this information to process my application." error={attempted ? errors.verificationConsent : undefined}/>
      </div>
    </Card>}
    <Card className="compact consent-item optional">
      <h3>Marketing communications <span className="optional-label">(optional)</span></h3>
      <p className="small">Get updates about National Bank products, services and offers that may be relevant to you and your business.</p>
      <Checkbox id="marketingConsent" checked={state.data.marketingConsent === true} onChange={(v) => set('marketingConsent', v)} label="I agree to receive personalized offers and promotional communications from National Bank." helper="This doesn’t affect your application. You can change it at any time."/>
    </Card>
    <ActionBar back={editing ? returnTo : '02-1-prequal'} backLabel={editing ? 'Cancel' : 'Back'} continueLabel={editing ? 'Save and return' : 'Continue'} onContinue={submit}/>
  </>
}

/* SCREEN 8 — Mobile verification. A thin DAO shell around the Okta component.
   Okta dependency: whether the number can be edited here, and where editing sends the applicant, is unconfirmed. */
export function PhoneScreen({ wrong = false, signer = false }: { wrong?: boolean; signer?: boolean }) {
  const { state, set, go, showToast, setSection } = useApp(); const [attempted, setAttempted] = useState(false); const [seconds, setSeconds] = useState(wrong || signer ? 0 : 30); const [editingMobile, setEditingMobile] = useState(false); const [mobileDraft, setMobileDraft] = useState(text(state.data.mobile)); const [mobileError, setMobileError] = useState<string>()
  const maskedMobile = `(•••) •••-${text(state.data.mobile).replace(/\D/g, '').slice(-4)}`
  const key = signer ? 'signerCode' : 'phoneCode'; const value = text(state.data[key], wrong && !signer ? '381904' : '123456')
  const sendToNewMobile = () => { if (mobileDraft.replace(/\D/g, '').length !== 10) return setMobileError('Enter a valid 10-digit mobile phone number.'); setMobileError(undefined); set('mobile', mobileDraft); set(key, ''); setSeconds(30); setEditingMobile(false); showToast('A new code was sent') }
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
  const resend = <>{seconds > 0 ? <span className="muted" aria-live="polite">Send a new code in 0:{String(seconds).padStart(2, '0')}</span> : <LinkButton onClick={() => { setSeconds(30); set(key, ''); if (wrong) go(signer ? '11-2-verify-code' : '02-6-verify-phone'); showToast('A new code was sent') }}>{signer ? 'Didn’t get it? Send a new code' : 'Didn’t get it? Resend code'}</LinkButton>}</>

  if (signer) return <><PageHeader eyebrow="Invited by Marie Tremblay for Boulangerie Laval inc." title="Confirm it’s you" lead={`We texted a 6-digit code to your mobile number ending in ${personMaskedPhone(state, 'luc')}, the number Marie Tremblay gave us for you.`}/><Field label="Your email" value="l••@boulangerielaval.ca" readOnly onChange={() => {}} helper="This is the email Marie used to invite you. It can’t be changed here." helperPosition="after" width="full" trailing={<LockKeyhole size={18}/>}/><Card><div className="otp-group"><OtpInput value={value} onChange={(v) => set(key, v)} error={error}/><p className="helper">The code expires in {CODE_EXPIRY_MINUTES} minutes.</p></div><div className="row"><Button onClick={confirm}>Confirm</Button>{resend}</div></Card><Alert title="Not your mobile number?">For your security, it can’t be changed here. Ask Marie Tremblay to update it in the application, or call us at 1 888 XXX-XXXX.</Alert><Card title="How we protect your personal information" className="signer-privacy">We collect and use your personal information to confirm your identity, process this application and meet our legal obligations, such as anti-money laundering rules. We may check it with identity verification providers. We keep it confidential and don’t share it with the other people on this application.<a href="about:blank" target="_blank" rel="noopener">Read our privacy policy</a></Card></>

  return <>
    <PageHeader eyebrow="Verify mobile · Step 3 of 3" title="Confirm your mobile number" lead={<>Enter the 6-digit code we sent to {maskedMobile}.</>}/>
    <section className="okta-slot" aria-label="Verification code">
      <p className="conditional-label">Okta verification component · placeholder</p>
      {CHANGE_MOBILE_INLINE && editingMobile
        ? <div className="change-mobile"><Field id="changeMobile" label="Personal mobile number" type="tel" prefix="+1" inputMode="tel" autoComplete="tel-national" value={mobileDraft} onChange={setMobileDraft} helper="It must be able to receive text messages." helperPosition="after" width="w320" error={mobileError}/><div className="row"><Button variant="secondary" onClick={sendToNewMobile}>Save and send code</Button><LinkButton onClick={() => { setEditingMobile(false); setMobileDraft(text(state.data.mobile)); setMobileError(undefined) }}>Cancel</LinkButton></div></div>
        : <><div className="otp-group"><OtpInput value={value} onChange={(v) => set(key, v)} error={error}/><p className="helper">The code expires in {CODE_EXPIRY_MINUTES} minutes.</p></div><div className="row"><Button onClick={confirm}>Confirm</Button>{resend}</div><p className="small">Wrong number? <LinkButton onClick={() => CHANGE_MOBILE_INLINE ? setEditingMobile(true) : go('02-5-about-you')}>Change it</LinkButton></p></>}
    </section>
    {wrong && <div className="support-path"><Phone size={20}/><div><strong>Still not working?</strong><p>An advisor can confirm it’s you and help you continue. Call 1 888 XXX-XXXX, Monday to Friday, {ADVISOR_HOURS} (Eastern time).</p></div></div>}
  </>
}
