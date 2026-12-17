import { industryPaths, restoreIndustry } from './industries'

export type Activity = { name: string; percent: string; naicsCode?: string }
type Activities = [Activity] | [Activity, Activity]

const singleActivity = (): Activities => [{ name: '', percent: '100' }]

export function activityPair(name: string, percent: string): [Activity, Activity] {
  const selected = industryPaths.has(name) ? name : ''
  const code = selected.match(/\((\d{6})\)$/)?.[1]
  const validShare = /^[1-9]\d?$/.test(percent)
  return [
    { name: '', percent: validShare ? String(100 - Number(percent)) : '' },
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
  if (!second) return errors
  if (!second.naicsCode) errors.secondActivity = 'Choose a second activity from the NAICS list.'
  else if (second.name === main) errors.secondActivity = 'Choose a different industry for the second activity.'
  if (!first.percent) errors.secondShare = 'Enter a whole percentage from 1 to 99.'
  return errors
}
