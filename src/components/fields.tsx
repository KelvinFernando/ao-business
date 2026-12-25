import { omit } from 'solid-js'
import { Checkbox as UiCheckbox, CheckboxGroup } from '@ui-sdk/solid/checkbox'
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from '@ui-sdk/solid/combobox'
import { Field as UiField, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@ui-sdk/solid/field'
import { Input } from '@ui-sdk/solid/input'
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@ui-sdk/solid/number-input'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/solid/select'
import { AlertCircle, Check, ChevronDown, Minus, Plus, Search } from '../icons'
import { useId, useState, type CSSProperties, type ViewContent } from '../runtime'
import { useApp } from '../state/AppState'
import { MONTH_NAMES } from './dates'
import { Field, FieldErrorText, normalize, type ChoiceOption, type FieldProps } from './ui'

/* Fields the opening screens never show. They bring in the select, combobox and number input. */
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
function ChoiceCheck() {
  return (
    <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true">
      <path d="M1 5l3.5 3.5L11 1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
  )
}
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
