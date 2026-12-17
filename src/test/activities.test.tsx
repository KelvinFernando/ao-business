import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import App from '../App'
import { STATE_KEY, createDemoPreset } from '../state/AppState'
import { activitiesOf, activityErrors } from '../flow/activities'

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

beforeEach(() => sessionStorage.clear())

const answer = (name: string) => within(screen.getByRole('radiogroup', { name: /second activity/ })).getByRole('radio', { name })
const search = () => screen.getByRole('combobox', { name: 'Second activity' })
const share = () => screen.getByLabelText(/What percentage of the business/)
const proceed = () => screen.getByRole('button', { name: 'Continue' })
const savedRows = () => JSON.parse(sessionStorage.getItem(STATE_KEY)!).data.activities

test('only two activities fit and switching to No saves one at 100%', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  expect(screen.queryByText('Add another activity')).not.toBeInTheDocument()
  expect(search()).toHaveValue('Limited-service eating places')
  await user.click(answer('No'))
  expect(screen.queryByLabelText('Second activity')).not.toBeInTheDocument()
  expect(savedRows()).toEqual([{ name: '', percent: '100' }])
  await user.click(answer('Yes'))
  expect(share()).toHaveValue('20')
  expect(search()).toHaveValue('Limited-service eating places')
  await user.click(answer('No'))
  await user.click(proceed())
  await settle()
  expect(currentRouteId()).not.toBe('04-4-industry')
  await jump('04-4-industry')
  await user.click(answer('Yes'))
  expect(search()).toHaveValue('')
  expect(share()).toHaveValue('')
  await user.click(proceed())
  expect(currentRouteId()).toBe('04-4-industry')
  expect(document.querySelector('.error-summary')).toHaveTextContent('Choose a second activity from the NAICS list.')
  expect(document.querySelector('.error-summary')).toHaveTextContent('Enter a whole percentage from 1 to 99.')
})

test('a search alone never saves a second activity, even after a previous selection', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  await user.click(screen.getByRole('button', { name: 'Clear second activity' }))
  await user.type(search(), 'not a valid industry')
  expect(screen.getByText(/No match\./)).toBeInTheDocument()
  await user.click(proceed())
  expect(currentRouteId()).toBe('04-4-industry')
  expect(search()).toHaveAttribute('aria-invalid', 'true')
  expect(savedRows()[1]).toEqual({ name: '', percent: '20' })
  await user.click(screen.getByRole('link', { name: /Choose a second activity/ }))
  expect(search()).toHaveFocus()
})

test('selecting by NAICS code saves a distinct code, computes the remainder and restores the split', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  await user.clear(search())
  await user.type(search(), '311811')
  expect(screen.queryByRole('option', { name: /311811/ })).not.toBeInTheDocument()
  await user.clear(search())
  await user.type(search(), '541515')
  await user.click(await screen.findByRole('option', { name: /Video game design and development services/ }))
  await user.clear(share())
  await user.type(share(), '35')
  expect(screen.getByText(/remaining 65%/)).toBeInTheDocument()
  await user.click(proceed())
  await settle()
  expect(currentRouteId()).not.toBe('04-4-industry')
  expect(savedRows()).toEqual([
    { name: '', percent: '65' },
    { name: 'Video game design and development services (541515)', naicsCode: '541515', percent: '35' },
  ])
  await jump('04-4-industry')
  expect(search()).toHaveValue('Video game design and development services')
  expect(share()).toHaveValue('35')
})

test('both activities must have a positive share', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  for (const value of ['0', '100']) {
    await user.clear(share())
    await user.type(share(), value)
    await user.click(proceed())
    expect(currentRouteId()).toBe('04-4-industry')
    expect(share()).toHaveAttribute('aria-invalid', 'true')
  }
})

test('legacy drafts keep at most two activities and require a new split before signing', async () => {
  const state = createDemoPreset('ready')
  state.data.activities = [{ percent: '70' }, { name: 'Limited-service eating places', percent: '20' }, { percent: '10' }]
  sessionStorage.setItem(STATE_KEY, JSON.stringify(state))
  await open('09-6-agreement')
  expect(currentRouteId()).toBe('04-4-industry')
  expect(document.querySelector('.error-summary')).toHaveTextContent('Enter a whole percentage from 1 to 99.')
  expect(savedRows()).toHaveLength(2)
  expect(search()).toHaveValue('Limited-service eating places')
  expect(share()).toHaveValue('')
})

test('a changed main activity cannot duplicate the second, and invalid labels cannot supply their own code', () => {
  const { data } = createDemoPreset('ready')
  expect(activityErrors(data, 'Limited-service eating places (722512)').secondActivity).toMatch(/different industry/)
  data.activities = [{}, { name: 'Fake industry (722512)', naicsCode: '722512', percent: '20' }]
  expect(activitiesOf(data)[1]?.naicsCode).toBeUndefined()
  expect(activityErrors(data).secondActivity).toMatch(/NAICS/)
})
