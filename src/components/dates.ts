import { SAMPLE_SUBMITTED_AT } from '../config/placeholders'

/** Dates read “December 2, 2026” everywhere; times use the 24-hour clock (“11:20”). */
export const formatLongDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'long' }).format(date)
export const formatTime = (date: Date) => new Intl.DateTimeFormat('en-CA', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
/** A date `days` after `from` (default: today), for “kept until” and “expires on” lines. */
export const addDays = (days: number, from: Date = new Date()) => { const date = new Date(from); date.setDate(date.getDate() + days); return date }
/** When the application was submitted: the real time once submitted, else the sample time for demo routes. */
export const submittedAt = (submitted?: { at: string }) => new Date(submitted?.at ?? SAMPLE_SUBMITTED_AT)

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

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
