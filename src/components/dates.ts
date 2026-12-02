import { SAMPLE_SUBMITTED_AT } from '../config/placeholders'

/** Dates read “December 2, 2026” everywhere; times use the 24-hour clock (“11:20”). */
export const formatLongDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'long' }).format(date)
export const formatTime = (date: Date) => new Intl.DateTimeFormat('en-CA', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
/** A date `days` after `from` (default: today), for “kept until” and “expires on” lines. */
export const addDays = (days: number, from: Date = new Date()) => { const date = new Date(from); date.setDate(date.getDate() + days); return date }
/** When the application was submitted: the real time once submitted, else the sample time for demo routes. */
export const submittedAt = (submitted?: { at: string }) => new Date(submitted?.at ?? SAMPLE_SUBMITTED_AT)
