import { activitiesOf, activityPair } from '../flow/activities'
import { restoreIndustry } from '../flow/industries'
import { createContext, useContext, useEffect, useReducer, useRef, useState, type ViewContent } from '../runtime'
import { useNavigate } from '../runtime'
import { toast } from '@ui-sdk/solid/toast'
import { PREQUAL_START_BLANK, REFERENCE } from '../config/placeholders'
import { identityProvider } from '../identity/IdentityProvider'
import { impactsForChange, type ChangeId } from '../flow/dependencies'
export type Overlay = 'help' | 'leave' | 'why' | 'remove-person' | null
export type IdvResult = 'assisted' | 'verified' | 'retry' | 'failed' | 'longer'
export type Status = 'not_started' | 'in_progress' | 'needs_attention' | 'waiting' | 'complete' | 'locked'
export type SectionId = 'before' | 'business' | 'package' | 'people' | 'you_id' | 'tax' | 'review'
export type PackageId = 'digital' | 'hybrid' | 'premium'
export type DemoPreset = 'fresh' | 'midway' | 'ready' | 'returning' | 'after-change'
export interface SectionState {
  status: Status
  reason?: string
  waitingOn?: string[]
  progress?: {
    done: number
    total: number
  }
}
export interface Person {
  id: string
  firstName: string
  lastName: string
  title: string
  email: string
  mobile: string
  owner: boolean
  signer: boolean
  ownership: number
  primary?: boolean
  invited?: boolean
  mobileVerified?: boolean
  /** From sample data. Copy falls back to they/them/their when unknown (board 01, shared terms). */
  pronouns?: Pronouns
}
export interface Pronouns {
  subject: string
  object: string
  possessive: string
}
export const THEY: Pronouns = {
  subject: 'they',
  object: 'them',
  possessive: 'their',
}
export const pronounsOf = (person?: { pronouns?: Pronouns }) => person?.pronouns ?? THEY
export interface AppModel {
  reference: string
  startingPackage: PackageId
  package: PackageId | null
  language: 'en' | 'fr'
  legalName: string
  employees?: string
  taxCountries: {
    country: string
    tin?: string
  }[]
  usPerson?: boolean
  people: Person[]
  sections: Record<SectionId, SectionState>
  pendingAttention: {
    section: SectionId
    question: string
  }[]
  lastSeenAt?: string
  lastSavedAt: string
  submitted?: {
    at: string
  }
}
export interface DemoState extends AppModel {
  data: Record<string, unknown>
  dirty: boolean
  submitFailNext: boolean
  idvResult: IdvResult
}

// Pre-qualification answers. MVP assumption: these are NOT retained into the application (see docs/dao-iteration-notes.md).
// A fresh start shows the gates unanswered (PREQUAL_START_BLANK, audit N5). Demo presets keep these seeded answers.
const seededPrequal: Record<string, unknown> = {
  businessOwnershipConfirmed: 'Yes',
  applicantOwner: 'Yes',
  applicantSigner: 'Yes',
  signersAllOwners: 'Yes',
  onBehalf: 'No',
  usedForTrust: 'No',
}
const initialData: Record<string, unknown> = {
  ...(PREQUAL_START_BLANK ? {} : seededPrequal),
  // Application answers (asked again in the application, even when similar to pre-qualification).
  structure: 'Corporation',
  isRegistered: 'Yes',
  registrations: [
    {
      jurisdiction: 'Quebec',
      number: '1170 123 456',
      bn: '12345 6789',
    },
  ],
  registeredElsewhere: 'No',
  registrationCount: 1,
  verificationConsent: true,
  marketingConsent: false,
  legalBusinessName: 'Boulangerie Laval inc.',
  firstName: 'Marie',
  lastName: 'Tremblay',
  email: 'marie@boulangerielaval.ca',
  mobile: '(514) 555-0142',
  privacyConsent: true,
  accountLanguage: 'English',
  smsCredentials: false,
  phoneCode: '123456',
  signerCode: '123456',
  consents: [true, true, true, true, true],
  signerConsents: [true, true, true],
  operatingName: 'Boulangerie Laval',
  businessPhone: '(450) 555-0137',
  website: 'boulangerielaval.ca',
  province: 'Quebec',
  neq: '1170 123 456',
  bn: '12345 6789',
  incorporationDate: '14 March 2019',
  operatingSince: 'May 1, 2019',
  fiscalYearEnd: 'December 31',
  businessAddress: '1250 boul. Saint-Martin O',
  unit: '',
  mailingSame: 'Yes',
  ownLease: 'Rent',
  businessMoveMonth: 'May',
  businessMoveYear: '2019',
  street: '1250 boul. Saint-Martin O',
  city: 'Laval',
  postal: 'H7S 1M9',
  description:
    'Artisan bakery in Laval. We bake bread and pastries on site and sell them in our shop, with a small café counter.',
  industry: 'Bakeries, manufacture of products for retail sale (311811)',
  otherActivities: 'Yes',
  activities: activityPair('Limited-service eating places (722512)', '20'),
  employees: 6,
  revenue: '350,000',
  lucFirstName: 'Luc',
  lucLastName: 'Gagnon',
  lucEmail: 'luc@boulangerielaval.ca',
  lucMobile: '(514) 555-0177',
  lucTitle: 'Vice-president',
  lucOwner: true,
  lucSigner: true,
  lucPercent: 40,
  lucAdded: false,
  openingSigners: 'One signer',
  daySigners: 'Two signers',
  loanSigners: 'One signer',
  signingPeople: {
    opening: ['marie', 'luc'],
    day: ['marie', 'luc'],
    loans: ['marie', 'luc'],
  },
  dobDay: '14',
  dobMonth: 'March',
  dobYear: '1984',
  homeAddress: '4820 rue Fabre, Montréal, QC H2J 3V8',
  homeStreet: '4820 rue Fabre',
  homeCity: 'Montréal',
  homeProvince: 'Quebec',
  homePostal: 'H2J 3V8',
  homeMoveMonth: 'September',
  homeMoveYear: '2018',
  homeMailingSame: 'Yes',
  occupation: 'Business owner',
  employment: 'Self-employed',
  preferredLanguage: 'English',
  otherTaxCountry: 'Yes',
  taxCountry: 'France',
  countryTin: '12 345 678 901',
  noCountryTin: false,
  usTin: 'No',
  pep: 'No',
  monthlyCash: 'Less than $5,000',
  employeesToPay: '6 to 20',
  payFrequency: 'Every 2 weeks',
  payrollManager: 'My accountant',
  payrollOptIn: true,
  international: ['Pay suppliers abroad', 'Buy or sell foreign currency'],
  suppliers: ['Interac e-Transfer', 'Electronic funds transfer (EFT)'],
  projects: ['Equipment'],
  partnerPayments: false,
  partnerPayroll: false,
  requestCall: false,
  // Dec 7, 2026 (prototype): 09-6 starts checked and signed so a demo can click straight through. Clear both to test the errors.
  agreementChecks: [true, true],
  signature: 'Marie Tremblay',
  signerAgreementChecks: [true, true, true],
  signerSignature: 'Luc Gagnon',
  signerFirstName: 'Luc',
  signerLastName: 'Gagnon',
  signerDobDay: '14',
  signerDobMonth: 'March',
  signerDobYear: '1984',
  signerMobile: '(514) 555-0177',
  signerOccupation: 'Business owner',
  signerEmployment: 'Employed',
  signerHomeAddress: '4820 rue Fabre, Montréal, QC H2J 3V8',
  signerHomeStreet: '4820 rue Fabre',
  signerHomeCity: 'Montréal',
  signerHomeProvince: 'Quebec',
  signerHomePostal: 'H2J 3V8',
  signerHomeMoveMonth: 'August',
  signerHomeMoveYear: '2020',
  signerConfirm: true,
  fraudReport: false,
  dependencyAnswered: false,
  accountUses: ['Daily operations', 'Paying suppliers', 'Receiving customer payments', 'Cash deposits'],
  fundSources: ['Business revenue'],
}
const peopleWithOwnership = (lucOwnership: number): Person[] => [
  {
    id: 'marie',
    firstName: 'Marie',
    lastName: 'Tremblay',
    title: 'President',
    email: 'marie@boulangerielaval.ca',
    mobile: '(514) 555-0142',
    owner: true,
    signer: true,
    ownership: 60,
    primary: true,
    mobileVerified: true,
    pronouns: {
      subject: 'she',
      object: 'her',
      possessive: 'her',
    },
  },
  {
    id: 'luc',
    firstName: 'Luc',
    lastName: 'Gagnon',
    title: 'Vice-president',
    email: 'luc@boulangerielaval.ca',
    mobile: '(514) 555-0177',
    owner: true,
    signer: true,
    ownership: lucOwnership,
    invited: true,
    mobileVerified: true,
    pronouns: {
      subject: 'he',
      object: 'him',
      possessive: 'his',
    },
  },
  // Every signer must also be an owner; Sophie is an owner who doesn't sign.
  {
    id: 'sophie',
    firstName: 'Sophie',
    lastName: 'Roy',
    title: 'Secretary',
    email: 'sophie@boulangerielaval.ca',
    mobile: '',
    owner: true,
    signer: false,
    ownership: 0,
  },
]
const sectionStates = (overrides: Partial<Record<SectionId, SectionState>> = {}): Record<SectionId, SectionState> => ({
  before: {
    status: 'not_started',
  },
  business: {
    status: 'not_started',
  },
  package: {
    status: 'not_started',
  },
  people: {
    status: 'not_started',
  },
  you_id: {
    status: 'not_started',
  },
  tax: {
    status: 'not_started',
  },
  review: {
    status: 'locked',
    reason: 'finish 4 more sections',
  },
  ...overrides,
})
const freshState = (): DemoState => ({
  reference: REFERENCE,
  startingPackage: 'digital',
  package: null,
  language: 'en',
  legalName: 'Boulangerie Laval inc.',
  employees: '6',
  taxCountries: [
    {
      country: 'Canada',
    },
    {
      country: 'France',
      tin: '12 345 678 901',
    },
  ],
  usPerson: false,
  people: peopleWithOwnership(40),
  sections: sectionStates(),
  pendingAttention: [],
  lastSavedAt: '10:42',
  data: structuredClone(initialData),
  dirty: false,
  submitFailNext: false,
  idvResult: 'verified',
})

// Package is out of the flow (merge board P14); its state stays so the module can come back.
const applicationSections: Exclude<SectionId, 'before' | 'review'>[] = ['business', 'people', 'you_id', 'tax']
export function createDemoPreset(preset: DemoPreset): DemoState {
  const initial = freshState()
  // Demo presets have 04-4 answered: 80% bakery, 20% café counter.
  const base = {
    ...initial,
    data: {
      ...initial.data,
      ...seededPrequal,
      consents: [true, true, true, true, true],
      activities: activityPair('Limited-service eating places (722512)', '20'),
    },
  }
  const beforeComplete = sectionStates({
    before: {
      status: 'complete',
    },
  })
  if (preset === 'fresh')
    return {
      ...base,
      sections: beforeComplete,
    }
  const midway: DemoState = {
    ...base,
    package: 'digital',
    people: peopleWithOwnership(25),
    data: {
      ...base.data,
      lucPercent: 25,
      lucAdded: true,
      registeredElsewhere: 'No',
    },
    sections: sectionStates({
      before: {
        status: 'complete',
      },
      business: {
        status: 'complete',
      },
      package: {
        status: 'complete',
      },
      people: {
        status: 'needs_attention',
        reason: '15% of ownership isn’t assigned',
      },
      you_id: {
        status: 'in_progress',
        reason: 'ID check not started',
        progress: {
          done: 1,
          total: 2,
        },
      },
      tax: {
        status: 'not_started',
      },
      review: {
        status: 'locked',
        reason: 'finish 3 more sections',
      },
    }),
  }
  if (preset === 'midway') return midway
  if (preset === 'returning')
    return {
      ...midway,
      lastSeenAt: '2026-05-12T09:00:00.000Z',
    }
  const ready: DemoState = {
    ...base,
    package: 'digital',
    usPerson: false,
    data: {
      ...base.data,
      lucPercent: 40,
      pep: 'No',
      lucAdded: true,
      registeredElsewhere: 'No',
    },
    people: peopleWithOwnership(40),
    sections: sectionStates({
      before: {
        status: 'complete',
      },
      business: {
        status: 'complete',
      },
      package: {
        status: 'complete',
      },
      people: {
        status: 'complete',
      },
      you_id: {
        status: 'complete',
      },
      tax: {
        status: 'complete',
      },
      review: {
        status: 'complete',
      },
    }),
  }
  if (preset === 'ready') return ready
  return {
    ...ready,
    data: {
      ...ready.data,
      industry: 'Full-service restaurants (722511)',
      monthlyCash: 'Less than $5,000',
      dependencyAnswered: false,
    },
    sections: {
      ...ready.sections,
      tax: {
        status: 'needs_attention',
        reason: '1 new question',
      },
      review: {
        status: 'locked',
        reason: 'fix 1 section',
      },
    },
    pendingAttention: [
      {
        section: 'tax',
        question: 'Cash your business handles in a typical month',
      },
    ],
  }
}
export const isDemoPreset = (value: string): value is DemoPreset =>
  ['fresh', 'midway', 'ready', 'returning', 'after-change'].some((preset) => preset === value)
export const chosenPackage = (model: AppModel): PackageId => model.package ?? model.startingPackage
export const ownershipTotal = (model: AppModel) => {
  if ('data' in model && (model as DemoState).data?.structure === 'Sole proprietorship') return 100
  return model.people.reduce((sum, person) => sum + (person.owner ? person.ownership : 0), 0)
}
export const maskedPhone = (phone: string) => `…${phone.replace(/\D/g, '').slice(-4)}`
export const personMaskedPhone = (model: AppModel, personId: string) =>
  maskedPhone(model.people.find((person) => person.id === personId)?.mobile ?? '')
export const hasReturningNotice = (model: AppModel) => Boolean(model.lastSeenAt)
export function sectionStatus(model: AppModel, section: SectionId): SectionState {
  if (section === 'review') {
    const attentionCount = new Set(model.pendingAttention.map((entry) => entry.section)).size
    if (attentionCount > 0)
      return {
        ...model.sections.review,
        status: 'locked',
        reason: `fix ${attentionCount} section${attentionCount === 1 ? '' : 's'}`,
      }
    const incomplete = applicationSections.filter((id) => sectionStatus(model, id).status !== 'complete').length
    if (incomplete > 0)
      return {
        ...model.sections.review,
        status: 'locked',
        reason: `finish ${incomplete} more section${incomplete === 1 ? '' : 's'}`,
      }
    return {
      ...model.sections.review,
      status: 'complete',
      reason: undefined,
    }
  }
  const stored = model.sections[section]
  if (section === 'people') {
    const total = ownershipTotal(model)
    if (total !== 100)
      return {
        ...stored,
        status: 'needs_attention',
        reason: total < 100 ? `${100 - total}% of ownership isn’t assigned` : `Ownership is ${total - 100}% over 100%`,
      }
    if (
      stored.status === 'needs_attention' &&
      (stored.reason?.includes('isn’t assigned') || stored.reason?.includes('over 100%'))
    ) {
      const complete = stored.progress ? stored.progress.done === stored.progress.total : false
      return {
        ...stored,
        status: complete ? 'complete' : 'in_progress',
        reason: undefined,
      }
    }
  }
  const attentionCount = model.pendingAttention.filter((entry) => entry.section === section).length
  if (attentionCount > 0)
    return {
      ...stored,
      status: 'needs_attention',
      reason: `${attentionCount} new question${attentionCount === 1 ? '' : 's'}`,
    }
  return stored
}
export function isSectionAvailable(model: AppModel, section: Exclude<SectionId, 'before' | 'review'>): boolean {
  if (sectionStatus(model, 'before').status !== 'complete') return false
  if (sectionStatus(model, section).status === 'complete') return true
  const index = applicationSections.indexOf(section)
  if (index < 0) return true
  return applicationSections.slice(0, index).every((previous) => sectionStatus(model, previous).status === 'complete')
}
export function nextAction(model: AppModel): SectionId | null {
  if (sectionStatus(model, 'before').status !== 'complete') return 'before'
  const next = applicationSections.find((section) => sectionStatus(model, section).status !== 'complete')
  if (next) return next
  return reviewLocked(model) ? null : 'review'
}
export const reviewLocked = (model: AppModel) => sectionStatus(model, 'review').status === 'locked'
export const isIdentityLocked = (model: DemoState) =>
  !model.data.branchVerification && sectionStatus(model, 'you_id').status === 'complete'
export type AppAction =
  | {
      type: 'set'
      key: string
      value: unknown
    }
  | {
      type: 'set-package'
      value: PackageId
    }
  | {
      type: 'set-starting-package'
      value: PackageId
    }
  | {
      type: 'set-section'
      section: SectionId
      value: SectionState
    }
  | {
      type: 'resolve-attention'
      section: SectionId
    }
  | {
      type: 'apply-change'
      change: ChangeId
      dataKey: string
      value: unknown
    }
  | {
      type: 'set-submitted'
      at: string
    }
  | {
      type: 'mark-saved'
      at: string
    }
  | {
      type: 'replace'
      state: DemoState
    }
  | {
      type: 'apply-preset'
      preset: DemoPreset
    }
  | {
      type: 'set-submit-fail-next'
      value: boolean
    }
  | {
      type: 'set-idv-result'
      value: IdvResult
    }
export function appReducer(state: DemoState, action: AppAction): DemoState {
  switch (action.type) {
    case 'set': {
      const next = {
        ...state,
        data: {
          ...state.data,
          [action.key]: action.value,
        },
        dirty: true,
      }
      if (action.key === 'activities' || action.key === 'otherActivities') {
        next.data.activities = activitiesOf(next.data)
      }
      if (action.key === 'legalBusinessName')
        return {
          ...next,
          legalName: String(action.value),
        }
      if (action.key === 'firstName') {
        const prevPrimary = state.people.find((p) => p.primary)
        const prevFull = prevPrimary ? `${prevPrimary.firstName} ${prevPrimary.lastName}` : ''
        const nextFirst = String(action.value)
        const nextFull = `${nextFirst} ${prevPrimary?.lastName ?? text(state.data.lastName)}`
        const data =
          text(state.data.signature) === prevFull
            ? {
                ...next.data,
                signature: nextFull,
              }
            : next.data
        return {
          ...next,
          data,
          people: next.people.map((person) =>
            person.primary
              ? {
                  ...person,
                  firstName: nextFirst,
                }
              : person,
          ),
        }
      }
      if (action.key === 'lastName') {
        const prevPrimary = state.people.find((p) => p.primary)
        const prevFull = prevPrimary ? `${prevPrimary.firstName} ${prevPrimary.lastName}` : ''
        const nextLast = String(action.value)
        const nextFull = `${prevPrimary?.firstName ?? text(state.data.firstName)} ${nextLast}`
        const data =
          text(state.data.signature) === prevFull
            ? {
                ...next.data,
                signature: nextFull,
              }
            : next.data
        return {
          ...next,
          data,
          people: next.people.map((person) =>
            person.primary
              ? {
                  ...person,
                  lastName: nextLast,
                }
              : person,
          ),
        }
      }
      if (action.key === 'email')
        return {
          ...next,
          people: next.people.map((person) =>
            person.primary
              ? {
                  ...person,
                  email: String(action.value),
                }
              : person,
          ),
        }
      if (action.key === 'mobile')
        return {
          ...next,
          people: next.people.map((person) =>
            person.primary
              ? {
                  ...person,
                  mobile: String(action.value),
                }
              : person,
          ),
        }
      if (action.key === 'marieTitle')
        return {
          ...next,
          people: next.people.map((person) =>
            person.primary
              ? {
                  ...person,
                  title: String(action.value),
                }
              : person,
          ),
        }
      if (action.key === 'mariePercent')
        return {
          ...next,
          people: next.people.map((person) =>
            person.primary
              ? {
                  ...person,
                  ownership: Number(action.value),
                }
              : person,
          ),
        }
      if (action.key === 'employees')
        return {
          ...next,
          employees: String(action.value),
        }
      if (action.key === 'accountLanguage' || action.key === 'preferredLanguage')
        return {
          ...next,
          language: action.value === 'Français' || action.value === 'fr' ? 'fr' : 'en',
        }
      if (action.key === 'usPerson')
        return {
          ...next,
          usPerson: action.value === true || action.value === 'Yes',
        }
      if (action.key === 'taxCountries')
        return {
          ...next,
          taxCountries: action.value as {
            country: string
            tin?: string
          }[],
        }
      if (action.key === 'lucSigner')
        return {
          ...next,
          people: next.people.map((person) =>
            person.id === 'luc' ? { ...person, signer: action.value === true } : person,
          ),
        }
      if (action.key === 'lucPercent')
        return {
          ...next,
          people: next.people.map((person) =>
            person.id === 'luc'
              ? {
                  ...person,
                  ownership: Number(action.value),
                }
              : person,
          ),
        }
      return next
    }
    case 'set-package':
      return {
        ...state,
        package: action.value,
        dirty: true,
      }
    case 'set-starting-package':
      return {
        ...state,
        startingPackage: action.value,
        dirty: true,
      }
    case 'set-section':
      return {
        ...state,
        sections: {
          ...state.sections,
          [action.section]: action.value,
        },
        dirty: true,
      }
    case 'resolve-attention':
      return {
        ...state,
        pendingAttention: state.pendingAttention.filter((entry) => entry.section !== action.section),
        dirty: true,
      }
    case 'apply-change': {
      const changed = appReducer(state, {
        type: 'set',
        key: action.dataKey,
        value: action.value,
      })
      const sections = {
        ...changed.sections,
      }
      let pendingAttention = [...changed.pendingAttention]
      for (const impact of impactsForChange(action.change)) {
        if (impact.section === 'review') {
          sections.review = {
            ...sections.review,
            status: 'locked',
          }
          continue
        }
        if (
          impact.newQuestion &&
          !pendingAttention.some((entry) => entry.section === impact.section && entry.question === impact.newQuestion)
        ) {
          pendingAttention = [
            ...pendingAttention,
            {
              section: impact.section,
              question: impact.newQuestion,
            },
          ]
        }
        const reason = impact.newQuestion
          ? '1 new question'
          : impact.effect === 'redo'
            ? 'Review this change'
            : 'Re-confirm saved answers'
        sections[impact.section] = {
          ...sections[impact.section],
          status: 'needs_attention',
          reason,
        }
      }
      return {
        ...changed,
        sections,
        pendingAttention,
      }
    }
    case 'set-submitted':
      return {
        ...state,
        submitted: {
          at: action.at,
        },
      }
    case 'mark-saved':
      return {
        ...state,
        dirty: false,
        lastSavedAt: action.at,
      }
    case 'replace':
      return action.state
    case 'apply-preset':
      return createDemoPreset(action.preset)
    case 'set-submit-fail-next':
      return {
        ...state,
        submitFailNext: action.value,
      }
    case 'set-idv-result':
      return {
        ...state,
        idvResult: action.value,
      }
  }
}
export const STATE_KEY = 'dco-demo-state-v7'
const loadState = (initial: DemoState): DemoState => {
  try {
    const raw = sessionStorage.getItem(STATE_KEY)
    if (!raw) return initial
    const saved = JSON.parse(raw) as Partial<DemoState>
    const data = {
      ...initial.data,
      ...(saved.data ?? {}),
    }
    if (typeof data.industry === 'string') data.industry = restoreIndustry(data.industry)
    data.activities = activitiesOf(data)
    if (saved.data?.lucAdded === undefined && saved.sections?.people && saved.sections.people.status !== 'not_started')
      data.lucAdded = true
    return {
      ...initial,
      ...saved,
      data,
      sections: {
        ...initial.sections,
        ...(saved.sections ?? {}),
      },
      people: saved.people ?? initial.people,
      pendingAttention: saved.pendingAttention ?? initial.pendingAttention,
      dirty: false,
    }
  } catch {
    return initial
  }
}
interface AppContextValue {
  state: DemoState
  dateLanguage: 'en' | 'fr'
  toggleDateLanguage: () => void
  set: (key: string, value: unknown) => void
  setPackage: (value: PackageId) => void
  setStartingPackage: (value: PackageId) => void
  setSection: (section: SectionId, value: SectionState) => void
  resolveAttention: (section: SectionId) => void
  applyChange: (change: ChangeId, dataKey: string, value: unknown) => void
  markSubmitted: () => void
  applyPreset: (preset: DemoPreset) => void
  go: (
    route: string,
    variant?: string,
    options?: {
      prototypeJump?: boolean
      returnTo?: string
    },
  ) => void
  saveExit: () => void
  markSaved: () => void
  discardChanges: () => void
  reset: () => void
  overlay: Overlay
  setOverlay: (overlay: Overlay) => void
  showToast: (message: string) => void
  setSubmitFailNext: (value: boolean) => void
  setIdvResult: (value: IdvResult, signer?: boolean) => void
  /** Changes whenever state is replaced wholesale (preset, reset, discard), so motion can render those silently. */
  presetEpoch: number
}
const AppContext = createContext<AppContextValue | null>(null)
const savedTime = () =>
  new Date().toLocaleTimeString('en-CA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
export function AppStateProvider(inputProps: { children: ViewContent }) {
  const [state, dispatch] = useReducer(appReducer, freshState(), loadState)
  const stateRef = useRef(state())
  const checkpoint = useRef<DemoState>(state())
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [presetEpoch, setPresetEpoch] = useState(0)
  const navigate = useNavigate()
  const [datePreview, setDatePreview] = useState<'en' | 'fr' | undefined>(() => {
    try {
      const saved = sessionStorage.getItem('ao-date-language')
      return saved === 'en' || saved === 'fr' ? saved : undefined
    } catch {
      return undefined
    }
  })
  const dateLanguage = () => datePreview() ?? state().language
  useEffect(
    () => {
      stateRef.current = state()
      sessionStorage.setItem(STATE_KEY, JSON.stringify(state()))
    },
    () => [state()],
  )
  const update = (action: AppAction) => {
    stateRef.current = appReducer(stateRef.current, action)
    dispatch(action)
  }
  const set = (key: string, value: unknown) =>
    update({
      type: 'set',
      key,
      value,
    })
  const setPackage = (value: PackageId) =>
    update({
      type: 'set-package',
      value,
    })
  const setStartingPackage = (value: PackageId) =>
    update({
      type: 'set-starting-package',
      value,
    })
  const setSection = (section: SectionId, value: SectionState) =>
    update({
      type: 'set-section',
      section,
      value,
    })
  const resolveAttention = (section: SectionId) =>
    update({
      type: 'resolve-attention',
      section,
    })
  const applyChange = (change: ChangeId, dataKey: string, value: unknown) =>
    update({
      type: 'apply-change',
      change,
      dataKey,
      value,
    })
  const markSubmitted = () =>
    update({
      type: 'set-submitted',
      at: new Date().toISOString(),
    })
  const applyPreset = (preset: DemoPreset) => {
    identityProvider.reset()
    checkpoint.current = createDemoPreset(preset)
    setPresetEpoch((epoch) => epoch + 1)
    update({
      type: 'apply-preset',
      preset,
    })
  }
  const markSaved = () => {
    update({
      type: 'mark-saved',
      at: savedTime(),
    })
    checkpoint.current = stateRef.current
  }
  useEffect(
    () => {
      const autosave = (event: FocusEvent) => {
        const target = event.target
        if (!(
          target instanceof HTMLInputElement ||
          target instanceof HTMLSelectElement ||
          target instanceof HTMLTextAreaElement
        ))
          return
        if (
          target.disabled ||
          ((target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) && target.readOnly) ||
          !target.checkValidity()
        )
          return
        markSaved()
      }
      document.addEventListener('focusout', autosave)
      return () => document.removeEventListener('focusout', autosave)
    },
    () => [markSaved],
  )
  const discardChanges = () => {
    setPresetEpoch((epoch) => epoch + 1)
    update({
      type: 'replace',
      state: {
        ...checkpoint.current,
        dirty: false,
      },
    })
  }
  const go = (
    route: string,
    variant = 'default',
    options: {
      prototypeJump?: boolean
      returnTo?: string
    } = {},
  ) => {
    markSaved()
    setOverlay(null)
    const clean = new URLSearchParams(window.location.hash.split('?')[1]).get('clean') === '1'
    navigate(`/${route}?v=${variant}${clean ? '&clean=1' : ''}`, {
      state: options.prototypeJump
        ? {
            prototypeJump: true,
          }
        : {
            inApp: true,
            ...(options.returnTo
              ? {
                  returnTo: options.returnTo,
                }
              : {}),
          },
    })
    window.scrollTo(0, 0)
  }

  // Progress saves automatically, so leaving never asks about unsaved changes. It confirms the save instead.
  const saveExit = () => go('12-2-application-saved')
  const reset = () => {
    const next = freshState()
    identityProvider.reset()
    sessionStorage.removeItem(STATE_KEY)
    checkpoint.current = next
    setPresetEpoch((epoch) => epoch + 1)
    update({
      type: 'replace',
      state: next,
    })
    setOverlay(null)
    navigate('/02-0-start?v=default')
  }
  const showToast = (message: string) => {
    toast(message, {
      id: 'prototype-toast',
      duration: 3200,
    })
  }
  const setSubmitFailNext = (value: boolean) =>
    update({
      type: 'set-submit-fail-next',
      value,
    })
  const setIdvResult = (value: IdvResult, signer = false) => {
    const outcome =
      value === 'assisted'
        ? 'assisted'
        : value === 'verified'
          ? 'passed'
          : value === 'retry' || value === 'failed'
            ? 'failed'
            : 'in_progress'
    identityProvider.setOutcome(signer ? 'luc' : 'marie', outcome)
    set(signer ? 'signerBranchVerification' : 'branchVerification', value === 'assisted')
    if (signer) return
    update({
      type: 'set-idv-result',
      value,
    })
  }
  const value = {
    get state() {
      return state()
    },
    get dateLanguage() {
      return dateLanguage()
    },
    toggleDateLanguage() {
      const next = dateLanguage() === 'en' ? 'fr' : 'en'
      setDatePreview(next)
      try {
        sessionStorage.setItem('ao-date-language', next)
      } catch {
        // Keep the current preview usable when storage is unavailable.
      }
      showToast(
        next === 'fr'
          ? 'French date format (DD/MM/YYYY). Prototype text remains in English.'
          : 'English date format (MM/DD/YYYY).',
      )
    },
    set,
    setPackage,
    setStartingPackage,
    setSection,
    resolveAttention,
    applyChange,
    markSubmitted,
    applyPreset,
    go,
    saveExit,
    markSaved,
    discardChanges,
    reset,
    get overlay() {
      return overlay()
    },
    setOverlay,
    showToast,
    setSubmitFailNext,
    setIdvResult,
    get presetEpoch() {
      return presetEpoch()
    },
  }
  return <AppContext value={value}>{inputProps.children}</AppContext>
}
export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppStateProvider')
  return context
}
export const text = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback)
export const bool = (value: unknown) => value === true
export const array = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
export const boolArray = (value: unknown, length: number): boolean[] =>
  Array.isArray(value)
    ? Array.from(
        {
          length,
        },
        (_, index) => value[index] === true,
      )
    : Array.from(
        {
          length,
        },
        () => false,
      )
export function runStateModelChecks() {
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
  checks.forEach(([name, passed]) => console.assert(passed, `DCO state check failed: ${name}`))
  const passed = checks.every(([, result]) => result)
  if (passed) console.info(`DCO state checks: ${checks.length} passed`)
  return passed
}
if (import.meta.env.DEV) runStateModelChecks()
