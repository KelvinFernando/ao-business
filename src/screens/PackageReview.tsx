import { activityErrors } from '../flow/activities'
import { useEffect, useState } from '../runtime'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import { Navigate, useLocation } from '../runtime'
import { ArrowRight, Bell, Check, Clock3, Mail } from '@lucide/solid'
import {
  ActionBar,
  Alert,
  Badge,
  Button,
  Card,
  DialogButton,
  Checkbox,
  ChoiceTiles,
  Field,
  LinkButton,
  Modal,
  SelectField,
  StatusIcon,
  StatusTracker,
} from '../components/ui'
import { statusWord } from '../components/status'
import { formatLongDate, formatTime, submittedAt } from '../components/dates'
import {
  array,
  bool,
  chosenPackage,
  isSectionAvailable,
  ownershipTotal,
  pronounsOf,
  reviewLocked,
  sectionStatus,
  text,
  useApp,
  type PackageId,
} from '../state/AppState'
import {
  AgreementForm,
  DefinitionGrid,
  PackageRecommendation,
  PageHeader,
  ReviewCards,
  SignAndSubmitForm,
} from './shared'
import {
  applicationSectionOrder,
  REVIEW_LABEL,
  routeForSection,
  sectionConfigs,
  type ApplicationSectionId,
} from '../flow/sections'
import {
  ADVISOR_CALLBACK,
  PACKAGE_NAMES,
  PACKAGE_PRICES,
  PHONE,
  REVIEW_TIME,
  SHORT_INCLUDED_LIST,
} from '../config/placeholders'
const packageInfo = {
  digital: [PACKAGE_NAMES.digital, PACKAGE_PRICES.digital],
  hybrid: [PACKAGE_NAMES.hybrid, PACKAGE_PRICES.hybrid],
  premium: [PACKAGE_NAMES.premium, PACKAGE_PRICES.premium],
} as const
export function NeedsScreen() {
  const _App = useApp()
  const { set, setSection, go } = _App
  const toggle = (key: string, value: string, none?: string) => {
    const current = array(_App.state.data[key])
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : value === none
        ? [value]
        : [...current.filter((item) => item !== none), value]
    set(key, next)
  }
  const [startingName, startingFee] = packageInfo[_App.state.startingPackage]
  const businessComplete = () => sectionStatus(_App.state, 'business').status === 'complete'
  const employeeCount = () => Number(_App.state.employees ?? 0)
  const employeeRange = () =>
    employeeCount() === 0
      ? 'No employees'
      : employeeCount() <= 5
        ? '1 to 5'
        : employeeCount() <= 20
          ? '6 to 20'
          : 'More than 20'
  const answered = () =>
    [
      text(_App.state.data.payrollManager),
      array(_App.state.data.international).length > 0,
      array(_App.state.data.suppliers).length > 0,
      array(_App.state.data.projects).length > 0,
    ].filter(Boolean).length
  return (
    <>
      <PageHeader
        eyebrow="Package and services · Part 1 of 2"
        title={`How will ${_App.state.legalName} use its account?`}
        lead="Answer 4 quick questions to check your package still fits. It takes about a minute."
      />
      <Card class="starting-package-card">
        <p class="eyebrow">YOU STARTED WITH</p>
        <strong>
          {startingName} · {startingFee}/month
        </strong>
        <p class="small muted">
          These questions check it still fits. You can keep it or choose another on the next page.
        </p>
      </Card>
      <Card title="From your business information" class="business-info-card">
        <div class="row-between">
          <span class="muted">Industry</span>
          <span>{text(_App.state.data.industry)}</span>
        </div>
        <div class="row-between">
          <span class="muted">Employees</span>
          <span>{employeeRange()}</span>
        </div>
        <LinkButton onClick={() => go('04-1-business-details')}>
          {businessComplete() ? 'Change in Business' : 'Add in Business'}
        </LinkButton>
      </Card>
      <Alert>
        An estimate is fine. We use your answers to check your package, not to decide on your application. You can keep
        the {startingName} or choose another on the next page.
      </Alert>
      <Card>
        <div class="row-between">
          <strong>4 questions · all on this page</strong>
          <Badge tone="success">{answered()} of 4 answered</Badge>
        </div>
        {employeeCount() > 0 && (
          <div class="panel">
            <p class="field-label">How often do you pay employees?</p>
            <ChoiceTiles
              label="How often do you pay employees?"
              columns={4}
              name="payFrequency"
              value={text(_App.state.data.payFrequency)}
              onChange={(value) => set('payFrequency', value)}
              options={['Weekly', 'Every 2 weeks', 'Monthly', 'As needed']}
            />
          </div>
        )}
        <hr class="divider" />
        <p class="field-label">1. Who manages payroll?</p>
        <ChoiceTiles
          label="1. Who manages payroll?"
          name="payrollManager"
          value={text(_App.state.data.payrollManager)}
          onChange={(value) => set('payrollManager', value)}
          options={['I do it myself', 'My accountant', 'A bookkeeper or office manager', 'Doesn’t apply']}
        />
        <Checkbox
          boxed
          checked={bool(_App.state.data.payrollOptIn)}
          onChange={(value) => set('payrollOptIn', value)}
          label="Yes, I’d like to learn about payroll solutions"
        />
        <hr class="divider" />
        <p class="field-label">2. Does the business deal with other countries?</p>
        <p class="helper">Select all that apply.</p>
        <ChoiceTiles
          label="2. Does the business deal with other countries?"
          type="checkbox"
          name="international"
          value={array(_App.state.data.international)}
          onChange={(value) => toggle('international', value, 'None of these')}
          options={[
            'Receive payments from clients abroad',
            'Pay suppliers abroad',
            'Send international wires',
            'Receive international wires',
            'Buy or sell foreign currency',
            'None of these',
          ]}
        />
        <hr class="divider" />
        <p class="field-label">3. How does the business pay its suppliers?</p>
        <p class="helper">Select all that apply.</p>
        <ChoiceTiles
          label="3. How does the business pay its suppliers?"
          type="checkbox"
          name="suppliers"
          value={array(_App.state.data.suppliers)}
          onChange={(value) => toggle('suppliers', value, 'We don’t pay suppliers regularly')}
          options={[
            'Cheque',
            'Interac e-Transfer',
            'Electronic funds transfer (EFT)',
            'Pre-authorized debit (PAD)',
            'Wire transfer',
            'We don’t pay suppliers regularly',
          ]}
        />
        <hr class="divider" />
        <p class="field-label">4. Any projects or big expenses coming up?</p>
        <p class="helper">Select all that apply.</p>
        <ChoiceTiles
          label="4. Any projects or big expenses coming up?"
          type="checkbox"
          name="projects"
          value={array(_App.state.data.projects)}
          onChange={(value) => toggle('projects', value, 'Nothing planned')}
          options={['Equipment', 'Inventory', 'Vehicle', 'Expanding the business', 'Technology', 'Nothing planned']}
        />
      </Card>
      <ActionBar
        back="01-0-overview"
        continueLabel="See my recommendation"
        onContinue={() => {
          setSection('package', {
            status: 'in_progress',
            progress: {
              done: 1,
              total: 2,
            },
          })
          go('08-2-recommendation')
        }}
      />
    </>
  )
}
function PackageCompareModal(inputProps: { open: boolean; onClose: () => void }) {
  const _App2 = useApp()
  const { setPackage } = _App2
  if (!inputProps.open) return null
  const rows = [
    ['Monthly fee', PACKAGE_PRICES.digital, PACKAGE_PRICES.hybrid, PACKAGE_PRICES.premium],
    ['Monthly fee reduction', '$0 with eligible card', '—', '$0 with $80,000+ balance; $80 with eligible card'],
    ['Digital transactions', 'Unlimited', '10 digital or assisted', 'Unlimited'],
    ['Assisted transactions', 'Not included', 'Included in the 10', '100'],
    ['Cheque deposits', 'Unlimited (ABM, mobile, scanner)', 'Unlimited', 'Unlimited'],
    ['Interac e-Transfers', '12', '2', 'Unlimited'],
    ['Cash deposits', 'Not included (fees apply)', 'Not included', 'Included'],
    ['Clover batch deposits', 'Included', '—', '—'],
  ]
  return (
    <Modal
      title="Compare business packages"
      class="compare-modal"
      onClose={inputProps.onClose}
      footer={<DialogButton onClick={inputProps.onClose}>Done</DialogButton>}
    >
      <p>See what each package includes side by side. You can pick any package.</p>
      <div class="compare-modal-table">
        <RadioGroup
          aria-label="Select a package"
          value={chosenPackage(_App2.state)}
          onValueChange={(next) => next && setPackage(next as PackageId)}
          class="compare-radio-group"
        >
          <table class="data-table compare-table">
            <thead>
              <tr>
                <th>Select a package</th>
                {(['digital', 'hybrid', 'premium'] as const).map((id) => (
                  <th class={chosenPackage(_App2.state) === id ? 'selected' : ''}>
                    <label class="stack-sm">
                      <Radio value={id} class="radio-dot" />
                      <span>{packageInfo[id][0]}</span>
                      {id === chosenPackage(_App2.state) && <Badge tone="primary">Your chosen package</Badge>}
                    </label>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr>
                  {row.map((cell, index) => (
                    <td
                      class={
                        index > 0 &&
                        chosenPackage(_App2.state) === (['digital', 'hybrid', 'premium'] as const)[index - 1]
                          ? 'selected'
                          : ''
                      }
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td />
                {[0, 1, 2].map((_index) => (
                  <td>
                    <a href="about:blank" target="_blank" rel="noopener">
                      Full details and fees
                    </a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </RadioGroup>
      </div>
      <p class="small muted">
        Source: nbc.ca. Other fees may apply. Partner solutions aren’t included in any package. Nothing is charged now.
      </p>
    </Modal>
  )
}
export function RecommendationScreen(inputProps: { hybrid?: boolean }) {
  const _App3 = useApp()
  const { set, go, showToast, setSection } = _App3
  const location = useLocation()
  const variant = new URLSearchParams(location.search).get('v')
  const isHybrid = () => (inputProps.hybrid ?? false) || variant === 'suggest-hybrid'
  const suggested = () => (isHybrid() ? 'hybrid' : 'digital')
  const [startingName] = packageInfo[_App3.state.startingPackage]
  const [chosenName] = packageInfo[chosenPackage(_App3.state)]
  const [manualCompare, setManualCompare] = useState(false)
  useEffect(
    () => {
      const open = () => setManualCompare(true)
      window.addEventListener('dco-compare-packages', open)
      return () => window.removeEventListener('dco-compare-packages', open)
    },
    () => [],
  )
  const compareOpen = () => manualCompare() || variant === 'compare'
  const closeCompare = () => {
    setManualCompare(false)
    if (variant === 'compare') go('08-2-recommendation')
  }
  const stillFits = () => suggested() === _App3.state.startingPackage
  const title = () =>
    stillFits() ? `The ${startingName} still fits` : `The ${packageInfo[suggested()][0]} may fit better`
  const changeAnswers = <LinkButton onClick={() => go('08-1-needs')}>Change answers</LinkButton>
  const lead = () =>
    stillFits() ? (
      <>It matches your answers. Switch any time before you sign. {changeAnswers}</>
    ) : (
      <>
        The {startingName} doesn’t include assisted (in-branch) transactions, so fees may apply if you need them. The{' '}
        {PACKAGE_NAMES.hybrid} includes 10 digital or assisted transactions a month. Switch any time before you sign.{' '}
        {changeAnswers}
      </>
    )
  const continueLabel = () =>
    chosenPackage(_App3.state) === _App3.state.startingPackage ? `Keep ${chosenName}` : `Choose ${chosenName}`
  return (
    <>
      <PageHeader eyebrow="Package and services · Part 2 of 2" title={title()} lead={lead()} />
      <PackageRecommendation suggested={suggested()} />
      <Checkbox
        checked={bool(_App3.state.data.partnerFollowUp)}
        onChange={(value) => set('partnerFollowUp', value)}
        label="Have an advisor tell me about payment and payroll solutions from our partners (optional)"
        helper="Nothing is set up now. Partner solutions have their own terms and fees."
      />
      {!SHORT_INCLUDED_LIST && (
        <Card
          title="Included with every business account"
          subtitle="Whatever package you choose, you get these at no extra cost."
        >
          <div class="definition-grid">
            {[
              'Online banking',
              'Mobile banking',
              'Bill payments',
              'Government remittances',
              'Mobile cheque deposit',
              'Interac e-Transfer Autodeposit',
              'Unlimited incoming Interac e-Transfers',
            ].map((item) => (
              <span>
                <Check class="text-success" size={16} /> {item}
              </span>
            ))}
          </div>
        </Card>
      )}
      <p class="small muted package-closing-note">
        Nothing is charged now. Fees start after approval.
        {SHORT_INCLUDED_LIST
          ? ' Every package includes online and mobile banking, bill payments and unlimited incoming Interac e-Transfers.'
          : ' You can change package later.'}{' '}
        <LinkButton
          onClick={() => {
            set('requestCall', true)
            showToast(`A specialist will call you within ${ADVISOR_CALLBACK}`)
          }}
        >
          Request a call
        </LinkButton>
      </p>
      {bool(_App3.state.data.requestCall) && (
        <Alert tone="success">A business banking specialist will call you within {ADVISOR_CALLBACK}.</Alert>
      )}
      <ActionBar
        back={variant === 'edit-review' ? '09-1-review' : '08-1-needs'}
        hint={variant === 'edit-review' ? undefined : `Next: ${sectionConfigs.people.label}`}
        continueLabel={continueLabel()}
        onContinue={() => {
          setSection('package', {
            status: 'complete',
          })
          go(
            variant === 'edit-review'
              ? '09-1-review'
              : ownershipTotal(_App3.state) === 100
                ? '05-1-people-exact'
                : '05-1-people-under',
          )
        }}
      />
      <PackageCompareModal open={compareOpen()} onClose={closeCompare} />
    </>
  )
}
export function CompareScreen() {
  const _App4 = useApp()
  const { setPackage, go } = _App4
  const [name, fee] = packageInfo[chosenPackage(_App4.state)]
  const rows = [
    ['Monthly fee', '$7', '$10', '$100'],
    ['Monthly fee reduction', '$0 with eligible card', '—', '$0 with $80,000+ balance; $80 with eligible card'],
    ['Digital transactions', 'Unlimited', '10 digital or assisted', 'Unlimited'],
    ['Assisted transactions', 'Not included', 'Included in the 10', '100'],
    ['Cheque deposits', 'Unlimited (ABM, mobile, scanner)', 'Unlimited', 'Unlimited'],
    ['Interac e-Transfers', '12', '2', 'Unlimited'],
    ['Cash deposits', 'Not included (fees apply)', 'Not included', 'Included'],
    ['Clover batch deposits', 'Included', '—', '—'],
  ]
  return (
    <>
      <PageHeader
        eyebrow="Package and services · Part 2 of 2"
        title="Compare business packages"
        lead="See what each package includes side by side. Your recommended package is selected, but you can pick any of them."
      />
      <Card
        style={{
          'overflow-x': 'auto',
        }}
      >
        <RadioGroup
          aria-label="Select a package"
          value={chosenPackage(_App4.state)}
          onValueChange={(next) => next && setPackage(next as PackageId)}
          class="compare-radio-group"
        >
          <table class="data-table compare-table">
            <thead>
              <tr>
                <th>Select a package</th>
                {(['digital', 'hybrid', 'premium'] as const).map((id) => (
                  <th class={chosenPackage(_App4.state) === id ? 'selected' : ''}>
                    <label class="stack-sm">
                      <Radio value={id} class="radio-dot" />
                      <span>{packageInfo[id][0]}</span>
                      {id === chosenPackage(_App4.state) && <Badge tone="primary">Your chosen package</Badge>}
                    </label>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr>
                  {row.map((cell, i) => (
                    <td
                      class={
                        i > 0 && chosenPackage(_App4.state) === (['digital', 'hybrid', 'premium'] as const)[i - 1]
                          ? 'selected'
                          : ''
                      }
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td />
                {[0, 1, 2].map((_i) => (
                  <td>
                    <a href="about:blank" target="_blank" rel="noopener">
                      Full details and fees
                    </a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </RadioGroup>
      </Card>
      <p class="small muted">
        Source: nbc.ca. Other fees may apply. Partner solutions aren’t included in any package. Nothing is charged now.
        Fees start after approval and you can change package later.
      </p>
      <ActionBar
        back="08-2-recommendation"
        continueLabel={`Continue with ${name} – ${fee}/month`}
        onContinue={() => go('09-1-review')}
      />
    </>
  )
}

/* Review and submit stays locked until every application section is complete. The page says how many are left,
   in a full sentence, and lists each one. Sections that are open link to their first open question;
   later sections open in order and show “Not started”, the same as the overview (audit F2). */
function ReviewLocked() {
  const _App5 = useApp()
  const { go, setSection } = _App5
  const unfinished = () =>
    applicationSectionOrder.filter((section) => sectionStatus(_App5.state, section).status !== 'complete')
  const fixSections = new Set(_App5.state.pendingAttention.map((entry) => entry.section))
  const toFix = fixSections.size
  // Sections still to finish that are not already counted as needing a fix.
  const toFinish = () => unfinished().filter((section) => !fixSections.has(section)).length
  const plural = (count: number) => `${count} ${count === 1 ? 'section' : 'sections'}`
  const sentence = () =>
    toFix > 0
      ? toFinish() > 0
        ? `Fix ${plural(toFix)} and finish ${toFinish()} more to review and submit.`
        : `Fix ${plural(toFix)} to review and submit.`
      : `Finish ${toFinish()} more ${toFinish() === 1 ? 'section' : 'sections'} to review and submit.`
  const open = (section: ApplicationSectionId) => {
    if (sectionStatus(_App5.state, section).status === 'not_started')
      setSection(section, {
        status: 'in_progress',
        progress: {
          done: 0,
          total: sectionConfigs[section].parts.length,
        },
      })
    go(routeForSection(_App5.state, section))
  }
  return (
    <>
      <PageHeader
        eyebrow={REVIEW_LABEL}
        title={`${REVIEW_LABEL} is locked`}
        lead={`Complete all ${applicationSectionOrder.length} sections and fix anything that needs attention before you review and submit.`}
      />
      <Alert tone="warning">{sentence()}</Alert>
      <Card class="overview-list-card" aria-labelledby="locked-list-title">
        <div class="overview-list-heading">
          <h2 id="locked-list-title">Still to do</h2>
          <p class="small muted">Each section opens after the one before it.</p>
        </div>
        <ul class="overview-list">
          {unfinished().map((section) => {
            const current = sectionStatus(_App5.state, section)
            const available = isSectionAvailable(_App5.state, section)
            const label = sectionConfigs[section].label
            const status = available ? current.status : 'locked'
            const detail = available ? current.reason : undefined
            return (
              <li class={`overview-row status-${status}`}>
                <StatusIcon status={status === 'locked' ? 'not_started' : status} />
                <div class="overview-row-copy">
                  <h3>{available ? <LinkButton onClick={() => open(section)}>{label}</LinkButton> : label}</h3>
                  <p class="small muted">
                    {statusWord(status, {
                      waitingOn: current.waitingOn,
                    })}
                    {detail ? ` · ${detail}` : ''}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </Card>
      <Button variant="secondary" onClick={() => go('01-0-overview')}>
        Back to application overview
      </Button>
    </>
  )
}

/* Review and submit is two steps: 09-1 Review your answers (Part 1 of 2), 09-6 Sign and submit your application (Part 2 of 2). */
export function ReviewScreen(inputProps: { dependency?: boolean }) {
  const _App6 = useApp()
  const { go } = _App6
  const location = useLocation()
  void (inputProps.dependency ?? false)
  // Old links to the embedded agreement (#sign) now open the sign step.
  if (location.hash === '#sign') return <Navigate to="/09-6-agreement" replace />
  if (reviewLocked(_App6.state)) return <ReviewLocked />
  if (Object.keys(activityErrors(_App6.state.data)).length)
    return <Navigate to="/04-4-industry?v=edit-review&checkActivities=1" replace />
  return (
    <>
      <PageHeader
        eyebrow="Review and submit · Part 1 of 2"
        title="Review your answers"
        lead="Check your answers. To fix something, select Edit. You’ll come straight back here."
      />
      <ReviewCards />
      <ActionBar back="01-0-overview" continueLabel="Continue to sign" onContinue={() => go('09-6-agreement')} />
    </>
  )
}
export function SignScreen(inputProps: { failed?: boolean }) {
  const _App7 = useApp()
  // Demo jump-to only: the real flow reaches 09-5 after ticking the box and signing, so fill both when 09-5 opens blank.
  const { set } = _App7
  const blank = () => (inputProps.failed ?? false) && !text(_App7.state.data.signature)
  const name = () => _App7.state.people.find((person) => person.primary)
  useEffect(
    () => {
      if (blank() && name()) {
        set('agreementChecks', [true, true, true])
        set('signature', `${name()!.firstName} ${name()!.lastName}`)
      }
    },
    () => [blank(), name(), set],
  )
  if (reviewLocked(_App7.state)) return <ReviewLocked />
  if (Object.keys(activityErrors(_App7.state.data)).length)
    return <Navigate to="/04-4-industry?v=edit-review&checkActivities=1" replace />
  return <SignAndSubmitForm failed={inputProps.failed ?? false} />
}
export function EditBusinessScreen() {
  const _App8 = useApp()
  const { set, go } = _App8
  const [showNumber, setShowNumber] = useState(false)
  const [form, setForm] = useState({
    legalBusinessName: text(_App8.state.data.legalBusinessName),
    operatingName: text(_App8.state.data.operatingName),
    structure: 'Corporation (Québec)',
    industry: 'Full-service restaurants (722511)',
    businessAddress: '1250 boul. Saint-Martin O, Laval QC H7S 1M9',
  })
  const update = (key: keyof ReturnType<typeof form>, value: string) =>
    setForm((current) => ({
      ...current,
      [key]: value,
    }))
  const save = () => {
    Object.entries(form()).forEach(([key, value]) => set(key, value))
    go(
      form().industry === 'Bakeries and pastry shops' ? '09-1-review' : '09-3-review-dependency',
      form().industry === 'Bakeries and pastry shops' ? 'default' : 'dependency',
    )
  }
  return (
    <>
      <PageHeader
        eyebrow="Review and submit · Editing"
        title="Edit business information"
        lead="Make your changes, then save. You’ll go straight back to the review page."
      />
      <Card>
        <div class="form-row">
          <Field
            label="Legal business name"
            value={form().legalBusinessName}
            onChange={(v) => update('legalBusinessName', v)}
          />
          <Field
            label="Trade name (optional)"
            value={form().operatingName}
            onChange={(v) => update('operatingName', v)}
          />
        </div>
        <div class="form-row">
          <SelectField
            label="Business structure"
            value={form().structure}
            onChange={(v) => update('structure', v)}
            options={['Corporation (Québec)', 'Partnership', 'Sole proprietorship']}
          />
          <Field
            label="Business number"
            value={showNumber() ? '117 123 789' : '*** *** 789'}
            onChange={() => {}}
            readonly
            trailing={
              <LinkButton
                aria-label={showNumber() ? 'Hide business number' : 'Show business number'}
                onClick={() => setShowNumber(!showNumber())}
              >
                {showNumber() ? 'Hide' : 'Show'}
              </LinkButton>
            }
          />
        </div>
        <Field
          label="Industry"
          value={form().industry}
          onChange={(v) => update('industry', v)}
          helper="Start typing and choose the closest match."
        />
        <Alert>
          Changing your industry can change the questions we need to ask. If it does, we’ll show you what to update when
          you return to the review page.
        </Alert>
        <Field label="Business address" value={form().businessAddress} onChange={(v) => update('businessAddress', v)} />
      </Card>
      <div class="action-bar">
        <Button variant="secondary" onClick={() => go('09-1-review')}>
          Cancel
        </Button>
        <Button onClick={save}>Save and return to review</Button>
      </div>
    </>
  )
}
export function SubmittedScreen() {
  const _App9 = useApp()
  const { go } = _App9
  const isSoleProp = () => text(_App9.state.data.structure) === 'Sole proprietorship'
  const applicant = () => _App9.state.people.find((person) => person.primary)
  const applicantFirst = () => applicant()?.firstName || text(_App9.state.data.firstName, 'Marie')
  const otherSigners = () =>
    isSoleProp() ? [] : _App9.state.people.filter((person) => person.signer && !person.primary)
  const [signer] = otherSigners()
  const { object, possessive } = otherSigners().length === 1 ? pronounsOf(signer) : pronounsOf()
  const signerNames = () => otherSigners().map((person) => `${person.firstName} ${person.lastName}`)
  const waitingOn = () =>
    signerNames().length < 2
      ? signerNames().join('')
      : `${signerNames().slice(0, -1).join(', ')} and ${signerNames()[signerNames().length - 1]}`
  const sent = () => submittedAt(_App9.state.submitted)
  const submittedOn = () => `${formatLongDate(sent())}, ${formatTime(sent())}`
  return (
    <>
      <span class="icon-circle success large">
        <Check size={32} />
      </span>
      <PageHeader
        title={`Your part is done, ${applicantFirst()}`}
        lead={`We received the application for ${_App9.state.legalName}${_App9.state.legalName.endsWith('.') ? '' : '.'} ${otherSigners().length ? `Our review starts once ${waitingOn()} ${otherSigners().length === 1 ? 'verifies' : 'verify'} ${possessive} identity and ${otherSigners().length === 1 ? 'signs' : 'sign'}.` : 'Our review starts now.'}`}
      />
      <Card class="status-card">
        <p>
          <Mail size={16} /> We’ve emailed a confirmation to {text(_App9.state.data.email)}.
        </p>
        <p>
          <Bell size={16} /> We’ll email you and update your application status page at each stage.
        </p>
        <p>
          <Clock3 size={16} /> Review usually takes {REVIEW_TIME} after everyone signs. We’ll only contact you if we
          need more information.
        </p>
      </Card>
      <Card class="application-summary">
        <div class="summary-heading">
          <span class="muted">Business account application</span>
          <div class="row-between">
            <h2>{_App9.state.legalName}</h2>
            {otherSigners().length ? (
              <Badge tone="warning">Waiting for another signer</Badge>
            ) : (
              <Badge tone="tint">Ready for review</Badge>
            )}
          </div>
        </div>
        {otherSigners().length > 0 && (
          <p>Your application is on hold until every authorized signer completes their part.</p>
        )}
        <hr class="divider" />
        <DefinitionGrid
          items={[
            ['Reference', _App9.state.reference],
            ['Submitted on', submittedOn()],
            ['Product', packageInfo[chosenPackage(_App9.state)][0]],
          ]}
        />
      </Card>
      {signer && (
        <Card
          title={`What ${signer.firstName} needs to do`}
          subtitle={`We emailed ${signer.firstName} a secure link that’s unique to ${object}.`}
        >
          <ol class="number-list">
            {[
              ['Consent', `Allow us to collect, use and verify ${possessive} information.`],
              [
                'Confirm your details',
                `Check what Marie entered and add the details only ${pronounsOf(signer).subject} can give.`,
              ],
              ['Verify your identity', 'Use valid government-issued photo ID, like a driver’s licence or passport.'],
              ['Review and sign', 'Accept the account agreement electronically.'],
            ].map(([title, body], index) => (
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
      )}
      <StatusTracker mode={otherSigners().length ? 'submitted' : 'review'} />
      <Alert>
        You can no longer change your answers online. If something is wrong, call us at {PHONE} and give your reference
        number.
      </Alert>
      <div class="row">
        <Button onClick={() => go('10-1-status-waiting-signer')}>
          See application status
          <ArrowRight size={16} />
        </Button>
        <a href="https://www.nbc.ca/en/business/accounts.html">Go to nbc.ca</a>
      </div>
    </>
  )
}
export { AgreementForm }
