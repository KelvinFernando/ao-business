export type RegistrationPattern = 'primary' | 'count'

/** One registration record: the jurisdiction, its Business Number (BN), and any jurisdiction-specific number (e.g. NEQ for Quebec) always travel together. */
export interface Registration { jurisdiction: string; number: string; bn?: string; dateDay?: string; dateMonth?: string; dateYear?: string }

export const registrationsOf = (data: Record<string, unknown>): Registration[] =>
  Array.isArray(data.registrations) && data.registrations.length ? data.registrations as Registration[] : [{ jurisdiction: '', number: '', bn: '' }]

export const registrationLabel = (registration: Registration) => {
  const parts = [registration.jurisdiction]
  if (registration.bn) parts.push(`BN ${registration.bn}`)
  if (registration.number) parts.push(`${registration.jurisdiction === 'Quebec' ? 'NEQ' : 'No.'} ${registration.number}`)
  return parts.join(' · ')
}
