import { isPostalCode, POSTAL_CODE_ERROR } from '../flow/validation'
import { useState } from '../runtime'
import { text, useApp } from '../state/AppState'
import { StructuredAddressFields, type AddressSuggestion } from './fields'

export const addressOptions: AddressSuggestion[] = [
  {
    street: '1250 boul. Saint-Martin O',
    city: 'Laval',
    province: 'Quebec',
    postal: 'H7S 1M9',
  },
  {
    street: '1250 boul. Saint-Martin E',
    city: 'Laval',
    province: 'Quebec',
    postal: 'H7G 4R8',
  },
  {
    street: '1250 rue Saint-Marc',
    city: 'Montréal',
    province: 'Quebec',
    postal: 'H3H 2E5',
  },

  {
    street: '4820 rue Fabre',
    city: 'Montréal',
    province: 'Quebec',
    postal: 'H2J 3V8',
  },
  {
    street: '4820 avenue du Parc',
    city: 'Montréal',
    province: 'Quebec',
    postal: 'H2V 4E6',
  },
]

type AddressKey = 'mailingAddress' | 'homeMailing' | 'signerMailingAddress' | 'lucHome'
type Address = AddressSuggestion & { unit: string }

function readAddress(data: Record<string, unknown>, key: AddressKey): Address {
  const fields = data[key + 'Fields'] as Partial<Address> | undefined
  return {
    street: fields?.street ?? text(data[key]),
    city: fields?.city ?? '',
    unit: fields?.unit ?? '',
    province: fields?.province ?? '',
    postal: fields?.postal ?? '',
  }
}

export function addressErrors(data: Record<string, unknown>, key: AddressKey) {
  const value = readAddress(data, key)
  const errors: Record<string, string> = {}
  if (!value.street.trim()) errors[key + '-street'] = 'Enter the street address.'
  if (!value.city.trim()) errors[key + '-city'] = 'Enter the city.'
  if (!value.province) errors[key + '-province'] = 'Choose a province or territory.'
  if (!isPostalCode(value.postal)) errors[key + '-postal'] = POSTAL_CODE_ERROR
  return errors
}

export function AdditionalAddress(props: { name: AddressKey; attempted: boolean }) {
  const app = useApp()
  const [touched, setTouched] = useState(false)
  const value = () => readAddress(app.state.data, props.name)
  const update = (patch: Partial<Address>) => {
    const next = { ...value(), ...patch }
    app.set(props.name + 'Fields', next)
    app.set(props.name, [next.unit, next.street, next.city, next.province, next.postal].filter(Boolean).join(', '))
  }
  const error = (part: string) =>
    props.attempted || (part === 'postal' && touched())
      ? addressErrors(app.state.data, props.name)[props.name + '-' + part]
      : undefined
  return (
    <fieldset class="field full" aria-label={props.name === 'mailingAddress' ? 'Mailing address' : undefined}>
      {props.name !== 'mailingAddress' && (
        <legend class="field-label">{props.name === 'lucHome' ? 'Home address' : 'Mailing address'}</legend>
      )}
      <StructuredAddressFields
        idPrefix={props.name}
        streetLabel={props.name === 'mailingAddress' ? 'Mailing address' : undefined}
        street={value().street}
        unit={value().unit}
        city={value().city}
        province={value().province}
        postal={value().postal}
        onStreetChange={(street) => update({ street })}
        onUnitChange={(unit) => update({ unit })}
        onCityChange={(city) => update({ city })}
        onProvinceChange={(province) => update({ province })}
        onPostalChange={(postal) => update({ postal })}
        onPostalBlur={() => setTouched(true)}
        suggestions={addressOptions}
        onSelectSuggestion={update}
        errors={{ street: error('street'), city: error('city'), province: error('province'), postal: error('postal') }}
      />
    </fieldset>
  )
}
