import { createMemo } from 'solid-js'
import { industryTree, industryPath, type IndustryPick } from '../flow/industries'
import { activitiesOf, activityErrors, activityPair, type Activity } from '../flow/activities'
import { useEffect, useRef, useState, type ViewContent } from '../runtime'
import { Button as UiButton } from '@ui-sdk/solid/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/solid/collapsible'
import { Field as UiField, FieldError, FieldLabel } from '@ui-sdk/solid/field'
import {
  Combobox,
  ComboboxTrigger,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from '@ui-sdk/solid/combobox'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/solid/select'
import { useLocation } from '../runtime'
import { AlertCircle, Check, ChevronDown, FileUp, LockKeyhole, Mail, Plus, Search, Trash2, X } from '@lucide/solid'
import {
  ActionBar,
  Alert,
  Badge,
  Card,
  Checkbox,
  ChoiceTiles,
  DateField,
  DialogButton,
  EditLink,
  ErrorSummary,
  Field,
  FileRow,
  LinkButton,
  Modal,
  MonthYearField,
  SelectField,
  StructuredAddressFields,
  UploadDrop,
  YesNo,
  type AddressSuggestion,
} from '../components/ui'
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
function ErrorLine(inputProps: { children: string }) {
  return (
    <p class="field-error">
      <AlertCircle size={16} aria-hidden="true" />
      {inputProps.children}
    </p>
  )
}
export function FindBusinessScreen() {
  const _App = useApp()
  const { go, set } = _App
  return (
    <>
      <PageHeader
        eyebrow={businessPart(1)}
        title="Find your business"
        lead="Search by name or Quebec enterprise number (NEQ). We’ll fill in what we can, and you’ll check every detail on the next screen."
      />
      <Card title="Search the business register">
        <Field
          label="Business name, NEQ or business number (BN)"
          value="Boulangerie Laval"
          onChange={() => {}}
          helper="For example, Boulangerie Laval or 1170 123 456"
          trailing={<Search size={18} />}
        />
        <p class="small muted">1 match in the Quebec enterprise register</p>
        <RadioGroup readOnly value="boulangerie-laval" aria-label="Business register match">
          <label class="choice-tile">
            <Radio value="boulangerie-laval" class="radio-dot" />
            <div>
              <strong>Boulangerie Laval inc.</strong>
              <p>1250 boul. Saint-Martin O, Laval, QC H7S 1M9</p>
              <p class="small muted">NEQ 1170 123 456 · Corporation · Incorporated March 14, 2019</p>
            </div>
          </label>
        </RadioGroup>
        <p class="small">
          Can’t find it?{' '}
          <LinkButton
            onClick={() => {
              set('legalBusinessName', '')
              set('registrations', [
                {
                  jurisdiction: '',
                  number: '',
                },
              ])
              go('04-1-business-details')
            }}
          >
            Enter details manually
          </LinkButton>
        </p>
        <Alert title="What we’ll fill in for you">
          Legal name, structure, place and date of incorporation, NEQ and address. You’ll review and edit them on the
          next screen and answer the remaining questions.
        </Alert>
      </Card>
      <ActionBar
        back="01-0-overview"
        continueLabel="Confirm and continue"
        onContinue={() => go('04-1-business-details')}
      />
    </>
  )
}

/* SCREEN 12 — Business details. Pre-qualification answers aren’t retained (MVP assumption),
   so structure, name and registrations are asked here as part of the application record. */
export function BusinessDetailsScreen(inputProps: { editing?: boolean }) {
  const _App2 = useApp()
  const { set, setSection, go } = _App2
  const [attempted, setAttempted] = useState(false)
  const location = useLocation()
  const editingReview = () =>
    (inputProps.editing ?? false) || new URLSearchParams(location.search).get('v') === 'edit-review'
  const structure = () => text(_App2.state.data.structure)
  const start = () => ({
    startDay: text(_App2.state.data.startDay, '1'),
    startMonth: text(_App2.state.data.startMonth, 'May'),
    startYear: text(_App2.state.data.startYear, '2019'),
  })
  const fiscal = () => ({
    fiscalDay: text(_App2.state.data.fiscalDay, '31'),
    fiscalMonth: text(_App2.state.data.fiscalMonth, 'December'),
  })
  const setStart = (key: keyof ReturnType<typeof start>, value: string) => {
    const next = {
      ...start(),
      [key]: value,
    }
    set(key, value)
    set('operatingSince', `${next.startMonth} ${next.startDay}, ${next.startYear}`)
  }
  const setFiscal = (key: keyof ReturnType<typeof fiscal>, value: string) => {
    const next = {
      ...fiscal(),
      [key]: value,
    }
    set(key, value)
    set('fiscalYearEnd', `${next.fiscalMonth} ${next.fiscalDay}`)
  }
  const validation = createMemo(() => {
    const errors: Record<string, string> = {}
    if (!text(_App2.state.data.legalBusinessName).trim()) errors.legalBusinessName = 'Enter the legal business name.'
    if (!text(_App2.state.data.businessPhone).trim()) errors.businessPhone = 'Enter the business phone number.'
    if (!structure()) errors.structure = 'Choose the business’s ownership structure.'
    if (structure() === 'Partnership' && !text(_App2.state.data.partnershipType))
      errors.partnershipType = 'Choose the type of partnership.'
    Object.assign(errors, registrationErrors(_App2.state.data))
    if (!start().startDay.trim() || !start().startMonth || !start().startYear.trim())
      errors.startDate = 'Enter the date the business started its operations.'
    if (!fiscal().fiscalDay.trim() || !fiscal().fiscalMonth)
      errors.fiscalYearEnd = 'Enter the date the business’s fiscal year ends.'
    if (!(Number(_App2.state.data.employees) >= 1))
      errors.employees = 'Enter the number of people who work for the business.'
    if (!text(_App2.state.data.revenue).trim()) errors.revenue = 'Enter the business’s expected annual revenue.'
    return { errors }
  })
  const summary: () => Record<string, string> = () => ({
    structure: 'Ownership structure',
    partnershipType: 'Type of partnership',
    isRegistered: 'Is the business registered?',
    registeredElsewhere: 'Is your business registered in another jurisdiction?',
  })
  const next = () => {
    setAttempted(true)
    if (Object.keys(validation().errors).length) return
    if (
      text(_App2.state.data.isRegistered) === 'Yes' &&
      text(_App2.state.data.registeredElsewhere) === 'No' &&
      registrationsOf(_App2.state.data).length > 1
    )
      set('registrations', registrationsOf(_App2.state.data).slice(0, 1))
    if (!editingReview())
      setSection('business', {
        status: 'in_progress',
        progress: {
          done: 1,
          total: 4,
        },
      })
    go(editingReview() ? '09-1-review' : '04-2-address')
  }
  return (
    <>
      {attempted() && Object.keys(validation().errors).length > 0 && (
        <ErrorSummary
          title={errorTitle(Object.keys(validation().errors).length)}
          items={Object.entries(validation().errors).map(([id, label]) => ({
            id,
            label: summary()[id] ? `${summary()[id]}: ${label}` : label,
          }))}
        />
      )}
      <PageHeader
        eyebrow={editingReview() ? REVIEW_LABEL : businessPart(1)}
        title={editingReview() ? 'Edit business information' : 'Tell us about the business'}
        lead="We’ll use this to set up the account with the correct business details."
      />
      <Card title="Business details">
        <Field
          id="legalBusinessName"
          label="Legal business name"
          value={_App2.state.legalName}
          onChange={(v) => set('legalBusinessName', v)}
          helper="Enter the name exactly as it appears on your registration documents."
          error={attempted() ? validation().errors.legalBusinessName : undefined}
        />
        <Field
          label="Trade name (optional)"
          value={text(_App2.state.data.operatingName)}
          onChange={(v) => set('operatingName', v)}
          helper="If you have one, make sure to enter it here."
        />
        <Field
          id="businessPhone"
          label="Business phone number"
          type="tel"
          width="w296"
          value={text(_App2.state.data.businessPhone)}
          onChange={(v) => set('businessPhone', v)}
          helper="If you’re a sole proprietor, this may be the same as the personal mobile number you entered earlier."
          error={attempted() ? validation().errors.businessPhone : undefined}
        />
        <Field
          label="Website (optional)"
          type="url"
          value={text(_App2.state.data.website)}
          onChange={(v) => set('website', v)}
        />
      </Card>
      <Card title="Business structure" class="structure-card">
        {editingReview() ? (
          <div class="stack-sm">
            <p class="field-label">Ownership structure</p>
            <p>
              <strong>{structure()}</strong>
              {structure() === 'Partnership' && text(_App2.state.data.partnershipType)
                ? ` · ${text(_App2.state.data.partnershipType)}`
                : ''}
            </p>
            <p class="helper">
              <LockKeyhole size={14} aria-hidden="true" /> Business structure can’t be changed after setup. To change
              it, contact customer service.
            </p>
          </div>
        ) : (
          <>
            <fieldset class="field full" id="structure">
              <legend class="field-label">What ownership structure does your business have?</legend>
              <p class="helper">Choose the structure shown on your registration documents.</p>
              {attempted() && validation().errors.structure && (
                <div class="field-error">
                  <AlertCircle size={16} />
                  {validation().errors.structure}
                </div>
              )}
              <ChoiceTiles
                columns={3}
                name="structure"
                label="What ownership structure does your business have?"
                value={structure()}
                onChange={(v) => set('structure', v)}
                options={[
                  {
                    label: 'Sole proprietorship',
                    description: 'One individual owns and operates the business',
                  },
                  {
                    label: 'Partnership',
                    description: 'Two or more people or entities own the business',
                  },
                  {
                    label: 'Corporation',
                    description: 'Incorporated as a separate for-profit legal entity',
                  },
                ]}
              />
            </fieldset>
            {structure() === 'Partnership' && (
              <SelectField
                id="partnershipType"
                label="What type of partnership is it?"
                value={text(_App2.state.data.partnershipType)}
                onChange={(v) => set('partnershipType', v)}
                placeholder="Select"
                options={['General partnership', 'Limited partnership', 'Limited liability partnership (LLP)']}
                error={attempted() ? validation().errors.partnershipType : undefined}
              />
            )}
          </>
        )}
      </Card>
      <RegistrationsCard attempted={attempted()} errors={validation().errors} />
      <Card title="Operations">
        <div id="startDate" tabindex={-1} class="date-question">
          <DateField
            label="When did the business start its operations?"
            day={start().startDay}
            month={start().startMonth}
            year={start().startYear}
            onDay={(v) => setStart('startDay', v)}
            onMonth={(v) => setStart('startMonth', v)}
            onYear={(v) => setStart('startYear', v)}
          />
          {attempted() && validation().errors.startDate && <ErrorLine>{validation().errors.startDate}</ErrorLine>}
        </div>
        {isUnderSixMonths(start().startDay, start().startMonth, start().startYear) && (
          <Alert title="Operating under 6 months">
            You can still apply online. After you submit, we may ask for a business plan or recent invoices.
          </Alert>
        )}
        <div id="fiscalYearEnd" tabindex={-1} class="date-question">
          <DateField
            label="When will the business’s fiscal year end?"
            day={fiscal().fiscalDay}
            month={fiscal().fiscalMonth}
            yearOptional
            onDay={(v) => setFiscal('fiscalDay', v)}
            onMonth={(v) => setFiscal('fiscalMonth', v)}
          />
          {attempted() && validation().errors.fiscalYearEnd && (
            <ErrorLine>{validation().errors.fiscalYearEnd}</ErrorLine>
          )}
          <p class="helper">If you haven’t chosen a specific date, leave December 31 as your answer.</p>
        </div>
        <hr class="divider" />
        <Field
          id="employees"
          label="How many people work for the business?"
          width="w200"
          type="number"
          value={
            _App2.state.data.employees === '' || _App2.state.data.employees === undefined
              ? ''
              : Number(_App2.state.data.employees)
          }
          onChange={(v) => set('employees', v.trim() === '' ? '' : Math.max(0, Math.round(Number(v))))}
          helper="Make sure to count people working full-time, part-time, and on a contractual basis."
          error={attempted() ? validation().errors.employees : undefined}
        />
        <Field
          id="revenue"
          label="What’s the business’s expected annual revenue?"
          width="w296"
          prefix="$"
          inputmode="numeric"
          placeholder="350,000"
          value={text(_App2.state.data.revenue)}
          onChange={(v) => set('revenue', v)}
          helper="Your best estimate for the next 12 months, before expenses."
          error={attempted() ? validation().errors.revenue : undefined}
        />
      </Card>
      <ActionBar
        back={editingReview() ? '09-1-review' : '01-0-overview'}
        continueLabel={editingReview() ? 'Save and return to review' : 'Continue'}
        onContinue={next}
      />
      {editingReview() && (
        <p class="small muted">Changing an answer may add a question elsewhere. Your other answers stay saved.</p>
      )}
    </>
  )
}

/* SCREENS 14–19 — Business registrations.
   First asks whether the business is registered. When Yes: primary registration, then “registered in another jurisdiction?”
   with a repeater. BN is nested inside each jurisdiction block (per province), and Quebec asks for both BN and NEQ. */
const jurisdictions = [
  'Federally (Canada)',
  'Alberta',
  'British Columbia',
  'Manitoba',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Northwest Territories',
  'Nova Scotia',
  'Nunavut',
  'Ontario',
  'Prince Edward Island',
  'Quebec',
  'Saskatchewan',
  'Yukon',
]
const extraNumberLabel = (jurisdiction: string) =>
  jurisdiction === 'Quebec'
    ? 'Quebec enterprise number (NEQ)'
    : jurisdiction === 'Federally (Canada)'
      ? 'Federal corporation number'
      : ''
const extraNumberHelper = (jurisdiction: string) =>
  jurisdiction === 'Quebec'
    ? '10 digits, found on your registration statement'
    : jurisdiction === 'Federally (Canada)'
      ? 'From your Corporations Canada certificate.'
      : ''
function registrationErrors(data: Record<string, unknown>) {
  const errors: Record<string, string> = {}
  const isRegistered = text(data.isRegistered)
  if (!isRegistered) {
    errors.isRegistered = 'Choose Yes or No.'
    return errors
  }
  if (isRegistered !== 'Yes') return errors
  const registrations = registrationsOf(data)
  const shown = text(data.registeredElsewhere) !== 'Yes' ? registrations.slice(0, 1) : registrations
  const seen = new Set<string>()
  shown.forEach((registration, index) => {
    const n = index + 1
    const bnDigits = (registration.bn ?? '').replace(/\D/g, '')
    const badBn = bnDigits.length !== 9
    const badNeq = registration.jurisdiction === 'Quebec' && registration.number.replace(/\D/g, '').length !== 10
    if (!registration.jurisdiction)
      errors[`reg-${index}-jurisdiction`] = `Registration ${n}: choose where it’s registered.`
    else if (seen.has(registration.jurisdiction))
      errors[`reg-${index}-jurisdiction`] = `Registration ${n}: ${registration.jurisdiction} is already listed.`
    seen.add(registration.jurisdiction)
    if (registration.jurisdiction) {
      if (index > 0) {
        if ((registration.bn ?? '').trim() && badBn)
          errors[`reg-${index}-bn`] = `Registration ${n}: enter a 9-digit business number (BN).`
      } else if (badBn) errors[`reg-${index}-bn`] = `Registration ${n}: enter a 9-digit business number (BN).`
    }
    if (registration.jurisdiction === 'Quebec') {
      if (index > 0) {
        if (registration.number.trim() && badNeq)
          errors[`reg-${index}-number`] = `Registration ${n}: enter a 10-digit NEQ.`
      } else if (badNeq) errors[`reg-${index}-number`] = `Registration ${n}: enter a 10-digit NEQ.`
    } else if (registration.jurisdiction === 'Federally (Canada)' && index === 0 && !registration.number.trim()) {
      errors[`reg-${index}-number`] = `Registration ${n}: enter the federal corporation number.`
    }
  })
  if (!text(data.registeredElsewhere)) errors.registeredElsewhere = 'Choose Yes or No.'
  return errors
}
function RegistrationsCard(inputProps: { attempted: boolean; errors: Record<string, string> }) {
  const _App3 = useApp()
  const { set } = _App3
  const isRegistered = () => text(_App3.state.data.isRegistered)
  const registrations = () => registrationsOf(_App3.state.data)
  const elsewhere = () => text(_App3.state.data.registeredElsewhere)
  const save = (next: Registration[]) => set('registrations', next)
  const update = (index: number, patch: Partial<Registration>) =>
    save(
      registrations().map((registration, i) =>
        i === index
          ? {
              ...registration,
              ...patch,
            }
          : registration,
      ),
    )
  const add = () =>
    save([
      ...registrations(),
      {
        jurisdiction: '',
        number: '',
        bn: '',
      },
    ])
  const remove = (index: number) => save(registrations().filter((_, i) => i !== index))
  const block = (index: number, legend: string) => (
    <RegistrationBlock
      index={index}
      legend={legend}
      registration={
        registrations()[index] ?? {
          jurisdiction: '',
          number: '',
          bn: '',
        }
      }
      onChange={(patch) => update(index, patch)}
      onRemove={index > 0 ? () => remove(index) : undefined}
      errors={inputProps.attempted ? inputProps.errors : {}}
    />
  )
  return (
    <Card title="Registration" class="registrations-card">
      <fieldset class="field full" id="isRegistered">
        <legend class="field-label">Is the business registered?</legend>
        <p class="helper">
          For example, incorporated or registered with a federal, provincial, or territorial business registry.
        </p>
        <YesNo
          name="isRegistered"
          label="Is the business registered?"
          value={isRegistered()}
          onChange={(value) => set('isRegistered', value)}
          error={inputProps.attempted ? inputProps.errors.isRegistered : undefined}
        />
      </fieldset>
      {isRegistered() === 'No' && (
        <p class="helper">
          You can still continue without a registration. We’ll let you know if we need supporting documents later.
        </p>
      )}
      {isRegistered() === 'Yes' && (
        <>
          <div class="registration-list">{block(0, 'Where is the business primarily registered?')}</div>
          <fieldset class="field full registration-elsewhere" id="registeredElsewhere">
            <legend class="field-label">Is your business registered in another jurisdiction?</legend>
            <p class="helper">For example, in another province or territory, or federally.</p>
            <YesNo
              name="registeredElsewhere"
              label="Is your business registered in another jurisdiction?"
              value={elsewhere()}
              onChange={(value) => {
                set('registeredElsewhere', value)
                if (value === 'Yes' && registrations().length < 2) add()
              }}
              error={inputProps.attempted ? inputProps.errors.registeredElsewhere : undefined}
            />
          </fieldset>
          {elsewhere() === 'Yes' && (
            <div class="registration-list">
              {registrations()
                .slice(1)
                .map((_, i) => block(i + 1, `Additional registration ${i + 1}`))}
              <UiButton type="button" class="add-person add-registration" onClick={add}>
                <Plus />
                Add another registration
              </UiButton>
            </div>
          )}
        </>
      )}
    </Card>
  )
}
function RegistrationBlock(inputProps: {
  index: number
  legend: string
  registration: Registration
  onChange: (patch: Partial<Registration>) => void
  onRemove?: () => void
  errors: Record<string, string>
}) {
  const { jurisdiction } = inputProps.registration
  const fieldError = (key: string) =>
    inputProps.errors[key]?.replace(/^Registration \d+: /, '').replace(/^./, (c) => c.toUpperCase())
  const extraLabel = extraNumberLabel(jurisdiction)
  const suffix = () => (inputProps.index > 0 ? ' (optional)' : '')
  return (
    <fieldset class="registration-block">
      <legend>
        <span>{inputProps.legend}</span>
      </legend>
      {inputProps.onRemove && (
        <LinkButton
          class="registration-remove"
          onClick={inputProps.onRemove}
          aria-label={`Remove ${inputProps.legend.toLowerCase()}`}
        >
          <X size={16} />
          Remove
        </LinkButton>
      )}
      <SelectField
        id={`reg-${inputProps.index}-jurisdiction`}
        label="Jurisdiction"
        value={jurisdiction}
        onChange={(value) =>
          inputProps.onChange({
            jurisdiction: value,
            number: value === jurisdiction ? inputProps.registration.number : '',
            bn: value === jurisdiction ? inputProps.registration.bn : '',
          })
        }
        placeholder="Select"
        options={jurisdictions}
        width="w296"
        error={fieldError(`reg-${inputProps.index}-jurisdiction`)}
      />
      {jurisdiction && (
        <Field
          id={`reg-${inputProps.index}-bn`}
          label={`Business number (BN)${suffix()}`}
          width="w296"
          value={inputProps.registration.bn ?? ''}
          onChange={(value) =>
            inputProps.onChange({
              bn: value,
            })
          }
          helper={
            jurisdiction === 'Federally (Canada)'
              ? '9 digits, given by the Canada Revenue Agency (CRA).'
              : `9 digits, given by the Canada Revenue Agency (CRA) for ${jurisdiction}.`
          }
          error={fieldError(`reg-${inputProps.index}-bn`)}
        />
      )}
      {jurisdiction && extraLabel && (
        <Field
          id={`reg-${inputProps.index}-number`}
          label={`${extraLabel}${suffix()}`}
          width="w296"
          value={inputProps.registration.number}
          onChange={(value) =>
            inputProps.onChange({
              number: value,
            })
          }
          helper={extraNumberHelper(jurisdiction)}
          error={fieldError(`reg-${inputProps.index}-number`)}
        />
      )}
      {inputProps.index === 0 && jurisdiction && (
        <div class="date-question">
          <DateField
            label="Date of registration"
            day={inputProps.registration.dateDay ?? '14'}
            month={inputProps.registration.dateMonth ?? 'March'}
            year={inputProps.registration.dateYear ?? '2019'}
            onDay={(value) =>
              inputProps.onChange({
                dateDay: value,
              })
            }
            onMonth={(value) =>
              inputProps.onChange({
                dateMonth: value,
              })
            }
            onYear={(value) =>
              inputProps.onChange({
                dateYear: value,
              })
            }
          />
        </div>
      )}
    </fieldset>
  )
}
const businessAddressOptions: AddressSuggestion[] = [
  {
    street: '1250 boul. Saint-Martin O',
    city: 'Laval',
    province: 'Quebec',
    postal: 'H7S 1M9',
  },
  {
    street: '1250 boul. Saint-Martin E',
    city: 'Laval',
    province: 'Quebec',
    postal: 'H7G 4R8',
  },
  {
    street: '1250 rue Saint-Marc',
    city: 'Montréal',
    province: 'Quebec',
    postal: 'H3H 2E5',
  },
]
export function AddressScreen(inputProps: { manual?: boolean }) {
  const _App4 = useApp()
  const { set, setSection, go } = _App4
  const [open, setOpen] = useState(false)
  const [noResults, setNoResults] = useState(false)
  const [touched, setTouched] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [manualPostal, setManualPostal] = useState('H7S 1M')
  const postalValue = () => ((inputProps.manual ?? false) ? manualPostal() : text(_App4.state.data.postal))
  const chooseAddress = (option: AddressSuggestion) => {
    set('street', option.street)
    set('city', option.city)
    set('province', option.province)
    set('postal', option.postal)
    set('businessAddress', option.street)
    if (inputProps.manual ?? false) setManualPostal(option.postal)
    setOpen(false)
  }
  useEffect(
    () => {
      const simulate = (event: Event) => {
        const detail = (event as CustomEvent<string>).detail
        setOpen(true)
        setNoResults(detail === 'none')
      }
      window.addEventListener('dco-address', simulate)
      return () => window.removeEventListener('dco-address', simulate)
    },
    () => [],
  )
  const badPostal = () => !/^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/.test(postalValue())
  const mailingSame = () => text(_App4.state.data.mailingSame)
  const ownRent = () => (text(_App4.state.data.ownLease) === 'Lease' ? 'Rent' : text(_App4.state.data.ownLease))
  const moveMonth = () => text(_App4.state.data.businessMoveMonth)
  const moveYear = () => text(_App4.state.data.businessMoveYear)
  const mailingQuestion = 'Is the mailing address the same as the business address?'
  const validation = createMemo(() => {
    const errors: Record<string, string> = {}
    if (!text(_App4.state.data.street).trim()) errors['business-street'] = 'Enter the street address.'
    if (!text(_App4.state.data.city).trim()) errors['business-city'] = 'Enter the city.'
    if (!text(_App4.state.data.province).trim()) errors['business-province'] = 'Choose a province or territory.'
    if (badPostal()) errors['business-postal'] = 'Enter a postal code in the format A1A 1A1'
    if (!mailingSame()) errors.mailingSame = 'Choose Yes or No.'
    else if (mailingSame() === 'No' && !text(_App4.state.data.mailingAddress).trim())
      errors.mailingAddress = 'Enter the mailing address.'
    if (!ownRent()) errors.ownLease = 'Choose Own or Rent.'
    if (!moveMonth() || !/^\d{4}$/.test(moveYear().trim()))
      errors.businessMoveDate = 'Enter the month and year the business moved to this location.'
    return { errors }
  })
  const shown = (key: string) => (attempted() ? validation().errors[key] : undefined)
  const postalError = () =>
    ((inputProps.manual ?? false) || touched() || attempted()) && badPostal()
      ? 'Enter a postal code in the format A1A 1A1'
      : undefined
  const next = () => {
    setAttempted(true)
    if (Object.keys(validation().errors).length) return
    setSection('business', {
      status: 'in_progress',
      progress: {
        done: 2,
        total: 4,
      },
    })
    go('04-4-industry')
  }
  return (
    <>
      {attempted() && Object.keys(validation().errors).length > 0 && (
        <ErrorSummary
          title={errorTitle(Object.keys(validation().errors).length)}
          items={Object.entries(validation().errors).map(([id, label]) => ({
            id,
            label,
          }))}
        />
      )}
      <PageHeader
        eyebrow={businessPart(2)}
        title="Where is the business located?"
        lead="Use the address where the business operates."
      />
      <Card title="Business address">
        <StructuredAddressFields
          idPrefix="business"
          street={text(_App4.state.data.street)}
          unit={text(_App4.state.data.unit)}
          city={text(_App4.state.data.city)}
          province={text(_App4.state.data.province)}
          postal={postalValue()}
          onStreetChange={(v) => {
            set('street', v)
            set('businessAddress', v)
          }}
          onUnitChange={(v) => set('unit', v)}
          onCityChange={(v) => set('city', v)}
          onProvinceChange={(v) => set('province', v)}
          onPostalChange={(v) => {
            if (inputProps.manual ?? false) setManualPostal(v)
            set('postal', v)
          }}
          onSelectSuggestion={chooseAddress}
          suggestions={businessAddressOptions}
          guidance={<AddressGuidance />}
          errors={{
            street: shown('business-street'),
            city: shown('business-city'),
            province: shown('business-province'),
            postal: postalError(),
          }}
          onPostalBlur={() => setTouched(true)}
          open={open()}
          onOpenChange={setOpen}
          noResults={noResults()}
        />
      </Card>
      <Card>
        <div class="address-choice" id="mailingSame" tabindex={-1}>
          <p class="field-label">{mailingQuestion}</p>
          <YesNo
            name="mailingSame"
            label={mailingQuestion}
            value={mailingSame()}
            onChange={(v) => set('mailingSame', v)}
            error={shown('mailingSame')}
          />
          <p class="helper">If you choose No, we’ll ask for your mailing address as well.</p>
          {mailingSame() === 'No' && (
            <Field
              id="mailingAddress"
              label="Mailing address"
              value={text(_App4.state.data.mailingAddress)}
              onChange={(v) => set('mailingAddress', v)}
              error={shown('mailingAddress')}
            />
          )}
        </div>
        <hr class="divider" />
        <div class="address-choice" id="ownLease" tabindex={-1}>
          <p class="field-label">Does your business own or rent this location?</p>
          <YesNo
            label="Does your business own or rent this location?"
            name="ownLease"
            options={['Own', 'Rent']}
            value={ownRent()}
            onChange={(v) => set('ownLease', v)}
            error={shown('ownLease')}
          />
        </div>
        <div id="businessMoveDate" tabindex={-1} class="date-question">
          <MonthYearField
            label="When did you move to this location?"
            month={moveMonth()}
            year={moveYear()}
            onMonth={(v) => set('businessMoveMonth', v)}
            onYear={(v) => set('businessMoveYear', v)}
            error={shown('businessMoveDate')}
          />
        </div>
      </Card>
      <ActionBar back="04-1-business-details" onContinue={next} />
      <UiButton
        class="sr-only"
        data-agent-hidden
        tabindex={-1}
        aria-hidden="true"
        onClick={() => setNoResults(!noResults())}
      >
        Toggle address results
      </UiButton>
    </>
  )
}
function AddressGuidance() {
  return (
    <div class="small">
      <p class="text-success">
        <Check size={14} /> If you run the business from home, use your home address
      </p>
      <p>
        <X size={14} /> PO boxes and virtual offices won’t work here
      </p>
    </div>
  )
}
const secondQuestion = 'Does the business have a second activity?'
function subsectorsFor(sector: string, exclude?: string) {
  const subsectors = industryTree.find((node) => node.name === sector)?.children ?? []
  return exclude ? subsectors.filter((node) => node.children.some((name) => name !== exclude)) : subsectors
}
function IndustryDropdowns(inputProps: {
  pick: IndustryPick
  onChange: (next: IndustryPick) => void
  shown: (id: string) => string | undefined
  exclude?: string
}) {
  const isSecond = () => inputProps.exclude !== undefined
  const prefix = () => (isSecond() ? 'second' : 'industry')
  const available = () => subsectorsFor(inputProps.pick.sector, inputProps.exclude)
  const subsector = () => available().find((node) => node.name === inputProps.pick.subsector)
  const industries = () => subsector()?.children.filter((name) => name !== inputProps.exclude) ?? []
  const label = (name: string) => (
    <>
      {name} <span class="sr-only">{isSecond() ? 'for second activity' : 'for main activity'}</span>
    </>
  )
  return (
    <>
      <DependentSelect
        id={prefix() + 'Sector'}
        label={label('Sector')}
        placeholder="Choose a sector"
        value={inputProps.pick.sector}
        options={industryTree.map((node) => node.name)}
        error={inputProps.shown(prefix() + 'Sector')}
        onChange={(sector) => {
          if (sector !== inputProps.pick.sector)
            inputProps.onChange({
              sector,
              subsector: '',
              industry: '',
            })
        }}
      />
      <DependentSelect
        id={prefix() + 'Subsector'}
        label={label('Subsector')}
        placeholder="Choose a subsector"
        value={subsector()?.name ?? ''}
        options={available().map((node) => node.name)}
        disabled={!inputProps.pick.sector}
        error={inputProps.shown(prefix() + 'Subsector')}
        onChange={(name) => {
          if (name !== inputProps.pick.subsector)
            inputProps.onChange({
              ...inputProps.pick,
              subsector: name,
              industry: '',
            })
        }}
      />
      <IndustrySearch
        id={prefix() + 'Leaf'}
        label={label('Industry')}
        value={inputProps.pick.industry === inputProps.exclude ? '' : inputProps.pick.industry}
        options={industries()}
        disabled={!subsector()}
        error={inputProps.shown(prefix() + 'Leaf')}
        onChange={(industry) =>
          inputProps.onChange({
            ...inputProps.pick,
            industry,
          })
        }
      />
    </>
  )
}
function IndustrySearch(inputProps: {
  id: string
  label: ViewContent
  value: string
  onChange: (value: string) => void
  options: string[]
  disabled: boolean
  error?: string
}) {
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const [query, setQuery] = useState('')
  const placeholder = 'Search or select your business activity'
  return (
    <div class="field w480" data-disabled={inputProps.disabled || undefined}>
      <label class="field-label" for={inputProps.id}>
        {inputProps.label}
      </label>
      {inputProps.error && (
        <div id={inputProps.id + 'Error'} class="field-error">
          <AlertCircle size={16} aria-hidden="true" />
          {inputProps.error}
        </div>
      )}
      <Combobox
        items={inputProps.options}
        disabled={inputProps.disabled}
        value={inputProps.value || null}
        onValueChange={(next) => next && inputProps.onChange(next)}
        query={query()}
        onQueryChange={setQuery}
        onOpenChange={(open) => open && setQuery('')}
        onOpenChangeComplete={(open) => !open && button()?.focus()}
      >
        <ComboboxTrigger
          ref={setButton}
          data-placeholder={!inputProps.value || undefined}
          id={inputProps.id}
          class={`select ${inputProps.error ? 'error' : ''}`}
          aria-invalid={inputProps.error ? 'true' : 'false'}
          aria-describedby={inputProps.error ? inputProps.id + 'Error' : undefined}
        >
          <span data-slot="select-value" title={inputProps.value}>
            {inputProps.value || placeholder}
          </span>
          <ChevronDown size={20} aria-hidden="true" />
        </ComboboxTrigger>
        <ComboboxContent anchor={button()} class="select-list industry-results">
          <ComboboxInput
            ref={(el) => queueMicrotask(() => el.focus())}
            autofocus
            aria-label="Search by industry or NAICS code"
            placeholder={placeholder}
            class="input"
          />
          <ComboboxEmpty class="helper" role="status">
            No matching activities in this subsector.
          </ComboboxEmpty>
          <ComboboxList>
            {inputProps.options.map((option) => (
              <ComboboxItem value={option} label={option} class="select-option">
                {option}
                <Check size={18} aria-hidden="true" class="select-option-check" />
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}

/* SelectField with a disabled state: Subsector and Industry wait for their parent. */
function DependentSelect(inputProps: {
  id: string
  label: ViewContent
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder: string
  disabled?: boolean
  error?: string
}) {
  return (
    <UiField class="field w480" invalid={!!inputProps.error} disabled={inputProps.disabled ?? false}>
      <FieldLabel class="field-label">{inputProps.label}</FieldLabel>
      <FieldError class="field-error">
        <AlertCircle size={16} aria-hidden="true" />
        <span>{inputProps.error}</span>
      </FieldError>
      <Select
        items={inputProps.options}
        value={inputProps.value || null}
        onValueChange={(next) => inputProps.onChange(next ?? '')}
        placeholder={inputProps.placeholder}
        disabled={inputProps.disabled ?? false}
      >
        <SelectTrigger id={inputProps.id} class={`select ${inputProps.error ? 'error' : ''}`}>
          <SelectValue />
          <ChevronDown size={20} aria-hidden="true" />
        </SelectTrigger>
        <SelectContent class="select-list">
          {inputProps.options.map((option) => (
            <SelectItem value={option} class="select-option">
              {option}
              <Check size={18} aria-hidden="true" class="select-option-check" />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </UiField>
  )
}
export function IndustryScreen(inputProps: { impact?: boolean }) {
  const _App5 = useApp()
  const { set, setSection, applyChange, go } = _App5
  const params = new URLSearchParams(useLocation().search)
  const variant = params.get('v')
  const editingReview = variant === 'edit-review'
  const [attempted, setAttempted] = useState(params.has('checkActivities'))
  const [pendingIndustry, setPendingIndustry] = useState<string | null>(null)
  const pendingImpact = () =>
    (inputProps.impact ?? false) || variant === 'impact' ? 'Full-service restaurants (722511)' : pendingIndustry()
  const [pick, setPick] = useState<IndustryPick>(() => industryPath(text(_App5.state.data.industry)))
  const lastIndustry = useRef(pick().industry)
  const main = () => activitiesOf(_App5.state.data)[0]
  const second = () => activitiesOf(_App5.state.data)[1]
  const [secondPick, setSecondPick] = useState(() => industryPath(second()?.name ?? ''))
  const [previousSecond, setPreviousSecond] = useState<Activity | undefined>()
  const otherActivities = () => text(_App5.state.data.otherActivities)
  const updateSecond = (name: string, percent: string) => set('activities', activityPair(name, percent))
  const chooseOthers = (value: string) => {
    if (value === 'No') setPreviousSecond(second())
    set('otherActivities', value)
    if (value === 'Yes' && previousSecond()) updateSecond(previousSecond()!.name, previousSecond()!.percent)
  }
  const clearSecondConflict = (industry: string) => {
    const savedSecond = second() ?? previousSecond()
    if (!industry || savedSecond?.name !== industry) return
    const path = industryPath(savedSecond.name)
    const subsector = subsectorsFor(path.sector, industry).some((node) => node.name === path.subsector)
      ? path.subsector
      : ''
    setSecondPick({
      ...path,
      subsector,
      industry: '',
    })
    if (second()) updateSecond('', second()!.percent)
    else
      setPreviousSecond({
        name: '',
        percent: savedSecond.percent,
      })
  }
  const taxAlreadyComplete = () => _App5.state.sections.tax.status === 'complete'
  const showInlineCash = () =>
    isCashIntensiveIndustry(pick().industry) &&
    !taxAlreadyComplete() &&
    !(inputProps.impact ?? false) &&
    variant !== 'impact'
  const chooseIndustry = (next: IndustryPick) => {
    setPick(next)
    if (!next.industry) {
      set('industry', '')
      return
    }
    if (next.industry !== lastIndustry.current && isCashIntensiveIndustry(next.industry) && taxAlreadyComplete()) {
      setPendingIndustry(next.industry)
    } else {
      lastIndustry.current = next.industry
      set('industry', next.industry)
      clearSecondConflict(next.industry)
    }
  }
  const keepOld = () => {
    setPendingIndustry(null)
    set('industry', lastIndustry.current)
    setPick(industryPath(lastIndustry.current))
  }
  const saveImpact = () => {
    if (!pendingImpact()) return
    applyChange('industry', 'industry', pendingImpact())
    clearSecondConflict(pendingImpact()!)
    setPendingIndustry(null)
    go('07-1-tax-residency', editingReview ? 'edit-review' : 'default')
  }
  const validation = createMemo(() => {
    const errors: Record<string, string> = {}
    const summary: Record<string, string> = {}
    if (!pick().sector) errors.industrySector = 'Choose a sector.'
    else if (!pick().subsector) errors.industrySubsector = 'Choose a subsector.'
    else if (!pick().industry) errors.industryLeaf = 'Choose an industry.'
    if (showInlineCash() && !text(_App5.state.data.monthlyCash)) {
      errors.monthlyCash = 'Choose how much cash the business handles in a typical month.'
      summary.monthlyCash = 'Monthly cash'
    }
    if (!otherActivities()) errors.otherActivities = 'Choose Yes or No.'
    const { secondActivity, secondShare } = activityErrors(_App5.state.data, pick().industry)
    if (secondActivity) {
      if (!secondPick().sector) errors.secondSector = 'Choose a sector for the second activity.'
      else if (
        !subsectorsFor(secondPick().sector, pick().industry).some((node) => node.name === secondPick().subsector)
      ) {
        errors.secondSubsector = 'Choose a subsector for the second activity.'
      } else errors.secondLeaf = secondActivity
    }
    if (secondShare) errors.secondShare = secondShare
    return { errors, summary }
  })
  const shown = (key: string) => (attempted() ? validation().errors[key] : undefined)
  const next = () => {
    setAttempted(true)
    if (Object.keys(validation().errors).length) return
    if (editingReview) return go('09-1-review')
    setSection('business', {
      status: 'in_progress',
      progress: {
        done: 3,
        total: 4,
      },
    })
    go('04-5-documents')
  }
  return (
    <>
      {attempted() && Object.keys(validation().errors).length > 0 && (
        <ErrorSummary
          title={errorTitle(Object.keys(validation().errors).length)}
          items={Object.entries(validation().errors).map(([id, label]) => ({
            id,
            label: validation().summary[id] ? `${validation().summary[id]}: ${label}` : label,
          }))}
        />
      )}
      <PageHeader
        eyebrow={businessPart(3)}
        title="What does the business do?"
        lead="This helps us meet our legal obligations."
      />
      <Card title="Business industry" class="industry-card">
        <fieldset class="industry-selects">
          <legend class="field-label">Choose the industry that best fits the business</legend>
          <p class="helper industry-subcopy">
            If you’ve filed taxes for this business, make sure the industry you select matches what’s on your tax
            return.
          </p>
          <IndustryDropdowns pick={pick()} onChange={chooseIndustry} shown={shown} />
        </fieldset>
        {showInlineCash() && (
          <div id="monthlyCash" tabindex={-1} class="cash-inline-panel">
            <div class="row-between wrap">
              <p class="field-label">{CASH_QUESTION}</p>
              <Badge tone="tint">Required for food &amp; hospitality</Badge>
            </div>
            <p class="helper">
              Because full-service restaurants handle regular cash sales, Canadian AML rules require a monthly estimate.
            </p>
            {shown('monthlyCash') && <ErrorLine>{validation().errors.monthlyCash}</ErrorLine>}
            <ChoiceTiles
              columns={3}
              name="monthlyCash"
              label={CASH_QUESTION}
              value={text(_App5.state.data.monthlyCash)}
              onChange={(v) => set('monthlyCash', v)}
              options={['Less than $5,000', '$5,000 to $9,999', '$10,000 or more']}
            />
          </div>
        )}
      </Card>
      <Card title="Business activities" class="activities-card">
        <fieldset class="field full" id="otherActivities" tabindex={-1}>
          <legend class="field-label">{secondQuestion}</legend>
          <p class="helper">You can list up to two activities, including the main industry above.</p>
          <YesNo
            name="otherActivities"
            label={secondQuestion}
            value={otherActivities()}
            onChange={chooseOthers}
            error={shown('otherActivities')}
          />
        </fieldset>
        {otherActivities() === 'No' && pick().industry && (
          <dl class="activity-split">
            <div>
              <dt>{pick().industry}</dt>
              <dd>100%</dd>
            </div>
          </dl>
        )}
        {second() && (
          <>
            <fieldset class="industry-selects">
              <legend class="field-label">Second activity</legend>
              <p class="helper industry-subcopy">The two activities must have different NAICS codes.</p>
              <IndustryDropdowns
                pick={secondPick()}
                exclude={pick().industry}
                shown={shown}
                onChange={(next) => {
                  setSecondPick(next)
                  updateSecond(next.industry, second()!.percent)
                }}
              />
            </fieldset>
            <div class="field full">
              <label class="field-label" for="secondShare">
                What percentage of the business comes from the second activity?
              </label>
              {shown('secondShare') && (
                <div id="shareError">
                  <ErrorLine>{validation().errors.secondShare}</ErrorLine>
                </div>
              )}
              <div class={`activity-percent ${shown('secondShare') ? 'error' : ''}`}>
                <input
                  id="secondShare"
                  inputmode="decimal"
                  required
                  value={second()!.percent}
                  onInput={(event) => updateSecond(second()!.name, event.target.value)}
                  aria-invalid={shown('secondShare') ? 'true' : 'false'}
                  aria-describedby={shown('secondShare') ? 'shareError' : main().percent ? undefined : 'shareHelp'}
                />
                <span aria-hidden="true">%</span>
              </div>
              {!main().percent && !shown('secondShare') && (
                <p id="shareHelp" class="helper">
                  Enter a percentage from 0 to 100. We’ll calculate the rest.
                </p>
              )}
            </div>
            {pick().industry && second()!.naicsCode && second()!.name !== pick().industry && main().percent && (
              <dl class="activity-split">
                <div>
                  <dt>{pick().industry || 'Main activity'}</dt>
                  <dd>{main().percent}%</dd>
                </div>
                <div>
                  <dt>{second()!.name}</dt>
                  <dd>{second()!.percent}%</dd>
                </div>
              </dl>
            )}
          </>
        )}
      </Card>
      <ActionBar back="04-2-address" onContinue={next} />
      {pendingImpact() && (
        <ChangeImpactDialog
          changeLabel={`You changed the industry to ${pendingImpact()}.`}
          sectionLabel={sectionConfigs.tax.label}
          question={CASH_QUESTION}
          onKeep={keepOld}
          onSave={saveImpact}
        />
      )}
    </>
  )
}

/* 04-5 Documents (merge boards P4, P11). Slots follow the 04-1 structure answer (flow/documents.ts) plus one optional slot.
   Uploaded means uploaded: no check marks or “verified” wording on these rows. */
type UploadState = 'done' | 'uploading' | 'error' | 'empty'
const DUPLICATE_FILE = 'You’ve already uploaded a file with this name. Upload a different document.'
export function DocumentsScreen(inputProps: { missing?: boolean }) {
  const _App6 = useApp()
  const { setSection, go } = _App6
  const structure = () => text(_App6.state.data.structure)
  const slots = () => [
    ...documentsFor(structure()),
    {
      name: 'Anything else? (optional)',
      helper: 'Add other documents that help explain the business.',
      sample: 'additional-document.pdf',
    },
  ]
  const required = () => slots().length - 1
  const [files, setFiles] = useState<UploadState[]>(() =>
    slots().map((_, i) => (i === required() || ((inputProps.missing ?? false) && i % 2 === 1) ? 'empty' : 'done')),
  )
  const [names, setNames] = useState(() => slots().map((slot) => slot.sample))
  const [duplicate, setDuplicate] = useState<number | null>(null)
  useEffect(
    () => {
      const simulate = (event: Event) => {
        const success = (event as CustomEvent<string>).detail === 'success'
        setFiles((current) =>
          current.map((file, index) => (index < required() ? (success ? 'done' : index === 1 ? 'error' : file) : file)),
        )
      }
      window.addEventListener('dco-upload', simulate)
      return () => window.removeEventListener('dco-upload', simulate)
    },
    () => [required()],
  )
  const upload = (i: number, fail = false, file?: File) => {
    if (file && names().some((name, j) => j !== i && files()[j] !== 'empty' && name === file.name)) {
      setDuplicate(i)
      return
    }
    setDuplicate(null)
    if (file) setNames((current) => current.map((name, j) => (j === i ? file.name : name)))
    const next = [...files()]
    if (file && !/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      next[i] = 'error'
      setFiles(next)
      return
    }
    next[i] = 'uploading'
    setFiles(next)
    window.setTimeout(
      () =>
        setFiles((current) => {
          const n = [...current]
          n[i] = fail ? 'error' : 'done'
          return n
        }),
      1500,
    )
  }
  const missingDocuments = () =>
    slots()
      .slice(0, required())
      .map((slot, index) => ({
        slot,
        index,
      }))
      .filter(({ index }) => files()[index] !== 'done')
  const ready = () => missingDocuments().length === 0
  const finish = () => {
    if (!ready()) return go('04-6-documents-error', 'missing-error')
    setSection('business', {
      status: 'complete',
    })
    if (_App6.state.sections.people.status === 'not_started')
      setSection('people', {
        status: 'in_progress',
        progress: {
          done: 0,
          total: sectionConfigs.people.parts.length,
        },
      })
    go(routeForSection(_App6.state, 'people'))
  }
  return (
    <>
      {(inputProps.missing ?? false) && !ready() && (
        <ErrorSummary
          items={missingDocuments().map(({ slot, index }) => ({
            id: `document-${index}`,
            label: `Upload the ${slot.name}`,
          }))}
        />
      )}
      <PageHeader
        eyebrow={businessPart(4)}
        title="Upload the required documents"
        lead={`For a ${structureNoun(structure())}, we need you to upload copies of ${required()} documents. You can add others if they help.`}
      />
      {slots().map((slot, i) => (
        <Card title={slot.name} subtitle={slot.helper}>
          {files()[i] === 'empty' ? (
            <div id={`document-${i}`} tabindex={-1} class="document-slot">
              {(inputProps.missing ?? false) && i < required() && (
                <ErrorLine>{`Upload the ${slot.name} to continue`}</ErrorLine>
              )}
              {duplicate() === i && <ErrorLine>{DUPLICATE_FILE}</ErrorLine>}
              <UploadDrop
                label={slot.name}
                error={((inputProps.missing ?? false) && i < required()) || duplicate() === i}
                onUpload={(file) => upload(i, false, file)}
              />
            </div>
          ) : (
            <FileRow
              name={names()[i]}
              state={files()[i] as 'done' | 'uploading' | 'error'}
              onRemove={() => setFiles((current) => current.map((f, j) => (j === i ? 'empty' : f)))}
              onRetry={() => upload(i)}
            />
          )}
        </Card>
      ))}
      <p class="small muted documents-next">
        We’ll review your documents after you submit. We may ask for more information.
      </p>
      <ActionBar back="04-4-industry" continueLabel="Finish business details" onContinue={finish} />
    </>
  )
}

/* Ownership bar. Under or at 100% the track spans 0–100%. Over 100% it spans 0–total: each owner keeps their colour,
   owners are clipped at a 100% tick, and only the overage past the tick is red and hatched, so no one person is blamed (audit V3). */
function OwnershipBar(inputProps: { marie: number; luc: number }) {
  const total = () => inputProps.marie + inputProps.luc
  const over = () => total() > 100
  const domain = () => Math.max(100, total())
  const pct = (value: number) => `${(value / domain()) * 100}%`
  return (
    <div
      class={`ownership-bar ${over() ? 'over' : ''}`}
      style={
        over()
          ? ({
              '--tick': pct(100),
            } as import('@solidjs/web').JSX.CSSProperties)
          : undefined
      }
    >
      <div
        class="ownership-track"
        role="img"
        aria-label={
          over() ? `${total()}% ownership declared, ${total() - 100}% over 100%` : `${total()}% ownership declared`
        }
      >
        <span
          class="marie"
          style={{
            width: pct(Math.min(inputProps.marie, 100)),
          }}
        />
        <span
          class="luc"
          style={{
            width: pct(Math.max(0, Math.min(total(), 100) - inputProps.marie)),
          }}
        />
        {over() && (
          <span
            class="overage"
            style={{
              width: pct(total() - 100),
            }}
          />
        )}
      </div>
      {over() && (
        <>
          <span class="ownership-tick" aria-hidden="true" />
          <span class="ownership-tick-label" aria-hidden="true">
            100%
          </span>
        </>
      )}
    </div>
  )
}
export function PeopleScreen(inputProps: { variant?: 'under' | 'exact' | 'over' }) {
  const _App7 = useApp()
  const { go, set, setSection } = _App7
  const [attempted, setAttempted] = useState(false)
  const [explainer, setExplainer] = useState(false)
  const [remove, setRemove] = useState(false)
  const [lucRemoved, setLucRemoved] = useState(false)
  const location = useLocation()
  const editingReview = new URLSearchParams(location.search).get('v') === 'edit-review'
  const primary = () => _App7.state.people.find((person) => person.primary)
  const primaryFirst = () => primary()?.firstName || text(_App7.state.data.firstName, 'Marie')
  const primaryLast = () => primary()?.lastName || text(_App7.state.data.lastName, 'Tremblay')
  const primaryName = () => `${primaryFirst()} ${primaryLast()}`
  const primaryInitials = () => `${primaryFirst().charAt(0)}${primaryLast().charAt(0)}`.toUpperCase()
  const primaryEmail = () => primary()?.email || text(_App7.state.data.email)
  const primaryMobile = () => primary()?.mobile || text(_App7.state.data.mobile)
  const primaryTitle = () => text(_App7.state.data.marieTitle, primary()?.title || 'President')
  const isSoleProp = () => text(_App7.state.data.structure) === 'Sole proprietorship'
  const confirmSoleProp = () => {
    set('openingSigners', 'One signer')
    set('daySigners', 'One signer')
    set('loanSigners', 'One signer')
    set('signingPeople', {
      opening: ['marie'],
      day: ['marie'],
      loans: ['marie'],
    })
    setSection('people', {
      status: 'complete',
    })
    go(editingReview ? '09-1-review' : '06-0-personal-info')
  }
  if (isSoleProp())
    return (
      <>
        <PageHeader
          eyebrow={`${sectionConfigs.people.label} · 1 page`}
          title="Confirm you’re the sole owner and signer"
          lead={`Because ${_App7.state.legalName} is a sole proprietorship, you own 100% of the business and have sole authority to sign.`}
        />
        <Card class="sole-owner-card">
          <div class="person-head">
            <span class="avatar self">{primaryInitials()}</span>
            <div class="person-info grow">
              <div class="person-name-row">
                <strong>{primaryName()} (you)</strong>
                <Badge tone="success">100% Owner · Sole signer</Badge>
              </div>
              <p class="small muted">
                {primaryEmail()}
                {primaryMobile() ? ` · ${primaryMobile()}` : ''}
              </p>
            </div>
            <div class="person-actions">
              <EditLink
                label="Edit details"
                aria-label={`Edit details for ${primaryName()}`}
                onClick={() => {
                  set('editingPerson', 'marie')
                  go('05-2-person', 'default', {
                    returnTo: location.pathname.replace(/^\//, '') || '05-1-people-exact',
                  })
                }}
              />
            </div>
          </div>
          <div class="panel">
            <strong>Signing authority included automatically</strong>
            <p class="small muted">
              Opening accounts (1 signer) · Day-to-day transactions (1 signer) · Loans and credit (1 signer). No board
              resolution needed.
            </p>
          </div>
          <p class="small muted">
            Have a co-owner?{' '}
            <LinkButton onClick={() => go('04-1-business-details')}>Change business structure</LinkButton>
          </p>
        </Card>
        <ActionBar
          back={editingReview ? '09-1-review' : '01-0-overview'}
          continueLabel="Confirm and continue to ID check"
          onContinue={confirmSoleProp}
        />
      </>
    )
  const lucPronouns = () => pronounsOf(_App7.state.people.find((person) => person.id === 'luc'))
  const sophie = () => _App7.state.people.find((person) => person.id === 'sophie')
  const total = () =>
    lucRemoved()
      ? 60
      : (inputProps.variant ?? 'under') === 'under'
        ? 85
        : (inputProps.variant ?? 'under') === 'over'
          ? 110
          : 100
  const luc = () =>
    (inputProps.variant ?? 'under') === 'under' ? 25 : (inputProps.variant ?? 'under') === 'over' ? 50 : 40
  const next = () => {
    setAttempted(true)
    if (total() !== 100 || (inputProps.variant ?? 'under') === 'under') return
    set('lucAdded', true)
    setSection('people', {
      status: 'in_progress',
      progress: {
        done: 1,
        total: 2,
      },
    })
    go('05-3-signing', editingReview ? 'edit-review' : 'default')
  }
  return (
    <>
      {attempted() && (total() !== 100 || (inputProps.variant ?? 'under') === 'under') && (
        <ErrorSummary
          title="There’s 1 thing to fix before this section is complete"
          items={[
            {
              id: 'ownership',
              label:
                total() > 100
                  ? `Total ownership is ${total()}%. It can’t be more than 100%.`
                  : `Ownership adds up to ${total()}%. Assign the remaining ${100 - total()}%.`,
            },
          ]}
        />
      )}
      <PageHeader
        eyebrow={peoplePart(1)}
        title={`Owners and signers for ${_App7.state.legalName}`}
        lead="Add everyone who owns part of the business, and choose who can sign for it. You’re already on the list."
      />
      <Alert title="Who you need to add">
        Add everyone who owns part of the business, up to {MAX_OWNERS} owners. Then choose which owners can sign.
        Ownership must add up to 100% before this section is complete.
      </Alert>
      <Card class="compact">
        <Collapsible open={explainer()} onOpenChange={setExplainer}>
          <CollapsibleTrigger class="row-between inline-disclosure">
            <strong>What’s the difference between an owner and a signer?</strong>
            <ChevronDown aria-hidden="true" />
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div class="form-row role-explainer">
              <div>
                <strong>Owner</strong>
                <p class="small">
                  Holds a share of the business, directly or through another company. We collect details for every
                  owner, regardless of ownership percentage.
                </p>
              </div>
              <div>
                <strong>Authorized signer</strong>
                <p class="small">
                  Can open the account and approve transactions for the business. Every signer must also be an owner,
                  but not every owner has to sign.
                </p>
              </div>
              <div>
                <strong>Who fills in what</strong>
                <p class="small">
                  You’ll enter personal details for any owner who doesn’t sign. Each other signer gets an email to
                  verify their identity and sign.
                </p>
              </div>
            </div>
          </CollapsiblePanel>
        </Collapsible>
      </Card>
      <h2>People on this application ({(inputProps.variant ?? 'under') === 'under' ? 3 : lucRemoved() ? 1 : 2})</h2>
      <div class="person-list">
        <PersonCard
          initials={primaryInitials()}
          self
          name={`${primaryName()} (you)`}
          summary={`${primaryTitle()} | Owner, 60% | Authorized signer`}
          status={
            <Badge tone="success">
              <Check size={14} aria-hidden="true" />
              Details complete
            </Badge>
          }
          onEdit={() => {
            set('editingPerson', 'marie')
            go('05-2-person', 'default', {
              returnTo: location.pathname.replace(/^\//, '') || '05-1-people-exact',
            })
          }}
        />
        {!lucRemoved() && (
          <PersonCard
            initials="LG"
            name="Luc Gagnon"
            summary={`Vice-president | Owner, ${luc()}% | Authorized signer`}
            status={
              <Badge>
                <Mail size={14} aria-hidden="true" />
                We’ll email {lucPronouns().object} after you sign
              </Badge>
            }
            onEdit={() => {
              set('editingPerson', 'luc')
              go('05-2-person')
            }}
            onRemove={() => setRemove(true)}
          />
        )}
        {(inputProps.variant ?? 'under') === 'under' && (
          <PersonCard
            initials="SR"
            name="Sophie Roy"
            summary={`Secretary | Owner, ${sophie()?.ownership ?? 0}%`}
            status={<Badge tone="warning">Missing details</Badge>}
            editLabel="Add missing details"
            onEdit={() => go('05-2-person')}
          />
        )}
      </div>
      <UiButton class="add-person" aria-label="Add an owner to this application" onClick={() => go('05-2-person')}>
        <Plus aria-hidden="true" />
        Add an owner
      </UiButton>
      <Card id="ownership">
        <div class={`row-between ownership-total ${total() > 100 ? 'over' : ''}`}>
          <h2>Ownership</h2>
          <strong class={total() > 100 ? 'text-error' : total() === 100 ? 'text-success' : ''}>
            {total()}% ownership declared
            {total() < 100 ? ` · ${100 - total()}% remaining` : total() > 100 ? ` · ${total() - 100}% too much` : ''}
          </strong>
        </div>
        <p class="small muted">
          <LockKeyhole size={14} /> We need to account for 100% of the business’s ownership, as required by federal
          regulations.
        </p>
        <OwnershipBar marie={60} luc={lucRemoved() ? 0 : luc()} />
        <div class="legend">
          <span>
            <i
              class="swatch"
              style={{
                background: 'var(--color-brand-navy)',
              }}
            />
            {primaryName()}, 60%
          </span>
          <span>
            <i
              class="swatch"
              style={{
                background: 'var(--color-primary)',
              }}
            />
            Luc Gagnon, {luc()}%
          </span>
          {total() < 100 && <span>Not assigned yet, {100 - total()}%</span>}
          {total() > 100 && (
            <span>
              <i class="swatch overage" />
              Over 100% by {total() - 100}%
            </span>
          )}
        </div>
        {total() === 100 ? (
          <Alert tone="success">All ownership is accounted for.</Alert>
        ) : total() > 100 ? (
          <Alert tone="error" title="Ownership can’t add up to more than 100%">
            Check each person’s share. {primaryName()} has 60% and Luc Gagnon has 50%.{' '}
            <LinkButton onClick={() => go('05-2-person')}>Edit Luc Gagnon’s share</LinkButton>
          </Alert>
        ) : (
          <Alert title={`${100 - total()}% isn’t assigned to anyone yet`}>
            Every share needs a person. Add whoever holds the rest, or change someone’s share.{' '}
            <LinkButton onClick={() => go('05-2-person')}>Add an owner or signer</LinkButton>
          </Alert>
        )}
      </Card>
      <ActionBar back={editingReview ? '09-1-review' : '01-0-overview'} onContinue={next} />
      {remove() && (
        <Modal
          title="Remove Luc Gagnon from this application?"
          onClose={() => setRemove(false)}
          footer={
            <>
              <DialogButton variant="secondary" onClick={() => setRemove(false)}>
                Cancel
              </DialogButton>
              <DialogButton
                data-agent-confirm="Removes Luc Gagnon and his details from this application"
                onClick={() => {
                  set('lucAdded', false)
                  setLucRemoved(true)
                  setRemove(false)
                }}
              >
                Remove Luc
              </DialogButton>
            </>
          }
        >
          <p>Luc’s details will be removed. You can add {lucPronouns().object} again later.</p>
        </Modal>
      )}
    </>
  )
}
function PersonCard(inputProps: {
  initials: string
  name: string
  summary: string
  self?: boolean
  status: ViewContent
  editLabel?: string
  onEdit: () => void
  onRemove?: () => void
}) {
  return (
    <div class="person-card">
      <div class="person-head">
        <span class={`avatar ${(inputProps.self ?? false) ? 'self' : ''}`}>{inputProps.initials}</span>
        <div class="person-info grow">
          <div class="person-name-row">
            <strong>{inputProps.name}</strong>
            {(inputProps.self ?? false) && <Badge tone="outline">Primary applicant</Badge>}
          </div>
          <p class="small muted">{inputProps.summary}</p>
          <div class="person-status">{inputProps.status}</div>
        </div>
        <div class="person-actions">
          {(inputProps.editLabel ?? 'Edit') === 'Edit' ? (
            <EditLink aria-label={`Edit details for ${inputProps.name}`} onClick={inputProps.onEdit} />
          ) : (
            <LinkButton
              aria-label={`${inputProps.editLabel ?? 'Edit'} for ${inputProps.name}`}
              onClick={inputProps.onEdit}
            >
              {inputProps.editLabel ?? 'Edit'}
            </LinkButton>
          )}
          {inputProps.onRemove && (
            <UiButton
              type="button"
              class="link person-remove"
              aria-label={`Remove ${inputProps.name}`}
              onClick={inputProps.onRemove}
            >
              <Trash2 size={18} aria-hidden="true" class="person-remove-icon" />
              <span class="person-remove-label">Remove</span>
            </UiButton>
          )}
        </div>
      </div>
    </div>
  )
}
const clampPercent = (value: string) => Math.max(0, Math.min(100, Math.round(Number(value)) || 0))
export function PersonScreen() {
  const _App8 = useApp()
  const { set, go, setOverlay } = _App8
  const [attempted, setAttempted] = useState(false)
  const location = useLocation()
  const owner = () => _App8.state.data.lucOwner === true
  const signer = () => _App8.state.data.lucSigner === true
  const total = () => 60 + Number(_App8.state.data.lucPercent)
  const returnTo =
    (
      location.state as {
        returnTo?: string
      } | null
    )?.returnTo ?? '05-1-people-exact'
  const idLocked = () => isIdentityLocked(_App8.state)
  const isSoleProp = () => text(_App8.state.data.structure) === 'Sole proprietorship'
  const his = () => pronounsOf(_App8.state.people.find((person) => person.id === 'luc'))
  const ownerDetailsValid = () =>
    text(_App8.state.data.lucDobDay) &&
    text(_App8.state.data.lucDobMonth) &&
    text(_App8.state.data.lucDobYear) &&
    text(_App8.state.data.lucHome)
  const valid = () =>
    text(_App8.state.data.lucFirstName) &&
    text(_App8.state.data.lucLastName) &&
    text(_App8.state.data.lucEmail) &&
    text(_App8.state.data.lucMobile) &&
    text(_App8.state.data.lucTitle) &&
    owner() &&
    (signer() || ownerDetailsValid())
  const save = () => {
    setAttempted(true)
    if (!valid()) return
    set('lucAdded', true)
    go(
      total() === 100 ? '05-1-people-exact' : total() > 100 ? '05-1-people-over' : '05-1-people-under',
      total() === 100 ? 'exact' : total() > 100 ? 'over' : 'under',
    )
  }
  const personalFields = (
    <>
      <DateField
        label="Date of birth"
        day={text(_App8.state.data.lucDobDay)}
        month={text(_App8.state.data.lucDobMonth, 'January')}
        year={text(_App8.state.data.lucDobYear)}
        onDay={(v) => set('lucDobDay', v)}
        onMonth={(v) => set('lucDobMonth', v)}
        onYear={(v) => set('lucDobYear', v)}
      />
      <Field
        label="Home address"
        value={text(_App8.state.data.lucHome)}
        onChange={(v) => set('lucHome', v)}
        placeholder="Start typing an address"
      />
    </>
  )
  if (_App8.state.data.editingPerson === 'marie') {
    const selfErrors: Record<string, string> = {}
    if (!idLocked() && !text(_App8.state.data.firstName).trim()) selfErrors.firstName = 'Enter your first name.'
    if (!idLocked() && !text(_App8.state.data.lastName).trim()) selfErrors.lastName = 'Enter your last name.'
    if (!/^\S+@\S+\.\S+$/.test(text(_App8.state.data.email))) selfErrors.email = 'Enter a valid email address.'
    const saveSelf = () => {
      setAttempted(true)
      if (Object.keys(selfErrors).length) return
      go(returnTo)
    }
    return (
      <>
        {attempted() && Object.keys(selfErrors).length > 0 && (
          <ErrorSummary
            title={errorTitle(Object.keys(selfErrors).length)}
            items={Object.entries(selfErrors).map(([id, label]) => ({
              id,
              label,
            }))}
          />
        )}
        <PageHeader
          eyebrow={peoplePart(1)}
          title="Your details"
          lead={
            idLocked()
              ? 'Your legal name is locked after identity verification. You can still update your email, job title, or ownership details.'
              : 'Review and update your information.'
          }
        />
        <Card title="About you">
          <div class="name-group">
            <div class="form-row">
              <Field
                id="firstName"
                label="First name"
                autocomplete="given-name"
                value={text(_App8.state.data.firstName)}
                onChange={(v) => set('firstName', v)}
                readonly={idLocked()}
                trailing={idLocked() ? <LockKeyhole size={16} aria-hidden="true" /> : undefined}
                error={attempted() ? selfErrors.firstName : undefined}
              />
              <Field
                id="lastName"
                label="Last name"
                autocomplete="family-name"
                value={text(_App8.state.data.lastName)}
                onChange={(v) => set('lastName', v)}
                readonly={idLocked()}
                trailing={idLocked() ? <LockKeyhole size={16} aria-hidden="true" /> : undefined}
                error={attempted() ? selfErrors.lastName : undefined}
              />
            </div>
            <p class="helper">
              {idLocked() ? (
                <>
                  Locked after identity verification. To change your legal name,{' '}
                  <LinkButton onClick={() => setOverlay('help')}>contact customer service</LinkButton>.
                </>
              ) : (
                'Enter your name exactly as it appears on your government-issued ID.'
              )}
            </p>
          </div>
          <Field
            id="email"
            label="Email"
            type="email"
            autocomplete="email"
            value={text(_App8.state.data.email)}
            onChange={(v) => set('email', v)}
            error={attempted() ? selfErrors.email : undefined}
          />
          <Field
            label="Personal mobile number"
            type="tel"
            prefix="+1"
            value={text(_App8.state.data.mobile)}
            onChange={(v) => set('mobile', v)}
            readonly
            trailing={
              <Badge tone="success">
                <Check size={14} aria-hidden="true" />
                Verified
              </Badge>
            }
            helper="You confirmed this number with a code. To change it, contact us."
            helperPosition="after"
          />
          <Field
            label="Job title"
            value={text(_App8.state.data.marieTitle, 'President')}
            onChange={(v) => set('marieTitle', v)}
          />
          {!isSoleProp() && (
            <Field
              label="What percent of the business do you own?"
              suffix="%"
              width="w160"
              value={Number(_App8.state.data.mariePercent ?? 60)}
              onChange={(v) => set('mariePercent', clampPercent(v))}
              helper="0–100 · Enter 0 if you don’t own shares"
            />
          )}
        </Card>
        <ActionBar
          back={() => go(returnTo)}
          backLabel="Cancel"
          continueLabel="Save your details"
          onContinue={saveSelf}
        />
      </>
    )
  }
  return (
    <>
      {attempted() && !valid() && (
        <ErrorSummary
          items={[
            {
              id: 'lucFirstName',
              label: owner()
                ? 'Complete Luc’s details and choose at least one role.'
                : 'Every person on the application must be an owner. Signers must also be owners.',
            },
          ]}
        />
      )}
      <PageHeader
        eyebrow={peoplePart(1)}
        title="Tell us about Luc Gagnon"
        lead={`You’re entering Luc’s information, not your own. Luc will confirm these details, not re-type them. We only ask for what we need to know about ${his().possessive} role.`}
      />
      <Card title="About Luc">
        <div class="form-row">
          <Field
            id="lucFirstName"
            label="First name"
            value={text(_App8.state.data.lucFirstName)}
            onChange={(v) => set('lucFirstName', v)}
          />
          <Field label="Last name" value={text(_App8.state.data.lucLastName)} onChange={(v) => set('lucLastName', v)} />
        </div>
        <Field
          label="Email"
          type="email"
          value={text(_App8.state.data.lucEmail)}
          onChange={(v) => set('lucEmail', v)}
          helper="We’ll send Luc a secure link at this address after you submit."
        />
        <Field
          label="Mobile phone"
          type="tel"
          prefix="+1"
          width="w320"
          value={text(_App8.state.data.lucMobile)}
          onChange={(v) => set('lucMobile', v)}
          helper={`Luc will get a code here to open ${his().possessive} secure link.`}
        />
        <Field
          label="Job title"
          width="w320"
          value={text(_App8.state.data.lucTitle)}
          onChange={(v) => set('lucTitle', v)}
        />
      </Card>
      <Card title="Luc’s role" subtitle="Select all that apply.">
        <div class="role-options">
          <div class={`role-option${owner() ? ' checked' : ''}`}>
            <Checkbox
              checked={owner()}
              onChange={(v) => set('lucOwner', v)}
              label="Owns shares (enter %)"
              helper="Holds any share of the business, directly or through another company."
            />
            {owner() && (
              <div class="role-option-details role-ownership">
                <Field
                  label="What percent of the business does Luc own?"
                  suffix="%"
                  width="w160"
                  inputmode="numeric"
                  value={Number(_App8.state.data.lucPercent)}
                  onChange={(v) => set('lucPercent', clampPercent(v))}
                  helper={`0–100 · Enter 0 if ${his().subject} ${his().subject === 'they' ? 'don’t' : 'doesn’t'} own shares`}
                />
                <p class={`role-ownership-total small ${total() > 100 ? 'text-error' : 'muted'}`}>
                  With Luc: {total()}% declared ·{' '}
                  {total() <= 100 ? `${100 - total()}% remaining` : `${total() - 100}% too much`}
                </p>
              </div>
            )}
          </div>
          <div class={`role-option${signer() ? ' checked' : ''}`}>
            <Checkbox
              checked={signer()}
              onChange={(v) => set('lucSigner', v)}
              label="Authorized signer"
              helper="Can sign the account agreement and give the bank instructions for the business. You’ll choose which activities each signer can approve on the next step."
            />
          </div>
          <div class={`role-option${_App8.state.data.lucDirector === true ? ' checked' : ''}`}>
            <Checkbox
              checked={_App8.state.data.lucDirector === true}
              onChange={(v) => set('lucDirector', v)}
              label="Director or officer"
              helper="Sits on the board or holds an officer role, like president or secretary. This counts as control, even without shares."
            />
          </div>
        </div>
      </Card>
      {owner() && !signer() ? (
        <Card title="Luc’s personal details">
          Owners who don’t sign won’t get an email from us, so we need you to enter their details. We use them to meet
          our legal obligations.{personalFields}
        </Card>
      ) : (
        <Card
          title="Luc will give us the personal details"
          subtitle={`After you submit, we’ll email Luc a secure link. It takes ${his().object} about 10 minutes.`}
        >
          <div class="panel">
            <strong>Luc will be asked for:</strong>
            <span>Personal details · Home address · ID verification</span>
          </div>
        </Card>
      )}
      {owner() && signer() && (
        <Card class="conditional-personal">
          <p class="conditional-label">
            Replaces the card above for any non-signer owner (regardless of ownership share)
          </p>
          <h2>Luc’s personal details</h2>
          <p>
            Owners who don’t sign won’t get an email from us, so we need you to enter their details. We use them to meet
            our legal obligations.
          </p>
          {personalFields}
        </Card>
      )}
      <ActionBar
        back={() => go('05-1-people-exact')}
        backLabel="Cancel"
        continueLabel="Save Luc’s details"
        onContinue={save}
      />
    </>
  )
}

/* 05-3 Signing requirements (merge board P7). Activity cards first, then a live summary table.
   Max 2 signers supported (“One signer” or “Two signers”). Who can approve each activity is picked here
   from the authorized signers — no per-activity checkboxes on 05-2 so nothing can conflict. */
type ActivityKey = 'opening' | 'day' | 'loans'
const signingActivities: {
  key: ActivityKey
  title: string
  helper: string
  dataKey: string
  column: string
  noun: string
}[] = [
  {
    key: 'opening',
    title: 'Opening accounts',
    helper: 'How many signers must approve opening a new account for the business?',
    dataKey: 'openingSigners',
    column: 'Opening accounts',
    noun: 'opening accounts',
  },
  {
    key: 'day',
    title: 'Day-to-day transactions',
    helper: 'Payments, transfers and wires.',
    dataKey: 'daySigners',
    column: 'Day-to-day transactions',
    noun: 'day-to-day transactions',
  },
  {
    key: 'loans',
    title: 'Loan and credit applications',
    helper: 'Applying for loans, lines of credit or credit cards.',
    dataKey: 'loanSigners',
    column: 'Loans and credit',
    noun: 'loans and credit',
  },
]
const signerOptions = ['One signer', 'Two signers']
const signersNeeded = (value: string) => (value === 'Two signers' ? 2 : 1)
const signersRequiredLabel = (value: string) => (value === 'One signer' ? '1' : value === 'Two signers' ? '2' : '—')
const personName = (person: Person) => `${person.firstName} ${person.lastName}${person.primary ? ' (you)' : ''}`
export function SigningScreen() {
  const _App9 = useApp()
  const { set, setSection, go } = _App9
  const [resolution, setResolution] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const location = useLocation()
  const editingReview = new URLSearchParams(location.search).get('v') === 'edit-review'
  const signers = () =>
    _App9.state.people.filter(
      (person) => person.signer && (person.id !== 'luc' || _App9.state.data.lucSigner !== false),
    )
  const solo = () => signers().length <= 1
  const picked = () => (_App9.state.data.signingPeople ?? {}) as Partial<Record<ActivityKey, string[]>>
  const plan = () =>
    signingActivities.map((activity) => {
      const eligible = signers()
      const rawValue = text(_App9.state.data[activity.dataKey])
      const value = eligible.length <= 1 ? 'One signer' : signerOptions.includes(rawValue) ? rawValue : 'One signer'
      const rawChecked = picked()[activity.key]
      const checked = solo()
        ? signers().map((person) => person.id)
        : (rawChecked === undefined ? eligible.map((person) => person.id) : rawChecked).filter((id) =>
            eligible.some((person) => person.id === id),
          )
      return {
        ...activity,
        eligible,
        value,
        checked,
      }
    })
  const day = () => plan()[1].value
  const validation = createMemo(() => {
    const errors: Record<string, string> = {}
    if (!solo()) {
      plan().forEach((activity) => {
        const needed = signersNeeded(activity.value)
        if (activity.checked.length < needed) {
          errors[`signing-people-${activity.key}`] =
            `${activity.title}: select at least ${needed} ${needed === 1 ? 'signer' : 'signers'}.`
        }
      })
    }
    return { errors }
  })
  const toggle = (key: ActivityKey, id: string, on: boolean) => {
    const activity = plan().find((item) => item.key === key)
    const current = activity ? activity.checked : (picked()[key] ?? [])
    const nextList = on ? [...current.filter((item) => item !== id), id] : current.filter((item) => item !== id)
    set('signingPeople', {
      ...Object.fromEntries(plan().map((item) => [item.key, item.checked])),
      [key]: nextList,
    })
  }
  const finish = () => {
    setAttempted(true)
    if (Object.keys(validation().errors).length) return
    plan().forEach((activity) => {
      if (activity.value !== text(_App9.state.data[activity.dataKey])) set(activity.dataKey, activity.value)
    })
    set('signingPeople', Object.fromEntries(plan().map((item) => [item.key, item.checked])))
    setSection('people', {
      status: 'complete',
    })
    go(editingReview ? '09-1-review' : '06-0-personal-info')
  }
  return (
    <>
      {attempted() && Object.keys(validation().errors).length > 0 && (
        <ErrorSummary
          title={errorTitle(Object.keys(validation().errors).length)}
          items={Object.entries(validation().errors).map(([id, label]) => ({
            id,
            label,
          }))}
        />
      )}
      <PageHeader
        eyebrow={peoplePart(2)}
        title="Signing requirements"
        lead="Choose how many signers must approve each type of activity (up to two signers)."
      />
      {!solo() && signersNeeded(day()) >= 2 && (
        <Alert title="Requiring 2 signers adds an extra approval step">
          Both signers will need to approve every outgoing payment and wire, and you’ll upload a signed signing
          authority resolution.
        </Alert>
      )}
      {plan().map((activity) => (
        <>
          <Card title={activity.title} subtitle={activity.helper} class="signing-card">
            <ChoiceTiles
              columns={2}
              name={activity.title}
              label={activity.title}
              value={activity.value}
              onChange={(v) => set(activity.dataKey, v)}
              options={signerOptions}
              disabledOptions={signerOptions.filter(
                (option) => signersNeeded(option) > Math.max(1, activity.eligible.length),
              )}
            />
            {solo() ? (
              <p class="helper">Only 1 signer (you) has been added.</p>
            ) : (
              <>
                <div class="signing-people" role="group" aria-labelledby={`signing-people-${activity.key}`}>
                  <p id={`signing-people-${activity.key}`} tabindex={-1} class="field-label">
                    Select all the people who can sign for this activity
                  </p>
                  <div class="signing-people-grid">
                    {activity.eligible.map((person) => (
                      <Checkbox
                        checked={activity.checked.includes(person.id)}
                        onChange={(on) => toggle(activity.key, person.id, on)}
                        label={
                          <>
                            {personName(person)}
                            <span class="sr-only">, {activity.noun}</span>
                          </>
                        }
                      />
                    ))}
                  </div>
                </div>
                {attempted() && validation().errors[`signing-people-${activity.key}`] ? (
                  <ErrorLine>{`Select at least ${signersNeeded(activity.value)} ${signersNeeded(activity.value) === 1 ? 'signer' : 'signers'} who can approve ${activity.noun}.`}</ErrorLine>
                ) : (
                  activity.checked.length < signersNeeded(activity.value) && (
                    <p class="helper">
                      The number you choose can’t be more than the people who can approve that activity.
                    </p>
                  )
                )}
              </>
            )}
          </Card>
          {activity.key === 'day' && !solo() && day() !== 'One signer' && (
            <Alert tone="warning" title="You’ll need a Signing Authority Resolution">
              When 2 signers must approve, we need the board resolution that sets this rule. You can upload it now or
              after you submit.{' '}
              {!resolution() ? (
                <LinkButton onClick={() => setResolution(true)}>
                  <FileUp size={16} />
                  Upload the resolution
                </LinkButton>
              ) : (
                <FileRow name="signing-authority-resolution.pdf" />
              )}
            </Alert>
          )}
        </>
      ))}
      <Card class="signing-summary-card">
        <div class="row-between">
          <h2 id="signing-summary-title" class="card-title">
            Review who can approve what
          </h2>
          <LinkButton class="fixed" onClick={() => go('05-1-people-exact')}>
            Edit authorized signers
          </LinkButton>
        </div>
        <div class="signing-summary-scroll" role="region" aria-labelledby="signing-summary-title" tabindex={0}>
          <table class="data-table signing-summary">
            <thead>
              <tr>
                <th scope="col">Authorized signer</th>
                {plan().map((activity) => (
                  <th scope="col">{activity.column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {signers().map((person) => (
                <tr>
                  <th scope="row">{personName(person)}</th>
                  {plan().map((activity) =>
                    activity.checked.includes(person.id) ? (
                      <td class="text-success">✓ Yes</td>
                    ) : (
                      <td class="muted">— No</td>
                    ),
                  )}
                </tr>
              ))}
              <tr class="signing-required">
                <th scope="row">Signers required</th>
                {plan().map((activity) => (
                  <td>
                    {activity.checked.length > 0
                      ? `${signersRequiredLabel(activity.value)} of ${activity.checked.length}`
                      : signersRequiredLabel(activity.value)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p class="helper">The number you choose can’t be more than the people who can approve that activity.</p>
      </Card>
      <SigningAuthorityLater />
      <ActionBar
        back={() => go('05-1-people-exact', editingReview ? 'edit-review' : 'default')}
        continueLabel="Finish Owners and signers"
        onContinue={finish}
      />
    </>
  )
}
