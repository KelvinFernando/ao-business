import { useState, type ReactNode } from 'react'
import { Button as UiButton } from '@ui-sdk/react/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import { Radio, RadioGroup } from '@ui-sdk/react/radio'
import { Check, ChevronDown, ChevronsDownUp, ChevronsUpDown, Download, ExternalLink, FileText, Lock } from 'lucide-react'
import { ActionBar, Alert, Badge, Button, Card, Checkbox, EditLink, ErrorSummary, Field, LinkButton, YesNo } from '../components/ui'
import { array, boolArray, chosenPackage, maskedPhone, ownershipTotal, pronounsOf, text, useApp, type PackageId } from '../state/AppState'
import { registrationsOf } from '../flow/registrations'
import { formatLongDate } from '../components/dates'
import { COMBINED_AGREEMENT_CHECK, PACKAGE_NAMES, PACKAGE_PRICES, PHONE, REVIEW_ROWS_COLLAPSED, REVIEW_TIME, SHORT_SIGNING_STATEMENT, SIGNING_BUTTON_LABELS } from '../config/placeholders'

/** `eyebrowIcon` is only used by the Application overview: its eyebrow carries the rail link's home icon. */
export function PageHeader({ eyebrow, eyebrowIcon, title, lead, children }: { eyebrow?: string; eyebrowIcon?: ReactNode; title: string; lead?: ReactNode; children?: ReactNode }) {
  return <div className="page-heading">{eyebrow && <p className="eyebrow">{eyebrowIcon ? <span className="eyebrow-anchor">{eyebrowIcon}{eyebrow}</span> : eyebrow}</p>}<h1 tabIndex={-1}>{title}</h1>{lead && <div className="lead">{lead}</div>}{children}</div>
}

export function DefinitionGrid({ items }: { items: [ReactNode, ReactNode, boolean?][] }) {
  return <dl className="definition-grid">{items.map(([label,value,full],index) => <div className={`definition ${full ? 'full' : ''}`} key={typeof label === 'string' ? label : index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

export function PackageSelector() {
  const { state, setStartingPackage } = useApp()
  const packages = [
    { id: 'digital' as const, name: PACKAGE_NAMES.digital, fee: PACKAGE_PRICES.digital, sub: '$0/month with the eligible business credit card¹ · Ideal for your online transactions' },
    { id: 'hybrid' as const, name: PACKAGE_NAMES.hybrid, fee: PACKAGE_PRICES.hybrid, sub: '10 digital² or assisted⁶ transactions per month · unlimited cheque deposits · 2 Interac e-Transfer® transactions⁵' },
    { id: 'premium' as const, name: PACKAGE_NAMES.premium, fee: PACKAGE_PRICES.premium, sub: '$0 with a balance of $80,000 or more* · unlimited digital, 100 assisted transactions · unlimited Interac e-Transfer®' },
  ]
  return <Card className="package-list" aria-label="Transaction package">
    <RadioGroup className="package-choice-group" aria-label="Transaction package" value={state.startingPackage} onValueChange={(next) => next && setStartingPackage(next as PackageId)}>
      {packages.map((pkg) => {
        const selected = state.startingPackage === pkg.id
        return <label key={pkg.id} className={`package-row ${selected ? 'selected' : ''}`}>
          <Radio id={`package-${pkg.id}`} value={pkg.id} className="radio-dot"/>
          <div className="package-details">
            <div className="row-between">
              <div className="row wrap"><span className="package-title">{pkg.name}</span></div>
              <span className="package-price">{pkg.fee}/month</span>
            </div>
            <p className="small muted">{pkg.sub}</p>
            {selected && pkg.id === 'digital' && <ul className="check-list small package-features">
              <li><Check size={16} aria-hidden="true"/>Unlimited digital transactions²</li>
              <li><Check size={16} aria-hidden="true"/>Unlimited cheque deposits by ABM, mobile³ and scanner⁴</li>
              <li><Check size={16} aria-hidden="true"/>12 outgoing Interac e-Transfer® transactions⁵</li>
              <li><Check size={16} aria-hidden="true"/>Unlimited batch deposits with Clover, processed next business day⁸</li>
            </ul>}
          </div>
        </label>
      })}
    </RadioGroup>
  </Card>
}

/* 08-2 Your package. The suggested package is the featured card; the other two are compact radio rows.
   All three share one radio group, so choosing never reorders the page. No footnote markers: no footnote text exists. */
const recommendedPackages = {
  digital: { name: PACKAGE_NAMES.digital, fee: PACKAGE_PRICES.digital, line: 'For businesses that bank mostly online.', offer: '$0 with the eligible business credit card', features: ['Unlimited digital transactions', 'Unlimited cheque deposits by ABM, mobile and scanner', '12 outgoing Interac e-Transfer® transactions a month', 'Clover batch deposits'] },
  hybrid: { name: PACKAGE_NAMES.hybrid, fee: PACKAGE_PRICES.hybrid, line: '10 digital or assisted transactions a month. For some in-branch banking.', offer: '', features: ['10 digital or assisted transactions a month', 'Unlimited cheque deposits', '2 Interac e-Transfer® transactions a month'] },
  premium: { name: PACKAGE_NAMES.premium, fee: PACKAGE_PRICES.premium, line: 'Payroll, wires and foreign exchange. $0 with a balance of $80,000 or more.', offer: '', features: [] },
} as const

export function PackageRecommendation({ suggested = 'digital' }: { suggested?: PackageId }) {
  const { state, setPackage } = useApp()
  const chosen = chosenPackage(state)
  const featured = recommendedPackages[suggested]
  const others = (['digital', 'hybrid', 'premium'] as const).filter((id) => id !== suggested)
  const reasons = [
    array(state.data.international).includes('Pay suppliers abroad') ? 'You pay suppliers abroad, and it has lower-cost international payments.' : '',
    array(state.data.projects).includes('Equipment') ? 'You’re planning an equipment purchase, and it pairs with a business credit card.' : '',
  ].filter(Boolean)
  const fitsAnswers = suggested === state.startingPackage
  const showReasons = fitsAnswers && reasons.length > 0
  return <RadioGroup className="package-choice-group" aria-label="Choose a package" value={chosen} onValueChange={(next) => next && setPackage(next as PackageId)}>
    <Card className={`package-feature ${chosen === suggested ? 'selected' : ''}`}>
      <label className="package-feature-head">
        <Radio id={`package-${suggested}`} value={suggested} className="radio-dot"/>
        <span className="package-feature-name"><span className="package-title">{featured.name}</span><span className="small muted">{featured.line}</span></span>
        <Badge tone={fitsAnswers ? 'success' : 'primary'} className="package-feature-badge">{fitsAnswers ? <><Check size={14} aria-hidden="true"/>Fits your answers</> : 'Suggested for you'}</Badge>
      </label>
      <div className="package-feature-price"><span className="package-feature-fee">{featured.fee}/month</span>{featured.offer && <span className="small muted">{featured.offer}</span>}</div>
      <div className={`package-feature-columns ${showReasons ? '' : 'single'}`}>
        {showReasons && <div><h2 className="package-feature-label">Why it fits you</h2><ul className="package-plain-list small">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}
        <div><h2 className="package-feature-label">What you get</h2><ul className="package-plain-list small">{featured.features.map((item) => <li key={item}>{item}</li>)}</ul><LinkButton onClick={() => window.open('about:blank','_blank','noopener')}>Full details and fees</LinkButton></div>
      </div>
    </Card>
    <Card className="package-others" aria-labelledby="package-others-title">
      <div className="package-others-head"><h2 id="package-others-title">Or choose another package</h2><LinkButton onClick={() => window.dispatchEvent(new CustomEvent('dco-compare-packages'))}>Compare all packages</LinkButton></div>
      <div className="package-others-list">{others.map((id) => {
        const pkg = recommendedPackages[id]
        return <label key={id} className={`package-option ${chosen === id ? 'selected' : ''}`}><Radio id={`package-${id}`} value={id} className="radio-dot"/><span className="package-option-copy"><strong>{pkg.name}</strong><span className="small muted">{pkg.line}</span></span><span className="package-option-fee">{pkg.fee}/month</span></label>
      })}</div>
    </Card>
  </RadioGroup>
}

export function ConsentForm({ signer = false }: { signer?: boolean }) {
  const { state, set, go } = useApp()
  const key = signer ? 'signerConsents' : 'consents'
  const checks = boolArray(state.data[key], signer ? 3 : 5)
  const [attempted,setAttempted] = useState(false)
  const update = (index: number,value: boolean) => set(key,checks.map((check,i) => i===index?value:check))
  type ConsentCard = { title: string; body: string; legal?: string; bullets?: string[]; links?: string[]; privacy?: string; check: string }
  const applicant: ConsentCard[] = [
    {title:'How we use your information',body:'We collect information about you, your business, and the people who own and run it. We use it to open and manage the account, verify identities, and meet our legal obligations.',privacy:'Read our privacy policy',legal:'{Full consent text: purposes of collection, sharing with credit bureaus and service providers, retention, how to withdraw consent.}',check:'I agree that National Bank can collect, use and share my information as described.'},
    {title:'Verifying your identity',body:'Later in the application, you’ll take a photo of your ID and a selfie. A trusted partner compares them to confirm it’s really you. We may also check your information with a credit bureau. This won’t affect your credit score.',legal:'{Biometric consent wording, IDV vendor name, credit-bureau check type (soft/hard), retention of images.}',check:'I agree that National Bank can verify my identity this way.'},
    {title:'Receiving documents electronically',body:'We’ll send your agreements, disclosures and account documents by email and online banking instead of by mail.',check:'I agree to receive documents electronically.'},
    {title:'Checks we’ll do',body:'To confirm the business and the people behind it, we’ll check:',bullets:['the business registry, to confirm the business exists and who runs it','your personal credit file, with a credit bureau','the business’s credit file, with a business credit bureau'],legal:'{Bureau names, soft vs. hard inquiry, effect on credit score, retention.}',check:'I authorize National Bank to do these checks.'},
    {title:'Agreements that apply',body:'Each link opens in a new tab. You’ll sign the final agreement at the end.',links:['Business Account and Banking Services Agreement','Privacy Policy','Fee Guide for business services'],check:'I confirm I’ve read these documents and I’m authorized to apply for the business.'},
  ]
  const signerCards: ConsentCard[] = [
    {title:'How we use your information',body:'We collect information about you as an owner and signer of the business. We use it to verify your identity, open and manage the account, and meet our legal obligations.',legal:'{Full consent text: purposes of collection, sharing with credit bureaus and service providers, retention, how to withdraw consent.}',check:'I agree that National Bank can collect, use and share my information as described.'},
    {title:'Verifying your identity',body:'In a few steps, you’ll take a photo of your ID and a selfie. A trusted partner compares them to confirm it’s really you. We may also check your information with a credit bureau. This won’t affect your credit score.',legal:'{Biometric consent wording, IDV vendor name, credit-bureau check type (soft/hard), retention of images.}',check:'I agree that National Bank can verify my identity this way.'},
    {title:'Receiving documents electronically',body:'We’ll send your agreements, disclosures and account documents by email and online banking instead of by mail.',check:'I agree to receive documents electronically.'},
  ]
  const cards = signer ? signerCards : applicant
  const missing = checks.map((check,index) => !check ? index : -1).filter((index) => index>=0)
  const next = () => { setAttempted(true); if(missing.length) return; go(signer?'11-5-signer-personal-info':'04-1-business-details') }
  return <>{attempted && missing.length>0 && <ErrorSummary title={signer?'Check all three boxes to continue':'Check all five boxes to continue'} items={missing.map((index)=>({id:`consent-${index}`,label:cards[index].title}))}/>}<PageHeader eyebrow={signer?'Step 1 of 4':'Before you apply · Part 4 of 4'} title={signer?'Before you share your information':'Before we collect your information'} lead={signer?'As a signer for Boulangerie Laval inc., we need your consent on how we collect, use and verify your personal information.':'To open an account for your business, we need your consent on how we collect, use and verify your information. Read each section, then check the boxes to continue.'}/><div className="stack" style={{gap:16}}>{cards.map((card,index) => <Card key={card.title} className="compact"><div className="row-between"><h2>{card.title}</h2>{card.legal && <ChevronDown size={18} color="var(--color-primary)"/>}</div><p>{card.body}</p>{card.bullets && <ul style={{paddingLeft:24}}>{card.bullets.map((item)=><li key={item}>{item}</li>)}</ul>}{card.legal && <div className="panel" style={{border:'1px dashed var(--color-grey500)'}}><strong className="xsmall text-warning">LEGAL-APPROVED COPY REQUIRED</strong><p className="small">{card.legal}</p></div>}{card.privacy && <a href="about:blank" target="_blank" rel="noopener">{card.privacy}</a>}{card.links && <div className="consent-documents">{signer && <span className="small muted">Read before you agree</span>}<div className="consent-links">{card.links.map((link)=><a key={link} href="about:blank" target="_blank" rel="noopener"><FileText size={16}/>{link}</a>)}</div></div>}<div className="consent-check"><Checkbox id={`consent-${index}`} checked={checks[index]} onChange={(value)=>update(index,value)} label={card.check} error={attempted&&!checks[index]?'Check this box to continue.':undefined}/></div></Card>)}</div><Alert>You need to agree to all {signer?'three':'five'} to {signer?'sign':'apply'} online. If you’d rather not, an advisor can {signer?'help you sign in person':'open the account with you'}. <LinkButton onClick={()=>go('02-3-assistance')}>{signer?'Contact an advisor':'Book a meeting with an advisor'}</LinkButton></Alert><div className="action-bar"><Button variant="secondary" onClick={()=>go(signer?'11-3-signer-overview':'03-1-prepare')}>Back</Button><div className="action-group"><Button onClick={next} data-agent-confirm={signer ? 'Gives the signer’s consent to the privacy terms and identity checks' : 'Gives the applicant’s consent to the privacy terms and identity checks'}>Agree and continue</Button></div></div></>
}

export function AgreementForm({ signer = false, failed = false, embedded = false }: { signer?: boolean; failed?: boolean; embedded?: boolean }) {
  const { state,set,go,showToast,setSubmitFailNext,markSubmitted } = useApp()
  const key = signer?'signerAgreementChecks':'agreementChecks'
  const checks = boolArray(state.data[key],3)
  const signatureKey = signer?'signerSignature':'signature'
  const signature = text(state.data[signatureKey])
  const expected = signer?'Luc Gagnon':'Marie Tremblay'
  const accountName = PACKAGE_NAMES[chosenPackage(state)]
  const luc = state.people.find((person) => person.id === 'luc')
  const [attempted,setAttempted] = useState(false)
  const [busy,setBusy] = useState(false)
  const docs = [['Account Agreement for business banking','24'],['Fee Guide for business services','12'],['Privacy Notice','6']]
  const missing = checks.map((check,index)=>!check?index:-1).filter(i=>i>=0)
  const signatureValid = signature.trim().toLowerCase()===expected.toLowerCase()
  const submit = () => {
    setAttempted(true)
    if(missing.length||!signatureValid)return
    setBusy(true)
    window.setTimeout(()=>{setBusy(false);if(!signer&&state.submitFailNext){setSubmitFailNext(false);go('09-5-submit-failed','failed')}else {if(!signer)markSubmitted();go(signer?'11-8-signer-done':'09-4-submitted')}},1200)
  }
  return <>{failed && <Alert tone="error" title="We couldn’t submit your application">Your answers are still here. Check your connection and select {SIGNING_BUTTON_LABELS.applicant} again.<br/>If it still doesn’t work, call us at 1 888 XXX-XXXX and give this code: {'{Error reference}'}.</Alert>}{attempted&&(missing.length>0||!signatureValid)&&<ErrorSummary title="There’s information to confirm" items={[...missing.map(index=>({id:`agreement-check-${index}`,label:`Confirm that you have read the ${docs[index][0]}.`})),...(!signatureValid?[{id:'signature',label:`Type your full legal name exactly as shown: ${expected}.`}]:[])]}/>}{!embedded&&<PageHeader eyebrow={signer?'Step 4 of 4':'Review and sign'} title={signer?'Review and sign':'Review and accept the account agreement'} lead={signer?'Check your details and what you’re agreeing to, then sign.':'Read the 3 documents, confirm each one, then sign with your full legal name.'}/>}{signer&&<Card title="Your details and package"><DefinitionGrid items={[["Name",`${text(state.data.signerFirstName)} ${text(state.data.signerLastName)}`],["Date of birth",`${text(state.data.signerDobDay)} ${text(state.data.signerDobMonth)} ${text(state.data.signerDobYear)}`],["Home address",text(state.data.signerHomeAddress)],["Occupation",`${text(state.data.signerOccupation)} · ${text(state.data.signerEmployment)} since ${text(state.data.signerOccupationYear,'2016')}`],["Business",state.legalName],["Your role",`Owner (${luc?.ownership ?? 40}%) and authorized signer`],["Account",accountName]]}/><Badge tone="success"><Check size={14}/>Identity verification step completed</Badge><div className="row"><LinkButton onClick={()=>go('11-5-signer-personal-info')}>Edit your details</LinkButton><span className="small muted">Package chosen by Marie. Ask {pronounsOf(state.people.find((person) => person.primary)).object} if it should change.</span></div></Card>}<Card title="What signing means" subtitle={signer?'In plain language, when you sign you confirm that:':'When you sign, you confirm that:'}><ul className="check-list">{(signer?["The information you gave us is accurate and complete.","National Bank will verify your identity and may share information with fraud-prevention services.","The account terms and fees in these documents apply.","Your electronic signature has the same effect as a handwritten one."]:["The information you gave is accurate and complete, and you’re authorized to open this account for Boulangerie Laval inc.","National Bank will verify your identity and may share information with fraud-prevention services.","The account terms and fees in the documents below apply.","Your typed e-signature has the same legal effect as a handwritten one."]).map(item=><li key={item}><Check size={16}/>{item}</li>)}</ul></Card><Card title="Documents to review" subtitle="Open each document to read it. You can download or print a copy.">{docs.map(([name,pages],index)=><div key={name} className="stack-sm"><div className="row"><FileText size={32} color="var(--color-primary)"/><div className="grow"><strong>{name}</strong><p className="helper">PDF · {pages} pages · Opens in a new tab · We’ll email you a copy</p></div><a href="about:blank" target="_blank" rel="noopener"><ExternalLink size={14}/>Open</a><LinkButton aria-label={`Download PDF of ${name}`} onClick={()=>showToast('PDF download started')}><Download size={14} aria-hidden="true"/>Download PDF</LinkButton><LinkButton aria-label={`Print ${name}`} onClick={()=>window.print()}>Print</LinkButton></div>{index<2&&<hr className="divider"/>}</div>)}<hr className="divider"/>{docs.map(([name],index)=><Checkbox id={`agreement-check-${index}`} key={name} checked={checks[index]} onChange={(value)=>set(key,checks.map((check,i)=>i===index?value:check))} label={`I have read and understand the ${name}.`} error={attempted&&!checks[index]?`Confirm that you have read the ${name}.`:undefined}/>)}</Card><Card title="Electronic signature"><div className="form-row"><Field label="Full legal name" value={expected} onChange={()=>{}} readOnly/><Field label="Date" value="May 12, 2025" onChange={()=>{}} readOnly/></div><Field id="signature" label="Signature" helper="Type your full legal name exactly as shown above." placeholder="Your full legal name" value={signature} onChange={(value)=>set(signatureKey,value)} error={attempted&&!signatureValid?`Type your full legal name exactly as shown: ${expected}.`:undefined}/><Alert>Your electronic signature has the same legal value as a handwritten signature. It applies to the 3 documents above.</Alert></Card>{signer?<Alert>After you sign, you can’t change your information. We’ll email you a copy of the signed documents.</Alert>:<Card title="Before you submit" className="primary-outline"><p>Once you submit, you won’t be able to change your answers online. Here’s what happens next:</p><ol className="number-list"><li><span className="number-circle">1</span>We email Luc Gagnon a secure link to verify identity and sign.</li><li><span className="number-circle">2</span>We review your application. This usually takes {REVIEW_TIME}.</li><li><span className="number-circle">3</span>You can follow every step on your application status page.</li></ol></Card>}<div className="action-bar"><Button variant="secondary" onClick={()=>go(signer?'11-6-signer-identity':embedded?'01-0-overview':'09-1-review')}>Back</Button><div className="action-group"><Button onClick={submit} disabled={busy} aria-busy={busy} data-agent-confirm={signer ? 'Signs the account agreement and submits it to the bank' : 'Signs the business account application and submits it to the bank'}>{busy?'Saving…':signer?SIGNING_BUTTON_LABELS.signer:SIGNING_BUTTON_LABELS.applicant}</Button></div></div></>
}

// Team review 19.1 (open question): where and how customers change signing authority after opening.
export function SigningAuthorityLater() {
  return <div className="panel legal-placeholder"><strong className="xsmall text-warning">PROCESS TO BE CONFIRMED</strong><p className="small"><strong>Need to change signing rules later?</strong> {'{How to switch between one and two signers, or change who can sign, after the account is open — and where to do it.}'}</p></div>
}

/* 09-1 Review your answers (board P12). One card per topic with an Edit link that returns here (edit-review).
   Identity is locked: no Edit, and no “verified” wording (rule 6). */
const joinNames = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
const masked = (number: string) => `*** *** ${number.replace(/\D/g, '').slice(-3)}`
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** “March 14, 2019” from a registration's day/month/year, or from “14 March 2019”. */
const longDate = (day = '', month = '', year = '') => {
  const name = /^\d+$/.test(month) ? months[Number(month) - 1] ?? '' : month
  return name && year ? `${name}${day ? ` ${Number(day)}` : ''}, ${year}` : ''
}
const dateFromText = (value: string) => { const [day, month, year] = value.split(' '); return year ? longDate(day, month, year) : value }

// 04-4 stores activity rows as state.data.activities; row 0 is the main activity, named by the chosen industry.
type Activity = { name: string; percent: number }
function activitiesOf(data: Record<string, unknown>): Activity[] {
  const rows = Array.isArray(data.activities) ? data.activities as { name?: string; percent?: string | number }[] : []
  if (!rows.length) return [{ name: text(data.industry), percent: 0 }]
  return rows.map((row, index) => ({ name: index === 0 ? text(data.industry) : text(row.name), percent: Number(row.percent) || 0 }))
}

const REVIEW_SECTION_IDS = ['business', 'people', 'signing', 'you', 'identity', 'tax'] as const
type ReviewSectionId = (typeof REVIEW_SECTION_IDS)[number]

/* Each review card is a UI SDK Collapsible, open unless REVIEW_ROWS_COLLAPSED. The chevron and title are the trigger;
   Edit sits beside it, outside the trigger, so the disclosure button never holds a second control.
   The summary is a sibling of the heading, so the heading's name is the title alone; the trigger describes itself with it (F17).
   A status glyph (the Identity lock) trails the title, so every title starts on the same edge (CD-04). */
function ReviewCard({ id, title, summary, icon, onEdit, open, onOpenChange, className = '', children }: { id: ReviewSectionId; title: string; summary?: string; icon?: ReactNode; onEdit?: () => void; open: boolean; onOpenChange: (open: boolean) => void; className?: string; children: ReactNode }) {
  const summaryId = `review-${id}-summary`
  return <Card className={`review-card ${className}`} aria-labelledby={`review-${id}`}>
    <Collapsible className="review-card-collapsible" open={open} onOpenChange={onOpenChange}>
      <div className="review-card-head">
        <div className="review-card-heading">
          <h2 id={`review-${id}`} className="card-title review-card-title"><CollapsibleTrigger className="review-summary" aria-describedby={summary ? summaryId : undefined}><ChevronDown size={20} className="review-chevron" aria-hidden="true"/><span className="review-row-label">{title}{icon}</span></CollapsibleTrigger></h2>
          {summary && <p id={summaryId} className="review-row-summary">{summary}</p>}
        </div>
        {onEdit && <EditLink className="review-card-edit" aria-label={`Edit ${title}`} onClick={onEdit}/>}
      </div>
      <CollapsiblePanel className="review-card-body">{children}</CollapsiblePanel>
    </Collapsible>
  </Card>
}

export function ReviewCards() {
  const { go, state } = useApp()
  const [openIds, setOpenIds] = useState<Set<ReviewSectionId>>(() => new Set(REVIEW_ROWS_COLLAPSED ? [] : REVIEW_SECTION_IDS))
  const allOpen = REVIEW_SECTION_IDS.every((id) => openIds.has(id))
  const setCardOpen = (id: ReviewSectionId) => (open: boolean) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })
  }
  const toggleAll = () => setOpenIds(allOpen ? new Set() : new Set(REVIEW_SECTION_IDS))
  const edit = (route: string) => () => go(route, 'edit-review')
  const marie = state.people.find((person) => person.primary)
  const language = state.language === 'fr' ? 'Français' : 'English'
  const isRegistered = text(state.data.isRegistered, 'Yes')
  const registrations = isRegistered === 'Yes' ? registrationsOf(state.data).filter((registration) => registration.jurisdiction) : []
  const [primary] = registrations
  const registeredOn = primary ? longDate(primary.dateDay, primary.dateMonth, primary.dateYear) || dateFromText(text(state.data.incorporationDate)) : ''
  const corporation = text(state.data.structure).startsWith('Corporation')
  const isSoleProp = text(state.data.structure) === 'Sole proprietorship'
  const visiblePeople = isSoleProp && marie ? [{ ...marie, ownership: 100, owner: true, signer: true }] : state.people
  const registrationRows = registrations.flatMap((registration, index): [string, string][] => {
    const rows: [string, string][] = []
    if (index === 0) {
      rows.push([corporation ? 'Incorporated in' : 'Registered in', registeredOn ? `${registration.jurisdiction}, on ${registeredOn}` : registration.jurisdiction])
    } else {
      rows.push([`Additional registration ${index}`, registration.jurisdiction])
    }
    if (registration.bn) rows.push([`Business number (${registration.jurisdiction})`, masked(registration.bn)])
    if (registration.number) {
      const numberTitle = registration.jurisdiction === 'Quebec'
        ? 'Quebec enterprise number (NEQ)'
        : registration.jurisdiction === 'Federally (Canada)'
          ? 'Federal corporation number'
          : `Registration number (${registration.jurisdiction})`
      rows.push([numberTitle, masked(registration.number)])
    }
    return rows
  })
  const ownLease = text(state.data.ownLease) === 'Lease' ? 'Rent' : text(state.data.ownLease)
  const businessUnit = text(state.data.unit).trim()
  const businessAddressLine = [text(state.data.street), businessUnit, `${text(state.data.city)} ${text(state.data.province)} ${text(state.data.postal)}`.trim()].filter(Boolean).join(', ')
  const businessMoveDate = [text(state.data.businessMoveMonth), text(state.data.businessMoveYear)].filter(Boolean).join(' ')
  const homeMoveDate = [text(state.data.homeMoveMonth), text(state.data.homeMoveYear)].filter(Boolean).join(' ')
  const rawRevenue = text(state.data.revenue).trim()
  const formattedRevenue = rawRevenue ? (rawRevenue.startsWith('$') ? rawRevenue : `$${rawRevenue}`) : 'Not answered'
  const accountUses = array(state.data.accountUses)
  const fundSources = array(state.data.fundSources).map((source) => source === 'Other' && text(state.data.otherFunds).trim() ? `Other (${text(state.data.otherFunds).trim()})` : source)
  const [main, ...others] = activitiesOf(state.data)
  const taxCountries = state.taxCountries.map((country) => country.country).filter(Boolean)
  const pep = text(state.data.pep)
  const daySigners = text(state.data.daySigners)
  return <>
    {/* Option A (Dec 8, 2026): a toolbar row attached to the list. Count on the left, toggle on the right,
        its right edge on the Edit lane. The toggle is a quiet button, not an underlined link, so it never reads as Edit. */}
    <div className="review-controls">
      <p className="review-count">{REVIEW_SECTION_IDS.length} sections</p>
      <UiButton className="review-toggle-all" aria-label={allOpen ? 'Collapse all sections' : 'Expand all sections'} onClick={toggleAll}>
        {allOpen ? <ChevronsDownUp size={16} aria-hidden="true"/> : <ChevronsUpDown size={16} aria-hidden="true"/>}
        {allOpen ? 'Collapse all' : 'Expand all'}
      </UiButton>
    </div>
    <ReviewCard id="business" title="Business details" summary={`${state.legalName} · ${text(state.data.structure)} · ${text(state.data.street)}, ${text(state.data.city)} · ${main.name}, ${state.employees ?? 0} people`} onEdit={edit('04-1-business-details')} open={openIds.has('business')} onOpenChange={setCardOpen('business')}>
      <DefinitionGrid items={[
        ['Legal business name', state.legalName], ['Trade name', text(state.data.operatingName)],
        [<span key="structure" className="review-locked-label"><Lock size={14} aria-hidden="true"/>Business structure</span>, <>{text(state.data.structure)}<span className="review-locked-note small muted">Can’t be changed</span></>],
        ['Business phone', text(state.data.businessPhone)], ['Website', text(state.data.website)],
        ['Communication language', language],
        ['Business registered', isRegistered],
        ...registrationRows,
        ['Business address', businessAddressLine],
        ['Mailing address', text(state.data.mailingSame) === 'Yes' ? 'Same as business address' : text(state.data.mailingAddress)],
        ['Own or rent the property', ownLease],
        ...(businessMoveDate ? [['At this location since', businessMoveDate] as [string, string]] : []),
        ['Operating since', text(state.data.operatingSince)],
        ['Fiscal year end', text(state.data.fiscalYearEnd)],
        ['People working in the business', state.employees ?? 'Not answered'],
        ['Expected annual revenue', formattedRevenue],
      ]}/>
      <div className="review-subsection">
        <div className="review-card-head"><h3 id="review-activities">Business activities</h3><EditLink className="review-card-edit" aria-label="Edit Business activities" onClick={edit('04-4-industry')}/></div>
        <DefinitionGrid items={[
          ['What the business does', text(state.data.description), true],
          ['Main activity', `${main.name} (${main.percent}%)`], ['Other activities', others.length ? others.map((activity) => `${activity.name} (${activity.percent}%)`).join(', ') : 'No'],
        ]}/>
      </div>
    </ReviewCard>
    <ReviewCard id="people" title="Owners and signers" summary={`${visiblePeople.length} ${visiblePeople.length === 1 ? 'person' : 'people'} · ownership adds up to ${ownershipTotal(state)}%`} onEdit={edit(ownershipTotal(state) === 100 ? '05-1-people-exact' : '05-1-people-under')} open={openIds.has('people')} onOpenChange={setCardOpen('people')}>
      <ul className="review-owners">{visiblePeople.map((person) => {
        const invited = person.signer && !person.primary
        return <li key={person.id}>
          <span className="review-owner-copy">
            <strong>{person.firstName} {person.lastName}{person.primary ? ' (you)' : ''}</strong>
            <span className="small">{[person.title, person.owner && person.ownership > 0 ? `Owns ${person.ownership}%` : '', person.signer ? 'Authorized signer' : ''].filter(Boolean).join(' · ')}</span>
            {invited && person.email && <span className="small muted">{person.email}</span>}
          </span>
          <Badge tone={invited ? 'tint' : 'success'}>{invited ? 'Will be invited at submission' : 'Details complete'}</Badge>
        </li>
      })}</ul>
      <p className="review-total small"><Check size={16} aria-hidden="true"/>Total ownership declared: {ownershipTotal(state)}%</p>
    </ReviewCard>
    <ReviewCard id="signing" title="Signing requirements" summary={`Day-to-day: ${daySigners.toLowerCase() || 'not answered'}`} onEdit={edit('05-3-signing')} open={openIds.has('signing')} onOpenChange={setCardOpen('signing')}>
      <DefinitionGrid items={[
        ['Opening accounts', text(state.data.openingSigners)], ['Day-to-day transactions', daySigners],
        ['Loans and credit', text(state.data.loanSigners)], ['Signing Authority Resolution', daySigners === 'One signer' ? 'Not required' : 'You’ll upload it after you submit'],
      ]}/>
    </ReviewCard>
    <ReviewCard id="you" title="Your personal details" summary={[text(state.data.email), text(state.data.occupation)].filter(Boolean).join(' · ')} onEdit={edit('06-0-personal-info')} open={openIds.has('you')} onOpenChange={setCardOpen('you')}>
      <DefinitionGrid items={[
        ['Email', text(state.data.email)], ['Mobile phone', maskedPhone(marie?.mobile ?? '')],
        ['Home address', text(state.data.homeAddress)],
        ...(homeMoveDate ? [['At this location since', homeMoveDate] as [string, string]] : []),
        ['Mailing address', text(state.data.homeMailingSame) === 'Yes' ? 'Same as home address' : text(state.data.homeMailing)],
        ['Occupation', text(state.data.occupation)], ['Employment', text(state.data.employment)],
        ['Role in the company', `${text(state.data.marieTitle, marie?.title ?? 'President')}, owner and authorized signer`], ['Preferred language', language],
      ]}/>
    </ReviewCard>
    <ReviewCard id="identity" title="Identity verification" summary="Completed · locked" icon={<Lock size={16} aria-hidden="true"/>} className="review-identity" open={openIds.has('identity')} onOpenChange={setCardOpen('identity')}>
      <Badge tone="success"><Lock size={14} aria-hidden="true"/>Identity verification step completed</Badge>
      <p>These details are now locked in and can’t be changed.</p>
      <div className="review-locked-panel"><DefinitionGrid items={[['Legal name', `${text(state.data.firstName)} ${text(state.data.lastName)}`], ['Date of birth', `** / ** / ${text(state.data.dobYear)}`]]}/></div>
      <p className="small muted">If your legal name or date of birth is wrong, call us at <span className="phone">{PHONE}</span>.</p>
    </ReviewCard>
    <ReviewCard id="tax" title="Taxes and declarations" summary={`Tax resident of ${joinNames(taxCountries)} · ${state.usPerson ? 'a U.S. person' : 'not a U.S. person'} · ${pep === 'No' ? 'no politically exposed persons' : 'politically exposed person declared'}`} onEdit={edit('07-1-tax-residency')} open={openIds.has('tax')} onOpenChange={setCardOpen('tax')}>
      <p className="small muted">Why we ask: Canadian and international tax rules require us to confirm where the business pays tax and who owns or controls it.</p>
      <DefinitionGrid items={[
        ['Business is a tax resident of', joinNames(taxCountries)],
        ['Business is a U.S. person', state.usPerson ? 'Yes' : 'No'],
        ['U.S. taxpayer number', state.usPerson ? text(state.data.usTinNumber, 'Not answered') : 'Not applicable'],
        ['Intended use of the account', accountUses.length ? accountUses.join(', ') : 'Not answered'],
        ['Source of opening funds', fundSources.length ? fundSources.join(', ') : 'Not answered'],
        ['Account used on behalf of someone else', text(state.data.thirdParty, 'Not answered')],
        ['Politically exposed person', pep === 'No' ? 'No one in this application' : text(state.data.pep, 'Not answered')],
        ...(text(state.data.monthlyCash) ? [['Cash handled in a typical month', text(state.data.monthlyCash)] as [string, string]] : []),
      ]}/>
    </ReviewCard>
  </>
}

/* 09-6 Sign and submit (board P13): documents, document language, signature, what happens next, submit.
   Legal-pending wording sits behind flags in placeholders.ts (OQ-87). The signer's agreement (11-7) stays on AgreementForm. */
export function SignAndSubmitForm({ failed = false }: { failed?: boolean }) {
  const { state, set, go, showToast, setSubmitFailNext, markSubmitted } = useApp()
  const marie = state.people.find((person) => person.primary)
  const expected = marie ? `${marie.firstName} ${marie.lastName}` : 'Marie Tremblay'
  const hasInvitees = text(state.data.structure) !== 'Sole proprietorship' && state.people.some((person) => person.signer && !person.primary)
  const checks = boolArray(state.data.agreementChecks, 3)
  const signature = text(state.data.signature)
  const documentLanguage = text(state.data.documentLanguage) || (state.language === 'fr' ? 'Français' : 'English')
  const [attempts, setAttempts] = useState(0)
  const [busy, setBusy] = useState(false)
  const attempted = attempts > 0
  // Privacy Notice stays until Legal confirms (board Q), so the copy says 3 documents.
  const docs = [['Account Agreement for business banking', '24'], ['Fee Guide for business services', '12'], ['Privacy Notice', '6']]
  const combinedError = 'Confirm that you have read the documents.'
  const missing = COMBINED_AGREEMENT_CHECK ? (checks.every(Boolean) ? [] : [0]) : checks.map((check, index) => !check ? index : -1).filter((index) => index >= 0)
  const signatureValid = signature.trim().toLowerCase() === expected.toLowerCase()
  const [today] = useState(() => formatLongDate(new Date())) // signature date: today, fixed for this visit
  const submit = () => {
    setAttempts((count) => count + 1)
    if (missing.length || !signatureValid) return
    setBusy(true)
    window.setTimeout(() => { setBusy(false); if (state.submitFailNext) { setSubmitFailNext(false); go('09-5-submit-failed', 'failed') } else { markSubmitted(); go('09-4-submitted') } }, 1200)
  }
  const errorItems = [
    ...missing.map((index) => ({ id: `agreement-check-${index}`, label: COMBINED_AGREEMENT_CHECK ? combinedError : `Confirm that you have read the ${docs[index][0]}.` })),
    ...(!signatureValid ? [{ id: 'signature', label: `Type your full legal name exactly as shown: ${expected}.` }] : []),
  ]
  const statement = `By signing, you confirm that your answers are accurate and complete, and that you’re authorized to open this account for ${state.legalName}${state.legalName.endsWith('.') ? '' : '.'} National Bank will verify your identity and may share information with fraud-prevention services.`
  const after = [
    ...(hasInvitees ? ['We’ll email anyone you listed as a signer so they can verify their identity.'] : []),
    `We’ll review your application and make a decision. This usually takes ${REVIEW_TIME}.`,
    'If your account is opened, we’ll text your sign-in credentials for online banking for business to the mobile number you provided earlier in the application.',
  ]
  return <>
    {attempted && errorItems.length > 0 && <ErrorSummary key={attempts} title="There’s information to confirm" items={errorItems}/>}
    <PageHeader eyebrow="Review and submit · Part 2 of 2" title="Sign and submit your application" lead={`You’re signing for ${state.legalName} as its ${(marie?.title ?? 'President').toLowerCase()} and an authorized signer. Read the 3 documents, confirm each one, then sign with your full legal name.`}/>
    {failed && <Alert tone="error" title="We couldn’t submit your application">Your answers are still here. Check your connection and select {SIGNING_BUTTON_LABELS.applicant} again. If it still doesn’t work, call us at <span className="phone">{PHONE}</span>.</Alert>}
    {!SHORT_SIGNING_STATEMENT && <Card title="What signing means" subtitle="When you sign, you confirm that:"><ul className="check-list">{[`The information you gave is accurate and complete, and you’re authorized to open this account for ${state.legalName}.`, 'National Bank will verify your identity and may share information with fraud-prevention services.', 'The account terms and fees in the documents below apply.', 'Your typed e-signature has the same legal effect as a handwritten one.'].map((item) => <li key={item}><Check size={16}/>{item}</li>)}</ul></Card>}
    <Card title="Documents to review" subtitle="Open each document to read it. You can download or print a copy if needed.">
      <ul className="sign-docs">{docs.map(([name, pages]) => <li key={name}>
        <FileText size={24} className="sign-doc-icon" aria-hidden="true"/>
        <strong className="sign-doc-name">{name}</strong>
        <span className="sign-doc-meta small muted">PDF · {pages} pages</span>
        <span className="sign-doc-actions">
          <a className="link" href="about:blank" target="_blank" rel="noopener" aria-label={`Open ${name} (PDF, opens in a new tab)`}>Open</a>
          <LinkButton aria-label={`Download PDF of ${name}`} onClick={() => showToast('PDF download started')}>Download PDF</LinkButton>
          <LinkButton aria-label={`Print ${name}`} onClick={() => window.print()}>Print</LinkButton>
        </span>
      </li>)}</ul>
      {COMBINED_AGREEMENT_CHECK
        ? <Checkbox id="agreement-check-0" checked={checks.every(Boolean)} onChange={(value) => set('agreementChecks', [value, value, value])} label={`I have read and understand the ${docs.slice(0, -1).map(([name]) => name).join(', the ')} and the ${docs[docs.length - 1][0]}.`} error={attempted && missing.length ? combinedError : undefined}/>
        : docs.map(([name], index) => <Checkbox id={`agreement-check-${index}`} key={name} checked={checks[index]} onChange={(value) => set('agreementChecks', checks.map((check, i) => i === index ? value : check))} label={`I have read and understand the ${name}.`} error={attempted && !checks[index] ? `Confirm that you have read the ${name}.` : undefined}/>)}
    </Card>
    <Card title="Document language" className="sign-language">
      <div className="stack-sm">
        <p className="field-label">What language do you want to receive your documents in?</p>
        <p className="helper">Statements and messages about the account will also be communicated in this language.</p>
      </div>
      <YesNo name="documentLanguage" label="What language do you want to receive your documents in?" options={['English', 'Français']} value={documentLanguage} onChange={(value) => set('documentLanguage', value)}/>
    </Card>
    <Card title="Electronic signature">
      <div className="form-row sign-fields">
        <Field id="signature-name" label="Full legal name" value={expected} readOnly/>
        <Field id="signature-date" label="Date" value={today} readOnly width="w296"/>
      </div>
      <Field id="signature" label="Signature" helper="Type your full legal name exactly as shown above to sign." autoComplete="name" value={signature} onChange={(value) => set('signature', value)} error={attempted && !signatureValid ? `Type your full legal name exactly as shown: ${expected}.` : undefined}/>
      {SHORT_SIGNING_STATEMENT && <p className="sign-statement small">{statement}</p>}
      <Alert>Your electronic signature has the same legal value as a handwritten signature.</Alert>
    </Card>
    <Card title="What’ll happen after you submit" subtitle="You can follow every step by accessing the application status page linked in the email we’ll send.">
      <ol className="number-list">{after.map((item, index) => <li key={item}><span className="number-circle">{index + 1}</span>{item}</li>)}</ol>
    </Card>
    <p className="sign-final-note">Once you submit, you can’t change your answers online.</p>
    <ActionBar back="09-1-review" backLabel="Back to review" continueLabel={SIGNING_BUTTON_LABELS.applicant} onContinue={submit} busy={busy}/>
  </>
}
