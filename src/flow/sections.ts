import type { AppModel, SectionId } from '../state/AppState'
import { ownershipTotal } from '../state/AppState'

export type ApplicationSectionId = Exclude<SectionId, 'before' | 'review'>

export interface SectionPart {
  label: string
  routes: string[]
}

export interface SectionConfig {
  label: string
  firstRoute: string
  /** Rough time to complete, shown as “About N minutes” on the overview. */
  minutes: number
  parts: SectionPart[]
}

/* Dec 2026 merge (board 01, P14): package is out of the flow. Its config stays so the module can be re-inserted later. */
export const applicationSectionOrder: ApplicationSectionId[] = ['business', 'people', 'you_id', 'tax']
export const isInFlow = (section: ApplicationSectionId) => applicationSectionOrder.includes(section)

export const beforeYouApplyParts: SectionPart[] = [
  { label: 'Tell us about your business', routes: ['02-1-prequal', '02-3-assistance', '02-4-not-supported'] },
  { label: 'About you', routes: ['02-5-about-you'] },
  { label: 'Verify your mobile number', routes: ['02-6-verify-phone', '02-7-verify-phone-wrong-code'] },
]

/** The "before" section is shown to applicants as "About you" in the overview and the navigation. */
export const BEFORE_LABEL = 'About you'
/** One label for the last step everywhere: rail, overview row and overview button (board 01). */
export const REVIEW_LABEL = 'Review and submit'
export const REVIEW_LOCKED_REASON = 'Opens after the other sections are complete'

export const sectionConfigs: Record<ApplicationSectionId, SectionConfig> = {
  business: {
    label: 'Enter your business details',
    firstRoute: '04-1-business-details',
    minutes: 6,
    parts: [
      { label: 'Business details', routes: ['04-0-find-business', '04-1-business-details'] },
      { label: 'Address', routes: ['04-2-address', '04-3-address-manual'] },
      { label: 'Industry and activities', routes: ['04-4-industry'] },
      { label: 'Documents', routes: ['04-5-documents', '04-6-documents-error'] },
    ],
  },
  package: {
    label: 'Package and services',
    firstRoute: '08-1-needs',
    minutes: 3,
    parts: [
      { label: 'Your needs', routes: ['08-1-needs', '08-1b-use-case-opener'] },
      { label: 'Your package', routes: ['08-2-recommendation', '08-2b-suggest-hybrid', '08-3-compare'] },
    ],
  },
  people: {
    label: 'Pick owners and signers',
    firstRoute: '05-1-people-under',
    minutes: 4,
    parts: [
      { label: 'Owners and signers', routes: ['05-1-people-under', '05-1-people-exact', '05-1-people-over', '05-2-person'] },
      { label: 'Signing requirements', routes: ['05-3-signing'] },
    ],
  },
  you_id: {
    label: 'Verify your ID',
    firstRoute: '06-0-personal-info',
    minutes: 5,
    parts: [
      { label: 'Your personal details', routes: ['06-0-personal-info'] },
      { label: 'Verify your identity', routes: ['06-1-idv-get-ready', '06-1b-idv-error', '06-1c-idv-one-option', '06-2-idv-photo', '06-3-idv-credit', '06-3d-idv-flinks', '06-3e-idv-flinks-error', '06-3f-idv-flinks-bank', '06-4-idv-verified', '06-6-idv-another-way'] },
    ],
  },
  tax: {
    label: 'Make declarations',
    firstRoute: '07-1-tax-residency',
    minutes: 2,
    parts: [
      { label: 'Taxes and declarations', routes: ['07-1-tax-residency', '07-2-declarations', '07-3-declarations-error', '07-4-purpose-funds'] },
    ],
  },
}

export const sectionForScreen = (screenId: string): SectionId | null => {
  if (beforeYouApplyParts.some((part) => part.routes.includes(screenId))) return 'before'
  if (['09-1-review', '09-2-edit-business', '09-3-review-dependency', '09-5-submit-failed', '09-6-agreement'].includes(screenId)) return 'review'
  if (screenId === '09-7-change-impact') return 'business'
  if (screenId === '12-1-leave-dialog') return 'people'
  if (screenId === '12-7-help-panel') return 'business'
  for (const section of applicationSectionOrder) {
    if (sectionConfigs[section].parts.some((part) => part.routes.includes(screenId))) return section
  }
  return null
}

export const partForScreen = (screenId: string, section: SectionId | null = sectionForScreen(screenId)) => {
  if (!section || section === 'review') return undefined
  const parts = section === 'before' ? beforeYouApplyParts : sectionConfigs[section].parts
  const index = parts.findIndex((part) => part.routes.includes(screenId))
  return index < 0 ? undefined : index + 1
}

export const routeForSection = (model: AppModel, section: ApplicationSectionId) => {
  const stored = model.sections[section]
  const partIndex = stored.status === 'in_progress' && stored.progress ? Math.min(stored.progress.done, sectionConfigs[section].parts.length - 1) : 0
  if (partIndex === 0) {
    if (section === 'people' && ownershipTotal(model) === 100) return '05-1-people-exact'
    return sectionConfigs[section].firstRoute
  }
  return sectionConfigs[section].parts[partIndex].routes[0]
}
