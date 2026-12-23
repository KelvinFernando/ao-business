import { SAMPLE_SUBMITTED_AT } from '../config/placeholders'

export type DateLanguage = 'en' | 'fr'
export function formatDateParts(day: string, month: string, year: string, language: DateLanguage) {
  const number = Number(month) || MONTH_NAMES.indexOf(month) + 1
  const mm = number ? String(number).padStart(2, '0') : ''
  const dd = day && day.padStart(2, '0')
  return (language === 'fr' ? [dd, mm, year] : [mm, dd, year]).filter(Boolean).join('/')
}

export const formatDate = (date: Date, language: DateLanguage) =>
  formatDateParts(String(date.getDate()), String(date.getMonth() + 1), String(date.getFullYear()), language)

export const formatTime = (date: Date) => new Intl.DateTimeFormat('en-CA', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
/** A date `days` after `from` (default: today), for “kept until” and “expires on” lines. */
export const addDays = (days: number, from: Date = new Date()) => { const date = new Date(from); date.setDate(date.getDate() + days); return date }
/** When the application was submitted: the real time once submitted, else the sample time for demo routes. */
export const submittedAt = (submitted?: { at: string }) => new Date(submitted?.at ?? SAMPLE_SUBMITTED_AT)

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** True when a valid calendar date is less than 6 months before `now` (and not in the future). */
export function isUnderSixMonths(day: string, month: string, year: string, now: Date = new Date()): boolean {
  const d = Number(day.trim())
  const y = Number(year.trim())
  const m = MONTH_NAMES.indexOf(month)
  if (!Number.isInteger(d) || !Number.isInteger(y) || y < 1000 || m < 0) return false
  const start = new Date(y, m, d)
  if (start.getFullYear() !== y || start.getMonth() !== m || start.getDate() !== d) return false
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (start > today) return false
  const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate())
  return start > sixMonthsAgo
}
