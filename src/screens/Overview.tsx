import { Home } from '@lucide/solid'
import { Alert, Button, Card, EditLink, LinkButton, StatusIcon } from '../components/ui'
import { statusWord } from '../components/status'
import {
  applicationSectionOrder,
  BEFORE_LABEL,
  REVIEW_LABEL,
  routeForSection,
  sectionConfigs,
  type ApplicationSectionId,
} from '../flow/sections'
import { documentsFor } from '../flow/documents'
import {
  hasReturningNotice,
  isSectionAvailable,
  nextAction,
  ownershipTotal,
  sectionStatus,
  text,
  useApp,
  type AppModel,
  type DemoState,
  type SectionState,
  type Status,
} from '../state/AppState'
import { PageHeader } from './shared'

/* SCREENS 9–11 — Application Overview. Answers “What have I completed and what’s ahead?”
   One card lists every section in order, About you first. Package is out of the flow (P14).
   Sections not yet started or locked show a rough time (“About N minutes”). */

const rowDetail = (section: ApplicationSectionId, state: SectionState) => {
  if (state.status === 'complete' || state.status === 'not_started' || state.status === 'locked') return undefined
  if (section === 'you_id' && state.status === 'in_progress') return 'Identity check not started'
  if (state.reason) return state.reason
  if (state.progress)
    return `Part ${Math.min(state.progress.done + 1, state.progress.total)} of ${state.progress.total}`
  return undefined
}
const actionVerb = (status: Status) =>
  status === 'needs_attention' ? 'Fix' : status === 'in_progress' ? 'Continue' : 'Start'

/* Primary button label for the next section. An explicit map, so proper nouns like “ID” keep their case
   and every label reads as a sentence (copy-framing 2(d)). */
const nextLabels: Record<ApplicationSectionId, Record<'not_started' | 'in_progress' | 'needs_attention', string>> = {
  business: {
    not_started: 'Start business details',
    in_progress: 'Continue business details',
    needs_attention: 'Fix business details',
  },
  package: {
    not_started: 'Start package and services',
    in_progress: 'Continue package and services',
    needs_attention: 'Fix package and services',
  },
  people: {
    not_started: 'Start owners and signers',
    in_progress: 'Continue owners and signers',
    needs_attention: 'Fix ownership in Owners and signers',
  },
  you_id: {
    not_started: 'Start your details and ID check',
    in_progress: 'Continue your ID check',
    needs_attention: 'Fix your ID check',
  },
  tax: {
    not_started: 'Start declarations',
    in_progress: 'Continue declarations',
    needs_attention: 'Answer the new question',
  },
}
const nextLabel = (section: ApplicationSectionId, status: Status) =>
  nextLabels[section][
    status === 'needs_attention' ? 'needs_attention' : status === 'in_progress' ? 'in_progress' : 'not_started'
  ]
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six']
const SECTION_COUNT = applicationSectionOrder.length

/* One-line answer summary for a complete row. */
const completeSummary = (model: DemoState, section: ApplicationSectionId) => {
  if (section === 'business') {
    const place = [text(model.data.city), text(model.data.province)].filter(Boolean).join(', ')
    return [text(model.data.structure), place, `${documentsFor(text(model.data.structure)).length} documents`]
      .filter(Boolean)
      .join(' · ')
  }
  return undefined
}

/* The next row states its problem as a sentence. */
const attentionReason = (model: AppModel, section: ApplicationSectionId, reason?: string) => {
  if (section !== 'people') return reason
  const total = ownershipTotal(model)
  if (total < 100) return `${100 - total}% of the business isn’t assigned to anyone. It must add up to 100%.`
  if (total > 100) return `Ownership is ${total - 100}% over 100%`
  return reason
}
function SectionRow(inputProps: {
  title: string
  status: Status
  detail?: string
  action?: {
    label: string
    onClick: () => void
    primary: boolean
  }
  edit?: () => void
  note?: string
  alert?: boolean
  waitingOn?: string[]
  ready?: boolean
  gate?: boolean
  remind?: () => void
}) {
  // A ready Review and submit row draws the shared “Ready” glyph (StatusIcon ready), the same as the rail (CD-19).
  const icon: () => Status = () => (inputProps.status === 'locked' ? 'not_started' : inputProps.status)
  return (
    <li
      class={`overview-row status-${inputProps.status} ${inputProps.action?.primary ? 'is-next' : ''} ${inputProps.note ? 'has-note' : ''}`}
    >
      <StatusIcon status={icon()} ready={inputProps.ready ?? false} />
      <div class="overview-row-copy">
        <h3>{inputProps.title}</h3>
        <p class={`small ${(inputProps.alert ?? false) ? 'overview-row-reason' : 'muted'}`}>
          {statusWord(inputProps.status, {
            waitingOn: inputProps.waitingOn,
            ready: inputProps.ready ?? false,
            gate: inputProps.gate ?? false,
          })}
          {inputProps.detail ? ` · ${inputProps.detail}` : ''}
        </p>
      </div>
      {inputProps.action && (
        <Button variant={inputProps.action.primary ? 'primary' : 'secondary'} onClick={inputProps.action.onClick}>
          {inputProps.action.label}
        </Button>
      )}
      {!inputProps.action && inputProps.remind && (
        <LinkButton class="overview-row-edit" onClick={inputProps.remind}>
          Send a reminder
        </LinkButton>
      )}
      {!inputProps.action && !inputProps.remind && inputProps.edit && (
        <EditLink class="overview-row-edit" aria-label={`Edit ${inputProps.title}`} onClick={inputProps.edit} />
      )}
      {inputProps.note && <p class="small muted overview-row-note">{inputProps.note}</p>}
    </li>
  )
}
export function OverviewScreen() {
  const _App = useApp()
  const { go, setSection, showToast } = _App
  const next = () => nextAction(_App.state)
  const firstName = () => text(_App.state.data.firstName, 'Marie')
  const statuses = () =>
    applicationSectionOrder.map((section) => ({
      section,
      state: sectionStatus(_App.state, section),
    }))
  const remaining = () => statuses().filter((item) => item.state.status !== 'complete').length
  const returning = () => hasReturningNotice(_App.state)
  const review = () => sectionStatus(_App.state, 'review')
  const beforeDone = () => sectionStatus(_App.state, 'before').status === 'complete'
  const countWord = NUMBER_WORDS[SECTION_COUNT] ?? String(SECTION_COUNT)
  const openSection = (section: ApplicationSectionId) => {
    if (!isSectionAvailable(_App.state, section)) return
    const current = sectionStatus(_App.state, section)
    if (current.status === 'not_started')
      setSection(section, {
        status: 'in_progress',
        progress: {
          done: 0,
          total: sectionConfigs[section].parts.length,
        },
      })
    go(routeForSection(_App.state, section))
  }
  const kickoff = () => next() !== 'before' && remaining() === SECTION_COUNT
  const lead = () =>
    next() === 'before'
      ? `Finish ${BEFORE_LABEL} to start the rest of your application.`
      : remaining() === 0
        ? `All ${countWord} sections are complete. Check your answers and sign when you’re ready.`
        : kickoff()
          ? 'You’ve finished About you. Here’s what’s left, in order. Your progress saves as you go.'
          : 'Pick up where you left off. Your progress saves as you go.'
  const rows = () =>
    statuses().map(({ section, state: current }) => {
      const available = isSectionAvailable(_App.state, section)
      const isNext = next() === section
      const label = sectionConfigs[section].label
      const attention = isNext && current.status === 'needs_attention'
      const detail =
        !available || current.status === 'not_started'
          ? `About ${sectionConfigs[section].minutes} minutes`
          : current.status === 'complete'
            ? completeSummary(_App.state, section)
            : attention
              ? attentionReason(_App.state, section, current.reason)
              : rowDetail(section, current)
      const waiting = current.status === 'waiting' && (current.waitingOn?.length ?? 0) > 0
      return (
        <SectionRow
          title={label}
          status={available ? current.status : 'locked'}
          detail={detail}
          alert={attention}
          waitingOn={current.waitingOn}
          action={
            isNext
              ? {
                  label: nextLabel(section, current.status),
                  onClick: () => openSection(section),
                  primary: true,
                }
              : available && current.status !== 'complete' && !waiting
                ? {
                    label: actionVerb(current.status),
                    onClick: () => openSection(section),
                    primary: false,
                  }
                : undefined
          }
          edit={available && current.status === 'complete' ? () => openSection(section) : undefined}
          remind={waiting ? () => showToast(`Reminder sent to ${current.waitingOn?.[0]}`) : undefined}
        />
      )
    })
  const beforeRow = (
    <SectionRow
      title={BEFORE_LABEL}
      status={beforeDone() ? 'complete' : 'in_progress'}
      action={
        next() === 'before'
          ? {
              label: `Finish ${BEFORE_LABEL}`,
              onClick: () => go('02-5-about-you'),
              primary: true,
            }
          : undefined
      }
      edit={
        beforeDone()
          ? () =>
              go('02-5-about-you', 'edit', {
                returnTo: '01-0-overview',
              })
          : undefined
      }
    />
  )
  const reviewRow = (
    <SectionRow
      title={REVIEW_LABEL}
      status={review().status}
      ready={review().status === 'complete'}
      gate
      action={
        next() === 'review'
          ? {
              label: REVIEW_LABEL,
              onClick: () => go('09-1-review'),
              primary: true,
            }
          : undefined
      }
    />
  )
  return (
    <>
      <PageHeader
        eyebrow="Application overview"
        eyebrowIcon={<Home size={20} aria-hidden="true" />}
        title={returning() ? `Welcome back, ${firstName()}` : 'Your application'}
        lead={lead()}
      />
      {returning() && (
        <div aria-live="polite">
          <Alert title="Since you were last here">
            We confirmed Boulangerie Laval inc. with the Quebec business registry. Nothing else changed.
          </Alert>
        </div>
      )}
      <Card class="overview-list-card" aria-labelledby="overview-list-title">
        <div class="overview-list-heading">
          <h2 id="overview-list-title">Your application</h2>
          <p class="small muted">Sections open in order</p>
        </div>
        <ol class="overview-list">
          {beforeRow}
          {rows()}
          {reviewRow}
        </ol>
      </Card>
    </>
  )
}
