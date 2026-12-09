// The app has always shown prices in rupees. Change this one constant
// (e.g. to '$') if you want the mockup's dollar sign instead.
export const CURRENCY = '\u20B9'

export function money(value) {
  const n = Number(value || 0)
  const whole = Number.isInteger(n)
  return (
    CURRENCY +
    n.toLocaleString('en-IN', {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    })
  )
}

// "Jan 2026"
export function monthYear(value) {
  if (!value) return '\u2014'
  return new Date(value).toLocaleDateString('en', { month: 'short', year: 'numeric' })
}

export function initial(text) {
  return (text || '?').trim().charAt(0).toUpperCase() || '?'
}
