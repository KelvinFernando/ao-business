import { type ViewContent } from '../runtime'
import { Radio, RadioGroup } from '@ui-sdk/solid/radio'
import { Check } from '../icons'
import { Card } from '../components/ui'
import { useApp, type PackageId } from '../state/AppState'
import { PACKAGE_NAMES, PACKAGE_PRICES } from '../config/placeholders'

/** `eyebrowIcon` is only used by the Application overview: its eyebrow carries the rail link's home icon. */
export function PageHeader(inputProps: {
  eyebrow?: string
  eyebrowIcon?: ViewContent
  title: string
  lead?: ViewContent
  children?: ViewContent
}) {
  return (
    <div class="page-heading">
      {inputProps.eyebrow && (
        <p class="eyebrow">
          {inputProps.eyebrowIcon ? (
            <span class="eyebrow-anchor">
              {inputProps.eyebrowIcon}
              {inputProps.eyebrow}
            </span>
          ) : (
            inputProps.eyebrow
          )}
        </p>
      )}
      <h1 tabindex={-1}>{inputProps.title}</h1>
      {inputProps.lead && <div class="lead">{inputProps.lead}</div>}
      {inputProps.children}
    </div>
  )
}
export function DefinitionGrid(inputProps: { items: [ViewContent, ViewContent, boolean?][] }) {
  return (
    <dl class="definition-grid">
      {inputProps.items.map(([label, value, full], _index) => (
        <div class={`definition ${full ? 'full' : ''}`}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
export function PackageSelector() {
  const _App = useApp()
  const { setStartingPackage } = _App
  const packages = [
    {
      id: 'digital' as const,
      name: PACKAGE_NAMES.digital,
      fee: PACKAGE_PRICES.digital,
      sub: '$0/month with the eligible business credit card¹ · Ideal for your online transactions',
    },
    {
      id: 'hybrid' as const,
      name: PACKAGE_NAMES.hybrid,
      fee: PACKAGE_PRICES.hybrid,
      sub: '10 digital² or assisted⁶ transactions per month · unlimited cheque deposits · 2 Interac e-Transfer® transactions⁵',
    },
    {
      id: 'premium' as const,
      name: PACKAGE_NAMES.premium,
      fee: PACKAGE_PRICES.premium,
      sub: '$0 with a balance of $80,000 or more* · unlimited digital, 100 assisted transactions · unlimited Interac e-Transfer®',
    },
  ]
  return (
    <Card class="package-list" aria-label="Transaction package">
      <RadioGroup
        class="package-choice-group"
        aria-label="Transaction package"
        value={_App.state.startingPackage}
        onValueChange={(next) => next && setStartingPackage(next as PackageId)}
      >
        {packages.map((pkg) => {
          const selected = _App.state.startingPackage === pkg.id
          return (
            <label class={`package-row ${selected ? 'selected' : ''}`}>
              <Radio id={`package-${pkg.id}`} value={pkg.id} class="radio-dot" />
              <div class="package-details">
                <div class="row-between">
                  <div class="row wrap">
                    <span class="package-title">{pkg.name}</span>
                  </div>
                  <span class="package-price">{pkg.fee}/month</span>
                </div>
                <p class="small muted">{pkg.sub}</p>
                {selected && pkg.id === 'digital' && (
                  <ul class="check-list small package-features">
                    <li>
                      <Check size={16} aria-hidden="true" />
                      Unlimited digital transactions²
                    </li>
                    <li>
                      <Check size={16} aria-hidden="true" />
                      Unlimited cheque deposits by ABM, mobile³ and scanner⁴
                    </li>
                    <li>
                      <Check size={16} aria-hidden="true" />
                      12 outgoing Interac e-Transfer® transactions⁵
                    </li>
                    <li>
                      <Check size={16} aria-hidden="true" />
                      Unlimited batch deposits with Clover, processed next business day⁸
                    </li>
                  </ul>
                )}
              </div>
            </label>
          )
        })}
      </RadioGroup>
    </Card>
  )
}

// Team review 19.1 (open question): where and how customers change signing authority after opening.
export function SigningAuthorityLater() {
  return (
    <div class="panel legal-placeholder">
      <strong class="xsmall text-warning">PROCESS TO BE CONFIRMED</strong>
      <p class="small">
        <strong>Need to change signing rules later?</strong>{' '}
        {
          '{How to switch between one and two signers, or change who can sign, after the account is open — and where to do it.}'
        }
      </p>
    </div>
  )
}

