import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { Button as UiButton } from '@ui-sdk/react/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import { Field as UiField, FieldError, FieldLabel } from '@ui-sdk/react/field'
import { NumberInput, NumberInputControl, NumberInputGroup } from '@ui-sdk/react/number-input'
import { Radio, RadioGroup } from '@ui-sdk/react/radio'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { useLocation } from 'react-router-dom'
import { AlertCircle, Check, ChevronDown, FileUp, LockKeyhole, Mail, Plus, Search, Trash2, X } from 'lucide-react'
import { ActionBar, Alert, Badge, Card, Checkbox, ChoiceTiles, DateField, DialogButton, EditLink, ErrorSummary, Field, FileRow, LinkButton, Modal, MonthYearField, SelectField, StructuredAddressFields, TextareaField, UploadDrop, YesNo, type AddressSuggestion } from '../components/ui'
import { isIdentityLocked, pronounsOf, text, useApp, type Person } from '../state/AppState'
import { MAX_OWNERS } from '../config/placeholders'
import { registrationsOf, type Registration } from '../flow/registrations'
import { REVIEW_LABEL, routeForSection, sectionConfigs } from '../flow/sections'
import { documentsFor, structureNoun } from '../flow/documents'
import { PageHeader, SigningAuthorityLater } from './shared'
import { isUnderSixMonths } from '../components/dates'
import { ChangeImpactDialog } from './ChangeImpactDialog'
import { CASH_QUESTION, isCashIntensiveIndustry } from '../flow/dependencies'

const businessPart = (n: number) => `${sectionConfigs.business.label} · Part ${n} of 4`
const peoplePart = (n: number) => `${sectionConfigs.people.label} · Part ${n} of 2`
const errorTitle = (count: number) => `There ${count === 1 ? 'is 1 thing' : `are ${count} things`} to fix`
function ErrorLine({ children }: { children: string }) { return <p className="field-error"><AlertCircle size={16} aria-hidden="true"/>{children}</p> }

export function FindBusinessScreen() {
  const { go,set } = useApp()
  return <><PageHeader eyebrow={businessPart(1)} title="Find your business" lead="Search by name or Quebec enterprise number (NEQ). We’ll fill in what we can, and you’ll check every detail on the next screen."/><Card title="Search the business register"><Field label="Business name, NEQ or business number (BN)" value="Boulangerie Laval" onChange={()=>{}} helper="For example, Boulangerie Laval or 1170 123 456" trailing={<Search size={18}/>}/><p className="small muted">1 match in the Quebec enterprise register</p><RadioGroup readOnly value="boulangerie-laval" aria-label="Business register match"><label className="choice-tile"><Radio value="boulangerie-laval" className="radio-dot"/><div><strong>Boulangerie Laval inc.</strong><p>1250 boul. Saint-Martin O, Laval, QC H7S 1M9</p><p className="small muted">NEQ 1170 123 456 · Corporation · Incorporated March 14, 2019</p></div></label></RadioGroup><p className="small">Can’t find it? <LinkButton onClick={()=>{set('legalBusinessName','');set('registrations',[{jurisdiction:'',number:''}]);go('04-1-business-details')}}>Enter details manually</LinkButton></p><Alert title="What we’ll fill in for you">Legal name, structure, place and date of incorporation, NEQ and address. You’ll review and edit them on the next screen and answer the remaining questions.</Alert></Card><ActionBar back="01-0-overview" continueLabel="Confirm and continue" onContinue={()=>go('04-1-business-details')}/></>
}

/* SCREEN 12 — Business details. Pre-qualification answers aren’t retained (MVP assumption),
   so structure, name and registrations are asked here as part of the application record. */
export function BusinessDetailsScreen({ editing = false }: { editing?: boolean }) {
  const { state,set,setSection,go } = useApp(); const [attempted,setAttempted]=useState(false)
  const location=useLocation(); const editingReview=editing||new URLSearchParams(location.search).get('v')==='edit-review'
  const structure=text(state.data.structure)
  const start={ startDay:text(state.data.startDay,'1'), startMonth:text(state.data.startMonth,'May'), startYear:text(state.data.startYear,'2019') }
  const fiscal={ fiscalDay:text(state.data.fiscalDay,'31'), fiscalMonth:text(state.data.fiscalMonth,'December') }
  const setStart=(key:keyof typeof start,value:string)=>{const next={...start,[key]:value};set(key,value);set('operatingSince',`${next.startMonth} ${next.startDay}, ${next.startYear}`)}
  const setFiscal=(key:keyof typeof fiscal,value:string)=>{const next={...fiscal,[key]:value};set(key,value);set('fiscalYearEnd',`${next.fiscalMonth} ${next.fiscalDay}`)}
  const errors: Record<string,string>={}
  if(!text(state.data.legalBusinessName).trim()) errors.legalBusinessName='Enter the legal business name.'
  if(!text(state.data.businessPhone).trim()) errors.businessPhone='Enter the business phone number.'
  if(!structure) errors.structure='Choose the business’s ownership structure.'
  if(structure==='Partnership'&&!text(state.data.partnershipType)) errors.partnershipType='Choose the type of partnership.'
  Object.assign(errors, registrationErrors(state.data))
  if(!start.startDay.trim()||!start.startMonth||!start.startYear.trim()) errors.startDate='Enter the date the business started its operations.'
  if(!fiscal.fiscalDay.trim()||!fiscal.fiscalMonth) errors.fiscalYearEnd='Enter the date the business’s fiscal year ends.'
  if(!(Number(state.data.employees)>=1)) errors.employees='Enter the number of people who work for the business.'
  if(!text(state.data.revenue).trim()) errors.revenue='Enter the business’s expected annual revenue.'
  const summary: Record<string,string> = { structure: 'Ownership structure', partnershipType: 'Type of partnership', isRegistered: 'Is the business registered?', registeredElsewhere: 'Is your business registered in another jurisdiction?' }
  const next=()=>{setAttempted(true);if(Object.keys(errors).length)return;if(text(state.data.isRegistered)==='Yes'&&text(state.data.registeredElsewhere)==='No'&&registrationsOf(state.data).length>1)set('registrations',registrationsOf(state.data).slice(0,1));if(!editingReview)setSection('business',{status:'in_progress',progress:{done:1,total:4}});go(editingReview?'09-1-review':'04-2-address')}
  return <>{attempted&&Object.keys(errors).length>0&&<ErrorSummary title={errorTitle(Object.keys(errors).length)} items={Object.entries(errors).map(([id,label])=>({id,label:summary[id]?`${summary[id]}: ${label}`:label}))}/>}
    <PageHeader eyebrow={editingReview?REVIEW_LABEL:businessPart(1)} title={editingReview?'Edit business information':'Tell us about the business'} lead="We’ll use this to set up the account with the correct business details."/>
    <Card title="Business details">
      <Field id="legalBusinessName" label="Legal business name" value={state.legalName} onChange={v=>set('legalBusinessName',v)} helper="Enter the name exactly as it appears on your registration documents." error={attempted?errors.legalBusinessName:undefined}/>
      <Field label="Trade name (optional)" value={text(state.data.operatingName)} onChange={v=>set('operatingName',v)} helper="If you have one, make sure to enter it here."/>
      <Field id="businessPhone" label="Business phone number" type="tel" width="w296" value={text(state.data.businessPhone)} onChange={v=>set('businessPhone',v)} helper="If you’re a sole proprietor, this may be the same as the personal mobile number you entered earlier." error={attempted?errors.businessPhone:undefined}/>
      <Field label="Website (optional)" type="url" value={text(state.data.website)} onChange={v=>set('website',v)}/>
    </Card>
    <Card title="Business structure" className="structure-card">
      {editingReview ? <div className="stack-sm">
        <p className="field-label">Ownership structure</p>
        <p><strong>{structure}</strong>{structure === 'Partnership' && text(state.data.partnershipType) ? ` · ${text(state.data.partnershipType)}` : ''}</p>
        <p className="helper"><LockKeyhole size={14} aria-hidden="true"/> Business structure can’t be changed after setup. To change it, contact customer service.</p>
      </div> : <>
        <fieldset className="field full" id="structure"><legend className="field-label">What ownership structure does your business have?</legend><p className="helper">Choose the structure shown on your registration documents.</p>
          {attempted&&errors.structure&&<div className="field-error"><AlertCircle size={16}/>{errors.structure}</div>}
          <ChoiceTiles columns={3} name="structure" label="What ownership structure does your business have?" value={structure} onChange={v=>set('structure',v)} options={[{label:'Sole proprietorship',description:'One individual owns and operates the business'},{label:'Partnership',description:'Two or more people or entities own the business'},{label:'Corporation',description:'Incorporated as a separate for-profit legal entity'}]}/>
        </fieldset>
        {structure==='Partnership'&&<SelectField id="partnershipType" label="What type of partnership is it?" value={text(state.data.partnershipType)} onChange={v=>set('partnershipType',v)} placeholder="Select" options={['General partnership','Limited partnership','Limited liability partnership (LLP)']} error={attempted?errors.partnershipType:undefined}/>}
      </>}
    </Card>
    <RegistrationsCard attempted={attempted} errors={errors}/>
    <Card title="Operations">
      <div id="startDate" tabIndex={-1} className="date-question"><DateField label="When did the business start its operations?" day={start.startDay} month={start.startMonth} year={start.startYear} onDay={v=>setStart('startDay',v)} onMonth={v=>setStart('startMonth',v)} onYear={v=>setStart('startYear',v)}/>{attempted&&errors.startDate&&<ErrorLine>{errors.startDate}</ErrorLine>}</div>
      {isUnderSixMonths(start.startDay, start.startMonth, start.startYear) && <Alert title="Operating under 6 months">You can still apply online. After you submit, we may ask for a business plan or recent invoices.</Alert>}
      <div id="fiscalYearEnd" tabIndex={-1} className="date-question"><DateField label="When will the business’s fiscal year end?" day={fiscal.fiscalDay} month={fiscal.fiscalMonth} yearOptional onDay={v=>setFiscal('fiscalDay',v)} onMonth={v=>setFiscal('fiscalMonth',v)}/>{attempted&&errors.fiscalYearEnd&&<ErrorLine>{errors.fiscalYearEnd}</ErrorLine>}<p className="helper">If you haven’t chosen a specific date, leave December 31 as your answer.</p></div>
      <hr className="divider"/>
      <Field id="employees" label="How many people work for the business?" width="w200" type="number" value={state.data.employees===''||state.data.employees===undefined?'':Number(state.data.employees)} onChange={v=>set('employees',v.trim()===''?'':Math.max(0,Math.round(Number(v))))} helper="Make sure to count people working full-time, part-time, and on a contractual basis." error={attempted?errors.employees:undefined}/>
      <Field id="revenue" label="What’s the business’s expected annual revenue?" width="w296" prefix="$" inputMode="numeric" placeholder="350,000" value={text(state.data.revenue)} onChange={v=>set('revenue',v)} helper="Your best estimate for the next 12 months, before expenses." error={attempted?errors.revenue:undefined}/>
    </Card>
    <ActionBar back={editingReview?'09-1-review':'01-0-overview'} continueLabel={editingReview?'Save and return to review':'Continue'} onContinue={next}/>{editingReview&&<p className="small muted">Changing an answer may add a question elsewhere. Your other answers stay saved.</p>}</>
}

/* SCREENS 14–19 — Business registrations.
   First asks whether the business is registered. When Yes: primary registration, then “registered in another jurisdiction?”
   with a repeater. BN is nested inside each jurisdiction block (per province), and Quebec asks for both BN and NEQ. */
const jurisdictions = ['Federally (Canada)','Alberta','British Columbia','Manitoba','New Brunswick','Newfoundland and Labrador','Northwest Territories','Nova Scotia','Nunavut','Ontario','Prince Edward Island','Quebec','Saskatchewan','Yukon']
const extraNumberLabel = (jurisdiction: string) => jurisdiction === 'Quebec' ? 'Quebec enterprise number (NEQ)' : jurisdiction === 'Federally (Canada)' ? 'Federal corporation number' : ''
const extraNumberHelper = (jurisdiction: string) => jurisdiction === 'Quebec' ? '10 digits, found on your registration statement' : jurisdiction === 'Federally (Canada)' ? 'From your Corporations Canada certificate.' : ''

function registrationErrors(data: Record<string, unknown>) {
  const errors: Record<string,string> = {}
  const isRegistered = text(data.isRegistered)
  if (!isRegistered) { errors.isRegistered = 'Choose Yes or No.'; return errors }
  if (isRegistered !== 'Yes') return errors
  const registrations = registrationsOf(data)
  const shown = text(data.registeredElsewhere) !== 'Yes' ? registrations.slice(0, 1) : registrations
  const seen = new Set<string>()
  shown.forEach((registration, index) => {
    const n = index + 1
    const bnDigits = (registration.bn ?? '').replace(/\D/g, '')
    const badBn = bnDigits.length !== 9
    const badNeq = registration.jurisdiction === 'Quebec' && registration.number.replace(/\D/g, '').length !== 10
    if (!registration.jurisdiction) errors[`reg-${index}-jurisdiction`] = `Registration ${n}: choose where it’s registered.`
    else if (seen.has(registration.jurisdiction)) errors[`reg-${index}-jurisdiction`] = `Registration ${n}: ${registration.jurisdiction} is already listed.`
    seen.add(registration.jurisdiction)
    if (registration.jurisdiction) {
      if (index > 0) { if ((registration.bn ?? '').trim() && badBn) errors[`reg-${index}-bn`] = `Registration ${n}: enter a 9-digit business number (BN).` }
      else if (badBn) errors[`reg-${index}-bn`] = `Registration ${n}: enter a 9-digit business number (BN).`
    }
    if (registration.jurisdiction === 'Quebec') {
      if (index > 0) { if (registration.number.trim() && badNeq) errors[`reg-${index}-number`] = `Registration ${n}: enter a 10-digit NEQ.` }
      else if (badNeq) errors[`reg-${index}-number`] = `Registration ${n}: enter a 10-digit NEQ.`
    } else if (registration.jurisdiction === 'Federally (Canada)' && index === 0 && !registration.number.trim()) {
      errors[`reg-${index}-number`] = `Registration ${n}: enter the federal corporation number.`
    }
  })
  if (!text(data.registeredElsewhere)) errors.registeredElsewhere = 'Choose Yes or No.'
  return errors
}

function RegistrationsCard({ attempted, errors }: { attempted: boolean; errors: Record<string,string> }) {
  const { state, set } = useApp()
  const isRegistered = text(state.data.isRegistered)
  const registrations = registrationsOf(state.data)
  const elsewhere = text(state.data.registeredElsewhere)
  const save = (next: Registration[]) => set('registrations', next)
  const update = (index: number, patch: Partial<Registration>) => save(registrations.map((registration, i) => i === index ? { ...registration, ...patch } : registration))
  const add = () => save([...registrations, { jurisdiction: '', number: '', bn: '' }])
  const remove = (index: number) => save(registrations.filter((_, i) => i !== index))
  const block = (index: number, legend: string) => <RegistrationBlock key={index} index={index} legend={legend} registration={registrations[index] ?? { jurisdiction: '', number: '', bn: '' }} onChange={(patch) => update(index, patch)} onRemove={index > 0 ? () => remove(index) : undefined} errors={attempted ? errors : {}}/>
  return <Card title="Registration" className="registrations-card">
    <fieldset className="field full" id="isRegistered">
      <legend className="field-label">Is the business registered?</legend>
      <p className="helper">For example, incorporated or registered with a federal, provincial, or territorial business registry.</p>
      <YesNo name="isRegistered" label="Is the business registered?" value={isRegistered} onChange={(value) => set('isRegistered', value)} error={attempted ? errors.isRegistered : undefined}/>
    </fieldset>
    {isRegistered === 'No' && <p className="helper">You can still continue without a registration. We’ll let you know if we need supporting documents later.</p>}
    {isRegistered === 'Yes' && <>
      <div className="registration-list">{block(0, 'Where is the business primarily registered?')}</div>
      <fieldset className="field full registration-elsewhere" id="registeredElsewhere"><legend className="field-label">Is your business registered in another jurisdiction?</legend><p className="helper">For example, in another province or territory, or federally.</p>
        <YesNo name="registeredElsewhere" label="Is your business registered in another jurisdiction?" value={elsewhere} onChange={(value) => { set('registeredElsewhere', value); if (value === 'Yes' && registrations.length < 2) add() }} error={attempted ? errors.registeredElsewhere : undefined}/>
      </fieldset>
      {elsewhere === 'Yes' && <div className="registration-list">
        {registrations.slice(1).map((_, i) => block(i + 1, `Additional registration ${i + 1}`))}
        <UiButton type="button" className="add-person add-registration" onClick={add}><Plus/>Add another registration</UiButton>
      </div>}
    </>}
  </Card>
}

function RegistrationBlock({ index, legend, registration, onChange, onRemove, errors }: { index: number; legend: string; registration: Registration; onChange: (patch: Partial<Registration>) => void; onRemove?: () => void; errors: Record<string,string> }) {
  const { jurisdiction } = registration
  const fieldError = (key: string) => errors[key]?.replace(/^Registration \d+: /, '').replace(/^./, (c) => c.toUpperCase())
  const extraLabel = extraNumberLabel(jurisdiction)
  const suffix = index > 0 ? ' (optional)' : ''
  return <fieldset className="registration-block">
    <legend><span>{legend}</span></legend>
    {onRemove && <LinkButton className="registration-remove" onClick={onRemove} aria-label={`Remove ${legend.toLowerCase()}`}><X size={16}/>Remove</LinkButton>}
    <SelectField id={`reg-${index}-jurisdiction`} label="Jurisdiction" value={jurisdiction} onChange={(value) => onChange({ jurisdiction: value, number: value === jurisdiction ? registration.number : '', bn: value === jurisdiction ? registration.bn : '' })} placeholder="Select" options={jurisdictions} width="w296" error={fieldError(`reg-${index}-jurisdiction`)}/>
    {jurisdiction && <Field id={`reg-${index}-bn`} label={`Business number (BN)${suffix}`} width="w296" value={registration.bn ?? ''} onChange={(value) => onChange({ bn: value })} helper={jurisdiction === 'Federally (Canada)' ? '9 digits, given by the Canada Revenue Agency (CRA).' : `9 digits, given by the Canada Revenue Agency (CRA) for ${jurisdiction}.`} error={fieldError(`reg-${index}-bn`)}/>}
    {jurisdiction && extraLabel && <Field id={`reg-${index}-number`} label={`${extraLabel}${suffix}`} width="w296" value={registration.number} onChange={(value) => onChange({ number: value })} helper={extraNumberHelper(jurisdiction)} error={fieldError(`reg-${index}-number`)}/>}
    {index === 0 && jurisdiction && <div className="date-question"><DateField label="Date of registration" day={registration.dateDay ?? '14'} month={registration.dateMonth ?? 'March'} year={registration.dateYear ?? '2019'} onDay={(value) => onChange({ dateDay: value })} onMonth={(value) => onChange({ dateMonth: value })} onYear={(value) => onChange({ dateYear: value })}/></div>}
  </fieldset>
}

const businessAddressOptions: AddressSuggestion[] = [
  { street:'1250 boul. Saint-Martin O', city:'Laval', province:'Quebec', postal:'H7S 1M9' },
  { street:'1250 boul. Saint-Martin E', city:'Laval', province:'Quebec', postal:'H7G 4R8' },
  { street:'1250 rue Saint-Marc', city:'Montréal', province:'Quebec', postal:'H3H 2E5' },
]
export function AddressScreen({ manual = false }: { manual?: boolean }) {
  const { state,set,setSection,go } = useApp(); const [open,setOpen]=useState(false); const [noResults,setNoResults]=useState(false); const [touched,setTouched]=useState(false); const [attempted,setAttempted]=useState(false)
  const [manualPostal,setManualPostal]=useState('H7S 1M')
  const postalValue = manual ? manualPostal : text(state.data.postal)
  const chooseAddress=(option:AddressSuggestion)=>{set('street',option.street);set('city',option.city);set('province',option.province);set('postal',option.postal);set('businessAddress',option.street);if(manual)setManualPostal(option.postal);setOpen(false)}
  useEffect(()=>{const simulate=(event:Event)=>{const detail=(event as CustomEvent<string>).detail;setOpen(true);setNoResults(detail==='none')};window.addEventListener('dco-address',simulate);return()=>window.removeEventListener('dco-address',simulate)},[])
  const badPostal=!/^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/.test(postalValue)
  const mailingSame=text(state.data.mailingSame); const ownRent=text(state.data.ownLease)==='Lease'?'Rent':text(state.data.ownLease)
  const moveMonth=text(state.data.businessMoveMonth); const moveYear=text(state.data.businessMoveYear)
  const mailingQuestion='Is the mailing address the same as the business address?'
  const errors: Record<string,string>={}
  if(!text(state.data.street).trim()) errors['business-street']='Enter the street address.'
  if(!text(state.data.city).trim()) errors['business-city']='Enter the city.'
  if(!text(state.data.province).trim()) errors['business-province']='Choose a province or territory.'
  if(badPostal) errors['business-postal']='Enter a postal code in the format A1A 1A1'
  if(!mailingSame) errors.mailingSame='Choose Yes or No.'
  else if(mailingSame==='No'&&!text(state.data.mailingAddress).trim()) errors.mailingAddress='Enter the mailing address.'
  if(!ownRent) errors.ownLease='Choose Own or Rent.'
  if(!moveMonth||!/^\d{4}$/.test(moveYear.trim())) errors.businessMoveDate='Enter the month and year the business moved to this location.'
  const shown=(key:string)=>attempted?errors[key]:undefined
  const postalError=(manual||touched||attempted)&&badPostal?'Enter a postal code in the format A1A 1A1':undefined
  const next=()=>{setAttempted(true);if(Object.keys(errors).length)return;setSection('business',{status:'in_progress',progress:{done:2,total:4}});go('04-4-industry')}
  return <>{attempted&&Object.keys(errors).length>0&&<ErrorSummary title={errorTitle(Object.keys(errors).length)} items={Object.entries(errors).map(([id,label])=>({id,label}))}/>}<PageHeader eyebrow={businessPart(2)} title="Where is the business located?" lead="Use the address where the business operates."/>
    <Card title="Business address">
      <StructuredAddressFields
        idPrefix="business"
        street={text(state.data.street)}
        unit={text(state.data.unit)}
        city={text(state.data.city)}
        province={text(state.data.province)}
        postal={postalValue}
        onStreetChange={(v)=>{set('street',v);set('businessAddress',v)}}
        onUnitChange={(v)=>set('unit',v)}
        onCityChange={(v)=>set('city',v)}
        onProvinceChange={(v)=>set('province',v)}
        onPostalChange={(v)=>{if(manual)setManualPostal(v);set('postal',v)}}
        onSelectSuggestion={chooseAddress}
        suggestions={businessAddressOptions}
        guidance={<AddressGuidance/>}
        errors={{ street: shown('business-street'), city: shown('business-city'), province: shown('business-province'), postal: postalError }}
        onPostalBlur={()=>setTouched(true)}
        open={open}
        onOpenChange={setOpen}
        noResults={noResults}
      />
    </Card>
    <Card>
      <div className="address-choice" id="mailingSame" tabIndex={-1}><p className="field-label">{mailingQuestion}</p><YesNo name="mailingSame" label={mailingQuestion} value={mailingSame} onChange={v=>set('mailingSame',v)} error={shown('mailingSame')}/><p className="helper">If you choose No, we’ll ask for your mailing address as well.</p>{mailingSame==='No'&&<Field id="mailingAddress" label="Mailing address" value={text(state.data.mailingAddress)} onChange={v=>set('mailingAddress',v)} error={shown('mailingAddress')}/>}</div>
      <hr className="divider"/>
      <div className="address-choice" id="ownLease" tabIndex={-1}><p className="field-label">Does your business own or rent this location?</p><YesNo label="Does your business own or rent this location?" name="ownLease" options={['Own','Rent']} value={ownRent} onChange={v=>set('ownLease',v)} error={shown('ownLease')}/></div>
      <div id="businessMoveDate" tabIndex={-1} className="date-question"><MonthYearField label="When did you move to this location?" month={moveMonth} year={moveYear} onMonth={(v)=>set('businessMoveMonth',v)} onYear={(v)=>set('businessMoveYear',v)} error={shown('businessMoveDate')}/></div>
    </Card>
    <ActionBar back="04-1-business-details" onContinue={next}/><UiButton className="sr-only" data-agent-hidden tabIndex={-1} aria-hidden="true" onClick={()=>setNoResults(!noResults)}>Toggle address results</UiButton></>
}
function AddressGuidance(){return <div className="small"><p className="text-success"><Check size={14}/> If you run the business from home, use your home address</p><p><X size={14}/> PO boxes and virtual offices won’t work here</p></div>}

/* 04-4 Industry (merge board P5): three dependent selects over A's NAICS sample tree (Sector → Subsector → Industry).
   Changing a parent clears its children. The chosen leaf is saved to state.data.industry only when picked, so the
   cash-intensive change-impact dialog can still keep the old answer. Keyword search and AI matching are pending. */
type IndustryNode={name:string;children?:IndustryNode[]}
const industryTree:IndustryNode[]=[
  {name:'Accommodation and food services',children:[{name:'Food services and drinking places',children:[{name:'Restaurants (full service)'},{name:'Limited-service eating places'},{name:'Drinking places'}]}]},
  {name:'Construction',children:[{name:'Construction of buildings',children:[{name:'Residential building construction'},{name:'Non-residential building construction'}]},{name:'Heavy and civil engineering construction',children:[{name:'Utility system construction'},{name:'Highway, street and bridge construction'}]},{name:'Specialty trade contractors',children:[{name:'Plumbing, heating and air-conditioning contractors'},{name:'Electrical contractors'}]}]},
  {name:'Manufacturing',children:[{name:'Food manufacturing',children:[{name:'Bakery that sells to the public'},{name:'Bakery that sells to stores and restaurants'}]}]},
  {name:'Professional, scientific and technical services',children:[{name:'Architectural, engineering and related services',children:[{name:'Engineering services'},{name:'Architectural services'},{name:'Surveying and mapping services'}]},{name:'Legal services',children:[{name:'Offices of lawyers'},{name:'Offices of notaries'}]},{name:'Accounting and bookkeeping services',children:[{name:'Accounting services'},{name:'Bookkeeping and payroll services'}]}]},
  {name:'Retail trade',children:[{name:'Food and beverage retailers',children:[{name:'Store that sells baked goods made elsewhere'},{name:'Grocery stores'}]}]},
]
type IndustryPick={sector:string;subsector:string;industry:string}
const industryPath=(leaf:string):IndustryPick=>{for(const sector of industryTree)for(const subsector of sector.children??[])if(subsector.children?.some(node=>node.name===leaf))return {sector:sector.name,subsector:subsector.name,industry:leaf};return {sector:'',subsector:'',industry:''}}
const childrenOf=(nodes:IndustryNode[],name:string)=>nodes.find(node=>node.name===name)?.children??[]
const industryLeaves=industryTree.flatMap(sector=>(sector.children??[]).flatMap(subsector=>(subsector.children??[]).map(node=>node.name)))

/* SelectField with a disabled state: Subsector and Industry wait for their parent. */
function DependentSelect({ id, label, value, onChange, options, placeholder, disabled = false, error }: { id: string; label: string; value: string; onChange: (value: string) => void; options: string[]; placeholder: string; disabled?: boolean; error?: string }) {
  return <UiField className="field w480" invalid={!!error} disabled={disabled}>
    <FieldLabel className="field-label">{label}</FieldLabel>
    <FieldError className="field-error"><AlertCircle size={16} aria-hidden="true"/><span>{error}</span></FieldError>
    <Select items={options} value={value || null} onValueChange={(next) => onChange(next ?? '')} placeholder={placeholder} disabled={disabled}>
      <SelectTrigger id={id} className={`select ${error ? 'error' : ''}`}><SelectValue/><ChevronDown size={20} aria-hidden="true"/></SelectTrigger>
      <SelectContent className="select-list">{options.map((option) => <SelectItem key={option} value={option} className="select-option">{option}<Check size={18} aria-hidden="true" className="select-option-check"/></SelectItem>)}</SelectContent>
    </Select>
  </UiField>
}

/* Activity mix (merge board P6). Row 0 is the main activity (the chosen industry); others are added by the applicant.
   Percent is a string so a row can start empty. Stored as state.data.activities.
   state.data.otherActivities gates the breakdown: on No the main activity is saved as 100% and no rows are shown. */
interface ActivityRow { name: string; percent: string }
const activityRowsOf = (data: Record<string, unknown>): ActivityRow[] => Array.isArray(data.activities) && data.activities.length ? data.activities as ActivityRow[] : [{ name: '', percent: '' }]
function PercentInput({ id, label, value, onChange, invalid = false }: { id?: string; label: string; value: string; onChange: (value: string) => void; invalid?: boolean }) {
  return <NumberInput min={0} max={100} value={value === '' ? null : Number(value)} onValueChange={(next) => onChange(next === null ? '' : String(Math.round(next)))}><NumberInputGroup className={`activity-percent ${invalid ? 'error' : ''}`}><NumberInputControl id={id} aria-label={label} aria-invalid={invalid || undefined}/><span aria-hidden="true">%</span></NumberInputGroup></NumberInput>
}

export function IndustryScreen({ impact = false }: { impact?: boolean }) {
  const { state,set,setSection,applyChange,go }=useApp(); const [attempted,setAttempted]=useState(false); const [pendingIndustry,setPendingIndustry]=useState<string|null>(null)
  const location=useLocation(); const variant=new URLSearchParams(location.search).get('v'); const editingReview=variant==='edit-review'; const pendingImpact=impact||variant==='impact'?'Restaurants (full service)':pendingIndustry
  const [pick,setPick]=useState<IndustryPick>(()=>industryPath(text(state.data.industry)))
  const description=text(state.data.description); const [showDescription,setShowDescription]=useState(false)
  const subsectors=childrenOf(industryTree,pick.sector); const industries=childrenOf(subsectors,pick.subsector)
  const rows=activityRowsOf(state.data); const saveRows=(next:ActivityRow[])=>set('activities',next)
  const updateRow=(index:number,patch:Partial<ActivityRow>)=>saveRows(rows.map((row,i)=>i===index?{...row,...patch}:row))
  const total=rows.reduce((sum,row)=>sum+(Number(row.percent)||0),0)
  const otherActivities=text(state.data.otherActivities); const hasOthers=otherActivities==='Yes'
  const chooseOthers=(value:string)=>{set('otherActivities',value);if(value==='Yes'&&rows.length<2)saveRows([{name:'',percent:rows[0].percent==='100'?'':rows[0].percent},{name:'',percent:''}])}
  const taxAlreadyComplete=state.sections.tax.status==='complete'
  const showInlineCash=isCashIntensiveIndustry(pick.industry)&&!taxAlreadyComplete&&!impact&&variant!=='impact'
  const chooseIndustry=(value:string)=>{setPick({...pick,industry:value});if(value!==text(state.data.industry)&&isCashIntensiveIndustry(value)&&taxAlreadyComplete)setPendingIndustry(value);else set('industry',value)}
  const keepOld=()=>{setPendingIndustry(null);setPick(industryPath(text(state.data.industry)))}
  const saveImpact=()=>{if(!pendingImpact)return;applyChange('industry','industry',pendingImpact);setPendingIndustry(null);go('07-1-tax-residency',editingReview?'edit-review':'default')}
  const errors: Record<string,string>={}; const summary: Record<string,string>={}
  if(showDescription&&description.trim()!==''&&!pick.industry){/* Described in their own words: the selects are no longer required. */}
  else if(!pick.sector) errors.industrySector='Choose a sector.'
  else if(!pick.subsector) errors.industrySubsector='Choose a subsector.'
  else if(!pick.industry) errors.industryLeaf='Choose an industry.'
  if(showInlineCash&&!text(state.data.monthlyCash)){errors.monthlyCash='Choose how much cash the business handles in a typical month.';summary.monthlyCash='Monthly cash'}
  if(!otherActivities){errors.otherActivities='Choose Yes or No.';summary.otherActivities='Other activities'}
  if(hasOthers){
    rows.forEach((row,i)=>{
      if(i>0&&!row.name){errors[`activity-${i}-name`]='Choose an activity.';summary[`activity-${i}-name`]=`Other activity ${i}`}
      if(row.percent===''){errors[`activity-${i}-percent`]='Enter a percentage.';summary[`activity-${i}-percent`]=i===0?'Main activity':`Other activity ${i}`}
    })
    if(total!==100) errors['activity-total']=`Your activities add up to ${total}%. They must add up to 100%.`
  }
  const shown=(key:string)=>attempted?errors[key]:undefined
  const next=()=>{setAttempted(true);if(Object.keys(errors).length)return;if(!hasOthers)saveRows([{name:'',percent:'100'}]);if(editingReview)return go('09-1-review');setSection('business',{status:'in_progress',progress:{done:3,total:4}});go('04-5-documents')}
  return <>{attempted&&Object.keys(errors).length>0&&<ErrorSummary title={errorTitle(Object.keys(errors).length)} items={Object.entries(errors).map(([id,label])=>({id,label:summary[id]?`${summary[id]}: ${label}`:label}))}/>}<PageHeader eyebrow={businessPart(3)} title="What does the business do?" lead="This helps us meet our legal obligations."/>
    <Card title="Business industry" className="industry-card"><fieldset className="industry-selects"><legend className="field-label">Choose the industry that best fits the business</legend>
      <p className="helper industry-subcopy">If you’ve filed taxes for this business, make sure the industry you select matches what’s on your tax return.</p>
      <DependentSelect id="industrySector" label="Sector" placeholder="Choose a sector" value={pick.sector} options={industryTree.map(node=>node.name)} onChange={v=>{if(v!==pick.sector)setPick({sector:v,subsector:'',industry:''})}} error={shown('industrySector')}/>
      <DependentSelect id="industrySubsector" label="Subsector" placeholder="Choose a subsector" value={pick.subsector} options={subsectors.map(node=>node.name)} disabled={!pick.sector} onChange={v=>{if(v!==pick.subsector)setPick({...pick,subsector:v,industry:''})}} error={shown('industrySubsector')}/>
      <DependentSelect id="industryLeaf" label="Industry" placeholder="Choose an industry" value={pick.industry} options={industries.map(node=>node.name)} disabled={!pick.subsector} onChange={chooseIndustry} error={shown('industryLeaf')}/>
    </fieldset>
    {showInlineCash&&<div id="monthlyCash" tabIndex={-1} className="cash-inline-panel">
      <div className="row-between wrap"><p className="field-label">{CASH_QUESTION}</p><Badge tone="tint">Required for food &amp; hospitality</Badge></div>
      <p className="helper">Because full-service restaurants handle regular cash sales, Canadian AML rules require a monthly estimate.</p>
      {shown('monthlyCash')&&<ErrorLine>{errors.monthlyCash}</ErrorLine>}
      <ChoiceTiles columns={3} name="monthlyCash" label={CASH_QUESTION} value={text(state.data.monthlyCash)} onChange={v=>set('monthlyCash',v)} options={['Less than $5,000','$5,000 to $9,999','$10,000 or more']}/>
    </div>}
    <div className="industry-assistance"><div className="industry-assistance-option"><p className="small">Can’t find the right industry? <LinkButton aria-expanded={showDescription} aria-controls="businessDescription" onClick={()=>{const open=!showDescription;setShowDescription(open);if(open)requestAnimationFrame(()=>document.getElementById('businessDescriptionInput')?.focus())}}>Describe it in your own words</LinkButton></p></div>{showDescription&&<div id="businessDescription" className="industry-description"><TextareaField id="businessDescriptionInput" label="Describe what the business does" value={description} onChange={v=>set('description',v)} helper="In your own words: what you sell or offer, and to whom."/></div>}</div></Card>
    <Card title="Business activities" className="activities-card"><div className="activity-list">
      <fieldset className="field full" id="otherActivities"><legend className="field-label">Does your business have other activities?</legend><p className="helper">This means anything the business does outside the industry you chose above.</p>
        <YesNo name="otherActivities" label="Does your business have other activities?" value={otherActivities} onChange={chooseOthers} error={shown('otherActivities')}/>
      </fieldset>
      {hasOthers&&<><div className="field full"><p className="field-label">How much of the business does each of its activities make up?</p><p className="helper">Your activities must add up to 100%.</p></div>
      {rows.map((row,i)=><div key={i} className="activity-entry"><div className="activity-row">{i===0?<div className="activity-name"><strong>{pick.industry||(description.trim()?'Your described industry':'Choose an industry above')}</strong><span className="xsmall muted">Main activity</span></div>:<div className="activity-name"><SelectField id={`activity-${i}-name`} label={`Other activity ${i}`} value={row.name} onChange={v=>updateRow(i,{name:v})} options={industryLeaves.filter(name=>name!==pick.industry)} placeholder="Select" width="full" error={shown(`activity-${i}-name`)}/></div>}<PercentInput id={`activity-${i}-percent`} label={i===0?'Main activity percentage':`Percentage for other activity ${i}`} value={row.percent} onChange={v=>updateRow(i,{percent:v})} invalid={!!shown(`activity-${i}-percent`)}/>{i===0||rows.length<3?<span className="activity-remove"/>:<LinkButton className="activity-remove" aria-label={`Remove other activity ${i}`} onClick={()=>saveRows(rows.filter((_,j)=>j!==i))}>Remove</LinkButton>}</div>{shown(`activity-${i}-percent`)&&<ErrorLine>{errors[`activity-${i}-percent`]}</ErrorLine>}</div>)}
      <LinkButton className="add-activity" onClick={()=>saveRows([...rows,{name:'',percent:''}])}><Plus size={16}/>Add another activity</LinkButton>
      <div id="activity-total" tabIndex={-1} className={`activity-total ${total>100?'over':''}`} aria-live="polite"><strong className={total===100?'text-success':''}>{total===100&&<Check size={16} aria-hidden="true"/>}{total>100&&<AlertCircle size={16} aria-hidden="true"/>}Total: {total}%{total<100?` · ${100-total}% remaining`:total>100?` · ${total-100}% too much`:''}</strong></div>
      {shown('activity-total')&&<ErrorLine>{errors['activity-total']}</ErrorLine>}</>}
    </div></Card>
    <ActionBar back="04-2-address" onContinue={next}/>{pendingImpact&&<ChangeImpactDialog changeLabel={`You changed the industry to ${pendingImpact}.`} sectionLabel={sectionConfigs.tax.label} question={CASH_QUESTION} onKeep={keepOld} onSave={saveImpact}/>}</>
}

/* 04-5 Documents (merge boards P4, P11). Slots follow the 04-1 structure answer (flow/documents.ts) plus one optional slot.
   Uploaded means uploaded: no check marks or “verified” wording on these rows. */
type UploadState='done'|'uploading'|'error'|'empty'
const DUPLICATE_FILE='You’ve already uploaded a file with this name. Upload a different document.'
export function DocumentsScreen({ missing=false }: { missing?: boolean }) {
  const {state,setSection,go}=useApp()
  const structure=text(state.data.structure)
  const slots=[...documentsFor(structure),{name:'Anything else? (optional)',helper:'Add other documents that help explain the business.',sample:'additional-document.pdf'}]
  const required=slots.length-1
  const [files,setFiles]=useState<UploadState[]>(()=>slots.map((_,i)=>i===required||(missing&&i%2===1)?'empty':'done'))
  const [names,setNames]=useState(()=>slots.map(slot=>slot.sample)); const [duplicate,setDuplicate]=useState<number|null>(null)
  useEffect(()=>{const simulate=(event:Event)=>{const success=(event as CustomEvent<string>).detail==='success';setFiles(current=>current.map((file,index)=>index<required?(success?'done':index===1?'error':file):file))};window.addEventListener('dco-upload',simulate);return()=>window.removeEventListener('dco-upload',simulate)},[required])
  const upload=(i:number,fail=false,file?:File)=>{
    if(file&&names.some((name,j)=>j!==i&&files[j]!=='empty'&&name===file.name)){setDuplicate(i);return}
    setDuplicate(null);if(file)setNames(current=>current.map((name,j)=>j===i?file.name:name))
    const next=[...files];if(file&&!/\.(pdf|jpe?g|png)$/i.test(file.name)){next[i]='error';setFiles(next);return}
    next[i]='uploading';setFiles(next);window.setTimeout(()=>setFiles(current=>{const n=[...current];n[i]=fail?'error':'done';return n}),1500)
  }
  const missingDocuments=slots.slice(0,required).map((slot,index)=>({slot,index})).filter(({index})=>files[index]!=='done')
  const ready=missingDocuments.length===0
  const finish=()=>{if(!ready)return go('04-6-documents-error','missing-error');setSection('business',{status:'complete'});if(state.sections.people.status==='not_started')setSection('people',{status:'in_progress',progress:{done:0,total:sectionConfigs.people.parts.length}});go(routeForSection(state,'people'))}
  return <>{missing&&!ready&&<ErrorSummary items={missingDocuments.map(({slot,index})=>({id:`document-${index}`,label:`Upload the ${slot.name}`}))}/>}<PageHeader eyebrow={businessPart(4)} title="Upload the required documents" lead={`For a ${structureNoun(structure)}, we need you to upload copies of ${required} documents. You can add others if they help.`}/>
    {slots.map((slot,i)=><Card key={slot.name} title={slot.name} subtitle={slot.helper}>{files[i]==='empty'?<div id={`document-${i}`} tabIndex={-1} className="document-slot">{missing&&i<required&&<ErrorLine>{`Upload the ${slot.name} to continue`}</ErrorLine>}{duplicate===i&&<ErrorLine>{DUPLICATE_FILE}</ErrorLine>}<UploadDrop label={slot.name} error={(missing&&i<required)||duplicate===i} onUpload={(file)=>upload(i,false,file)}/></div>:<FileRow name={names[i]} state={files[i] as 'done'|'uploading'|'error'} onRemove={()=>setFiles(current=>current.map((f,j)=>j===i?'empty':f))} onRetry={()=>upload(i)}/>}</Card>)}
    <p className="small muted documents-next">We’ll review your documents after you submit. We may ask for more information.</p>
    <ActionBar back="04-4-industry" continueLabel="Finish business details" onContinue={finish}/></>
}

/* Ownership bar. Under or at 100% the track spans 0–100%. Over 100% it spans 0–total: each owner keeps their colour,
   owners are clipped at a 100% tick, and only the overage past the tick is red and hatched, so no one person is blamed (audit V3). */
function OwnershipBar({marie,luc}:{marie:number;luc:number}){
  const total=marie+luc; const over=total>100; const domain=Math.max(100,total)
  const pct=(value:number)=>`${value/domain*100}%`
  return <div className={`ownership-bar ${over?'over':''}`} style={over?{'--tick':pct(100)} as React.CSSProperties:undefined}>
    <div className="ownership-track" role="img" aria-label={over?`${total}% ownership declared, ${total-100}% over 100%`:`${total}% ownership declared`}>
      <span className="marie" style={{width:pct(Math.min(marie,100))}}/>
      <span className="luc" style={{width:pct(Math.max(0,Math.min(total,100)-marie))}}/>
      {over&&<span className="overage" style={{width:pct(total-100)}}/>}
    </div>
    {over&&<><span className="ownership-tick" aria-hidden="true"/><span className="ownership-tick-label" aria-hidden="true">100%</span></>}
  </div>
}

export function PeopleScreen({ variant='under' }: { variant?: 'under'|'exact'|'over' }) {
  const {state,go,set,setSection}=useApp(); const [attempted,setAttempted]=useState(false); const [explainer,setExplainer]=useState(false); const [remove,setRemove]=useState(false); const [lucRemoved,setLucRemoved]=useState(false)
  const location=useLocation(); const editingReview=new URLSearchParams(location.search).get('v')==='edit-review'
  const primary=state.people.find(person=>person.primary)
  const primaryFirst=primary?.firstName||text(state.data.firstName,'Marie')
  const primaryLast=primary?.lastName||text(state.data.lastName,'Tremblay')
  const primaryName=`${primaryFirst} ${primaryLast}`
  const primaryInitials=`${primaryFirst.charAt(0)}${primaryLast.charAt(0)}`.toUpperCase()
  const primaryEmail=primary?.email||text(state.data.email)
  const primaryMobile=primary?.mobile||text(state.data.mobile)
  const primaryTitle=text(state.data.marieTitle,primary?.title||'President')
  const isSoleProp=text(state.data.structure)==='Sole proprietorship'
  const confirmSoleProp=()=>{
    set('openingSigners','One signer'); set('daySigners','One signer'); set('loanSigners','One signer')
    set('signingPeople',{ opening: ['marie'], day: ['marie'], loans: ['marie'] })
    setSection('people',{ status: 'complete' })
    go(editingReview?'09-1-review':'06-0-personal-info')
  }
  if(isSoleProp) return <>
    <PageHeader eyebrow={`${sectionConfigs.people.label} · 1 page`} title="Confirm you’re the sole owner and signer" lead={`Because ${state.legalName} is a sole proprietorship, you own 100% of the business and have sole authority to sign.`}/>
    <Card className="sole-owner-card">
      <div className="person-head">
        <span className="avatar self">{primaryInitials}</span>
        <div className="person-info grow">
          <div className="person-name-row"><strong>{primaryName} (you)</strong><Badge tone="success">100% Owner · Sole signer</Badge></div>
          <p className="small muted">{primaryEmail}{primaryMobile ? ` · ${primaryMobile}` : ''}</p>
        </div>
        <div className="person-actions"><EditLink label="Edit details" aria-label={`Edit details for ${primaryName}`} onClick={()=>{set('editingPerson','marie');go('05-2-person','default',{returnTo:location.pathname.replace(/^\//,'')||'05-1-people-exact'})}}/></div>
      </div>
      <div className="panel">
        <strong>Signing authority included automatically</strong>
        <p className="small muted">Opening accounts (1 signer) · Day-to-day transactions (1 signer) · Loans and credit (1 signer). No board resolution needed.</p>
      </div>
      <p className="small muted">Have a co-owner? <LinkButton onClick={()=>go('04-1-business-details')}>Change business structure</LinkButton></p>
    </Card>
    <ActionBar back={editingReview?'09-1-review':'01-0-overview'} continueLabel="Confirm and continue to ID check" onContinue={confirmSoleProp}/>
  </>
  const lucPronouns=pronounsOf(state.people.find(person=>person.id==='luc')); const sophie=state.people.find(person=>person.id==='sophie')
  const total=lucRemoved?60:variant==='under'?85:variant==='over'?110:100; const luc=variant==='under'?25:variant==='over'?50:40
  const next=()=>{setAttempted(true);if(total!==100||variant==='under')return;set('lucAdded',true);setSection('people',{status:'in_progress',progress:{done:1,total:2}});go('05-3-signing',editingReview?'edit-review':'default')}
  return <>{attempted&&(total!==100||variant==='under')&&<ErrorSummary title="There’s 1 thing to fix before this section is complete" items={[{id:'ownership',label:total>100?`Total ownership is ${total}%. It can’t be more than 100%.`:`Ownership adds up to ${total}%. Assign the remaining ${100-total}%.`}]}/>}<PageHeader eyebrow={peoplePart(1)} title={`Owners and signers for ${state.legalName}`} lead="Add everyone who owns part of the business, and choose who can sign for it. You’re already on the list."/><Alert title="Who you need to add">Add everyone who owns part of the business, up to {MAX_OWNERS} owners. Then choose which owners can sign. Ownership must add up to 100% before this section is complete.</Alert><Card className="compact"><Collapsible open={explainer} onOpenChange={setExplainer}><CollapsibleTrigger className="row-between inline-disclosure"><strong>What’s the difference between an owner and a signer?</strong><ChevronDown aria-hidden="true"/></CollapsibleTrigger><CollapsiblePanel><div className="form-row role-explainer"><div><strong>Owner</strong><p className="small">Holds a share of the business, directly or through another company. We collect details for every owner, regardless of ownership percentage.</p></div><div><strong>Authorized signer</strong><p className="small">Can open the account and approve transactions for the business. Every signer must also be an owner, but not every owner has to sign.</p></div><div><strong>Who fills in what</strong><p className="small">You’ll enter personal details for any owner who doesn’t sign. Each other signer gets an email to verify their identity and sign.</p></div></div></CollapsiblePanel></Collapsible></Card><h2>People on this application ({variant==='under'?3:lucRemoved?1:2})</h2><div className="person-list"><PersonCard initials={primaryInitials} self name={`${primaryName} (you)`} summary={`${primaryTitle} | Owner, 60% | Authorized signer`} status={<Badge tone="success"><Check size={14} aria-hidden="true"/>Details complete</Badge>} onEdit={()=>{set('editingPerson','marie');go('05-2-person','default',{returnTo:location.pathname.replace(/^\//,'')||'05-1-people-exact'})}}/>{!lucRemoved&&<PersonCard initials="LG" name="Luc Gagnon" summary={`Vice-president | Owner, ${luc}% | Authorized signer`} status={<Badge><Mail size={14} aria-hidden="true"/>We’ll email {lucPronouns.object} after you sign</Badge>} onEdit={()=>{set('editingPerson','luc');go('05-2-person')}} onRemove={()=>setRemove(true)}/>}{variant==='under'&&<PersonCard initials="SR" name="Sophie Roy" summary={`Secretary | Owner, ${sophie?.ownership ?? 0}%`} status={<Badge tone="warning">Missing details</Badge>} editLabel="Add missing details" onEdit={()=>go('05-2-person')}/>}</div><UiButton className="add-person" aria-label="Add an owner to this application" onClick={()=>go('05-2-person')}><Plus aria-hidden="true"/>Add an owner</UiButton><Card id="ownership"><div className={`row-between ownership-total ${total>100?'over':''}`}><h2>Ownership</h2><strong className={total>100?'text-error':total===100?'text-success':''}>{total}% ownership declared{total<100?` · ${100-total}% remaining`:total>100?` · ${total-100}% too much`:''}</strong></div><p className="small muted"><LockKeyhole size={14}/> We need to account for 100% of the business’s ownership, as required by federal regulations.</p><OwnershipBar marie={60} luc={lucRemoved?0:luc}/><div className="legend"><span><i className="swatch" style={{background:'var(--color-brand-navy)'}}/>{primaryName}, 60%</span><span><i className="swatch" style={{background:'var(--color-primary)'}}/>Luc Gagnon, {luc}%</span>{total<100&&<span>Not assigned yet, {100-total}%</span>}{total>100&&<span><i className="swatch overage"/>Over 100% by {total-100}%</span>}</div>{total===100?<Alert tone="success">All ownership is accounted for.</Alert>:total>100?<Alert tone="error" title="Ownership can’t add up to more than 100%">Check each person’s share. {primaryName} has 60% and Luc Gagnon has 50%. <LinkButton onClick={()=>go('05-2-person')}>Edit Luc Gagnon’s share</LinkButton></Alert>:<Alert title={`${100-total}% isn’t assigned to anyone yet`}>Every share needs a person. Add whoever holds the rest, or change someone’s share. <LinkButton onClick={()=>go('05-2-person')}>Add an owner or signer</LinkButton></Alert>}</Card><ActionBar back={editingReview?'09-1-review':'01-0-overview'} onContinue={next}/>{remove&&<Modal title="Remove Luc Gagnon from this application?" onClose={()=>setRemove(false)} footer={<><DialogButton variant="secondary" onClick={()=>setRemove(false)}>Cancel</DialogButton><DialogButton data-agent-confirm="Removes Luc Gagnon and his details from this application" onClick={()=>{set('lucAdded',false);setLucRemoved(true);setRemove(false)}}>Remove Luc</DialogButton></>}><p>Luc’s details will be removed. You can add {lucPronouns.object} again later.</p></Modal>}</>
}
function PersonCard({initials,name,summary,self=false,status,editLabel='Edit',onEdit,onRemove}:{initials:string;name:string;summary:string;self?:boolean;status:ReactNode;editLabel?:string;onEdit:()=>void;onRemove?:()=>void}){return <div className="person-card"><div className="person-head"><span className={`avatar ${self?'self':''}`}>{initials}</span><div className="person-info grow"><div className="person-name-row"><strong>{name}</strong>{self&&<Badge tone="outline">Primary applicant</Badge>}</div><p className="small muted">{summary}</p><div className="person-status">{status}</div></div><div className="person-actions">{editLabel==='Edit'?<EditLink aria-label={`Edit details for ${name}`} onClick={onEdit}/>:<LinkButton aria-label={`${editLabel} for ${name}`} onClick={onEdit}>{editLabel}</LinkButton>}{onRemove&&<UiButton type="button" className="link person-remove" aria-label={`Remove ${name}`} onClick={onRemove}><Trash2 size={18} aria-hidden="true" className="person-remove-icon"/><span className="person-remove-label">Remove</span></UiButton>}</div></div></div>}

const clampPercent=(value:string)=>Math.max(0,Math.min(100,Math.round(Number(value))||0))
export function PersonScreen() {
  const {state,set,go,setOverlay}=useApp(); const [attempted,setAttempted]=useState(false); const location=useLocation(); const owner=state.data.lucOwner===true; const signer=state.data.lucSigner===true; const total=60+Number(state.data.lucPercent)
  const returnTo=(location.state as { returnTo?: string } | null)?.returnTo ?? '05-1-people-exact'
  const idLocked=isIdentityLocked(state)
  const isSoleProp=text(state.data.structure)==='Sole proprietorship'
  const his=pronounsOf(state.people.find(person=>person.id==='luc')); 
  const ownerDetailsValid=text(state.data.lucDobDay)&&text(state.data.lucDobMonth)&&text(state.data.lucDobYear)&&text(state.data.lucHome)
  const valid=text(state.data.lucFirstName)&&text(state.data.lucLastName)&&text(state.data.lucEmail)&&text(state.data.lucMobile)&&text(state.data.lucTitle)&&owner&&(signer||ownerDetailsValid)
  const save=()=>{setAttempted(true);if(!valid)return;set('lucAdded',true);go(total===100?'05-1-people-exact':total>100?'05-1-people-over':'05-1-people-under',total===100?'exact':total>100?'over':'under')}
  const personalFields=<><DateField label="Date of birth" day={text(state.data.lucDobDay)} month={text(state.data.lucDobMonth,'January')} year={text(state.data.lucDobYear)} onDay={v=>set('lucDobDay',v)} onMonth={v=>set('lucDobMonth',v)} onYear={v=>set('lucDobYear',v)}/><Field label="Home address" value={text(state.data.lucHome)} onChange={v=>set('lucHome',v)} placeholder="Start typing an address"/></>
  if(state.data.editingPerson==='marie'){
    const selfErrors: Record<string,string>={}
    if(!idLocked&&!text(state.data.firstName).trim()) selfErrors.firstName='Enter your first name.'
    if(!idLocked&&!text(state.data.lastName).trim()) selfErrors.lastName='Enter your last name.'
    if(!/^\S+@\S+\.\S+$/.test(text(state.data.email))) selfErrors.email='Enter a valid email address.'
    const saveSelf=()=>{setAttempted(true);if(Object.keys(selfErrors).length)return;go(returnTo)}
    return <>
      {attempted&&Object.keys(selfErrors).length>0&&<ErrorSummary title={errorTitle(Object.keys(selfErrors).length)} items={Object.entries(selfErrors).map(([id,label])=>({id,label}))}/>}
      <PageHeader eyebrow={peoplePart(1)} title="Your details" lead={idLocked?'Your legal name is locked after identity verification. You can still update your email, job title, or ownership details.':'Review and update your information.'}/>
      <Card title="About you">
        <div className="name-group">
          <div className="form-row">
            <Field id="firstName" label="First name" autoComplete="given-name" value={text(state.data.firstName)} onChange={v=>set('firstName',v)} readOnly={idLocked} trailing={idLocked?<LockKeyhole size={16} aria-hidden="true"/>:undefined} error={attempted?selfErrors.firstName:undefined}/>
            <Field id="lastName" label="Last name" autoComplete="family-name" value={text(state.data.lastName)} onChange={v=>set('lastName',v)} readOnly={idLocked} trailing={idLocked?<LockKeyhole size={16} aria-hidden="true"/>:undefined} error={attempted?selfErrors.lastName:undefined}/>
          </div>
          <p className="helper">{idLocked
            ? <>Locked after identity verification. To change your legal name, <LinkButton onClick={()=>setOverlay('help')}>contact customer service</LinkButton>.</>
            : 'Enter your name exactly as it appears on your government-issued ID.'}</p>
        </div>
        <Field id="email" label="Email" type="email" autoComplete="email" value={text(state.data.email)} onChange={v=>set('email',v)} error={attempted?selfErrors.email:undefined}/>
        <Field label="Personal mobile number" type="tel" prefix="+1" value={text(state.data.mobile)} onChange={v=>set('mobile',v)} readOnly trailing={<Badge tone="success"><Check size={14} aria-hidden="true"/>Verified</Badge>} helper="You confirmed this number with a code. To change it, contact us." helperPosition="after"/>
        <Field label="Job title" value={text(state.data.marieTitle,'President')} onChange={v=>set('marieTitle',v)}/>
        {!isSoleProp&&<Field label="What percent of the business do you own?" suffix="%" width="w160" value={Number(state.data.mariePercent??60)} onChange={v=>set('mariePercent',clampPercent(v))} helper="0–100 · Enter 0 if you don’t own shares"/>}
      </Card>
      <ActionBar back={()=>go(returnTo)} backLabel="Cancel" continueLabel="Save your details" onContinue={saveSelf}/>
    </>
  }
  return <>{attempted&&!valid&&<ErrorSummary items={[{id:'lucFirstName',label:owner?'Complete Luc’s details and choose at least one role.':'Every person on the application must be an owner. Signers must also be owners.'}]}/>}<PageHeader eyebrow={peoplePart(1)} title="Tell us about Luc Gagnon" lead={`You’re entering Luc’s information, not your own. Luc will confirm these details, not re-type them. We only ask for what we need to know about ${his.possessive} role.`}/><Card title="About Luc"><div className="form-row"><Field id="lucFirstName" label="First name" value={text(state.data.lucFirstName)} onChange={v=>set('lucFirstName',v)}/><Field label="Last name" value={text(state.data.lucLastName)} onChange={v=>set('lucLastName',v)}/></div><Field label="Email" type="email" value={text(state.data.lucEmail)} onChange={v=>set('lucEmail',v)} helper="We’ll send Luc a secure link at this address after you submit."/><Field label="Mobile phone" type="tel" prefix="+1" width="w320" value={text(state.data.lucMobile)} onChange={v=>set('lucMobile',v)} helper={`Luc will get a code here to open ${his.possessive} secure link.`}/><Field label="Job title" width="w320" value={text(state.data.lucTitle)} onChange={v=>set('lucTitle',v)}/></Card>
    <Card title="Luc’s role" subtitle="Select all that apply.">
      <div className="role-options">
        <div className={`role-option${owner?' checked':''}`}>
          <Checkbox checked={owner} onChange={v=>set('lucOwner',v)} label="Owns shares (enter %)" helper="Holds any share of the business, directly or through another company."/>
          {owner&&<div className="role-option-details role-ownership">
            <Field label="What percent of the business does Luc own?" suffix="%" width="w160" inputMode="numeric" value={Number(state.data.lucPercent)} onChange={v=>set('lucPercent',clampPercent(v))} helper={`0–100 · Enter 0 if ${his.subject} ${his.subject==='they'?'don’t':'doesn’t'} own shares`}/>
            <p className={`role-ownership-total small ${total>100?'text-error':'muted'}`}>With Luc: {total}% declared · {total<=100?`${100-total}% remaining`:`${total-100}% too much`}</p>
          </div>}
        </div>
        <div className={`role-option${signer?' checked':''}`}>
          <Checkbox checked={signer} onChange={v=>set('lucSigner',v)} label="Authorized signer" helper="Can sign the account agreement and give the bank instructions for the business. You’ll choose which activities each signer can approve on the next step."/>
        </div>
        <div className={`role-option${state.data.lucDirector===true?' checked':''}`}>
          <Checkbox checked={state.data.lucDirector===true} onChange={v=>set('lucDirector',v)} label="Director or officer" helper="Sits on the board or holds an officer role, like president or secretary. This counts as control, even without shares."/>
        </div>
      </div>
    </Card>
    {owner&&!signer?<Card title="Luc’s personal details">Owners who don’t sign won’t get an email from us, so we need you to enter their details. We use them to meet our legal obligations.{personalFields}</Card>:<Card title="Luc will give us the personal details" subtitle={`After you submit, we’ll email Luc a secure link. It takes ${his.object} about 10 minutes.`}><div className="panel"><strong>Luc will be asked for:</strong><span>Personal details · Home address · ID verification</span></div></Card>}{owner&&signer&&<Card className="conditional-personal"><p className="conditional-label">Replaces the card above for any non-signer owner (regardless of ownership share)</p><h2>Luc’s personal details</h2><p>Owners who don’t sign won’t get an email from us, so we need you to enter their details. We use them to meet our legal obligations.</p>{personalFields}</Card>}
    <ActionBar back={()=>go('05-1-people-exact')} backLabel="Cancel" continueLabel="Save Luc’s details" onContinue={save}/></>
}

/* 05-3 Signing requirements (merge board P7). Activity cards first, then a live summary table.
   Max 2 signers supported (“One signer” or “Two signers”). Who can approve each activity is picked here
   from the authorized signers — no per-activity checkboxes on 05-2 so nothing can conflict. */
type ActivityKey='opening'|'day'|'loans'
const signingActivities: { key: ActivityKey; title: string; helper: string; dataKey: string; column: string; noun: string }[] = [
  { key: 'opening', title: 'Opening accounts', helper: 'How many signers must approve opening a new account for the business?', dataKey: 'openingSigners', column: 'Opening accounts', noun: 'opening accounts' },
  { key: 'day', title: 'Day-to-day transactions', helper: 'Payments, transfers and wires.', dataKey: 'daySigners', column: 'Day-to-day transactions', noun: 'day-to-day transactions' },
  { key: 'loans', title: 'Loan and credit applications', helper: 'Applying for loans, lines of credit or credit cards.', dataKey: 'loanSigners', column: 'Loans and credit', noun: 'loans and credit' },
]
const signerOptions=['One signer','Two signers']
const signersNeeded=(value:string)=>value==='Two signers'?2:1
const signersRequiredLabel=(value:string)=>value==='One signer'?'1':value==='Two signers'?'2':'—'
const personName=(person:Person)=>`${person.firstName} ${person.lastName}${person.primary?' (you)':''}`

export function SigningScreen() {
  const {state,set,setSection,go}=useApp(); const [resolution,setResolution]=useState(false); const [attempted,setAttempted]=useState(false)
  const location=useLocation(); const editingReview=new URLSearchParams(location.search).get('v')==='edit-review'
  const signers=state.people.filter(person=>person.signer&&(person.id!=='luc'||state.data.lucSigner!==false)); const solo=signers.length<=1
  const picked=(state.data.signingPeople??{}) as Partial<Record<ActivityKey,string[]>>
  const plan=signingActivities.map(activity=>{
    const eligible=signers
    const rawValue=text(state.data[activity.dataKey])
    const value=eligible.length<=1?'One signer':(signerOptions.includes(rawValue)?rawValue:'One signer')
    const rawChecked=picked[activity.key]
    const checked=solo?signers.map(person=>person.id):(rawChecked===undefined?eligible.map(person=>person.id):rawChecked).filter(id=>eligible.some(person=>person.id===id))
    return {...activity,eligible,value,checked}
  })
  const day=plan[1].value
  const errors: Record<string,string>={}
  if(!solo){
    plan.forEach(activity=>{
      const needed=signersNeeded(activity.value)
      if(activity.checked.length<needed){
        errors[`signing-people-${activity.key}`]=`${activity.title}: select at least ${needed} ${needed===1?'signer':'signers'}.`
      }
    })
  }
  const toggle=(key:ActivityKey,id:string,on:boolean)=>{
    const activity=plan.find(item=>item.key===key)
    const current=activity?activity.checked:(picked[key]??[])
    const nextList=on?[...current.filter(item=>item!==id),id]:current.filter(item=>item!==id)
    set('signingPeople',{...Object.fromEntries(plan.map(item=>[item.key,item.checked])),[key]:nextList})
  }
  const finish=()=>{
    setAttempted(true)
    if(Object.keys(errors).length) return
    plan.forEach(activity=>{if(activity.value!==text(state.data[activity.dataKey]))set(activity.dataKey,activity.value)})
    set('signingPeople',Object.fromEntries(plan.map(item=>[item.key,item.checked])))
    setSection('people',{status:'complete'})
    go(editingReview?'09-1-review':'06-0-personal-info')
  }
  return <>{attempted&&Object.keys(errors).length>0&&<ErrorSummary title={errorTitle(Object.keys(errors).length)} items={Object.entries(errors).map(([id,label])=>({id,label}))}/>}<PageHeader eyebrow={peoplePart(2)} title="Signing requirements" lead="Choose how many signers must approve each type of activity (up to two signers)."/>
    {!solo&&signersNeeded(day)>=2&&<Alert title="Requiring 2 signers adds an extra approval step">Both signers will need to approve every outgoing payment and wire, and you’ll upload a signed signing authority resolution.</Alert>}
    {plan.map(activity=><Fragment key={activity.key}><Card title={activity.title} subtitle={activity.helper} className="signing-card">
      <ChoiceTiles columns={2} name={activity.title} label={activity.title} value={activity.value} onChange={v=>set(activity.dataKey,v)} options={signerOptions} disabledOptions={signerOptions.filter(option=>signersNeeded(option)>Math.max(1,activity.eligible.length))}/>
      {solo?<p className="helper">Only 1 signer (you) has been added.</p>:<>
        <div className="signing-people" role="group" aria-labelledby={`signing-people-${activity.key}`}><p id={`signing-people-${activity.key}`} tabIndex={-1} className="field-label">Select all the people who can sign for this activity</p><div className="signing-people-grid">{activity.eligible.map(person=><Checkbox key={person.id} checked={activity.checked.includes(person.id)} onChange={on=>toggle(activity.key,person.id,on)} label={<>{personName(person)}<span className="sr-only">, {activity.noun}</span></>}/>)}</div></div>
        {attempted&&errors[`signing-people-${activity.key}`]?<ErrorLine>{`Select at least ${signersNeeded(activity.value)} ${signersNeeded(activity.value)===1?'signer':'signers'} who can approve ${activity.noun}.`}</ErrorLine>:activity.checked.length<signersNeeded(activity.value)&&<p className="helper">The number you choose can’t be more than the people who can approve that activity.</p>}
      </>}
    </Card>{activity.key==='day'&&!solo&&day!=='One signer'&&<Alert tone="warning" title="You’ll need a Signing Authority Resolution">When 2 signers must approve, we need the board resolution that sets this rule. You can upload it now or after you submit. {!resolution?<LinkButton onClick={()=>setResolution(true)}><FileUp size={16}/>Upload the resolution</LinkButton>:<FileRow name="signing-authority-resolution.pdf"/>}</Alert>}</Fragment>)}
    <Card className="signing-summary-card"><div className="row-between"><h2 id="signing-summary-title" className="card-title">Review who can approve what</h2><LinkButton className="fixed" onClick={()=>go('05-1-people-exact')}>Edit authorized signers</LinkButton></div>
      <div className="signing-summary-scroll" role="region" aria-labelledby="signing-summary-title" tabIndex={0}><table className="data-table signing-summary"><thead><tr><th scope="col">Authorized signer</th>{plan.map(activity=><th scope="col" key={activity.key}>{activity.column}</th>)}</tr></thead><tbody>{signers.map(person=><tr key={person.id}><th scope="row">{personName(person)}</th>{plan.map(activity=>activity.checked.includes(person.id)?<td key={activity.key} className="text-success">✓ Yes</td>:<td key={activity.key} className="muted">— No</td>)}</tr>)}<tr className="signing-required"><th scope="row">Signers required</th>{plan.map(activity=><td key={activity.key}>{activity.checked.length>0?`${signersRequiredLabel(activity.value)} of ${activity.checked.length}`:signersRequiredLabel(activity.value)}</td>)}</tr></tbody></table></div>
      <p className="helper">The number you choose can’t be more than the people who can approve that activity.</p></Card>
    <SigningAuthorityLater/>
    <ActionBar back={()=>go('05-1-people-exact',editingReview?'edit-review':'default')} continueLabel="Finish Owners and signers" onContinue={finish}/></>
}
