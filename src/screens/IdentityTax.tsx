import { AdditionalAddress, addressErrors, addressOptions } from '../components/AdditionalAddress'
import { formatDateParts } from '../components/dates'
import { createMemo, For } from 'solid-js'
import { useState } from '../runtime'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/solid/collapsible'
import { useLocation } from '../runtime'
import { Check, ChevronDown, CircleCheck, Info, Landmark, LockKeyhole, Phone, Plus, Video } from '../icons'
import {
  ActionBar,
  Alert,
  Badge,
  Button,
  Card,
  EditLink,
  ErrorSummary,
  Field,
  focusControl,
  LinkButton,
  YesNo,
  YesNoRow,
} from '../components/ui'
import {
  ChoiceTiles,
  DateField,
  MonthYearField,
  SelectField,
  StructuredAddressFields,
  type AddressSuggestion,
} from '../components/fields'
import { array, isIdentityLocked, reviewLocked, text, useApp } from '../state/AppState'
import { PageHeader } from './shared'
import { sectionConfigs } from '../flow/sections'
import { isMonthYear, isPostalCode, POSTAL_CODE_ERROR } from '../flow/validation'
import { ADVISOR_HOURS, APPLICATION_KEPT_DAYS } from '../config/placeholders'
export function PersonalInfoScreen() {
  const _App = useApp()
  const { set, setSection, go, setOverlay } = _App
  const [attempted, setAttempted] = useState(false)
  const [postalTouched, setPostalTouched] = useState(false)
  const location = useLocation()
  const editingReview = () => new URLSearchParams(location.search).get('v') === 'edit-review'
  const idLocked = () => isIdentityLocked(_App.state)
  const street = () => text(_App.state.data.homeStreet)
  const city = () => text(_App.state.data.homeCity)
  const province = () => text(_App.state.data.homeProvince)
  const postal = () => text(_App.state.data.homePostal)
  const moveMonth = () => text(_App.state.data.homeMoveMonth)
  const moveYear = () => text(_App.state.data.homeMoveYear)
  const syncHomeAddress = (s: string, c: string, p: string, pc: string) =>
    set('homeAddress', [s, c, p, pc].filter(Boolean).join(', '))
  const updateHomePart = (part: 'homeStreet' | 'homeCity' | 'homeProvince' | 'homePostal', value: string) => {
    set(part, value)
    syncHomeAddress(
      part === 'homeStreet' ? value : street(),
      part === 'homeCity' ? value : city(),
      part === 'homeProvince' ? value : province(),
      part === 'homePostal' ? value : postal(),
    )
  }
  const chooseHomeAddress = (option: AddressSuggestion) => {
    set('homeStreet', option.street)
    set('homeCity', option.city)
    set('homeProvince', option.province)
    set('homePostal', option.postal)
    syncHomeAddress(option.street, option.city, option.province, option.postal)
  }
  const badPostal = () => !isPostalCode(postal())
  const validation = createMemo(() => {
    const errors: Record<string, string> = {}
    if (_App.state.data.homeMailingSame === 'No') Object.assign(errors, addressErrors(_App.state.data, 'homeMailing'))
    if (!street().trim()) errors['home-street'] = 'Enter your street address.'
    if (!city().trim()) errors['home-city'] = 'Enter your city.'
    if (!province().trim()) errors['home-province'] = 'Choose a province or territory.'
    if (badPostal()) errors['home-postal'] = POSTAL_CODE_ERROR
    if (!isMonthYear(moveMonth(), moveYear()))
      errors.homeMoveDate = 'Enter the month and year you moved to this address.'
    return { errors }
  })
  const next = () => {
    setAttempted(true)
    if (Object.keys(validation().errors).length) return
    if (editingReview()) return go('09-1-review')
    if (!idLocked())
      setSection('you_id', {
        status: 'in_progress',
        progress: {
          done: 1,
          total: 2,
        },
      })
    go(idLocked() ? '01-0-overview' : '06-1-idv-get-ready')
  }
  const postalError = () => ((postalTouched() || attempted()) && badPostal() ? POSTAL_CODE_ERROR : undefined)
  const lockedDob = () =>
    formatDateParts(
      text(_App.state.data.dobDay),
      text(_App.state.data.dobMonth),
      text(_App.state.data.dobYear),
      _App.dateLanguage,
    )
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
        eyebrow={`${sectionConfigs.you_id.label} · Part 1 of 2`}
        title="Your personal information"
        lead={
          idLocked()
            ? 'Your legal name and date of birth are locked after identity verification. You can still update your contact, address, and employment details.'
            : 'As the person opening this account, we need to confirm who you are. Enter your details exactly as they appear on your government-issued ID.'
        }
      />
      <Card title="Your personal details">
        <div class="form-row">
          <Field
            label="First name"
            value={text(_App.state.data.firstName)}
            onChange={(v) => set('firstName', v)}
            readonly={idLocked()}
            trailing={idLocked() ? <LockKeyhole size={16} aria-hidden="true" /> : undefined}
          />
          <Field
            label="Last name"
            value={text(_App.state.data.lastName)}
            onChange={(v) => set('lastName', v)}
            readonly={idLocked()}
            trailing={idLocked() ? <LockKeyhole size={16} aria-hidden="true" /> : undefined}
          />
        </div>
        <p class="helper">
          {idLocked() ? (
            <>
              Locked after identity verification. To change your legal name or date of birth,{' '}
              <LinkButton onClick={() => setOverlay('help')}>contact customer service</LinkButton>.
            </>
          ) : (
            'Make sure this matches the name on your ID exactly.'
          )}
        </p>
        {idLocked() ? (
          <Field
            label="Date of birth"
            value={lockedDob()}
            onChange={() => {}}
            readonly
            trailing={<LockKeyhole size={16} aria-hidden="true" />}
          />
        ) : (
          <DateField
            label="Date of birth"
            day={text(_App.state.data.dobDay)}
            month={text(_App.state.data.dobMonth, 'March')}
            year={text(_App.state.data.dobYear)}
            onDay={(v) => set('dobDay', v)}
            onMonth={(v) => set('dobMonth', v)}
            onYear={(v) => set('dobYear', v)}
          />
        )}
      </Card>
      <Card title="Contact details">
        <Field
          label="Personal mobile number"
          type="tel"
          prefix="+1"
          value={text(_App.state.data.mobile)}
          onChange={(v) => set('mobile', v)}
          readonly
          trailing={
            <Badge tone="success">
              <Check size={14} />
              Verified
            </Badge>
          }
          helper="You confirmed this number with a code. To change it, contact us."
        />
        <Field
          label="Email address"
          type="email"
          value={text(_App.state.data.email)}
          onChange={(v) => set('email', v)}
        />
      </Card>
      <Card title="Home address" subtitle="Fill in the address where you live.">
        <StructuredAddressFields
          idPrefix="home"
          street={street()}
          unit={text(_App.state.data.homeUnit)}
          city={city()}
          province={province()}
          postal={postal()}
          onStreetChange={(v) => updateHomePart('homeStreet', v)}
          onUnitChange={(v) => set('homeUnit', v)}
          onCityChange={(v) => updateHomePart('homeCity', v)}
          onProvinceChange={(v) => updateHomePart('homeProvince', v)}
          onPostalChange={(v) => updateHomePart('homePostal', v)}
          onSelectSuggestion={chooseHomeAddress}
          suggestions={addressOptions}
          guidance={
            <p class="helper">
              <Info size={14} /> Make sure this matches the address on your ID exactly. Unfortunately, PO boxes aren’t
              accepted for this step.
            </p>
          }
          errors={{
            street: attempted() ? validation().errors['home-street'] : undefined,
            city: attempted() ? validation().errors['home-city'] : undefined,
            province: attempted() ? validation().errors['home-province'] : undefined,
            postal: postalError(),
          }}
          onPostalBlur={() => setPostalTouched(true)}
        />
        <div id="homeMoveDate" tabindex={-1} class="date-question">
          <MonthYearField
            label="When did you move to this location?"
            month={moveMonth()}
            year={moveYear()}
            onMonth={(v) => set('homeMoveMonth', v)}
            onYear={(v) => set('homeMoveYear', v)}
            error={attempted() ? validation().errors.homeMoveDate : undefined}
          />
        </div>
        <hr class="divider" />
        <div class="address-choice">
          <p class="field-label">Is your mailing address the same as your home address?</p>
          <YesNo
            name="homeMailingSame"
            label="Is your mailing address the same as your home address?"
            value={text(_App.state.data.homeMailingSame, 'Yes')}
            onChange={(v) => set('homeMailingSame', v)}
          />
          {text(_App.state.data.homeMailingSame) === 'No' && (
            <AdditionalAddress name="homeMailing" attempted={attempted()} />
          )}
        </div>
      </Card>
      <Card title="Employment details">
        <SelectField
          id="occupation"
          label="Occupation"
          value={text(_App.state.data.occupation)}
          onChange={(v) => set('occupation', v)}
          options={['Business owner', 'Manager', 'Professional', 'Employee', 'Other']}
        />
        <p class="helper">
          <Info size={14} /> Why we ask: Canadian law requires us to know how our clients are employed. It protects all
          of us against fraud.
        </p>
        <div class="employment-details-wrap">
          <div class="employment-details">
            <Field
              label="Employment status"
              width="w296"
              value={
                text(_App.state.data.occupation) === 'Business owner'
                  ? 'Self-employed'
                  : text(_App.state.data.employment)
              }
              readonly
              helper={
                <span>
                  Business owners are considered to be self-employed.{' '}
                  <LinkButton
                    aria-label="Change occupation"
                    onClick={() => document.getElementById('occupation')?.focus()}
                  >
                    Change
                  </LinkButton>
                </span>
              }
              helperPosition="after"
            />
            <MonthYearField
              label="When did you start this occupation?"
              month={text(_App.state.data.occupationMonth, 'June')}
              year={text(_App.state.data.occupationYear, '2016')}
              onMonth={(v) => set('occupationMonth', v)}
              onYear={(v) => set('occupationYear', v)}
            />
          </div>
        </div>
      </Card>
      <ActionBar
        back={editingReview() ? '09-1-review' : '01-0-overview'}
        continueLabel={editingReview() ? 'Save and return to review' : idLocked() ? 'Save changes' : 'Continue'}
        onContinue={next}
      />
    </>
  )
}
export function IdvVerifiedScreen() {
  const _App2 = useApp()
  const { go, setSection, setOverlay } = _App2
  const first = () => text(_App2.state.data.firstName, 'Marie')
  const full = () => `${first()} ${text(_App2.state.data.lastName, 'Tremblay')}`.trim()
  const dob = () =>
    formatDateParts(
      text(_App2.state.data.dobDay),
      text(_App2.state.data.dobMonth),
      text(_App2.state.data.dobYear),
      _App2.dateLanguage,
    )
  return (
    <>
      <PageHeader
        eyebrow={`${sectionConfigs.you_id.label} · Part 2 of 2`}
        title="You’re verified"
        lead={`Thanks, ${first()}. Next, we’ll ask a few tax and regulatory questions about your business.`}
      />
      <Card class="success-outline">
        <div class="row">
          <span class="icon-circle success">
            <CircleCheck />
          </span>
          <h2>What we’ll use for your application</h2>
        </div>
        <div class="row-between">
          <span>Full name</span>
          <strong>
            {full()} <LockKeyhole size={16} />
          </strong>
        </div>
        <div class="row-between">
          <span>Date of birth</span>
          <strong>
            {dob()} <LockKeyhole size={16} />
          </strong>
        </div>
        <p class="helper">
          These details are locked in and can’t be changed online. To change them,{' '}
          <LinkButton onClick={() => setOverlay('help')}>contact customer service</LinkButton>.
        </p>
      </Card>
      <ActionBar
        hideBack
        onContinue={() => {
          setSection('you_id', {
            status: 'complete',
          })
          go('07-1-tax-residency')
        }}
      />
    </>
  )
}
export function IdvAnotherWayScreen() {
  const _App3 = useApp()
  const { saveExit, showToast } = _App3
  return (
    <>
      <PageHeader
        eyebrow={`${sectionConfigs.you_id.label} · Part 2 of 2`}
        title="Let’s verify you another way"
        lead="We still couldn’t confirm your identity online. An advisor can finish this step with you."
      />
      <Alert>
        Your application is saved for {APPLICATION_KEPT_DAYS} days. Everything else you entered is kept — only this step
        is left.
      </Alert>
      <div class="form-row">
        {[
          [
            <Phone />,
            'Call us',
            'An advisor can verify your identity and pick up your application where you left off.',
            '1 888 XXX-XXXX',
            `Monday to Friday, ${ADVISOR_HOURS} (Eastern time).`,
          ],
          [
            <Landmark />,
            'Visit a branch',
            'Bring your photo ID. An advisor will check it in person.',
            'Find a branch',
            '{Branch hours}.',
          ],
          [
            <Video />,
            'Video call',
            'Show your photo ID to an advisor on a secure video call, from wherever you are.',
            'Book a video call',
            '{Video call hours}.',
          ],
        ].map(([icon, title, body, link, hours]) => (
          <Card class="compact">
            <span class="icon-circle">{icon}</span>
            <h2>{title}</h2>
            <p class="small muted">{body}</p>
            <LinkButton onClick={() => showToast(`Opens ${String(title).toLowerCase()}`)}>{link}</LinkButton>
            <p class="xsmall muted">
              {hours} Have reference {_App3.state.reference} ready.
            </p>
          </Card>
        ))}
      </div>
      <div class="action-bar">
        <span />
        <Button onClick={saveExit}>Save and exit</Button>
      </div>
    </>
  )
}
export function TaxResidencyScreen() {
  const _App4 = useApp()
  const { set, setSection, resolveAttention, go, setOverlay } = _App4
  const location = useLocation()
  const error = new URLSearchParams(location.search).get('v') === 'error'
  const returnToReview = new URLSearchParams(location.search).get('v') === 'edit-review'
  const [attempted, setAttempted] = useState(error)
  const [pepAnswer, setPepAnswer] = useState(error ? '' : text(_App4.state.data.pep))
  const countries = () => _App4.state.taxCountries
  const unfinished = () => countries().findIndex((entry) => !entry.country)
  const [editingCountry, setEditingCountry] = useState(unfinished())
  const [countryAttempted, setCountryAttempted] = useState(false)
  const pendingCash = () =>
    _App4.state.pendingAttention.some(
      (entry) => entry.section === 'tax' && entry.question === 'Cash your business handles in a typical month',
    )
  const otherCountryIndexes = () =>
    countries().flatMap((entry, index) => (entry.country === 'Canada' ? [] : [index]))
  const validation = createMemo(() => {
    const errors: Record<string, string> = {}
    if (pendingCash() && !text(_App4.state.data.monthlyCash)) errors.monthlyCash = 'Select a monthly cash range.'
    if (unfinished() !== -1) errors[`country-${unfinished()}`] = 'Select a country.'
    if (_App4.state.usPerson === undefined) errors.usPerson = 'Confirm the business’s U.S. tax status.'
    if (_App4.state.usPerson && !text(_App4.state.data.usTinNumber).trim())
      errors.usTinNumber = 'Enter the U.S. taxpayer identification number.'
    if (!text(_App4.state.data.thirdParty))
      errors.thirdParty = 'Tell us if someone else will direct how the account is used.'
    if (!pepAnswer())
      errors.pep = 'Answer the question about politically exposed persons and heads of international organizations.'
    return { errors }
  })
  const answerError = (key: string) => (attempted() && validation().errors[key] ? 'Choose Yes or No.' : undefined)
  const updateCountry = (index: number, field: 'country' | 'tin', value: string) =>
    set('taxCountries', countries().map((entry, i) => (i === index ? { ...entry, [field]: value } : entry)))
  const editCountry = (index: number) => {
    setEditingCountry(index)
    focusControl(`country-${index}`)
  }
  const addCountry = () => {
    const index = countries().length
    set('taxCountries', [...countries(), { country: '', tin: '' }])
    editCountry(index)
  }
  const closeCountry = (index: number) => {
    if (!countries()[index].country) {
      setCountryAttempted(true)
      focusControl(`country-${index}`)
      return
    }
    setCountryAttempted(false)
    setEditingCountry(unfinished())
    focusControl(`edit-country-${index}`)
  }
  const removeCountry = (index: number) => {
    const remaining = countries().filter((_, i) => i !== index)
    set('taxCountries', remaining)
    setCountryAttempted(false)
    setEditingCountry(remaining.findIndex((entry) => !entry.country))
    focusControl('add-country')
  }
  const finish = () => {
    setAttempted(true)
    if (Object.keys(validation().errors).length) return
    if (pendingCash()) resolveAttention('tax')
    setSection('tax', {
      status: 'complete',
    })
    const completedState = {
      ..._App4.state,
      sections: {
        ..._App4.state.sections,
        tax: {
          status: 'complete' as const,
        },
      },
      pendingAttention: _App4.state.pendingAttention.filter((entry) => entry.section !== 'tax'),
    }
    go(returnToReview || !reviewLocked(completedState) ? '09-1-review' : '01-0-overview')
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
        title="Taxes and declarations"
        lead={`Answer these questions for ${(_App4.state.legalName || 'your business').replace(/\.$/, '')}.`}
      />
      {pendingCash() && (
        <Card title="1 new question">
          <SelectField
            id="monthlyCash"
            label="Cash your business handles in a typical month"
            placeholder="Select a range"
            value={text(_App4.state.data.monthlyCash)}
            onChange={(value) => set('monthlyCash', value)}
            options={['Less than $5,000', '$5,000 to $9,999', '$10,000 or more']}
            error={attempted() ? validation().errors.monthlyCash : undefined}
          />
        </Card>
      )}
      <Card
        class="tax-card"
        title="Business tax residency"
        subtitle="We added Canada based on your business address. Add any other countries of tax residency."
      >
        <div class="panel tax-countries">
          <div class="row-between wrap">
            <strong>Canada</strong>
            {editingCountry() === -1 && (
              <LinkButton id="add-country" onClick={addCountry}>
                <Plus size={14} aria-hidden="true" />
                Add a country
              </LinkButton>
            )}
          </div>
          <For each={otherCountryIndexes()}>
            {(index) => {
              const entry = () => countries()[index]
              return (
                <div class="tax-country-row">
                  {editingCountry() === index ? (
                    <div class="stack-sm">
                      <div class="form-row">
                        <SelectField
                          id={`country-${index}`}
                          label="Country"
                          value={entry().country}
                          onChange={(value) => updateCountry(index, 'country', value)}
                          options={['France', 'Germany', 'United Kingdom', 'United States', 'Other']}
                          placeholder="Select a country"
                          error={attempted() || countryAttempted() ? validation().errors[`country-${index}`] : undefined}
                        />
                        <Field
                          label="Taxpayer identification number (optional)"
                          value={entry().tin ?? ''}
                          onChange={(value) => updateCountry(index, 'tin', value)}
                          secret
                        />
                      </div>
                      <div class="row">
                        <Button variant="secondary" small onClick={() => closeCountry(index)}>
                          Done
                        </Button>
                        <LinkButton aria-label={`Remove ${entry().country || 'country'}`} onClick={() => removeCountry(index)}>
                          Remove
                        </LinkButton>
                      </div>
                    </div>
                  ) : (
                    <div class="row-between wrap">
                      <div>
                        <strong>{entry().country}</strong>
                        <p class="small muted">TIN {entry().tin || 'not provided'}</p>
                      </div>
                      {editingCountry() === -1 && (
                        <div class="row">
                          <EditLink
                            id={`edit-country-${index}`}
                            aria-label={`Edit ${entry().country}`}
                            onClick={() => editCountry(index)}
                          />
                          <LinkButton aria-label={`Remove ${entry().country}`} onClick={() => removeCountry(index)}>
                            Remove
                          </LinkButton>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            }}
          </For>
        </div>
        <div class="tax-us">
          <YesNoRow
            name="usPerson"
            question="Is the business a U.S. tax resident or a U.S. person?"
            value={_App4.state.usPerson === undefined ? '' : _App4.state.usPerson ? 'Yes' : 'No'}
            onChange={(value) => set('usPerson', value)}
            error={answerError('usPerson')}
          />
          {_App4.state.usPerson && (
            <Field
              id="usTinNumber"
              label="U.S. taxpayer identification number (TIN)"
              value={text(_App4.state.data.usTinNumber)}
              onChange={(value) => set('usTinNumber', value)}
              error={attempted() ? validation().errors.usTinNumber : undefined}
              secret
            />
          )}
        </div>
      </Card>
      <Card class="question-card tax-card" title="Business declarations">
        <YesNoRow
          name="thirdParty"
          question="Will someone other than the business direct how this account is used?"
          help="For example, another company decides who gets paid."
          value={text(_App4.state.data.thirdParty)}
          onChange={(value) => set('thirdParty', value)}
          error={answerError('thirdParty')}
        />
        <YesNoRow
          name="pep"
          question="Is anyone connected to the business a politically exposed person or the head of an international organization?"
          help="Consider owners, signers and anyone who controls the business. Include family members and close associates of these officials."
          value={pepAnswer()}
          onChange={(value) => {
            setPepAnswer(value)
            set('pep', value)
          }}
          error={answerError('pep')}
        />
      </Card>
      <Card class="compact">
        <Collapsible>
          <CollapsibleTrigger class="row-between inline-disclosure">
            <strong>Help with taxes and declarations</strong>
            <ChevronDown aria-hidden="true" />
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div class="inline-answer stack-sm small">
              <div class="stack-xs">
                <strong>Tax residency</strong>
                <p>
                  Under FATCA (U.S.) and CRS rules, banks in Canada must report accounts held by tax residents of other countries.
                </p>
              </div>
              <div class="stack-xs">
                <strong>Third parties</strong>
                <p>A third party is a person or organization outside the business that directs how the account is used.</p>
              </div>
              <div class="stack-xs">
                <strong>Politically exposed persons (PEPs) and heads of international organizations (HIOs)</strong>
                <p>
                  This includes people who hold or held certain public offices in Canada or abroad, heads of international
                  organizations, and their family members and close associates.
                </p>
                <p>Canadian anti-money laundering rules require banks to ask every business about PEPs and HIOs.</p>
              </div>
              <p>
                If you’re not sure, <LinkButton onClick={() => setOverlay('help')}>contact customer service</LinkButton>.
              </p>
            </div>
          </CollapsiblePanel>
        </Collapsible>
      </Card>
      <ActionBar
        back={returnToReview ? '09-1-review' : '01-0-overview'}
        continueLabel={returnToReview ? 'Save and return to review' : 'Continue'}
        onContinue={finish}
      />
    </>
  )
}
export function PurposeFundsScreen() {
  const _App5 = useApp()
  const { set, go } = _App5
  const [open, setOpen] = useState(true)
  const uses = () => array(_App5.state.data.accountUses)
  const sources = () => array(_App5.state.data.fundSources)
  const toggle = (key: string, current: string[], value: string) =>
    set(key, current.includes(value) ? current.filter((v) => v !== value) : [...current, value])
  return (
    <>
      <PageHeader
        eyebrow={`${sectionConfigs.tax.label} · Concept — extra part`}
        title="How the business will use the account"
        lead="Two short questions. Choose all that apply."
      />
      <Card title="What will the business use this account for?" subtitle="Choose all that apply.">
        <ChoiceTiles
          columns={3}
          type="checkbox"
          name="accountUses"
          label="What will the business use this account for?"
          value={uses()}
          onChange={(v) => toggle('accountUses', uses(), v)}
          options={[
            'Daily operations',
            'Paying suppliers',
            'Payroll',
            'Receiving customer payments',
            'Cash deposits',
            'International payments',
            'Savings',
          ]}
        />
      </Card>
      <Card title="Where will the opening deposit come from?" subtitle="Choose all that apply.">
        <ChoiceTiles
          columns={3}
          type="checkbox"
          name="fundSources"
          label="Where will the opening deposit come from?"
          value={sources()}
          onChange={(v) => toggle('fundSources', sources(), v)}
          options={['Business revenue', 'Owner’s personal funds', 'Loan or financing', 'Investor', 'Other']}
        />
        {sources().includes('Other') && (
          <Field
            label="Tell us where the other money comes from"
            value={text(_App5.state.data.otherFunds)}
            onChange={(v) => set('otherFunds', v)}
            placeholder="For example, a government grant"
          />
        )}
      </Card>
      <Collapsible class="disclosure" open={open()} onOpenChange={setOpen}>
        <CollapsibleTrigger class="disclosure-trigger">
          <span>
            <Info size={16} aria-hidden="true" /> Why we ask
          </span>
          <ChevronDown size={16} aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsiblePanel class="disclosure-body">
          Banks in Canada must understand how a business account will be used and where its money comes from. This helps
          protect the business and the bank from fraud and money laundering.
          <br />
          {'{Approved wording and legal reference — Compliance}'}
        </CollapsiblePanel>
      </Collapsible>
      <ActionBar back="07-2-declarations" onContinue={() => go('08-1-needs')} />
    </>
  )
}
