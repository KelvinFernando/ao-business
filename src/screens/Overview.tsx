import { Home } from 'lucide-react'
import { Alert, Button, Card, LinkButton, StatusIcon } from '../components/ui'
import { statusWord } from '../components/status'
import { applicationSectionOrder, BEFORE_LABEL, routeForSection, sectionConfigs, type ApplicationSectionId } from '../flow/sections'
import { chosenPackage, hasReturningNotice, isSectionAvailable, nextAction, ownershipTotal, sectionStatus, text, useApp, type AppModel, type DemoState, type SectionState, type Status } from '../state/AppState'
import { PACKAGE_PRICES } from '../config/placeholders'
import { PageHeader } from './shared'

/* SCREENS 9–11 — Application Overview. Answers “What have I completed and what’s ahead?”
   Shows About you as complete, then the remaining sections in order.
   No “Who needs to act”. Sections not yet started show a rough time (“About N min”) in the subtitle. */

const rowDetail = (section: ApplicationSectionId, state: SectionState) => {
  if (state.status === 'complete' || state.status === 'not_started' || state.status === 'locked') return undefined
  if (section === 'you_id' && state.status === 'in_progress') return 'Identity check not started'
  if (state.reason) return state.reason
  if (state.progress) return `Part ${Math.min(state.progress.done + 1, state.progress.total)} of ${state.progress.total}`
  return undefined
}

const actionVerb = (status: Status) => status === 'needs_attention' ? 'Fix' : status === 'in_progress' ? 'Continue' : 'Start'

/* Primary button label for the next section. An explicit map, so proper nouns like “ID” keep their case
   and every label reads as a sentence (copy-framing 2(d)). */
const nextLabels: Record<ApplicationSectionId, Record<'not_started' | 'in_progress' | 'needs_attention', string>> = {
  business: { not_started: 'Start business information', in_progress: 'Continue business information', needs_attention: 'Fix business information' },
  package: { not_started: 'Start package and services', in_progress: 'Continue package and services', needs_attention: 'Fix package and services' },
  people: { not_started: 'Start owners and signers', in_progress: 'Continue owners and signers', needs_attention: 'Fix ownership' },
  you_id: { not_started: 'Start your details and ID check', in_progress: 'Continue your ID check', needs_attention: 'Fix your ID check' },
  tax: { not_started: 'Start tax and declarations', in_progress: 'Continue tax and declarations', needs_attention: 'Answer the new question' },
}
const nextLabel = (section: ApplicationSectionId, status: Status) => nextLabels[section][status === 'needs_attention' ? 'needs_attention' : status === 'in_progress' ? 'in_progress' : 'not_started']

/* The 04-5 documents step asks a Quebec corporation for 3 documents. */
const BUSINESS_DOCUMENT_COUNT = 3

/* One-line answer summary for a complete row. */
const completeSummary = (model: DemoState, section: ApplicationSectionId) => {
  if (section === 'business') {
    const place = [text(model.data.city), text(model.data.province)].filter(Boolean).join(', ')
    return [text(model.data.structure), place, `${BUSINESS_DOCUMENT_COUNT} documents`].filter(Boolean).join(' · ')
  }
  if (section === 'package') {
    const id = chosenPackage(model)
    const name = id === 'hybrid' ? 'Hybrid Package' : id === 'premium' ? 'Premium Package' : 'Digital Package'
    return `${name} · ${PACKAGE_PRICES[id]} a month`
  }
  return undefined
}

/* The next row states its problem as a sentence. */
const attentionReason = (model: AppModel, section: ApplicationSectionId, reason?: string) => {
  if (section !== 'people') return reason
  const total = ownershipTotal(model)
  if (total < 100) return `${100 - total}% of ownership isn’t assigned`
  if (total > 100) return `Ownership is ${total - 100}% over 100%`
  return reason
}

function SectionRow({ title, status, detail, action, edit, note, alert = false, waitingOn, ready = false, gate = false }: { title: string; status: Status; detail?: string; action?: { label: string; onClick: () => void; primary: boolean }; edit?: () => void; note?: string; alert?: boolean; waitingOn?: string[]; ready?: boolean; gate?: boolean }) {
  // A ready Review and sign row has nothing done yet, so it keeps the empty glyph and says “Ready”.
  const icon: Status = status === 'locked' || (ready && status === 'complete') ? 'not_started' : status
  return <li className={`overview-row status-${status} ${action?.primary ? 'is-next' : ''} ${note ? 'has-note' : ''}`}>
    <StatusIcon status={icon}/>
    <div className="overview-row-copy"><h3>{title}</h3><p className={`small ${alert ? 'overview-row-reason' : 'muted'}`}>{statusWord(status, { waitingOn, ready, gate })}{detail ? ` · ${detail}` : ''}</p></div>
    {action && <Button variant={action.primary ? 'primary' : 'secondary'} onClick={action.onClick}>{action.label}</Button>}
    {!action && edit && <LinkButton className="overview-row-edit" aria-label={`Edit ${title}`} onClick={edit}>Edit</LinkButton>}
    {note && <p className="small muted overview-row-note">{note}</p>}
  </li>
}

export function OverviewScreen() {
  const { state, go, setSection } = useApp()
  const next = nextAction(state)
  const firstName = text(state.data.firstName, 'Marie')
  const statuses = applicationSectionOrder.map((section) => ({ section, state: sectionStatus(state, section) }))
  const remaining = statuses.filter((item) => item.state.status !== 'complete').length
  const returning = hasReturningNotice(state)
  const review = sectionStatus(state, 'review')

  const openSection = (section: ApplicationSectionId) => {
    if (!isSectionAvailable(state, section)) return
    const current = sectionStatus(state, section)
    if (current.status === 'not_started') setSection(section, { status: 'in_progress', progress: { done: 0, total: sectionConfigs[section].parts.length } })
    go(routeForSection(state, section))
  }

  const kickoff = next !== 'before' && remaining === applicationSectionOrder.length
  const lead = next === 'before'
    ? 'Finish About you to start the rest of your application.'
    : remaining === 0
      ? 'Every section is complete. Check your answers, then sign.'
      : kickoff
        ? 'You’ve finished About you. Here’s what’s left, in order. Your progress saves as you go.'
        : 'Pick up where you left off. Your progress saves as you go.'

  return <>
    <PageHeader eyebrow="Application overview" eyebrowIcon={<Home size={20} aria-hidden="true"/>} title={returning ? `Welcome back, ${firstName}` : 'Your application'} lead={lead}/>
    {returning && <div aria-live="polite"><Alert title="Since you were last here">We confirmed Boulangerie Laval inc. with the Quebec business registry. Nothing else changed.</Alert></div>}
    <Card className="overview-list-card" aria-labelledby="overview-list-title">
      <div className="overview-list-heading"><h2 id="overview-list-title">Your application</h2><p className="small muted">Sections open in order</p></div>
      <ol className="overview-list">
        <SectionRow title={BEFORE_LABEL} status={sectionStatus(state, 'before').status === 'complete' ? 'complete' : 'in_progress'} action={next === 'before' ? { label: 'Finish About you', onClick: () => go('02-5-about-you'), primary: true } : undefined}/>
        {statuses.map(({ section, state: current }) => {
          const available = isSectionAvailable(state, section)
          const isNext = next === section
          const label = sectionConfigs[section].label
          const attention = isNext && current.status === 'needs_attention'
          const detail = !available || current.status === 'not_started'
            ? `About ${sectionConfigs[section].minutes} min`
            : current.status === 'complete'
              ? completeSummary(state, section)
              : attention ? attentionReason(state, section, current.reason) : rowDetail(section, current)
          return <SectionRow key={section} title={label} status={available ? current.status : 'locked'} detail={detail} alert={attention} waitingOn={current.waitingOn}
            action={isNext ? { label: nextLabel(section, current.status), onClick: () => openSection(section), primary: true }
              : available && current.status !== 'complete' ? { label: actionVerb(current.status), onClick: () => openSection(section), primary: false } : undefined}
            edit={available && current.status === 'complete' ? () => openSection(section) : undefined}
            note={isNext && kickoff ? 'You can come back to this page any time. Select Application overview at the top of the list.' : undefined}/>
        })}
        <SectionRow title="Review and sign" status={review.status} ready={review.status === 'complete'} gate action={next === 'review' ? { label: 'Review and sign', onClick: () => go('09-1-review'), primary: true } : undefined}/>
      </ol>
    </Card>
  </>
}
