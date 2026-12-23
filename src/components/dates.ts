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

// A month/day without a year can include February 29.
export function calendarDate(day: string, month: string, year = '2000'): Date | null {
  if (!/^\d{1,2}$/.test(day) || !/^[1-9]\d{3}$/.test(year)) return null
  const d = Number(day)
  const y = Number(year)
  const m = MONTH_NAMES.indexOf(month)
  if (m < 0) return null
  const date = new Date(y, m, d)
  return date.getMonth() === m && date.getDate() === d ? date : null
}

/** True when a valid calendar date is less than 6 months before today. */
export function isUnderSixMonths(day: string, month: string, year: string, now: Date = new Date()): boolean {
  const start = calendarDate(day, month, year)
  if (!start) return false
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (start > today) return false
  const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate())
  return start > sixMonthsAgo
}
