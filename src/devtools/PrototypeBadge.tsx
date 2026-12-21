import { useRive } from './rive'
import { Button as UiButton } from '@ui-sdk/solid/button'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from '../runtime'
import { easeToken, motionMs, reducedMotion } from '../shell/motion'
type Point = {
  x: number
  y: number
}
type Pose = {
  x: number
  y: number
  rotation: number
  scale: number
  opacity: number
}
type Rect = {
  left: number
  top: number
  width: number
  height: number
}
type Sample = Point & {
  time: number
}
type Phase = 'idle' | 'dragging' | 'returning' | 'falling'
type DragSession = {
  pointerId: number
  start: Point
  origin: Point
  nav: HTMLElement
  rect: Rect | null
  samples: Sample[]
  pose: Pose
  dragging: boolean
}
const restPose: Pose = {
  x: 0,
  y: 0,
  rotation: 0,
  scale: 1,
  opacity: 1,
}
const dragThreshold = 6
const DRAG_SCALE = 1.04
/* Rive scheduling intervals, not animation durations: how long the jump plays and the idle gap between jumps. */
const JUMP_HOLD_MS = 1200
const IDLE_MIN_MS = 3200
const IDLE_SPREAD_MS = 4800
/* Physics windows for the throw: velocity sampling and the safety stop for a fall that never leaves the screen. */
const VELOCITY_WINDOW_MS = 120
const FALL_TIMEOUT_MS = 5000
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const readRect = (element: HTMLElement): Rect => {
  const { left, top, width, height } = element.getBoundingClientRect()
  return {
    left,
    top,
    width,
    height,
  }
}
const poseTransform = (pose: Pose) =>
  `translate3d(${pose.x}px, ${pose.y}px, 0) rotate(${pose.rotation}deg) scale(${pose.scale})`
export function PrototypeBadge() {
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const frame = useRef<number | null>(null)
  const exitAnimation = useRef<Animation | null>(null)
  const drag = useRef<DragSession | null>(null)
  const badgeRef = useRef<HTMLDivElement | null>(null)
  const motionRef = useRef<HTMLDivElement | null>(null)
  /* The live on-screen pose. It is written straight to the element's style, independent of reactive state. */
  const poseRef = useRef<Pose>(restPose)
  /* The untransformed button rect of the last drag, reused when a return is grabbed mid-flight. */
  const lastRect = useRef<Rect | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [interacted, setInteracted] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const _Rive = useRive({
    src: '/prototype.riv',
    artboard: 'Prototype Badge',
    stateMachines: 'Prototype idle',
    autoplay: true,
  })
  const { RiveComponent } = _Rive
  useEffect(
    () => () => {
      if (resumeTimer.current) clearTimeout(resumeTimer.current)
      if (jumpTimer.current) clearTimeout(jumpTimer.current)
      if (frame.current) cancelAnimationFrame(frame.current)
      exitAnimation.current?.cancel()
    },
    () => [],
  )
  const applyPose = (pose: Pose) => {
    poseRef.current = pose
    const element = motionRef.current
    if (!element) return
    const atRest = pose.x === 0 && pose.y === 0 && pose.rotation === 0 && pose.scale === 1 && pose.opacity === 1
    element.style.transform = atRest ? '' : poseTransform(pose)
    element.style.opacity = pose.opacity === 1 ? '' : String(pose.opacity)
  }
  const clearResumeTimer = () => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current)
    resumeTimer.current = null
  }
  const cancelMotion = () => {
    if (frame.current) cancelAnimationFrame(frame.current)
    frame.current = null
    exitAnimation.current?.cancel()
    exitAnimation.current = null
  }

  /* Pause the idle loop and the jump timer while the badge is off-screen. */
  useEffect(
    () => {
      const badge = badgeRef.current
      if (!badge || typeof IntersectionObserver === 'undefined') return
      const observer = new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1]
        if (entry) setOnScreen(entry.isIntersecting)
      })
      observer.observe(badge)
      return () => observer.disconnect()
    },
    () => [dismissed()],
  )
  const pausedOffScreen = useRef(false)
  useEffect(
    () => {
      if (!_Rive.rive || dismissed()) return
      if (!onScreen()) {
        _Rive.rive?.pause()
        pausedOffScreen.current = true
      } else if (pausedOffScreen.current) {
        pausedOffScreen.current = false
        _Rive.rive?.play('Prototype idle')
      }
    },
    () => [_Rive.rive, onScreen(), dismissed()],
  )
  useEffect(
    () => {
      if (!_Rive.rive || phase() !== 'idle' || dismissed() || !onScreen() || reducedMotion()) return
      let cancelled = false
      const scheduleJump = () => {
        jumpTimer.current = setTimeout(
          () => {
            if (cancelled) return
            if (document.hidden) {
              scheduleJump()
              return
            }
            const badge = badgeRef.current
            if (!badge || getComputedStyle(badge).visibility === 'hidden') return
            _Rive.rive?.stop('Prototype idle')
            _Rive.rive?.stop('Happy jump')
            _Rive.rive?.play('Happy jump')
            resumeTimer.current = setTimeout(() => {
              if (cancelled) return
              _Rive.rive?.stop('Happy jump')
              _Rive.rive?.play('Prototype idle')
              scheduleJump()
            }, JUMP_HOLD_MS)
          },
          IDLE_MIN_MS + Math.random() * IDLE_SPREAD_MS,
        )
      }
      scheduleJump()
      return () => {
        cancelled = true
        if (jumpTimer.current) clearTimeout(jumpTimer.current)
        if (resumeTimer.current) clearTimeout(resumeTimer.current)
        jumpTimer.current = null
        resumeTimer.current = null
      }
    },
    () => [_Rive.rive, phase(), dismissed(), onScreen()],
  )
  const settle = () => {
    frame.current = null
    applyPose(restPose)
    setInteracted(false)
    setPhase('idle')
  }
  const returnToNav = (session: DragSession) => {
    cancelMotion()
    const start = session.pose
    const duration = reducedMotion() ? 0 : motionMs('state')
    if (duration <= 0) {
      settle()
      return
    }
    setPhase('returning')
    const startedAt = performance.now()
    const tick = (now: number) => {
      const progress = clamp((now - startedAt) / duration, 0, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const remaining = 1 - eased
      applyPose({
        x: start.x * remaining,
        y: start.y * remaining,
        rotation: start.rotation * remaining,
        scale: start.scale + (1 - start.scale) * eased,
        opacity: 1,
      })
      if (progress < 1) {
        frame.current = requestAnimationFrame(tick)
        return
      }
      settle()
    }
    frame.current = requestAnimationFrame(tick)
  }
  const releaseVelocity = (samples: Sample[]) => {
    const last = samples[samples.length - 1]
    const recent = samples.filter((sample) => last.time - sample.time <= VELOCITY_WINDOW_MS)
    const first = recent[0] ?? last
    const elapsed = Math.max(16, last.time - first.time)
    return {
      x: clamp(((last.x - first.x) / elapsed) * 1000, -1600, 1600),
      y: clamp(((last.y - first.y) / elapsed) * 1000, -1400, 1200),
    }
  }
  const fallAndDismiss = (rect: Rect, start: Pose, velocity: Point) => {
    cancelMotion()
    setInteracted(true)
    setPhase('falling')
    if (reducedMotion()) {
      applyPose({
        ...start,
        rotation: 0,
        scale: 1,
        opacity: 1,
      })
      const element = motionRef.current
      const duration = motionMs('exit')
      if (!element || typeof element.animate !== 'function' || duration <= 0) {
        setDismissed(true)
        return
      }
      exitAnimation.current = element.animate(
        [
          {
            opacity: 1,
          },
          {
            opacity: 0,
          },
        ],
        {
          duration,
          easing: easeToken('exit'),
          fill: 'forwards',
        },
      )
      exitAnimation.current.onfinish = () => setDismissed(true)
      return
    }
    const current = {
      ...start,
      opacity: 1,
    }
    const horizontalVelocity = velocity.x
    let verticalVelocity = velocity.y
    const spin = Math.abs(velocity.x) > 80 ? clamp(velocity.x * 0.12, -240, 240) : start.rotation >= 0 ? 70 : -70
    const startedAt = performance.now()
    let previous = startedAt
    const tick = (now: number) => {
      const delta = Math.min((now - previous) / 1000, 0.034)
      previous = now
      current.x += horizontalVelocity * delta
      current.y += verticalVelocity * delta
      verticalVelocity += 1900 * delta
      current.rotation += spin * delta
      current.scale += (1 - current.scale) * Math.min(1, delta * 12)
      const top = rect.top + current.y
      current.opacity = clamp((window.innerHeight + rect.height - top) / (rect.height * 1.5), 0, 1)
      applyPose({
        ...current,
      })
      if (top > window.innerHeight + rect.height || now - startedAt > FALL_TIMEOUT_MS) {
        frame.current = null
        setDismissed(true)
        return
      }
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }
  const isSafeLanding = (session: DragSession, point: Point) => {
    if (!session.rect) return true
    const nav = session.nav.getBoundingClientRect()
    const margin = 14
    const pointerOnNav =
      point.x >= nav.left - margin &&
      point.x <= nav.right + margin &&
      point.y >= nav.top - margin &&
      point.y <= nav.bottom + margin
    const footX = session.rect.left + session.pose.x + session.rect.width / 2
    const footY = session.rect.top + session.pose.y + session.rect.height
    const standingOnNav =
      footX >= nav.left - margin &&
      footX <= nav.right + margin &&
      footY >= nav.top - session.rect.height - 32 &&
      footY <= nav.bottom + margin
    return pointerOnNav || standingOnNav
  }
  const beginDrag = (event: PointerEvent<HTMLButtonElement>, session: DragSession) => {
    session.dragging = true
    session.origin = {
      x: event.clientX,
      y: event.clientY,
    }
    session.rect = readRect(event.currentTarget)
    lastRect.current = session.rect
    session.samples = [
      {
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
      },
    ]
    session.pose = {
      ...restPose,
      scale: reducedMotion() ? 1 : DRAG_SCALE,
    }
    clearResumeTimer()
    _Rive.rive?.stop('Happy jump')
    _Rive.rive?.play('Prototype idle')
    applyPose(session.pose)
    setInteracted(true)
    setPhase('dragging')
  }

  /* A grab mid-return takes over from the pose on screen now, so the mascot does not jump. */
  const resumeDrag = (event: PointerEvent<HTMLButtonElement>, nav: HTMLElement) => {
    cancelMotion()
    const pose = {
      ...poseRef.current,
    }
    const point = {
      x: event.clientX,
      y: event.clientY,
    }
    drag.current = {
      pointerId: event.pointerId,
      start: point,
      origin: {
        x: point.x - pose.x,
        y: point.y - pose.y,
      },
      nav,
      rect: lastRect.current ?? readRect(event.currentTarget),
      samples: [
        {
          ...point,
          time: event.timeStamp,
        },
      ],
      pose,
      dragging: true,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setPhase('dragging')
  }
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if ((phase() !== 'idle' && phase() !== 'returning') || event.button !== 0) return
    const nav = badgeRef.current?.closest<HTMLElement>('.prototype-bar')
    if (!nav) return
    if (phase() === 'returning') {
      resumeDrag(event, nav)
      event.preventDefault()
      return
    }
    drag.current = {
      pointerId: event.pointerId,
      start: {
        x: event.clientX,
        y: event.clientY,
      },
      origin: {
        x: event.clientX,
        y: event.clientY,
      },
      nav,
      rect: null,
      samples: [
        {
          x: event.clientX,
          y: event.clientY,
          time: event.timeStamp,
        },
      ],
      pose: restPose,
      dragging: false,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const session = drag.current
    if (!session || session.pointerId !== event.pointerId) return
    if (!session.dragging) {
      const distance = Math.hypot(event.clientX - session.start.x, event.clientY - session.start.y)
      if (distance < dragThreshold) return
      beginDrag(event, session)
      event.preventDefault()
      return
    }
    const sample = {
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
    }
    session.samples = [...session.samples.filter((item) => sample.time - item.time <= VELOCITY_WINDOW_MS), sample]
    const recent = session.samples[0]
    const elapsed = Math.max(16, sample.time - recent.time)
    const velocityX = ((sample.x - recent.x) / elapsed) * 1000
    const x = event.clientX - session.origin.x
    const y = event.clientY - session.origin.y
    const reduced = reducedMotion()
    session.pose = {
      x,
      y,
      rotation: reduced ? 0 : clamp(x * 0.035 + velocityX * 0.012, -20, 20),
      scale: reduced ? 1 : DRAG_SCALE,
      opacity: 1,
    }
    applyPose(session.pose)
    event.preventDefault()
  }
  const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const session = drag.current
    if (!session || session.pointerId !== event.pointerId) return
    session.samples = [
      ...session.samples,
      {
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
      },
    ]
    drag.current = null
    if (event.currentTarget.hasPointerCapture?.(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
    if (!session.dragging || !session.rect) return
    if (
      isSafeLanding(session, {
        x: event.clientX,
        y: event.clientY,
      })
    ) {
      returnToNav(session)
    } else {
      fallAndDismiss(session.rect, session.pose, releaseVelocity(session.samples))
    }
  }
  const onPointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    const session = drag.current
    if (!session || session.pointerId !== event.pointerId) return
    drag.current = null
    if (session.dragging) returnToNav(session)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (phase() !== 'idle' || event.repeat || !['Delete', 'Backspace'].includes(event.key)) return
    const nav = badgeRef.current?.closest<HTMLElement>('.prototype-bar')
    if (!nav) return
    event.preventDefault()
    clearResumeTimer()
    nav.querySelector<HTMLButtonElement>('.glass-btn')?.focus()
    fallAndDismiss(readRect(event.currentTarget), restPose, {
      x: 80,
      y: 80,
    })
  }
  return (
    <>
      {!dismissed() && (
        <div
          ref={(el) => {
            badgeRef.current = el
          }}
          class={`prototype-badge ${interacted() ? 'is-interacted' : ''} ${phase() !== 'idle' ? `is-${phase()}` : ''}`}
        >
          {/* transform and opacity are written by applyPose(), without reactive writes, so drags do not re-render. */}
          <div
            ref={(el) => {
              motionRef.current = el
            }}
            class="prototype-badge-drag"
          >
            <div class="prototype-badge-travel">
              <UiButton
                class="prototype-badge-button"
                aria-label="Prototype mascot. Drag away from prototype controls or press Delete to dismiss."
                /* base.css turns pointer events off while returning; keep them on so a grab can take over mid-return. */ style={
                  phase() === 'returning'
                    ? {
                        'pointer-events': 'auto',
                      }
                    : undefined
                }
                onKeyDown={onKeyDown}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
              >
                <RiveComponent />
              </UiButton>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
