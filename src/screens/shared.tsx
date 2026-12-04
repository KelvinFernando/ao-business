import { useState, type ReactNode } from 'react'
import { Button as UiButton } from '@ui-sdk/react/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import { Radio, RadioGroup } from '@ui-sdk/react/radio'
import { Check, ChevronDown, Download, ExternalLink, FileText } from 'lucide-react'
import { ActionBar, Alert, Badge, Button, Card, Checkbox, ErrorSummary, Field, LinkButton } from '../components/ui'
import { array, bool, boolArray, chosenPackage, maskedPhone, ownershipTotal, text, useApp, type PackageId, type Person } from '../state/AppState'
import { registrationLabel, registrationsOf } from '../flow/registrations'
import { sectionConfigs, type ApplicationSectionId } from '../flow/sections'
import { formatLongDate } from '../components/dates'
import { COMBINED_AGREEMENT_CHECK, OPEN_ONLY_DOCUMENTS, PACKAGE_PRICES, PHONE, REVIEW_ROWS_COLLAPSED, REVIEW_TIME, SHORT_SIGNING_STATEMENT, SIGNING_BUTTON_LABELS } from '../config/placeholders'

/** `eyebrowIcon` is only used by the Application overview: its eyebrow carries the rail link's home icon. */
export function PageHeader({ eyebrow, eyebrowIcon, title, lead, children }: { eyebrow?: string; eyebrowIcon?: ReactNode; title: string; lead?: ReactNode; children?: ReactNode }) {
  return <div className="page-heading">{eyebrow && <p className="eyebrow">{eyebrowIcon ? <span className="eyebrow-anchor">{eyebrowIcon}{eyebrow}</span> : eyebrow}</p>}<h1 tabIndex={-1}>{title}</h1>{lead && <div className="lead">{lead}</div>}{children}</div>
}

export function DefinitionGrid({ items }: { items: [string, ReactNode, boolean?][] }) {
  return <dl className="definition-grid">{items.map(([label,value,full]) => <div className={`definition ${full ? 'full' : ''}`} key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

/* 08-2 Your package. The suggested package is the featured card; the other two are compact radio rows.
   All three share one radio group, so choosing never reorders the page. No footnote markers: no footnote text exists. */
const recommendedPackages = {
  digital: { name: 'Digital Package', fee: PACKAGE_PRICES.digital, line: 'For businesses that bank mostly online.', offer: '$0 with the eligible business credit card', features: ['Unlimited digital transactions', 'Unlimited cheque deposits by ABM, mobile and scanner', '12 outgoing Interac e-Transfer® transactions a month', 'Clover batch deposits'] },
  hybrid: { name: 'Hybrid Package', fee: PACKAGE_PRICES.hybrid, line: '10 digital or assisted transactions a month. For some in-branch banking.', offer: '', features: ['10 digital or assisted transactions a month', 'Unlimited cheque deposits', '2 Interac e-Transfer® transactions a month'] },
  premium: { name: 'Premium Package', fee: PACKAGE_PRICES.premium, line: 'Payroll, wires and foreign exchange. $0 with a balance of $80,000 or more.', offer: '', features: [] },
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
        {showReasons && <div><h3 className="package-feature-label">Why it fits you</h3><ul className="package-plain-list small">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}
        <div><h3 className="package-feature-label">What you get</h3><ul className="package-plain-list small">{featured.features.map((item) => <li key={item}>{item}</li>)}</ul><LinkButton onClick={() => window.open('about:blank','_blank','noopener')}>Full details and fees</LinkButton></div>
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
  const { state, set, go, saveExit } = useApp()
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
  return <>{attempted && missing.length>0 && <ErrorSummary title={signer?'Check all three boxes to continue':'Check all five boxes to continue'} items={missing.map((index)=>({id:`consent-${index}`,label:cards[index].title}))}/>}<PageHeader eyebrow={signer?'Step 1 of 4':'Before you apply · Part 4 of 4'} title={signer?'Before you share your information':'Before we collect your information'} lead={signer?'As a signer for Boulangerie Laval inc., we need your consent on how we collect, use and verify your personal information.':'To open an account for your business, we need your consent on how we collect, use and verify your information. Read each section, then check the boxes to continue.'}/><div className="stack" style={{gap:16}}>{cards.map((card,index) => <Card key={card.title} className="compact"><div className="row-between"><h2>{card.title}</h2>{card.legal && <ChevronDown size={18} color="var(--color-primary)"/>}</div><p>{card.body}</p>{card.bullets && <ul style={{paddingLeft:24}}>{card.bullets.map((item)=><li key={item}>{item}</li>)}</ul>}{card.legal && <div className="panel" style={{border:'1px dashed var(--color-grey500)'}}><strong className="xsmall text-warning">LEGAL-APPROVED COPY REQUIRED</strong><p className="small">{card.legal}</p></div>}{card.privacy && <a href="about:blank" target="_blank" rel="noopener">{card.privacy}</a>}{card.links && <div className="consent-documents">{signer && <span className="small muted">Read before you agree</span>}<div className="consent-links">{card.links.map((link)=><a key={link} href="about:blank" target="_blank" rel="noopener"><FileText size={16}/>{link}</a>)}</div></div>}<div className="consent-check"><Checkbox id={`consent-${index}`} checked={checks[index]} onChange={(value)=>update(index,value)} label={card.check} error={attempted&&!checks[index]?'Check this box to continue.':undefined}/></div></Card>)}</div><Alert>You need to agree to all {signer?'three':'five'} to {signer?'sign':'apply'} online. If you’d rather not, an advisor can {signer?'help you sign in person':'open the account with you'}. <LinkButton onClick={()=>go('02-3-assistance')}>{signer?'Contact an advisor':'Book a meeting with an advisor'}</LinkButton></Alert><div className="action-bar"><Button variant="secondary" onClick={()=>go(signer?'11-3-signer-overview':'03-1-prepare')}>Back</Button><div className="action-group"><UiButton className="save-link" onClick={saveExit}>Save and finish later</UiButton><Button onClick={next} data-agent-confirm={signer ? 'Gives the signer’s consent to the privacy terms and identity checks' : 'Gives the applicant’s consent to the privacy terms and identity checks'}>Agree and continue</Button></div></div></>
}

export function AgreementForm({ signer = false, failed = false, embedded = false }: { signer?: boolean; failed?: boolean; embedded?: boolean }) {
  const { state,set,go,showToast,setSubmitFailNext,markSubmitted } = useApp()
  const key = signer?'signerAgreementChecks':'agreementChecks'
  const checks = boolArray(state.data[key],3)
  const signatureKey = signer?'signerSignature':'signature'
  const signature = text(state.data[signatureKey])
  const expected = signer?'Luc Gagnon':'Marie Tremblay'
  const account = chosenPackage(state)
  const accountName = account === 'hybrid' ? 'Hybrid Package' : account === 'premium' ? 'Premium Package' : 'Digital Package'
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
  return <>{failed && <Alert tone="error" title="We couldn’t submit your application">Your answers are still here. Check your connection and select Submit application again.<br/>If it still doesn’t work, call us at 1 888 XXX-XXXX and give this code: {'{Error reference}'}.</Alert>}{attempted&&(missing.length>0||!signatureValid)&&<ErrorSummary title="There’s information to confirm" items={[...missing.map(index=>({id:`agreement-check-${index}`,label:`Confirm that you have read the ${docs[index][0]}.`})),...(!signatureValid?[{id:'signature',label:`Type your full legal name exactly as shown: ${expected}.`}]:[])]}/>}{!embedded&&<PageHeader eyebrow={signer?'Step 4 of 4':'Review and sign'} title={signer?'Review and sign':'Review and accept the account agreement'} lead={signer?'Check your details and what you’re agreeing to, then sign.':'Read the 3 documents, confirm each one, then sign with your full legal name.'}/>}{signer&&<Card title="Your details and package"><DefinitionGrid items={[["Name",`${text(state.data.signerFirstName)} ${text(state.data.signerLastName)}`],["Date of birth",`${text(state.data.signerDobDay)} ${text(state.data.signerDobMonth)} ${text(state.data.signerDobYear)}`],["Home address",text(state.data.signerHomeAddress)],["Occupation",`${text(state.data.signerOccupation)} · ${text(state.data.signerEmployment)} since ${text(state.data.signerOccupationYear,'2016')}`],["Business",state.legalName],["Your role",`Owner (${luc?.ownership ?? 40}%) and authorized signer`],["Account",accountName]]}/><Badge tone="success"><Check size={14}/>Identity verified</Badge><div className="row"><LinkButton onClick={()=>go('11-5-signer-personal-info')}>Edit your details</LinkButton><span className="small muted">Package chosen by Marie. Ask Marie if it should change.</span></div></Card>}<Card title="What signing means" subtitle={signer?'In plain language, when you sign you confirm that:':'When you sign, you confirm that:'}><ul className="check-list">{(signer?["The information you gave us is accurate and complete.","National Bank will verify your identity and may share information with fraud-prevention services.","The account terms and fees in these documents apply.","Your electronic signature has the same effect as a handwritten one."]:["The information you gave is accurate and complete, and you’re authorized to open this account for Boulangerie Laval inc.","National Bank will verify your identity and may share information with fraud-prevention services.","The account terms and fees in the documents below apply.","Your typed e-signature has the same legal effect as a handwritten one."]).map(item=><li key={item}><Check size={16}/>{item}</li>)}</ul></Card><Card title="Documents to review" subtitle="Open each document to read it. You can download or print a copy.">{docs.map(([name,pages],index)=><div key={name} className="stack-sm"><div className="row"><FileText size={32} color="var(--color-primary)"/><div className="grow"><strong>{name}</strong><p className="helper">PDF · {pages} pages · Opens in a new tab · We’ll email you a copy</p></div><a href="about:blank" target="_blank" rel="noopener"><ExternalLink size={14}/>Open</a><LinkButton aria-label={`Download PDF of ${name}`} onClick={()=>showToast('PDF download started')}><Download size={14} aria-hidden="true"/>Download PDF</LinkButton><LinkButton aria-label={`Print ${name}`} onClick={()=>window.print()}>Print</LinkButton></div>{index<2&&<hr className="divider"/>}</div>)}<hr className="divider"/>{docs.map(([name],index)=><Checkbox id={`agreement-check-${index}`} key={name} checked={checks[index]} onChange={(value)=>set(key,checks.map((check,i)=>i===index?value:check))} label={`I have read and understand the ${name}.`} error={attempted&&!checks[index]?`Confirm that you have read the ${name}.`:undefined}/>)}</Card><Card title="Electronic signature"><div className="form-row"><Field label="Full legal name" value={expected} onChange={()=>{}} readOnly/><Field label="Date" value="May 12, 2025" onChange={()=>{}} readOnly/></div><Field id="signature" label="Signature" helper="Type your full legal name exactly as shown above." placeholder="Your full legal name" value={signature} onChange={(value)=>set(signatureKey,value)} error={attempted&&!signatureValid?`Type your full legal name exactly as shown: ${expected}.`:undefined}/><Alert>Your electronic signature has the same legal value as a handwritten signature. It applies to the 3 documents above.</Alert></Card>{signer?<Alert>After you sign, you can’t change your information. We’ll email you a copy of the signed documents.</Alert>:<Card title="Before you submit" className="primary-outline"><p>Once you submit, you won’t be able to change your answers online. Here’s what happens next:</p><ol className="number-list"><li><span className="number-circle">1</span>We email Luc Gagnon a secure link to verify identity and sign.</li><li><span className="number-circle">2</span>We review your application. This usually takes {REVIEW_TIME}.</li><li><span className="number-circle">3</span>You can follow every step on your application status page.</li></ol></Card>}<div className="action-bar"><Button variant="secondary" onClick={()=>go(signer?'11-6-signer-identity':embedded?'01-0-overview':'09-1-review')}>Back</Button><div className="action-group"><UiButton className="save-link" onClick={()=>go('12-2-application-saved')}>Save and finish later</UiButton><Button onClick={submit} disabled={busy} aria-busy={busy} data-agent-confirm={signer ? 'Signs the account agreement and submits it to the bank' : 'Signs the business account application and submits it to the bank'}>{busy?'Saving…':signer?SIGNING_BUTTON_LABELS.signer:SIGNING_BUTTON_LABELS.applicant}</Button></div></div></>
}

// Team review 19.1 (open question): where and how customers change signing authority after opening.
export function SigningAuthorityLater() {
  return <div className="panel legal-placeholder"><strong className="xsmall text-warning">PROCESS TO BE CONFIRMED</strong><p className="small"><strong>Need to change signing rules later?</strong> {'{How to switch between one and two signers, or change who can sign, after the account is open — and where to do it.}'}</p></div>
}

/* 09-1 Check your answers. One card, one Collapsible row per application section, open unless REVIEW_ROWS_COLLAPSED.
   Edit sits beside the row, outside the trigger, so the disclosure button never holds a second control. */
const countWord = (answer: string) => answer.split(' ')[0]?.toLowerCase() ?? ''
const joinNames = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
const packageNames: Record<PackageId, string> = { digital: 'Digital Package', hybrid: 'Hybrid Package', premium: 'Premium Package' }
const roleWords = (person: Person) => [person.owner ? 'Owner' : '', person.signer ? 'Authorized signer' : ''].filter(Boolean).join(' · ')

function ReviewRow({ label, summary, editLabel, onEdit, children }: { label: string; summary: string; editLabel: string; onEdit: () => void; children: ReactNode }) {
  return <div className="review-row">
    <Collapsible className="review-details" defaultOpen={!REVIEW_ROWS_COLLAPSED}>
      <CollapsibleTrigger className="review-summary"><ChevronDown size={20} className="review-chevron" aria-hidden="true"/><span className="review-row-text"><span className="review-row-label">{label}</span><span className="review-row-summary">{summary}</span></span></CollapsibleTrigger>
      <CollapsiblePanel className="review-row-body">{children}</CollapsiblePanel>
    </Collapsible>
    <LinkButton className="review-edit" aria-label={editLabel} onClick={onEdit}>Edit</LinkButton>
  </div>
}

export function ReviewCards() {
  const { go, state } = useApp()
  const selected = chosenPackage(state)
  const marie = state.people.find((person) => person.primary)
  const invitees = state.people.filter((person) => person.signer && !person.primary).map((person) => `${person.firstName} ${person.lastName}`)
  const idType = text(state.data.idType, 'driver’s licence')
  const homeShort = text(state.data.homeAddress).split(',').slice(0, 2).join(',')
  const taxCountries = state.taxCountries.map((country) => country.country).filter(Boolean)
  const pep = text(state.data.pep)
  const daySigners = text(state.data.daySigners)
  const followUp = bool(state.data.partnerFollowUp)
  const edit = (route: string) => () => go(route, 'edit-review')
  const label = (section: ApplicationSectionId) => sectionConfigs[section].label
  const address = `${text(state.data.street)}, ${text(state.data.city)} ${text(state.data.province)} ${text(state.data.postal)}`
  return <>
    <section className="card review-sections" aria-label="Your answers">
      <ReviewRow label={label('business')} editLabel={`Edit ${label('business')}`} onEdit={edit('04-1-business-details')}
        summary={`${state.legalName} · ${text(state.data.structure)} · ${text(state.data.street)}, ${text(state.data.city)} · ${text(state.data.industry)}, ${state.employees ?? 0} people`}>
        <DefinitionGrid items={[
          ['Legal name', state.legalName], ['Trade name', text(state.data.operatingName)],
          ['Business structure', text(state.data.structure)], ['Business phone', text(state.data.businessPhone)],
          ['Website', text(state.data.website)], ['Account language', state.language === 'fr' ? 'Français' : 'English'],
          ...registrationsOf(state.data).filter((registration) => registration.jurisdiction).map((registration, index): [string, string] => [index === 0 ? 'Primary registration' : `Registration ${index + 1}`, registrationLabel(registration)]),
          ['Business address', address], ['Mailing address', text(state.data.mailingSame) === 'Yes' ? 'Same as business address' : text(state.data.homeMailing)],
          ['Own or lease the property', text(state.data.ownLease)], ['Operating since', text(state.data.operatingSince)],
          ['Fiscal year end', text(state.data.fiscalYearEnd)],
          ['What the business does', text(state.data.description), true],
          ['Main activity', `${text(state.data.industry)} (${Number(state.data.mainPercent)}%)`], ['Other activities', text(state.data.otherActivities) === 'Yes' ? `Café or coffee shop (${Number(state.data.otherPercent)}%)` : 'No'],
          ['People working in the business', state.employees ?? 'Not answered'], ['Expected annual revenue', text(state.data.revenue)],
        ]}/>
      </ReviewRow>
      <ReviewRow label={label('package')} editLabel={`Edit ${label('package')}`} onEdit={edit('08-2-recommendation')}
        summary={`${packageNames[selected]} · ${PACKAGE_PRICES[selected]} a month · ${followUp ? 'partner follow-up requested' : 'no partner follow-up'}`}>
        <DefinitionGrid items={[
          ['Package', packageNames[selected]], ['Monthly fee', `${PACKAGE_PRICES[selected]} a month`],
          ['Advisor follow-up about payment terminals and payroll partners', followUp ? 'Yes' : 'No', true],
        ]}/>
      </ReviewRow>
      <ReviewRow label={label('people')} editLabel={`Edit ${label('people')}`} onEdit={edit('05-1-people-exact')}
        summary={`${state.people.length} people · ownership adds up to ${ownershipTotal(state)}%`}>
        <ul className="review-people">{state.people.map((person) => <li key={person.id}>
          <span className="review-person-name"><strong>{person.firstName} {person.lastName}</strong>{person.primary ? ' (you)' : ''} · {person.title}</span>
          <span className="review-person-role">{roleWords(person)}</span>
          <span className="review-person-share">{person.owner ? `${person.ownership}%` : '—'}</span>
        </li>)}</ul>
        <p className="review-signing">Signing: {countWord(text(state.data.openingSigners))} {countWord(text(state.data.openingSigners)) === 'one' ? 'signer' : 'signers'} to open accounts, {countWord(text(state.data.loanSigners))} for loans, {countWord(daySigners)} for day-to-day transactions.{invitees.length > 0 && ` ${joinNames(invitees)} ${invitees.length === 1 ? 'gets' : 'get'} an email after you submit.`}{daySigners !== 'One signer' && ' You’ll upload a Signing Authority Resolution after you submit.'}</p>
      </ReviewRow>
      <ReviewRow label={label('you_id')} editLabel={`Edit ${label('you_id')}`} onEdit={edit('06-0-personal-info')}
        summary={`${text(state.data.firstName)} ${text(state.data.lastName)} · ${homeShort} · identity verified`}>
        <DefinitionGrid items={[
          ['Legal name', `${text(state.data.firstName)} ${text(state.data.lastName)}`], ['Date of birth', `** / ** / ${text(state.data.dobYear)}`],
          ['Email', text(state.data.email)], ['Mobile phone', maskedPhone(marie?.mobile ?? '')],
          ['Home address', text(state.data.homeAddress)], ['Mailing address', text(state.data.homeMailingSame) === 'Yes' ? 'Same as home address' : text(state.data.homeMailing)],
          ['Occupation', text(state.data.occupation)], ['Employment', text(state.data.employment)],
          ['Role in the company', `${text(state.data.marieTitle, marie?.title ?? 'President')}, owner and authorized signer`], ['Preferred language', state.language === 'fr' ? 'Français' : 'English'],
        ]}/>
        <p className="small muted">Why we ask: by law, we must confirm the identity of everyone who opens a business account.</p>
      </ReviewRow>
      <ReviewRow label={label('tax')} editLabel={`Edit ${label('tax')}`} onEdit={edit('07-1-tax-residency')}
        summary={`Business tax resident of ${joinNames(taxCountries)} · ${state.usPerson ? 'a U.S. person' : 'not a U.S. person'} · ${pep === 'No' ? 'no politically exposed persons' : 'politically exposed person declared'}`}>
        <DefinitionGrid items={[
          ['Business is a tax resident of', taxCountries.join(', ')],
          ['Business is a U.S. person', state.usPerson ? 'Yes' : 'No'],
          ['U.S. taxpayer number', state.usPerson ? text(state.data.usTinNumber, 'Not answered') : 'Not applicable'],
          ['Account used on behalf of someone else', text(state.data.thirdParty, 'Not answered')],
          ['Politically exposed person', pep === 'No' ? 'No one in this application' : text(state.data.pep, 'Not answered')],
          ...(text(state.data.monthlyCash) ? [['Cash handled in a typical month', text(state.data.monthlyCash)] as [string, string]] : []),
        ]}/>
        <p className="small muted">Why we ask: Canadian and international tax rules require us to confirm where the business pays tax and who owns or controls it.</p>
      </ReviewRow>
    </section>
    <p className="review-footnote small muted">Your identity was verified with your {idType}, so your legal name and date of birth can’t be changed here. If either is wrong, call us at <span className="phone">{PHONE}</span>. Once you submit, you can’t change your answers online.</p>
  </>
}

/* 09-6 Sign and submit (applicant). Legal-pending wording sits behind flags in placeholders.ts (OQ-87).
   The signer's agreement (11-7) stays on AgreementForm. */
export function SignAndSubmitForm({ failed = false }: { failed?: boolean }) {
  const { state, set, go, showToast, setSubmitFailNext, markSubmitted } = useApp()
  const marie = state.people.find((person) => person.primary)
  const expected = marie ? `${marie.firstName} ${marie.lastName}` : 'Marie Tremblay'
  const invitees = state.people.filter((person) => person.signer && !person.primary).map((person) => `${person.firstName} ${person.lastName}`)
  const checks = boolArray(state.data.agreementChecks, 3)
  const signature = text(state.data.signature)
  const [attempts, setAttempts] = useState(0)
  const [busy, setBusy] = useState(false)
  const attempted = attempts > 0
  const docs = [['Account Agreement for business banking', '24'], ['Fee Guide for business services', '12'], ['Privacy Notice', '6']]
  const combinedError = 'Check this box to confirm you’ve read and agree to the three documents.'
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
  const statement = `By signing, you confirm that your answers are accurate and complete, and that you’re authorized to open this account for ${state.legalName}${state.legalName.endsWith('.') ? '' : '.'} National Bank will verify your identity and may share information with fraud-prevention services. A typed signature on these three documents has the same legal effect as a handwritten one.`
  return <>
    {attempted && errorItems.length > 0 && <ErrorSummary key={attempts} title="There’s information to confirm" items={errorItems}/>}
    <PageHeader eyebrow="Review and sign · Part 2 of 2" title="Sign and submit" lead={`You’re signing for ${state.legalName} as its ${(marie?.title ?? 'President').toLowerCase()} and an authorized signer.`}/>
    {failed && <Alert tone="error" title="We couldn’t submit your application">Your answers are still here. Check your connection and select {SIGNING_BUTTON_LABELS.applicant} again. If it still doesn’t work, call us at <span className="phone">{PHONE}</span>.</Alert>}
    {!SHORT_SIGNING_STATEMENT && <Card title="What signing means" subtitle="When you sign, you confirm that:"><ul className="check-list">{[`The information you gave is accurate and complete, and you’re authorized to open this account for ${state.legalName}.`, 'National Bank will verify your identity and may share information with fraud-prevention services.', 'The account terms and fees in the documents below apply.', 'Your typed e-signature has the same legal effect as a handwritten one.'].map((item) => <li key={item}><Check size={16}/>{item}</li>)}</ul></Card>}
    <Card title="Three documents to read" subtitle={OPEN_ONLY_DOCUMENTS ? 'Each opens in a new tab. We email you copies after you submit.' : 'Open each document to read it. You can download or print a copy.'}>
      <ul className="sign-docs">{docs.map(([name, pages]) => <li key={name}>
        <FileText size={20} className="sign-doc-icon" aria-hidden="true"/>
        <strong className="sign-doc-name">{name}</strong>
        <span className="sign-doc-meta small muted">PDF · {pages} pages</span>
        <span className="sign-doc-actions">
          <a className="link" href="about:blank" target="_blank" rel="noopener" aria-label={`Open ${name} (PDF, opens in a new tab)`}>Open</a>
          {!OPEN_ONLY_DOCUMENTS && <><LinkButton aria-label={`Download PDF of ${name}`} onClick={() => showToast('PDF download started')}><Download size={14} aria-hidden="true"/>Download PDF</LinkButton><LinkButton aria-label={`Print ${name}`} onClick={() => window.print()}>Print</LinkButton></>}
        </span>
      </li>)}</ul>
      {COMBINED_AGREEMENT_CHECK
        ? <Checkbox id="agreement-check-0" checked={checks.every(Boolean)} onChange={(value) => set('agreementChecks', [value, value, value])} label="I’ve read and agree to the Account Agreement, the Fee Guide and the Privacy Notice." error={attempted && missing.length ? combinedError : undefined}/>
        : docs.map(([name], index) => <Checkbox id={`agreement-check-${index}`} key={name} checked={checks[index]} onChange={(value) => set('agreementChecks', checks.map((check, i) => i === index ? value : check))} label={`I have read and understand the ${name}.`} error={attempted && !checks[index] ? `Confirm that you have read the ${name}.` : undefined}/>)}
    </Card>
    <Card title="Electronic signature">
      <div className="form-row sign-fields">
        <Field id="signature" label="Type your full legal name" helper={`It must match your verified ID: ${expected}.`} helperPosition="after" autoComplete="name" value={signature} onChange={(value) => set('signature', value)} error={attempted && !signatureValid ? `Type your full legal name exactly as shown: ${expected}.` : undefined}/>
        <Field id="signature-date" label="Date" value={today} readOnly width="w296"/>
      </div>
      {SHORT_SIGNING_STATEMENT ? <p className="sign-statement small">{statement}</p> : <Alert>Your electronic signature has the same legal value as a handwritten signature. It applies to the 3 documents above.</Alert>}
    </Card>
    <section className="sign-after" aria-labelledby="sign-after-title">
      <h2 id="sign-after-title" className="sign-after-title">After you submit</h2>
      <p>Once you submit, you can’t change your answers online.</p>
      <ol className="number-list">
        {invitees.length > 0 && <li><span className="number-circle">1</span>We email {joinNames(invitees)} a secure link to verify identity and sign.</li>}
        <li><span className="number-circle">{invitees.length > 0 ? 2 : 1}</span>We review your application. It usually takes {REVIEW_TIME}.</li>
        <li><span className="number-circle">{invitees.length > 0 ? 3 : 2}</span>You can follow every step on your application status page.</li>
      </ol>
    </section>
    <ActionBar back="09-1-review" backLabel="Back to review" continueLabel={SIGNING_BUTTON_LABELS.applicant} onContinue={submit} busy={busy}/>
  </>
}
