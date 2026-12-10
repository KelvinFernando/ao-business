import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AlertCircle, Check, ChevronDown, CircleAlert, CircleCheck, Clock3, CloudUpload, FileText, Info, LoaderCircle, Minus, Pencil, Plus, Search, TriangleAlert, X } from 'lucide-react'
import { Button as UiButton } from '@ui-sdk/react/button'
import { Checkbox as UiCheckbox, CheckboxGroup, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList } from '@ui-sdk/react/combobox'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/react/dialog'
import { Field as UiField, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from '@ui-sdk/react/field'
import { FileInput, FileInputDropzone, FileInputTrigger } from '@ui-sdk/react/file-input'
import { Input, InputGroup } from '@ui-sdk/react/input'
import { NumberInput, NumberInputControl, NumberInputDecrement, NumberInputGroup, NumberInputIncrement } from '@ui-sdk/react/number-input'
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@ui-sdk/react/otp-input'
import { Radio, RadioGroup } from '@ui-sdk/react/radio'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { Textarea } from '@ui-sdk/react/textarea'
import { useApp, type Status } from '../state/AppState'
import { REVIEW_TIME, UPLOAD_LIMIT } from '../config/placeholders'
import { formatLongDate, formatTime, submittedAt } from './dates'
import { showsReadyGlyph, statusWord } from './status'

export function Button({ children, variant = 'primary', small = false, className = '', ...props }: React.ComponentProps<typeof UiButton> & { variant?: 'primary' | 'secondary'; small?: boolean }) {
  return <UiButton className={`btn ${variant} ${small ? 'small' : ''} ${className}`} {...props}>{children}</UiButton>
}

export function LinkButton({ children, className = '', ...props }: React.ComponentProps<typeof UiButton>) {
  return <UiButton className={`link ${className}`} {...props}>{children}</UiButton>
}

export function EditLink({ label = 'Edit', className = '', ...props }: React.ComponentProps<typeof UiButton> & { label?: string }) {
  return <LinkButton className={`edit-action ${className}`} {...props}><Pencil size={16} aria-hidden="true" className="edit-action-icon"/><span className="edit-action-label">{label}</span></LinkButton>
}

export function Badge({ children, tone = '', className = '' }: { children: ReactNode; tone?: string; className?: string }) {
  return <span className={`badge ${tone} ${className}`}>{children}</span>
}


// `ready` draws the Review and submit “Ready” glyph (primary ring + current dot), the same in the rail and the overview (CD-19).
export function StatusIcon({ status, ready = false }: { status: Status; ready?: boolean }) {
  const content = showsReadyGlyph(status, ready) ? <><circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-primary)" strokeWidth="2"/><circle cx="12" cy="12" r="5" fill="var(--color-primary)"/></> : status === 'complete' ? <><circle cx="12" cy="12" r="12" fill="var(--color-success)"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></> : status === 'in_progress' ? <><circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-primary)" strokeWidth="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="var(--color-primary)"/></> : status === 'needs_attention' ? <><path d="M12 2.5L22.5 21h-21z" fill="var(--color-warning)"/><path d="M12 9v5M12 17v.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round"/></> : status === 'waiting' ? <><circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-primary)" strokeWidth="2"/><path d="M12 11v6M12 7.5v.5" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round"/></> : status === 'locked' ? <><circle cx="12" cy="12" r="11.5" fill="var(--color-grey050)" stroke="var(--color-grey300)"/><rect x="8" y="11" width="8" height="6.5" rx="1" fill="var(--color-grey600)"/><path d="M10 11V9.5a2 2 0 0 1 4 0V11" fill="none" stroke="var(--color-grey600)" strokeWidth="1.4"/></> : <circle cx="12" cy="12" r="11" fill="#FFFFFF" stroke="var(--color-grey300)" strokeWidth="2"/>
  return <svg className="status-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{content}</svg>
}

export function StatusLine({ status, reason, waitingOn, ready = false, gate = false }: { status: Status; reason?: string; waitingOn?: string[]; ready?: boolean; gate?: boolean }) {
  return <span className={`status-line status-${status}${showsReadyGlyph(status, ready) ? ' status-ready' : ''}`}>{statusWord(status, { waitingOn, ready, gate })}{reason ? ` · ${reason}` : ''}</span>
}

export function RailItem({ label, status, reason, waitingOn, current = false, connector = false, ready = false, gate = false, onClick, substeps = [] }: { label: string; status: Status; reason?: string; waitingOn?: string[]; current?: boolean; connector?: boolean; ready?: boolean; gate?: boolean; onClick?: () => void; substeps?: { label: string; current: boolean }[] }) {
  return <li className={`rail-item ${current ? 'current' : ''}`}>
    <div className="step-indicator-col"><StatusIcon status={status} ready={ready}/>{connector && <span className={`step-connector ${status === 'complete' ? 'done' : ''}`}/>}</div>
    <div className="rail-item-content">
      {onClick ? <UiButton className="rail-label" aria-current={current ? 'step' : undefined} aria-label={`${label}, ${statusWord(status, { waitingOn, ready, gate }).toLowerCase()}`} onClick={onClick}>{label}</UiButton> : <span className="rail-label" aria-current={current ? 'step' : undefined}>{label}</span>}
      <StatusLine status={status} reason={reason} waitingOn={waitingOn} ready={ready} gate={gate}/>
      {current && substeps.length > 0 && <ol className="substeps">{substeps.map((substep) => <li key={substep.label} className={substep.current ? 'current' : ''}>{substep.label}</li>)}</ol>}
    </div>
  </li>
}

export function NextStepCard({ title, description, buttonLabel, onClick }: { title: string; description: string; buttonLabel: string; onClick: () => void }) {
  return <Card className="next-step-card"><div className="next-step-copy"><p className="eyebrow">YOUR NEXT STEP</p><h2>{title}</h2><p className="small muted">{description}</p></div><Button onClick={onClick}>{buttonLabel}</Button></Card>
}

export function AttentionRow({ title, reason, status, waitingOn, buttonLabel, onClick, meta }: { title: string; reason: string; status: Status; waitingOn?: string[]; buttonLabel?: string; onClick?: () => void; meta?: string }) {
  return <Card className="attention-row"><div className="attention-row-main"><StatusIcon status={status}/><div><h3>{title}</h3><p className="small muted">{statusWord(status, { waitingOn })} · {reason}</p></div></div>{buttonLabel && onClick ? <Button variant="secondary" onClick={onClick}>{buttonLabel}</Button> : meta && <span className="attention-row-meta small muted">{meta}</span>}</Card>
}

export function Card({ children, className = '', title, subtitle, ...props }: React.HTMLAttributes<HTMLElement> & { children: ReactNode; title?: string; subtitle?: string }) {
  return <section className={`card ${className}`} {...props}>
    {(title || subtitle) && <div className="stack-sm">{title && <h2 className="card-title">{title}</h2>}{subtitle && <p className="card-subtitle">{subtitle}</p>}</div>}
    {children}
  </section>
}

export function Alert({ children, title, tone = 'info', icon }: { children: ReactNode; title?: string; tone?: 'info' | 'success' | 'warning' | 'error'; icon?: ReactNode }) {
  const defaultIcon = tone === 'success' ? <CircleCheck size={24} /> : tone === 'warning' ? <TriangleAlert size={24} /> : tone === 'error' ? <CircleAlert size={24} /> : <Info size={24} />
  return <div className={`alert ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    <span aria-hidden="true">{icon ?? defaultIcon}</span>
    <div className="alert-content">{title && <p className="alert-title">{title}</p>}<div className="alert-body">{children}</div></div>
  </div>
}

export function ErrorSummary({ title = 'There’s 1 thing to fix', items }: { title?: string; items: { id: string; label: string }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return <div ref={ref} tabIndex={-1} className="error-summary" role="alert" aria-labelledby="error-summary-title">
    <CircleAlert size={24} color="var(--color-error)" aria-hidden="true" />
    <div><p id="error-summary-title" className="error-summary-title">{title}</p>
      <ul>{items.map((item) => <li key={item.id}><a href={`#${item.id}`} onClick={(event) => { event.preventDefault(); document.getElementById(item.id)?.focus(); document.getElementById(item.id)?.scrollIntoView({block:'center'}) }}>{item.label}</a></li>)}</ul>
    </div>
  </div>
}

interface FieldProps {
  id?: string
  label: string
  value: string | number
  onChange?: (value: string) => void
  onBlur?: () => void
  helper?: ReactNode
  helperPosition?: 'before' | 'after'
  error?: string
  type?: string
  placeholder?: string
  readOnly?: boolean
  required?: boolean
  autoComplete?: string
  inputMode?: 'text' | 'numeric' | 'tel' | 'email' | 'url' | 'search' | 'decimal' | 'none'
  width?: 'full' | 'w480' | 'w360' | 'w320' | 'w296' | 'w240' | 'w200' | 'w160' | 'w120'
  maxLength?: number
  prefix?: string
  suffix?: string
  trailing?: ReactNode
  secret?: boolean
}

function FieldErrorText({ children }: { children?: ReactNode }) {
  return <FieldError className="field-error"><AlertCircle size={16} aria-hidden="true"/><span>{children}</span></FieldError>
}

export function Field({ id, label, value, onChange, onBlur, helper, helperPosition = 'before', error, type = 'text', placeholder, readOnly, required, autoComplete, inputMode, width = 'w480', maxLength, prefix, suffix, trailing, secret }: FieldProps) {
  const control = <Input id={id} className={`input ${error ? 'error' : ''}`} type={type} value={String(value)} onValueChange={(next) => onChange?.(next)} onBlur={onBlur} placeholder={placeholder} readOnly={readOnly} required={required} autoComplete={autoComplete} inputMode={inputMode} maxLength={maxLength} data-agent-secret={secret || undefined}/>
  const description = helper && <FieldDescription render={<div/>} className="helper">{helper}</FieldDescription>
  return <UiField className={`field ${width}`} invalid={!!error}>
    <FieldLabel className="field-label">{label}</FieldLabel>
    {helperPosition === 'before' && description}
    <FieldErrorText>{error}</FieldErrorText>
    {prefix ? <InputGroup className={`input-prefix ${error ? 'error' : ''}`}><span className="prefix">{prefix}</span>{control}{trailing && <span className="input-prefix-trailing">{trailing}</span>}</InputGroup> : suffix ? <InputGroup className="input-suffix">{control}<span className="suffix">{suffix}</span></InputGroup> : trailing ? <InputGroup className="input-trailing">{control}<span className="input-trailing-slot">{trailing}</span></InputGroup> : control}
    {helperPosition === 'after' && description}
  </UiField>
}

export function SelectField({ id, label, value, onChange, options, helper, error, width = 'w296', placeholder }: { id?: string; label: string; value: string; onChange: (value: string) => void; options: string[]; helper?: ReactNode; error?: string; width?: FieldProps['width']; placeholder?: string }) {
  return <UiField className={`field ${width}`} invalid={!!error}>
    <FieldLabel className="field-label">{label}</FieldLabel>
    {helper && <FieldDescription render={<div/>} className="helper">{helper}</FieldDescription>}
    <FieldErrorText>{error}</FieldErrorText>
    <SelectList id={id} className={`select ${error ? 'error' : ''}`} value={value} onChange={onChange} options={options} placeholder={placeholder}/>
  </UiField>
}

function SelectList({ id, className, value, onChange, options, placeholder, ...props }: { id?: string; className: string; value: string; onChange: (value: string) => void; options: string[]; placeholder?: string; 'aria-label'?: string; style?: React.CSSProperties }) {
  return <Select items={options} value={value || null} onValueChange={(next) => onChange(next ?? '')} placeholder={placeholder}>
    <SelectTrigger id={id} className={className} {...props}><SelectValue/><ChevronDown size={20} aria-hidden="true"/></SelectTrigger>
    <SelectContent className="select-list">{options.map((option) => <SelectItem key={option} value={option} className="select-option">{option}<Check size={18} aria-hidden="true" className="select-option-check"/></SelectItem>)}</SelectContent>
  </Select>
}

export function TextareaField({ id, label, value, onChange, helper, maxLength = 500, error }: { id?: string; label: string; value: string; onChange: (value: string) => void; helper?: string; maxLength?: number; error?: string }) {
  return <UiField className="field full" invalid={!!error}>
    <FieldLabel className="field-label">{label}</FieldLabel>
    {helper && <FieldDescription className="helper">{helper}</FieldDescription>}
    <FieldErrorText>{error}</FieldErrorText>
    <Textarea id={id} className={`textarea ${error ? 'error' : ''}`} maxLength={maxLength} value={value} onValueChange={onChange}/>
    <div className="counter" aria-live="polite">{value.length} of {maxLength} characters</div>
  </UiField>
}

export function Checkbox({ id, checked, onChange, label, helper, error, boxed = false }: { id?: string; checked: boolean; onChange: (checked: boolean) => void; label: ReactNode; helper?: ReactNode; error?: string; boxed?: boolean }) {
  return <UiField className="stack-sm checkbox-field" invalid={!!error}>
    <FieldLabel className={`checkbox-row ${boxed ? 'boxed-check' : ''}`}><UiCheckbox id={id} className="checkbox-box" checked={checked} onCheckedChange={(next) => onChange(next === true)}><CheckboxIndicator render={<span/>} className="checkbox-check"><Check size={15} strokeWidth={2.5} aria-hidden="true"/></CheckboxIndicator></UiCheckbox><span>{label}</span></FieldLabel>
    {helper && <FieldDescription render={<div/>} className="helper checkbox-aside">{helper}</FieldDescription>}
    <FieldError className="field-error checkbox-aside"><AlertCircle size={16} aria-hidden="true"/><span>{error}</span></FieldError>
  </UiField>
}

function ChoiceCheck() {
  return <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true"><path d="M1 5l3.5 3.5L11 1.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
}

type ChoiceOption = string | { label: string; description?: string; value?: string }
const normalize = (raw: ChoiceOption) => typeof raw === 'string' ? { label: raw, value: raw, description: undefined } : { ...raw, value: raw.value ?? raw.label }
const gridClass = (columns: 1 | 2 | 3 | 4) => `choice-grid ${columns === 4 ? 'four' : columns === 3 ? 'three' : columns === 1 ? 'single' : ''}`
/* Longest label sets the narrowest a tile may get, so the grid drops a column before any label wraps. */
const gridStyle = (items: { label: string }[]) => ({ '--tile-label': Math.max(...items.map((item) => item.label.length)) }) as CSSProperties

function ChoiceTile({ option, type, disabled }: { option: ReturnType<typeof normalize>; type: 'radio' | 'checkbox'; disabled: boolean }) {
  const control = type === 'radio'
    ? <Radio value={option.value} disabled={disabled} className="radio-dot"/>
    : <UiCheckbox value={option.value} disabled={disabled} className="checkbox-box"><ChoiceCheck/></UiCheckbox>
  return <label className={`choice-tile ${disabled ? 'disabled' : ''}`}>
    {option.description ? <><span className="choice-tile-title">{control}<span className="choice-title">{option.label}</span></span><span className="choice-description">{option.description}</span></> : <>{control}<span className="choice-title">{option.label}</span></>}
  </label>
}

/* label names the group for screen readers and agents; the visible question usually sits above it in the screen. */
export function ChoiceTiles({ name, label, value, onChange, options, columns = 2, type = 'radio', disabledOptions = [] }: { name: string; label: string; value: string | string[]; onChange: (value: string) => void; options: ChoiceOption[]; columns?: 1 | 2 | 3 | 4; type?: 'radio' | 'checkbox'; disabledOptions?: string[] }) {
  const items = options.map(normalize)
  const tiles = items.map((option) => <ChoiceTile key={option.value} option={option} type={type} disabled={disabledOptions.includes(option.value)}/>)
  if (type === 'radio') return <RadioGroup className={gridClass(columns)} style={gridStyle(items)} name={name} aria-label={label} value={typeof value === 'string' && value ? value : null} onValueChange={(next) => next !== null && onChange(next)}>{tiles}</RadioGroup>
  const current = Array.isArray(value) ? value : []
  return <CheckboxGroup className={gridClass(columns)} style={gridStyle(items)} name={name} aria-label={label} value={current} onValueChange={(next) => {
    const toggled = next.find((item) => !current.includes(item)) ?? current.find((item) => !next.includes(item))
    if (toggled) onChange(toggled)
  }}>{tiles}</CheckboxGroup>
}

export function YesNo({ name, label, value, onChange, compact = false, options = ['Yes','No'], error, className = '' }: { name: string; label: string; value?: string; onChange: (value: string) => void; compact?: boolean; options?: ChoiceOption[]; error?: string; className?: string }) {
  const items = options.map(normalize)
  return <UiField className="stack-sm yesno-field" invalid={!!error}>
    <RadioGroup className={`yesno ${compact ? 'compact' : ''} ${className}`.trim()} name={name} aria-label={label} value={value || null} onValueChange={(next) => next !== null && onChange(next)}>
      {items.map((option) => <label key={option.value} className="choice-tile"><Radio value={option.value} className="radio-dot"/><span className="choice-title">{option.label}</span></label>)}
    </RadioGroup>
    <FieldErrorText>{error}</FieldErrorText>
  </UiField>
}

export function NumberStepper({ value, onChange, min = 1, max = 99, label }: { value: number; onChange: (value: number) => void; min?: number; max?: number; label: string }) {
  return <NumberInput className="number-stepper-root" value={value} min={min} max={max} onValueChange={(next) => next !== null && onChange(next)}>
    <NumberInputGroup className="number-stepper">
      <NumberInputDecrement aria-label={`Decrease ${label}`}><Minus size={18} aria-hidden="true"/></NumberInputDecrement>
      <NumberInputControl aria-label={label}/>
      <NumberInputIncrement aria-label={`Increase ${label}`}><Plus size={18} aria-hidden="true"/></NumberInputIncrement>
    </NumberInputGroup>
  </NumberInput>
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export function DateField({ label, day, month, year, onDay, onMonth, onYear, yearOptional = false }: { label: string; day: string; month: string; year?: string; onDay: (value: string) => void; onMonth: (value: string) => void; onYear?: (value: string) => void; yearOptional?: boolean }) {
  return <FieldSet className="field full date-field"><FieldLegend className="field-label">{label}</FieldLegend><div className="date-row">
    <div className="date-part"><span aria-hidden="true">Day</span><Input className="input" aria-label={`${label} day`} inputMode="numeric" maxLength={2} value={day} onValueChange={onDay}/></div>
    <div className="date-part"><span aria-hidden="true">Month</span><SelectList className="select" aria-label={`${label} month`} value={month} onChange={onMonth} options={MONTHS}/></div>
    {!yearOptional && <div className="date-part"><span aria-hidden="true">Year</span><Input className="input" aria-label={`${label} year`} inputMode="numeric" maxLength={4} value={year ?? ''} onValueChange={(next) => onYear?.(next)}/></div>}
  </div></FieldSet>
}

export function MonthYearField({ label, month, year, onMonth, onYear, error }: { label: string; month: string; year: string; onMonth: (value: string) => void; onYear: (value: string) => void; error?: string }) {
  return <FieldSet className="field full month-year-field"><FieldLegend className="field-label">{label}</FieldLegend>{error && <div className="field-error"><AlertCircle size={16} aria-hidden="true"/><span>{error}</span></div>}<div className="month-year-row">
    <SelectList className={`select ${error ? 'error' : ''}`} aria-label={`${label} month`} value={month} onChange={onMonth} options={MONTHS} placeholder="Month"/>
    <Input className={`input ${error ? 'error' : ''}`} aria-label={`${label} year`} inputMode="numeric" maxLength={4} placeholder="YYYY" value={year} onValueChange={onYear}/>
  </div></FieldSet>
}

export const CANADIAN_PROVINCES = [
  'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick',
  'Newfoundland and Labrador', 'Nova Scotia', 'Ontario',
  'Prince Edward Island', 'Quebec', 'Saskatchewan',
  'Northwest Territories', 'Nunavut', 'Yukon',
]

export interface AddressSuggestion {
  street: string
  city: string
  province: string
  postal: string
}

const PROVINCE_CODES: Record<string, string> = {
  Alberta: 'AB', 'British Columbia': 'BC', Manitoba: 'MB', 'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL', 'Nova Scotia': 'NS', Ontario: 'ON',
  'Prince Edward Island': 'PE', Quebec: 'QC', Saskatchewan: 'SK',
  'Northwest Territories': 'NT', Nunavut: 'NU', Yukon: 'YT',
}

export function StructuredAddressFields({
  idPrefix,
  street,
  unit,
  city,
  province,
  postal,
  onStreetChange,
  onUnitChange,
  onCityChange,
  onProvinceChange,
  onPostalChange,
  onSelectSuggestion,
  suggestions,
  streetLabel = 'Street address',
  unitLabel = 'Unit or suite (optional)',
  helper = 'Start typing to search and pre-fill, or enter each field below.',
  guidance,
  errors = {},
  onPostalBlur,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  noResults = false,
}: {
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
  guidance?: ReactNode
  errors?: { street?: string; city?: string; province?: string; postal?: string }
  onPostalBlur?: () => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  noResults?: boolean
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isOpen = controlledOpen ?? internalOpen
  const setIsOpen = controlledOnOpenChange ?? setInternalOpen
  const queryLower = street.trim().toLowerCase()
  const filtered = noResults
    ? []
    : suggestions.filter((option) =>
        !queryLower ||
        option.street.toLowerCase().includes(queryLower) ||
        option.city.toLowerCase().includes(queryLower) ||
        option.postal.toLowerCase().includes(queryLower)
      )
  const list = filtered.length > 0 || noResults ? filtered : suggestions

  return <div className="structured-address">
    <div className="address-lookup">
      <Combobox
        open={isOpen}
        onOpenChange={setIsOpen}
        query={street}
        onQueryChange={(query, details) => {
          if (details.reason === 'input-change') {
            onStreetChange(query)
            setIsOpen(query.trim().length > 0)
          }
        }}
        filter={false}
        value={null}
        onValueChange={(value) => {
          const match = suggestions.find((option) => option.street === value)
          if (match) {
            onSelectSuggestion(match)
            setIsOpen(false)
          }
        }}
        modal={false}
      >
        <div className="field full">
          <ComboboxLabel className="field-label">{streetLabel}</ComboboxLabel>
          {helper && <p className="helper">{helper}</p>}
          {guidance}
          {errors.street && <div className="field-error"><AlertCircle size={16} aria-hidden="true"/><span>{errors.street}</span></div>}
          <div className="address-input">
            <ComboboxInput id={`${idPrefix}-street`} className={`input ${errors.street ? 'error' : ''}`} placeholder="Start typing an address"/>
            <Search size={18} aria-hidden="true"/>
          </div>
        </div>
        <ComboboxContent className="address-results">
          <p className="sr-only" aria-live="polite">{list.length === 0 ? 'No addresses found' : `${list.length} addresses found`}</p>
          {list.length === 0 && <p className="panel">No addresses found. Check what you typed or fill in the fields below.</p>}
          <ComboboxList aria-label={`${streetLabel} suggestions`}>
            {list.map((option) => (
              <ComboboxItem key={`${option.street}-${option.postal}`} value={option.street} label={option.street} className="address-option">
                <span>
                  <strong>{option.street}</strong>
                  <span className="small muted">{option.city}, {PROVINCE_CODES[option.province] ?? option.province} {option.postal}</span>
                </span>
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
    <Field id={`${idPrefix}-unit`} label={unitLabel} width="w200" value={unit} onChange={onUnitChange}/>
    <div className="form-row">
      <Field id={`${idPrefix}-city`} label="City" width="w296" value={city} onChange={onCityChange} error={errors.city}/>
      <SelectField id={`${idPrefix}-province`} label="Province or territory" width="w240" value={province} onChange={onProvinceChange} options={CANADIAN_PROVINCES} placeholder="Select" error={errors.province}/>
    </div>
    <Field id={`${idPrefix}-postal`} label="Postal code" width="w200" value={postal} onChange={(v) => onPostalChange(v.toUpperCase())} onBlur={onPostalBlur} error={errors.postal}/>
  </div>
}

export function ActionBar({ back, continueLabel = 'Continue', onContinue, hideBack = false, backLabel = 'Back', continueVariant = 'primary', busy = false, hint }: { back?: string | (() => void); continueLabel?: string; onContinue?: () => void; hideBack?: boolean; backLabel?: string; continueVariant?: 'primary' | 'secondary'; busy?: boolean; hint?: string }) {
  // “Finish later” lives once, in the header (audit F3, decision D2).
  const { go } = useApp()
  return <div className="action-bar"><div>{!hideBack && back && <Button variant="secondary" onClick={() => typeof back === 'string' ? go(back) : back()}>{backLabel}</Button>}</div><div className="action-group">{hint && <span className="action-hint small muted">{hint}</span>}{onContinue && <Button variant={continueVariant} onClick={onContinue} disabled={busy} aria-busy={busy}>{busy && <LoaderCircle className="spinner" size={20}/>} {busy ? 'Saving…' : continueLabel}</Button>}</div></div>
}


export function OtpInput({ value, onChange, error, label = 'Verification code' }: { value: string; onChange: (value: string) => void; error?: string; label?: string }) {
  const id = useId()
  return <div className="field full"><label htmlFor={id} className="field-label">{label}</label>{error && <div className="field-error" id={`${id}-error`}><AlertCircle size={16} aria-hidden="true"/>{error}</div>}
    <OTPInput id={id} className={`otp-wrap ${error ? 'error' : ''}`} maxLength={6} pattern="digits" value={value} onValueChange={onChange} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}>
      <OTPInputGroup className="otp-boxes">{[0,1,2,3,4,5].map((index) => <OTPInputSlot key={index} index={index} className="otp-box"/>)}</OTPInputGroup>
    </OTPInput>
  </div>
}

export function UploadDrop({ title = 'Drag and drop a file here', label, onUpload, error }: { title?: string; label?: string; onUpload: (file?: File) => void; error?: boolean }) {
  return <FileInput accept={['.pdf', '.jpg', '.jpeg', '.png']} onValueChange={(files) => { if (files[0]) onUpload(files[0]) }}>
    <FileInputDropzone className={`upload-drop ${error ? 'error' : ''}`}><CloudUpload size={40} color="var(--color-primary)" aria-hidden="true"/><div className="grow"><strong>{title}</strong><p className="helper">PDF, JPG or PNG, up to {UPLOAD_LIMIT}</p></div><FileInputTrigger className="btn secondary small" aria-label={label ? `Browse files for the ${label}` : undefined}>Browse files</FileInputTrigger></FileInputDropzone>
  </FileInput>
}

export function FileRow({ name, state = 'done', progress = 64, onRemove, onRetry }: { name: string; state?: 'done' | 'uploading' | 'error'; progress?: number; onRemove?: () => void; onRetry?: () => void }) {
  const nameId = useId()
  return <div className={`file-row ${state === 'error' ? 'error' : ''}`} aria-live="polite">{state === 'done' ? <FileText size={24} color="var(--color-primary)" aria-hidden="true"/> : state === 'error' ? <CircleAlert size={24} color="var(--color-error)"/> : <FileText size={24} color="var(--color-grey600)"/>}<div className="grow stack-sm"><strong id={nameId} className="small">{name}</strong>{state === 'done' && <span className="xsmall muted">Uploaded · 1.8 MB</span>}{state === 'uploading' && <><div className="file-progress" role="progressbar" aria-labelledby={nameId} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><div style={{'--progress': progress / 100} as React.CSSProperties}/></div><span className="xsmall muted">Uploading… {progress}%</span></>}{state === 'error' && <span className="xsmall text-error">This file type isn’t supported. Upload a PDF, JPG or PNG.</span>}</div>{state === 'done' && <div className="row"><LinkButton aria-label={`View ${name}`} onClick={() => window.open('about:blank','_blank','noopener')}>View</LinkButton><LinkButton aria-label={`Replace ${name}`} onClick={onRetry}>Replace</LinkButton><LinkButton aria-label={`Remove ${name}`} onClick={onRemove}>Remove</LinkButton></div>}{state === 'uploading' && <LinkButton aria-label={`Cancel upload of ${name}`} onClick={onRemove}>Cancel</LinkButton>}{state === 'error' && <LinkButton onClick={onRetry}>Choose another file</LinkButton>}</div>
}

export function QRCode() {
  return <div className="qr" role="img" aria-label="QR code to continue identity verification on your phone">{Array.from({length:121},(_,i) => <i key={i} style={{opacity: ((i * 17 + i % 7 * 13) % 5 < 2 || i < 20 || i > 100) ? 1 : 0}}/>)}</div>
}

export type TrackerMode = 'waiting' | 'action' | 'review' | 'approved' | 'declined' | 'submitted'
/* Four stages for every mode, so 09.4, 10.1-10.5 and 11.8 share one vocabulary.
   Done and not-started stages keep their status word as visually hidden text. */
/* viewer 'signer' (11.8): the applicant submitted, so stage 1 names them and “(you)” marks the signer. */
export function StatusTracker({ mode = 'waiting', title = 'Where things stand', compact = false, viewer = 'applicant' }: { mode?: TrackerMode; title?: string; compact?: boolean; viewer?: 'applicant' | 'signer' }) {
  const { state } = useApp()
  const at = submittedAt(state.submitted)
  const day = formatLongDate(at)
  const signers = state.people.filter((person) => person.signer)
  const others = signers.filter((person) => !person.primary)
  const applicant = state.people.find((person) => person.primary)
  const isYou = (person: { primary?: boolean }) => viewer === 'signer' ? !person.primary : Boolean(person.primary)
  const signersSigning = mode === 'waiting' || mode === 'submitted'
  const signed = signersSigning ? signers.length - others.length : signers.length
  const active = signersSigning ? 1 : mode === 'approved' || mode === 'declined' ? 4 : 2
  const names = signers.map((person) => `${person.firstName} ${person.lastName}`)
  const namesSigned = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} signed` : `${names[0] ?? 'Everyone'} signed`
  const stages: { title: string; state?: string; detail?: string }[] = [
    { title: viewer === 'signer' ? `${applicant?.firstName ?? 'Marie'} submitted the application` : 'You submitted the application', state: `${day}, ${formatTime(at)}` },
    { title: 'Signers verify and sign', state: signersSigning ? (mode === 'submitted' ? `${others.length} left` : `${signed} of ${signers.length} done`) : undefined, detail: signersSigning ? undefined : namesSigned },
    { title: 'We review the application', state: mode === 'action' ? 'Paused · waiting for you' : mode === 'review' ? 'In progress' : undefined, detail: mode === 'action' ? 'Send the document we asked for. The date is in the request above.' : mode === 'review' ? 'We’re reviewing. Nothing is needed from you.' : signersSigning ? `Starts when everyone has signed. Usually ${REVIEW_TIME}.` : undefined },
    { title: 'Decision', state: mode === 'approved' ? 'Approved' : mode === 'declined' ? 'Not approved' : undefined, detail: mode === 'declined' ? 'See “What you can do next” above.' : mode === 'approved' ? undefined : viewer === 'signer' ? `We email ${applicant?.firstName ?? 'Marie'} and let you know the result.` : 'We email you and update this page.' },
  ]
  return <Card className={`status-tracker ${mode}`} title={title} subtitle={mode === 'submitted' ? 'Application status: waiting for signers to complete their information.' : undefined}><ol className="status-list">{stages.map((stage, index) => {
    const declined = mode === 'declined' && index === 3
    const done = !declined && (index < active || (mode === 'approved' && index === 3))
    const current = index === active && active < 4
    const future = !done && !current && !declined
    const spoken = done ? 'Completed' : current ? 'In progress' : declined ? 'Not approved' : 'Not started'
    return <li key={stage.title} className={`status-stage ${done ? 'done' : ''} ${current ? 'current' : ''} ${future ? 'muted-stage' : ''}`} aria-current={current ? 'step' : undefined}>
      <div className="status-stage-icon"><span className={`icon-circle ${done ? 'success' : current ? (mode === 'action' ? 'action-current' : 'waiting-current') : declined ? 'declined' : 'pending'}`}>{done ? <Check size={17} aria-hidden="true"/> : current ? mode === 'action' ? <AlertCircle size={17} aria-hidden="true"/> : <Clock3 size={17} aria-hidden="true"/> : declined ? <X size={16} aria-hidden="true"/> : null}</span></div>
      <div className="status-stage-content">
        <div className="row-between"><span className="status-stage-title">{stage.title}<span className="sr-only"> · {spoken}</span></span>{stage.state && <span className={`status-stage-state ${done ? 'completed' : declined ? 'declined' : ''}`}>{stage.state}</span>}</div>
        {stage.detail && (!compact || current) && <p className="small muted">{stage.detail}</p>}
        {signersSigning && index === 1 && <ul className="tracker-signers">{signers.map((person) => <li key={person.id}><span className="tracker-signer-name">{person.firstName} {person.lastName}{isYou(person) ? ' (you)' : ''}</span><span className="small muted">{person.primary ? `Signed ${day}` : `Invited ${day} · not started`}</span></li>)}</ul>}
      </div>
    </li>
  })}</ol></Card>
}

/* Modal is mounted open and unmounted by its parent. Every close path (close button, Esc, footer buttons) runs through
   the UI SDK Dialog, which plays the data-ending-style exit; the footer action or onClose runs once the exit finishes. */
const DialogActionsContext = createContext<Map<string, () => void> | null>(null)

/* A footer button that plays the dialog exit before running its action. */
export function DialogButton({ onClick, variant = 'primary', small = false, className = '', children, ...props }: Omit<React.ComponentProps<typeof DialogClose>, 'onClick' | 'value' | 'action'> & { onClick: () => void; variant?: 'primary' | 'secondary'; small?: boolean }) {
  const actions = useContext(DialogActionsContext)
  const value = useId()
  const onClickRef = useRef(onClick)
  useEffect(() => { onClickRef.current = onClick })
  useEffect(() => {
    actions?.set(value, () => onClickRef.current())
    return () => { actions?.delete(value) }
  }, [actions, value])
  return <DialogClose value={value} className={`btn ${variant} ${small ? 'small' : ''} ${className}`} {...props}>{children}</DialogClose>
}

export function Modal({ title, children, footer, onClose, className = '', dismissible = true, side = false, closeLabel = 'Close', header }: { title: string; children: ReactNode; footer?: ReactNode; onClose: () => void; className?: string; dismissible?: boolean; side?: boolean; closeLabel?: string; header?: ReactNode }) {
  const [open, setOpen] = useState(true)
  const [actions] = useState(() => new Map<string, () => void>())
  const returnValue = useRef<unknown>(undefined)
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose })
  /* Focus returns to whatever had it when the dialog mounted (its opener). A dialog opened by the route has no opener,
     so focus goes to the page h1 instead of falling to body. */
  const [opener] = useState(() => document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null)
  const finalFocus = () => opener?.isConnected && !opener.closest('[inert]') ? opener : document.querySelector<HTMLElement>('#main-content h1[tabindex="-1"]')
  return <Dialog open={open} closeOnOutsidePress={side} dismissible={dismissible}
    onOpenChange={(next, details) => { returnValue.current = details.returnValue; setOpen(next) }}
    onOpenChangeComplete={(next) => { if (next) return; const action = typeof returnValue.current === 'string' ? actions.get(returnValue.current) : undefined; (action ?? onCloseRef.current)() }}>
    <DialogBackdrop className={`dialog-backdrop ${side ? 'side' : ''}`}/>
    <DialogContent className={`${side ? 'side-panel' : 'modal'} ${className}`} finalFocus={finalFocus}>
      <DialogActionsContext.Provider value={actions}>
        <div className="modal-header">{header ? <div><DialogTitle>{title}</DialogTitle>{header}</div> : <DialogTitle>{title}</DialogTitle>}<DialogClose className="icon-button" aria-label={closeLabel}><X size={20} aria-hidden="true"/></DialogClose></div>
        {side ? children : <div className="modal-body">{children}</div>}
        {footer && <div className="modal-footer">{footer}</div>}
      </DialogActionsContext.Provider>
    </DialogContent>
  </Dialog>
}
