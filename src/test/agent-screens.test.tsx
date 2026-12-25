import { createAgent } from '@ui-sdk/solid/agent'
import { expect, test } from 'vitest'
import { openScreen } from './app'
import { screens } from '../flow/registry'

const agent = createAgent()

const onPage = () =>
  agent.snapshot().filter((entry) => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed')

/* Known clashes, each with its reason. A step can still reach these by ref. */
const allowed: Record<string, string[]> = {
  // The advisor panel's title repeats the header link that opens it; both are drawn copy.
  '12-7-help-panel': ['Contact customer service'],
}

test.each(screens.map((screen) => [screen.id, screen.variant] as const))(
  'every control on %s (%s) has a unique name',
  async (route, variant) => {
    const view = await openScreen(route, variant === 'default' ? 'clean=1' : `v=${variant}&clean=1`)
    const entries = onPage().filter((entry) => entry.component !== 'field')
    expect(entries).not.toHaveLength(0)
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy()
    const labels = entries.map((entry) => entry.label as string)
    const clashes = labels.filter(
      (label, index) =>
        !allowed[route]?.includes(label) && labels.some((other, j) => j !== index && other.includes(label)),
    )
    const detail = [...new Set(clashes)].map(
      (label) =>
        `${label} <= ${labels.filter((other) => other !== label && other.includes(label)).join(' / ') || '(duplicate)'}`,
    )
    expect(detail, `labels that match another control on ${route}`).toEqual([])
    view.unmount()
  },
)
