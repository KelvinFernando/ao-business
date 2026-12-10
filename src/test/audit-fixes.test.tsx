import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import App from '../App'

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)) })
const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

async function open(route: string) {
  sessionStorage.clear()
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?clean=1`)
  const view = render(<App/>)
  await settle()
  return view
}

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
  expect(document.querySelector('.error-summary')).toHaveTextContent('Day-to-day transactions: select at least 2 signers.')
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
  window.history.replaceState({ usr: { prototypeJump: true }, key: 'overview-midway', idx: 0 }, '', '#/01-0-overview?v=midway&clean=1')
  const view = render(<App/>)
  await settle()

  window.history.pushState({ usr: { prototypeJump: true }, key: '04-1-sp', idx: 1 }, '', '#/04-1-business-details?clean=1')
  act(() => { window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state })) })
  await settle()

  const legal = screen.getByLabelText('Legal business name')
  await user.clear(legal)
  await user.type(legal, 'Amélie Bouchard Design')
  await user.click(screen.getByRole('radio', { name: /Sole proprietorship/i }))
  await settle()

  window.history.pushState({ usr: { prototypeJump: true }, key: '05-1-sp', idx: 2 }, '', '#/05-1-people-under?clean=1')
  act(() => { window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state })) })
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
  await user.click(screen.getByRole('combobox', { name: 'Sector' }))
  await user.click(screen.getByRole('option', { name: 'Accommodation and food services' }))
  await user.click(screen.getByRole('combobox', { name: 'Subsector' }))
  await user.click(screen.getByRole('option', { name: 'Food services and drinking places' }))
  await user.click(screen.getByRole('combobox', { name: 'Industry' }))
  await user.click(screen.getByRole('option', { name: 'Restaurants (full service)' }))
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
  expect(screen.getByLabelText('Apartment or unit (optional)')).toBeInTheDocument()
  expect(screen.getByLabelText('City')).toBeInTheDocument()
  expect(screen.getByLabelText('Province or territory')).toBeInTheDocument()
  expect(screen.getByLabelText('Postal code')).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? month')).toBeInTheDocument()
  expect(screen.getByLabelText('When did you move to this location? year')).toBeInTheDocument()
  view.unmount()
})

test('07-1 includes intended use of account and opening deposit source questions', async () => {
  const view = await open('07-1-tax-residency')
  expect(screen.getByRole('group', { name: 'What will the business use this account for?' })).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Where will the opening deposit come from?' })).toBeInTheDocument()
  view.unmount()
})
