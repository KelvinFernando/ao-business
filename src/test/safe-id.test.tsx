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

test('SafeID offers photo ID and branch verification without credit-file prompts', async () => {
  const user = userEvent.setup()
  const view = await openScreen('06-1-idv-get-ready')

  expect(screen.getByRole('heading', { name: 'Verify your identity' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Take a photo of a piece of ID/i })).toBeEnabled()
  expect(screen.queryByText(/credit file/i)).not.toBeInTheDocument()
  expect(screen.queryByText('How we verify your identity remotely')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: /verify at a branch/i })).toBeEnabled()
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

test('a failed photo check still offers a branch visit and continues to tax', async () => {
  const user = userEvent.setup()
  const view = await openScreen('06-1b-idv-error', 'v=error&clean=1')
  expect(screen.getByRole('button', { name: /Take a photo of a piece of ID/i })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: /verify at a branch/i }))
  await settle()
  expect(currentRouteId()).toBe('07-1-tax-residency')
  const { identityProvider } = await import('../identity/IdentityProvider')
  expect(await identityProvider.getStatus('marie')).toBe('assisted')
  view.unmount()
})

test('a signer can return from photo instructions and choose a branch without claiming verification', async () => {
  const user = userEvent.setup()
  const view = await openScreen('11-6-signer-identity')
  await user.click(screen.getByRole('button', { name: /Take a photo of a piece of ID/i }))
  expect(screen.queryByText(/method isn’t right/)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Back' }))
  await user.click(screen.getByRole('button', { name: /verify at a branch/i }))
  expect(await screen.findByText('Verify your identity at a branch after signing')).toBeInTheDocument()
  expect(screen.queryByText('Identity verification step completed')).not.toBeInTheDocument()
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
