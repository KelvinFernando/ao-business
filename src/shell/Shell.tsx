import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Building2, Check, ChevronDown, CircleCheck, Home, IdCard, Landmark, Package, PanelLeftClose, PanelLeftOpen, PenLine, Phone, UserRound, Users, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import logo from '../assets/nbc-logo.svg'
import { type ScreenDef } from '../flow/registry'
import { applicationSectionOrder, BEFORE_LABEL, beforeYouApplyParts, partForScreen, routeForSection, sectionConfigs, sectionForScreen, type ApplicationSectionId } from '../flow/sections'
import { chosenPackage, isSectionAvailable, sectionStatus, useApp, type SectionState, type Status } from '../state/AppState'
import { Button, Modal, RailItem } from '../components/ui'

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

const sectionIcons: Record<ApplicationSectionId, typeof Home> = { business: Building2, package: Package, people: Users, you_id: IdCard, tax: Landmark }
const railStatusWord = (status: Status) => status === 'complete' ? 'complete' : status === 'in_progress' ? 'in progress' : status === 'needs_attention' ? 'needs attention' : status === 'locked' ? 'not available yet' : status === 'waiting' ? 'waiting' : 'not started'

interface RailEntry { key: string; label: string; icon: typeof Home; status: Status; reason?: string; waitingOn?: string[]; current: boolean; onClick?: () => void; substeps: { label: string; current: boolean }[]; ready?: boolean }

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
    { key: 'before', label: BEFORE_LABEL, icon: UserRound, status: beforeStatus, reason: currentSection === 'before' && currentPart ? `part ${currentPart} of ${beforeYouApplyParts.length}` : undefined, current: currentSection === 'before', substeps: currentSection === 'before' ? beforeYouApplyParts.map((part, index) => ({ label: part.label, current: currentPart === index + 1 })) : [] },
    ...applicationSectionOrder.map((section): RailEntry => {
      const current = sectionStatus(state, section)
      const config = sectionConfigs[section]
      const available = isSectionAvailable(state, section)
      return { key: section, label: config.label, icon: sectionIcons[section], status: available ? current.status : 'locked', reason: available ? reasonFor(section, current) : undefined, waitingOn: current.waitingOn, current: currentSection === section, onClick: available ? () => openSection(section) : undefined, substeps: config.parts.length > 1 ? config.parts.map((part, index) => ({ label: part.label, current: currentPart === index + 1 })) : [] }
    }),
    { key: 'review', label: 'Review and sign', icon: PenLine, status: review.status, current: currentSection === 'review', onClick: review.status === 'locked' ? undefined : () => go('09-1-review'), substeps: [], ready: review.status === 'complete' },
  ]
}

/* GLOBAL SHELL — Left navigation. Answers “Where am I right now?” Shown from pre-qualification onward. */
function ApplicationRail({ screen, entries }: { screen: ScreenDef; entries: RailEntry[] }) {
  const { go } = useApp()
  return <>
    <button type="button" className={`overview-home ${screen.id === '01-0-overview' ? 'current' : ''}`} aria-current={screen.id === '01-0-overview' ? 'page' : undefined} onClick={() => go('01-0-overview')}><Home size={20}/>Application overview</button>
    <nav className="section-rail" aria-label="Application sections"><ol className="section-rail-list">
      {entries.map((entry, index) => <RailItem key={entry.key} label={entry.label} status={entry.status} reason={entry.reason} waitingOn={entry.waitingOn} current={entry.current} connector={index < entries.length - 1} ready={entry.ready} onClick={entry.onClick} substeps={entry.substeps}/>)}
    </ol></nav>
  </>
}

/* Collapsed state: a narrow rail of section icons that keeps current and completed states. */
function CollapsedRail({ screen, entries }: { screen: ScreenDef; entries: RailEntry[] }) {
  const { go } = useApp()
  const onOverview = screen.id === '01-0-overview'
  return <nav className="collapsed-rail" aria-label="Application sections">
    <ol>
      <li><button type="button" className={`rail-icon ${onOverview ? 'current' : ''}`} aria-current={onOverview ? 'page' : undefined} aria-label="Application overview" title="Application overview" onClick={() => go('01-0-overview')}><Home size={20}/></button></li>
      {entries.map((entry) => {
        const Icon = entry.icon
        const name = `${entry.label}, ${entry.ready ? 'ready' : railStatusWord(entry.status)}`
        const content = <><Icon size={20}/>{entry.status === 'complete' && !entry.ready && <span className="rail-icon-badge" aria-hidden="true"><Check size={10} strokeWidth={3.5}/></span>}</>
        return <li key={entry.key}>{entry.onClick
          ? <button type="button" className={`rail-icon status-${entry.status} ${entry.current ? 'current' : ''}`} aria-current={entry.current ? 'step' : undefined} aria-label={name} title={entry.label} onClick={entry.onClick}>{content}</button>
          : <span className={`rail-icon status-${entry.status} ${entry.current ? 'current' : ''}`} aria-current={entry.current ? 'step' : undefined} role="img" aria-label={name} title={entry.label}>{content}</span>}</li>
      })}
    </ol>
  </nav>
}

/* GLOBAL SHELL — Mobile. Not final: a compact progress control that expands to the full list when needed. */
function MobileProgress({ screen, entries }: { screen: ScreenDef; entries: RailEntry[] }) {
  const index = Math.max(0, entries.findIndex((entry) => entry.current))
  const current = screen.id === '01-0-overview' ? 'Application overview' : entries[index]?.label
  const done = entries.filter((entry) => entry.status === 'complete').length
  return <details className="mobile-progress">
    <summary><span><span className="mobile-progress-label">{current}</span><span className="small muted">{done} of {entries.length} sections complete</span></span><ChevronDown size={20} aria-hidden="true"/></summary>
    <div className="mobile-progress-body"><ApplicationRail screen={screen} entries={entries}/></div>
  </details>
}

const NAV_KEY = 'dao-nav-collapsed'
const readCollapsed = () => { try { return localStorage.getItem(NAV_KEY) === '1' } catch { return false } }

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
  const { overlay, setOverlay } = useApp()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const forcedLeave = screen.id === '12-1-leave-dialog'
  const forcedHelp = screen.id === '12-7-help-panel'
  const isFlow = screen.shell === 'flow' || screen.id === '09-7-change-impact' || forcedLeave || forcedHelp
  const isSigner = screen.shell === 'signer'
  const isPre = screen.shell === 'pre' || screen.shell === 'status'
  const isPrepare = screen.shell === 'prepare'
  const inBefore = sectionForScreen(screen.id) === 'before'
  const entries = useRailEntries(screen)
  const signerStep = screen.signerStep ?? 1
  const progress = isSigner ? ((signerStep - 1) + .5) / 4 * 100 : entries.filter((entry) => entry.status === 'complete').length / entries.length * 100
  const toggleNav = () => setCollapsed((value) => { const next = !value; try { localStorage.setItem(NAV_KEY, next ? '1' : '0') } catch { /* storage unavailable */ } return next })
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
      {showSidebar && <aside id="app-sidebar" className={`sidebar ${navCollapsed ? 'collapsed' : ''}`} aria-label="Application progress"><div className="sidebar-inner">
        {!isSigner && <button type="button" className="nav-toggle" aria-expanded={!navCollapsed} aria-controls="app-sidebar" onClick={toggleNav}>{navCollapsed ? <PanelLeftOpen size={20}/> : <PanelLeftClose size={20}/>}<span className={navCollapsed ? 'sr-only' : ''}>{navCollapsed ? 'Show menu' : 'Hide menu'}</span></button>}
        {navCollapsed ? <CollapsedRail screen={screen} entries={entries}/> : <>
          <div><h2 className="sidebar-title">{isSigner ? 'Sign for a business account' : 'Open a business account'}</h2><p className="small muted">Boulangerie Laval inc.</p></div>
          {isSigner ? <SignerStepper current={signerStep}/> : <ApplicationRail screen={screen} entries={entries}/>}
        </>}
      </div></aside>}
      {showSidebar && !isSigner && <MobileProgress screen={screen} entries={entries}/>}
      {isPre ? <div className={`preflow-column w${screen.width ?? 640} ${screen.shell === 'status' ? 'status-column' : ''} screen-${screen.id}`}>{children}</div> : isPrepare ? children : <div className="main-column"><div className={`content-column in-flow w${screen.width ?? 736} screen-${screen.id}`}>{children}</div></div>}
    </main><Footer/>{(overlay === 'help' || forcedHelp) && <HelpPanel onClose={() => forcedHelp ? history.back() : setOverlay(null)}/>}{(overlay === 'leave' || forcedLeave) && <LeaveDialog onClose={() => forcedLeave ? history.back() : setOverlay(null)}/>}</div>
}
