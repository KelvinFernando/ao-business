import { For, omit } from 'solid-js'
import { createContext, useContext, useEffect, useId, useRef, useState, type ViewContent } from '../runtime'
import { AlertCircle, Check, CircleAlert, CircleCheck, Info, LoaderCircle, Pencil, TriangleAlert, X } from '../icons'
import { Button as UiButton } from '@ui-sdk/solid/button'
import { Checkbox as UiCheckbox, CheckboxIndicator } from '@ui-sdk/solid/checkbox'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/solid/dialog'
import { Field as UiField, FieldDescription, FieldError, FieldLabel } from '@ui-sdk/solid/field'
import { Input, InputGroup } from '@ui-sdk/solid/input'
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@ui-sdk/solid/otp-input'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import { useApp, type Status } from '../state/AppState'
import { showsReadyGlyph, statusWord } from './status'
export function Button(
  inputProps: import('solid-js').ComponentProps<typeof UiButton> & {
    variant?: 'primary' | 'secondary'
    small?: boolean
  },
) {
  const props = () => omit(inputProps, 'children', 'variant', 'small', 'class')
  return (
    <UiButton
      class={`btn ${inputProps.variant ?? 'primary'} ${(inputProps.small ?? false) ? 'small' : ''} ${inputProps.class ?? ''}`}
      {...props()}
    >
      {inputProps.children}
    </UiButton>
  )
}
export function LinkButton(inputProps: import('solid-js').ComponentProps<typeof UiButton>) {
  const props = () => omit(inputProps, 'children', 'class')
  return (
    <UiButton class={`link ${inputProps.class ?? ''}`} {...props()}>
      {inputProps.children}
    </UiButton>
  )
}
export function EditLink(
  inputProps: import('solid-js').ComponentProps<typeof UiButton> & {
    label?: string
  },
) {
  const props = () => omit(inputProps, 'label', 'class')
  return (
    <LinkButton class={`edit-action ${inputProps.class ?? ''}`} {...props()}>
      <Pencil size={16} aria-hidden="true" class="edit-action-icon" />
      <span class="edit-action-label">{inputProps.label ?? 'Edit'}</span>
    </LinkButton>
  )
}
export function Badge(inputProps: { children: ViewContent; tone?: string; class?: string }) {
  return <span class={`badge ${inputProps.tone ?? ''} ${inputProps.class ?? ''}`}>{inputProps.children}</span>
}

// `ready` draws the Review and submit “Ready” glyph (primary ring + current dot), the same in the rail and the overview (CD-19).
export function StatusIcon(inputProps: { status: Status; ready?: boolean }) {
  const content = () =>
    showsReadyGlyph(inputProps.status, inputProps.ready ?? false) ? (
      <>
        <circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-primary)" stroke-width="2" />
        <circle cx="12" cy="12" r="5" fill="var(--color-primary)" />
      </>
    ) : inputProps.status === 'complete' ? (
      <>
        <circle cx="12" cy="12" r="12" fill="var(--color-success)" />
        <path
          d="M7 12.5l3.2 3.2L17 9"
          fill="none"
          stroke="#FFFFFF"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </>
    ) : inputProps.status === 'in_progress' || inputProps.status === 'needs_attention' ? (
      <>
        <circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-primary)" stroke-width="2" />
        <path d="M12 4a8 8 0 0 1 0 16z" fill="var(--color-primary)" />
      </>
    ) : inputProps.status === 'waiting' ? (
      <>
        <circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-primary)" stroke-width="2" />
        <path d="M12 11v6M12 7.5v.5" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round" />
      </>
    ) : inputProps.status === 'locked' ? (
      <>
        <circle cx="12" cy="12" r="11.5" fill="var(--color-grey050)" stroke="var(--color-grey300)" />
        <rect x="8" y="11" width="8" height="6.5" rx="1" fill="var(--color-grey600)" />
        <path d="M10 11V9.5a2 2 0 0 1 4 0V11" fill="none" stroke="var(--color-grey600)" stroke-width="1.4" />
      </>
    ) : (
      <circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-grey300)" stroke-width="2" />
    )
  return (
    <svg class="status-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      {content()}
    </svg>
  )
}
export function StatusLine(inputProps: {
  status: Status
  reason?: string
  waitingOn?: string[]
  ready?: boolean
  gate?: boolean
}) {
  return (
    <span
      class={`status-line status-${inputProps.status}${showsReadyGlyph(inputProps.status, inputProps.ready ?? false) ? ' status-ready' : ''}`}
    >
      {statusWord(inputProps.status, {
        waitingOn: inputProps.waitingOn,
        ready: inputProps.ready ?? false,
        gate: inputProps.gate ?? false,
      })}
      {inputProps.reason ? ` · ${inputProps.reason}` : ''}
    </span>
  )
}
export function RailItem(inputProps: {
  label: string
  status: Status
  reason?: string
  waitingOn?: string[]
  current?: boolean
  connector?: boolean
  ready?: boolean
  gate?: boolean
  onClick?: () => void
  substeps?: {
    label: string
    current: boolean
  }[]
}) {
  return (
    <li class={`rail-item ${(inputProps.current ?? false) ? 'current' : ''}`}>
      <div class="step-indicator-col">
        <StatusIcon status={inputProps.status} ready={inputProps.ready ?? false} />
        {(inputProps.connector ?? false) && (
          <span class={`step-connector ${inputProps.status === 'complete' ? 'done' : ''}`} />
        )}
      </div>
      <div class="rail-item-content">
        {inputProps.onClick ? (
          <UiButton
            class="rail-label"
            aria-current={(inputProps.current ?? false) ? 'step' : undefined}
            aria-label={`${inputProps.label}, ${statusWord(inputProps.status, {
              waitingOn: inputProps.waitingOn,
              ready: inputProps.ready ?? false,
              gate: inputProps.gate ?? false,
            }).toLowerCase()}`}
            onClick={inputProps.onClick}
          >
            {inputProps.label}
          </UiButton>
        ) : (
          <span class="rail-label" aria-current={(inputProps.current ?? false) ? 'step' : undefined}>
            {inputProps.label}
          </span>
        )}
        <StatusLine
          status={inputProps.status}
          reason={inputProps.reason}
          waitingOn={inputProps.waitingOn}
          ready={inputProps.ready ?? false}
          gate={inputProps.gate ?? false}
        />
        {(inputProps.current ?? false) && (inputProps.substeps ?? []).length > 0 && (
          <ol class="substeps">
            {(inputProps.substeps ?? []).map((substep) => (
              <li class={substep.current ? 'current' : ''}>{substep.label}</li>
            ))}
          </ol>
        )}
      </div>
    </li>
  )
}
export function Card(
  inputProps: import('@solidjs/web').JSX.HTMLAttributes<HTMLElement> & {
    children: ViewContent
    title?: string
    subtitle?: string
  },
) {
  const props = () => omit(inputProps, 'children', 'class', 'title', 'subtitle')
  return (
    <section class={`card ${inputProps.class ?? ''}`} {...props()}>
      {(inputProps.title || inputProps.subtitle) && (
        <div class="stack-sm">
          {inputProps.title && <h2 class="card-title">{inputProps.title}</h2>}
          {inputProps.subtitle && <p class="card-subtitle">{inputProps.subtitle}</p>}
        </div>
      )}
      {inputProps.children}
    </section>
  )
}
export function Alert(inputProps: {
  children: ViewContent
  title?: string
  tone?: 'info' | 'success' | 'warning' | 'error'
  icon?: ViewContent
}) {
  const defaultIcon = () =>
    (inputProps.tone ?? 'info') === 'success' ? (
      <CircleCheck size={24} />
    ) : (inputProps.tone ?? 'info') === 'warning' ? (
      <TriangleAlert size={24} />
    ) : (inputProps.tone ?? 'info') === 'error' ? (
      <CircleAlert size={24} />
    ) : (
      <Info size={24} />
    )
  return (
    <div
      class={`alert ${inputProps.tone ?? 'info'}`}
      role={(inputProps.tone ?? 'info') === 'error' ? 'alert' : 'status'}
    >
      <span aria-hidden="true">{inputProps.icon ?? defaultIcon()}</span>
      <div class="alert-content">
        {inputProps.title && <p class="alert-title">{inputProps.title}</p>}
        <div class="alert-body">{inputProps.children}</div>
      </div>
    </div>
  )
}
const FIRST_CONTROL = ':is(input, button, select, textarea, [tabindex]):not([tabindex="-1"], :disabled)'
/** Focus a control after the current update has rendered it. */
export const focusControl = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus())
/** `attempt` changes on each failed submit, so the summary takes focus again when it is already open. */
export function ErrorSummary(inputProps: {
  title?: string
  attempt?: number
  items: {
    id: string
    label: string
  }[]
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(
    () => {
      ref.current?.focus()
    },
    () => [inputProps.attempt],
  )
  return (
    <div
      ref={(el) => {
        ref.current = el
      }}
      tabindex={-1}
      class="error-summary"
      role="alert"
      aria-labelledby="error-summary-title"
    >
      <CircleAlert size={24} color="var(--color-error)" aria-hidden="true" />
      <div>
        <p id="error-summary-title" class="error-summary-title">
          {inputProps.title ?? 'There’s 1 thing to fix'}
        </p>
        <ul>
          {/* Keyed, so a save on blur keeps the link that is being pressed. */}
          <For each={inputProps.items} keyed={(item) => item.id}>
            {(item) => (
              <li>
                <a
                  href={`#${item().id}`}
                  onClick={(event) => {
                    event.preventDefault()
                    const target = document.getElementById(item().id)
                    target?.focus()
                    // Cards and fieldsets take no focus themselves, so go to their first control.
                    if (document.activeElement !== target) target?.querySelector<HTMLElement>(FIRST_CONTROL)?.focus()
                    target?.scrollIntoView({
                      block: 'center',
                    })
                  }}
                >
                  {item().label}
                </a>
              </li>
            )}
          </For>
        </ul>
      </div>
    </div>
  )
}
export interface FieldProps {
  id?: string
  label: string
  value: string | number
  onChange?: (value: string) => void
  onBlur?: () => void
  helper?: ViewContent
  helperPosition?: 'before' | 'after'
  error?: string
  type?: string
  placeholder?: string
  readonly?: boolean
  required?: boolean
  autocomplete?: string
  inputmode?: 'text' | 'numeric' | 'tel' | 'email' | 'url' | 'search' | 'decimal' | 'none'
  width?: 'full' | 'w480' | 'w360' | 'w320' | 'w296' | 'w240' | 'w200' | 'w160' | 'w120'
  maxlength?: number
  prefix?: string
  suffix?: string
  trailing?: ViewContent
  secret?: boolean
}
export function FieldErrorText(inputProps: { children?: ViewContent }) {
  return (
    <FieldError class="field-error">
      <AlertCircle size={16} aria-hidden="true" />
      <span>{inputProps.children}</span>
    </FieldError>
  )
}
export function Field(inputProps: FieldProps) {
  const control = () => (
    <Input
      id={inputProps.id}
      class={`input ${inputProps.error ? 'error' : ''}`}
      type={inputProps.type ?? 'text'}
      value={String(inputProps.value)}
      onValueChange={(next) => inputProps.onChange?.(next)}
      onBlur={inputProps.onBlur}
      placeholder={inputProps.placeholder}
      readonly={inputProps.readonly}
      required={inputProps.required}
      autocomplete={inputProps.autocomplete}
      inputmode={inputProps.inputmode}
      maxlength={inputProps.maxlength}
      data-agent-secret={inputProps.secret || undefined}
    />
  )
  const description = () =>
    inputProps.helper && (
      <FieldDescription render={(part) => <div {...part} />} class="helper">
        {inputProps.helper}
      </FieldDescription>
    )
  return (
    <UiField class={`field ${inputProps.width ?? 'w480'}`} invalid={!!inputProps.error}>
      <FieldLabel class="field-label">{inputProps.label}</FieldLabel>
      {(inputProps.helperPosition ?? 'before') === 'before' && description()}
      <FieldErrorText>{inputProps.error}</FieldErrorText>
      {inputProps.prefix ? (
        <InputGroup class={`input-prefix ${inputProps.error ? 'error' : ''}`}>
          <span class="prefix">{inputProps.prefix}</span>
          {control()}
          {inputProps.trailing && <span class="input-prefix-trailing">{inputProps.trailing}</span>}
        </InputGroup>
      ) : inputProps.suffix ? (
        <InputGroup class="input-suffix">
          {control()}
          <span class="suffix">{inputProps.suffix}</span>
        </InputGroup>
      ) : inputProps.trailing ? (
        <InputGroup class="input-trailing">
          {control()}
          <span class="input-trailing-slot">{inputProps.trailing}</span>
        </InputGroup>
      ) : (
        control()
      )}
      {(inputProps.helperPosition ?? 'before') === 'after' && description()}
    </UiField>
  )
}
export function Checkbox(inputProps: {
  id?: string
  checked: boolean
  onChange: (checked: boolean) => void
  label: ViewContent
  helper?: ViewContent
  error?: string
  boxed?: boolean
}) {
  return (
    <UiField class="stack-sm checkbox-field" invalid={!!inputProps.error}>
      <FieldLabel class={`checkbox-row ${(inputProps.boxed ?? false) ? 'boxed-check' : ''}`}>
        <UiCheckbox
          id={inputProps.id}
          class="checkbox-box"
          checked={inputProps.checked}
          onCheckedChange={(next) => inputProps.onChange(next === true)}
        >
          <CheckboxIndicator render={(part) => <span {...part} />} class="checkbox-check">
            <Check size={15} strokeWidth={2.5} aria-hidden="true" />
          </CheckboxIndicator>
        </UiCheckbox>
        <span>{inputProps.label}</span>
      </FieldLabel>
      {inputProps.helper && (
        <FieldDescription render={(part) => <div {...part} />} class="helper checkbox-aside">
          {inputProps.helper}
        </FieldDescription>
      )}
      <FieldError class="field-error checkbox-aside">
        <AlertCircle size={16} aria-hidden="true" />
        <span>{inputProps.error}</span>
      </FieldError>
    </UiField>
  )
}
export type ChoiceOption =
  | string
  | {
      label: string
      description?: string
      value?: string
    }
export const normalize = (raw: ChoiceOption) =>
  typeof raw === 'string'
    ? {
        label: raw,
        value: raw,
        description: undefined,
      }
    : {
        ...raw,
        value: raw.value ?? raw.label,
      }
export function YesNoRow(inputProps: {
  name: string
  question: string
  help?: string
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  return (
    <div class="question-row" id={inputProps.name} tabindex={-1}>
      <div class="question-copy">
        <p class="question">{inputProps.question}</p>
        {inputProps.help && (
          <p class="helper" id={`${inputProps.name}-help`}>
            {inputProps.help}
          </p>
        )}
      </div>
      <div class="answer-slot">
        <YesNo
          compact
          name={inputProps.name}
          label={inputProps.question}
          describedBy={inputProps.help ? `${inputProps.name}-help` : undefined}
          value={inputProps.value}
          onChange={inputProps.onChange}
          error={inputProps.error}
        />
      </div>
    </div>
  )
}
export function YesNo(inputProps: {
  name: string
  label: string
  describedBy?: string
  value?: string
  onChange: (value: string) => void
  compact?: boolean
  options?: ChoiceOption[]
  error?: string
  class?: string
}) {
  const items = () => (inputProps.options ?? ['Yes', 'No']).map(normalize)
  return (
    <UiField class="stack-sm yesno-field" invalid={!!inputProps.error}>
      <RadioGroup
        class={`yesno ${(inputProps.compact ?? false) ? 'compact' : ''} ${inputProps.class ?? ''}`.trim()}
        name={inputProps.name}
        aria-label={inputProps.label}
        aria-describedby={inputProps.describedBy}
        value={inputProps.value || null}
        onValueChange={(next) => next !== null && inputProps.onChange(next)}
      >
        {items().map((option) => (
          <label class="choice-tile">
            <Radio value={option.value} class="radio-dot" />
            <span class="choice-title">{option.label}</span>
          </label>
        ))}
      </RadioGroup>
      <FieldErrorText>{inputProps.error}</FieldErrorText>
    </UiField>
  )
}
export function ActionBar(inputProps: {
  back?: string | (() => void)
  continueLabel?: string
  onContinue?: () => void
  hideBack?: boolean
  backLabel?: string
  continueVariant?: 'primary' | 'secondary'
  busy?: boolean
  hint?: string
}) {
  // “Finish later” lives once, in the header (audit F3, decision D2).
  const _App = useApp()
  const { go } = _App
  return (
    <div class="action-bar">
      <div>
        {!(inputProps.hideBack ?? false) && inputProps.back && (
          <Button
            variant="secondary"
            onClick={() => (typeof inputProps.back === 'string' ? go(inputProps.back) : inputProps.back?.())}
          >
            {inputProps.backLabel ?? 'Back'}
          </Button>
        )}
      </div>
      <div class="action-group">
        {inputProps.hint && <span class="action-hint small muted">{inputProps.hint}</span>}
        {inputProps.onContinue && (
          <Button
            variant={inputProps.continueVariant ?? 'primary'}
            onClick={inputProps.onContinue}
            disabled={inputProps.busy ?? false}
            aria-busy={(inputProps.busy ?? false) ? 'true' : 'false'}
          >
            {(inputProps.busy ?? false) && <LoaderCircle class="spinner" size={20} />}{' '}
            {(inputProps.busy ?? false) ? 'Saving…' : (inputProps.continueLabel ?? 'Continue')}
          </Button>
        )}
      </div>
    </div>
  )
}
export function OtpInput(inputProps: {
  value: string
  onChange: (value: string) => void
  error?: string
  label?: string
}) {
  const id = useId()
  return (
    <div class="field full">
      <label for={id} class="field-label">
        {inputProps.label ?? 'Verification code'}
      </label>
      {inputProps.error && (
        <div class="field-error" id={`${id}-error`}>
          <AlertCircle size={16} aria-hidden="true" />
          {inputProps.error}
        </div>
      )}
      <OTPInput
        id={id}
        class={`otp-wrap ${inputProps.error ? 'error' : ''}`}
        maxLength={6}
        pattern="digits"
        value={inputProps.value}
        onValueChange={inputProps.onChange}
        aria-invalid={inputProps.error ? 'true' : 'false'}
        aria-describedby={inputProps.error ? `${id}-error` : undefined}
      >
        <OTPInputGroup class="otp-boxes">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <OTPInputSlot index={index} class="otp-box" />
          ))}
        </OTPInputGroup>
      </OTPInput>
    </div>
  )
}
/* Modal is mounted open and unmounted by its parent. Every close path (close button, Esc, footer buttons) runs through
   the UI SDK Dialog, which plays the data-ending-style exit; the footer action or onClose runs once the exit finishes. */
const DialogActionsContext = createContext<Map<string, () => void> | null>(null)

/* A footer button that plays the dialog exit before running its action. */
export function DialogButton(
  inputProps: Omit<import('solid-js').ComponentProps<typeof DialogClose>, 'onClick' | 'value' | 'action'> & {
    onClick: () => void
    variant?: 'primary' | 'secondary'
    small?: boolean
  },
) {
  const props = () => omit(inputProps, 'onClick', 'variant', 'small', 'class', 'children')
  const actions = useContext(DialogActionsContext)
  const value = useId()
  const onClickRef = useRef(inputProps.onClick)
  useEffect(() => {
    onClickRef.current = inputProps.onClick
  })
  useEffect(
    () => {
      actions?.set(value, () => onClickRef.current())
      return () => {
        actions?.delete(value)
      }
    },
    () => [actions, value],
  )
  return (
    <DialogClose
      value={value}
      class={`btn ${inputProps.variant ?? 'primary'} ${(inputProps.small ?? false) ? 'small' : ''} ${inputProps.class ?? ''}`}
      {...props()}
    >
      {inputProps.children}
    </DialogClose>
  )
}
export function Modal(inputProps: {
  title: string
  children: ViewContent
  footer?: ViewContent
  onClose: () => void
  class?: string
  dismissible?: boolean
  side?: boolean
  closeLabel?: string
  header?: ViewContent
}) {
  const [open, setOpen] = useState(true)
  const [actions] = useState(() => new Map<string, () => void>())
  const returnValue = useRef<unknown>(undefined)
  const onCloseRef = useRef(inputProps.onClose)
  useEffect(() => {
    onCloseRef.current = inputProps.onClose
  })
  /* Focus returns to whatever had it when the dialog mounted (its opener). A dialog opened by the route has no opener,
     so focus goes to the page h1 instead of falling to body. */
  const [opener] = useState(() =>
    document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement
      : null,
  )
  const finalFocus = () =>
    opener()?.isConnected && !opener()!.closest('[inert]')
      ? opener()
      : document.querySelector<HTMLElement>('#main-content h1[tabindex="-1"]')
  return (
    <Dialog
      open={open()}
      closeOnOutsidePress={inputProps.side ?? false}
      dismissible={inputProps.dismissible ?? true}
      onOpenChange={(next, details) => {
        returnValue.current = details.returnValue
        setOpen(next)
      }}
      onOpenChangeComplete={(next) => {
        if (next) return
        const action = typeof returnValue.current === 'string' ? actions().get(returnValue.current) : undefined
        ;(action ?? onCloseRef.current)()
      }}
    >
      <DialogBackdrop class={`dialog-backdrop ${(inputProps.side ?? false) ? 'side' : ''}`} />
      <DialogContent
        class={`${(inputProps.side ?? false) ? 'side-panel' : 'modal'} ${inputProps.class ?? ''}`}
        finalFocus={finalFocus}
      >
        <DialogActionsContext value={actions()}>
          <div class="modal-header">
            {inputProps.header ? (
              <div>
                <DialogTitle>{inputProps.title}</DialogTitle>
                {inputProps.header}
              </div>
            ) : (
              <DialogTitle>{inputProps.title}</DialogTitle>
            )}
            <DialogClose class="icon-button" aria-label={inputProps.closeLabel ?? 'Close'}>
              <X size={20} aria-hidden="true" />
            </DialogClose>
          </div>
          {(inputProps.side ?? false) ? inputProps.children : <div class="modal-body">{inputProps.children}</div>}
          {inputProps.footer && <div class="modal-footer">{inputProps.footer}</div>}
        </DialogActionsContext>
      </DialogContent>
    </Dialog>
  )
}
