import { copyLink } from '../clipboard'
import { useEffect, useRef, useState } from '../runtime'
import { createPortal } from '../runtime'
import { useLocation } from '../runtime'
import { ArrowLeft, ArrowRight, ChevronDown, Copy, GripHorizontal, RotateCcw, Search, X } from '@lucide/solid'
import { Button } from '@ui-sdk/solid/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from '@ui-sdk/solid/command'
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/solid/popover'
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/solid/segmented-control'
import { nextRoute, personaFor, screenGroups, screens, variantsFor, type ScreenDef } from '../flow/registry'
import { useApp } from '../state/AppState'
import { PrototypeBadge } from './PrototypeBadge'

const badgeSeenKey = 'dco-prototype-badge-seen'
let seenWithoutStorage = false

function takeBadgeIntro() {
  try {
    if (sessionStorage.getItem(badgeSeenKey)) return false
    sessionStorage.setItem(badgeSeenKey, '1')
    return true
  } catch {
    if (seenWithoutStorage) return false
    seenWithoutStorage = true
    return true
  }
}

export function GlassControl(inputProps: { screen: ScreenDef }) {
  const _App = useApp()
  const { go: goInFlow, reset, showToast, set, setSubmitFailNext, setIdvResult, applyPreset } = _App
  const location = useLocation()
  const go = (route: string, variant = 'default') =>
    goInFlow(route, variant, {
      prototypeJump: true,
    })
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<{
    x: number
    y: number
  } | null>(() => {
    try {
      return JSON.parse(localStorage.getItem('dco-glass-position') ?? 'null')
    } catch {
      return null
    }
  })
  const [dragging, setDragging] = useState(false)
  const barRef = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{
    x: number
    y: number
    px: number
    py: number
  } | null>(null)
  const variants = () => variantsFor(inputProps.screen)
  const persona = () => personaFor(inputProps.screen)
  const last = useRef<{
    applicant: string
    signer: string
  }>({
    applicant: '02-0-start',
    signer: '11-1-invitation-email',
  })
  useEffect(
    () => {
      last.current[persona()] = inputProps.screen.id
    },
    () => [persona(), inputProps.screen.id],
  )
  useEffect(
    () => {
      const closeOnNavigate = () => {
        const routeId = window.location.hash.replace(/^#\//, '').split('?')[0]
        if (routeId !== inputProps.screen.id) setOpen(false)
      }
      window.addEventListener('hashchange', closeOnNavigate)
      return () => window.removeEventListener('hashchange', closeOnNavigate)
    },
    () => [inputProps.screen.id],
  )
  const changePersona = () => {
    const target = persona() === 'applicant' ? 'signer' : 'applicant'
    go(last.current[target])
  }
  const move = (direction: 1 | -1) => {
    const target = nextRoute(inputProps.screen, direction)
    go(target.id, target.variant)
  }
  useEffect(
    () => {
      const listener = (event: KeyboardEvent) => {
        const routeId = window.location.hash.replace(/^#\//, '').split('?')[0]
        const active = screens.find((candidate) => candidate.id === routeId) ?? screens[0]
        const activeVariants = variantsFor(active)
        const activePersona = personaFor(active)
        const tag = event.target instanceof HTMLElement ? event.target.tagName : ''
        const form = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)
        const moveTo = (direction: 1 | -1) => {
          const target = nextRoute(active, direction)
          go(target.id, target.variant)
        }
        const variantTo = (direction: 1 | -1) => {
          const i = activeVariants.findIndex((v) => v.id === active.id)
          const target = activeVariants[(i + direction + activeVariants.length) % activeVariants.length]
          go(target.id, target.variant)
        }
        if (event.altKey && event.key === 'ArrowRight') {
          event.preventDefault()
          moveTo(1)
        } else if (event.altKey && event.key === 'ArrowLeft') {
          event.preventDefault()
          moveTo(-1)
        } else if (event.altKey && event.key === 'ArrowDown') {
          event.preventDefault()
          variantTo(1)
        } else if (event.altKey && event.key === 'ArrowUp') {
          event.preventDefault()
          variantTo(-1)
        } else if (event.altKey && event.key.toLowerCase() === 'k') {
          event.preventDefault()
          setOpen(true)
        } else if (event.altKey && event.key.toLowerCase() === 'p') {
          event.preventDefault()
          const target = activePersona === 'applicant' ? 'signer' : 'applicant'
          go(last.current[target])
        } else if (event.key === 'Escape') {
          setOpen(false)
        } else if (!form && event.key === '/') {
          event.preventDefault()
          setOpen(true)
        }
      }
      window.addEventListener('keydown', listener)
      return () => window.removeEventListener('keydown', listener)
    },
    () => [go],
  )
  useEffect(
    () => {
      const up = () => {
        if (drag.current) {
          drag.current = null
          setDragging(false)
          localStorage.setItem('dco-glass-position', JSON.stringify(position()))
        }
      }
      const moveMouse = (event: MouseEvent) => {
        if (drag.current)
          setPosition({
            x: Math.max(8, Math.min(window.innerWidth - 220, drag.current.px + event.clientX - drag.current.x)),
            y: Math.max(8, Math.min(window.innerHeight - 70, drag.current.py + event.clientY - drag.current.y)),
          })
      }
      window.addEventListener('mouseup', up)
      window.addEventListener('mousemove', moveMouse)
      return () => {
        window.removeEventListener('mouseup', up)
        window.removeEventListener('mousemove', moveMouse)
      }
    },
    () => [position()],
  )
  if (new URLSearchParams(location.search).get('clean') === '1') return null
  const showBadge = takeBadgeIntro()
  const personaScreens = () => screens.filter((s) => personaFor(s) === persona())
  const action = (label: string, fn: () => void) => (
    <Button class="glass-btn" onClick={fn}>
      {label}
    </Button>
  )
  const actions: import('solid-js').Element[] = []
  if (inputProps.screen.id === '01-0-overview') {
    ;(
      [
        ['Fresh', 'fresh'],
        ['Midway', 'midway'],
        ['Ready', 'ready'],
        ['Returning', 'returning'],
        ['After change', 'after-change'],
      ] as const
    ).forEach(([label, preset]) => actions.push(action(`Preset: ${label}`, () => applyPreset(preset))))
  }
  if (['02-6-verify-phone', '02-7-verify-phone-wrong-code', '11-2-verify-code'].includes(inputProps.screen.id)) {
    const key = inputProps.screen.id.startsWith('11') ? 'signerCode' : 'phoneCode'
    actions.push(
      action('Fill correct code (123456)', () => set(key, '123456')),
      action('Fill wrong code', () => set(key, '381904')),
    )
  }
  if (inputProps.screen.id === '04-2-address')
    actions.push(
      action('Show suggestions', () =>
        window.dispatchEvent(
          new CustomEvent('dco-address', {
            detail: 'suggestions',
          }),
        ),
      ),
      action('No results', () =>
        window.dispatchEvent(
          new CustomEvent('dco-address', {
            detail: 'none',
          }),
        ),
      ),
    )
  if (
    [
      '04-5-documents',
      '04-6-documents-error',
      '10-2-action-required',
      '10-2b-uploading',
      '10-2c-upload-failed',
    ].includes(inputProps.screen.id)
  )
    actions.push(
      action('Upload succeeds', () => {
        window.dispatchEvent(
          new CustomEvent('dco-upload', {
            detail: 'success',
          }),
        )
        if (inputProps.screen.id.startsWith('10')) go('10-3-under-review')
      }),
      action('Upload fails', () => {
        window.dispatchEvent(
          new CustomEvent('dco-upload', {
            detail: 'failure',
          }),
        )
        if (inputProps.screen.id.startsWith('10')) go('10-2c-upload-failed', 'failed')
      }),
    )
  if (
    [
      '06-1-idv-get-ready',
      '06-1b-idv-error',
      '06-1c-idv-one-option',
      '06-2-idv-photo',
      '06-3d-idv-flinks',
      '06-3e-idv-flinks-error',
      '06-3f-idv-flinks-bank',
      '11-6-signer-identity',
    ].includes(inputProps.screen.id)
  ) {
    actions.push(
      action('Result: Verified', () => {
        setIdvResult('verified', inputProps.screen.id === '11-6-signer-identity')
        go(inputProps.screen.id === '11-6-signer-identity' ? '11-7-signer-agreement' : '06-4-idv-verified')
      }),
      action('Result: Method failed', () => {
        const signer = inputProps.screen.id === '11-6-signer-identity'
        setIdvResult('retry', signer)
        go(signer ? '11-6-signer-identity' : '06-1b-idv-error', 'error')
      }),
      action('Result: In branch', () => {
        const signer = inputProps.screen.id === '11-6-signer-identity'
        setIdvResult('assisted', signer)
        if (!signer) _App.setSection('you_id', { status: 'complete' })
        go(signer ? '11-7-signer-agreement' : '07-1-tax-residency')
      }),
    )
  }
  if (['09-1-review', '09-6-agreement', '09-5-submit-failed'].includes(inputProps.screen.id))
    actions.push(
      action(_App.state.submitFailNext ? 'Next submit succeeds' : 'Next submit fails', () =>
        setSubmitFailNext(!_App.state.submitFailNext),
      ),
    )
  if (
    ['09-4-submitted', '10-1-status-waiting-signer', '10-1b-reminder-sent'].includes(inputProps.screen.id) &&
    _App.state.data.structure !== 'Sole proprietorship' &&
    _App.state.data.lucSigner &&
    !_App.state.data.lucSigned
  )
    actions.push(
      action('Luc signs', () => {
        set('lucSigned', true)
        if (!_App.state.data.branchVerification && !_App.state.data.signerBranchVerification) go('10-3-under-review')
      }),
    )
  if (inputProps.screen.id === '10-3-under-review')
    actions.push(
      action('Bank requests a document', () => go('10-2-action-required')),
      action('Approve', () => go('10-4-account-open')),
      action('Decline', () => go('10-5-not-approved')),
    )
  if (inputProps.screen.id === '11-1-invitation-email')
    actions.push(action('Link expired', () => go('11-2b-link-expired', 'expired')))
  if (inputProps.screen.shell === 'flow' || inputProps.screen.shell === 'signer')
    actions.push(
      action('Make page dirty', () => {
        set('presenterDirty', true)
        showToast('Page is dirty — Save and finish later will show the leave dialog')
      }),
    )
  const barStyle = () =>
    position()
      ? {
          left: position()!.x + 'px',
          top: position()!.y + 'px',
          bottom: 'auto',
          transform: 'none',
        }
      : undefined
  const copy = async () => {
    const copied = await copyLink(window.location.href)
    showToast(copied ? 'Link copied' : 'Copy the link from your address bar.')
  }
  return createPortal(
    <div data-prototype-control>
      <Popover open={open()} onOpenChange={setOpen}>
        <PopoverContent
          class="glass prototype-panel"
          anchor="#prototype-bar"
          side="top"
          sideOffset={12}
          collisionPadding={16}
          initialFocus="[data-slot=command-input]"
        >
          <div class="row-between">
            <PopoverTitle render={(part) => <strong {...part} />}>Prototype controls</PopoverTitle>
            <PopoverClose class="glass-btn" aria-label="Close prototype panel">
              <X size={16} aria-hidden="true" />
            </PopoverClose>
          </div>
          <Command
            class="prototype-command"
            filter="contains"
            onAction={(value) => {
              const target = screens.find((item) => item.id === value)
              if (target) go(target.id, target.variant)
            }}
          >
            <div class="prototype-search-row">
              <Search size={16} aria-hidden="true" />
              <CommandInput
                class="prototype-search"
                placeholder="Find a screen by code or title"
                aria-label="Find a screen"
              />
            </div>
            <CommandEmpty class="small muted">No screens match.</CommandEmpty>
            <CommandList class="prototype-list" aria-label="All screens">
              {screenGroups.map((group) => {
                const items = personaScreens().filter((s) => s.group === group)
                if (!items.length) return null
                return (
                  <CommandGroup>
                    <CommandGroupLabel class="prototype-group">{group}</CommandGroupLabel>
                    {items.map((item) => (
                      <CommandItem
                        value={item.id}
                        label={`${item.code} ${item.title}`}
                        class={`prototype-screen ${item.id === inputProps.screen.id ? 'current' : ''}`}
                        aria-current={item.id === inputProps.screen.id ? 'page' : undefined}
                      >
                        <span class="code">{item.code}</span>
                        <span class="grow">{item.title}</span>
                        {item.concept && <span class="badge warning">Concept</span>}
                        {variantsFor(item).length > 1 && <span class="badge">{variantsFor(item).length}</span>}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )
              })}
            </CommandList>
          </Command>
          {actions.length > 0 && (
            <div class="prototype-actions">
              <strong class="small">Screen actions</strong>
              <div class="prototype-action-row">{actions}</div>
            </div>
          )}
          <div class="prototype-utilities">
            <Button
              class="glass-btn"
              onClick={reset}
              data-agent-confirm="Clears every answer in the prototype and starts over"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset demo data
            </Button>
            <Button class="glass-btn" onClick={copy}>
              <Copy size={14} aria-hidden="true" />
              Copy link to this state
            </Button>
          </div>
        </PopoverContent>
        <div
          ref={(el) => {
            barRef.current = el
          }}
          id="prototype-bar"
          class={`glass prototype-bar ${dragging() ? 'dragging' : ''}`}
          style={barStyle()}
          role="group"
          aria-label="Prototype controls"
        >
          {showBadge && <PrototypeBadge />}
          <Button class="glass-btn prototype-prev" onClick={() => move(-1)} aria-label="Previous screen">
            <ArrowLeft size={16} aria-hidden="true" />
            Prev
          </Button>
          <PopoverTrigger
            class="glass-btn screen-jump selected"
            aria-label={`Screen jumper, current screen ${inputProps.screen.code}`}
          >
            <span
              aria-hidden="true"
              style={{
                color: persona() === 'applicant' ? 'var(--color-primary)' : 'var(--color-navy600)',
              }}
            >
              ●
            </span>
            <span class="muted">{inputProps.screen.code}</span>
            <span class="screen-jump-title">{inputProps.screen.title}</span>
            <ChevronDown size={14} aria-hidden="true" />
          </PopoverTrigger>
          {variants().length === 1 ? (
            <span
              class="variant-chips xsmall muted"
              style={{
                padding: '0 8px',
              }}
            >
              No variations
            </span>
          ) : (
            <SegmentedControl
              class="variant-chips"
              aria-label="Screen variants"
              value={inputProps.screen.id}
              onValueChange={(value) => {
                const target = variants().find((item) => item.id === value)
                if (target) go(target.id, target.variant)
              }}
            >
              {variants().map((item) => (
                <SegmentedControlItem
                  value={item.id}
                  class={`glass-btn ${item.id === inputProps.screen.id ? 'selected' : ''}`}
                >
                  {item.title}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          )}
          <SegmentedControl
            class="persona-toggle"
            aria-label="Persona"
            value={persona()}
            onValueChange={(value) => {
              if (value && value !== persona()) changePersona()
            }}
          >
            <SegmentedControlItem value="applicant" class={`glass-btn ${persona() === 'applicant' ? 'selected' : ''}`}>
              Applicant
            </SegmentedControlItem>
            <SegmentedControlItem value="signer" class={`glass-btn ${persona() === 'signer' ? 'selected' : ''}`}>
              Signer
            </SegmentedControlItem>
          </SegmentedControl>
          <Button class="glass-btn prototype-next" onClick={() => move(1)} aria-label="Next screen">
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </Button>
          <span
            class="prototype-grip"
            aria-hidden="true"
            title="Drag to move · double-click to centre"
            style={{
              cursor: 'grab',
              padding: '8px',
              'touch-action': 'none',
            }}
            onDblClick={() => {
              setPosition(null)
              localStorage.removeItem('dco-glass-position')
            }}
            onMouseDown={(e) => {
              drag.current = {
                x: e.clientX,
                y: e.clientY,
                px: position()?.x ?? window.innerWidth / 2 - 400,
                py: position()?.y ?? window.innerHeight - 80,
              }
              setDragging(true)
            }}
          >
            <GripHorizontal size={16} />
          </span>
        </div>
      </Popover>
    </div>,
    document.body,
  )
}
