import { act, fireEvent, render, screen, within } from './solid'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../App'
import { createDemoPreset, STATE_KEY } from '../state/AppState'

/* Leaving a field saves the application. None of that may lose what the person is typing, pressing or focused on. */

const settle = (ms = 30) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms))
  })
const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]
const byId = (id: string) => document.getElementById(id) as HTMLElement

async function open(route: string, data: Record<string, unknown> = {}, stage: 'midway' | 'ready' = 'ready') {
  const preset = createDemoPreset(stage)
  sessionStorage.setItem(STATE_KEY, JSON.stringify({ ...preset, data: { ...preset.data, ...data } }))
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?clean=1`)
  const view = render(() => <App />)
  await screen.findByRole('heading', { level: 1 }, { timeout: 3000 })
  await settle()
  return view
}

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

test('blocked storage leaves the application usable', async () => {
  const user = userEvent.setup()
  await open('02-1-prequal')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })
  const trust = within(screen.getByRole('radiogroup', { name: 'Will the account be used for a trust?' }))
  for (const name of ['Yes', 'No', 'Yes']) {
    await user.click(trust.getByRole('radio', { name }))
    await settle()
    expect(trust.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true')
  }
})

test('typing in an additional registration keeps the field and its focus', async () => {
  const user = userEvent.setup()
  await open('04-1-business-details', {
    registeredElsewhere: 'Yes',
    registrations: [
      { jurisdiction: 'Quebec', number: '1170123456', bn: '117123789' },
      { jurisdiction: 'Ontario', number: '1', bn: '' },
    ],
  })
  const field = byId('reg-1-bn')
  await user.click(field)
  await user.keyboard('123456789')
  expect(byId('reg-1-bn')).toBe(field)
  expect(field).toHaveValue('123456789')
  expect(field).toHaveFocus()
})

test('saving on blur does not replace the sidebar entry being pressed', async () => {
  const user = userEvent.setup()
  await open('04-1-business-details')
  const entry = within(byId('app-sidebar')).getByRole('button', { name: /^Make declarations/ })
  await user.click(byId('legalBusinessName'))
  await user.keyboard('x')
  act(() => byId('legalBusinessName').blur())
  await settle()
  expect(entry.isConnected).toBe(true)
})

test('a signing choice keeps focus after it is toggled from the keyboard', async () => {
  const user = userEvent.setup()
  await open('05-3-signing')
  const box = screen.getAllByRole('checkbox', { name: /Luc Gagnon/ })[1]
  act(() => box.focus())
  await user.keyboard(' ')
  await settle()
  expect(box).toHaveAttribute('aria-checked', 'false')
  expect(box).toHaveFocus()
})

test('the package button names the package that is selected', async () => {
  const user = userEvent.setup()
  await open('08-2-recommendation')
  await user.click(screen.getByRole('radio', { name: /Hybrid package/ }))
  await settle()
  expect(screen.getByRole('button', { name: /^Choose Hybrid package/ })).toBeInTheDocument()
})

test('your own details cannot be saved without an email address', async () => {
  const user = userEvent.setup()
  await open('05-1-people-exact')
  await user.click(screen.getByRole('button', { name: /Edit details for Marie/ }))
  await settle()
  await user.clear(byId('email'))
  await user.click(screen.getByRole('button', { name: 'Save your details' }))
  await settle()
  expect(currentRouteId()).toBe('05-2-person')
  expect(document.querySelector('.error-summary')).toBeInTheDocument()
})

test('a file removed while it uploads does not come back', async () => {
  const user = userEvent.setup()
  await open('04-5-documents', {}, 'midway')
  const card = () => screen.getByText('Anything else? (optional)').closest('.card') as HTMLElement
  const input = card().querySelector('input[type=file]') as HTMLInputElement
  Object.defineProperty(input, 'files', { value: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })
  act(() => void fireEvent.change(input))
  await settle()
  expect(card()).toHaveTextContent('x.pdf')
  await user.click(within(card()).getByRole('button', { name: /Cancel/ }))
  await settle(1700)
  expect(card()).not.toHaveTextContent('x.pdf')
})

test('a repeated failed submit moves focus back to the error summary', async () => {
  const user = userEvent.setup()
  await open('09-6-agreement')
  await user.type(byId('signature'), 'x')
  const submit = [...document.querySelectorAll<HTMLElement>('.action-bar button')].at(-1)!
  for (let attempt = 0; attempt < 2; attempt++) {
    await user.click(submit)
    await settle()
    expect(document.querySelector('.error-summary')).toHaveFocus()
  }
})
