import { useEffect, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode, type TransitionEvent } from 'react'
import { Check, ChevronDown, ChevronLeft, CircleCheck, CircleHelp, Home, Phone } from 'lucide-react'
import { useLocation, useNavigationType } from 'react-router-dom'
import logo from '../assets/nbc-logo.svg'
import { type ScreenDef } from '../flow/registry'
import { applicationSectionOrder, BEFORE_LABEL, beforeYouApplyParts, partForScreen, REVIEW_LABEL, REVIEW_LOCKED_REASON, routeForSection, sectionConfigs, sectionForScreen, type ApplicationSectionId } from '../flow/sections'
import { isSectionAvailable, sectionStatus, text, useApp, type SectionState, type Status } from '../state/AppState'
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/react/accordion'
import { Button as UiButton } from '@ui-sdk/react/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip'
import { Button, DialogButton, LinkButton, Modal, RailItem, StatusIcon, StatusLine } from '../components/ui'
import { statusWord } from '../components/status'
import { ADVISOR_HOURS, APPLICATION_KEPT_DAYS } from '../config/placeholders'
import { celebrate, glideColumn, motionMs, postCompletion, reducedMotion } from './motion'

const signerLabels = ['Consent','Confirm your details','Verify your identity','Review and sign']
const signerRoutes = ['11-4-signer-consent','11-5-signer-personal-info','11-6-signer-identity','11-7-signer-agreement']

function Header({ save, language, bordered = true }: { save: boolean; language: boolean; bordered?: boolean }) {
  const { setOverlay, saveExit, go, showToast } = useApp()
  const french = () => showToast('French version not included in this prototype')
  return <header className={`site-header ${bordered ? 'bordered' : ''}`}>
    <a className="brand" href="#/02-0-start?v=default" aria-label="National Bank prototype home" onClick={(event) => { event.preventDefault(); go('02-0-start') }}><img src={logo} alt="National Bank"/></a>
    <div className="header-actions"><div className="help-group"><Phone size={18}/><LinkButton className="help-link" onClick={() => setOverlay('help')}><CircleHelp size={24} className="help-link-icon" aria-hidden="true"/><span className="help-link-text">Need help with a step?</span></LinkButton><a className="phone-link" href="tel:+1888XXXXXXX">1 888 XXX-XXXX</a></div>{language && <><span className="vertical-divider"/><UiButton className="language-button" lang="fr" onClick={french}>Français</UiButton></>}{save && <><span className="vertical-divider"/><LinkButton className="save-header" onClick={saveExit}>Save and finish later</LinkButton></>}</div>
  </header>
}

function CancelApplication() {
  const { reset } = useApp()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return <>
    <LinkButton onClick={() => setOpen(true)}>Cancel application</LinkButton>
    {open && <Modal title="Cancel application?" onClose={close} footer={<>
      <DialogButton variant="secondary" onClick={close}>Keep application</DialogButton>
      <DialogButton onClick={reset}>Cancel application</DialogButton>
    </>}>
      <p>This will cancel your application and clear your saved progress.</p>
    </Modal>}
  </>
}

function Footer() {
  const { showToast } = useApp()
  return <footer className="site-footer"><nav className="footer-links" aria-label="Legal"><a href="about:blank" target="_blank" rel="noopener">Terms of use</a><a href="about:blank" target="_blank" rel="noopener">Privacy</a><a href="about:blank" target="_blank" rel="noopener">Security</a><a href="about:blank" target="_blank" rel="noopener">Accessibility</a><LinkButton lang="fr" data-agent-hidden onClick={() => showToast('French version not included in this prototype')}>Français</LinkButton></nav><span className="copyright">© National Bank of Canada. All rights reserved.</span></footer>
}

function SignerStepper({ current }: { current: number }) {
  const { go } = useApp()
  return <div><p className="step-count">Step {current} of 4</p><nav aria-label="Signer steps"><ol className="step-list">{signerLabels.map((label,index) => {
    const number = index + 1
    const done = number < current
    const active = number === current
    return <li className="step-item" key={label}><div className="step-indicator-col"><span className={`step-indicator ${done ? 'done' : active ? 'current' : ''}`}>{done && <Check size={16}/>}</span>{index < signerLabels.length-1 && <span className={`step-connector ${done ? 'done' : ''}`}/>}</div><div className={`step-label ${done ? 'done' : active ? 'current' : ''}`} aria-current={active ? 'step' : undefined}>{done ? <a href={`#/${signerRoutes[index]}`} onClick={(event) => {event.preventDefault();go(signerRoutes[index])}}>{label}</a> : label}</div></li>
  })}</ol></nav></div>
}

/* Rail tooltips show only while the rail is folded, where they stand in for the hidden labels. They name the control,
   so the trigger carries no aria-label of its own. */
function RailTip({ text, enabled, children }: { text: string; enabled: boolean; children: ReactElement }) {
  if (!enabled) return children
  /* 500ms before the first tip; once one is open, the library opens siblings at once ([data-instant], no fade). */
  return <Tooltip delay={500} type="label"><TooltipTrigger render={children}/><TooltipContent side="right" sideOffset={8} className="tip">{text}</TooltipContent></Tooltip>
}

/* Same words the rail's status line shows, so a spine tooltip reads like the folded label. */
const entryStatusWord = (entry: RailEntry) => statusWord(entry.status, { waitingOn: entry.waitingOn, ready: entry.ready, gate: entry.key === 'review' })

/* Review and submit is two steps; they show as rail sub-steps (no separate progress bar). 09-2 edits live in their own sections. */
const reviewSubsteps = [
  { label: 'Review your answers', routes: ['09-1-review', '09-3-review-dependency'] },
  { label: 'Sign and submit', routes: ['09-6-agreement', '09-5-submit-failed'] },
]

interface RailEntry { key: string; label: string; status: Status; reason?: string; waitingOn?: string[]; current: boolean; onClick?: () => void; substeps: { label: string; current: boolean }[]; ready?: boolean }

function useRailEntries(screen: ScreenDef): RailEntry[] {
  const { go, state, setSection } = useApp()
  const location = useLocation()
  const currentSection = sectionForScreen(screen.id)
  const currentPart = partForScreen(screen.id, currentSection)
  const before = sectionStatus(state, 'before')
  const beforeStatus: Status = before.status === 'complete' ? 'complete' : 'in_progress'
  const review = sectionStatus(state, 'review')
  const openAboutYou = () => {
    const returnTo = screen.id === '02-5-about-you'
      ? ((location.state as { returnTo?: string } | null)?.returnTo ?? '01-0-overview')
      : screen.id
    go('02-5-about-you', 'edit', { returnTo })
  }
  const openSection = (section: ApplicationSectionId) => {
    if (!isSectionAvailable(state, section)) return
    const route = routeForSection(state, section)
    if (state.sections[section].status === 'not_started') setSection(section, { status: 'in_progress', progress: { done: 0, total: sectionConfigs[section].parts.length } })
    go(route)
  }
  const reasonFor = (section: ApplicationSectionId, current: SectionState) => {
    if (current.status === 'in_progress' && currentSection === section && currentPart) return `part ${currentPart} of ${sectionConfigs[section].parts.length}`
    if (current.status === 'complete') return undefined
    return current.reason
  }
  return [
    {
      key: 'before',
      label: BEFORE_LABEL,
      status: beforeStatus,
      reason: currentSection === 'before' && beforeStatus !== 'complete' && currentPart ? `part ${currentPart} of ${beforeYouApplyParts.length}` : undefined,
      current: currentSection === 'before',
      onClick: beforeStatus === 'complete' ? openAboutYou : undefined,
      substeps: currentSection === 'before' && beforeStatus !== 'complete' ? beforeYouApplyParts.map((part, index) => ({ label: part.label, current: currentPart === index + 1 })) : [],
    },
    ...applicationSectionOrder.map((section): RailEntry => {
      const current = sectionStatus(state, section)
      const config = sectionConfigs[section]
      const available = isSectionAvailable(state, section)
      return { key: section, label: config.label, status: available ? current.status : 'locked', reason: available ? reasonFor(section, current) : undefined, waitingOn: current.waitingOn, current: currentSection === section, onClick: available ? () => openSection(section) : undefined, substeps: config.parts.length > 1 ? config.parts.map((part, index) => ({ label: part.label, current: currentPart === index + 1 })) : [] }
    }),
    { key: 'review', label: REVIEW_LABEL, status: review.status, reason: review.status === 'locked' ? REVIEW_LOCKED_REASON : undefined, current: currentSection === 'review', onClick: review.status === 'locked' ? undefined : () => go('09-1-review'), substeps: reviewSubsteps.map((substep) => ({ label: substep.label, current: substep.routes.includes(screen.id) })), ready: review.status === 'complete' },
  ]
}

/* Running total: the link is the balance line. It counts the four application sections only (never About you, never Review and submit). */
const SECTION_TOTAL = applicationSectionOrder.length
const overviewName = (count: number) => `Application overview, ${count} of ${SECTION_TOTAL} sections complete`

/** Visible "{n} of 5 complete". Only the digit rolls. The link's aria-label carries the full name. */
function OverviewCount({ count }: { count: number }) {
  return <span className="overview-count" aria-hidden="true"><span className="count-roll"><span className="count-digit">{count}</span></span> of {SECTION_TOTAL} complete</span>
}

/* GLOBAL SHELL — Left navigation. Answers “Where am I right now?” Shown from pre-qualification onward.
   In the sidebar it can fold to a spine: labels fade away and the status glyphs stay on their lane (x 40). */
function ApplicationRail({ screen, entries, count, spine }: { screen: ScreenDef; entries: RailEntry[]; count: number; spine?: { collapsed: boolean } }) {
  const { go } = useApp()
  const onOverview = screen.id === '01-0-overview'
  return <>
    <RailTip enabled={!!spine?.collapsed} text={`Application overview · ${count} of ${SECTION_TOTAL} complete`}><UiButton className={`overview-home ${onOverview ? 'current' : ''}`} aria-current={onOverview ? 'page' : undefined} aria-label={spine?.collapsed ? undefined : overviewName(count)} onClick={() => go('01-0-overview')}><Home size={20} className="overview-home-icon" aria-hidden="true"/><span className="overview-home-text rail-fold"><span>Application overview</span><OverviewCount count={count}/></span></UiButton></RailTip>
    <nav className="section-rail" aria-label={spine ? 'Steps' : 'Application sections'}><ol className="section-rail-list">
      {entries.map((entry, index) => spine
        ? <StepRow key={entry.key} entry={entry} connector={index < entries.length - 1} collapsed={spine.collapsed}/>
        : <RailItem key={entry.key} label={entry.label} status={entry.status} reason={entry.reason} waitingOn={entry.waitingOn} current={entry.current} connector={index < entries.length - 1} ready={entry.ready} gate={entry.key === 'review'} onClick={entry.onClick} substeps={entry.substeps}/>)}
    </ol></nav>
  </>
}

/* RailItem's markup plus a glyph target for the spine. When folded, each glyph is the 44px hit row for its step
   (locked steps stay non-interactive) and carries a "<Step> · <Status>" tooltip. */
function StepRow({ entry, connector, collapsed }: { entry: RailEntry; connector: boolean; collapsed: boolean }) {
  const status = entryStatusWord(entry)
  const tip = `${entry.label} · ${status}`
  return <li className={`rail-item ${entry.current ? 'current' : ''}`}>
    <div className="step-indicator-col">
      {collapsed
        ? entry.onClick
          ? <RailTip enabled text={tip}><UiButton className="spine-glyph" aria-current={entry.current ? 'step' : undefined} onClick={entry.onClick}><StatusIcon status={entry.status} ready={entry.ready}/></UiButton></RailTip>
          : <RailTip enabled text={tip}><span className="spine-glyph" role="img" tabIndex={0}><StatusIcon status={entry.status} ready={entry.ready}/></span></RailTip>
        : <StatusIcon status={entry.status} ready={entry.ready}/>}
      {connector && <span className={`step-connector ${entry.status === 'complete' ? 'done' : ''}`}/>}
    </div>
    <div className="rail-item-content rail-fold">
      {entry.onClick ? <UiButton className="rail-label" aria-current={entry.current ? 'step' : undefined} aria-label={`${entry.label}, ${status.toLowerCase()}`} onClick={entry.onClick}>{entry.label}</UiButton> : <span className="rail-label" aria-current={entry.current ? 'step' : undefined}>{entry.label}</span>}
      <StatusLine status={entry.status} reason={entry.reason} waitingOn={entry.waitingOn} ready={entry.ready} gate={entry.key === 'review'}/>
      {entry.current && entry.substeps.length > 0 && <ol className="substeps">{entry.substeps.map((substep) => <li key={substep.label} className={substep.current ? 'current' : ''} aria-current={substep.current ? 'step' : undefined}>{substep.label}</li>)}</ol>}
    </div>
  </li>
}

/* GLOBAL SHELL — Mobile. Not final: a compact progress control that expands to the full list when needed. */
function MobileProgress({ screen, entries, count }: { screen: ScreenDef; entries: RailEntry[]; count: number }) {
  const index = Math.max(0, entries.findIndex((entry) => entry.current))
  const current = screen.id === '01-0-overview' ? 'Application overview' : entries[index]?.label
  return <Collapsible className="mobile-progress">
    <CollapsibleTrigger className="mobile-progress-trigger" aria-label={`Steps menu: ${current} (${count} of ${SECTION_TOTAL} complete)`}><span><span className="mobile-progress-label">{current}</span><span className="small muted">{count} of {SECTION_TOTAL} sections complete</span></span><ChevronDown size={20} aria-hidden="true"/></CollapsibleTrigger>
    <CollapsiblePanel className="mobile-progress-body"><ApplicationRail screen={screen} entries={entries} count={count}/></CollapsiblePanel>
  </Collapsible>
}

/**
 * Running total trigger: when an application section becomes complete while the shell is mounted, post it to the
 * link once (tick and digit roll) and announce it once. Load, refresh, return and preset loads
 * render the count silently. The post waits for the next screen to commit, so it measures the rail it will land in.
 */
function useRunningTotal(screenId: string, complete: boolean[]) {
  const { presetEpoch } = useApp()
  const liveRef = useRef<HTMLParagraphElement>(null)
  const key = complete.map((done) => done ? '1' : '0').join('')
  const count = complete.filter(Boolean).length
  const last = useRef({ key, count, epoch: presetEpoch, screenId })
  const pending = useRef<{ sections: number[]; from: number; message: string } | null>(null)
  useLayoutEffect(() => {
    const before = last.current
    last.current = { key, count, epoch: presetEpoch, screenId }
    const flush = () => {
      const post = pending.current
      if (!post) return
      pending.current = null
      postCompletion(post.sections, post.from)
      if (liveRef.current) liveRef.current.textContent = post.message
    }
    if (before.epoch !== presetEpoch) { pending.current = null; return }
    if (before.key !== key) {
      const added = complete.flatMap((done, index) => done && before.key[index] !== '1' ? [index] : [])
      if (added.length) {
        const label = sectionConfigs[applicationSectionOrder[added[added.length - 1]]].label
        pending.current = { sections: added, from: before.count, message: `${label} is complete. ${count} of ${SECTION_TOTAL} sections complete.` }
        window.setTimeout(flush, motionMs('page'))
      }
    }
    if (before.screenId !== screenId) flush()
  })
  return liveRef
}

/* Sidebar is expanded by default at any width above 960px and only folds when the user toggles it.
   960px and under uses MobileProgress. */
const NAV_KEY = 'dao-nav-collapsed'
const readStoredNav = () => { try { return localStorage.getItem(NAV_KEY) } catch { return null } }

/* Milestones: rare, first-time moments. Their success glyph plays a short confirmation, but only when the applicant
   got here through an in-app action (a PUSH from go() marked inApp). Reload, deep links, prototype jumps and
   browser back/forward render it at rest. */
const MILESTONES = new Set(['09-4-submitted', '06-4-idv-verified', '10-4-account-open', '11-8-signer-done'])
function useMilestoneArrival(screenId: string) {
  const location = useLocation()
  const navigationType = useNavigationType()
  const inApp = navigationType === 'PUSH' && (location.state as { inApp?: boolean } | null)?.inApp === true
  useLayoutEffect(() => {
    if (!inApp || !MILESTONES.has(screenId)) return
    celebrate(document.querySelector('#main-content .icon-circle.success.large'))
  }, [location.key, screenId, inApp])
}

/**
 * Fold flag: the sidebar backdrop, seam handle, divider, clip-path and chevron only transition
 * while the user's own Hide/Show press is running. Route changes, resizes and breakpoint crossings snap.
 * Layout switches once at t=0; all motion runs on the compositor (zero width/flex-basis/padding-left tweens).
 * Under reduced motion the flag never goes up; only the rail-label crossfade plays.
 */
function useFolding(collapsed: boolean) {
  const [folding, setFolding] = useState(false)
  const timer = useRef(0)
  const prevColumnLeft = useRef<number | null>(null)
  const columnAnim = useRef<Animation | null>(null)
  useEffect(() => () => { window.clearTimeout(timer.current); columnAnim.current?.cancel() }, [])
  const stop = () => { window.clearTimeout(timer.current); setFolding(false) }
  const start = () => {
    if (reducedMotion()) return
    const column = document.querySelector('.flow-body .content-column')
    prevColumnLeft.current = column ? column.getBoundingClientRect().left : null
    columnAnim.current?.cancel()
    columnAnim.current = null
    setFolding(true)
    /* A re-press mid-fold keeps the flag and restarts the fallback; the CSS transitions retarget from where they are. */
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(stop, motionMs('state') + 50)
  }
  useLayoutEffect(() => {
    const from = prevColumnLeft.current
    if (from === null) return
    prevColumnLeft.current = null
    const column = document.querySelector('.flow-body .content-column')
    if (!column) return
    const dx = from - column.getBoundingClientRect().left
    columnAnim.current = glideColumn(column, dx, collapsed)
  }, [collapsed])
  const onTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (event.propertyName === 'transform' && event.target === event.currentTarget) stop()
  }
  return { folding, start, onTransitionEnd }
}

const helpQuestions = [
  { value: 'names', question: 'What’s the difference between the legal name and the trade name?', answer: 'The legal name is the one on your registration documents, for example “Boulangerie Laval inc.”. The trade name is the name customers see on your sign or website. Leave it blank if it’s the same.' },
  { value: 'structure', question: 'Which business structure should I choose?', answer: 'Choose the structure shown on your registration documents.' },
  { value: 'documents', question: 'Which documents will I need for this step?', answer: 'We’ll tell you exactly which documents are needed before you upload.' },
]

function HelpPanel({ onClose }: { onClose: () => void }) {
  const { showToast } = useApp()
  /* Modal side sheet: an outside press closes it (light dismiss) only here; change-impact and leave stay explicit-close. */
  return <Modal side title="Contact customer service" header={<p className="helper">Help with your application</p>} closeLabel="Close help panel" onClose={onClose}><div className="side-panel-body"><div className="panel"><span className="icon-circle"><Phone size={22}/></span><span className="helper">Call customer service</span><a href="tel:+1888XXXXXXX" className="help-phone">1 888 XXX-XXXX</a><p>Monday to Friday, {ADVISOR_HOURS} (Eastern time)</p><Button onClick={() => showToast('Callback request registered')}>Request a callback</Button><p className="xsmall muted">Choose a time and an advisor will call you at (450) 555-0137. Your application stays saved while you wait.</p></div><h3 id="help-questions">Questions about this step</h3><Accordion multiple defaultValue={['names']} aria-labelledby="help-questions" className="disclosure-list">{helpQuestions.map((item) => <AccordionItem key={item.value} value={item.value} className="disclosure"><AccordionHeader render={<h4/>}><AccordionTrigger className="disclosure-trigger">{item.question}<ChevronDown size={16} aria-hidden="true"/></AccordionTrigger></AccordionHeader><AccordionPanel className="disclosure-body">{item.answer}</AccordionPanel></AccordionItem>)}</Accordion></div><div className="side-panel-footer"><CircleCheck size={18} color="var(--color-success)" aria-hidden="true"/><span className="small">Your progress is saved. Close this panel to go back to where you were.</span></div></Modal>
}

function LeaveDialog({ section, onClose }: { section: string; onClose: () => void }) {
  const { go, state } = useApp()
  return <Modal title="Leave this application?" onClose={onClose} footer={<><DialogButton variant="secondary" onClick={onClose}>Stay here</DialogButton><DialogButton onClick={() => go('12-2-application-saved')}>Save and finish later</DialogButton></>}><p><CircleCheck size={16} color="var(--color-success)"/> <strong>Your progress up to {section} is saved.</strong></p><p className="small">We’ll email a link to {text(state.data.email, 'marie@boulangerielaval.ca')} so you can pick up where you left off. Saved applications are kept for {APPLICATION_KEPT_DAYS} days.</p></Modal>
}

export function Shell({ screen, children }: { screen: ScreenDef; children: ReactNode }) {
  const { overlay, setOverlay, state } = useApp()
  const location = useLocation()
  const [storedNav, setStoredNav] = useState(readStoredNav)
  const collapsed = storedNav === '1'
  const fold = useFolding(collapsed)
  useMilestoneArrival(screen.id)
  const forcedLeave = screen.id === '12-1-leave-dialog'
  const forcedHelp = screen.id === '12-7-help-panel'
  const isAboutYouEdit = screen.id === '02-5-about-you' && new URLSearchParams(location.search).get('v') === 'edit'
  const isFlow = screen.shell === 'flow' || screen.id === '09-7-change-impact' || forcedLeave || forcedHelp || isAboutYouEdit
  const isSigner = screen.shell === 'signer'
  const isPre = !isFlow && (screen.shell === 'pre' || screen.shell === 'status')
  const isPrepare = screen.shell === 'prepare'
  const inBefore = sectionForScreen(screen.id) === 'before'
  const entries = useRailEntries(screen)
  const complete = applicationSectionOrder.map((section) => sectionStatus(state, section).status === 'complete')
  const count = complete.filter(Boolean).length
  const liveRef = useRunningTotal(screen.id, complete)
  const signerStep = screen.signerStep ?? 1
  const progress = isSigner ? ((signerStep - 1) + .5) / 4 * 100 : entries.filter((entry) => entry.status === 'complete').length / entries.length * 100
  const toggleNav = () => { const next = collapsed ? '0' : '1'; fold.start(); setStoredNav(next); try { localStorage.setItem(NAV_KEY, next) } catch { /* storage unavailable */ } }
  useEffect(() => {
    document.title = `${screen.title}${isSigner ? `: Step ${signerStep} of 4` : ''} — National Bank`
    const timer = window.setTimeout(() => document.querySelector<HTMLElement>('#main-content h1')?.focus(), 0)
    return () => window.clearTimeout(timer)
  },[location.pathname,screen.title,isSigner,signerStep])
  if (screen.shell === 'email') return <><main id="main-content">{children}</main>{overlay === 'help' && <HelpPanel onClose={() => setOverlay(null)}/>}</>
  const showSidebar = isFlow || isSigner
  const navCollapsed = collapsed && !isSigner
  return <div className="app-shell"><a className="skip-link" href="#main-content" onClick={(event)=>{event.preventDefault();document.querySelector<HTMLElement>('#main-content h1')?.focus();document.getElementById('main-content')?.scrollIntoView()}}>Skip to main content</a>
    {/* Saving only means something once the applicant is verified, so “Save and finish later” starts after About you. */}
    <Header save={showSidebar && (!inBefore || isAboutYouEdit) && !forcedLeave && !forcedHelp} language={screen.shell === 'pre' && screen.id.startsWith('02') && !isAboutYouEdit} bordered={!showSidebar}/>
    {showSidebar && <div className="progress-track" aria-hidden="true"><div className="progress-fill" style={{'--progress': progress / 100} as React.CSSProperties}/></div>}
    <main id="main-content" className={isPre ? 'preflow-main' : isPrepare ? 'prepare-body' : 'flow-body'} data-folding={(fold.folding && showSidebar) || undefined}>
      {/* Keyed per shell: flow and signer never share an <aside>, so the signer's forced-open rail never plays the fold. */}
      {showSidebar && <aside key={isSigner ? 'sidebar-signer' : 'sidebar-flow'} id="app-sidebar" className={`sidebar ${navCollapsed ? 'collapsed' : ''}`} aria-label="Application steps" onTransitionEnd={fold.onTransitionEnd}><div className="sidebar-inner">
        <div className="sidebar-heading rail-fold"><p className="sidebar-title">{isSigner ? 'Sign for a business account' : 'Open a business account'}</p><p className="small muted">{state.legalName || 'New business application'}</p></div>
        {/* Seam handle: sits on the sidebar edge, centred on the title row, and travels with the edge. */}
        {!isSigner && <RailTip enabled text={navCollapsed ? 'Show steps' : 'Hide steps'}><UiButton className="seam-handle" aria-expanded={!navCollapsed} aria-controls="app-sidebar" onClick={toggleNav}><span className="seam-handle-circle"><ChevronLeft size={16} aria-hidden="true"/></span></UiButton></RailTip>}
        {isSigner ? <SignerStepper current={signerStep}/> : <ApplicationRail screen={screen} entries={entries} count={count} spine={{ collapsed: navCollapsed }}/>}
      </div></aside>}
      {showSidebar && !isSigner && <MobileProgress screen={screen} entries={entries} count={count}/>}
      {/* Keyed per shell kind: a pre → flow switch mounts a fresh column, so no padding tween can fire on arrival. */}
      {isPre ? <div key="column-pre" className={`preflow-column w${screen.width ?? 640} ${screen.shell === 'status' ? 'status-column' : ''} screen-${screen.id}`}>{children}</div> : isPrepare ? children : <div key="column-flow" className="main-column"><div className={`content-column in-flow w${screen.width ?? 736} screen-${screen.id}`}>{children}
        {screen.shell === 'flow' && screen.id !== '05-2-person' && !state.submitted && <CancelApplication/>}
      </div></div>}
    </main><Footer/><p ref={liveRef} className="sr-only" aria-live="polite" data-rail-live=""/>{(overlay === 'help' || forcedHelp) && <HelpPanel onClose={() => forcedHelp ? history.back() : setOverlay(null)}/>}{(overlay === 'leave' || forcedLeave) && <LeaveDialog section={entries.find((entry) => entry.current)?.label ?? BEFORE_LABEL} onClose={() => forcedLeave ? history.back() : setOverlay(null)}/>}</div>
}
