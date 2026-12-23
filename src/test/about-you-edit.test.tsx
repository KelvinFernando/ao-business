import { act, render, screen, within } from './solid'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import App from '../App'

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })
const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

async function openPreset(preset: 'midway' | 'ready', route: string) {
  sessionStorage.clear()
  window.history.replaceState(
    { usr: { prototypeJump: true }, key: `preset-${preset}`, idx: 0 },
    '',
    `#/01-0-overview?v=${preset}&clean=1`,
  )
  const view = render(() => <App />)
  await settle()
  if (route !== '01-0-overview') {
    window.history.pushState({ usr: { prototypeJump: true }, key: route, idx: 1 }, '', `#/${route}?clean=1`)
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
    })
    await settle()
  }
  return view
}

test('About you in the left rail opens edit mode in the flow shell, updates name, and returns to 05-1-people-exact', async () => {
  const user = userEvent.setup()
  const view = await openPreset('midway', '05-1-people-exact')

  const sidebar = document.getElementById('app-sidebar') as HTMLElement
  await user.click(within(sidebar).getByRole('button', { name: 'About you, complete' }))
  await settle()

  expect(currentRouteId()).toBe('02-5-about-you')
  expect(document.getElementById('app-sidebar')).not.toBeNull()
  expect(screen.getByRole('heading', { name: 'Your details' })).toBeInTheDocument()
  expect(screen.queryByText(/Good news, you can apply online/i)).not.toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: /National Bank’s Privacy Policy/i })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  expect(screen.getByRole('checkbox', { name: /obtaining and using/i })).toHaveAttribute('aria-checked', 'true')

  // Mobile is read-only & verified; name is editable before IDV
  const mobile = screen.getByLabelText('Personal mobile number') as HTMLInputElement
  expect(mobile).toHaveAttribute('readonly')
  const firstName = screen.getByLabelText('First name') as HTMLInputElement
  expect(firstName).not.toHaveAttribute('readonly')
  await user.clear(firstName)
  await user.type(firstName, 'Marie-Ève')

  await user.click(screen.getByRole('button', { name: 'Save and return' }))
  await settle()

  expect(currentRouteId()).toBe('05-1-people-exact')
  expect(screen.getByText('Marie-Ève Tremblay (you)')).toBeInTheDocument()
  view.unmount()
})

test('05-1-people-exact Edit on primary applicant uses second-person copy, locks verified mobile, and updates name pre-IDV', async () => {
  const user = userEvent.setup()
  const view = await openPreset('midway', '05-1-people-exact')

  await user.click(screen.getByRole('button', { name: 'Edit details for Marie Tremblay (you)' }))
  await settle()

  expect(currentRouteId()).toBe('05-2-person')
  expect(screen.getByRole('heading', { name: 'Your details' })).toBeInTheDocument()
  expect(screen.getByLabelText('Personal mobile number')).toHaveAttribute('readonly')

  const lastName = screen.getByLabelText('Last name') as HTMLInputElement
  expect(lastName).not.toHaveAttribute('readonly')
  await user.clear(lastName)
  await user.type(lastName, 'Bouchard')

  await user.click(screen.getByRole('button', { name: 'Save your details' }))
  await settle()

  expect(currentRouteId()).toBe('05-1-people-exact')
  expect(screen.getByText('Marie Bouchard (you)')).toBeInTheDocument()
  view.unmount()
})

test('After IDV is complete, legal name is hard-locked in About you, 05-2-person, and 06-0-personal-info', async () => {
  const user = userEvent.setup()
  const view = await openPreset('ready', '01-0-overview')

  // 1) Overview Edit link on About you opens edit mode with name locked
  await user.click(screen.getByRole('button', { name: 'Edit About you' }))
  await settle()
  expect(currentRouteId()).toBe('02-5-about-you')
  expect(screen.getByLabelText('First name')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Last name')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Email address')).not.toHaveAttribute('readonly')
  expect(screen.getByText(/To change your legal name/i)).toBeInTheDocument()

  // 2) 05-2-person for primary applicant locks name after IDV
  window.history.pushState(
    { usr: { prototypeJump: true }, key: '05-1-ready', idx: 2 },
    '',
    '#/05-1-people-exact?clean=1',
  )
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()
  await user.click(screen.getByRole('button', { name: 'Edit details for Marie Tremblay (you)' }))
  await settle()
  expect(screen.getByLabelText('First name')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Last name')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Job title')).not.toHaveAttribute('readonly')

  // 3) 06-0-personal-info locks name and DOB after IDV
  window.history.pushState(
    { usr: { prototypeJump: true }, key: '06-0-ready', idx: 3 },
    '',
    '#/06-0-personal-info?v=edit-review&clean=1',
  )
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()
  expect(await screen.findByLabelText('First name')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Last name')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Date of birth')).toHaveAttribute('readonly')
  expect(screen.getByRole('button', { name: 'Save and return to review' })).toBeInTheDocument()
  view.unmount()
})
