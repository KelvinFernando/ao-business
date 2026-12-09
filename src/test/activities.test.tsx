import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import App from '../App'

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)) })
const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

async function open(route: string) {
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?clean=1`)
  const view = render(<App/>)
  await settle()
  return view
}

// Same app, same answers: a prototype jump passes the section guard the way the prototype nav does.
async function jump(route: string) {
  window.history.pushState({ usr: { prototypeJump: true }, key: `${route}-jump`, idx: 1 }, '', `#/${route}?clean=1`)
  act(() => { window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state })) })
  await settle()
}

const others = () => within(screen.getByRole('radiogroup', { name: 'Does your business have other activities?' }))

test('04-4 shows the activity breakdown only when the business has other activities', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')

  expect(others().getByRole('radio', { name: 'Yes' })).toHaveAttribute('aria-checked', 'true')
  expect(screen.getByText('Total: 100%')).toBeInTheDocument()

  await user.click(others().getByRole('radio', { name: 'No' }))
  expect(screen.queryByText(/^Total:/)).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Main activity percentage')).not.toBeInTheDocument()

  await user.click(others().getByRole('radio', { name: 'Yes' }))
  expect(screen.getByLabelText('Main activity percentage')).toHaveValue('80')
  expect(screen.getByLabelText('Percentage for other activity 1')).toHaveValue('20')
})

test('04-4 saves the main activity as 100% when the answer is No', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')

  await user.click(others().getByRole('radio', { name: 'No' }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await settle()
  expect(currentRouteId()).not.toBe('04-4-industry')

  await jump('04-4-industry')
  expect(others().getByRole('radio', { name: 'No' })).toHaveAttribute('aria-checked', 'true')

  await user.click(others().getByRole('radio', { name: 'Yes' }))
  expect(screen.getByLabelText('Main activity percentage')).toHaveValue('')
  expect(screen.getByLabelText('Percentage for other activity 1')).toHaveValue('')
  expect(screen.queryByRole('button', { name: 'Remove other activity 1' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Continue' }))
  await settle()
  expect(currentRouteId()).toBe('04-4-industry')
  const summary = document.querySelector('.error-summary')
  expect(summary).toHaveTextContent('Other activity 1: Choose an activity.')
  expect(summary).toHaveTextContent('Your activities add up to 0%. They must add up to 100%.')
})
