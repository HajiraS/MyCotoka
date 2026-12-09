// Pulls a readable message out of an ASP.NET Core error response.
export function extractErrorMessage(err, fallback) {
  const data = err?.response?.data
  if (!data) return fallback
  if (typeof data === 'string' && data.trim()) return data
  if (data.message) return data.message
  if (data.errors) {
    const firstKey = Object.keys(data.errors)[0]
    if (firstKey && data.errors[firstKey]?.[0]) return data.errors[firstKey][0]
  }
  return fallback
}
