import { act, render, screen, waitFor } from './solid'
import userEvent from '@testing-library/user-event'
import { createAgent } from '@ui-sdk/solid/agent'
import { useState } from '../runtime'
import { HashRouter as MemoryRouter } from '../runtime'
import { describe, expect, test, vi } from 'vitest'
import { Checkbox, DialogButton, Field, Modal, YesNo } from '../components/ui'
import { ChoiceTiles, NumberStepper, SelectField } from '../components/fields'
import { ReviewCards } from '../screens/ReviewForms'
import { AppStateProvider } from '../state/AppState'

let approve = false
const agent = createAgent({ allow: (step) => !step.confirm || approve })

function Form({ onSubmit }: { onSubmit: (values: Record<string, unknown>) => void }) {
  const [name, setName] = useState('')
  const [province, setProvince] = useState('')
  const [consent, setConsent] = useState(false)
  const [operating, setOperating] = useState('')
  const [uses, setUses] = useState<string[]>([])
  const [signers, setSigners] = useState(1)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({
          name: name(),
          province: province(),
          consent: consent(),
          operating: operating(),
          uses: uses(),
          signers: signers(),
        })
      }}
    >
      <Field
        label="Legal business name"
        value={name()}
        onChange={setName}
        error={name() ? undefined : 'Enter the legal name'}
      />
      <Field label="Social Insurance Number (SIN)" value="" secret />
      <SelectField
        label="Province"
        value={province()}
        onChange={setProvince}
        options={['Quebec', 'Ontario']}
        placeholder="Choose a province"
      />
      <Checkbox checked={consent()} onChange={setConsent} label="I agree to the privacy policy" />
      <YesNo
        name="operating"
        label="Has the business been operating for at least 6 months?"
        value={operating()}
        onChange={setOperating}
      />
      <ChoiceTiles
        type="checkbox"
        name="uses"
        label="What will the account be used for?"
        value={uses()}
        onChange={(value) =>
          setUses((current) =>
            current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
          )
        }
        options={['Payroll', 'Savings']}
      />
      <NumberStepper label="required signers" value={signers()} onChange={setSigners} max={3} />
      <button type="submit">Save</button>
    </form>
  )
}

describe('form wrappers', () => {
  test('keyboard and pointer reach every control and report back through onChange', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(() => <Form onSubmit={onSubmit} />)

    const name = screen.getByRole('textbox', { name: 'Legal business name' })
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter the legal name')).toBeInTheDocument()
    await user.type(name, 'Boulangerie Laval inc.')
    expect(name).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByText('Enter the legal name')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Social Insurance Number (SIN)' })).toHaveAttribute('data-agent-secret')

    const consent = screen.getByRole('checkbox', { name: 'I agree to the privacy policy' })
    consent.focus()
    await user.keyboard(' ')
    expect(consent).toHaveAttribute('aria-checked', 'true')

    const group = screen.getByRole('radiogroup', { name: 'Has the business been operating for at least 6 months?' })
    await user.click(screen.getByRole('radio', { name: 'No' }))
    expect(screen.getByRole('radio', { name: 'No' })).toHaveAttribute('aria-checked', 'true')
    screen.getByRole('radio', { name: 'No' }).focus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'Yes' })).toHaveAttribute('aria-checked', 'true')
    expect(group).toContainElement(document.activeElement as HTMLElement)

    await user.click(screen.getByText('Savings'))
    const savings = screen.getByRole('checkbox', { name: 'Savings' })
    expect(savings).toHaveAttribute('aria-checked', 'true')
    savings.focus()
    await user.keyboard(' ')
    expect(savings).toHaveAttribute('aria-checked', 'false')
    await user.click(screen.getByText('Payroll'))

    await user.click(screen.getByRole('button', { name: 'Increase required signers' }))
    expect(screen.getByRole('textbox', { name: 'required signers' })).toHaveValue('2')

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenLastCalledWith({
      name: 'Boulangerie Laval inc.',
      province: '',
      consent: true,
      operating: 'Yes',
      uses: ['Payroll'],
      signers: 2,
    })
  })

  test('an agent can find and change every field by its visible question', async () => {
    const onSubmit = vi.fn()
    render(() => <Form onSubmit={onSubmit} />)
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed')
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy()
    const labels = entries.map((entry) => entry.label)
    for (const label of [
      'Legal business name',
      'Province',
      'I agree to the privacy policy',
      'Has the business been operating for at least 6 months?',
      'What will the account be used for?',
      'required signers',
    ]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label)
    }
    const result = await agent.act({
      steps: [
        { ref: 'Legal business name', action: 'setValue', args: ['Boulangerie Laval inc.'] },
        { ref: 'Province', action: 'setValue', args: ['Ontario'] },
        { ref: 'I agree to the privacy policy', action: 'setChecked', args: [true] },
        { ref: 'Has the business been operating for at least 6 months?', action: 'setValue', args: ['No'] },
        { ref: 'What will the account be used for?', action: 'setValue', args: [['Savings']] },
        { ref: 'required signers', action: 'setValue', args: [3] },
      ],
    })
    expect(result.ok, result.error?.message).toBe(true)
    await act(async () => {
      screen.getByRole('button', { name: 'Save' }).click()
    })
    expect(onSubmit).toHaveBeenLastCalledWith({
      name: 'Boulangerie Laval inc.',
      province: 'Ontario',
      consent: true,
      operating: 'No',
      uses: ['Savings'],
      signers: 3,
    })
  })
})

function RemoveFlow({ onRemove, onClose }: { onRemove: () => void; onClose: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Remove Luc Gagnon
      </button>
      {open() && (
        <Modal
          title="Remove Luc Gagnon from this application?"
          onClose={() => {
            setOpen(false)
            onClose()
          }}
          footer={
            <>
              <DialogButton
                variant="secondary"
                onClick={() => {
                  setOpen(false)
                  onClose()
                }}
              >
                Cancel
              </DialogButton>
              <DialogButton
                data-agent-confirm="Removes Luc Gagnon and his details from this application"
                onClick={() => {
                  setOpen(false)
                  onRemove()
                }}
              >
                Remove Luc
              </DialogButton>
            </>
          }
        >
          <p>Luc’s details will be deleted.</p>
        </Modal>
      )}
    </>
  )
}

describe('Modal', () => {
  test('each close path runs its own action once, after the exit, and focus returns to the opener', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    const onClose = vi.fn()
    render(() => <RemoveFlow onRemove={onRemove} onClose={onClose} />)
    const opener = screen.getByRole('button', { name: 'Remove Luc Gagnon' })

    await user.click(opener)
    expect(await screen.findByRole('dialog', { name: 'Remove Luc Gagnon from this application?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onRemove).not.toHaveBeenCalled()
    await waitFor(() => expect(opener).toHaveFocus())

    await user.click(opener)
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(onClose).toHaveBeenCalledTimes(2)

    await user.click(opener)
    await screen.findByRole('dialog')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(onClose).toHaveBeenCalledTimes(3)

    await user.click(opener)
    await screen.findByRole('dialog')
    await user.click(screen.getByRole('button', { name: 'Remove Luc' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  test('an agent needs a person to approve removing Luc', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(() => <RemoveFlow onRemove={onRemove} onClose={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Remove Luc Gagnon' }))
    await screen.findByRole('dialog')
    const remove = {
      steps: [{ ref: 'Remove Luc Gagnon from this application?', action: 'press', args: ['Remove Luc'] }],
    }

    approve = false
    expect((await agent.act(remove)).ok).toBe(false)
    expect(onRemove).not.toHaveBeenCalled()

    if (!screen.queryByRole('dialog')) {
      await user.click(screen.getByRole('button', { name: 'Remove Luc Gagnon' }))
      await screen.findByRole('dialog')
    }
    approve = true
    const result = await agent.act(remove)
    expect(result.ok, result.error?.message).toBe(true)
    await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1))
    approve = false
  })
})

describe('ReviewCards', () => {
  test('Expand all and Collapse all toggle every accordion and stay in sync with individual cards', async () => {
    const user = userEvent.setup()
    render(() => (
      <MemoryRouter>
        <AppStateProvider>
          <ReviewCards />
        </AppStateProvider>
      </MemoryRouter>
    ))

    const titles = [
      'Business details',
      'Owners and signers',
      'Signing requirements',
      'Your personal details',
      'Identity verification',
      'Taxes and declarations',
    ]
    const triggerFor = (title: string) => screen.getByRole('button', { name: title })

    for (const title of titles) expect(triggerFor(title)).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'Expand all sections' }))
    for (const title of titles) expect(triggerFor(title)).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Collapse all sections' })).toHaveTextContent('Collapse all')

    await user.click(screen.getByRole('button', { name: 'Collapse all sections' }))
    for (const title of titles) expect(triggerFor(title)).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: 'Expand all sections' })).toHaveTextContent('Expand all')

    await user.click(screen.getByRole('button', { name: 'Expand all sections' }))
    for (const title of titles) expect(triggerFor(title)).toHaveAttribute('aria-expanded', 'true')

    await user.click(triggerFor('Business details'))
    expect(triggerFor('Business details')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: 'Expand all sections' })).toHaveTextContent('Expand all')

    await user.click(triggerFor('Business details'))
    expect(triggerFor('Business details')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Collapse all sections' })).toHaveTextContent('Collapse all')
  })
})
