export type RegistrationPattern = 'primary' | 'count'

/** One registration record: the jurisdiction and its number always travel together. */
export interface Registration { jurisdiction: string; number: string; dateDay?: string; dateMonth?: string; dateYear?: string }

export const registrationsOf = (data: Record<string, unknown>): Registration[] =>
  Array.isArray(data.registrations) && data.registrations.length ? data.registrations as Registration[] : [{ jurisdiction: '', number: '' }]

export const registrationLabel = (registration: Registration) =>
  `${registration.jurisdiction} · ${registration.jurisdiction === 'Quebec' ? 'NEQ' : 'No.'} ${registration.number}`
