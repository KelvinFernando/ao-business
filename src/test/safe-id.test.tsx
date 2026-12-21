import { act, render, screen } from './solid'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import App from '../App'

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })
const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

async function openScreen(route: string, query = 'clean=1') {
  sessionStorage.clear()
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?${query}`)
  const view = render(() => <App />)
  await screen.findByRole('heading', { level: 1 }, { timeout: 3000 })
  await settle()
  return view
}

test('SafeID landing offers photo ID and credit file methods and opens remote verification info modal', async () => {
  const user = userEvent.setup()
  const view = await openScreen('06-1-idv-get-ready')

  expect(screen.getByRole('heading', { name: 'Verify your identity' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Take a photo of a piece of ID/i })).toBeEnabled()
  expect(screen.getByRole('button', { name: /Verify your identity using your credit file/i })).toBeEnabled()

  await user.click(screen.getByRole('button', { name: 'How we verify your identity remotely' }))
  await settle()
  expect(screen.getByRole('heading', { name: 'How we verify your identity remotely' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Close' }))
  await settle()
  await user.click(screen.getByRole('button', { name: /Take a photo of a piece of ID/i }))
  await settle()

  expect(currentRouteId()).toBe('06-2-idv-photo')
  expect(screen.getByRole('heading', { name: /You chose to take photos with your mobile phone/i })).toBeInTheDocument()

  // Expand steps accordion
  await user.click(screen.getByRole('button', { name: 'Read the steps carefully' }))
  await settle()
  expect(screen.getByText(/Canadian driver’s licence/i)).toBeInTheDocument()

  // Start opens the mobile handoff modal (SMS or QR code)
  await user.click(screen.getByRole('button', { name: 'Start' }))
  await settle()
  expect(screen.getByRole('heading', { name: 'Continue on your mobile phone to take your photos' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Send me the link' }))
  await settle()
  expect(currentRouteId()).toBe('06-4-idv-verified')
  view.unmount()
})

test('SafeID credit file flow, switch-method modal, and Flinks fallback work in English', async () => {
  const user = userEvent.setup()
  const view = await openScreen('06-1b-idv-error', 'v=error&clean=1')

  expect(screen.getByText(/Sorry, we couldn’t verify your identity/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Take a photo of a piece of ID/i })).toBeDisabled()
  expect(screen.getByRole('button', { name: /Verify your identity using your credit file/i })).toBeEnabled()

  await user.click(screen.getByRole('button', { name: /Verify your identity using your credit file/i }))
  await settle()
  expect(currentRouteId()).toBe('06-3-idv-credit')

  // Open switch-method modal and jump to Flinks
  await user.click(screen.getByRole('button', { name: 'This method isn’t right for me' }))
  await settle()
  expect(screen.getByRole('heading', { name: 'Is this method not right for you?' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: /Connect to another financial institution/i }))
  await settle()
  expect(currentRouteId()).toBe('06-3d-idv-flinks')
  expect(screen.getByRole('heading', { name: 'Connect to another financial institution' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await settle()
  expect(currentRouteId()).toBe('06-3f-idv-flinks-bank')
  expect(screen.getByRole('heading', { name: 'Connect to your institution' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: /TD/i }))
  await settle()
  expect(currentRouteId()).toBe('06-4-idv-verified')
  view.unmount()
})

test('a signer can select photo ID and finish the mobile handoff', async () => {
  const user = userEvent.setup()
  await openScreen('11-6-signer-identity')
  await user.click(screen.getByRole('button', { name: /Take a photo of a piece of ID/i }))
  await user.click(await screen.findByRole('button', { name: 'Start' }))
  await user.click(await screen.findByRole('button', { name: 'Send me the link' }))
  await settle()
  expect(currentRouteId()).toBe('11-7-signer-agreement')
})
