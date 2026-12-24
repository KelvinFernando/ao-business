import { For, Show } from 'solid-js'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ViewElement,
  type ViewContent,
  type TransitionEvent,
} from '../runtime'
import { Check, ChevronDown, ChevronLeft, CircleCheck, CircleHelp, Home, Phone } from '@lucide/solid'
import { useLocation, useNavigationType } from '../runtime'
import logo from '../assets/nbc-logo.svg'
import { type ScreenDef } from '../flow/registry'
import {
  applicationSectionOrder,
  BEFORE_LABEL,
  beforeYouApplyParts,
  partForScreen,
  REVIEW_LABEL,
  REVIEW_LOCKED_REASON,
  routeForSection,
  sectionConfigs,
  sectionForScreen,
  type ApplicationSectionId,
} from '../flow/sections'
import { isSectionAvailable, sectionStatus, text, useApp, type SectionState, type Status } from '../state/AppState'
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/solid/accordion'
import { Button as UiButton } from '@ui-sdk/solid/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/solid/collapsible'
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/solid/tooltip'
import { Button, DialogButton, LinkButton, Modal, RailItem, StatusIcon, StatusLine } from '../components/ui'
import { statusWord } from '../components/status'
import { ADVISOR_HOURS, APPLICATION_KEPT_DAYS } from '../config/placeholders'
import { celebrate, glideColumn, motionMs, postCompletion, reducedMotion } from './motion'
const frenchNotice = 'French version coming soon.'
const signerLabels = ['Consent', 'Confirm your details', 'Verify your identity', 'Review and sign']
const signerRoutes = [
  '11-4-signer-consent',
  '11-5-signer-personal-info',
  '11-6-signer-identity',
  '11-7-signer-agreement',
]
function Header(inputProps: { save: boolean; cancel: boolean; language: boolean; stepHelp: boolean; bordered?: boolean }) {
  const _App = useApp()
  const { setOverlay, saveExit, go } = _App
  return (
    <header class={`site-header ${(inputProps.bordered ?? true) ? 'bordered' : ''}`}>
      <a
        class="brand"
        href="#/02-0-start?v=default"
        aria-label="National Bank prototype home"
        onClick={(event) => {
          event.preventDefault()
          go('02-0-start')
        }}
      >
        <img src={logo} alt="National Bank" />
      </a>
      <div class="header-actions">
        {inputProps.stepHelp && (
          <div class="help-group">
            <Phone size={18} />
            <LinkButton class="help-link" onClick={() => setOverlay('help')}>
              <CircleHelp size={24} class="help-link-icon" aria-hidden="true" />
              <span class="help-link-text">Need help with a step?</span>
            </LinkButton>
            <a class="phone-link" href="tel:+1888XXXXXXX">
              1 888 XXX-XXXX
            </a>
          </div>
        )}
        {inputProps.language && (
          <>
            <span class="vertical-divider" />
            <UiButton
              class="language-button"
              lang="fr"
              onClick={() => _App.showToast(frenchNotice)}
            >
              Français
            </UiButton>
          </>
        )}
        {(inputProps.save || inputProps.cancel) && <span class="vertical-divider" />}
        {inputProps.save && (
          <LinkButton class="header-action" onClick={saveExit}>
            <span>
              Save{' '}<span class="action-detail">and finish later</span>
            </span>
          </LinkButton>
        )}
        {inputProps.cancel && <CancelApplication />}
      </div>
    </header>
  )
}
function CancelApplication() {
  const { cancelApplication } = useApp()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <LinkButton class="header-action cancel-header" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span>
          Cancel{' '}<span class="action-detail">application</span>
        </span>
      </LinkButton>
      {open() && (
        <Modal
          title="Cancel your application?"
          onClose={close}
          footer={
            <>
              <DialogButton
                variant="secondary"
                class="confirm-cancel"
                data-agent-confirm="Cancels the application and clears all saved progress"
                onClick={cancelApplication}
              >
                Yes, cancel application
              </DialogButton>
              <DialogButton autofocus onClick={close}>
                Keep application
              </DialogButton>
            </>
          }
        >
          <p>You’ll lose all saved progress. You can’t undo this.</p>
        </Modal>
      )}
    </>
  )
}
function Footer() {
  const _App3 = useApp()
  return (
    <footer class="site-footer">
      <nav class="footer-links" aria-label="Legal">
        <a href="about:blank" target="_blank" rel="noopener">
          Terms of use
        </a>
        <a href="about:blank" target="_blank" rel="noopener">
          Privacy
        </a>
        <a href="about:blank" target="_blank" rel="noopener">
          Security
        </a>
        <a href="about:blank" target="_blank" rel="noopener">
          Accessibility
        </a>
        <LinkButton
          lang="fr"
          data-agent-hidden
          onClick={() => _App3.showToast(frenchNotice)}
        >
          Français
        </LinkButton>
      </nav>
      <span class="copyright">© National Bank of Canada. All rights reserved.</span>
    </footer>
  )
}
function SignerStepper(inputProps: { current: number }) {
  const _App4 = useApp()
  const { go } = _App4
  return (
    <div>
      <p class="step-count">Step {inputProps.current} of 4</p>
      <nav aria-label="Signer steps">
        <ol class="step-list">
          {signerLabels.map((label, index) => {
            const number = index + 1
            const done = number < inputProps.current
            const active = number === inputProps.current
            return (
              <li class="step-item">
                <div class="step-indicator-col">
                  <span class={`step-indicator ${done ? 'done' : active ? 'current' : ''}`}>
                    {done && <Check size={16} />}
                  </span>
                  {index < signerLabels.length - 1 && <span class={`step-connector ${done ? 'done' : ''}`} />}
                </div>
                <div
                  class={`step-label ${done ? 'done' : active ? 'current' : ''}`}
                  aria-current={active ? 'step' : undefined}
                >
                  {done ? (
                    <a
                      href={`#/${signerRoutes[index]}`}
                      onClick={(event) => {
                        event.preventDefault()
                        go(signerRoutes[index])
                      }}
                    >
                      {label}
                    </a>
                  ) : (
                    label
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </nav>
    </div>
  )
}

/* Rail tooltips show only while the rail is folded, where they stand in for the hidden labels. They name the control,
   so the trigger carries no aria-label of its own. */
function RailTip(inputProps: { text: string; enabled: boolean; children: ViewElement }) {
  if (!inputProps.enabled) return inputProps.children
  /* 500ms before the first tip; once one is open, the library opens siblings at once ([data-instant], no fade). */
  return (
    <Tooltip delay={500} type="label">
      <TooltipTrigger
        aria-label={inputProps.text}
        render={(part) => (
          <span {...part} style={{ display: 'contents' }}>
            {inputProps.children}
          </span>
        )}
      />
      <TooltipContent side="right" sideOffset={8} class="tip">
        {inputProps.text}
      </TooltipContent>
    </Tooltip>
  )
}

/* Same words the rail's status line shows, so a spine tooltip reads like the folded label. */
const entryStatusWord = (entry: RailEntry) =>
  statusWord(entry.status, {
    waitingOn: entry.waitingOn,
    ready: entry.ready,
    gate: entry.key === 'review',
  })

/* Review and submit is two steps; they show as rail sub-steps (no separate progress bar). 09-2 edits live in their own sections. */
const reviewSubsteps = [
  {
    label: 'Review your answers',
    routes: ['09-1-review', '09-3-review-dependency'],
  },
  {
    label: 'Sign and submit',
    routes: ['09-6-agreement', '09-5-submit-failed'],
  },
]
interface RailEntry {
  key: string
  label: string
  status: Status
  reason?: string
  waitingOn?: string[]
  current: boolean
  onClick?: () => void
  substeps: {
    label: string
    current: boolean
  }[]
  ready?: boolean
}
function useRailEntries(screen: ScreenDef): () => RailEntry[] {
  const _App5 = useApp()
  const { go, setSection } = _App5
  const location = useLocation()
  const currentSection = sectionForScreen(screen.id)
  const currentPart = partForScreen(screen.id, currentSection)
  const before = () => sectionStatus(_App5.state, 'before')
  const beforeStatus: () => Status = () => (before().status === 'complete' ? 'complete' : 'in_progress')
  const review = () => sectionStatus(_App5.state, 'review')
  const openAboutYou = () => {
    const returnTo =
      screen.id === '02-5-about-you'
        ? ((
            location.state as {
              returnTo?: string
            } | null
          )?.returnTo ?? '01-0-overview')
        : screen.id
    go('02-5-about-you', 'edit', {
      returnTo,
    })
  }
  const openSection = (section: ApplicationSectionId) => {
    if (!isSectionAvailable(_App5.state, section)) return
    const route = routeForSection(_App5.state, section)
    if (_App5.state.sections[section].status === 'not_started')
      setSection(section, {
        status: 'in_progress',
        progress: {
          done: 0,
          total: sectionConfigs[section].parts.length,
        },
      })
    go(route)
  }
  const reasonFor = (section: ApplicationSectionId, current: SectionState) => {
    if (current.status === 'in_progress' && currentSection === section && currentPart)
      return `part ${currentPart} of ${sectionConfigs[section].parts.length}`
    if (current.status === 'complete') return undefined
    return current.reason
  }
  return () => [
    {
      key: 'before',
      label: BEFORE_LABEL,
      status: beforeStatus(),
      reason:
        currentSection === 'before' && beforeStatus() !== 'complete' && currentPart
          ? `part ${currentPart} of ${beforeYouApplyParts.length}`
          : undefined,
      current: currentSection === 'before',
      onClick: beforeStatus() === 'complete' ? openAboutYou : undefined,
      substeps:
        currentSection === 'before' && beforeStatus() !== 'complete'
          ? beforeYouApplyParts.map((part, index) => ({
              label: part.label,
              current: currentPart === index + 1,
            }))
          : [],
    },
    ...applicationSectionOrder.map((section): RailEntry => {
      const current = sectionStatus(_App5.state, section)
      const config = sectionConfigs[section]
      const available = isSectionAvailable(_App5.state, section)
      return {
        key: section,
        label: config.label,
        status: available ? (current.status === 'needs_attention' ? 'in_progress' : current.status) : 'locked',
        reason: available ? reasonFor(section, current) : undefined,
        waitingOn: current.waitingOn,
        current: currentSection === section,
        onClick: available ? () => openSection(section) : undefined,
        substeps:
          config.parts.length > 1
            ? config.parts.map((part, index) => ({
                label: part.label,
                current: currentPart === index + 1,
              }))
            : [],
      }
    }),
    {
      key: 'review',
      label: REVIEW_LABEL,
      status: review().status,
      reason: review().status === 'locked' ? REVIEW_LOCKED_REASON : undefined,
      current: currentSection === 'review',
      onClick: review().status === 'locked' ? undefined : () => go('09-1-review'),
      substeps: reviewSubsteps.map((substep) => ({
        label: substep.label,
        current: substep.routes.includes(screen.id),
      })),
      ready: review().status === 'complete',
    },
  ]
}

/* Running total: the link is the balance line. It counts the four application sections only (never About you, never Review and submit). */
const SECTION_TOTAL = applicationSectionOrder.length
const overviewName = (count: number) => `Application overview, ${count} of ${SECTION_TOTAL} sections complete`

/** Visible "{n} of 5 complete". Only the digit rolls. The link's aria-label carries the full name. */
function OverviewCount(inputProps: { count: number }) {
  return (
    <span class="overview-count" aria-hidden="true">
      <span class="count-roll">
        <span class="count-digit">{inputProps.count}</span>
      </span>{' '}
      of {SECTION_TOTAL} complete
    </span>
  )
}

/* GLOBAL SHELL — Left navigation. Answers “Where am I right now?” Shown from pre-qualification onward.
   In the sidebar it can fold to a spine: labels fade away and the status glyphs stay on their lane (x 40). */
function ApplicationRail(inputProps: {
  screen: ScreenDef
  entries: RailEntry[]
  count: number
  spine?: {
    collapsed: boolean
  }
}) {
  const _App6 = useApp()
  const { go } = _App6
  const onOverview = () => inputProps.screen.id === '01-0-overview'
  return (
    <>
      <RailTip
        enabled={!!inputProps.spine?.collapsed}
        text={`Application overview · ${inputProps.count} of ${SECTION_TOTAL} complete`}
      >
        <UiButton
          class={`overview-home ${onOverview() ? 'current' : ''}`}
          aria-current={onOverview() ? 'page' : undefined}
          aria-label={inputProps.spine?.collapsed ? undefined : overviewName(inputProps.count)}
          onClick={() => go('01-0-overview')}
        >
          <Home size={20} class="overview-home-icon" aria-hidden="true" />
          <span class="overview-home-text rail-fold">
            <span>Application overview</span>
            <OverviewCount count={inputProps.count} />
          </span>
        </UiButton>
      </RailTip>
      <nav class="section-rail" aria-label={inputProps.spine ? 'Steps' : 'Application sections'}>
        <ol class="section-rail-list">
          {/* Keyed, so a save on blur keeps the step that is being pressed. Folding still draws a new list. */}
          <Show when={inputProps.spine?.collapsed ? 'folded' : 'open'} keyed>
            {(_fold) => (
              <For each={inputProps.entries} keyed={(entry) => entry.key}>
                {(entry, index) =>
                  inputProps.spine ? (
                    <StepRow
                      entry={entry()}
                      connector={index() < inputProps.entries.length - 1}
                      collapsed={inputProps.spine.collapsed}
                    />
                  ) : (
                    <RailItem
                      label={entry().label}
                      status={entry().status}
                      reason={entry().reason}
                      waitingOn={entry().waitingOn}
                      current={entry().current}
                      connector={index() < inputProps.entries.length - 1}
                      ready={entry().ready}
                      gate={entry().key === 'review'}
                      onClick={entry().onClick}
                      substeps={entry().substeps}
                    />
                  )
                }
              </For>
            )}
          </Show>
        </ol>
      </nav>
    </>
  )
}

/* RailItem's markup plus a glyph target for the spine. When folded, each glyph is the 44px hit row for its step
   (locked steps stay non-interactive) and carries a "<Step> · <Status>" tooltip. */
function StepRow(inputProps: { entry: RailEntry; connector: boolean; collapsed: boolean }) {
  const status = () => entryStatusWord(inputProps.entry)
  const tip = () => `${inputProps.entry.label} · ${status()}`
  return (
    <li class={`rail-item ${inputProps.entry.current ? 'current' : ''}`}>
      <div class="step-indicator-col">
        {inputProps.collapsed ? (
          inputProps.entry.onClick ? (
            <RailTip enabled text={tip()}>
              <UiButton
                class="spine-glyph"
                aria-current={inputProps.entry.current ? 'step' : undefined}
                onClick={inputProps.entry.onClick}
              >
                <StatusIcon status={inputProps.entry.status} ready={inputProps.entry.ready} />
              </UiButton>
            </RailTip>
          ) : (
            <RailTip enabled text={tip()}>
              <span class="spine-glyph" role="img" tabindex={0}>
                <StatusIcon status={inputProps.entry.status} ready={inputProps.entry.ready} />
              </span>
            </RailTip>
          )
        ) : (
          <StatusIcon status={inputProps.entry.status} ready={inputProps.entry.ready} />
        )}
        {inputProps.connector && (
          <span class={`step-connector ${inputProps.entry.status === 'complete' ? 'done' : ''}`} />
        )}
      </div>
      <div class="rail-item-content rail-fold">
        {inputProps.entry.onClick ? (
          <UiButton
            class="rail-label"
            aria-current={inputProps.entry.current ? 'step' : undefined}
            aria-label={`${inputProps.entry.label}, ${status().toLowerCase()}`}
            onClick={inputProps.entry.onClick}
          >
            {inputProps.entry.label}
          </UiButton>
        ) : (
          <span class="rail-label" aria-current={inputProps.entry.current ? 'step' : undefined}>
            {inputProps.entry.label}
          </span>
        )}
        <StatusLine
          status={inputProps.entry.status}
          reason={inputProps.entry.reason}
          waitingOn={inputProps.entry.waitingOn}
          ready={inputProps.entry.ready}
          gate={inputProps.entry.key === 'review'}
        />
        {inputProps.entry.current && inputProps.entry.substeps.length > 0 && (
          <ol class="substeps">
            {inputProps.entry.substeps.map((substep) => (
              <li class={substep.current ? 'current' : ''} aria-current={substep.current ? 'step' : undefined}>
                {substep.label}
              </li>
            ))}
          </ol>
        )}
      </div>
    </li>
  )
}

/* GLOBAL SHELL — Mobile. Not final: a compact progress control that expands to the full list when needed. */
function MobileProgress(inputProps: { screen: ScreenDef; entries: RailEntry[]; count: number }) {
  const index = () =>
    Math.max(
      0,
      inputProps.entries.findIndex((entry) => entry.current),
    )
  const current = () =>
    inputProps.screen.id === '01-0-overview' ? 'Application overview' : inputProps.entries[index()]?.label
  return (
    <Collapsible class="mobile-progress">
      <CollapsibleTrigger
        class="mobile-progress-trigger"
        aria-label={`Steps menu: ${current()} (${inputProps.count} of ${SECTION_TOTAL} complete)`}
      >
        <span>
          <span class="mobile-progress-label">{current()}</span>
          <span class="small muted">
            {inputProps.count} of {SECTION_TOTAL} sections complete
          </span>
        </span>
        <ChevronDown size={20} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsiblePanel class="mobile-progress-body">
        <ApplicationRail screen={inputProps.screen} entries={inputProps.entries} count={inputProps.count} />
      </CollapsiblePanel>
    </Collapsible>
  )
}

/**
 * Running total trigger: when an application section becomes complete while the shell is mounted, post it to the
 * link once (tick and digit roll) and announce it once. Load, refresh, return and preset loads
 * render the count silently. The post waits for the next screen to commit, so it measures the rail it will land in.
 */
function useRunningTotal(screenId: string, complete: boolean[]) {
  const _App7 = useApp()
  const liveRef = useRef<HTMLParagraphElement | null>(null)
  const key = complete.map((done) => (done ? '1' : '0')).join('')
  const count = complete.filter(Boolean).length
  const last = useRef({
    key,
    count,
    epoch: _App7.presetEpoch,
    screenId,
  })
  const pending = useRef<{
    sections: number[]
    from: number
    message: string
  } | null>(null)
  useLayoutEffect(() => {
    const before = last.current
    last.current = {
      key,
      count,
      epoch: _App7.presetEpoch,
      screenId,
    }
    const flush = () => {
      const post = pending.current
      if (!post) return
      pending.current = null
      postCompletion(post.sections, post.from)
      if (liveRef.current) liveRef.current.textContent = post.message
    }
    if (before.epoch !== _App7.presetEpoch) {
      pending.current = null
      return
    }
    if (before.key !== key) {
      const added = complete.flatMap((done, index) => (done && before.key[index] !== '1' ? [index] : []))
      if (added.length) {
        const label = sectionConfigs[applicationSectionOrder[added[added.length - 1]]].label
        pending.current = {
          sections: added,
          from: before.count,
          message: `${label} is complete. ${count} of ${SECTION_TOTAL} sections complete.`,
        }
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
const readStoredNav = () => {
  try {
    return localStorage.getItem(NAV_KEY)
  } catch {
    return null
  }
}

/* Milestones: rare, first-time moments. Their success glyph plays a short confirmation, but only when the applicant
   got here through an in-app action (a PUSH from go() marked inApp). Reload, deep links, prototype jumps and
   browser back/forward render it at rest. */
const MILESTONES = new Set(['09-4-submitted', '06-4-idv-verified', '10-4-account-open', '11-8-signer-done'])
function useMilestoneArrival(screenId: string) {
  const location = useLocation()
  const navigationType = useNavigationType()
  const inApp =
    navigationType === 'PUSH' &&
    (
      location.state as {
        inApp?: boolean
      } | null
    )?.inApp === true
  useLayoutEffect(
    () => {
      if (!inApp || !MILESTONES.has(screenId)) return
      celebrate(document.querySelector('#main-content .icon-circle.success.large'))
    },
    () => [location.key, screenId, inApp],
  )
}

/**
 * Fold flag: the sidebar backdrop, seam handle, divider, clip-path and chevron only transition
 * while the user's own Hide/Show press is running. Route changes, resizes and breakpoint crossings snap.
 * Layout switches once at t=0; all motion runs on the compositor (zero width/flex-basis/padding-left tweens).
 * Under reduced motion the flag never goes up; only the rail-label crossfade plays.
 */
function useFolding(collapsed: () => boolean) {
  const [folding, setFolding] = useState(false)
  const timer = useRef(0)
  const prevColumnLeft = useRef<number | null>(null)
  const columnAnim = useRef<Animation | null>(null)
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      columnAnim.current?.cancel()
    },
    () => [],
  )
  const stop = () => {
    window.clearTimeout(timer.current)
    setFolding(false)
  }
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
  useLayoutEffect(
    () => {
      const from = prevColumnLeft.current
      if (from === null) return
      prevColumnLeft.current = null
      const column = document.querySelector('.flow-body .content-column')
      if (!column) return
      const dx = from - column.getBoundingClientRect().left
      columnAnim.current = glideColumn(column, dx, collapsed())
    },
    () => [collapsed()],
  )
  const onTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (event.propertyName === 'transform' && event.target === event.currentTarget) stop()
  }
  return {
    get folding() {
      return folding()
    },
    start,
    onTransitionEnd,
  }
}
const helpQuestions = [
  {
    value: 'names',
    question: 'What’s the difference between the legal name and the trade name?',
    answer:
      'The legal name is the one on your registration documents, for example “Boulangerie Laval inc.”. The trade name is the name customers see on your sign or website. Leave it blank if it’s the same.',
  },
  {
    value: 'structure',
    question: 'Which business structure should I choose?',
    answer: 'Choose the structure shown on your registration documents.',
  },
  {
    value: 'documents',
    question: 'Which documents will I need for this step?',
    answer: 'We’ll tell you exactly which documents are needed before you upload.',
  },
]
function HelpPanel(inputProps: { onClose: () => void }) {
  const _App8 = useApp()
  /* Modal side sheet: an outside press closes it (light dismiss) only here; change-impact and leave stay explicit-close. */
  const { showToast } = _App8
  return (
    <Modal
      side
      title="Contact customer service"
      header={<p class="helper">Help with your application</p>}
      closeLabel="Close help panel"
      onClose={inputProps.onClose}
    >
      <div class="side-panel-body">
        <div class="panel">
          <span class="icon-circle">
            <Phone size={22} />
          </span>
          <span class="helper">Call customer service</span>
          <a href="tel:+1888XXXXXXX" class="help-phone">
            1 888 XXX-XXXX
          </a>
          <p>Monday to Friday, {ADVISOR_HOURS} (Eastern time)</p>
          <Button onClick={() => showToast('Callback request registered')}>Request a callback</Button>
          <p class="xsmall muted">
            Choose a time and an advisor will call you at (450) 555-0137. Your application stays saved while you wait.
          </p>
        </div>
        <h3 id="help-questions">Questions about this step</h3>
        <Accordion multiple defaultValue={['names']} aria-labelledby="help-questions" class="disclosure-list">
          {helpQuestions.map((item) => (
            <AccordionItem value={item.value} class="disclosure">
              <AccordionHeader render={(part) => <h4 {...part} />}>
                <AccordionTrigger class="disclosure-trigger">
                  {item.question}
                  <ChevronDown size={16} aria-hidden="true" />
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel class="disclosure-body">{item.answer}</AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
      <div class="side-panel-footer">
        <CircleCheck size={18} color="var(--color-success)" aria-hidden="true" />
        <span class="small">Your progress is saved. Close this panel to go back to where you were.</span>
      </div>
    </Modal>
  )
}
function LeaveDialog(inputProps: { section: string; onClose: () => void }) {
  const _App9 = useApp()
  const { go } = _App9
  return (
    <Modal
      title="Leave this application?"
      onClose={inputProps.onClose}
      footer={
        <>
          <DialogButton variant="secondary" onClick={inputProps.onClose}>
            Stay here
          </DialogButton>
          <DialogButton onClick={() => go('12-2-application-saved')}>Save and finish later</DialogButton>
        </>
      }
    >
      <p>
        <CircleCheck size={16} color="var(--color-success)" />{' '}
        <strong>Your progress up to {inputProps.section} is saved.</strong>
      </p>
      <p class="small">
        We’ll email a link to {text(_App9.state.data.email, 'marie@boulangerielaval.ca')} so you can pick up where you
        left off. Saved applications are kept for {APPLICATION_KEPT_DAYS} days.
      </p>
    </Modal>
  )
}
export function Shell(inputProps: { screen: ScreenDef; children: ViewContent }) {
  const _App0 = useApp()
  const { setOverlay } = _App0
  const location = useLocation()
  const [storedNav, setStoredNav] = useState(readStoredNav)
  const collapsed = () => storedNav() === '1'
  const fold = useFolding(collapsed)
  useMilestoneArrival(inputProps.screen.id)
  const forcedLeave = () => inputProps.screen.id === '12-1-leave-dialog'
  const forcedHelp = () => inputProps.screen.id === '12-7-help-panel'
  const isAboutYouEdit = () =>
    inputProps.screen.id === '02-5-about-you' && new URLSearchParams(location.search).get('v') === 'edit'
  const isFlow = () =>
    inputProps.screen.shell === 'flow' ||
    inputProps.screen.id === '09-7-change-impact' ||
    forcedLeave() ||
    forcedHelp() ||
    isAboutYouEdit()
  const isSigner = () => inputProps.screen.shell === 'signer'
  const isPre = () => !isFlow() && (inputProps.screen.shell === 'pre' || inputProps.screen.shell === 'status')
  const isPrepare = () => inputProps.screen.shell === 'prepare'
  const inBefore = () => sectionForScreen(inputProps.screen.id) === 'before'
  const entries = useRailEntries(inputProps.screen)
  const complete = () =>
    applicationSectionOrder.map((section) => sectionStatus(_App0.state, section).status === 'complete')
  const count = () => complete().filter(Boolean).length
  const liveRef = useRunningTotal(inputProps.screen.id, complete())
  const signerStep = () => inputProps.screen.signerStep ?? 1
  const progress = () =>
    isSigner()
      ? ((signerStep() - 1 + 0.5) / 4) * 100
      : (entries().filter((entry) => entry.status === 'complete').length / entries().length) * 100
  const toggleNav = () => {
    const next = collapsed() ? '0' : '1'
    fold.start()
    setStoredNav(next)
    try {
      localStorage.setItem(NAV_KEY, next)
    } catch {
      /* storage unavailable */
    }
  }
  useEffect(
    () => {
      document.title = `${inputProps.screen.title}${isSigner() ? `: Step ${signerStep()} of 4` : ''} — National Bank`
      const heading = () => document.querySelector<HTMLElement>('#main-content h1')
      // A screen loads its code on the first visit, so its heading can arrive after the shell.
      const late = new MutationObserver(() => {
        if (!heading()) return
        late.disconnect()
        if (document.activeElement === document.body) heading()?.focus()
      })
      const timer = window.setTimeout(() => {
        const main = document.getElementById('main-content')
        if (heading()) heading()?.focus()
        else if (main) late.observe(main, { childList: true, subtree: true })
      }, 0)
      return () => {
        window.clearTimeout(timer)
        late.disconnect()
      }
    },
    () => [location.pathname, inputProps.screen.title, isSigner(), signerStep()],
  )
  if (inputProps.screen.shell === 'email')
    return (
      <>
        <main id="main-content">{inputProps.children}</main>
        {_App0.overlay === 'help' && <HelpPanel onClose={() => setOverlay(null)} />}
      </>
    )
  const showSidebar = () => isFlow() || isSigner()
  const navCollapsed = () => collapsed() && !isSigner()
  return (
    <div class="app-shell">
      <a
        class="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          document.querySelector<HTMLElement>('#main-content h1')?.focus()
          document.getElementById('main-content')?.scrollIntoView()
        }}
      >
        Skip to main content
      </a>
      {/* Saving only means something once the applicant is verified, so “Save and finish later” starts after About you. */}
      <Header
        stepHelp={inputProps.screen.id !== '12-3-application-cancelled'}
        save={showSidebar() && (!inBefore() || isAboutYouEdit()) && !forcedLeave() && !forcedHelp()}
        cancel={inputProps.screen.shell === 'flow' && inputProps.screen.id !== '05-2-person' && !_App0.state.submitted}
        language={inputProps.screen.shell === 'pre' && inputProps.screen.id.startsWith('02') && !isAboutYouEdit()}
        bordered={!showSidebar()}
      />
      {showSidebar() && (
        <div class="progress-track" aria-hidden="true">
          <div
            class="progress-fill"
            style={
              {
                '--progress': progress() / 100,
              } as import('@solidjs/web').JSX.CSSProperties
            }
          />
        </div>
      )}
      <main
        id="main-content"
        class={isPre() ? 'preflow-main' : isPrepare() ? 'prepare-body' : 'flow-body'}
        data-folding={(fold.folding && showSidebar()) || undefined}
      >
        {/* Keyed per shell: flow and signer never share an <aside>, so the signer's forced-open rail never plays the fold. */}
        {showSidebar() && (
          <aside
            id="app-sidebar"
            class={`sidebar ${navCollapsed() ? 'collapsed' : ''}`}
            aria-label="Application steps"
            onTransitionEnd={fold.onTransitionEnd}
          >
            <div class="sidebar-inner">
              <div class="sidebar-heading rail-fold">
                <p class="sidebar-title">{isSigner() ? 'Sign for a business account' : 'Open a business account'}</p>
                <p class="small muted">{_App0.state.legalName || 'New business application'}</p>
              </div>
              {/* Seam handle: sits on the sidebar edge, centred on the title row, and travels with the edge. */}
              {!isSigner() && (
                <RailTip enabled text={navCollapsed() ? 'Show steps' : 'Hide steps'}>
                  <UiButton
                    aria-label={navCollapsed() ? 'Show steps' : 'Hide steps'}
                    class="seam-handle"
                    aria-expanded={!navCollapsed() ? 'true' : 'false'}
                    aria-controls="app-sidebar"
                    onClick={toggleNav}
                  >
                    <span class="seam-handle-circle">
                      <ChevronLeft size={16} aria-hidden="true" />
                    </span>
                  </UiButton>
                </RailTip>
              )}
              {isSigner() ? (
                <SignerStepper current={signerStep()} />
              ) : (
                <ApplicationRail
                  screen={inputProps.screen}
                  entries={entries()}
                  count={count()}
                  spine={{
                    collapsed: navCollapsed(),
                  }}
                />
              )}
            </div>
          </aside>
        )}
        {showSidebar() && !isSigner() && (
          <MobileProgress screen={inputProps.screen} entries={entries()} count={count()} />
        )}
        {/* Keyed per shell kind: a pre → flow switch mounts a fresh column, so no padding tween can fire on arrival. */}
        {isPre() ? (
          <div
            class={`preflow-column w${inputProps.screen.width ?? 640} ${inputProps.screen.shell === 'status' ? 'status-column' : ''} screen-${inputProps.screen.id}`}
          >
            {inputProps.children}
          </div>
        ) : isPrepare() ? (
          inputProps.children
        ) : (
          <div class="main-column">
            <div class={`content-column in-flow w${inputProps.screen.width ?? 736} screen-${inputProps.screen.id}`}>
              {inputProps.children}
            </div>
          </div>
        )}
      </main>
      <Footer />
      <p
        ref={(el) => {
          liveRef.current = el
        }}
        class="sr-only"
        aria-live="polite"
        data-rail-live=""
      />
      {(_App0.overlay === 'help' || forcedHelp()) && (
        <HelpPanel onClose={() => (forcedHelp() ? history.back() : setOverlay(null))} />
      )}
      {(_App0.overlay === 'leave' || forcedLeave()) && (
        <LeaveDialog
          section={entries().find((entry) => entry.current)?.label ?? BEFORE_LABEL}
          onClose={() => (forcedLeave() ? history.back() : setOverlay(null))}
        />
      )}
    </div>
  )
}
