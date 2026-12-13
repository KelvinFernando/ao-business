import { useEffect, useState } from 'react'
import { Button as UiButton } from '@ui-sdk/react/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import { useLocation } from 'react-router-dom'
import { Camera, Check, ChevronDown, CircleCheck, IdCard, Info, Landmark, LoaderCircle, LockKeyhole, MessageSquare, Phone, Plus, Smartphone, Video } from 'lucide-react'
import { ActionBar, Alert, Badge, Button, Card, Checkbox, ChoiceTiles, DateField, EditLink, ErrorSummary, Field, LinkButton, MonthYearField, QRCode, SelectField, StructuredAddressFields, YesNo, type AddressSuggestion } from '../components/ui'
import { array, bool, isIdentityLocked, reviewLocked, text, useApp } from '../state/AppState'
import { identityProvider, type IdentityOutcome } from '../identity/IdentityProvider'
import { PageHeader } from './shared'
import { sectionConfigs } from '../flow/sections'
import { ADVISOR_HOURS, APPLICATION_KEPT_DAYS, IDV_CODE_MINUTES } from '../config/placeholders'

const homeAddressOptions: AddressSuggestion[] = [
  { street: '4820 rue Fabre', city: 'Montréal', province: 'Quebec', postal: 'H2J 3V8' },
  { street: '4820 avenue du Parc', city: 'Montréal', province: 'Quebec', postal: 'H2V 4E6' },
  { street: '1250 boul. Saint-Martin O', city: 'Laval', province: 'Quebec', postal: 'H7S 1M9' },
]

export function PersonalInfoScreen({ signer=false }: { signer?:boolean }) {
  const {state,set,setSection,go,setOverlay}=useApp(); const [attempted,setAttempted]=useState(false); const [postalTouched,setPostalTouched]=useState(false)
  const location=useLocation()
  const editingReview=!signer&&new URLSearchParams(location.search).get('v')==='edit-review'
  const idLocked=!signer&&isIdentityLocked(state)
  const key=(name:string)=>signer?`signer${name}`:`${name.charAt(0).toLowerCase()}${name.slice(1)}`
  const street=text(state.data[key('HomeStreet')])
  const city=text(state.data[key('HomeCity')])
  const province=text(state.data[key('HomeProvince')])
  const postal=text(state.data[key('HomePostal')])
  const moveMonth=text(state.data[key('HomeMoveMonth')])
  const moveYear=text(state.data[key('HomeMoveYear')])
  const syncHomeAddress=(s:string,c:string,p:string,pc:string)=>set(key('HomeAddress'),[s,c,p,pc].filter(Boolean).join(', '))
  const updateHomePart=(part:'HomeStreet'|'HomeCity'|'HomeProvince'|'HomePostal',value:string)=>{
    set(key(part),value)
    syncHomeAddress(part==='HomeStreet'?value:street,part==='HomeCity'?value:city,part==='HomeProvince'?value:province,part==='HomePostal'?value:postal)
  }
  const chooseHomeAddress=(option:AddressSuggestion)=>{
    set(key('HomeStreet'),option.street); set(key('HomeCity'),option.city); set(key('HomeProvince'),option.province); set(key('HomePostal'),option.postal)
    syncHomeAddress(option.street,option.city,option.province,option.postal)
  }
  const badPostal=!/^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/.test(postal)
  const errors: Record<string,string>={}
  if(!street.trim()) errors['home-street']='Enter your street address.'
  if(!city.trim()) errors['home-city']='Enter your city.'
  if(!province.trim()) errors['home-province']='Choose a province or territory.'
  if(badPostal) errors['home-postal']='Enter a postal code in the format A1A 1A1'
  if(!moveMonth||!/^\d{4}$/.test(moveYear.trim())) errors.homeMoveDate='Enter the month and year you moved to this address.'
  const signerIncomplete=signer&&['signerDobDay','signerDobMonth','signerDobYear','signerMobile','signerOccupation','signerEmployment'].some(field=>!text(state.data[field]).trim())
  const next=()=>{setAttempted(true);if(Object.keys(errors).length)return;if(signer&&(signerIncomplete||!bool(state.data.signerConfirm)))return;if(editingReview)return go('09-1-review');if(!signer&&!idLocked)setSection('you_id',{status:'in_progress',progress:{done:1,total:2}});go(signer?'11-6-signer-identity':idLocked?'01-0-overview':'06-1-idv-get-ready')}
  const postalError=(postalTouched||attempted)&&badPostal?'Enter a postal code in the format A1A 1A1':undefined
  const lockedDob=`${text(state.data.dobMonth,'March')} ${text(state.data.dobDay,'14')}, ${text(state.data.dobYear,'1984')}`
  return <>{signer&&<Alert tone="warning" title="There’s no separate review step">Check each answer carefully before you continue. You won’t see a summary of your information before you sign.</Alert>}{attempted&&(Object.keys(errors).length>0||(signer&&(signerIncomplete||!bool(state.data.signerConfirm))))&&<ErrorSummary title="There’s information to fix" items={[...Object.entries(errors).map(([id,label])=>({id,label})),...(signerIncomplete?[{id:'signerFirstName',label:'Complete all required personal information, including date of birth, mobile phone, and occupation.'}]:[]),...(signer&&!bool(state.data.signerConfirm)?[{id:'signerConfirm',label:'Confirm that the information on this page is accurate and complete.'}]:[])]}/>}<PageHeader eyebrow={signer?'Step 2 of 4':`${sectionConfigs.you_id.label} · Part 1 of 2`} title="Your personal information" lead={signer?'We need this to confirm who you are. It must match your government-issued ID.':idLocked?'Your legal name and date of birth are locked after identity verification. You can still update your contact, address, and employment details.':'As the person opening this account, we need to confirm who you are. Enter your details exactly as they appear on your government-issued ID.'}/><Card title="Your personal details"><div className="form-row"><Field label="First name" value={text(state.data[key('FirstName')])} onChange={v=>set(key('FirstName'),v)} readOnly={idLocked} trailing={idLocked?<LockKeyhole size={16} aria-hidden="true"/>:undefined}/><Field label="Last name" value={text(state.data[key('LastName')])} onChange={v=>set(key('LastName'),v)} readOnly={idLocked} trailing={idLocked?<LockKeyhole size={16} aria-hidden="true"/>:undefined}/></div><p className="helper">{idLocked?<>Locked after identity verification. To change your legal name or date of birth, <LinkButton onClick={()=>setOverlay('help')}>contact customer service</LinkButton>.</>:'Make sure this matches the name on your ID exactly.'}</p>{idLocked?<Field label="Date of birth" value={lockedDob} onChange={()=>{}} readOnly trailing={<LockKeyhole size={16} aria-hidden="true"/>}/>:<DateField label="Date of birth" day={text(state.data[key('DobDay')])} month={text(state.data[key('DobMonth')],signer?'January':'March')} year={text(state.data[key('DobYear')])} onDay={v=>set(key('DobDay'),v)} onMonth={v=>set(key('DobMonth'),v)} onYear={v=>set(key('DobYear'),v)}/>}</Card><Card title="Contact details"><Field label="Personal mobile number" type="tel" prefix="+1" value={signer?text(state.data.signerMobile):text(state.data.mobile)} onChange={v=>set(key('Mobile'),v)} readOnly={!signer} trailing={!signer?<Badge tone="success"><Check size={14}/>Verified</Badge>:undefined} helper={signer?'We’ll use this to send application updates and security codes.':'You confirmed this number with a code. To change it, contact us.'}/><Field label="Email address" type="email" value={signer?'luc@boulangerielaval.ca':text(state.data.email)} onChange={v=>set(signer?'signerEmail':'email',v)} readOnly={signer}/></Card><Card title="Home address" subtitle="Fill in the address where you live.">
  <StructuredAddressFields
    idPrefix="home"
    street={street}
    unit={text(state.data[key('HomeUnit')])}
    city={city}
    province={province}
    postal={postal}
    onStreetChange={v=>updateHomePart('HomeStreet',v)}
    onUnitChange={v=>set(key('HomeUnit'),v)}
    onCityChange={v=>updateHomePart('HomeCity',v)}
    onProvinceChange={v=>updateHomePart('HomeProvince',v)}
    onPostalChange={v=>updateHomePart('HomePostal',v)}
    onSelectSuggestion={chooseHomeAddress}
    suggestions={homeAddressOptions}
    unitLabel="Apartment or unit (optional)"
    guidance={<p className="helper"><Info size={14}/> Make sure this matches the address on your ID exactly. Unfortunately, PO boxes aren’t accepted for this step.</p>}
    errors={{ street: attempted?errors['home-street']:undefined, city: attempted?errors['home-city']:undefined, province: attempted?errors['home-province']:undefined, postal: postalError }}
    onPostalBlur={()=>setPostalTouched(true)}
  />
  <div id="homeMoveDate" tabIndex={-1} className="date-question"><MonthYearField label="When did you move to this location?" month={moveMonth} year={moveYear} onMonth={v=>set(key('HomeMoveMonth'),v)} onYear={v=>set(key('HomeMoveYear'),v)} error={attempted?errors.homeMoveDate:undefined}/></div>
  <hr className="divider"/>
  <div className="address-choice">
    <p className="field-label">Is your mailing address the same as your home address?</p>
    <YesNo name={key('HomeMailingSame')} label="Is your mailing address the same as your home address?" value={text(state.data.homeMailingSame,'Yes')} onChange={v=>set(key('HomeMailingSame'),v)}/>
    <p className="helper">If you choose No, we’ll ask for your mailing address.</p>
    {text(state.data.homeMailingSame)==='No' && <Field label="Mailing address" value={text(state.data.homeMailing)} onChange={v=>set('homeMailing',v)}/>}
  </div>
</Card><Card title="Employment details"><SelectField id="occupation" label="Occupation" value={text(state.data[key('Occupation')])} onChange={v=>set(key('Occupation'),v)} options={['Business owner','Manager','Professional','Employee','Other']}/><p className="helper"><Info size={14}/> Why we ask: Canadian law requires us to know how our clients are employed. It protects all of us against fraud.</p>{signer ? <><SelectField label="Are you employed or self-employed?" value={text(state.data[key('Employment')])} onChange={v=>set(key('Employment'),v)} options={['Employed','Self-employed','Not employed']}/><MonthYearField label="When did you start this occupation?" month={text(state.data[key('OccupationMonth')],'June')} year={text(state.data[key('OccupationYear')],'2016')} onMonth={v=>set(key('OccupationMonth'),v)} onYear={v=>set(key('OccupationYear'),v)}/></> : <div className="employment-details-wrap"><div className="employment-details"><Field label="Employment status" width="w296" value={text(state.data.occupation)==='Business owner'?'Self-employed':text(state.data.employment)} readOnly helper={<span>Business owners are considered to be self-employed. <LinkButton aria-label="Change occupation" onClick={()=>document.getElementById('occupation')?.focus()}>Change</LinkButton></span>} helperPosition="after"/><MonthYearField label="When did you start this occupation?" month={text(state.data[key('OccupationMonth')],'June')} year={text(state.data[key('OccupationYear')],'2016')} onMonth={v=>set(key('OccupationMonth'),v)} onYear={v=>set(key('OccupationYear'),v)}/></div></div>}</Card>{signer&&<Card title="Confirm your information"><Alert>We’ll use the information on this page to process the application. Once you continue, changing it may require help from an advisor.</Alert><Checkbox id="signerConfirm" checked={bool(state.data.signerConfirm)} onChange={v=>set('signerConfirm',v)} label="I confirm that the information on this page is accurate and complete." error={attempted&&!bool(state.data.signerConfirm)?'Check this box to continue.':undefined}/></Card>}<ActionBar back={signer?'11-4-signer-consent':editingReview?'09-1-review':'01-0-overview'} continueLabel={editingReview?'Save and return to review':idLocked?'Save changes':'Continue'} onContinue={next}/></>
}

export function IdvReadyScreen({ signer=false }: { signer?:boolean }) {
  const {state,go,showToast,setIdvResult}=useApp()
  const last4=text(state.data.mobile,'5550142').replace(/\D/g,'').slice(-4)||'0142'
  const continueIdv=(desktopRoute:string)=>go(signer?'11-7-signer-agreement':desktopRoute)
  const handoff=async(desktopRoute:string)=>{await identityProvider.sendHandoff(signer?'luc':'marie');showToast('Secure link sent by text');continueIdv(desktopRoute)}
  return <><PageHeader eyebrow={signer?'Step 3 of 4':`${sectionConfigs.you_id.label} · Part 2 of 2`} title="Verify your identity" lead="We need to confirm you’re you. We recommend using your mobile phone to upload a picture of your photo ID and a selfie."/><Card className="primary-outline idv-phone"><div className="idv-phone-copy"><div className="idv-phone-title"><h2>First, take out your mobile phone</h2><Badge tone="tint">Recommended</Badge></div><p>Use your phone’s camera to scan the QR code. You’ll continue here when you’re done.</p><div className="idv-phone-action"><p className="helper">Can’t scan the code?</p><Button variant="secondary" style={{alignSelf:'flex-start'}} onClick={()=>{void handoff('06-2-idv-phone-handoff')}}><MessageSquare size={16}/>{signer?'Text me the link instead':`Text the link to (•••) •••-${last4}`}</Button><p className="xsmall muted">We’ll send it to the mobile number you verified earlier.</p></div></div><div className="idv-qr"><QRCode/><span className="xsmall muted">Code valid for {IDV_CODE_MINUTES} minutes</span><LinkButton onClick={()=>showToast('A new code is ready')}>Refresh QR code</LinkButton></div></Card><Card title="Then, take the following pictures"><div className="form-row"><div className="panel"><IdCard size={32} color="var(--color-primary)"/><div><strong>Your photo ID</strong><p className="small">Capture both sides of your unexpired Canadian driver’s licence or passport.</p></div></div><div className="panel"><Camera size={32} color="var(--color-primary)"/><div><strong>A selfie</strong><p className="small">Use good lighting, and make sure you’re not wearing glasses or a hat.</p></div></div></div></Card><Alert icon={<LockKeyhole/>}>Your photos are used only to confirm your identity and are handled by our verification partner {'{IDV vendor}'}. {signer?'Marie won’t see them.':'Other owners and signers won’t see them.'}</Alert><ActionBar back={signer?'11-5-signer-personal-info':'06-0-personal-info'} continueLabel="Continue on this computer" continueVariant="secondary" onContinue={()=>{setIdvResult('verified');continueIdv('06-3-idv-checking')}}/></>
}

export function IdvHandoffScreen() {
  const {go,showToast}=useApp(); const [submitted,setSubmitted]=useState(false)
  const simulate=()=>{setSubmitted(true);void identityProvider.start('marie');window.setTimeout(()=>go('06-3-idv-checking'),1000)}
  return <><PageHeader eyebrow={`${sectionConfigs.you_id.label} · Part 2 of 2`} title="Finish on your phone" lead="We sent you to your phone to take the photos. This usually takes about 3 minutes."/><Card className="primary-outline"><div className="row"><span className="icon-circle"><Smartphone/></span><div><h2>Continue on your phone</h2><p className="small muted">Keep this page open. It updates on its own as you go.</p></div></div><hr className="divider"/><ol className="number-list" aria-live="polite"><li><span className="icon-circle success"><Check/></span><strong>Link opened on your phone</strong></li><li><span className={`icon-circle ${submitted?'success':''}`}>{submitted?<Check/>:<LoaderCircle className="spinner"/>}</span><div><strong>Taking your photos</strong><p className="small muted">Follow the steps on your phone.</p></div></li><li><span className={`icon-circle ${submitted?'':'grey'}`}>{submitted?<LoaderCircle className="spinner"/>:null}</span><strong>Checking your photos</strong></li></ol><div className="row wrap"><LinkButton onClick={()=>go('06-1-idv-get-ready')}>Show the code again</LinkButton><LinkButton onClick={()=>showToast('Text sent again')}>Resend text</LinkButton><LinkButton onClick={()=>go('06-3-idv-checking')}>Use this computer instead</LinkButton></div></Card><Alert title="Your application is saved.">If you close this page, you can come back and pick up at this step.<br/><span className="muted">No ID with you? Come back later from the link in your email.</span></Alert><ActionBar back="06-1-idv-get-ready"/><UiButton className="sr-only" data-agent-hidden tabIndex={-1} aria-hidden="true" onClick={simulate}>Simulate photos submitted</UiButton></>
}

export function IdvCheckingScreen({ longer=false }: { longer?:boolean }) {
  const {state,go}=useApp()
  useEffect(()=>{if(longer)return;let active=true;let timer=0;const check=async()=>{let outcome:IdentityOutcome=await identityProvider.getStatus('marie');if(outcome==='idle'){outcome=state.idvResult==='verified'?'passed':state.idvResult==='retry'||state.idvResult==='failed'?'failed':'in_progress';identityProvider.setOutcome('marie',outcome)}timer=window.setTimeout(async()=>{const result=await identityProvider.getStatus('marie');if(!active)return;go(result==='passed'?'06-4-idv-verified':result==='failed'||result==='assisted'?'06-6-idv-another-way':'06-3b-idv-taking-longer',result==='in_progress'||result==='handoff_sent'?'longer':'default')},3000)};void check();return()=>{active=false;window.clearTimeout(timer)}},[go,longer,state.idvResult])
  return <><PageHeader eyebrow={`${sectionConfigs.you_id.label} · Part 2 of 2`} title="Almost done" lead={longer?'We have your photos. Checking them is taking longer than usual.':'We have your photos. We’re confirming they match.'}/><Card className="center"><LoaderCircle className="spinner" size={56} color="var(--color-primary)"/><h2>{longer?'Still checking your photos':'Checking your photos'}</h2><p style={{maxWidth:540}} aria-live="polite">{longer?`Your application is saved. You can keep waiting here, or leave now and we’ll email you at ${text(state.data.email,'marie@boulangerielaval.ca')} when it’s done.`:'This usually takes less than a minute. You can stay on this page — we’ll take you to the next step when it’s done.'}</p><div className="badges"><Badge tone="success"><Check size={14}/>Photo ID received</Badge><Badge tone="success"><Check size={14}/>Selfie received</Badge></div></Card><ActionBar hideBack/></>
}

export function IdvVerifiedScreen() {
  const {state,go,setSection,setOverlay}=useApp()
  const first=text(state.data.firstName,'Marie')
  const full=`${first} ${text(state.data.lastName,'Tremblay')}`.trim()
  const dob=`${text(state.data.dobMonth,'March')} ${text(state.data.dobDay,'14')}, ${text(state.data.dobYear,'1984')}`
  return <><PageHeader eyebrow={`${sectionConfigs.you_id.label} · Part 2 of 2`} title="You’re verified" lead={`Thanks, ${first}. Next, we’ll ask a few tax and regulatory questions about your business.`}/><Card className="success-outline"><div className="row"><span className="icon-circle success"><CircleCheck/></span><h2>What we’ll use for your application</h2></div><div className="row-between"><span>Full name</span><strong>{full} <LockKeyhole size={16}/></strong></div><div className="row-between"><span>Date of birth</span><strong>{dob} <LockKeyhole size={16}/></strong></div><p className="helper">These details are locked in and can’t be changed online. To change them, <LinkButton onClick={()=>setOverlay('help')}>contact customer service</LinkButton>.</p></Card><ActionBar hideBack onContinue={()=>{setSection('you_id',{status:'complete'});go('07-1-tax-residency')}}/></>
}

export function IdvRetryScreen() {
  const {go}=useApp()
  const tips=[['Check your ID','Use a driver’s licence or passport that isn’t expired. Lay it flat with all 4 corners showing.'],['Avoid glare and shadows','Face a window or a bright light. Turn off the flash.'],['Show your whole face','Remove glasses and hats, and hold the phone at eye level.'],['Hold steady in a bright room','Rest your elbows on a table and wait a second for the photo to focus.']]
  return <><PageHeader eyebrow={`${sectionConfigs.you_id.label} · Part 2 of 2`} title="Let’s try that again" lead="Your application is saved. Nothing you entered has been lost."/><Alert tone="warning" title="We couldn’t confirm your identity from these photos">This happens often and is usually easy to fix. You can try 1 more time online.</Alert><div className="panel"><span className="small muted">What went wrong last time</span><strong>The photo had glare — tilt your ID away from the light</strong><p>Light was reflecting off your ID, so some details couldn’t be read. Move away from the window or lamp and try a slight angle.</p></div><Card><div className="row-between"><h2>Before you try again</h2><Badge tone="warning">Attempts left: 1</Badge></div><ol className="number-list">{tips.map(([title,body],i)=><li key={title}><span className="number-circle">{i+1}</span><div><strong>{title}</strong><p className="small muted">{body}</p></div></li>)}</ol></Card><p>Prefer to talk to someone? <LinkButton onClick={()=>go('06-6-idv-another-way')}>Verify another way</LinkButton></p><ActionBar back="06-1-idv-get-ready" continueLabel="Try again" onContinue={()=>go('06-1-idv-get-ready')}/></>
}

export function IdvAnotherWayScreen() {
  const {saveExit,showToast,state}=useApp()
  return <><PageHeader eyebrow={`${sectionConfigs.you_id.label} · Part 2 of 2`} title="Let’s verify you another way" lead="We still couldn’t confirm your identity online. An advisor can finish this step with you."/><Alert>Your application is saved for {APPLICATION_KEPT_DAYS} days. Everything else you entered is kept — only this step is left.</Alert><div className="form-row">{[[<Phone key="call"/>,'Call us','An advisor can verify your identity and pick up your application where you left off.','1 888 XXX-XXXX',`Monday to Friday, ${ADVISOR_HOURS} (Eastern time).`],[<Landmark key="branch"/>,'Visit a branch','Bring your photo ID. An advisor will check it in person.','Find a branch','{Branch hours}.'],[<Video key="video"/>,'Video call','Show your photo ID to an advisor on a secure video call, from wherever you are.','Book a video call','{Video call hours}.']].map(([icon,title,body,link,hours])=><Card key={String(title)} className="compact"><span className="icon-circle">{icon}</span><h2>{title}</h2><p className="small muted">{body}</p><LinkButton onClick={()=>showToast(`Opens ${String(title).toLowerCase()}`)}>{link}</LinkButton><p className="xsmall muted">{hours} Have reference {state.reference} ready.</p></Card>)}</div><div className="action-bar"><span/><Button onClick={saveExit}>Save and exit</Button></div></>
}

export function TaxResidencyScreen() {
  const { state, set, setSection, resolveAttention, go, showToast, setOverlay } = useApp()
  const location = useLocation()
  const error = new URLSearchParams(location.search).get('v') === 'error'
  const returnToReview = new URLSearchParams(location.search).get('v') === 'edit-review'
  const [attempted, setAttempted] = useState(error)
  const [pepAnswer, setPepAnswer] = useState(error ? '' : text(state.data.pep))
  const [thirdOpen, setThirdOpen] = useState(false)
  const [pepOpen, setPepOpen] = useState(!error)
  const [usEditing, setUsEditing] = useState(false)
  const [editingCountry, setEditingCountry] = useState<number | null>(null)
  const pendingCash = state.pendingAttention.some((entry) => entry.section === 'tax' && entry.question === 'Cash your business handles in a typical month')
  const otherCountries = state.taxCountries.map((country, index) => ({ ...country, index })).filter((country) => country.country !== 'Canada')
  const accountUses = array(state.data.accountUses)
  const fundSources = array(state.data.fundSources)
  const toggleMulti = (fieldKey: string, current: string[], value: string) => set(fieldKey, current.includes(value) ? current.filter((item) => item !== value) : [...current, value])
  const errors: Record<string, string> = {}
  otherCountries.forEach((country) => { if (!country.country) errors[`country-${country.index}`] = 'Choose the country.' })
  if (state.usPerson === undefined) errors.usPerson = 'Choose Yes or No.'
  if (state.usPerson && !text(state.data.usTinNumber).trim()) errors.usTinNumber = 'Enter the U.S. taxpayer identification number.'
  if (accountUses.length === 0) errors.accountUses = 'Choose at least one way the business will use this account.'
  if (fundSources.length === 0) errors.fundSources = 'Choose where the opening deposit will come from.'
  if (fundSources.includes('Other') && !text(state.data.otherFunds).trim()) errors.otherFunds = 'Tell us where the other money comes from.'
  if (!text(state.data.thirdParty)) errors.thirdParty = 'Tell us if someone else will direct how the account is used.'
  if (!pepAnswer) errors.pep = 'Tell us if anyone connected to the business is a politically exposed person.'
  if (pendingCash && !text(state.data.monthlyCash)) errors.monthlyCash = 'Answer the new cash question.'
  const updateCountry = (index: number, field: 'country' | 'tin', value: string) => set('taxCountries', state.taxCountries.map((country, countryIndex) => countryIndex === index ? { ...country, [field]: value } : country))
  const addCountry = () => { const index = state.taxCountries.length; set('taxCountries', [...state.taxCountries, { country: '', tin: '' }]); setEditingCountry(index) }
  const finish = () => {
    setAttempted(true)
    if (Object.keys(errors).length) return
    if (pendingCash) resolveAttention('tax')
    setSection('tax', { status: 'complete' })
    const completedState = {
      ...state,
      sections: { ...state.sections, tax: { status: 'complete' as const } },
      pendingAttention: state.pendingAttention.filter((entry) => entry.section !== 'tax'),
    }
    go(returnToReview || !reviewLocked(completedState) ? '09-1-review' : '01-0-overview')
  }
  return <>
    {attempted && Object.keys(errors).length > 0 && <ErrorSummary title="There’s information to fix" items={Object.entries(errors).map(([id, label]) => ({ id, label }))}/>}
    <PageHeader eyebrow={`${sectionConfigs.tax.label} · 1 page`} title="Taxes and declarations" lead="Answer the questions for the business, not yourself as an individual."><LinkButton onClick={() => showToast('Canadian and international tax rules require this information')}><Info size={16}/>Why we ask: Canadian and international tax rules (FATCA and CRS)</LinkButton></PageHeader>
    {pendingCash && <Card className="warning-outline" title="1 new question"><SelectField id="monthlyCash" label="Cash your business handles in a typical month" placeholder="Select a range" value={text(state.data.monthlyCash)} onChange={(value) => set('monthlyCash', value)} options={['Less than $5,000', '$5,000 to $9,999', '$10,000 or more']} error={attempted ? errors.monthlyCash : undefined}/></Card>}
    <Card title="Countries where the business has tax residency" subtitle="We used the business’s address to add Canada. Add other countries as needed.">
      <div className="row-between"><div><strong>Canada</strong><p className="small muted">From your business address ({text(state.data.city, 'Laval')}, {text(state.data.province, 'QC')})</p></div><LinkButton aria-label="Change business address" onClick={() => go('04-2-address')}>Change</LinkButton></div>
      {otherCountries.map((country) => <div className="tax-country-row" key={country.index}>{editingCountry === country.index ? <div className="stack-sm"><SelectField id={`country-${country.index}`} label="Country" value={country.country} onChange={(value) => updateCountry(country.index, 'country', value)} options={['France', 'Germany', 'United Kingdom', 'United States', 'Other']} placeholder="Select a country" error={attempted ? errors[`country-${country.index}`] : undefined}/><Field label="Taxpayer identification number (TIN)" value={country.tin ?? ''} onChange={(value) => updateCountry(country.index, 'tin', value)}/><div className="row"><LinkButton onClick={() => setEditingCountry(null)}>Done</LinkButton><LinkButton aria-label={`Remove ${country.country || 'country'}`} onClick={() => { set('taxCountries', state.taxCountries.filter((_, index) => index !== country.index)); setEditingCountry(null) }}>Remove</LinkButton></div></div> : <div className="row-between"><div><strong>{country.country}</strong><p className="small muted">TIN {country.tin || 'Not provided'}</p></div><div className="row"><EditLink aria-label={`Edit ${country.country || 'country'}`} onClick={() => setEditingCountry(country.index)}/><LinkButton aria-label={`Remove ${country.country || 'country'}`} onClick={() => set('taxCountries', state.taxCountries.filter((_, index) => index !== country.index))}>Remove</LinkButton></div></div>}</div>)}
      <LinkButton onClick={addCountry}><Plus size={14}/>Add a country</LinkButton>
      <hr className="divider"/>
      <div className="row-between"><span>Is the business a U.S. tax resident or a U.S. person?</span>{!usEditing && <div className="row"><strong>{state.usPerson ? 'Yes' : 'No'}</strong><LinkButton aria-label="Change U.S. person answer" onClick={() => setUsEditing(true)}>Change</LinkButton></div>}</div>
      {usEditing && <YesNo name="usPerson" label="Is the business a U.S. tax resident or a U.S. person?" value={state.usPerson === undefined ? '' : state.usPerson ? 'Yes' : 'No'} onChange={(value) => set('usPerson', value)} error={attempted ? errors.usPerson : undefined}/>}
      {state.usPerson ? <Field id="usTinNumber" label="U.S. taxpayer identification number (TIN)" value={text(state.data.usTinNumber)} onChange={(value) => set('usTinNumber', value)} helper="Enter the taxpayer identification number (TIN)." error={attempted ? errors.usTinNumber : undefined}/> : null}
      <p className="helper"><Info size={14}/> Why we ask: Under FATCA (U.S.) and CRS rules, banks in Canada must report accounts held by tax residents of other countries.</p>
    </Card>
    <div className="consent-intro"><h2>Business declarations</h2><p>We need a few more details about how your business will use the account.</p></div>
    <Card title="How the business will use the account">
      <div id="accountUses" tabIndex={-1} className="stack-sm">
        <p className="field-label">What will the business use this account for?</p>
        <p className="helper">Choose all that apply.</p>
        {attempted && errors.accountUses && <p className="field-error">{errors.accountUses}</p>}
        <ChoiceTiles columns={3} type="checkbox" name="accountUses" label="What will the business use this account for?" value={accountUses} onChange={(value) => toggleMulti('accountUses', accountUses, value)} options={['Daily operations', 'Paying suppliers', 'Payroll', 'Receiving customer payments', 'Cash deposits', 'International payments', 'Savings']}/>
      </div>
      <hr className="divider"/>
      <div id="fundSources" tabIndex={-1} className="stack-sm">
        <p className="field-label">Where will the opening deposit come from?</p>
        <p className="helper">Choose all that apply.</p>
        {attempted && errors.fundSources && <p className="field-error">{errors.fundSources}</p>}
        <ChoiceTiles columns={3} type="checkbox" name="fundSources" label="Where will the opening deposit come from?" value={fundSources} onChange={(value) => toggleMulti('fundSources', fundSources, value)} options={['Business revenue', 'Owner’s personal funds', 'Loan or financing', 'Investor', 'Other']}/>
        {fundSources.includes('Other') && <Field id="otherFunds" label="Tell us where the other money comes from" value={text(state.data.otherFunds)} onChange={(value) => set('otherFunds', value)} placeholder="For example, a government grant" error={attempted ? errors.otherFunds : undefined}/>}
      </div>
      <p className="helper"><Info size={14}/> Why we ask: Banks in Canada must understand how a business account will be used and where its money comes from. This helps protect the business and the bank from fraud and money laundering.</p>
    </Card>
    <Card><p className="field-label" id="thirdParty">Will someone other than the business tell us how to use this account?</p><p className="helper">For example, another company that decides what money goes in or out. {'{Approved third-party definition — Compliance}'}</p><Collapsible open={thirdOpen} onOpenChange={setThirdOpen}><CollapsibleTrigger className="inline-disclosure">What is a third party?<ChevronDown size={16} aria-hidden="true"/></CollapsibleTrigger><CollapsiblePanel className="panel">A third party is someone who directs how the account is used without being the business itself.</CollapsiblePanel></Collapsible><YesNo name="thirdParty" label="Will someone other than the business tell us how to use this account?" value={text(state.data.thirdParty)} onChange={(value) => set('thirdParty', value)} error={attempted ? errors.thirdParty : undefined}/></Card>
    <Card><div style={{ borderLeft: attempted && !pepAnswer ? '4px solid var(--color-error)' : 'none', paddingLeft: attempted && !pepAnswer ? 16 : 0 }} className="stack"><p className="field-label" id="pep" tabIndex={-1}>Is anyone connected to the business a politically exposed person or the head of an international organization?</p><Collapsible open={pepOpen} onOpenChange={setPepOpen}><CollapsibleTrigger className="inline-disclosure">What counts as a PEP or HIO?<ChevronDown size={16} aria-hidden="true"/></CollapsibleTrigger><CollapsiblePanel className="panel"><p>“Connected” means an owner, signer or anyone who controls the business.</p><p>This includes people who hold or held certain public offices in Canada or abroad, heads of international organizations, and their family members and close associates.</p><p>{'{Approved definition and full list of positions — Compliance}'}</p></CollapsiblePanel></Collapsible><YesNo name="pep" label="Is anyone connected to the business a politically exposed person or the head of an international organization?" value={pepAnswer} onChange={(value) => { setPepAnswer(value); set('pep', value) }} error={attempted && !pepAnswer ? 'Choose Yes or No.' : undefined}/><p className="small">If you’re not sure, <LinkButton onClick={() => setOverlay('help')}>contact customer service</LinkButton>.</p><p className="helper"><Info size={14}/> Why we ask: Canadian anti-money laundering rules require banks to ask every business about politically exposed persons and heads of international organizations. {'{Approved wording — Compliance}'}</p></div></Card>
    <ActionBar back={returnToReview ? '09-1-review' : '01-0-overview'} continueLabel="Finish Taxes and declarations" onContinue={finish}/>
  </>
}

export function DeclarationsScreen() {
  return <TaxResidencyScreen/>
}

export function PurposeFundsScreen() {
  const {state,set,go}=useApp(); const [open,setOpen]=useState(true)
  const uses=array(state.data.accountUses); const sources=array(state.data.fundSources)
  const toggle=(key:string,current:string[],value:string)=>set(key,current.includes(value)?current.filter(v=>v!==value):[...current,value])
  return <><PageHeader eyebrow={`${sectionConfigs.tax.label} · Concept — extra part`} title="How the business will use the account" lead="Two short questions. Choose all that apply."/><Card title="What will the business use this account for?" subtitle="Choose all that apply."><ChoiceTiles columns={3} type="checkbox" name="accountUses" label="What will the business use this account for?" value={uses} onChange={v=>toggle('accountUses',uses,v)} options={['Daily operations','Paying suppliers','Payroll','Receiving customer payments','Cash deposits','International payments','Savings']}/></Card><Card title="Where will the opening deposit come from?" subtitle="Choose all that apply."><ChoiceTiles columns={3} type="checkbox" name="fundSources" label="Where will the opening deposit come from?" value={sources} onChange={v=>toggle('fundSources',sources,v)} options={['Business revenue','Owner’s personal funds','Loan or financing','Investor','Other']}/>{sources.includes('Other')&&<Field label="Tell us where the other money comes from" value={text(state.data.otherFunds)} onChange={v=>set('otherFunds',v)} placeholder="For example, a government grant"/>}</Card><Collapsible className="disclosure" open={open} onOpenChange={setOpen}><CollapsibleTrigger className="disclosure-trigger"><span><Info size={16} aria-hidden="true"/> Why we ask</span><ChevronDown size={16} aria-hidden="true"/></CollapsibleTrigger><CollapsiblePanel className="disclosure-body">Banks in Canada must understand how a business account will be used and where its money comes from. This helps protect the business and the bank from fraud and money laundering.<br/>{'{Approved wording and legal reference — Compliance}'}</CollapsiblePanel></Collapsible><ActionBar back="07-2-declarations" onContinue={()=>go('08-1-needs')}/></>
}
