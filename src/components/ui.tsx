import { For, omit } from 'solid-js'
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ViewContent,
} from '../runtime'
import {
  AlertCircle,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Clock3,
  CloudUpload,
  FileText,
  Info,
  LoaderCircle,
  Minus,
  Pencil,
  Plus,
  Search,
  TriangleAlert,
  X,
} from '@lucide/solid'
import { Button as UiButton } from '@ui-sdk/solid/button'
import { Checkbox as UiCheckbox, CheckboxGroup, CheckboxIndicator } from '@ui-sdk/solid/checkbox'
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from '@ui-sdk/solid/combobox'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/solid/dialog'
import { Field as UiField, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from '@ui-sdk/solid/field'
import { FileInput, FileInputDropzone, FileInputTrigger } from '@ui-sdk/solid/file-input'
import { Input, InputGroup } from '@ui-sdk/solid/input'
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@ui-sdk/solid/number-input'
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@ui-sdk/solid/otp-input'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/solid/select'
import { Textarea } from '@ui-sdk/solid/textarea'
import { useApp, type Status } from '../state/AppState'
import { REVIEW_TIME, UPLOAD_LIMIT, REMINDER_WAIT_HOURS } from '../config/placeholders'
import { formatDate, MONTH_NAMES, formatTime, submittedAt } from './dates'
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
export function NextStepCard(inputProps: {
  title: string
  description: string
  buttonLabel: string
  onClick: () => void
}) {
  return (
    <Card class="next-step-card">
      <div class="next-step-copy">
        <p class="eyebrow">YOUR NEXT STEP</p>
        <h2>{inputProps.title}</h2>
        <p class="small muted">{inputProps.description}</p>
      </div>
      <Button onClick={inputProps.onClick}>{inputProps.buttonLabel}</Button>
    </Card>
  )
}
export function AttentionRow(inputProps: {
  title: string
  reason: string
  status: Status
  waitingOn?: string[]
  buttonLabel?: string
  onClick?: () => void
  meta?: string
}) {
  return (
    <Card class="attention-row">
      <div class="attention-row-main">
        <StatusIcon status={inputProps.status} />
        <div>
          <h3>{inputProps.title}</h3>
          <p class="small muted">
            {statusWord(inputProps.status, {
              waitingOn: inputProps.waitingOn,
            })}{' '}
            · {inputProps.reason}
          </p>
        </div>
      </div>
      {inputProps.buttonLabel && inputProps.onClick ? (
        <Button variant="secondary" onClick={inputProps.onClick}>
          {inputProps.buttonLabel}
        </Button>
      ) : (
        inputProps.meta && <span class="attention-row-meta small muted">{inputProps.meta}</span>
      )}
    </Card>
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
interface FieldProps {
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
function FieldErrorText(inputProps: { children?: ViewContent }) {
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
export function SelectField(inputProps: {
  id?: string
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  helper?: ViewContent
  error?: string
  width?: FieldProps['width']
  placeholder?: string
}) {
  return (
    <UiField class={`field ${inputProps.width ?? 'w296'}`} invalid={!!inputProps.error}>
      <FieldLabel class="field-label">{inputProps.label}</FieldLabel>
      {inputProps.helper && (
        <FieldDescription render={(part) => <div {...part} />} class="helper">
          {inputProps.helper}
        </FieldDescription>
      )}
      <FieldErrorText>{inputProps.error}</FieldErrorText>
      <SelectList
        id={inputProps.id}
        class={`select ${inputProps.error ? 'error' : ''}`}
        value={inputProps.value}
        onChange={inputProps.onChange}
        options={inputProps.options}
        placeholder={inputProps.placeholder}
      />
    </UiField>
  )
}
const monthItems = MONTH_NAMES.map((value) => ({ value, label: value.slice(0, 3) }))

function SelectList(inputProps: {
  'aria-invalid'?: 'true'
  id?: string
  class: string
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder?: string
  'aria-label'?: string
  style?: import('@solidjs/web').JSX.CSSProperties
}) {
  const props = () => omit(inputProps, 'id', 'class', 'value', 'onChange', 'options', 'placeholder')
  return (
    <Select
      items={inputProps.options === MONTH_NAMES ? monthItems : inputProps.options}
      value={inputProps.value || null}
      onValueChange={(next) => inputProps.onChange(next ?? '')}
      placeholder={inputProps.placeholder}
    >
      <SelectTrigger id={inputProps.id} class={inputProps.class} {...props()}>
        <SelectValue />
        <ChevronDown size={20} aria-hidden="true" />
      </SelectTrigger>
      <SelectContent class="select-list">
        {inputProps.options.map((option, index) => (
          <SelectItem value={option} class="select-option">
            {inputProps.options === MONTH_NAMES ? monthItems[index].label : option}
            <Check size={18} aria-hidden="true" class="select-option-check" />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
export function TextareaField(inputProps: {
  id?: string
  label: string
  value: string
  onChange: (value: string) => void
  helper?: string
  maxlength?: number
  error?: string
}) {
  return (
    <UiField class="field full" invalid={!!inputProps.error}>
      <FieldLabel class="field-label">{inputProps.label}</FieldLabel>
      {inputProps.helper && <FieldDescription class="helper">{inputProps.helper}</FieldDescription>}
      <FieldErrorText>{inputProps.error}</FieldErrorText>
      <Textarea
        id={inputProps.id}
        class={`textarea ${inputProps.error ? 'error' : ''}`}
        maxlength={inputProps.maxlength ?? 500}
        value={inputProps.value}
        onValueChange={inputProps.onChange}
      />
      <div class="counter" aria-live="polite">
        {inputProps.value.length} of {inputProps.maxlength ?? 500} characters
      </div>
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
function ChoiceCheck() {
  return (
    <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true">
      <path d="M1 5l3.5 3.5L11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  )
}
type ChoiceOption =
  | string
  | {
      label: string
      description?: string
      value?: string
    }
const normalize = (raw: ChoiceOption) =>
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
const gridClass = (columns: 1 | 2 | 3 | 4) =>
  `choice-grid ${columns === 4 ? 'four' : columns === 3 ? 'three' : columns === 1 ? 'single' : ''}`
/* Longest label sets the narrowest a tile may get, so the grid drops a column before any label wraps. */
const gridStyle = (
  items: {
    label: string
  }[],
) =>
  ({
    '--tile-label': Math.max(...items.map((item) => item.label.length)),
  }) as CSSProperties
function ChoiceTile(inputProps: {
  option: ReturnType<typeof normalize>
  type: 'radio' | 'checkbox'
  disabled: boolean
}) {
  const control = () =>
    inputProps.type === 'radio' ? (
      <Radio value={inputProps.option.value} disabled={inputProps.disabled} class="radio-dot" />
    ) : (
      <UiCheckbox value={inputProps.option.value} disabled={inputProps.disabled} class="checkbox-box">
        <ChoiceCheck />
      </UiCheckbox>
    )
  return (
    <label class={`choice-tile ${inputProps.disabled ? 'disabled' : ''}`}>
      {inputProps.option.description ? (
        <>
          <span class="choice-tile-title">
            {control()}
            <span class="choice-title">{inputProps.option.label}</span>
          </span>
          <span class="choice-description">{inputProps.option.description}</span>
        </>
      ) : (
        <>
          {control()}
          <span class="choice-title">{inputProps.option.label}</span>
        </>
      )}
    </label>
  )
}

/* label names the group for screen readers and agents; the visible question usually sits above it in the screen. */
export function ChoiceTiles(inputProps: {
  name: string
  label: string
  value: string | string[]
  onChange: (value: string) => void
  options: ChoiceOption[]
  columns?: 1 | 2 | 3 | 4
  type?: 'radio' | 'checkbox'
  disabledOptions?: string[]
  describedBy?: string
}) {
  const items = () => inputProps.options.map(normalize)
  const tiles = () =>
    items().map((option) => (
      <ChoiceTile
        option={option}
        type={inputProps.type ?? 'radio'}
        disabled={(inputProps.disabledOptions ?? []).includes(option.value)}
      />
    ))
  if ((inputProps.type ?? 'radio') === 'radio')
    return (
      <RadioGroup
        class={gridClass(inputProps.columns ?? 2)}
        style={gridStyle(items())}
        name={inputProps.name}
        aria-label={inputProps.label}
        aria-describedby={inputProps.describedBy}
        value={typeof inputProps.value === 'string' && inputProps.value ? inputProps.value : null}
        onValueChange={(next) => next !== null && inputProps.onChange(next)}
      >
        {tiles()}
      </RadioGroup>
    )
  const current = () => (Array.isArray(inputProps.value) ? inputProps.value : [])
  return (
    <CheckboxGroup
      class={gridClass(inputProps.columns ?? 2)}
      style={gridStyle(items())}
      name={inputProps.name}
      aria-label={inputProps.label}
      value={current()}
      onValueChange={(next) => {
        const toggled = next.find((item) => !current().includes(item)) ?? current().find((item) => !next.includes(item))
        if (toggled) inputProps.onChange(toggled)
      }}
    >
      {tiles()}
    </CheckboxGroup>
  )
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
export function NumberStepper(inputProps: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
}) {
  return (
    <NumberInput
      class="number-stepper-root"
      value={inputProps.value}
      min={inputProps.min ?? 1}
      max={inputProps.max ?? 99}
      onValueChange={(next) => next !== null && inputProps.onChange(next)}
    >
      <NumberInputGroup class="number-stepper">
        <NumberInputDecrement aria-label={`Decrease ${inputProps.label}`}>
          <Minus size={18} aria-hidden="true" />
        </NumberInputDecrement>
        <NumberInputControl aria-label={inputProps.label} />
        <NumberInputIncrement aria-label={`Increase ${inputProps.label}`}>
          <Plus size={18} aria-hidden="true" />
        </NumberInputIncrement>
      </NumberInputGroup>
    </NumberInput>
  )
}
export function DateField(inputProps: {
  label: string
  day: string
  month: string
  year?: string
  onDay: (value: string) => void
  onMonth: (value: string) => void
  onYear?: (value: string) => void
  yearOptional?: boolean
  error?: string
}) {
  const errorId = useId()
  const app = useApp()
  const day = () => (
    <div class="date-part">
      <span aria-hidden="true">Day</span>
      <Input
        class="input"
        aria-invalid={inputProps.error ? 'true' : undefined}
        aria-label={`${inputProps.label} day`}
        inputmode="numeric"
        maxlength={2}
        value={inputProps.day}
        placeholder="DD"
        onBlur={() => {
          if (/^\d$/.test(inputProps.day)) inputProps.onDay(inputProps.day.padStart(2, '0'))
        }}
        onValueChange={inputProps.onDay}
      />
    </div>
  )
  const month = () => (
    <div class="date-part">
      <span aria-hidden="true">Month</span>
      <SelectList
        class="select"
        aria-invalid={inputProps.error ? 'true' : undefined}
        aria-label={`${inputProps.label} month`}
        value={inputProps.month}
        onChange={inputProps.onMonth}
        options={MONTH_NAMES}
      />
    </div>
  )
  return (
    <FieldSet class="field full date-field" aria-describedby={inputProps.error ? errorId : undefined}>
      <FieldLegend class="field-label">{inputProps.label}</FieldLegend>
      <div class="date-row">
        {app.dateLanguage === 'fr' ? day() : month()}
        {app.dateLanguage === 'fr' ? month() : day()}
        {!(inputProps.yearOptional ?? false) && (
          <div class="date-part">
            <span aria-hidden="true">Year</span>
            <Input
              class="input"
              aria-invalid={inputProps.error ? 'true' : undefined}
              aria-label={`${inputProps.label} year`}
              inputmode="numeric"
              maxlength={4}
              value={inputProps.year ?? ''}
              onValueChange={(next) => inputProps.onYear?.(next)}
            />
          </div>
        )}
      </div>
      {inputProps.error && (
        <div class="field-error" id={errorId}>
          <AlertCircle size={16} aria-hidden="true" />
          <span>{inputProps.error}</span>
        </div>
      )}
    </FieldSet>
  )
}
export function MonthYearField(inputProps: {
  label: string
  month: string
  year: string
  onMonth: (value: string) => void
  onYear: (value: string) => void
  error?: string
}) {
  const errorId = useId()
  return (
    <FieldSet class="field full month-year-field" aria-describedby={inputProps.error ? errorId : undefined}>
      <FieldLegend class="field-label">{inputProps.label}</FieldLegend>
      {inputProps.error && (
        <div class="field-error" id={errorId}>
          <AlertCircle size={16} aria-hidden="true" />
          <span>{inputProps.error}</span>
        </div>
      )}
      <div class="month-year-row">
        <SelectList
          class={`select ${inputProps.error ? 'error' : ''}`}
          aria-invalid={inputProps.error ? 'true' : undefined}
          aria-label={`${inputProps.label} month`}
          value={inputProps.month}
          onChange={inputProps.onMonth}
          options={MONTH_NAMES}
          placeholder="Month"
        />
        <Input
          class={`input ${inputProps.error ? 'error' : ''}`}
          aria-invalid={inputProps.error ? 'true' : undefined}
          aria-label={`${inputProps.label} year`}
          inputmode="numeric"
          maxlength={4}
          placeholder="YYYY"
          value={inputProps.year}
          onValueChange={inputProps.onYear}
        />
      </div>
    </FieldSet>
  )
}
export const CANADIAN_PROVINCES = [
  'Alberta',
  'British Columbia',
  'Manitoba',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Nova Scotia',
  'Ontario',
  'Prince Edward Island',
  'Quebec',
  'Saskatchewan',
  'Northwest Territories',
  'Nunavut',
  'Yukon',
]
export interface AddressSuggestion {
  street: string
  city: string
  province: string
  postal: string
}
const PROVINCE_CODES: Record<string, string> = {
  Alberta: 'AB',
  'British Columbia': 'BC',
  Manitoba: 'MB',
  'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL',
  'Nova Scotia': 'NS',
  Ontario: 'ON',
  'Prince Edward Island': 'PE',
  Quebec: 'QC',
  Saskatchewan: 'SK',
  'Northwest Territories': 'NT',
  Nunavut: 'NU',
  Yukon: 'YT',
}
export function StructuredAddressFields(inputProps: {
  idPrefix: string
  street: string
  unit: string
  city: string
  province: string
  postal: string
  onStreetChange: (value: string) => void
  onUnitChange: (value: string) => void
  onCityChange: (value: string) => void
  onProvinceChange: (value: string) => void
  onPostalChange: (value: string) => void
  onSelectSuggestion: (option: AddressSuggestion) => void
  suggestions: AddressSuggestion[]
  streetLabel?: string
  unitLabel?: string
  helper?: string
  guidance?: ViewContent
  errors?: {
    street?: string
    city?: string
    province?: string
    postal?: string
  }
  onPostalBlur?: () => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  noResults?: boolean
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const streetErrorId = useId()
  const isOpen = () => inputProps.open ?? internalOpen()
  const setIsOpen = () => inputProps.onOpenChange ?? setInternalOpen
  const queryLower = () => inputProps.street.trim().toLowerCase()
  const filtered = () =>
    (inputProps.noResults ?? false)
      ? []
      : inputProps.suggestions.filter(
          (option) =>
            !queryLower() ||
            option.street.toLowerCase().includes(queryLower()) ||
            option.city.toLowerCase().includes(queryLower()) ||
            option.postal.toLowerCase().includes(queryLower()),
        )
  const list = filtered
  return (
    <div class="structured-address">
      <div class="address-lookup">
        <Combobox
          open={isOpen()}
          onOpenChange={setIsOpen()}
          query={inputProps.street}
          onQueryChange={(query, details) => {
            if (details.reason === 'input-change') {
              inputProps.onStreetChange(query)
              setIsOpen()(query.trim().length > 0)
            }
          }}
          filter={false}
          value={null}
          onValueChange={(value) => {
            const match = inputProps.suggestions.find((option) => option.street === value)
            if (match) {
              inputProps.onSelectSuggestion(match)
              setIsOpen()(false)
            }
          }}
          modal={false}
        >
          <div class="field full">
            <ComboboxLabel class="field-label">{inputProps.streetLabel ?? 'Street address'}</ComboboxLabel>
            {(inputProps.helper ?? 'Start typing to search and pre-fill, or enter each field below.') && (
              <p class="helper">
                {inputProps.helper ?? 'Start typing to search and pre-fill, or enter each field below.'}
              </p>
            )}
            {inputProps.guidance}
            {(inputProps.errors ?? {}).street && (
              <div class="field-error" id={streetErrorId}>
                <AlertCircle size={16} aria-hidden="true" />
                <span>{(inputProps.errors ?? {}).street}</span>
              </div>
            )}
            <div class="address-input">
              <ComboboxInput
                id={`${inputProps.idPrefix}-street`}
                autocomplete={`section-${inputProps.idPrefix} address-line1`}
                class={`input ${(inputProps.errors ?? {}).street ? 'error' : ''}`}
                aria-invalid={(inputProps.errors ?? {}).street ? 'true' : undefined}
                aria-describedby={(inputProps.errors ?? {}).street ? streetErrorId : undefined}
                placeholder="Start typing an address"
              />
              <Search size={18} aria-hidden="true" />
            </div>
          </div>
          <ComboboxContent class="address-results">
            <p class="sr-only" aria-live="polite">
              {list().length === 0 ? 'No addresses found' : `${list().length} addresses found`}
            </p>
            {list().length === 0 && (
              <p class="panel">No addresses found. Check what you typed or fill in the fields below.</p>
            )}
            <ComboboxList aria-label={`${inputProps.streetLabel ?? 'Street address'} suggestions`}>
              {list().map((option) => (
                <ComboboxItem value={option.street} label={option.street} class="address-option">
                  <span>
                    <strong>{option.street}</strong>
                    <span class="small muted">
                      {option.city}, {PROVINCE_CODES[option.province] ?? option.province} {option.postal}
                    </span>
                  </span>
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
      <Field
        id={`${inputProps.idPrefix}-unit`}
        autocomplete={`section-${inputProps.idPrefix} address-line2`}
        label={inputProps.unitLabel ?? 'Unit or suite (optional)'}
        width="w200"
        value={inputProps.unit}
        onChange={inputProps.onUnitChange}
      />
      <div class="form-row">
        <Field
          id={`${inputProps.idPrefix}-city`}
          autocomplete={`section-${inputProps.idPrefix} address-level2`}
          label="City"
          width="w296"
          value={inputProps.city}
          onChange={inputProps.onCityChange}
          error={(inputProps.errors ?? {}).city}
        />
        <SelectField
          id={`${inputProps.idPrefix}-province`}
          label="Province or territory"
          width="w240"
          value={inputProps.province}
          onChange={inputProps.onProvinceChange}
          options={CANADIAN_PROVINCES}
          placeholder="Select"
          error={(inputProps.errors ?? {}).province}
        />
      </div>
      <Field
        id={`${inputProps.idPrefix}-postal`}
        autocomplete={`section-${inputProps.idPrefix} postal-code`}
        label="Postal code"
        width="w200"
        value={inputProps.postal}
        onChange={(v) => inputProps.onPostalChange(v.toUpperCase())}
        onBlur={inputProps.onPostalBlur}
        error={(inputProps.errors ?? {}).postal}
      />
    </div>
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
export function UploadDrop(inputProps: {
  title?: string
  label?: string
  onUpload: (file?: File) => void
  error?: boolean
}) {
  return (
    <FileInput
      accept={['.pdf', '.jpg', '.jpeg', '.png']}
      onValueChange={(files) => {
        if (files[0]) inputProps.onUpload(files[0])
      }}
    >
      <FileInputDropzone class={`upload-drop ${inputProps.error ? 'error' : ''}`}>
        <CloudUpload size={40} color="var(--color-primary)" aria-hidden="true" />
        <div class="grow">
          <strong>{inputProps.title ?? 'Drag and drop a file here'}</strong>
          <p class="helper">PDF, JPG or PNG, up to {UPLOAD_LIMIT}</p>
        </div>
        <FileInputTrigger
          class="btn secondary small"
          aria-label={inputProps.label ? `Browse files for the ${inputProps.label}` : undefined}
        >
          Browse files
        </FileInputTrigger>
      </FileInputDropzone>
    </FileInput>
  )
}
export function FileRow(inputProps: {
  name: string
  state?: 'done' | 'uploading' | 'error'
  progress?: number
  onRemove?: () => void
  onRetry?: () => void
}) {
  const nameId = useId()
  return (
    <div class={`file-row ${(inputProps.state ?? 'done') === 'error' ? 'error' : ''}`} aria-live="polite">
      {(inputProps.state ?? 'done') === 'done' ? (
        <FileText size={24} color="var(--color-primary)" aria-hidden="true" />
      ) : (inputProps.state ?? 'done') === 'error' ? (
        <CircleAlert size={24} color="var(--color-error)" />
      ) : (
        <FileText size={24} color="var(--color-grey600)" />
      )}
      <div class="grow stack-sm">
        <strong id={nameId} class="small">
          {inputProps.name}
        </strong>
        {(inputProps.state ?? 'done') === 'done' && <span class="xsmall muted">Uploaded · 1.8 MB</span>}
        {(inputProps.state ?? 'done') === 'uploading' && (
          <>
            <div
              class="file-progress"
              role="progressbar"
              aria-labelledby={nameId}
              aria-valuenow={inputProps.progress ?? 64}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                style={
                  {
                    '--progress': (inputProps.progress ?? 64) / 100,
                  } as import('@solidjs/web').JSX.CSSProperties
                }
              />
            </div>
            <span class="xsmall muted">Uploading… {inputProps.progress ?? 64}%</span>
          </>
        )}
        {(inputProps.state ?? 'done') === 'error' && (
          <span class="xsmall text-error">This file type isn’t supported. Upload a PDF, JPG or PNG.</span>
        )}
      </div>
      {(inputProps.state ?? 'done') === 'done' && (
        <div class="row">
          <LinkButton
            aria-label={`View ${inputProps.name}`}
            onClick={() => window.open('about:blank', '_blank', 'noopener')}
          >
            View
          </LinkButton>
          <LinkButton aria-label={`Replace ${inputProps.name}`} onClick={inputProps.onRetry}>
            Replace
          </LinkButton>
          <LinkButton aria-label={`Remove ${inputProps.name}`} onClick={inputProps.onRemove}>
            Remove
          </LinkButton>
        </div>
      )}
      {(inputProps.state ?? 'done') === 'uploading' && (
        <LinkButton aria-label={`Cancel upload of ${inputProps.name}`} onClick={inputProps.onRemove}>
          Cancel
        </LinkButton>
      )}
      {(inputProps.state ?? 'done') === 'error' && (
        <LinkButton onClick={inputProps.onRetry}>Choose another file</LinkButton>
      )}
    </div>
  )
}
export function QRCode() {
  return (
    <div class="qr" role="img" aria-label="QR code to continue identity verification on your phone">
      {Array.from(
        {
          length: 121,
        },
        (_, i) => (
          <i
            style={{
              opacity: (i * 17 + (i % 7) * 13) % 5 < 2 || i < 20 || i > 100 ? 1 : 0,
            }}
          />
        ),
      )}
    </div>
  )
}
export type TrackerMode = 'waiting' | 'action' | 'review' | 'approved' | 'declined' | 'submitted'
/* Four stages for every mode, so 09.4, 10.1-10.5 and 11.8 share one vocabulary.
   Done and not-started stages keep their status word as visually hidden text. */
/* viewer 'signer' (11.8): the applicant submitted, so stage 1 names them and “(you)” marks the signer. */
export function StatusTracker(inputProps: {
  mode?: TrackerMode
  title?: string
  compact?: boolean
  viewer?: 'applicant' | 'signer'
  reminder?: boolean
}) {
  const _App2 = useApp()
  const at = () => submittedAt(_App2.state.submitted)
  const day = () => formatDate(at(), _App2.dateLanguage)
  const submitted = () => inputProps.mode === 'submitted'
  const branch = () => submitted() && _App2.state.data.branchVerification === true
  const signers = () =>
    _App2.state.people.filter(
      (person) => person.signer && (person.primary || _App2.state.data.structure !== 'Sole proprietorship'),
    )
  const hasSigned = (id: string) => _App2.state.data[id + 'Signed'] === true
  const signerCheckPending = () =>
    submitted() &&
    _App2.state.data.signerBranchVerification === true &&
    signers().some((person) => person.id === 'luc' && hasSigned(person.id))
  const reminded = (id: string) =>
    (inputProps.reminder && id === 'luc') || Number(_App2.state.data[id + 'ReminderUntil']) > Date.now()
  const remind = (id: string) => _App2.set(id + 'ReminderUntil', Date.now() + REMINDER_WAIT_HOURS * 3600000)
  const others = () => signers().filter((person) => !person.primary && !hasSigned(person.id))
  const applicant = () => _App2.state.people.find((person) => person.primary)
  const isYou = (person: { primary?: boolean }) =>
    (inputProps.viewer ?? 'applicant') === 'signer' ? !person.primary : Boolean(person.primary)
  const signersSigning = () =>
    (inputProps.mode ?? 'waiting') === 'waiting' ||
    (submitted() && (others().length > 0 || branch() || signerCheckPending()))
  const reviewing = () => inputProps.mode === 'review' || (submitted() && !signersSigning())
  const signed = () => (signersSigning() ? signers().length - others().length : signers().length)
  const active = () =>
    signersSigning()
      ? 1
      : (inputProps.mode ?? 'waiting') === 'approved' || (inputProps.mode ?? 'waiting') === 'declined'
        ? 4
        : 2
  const names = () => signers().map((person) => `${person.firstName} ${person.lastName}`)
  const namesSigned = () =>
    names().length > 1
      ? `${names().slice(0, -1).join(', ')} and ${names()[names().length - 1]} signed`
      : `${names()[0] ?? 'Everyone'} signed`
  const stages: () => {
    title: string
    state?: string
    detail?: string
  }[] = () => [
    {
      title:
        (inputProps.viewer ?? 'applicant') === 'signer'
          ? `${applicant()?.firstName ?? 'Marie'} submitted the application`
          : 'You submitted the application',
      state: `${day()}, ${formatTime(at())}`,
    },
    {
      title: branch() || signerCheckPending() ? 'Identity verification and signatures' : 'Signers verify and sign',
      state: signersSigning()
        ? branch()
          ? 'Branch visit required'
          : signerCheckPending()
            ? 'Identity check pending'
            : submitted()
              ? `${others().length} left`
              : `${signed()} of ${signers().length} done`
        : undefined,
      detail: signersSigning() ? undefined : namesSigned(),
    },
    {
      title: 'We review the application',
      state:
        (inputProps.mode ?? 'waiting') === 'action'
          ? 'Paused · waiting for you'
          : reviewing()
            ? 'In progress'
            : undefined,
      detail:
        (inputProps.mode ?? 'waiting') === 'action'
          ? 'Send the document we asked for. The date is in the request above.'
          : reviewing()
            ? 'We’re reviewing. Nothing is needed from you.'
            : signersSigning()
              ? `Starts after all signatures and identity checks are complete. Usually ${REVIEW_TIME}.`
              : undefined,
    },
    {
      title: 'Decision',
      state:
        (inputProps.mode ?? 'waiting') === 'approved'
          ? 'Approved'
          : (inputProps.mode ?? 'waiting') === 'declined'
            ? 'Not approved'
            : undefined,
      detail:
        (inputProps.mode ?? 'waiting') === 'declined'
          ? 'See “What you can do next” above.'
          : (inputProps.mode ?? 'waiting') === 'approved'
            ? undefined
            : (inputProps.viewer ?? 'applicant') === 'signer'
              ? `We email ${applicant()?.firstName ?? 'Marie'} and let you know the result.`
              : 'We email you and update this page.',
    },
  ]
  return (
    <Card class={`status-tracker ${inputProps.mode ?? 'waiting'}`} title={inputProps.title ?? 'Where things stand'}>
      <ol class="status-list">
        {stages().map((stage, index) => {
          const declined = (inputProps.mode ?? 'waiting') === 'declined' && index === 3
          const done = !declined && (index < active() || ((inputProps.mode ?? 'waiting') === 'approved' && index === 3))
          const current = index === active() && active() < 4
          const future = !done && !current && !declined
          const spoken = done ? 'Completed' : current ? 'In progress' : declined ? 'Not approved' : 'Not started'
          return (
            <li
              class={`status-stage ${done ? 'done' : ''} ${current ? 'current' : ''} ${future ? 'muted-stage' : ''}`}
              aria-current={current ? 'step' : undefined}
            >
              <div class="status-stage-icon">
                <span
                  class={`icon-circle ${done ? 'success' : current ? ((inputProps.mode ?? 'waiting') === 'action' ? 'action-current' : 'waiting-current') : declined ? 'declined' : 'pending'}`}
                >
                  {done ? (
                    <Check size={17} aria-hidden="true" />
                  ) : current ? (
                    (inputProps.mode ?? 'waiting') === 'action' ? (
                      <AlertCircle size={17} aria-hidden="true" />
                    ) : (
                      <Clock3 size={17} aria-hidden="true" />
                    )
                  ) : declined ? (
                    <X size={16} aria-hidden="true" />
                  ) : null}
                </span>
              </div>
              <div class="status-stage-content">
                <div class="row-between">
                  <span class="status-stage-title">
                    {stage.title}
                    <span class="sr-only"> · {spoken}</span>
                  </span>
                  {stage.state && (
                    <span class={`status-stage-state ${done ? 'completed' : declined ? 'declined' : ''}`}>
                      {stage.state}
                    </span>
                  )}
                </div>
                {stage.detail && (!(inputProps.compact ?? false) || current) && (
                  <p class="small muted">{stage.detail}</p>
                )}
                {signersSigning() && index === 1 && (
                  <ul class="tracker-signers">
                    {signers().map((person) => (
                      <li>
                        <span class="tracker-signer-name">
                          {person.firstName} {person.lastName}
                          {isYou(person) ? ' (you)' : ''}
                        </span>
                        <span class="small muted">
                          {person.primary
                            ? `Signed ${day()}`
                            : hasSigned(person.id)
                              ? 'Signed'
                              : `Invited ${day()} · not started`}
                        </span>
                        {submitted() && !person.primary && !hasSigned(person.id) && (
                          <span role="status">
                            {reminded(person.id) ? (
                              <span class="small">
                                Reminder sent. You can send another in {REMINDER_WAIT_HOURS} hours.
                              </span>
                            ) : (
                              <Button
                                small
                                variant="secondary"
                                aria-label={`Send reminder to ${person.firstName} ${person.lastName}`}
                                onClick={() => remind(person.id)}
                              >
                                Send reminder
                              </Button>
                            )}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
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
