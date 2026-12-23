import { act, render, screen, waitFor, within } from './solid'
import { createAgent } from '@ui-sdk/solid/agent'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import App from '../App'
import { STATE_KEY, createDemoPreset } from '../state/AppState'
import { activitiesOf, activityErrors } from '../flow/activities'

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
  })
const currentRouteId = () => window.location.hash.replace(/^#\//, '').split('?')[0]

async function open(route: string) {
  window.history.replaceState({ usr: { prototypeJump: true }, key: route, idx: 0 }, '', `#/${route}?clean=1`)
  const view = render(() => <App />)
  await screen.findByRole('heading', { level: 1 }, { timeout: 3000 })
  await settle()
  return view
}

// Same app, same answers: a prototype jump passes the section guard the way the prototype nav does.
async function jump(route: string) {
  window.history.pushState({ usr: { prototypeJump: true }, key: `${route}-jump`, idx: 1 }, '', `#/${route}?clean=1`)
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  })
  await settle()
}

beforeEach(() => sessionStorage.clear())

const answer = (name: string) =>
  within(screen.getByRole('radiogroup', { name: /second activity/ })).getByRole('radio', { name })
const secondField = (level: string) =>
  screen.getByRole(level === 'Industry' ? 'button' : 'combobox', { name: `${level} for second activity` })
const chooseSecond = async (user: ReturnType<typeof userEvent.setup>, level: string, name: string) => {
  await user.click(secondField(level))
  await user.click(screen.getByRole('option', { name }))
}
const mainField = (level: string) =>
  screen.getByRole(level === 'Industry' ? 'button' : 'combobox', { name: `${level} for main activity` })
const chooseMain = async (
  user: ReturnType<typeof userEvent.setup>,
  sector: string,
  subsector: string,
  industry: string,
) => {
  for (const [level, name] of [
    ['Sector', sector],
    ['Subsector', subsector],
    ['Industry', industry],
  ]) {
    await user.click(mainField(level))
    await user.click(screen.getByRole('option', { name }))
  }
}
const share = () => screen.getByLabelText(/What percentage of the business/)
const proceed = () => screen.getByRole('button', { name: 'Continue' })
const savedRows = () => JSON.parse(sessionStorage.getItem(STATE_KEY)!).data.activities

test('only two activities fit and switching to No saves one at 100%', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  expect(screen.queryByText('Add another activity')).not.toBeInTheDocument()
  expect(secondField('Industry')).toHaveTextContent('Limited-service eating places (722512)')
  await user.click(answer('No'))
  expect(screen.queryByRole('group', { name: 'Second activity' })).not.toBeInTheDocument()
  expect(savedRows()).toEqual([{ name: '', percent: '100' }])
  await user.click(answer('Yes'))
  expect(share()).toHaveValue('20')
  expect(secondField('Industry')).toHaveTextContent('Limited-service eating places (722512)')
  await user.click(answer('No'))
  await user.click(proceed())
  await settle()
  expect(currentRouteId()).not.toBe('04-4-industry')
  await jump('04-4-industry')
  await user.click(answer('Yes'))
  expect(secondField('Sector')).toHaveTextContent('Choose a sector')
  expect(secondField('Subsector')).toBeDisabled()
  expect(secondField('Industry')).toBeDisabled()
  expect(share()).toHaveValue('')
  await user.click(proceed())
  expect(currentRouteId()).toBe('04-4-industry')
  expect(document.querySelector('.error-summary')).toHaveTextContent('Choose a sector for the second activity.')
  expect(document.querySelector('.error-summary')).toHaveTextContent('Enter a percentage from 0 to 100.')
})

test('changing a second parent clears the saved NAICS code and focuses the next required dropdown', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  await chooseSecond(user, 'Sector', 'Manufacturing')
  expect(secondField('Subsector')).toHaveTextContent('Choose a subsector')
  expect(secondField('Industry')).toBeDisabled()
  expect(savedRows()[1]).toEqual({ name: '', percent: '20' })
  expect(screen.getByRole('button', { name: 'Industry for main activity' })).toHaveTextContent('311811')
  await user.click(proceed())
  expect(currentRouteId()).toBe('04-4-industry')
  await user.click(screen.getByRole('link', { name: /Choose a subsector for the second activity/ }))
  expect(secondField('Subsector')).toHaveFocus()
  await chooseSecond(user, 'Subsector', 'Food manufacturing')
  await user.click(secondField('Industry'))
  expect(screen.queryByRole('option', { name: /311811/ })).not.toBeInTheDocument()
  await user.click(screen.getByRole('option', { name: /311814/ }))
  expect(savedRows()[1].naicsCode).toBe('311814')
  await chooseSecond(user, 'Subsector', 'Textile mills')
  expect(secondField('Industry')).toHaveTextContent('Search or select your business activity')
  expect(savedRows()[1].naicsCode).toBeUndefined()
  await user.click(proceed())
  expect(screen.getByRole('link', { name: /Choose a second activity from the NAICS list/ })).toBeInTheDocument()
})

test('the three dropdowns restore the selected industry and the calculated split', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  const professional = 'Professional, scientific and technical services'
  await chooseSecond(user, 'Sector', professional)
  await chooseSecond(user, 'Subsector', professional)
  await chooseSecond(user, 'Industry', 'Video game design and development services (541515)')
  await user.clear(share())
  await user.type(share(), '35')
  expect(screen.getByText('65%')).toBeInTheDocument()
  expect(screen.queryByText(/goes to the main activity/)).not.toBeInTheDocument()
  await user.click(proceed())
  await settle()
  expect(currentRouteId()).not.toBe('04-4-industry')
  expect(savedRows()).toEqual([
    { name: '', percent: '65' },
    { name: 'Video game design and development services (541515)', naicsCode: '541515', percent: '35' },
  ])
  await jump('04-4-industry')
  expect(secondField('Sector')).toHaveTextContent(professional)
  expect(secondField('Subsector')).toHaveTextContent(professional)
  expect(secondField('Industry')).toHaveTextContent('Video game design and development services (541515)')
  expect(share()).toHaveValue('35')
})

test('changing the main industry to the second clears its saved selection and allows recovery', async () => {
  const user = userEvent.setup()
  sessionStorage.setItem(STATE_KEY, JSON.stringify(createDemoPreset('fresh')))
  await open('04-4-industry')
  const duplicate = 'Limited-service eating places (722512)'
  const replacement = 'Caterers (722320)'
  expect(mainField('Industry')).toHaveTextContent('311811')
  expect(secondField('Industry')).toHaveTextContent(duplicate)
  expect(share()).toHaveValue('20')

  await chooseMain(user, 'Accommodation and food services', 'Food services and drinking places', duplicate)
  expect(mainField('Industry')).toHaveTextContent(duplicate)
  expect(secondField('Subsector')).toHaveTextContent('Food services and drinking places')
  expect(secondField('Industry')).toHaveTextContent('Search or select your business activity')
  expect(secondField('Industry')).toBeEnabled()
  expect(share()).toHaveValue('20')
  expect(document.querySelector('.activity-split')).not.toBeInTheDocument()
  expect(savedRows()).toEqual([
    { name: '', percent: '80' },
    { name: '', percent: '20' },
  ])

  await user.click(proceed())
  expect(currentRouteId()).toBe('04-4-industry')
  await user.click(screen.getByRole('link', { name: /Choose a second activity from the NAICS list/ }))
  expect(secondField('Industry')).toHaveFocus()
  await user.click(secondField('Industry'))
  expect(screen.queryByRole('option', { name: duplicate })).not.toBeInTheDocument()
  await user.click(screen.getByRole('option', { name: replacement }))
  expect(savedRows()).toEqual([
    { name: '', percent: '80' },
    { name: replacement, naicsCode: '722320', percent: '20' },
  ])
  expect(document.querySelector('.error-summary')).not.toBeInTheDocument()
  expect(document.querySelector('.activity-split')).toHaveTextContent('80%')
  expect(document.querySelector('.activity-split')).toHaveTextContent('20%')

  await user.click(proceed())
  await settle()
  expect(currentRouteId()).toBe('04-5-documents')
  await jump('04-4-industry')
  expect(mainField('Industry')).toHaveTextContent(duplicate)
  expect(secondField('Industry')).toHaveTextContent(replacement)
  expect(share()).toHaveValue('20')
})

test('a conflict in a single-industry subsector clears the subsector and does not resurrect on main change', async () => {
  const user = userEvent.setup()
  const state = createDemoPreset('fresh')
  const postal = 'Postal service (491110)'
  state.data.activities = [
    { name: '', percent: '80' },
    { name: postal, percent: '20' },
  ]
  sessionStorage.setItem(STATE_KEY, JSON.stringify(state))
  await open('04-4-industry')
  expect(secondField('Industry')).toHaveTextContent(postal)

  await chooseMain(user, 'Transportation and warehousing', 'Postal service', postal)
  expect(secondField('Sector')).toHaveTextContent('Transportation and warehousing')
  expect(secondField('Subsector')).toHaveTextContent('Choose a subsector')
  expect(secondField('Industry')).toBeDisabled()
  expect(savedRows()[1]).toEqual({ name: '', percent: '20' })
  await user.click(proceed())
  await user.click(screen.getByRole('link', { name: /Choose a subsector for the second activity/ }))
  expect(secondField('Subsector')).toHaveFocus()

  await chooseMain(
    user,
    'Manufacturing',
    'Food manufacturing',
    'Bakeries, manufacture of products for retail sale (311811)',
  )
  expect(secondField('Subsector')).toHaveTextContent('Choose a subsector')
  expect(secondField('Industry')).toBeDisabled()
  expect(savedRows()[1]).toEqual({ name: '', percent: '20' })
  await chooseSecond(user, 'Subsector', 'Postal service')
  await chooseSecond(user, 'Industry', postal)
  expect(savedRows()[1]).toEqual({ name: postal, naicsCode: '491110', percent: '20' })
  await user.click(proceed())
  await settle()
  expect(currentRouteId()).toBe('04-5-documents')
})

test('a main change while second activity is off invalidates the cached second without losing its share', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  const duplicate = 'Limited-service eating places (722512)'
  await user.click(answer('No'))
  await chooseMain(user, 'Accommodation and food services', 'Food services and drinking places', duplicate)
  expect(savedRows()).toEqual([{ name: '', percent: '100' }])
  await user.click(answer('Yes'))
  expect(secondField('Industry')).toHaveTextContent('Search or select your business activity')
  expect(share()).toHaveValue('20')
  expect(savedRows()).toEqual([
    { name: '', percent: '80' },
    { name: '', percent: '20' },
  ])
})

test('a pending cash-intensive main change clears the second only when confirmed', async () => {
  const user = userEvent.setup()
  const state = createDemoPreset('ready')
  const restaurant = 'Full-service restaurants (722511)'
  state.data.activities = [
    { name: '', percent: '80' },
    { name: restaurant, percent: '20' },
  ]
  sessionStorage.setItem(STATE_KEY, JSON.stringify(state))
  await open('04-4-industry')

  await chooseMain(user, 'Accommodation and food services', 'Food services and drinking places', restaurant)
  await user.click(screen.getByRole('button', { name: 'Keep my old answer' }))
  expect(mainField('Industry')).toHaveTextContent('311811')
  expect(secondField('Industry')).toHaveTextContent(restaurant)
  expect(savedRows()[1]).toEqual({ name: restaurant, naicsCode: '722511', percent: '20' })

  await chooseMain(user, 'Accommodation and food services', 'Food services and drinking places', restaurant)
  await user.click(screen.getByRole('button', { name: 'Save and answer now' }))
  await settle()
  expect(currentRouteId()).toBe('07-1-tax-residency')
  expect(savedRows()).toEqual([
    { name: '', percent: '80' },
    { name: '', percent: '20' },
  ])
})

test('out-of-range percentages block progress', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  for (const value of ['-1', '100.01']) {
    await user.clear(share())
    await user.type(share(), value)
    await user.click(proceed())
    expect(currentRouteId()).toBe('04-4-industry')
    expect(share()).toHaveAttribute('aria-invalid', 'true')
  }
})

test('legacy drafts keep at most two activities and require a new split before signing', async () => {
  const state = createDemoPreset('ready')
  state.data.activities = [
    { percent: '70' },
    { name: 'Limited-service eating places', percent: '20' },
    { percent: '10' },
  ]
  sessionStorage.setItem(STATE_KEY, JSON.stringify(state))
  await open('09-6-agreement')
  expect(currentRouteId()).toBe('04-4-industry')
  expect(document.querySelector('.error-summary')).toHaveTextContent('Enter a percentage from 0 to 100.')
  expect(savedRows()).toHaveLength(2)
  expect(secondField('Industry')).toHaveTextContent('Limited-service eating places (722512)')
  expect(share()).toHaveValue('')
})

test('a changed main activity cannot duplicate the second, and invalid labels cannot supply their own code', () => {
  const { data } = createDemoPreset('ready')
  expect(activityErrors(data, 'Limited-service eating places (722512)').secondActivity).toMatch(/different industry/)
  data.activities = [{}, { name: 'Fake industry (722512)', naicsCode: '722512', percent: '20' }]
  expect(activitiesOf(data)[1]?.naicsCode).toBeUndefined()
  expect(activityErrors(data).secondActivity).toMatch(/NAICS/)
})

test('search stays in the selected subsector, supports code and keyboard, and saves a single activity', async () => {
  const user = userEvent.setup()
  sessionStorage.setItem(STATE_KEY, JSON.stringify(createDemoPreset('midway')))
  await open('04-4-industry')
  const trigger = screen.getByRole('button', { name: 'Industry for main activity' })
  await user.click(trigger)
  const input = screen.getByPlaceholderText('Search or select your business activity')
  expect(input).toHaveFocus()
  await user.type(input, '722511')
  expect(screen.getByText(/No matching activities/)).toBeVisible()
  await user.clear(input)
  await user.type(input, 'FoOd')
  expect(screen.getByRole('option', { name: /Dog and cat food/ })).toBeVisible()
  await user.clear(input)
  await user.type(input, '311814')
  await user.keyboard('{ArrowDown}{Enter}')
  await settle()
  expect(trigger).toHaveTextContent('311814')
  await user.click(answer('No'))
  expect(screen.getByText('100%')).toBeVisible()
  expect(screen.queryByText(/Describe it/)).toBeNull()
  await user.click(proceed())
  await settle()
  expect(currentRouteId()).toBe('04-5-documents')
  await jump('04-4-industry')
  expect(screen.getByRole('button', { name: 'Industry for main activity' })).toHaveTextContent('311814')
})

test('secondary search, decimal shares and both endpoints', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  await user.click(secondField('Industry'))
  await user.type(screen.getByPlaceholderText('Search or select your business activity'), '722511')
  await user.click(screen.getByRole('option', { name: /Full-service restaurants/ }))
  expect(savedRows()[1].naicsCode).toBe('722511')
  for (const [value, rest] of [
    ['20', '80'],
    ['35', '65'],
    ['99.9', '0.1'],
    ['0', '100'],
    ['100', '0'],
  ]) {
    await user.clear(share())
    expect(document.querySelector('.activity-split')).toBeNull()
    await user.type(share(), value)
    expect(screen.getByText(rest + '%')).toBeVisible()
    expect(screen.getByText(value + '%')).toBeVisible()
  }
})

test('header cancellation preserves the draft until confirmed and restores focus on dismissal', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  await user.click(answer('No'))
  const header = within(screen.getByRole('banner'))
  const cancel = header.getByRole('button', { name: 'Cancel application' })
  expect(header.getByRole('button', { name: 'Save and finish later' })).toBeVisible()
  expect(within(screen.getByRole('main')).queryByRole('button', { name: 'Cancel application' })).toBeNull()
  cancel.focus()
  await user.keyboard('{Enter}')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Keep application' })).toHaveFocus())
  await user.keyboard('{Escape}')
  await waitFor(() => expect(cancel).toHaveFocus())
  await user.click(cancel)
  await user.click(screen.getByRole('button', { name: 'Keep application' }))
  await waitFor(() => expect(cancel).toHaveFocus())
  expect(savedRows()).toHaveLength(1)
  await user.click(cancel)
  const historyLength = window.history.length
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, cancel application' }))
  await waitFor(() => expect(currentRouteId()).toBe('12-3-application-cancelled'))
  expect(window.history.length).toBe(historyLength)
  expect(window.location.hash).toContain('clean=1')
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Application cancelled' })).toHaveFocus())
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Cancel application' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Save and finish later' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Need help with a step?' })).toBeNull()
  expect(savedRows()).toHaveLength(2)
  expect(screen.getByRole('link', { name: 'Go to nbc.ca' })).toHaveAttribute(
    'href',
    'https://www.nbc.ca/en/business/accounts.html',
  )
  const result = await createAgent().act({ steps: [{ ref: 'Start a new application', action: 'press' }] })
  expect(result.ok).toBe(true)
  await waitFor(() => expect(currentRouteId()).toBe('02-0-start'))
})

test('previewing the cancellation page does not delete a draft', async () => {
  const draft = createDemoPreset('midway')
  sessionStorage.setItem(STATE_KEY, JSON.stringify(draft))
  await open('12-3-application-cancelled')
  expect(screen.getByRole('heading', { name: 'Application cancelled' })).toBeVisible()
  expect(savedRows()).toEqual(draft.data.activities)
})

test('an agent needs approval to clear a draft', async () => {
  const user = userEvent.setup()
  await open('04-4-industry')
  await user.click(screen.getByRole('button', { name: 'Cancel application' }))
  await screen.findByRole('dialog')
  const prompts: string[] = []
  const agent = createAgent({
    allow: (step) => {
      if (step.confirm) prompts.push(step.confirm)
      return !step.confirm
    },
  })
  const result = await agent.act({
    steps: [{ ref: 'Cancel your application?', action: 'press', args: ['Yes, cancel application'] }],
  })
  expect(result.ok).toBe(false)
  expect(prompts).toEqual(['Cancels the application and clears all saved progress'])
  expect(currentRouteId()).toBe('04-4-industry')
})

test('person edits and submitted applications do not offer draft cancellation', async () => {
  const view = await open('05-2-person')
  expect(screen.queryByRole('button', { name: 'Cancel application' })).toBeNull()
  view.unmount()
  sessionStorage.setItem(STATE_KEY, JSON.stringify({ ...createDemoPreset('ready'), submitted: { at: '12:00' } }))
  await open('01-0-overview')
  expect(screen.queryByRole('button', { name: 'Cancel application' })).toBeNull()
})

test('invitation through consent keeps applicant activities and offers no cancellation', async () => {
  const user = userEvent.setup()
  await open('11-1-invitation-email')
  const rows = savedRows()
  for (const name of ['Continue my application', 'Confirm', 'Start']) {
    await user.click(screen.getByRole('button', { name }))
    await settle()
  }
  expect(currentRouteId()).toBe('11-4-signer-consent')
  expect(screen.queryByRole('button', { name: 'Cancel application' })).toBeNull()
  for (const box of screen.getAllByRole('checkbox')) {
    if (!box.matches(':checked,[aria-checked=true]')) await user.click(box)
  }
  await user.click(screen.getByRole('button', { name: 'Agree and continue' }))
  await settle()
  expect(currentRouteId()).toBe('11-5-signer-personal-info')
  expect(savedRows()).toEqual(rows)
})
