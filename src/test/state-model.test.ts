import { expect, it } from 'vitest'
import {
  applicationSections,
  chosenPackage,
  createDemoPreset,
  hasReturningNotice,
  isSectionAvailable,
  nextAction,
  ownershipTotal,
  personMaskedPhone,
  reviewLocked,
  sectionStatus,
  type DemoState,
} from '../state/AppState'

const fresh = createDemoPreset('fresh')
const midway = createDemoPreset('midway')
const ready = createDemoPreset('ready')
const returning = createDemoPreset('returning')
const afterChange = createDemoPreset('after-change')
const businessComplete: DemoState = {
  ...fresh,
  sections: {
    ...fresh.sections,
    business: {
      status: 'complete',
    },
  },
}
const beforeIncomplete: DemoState = {
  ...fresh,
  sections: {
    ...fresh.sections,
    before: {
      status: 'in_progress',
    },
  },
}
const checks: [string, boolean][] = [
  ['fresh: Before you apply complete', sectionStatus(fresh, 'before').status === 'complete'],
  [
    'fresh: all application sections not started',
    applicationSections.every((section) => sectionStatus(fresh, section).status === 'not_started'),
  ],
  ['fresh: Review locked', reviewLocked(fresh)],
  [
    'Before you apply incomplete: Before is next and Business locked',
    nextAction(beforeIncomplete) === 'before' && !isSectionAvailable(beforeIncomplete, 'business'),
  ],
  ['fresh: Business is next', nextAction(fresh) === 'business'],
  [
    'fresh: only Business is available',
    isSectionAvailable(fresh, 'business') &&
      applicationSections.slice(1).every((section) => !isSectionAvailable(fresh, section)),
  ],
  ['fresh: Luc not added', fresh.data.lucAdded === false],
  [
    'Business complete: Owners and signers is next and available',
    nextAction(businessComplete) === 'people' && isSectionAvailable(businessComplete, 'people'),
  ],
  [
    'Business complete: later sections stay locked',
    !isSectionAvailable(businessComplete, 'you_id') && !isSectionAvailable(businessComplete, 'tax'),
  ],
  ['package is out of the flow', !applicationSections.some((section) => section === 'package')],
  [
    'fresh: starting package separate from final package',
    fresh.startingPackage === 'digital' && fresh.package === null && chosenPackage(fresh) === 'digital',
  ],
  ['midway: Business complete', sectionStatus(midway, 'business').status === 'complete'],
  ['midway: starting package kept as Digital', chosenPackage(midway) === 'digital'],
  [
    'midway: 85% ownership gives 15% of ownership isn’t assigned',
    ownershipTotal(midway) === 85 && sectionStatus(midway, 'people').reason === '15% of ownership isn’t assigned',
  ],
  ['midway: You and your ID in progress', sectionStatus(midway, 'you_id').status === 'in_progress'],
  ['midway: Tax not started', sectionStatus(midway, 'tax').status === 'not_started'],
  ['midway: Review locked for 3 sections', sectionStatus(midway, 'review').reason === 'finish 3 more sections'],
  ['midway: needs attention is next', nextAction(midway) === 'people'],
  [
    'midway: People available but later progress locked',
    isSectionAvailable(midway, 'people') &&
      !isSectionAvailable(midway, 'you_id') &&
      !isSectionAvailable(midway, 'tax'),
  ],
  ['midway: Luc added', midway.data.lucAdded === true],
  [
    'ready: all application sections complete',
    applicationSections.every((section) => sectionStatus(ready, section).status === 'complete'),
  ],
  ['ready: Review ready', !reviewLocked(ready) && sectionStatus(ready, 'review').status === 'complete'],
  ['ready: next action is Review', nextAction(ready) === 'review'],
  ['returning: notice enabled', hasReturningNotice(returning)],
  [
    'returning: midway state retained',
    sectionStatus(returning, 'people').reason === '15% of ownership isn’t assigned',
  ],
  [
    'after-change: Tax needs one answer',
    sectionStatus(afterChange, 'tax').status === 'needs_attention' &&
      sectionStatus(afterChange, 'tax').reason === '1 new question',
  ],
  ['after-change: Review locked for one fix', sectionStatus(afterChange, 'review').reason === 'fix 1 section'],
  ['after-change: Tax is next', nextAction(afterChange) === 'tax'],
  ['phone mask comes from person state', personMaskedPhone(midway, 'luc') === '…0177'],
]

it.each(checks)('%s', (_, passed) => {
  expect(passed).toBe(true)
})
