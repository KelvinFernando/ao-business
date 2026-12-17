import { activityErrors } from '../flow/activities'
import { useEffect, useState } from 'react'
import { Radio, RadioGroup } from '@ui-sdk/react/radio'
import { Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, Bell, Check, Clock3, Mail } from 'lucide-react'
import { ActionBar, Alert, Badge, Button, Card, DialogButton, Checkbox, ChoiceTiles, Field, LinkButton, Modal, SelectField, StatusIcon, StatusTracker } from '../components/ui'
import { statusWord } from '../components/status'
import { formatLongDate, formatTime, submittedAt } from '../components/dates'
import { array, bool, chosenPackage, isSectionAvailable, ownershipTotal, pronounsOf, reviewLocked, sectionStatus, text, useApp, type PackageId } from '../state/AppState'
import { AgreementForm, DefinitionGrid, PackageRecommendation, PageHeader, ReviewCards, SignAndSubmitForm } from './shared'
import { applicationSectionOrder, REVIEW_LABEL, routeForSection, sectionConfigs, type ApplicationSectionId } from '../flow/sections'
import { ADVISOR_CALLBACK, PACKAGE_NAMES, PACKAGE_PRICES, PHONE, REVIEW_TIME, SHORT_INCLUDED_LIST } from '../config/placeholders'

const packageInfo={digital:[PACKAGE_NAMES.digital,PACKAGE_PRICES.digital],hybrid:[PACKAGE_NAMES.hybrid,PACKAGE_PRICES.hybrid],premium:[PACKAGE_NAMES.premium,PACKAGE_PRICES.premium]} as const

export function NeedsScreen() {
  const { state, set, setSection, go } = useApp()
  const toggle = (key: string, value: string, none?: string) => {
    const current = array(state.data[key])
    const next = current.includes(value) ? current.filter((item) => item !== value) : value === none ? [value] : [...current.filter((item) => item !== none), value]
    set(key, next)
  }
  const [startingName, startingFee] = packageInfo[state.startingPackage]
  const businessComplete = sectionStatus(state, 'business').status === 'complete'
  const employeeCount = Number(state.employees ?? 0)
  const employeeRange = employeeCount === 0 ? 'No employees' : employeeCount <= 5 ? '1 to 5' : employeeCount <= 20 ? '6 to 20' : 'More than 20'
  const answered = [text(state.data.payrollManager), array(state.data.international).length > 0, array(state.data.suppliers).length > 0, array(state.data.projects).length > 0].filter(Boolean).length
  return <>
    <PageHeader eyebrow="Package and services · Part 1 of 2" title={`How will ${state.legalName} use its account?`} lead="Answer 4 quick questions to check your package still fits. It takes about a minute."/>
    <Card className="starting-package-card"><p className="eyebrow">YOU STARTED WITH</p><strong>{startingName} · {startingFee}/month</strong><p className="small muted">These questions check it still fits. You can keep it or choose another on the next page.</p></Card>
    <Card title="From your business information" className="business-info-card"><div className="row-between"><span className="muted">Industry</span><span>{text(state.data.industry)}</span></div><div className="row-between"><span className="muted">Employees</span><span>{employeeRange}</span></div><LinkButton onClick={() => go('04-1-business-details')}>{businessComplete ? 'Change in Business' : 'Add in Business'}</LinkButton></Card>
    <Alert>An estimate is fine. We use your answers to check your package, not to decide on your application. You can keep the {startingName} or choose another on the next page.</Alert>
    <Card>
      <div className="row-between"><strong>4 questions · all on this page</strong><Badge tone="success">{answered} of 4 answered</Badge></div>
      {employeeCount > 0 && <div className="panel"><p className="field-label">How often do you pay employees?</p><ChoiceTiles label="How often do you pay employees?" columns={4} name="payFrequency" value={text(state.data.payFrequency)} onChange={(value) => set('payFrequency', value)} options={['Weekly', 'Every 2 weeks', 'Monthly', 'As needed']}/></div>}
      <hr className="divider"/>
      <p className="field-label">1. Who manages payroll?</p><ChoiceTiles label="1. Who manages payroll?" name="payrollManager" value={text(state.data.payrollManager)} onChange={(value) => set('payrollManager', value)} options={['I do it myself', 'My accountant', 'A bookkeeper or office manager', 'Doesn’t apply']}/>
      <Checkbox boxed checked={bool(state.data.payrollOptIn)} onChange={(value) => set('payrollOptIn', value)} label="Yes, I’d like to learn about payroll solutions"/>
      <hr className="divider"/>
      <p className="field-label">2. Does the business deal with other countries?</p><p className="helper">Select all that apply.</p><ChoiceTiles label="2. Does the business deal with other countries?" type="checkbox" name="international" value={array(state.data.international)} onChange={(value) => toggle('international', value, 'None of these')} options={['Receive payments from clients abroad', 'Pay suppliers abroad', 'Send international wires', 'Receive international wires', 'Buy or sell foreign currency', 'None of these']}/>
      <hr className="divider"/>
      <p className="field-label">3. How does the business pay its suppliers?</p><p className="helper">Select all that apply.</p><ChoiceTiles label="3. How does the business pay its suppliers?" type="checkbox" name="suppliers" value={array(state.data.suppliers)} onChange={(value) => toggle('suppliers', value, 'We don’t pay suppliers regularly')} options={['Cheque', 'Interac e-Transfer', 'Electronic funds transfer (EFT)', 'Pre-authorized debit (PAD)', 'Wire transfer', 'We don’t pay suppliers regularly']}/>
      <hr className="divider"/>
      <p className="field-label">4. Any projects or big expenses coming up?</p><p className="helper">Select all that apply.</p><ChoiceTiles label="4. Any projects or big expenses coming up?" type="checkbox" name="projects" value={array(state.data.projects)} onChange={(value) => toggle('projects', value, 'Nothing planned')} options={['Equipment', 'Inventory', 'Vehicle', 'Expanding the business', 'Technology', 'Nothing planned']}/>
    </Card>
    <ActionBar back="01-0-overview" continueLabel="See my recommendation" onContinue={() => { setSection('package', { status: 'in_progress', progress: { done: 1, total: 2 } }); go('08-2-recommendation') }}/>
  </>
}

function PackageCompareModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setPackage } = useApp()
  if (!open) return null
  const rows = [['Monthly fee', PACKAGE_PRICES.digital, PACKAGE_PRICES.hybrid, PACKAGE_PRICES.premium], ['Monthly fee reduction', '$0 with eligible card', '—', '$0 with $80,000+ balance; $80 with eligible card'], ['Digital transactions', 'Unlimited', '10 digital or assisted', 'Unlimited'], ['Assisted transactions', 'Not included', 'Included in the 10', '100'], ['Cheque deposits', 'Unlimited (ABM, mobile, scanner)', 'Unlimited', 'Unlimited'], ['Interac e-Transfers', '12', '2', 'Unlimited'], ['Cash deposits', 'Not included (fees apply)', 'Not included', 'Included'], ['Clover batch deposits', 'Included', '—', '—']]
  return <Modal title="Compare business packages" className="compare-modal" onClose={onClose} footer={<DialogButton onClick={onClose}>Done</DialogButton>}>
    <p>See what each package includes side by side. You can pick any package.</p>
    <div className="compare-modal-table"><RadioGroup aria-label="Select a package" value={chosenPackage(state)} onValueChange={(next)=>next&&setPackage(next as PackageId)} className="compare-radio-group"><table className="data-table compare-table"><thead><tr><th>Select a package</th>{(['digital', 'hybrid', 'premium'] as const).map((id) => <th key={id} className={chosenPackage(state) === id ? 'selected' : ''}><label className="stack-sm"><Radio value={id} className="radio-dot"/><span>{packageInfo[id][0]}</span>{id === chosenPackage(state) && <Badge tone="primary">Your chosen package</Badge>}</label></th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row[0]}>{row.map((cell, index) => <td key={index} className={index > 0 && chosenPackage(state) === (['digital', 'hybrid', 'premium'] as const)[index - 1] ? 'selected' : ''}>{cell}</td>)}</tr>)}<tr><td/>{[0, 1, 2].map((index) => <td key={index}><a href="about:blank" target="_blank" rel="noopener">Full details and fees</a></td>)}</tr></tbody></table></RadioGroup></div>
    <p className="small muted">Source: nbc.ca. Other fees may apply. Partner solutions aren’t included in any package. Nothing is charged now.</p>
  </Modal>
}

export function RecommendationScreen({ hybrid = false }: { hybrid?: boolean }) {
  const { state, set, go, showToast, setSection } = useApp()
  const location = useLocation()
  const variant = new URLSearchParams(location.search).get('v')
  const isHybrid = hybrid || variant === 'suggest-hybrid'
  const suggested = isHybrid ? 'hybrid' : 'digital'
  const [startingName] = packageInfo[state.startingPackage]
  const [chosenName] = packageInfo[chosenPackage(state)]
  const [manualCompare, setManualCompare] = useState(false)
  useEffect(() => { const open = () => setManualCompare(true); window.addEventListener('dco-compare-packages', open); return () => window.removeEventListener('dco-compare-packages', open) }, [])
  const compareOpen = manualCompare || variant === 'compare'
  const closeCompare = () => { setManualCompare(false); if (variant === 'compare') go('08-2-recommendation') }
  const stillFits = suggested === state.startingPackage
  const title = stillFits ? `The ${startingName} still fits` : `The ${packageInfo[suggested][0]} may fit better`
  const changeAnswers = <LinkButton onClick={() => go('08-1-needs')}>Change answers</LinkButton>
  const lead = stillFits
    ? <>It matches your answers. Switch any time before you sign. {changeAnswers}</>
    : <>The {startingName} doesn’t include assisted (in-branch) transactions, so fees may apply if you need them. The {PACKAGE_NAMES.hybrid} includes 10 digital or assisted transactions a month. Switch any time before you sign. {changeAnswers}</>
  const continueLabel = chosenPackage(state) === state.startingPackage ? `Keep ${chosenName}` : `Choose ${chosenName}`
  return <>
    <PageHeader eyebrow="Package and services · Part 2 of 2" title={title} lead={lead}/>
    <PackageRecommendation suggested={suggested}/>
    <Checkbox checked={bool(state.data.partnerFollowUp)} onChange={(value) => set('partnerFollowUp', value)} label="Have an advisor tell me about payment and payroll solutions from our partners (optional)" helper="Nothing is set up now. Partner solutions have their own terms and fees."/>
    {!SHORT_INCLUDED_LIST && <Card title="Included with every business account" subtitle="Whatever package you choose, you get these at no extra cost."><div className="definition-grid">{['Online banking', 'Mobile banking', 'Bill payments', 'Government remittances', 'Mobile cheque deposit', 'Interac e-Transfer Autodeposit', 'Unlimited incoming Interac e-Transfers'].map((item) => <span key={item}><Check className="text-success" size={16}/> {item}</span>)}</div></Card>}
    <p className="small muted package-closing-note">Nothing is charged now. Fees start after approval.{SHORT_INCLUDED_LIST ? ' Every package includes online and mobile banking, bill payments and unlimited incoming Interac e-Transfers.' : ' You can change package later.'} <LinkButton onClick={() => { set('requestCall', true); showToast(`A specialist will call you within ${ADVISOR_CALLBACK}`) }}>Request a call</LinkButton></p>
    {bool(state.data.requestCall) && <Alert tone="success">A business banking specialist will call you within {ADVISOR_CALLBACK}.</Alert>}
    <ActionBar back={variant === 'edit-review' ? '09-1-review' : '08-1-needs'} hint={variant === 'edit-review' ? undefined : `Next: ${sectionConfigs.people.label}`} continueLabel={continueLabel} onContinue={() => { setSection('package', { status: 'complete' }); go(variant === 'edit-review' ? '09-1-review' : ownershipTotal(state) === 100 ? '05-1-people-exact' : '05-1-people-under') }}/>
    <PackageCompareModal open={compareOpen} onClose={closeCompare}/>
  </>
}

export function CompareScreen() {
  const {state,setPackage,go}=useApp(); const [name,fee]=packageInfo[chosenPackage(state)]
  const rows=[['Monthly fee','$7','$10','$100'],['Monthly fee reduction','$0 with eligible card','—','$0 with $80,000+ balance; $80 with eligible card'],['Digital transactions','Unlimited','10 digital or assisted','Unlimited'],['Assisted transactions','Not included','Included in the 10','100'],['Cheque deposits','Unlimited (ABM, mobile, scanner)','Unlimited','Unlimited'],['Interac e-Transfers','12','2','Unlimited'],['Cash deposits','Not included (fees apply)','Not included','Included'],['Clover batch deposits','Included','—','—']]
  return <><PageHeader eyebrow="Package and services · Part 2 of 2" title="Compare business packages" lead="See what each package includes side by side. Your recommended package is selected, but you can pick any of them."/><Card style={{overflowX:'auto'}}><RadioGroup aria-label="Select a package" value={chosenPackage(state)} onValueChange={(next)=>next&&setPackage(next as PackageId)} className="compare-radio-group"><table className="data-table compare-table"><thead><tr><th>Select a package</th>{(['digital','hybrid','premium'] as const).map(id=><th key={id} className={chosenPackage(state)===id?'selected':''}><label className="stack-sm"><Radio value={id} className="radio-dot"/><span>{packageInfo[id][0]}</span>{id===chosenPackage(state)&&<Badge tone="primary">Your chosen package</Badge>}</label></th>)}</tr></thead><tbody>{rows.map(row=><tr key={row[0]}>{row.map((cell,i)=><td key={i} className={i>0&&chosenPackage(state)===(['digital','hybrid','premium'] as const)[i-1]?'selected':''}>{cell}</td>)}</tr>)}<tr><td/>{[0,1,2].map(i=><td key={i}><a href="about:blank" target="_blank" rel="noopener">Full details and fees</a></td>)}</tr></tbody></table></RadioGroup></Card><p className="small muted">Source: nbc.ca. Other fees may apply. Partner solutions aren’t included in any package. Nothing is charged now. Fees start after approval and you can change package later.</p><ActionBar back="08-2-recommendation" continueLabel={`Continue with ${name} – ${fee}/month`} onContinue={()=>go('09-1-review')}/></>
}

/* Review and submit stays locked until every application section is complete. The page says how many are left,
   in a full sentence, and lists each one. Sections that are open link to their first open question;
   later sections open in order and show “Not started”, the same as the overview (audit F2). */
function ReviewLocked() {
  const { state, go, setSection } = useApp()
  const unfinished = applicationSectionOrder.filter((section) => sectionStatus(state, section).status !== 'complete')
  const fixSections = new Set(state.pendingAttention.map((entry) => entry.section))
  const toFix = fixSections.size
  // Sections still to finish that are not already counted as needing a fix.
  const toFinish = unfinished.filter((section) => !fixSections.has(section)).length
  const plural = (count: number) => `${count} ${count === 1 ? 'section' : 'sections'}`
  const sentence = toFix > 0
    ? (toFinish > 0 ? `Fix ${plural(toFix)} and finish ${toFinish} more to review and submit.` : `Fix ${plural(toFix)} to review and submit.`)
    : `Finish ${toFinish} more ${toFinish === 1 ? 'section' : 'sections'} to review and submit.`
  const open = (section: ApplicationSectionId) => {
    if (sectionStatus(state, section).status === 'not_started') setSection(section, { status: 'in_progress', progress: { done: 0, total: sectionConfigs[section].parts.length } })
    go(routeForSection(state, section))
  }
  return <>
    <PageHeader eyebrow={REVIEW_LABEL} title={`${REVIEW_LABEL} is locked`} lead={`Complete all ${applicationSectionOrder.length} sections and fix anything that needs attention before you review and submit.`}/>
    <Alert tone="warning">{sentence}</Alert>
    <Card className="overview-list-card" aria-labelledby="locked-list-title">
      <div className="overview-list-heading"><h2 id="locked-list-title">Still to do</h2><p className="small muted">Each section opens after the one before it.</p></div>
      <ul className="overview-list">{unfinished.map((section) => {
        const current = sectionStatus(state, section)
        const available = isSectionAvailable(state, section)
        const label = sectionConfigs[section].label
        const status = available ? current.status : 'locked'
        const detail = available ? current.reason : undefined
        return <li key={section} className={`overview-row status-${status}`}>
          <StatusIcon status={status === 'locked' ? 'not_started' : status}/>
          <div className="overview-row-copy"><h3>{available ? <LinkButton onClick={() => open(section)}>{label}</LinkButton> : label}</h3><p className="small muted">{statusWord(status, { waitingOn: current.waitingOn })}{detail ? ` · ${detail}` : ''}</p></div>
        </li>
      })}</ul>
    </Card>
    <Button variant="secondary" onClick={() => go('01-0-overview')}>Back to application overview</Button>
  </>
}

/* Review and submit is two steps: 09-1 Review your answers (Part 1 of 2), 09-6 Sign and submit your application (Part 2 of 2). */
export function ReviewScreen({ dependency = false }: { dependency?: boolean }) {
  const { state, go } = useApp()
  const location = useLocation()
  void dependency
  // Old links to the embedded agreement (#sign) now open the sign step.
  if (location.hash === '#sign') return <Navigate to="/09-6-agreement" replace/>
  if (reviewLocked(state)) return <ReviewLocked/>
  if (Object.keys(activityErrors(state.data)).length) return <Navigate to="/04-4-industry?v=edit-review&checkActivities=1" replace/>
  return <>
    <PageHeader eyebrow="Review and submit · Part 1 of 2" title="Review your answers" lead="Check your answers. To fix something, select Edit. You’ll come straight back here."/>
    <ReviewCards/>
    <ActionBar back="01-0-overview" continueLabel="Continue to sign" onContinue={() => go('09-6-agreement')}/>
  </>
}

export function SignScreen({ failed = false }: { failed?: boolean }) {
  const { state, set } = useApp()
  // Demo jump-to only: the real flow reaches 09-5 after ticking the box and signing, so fill both when 09-5 opens blank.
  const blank = failed && !text(state.data.signature)
  const name = state.people.find((person) => person.primary)
  useEffect(() => { if (blank && name) { set('agreementChecks', [true, true, true]); set('signature', `${name.firstName} ${name.lastName}`) } }, [blank, name, set])
  if (reviewLocked(state)) return <ReviewLocked/>
  if (Object.keys(activityErrors(state.data)).length) return <Navigate to="/04-4-industry?v=edit-review&checkActivities=1" replace/>
  return <SignAndSubmitForm failed={failed}/>
}

export function EditBusinessScreen() {
  const {state,set,go}=useApp()
  const [showNumber,setShowNumber]=useState(false)
  const [form,setForm]=useState({
    legalBusinessName:text(state.data.legalBusinessName),
    operatingName:text(state.data.operatingName),
    structure:'Corporation (Québec)',
    industry:'Full-service restaurants (722511)',
    businessAddress:'1250 boul. Saint-Martin O, Laval QC H7S 1M9',
  })
  const update=(key:keyof typeof form,value:string)=>setForm(current=>({...current,[key]:value}))
  const save=()=>{Object.entries(form).forEach(([key,value])=>set(key,value));go(form.industry==='Bakeries and pastry shops'?'09-1-review':'09-3-review-dependency',form.industry==='Bakeries and pastry shops'?'default':'dependency')}
  return <><PageHeader eyebrow="Review and submit · Editing" title="Edit business information" lead="Make your changes, then save. You’ll go straight back to the review page."/><Card><div className="form-row"><Field label="Legal business name" value={form.legalBusinessName} onChange={v=>update('legalBusinessName',v)}/><Field label="Trade name (optional)" value={form.operatingName} onChange={v=>update('operatingName',v)}/></div><div className="form-row"><SelectField label="Business structure" value={form.structure} onChange={v=>update('structure',v)} options={['Corporation (Québec)','Partnership','Sole proprietorship']}/><Field label="Business number" value={showNumber?'117 123 789':'*** *** 789'} onChange={()=>{}} readOnly trailing={<LinkButton aria-label={showNumber?'Hide business number':'Show business number'} onClick={()=>setShowNumber(!showNumber)}>{showNumber?'Hide':'Show'}</LinkButton>}/></div><Field label="Industry" value={form.industry} onChange={v=>update('industry',v)} helper="Start typing and choose the closest match."/><Alert>Changing your industry can change the questions we need to ask. If it does, we’ll show you what to update when you return to the review page.</Alert><Field label="Business address" value={form.businessAddress} onChange={v=>update('businessAddress',v)}/></Card><div className="action-bar"><Button variant="secondary" onClick={()=>go('09-1-review')}>Cancel</Button><Button onClick={save}>Save and return to review</Button></div></>
}

export function SubmittedScreen() {
  const { go, state } = useApp()
  const isSoleProp = text(state.data.structure) === 'Sole proprietorship'
  const applicant = state.people.find((person) => person.primary)
  const applicantFirst = applicant?.firstName || text(state.data.firstName, 'Marie')
  const otherSigners = isSoleProp ? [] : state.people.filter((person) => person.signer && !person.primary)
  const [signer] = otherSigners
  const { object, possessive } = otherSigners.length === 1 ? pronounsOf(signer) : pronounsOf()
  const signerNames = otherSigners.map((person) => `${person.firstName} ${person.lastName}`)
  const waitingOn = signerNames.length < 2 ? signerNames.join('') : `${signerNames.slice(0, -1).join(', ')} and ${signerNames[signerNames.length - 1]}`
  const sent = submittedAt(state.submitted)
  const submittedOn = `${formatLongDate(sent)}, ${formatTime(sent)}`
  return <>
    <span className="icon-circle success large"><Check size={32}/></span>
    <PageHeader title={`Your part is done, ${applicantFirst}`} lead={`We received the application for ${state.legalName}${state.legalName.endsWith('.') ? '' : '.'} ${otherSigners.length ? `Our review starts once ${waitingOn} ${otherSigners.length === 1 ? 'verifies' : 'verify'} ${possessive} identity and ${otherSigners.length === 1 ? 'signs' : 'sign'}.` : 'Our review starts now.'}`}/>
    <Card className="status-card"><p><Mail size={16}/> We’ve emailed a confirmation to {text(state.data.email)}.</p><p><Bell size={16}/> We’ll email you and update your application status page at each stage.</p><p><Clock3 size={16}/> Review usually takes {REVIEW_TIME} after everyone signs. We’ll only contact you if we need more information.</p></Card>
    <Card className="application-summary"><div className="summary-heading"><span className="muted">Business account application</span><div className="row-between"><h2>{state.legalName}</h2>{otherSigners.length ? <Badge tone="warning">Waiting for another signer</Badge> : <Badge tone="tint">Ready for review</Badge>}</div></div>{otherSigners.length > 0 && <p>Your application is on hold until every authorized signer completes their part.</p>}<hr className="divider"/><DefinitionGrid items={[["Reference", state.reference], ["Submitted on", submittedOn], ["Product", packageInfo[chosenPackage(state)][0]]]}/></Card>
    {signer && <Card title={`What ${signer.firstName} needs to do`} subtitle={`We emailed ${signer.firstName} a secure link that’s unique to ${object}.`}><ol className="number-list">{[
      ['Consent', `Allow us to collect, use and verify ${possessive} information.`],
      ['Confirm your details', `Check what Marie entered and add the details only ${pronounsOf(signer).subject} can give.`],
      ['Verify your identity', 'Use valid government-issued photo ID, like a driver’s licence or passport.'],
      ['Review and sign', 'Accept the account agreement electronically.'],
    ].map(([title, body], index) => <li key={title}><span className="number-circle">{index + 1}</span><div><strong>{title}</strong><p className="small muted">{body}</p></div></li>)}</ol></Card>}
    <StatusTracker mode={otherSigners.length ? 'submitted' : 'review'}/>
    <Alert>You can no longer change your answers online. If something is wrong, call us at {PHONE} and give your reference number.</Alert>
    <div className="row"><Button onClick={() => go('10-1-status-waiting-signer')}>See application status<ArrowRight size={16}/></Button><a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a></div>
  </>
}

export { AgreementForm }
