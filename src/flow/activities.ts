import { industryPaths, restoreIndustry } from './industries'

export type Activity = { name: string; percent: string; naicsCode?: string }
type Activities = [Activity] | [Activity, Activity]

const singleActivity = (): Activities => [{ name: '', percent: '100' }]

// Subtract at the entered decimal precision so both displayed shares add up exactly.
function remainingShare(percent: string) {
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(percent)) return ''
  const [whole, fraction = ''] = percent.split(/[.,]/)
  const remaining = 100n * 10n ** BigInt(fraction.length) - BigInt(whole + fraction)
  if (remaining < 0n) return ''
  const digits = String(remaining).padStart(fraction.length + 1, '0')
  if (!fraction) return digits
  return (digits.slice(0, -fraction.length) + '.' + digits.slice(-fraction.length)).replace(/\.?0+$/, '')
}

export function activityPair(name: string, percent: string): [Activity, Activity] {
  const selected = industryPaths.has(name) ? name : ''
  const code = selected.match(/\((\d{6})\)$/)?.[1]
  return [
    { name: '', percent: remainingShare(percent) },
    { name: selected, naicsCode: code, percent },
  ]
}

// Old drafts could include unlimited rows and free text. Ask for a new split
// when the previous percentages covered more than two activities.
export function activitiesOf(data: Record<string, unknown>): Activities {
  if (data.otherActivities !== 'Yes') return singleActivity()
  const rows = Array.isArray(data.activities) ? data.activities : []
  const second = rows[1]
  const name = restoreIndustry(second?.name ?? '')
  const percent = rows.length === 2 ? String(second?.percent ?? '') : ''
  return activityPair(name, percent)
}

export function activityErrors(data: Record<string, unknown>, main = data.industry) {
  const errors: Record<string, string> = {}
  const [first, second] = activitiesOf(data)
  if (typeof main !== 'string' || !industryPaths.has(main)) errors.industryLeaf = 'Choose an industry.'
  if (!second) return errors
  if (!second.naicsCode) errors.secondActivity = 'Choose a second activity from the NAICS list.'
  else if (second.name === main) errors.secondActivity = 'Choose a different industry for the second activity.'
  if (!first.percent) errors.secondShare = 'Enter a percentage from 0 to 100.'
  return errors
}
