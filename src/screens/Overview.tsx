import { Home } from 'lucide-react'
import { Alert, Button, Card, StatusIcon } from '../components/ui'
import { applicationSectionOrder, BEFORE_LABEL, routeForSection, sectionConfigs, type ApplicationSectionId } from '../flow/sections'
import { hasReturningNotice, isSectionAvailable, nextAction, sectionStatus, text, useApp, type SectionState, type Status } from '../state/AppState'
import { PageHeader } from './shared'

/* SCREENS 9–11 — Application Overview. Answers “What have I completed and what’s ahead?”
   Shows About you as complete, then the remaining sections in order.
   No “Who needs to act”. Sections not yet open show a rough time (“About N min”). */

const statusWord = (status: Status) => status === 'complete' ? 'Complete' : status === 'in_progress' ? 'In progress' : status === 'needs_attention' ? 'Needs attention' : status === 'waiting' ? 'Waiting' : status === 'locked' ? 'Not started' : 'Not started'

const rowDetail = (section: ApplicationSectionId, state: SectionState) => {
  if (state.status === 'complete' || state.status === 'not_started' || state.status === 'locked') return undefined
  if (section === 'you_id' && state.status === 'in_progress') return 'Identity check not started'
  if (state.reason) return state.reason
  if (state.progress) return `Part ${Math.min(state.progress.done + 1, state.progress.total)} of ${state.progress.total}`
  return undefined
}

const actionVerb = (status: Status) => status === 'needs_attention' ? 'Fix' : status === 'in_progress' ? 'Continue' : 'Start'

function SectionRow({ title, status, detail, action, note, meta }: { title: string; status: Status; detail?: string; action?: { label: string; onClick: () => void; primary: boolean }; note?: string; meta?: string }) {
  return <li className={`overview-row status-${status} ${action?.primary ? 'is-next' : ''} ${note ? 'has-note' : ''}`}>
    <StatusIcon status={status === 'locked' ? 'not_started' : status}/>
    <div className="overview-row-copy"><h3>{title}</h3><p className="small muted">{statusWord(status)}{detail ? ` · ${detail}` : ''}</p></div>
    {action ? <Button variant={action.primary ? 'primary' : 'secondary'} onClick={action.onClick}>{action.label}</Button> : meta && <span className="small muted overview-row-meta">{meta}</span>}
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
    <Card className="overview-list-card">
      <ol className="overview-list">
        <SectionRow title={BEFORE_LABEL} status={sectionStatus(state, 'before').status === 'complete' ? 'complete' : 'in_progress'} action={next === 'before' ? { label: 'Finish About you', onClick: () => go('02-5-about-you'), primary: true } : undefined}/>
        {statuses.map(({ section, state: current }) => {
          const available = isSectionAvailable(state, section)
          const isNext = next === section
          const label = sectionConfigs[section].label
          return <SectionRow key={section} title={label} status={available ? current.status : 'locked'} detail={available ? rowDetail(section, current) : undefined}
            action={isNext ? { label: `${actionVerb(current.status)} ${label.toLowerCase()}`, onClick: () => openSection(section), primary: true }
              : available && current.status !== 'complete' ? { label: actionVerb(current.status), onClick: () => openSection(section), primary: false } : undefined}
            meta={!available ? `About ${sectionConfigs[section].minutes} min` : undefined}
            note={isNext && kickoff ? 'You can come back to this page any time. Select Application overview at the top of the list.' : undefined}/>
        })}
        <SectionRow title="Review and sign" status={review.status === 'complete' ? 'not_started' : 'locked'} action={next === 'review' ? { label: 'Review and sign', onClick: () => go('09-1-review'), primary: true } : undefined}/>
      </ol>
    </Card>
  </>
}
