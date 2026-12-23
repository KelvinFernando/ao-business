import { act, render, screen, within } from './solid'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import App from '../App'
import { createDemoPreset, STATE_KEY } from '../state/AppState'

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })
const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

async function open(route: string, data?: Record<string, unknown>, ready = false) {
  sessionStorage.clear()
  if (ready) sessionStorage.setItem(STATE_KEY, JSON.stringify(createDemoPreset('ready')))
  else if (data) sessionStorage.setItem(STATE_KEY, JSON.stringify({ data }))
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?clean=1`)
  const view = render(() => <App />)
  await settle()
  return view
}

test('02-1 prequal confirms business ownership in one click and routes No to advisor', async () => {
  const user = userEvent.setup()
  const view = await open('02-1-prequal')
  const ownershipGroup = within(screen.getByRole('radiogroup', { name: 'Confirm all of these apply to your business' }))
  expect(ownershipGroup.getByRole('radio', { name: 'Yes, all of these apply' })).toHaveAttribute('aria-checked', 'true')
  await user.click(ownershipGroup.getByRole('radio', { name: 'No, one or more doesn’t apply' }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await settle()
  expect(currentRouteId()).toBe('02-3-assistance')
  view.unmount()
})

test('02-1 prequal asks whether the account will be used for a trust and routes Yes to advisor', async () => {
  const user = userEvent.setup()
  const view = await open('02-1-prequal')
  const trustGroup = within(screen.getByRole('radiogroup', { name: 'Will the account be used for a trust?' }))
  expect(trustGroup.getByRole('radio', { name: 'No' })).toHaveAttribute('aria-checked', 'true')
  await user.click(trustGroup.getByRole('radio', { name: 'Yes' }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await settle()
  expect(currentRouteId()).toBe('02-3-assistance')
  view.unmount()
})

test('04-1 asks if registered, nests BN + NEQ for Quebec, drops 6-month gate, and includes employees + free-text revenue in Operations', async () => {
  const user = userEvent.setup()
  const view = await open('04-1-business-details')

  // Registration: Yes/No toggle + nested BN & NEQ inside Quebec fieldset
  const regGroup = within(screen.getByRole('radiogroup', { name: 'Is the business registered?' }))
  expect(regGroup.getByRole('radio', { name: 'Yes' })).toHaveAttribute('aria-checked', 'true')
  const primaryBlock = screen.getByRole('group', { name: 'Where is the business primarily registered?' })
  expect(within(primaryBlock).getByLabelText('Business number (BN)')).toBeInTheDocument()
  expect(within(primaryBlock).getByLabelText('Quebec enterprise number (NEQ)')).toBeInTheDocument()

  await user.click(regGroup.getByRole('radio', { name: 'No' }))
  expect(screen.queryByRole('group', { name: 'Where is the business primarily registered?' })).not.toBeInTheDocument()

  // Operations: no 6-month question, has employees + free-text revenue
  expect(screen.queryByText(/operating for at least 6 months/i)).not.toBeInTheDocument()
  expect(screen.getByLabelText('How many people work for the business?')).toBeInTheDocument()
  const revenue = screen.getByLabelText('What’s the business’s expected annual revenue?')
  expect(revenue.tagName).toBe('INPUT')
  view.unmount()
})

test('04-2 labels the separate mailing address input once', async () => {
  const view = await open('04-2-address', { mailingSame: 'No' })
  const mailing = within(screen.getByRole('group', { name: 'Mailing address' }))
  expect(mailing.getByLabelText('Mailing address')).toHaveRole('combobox')
  expect(mailing.queryByText('Street address')).not.toBeInTheDocument()
  view.unmount()
})

test('04-2 shows all address fields and move-in date immediately on load', async () => {
  const view = await open('04-2-address')
  expect(screen.getByLabelText('Street address')).toBeInTheDocument()
  expect(screen.getByLabelText('Unit or suite (optional)')).toBeInTheDocument()
  expect(screen.getByLabelText('City')).toBeInTheDocument()
  expect(screen.getByLabelText('Province or territory')).toBeInTheDocument()
  expect(screen.getByLabelText('Postal code')).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? month')).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? year')).toBeInTheDocument()
  view.unmount()
})

test('04-4 shows tax return industry subcopy and omits moved employees/revenue questions', async () => {
  const view = await open('04-4-industry')
  expect(screen.getByText(/filed taxes for this business/i)).toBeInTheDocument()
  expect(screen.queryByLabelText('How many people work for the business?')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('What’s the business’s expected annual revenue?')).not.toBeInTheDocument()
  view.unmount()
})

test('05-2 removes signer activity checkboxes and 25% silent owner wording', async () => {
  const view = await open('05-2-person')
  expect(screen.queryByText('Luc can approve')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Opening accounts')).not.toBeInTheDocument()
  expect(screen.queryByText(/25%/)).not.toBeInTheDocument()
  view.unmount()
})

test('05-3 keeps the approval explanation when every activity needs only one signer', async () => {
  const user = userEvent.setup()
  const view = await open('05-3-signing')
  for (const choice of screen.getAllByRole('radio', { name: 'One signer' })) await user.click(choice)
  expect(screen.getAllByRole('radio', { name: 'One signer', checked: true })).toHaveLength(3)
  expect(screen.getByText('Requiring 2 signers adds an extra approval step')).toBeVisible()
  view.unmount()
})

test('05-3 explains why two approvals are unavailable with a sole signer', async () => {
  const view = await open('05-3-signing', { lucSigner: false })
  expect(screen.getByText('Requiring 2 signers adds an extra approval step')).toBeVisible()
  expect(screen.getByText(/You’re the only signer/)).toBeVisible()
  expect(screen.getAllByRole('radio', { name: 'One signer', checked: true })).toHaveLength(3)
  for (const choice of screen.getAllByRole('radio', { name: 'Two signers' })) {
    expect(choice.matches(':disabled, [aria-disabled="true"]')).toBe(true)
  }
  view.unmount()
})

test('05-3 caps signing requirements at Two signers, pre-checks signers, and blocks when checked < required', async () => {
  const user = userEvent.setup()
  const view = await open('05-3-signing')
  expect(screen.queryByText('More than two')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('required signers')).not.toBeInTheDocument()
  expect(screen.queryByText(/Placeholder copy/i)).not.toBeInTheDocument()
  const lucBoxes = screen.getAllByRole('checkbox', { name: /Luc Gagnon/ })
  expect(lucBoxes).toHaveLength(3)
  lucBoxes.forEach((box) => expect(box).toHaveAttribute('aria-checked', 'true'))

  // Uncheck Luc on Day-to-day (requires 2 signers) -> Finish must block with validation error
  await user.click(lucBoxes[1])
  await user.click(screen.getByRole('button', { name: 'Finish Owners and signers' }))
  await settle()
  expect(currentRouteId()).toBe('05-3-signing')
  expect(document.querySelector('.error-summary')).toHaveTextContent(
    'Day-to-day transactions: select at least 2 signers.',
  )
  view.unmount()
})

test('04-5 partnership uses Master Business Licence (no Certificate of incorporation) and corporation sample is .pdf', async () => {
  const { documentsFor } = await import('../flow/documents')
  const corp = documentsFor('Corporation')
  expect(corp.every((slot) => slot.sample.endsWith('.pdf'))).toBe(true)
  const partner = documentsFor('Partnership')
  expect(partner.some((slot) => /incorporation/i.test(slot.name))).toBe(false)
  expect(partner.some((slot) => /registration confirmation/i.test(slot.name))).toBe(true)
})

test('05-1 sole proprietorship shows 1-tap fast track with live applicant name and skips 05-3', async () => {
  const user = userEvent.setup()
  sessionStorage.clear()
  window.history.replaceState(
    { usr: { prototypeJump: true }, key: 'overview-midway', idx: 0 },
    '',
    '#/01-0-overview?v=midway&clean=1',
  )
  const view = render(() => <App />)
  await settle()

  window.history.pushState(
    { usr: { prototypeJump: true }, key: '04-1-sp', idx: 1 },
    '',
    '#/04-1-business-details?clean=1',
  )
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()

  const legal = screen.getByLabelText('Legal business name')
  await user.clear(legal)
  await user.type(legal, 'Amélie Bouchard Design')
  await user.click(screen.getByRole('radio', { name: /Sole proprietorship/i }))
  await settle()

  window.history.pushState({ usr: { prototypeJump: true }, key: '05-1-sp', idx: 2 }, '', '#/05-1-people-under?clean=1')
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()

  expect(screen.getByRole('heading', { name: 'Confirm you’re the sole owner and signer' })).toBeInTheDocument()
  expect(screen.getByText(/Amélie Bouchard Design is a sole proprietorship/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Confirm and continue to ID check' }))
  await settle()
  expect(currentRouteId()).toBe('06-0-personal-info')
  view.unmount()
})

test('04-4 shows monthly cash inline on first fill without hijacking flow', async () => {
  const user = userEvent.setup()
  const view = await open('04-4-industry')
  await user.click(screen.getByRole('combobox', { name: 'Sector for main activity' }))
  await user.click(screen.getByRole('option', { name: 'Accommodation and food services' }))
  await user.click(screen.getByRole('combobox', { name: 'Subsector for main activity' }))
  await user.click(screen.getByRole('option', { name: 'Food services and drinking places' }))
  await user.click(screen.getByRole('button', { name: 'Industry for main activity' }))
  await user.click(screen.getByRole('option', { name: 'Full-service restaurants (722511)' }))
  await settle()

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByText('Required for food & hospitality')).toBeInTheDocument()
  expect(currentRouteId()).toBe('04-4-industry')
  view.unmount()
})

test('06-0 removes SIN and shows all home address fields plus move-in date on load', async () => {
  const view = await open('06-0-personal-info')
  expect(screen.queryByLabelText(/Social Insurance Number/i)).not.toBeInTheDocument()
  expect(screen.getByLabelText('Street address')).toBeInTheDocument()
  expect(screen.getByLabelText('Unit or suite (optional)')).toBeInTheDocument()
  expect(screen.getByLabelText('City')).toBeInTheDocument()
  expect(screen.getByLabelText('Province or territory')).toBeInTheDocument()
  expect(screen.getByLabelText('Postal code')).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? month')).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? year')).toBeInTheDocument()
  view.unmount()
})

test('07-1 pairs each declaration with its answers and keeps optional help separate', async () => {
  const view = await open('07-1-tax-residency')
  expect(screen.getByRole('heading', { name: 'Business declarations' })).toBeVisible()
  const user = userEvent.setup()
  const thirdParty = screen.getByRole('radiogroup', { name: /Will someone other than the business/ })
  const pep = screen.getByRole('radiogroup', { name: /politically exposed person/ })
  expect(thirdParty).toHaveAccessibleDescription(/another company/)
  expect(pep).toHaveAccessibleDescription(/owners, signers/)
  for (const group of [thirdParty, pep]) {
    const row = group.closest('.question-row')!
    expect(group).toHaveAccessibleName(row.querySelector('.question')!.textContent!)
    expect(row.querySelector('[aria-expanded]')).toBeNull()
    expect(within(group).getAllByRole('radio')).toHaveLength(2)
  }
  const help = screen.getByRole('button', { name: 'Help with taxes and declarations' })
  expect(help).toHaveAttribute('aria-expanded', 'false')
  expect(pep.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  await user.click(within(thirdParty).getByRole('radio', { name: 'No' }))
  await user.click(help)
  expect(screen.getByText(/A third party is/)).toBeVisible()
  expect(screen.getByText(/hold or held certain public offices/)).toBeVisible()
  expect(within(thirdParty).getByRole('radio', { name: 'No', checked: true })).toBeVisible()
  expect(document.querySelector('main')).not.toHaveTextContent(
    /under construction|compliance|copy pending|opening deposit|What will the business use/i,
  )
  view.unmount()
})

test('tax country editing keeps incomplete entries open and preserves the TIN through edits', async () => {
  const view = await open('07-1-tax-residency')
  const user = userEvent.setup()
  const click = (name: string) => user.click(screen.getByRole('button', { name }))
  await click('Add a country')
  await click('Done')
  const country = screen.getByRole('combobox', { name: 'Country' })
  expect(country).toHaveAttribute('aria-invalid', 'true')
  expect(screen.queryByRole('button', { name: 'Add a country' })).toBeNull()
  await user.click(country)
  await user.click(screen.getByRole('option', { name: 'France' }))
  const number = () => screen.getByRole('textbox', { name: /Taxpayer identification number/ })
  await user.type(number(), '001234')
  await click('Done')
  await click('Edit France')
  expect(number()).toHaveValue('001234')
  await click('Remove France')
  expect(screen.queryByText('France')).toBeNull()
  expect(screen.getByText('Canada')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Add a country' })).toBeVisible()
  view.unmount()
})

test('04-1 automatically detects businesses operating under 6 months from the start date', async () => {
  const user = userEvent.setup()
  const view = await open('04-1-business-details')

  // Seeded date is May 1, 2019 -> no under-6-months alert
  expect(screen.queryByText('Operating under 6 months')).not.toBeInTheDocument()

  // Set start date to ~2 months ago
  const recent = new Date()
  recent.setMonth(recent.getMonth() - 2)
  const monthName = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(recent)

  const dayInput = screen.getByLabelText('When did the business start its operations? day')
  const yearInput = screen.getByLabelText('When did the business start its operations? year')
  await user.clear(dayInput)
  await user.type(dayInput, String(recent.getDate()))
  await user.click(screen.getByRole('combobox', { name: 'When did the business start its operations? month' }))
  await user.click(screen.getByRole('option', { name: monthName }))
  await user.clear(yearInput)
  await user.type(yearInput, String(recent.getFullYear()))
  await settle()

  expect(screen.getByText('Operating under 6 months')).toBeInTheDocument()
  expect(screen.getByText(/business plan or recent invoices/i)).toBeInTheDocument()
  view.unmount()
})

test('04-3 manual address keeps Own/Rent and move-in date parity with 04-2', async () => {
  const view = await open('04-3-address-manual')
  expect(screen.getByRole('radiogroup', { name: 'Does your business own or rent this location?' })).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? month')).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? year')).toBeInTheDocument()
  view.unmount()
})

test('09-1 collapses all review cards by default, shows registrations cleanly, and locks structure on Edit', async () => {
  const user = userEvent.setup()
  sessionStorage.clear()
  window.history.replaceState(
    { usr: { prototypeJump: true }, key: 'overview-ready', idx: 0 },
    '',
    '#/01-0-overview?v=ready&clean=1',
  )
  const view = render(() => <App />)
  await settle()

  window.history.pushState({ usr: { prototypeJump: true }, key: '09-1', idx: 1 }, '', '#/09-1-review?clean=1')
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()

  await user.click(screen.getByRole('button', { name: 'Business details' }))
  expect(screen.getByText('Business number (Quebec)')).toBeInTheDocument()
  expect(screen.getByText('Quebec enterprise number (NEQ)')).toBeInTheDocument()

  // Clicking Edit on Business details opens 04-1 with Business structure genuinely locked
  await user.click(screen.getByRole('button', { name: 'Edit Business details' }))
  await settle()
  expect(currentRouteId()).toBe('04-1-business-details')
  expect(screen.getByText(/Business structure can’t be changed after setup/i)).toBeInTheDocument()
  expect(
    screen.queryByRole('radiogroup', { name: /What ownership structure does your business have/i }),
  ).not.toBeInTheDocument()
  view.unmount()
})

test.each([
  ['Are you authorized to sign for the business?', '02-3-assistance'],
  ['Are you an owner of the business?', '02-4-not-supported'],
])('eligibility distinguishes ownership from signing authority: %s', async (name, destination) => {
  const user = userEvent.setup()
  const view = await open('02-1-prequal')
  await user.click(within(screen.getByRole('radiogroup', { name })).getByRole('radio', { name: 'No' }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await settle()
  expect(currentRouteId()).toBe(destination)
  view.unmount()
})

test('submission shows reminders only on pending signer rows and acknowledges a send', async () => {
  const view = await open('09-4-submitted')
  const user = userEvent.setup()
  expect(screen.queryByText('Waiting for another signer')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Where things stand' })).toBeInTheDocument()
  expect(screen.getAllByRole('link', { name: /PDF/ })).toHaveLength(3)
  const button = screen.getByRole('button', { name: /Send reminder to Luc Gagnon/ })
  expect(button.closest('li')).toHaveTextContent('Luc Gagnon')
  await user.click(button)
  await settle()
  expect(screen.getByText(/Reminder sent/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Send reminder/ })).not.toBeInTheDocument()
  view.unmount()
})

test('date formatting respects the active language and preserves the calendar day', async () => {
  const { formatDate, formatDateParts } = await import('../components/dates')
  expect(formatDate(new Date(2026, 0, 8), 'en')).toBe('01/08/2026')
  expect(formatDate(new Date(2026, 0, 8), 'fr')).toBe('08/01/2026')
  expect(formatDateParts('9', 'April', '2025', 'fr')).toBe('09/04/2025')
})

test('business dates reject impossible dates and future starts', async () => {
  const user = userEvent.setup()
  const view = await open('04-1-business-details')
  const year = screen.getByLabelText('When did the business start its operations? year')
  const fiscalMonth = screen.getByLabelText('When will the business’s fiscal year end? month')
  expect(fiscalMonth).toHaveTextContent('Dec')
  await user.click(fiscalMonth)
  await user.click(await screen.findByRole('option', { name: 'Feb' }))
  await user.clear(year)
  await user.type(year, '9999')
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await settle()
  expect(document.querySelector('#startDate')).toHaveTextContent('today or earlier')
  expect(document.querySelector('#fiscalYearEnd')).toHaveTextContent('valid month and day')
  await user.clear(year)
  await user.type(year, '20')
  expect(await screen.findAllByText(/four-digit year/)).not.toHaveLength(0)
  view.unmount()
})

test('calendar dates check leap years, month lengths and numeric input', async () => {
  const { calendarDate } = await import('../components/dates')
  expect(calendarDate('29', 'February', '2024')).toEqual(new Date(2024, 1, 29))
  expect(calendarDate('29', 'February', '2025')).toBeNull()
  expect(calendarDate('29', 'February')).not.toBeNull()
  expect(calendarDate('31', 'April')).toBeNull()
  expect(calendarDate('00', 'May')).toBeNull()
  expect(calendarDate('1e', 'May')).toBeNull()
  expect(calendarDate('1', 'May', '2e03')).toBeNull()
})

test('French availability notice leaves date order and values unchanged', async () => {
  const user = userEvent.setup()
  const view = await open('04-1-business-details')
  const labels = () => [...document.querySelectorAll('#startDate .date-part > span')].map((el) => el.textContent)
  expect(labels()).toEqual(['Month', 'Day', 'Year'])
  await user.click(screen.getByRole('button', { name: 'Français' }))
  await settle()
  expect(document.querySelector('.toast')).toHaveTextContent('French version coming soon.')
  expect(labels()).toEqual(['Month', 'Day', 'Year'])
  expect(screen.getByLabelText('When did the business start its operations? day')).toHaveValue('01')
  expect(screen.getByLabelText('When did the business start its operations? month')).toHaveTextContent('May')
  view.unmount()
})

test.each([
  ['04-2-address', 'mailingAddress'],
  ['06-0-personal-info', 'homeMailing'],
  ['11-5-signer-personal-info', 'signerMailingAddress'],
])('alternate addresses share lookup and all fields on %s', async (route, prefix) => {
  const user = userEvent.setup()
  const view = await open(route)
  const group = screen.getByRole('radiogroup', { name: /mailing address the same/i })
  await user.click(within(group).getByRole('radio', { name: 'No' }))
  for (const key of ['street', 'unit', 'city', 'province', 'postal'])
    expect(document.getElementById(prefix + '-' + key)).toBeInTheDocument()
  await user.type(document.getElementById(prefix + '-street')!, '4820')
  await user.click(await screen.findByRole('option', { name: /4820 rue Fabre/ }))
  expect(document.getElementById(prefix + '-postal')).toHaveValue('H2J 3V8')
  await user.click(within(group).getByRole('radio', { name: 'Yes' }))
  expect(document.getElementById(prefix + '-street')).not.toBeInTheDocument()
  view.unmount()
})

test('advisor assistance offers only the call route', async () => {
  const view = await open('02-3-assistance')
  expect(screen.getByRole('button', { name: /Call a business advisor/ })).toBeVisible()
  expect(screen.queryByText(/find a branch|visit a branch|book a meeting/i)).not.toBeInTheDocument()
  view.unmount()
})

test('declarations require explicit answers and a TIN only for U.S. persons', async () => {
  const view = await open('07-1-tax-residency')
  const user = userEvent.setup()
  const next = screen.getByRole('button', { name: 'Continue' })
  await user.click(next)
  expect(document.querySelector('.error-summary')).toHaveTextContent(/someone else/)
  for (const name of [/U.S. tax resident/, /Will someone other/, /politically exposed person/]) {
    await user.click(within(screen.getByRole('radiogroup', { name })).getByRole('radio', { name: 'Yes' }))
  }
  await user.click(next)
  expect(currentRouteId()).toBe('07-1-tax-residency')
  expect(document.querySelector('.error-summary')).toHaveTextContent(/taxpayer identification/)
  await user.click(
    within(screen.getByRole('radiogroup', { name: /U.S. tax resident/ })).getByRole('radio', { name: 'No' }),
  )
  await user.click(next)
  await settle()
  expect(currentRouteId()).not.toBe('07-1-tax-residency')
  view.unmount()
})

test('applicant acknowledgement covers only the two documents shown', async () => {
  const view = await open('09-6-agreement', undefined, true)
  expect(document.querySelectorAll('.sign-docs li')).toHaveLength(2)
  expect(screen.queryByText(/privacy notice|3 documents/i)).not.toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: /Account Agreement.*and the Fee Guide/ })).toBeInTheDocument()
  view.unmount()
})

test('the deferred receipt keeps the common headline, outstanding visit and three downloads', async () => {
  const view = await open('09-4-submitted', { branchVerification: true })
  expect(screen.getByRole('heading', { name: /Your part is done/ })).toBeVisible()
  expect(screen.getByText('Visit a branch to verify your identity')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Find a branch' })).toBeVisible()
  expect(document.querySelectorAll('.account-downloads a[download]')).toHaveLength(3)
  view.unmount()
})
