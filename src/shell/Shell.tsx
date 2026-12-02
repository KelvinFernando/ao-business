import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronLeft, CircleCheck, Home, Phone, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import logo from '../assets/nbc-logo.svg'
import { type ScreenDef } from '../flow/registry'
import { applicationSectionOrder, BEFORE_LABEL, beforeYouApplyParts, partForScreen, routeForSection, sectionConfigs, sectionForScreen, type ApplicationSectionId } from '../flow/sections'
import { chosenPackage, isSectionAvailable, sectionStatus, useApp, type SectionState, type Status } from '../state/AppState'
import { Button, Modal, RailItem, StatusIcon, StatusLine } from '../components/ui'
import { motionMs, postCompletion } from './motion'

const signerLabels = ['Consent','Confirm your details','Verify your identity','Review and sign']
const signerRoutes = ['11-4-signer-consent','11-5-signer-personal-info','11-6-signer-identity','11-7-signer-agreement']

function Header({ save, language, bordered = true }: { save: boolean; language: boolean; bordered?: boolean }) {
  const { setOverlay, saveExit, go, showToast } = useApp()
  const french = () => showToast('French version not included in this prototype')
  return <header className={`site-header ${bordered ? 'bordered' : ''}`}>
    <a className="brand" href="#/02-0-start?v=default" aria-label="National Bank prototype home" onClick={(event) => { event.preventDefault(); go('02-0-start') }}><img src={logo} alt="National Bank"/></a>
    <div className="header-actions"><div className="help-group"><Phone size={18}/><button className="link help-link" onClick={() => setOverlay('help')}>Need help? Talk to a business advisor</button><a className="phone-link" href="tel:+1888XXXXXXX">1 888 XXX-XXXX</a></div>{language && <><span className="vertical-divider"/><button className="language-button" lang="fr" onClick={french}>Français</button></>}{save && <><span className="vertical-divider"/><button className="link save-header" onClick={saveExit}>Finish later</button></>}</div>
  </header>
}

function Footer() {
  const { showToast } = useApp()
  return <footer className="site-footer"><nav className="footer-links" aria-label="Legal"><a href="about:blank" target="_blank" rel="noopener">Terms of use</a><a href="about:blank" target="_blank" rel="noopener">Privacy</a><a href="about:blank" target="_blank" rel="noopener">Security</a><a href="about:blank" target="_blank" rel="noopener">Accessibility</a><button className="link" lang="fr" onClick={() => showToast('French version not included in this prototype')}>Français</button></nav><span className="copyright">© National Bank of Canada. All rights reserved.</span></footer>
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

const packageName = (value: ReturnType<typeof chosenPackage>) => value === 'hybrid' ? 'Hybrid' : value === 'premium' ? 'Premium' : 'Digital'

/* Same words the rail's status line shows, so a spine tooltip reads like the folded label. */
const spineStatusWord = (entry: RailEntry) => entry.ready && entry.status === 'complete' ? 'Ready' : entry.status === 'not_started' ? 'Not started' : entry.status === 'in_progress' ? 'In progress' : entry.status === 'needs_attention' ? 'Needs attention' : entry.status === 'waiting' ? `Waiting for ${entry.waitingOn?.[0] ?? 'someone'}` : entry.status === 'locked' ? 'Locked' : 'Complete'

/* Review and sign is two steps; they show as rail sub-steps (no separate progress bar). 09-2 edits live in their own sections. */
const reviewSubsteps = [
  { label: 'Check your answers', routes: ['09-1-review', '09-3-review-dependency'] },
  { label: 'Sign and submit', routes: ['09-6-agreement', '09-5-submit-failed'] },
]

interface RailEntry { key: string; label: string; status: Status; reason?: string; waitingOn?: string[]; current: boolean; onClick?: () => void; substeps: { label: string; current: boolean }[]; ready?: boolean }

function useRailEntries(screen: ScreenDef): RailEntry[] {
  const { go, state, setSection } = useApp()
  const currentSection = sectionForScreen(screen.id)
  const currentPart = partForScreen(screen.id, currentSection)
  const before = sectionStatus(state, 'before')
  const beforeStatus: Status = before.status === 'complete' ? 'complete' : 'in_progress'
  const review = sectionStatus(state, 'review')
  const openSection = (section: ApplicationSectionId) => {
    if (!isSectionAvailable(state, section)) return
    const route = routeForSection(state, section)
    if (state.sections[section].status === 'not_started') setSection(section, { status: 'in_progress', progress: { done: 0, total: sectionConfigs[section].parts.length } })
    go(route)
  }
  const reasonFor = (section: ApplicationSectionId, current: SectionState) => {
    if (current.status === 'complete' && section === 'package') return `${packageName(chosenPackage(state))} Package`
    if (current.status === 'in_progress' && currentSection === section && currentPart) return `part ${currentPart} of ${sectionConfigs[section].parts.length}`
    if (current.status === 'complete') return undefined
    return current.reason
  }
  return [
    { key: 'before', label: BEFORE_LABEL, status: beforeStatus, reason: currentSection === 'before' && currentPart ? `part ${currentPart} of ${beforeYouApplyParts.length}` : undefined, current: currentSection === 'before', substeps: currentSection === 'before' ? beforeYouApplyParts.map((part, index) => ({ label: part.label, current: currentPart === index + 1 })) : [] },
    ...applicationSectionOrder.map((section): RailEntry => {
      const current = sectionStatus(state, section)
      const config = sectionConfigs[section]
      const available = isSectionAvailable(state, section)
      return { key: section, label: config.label, status: available ? current.status : 'locked', reason: available ? reasonFor(section, current) : undefined, waitingOn: current.waitingOn, current: currentSection === section, onClick: available ? () => openSection(section) : undefined, substeps: config.parts.length > 1 ? config.parts.map((part, index) => ({ label: part.label, current: currentPart === index + 1 })) : [] }
    }),
    { key: 'review', label: 'Review and sign', status: review.status, current: currentSection === 'review', onClick: review.status === 'locked' ? undefined : () => go('09-1-review'), substeps: reviewSubsteps.map((substep) => ({ label: substep.label, current: substep.routes.includes(screen.id) })), ready: review.status === 'complete' },
  ]
}

/* Running total: the link is the balance line. It counts the five application sections only (never About you, never Review and sign). */
const SECTION_TOTAL = applicationSectionOrder.length
const overviewName = (count: number) => `Application overview, ${count} of ${SECTION_TOTAL} sections complete`

/** Visible "{n} of 5 complete". Only the digit rolls. The link's aria-label carries the full name. */
function OverviewCount({ count }: { count: number }) {
  return <span className="overview-count rail-fold" aria-hidden="true"><span className="count-roll"><span className="count-digit">{count}</span></span> of {SECTION_TOTAL} complete</span>
}

/* GLOBAL SHELL — Left navigation. Answers “Where am I right now?” Shown from pre-qualification onward.
   In the sidebar it can fold to a spine: labels fade away and the status glyphs stay on their lane (x 40). */
function ApplicationRail({ screen, entries, count, spine }: { screen: ScreenDef; entries: RailEntry[]; count: number; spine?: { collapsed: boolean } }) {
  const { go } = useApp()
  const onOverview = screen.id === '01-0-overview'
  return <>
    <button type="button" className={`overview-home tip-host ${onOverview ? 'current' : ''}`} aria-current={onOverview ? 'page' : undefined} aria-label={overviewName(count)} onClick={() => go('01-0-overview')}><Home size={20} className="overview-home-icon" aria-hidden="true"/><span className="rail-fold">Application overview</span><OverviewCount count={count}/>{spine && <span className="tip" aria-hidden="true">Application overview · {count} of {SECTION_TOTAL} complete</span>}</button>
    <nav className="section-rail" aria-label={spine ? 'Steps' : 'Application sections'}><ol className="section-rail-list">
      {entries.map((entry, index) => spine
        ? <StepRow key={entry.key} entry={entry} connector={index < entries.length - 1} collapsed={spine.collapsed}/>
        : <RailItem key={entry.key} label={entry.label} status={entry.status} reason={entry.reason} waitingOn={entry.waitingOn} current={entry.current} connector={index < entries.length - 1} ready={entry.ready} onClick={entry.onClick} substeps={entry.substeps}/>)}
    </ol></nav>
  </>
}

/* RailItem's markup plus a glyph target for the spine. When folded, each glyph is the 44px hit row for its step
   (locked steps stay non-interactive) and carries a "<Step> · <Status>" tooltip. */
function StepRow({ entry, connector, collapsed }: { entry: RailEntry; connector: boolean; collapsed: boolean }) {
  const status = spineStatusWord(entry)
  const glyph = <><StatusIcon status={entry.status}/><span className="tip" aria-hidden="true">{entry.label} · {status}</span></>
  const name = `${entry.label}, ${status.toLowerCase()}`
  return <li className={`rail-item ${entry.current ? 'current' : ''}`}>
    <div className="step-indicator-col">
      {collapsed
        ? entry.onClick
          ? <button type="button" className="spine-glyph tip-host" aria-label={name} aria-current={entry.current ? 'step' : undefined} onClick={entry.onClick}>{glyph}</button>
          : <span className="spine-glyph tip-host" role="img" aria-label={name}>{glyph}</span>
        : <StatusIcon status={entry.status}/>}
      {connector && <span className={`step-connector ${entry.status === 'complete' ? 'done' : ''}`}/>}
    </div>
    <div className="rail-item-content rail-fold">
      {entry.onClick ? <button type="button" className="rail-label" aria-current={entry.current ? 'step' : undefined} onClick={entry.onClick}>{entry.label}</button> : <span className="rail-label" aria-current={entry.current ? 'step' : undefined}>{entry.label}</span>}
      <StatusLine status={entry.status} reason={entry.reason} waitingOn={entry.waitingOn} ready={entry.ready}/>
      {entry.current && entry.substeps.length > 0 && <ol className="substeps">{entry.substeps.map((substep) => <li key={substep.label} className={substep.current ? 'current' : ''} aria-current={substep.current ? 'step' : undefined}>{substep.label}</li>)}</ol>}
    </div>
  </li>
}

/* GLOBAL SHELL — Mobile. Not final: a compact progress control that expands to the full list when needed. */
function MobileProgress({ screen, entries, count }: { screen: ScreenDef; entries: RailEntry[]; count: number }) {
  const index = Math.max(0, entries.findIndex((entry) => entry.current))
  const current = screen.id === '01-0-overview' ? 'Application overview' : entries[index]?.label
  return <details className="mobile-progress">
    <summary><span><span className="mobile-progress-label">{current}</span><span className="small muted">{count} of {SECTION_TOTAL} sections complete</span></span><ChevronDown size={20} aria-hidden="true"/></summary>
    <div className="mobile-progress-body"><ApplicationRail screen={screen} entries={entries} count={count}/></div>
  </details>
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

/* Width rule: with no stored choice, 1280px and up shows the full steps, narrower folds to the spine, and the default
   follows resizes. A stored choice ('1' folded, '0' open) wins at any width above 960px; 960px and under uses MobileProgress. */
const NAV_KEY = 'dao-nav-collapsed'
const readStoredNav = () => { try { return localStorage.getItem(NAV_KEY) } catch { return null } }
const WIDE_QUERY = '(min-width: 1280px)'
const subscribeWide = (onChange: () => void) => { const query = window.matchMedia(WIDE_QUERY); query.addEventListener('change', onChange); return () => query.removeEventListener('change', onChange) }
const readWide = () => window.matchMedia(WIDE_QUERY).matches

function HelpPanel({ onClose }: { onClose: () => void }) {
  const { showToast } = useApp()
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab' && ref.current) {
        const items = [...ref.current.querySelectorAll<HTMLElement>('button,a,input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(item => !item.hasAttribute('disabled'))
        if (!items.length) return
        const first = items[0], last = items[items.length-1]
        if (document.activeElement === ref.current || !ref.current.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first).focus() }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown',listener)
    return () => { document.removeEventListener('keydown',listener); previous?.focus() }
  },[onClose])
  return <div className="modal-scrim" onMouseDown={(event) => {if(event.target===event.currentTarget)onClose()}}><aside ref={ref} className="side-panel" role="dialog" aria-modal="true" aria-labelledby="help-title" tabIndex={-1}><div className="modal-header"><div><h2 id="help-title">Talk to a business advisor</h2><p className="helper">Help with your application</p></div><button className="icon-button" aria-label="Close help panel" onClick={onClose}><X size={20}/></button></div><div className="side-panel-body"><div className="panel"><span className="icon-circle"><Phone size={22}/></span><span className="helper">Call a business advisor</span><a href="tel:+1888XXXXXXX" style={{fontSize:24}}>1 888 XXX-XXXX</a><p>Monday to Friday, {'{hours}'} (Eastern time)</p><Button onClick={() => showToast('Callback request registered')}>Request a callback</Button><p className="xsmall muted">Choose a time and an advisor will call you at (450) 555-0137. Your application stays saved while you wait.</p></div><h3>Questions about this step</h3><details className="disclosure" open><summary>What's the difference between the legal name and the operating name?<span>−</span></summary><div className="disclosure-body">The legal name is the one on your registration documents, for example “Boulangerie Laval inc.”. The operating name is the name customers see on your sign or website. Leave it blank if it's the same.</div></details><details className="disclosure"><summary>Which business structure should I choose?<span>+</span></summary><div className="disclosure-body">Choose the structure shown on your registration documents.</div></details><details className="disclosure"><summary>Which documents will I need for this step?<span>+</span></summary><div className="disclosure-body">We’ll tell you exactly which documents are needed before you upload.</div></details></div><div className="side-panel-footer"><CircleCheck size={18} color="var(--color-success)"/><span className="small">Your progress is saved. Close this panel to go back to where you were.</span></div></aside></div>
}

function LeaveDialog({ onClose }: { onClose: () => void }) {
  const { go } = useApp()
  return <Modal title="Finish later?" onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Stay here</Button><Button onClick={() => go('12-2-application-saved')}>Finish later</Button></>}><p><CircleCheck size={16} color="var(--color-success)"/> <strong>Your progress is saved.</strong></p><p className="small">We’ll email a link to marie@boulangerielaval.ca so you can pick up where you left off.</p></Modal>
}

export function Shell({ screen, children }: { screen: ScreenDef; children: ReactNode }) {
  const { overlay, setOverlay, state } = useApp()
  const location = useLocation()
  const [storedNav, setStoredNav] = useState(readStoredNav)
  const wide = useSyncExternalStore(subscribeWide, readWide)
  const collapsed = storedNav === '1' || (storedNav !== '0' && !wide)
  const sidebarRef = useRef<HTMLElement>(null)
  const forcedLeave = screen.id === '12-1-leave-dialog'
  const forcedHelp = screen.id === '12-7-help-panel'
  const isFlow = screen.shell === 'flow' || screen.id === '09-7-change-impact' || forcedLeave || forcedHelp
  const isSigner = screen.shell === 'signer'
  const isPre = screen.shell === 'pre' || screen.shell === 'status'
  const isPrepare = screen.shell === 'prepare'
  const inBefore = sectionForScreen(screen.id) === 'before'
  const entries = useRailEntries(screen)
  const complete = applicationSectionOrder.map((section) => sectionStatus(state, section).status === 'complete')
  const count = complete.filter(Boolean).length
  const liveRef = useRunningTotal(screen.id, complete)
  const signerStep = screen.signerStep ?? 1
  const progress = isSigner ? ((signerStep - 1) + .5) / 4 * 100 : entries.filter((entry) => entry.status === 'complete').length / entries.length * 100
  const toggleNav = () => { const next = collapsed ? '0' : '1'; setStoredNav(next); try { localStorage.setItem(NAV_KEY, next) } catch { /* storage unavailable */ } }
  /* Escape hides an open tooltip without moving hover or focus (WCAG 1.4.13); the next focus or pointer move brings tooltips back. */
  useEffect(() => {
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') sidebarRef.current?.setAttribute('data-tips-off', '') }
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])
  const tipsOn = () => { if (sidebarRef.current?.hasAttribute('data-tips-off')) sidebarRef.current.removeAttribute('data-tips-off') }
  useEffect(() => {
    document.title = `${screen.title}${isSigner ? `: Step ${signerStep} of 4` : ''} — National Bank`
    const timer = window.setTimeout(() => document.querySelector<HTMLElement>('#main-content h1')?.focus(), 0)
    return () => window.clearTimeout(timer)
  },[location.pathname,screen.title,isSigner,signerStep])
  if (screen.shell === 'email') return <>{children}{overlay === 'help' && <HelpPanel onClose={() => setOverlay(null)}/>}</>
  const showSidebar = isFlow || isSigner
  const navCollapsed = collapsed && !isSigner
  return <div className="app-shell"><a className="skip-link" href="#main-content" onClick={(event)=>{event.preventDefault();document.querySelector<HTMLElement>('#main-content h1')?.focus();document.getElementById('main-content')?.scrollIntoView()}}>Skip to main content</a>
    {/* Saving only means something once the applicant is verified, so “Finish later” starts after About you. */}
    <Header save={showSidebar && !inBefore && !forcedLeave && !forcedHelp} language={screen.shell === 'pre' && screen.id.startsWith('02')} bordered={!showSidebar}/>
    {showSidebar && <div className="progress-track" aria-hidden="true"><div className="progress-fill" style={{width:`${progress}%`}}/></div>}
    <main id="main-content" className={isPre ? 'preflow-main' : isPrepare ? 'prepare-body' : 'flow-body'}>
      {showSidebar && <aside ref={sidebarRef} id="app-sidebar" className={`sidebar ${navCollapsed ? 'collapsed' : ''}`} aria-label="Application steps" onFocus={tipsOn} onPointerMove={tipsOn}><div className="sidebar-inner">
        <div className="sidebar-heading rail-fold"><h2 className="sidebar-title">{isSigner ? 'Sign for a business account' : 'Open a business account'}</h2><p className="small muted">Boulangerie Laval inc.</p></div>
        {/* Seam handle: sits on the sidebar edge, centred on the title row, and travels with the edge. */}
        {!isSigner && <button type="button" className="seam-handle tip-host" aria-label={navCollapsed ? 'Show steps' : 'Hide steps'} aria-controls="app-sidebar" onClick={toggleNav}><span className="seam-handle-circle"><ChevronLeft size={16} aria-hidden="true"/></span><span className="tip" aria-hidden="true">{navCollapsed ? 'Show steps' : 'Hide steps'}</span></button>}
        {isSigner ? <SignerStepper current={signerStep}/> : <ApplicationRail screen={screen} entries={entries} count={count} spine={{ collapsed: navCollapsed }}/>}
      </div></aside>}
      {showSidebar && !isSigner && <MobileProgress screen={screen} entries={entries} count={count}/>}
      {isPre ? <div className={`preflow-column w${screen.width ?? 640} ${screen.shell === 'status' ? 'status-column' : ''} screen-${screen.id}`}>{children}</div> : isPrepare ? children : <div className="main-column"><div className={`content-column in-flow w${screen.width ?? 736} screen-${screen.id}`}>{children}</div></div>}
    </main><Footer/><p ref={liveRef} className="sr-only" aria-live="polite" data-rail-live=""/>{(overlay === 'help' || forcedHelp) && <HelpPanel onClose={() => forcedHelp ? history.back() : setOverlay(null)}/>}{(overlay === 'leave' || forcedLeave) && <LeaveDialog onClose={() => forcedLeave ? history.back() : setOverlay(null)}/>}</div>
}
