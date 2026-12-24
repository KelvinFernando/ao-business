/* Checks shared by several screens, so the same field accepts the same values everywhere. */
export const POSTAL_CODE_ERROR = 'Enter a postal code in the format A1A 1A1'
export const EMAIL_ERROR = 'Enter a valid email address.'
export const MOBILE_ERROR = 'Enter a valid 10-digit mobile phone number.'

export const isPostalCode = (value: string) => /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i.test(value)
export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value)
export const isMobile = (value: string) => value.replace(/\D/g, '').length === 10
export const isMonthYear = (month: string, year: string) => !!month && /^\d{4}$/.test(year.trim())
